# Office diagnostics and connection recovery

The operator reported disconnects, an unresponsive Connect button and duplicate invoices on another computer. Desktop 1.8.1 adds diagnostic evidence and corrects explicit relinking. The exact causes of the staff computer's disconnects and extra saved copies remain open until affected-PC logs are available.

## Verified code defect

The connection supervisor previously permitted only disconnected and error states. A direct adapter close such as an ended login changes its state to linkRequired. Clicking Connect called the same supervisor and returned without starting a connection. An explicit resume now permits linkRequired. Scheduled retry continues to wait for operator action in that state. Operator linking is still required if WhatsApp invalidated the session.

## Diagnostic behavior

Local files are beneath the app's private state folder in diagnostics. Four rotating JSONL files, each up to 1 MB, retain recent evidence by volume. A stable random support ID separates installations. Events include app health, connection attempts and numeric close codes, queue acceptance and repeated messages, download attempts and outcomes, physical-copy duplicate decisions and history/recovery outcomes.

The default office share is \\plusone-server\DCSWRepository\Whatsapp downloader logs. Each installation writes under its support ID. Automatic copies run about once per minute, and Support logs on Overview provides Send logs now. A bounded child process handles SMB, allowing collection and local recording to continue when the server is unavailable. Each transfer is limited to 10 seconds and one active attempt. The worker exports only four fixed filenames after revalidating each record.

Logs include computer name, application version, PID and UTC timestamps. Group, message, content, original filename and destination references are pseudonymized. Client labels, phone numbers, actual invoice names and paths, message bodies, document bytes, QR strings, credentials, raw exceptions and media URLs are excluded. Raw console/library output is not copied.

## Local checks

| Check | Result |
| --- | --- |
| Native regression including configuration, migration, recovery, deduplication and diagnostic fixtures | 192 passed |
| Direct adapter including transient/end-session codes and subsequent connection attempt | 6 passed |
| Hidden Overview/Activity regression, support transfer status and Send logs now | Passed |
| Explicit Connect from linkRequired, with scheduled attempts held | Passed |
| Exact-byte duplicate skipped within one group, separate copy for another group | Passed |
| Missing previous copy and same-name different-byte evidence | Passed |
| Persistent references, size rotation, fixed-file export and link rejection | Passed |
| Unexpected sensitive fields excluded before local logging and again before shared export | Passed |
| Single transfer, timeout configuration, unavailable-server fallback and process cancellation | Passed |
| Default share, existing config, explicit disable and invalid relative path | Passed |
| Authorized office-share probe using only a harmless share_probe event | Passed from development computer |
| Final-payload QA 1.8.0 to 1.8.1 upgrade | Passed with settings, records, sample file and startup preference retained |
| Final-payload fresh install, repeat upgrade and uninstall | Passed with retained data |
| Final payload/privacy, source matching and bundled binary publishers | 2,298 files and 49 source assets passed |

The probe used support ID 733a3f9e-ba6b-4231-a01f-ab25986cd436. It is a connectivity test record, not a staff incident. Fixtures otherwise use temporary folders or mocked transfer processes, with real sharing disabled for Demo and desktop startup fixtures.

Local evidence files are test-results/diagnostics-native.log, test-results/diagnostics-adapter.log and test-results/diagnostics-ui.log.

Installer evidence is in test-results/diagnostics-upgrade.log, test-results/diagnostics-fresh.log and test-results/desktop-gap-artifact.json. The first artifact publisher check inherited an incompatible PowerShell module environment. Running the existing verifier from cmd completed all signature checks successfully.

Final installer WhatsappDownloader-Desktop-Setup-1.8.1-x64.exe has SHA-256 a662db61cd51eb91b60370e7bb289bd11f62e91afa3a2f9fe77f8b63398077e7. Schema remains 6. The correction guarantees an explicit connection attempt from linkRequired, and operator linking may still be necessary when WhatsApp has invalidated a session.

## Staff acceptance

Update the affected computer, then confirm Support logs shows a support ID and a successful share transfer under the normal staff Windows account. The development-computer probe does not establish its permissions. Reproduce a harmless duplicate or connection issue and collect the support-ID folder with the incident time and installed version.

Exact-byte deduplication still requires the earlier group-local file to exist and match its stored hash. Moved or changed originals and different bytes can legitimately produce a new saved copy. The new evidence must establish which case occurred on the staff computer.

No operator account was linked or unlinked, and the installed production collector was not stopped by these checks. The installer remains unsigned.
