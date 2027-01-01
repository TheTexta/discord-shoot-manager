# Architecture

Each Discord server has its [own bot](../decisions/0001-platform-scope.md), [configuration](../reference/configuration.md), and SQLite database. Operators can [turn off membership](../operations/deployment.md#changing-capabilities-or-deployment-copy) and keep running shoots. The database retains the roster, account links, and role ownership records.

## Runtime boundaries

`src/app` starts the membership and shoot services. Membership links email addresses to Discord accounts and manages roster roles. Shoots check current Discord roles. Members can join without verifying an email, and turning off verification keeps shoots private.

Management authority, shoot admission, and production-wide visibility are separate grants. Explicit shoot-channel overwrites keep access independent of category defaults, including when a channel moves to the archive. Crew names belong in the private brief. See the [permission reference](../reference/permissions.md).

The bot checks the email format, roster availability, and request limits first. It sends a generic reply before looking up the submitted address or sending mail. Otherwise, a delay or error could reveal whether the address is on the roster. Delivery alerts omit the address. Shoot diagnostics omit raw requests because they can contain credentials. See [troubleshooting](../operations/troubleshooting.md) for private alerts.

[Wording overrides](../reference/configuration.md#wording-overrides) let organisations use their own terms with the same source. The [text schema](../../src/shared/uiTextSchema.json) defines the placeholders that copy must preserve. [Recovery identifiers](persistence-and-recovery.md#shoot-lifecycle) are part of the stored state.

See [development checks](../development/testing.md) for tests and the [EmailVerify archive](../upstream/README.md) for upstream history.
