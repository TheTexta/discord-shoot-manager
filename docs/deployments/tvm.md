# TVM deployment profile

The latest rollout recorded here is the pinned crew display from `main` at `19486db`, deployed and verified on 2026-12-10. See the [2026-11-02 rollout record](../plans/project-rename.md#completed-rollout-evidence) for the repository rename. The channel observations below describe earlier checks.

## Pinned crew display rollout

After [CI passed](https://github.com/TheTexta/discord-shoot-manager/actions/runs/48663159460), Coolify deployed [`19486db`](https://github.com/TheTexta/discord-shoot-manager/commit/19486dbff0079955fe975a1b36ef90231535647a) at 23:45 UTC (`njy3dlt3ppc8uwtaqx4swkrn`). Read-only Discord requests confirmed that all 16 open or closed shoot briefs were still pinned at their saved message IDs. Each had separate **Direct invitations** and **Joined by reaction** fields. The reaction field listed crew on 13 briefs and showed the empty state on three.

The single replica passed all 19 setup checks and completed membership and shoot reconciliation. Stored participants, roster, claims, schema, and Discord references matched the private, server-only pre-release SQLite backup. The previous compatible runtime is `b6f7c11`.

## SQLite driver rollout

On 2026-12-10, TVM deployed `b6f7c112c0bfd89b09bd5162215df77d2ccc7032`. This release applied the [PR #19](https://github.com/TheTexta/discord-shoot-manager/pull/19) driver patch to the previous live `f4f1d91`. It excluded the intervening crew-display feature and setup-node PR. [Release CI](https://github.com/TheTexta/discord-shoot-manager/actions/runs/48661489521), the production-host image smoke test with networking disabled, and a synthetic round trip with the exact old runtime passed.

- SQLite's backup API captured the live database and WAL. After the old process stopped, the logical checksum of each table and of the schema matched the backup. Integrity and foreign-key checks passed. The owner chose server-only retention in the existing private `config/backups/` directory (UID/GID 1000, mode `0600`). The rollout created no off-host copy. To roll back to `f4f1d91`, follow the [same-schema rollback procedure](../operations/deployment.md#sqlite-driver-replacement).
- Coolify deployment `linvoi1g7bciigjq0i6dp8hp` finished at 22:27 UTC. One healthy replica ran Node 22.24.0 with bundled SQLite 3.54.1 and had zero restarts. The database kept schema version 8, WAL mode, and its original ownership and permissions. Migration history, roster, claims, shoot participants, and Discord references matched the backup.
- All 19 read-only Discord setup checks passed. The bot connected, completed membership and shoot reconciliation, and registered `/source`. No bot messages appeared in the private alert channel during verification. Acceptance did not exercise live invitations or member-role changes.

## Identity and configuration

- The project is Discord Shoot Manager. GitHub renamed `TheTexta/tvm-discord-bot` in place to `TheTexta/discord-shoot-manager`, retaining history and the repository ID.
- The Discord application and account remain **TVM Bot**. Preserve the application ID, bot ID and token, and server installation. A GitHub rename requires no new Discord bot or invite.
- The bot still supports `TVM_*` settings. Membership defaults to enabled. Wording comes from the root `ui-text.json` unless you configure an override.
- Edit forms prefill legacy timestamps in `America/Toronto`. New schedules accept literal date and time text.
- Keep the SQLite location, Compose service, and volume. Run one replica with persistent config and private alerts. Do not expose a public HTTP route.

Discord sets the application name, bot username, and server nickname separately. A server nickname can override the username. Earlier operations records show no TVM nickname. Verify the live settings before any change. Discord's [modify-current-user interface](https://docs.discord.com/developers/resources/user#modify-current-user) can rename the account. Generalisation did not require or make that request. Keep the token private.

## Shared email credential

On 2026-11-19 UTC, the owner approved replacing the shared Resend credential for TVM Bot and the new TVM Shelf deployment. The bot restarted, and a private check confirmed that the healthy process used the replacement. The owner received both sender test messages. Bot identity, sender, SQLite data, roster, and Discord permissions stayed the same.

The rollout did not revoke the old provider key or verify its revocation. Confirm revocation or revoke the old key if it is still present. In future rotations, update and test both the bot and Shelf before revoking their shared credential. Sharing the provider grants neither app's users administrative access to the other app. Keep credential values out of documentation and tool output.

## Membership and human visibility

General Member is the base tier. Editors and producers also get Executives (Producers & Editors), and roster admins also get Admin Team. The configured Admin Team role ID grants bot-management authority. The role does not grant Discord Administrator permission.

Manually assigned Admin Team members can lack General Member. Allow their intended access explicitly on member channels. The bot removes Unverified when the member has any other assigned role. Changing Unverified does not restore a missing channel allow.

Allow Admin Team **View Channel** on General Members and its member channels. Earlier checks recorded synchronized permissions for General Members, gm-discussion, and MEETING. Set an independent overwrite on learning-resources. Earlier checks also recorded that Pitches and all-things-production already allowed Admin Team. Preserve the separate editors, IT, archive, and private restrictions and unrelated overwrites. Check the current category and child-channel settings before making changes. See [Discord permissions](https://docs.discord.com/developers/topics/permissions).

Test accounts with Admin Team but no General Member, General Member alone, and no role or only Unverified. Administrative Access bypasses channel restrictions through Discord Administrator permission. The setup diagnostic does not audit all of these human access profiles.

## Production access

The separate **all production access** role has no server-wide permissions and sits below Admin Team and the bot. Set its ID with `PRODUCTION_ACCESS_ROLE_ID` or `TVM_PRODUCTION_ACCESS_ROLE_ID`. Assign and remove the role manually. Roster synchronization never manages it. The role allows viewing and posting across active and archived shoots and in TVM's Broadcast and Post Credits channels. It grants neither management authority nor ordinary shoot eligibility by itself.

Admin Team grants management authority. Without another access grant, its members see only the shoots they own or join. Discord administrators and the server owner bypass channel restrictions.

During the production-access rollout, startup replaced shoot-level Admin Team overwrites with production-access overwrites. Update ordinary production categories and independently configured children manually. Preserve unrelated production-group and member overwrites. Grant production access on active and archive categories too. Verify permissions after reconciliation. Generalisation does not authorize automatic server-wide permission repair.

See the [permission reference](../reference/permissions.md) for generic rules and [deployment](../operations/deployment.md) for hosting. Ticket Tool can continue managing unrelated tickets. TVM Bot leaves those channels alone.

## Service Request invitations

TVM approved admin invitations only for **Service Request**, role ID `1572769922470383748`. Configure:

```dotenv
SHOOT_INVITE_ONLY_ROLE_IDS=1572769922470383748
```

Keep Service Request out of `SHOOT_ELIGIBLE_ROLE_IDS`. Admins can invite its holders with `/shoot setup members` or `/shoot add user`. Service Request alone grants no reaction joining, management authority, or blanket shoot access. Holders who also qualify through General Member, Executives, or Admin Team retain those independent permissions.

The owner-approved rollout below set the variable in the production runtime only. Test with an ordinary account that holds only Service Request. Verify that direct invitations work, that the member cannot join or regain access by reacting, and that archives stay read-only for the member. The rollout did not create test shoots, change member roles, or exercise real member interactions.

## Shoot invitations and free-text rollout

- The owner approved publishing and deploying [`1747d1d`](https://github.com/TheTexta/discord-shoot-manager/commit/1747d1d9ca9a1b0a81f062ccfef083d091558aea). The release excluded unrelated local agent-skill files and `.env.local`. [Release-branch CI](https://github.com/TheTexta/discord-shoot-manager/actions/runs/44435304044) and [main CI](https://github.com/TheTexta/discord-shoot-manager/actions/runs/44435553833) passed lint, formatting, documentation checks, all 216 tests, the production dependency audit, the Linux image build, and the non-root container smoke test.
- The SQLite `.backup` snapshot at `/usr/app/config/tvm-pre-shoot-invites-20261119T011502Z.db` has mode `0600` and schema version 7. Verification included a SHA-256 read-back and a passing integrity check. The `.db.json` sidecar stores aggregate comparison hashes without row contents. This snapshot stayed on the volume. The rollout record does not establish an encrypted off-site backup.
- The rollout set production `SHOOT_INVITE_ONLY_ROLE_IDS=1572769922470383748` for the runtime only. Preview configuration and ordinary eligibility stayed the same. Read-only Discord inspection confirmed that Service Request was not an administrator role and was separate from membership and production-access roles.
- Coolify deployment `umpyrperdbi8d8xpuo7ilv8s` finished at `2026-11-19T01:16:33Z` with the exact release image. It kept the application UUID, single replica, persistent volume, consistent container name, and 30-second shutdown allowance. The container was healthy with zero restarts. The application health check passed after command registration.
- The production integrity check passed after migration 8. Read-only comparisons with the snapshot confirmed that the roster, claims, roster metadata, shoot details, resources, timestamps, and participants stayed the same. Only operational shoot revision counters advanced during synchronization. No existing schedule changed to text.
- Production `discord:check` passed all setup, privacy, and resource checks, including invite-only role existence. GET-only command inspection confirmed the same seven commands and updated invite-only wording. Deployed form and parser checks accepted literal date and time text and showed optional 200-character inputs. These checks did not create a shoot or write member data.
- Acceptance did not send test email, upload a roster, assign member roles, change channel policy manually, create a shoot, or test ordinary-account permissions. To roll back to a runtime before schema version 8, stop the new bot, preserve post-upgrade data, and restore the matching snapshot before starting the old bot. See [backup and restore](../operations/backup-and-restore.md).
