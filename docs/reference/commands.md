# Command reference

The bot registers commands only in the configured server at the end of startup. It can answer an existing `/source` during startup. Management requires the configured bot-admin role or Discord Administrator permission. The bot rechecks on each command, button press, and form submission, regardless of command visibility.

## Always available

| Command   | Access   | Purpose                                        |
| --------- | -------- | ---------------------------------------------- |
| `/source` | Everyone | Public source repository for the deployed bot. |

## Shoots enabled

All shoot commands require management access and an accessible server text channel. See [shoot workflows](../guides/shoots.md).

| Command         | Options and purpose                                                                         |
| --------------- | ------------------------------------------------------------------------------------------- |
| `/shoot setup`  | Prepare a private form. Optional `members` accepts up to 70 member mentions.                |
| `/shoot edit`   | Edit shoot details or the joining window.                                                   |
| `/shoot crew`   | Privately list direct invitees and members who joined by reaction.                          |
| `/shoot add`    | Add an eligible or invite-only `user` (required) to an open shoot.                          |
| `/shoot remove` | Remove a `user` (required) from an open or archived shoot. The organiser cannot be removed. |
| `/shoot close`  | Archive the shoot as read-only for ordinary participants.                                   |
| `/shoot reopen` | Reopen the chat without resetting the joining window.                                       |

Setup and edit accept optional date and time text, up to 200 characters each, without format validation or timezone conversion. Leave both fields blank for **Unscheduled**. Editing other details preserves a legacy timestamp schedule.

Admins can invite members with a configured invite-only role. That role alone does not allow them to join by reaction.

## Membership enabled

| Command             | Access     | Options and purpose                                                 |
| ------------------- | ---------- | ------------------------------------------------------------------- |
| `/verify`           | Everyone   | Private verification by email and code.                             |
| `/upload`           | Management | Preview a complete roster replacement. Requires a `csv` attachment. |
| `/postverify`       | Management | Publish a verification button.                                      |
| `/testmail`         | Management | Send a test email to a controlled inbox. Requires `email`.          |
| `/roster status`    | Management | Snapshot mode and version, sync progress, and health.               |
| `/roster audit`     | Management | Recent aggregate changes.                                           |
| `/roster reconcile` | Management | Retry role synchronization.                                         |
| `/roster repair`    | Management | Repair roles on the linked account. Requires `email`.               |
| `/roster release`   | Management | Unlink the account and keep roster eligibility. Requires `email`.   |
| `/roster transfer`  | Management | Transfer the account link. Requires `email` and `user`.             |

With `MEMBERSHIP_ENABLED=false`, the bot skips membership command registration. Old verification buttons, email and code forms, roster confirmations, and stale membership commands get a private disabled response without any membership action. See [membership](../guides/membership.md) for saved actions and confirmations.
