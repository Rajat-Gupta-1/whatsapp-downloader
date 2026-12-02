# Readable attachment filenames

Desktop 1.8.3 implements PRD-FR-055 and TASK-038. New filenames preserve the safe original stem and extension with a five-character uppercase alphanumeric suffix before the extension, for example Invoice 123_A7K2P.pdf.

## Behavior

The downloader sanitizes the sender's original name using the existing path-safety function. It chooses an unused suffix with a bounded collision loop, then writes the relative path into the existing pending download record before physical publication. A retry or restart reuses that reservation. Different bytes at a reserved path cause a reviewable failure without overwrite.

For older pending records without a reserved path, the worker checks for the prior timestamp/full-message-hash filename so a crash publication from an earlier version can be recovered. Previously saved records and filenames are retained. Per-group byte deduplication still runs before a new filename is selected. The data model and schema remain unchanged.

Activity shows the original filename and actual saved basename so operators can compare the downloaded folder with saved and duplicate outcomes.

## Local checks

| Check | Result |
| --- | --- |
| Native regression including migration, backups, recovery and group isolation | 195 passed |
| Direct adapter and protocol regression | 10 passed |
| Original stem, extension and five-character suffix | Passed |
| Forced suffix collision chooses a different name and retains both files | Passed |
| Crash after publication reuses the durably reserved name | Passed |
| Old-format crash publication recovered without an additional copy | Passed |
| Conflicting reserved filename fails without overwrite | Passed |
| Activity original and Saved as display, including short suffix | Hidden UI passed |
| Final-payload QA upgrade from 1.8.2 | Passed with retained data, files and startup preference |
| Fresh install, repeat upgrade and uninstall | Passed with retained operational data |
| Payload privacy, source matching and bundled binary provenance | 2,299 files and 50 source assets passed |

Evidence is in test-results/readable-filenames-native.log and test-results/readable-filenames-adapter.log. Fixtures use disposable folders and databases. The source snapshot was created before edits. No operator files were renamed or inspected.

Additional evidence is test-results/readable-filenames-ui.log, test-results/readable-filenames-upgrade.log, test-results/readable-filenames-fresh.log and test-results/desktop-gap-artifact.json. Final unsigned installer SHA-256 is 651fd169d8a15ab05a47ae29da4decca4039498a1703e54d33300c5fa11bd57c.

## Operator acceptance

After updating, send a harmless document with a recognizable filename. Compare the original and Saved as names in Activity with the client folder. Repeat the same bytes to verify Duplicate skipped, then send different bytes under the same name and verify a separate short suffix. Historical imports use the same name format under the selected date-range folder.
