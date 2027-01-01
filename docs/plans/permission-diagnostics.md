# Proposal to check member access

This proposal has not been implemented or deployed. The investigation did not inspect or change production permissions.

## Current coverage and gaps

[`discord:check`](../../scripts/check-discord.js) checks the bot's setup and alert channel privacy. Operators still need to check member access to ordinary channels, Broadcast, Post Credits, and individual shoot chats and archives.

For example, an Admin Team member without General Member can lose access to a member channel even when the category allows access. A child channel can have its own permissions.

## Proposed checks

Add an optional read-only mode to `discord:check`. Keep the current defaults and startup checks. Operators would list channel and category IDs with the access they expect. Channel names and privacy settings alone cannot identify which channels the bot manages. Keep the report out of public Discord commands.

Evaluate these synthetic role profiles against each selected channel's actual overwrites:

| Profile                        | Member channels          | Shoot invitation                | Another shoot       | Joined active shoot  | Joined archive                    |
| ------------------------------ | ------------------------ | ------------------------------- | ------------------- | -------------------- | --------------------------------- |
| Roleless / Unverified          | Hidden                   | Hidden unless explicitly public | Hidden              | No participant grant | No participant grant              |
| GM / Exec                      | View as configured       | View, history, add reaction     | Hidden              | View, history, post  | View, history, no posting/threads |
| Admin Team without GM          | View as configured       | View, history, add reaction     | Hidden              | View, history, post  | View, history, post               |
| Admin Team + production access | View as configured       | View as configured              | View, history, post | View, history, post  | View, history, post               |
| Production access only         | Explicit policy required | Not automatically eligible      | View, history, post | Role-based access    | Role-based posting                |

Include members with both GM and Admin Team, conflicting role permissions, organisers, direct participant grants, and members who lost membership or production access. Report the server owner and Discord Administrator bypass separately. Neither account can verify ordinary access. Production access alone grants no management authority or membership eligibility.

For shoots, compare the channel overwrites and effective access with the shoot policy and saved participants. Use a read-only database connection or an operator's backup. Opening a live `Store` runs migrations.

## Correctness and privacy requirements

- Extend the [permission calculator](../../src/shared/channelPermissions.js) to explain each effective permission bit. Reading and posting require **View Channel**. Check dependencies on **Send Messages** and thread permissions.
- Check every selected child channel. Report counts and exclusions. Synthetic profiles cover only the listed role combinations. For an optional named account check, fetch its current roles and personal overwrites. Do not list all members by default.
- Report missing resources, denied access, rate limits, and network failures separately. Mark incomplete results **indeterminate**. Fetch roles and channels once per run. Limit concurrent requests and retries. Respect Discord's retry intervals.
- Never log tokens, emails, request bodies, or rosters. Keep reports with private channel or account data outside Git with file mode `0600`.
- Do not write to Discord or the database, register commands, or apply repairs. A suggested repair must identify the exact overwrite and preserve unrelated permissions. Applying it requires separate approval.

## Acceptance tests before enabling

1. Use synthetic Discord responses and an adapter that rejects every request except GET. Use no live credentials.
2. Check the profiles above, overwrite precedence, administrator bypass, archived and departed participants, and channels with shared or independent permissions.
3. Simulate HTTP 403, 404, and 429 responses and network failures. Check redaction and incomplete coverage reports.
4. Verify the results with representative accounts on a test server before any read-only production audit.
