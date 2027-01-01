# Troubleshooting

## Startup and configuration

- **Conflicting aliases.** Set only one name or give both names the same value. Blank values count as unset.
- **Missing email settings.** Membership defaults to enabled. Configure it fully or deliberately switch to shoot-only mode with explicit eligible roles and shoot channels.
- **Invalid timezone.** Use an IANA zone such as `America/Toronto` or `Europe/London`.
- **Invalid wording override.** Check `UI_TEXT_PATH`, allowed keys, exact placeholders, and the length of rendered Discord components. Do not edit recovery markers.
- **Missing or unsafe role or channel.** Check the actual IDs, bot role hierarchy, [permissions](../reference/permissions.md), and private alert-channel access. Do not grant Administrator to fix a role or channel policy.

`npm run discord:check` uses GET requests to check the bot's access. Check actual member accounts and individual channel permissions separately. The [proposal to automate these checks](../plans/permission-diagnostics.md) is still open.

## Membership and saved actions

Failed role changes keep claims and role-ownership flags for `/roster repair` or reconciliation. Check `/roster status` and `/roster audit` instead of repeating a transfer, release, or replacement after a failed reply. A failed reply does not undo a saved action. If both confirmations fail, check the logs and saved state first.

The bot sends a generic reply before checking email eligibility or sending mail. Delivery failures alert operators and leave that reply intact. Do not infer roster absence from a missing email. SMTP requests have timeouts. SMTP acceptance does not prove delivery. Use `/testmail` and check a controlled inbox and its junk folder.

In shoot-only mode, old membership commands, buttons, and modals get a private disabled response. The bot stops registering membership commands but leaves existing posts in place. Retained rosters, claims, and roles are expected. Do not remove them as part of disabling verification.

## Shoot incidents

The bot synchronizes shoots each minute and after reconnecting. Access changes and member departures also trigger checks. Abandoned drafts expire after 30 minutes. The bot clears them at startup and hourly. Keep channel-topic and message-footer markers intact.

Search structured events by `reference`. Transient background Discord or network failures log immediately and alert after two unresolved minutes. Permission failures and unexpected operational errors alert immediately. Logs include status, Discord code, method, sanitized route template, and source frames. They exclude arbitrary exception text, request bodies, tokens, and emails.

Alerts cannot ping roles or members. The cooldown starts after delivery succeeds, so failed deliveries can retry. Restarting the bot resets incident history and grace periods.

A successful permission sync does not resolve a deleted-channel incident or an independent cosmetic cleanup failure. The bot can recreate a missing brief. It reports a missing shoot channel without recreating it. Do not repeat setup after a saved or pending response. See [recovery guarantees](../architecture/persistence-and-recovery.md) and the [shoot guide](../guides/shoots.md).

## Health and rollback

Check container health, the heartbeat, logs, and private alerts. Shoot-only mode has no `/roster status`. See [health and monitoring](deployment.md#health-and-monitoring) for freshness thresholds and Docker restart behavior. Configure hosting alerts.

Follow [backup and restore](backup-and-restore.md) before rollback. Never overlap old and new replicas.
