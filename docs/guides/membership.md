# Membership verification and rosters

Membership is on by default and can run without shoots. Set [`MEMBERSHIP_ENABLED=false`](../reference/configuration.md) to stop membership work without revoking roles, deleting data, or affecting shoot privacy.

## Verify an account

1. Run `/verify` or click the published verification button.
2. Enter your roster email in the private form. A matching domain or a student number does not qualify you.
3. Click **Enter your code** and submit the emailed code. Codes expire after 15 minutes or five incorrect six-digit attempts. Request and send limits apply.

Each roster email links to one Discord account, and each account links to one email. The bot checks address format, roster availability, and request limits before it sends a generic reply. It checks eligibility and attempts delivery afterward. An unlisted email or delivery failure does not change the reply or reveal eligibility.

Administrators can publish the button with `/postverify`. To check delivery, use `/testmail` with a controlled inbox. SMTP acceptance does not prove inbox delivery.

On TVM, every tier grants **General Member**. `Exec - Editor` and `Exec - Producer` add **Executives (Producers & Editors)**. `Admin` adds **Admin Team**. Other deployments use the same tiers with their own role IDs and wording. The bot assigns **Unverified** to humans with no roles besides `@everyone` and removes it when they gain another role.

## Replace the complete roster

1. Prepare a CSV with `Email,Role` headers. Use `GM`, `Exec - Editor`, `Exec - Producer`, or `Admin`. Extra columns are ignored. Include 1 to 10,000 rows, no duplicate emails, and no more than 2 MiB.
2. Keep real rosters out of Git. Validate locally with `npm run roster:check -- /path/to/eligible-members.csv`.
3. Attach the **complete** CSV to `/upload`. Review the private counts for additions, omissions, tier changes, and demotions. Upload alone changes nothing.
4. Click **Replace entire roster** only if the CSV is complete and correct. Confirm as the same still-authorised admin in the original server and channel. To discard the preview, click **Cancel replacement**.
5. Check `/roster status` for role sync progress, protected roles, and failures. Confirmation means the database accepted the roster. Role changes run in the background.

The bot prepares previews in upload order and holds up to 20 in memory. Previews expire after 10 minutes, a restart, a new preview by the same admin, or a change in roster version. Invalid, cancelled, or expired previews leave the roster and codes intact. Each confirmed replacement increments the version, clears pending codes, and records aggregate changes in the audit log.

To offboard someone, omit their email from the next confirmed roster. Omission removes eligibility but keeps the account link. If the email returns, the member regains their current tier without a new code. The bot removes obsolete roles it owns. Review protected roles separately because they can still grant shoot eligibility or management authority. The bot ignores `TVM_AUTO_ROLE_REVOCATION`.

## Repair account links

- Use `/roster repair email` to restore missing roles for an active link. Use `/roster reconcile` to retry role synchronization across the server, including removals.
- Use `/roster release email` to unlink an account without removing roster eligibility. Use `/roster transfer email user` to move an eligible email's link to another account. See the [command reference](../reference/commands.md).

A failed reply does not undo a saved replacement, transfer, release, verification post, or accepted mail send. Check `/roster status`, `/roster audit`, or the relevant post, inbox, or logs. Do not repeat a saved action just to get a reply. Failed role removals keep their ownership record for retry. The bot never assumes it owns a role because the member holds it.

## Transition from legacy rosters

Migration 7 keeps the merged roster, account links, and ownership records. Roster synchronization does not revoke roles until the first confirmed complete replacement. The database cannot reconstruct the original CSV files.

Back up the database and deploy one replica. [Replace the complete roster](#replace-the-complete-roster) and check `/roster status` for the new version and role changes.

Rejoining members regain their current tier. See [persistence and recovery](../architecture/persistence-and-recovery.md) for how the bot handles a roster change during a sync.
