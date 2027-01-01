# Development and testing

Use Node.js 22.13 or later. Run these commands in the repository root:

```sh
npm ci
npm run check
npm audit --omit=dev --audit-level=moderate
npm audit
```

Use `npm run docs:check` to check local links and heading anchors while editing. It skips archived pages and external URLs. It does not scan for secrets. `npm run format` rewrites files in place.

Use temporary SQLite databases and the [Discord fixtures](../../test/helpers) for automated tests. Cover the affected modes: shoots only, membership only, or both. Check new settings and their `TVM_*` aliases.

`npm run discord:check` needs a test token and makes read-only requests. Starting the bot can change Discord resources. Never use a production token for a smoke test.

## Container checks

```sh
docker build -t discord-shoot-manager:test .
docker run --rm discord-shoot-manager:test node scripts/check-container.js
```

The [smoke test](../../scripts/check-container.js) runs as the image's non-root user. It uses a temporary database. It cannot tell you whether the bot can write to an existing volume.

Before deploying to a root-owned volume, back it up and set its owner and group to `1000:1000`. Never change production permissions to run a local check.

## SQLite driver checks

Node.js 22 prints an experimental warning for `node:sqlite`. This is expected. Keep Node.js and the container image current. `npm audit` does not check the SQLite version bundled with Node.js.

To run the same compatibility check as CI, use a separate checkout of `8af761e9b2215e0ec50b5256f2f017e71669c9ac`. Keep its dependencies outside the current checkout and image. Never start that bot or give it production data or credentials.

1. Run `npm ci --omit=dev` in the separate checkout.
2. Return to this checkout and run:

    ```sh
    npm run test:sqlite-compat -- /path/to/isolated/previous-checkout
    ```

The [compatibility check](../../scripts/check-sqlite-compatibility.js) uses `sqlite3@6.0.1` to write a temporary database. The current driver reads the committed write-ahead log and writes more data. The old driver then reads those changes. The script checks schema, rows, connection settings, rollback, and integrity before removing the database.

Passing this check does not authorise deployment. Follow the [SQLite rollout procedure](../operations/deployment.md#sqlite-driver-replacement).
