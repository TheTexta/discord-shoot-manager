// SPDX-License-Identifier: AGPL-3.0-or-later
'use strict'

const fs = require('node:fs')
const path = require('node:path')
const { Worker } = require('node:worker_threads')

const { migrate } = require('./migrations')

class SqliteDatabase {
    constructor(filename) {
        fs.mkdirSync(path.dirname(filename), { recursive: true, mode: 0o700 })
        fs.closeSync(fs.openSync(filename, 'a', 0o600))
        fs.chmodSync(filename, 0o600)
        // Keep the filename metadata used by existing callers; SQL runs only in the worker.
        this.db = { filename }
        this.pending = new Map()
        this.nextId = 0
        this.worker = new Worker(path.join(__dirname, 'sqlite-worker.js'), { workerData: { filename } })
        this.worker.on('message', ({ id, result, error }) => {
            const request = this.pending.get(id)
            if (!request) return
            this.pending.delete(id)
            if (error) request.reject(Object.assign(new Error(error.message), error))
            else {
                if (request.operation === 'close') this.closed = true
                request.resolve(result)
            }
        })
        this.worker.on('error', (error) => this._fail(error))
        this.exited = new Promise((resolve) =>
            this.worker.once('exit', (code) => {
                if (!this.closed)
                    this._fail(
                        Object.assign(new Error(`SQLite worker exited unexpectedly (${code})`), {
                            code: 'ERR_SQLITE_WORKER_EXIT'
                        })
                    )
                resolve()
            })
        )
        this.queue = Promise.resolve()
        // Separate table names keep student-number pilot databases ineligible until import.
        this.ready = this._request('open').then(() => migrate(this))
    }

    _fail(error) {
        this.failure ??= error
        for (const request of this.pending.values()) request.reject(this.failure)
        this.pending.clear()
    }
    _request(operation, sql, params) {
        if (this.failure) return Promise.reject(this.failure)
        if (this.closed)
            return Promise.reject(
                Object.assign(new Error('SQLITE_MISUSE: Database is closed'), { code: 'SQLITE_MISUSE', errno: 21 })
            )
        return new Promise((resolve, reject) => {
            const id = ++this.nextId
            this.pending.set(id, { resolve, reject, operation })
            try {
                this.worker.postMessage({ id, operation, sql, params })
            } catch (error) {
                this.pending.delete(id)
                reject(error)
            }
        })
    }
    _exec(sql) {
        return this._request('exec', sql)
    }
    _run(sql, params = []) {
        return this._request('run', sql, params)
    }
    async _get(sql, params = []) {
        return this._row(await this._request('get', sql, params))
    }
    async _all(sql, params = []) {
        return (await this._request('all', sql, params)).map((row) => this._row(row))
    }
    _row(row) {
        if (!row) return row
        return Object.fromEntries(
            Object.entries(row).map(([key, value]) => [key, value instanceof Uint8Array ? Buffer.from(value) : value])
        )
    }
    // Call inside _locked (or during initialization); never nest transactions.
    async _transaction(work) {
        await this._exec('BEGIN IMMEDIATE')
        try {
            const result = await work()
            await this._exec('COMMIT')
            return result
        } catch (error) {
            await this._exec('ROLLBACK').catch(() => {})
            throw error
        }
    }
    async _locked(work) {
        if (this.closing) throw new Error('Store is closing')
        const next = this.queue.then(async () => {
            await this.ready
            return work()
        })
        this.queue = next.catch(() => {})
        return next
    }
    close() {
        if (!this.closePromise) {
            this.closing = true
            this.closePromise = (async () => {
                await this.ready.catch(() => {})
                await this.queue
                try {
                    await this._request('close')
                    await this.exited
                } finally {
                    // Also release the worker after an unexpected error or failed close.
                    await this.worker.terminate()
                }
            })()
        }
        return this.closePromise
    }
}

module.exports = SqliteDatabase
