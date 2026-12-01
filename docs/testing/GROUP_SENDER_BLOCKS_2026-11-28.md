# Group-specific sender blocks

Desktop 1.8.0 implements PRD-FR-051 and TASK-035. Group controls accept up to 100 international numbers with a country code. The list belongs to one exact WhatsApp group ID.

## Local verification

| Check | Result |
| --- | --- |
| Native suite including migrations, recovery and backward compatibility | 187 passed |
| Direct receive adapter, including PN, alternate PN, LID lookup and legacy indexed sender identities | 5 passed |
| Headless Overview and Activity regression | Passed |
| Modal save, normalization, duplicate removal, validation, cancel, clear and narrow layout | Passed |
| Same sender blocked in one group and saved in another | Passed |
| Live, historical and manual retry entry points | Passed |
| Unresolvable sender held for restricted group before media retrieval | Passed |
| List changed during retrieval prevents publication | Passed |
| Disconnect during identity lookup retains accepted work and attempts | Passed |
| Schema 5 migration with an open WAL database, consistent snapshot and retained pending records | Passed |
| Persistent rules and invalid replacement retaining the previous list | Passed |
| API token, origin, group and input validation | Passed |
| Final payload privacy, source hashes and binary provenance | 2,296 payload files and 47 source assets passed |
| Final-payload QA 1.7.3 to 1.8.0 upgrade | Passed, retained group, saved attachment, settings and startup preference |
| Final-payload fresh 1.8.0 install, repeat upgrade and uninstall | Passed, new sender API available and operator data retained |

The local reports are in test-results/blocked-senders-native.log, test-results/blocked-senders-adapter.log, test-results/blocked-senders-ui.log and test-results/desktop-gap-artifact.json. Screenshots use fictional groups and numbers. Tests use disposable databases, session fixtures and registry keys outside Windows Run.

Installer reports are test-results/blocked-senders-upgrade.log and test-results/blocked-senders-fresh.log. The regular unsigned installer is WhatsappDownloader-Desktop-Setup-1.8.0-x64.exe, SHA-256 f7d8e55a1d51e7af03a1f5adf94cfc109cb373e616dc43cf0645776b1443a5d4.

The first dialog regression run toggled mobile emulation, which reloaded the test page. The fixture now resizes the open dialog without reloading. Another fixture used a positional selector for Remove link, which needed updating after adding the group action. The final hidden UI run passed.

## Behavior and limits

The current list is checked before media retrieval and again immediately before publication. A sender blocked in that group produces a reviewable failed record with its reason. An unresolved identity is held when the group has a list. These outcomes receive no automatic media retries. Remove a block and use Retry to reconsider a held record.

Saved files and their records are retained. Empty lists preserve existing behavior. Opaque WhatsApp LIDs are resolved through supplied phone aliases or the current authenticated mapping, with a five-second lookup bound. The app never interprets LID digits as a telephone number or identifies a sender through a contact name.

## Operator verification

Fresh or existing account linking was not performed for this feature. After updating one computer, configure one harmless sender in one group. Verify its attachment is held and the same sender's attachment in a second group is saved. Verify an allowed sender still saves in the restricted group. Clear the block and use Retry for the held record. Include an offline catch-up sample if required for the deployment.

The installer remains unsigned. Rollback to 1.7.3 requires the matching stopped-app backup because 1.8.0 uses schema 6.
