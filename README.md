# Discord Shoot Manager

Organise shoots in a Discord server you run. The bot opens a private crew chat, pins the shoot details, and posts an invitation. Invite people directly or let eligible members join by reaction. Close the shoot to archive the chat or reopen it later. The archive is [read-only for ordinary participants](docs/reference/permissions.md).

The bot can also verify members by email and sync their Discord roles. Each organisation runs its own bot and SQLite database for one server. TVM runs it as [TVM Bot](docs/deployments/tvm.md).

## Run the bot on a test server

Use Node.js 22.13 or later, npm, and a dedicated Discord application. Keep production tokens and databases out of local tests. Never commit credentials or real rosters.

1. Copy one of these files to `.env.local`:
    - [Shoots only](examples/shoot-only.env.example). Keep `MEMBERSHIP_ENABLED=false` and list the roles that can join. You don't need a roster or email provider.
    - [Membership with optional shoots](.env.example). Prepare a complete roster, membership roles, Resend SMTP credentials, and a verified sending domain. Set `VERIFICATION_CODE_SECRET` to a random value of at least 32 characters.
2. Enable **Server Members Intent** in the Discord Developer Portal. Install the bot with the `bot` and `applications.commands` scopes. Leave **Message Content Intent** off.
3. Follow the [setup guide](docs/guides/setup.md) to configure the [roles and channels](docs/reference/configuration.md). Grant the [required permissions](docs/reference/permissions.md#bot-permissions) without granting **Administrator**. Place the bot above the roles it manages. For shoots, put the production access role below the bot and give it no server-wide permissions.
4. Run these checks in the repository root:

    ```sh
    npm ci
    npm run check
    npm run discord:check
    ```

`discord:check` makes authenticated GET requests to Discord. It checks the bot's access. Use test accounts to confirm who can read and post in private chats and archives.

**Starting the bot registers commands and can change Discord channels, messages, and roles.** Run `npm start` only when the test server is ready. Exported variables take precedence over `.env.local`. The database defaults to `./config/tvm.db`. Run only one process per token and database.

## Guides

- [Create a shoot, invite crew, and manage the archive](docs/guides/shoots.md)
- [Verify members and preview a roster replacement](docs/guides/membership.md)
- [Look up commands](docs/reference/commands.md) or [customise the bot's wording](docs/reference/configuration.md#wording-overrides)
- [Deploy the bot and rotate secrets](docs/operations/deployment.md), [restore a backup](docs/operations/backup-and-restore.md), or [troubleshoot a failed sync](docs/operations/troubleshooting.md)
- [Read the architecture notes](docs/architecture/overview.md), [run the tests](docs/development/testing.md), [contribute](CONTRIBUTING.md), or [report a security issue](SECURITY.md)

See the [documentation index](docs/README.md) for decisions, proposals, and deployment records.

## License and attribution

Discord Shoot Manager builds on [EmailVerify](https://github.com/lkaesberg/EmailVerify). Keep the [AGPL-3.0-or-later license](LICENSE) and upstream attribution. Publish the source of the deployed bot and link to it through `/source`. The [original EmailVerify docs](docs/upstream/README.md) are archived.
