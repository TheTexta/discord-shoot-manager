# Deployment and upgrades

## Deployment

Use the Dockerfile or supplied Compose service in Coolify. Follow [setup](../guides/setup.md) and the [configuration reference](../reference/configuration.md). Run one replica and persist `/usr/app/config` with UID and GID `1000` and restrictive database permissions. Each organisation runs its own bot with its own Discord application, token, configuration, and database. There is no shared backend.

For local Compose:

```sh
docker compose --env-file .env.local up --build -d
```

In Coolify, keep one application and one replica. Enable **consistent container names** and set a **30-second stop grace period** so deployments stop the old bot before starting its replacement.

Leave **Domains** empty, including any generated `sslip.io` address. The bot connects outbound to Discord and has no HTTP listener or public port. A domain can override the image's `traefik.enable=false` label. If Traefik reports `port is missing`, clear the domain, save, and redeploy to replace the labels. Keep the Dockerfile heartbeat check enabled.

After deployment, run this on the Docker host with the running container's name in place of `BOT_CONTAINER`. Expect `false healthy`.

```sh
docker inspect --format '{{ index .Config.Labels "traefik.enable" }} {{ .State.Health.Status }}' BOT_CONTAINER
```

Before upgrading, take a SQLite backup and confirm the test and container checks pass. Stop the old bot before starting its replacement. Locks cannot coordinate across processes. Shutdown gives accepted work 25 seconds to finish. Allow at least 30 seconds before killing the container.

After deployment, run `npm run discord:check`, inspect the startup log and private alert channel, and verify that `/source` points to the deployed public repository. Check enabled capabilities on a controlled test server:

- Membership: roster-based access, release, and transfer.
- Shoots: reaction joining, private chat visibility, and read-only archives for ordinary participants.

Avoid changing production members to test a release.

## SQLite driver replacement

The replacement uses Node's bundled SQLite in a worker and removes the npm `sqlite3` and tar install chain. Node 22 still marks its SQLite API experimental. The replacement preserves the SQLite file and WAL format, schema, paths, recovery markers, and migration records. It requires no data conversion. TVM completed its [production rollout](../deployments/tvm.md#sqlite-driver-rollout) on 2026-12-10. Other installations need their own release and backup.

Before a separately approved rollout:

1. Compare the release with the deployed commit. Do not include unrelated unreleased features or the setup-node Dependabot PR without explicit approval.
2. Require the clean install, checks, audits, container smoke test, and synthetic previous-driver round trip in [development checks](../development/testing.md#sqlite-driver-checks).
3. Record the candidate commit and image, Node and SQLite versions, current schema version, verified private backup, and previous known-good runtime.

For an approved cutover, stop the old bot completely. Preserve a consistent backup with committed WAL data. Retain UID and GID `1000` and mode `0600`. Start one replacement and run the startup, health, and controlled test-server checks above.

Synthetic tests show the previous `sqlite3@6.0.1` runtime can read writes from the replacement at the same schema version. For an approved rollback, stop the replacement and preserve its latest consistent database or backup. Verify schema compatibility before reopening it. Do not discard newer data just to change drivers. An earlier schema still requires its matching snapshot. See [backup and restore](backup-and-restore.md).

## Discord bot name and admin visibility

The Discord application name, bot account name, and server nickname are separate from project branding. TVM remains **TVM Bot**. Keep the existing account and installation. See [the TVM profile](../deployments/tvm.md) for server-specific access and the [permission reference](../reference/permissions.md) for general rules.

## Activating authoritative roster control

If you are upgrading a membership deployment from the legacy merged roster, back up first and follow [the authoritative-roster transition](../guides/membership.md#transition-from-legacy-rosters). Skip membership activation and CSV upload for shoot-only deployments.

## Health and monitoring

`/roster status` shows snapshot mode and version, inactive links, reconciliation progress, protected roles, failures, and health timestamps. Reconciliation logs aggregate JSON summaries without member data. An upload reply confirms database acceptance and queued synchronization. Check `/roster status` for completion.

The bot writes a heartbeat beside the database every 15 seconds, with file mode `0600`. For `tvm.db`, the file is `tvm.db.health.json`. The Docker health check requires:

- A heartbeat less than 60 seconds old and a ready, connected Discord client.
- Successful membership reconciliation less than two hours ago if membership is enabled. This also applies to legacy heartbeats without the membership flag.
- Successful shoot reconciliation less than five minutes ago if shoots are enabled.

The check uses no public HTTP endpoint. Configure hosting alerts: Docker's restart policy alone does not restart a running container that becomes unhealthy. Failed Discord writes retain ownership for retry. In shoot-only mode, use the heartbeat, logs, and private alerts in place of `/roster status`.

The alert channel must be a server text channel visible only to the bot, holders of the configured bot-admin role (Admin Team at TVM), the server owner, and Discord administrators. Startup and `discord:check` reject ordinary role or member access. Tighten channel overwrites before upgrading if necessary.

## Backup and restore

Follow [backup and restore](backup-and-restore.md). Use a SQLite snapshot that captures committed WAL data.

## Maintenance scripts

You can run the read-only `roster:check` while the bot is active. Before running `import-initial-roster.js`, `update-roster-roles.js`, or another database-writing script, stop the bot and back up. These scripts do not share the bot's membership lock. Supply the expected row count, then restart the bot and reconcile after the script finishes.

For routine updates, send the **complete current roster** to `/upload` and explicitly confirm the preview. The bot processes downloads and previews in arrival order. Only a preview of the current roster version can apply. Invalid uploads leave eligibility unchanged.

## Secret rotation

Never log or commit secrets.

- **Discord token.** If compromised, rotate the token in the Developer Portal, replace it in the deployment, and restart.
- **Resend credentials.** Create a replacement key and update every deployment that shares it. Confirm delivery to a controlled inbox with `/testmail`. For [TVM's shared key](../deployments/tvm.md#shared-email-credential), also verify TVM Shelf delivery. Revoke the old key after all delivery checks pass.
- **`VERIFICATION_CODE_SECRET`.** Stop the bot and generate a cryptographically random replacement of at least 32 characters. Update the deployment and restart. Existing challenges no longer validate. Email-based HMAC identities for rate limits and audits change across retention windows. Claims and roster entries remain intact.

Shoot-only deployments need neither membership secret.

## Troubleshooting and rollback

See [troubleshooting](troubleshooting.md) and [recovery guarantees](../architecture/persistence-and-recovery.md). Back up before startup applies migration 8 for free-text schedules. Keep database paths, volume names, migration metadata, and Discord recovery identifiers.

Never run the old and new bot concurrently. Stop the new bot before deploying the previous known-good commit. A runtime that predates migration 8 rejects a version 8 database. Preserve post-upgrade data for recovery and restore the matching pre-upgrade snapshot. Do not downgrade the schema in place.

The GitHub repository is `TheTexta/discord-shoot-manager`. The old `TheTexta/tvm-discord-bot` URL redirects. Coolify uses the new source URL and keeps its application UUID, service identity, and data volume. Discord remains **TVM Bot**. See the [rename record](../plans/project-rename.md).

## Production access

Follow [the permission reference](../reference/permissions.md) and [TVM's rollout policy](../deployments/tvm.md#production-access). Treat channel and role changes as separate operations. A source update does not authorize them.

## Changing capabilities or deployment copy

Check capability changes in a test server first. Stop the bot before changing its capability settings. To disable membership deliberately, set `MEMBERSHIP_ENABLED=false`, keep the explicit eligible roles and shoot resources, and restart one replica. Disabling membership neither offboards members nor deletes retained data. Before re-enabling it, restore the membership configuration and review the retained roster, claims, and role ownership. Startup resumes synchronization.

Put custom `UI_TEXT_PATH` files in the image or mount them read-only. The image includes the generic example. You can also store a custom override in the persistent configuration directory with appropriate ownership. Keep credentials out of wording files. Validate the rendered forms and commands before rollout. Overrides change wording without renaming the project or Discord bot.
