# Discord Shoot Manager docs

## Run a server

- [Set up the bot](guides/setup.md)
- [Organise or join a shoot](guides/shoots.md)
- [Verify members and replace the roster](guides/membership.md)
- [Check permissions](reference/permissions.md), [configure the bot](reference/configuration.md), or [look up a command](reference/commands.md)
- [Deploy the bot](operations/deployment.md), [back up and restore the database](operations/backup-and-restore.md), or [troubleshoot problems](operations/troubleshooting.md)
- [Check TVM Bot's settings and deployment history](deployments/tvm.md)

## Work on the bot

- [Contributing](../CONTRIBUTING.md) and [testing](development/testing.md)
- [Architecture](architecture/overview.md) and [persistence and recovery](architecture/persistence-and-recovery.md)
- [Platform scope](decisions/0001-platform-scope.md) and [project identity](decisions/0002-project-identity.md)
- [Proposed checks for member access](plans/permission-diagnostics.md). The bot does not run these checks yet.

## Release history

- [Support for other organisations](plans/generalisation.md) and [the repository rename](plans/project-rename.md)
- [How TVM handled invitations for missing shoot chats](deployments/tvm-missing-invitations-20261124.md)
- [Initial rollout](archive/initial-rollout.md) and [original EmailVerify docs](upstream/README.md)

## Update the docs

Put tasks in guides, settings and commands in the reference, and deployment procedures in operations. Link to the relevant page instead of copying tables. Label proposals and historical records. Only claim a release reached production when you have deployment evidence.

Use fictional examples. Keep secrets, rosters, databases, and private account or channel reports out of the docs.
