// SPDX-License-Identifier: AGPL-3.0-or-later
'use strict'

const { DatabaseSync } = require('node:sqlite')
const { parentPort, workerData } = require('node:worker_threads')

// Primary SQLite result codes match the previous driver's code/errno contract.
const resultCodes = [
    'OK',
    'ERROR',
    'INTERNAL',
    'PERM',
    'ABORT',
    'BUSY',
    'LOCKED',
    'NOMEM',
    'READONLY',
    'INTERRUPT',
    'IOERR',
    'CORRUPT',
    'NOTFOUND',
    'FULL',
    'CANTOPEN',
    'PROTOCOL',
    'EMPTY',
    'SCHEMA',
    'TOOBIG',
    'CONSTRAINT',
    'MISMATCH',
    'MISUSE',
    'NOLFS',
    'AUTH',
    'FORMAT',
    'RANGE',
    'NOTADB',
    'NOTICE',
    'WARNING'
]

function serializeError(error) {
    const errno = Number.isInteger(error.errcode) ? error.errcode & 0xff : undefined
    const code = resultCodes[errno] ? `SQLITE_${resultCodes[errno]}` : error.code
    return {
        name: error.name,
        message: errno === undefined ? error.message : `${code}: ${error.message}`,
        code,
        errno
    }
}

function parameter(value) {
    if (value === undefined) return null
    if (typeof value === 'boolean') return Number(value)
    if (value instanceof Date) return value.getTime()
    return value
}

function row(value) {
    if (!value) return value
    // sqlite3 returned INTEGERs as Numbers, including values beyond the safe range.
    return Object.fromEntries(
        Object.entries(value).map(([key, item]) => [key, typeof item === 'bigint' ? Number(item) : item])
    )
}

let database
parentPort.on('message', ({ id, operation, sql, params }) => {
    try {
        let result
        if (operation === 'open') {
            database = new DatabaseSync(workerData.filename, {
                enableForeignKeyConstraints: false,
                enableDoubleQuotedStringLiterals: true,
                allowExtension: false
            })
        } else if (operation === 'close') database?.close()
        else if (operation === 'exec') database.exec(sql)
        else {
            const statement = database.prepare(sql)
            statement.setReadBigInts(true)
            const bindings = Array.isArray(params)
                ? params.map(parameter)
                : [Object.fromEntries(Object.entries(params).map(([key, value]) => [key, parameter(value)]))]
            if (operation === 'run') result = { changes: Number(statement.run(...bindings).changes) }
            else if (operation === 'get') result = row(statement.get(...bindings))
            else if (operation === 'all') result = statement.all(...bindings).map(row)
            else throw new Error('Unknown SQLite operation')
        }
        parentPort.postMessage({ id, result })
        if (operation === 'close') parentPort.close()
    } catch (error) {
        parentPort.postMessage({ id, error: serializeError(error) })
    }
})
