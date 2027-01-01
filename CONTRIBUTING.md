# Contributing

For a small fix, open a pull request. Before changing a workflow, open an issue with the problem and the result you expect. Report [security issues privately](SECURITY.md).

Add a regression test for each bug fix. Use temporary databases and simulated Discord and mail responses. Keep credentials, real rosters, and databases out of commits and issue attachments.

Run the [development checks](docs/development/testing.md) before submitting. Include the container checks if you change the image. When a change affects configuration or recovery, check existing TVM installations as well as new ones.

Append a numbered migration for each schema change. Existing databases skip versions they have already applied, even if you edit the original migration.

Update the [operator docs](docs/README.md) when you change a setting or workflow. Flag any changes to roster replacement, inactive account links, role ownership, private channel access, or how the bot edits older schedules.

Contributions use AGPL-3.0-or-later. Keep copyright notices and attribution intact.
