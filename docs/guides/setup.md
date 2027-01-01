# Set up a deployment

Use Node.js 22.13+, npm, and a dedicated Discord application and bot for one server. Test with a separate server, token, and database. Run one replica per database and token.

## Choose capabilities

- For **membership**, use [`.env.example`](../../.env.example). Membership defaults to enabled and needs membership roles, a complete roster, Resend SMTP credentials for a verified sending domain, and a random `VERIFICATION_CODE_SECRET` of at least 32 characters. Shoots are optional.
- For **shoots only**, use [`shoot-only.env.example`](../../examples/shoot-only.env.example). Keep `MEMBERSHIP_ENABLED=false` and list eligible roles in `SHOOT_ELIGIBLE_ROLE_IDS`. You do not need a roster, an Unverified role, SMTP, or a verification secret.

Copy the example to `.env.local` and fill in the [required settings](../reference/configuration.md). Enable shoots, membership, or both. Missing mail settings do not disable membership. Keep secrets and real rosters out of Git.

## Prepare Discord

1. Enable **Server Members Intent** in the Discord Developer Portal, even for shoot-only deployments. Leave **Message Content Intent** off.
2. Install the bot with the `bot` and `applications.commands` scopes.
3. Create a private server text channel for alerts. Limit reading to the bot, the configured bot-admin role, the server owner, and Discord administrators.
4. If you use membership, grant the bot **Manage Roles** and place its role above the membership and Unverified roles.
5. If you use shoots, create an invitation text channel and separate categories for active and archived shoots. Let eligible members read and react in the invitation channel. Create a separate production-access role below the bot with no server-wide permissions.

Follow the [permission reference](../reference/permissions.md). The bot needs **Manage Roles** for shoot channel overwrites even in shoot-only mode. Do not grant the bot **Administrator**.

If you use shoots, set these IDs in `.env.local` or in the deployment environment:

```dotenv
SHOOT_ANNOUNCEMENT_CHANNEL_ID=
SHOOT_CATEGORY_ID=
SHOOT_ARCHIVE_CATEGORY_ID=
PRODUCTION_ACCESS_ROLE_ID=
```

Set all three channel and category IDs to enable shoots or leave all three unset. The corresponding legacy `TVM_*` aliases still work.

## Check setup and start the bot

From the repository root, install dependencies and run the checks:

```sh
npm ci
npm run check
npm run discord:check
```

`discord:check` uses authenticated GET requests to check the bot's access. It needs no SMTP credentials or verification secret. It cannot confirm access for every account.

Startup registers commands and can create or update Discord resources. After the checks pass, run `npm start` with the test server's configuration. Restart or redeploy when you enable or disable shoots or membership.

## Confirm behavior

- For [shoots](shoots.md), test creation, reaction joins and leaves, and access after a direct invitee removes their reaction. Check that outsiders cannot read chats, ordinary participants can read archives but cannot post, and production access is separate from management.
- For [membership](membership.md), test the generic verification reply and roster preview and confirmation with synthetic addresses you control.

## Set wording and the legacy schedule timezone

To change wording without a fork, copy the [generic override example](../../examples/generic-ui-text.json), edit the values you need, and set `UI_TEXT_PATH`.

Set `SHOOT_TIMEZONE` to a valid IANA zone for editing legacy timestamp schedules. Keep `America/Toronto` for existing TVM setups. New schedule entries use literal text.

Follow the [deployment guide](../operations/deployment.md) before hosting the bot.
