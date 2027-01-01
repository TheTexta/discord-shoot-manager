// SPDX-License-Identifier: AGPL-3.0-or-later
'use strict'

const assert = require('node:assert/strict')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const { DatabaseSync } = require('node:sqlite')
const Store = require('../src/infrastructure/Store')
const { migrations } = require('../src/infrastructure/migrations')

function simulateLegacyTables(db) {
    db.exec(`
        ALTER TABLE email_roster DROP COLUMN role;
        ALTER TABLE email_claims DROP COLUMN managed_role;
        ALTER TABLE email_claims DROP COLUMN managed_exec_role;
        ALTER TABLE email_claims DROP COLUMN managed_admin_role;
        ALTER TABLE shoot_participants DROP COLUMN reaction_message_id;
        ALTER TABLE shoots DROP COLUMN join_period;
        ALTER TABLE shoots DROP COLUMN join_started_at;
        ALTER TABLE shoots DROP COLUMN announcement_deleted_at;
        ALTER TABLE shoots DROP COLUMN closed_at;
        ALTER TABLE shoots DROP COLUMN announcement_republish_pending;
    `)
}

async function migrationHistory(steps) {
    const db = new DatabaseSync(':memory:')
    try {
        const store = {
            _exec: (sql) => db.exec(sql),
            _all: (sql) => db.prepare(sql).all(),
            _get: (sql) => db.prepare(sql).get()
        }
        const history = []
        for (const { version, name, apply } of steps) {
            await apply(store)
            history.push({ version, name, ...(await snapshot(store)) })
            if (version === 1) simulateLegacyTables(db)
        }
        return history
    } finally {
        db.close()
    }
}

async function snapshot(store) {
    const schema = await store._all(
        "SELECT type, name, tbl_name, sql FROM sqlite_schema WHERE name NOT LIKE 'sqlite_%' ORDER BY name"
    )
    const tables = {}
    for (const { name } of schema.filter((item) => item.type === 'table'))
        tables[name] = await store._all(`SELECT * FROM "${name.replaceAll('"', '""')}" ORDER BY rowid`)
    const pragmas = {}
    for (const name of ['journal_mode', 'foreign_keys', 'synchronous', 'encoding', 'user_version', 'application_id'])
        pragmas[name] = Object.values(await store._get(`PRAGMA ${name}`))[0]
    return { schema, tables, pragmas }
}

async function main() {
    const previous = process.argv[2]
    if (!previous)
        throw new Error('Run npm ci --omit=dev in a separate checkout of the previous runtime and pass its path.')
    const previousRoot = path.resolve(previous)
    const previousPackage = require(path.join(previousRoot, 'node_modules/sqlite3/package.json'))
    assert.equal(previousPackage.version, '6.0.1', 'Use the pinned previous driver, not a substitute fixture writer')
    const { migrations: released } = require(path.join(previousRoot, 'src/infrastructure/migrations'))
    const expected = await migrationHistory(released)
    const actual = await migrationHistory(migrations.slice(0, released.length))
    for (const [index, migration] of expected.entries()) {
        assert.deepEqual(
            actual[index],
            migration,
            `Restore migration ${migration.version} and append a new migration for schema changes`
        )
    }
    const PreviousStore = require(path.join(previousRoot, 'src/infrastructure/Store'))
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tvm-previous-driver-'))
    const filename = path.join(dir, 'synthetic.db')
    const secret = 'synthetic-compatibility-secret'.repeat(2)
    const guild = '100000000000000001'
    let legacy
    let replacement
    try {
        legacy = new PreviousStore(filename, secret)
        await legacy.ready
        await legacy._exec('PRAGMA wal_autocheckpoint = 0')
        await legacy.replaceRoster(
            guild,
            [
                { email: 'claim@example.test', role: 'admin' },
                { email: 'pending@example.test', role: 'gm' }
            ],
            'synthetic-admin'
        )
        await legacy.savePending(guild, 'claimed-user', 'claim@example.test', '123456')
        await legacy.verifyAndClaim(guild, 'claimed-user', '123456')
        for (const role of ['member', 'exec', 'admin'])
            await legacy.markRoleManaged(guild, 'claim@example.test', 'claimed-user', role)
        await legacy.replaceRoster(guild, [{ email: 'pending@example.test', role: 'exec' }], 'synthetic-admin')
        await legacy.savePending(guild, 'pending-user', 'pending@example.test', '654321')
        await legacy.allowRequest(guild, 'pending-user', 'pending@example.test')
        await legacy.reserveSend(guild, 'pending-user', 'pending@example.test')
        for (const [id, status] of [
            ['legacy-schedule', 'open'],
            ['literal-schedule', 'closed'],
            ['missing-workspace', 'missing']
        ]) {
            await legacy.createShootDraft(id, guild, 'organizer', ['invited-user'])
            await legacy.setShootReaction(id, 'reaction-user', true, `invitation-${id}`)
            await legacy.setShootReaction(id, 'invited-user', true, `invitation-${id}`)
            await legacy.updateShoot(id, {
                name: 'Synthetic shoot',
                status,
                call_time: id === 'legacy-schedule' ? 1790000123456 : null,
                call_date_text: id === 'legacy-schedule' ? null : 'date as entered',
                call_time_text: id === 'legacy-schedule' ? null : 'time as entered',
                join_started_at: 1790000000000,
                closed_at: status === 'closed' ? 1790000001000 : null,
                announcement_republish_pending: status === 'missing' ? 1 : 0,
                channel_id: `channel-${id}`,
                brief_id: `brief-${id}`,
                announcement_id: `invitation-${id}`
            })
        }
        await legacy._exec('CREATE TABLE compatibility_values (text TEXT, data BLOB, integer_value INTEGER, nullable)')
        await legacy._run('INSERT INTO compatibility_values VALUES (?, ?, ?, ?)', [
            'Unicode café 🎬',
            Buffer.from([0, 1, 255]),
            1790000123456,
            null
        ])
        const before = await snapshot(legacy)
        assert.ok(fs.statSync(`${filename}-wal`).size > 0, 'Reopen actual previous-driver committed WAL data')
        replacement = new Store(filename, secret)
        await replacement.ready
        assert.deepEqual(await snapshot(replacement), before, 'All schema, rows and connection policies must survive')
        assert.equal((await replacement.removedClaims(guild))[0].managed_admin_role, 1)
        assert.equal((await replacement.getShoot('legacy-schedule', guild)).call_time, 1790000123456)
        assert.equal((await replacement.shootParticipants('literal-schedule')).length, 3)
        assert.equal((await replacement.verifyAndClaim(guild, 'pending-user', '654321')).ok, true)
        await replacement.createShootDraft('replacement-write', guild, 'new-organizer', [])
        await assert.rejects(
            replacement._locked(() =>
                replacement._transaction(async () => {
                    await replacement._run("INSERT INTO compatibility_values(text) VALUES ('must roll back')")
                    await replacement._run(
                        'INSERT INTO shoots(id, guild_id, organizer_id, created_at) VALUES (?, ?, ?, ?)',
                        ['replacement-write', guild, 'duplicate', 0]
                    )
                })
            ),
            { code: 'SQLITE_CONSTRAINT' }
        )
        assert.equal((await replacement._get('PRAGMA integrity_check')).integrity_check, 'ok')
        assert.deepEqual(await replacement._all('PRAGMA foreign_key_check'), [])
        const after = await snapshot(replacement)
        await replacement.close()
        replacement = null
        await legacy.close()
        legacy = new PreviousStore(filename, secret)
        await legacy.ready
        assert.deepEqual(await snapshot(legacy), after, 'Previous driver must reopen replacement writes unchanged')
        assert.equal((await legacy._get('PRAGMA integrity_check')).integrity_check, 'ok')
        console.log('SQLite compatibility passed in both directions. Released migrations match.')
    } finally {
        try {
            await replacement?.close()
        } finally {
            try {
                await legacy?.close()
            } finally {
                fs.rmSync(dir, { recursive: true, force: true })
            }
        }
    }
}

if (require.main === module)
    main().catch((error) => {
        console.error(error)
        process.exitCode = 1
    })
