# Whatsapp downloader

Private source repository: [Rajat-Gupta-1/whatsapp-downloader](https://github.com/Rajat-Gupta-1/whatsapp-downloader). See [source-control instructions](docs/15_SOURCE_CONTROL.md) for exclusions and development workflow. Installed client data and release installers are not committed.

A local Windows tool that saves attachments from selected WhatsApp groups into separate client folders. Each computer has its own saved login, settings and download records. The collector runs independently of the browser control panel.

## Install and use

Use the regular installer in dist: **WhatsappDownloader-Setup-1.6.3-x64.exe**, with its matching SHA-256 file. QA/verification installers are installation-test fixtures and are kept outside dist. These unsigned candidates still need operator and independent-computer acceptance; see [current state](docs/06_CURRENT_STATE.md).

1. Run setup and accept administrator permission. The default is C:\Program Files\Whatsapp downloader. A coordinator can deliberately select non-admin installation with /CURRENTUSER.
2. Select setup's background-startup permission if wanted; it starts unchecked. When enabled, collection starts silently after this Windows user signs in, without opening a browser or shortcut. Windows policy may delay/disable startup.
3. Open the normal Whatsapp downloader shortcut and click Connect WhatsApp. Initial linking/relinking requires the account owner's phone through WhatsApp Linked devices. A valid saved session is reused later.
4. Refresh groups, search for one, assign its client name and an exclusive destination, then Save. Installed setup suggests Downloads/client-name; Save explicitly creates that validated suggestion, or Browse/type an existing folder.
5. Verify harmless samples in two selected groups. Review Download activity and unresolved failures. Leave groups Monitoring overnight if they should catch up the next day.

Closing the dashboard leaves collection running. **Stop inbox** ends the current run; permitted sign-in startup can start it again next time. Pause deliberately excludes that group's paused-period messages from normal collection. Remove link retains records/files/ownership; Unlink WhatsApp requires confirmation and normal account linking again.

To change an existing program folder or installation scope, Stop, back up, uninstall, then reinstall. Same-folder/scope updates retain operational data. Private data remains under %LOCALAPPDATA%\ClientInvoiceInbox for compatibility; client files stay at their assigned destinations. Do not distribute either that data folder or a linked session. See [installation/update details](docs/12_WINDOWS_DISTRIBUTION.md), [backup/rollback](docs/09_DEPLOYMENT_PLAN.md) and the local Help & updates page.

## Files, duplicates and recovery

- Full WhatsApp group IDs determine routing; labels and filenames do not. Current and historical folders cannot overlap across groups. Changing a destination never moves old files or already accepted work.
- All downloadable document/media formats are retained as bytes. Files are never automatically opened or executed. The tool does not classify invoices, perform OCR or integrate with accounting software.
- Live/recovery files go directly in the client folder. Explicit older-file requests use a YYYY-MM-DD to YYYY-MM-DD child folder. Previously accepted layouts remain compatible.
- Exact message IDs prevent repeated queue entries. SHA-256 checks actual bytes against still-existing originals **within one group**; the same bytes from different groups receive separate copies. See [duplicate criteria](docs/14_DUPLICATE_DETECTION.md).
- Download older files accepts at most **91 inclusive calendar days** from any start date, using WhatsApp message dates in the displayed timezone. It is the only explicit exception for pre-monitoring or paused historical dates.
- Normal recovery scans available history for persisted enabled periods after connection, periodically and on Check missed files. Checkpoints advance only after exposed eligible files are queued; incomplete scans retain earlier checkpoints. Accepted work survives restart.
- Temporary lookup/media failures have bounded quick attempts followed by up to eight delayed retry cycles by default. Activity shows scheduled retries and allows manual Retry. Identity/size/path/invalid-byte failures never bypass validation.

A powered-off PC catches up later where WhatsApp still exposes messages/media. Expired, deleted or unavailable files cannot be guaranteed; incomplete coverage and exhausted retries require review or sender resend. Edge or Chrome must be installed and allowed to run. Keep the computer awake and online for live collection.

## Source development

Read [AGENTS](AGENTS.md), [current state](docs/06_CURRENT_STATE.md) and the relevant [task](TASKS.md) first. Requirements and architecture live in [PRD](docs/01_PRD.md) and [TRD](docs/02_TRD.md); [documentation index](docs/README.md) links historical evidence and acceptance plans.

Source development requires Node22.13 or later; packaged runtime is pinned separately. Install locked dependencies with pnpm install --frozen-lockfile --ignore-scripts. For a fresh checkout, copy config/default-settings.json to config.json **only if no config exists**. Start with node src/main.js or node src/main.js --demo. Source defaults to3210; Demo uses3211 and isolated fictional data. Installed and source collectors must not contend for the same port. Existing source command launchers remain compatible.

Configuration is read at startup; defaults and validation are in src/configuration.js. Existing config files receive defaults for newer optional settings. Stop before editing settings. Do not commit config.json, sessions, downloaded attachments, databases or logs. No automatic updater or remote/multi-user service is included.

Useful verification commands:

~~~text
node --test
node scripts/verify-control-panel.js --security
node scripts/check-documentation.js
node scripts/measure-state-performance.js
~~~

Native tests and hidden UI checks use isolated temporary fixtures; they do not replace real WhatsApp UAT. Packaging uses scripts/build-windows-installer.ps1 and installer/client-invoice-inbox.iss, with clean allowlisted files, locked production dependencies and verified runtime/compiler identities. Never bypass Windows/browser restrictions to build or test.

## Code map

| Folder | Responsibility |
| --- | --- |
| src/whatsapp | Connection, detached message identity/media compatibility and bounded history access |
| src/services | Download publication, recovery, explicit imports, connection supervision and retry policy |
| src/storage | SQLite records/migrations, group folder ownership and safe paths |
| src/server | Loopback API/access checks and native folder selection |
| src/windows | Per-user startup preference/registration |
| public | Overview, Activity, shared authenticated controls, pickers and styles |
| installer | Native launcher/helpers, setup source and packaged instructions |
| scripts | Development, packaging and isolated verification tools |
| tests | Native client-isolation, compatibility, recovery, filesystem and security regressions |

[Latest cleanup review/test report](docs/testing/CODE_CLEANUP_2026-11-01.md) and [per-file decisions](docs/testing/CODE_CLEANUP_FILE_REVIEW_2026-11-01.csv) record the completed work. Previous release reports remain dated evidence, not proof of a newer build or broad production readiness.


Latest1.6.4 [connection recovery verification](docs/testing/CONNECTION_RECOVERY_2026-11-02.md) records fixed parent PID ownership, current-PC live samples/duplicates/background reconnect and installer checks. Operator browser overrides persist; selecting Chrome repaired this host Edge launch issue without deleting saved login. Pilot on one staff machine before wider rollout.


1.6.5 staff connection fix: Automatic now prefers installed Chrome, then Edge. Explicit configured paths are respected. When disconnected/error, choose a browser on the connection card and use Connect or Use browser & connect; the choice is saved without deleting login or client files. Packaged command files reopen the native collector instead of starting a duplicate Node process. Use the normal Start menu shortcut. A current-machine fresh default QR test does not certify another staff PC; pilot there before broader rollout.
