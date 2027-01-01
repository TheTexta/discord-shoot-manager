# Support for other organisations

TVM deployed phases 1 through 3 with the [repository rename](project-rename.md). [Decision 0001](../decisions/0001-platform-scope.md) set the scope. [Decision 0002](../decisions/0002-project-identity.md) covered the rename.

1. The [documentation index](../README.md) separates operator instructions, TVM policy, proposals, and historical records.
2. Operators can [configure](../reference/configuration.md) eligible roles, management, production access, timezone, and wording independently. The bot kept TVM defaults and rejects conflicting aliases.
3. `MEMBERSHIP_ENABLED=false` lets operators run shoots without email or a roster. The bot rejects old membership interactions privately. Shoot cleanup, role updates, recovery, and shutdown still run.
4. Automated tests cover isolated installations. A second organisation still needs to verify its own setup on a test server. The owner approved production rollout only for TVM.
5. The [approved rollout](project-rename.md) renamed the existing GitHub repository to `TheTexta/discord-shoot-manager`. Discord kept the name TVM Bot.

The release kept the existing data, schema, identifiers, database filename, service, and volume. The [automated checks](../development/testing.md) cover compatibility and operation without membership. Live Discord settings require a separate check.

## Local checks on 2026-11-02

These checks predate the rename and deployment approval:

- `npm run check` passed lint, formatting, 26 active-document checks, and all 201 tests.
- `npm audit --omit=dev --audit-level=moderate` reported no vulnerabilities.
- The expanded smoke script passed locally as a non-root user. It used isolated temporary SQLite files to check persistence and health with membership enabled and disabled.
- The local Docker daemon was unavailable. CI kept its image build and container smoke checks.
- No live Discord test-server acceptance, production change, push, deployment, or rename had occurred at this checkpoint. See the [rollout record](project-rename.md) for later evidence.
