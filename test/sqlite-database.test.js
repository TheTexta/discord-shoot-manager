// SPDX-License-Identifier: AGPL-3.0-or-later
'use strict'

const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const { setTimeout: delay } = require('node:timers/promises')
const { DatabaseSync } = require('node:sqlite')
const SqliteDatabase = require('../src/infrastructure/SqliteDatabase')

async function fixture(t) {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tvm-sqlite-worker-'))
    const filename = path.join(dir, 'private', 'test.db')
    const store = new SqliteDatabase(filename)
    t.after(async () => {
        if (store.failure) await assert.rejects(store.close(), (error) => error === store.failure)
        else await store.close()
        fs.rmSync(dir, { recursive: true, force: true })
    })
    await store.ready
    return { store, filename }
}

test('startup rejects a database migrated by a newer runtime', async (t) => {
    const { store, filename } = await fixture(t)
    await store._exec(`INSERT INTO tvm_schema_migrations
        SELECT MAX(version) + 1, 'future', 0 FROM tvm_schema_migrations`)
    await store.close()
    const reopened = new SqliteDatabase(filename)
    t.after(() => reopened.close())
    await assert.rejects(reopened.ready, /schema is newer/)
})

test('worker SQL preserves result shapes, bindings, changes, and recoverable SQLite errors', async (t) => {
    const { store } = await fixture(t)
    await store._exec('CREATE TABLE sample (id INTEGER PRIMARY KEY, text TEXT UNIQUE, data BLOB, optional, flag, at)')
    assert.deepEqual(
        await store._run('INSERT INTO sample VALUES (?, ?, ?, ?, ?, ?)', [
            1,
            'hello',
            Buffer.from([0, 255]),
            undefined,
            true,
            new Date(123456)
        ]),
        { changes: 1 }
    )
    assert.deepEqual(await store._get('SELECT * FROM sample'), {
        id: 1,
        text: 'hello',
        data: Buffer.from([0, 255]),
        optional: null,
        flag: 1,
        at: 123456
    })
    assert.equal(await store._get('SELECT * FROM sample WHERE id = ?', [2]), undefined)
    assert.deepEqual(await store._all('SELECT * FROM sample WHERE id = ?', [2]), [])
    assert.deepEqual(await store._run('UPDATE sample SET text = ? WHERE id = ?', ['hello', 1]), { changes: 1 })
    assert.deepEqual(await store._run('DELETE FROM sample WHERE id = ?', [2]), { changes: 0 })
    assert.deepEqual(await store._get('SELECT $text AS text', { $text: 'named' }), { text: 'named' })
    assert.deepEqual(await store._get('SELECT 9223372036854775807 AS value'), { value: Number(9223372036854775807n) })
    await assert.rejects(store._run('INSERT INTO sample(id, text) VALUES (?, ?)', [2, 'hello']), {
        code: 'SQLITE_CONSTRAINT',
        errno: 19,
        message: 'SQLITE_CONSTRAINT: UNIQUE constraint failed: sample.text'
    })
    await assert.rejects(store._get('SELECT * FROM missing_table'), { code: 'SQLITE_ERROR', errno: 1 })
    await assert.rejects(store._run('SELECT ?', [() => {}]), { name: 'DataCloneError' })
    assert.equal((await store._get('SELECT COUNT(*) AS count FROM sample')).count, 1)
})

test('connection defaults and private database/WAL permissions remain compatible', async (t) => {
    const { store, filename } = await fixture(t)
    for (const [pragma, expected] of [
        ['journal_mode', 'wal'],
        ['busy_timeout', 5000],
        ['foreign_keys', 0],
        ['synchronous', 2],
        ['encoding', 'UTF-8'],
        ['user_version', 0],
        ['application_id', 0]
    ]) {
        assert.equal(Object.values(await store._get(`PRAGMA ${pragma}`))[0], expected, pragma)
    }
    assert.deepEqual(await store._get('SELECT "legacy literal" AS value'), { value: 'legacy literal' })
    assert.equal(fs.statSync(path.dirname(filename)).mode & 0o777, 0o700)
    for (const file of [filename, `${filename}-wal`, `${filename}-shm`])
        assert.equal(fs.statSync(file).mode & 0o777, 0o600, path.basename(file))
    assert.equal(store.db.filename, filename)
    assert.ok(store.worker.threadId > 0)
})

test('FIFO operations cannot interleave a transaction and a failed transaction does not poison the queue', async (t) => {
    const { store } = await fixture(t)
    await store._exec('CREATE TABLE fifo (id INTEGER PRIMARY KEY)')
    let release
    let entered
    const gate = new Promise((resolve) => (release = resolve))
    const started = new Promise((resolve) => (entered = resolve))
    const order = []
    const first = store._locked(() =>
        store._transaction(async () => {
            await store._run('INSERT INTO fifo VALUES (1)')
            order.push('first')
            entered()
            await gate
        })
    )
    const second = store._locked(() =>
        store._transaction(async () => {
            order.push('second')
            await store._run('INSERT INTO fifo VALUES (2)')
            await store._run('INSERT INTO fifo VALUES (1)')
        })
    )
    const failed = assert.rejects(second, { code: 'SQLITE_CONSTRAINT' })
    const third = store._locked(() =>
        store._transaction(async () => {
            order.push('third')
            await store._run('INSERT INTO fifo VALUES (3)')
        })
    )
    await started
    assert.deepEqual(order, ['first'])
    release()
    await Promise.all([first, failed, third])
    assert.deepEqual(order, ['first', 'second', 'third'])
    assert.deepEqual(await store._all('SELECT * FROM fifo ORDER BY id'), [{ id: 1 }, { id: 3 }])
})

test('a failed commit rolls back and preserves the original error before the next operation', async (t) => {
    const { store } = await fixture(t)
    await store._exec('CREATE TABLE commit_failure (value TEXT)')
    const exec = store._exec.bind(store)
    const failure = new Error('commit rejected')
    store._exec = (sql) => (sql === 'COMMIT' ? Promise.reject(failure) : exec(sql))
    await assert.rejects(
        store._locked(() => store._transaction(() => store._run("INSERT INTO commit_failure VALUES ('discard')"))),
        (error) => error === failure
    )
    store._exec = exec
    await store._locked(() => store._transaction(() => store._run("INSERT INTO commit_failure VALUES ('keep')")))
    assert.deepEqual(await store._all('SELECT * FROM commit_failure'), [{ value: 'keep' }])
})

test('writer contention waits off the event loop and close drains accepted work before exiting', async (t) => {
    const { store, filename } = await fixture(t)
    const other = new DatabaseSync(filename)
    try {
        other.exec('BEGIN IMMEDIATE')
        let completed = false
        const writing = store
            ._locked(() =>
                store._transaction(() => store._run("INSERT INTO email_roster VALUES ('g', 'a@b.test', 'gm')"))
            )
            .then(() => (completed = true))
        const closing = store.close()
        assert.equal(store.close(), closing)
        await assert.rejects(
            store._locked(() => {}),
            /Store is closing/
        )
        await delay(150)
        assert.equal(completed, false)
        other.exec('COMMIT')
        await writing
        await closing
        assert.equal(store.worker.threadId, -1)
        assert.equal(other.prepare('SELECT COUNT(*) AS count FROM email_roster').get().count, 1)
        await assert.rejects(store._get('SELECT 1'), { code: 'SQLITE_MISUSE', errno: 21 })
    } finally {
        other.close()
    }
})

test(
    'an overlapping writer gets the five-second SQLITE_BUSY result without partial changes',
    { timeout: 15000 },
    async (t) => {
        const { store, filename } = await fixture(t)
        const other = new DatabaseSync(filename)
        try {
            other.exec('BEGIN IMMEDIATE')
            const start = Date.now()
            await assert.rejects(
                store._locked(() =>
                    store._transaction(() => store._run("INSERT INTO email_roster VALUES ('g', 'x', 'gm')"))
                ),
                { code: 'SQLITE_BUSY', errno: 5 }
            )
            assert.ok(Date.now() - start >= 4500, 'The existing busy timeout must not become immediate failure')
            other.exec('ROLLBACK')
            assert.equal((await store._get('SELECT COUNT(*) AS count FROM email_roster')).count, 0)
            await store._locked(() =>
                store._transaction(() => store._run("INSERT INTO email_roster VALUES ('g', 'after', 'gm')"))
            )
        } finally {
            other.close()
        }
    }
)

test(
    'unexpected worker exit rejects in-flight, queued and future work, and close cannot hang',
    { timeout: 10000 },
    async (t) => {
        const { store, filename } = await fixture(t)
        await store._exec('BEGIN IMMEDIATE')
        await store._run("INSERT INTO email_roster VALUES ('g', 'uncommitted', 'gm')")
        const active = assert.rejects(
            store._get(
                'WITH RECURSIVE n(x) AS (VALUES(1) UNION ALL SELECT x+1 FROM n WHERE x<1000000) SELECT sum(x) FROM n'
            ),
            { code: 'ERR_SQLITE_WORKER_EXIT' }
        )
        const queued = assert.rejects(
            store._locked(() => store._get('SELECT 1')),
            { code: 'ERR_SQLITE_WORKER_EXIT' }
        )
        await store.worker.terminate()
        await Promise.all([active, queued])
        await assert.rejects(store._get('SELECT 1'), { code: 'ERR_SQLITE_WORKER_EXIT' })
        await assert.rejects(store.close(), { code: 'ERR_SQLITE_WORKER_EXIT' })
        assert.equal(store.pending.size, 0)
        const reopened = new SqliteDatabase(filename)
        try {
            await reopened.ready
            assert.equal((await reopened._get('SELECT COUNT(*) AS count FROM email_roster')).count, 0)
        } finally {
            await reopened.close()
        }
    }
)

test('initialization failure is reported as SQLite error and close still releases the worker', async (t) => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tvm-corrupt-synthetic-'))
    const filename = path.join(dir, 'invalid.db')
    fs.writeFileSync(filename, 'synthetic non-database fixture')
    const store = new SqliteDatabase(filename)
    t.after(() => fs.rmSync(dir, { recursive: true, force: true }))
    await assert.rejects(store.ready, { code: 'SQLITE_NOTADB', errno: 26 })
    await assert.rejects(
        store._locked(() => {}),
        { code: 'SQLITE_NOTADB' }
    )
    await store.close()
    assert.equal(store.worker.threadId, -1)
    assert.equal(fs.statSync(filename).mode & 0o777, 0o600)
})
