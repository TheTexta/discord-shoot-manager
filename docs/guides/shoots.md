# Shoot workspaces

The bot manages private shoot chats and leaves unrelated ticket channels alone. To enable shoots, use the [setup guide](setup.md) and [configuration reference](../reference/configuration.md).

## Create or edit a shoot

You need the configured `BOT_ADMIN_ROLE_ID` role (**Admin Team** at TVM) or Discord **Administrator** permission. The bot checks role IDs and permissions on every command, button, and form submission. Seeing a command does not mean you can run it. Denials are private.

1. Run `/shoot setup` in a server text channel. To invite crew immediately, add up to 70 user mentions to the optional `members` field. To update an existing shoot, run `/shoot edit` in its chat.
2. Click **Open form** in the private reply. Only the requesting admin can use the button, in the original channel, within 30 minutes and before a restart. Setup drafts also expire after 30 minutes. Run the command again if a form expires or becomes stale.
3. Enter the shoot name and location. Optionally fill in **Shoot date** and **Call time**, up to 200 characters each. Use text such as `next Friday`, `TBD`, or `around 6 pm`.
4. Choose a **Reaction joining window** and submit. Setup creates the private chat, pins a brief, and publishes a shared invitation. The creator becomes the organiser and keeps access. Editing updates the brief and invitation.

The bot trims leading and trailing spaces in schedule fields and displays the text as entered, without converting time zones. You can fill in either field by itself. Leave both blank to show **Unscheduled**. A blank call time does not mean noon.

Older shoots keep Discord timestamps that display in each viewer's time zone. The edit form fills the fields in `SHOOT_TIMEZONE` (`America/Toronto` by default). Leave the date and time fields unchanged to preserve the original timestamp while editing other details.

## Join or leave by reaction

React with 🎬 on the shared invitation to join the chat. Remove your reaction to leave. A reaction grants chat access and does not confirm attendance. If an admin invited you directly, removing your reaction does not remove your invitation.

You need a current eligible role or Discord **Administrator** permission. The bot checks role IDs when admitting members and synchronizing access. Bots cannot join. Email verification is not required. With membership enabled, the member, executive, and bot-admin roles qualify by default. An explicit `SHOOT_ELIGIBLE_ROLE_IDS` list replaces that default and is required in shoot-only mode. Include the bot-admin role if it should confer ordinary eligibility. A participant who loses eligibility loses participant access on the next sync. The organiser keeps access.

The window starts when the shared invitation first appears. Call time does not affect it. Choose **1 day** (default), **2 days**, **Week** (7 days), **Month** (30 days), or **Never** for no deadline. Editing the window recalculates the deadline from the first publication. Reopening does not reset it. Shoots from before this feature have no deadline until an admin edits the window.

At the deadline, reaction joining stops. The invitation updates on the next sync, usually within a minute. The chat stays open, reactions can still be removed to leave, and admins can add members directly. Deleting the invitation also stops reaction joining without removing existing participants.

## Manage the crew

Run these commands in the shoot chat:

- Use `/shoot crew` to see the private list. Both the list and the pinned brief show **Direct invitations** and **Joined by reaction**, or **None** for an empty group. Direct invitations take precedence when someone also reacts. The brief lists the organiser separately, updates with crew changes, and can shorten names to fit Discord's limits. The bot does not ping crew or list them in the shared invitation.
- Use `/shoot add user` to invite an eligible or invite-only member to an open shoot, even after reaction joining expires. A direct invitation grants access without a reaction. The 98-person limit includes the organiser and currently eligible participants. Inactive invitations do not use seats.
- Use `/shoot remove user` to remove a participant from an open or archived chat, even if they have lost eligibility. The bot removes the live 🎬 reaction before clearing saved participation, including any direct invitation. If reaction removal fails, stored participation stays unchanged. If channel sync fails after the change is saved, the bot retries. The organiser cannot be removed. Repeating removal for someone absent is harmless.

A removed member can react to rejoin if they still qualify and joining is open and below capacity. That reaction does not restore a direct invitation. An admin can also add them back to an open shoot. Production-access holders and Discord administrators keep role-based access after crew removal. The bot-admin role alone does not keep access.

To allow direct invitations for other roles, set `SHOOT_INVITE_ONLY_ROLE_IDS` to their comma-separated IDs. Members with only an invite-only role need an invitation for each shoot and cannot manage or join by reaction. A rejected reaction does not revoke a direct invitation. A member with an eligible role can still join by reaction. The bot never assigns or revokes invite-only roles.

## Archive or reopen a shoot

Run `/shoot close` in the shoot chat to move it to the archive category. Ordinary participants can read the archive but cannot post. Production-access holders, participating bot admins, and Discord administrators can still post. Run `/shoot reopen` in the archive to return the chat to the active category and restore posting for current participants.

Chats use explicit permission overwrites without copying category permissions. Ordinary participants cannot create threads. Assign and remove production access manually. It grants visibility across shoots, but no management authority or ordinary eligibility. See the [permission matrix](../reference/permissions.md) and [TVM production-channel policy](../deployments/tvm.md#production-access).

## Recover from missing resources or errors

The database stores shoot details, crew, and pending changes. Its default name is `tvm.db`. The bot checks shoots every minute and after startup, reconnect, member departures, access changes, and roster sync. Keep channel topic and message footer markers intact so the bot can [recover channels and messages](../architecture/persistence-and-recovery.md) after a lost response.

- **Missing brief.** The bot recreates a deleted pinned brief.
- **Missing invitation.** Editing, reopening, or restarting can republish it without pings or a new joining deadline. Routine sync does not. The bot deletes invitations 24 hours after closing, on the next pass. Failed deletions retry. For older closed shoots, the bot uses the last invitation edit time if available. Only reopening can republish after scheduled cleanup.
- **Missing shoot channel.** The bot reports the loss and never recreates the channel. On the next pass, including startup for an already-missing channel, it marks any surviving invitation **Unavailable**, removes the old channel mention, and disables reaction joining. Failed edits retry without sending a replacement invitation. The shoot details, crew, and archive deletion deadline stay saved. Updating the invitation does not resolve the missing-channel incident.

If a command reports that changes were saved, do not repeat it. The reply distinguishes a saved change waiting for sync, a completed change whose confirmation failed, and an action with no queued retry. Search the logs by incident reference. Invalid input and expired forms receive private feedback without an admin alert.

The bot logs failures immediately with the operation, incident reference, safe Discord request details, and source locations. Temporary background Discord or network failures alert after two unresolved minutes, even during reaction bursts. Permission and unexpected errors alert immediately. Each incident gets one alert and one recovery notice after that workflow succeeds. The bot tracks reaction cleanup separately and retries failed notifications. Restart clears incident history and resets the wait. See [troubleshooting](../operations/troubleshooting.md) and the [five-minute health threshold](../operations/deployment.md#health-and-monitoring).

The bot has no reminders, attendance tracking, production duty assignments, link fields, or shoot list command. Before enabling shoots in production, run the [test server checks](setup.md#confirm-behavior).
