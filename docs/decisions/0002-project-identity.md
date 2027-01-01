# 0002. Discord Shoot Manager and TVM Bot

Accepted on 2026-11-02. The owner approved the repository rename, push, and rollout to the existing TVM deployment.

## Decision

Name the project Discord Shoot Manager and the package `discord-shoot-manager`. Rename the public `TheTexta/tvm-discord-bot` repository in place to `TheTexta/discord-shoot-manager` to retain repository history, issues, access, and the deploy key.

Keep **TVM Bot** as the Discord identity. Keep the same Discord application and token, Coolify application, service and volume names, database path, and checkout directory so existing installations and maintenance procedures continue to work. [Deployment and recovery contracts](../architecture/persistence-and-recovery.md) remain independent of project branding.

## Consequences

The rename required no reinstallation, credential rotation, or schema migration. Keep the old GitHub name unused so redirects continue to work. The [rollout record](../plans/project-rename.md) documents the public source update and production verification.
