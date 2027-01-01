# Historical implementation notes

This historical record covers the initial rollout. For current behavior, see the [documentation index](../README.md) and [deployment instructions](../operations/deployment.md).

## TVM Discord email verification plan

### Goal

Run TVM's fork of [EmailVerify](https://github.com/lkaesberg/EmailVerify) on Coolify. A member privately enters their TVM roster email address and receives a one-time code at that address. A valid code grants General Member. Editors and producers also receive Executives (Producers & Editors), and admins also receive Admin Team. Student numbers play no part in lookup, verification, claims, or rate limits. A matching domain alone does not establish membership.

At the time, the bot's complete source was public at [TheTexta/tvm-discord-bot](https://github.com/TheTexta/tvm-discord-bot) and available through `/source`. Keep the real roster, credentials, and database out of Git. Preserve the upstream AGPL license and attribution.

### Progress as of 2026-10-01

- The email-only runtime, roster parser, claim database, administrator commands, Resend SMTP integration, Dockerfile, Compose example, and local tests were implemented. The repository retained the original EmailVerify code, but the running bot used the TVM entry point.
- The Discord credentials worked and the bot joined the TVM server. Server Members Intent, role hierarchy, Manage Roles, and private alert-channel access passed `npm run discord:check`.
- Cloudflare served the sending domain's DKIM and return-path records. Resend SMTP accepted a message from `verify@tvm.dextery.dev` to its delivery test address. Resend domain verification and delivery to a real controlled inbox still needed confirmation before inviting members.
- A Coolify Dockerfile application ran with a dedicated read-only GitHub deploy key, runtime secrets, and a persistent mount at `/usr/app/config`. The bot registered its email-based Discord commands.
- The F26 master file contained 103 data rows. Active roster version 2 held 102 unique addresses with role tiers: 67 GM, 24 Exec, and 11 Admin. It included 12 rows with no student number. It excluded the alternate address from row 74 because TVM had chosen row 15's address. The CSV stayed outside Git and was removed from the container after import.
- An encrypted SQLite copy was saved off server. It was decrypted into a temporary file to check integrity, roster count, version, and the role-ownership schema.
- Initial reconciliation affected existing General Member assignments. Every affected assignment was restored from Discord's audit trail and confirmed after deployment of the corrected runtime. The corrected bot tracked which roles it granted and preserved pre-existing assignments.

### Membership and verification rules

1. Import only current TVM members. The CSV requires `Email` and `Role` headers. The bot ignores other columns. Accept GM, Exec Editor, Exec Producer, and Admin. Trim and lowercase addresses for exact lookup. Before changing the active roster, reject empty or oversized uploads and any upload with malformed data, duplicate addresses, or unknown roles.
2. `/verify` and the verification button open a private email modal. Give the same generic response whether the address is listed or absent to protect roster privacy.
3. Limit requests per Discord account and submitted email, and cap sends server-wide. Use HMACs for short-lived rate-limit keys instead of storing raw submitted addresses.
4. For an active email, send a six-digit code to that address. Bind the code's HMAC to the Discord account, server, email, and roster version. The code expires after 15 minutes and allows at most five attempts.
5. Recheck the active roster and account claim before granting General Member and any matching Exec or Admin role. Each Discord account can claim only one roster email, and each roster email can be claimed by only one account. Only administrators can release or transfer claims.
6. Each complete roster upload replaces eligibility and role tiers. Reconcile only bot-owned roles. Preserve external roles and inactive identity links. The first complete upload replaces a legacy merged roster. Administrator release and transfer still work.
7. Administrators use `/upload` to import the CSV. Google Sheet edits require an upload until an authenticated sheet sync is configured.

### Deployment and rollout

1. Run `npm test`, `npm run roster:check -- /path/to/eligible-members.csv`, and `npm run discord:check`. Keep the roster CSV outside Git.
2. Confirm that Resend shows `tvm.dextery.dev` as verified. Send `/testmail` to a controlled inbox and check delivery and junk placement. Keep click and open tracking disabled for codes. See the [Resend domain guide](https://resend.com/docs/add-a-domain).
3. Keep one Coolify replica and no public HTTP route. Persist SQLite at `/usr/app/config/tvm.db` and continue encrypted off-server backups. See [Coolify persistent storage](https://coolify.io/docs/core/persistent-storage/storage-mounts/overview).
4. Pilot with administrators and a small set of roster addresses. Run `/roster status` and `/roster reconcile` until no role changes remain.
5. Post the verification button in the unverified channel. Use a normal Discord account to check that a valid roster email and code grant the correct roles. Check that an absent email, wrong code, or already claimed email grants no roles. Verify that unverified members cannot access member channels.
6. Verify that restart and redeploy preserve roster and claims. Confirm that `/source` opens without a GitHub login. Monitor Coolify logs and the private administrator alert channel.

### Acceptance checks

| Scenario                                        | Expected result                                                                                            |
| ----------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| Active roster email and correct code            | The bot grants General Member and any matching Exec or Admin role once.                                    |
| Email absent from roster                        | The bot sends no code, grants no role, and replies privately with a generic response.                      |
| Wrong, expired, reused, or stale-version code   | The bot rejects the code.                                                                                  |
| Second Discord account uses a claimed email     | An administrator must transfer the claim.                                                                  |
| Email omitted from an upload or tier downgraded | The bot removes or updates eligibility and removes obsolete bot-owned roles. External roles stay in place. |
| Invalid or empty roster upload                  | The previous active roster stays in place.                                                                 |
| SMTP or Discord role error                      | The bot alerts an administrator and does not report success.                                               |
| Restart, redeploy, and backup restore           | Roster and claims remain consistent.                                                                       |
