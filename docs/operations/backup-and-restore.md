# Backup and restore

Back up before upgrades, capability changes, and database-writing maintenance. Use SQLite's backup API or `.backup` to capture committed data in the write-ahead log (WAL) as well as the main file. Backup and restore require operator action.

For the supplied Compose service, create a snapshot and check its integrity. Expect `ok` from `PRAGMA integrity_check`.

```sh
docker compose exec -T tvm-verification sh -c 'umask 077; sqlite3 /usr/app/config/tvm.db ".backup /usr/app/config/tvm-backup.db"'
docker compose exec -T tvm-verification sqlite3 /usr/app/config/tvm-backup.db 'PRAGMA integrity_check;'
```

Encrypt the snapshot with your managed backup key and store it off-host in private storage. Remove temporary snapshots. Keep backups out of Git. Record the deployed commit, schema version, capability settings, and backup time. Use the same procedure and schema in shoot-only mode. Keep membership data when you disable membership.

Restore to an isolated temporary database first. Check integrity, numbered migration records, and counts for shoots and participants. Check roster and claim counts where applicable. Opening a normal `Store` runs migrations. Inspect read-only or use an isolated copy. Test with adapters or a dedicated test server, never the production token.

To restore in production:

1. Stop the bot and preserve the current database for investigation.
2. Replace it with the validated snapshot. Remove obsolete WAL and SHM sidecars only while no process has the database open.
3. Restore UID and GID `1000` and file mode `0600`.
4. Start one replica and reconcile. The runtime rejects a database with a newer schema than it supports.

Rehearse recovery periodically.

For rollback, stop the new bot before deploying a known-good, compatible commit. Runtimes that predate migration 8's free-text schedule columns need the pre-upgrade snapshot. Preserve post-upgrade data for recovery before restoring that snapshot. Do not downgrade the schema in place. Keep the existing database and volume names. See [deployment](deployment.md).
