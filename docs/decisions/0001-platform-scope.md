# 0001. One bot per Discord server

Accepted for local implementation on 2026-11-02. Production rollout had separate approval.

## Decision

Each organisation runs its own Discord application with a separate token, configuration, and database. Operators can set role and channel IDs, timezone, and wording without changing the source.

Operators can enable shoots, membership, or both. Membership stays on by default to preserve existing access policies. The decision excluded a shared hosting service, plugin framework, and web dashboard.

## Compatibility

Supporting other organisations required no schema change. Existing installations kept their paths, environment variables, [recovery identifiers](../architecture/persistence-and-recovery.md), roster privacy, role ownership, and [channel permissions](../reference/permissions.md). Run one replica. Keep the deployed source public and retain the [AGPL license and upstream attribution](../../README.md#license-and-attribution).

The initial decision deferred project and repository naming changes. [Decision 0002](0002-project-identity.md) superseded that hold and kept TVM's Discord identity.

## Consequences

Organisations own their deployments and backups. The optional membership capability keeps the existing roster tiers. Reminders, attendance, and production responsibilities were outside scope. See the [implementation record](../plans/generalisation.md) for rollout status.
