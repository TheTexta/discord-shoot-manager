# Permission reference

## Separate authority from visibility

| Profile                               | Manage bot and shoots           | Ordinary shoot admission                                         | View unrelated shoots | Post in archives                               |
| ------------------------------------- | ------------------------------- | ---------------------------------------------------------------- | --------------------- | ---------------------------------------------- |
| Eligible role                         | No                              | Yes                                                              | No                    | Read-only when participating.                  |
| Invite-only role                      | No                              | Direct admin invitation only, via setup or add.                  | No                    | Read-only when directly invited.               |
| Bot-admin role                        | Yes                             | Only if eligible. Membership-derived defaults include this role. | No                    | Yes, when participating.                       |
| Production-access role only           | No                              | No                                                               | Yes                   | Yes, through role-based access.                |
| Organiser                             | Only with management authority. | The organiser keeps access to their own shoot.                   | No                    | Depends on current admin or production access. |
| Discord Administrator or server owner | Yes, through Discord bypass.    | Yes, for human accounts.                                         | Yes, through bypass.  | Yes, through bypass.                           |
| Roleless or Unverified outsider       | No                              | No                                                               | No                    | No                                             |

Shoot eligibility depends on current Discord roles or Discord Administrator permission. Email verification is unnecessary. An explicit `SHOOT_ELIGIBLE_ROLE_IDS` list replaces the defaults. Production access and bot management use separate roles. Roster synchronization never assigns or removes production access.

`SHOOT_INVITE_ONLY_ROLE_IDS` requires a saved direct invitation per shoot for members who qualify only through these roles. They cannot join or rejoin by reaction. A member with an ordinary eligible role or Discord Administrator permission keeps that separate eligibility. Synchronization rechecks current roles in active and archived shoots. Invitations leave roster tiers and role ownership unchanged.

Private shoot chats use explicit channel overwrites instead of category permissions. Participants, the organiser, the bot, production-access holders, and Discord administrators can view them. Ordinary participants cannot create threads. In archives, they cannot post or send thread messages. Participating bot administrators and production-access holders can still post. The 98-participant limit counts the organiser and currently eligible participants. Inactive invitations do not count.

## Bot permissions

- Membership: Manage Roles and a role above all roles the bot assigns or removes, including Unverified. The bot protects pre-existing role assignments.
- Invitation channel: View Channel, Read Message History, Send Messages, Embed Links, Add Reactions, Manage Messages.
- Both shoot categories: View Channel, Read Message History, Send Messages, Send Messages in Threads, Add Reactions, Embed Links, Attach Files, Manage Channels, Manage Permissions (Manage Roles), Pin Messages.
- Alert channel: View Channel and Send Messages. Use an ordinary server text channel private to the bot, holders of the configured bot-admin role, the server owner, and Discord administrators.

The production-access role must have no server-wide permissions, allow manual assignment and removal, and sit below the bot. Shoot-only mode still needs Manage Roles for channel overwrites. Roles used only for admission need not sit below the bot because shoot management does not assign them.

## Checks and limitations

`npm run discord:check` uses GET requests only. It checks the token and application, Server Members Intent, configured roles, hierarchy for enabled membership roles, production-access role safety, bot access to the configured shoot resources, and alert-channel privacy. Startup repeats safety checks and then synchronizes resources.

A passing setup check does not establish effective access for each human account. Inspect independent child-channel overwrites as well as the categories. Test with ordinary accounts that lack the Administrator bypass. See [TVM's deployment profile](../deployments/tvm.md) for its manual policies. The [expanded human-access diagnostic](../plans/permission-diagnostics.md) is a proposal.
