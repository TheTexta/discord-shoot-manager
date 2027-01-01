# Project rename and rollout record

On 2026-11-02, the owner-approved rename and TVM rollout passed production checks. The existing public GitHub repository became [`TheTexta/discord-shoot-manager`](https://github.com/TheTexta/discord-shoot-manager) and kept repository ID `1398755756`. The project is **Discord Shoot Manager**, the package is `discord-shoot-manager`, and the Discord identity remains **TVM Bot**.

The in-place rename kept GitHub history, issues, and stars. TVM kept its Discord application ID, account and token, invite, nickname setting, and commands. The existing application still runs TVM Bot without a central backend service.

## Approved rollout checklist

1. Record the known-good commit, configuration, and backup. Reconcile local, user, and upstream changes.
2. Confirm name availability and approve the exact rename. The existing repository was renamed in place, remained public, and redirected from its old URL.
3. Update title, description, topics, package and lockfile metadata, README, contribution templates, CI labels, Docker source metadata, and the direct `/source` URL.
4. Update local remotes and Coolify's Git source. Verify deploy-key and webhook access. Keep the existing application UUID, service identity, persistent mount, and single-replica stop-before-start policy.
5. Before deployment, check the old and new GitHub URLs, source access without login, CI and image build, and controlled-server compatibility.
6. Roll back with compatible code and configuration and the matching database backup. Keep database names, migration metadata, volumes, `tvm:` interactions, and `TVM shoot …` recovery markers.

GitHub [redirects renamed repositories](https://docs.github.com/en/repositories/creating-and-managing-repositories/renaming-a-repository). Update references to the new URL and leave the old name unused to keep the redirects working. If you add reusable Actions references or Pages URLs later, check GitHub's exceptions. Retain AGPL-3.0-or-later, upstream attribution, and accessible source for the deployed version.

## Completed rollout evidence

- The release reconciled five newer upstream commits and retained verification and roster hardening, dependency fixes, and checkout and ESLint updates. It excluded local agent-skill artifacts.
- Runtime release [`e06dbf3`](https://github.com/TheTexta/discord-shoot-manager/commit/e06dbf3c0308e69056c4e07b719f244b7e9ea607) went to `main`. [Release-branch CI](https://github.com/TheTexta/discord-shoot-manager/actions/runs/41491782056) and [main CI](https://github.com/TheTexta/discord-shoot-manager/actions/runs/41492092616) passed lint, formatting, 27 active-document checks, all 201 tests, the production dependency audit, the Linux Docker build, and the non-root container smoke test.
- Coolify's existing Git source moved to the renamed repository. The same read-only deploy key stayed attached. The application, credentials, service identity, volume, and auto-deployment settings stayed the same. This rollout was started explicitly through Coolify.
- The private SQLite `.backup` snapshot at `/usr/app/config/tvm-pre-discord-shoot-manager-20261102T172849Z.db` has mode `0600`, UID/GID 1000 ownership, and a passing integrity check. It is a deployment rollback snapshot. The record establishes no new encrypted off-site backup policy.
- Coolify deployment `iznafjvbl9yrg3cbjwbdghlp` finished at `2026-11-02T17:33:35Z` on `e06dbf3c0308e69056c4e07b719f244b7e9ea607`. Container health and the application heartbeat check passed. The container had zero restarts and the logs showed no unexpected startup failures.
- Production `discord:check` passed every bot setup, privacy, and resource check. The Discord application and account stayed **TVM Bot**, the bot and application IDs stayed the same, and the nickname stayed unset. The same seven commands registered. `/source` resolved directly to the renamed public repository.
- Membership and shoots stayed enabled with Toronto time. The rollout kept one replica, the consistent container name, the 30-second shutdown allowance, and the `/usr/app/config` volume. The schema stayed at version 7. Read-only comparisons with the snapshot used deterministic ordering and confirmed that roster, claim, shoot detail and resource, and participant records stayed the same. No member data was published.

This documentation record followed the runtime deployment. Acceptance did not transfer a live membership claim, replace the roster, send a test email, create a shoot, or audit human-account permissions comprehensively. Automated fixtures cover those workflows. A real second-organisation installation remains separate work.
