# Development and testing

Use Node.js 22.13+ and `npm ci`. Preserve existing user changes and keep each change focused. See [contribution policy](../../CONTRIBUTING.md) and [architecture](../architecture/overview.md).

```sh
npm run check
npm audit --omit=dev --audit-level=moderate
npm audit
```

`check` runs ESLint, Prettier, documentation checks, and Node tests. `npm run docs:check` checks active-document Markdown conventions and relative file/heading links; it does not fetch external URLs or inspect secrets. `npm run format` formats repository content. Installed local agent-skill artifacts and inherited upstream docs are not project-formatting targets.

Tests use temporary SQLite databases and Discord/mail adapters, not live credentials. Cover legacy TVM environment variables and neutral aliases; membership+shoots, membership-only, and shoot-only modes; stale disabled interactions; explicit eligibility/invite-only/production/admin separation; role changes; literal schedule round-trips and length limits; additive schedule migration and unchanged legacy instants/timezone prefilling; validated partial copy overlays; health and shutdown. Existing roster privacy, ownership, preview/versioning, and lost-Discord-response regression suites remain required.

Shoot fixtures live under `test/helpers`. Lifecycle, forms, reactions, recovery, reliability, reporting, and permissions are separate suites. Synthetic diagnostic tests inject a request adapter that rejects non-GET methods. Live `discord:check` is read-only but needs credentials and is not a normal unit-test step. Starting the actual bot registers commands and may mutate Discord; do not use production tokens for automated smoke tests.

`shoot-clock.test.js` checks service-level form/draft expiry, admission, close, and success timestamps with an injected clock. `shoot-resources.test.js` exercises the explicit resource interface without a parent service, including exact cleanup/render deadlines and ambiguous republish recovery. `shoot-missing-invitations.test.js` covers unavailable invitations for new/existing missing shoots, edit failures/lost responses, absent and ambiguously published posts, preserved crew, unchanged other shoots, and original archive-cleanup deadlines. `membership-interactions.test.js` directly checks handled/disabled routing, authorization, verification delegation, and accepted administrative outcomes when confirmation fails. Existing runtime tests still verify generic acknowledgement ordering and bounded accepted-delivery shutdown.

## Container checks

```sh
docker build -t discord-shoot-manager:test .
docker run --rm discord-shoot-manager:test node scripts/check-container.js
```

The smoke check runs as the non-root runtime user and covers worker/bundled SQLite, migrations, private/writable persistence, membership and shoot-only storage/health, import-safe startup, and the retained SQLite backup/inspection CLI reading the database. There is no npm native addon, SQLite source build, or Node-header download. CI builds/checks the image separately from Node tests.

For a pre-existing root-owned data volume, back up first and arrange UID/GID 1000 ownership before deployment. A new volume is writable by the runtime user. Never use production recovery/permission changes as routine local verification.

## SQLite driver checks

Node.js 22.13+ provides the bundled `node:sqlite` API without a feature flag, but Node 22 still marks it experimental and emits a warning. The bot confines its synchronous API to a worker. CI tests both the minimum 22.13.0 version and current Node 22, keeps the production audit gate, and also runs the full dependency audit. Keep Node/container security updates current: npm audit does not audit Node's bundled SQLite.

`test/sqlite-database.test.js` checks result/binding/error compatibility, private file/WAL modes, PRAGMAs, FIFO isolation, rollback, five-second writer contention while the event loop remains available, drained/idempotent shutdown, failed initialization, and unexpected worker exit without write replay.

For an actual previous-driver round trip, prepare a separate checkout of commit `8af761e9b2215e0ec50b5256f2f017e71669c9ac` outside this checkout and install its locked dependencies with `npm ci --omit=dev`. Then run:

```sh
npm run test:sqlite-compat -- /path/to/isolated/previous-checkout
```

The script imports only the previous `Store`, creates a disposable synthetic database with `sqlite3@6.0.1`, reopens its committed WAL with the replacement, compares every schema definition/table row and connection policy, checks preserved ownership/pending verification/schedules/participants and transaction rollback, and reopens replacement writes with the previous driver. It checks integrity and removes its temporary database. No database fixtures are committed; no production data or Discord/SMTP credentials are used.

CI repeats this in a separate compatibility job. The old dependency tree deliberately represents the affected previous runtime and exists only in a disposable external fixture-writer directory; it is not in the application lockfile, audited application installation, or container. Never start that old bot or use this script with production data. Source tests and compatibility evidence do not authorize deployment; see the [rollout gate](../operations/deployment.md#sqlite-driver-replacement-rollout-pending).
