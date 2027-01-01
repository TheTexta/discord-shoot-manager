# TVM missing-invitation rollout

TVM deployed and verified the missing-invitation fix on **2026-11-24 UTC**. Coolify deployment `wbz3vdk4mhs2nn00hhavvltr` ran an image built from `f4f1d91d8ce394cc5585f5815c83aa9b65041d62` (`Fix stale invitations for missing shoot channels`). One application container was healthy with zero restarts. This verification record requires no bot deployment.

## Preparation

- The release integrated the existing remote documentation update without discarding local work. It excluded unrelated local deployment notes and skill files.
- All 241 tests, lint, formatting, and documentation checks passed.
- The Linux amd64 image built and passed the non-root container smoke test with networking disabled.
- SQLite's backup operation wrote a mode `0600` backup to the persistent configuration directory's private `backups/` directory. The integrity check passed. The backup stayed on the host. The rollout did not establish an encrypted off-host backup.
- Pre-deployment checks recorded resource IDs and data checksums. The existing container name remained consistent and the stop grace period stayed at 30 seconds. No configuration change was needed.

## Production acceptance

- All three surviving stale invitations showed **Unavailable** and said reaction joining was disabled. None mentioned a dead channel.
- Only those three invitation bodies changed. Saved invitation IDs and message existence stayed the same. The bot recreated no channels or invitation messages.
- All 19 shoot records and 15 existing workspace channels remained. All 15 saved brief messages were still present and pinned.
- Crew, roster, account claim, roster metadata, and schema-migration checksums matched. The only shoot-record changes were normal startup revision increments on open shoots. Shoot details and IDs stayed the same. The database remained at schema version 8.
- Channel IDs, names, parents, and recovery markers stayed the same. The deployment-window audit recorded no channel or permission-overwrite edits. Discord can return permission arrays in different orders. Consecutive normalized snapshots agreed; the comparison did not use raw array hashes as evidence of permission changes.
- The heartbeat was ready, connected, and fresh. All 19 live Discord setup checks passed. Startup logs showed no failed membership operations or shoot errors. `/source` stayed registered.
- GitHub Actions passed the test and audit job and the container job for the runtime commit.

The shoot channels remained missing. Updating an invitation does not restore the channel, merge a replacement's crew, or resolve the missing-channel incident. Other investigation findings remain separate work.

See [shoot workflows](../guides/shoots.md), [recovery guarantees](../architecture/persistence-and-recovery.md), and [deployment and rollback](../operations/deployment.md).
