# Configuration reference

The bot reads environment variables at startup. `npm start` loads `.env.local` if present. Exported variables take precedence. Keep secrets out of Git. The [TVM example](../../.env.example) and [shoot-only example](../../examples/shoot-only.env.example) contain no credentials.

## Common and shoot settings

The neutral and legacy names are aliases. The bot trims values and treats blanks as unset. Startup fails if both aliases have different nonempty values. Identical values are accepted. Legacy names have no scheduled removal date.

| Setting                         | Legacy alias                        | Requirements and defaults                                                                                                                             |
| ------------------------------- | ----------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| `DISCORD_BOT_TOKEN`             | —                                   | Required. Keep secret.                                                                                                                                |
| `DISCORD_APPLICATION_ID`        | —                                   | Required application ID.                                                                                                                              |
| `DISCORD_GUILD_ID`              | `TVM_GUILD_ID`                      | Required server ID. Only interactions from this server are handled.                                                                                   |
| `DATABASE_PATH`                 | `TVM_DATABASE_PATH`                 | Defaults to `./config/tvm.db`. The heartbeat appends `.health.json` to this path.                                                                     |
| `MEMBERSHIP_ENABLED`            | —                                   | Literal `true` (default) or `false`.                                                                                                                  |
| `BOT_ADMIN_ROLE_ID`             | `TVM_ADMIN_ROLE_ID`                 | Required for bot management. Does not grant access to unrelated shoots.                                                                               |
| `ADMIN_ALERT_CHANNEL_ID`        | `TVM_ADMIN_ALERT_CHANNEL_ID`        | Required private server text channel.                                                                                                                 |
| `PRODUCTION_ACCESS_ROLE_ID`     | `TVM_PRODUCTION_ACCESS_ROLE_ID`     | Required for shoots. Separate from the bot-admin, membership, Unverified, and eligible roles. No server-wide permissions. Assign and remove manually. |
| `SHOOT_ANNOUNCEMENT_CHANNEL_ID` | `TVM_SHOOT_ANNOUNCEMENT_CHANNEL_ID` | Invitation text channel. Set all three shoot resource IDs or leave all unset.                                                                         |
| `SHOOT_CATEGORY_ID`             | `TVM_SHOOT_CATEGORY_ID`             | Active category. Must differ from the invitation channel and archive category.                                                                        |
| `SHOOT_ARCHIVE_CATEGORY_ID`     | `TVM_SHOOT_ARCHIVE_CATEGORY_ID`     | Archive category.                                                                                                                                     |
| `SHOOT_ELIGIBLE_ROLE_IDS`       | —                                   | Comma-separated role IDs. Required in shoot-only mode. With membership enabled, defaults to member, executive, and bot-admin role IDs.                |
| `SHOOT_INVITE_ONLY_ROLE_IDS`    | —                                   | Additional comma-separated role IDs for direct admin invitations. Defaults to empty. Does not grant reaction joining.                                 |
| `SHOOT_TIMEZONE`                | —                                   | IANA timezone for prefilling legacy timestamp schedules only. Defaults to `America/Toronto`.                                                          |
| `UI_TEXT_PATH`                  | —                                   | Optional partial JSON override. Absolute path or relative to the process working directory. Defaults to TVM wording.                                  |

The bot rejects `@everyone` as a configured role, duplicates within an eligibility list, invalid snowflakes, incomplete shoot settings, and conflicting role purposes. An explicit `SHOOT_ELIGIBLE_ROLE_IDS` list replaces the membership-derived defaults and does not add the bot-admin role automatically. Human Discord administrators bypass eligibility rules. Organisers keep access to their shoots. Bots cannot join. Production access alone grants neither management authority nor eligibility.

Invite-only roles grant admission only through direct invitations. Unverified and production-access roles cannot be invite-only. Startup and `discord:check` validate roles. Relevant role changes trigger shoot reconciliation. Roles used only for admission need not sit below the bot because it does not assign them.

Keep Service Request out of `SHOOT_ELIGIBLE_ROLE_IDS` if it must remain invite-only. See [TVM's deployment profile](../deployments/tvm.md#service-request-invitations) for the configured role ID and recorded rollout.

The supplied Compose service `tvm-verification` keeps its fixed database path `/usr/app/config/tvm.db` in the `tvm_data` volume. `DATABASE_PATH` applies to direct Node, Docker, or Coolify configuration.

## Membership-only requirements

The bot uses these settings only when membership is enabled. Missing mail configuration does not disable membership.

| Setting                    | Legacy alias             | Requirements and defaults                                                |
| -------------------------- | ------------------------ | ------------------------------------------------------------------------ |
| `MEMBER_ROLE_ID`           | `TVM_MEMBER_ROLE_ID`     | Required. Must differ from executive and bot-admin roles.                |
| `EXEC_ROLE_ID`             | `TVM_EXEC_ROLE_ID`       | Required.                                                                |
| `UNVERIFIED_ROLE_ID`       | `TVM_UNVERIFIED_ROLE_ID` | Optional. If unset, the bot safely finds or creates the Unverified role. |
| `VERIFICATION_CODE_SECRET` | —                        | Required random secret of at least 32 characters.                        |
| `SMTP_FROM`                | —                        | Required valid sender email.                                             |
| `RESEND_API_KEY`           | —                        | Required Resend SMTP credential.                                         |
| `SMTP_HOST`                | —                        | Defaults to `smtp.resend.com`.                                           |
| `SMTP_PORT`                | —                        | Defaults to `465`, the only supported port. Requires implicit TLS.       |

The roster accepts four tiers: `GM`, `Exec - Editor`, `Exec - Producer`, and `Admin`. The bot ignores the retired `TVM_AUTO_ROLE_REVOCATION` setting.

Stop the bot and back up the database before running scripts that write to the roster. These scripts require membership, a server ID, the database path, and the verification secret.

Disabling membership stops membership checks and cleanup. The bot keeps rosters, claims, and assigned roles. Pending codes still expire at their original deadline. Review the roster and claims before you turn membership back on. The bot then resumes expiry checks and role sync.

## Wording overrides

`UI_TEXT_PATH` overrides individual values in nested sections of [`ui-text.json`](../../ui-text.json). Omitted values keep their defaults. The bot loads the file once before Discord login. Restart or redeploy after edits.

Start with the [generic wording example](../../examples/generic-ui-text.json). The root file contains TVM's defaults. Change values only. The bot rejects unknown keys or sections, non-string values, missing or extra placeholders, and values that exceed Discord component limits. Named placeholders must match [`uiTextSchema.json`](../../src/shared/uiTextSchema.json).

`roles.unverified` changes the displayed name only. Without `UNVERIFIED_ROLE_ID`, the bot finds or creates the managed role using the base file's name. Set that ID if you rename the existing role.

```json
{
    "shoot": { "setupTitle": "Create a studio shoot" },
    "alerts": { "message": "[Studio Bot] {message}" }
}
```

Schedule forms use `shoot.dateLabel` and `shoot.timeLabel` in all timezones. Remove strict-format or noon instructions from existing overrides. The bot accepts `shoot.invalidTime`, `shoot.zonedTimeLabel`, and `shoot.zonedInvalidTime` for compatibility but no longer uses them. Keep rendered modal labels within Discord limits. To update verification post wording, publish a new post. Keep recovery markers, component identifiers, and database metadata unchanged.
