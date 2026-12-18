# TVM deployment profile

Status: crew display on `main` at `19486db` deployed and verified on 2026-12-10. The [2026-11-02 rollout](../plans/project-rename.md#completed-rollout-evidence) and the human-channel policies below remain historical records.

## Pinned crew display rollout

Coolify deployed [`19486db`](https://github.com/TheTexta/discord-shoot-manager/commit/19486dbff0079955fe975a1b36ef90231535647a) at 23:45 UTC (`njy3dlt3ppc8uwtaqx4swkrn`) after [CI passed](https://github.com/TheTexta/discord-shoot-manager/actions/runs/48663159460). All 16 open or closed shoot briefs remained pinned at their saved message IDs. Each had separate **Direct invitations** and **Joined by reaction** fields: 13 had reaction-joined crew and three showed the empty state. Verification used read-only Discord requests.

The single replica passed all 19 setup checks and completed membership and shoot reconciliation. Stored participants, roster, claims, schema and Discord references matched the private server-only pre-release SQLite backup. The previous compatible runtime is `b6f7c11`.

## SQLite driver rollout

TVM deployed `b6f7c112c0bfd89b09bd5162215df77d2ccc7032`, the driver patch from [PR #19](https://github.com/TheTexta/discord-shoot-manager/pull/19) applied directly to the previous live `f4f1d91`. The intervening crew-display feature and setup-node PR were excluded. [Release CI](https://github.com/TheTexta/discord-shoot-manager/actions/runs/48661489521), the production-host image smoke test with networking disabled, and a synthetic round trip with the exact old runtime passed.

- **Recovery:** SQLite's backup API captured the live database and WAL. After the old process stopped, the logical checksum of every table and the schema matched the backup; integrity and foreign-key checks passed. The owner chose server-only retention in the existing private `config/backups/` directory (UID/GID 1000, mode `0600`). There is no off-host copy from this rollout. Rollback runtime: `f4f1d91`, following the [same-schema rollback procedure](../operations/deployment.md#sqlite-driver-replacement).
- **Runtime:** Coolify deployment `linvoi1g7bciigjq0i6dp8hp` finished at 22:27 UTC. One healthy replica, zero restarts; Node 22.24.0 with bundled SQLite 3.54.1. The database remains at schema version 8 in WAL mode with its original ownership and permissions. Migration history, roster, claims, shoot participants and Discord references matched the backup.
- **Discord:** all 19 read-only setup checks passed. The new process connected, completed membership and shoot reconciliation, and registered `/source`. No bot messages appeared in the private alert channel during the verification window. No live invitations or member-role changes were exercised as acceptance tests.

## Identity and configuration

- GitHub/project: `TheTexta/discord-shoot-manager` / Discord Shoot Manager. The original `TheTexta/tvm-discord-bot` repository was renamed in place, retaining history and its repository ID.
- Discord application/account identity: **TVM Bot**. Preserve the existing application ID, bot ID/token, and server installation. A future GitHub rebrand does not require a new bot or invite.
- Existing `TVM_*` settings remain supported; membership defaults enabled; wording remains in root `ui-text.json` unless an override is deliberately configured.
- Legacy timestamp edit-prefill timezone: `America/Toronto`. New schedules accept literal date/time text.
- SQLite location/Compose service/volume stay unchanged. Run one replica, no public HTTP route, with persistent config and private alerts.

Discord application name, bot username, and server nickname are separate settings. A server nickname can override the username. Earlier operations documentation recorded no TVM nickname; verify live settings before any future change. An account rename can use Discord's [modify-current-user interface](https://docs.discord.com/developers/resources/user#modify-current-user), but no such request is necessary or performed by generalisation. Keep the token private.

## Shared email credential

On 2026-11-19 UTC, the owner approved coordinated Resend credential replacement for this bot and the new TVM Shelf deployment. The bot was restarted and its healthy running environment privately checked against the replacement; the owner confirmed receiving both sender test messages. Bot identity, sender, SQLite data, roster and Discord permissions were unchanged. This rollout did not revoke or verify revocation of the old provider key; confirm revocation or revoke it if still present. Future rotation must update and test the bot and Shelf before revoking their shared credential; sharing the email provider does not grant Shelf or bot users administrative access to the other application. Keep credential values out of documentation and tool output.

## Membership and human visibility

General Member is the base tier. Editors/producers also receive Executives (Producers & Editors); roster admins also receive Admin Team. Admin Team grants bot-management authority by configured ID, not Discord Administrator permission.

Manually assigned Admin Team members may lack General Member. Member channels must explicitly allow their intended access. Unverified is removed when any other role exists; changing it does not repair missing channel allows.

The existing operational policy is: allow Admin Team View Channel on General Members and its member channels. General Members, gm-discussion, and MEETING were documented as synchronized; learning-resources needs its own independent overwrite. Pitches and all-things-production were documented as already allowing Admin Team. Preserve separate editors/IT/archive/private restrictions and unrelated overwrites. Verify actual state before applying anything; categories alone do not prove child access. See [Discord permissions](https://docs.discord.com/developers/topics/permissions).

Test Admin Team without GM, GM alone, and roleless/Unverified users. Administrative Access includes Discord Administrator bypass and is not evidence that ordinary role access works. The setup diagnostic does not audit all these human profiles.

## Production access

The separate **all production access** role has no server-wide permissions and sits below Admin Team and the bot. Configure its ID using the existing `TVM_PRODUCTION_ACCESS_ROLE_ID` or neutral alias. Assign/remove it manually; roster synchronization never manages it. It grants viewing/posting across active/archived shoots and TVM's Broadcast/Post Credits channels. It grants neither management authority nor ordinary eligibility by itself.

Admin Team alone retains management and access to its own/joined shoots, not blanket visibility. Discord administrators/owner bypass channel restrictions. During the earlier production-access rollout, startup replaced shoot-level Admin Team overwrites with production-access overwrites; ordinary production categories and independently configured children require deliberate manual policy updates. Preserve unrelated production-group/member overwrites, and grant production access on active/archive categories too. Verify after reconciliation; generalisation does not authorize automatic server-wide permission repair.

For current generic rules, use the [permission reference](../reference/permissions.md); for hosting, use [deployment](../operations/deployment.md). Ticket Tool may continue managing unrelated tickets; the bot does not edit those channels.

## Service Request invitations

The approved policy for **Service Request**, role ID `1572769922470383748`, is admin invitations only. Configure:

```dotenv
SHOOT_INVITE_ONLY_ROLE_IDS=1572769922470383748
```

Keep this role out of `SHOOT_ELIGIBLE_ROLE_IDS`. Admins can include its holders in `/shoot setup members` or `/shoot add user`. The role itself grants no reaction joining, management authority, or blanket shoot access. Holders who also have GM/Exec/Admin eligibility retain those independent permissions.

The production runtime-only setting is active following the separately owner-approved rollout below. Ordinary-account acceptance should still verify that direct invitations work, reaction-only joining is denied, removals cannot be undone by reaction, and archives stay read-only. This rollout did not create test shoots, change member roles, or exercise real member interactions.

## Shoot invitations and free-text rollout

- Owner approved publishing and deployment of release [`1747d1d`](https://github.com/TheTexta/discord-shoot-manager/commit/1747d1d9ca9a1b0a81f062ccfef083d091558aea). Unrelated local agent-skill files and `.env.local` were excluded. [Release-branch CI](https://github.com/TheTexta/discord-shoot-manager/actions/runs/44435304044) and [main CI](https://github.com/TheTexta/discord-shoot-manager/actions/runs/44435553833) passed: lint, formatting, documentation checks, all 216 tests, production dependency audit, Linux image build, and non-root container smoke.
- A SQLite `.backup` snapshot is retained at `/usr/app/config/tvm-pre-shoot-invites-20261119T011502Z.db`, with mode `0600`, schema version 7, SHA-256 read-back, and a passing integrity check. Its `.db.json` sidecar records aggregate comparison hashes without row contents. This is an on-volume rollback snapshot, not a claim of an encrypted off-site backup.
- Set production `SHOOT_INVITE_ONLY_ROLE_IDS=1572769922470383748` as runtime-only, without changing preview configuration or ordinary eligibility. Read-only Discord inspection confirmed the existing role is Service Request, is not an administrator role, and is separate from membership/production-access roles.
- Coolify deployment `umpyrperdbi8d8xpuo7ilv8s` finished at `2026-11-19T01:16:33Z`, using the exact release image. The original application UUID, single replica, persistent data volume, consistent container name, and 30-second shutdown allowance were retained. Final container status was healthy, with zero restarts; the application health check passed after command registration completed.
- Migration 8 passed production integrity checking. Read-only comparisons against the snapshot confirmed unchanged roster, claims, roster metadata, shoot details/resources/timestamps, and participant records. Only operational shoot revision counters advanced during synchronization; no existing schedule was rewritten into text.
- Production `discord:check` passed all setup/privacy/resource checks, including invite-only role existence. A GET-only command inspection confirmed the same seven commands and updated invite-only wording. Deployed form/parser checks accepted literal date/time text and exposed 200-character optional inputs without creating a shoot or writing member data.
- No live test email, roster upload, member role assignment, manual channel-policy change, shoot creation, or ordinary-account permission acceptance was performed. Pre-version-8 rollback requires stopping the new bot and restoring the matching snapshot before starting the old runtime; preserve post-upgrade data first. See [backup and restore](../operations/backup-and-restore.md).
