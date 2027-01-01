# Persistence and recovery

SQLite runs in a worker so database calls and lock waits leave the Discord event loop free. The driver switch kept the file format, connection settings, and schema history so deployments could keep their existing databases. See [driver compatibility checks](../development/testing.md#sqlite-driver-checks).

SQLite records applied versions in `tvm_schema_migrations`. A database that already has a version skips that migration on startup. [Back up the database](../operations/backup-and-restore.md) before upgrading. If you roll back to a runtime that predates an applied migration, restore its matching backup.

## Membership invariants

Migration 7 keeps legacy merged rosters non-authoritative until the first confirmed complete upload. A merged roster cannot establish who should lose access. See the [legacy roster transition](../guides/membership.md#transition-from-legacy-rosters).

Roster eligibility, identity links, and role ownership record different facts. An omitted email loses eligibility and keeps its link so a returning member can regain access without verifying again. Roster synchronization revokes a tier role only if the bot recorded ownership. The bot records intent before adding a tier role so a lost Discord response cannot leave an untracked grant.

Reconciliation reads current state under the same membership lock as roster replacement. Holding the lock for one account at a time allows a new snapshot to take effect during a scan. Mail delivery runs outside that lock so slow SMTP cannot block roster changes. Delivery cannot restore a challenge that an intervening roster change, release, or transfer invalidated.

## Shoot lifecycle

The bot saves the requested workspace state before provisioning, closing, or reopening a workspace in Discord. If Discord creates a channel or message and loses the response, `TVM shoot …` topics and footers let the bot find the existing resource. Keep those markers and `tvm:` interaction IDs compatible across releases and branding changes.

Recovery depends on what was lost. A deleted private brief can be recreated. A deleted invitation stops reaction joining; routine synchronization respects that deletion. If the workspace is missing, the bot can recover and mark an existing invitation unavailable. It must never send another invitation or recreate the workspace. Marking the invitation unavailable does not resolve the missing-channel incident or extend an archive's original cleanup deadline. See [shoot recovery](../guides/shoots.md).

Migration 8 added literal schedule text alongside legacy timestamp fields. Preserving the old instant keeps a shoot's viewer-local time intact through timezone changes or edits to other details. The reaction-joining deadline is independent of the schedule.

## Operational state

A missing confirmation does not mean a saved change failed. Check saved state and repair synchronization before retrying the original action. Restart clears roster previews, prepared forms, and incident history. If the SQLite worker exits unexpectedly, the bot does not replay writes because it cannot confirm which ones committed. See [troubleshooting](../operations/troubleshooting.md).

Run one replica and stop it before starting a replacement or running database-writing maintenance. SQLite transactions cannot coordinate the bot's process-local locks or Discord writes. Allow the [documented shutdown grace period](../operations/deployment.md#deployment) for accepted work to drain.
