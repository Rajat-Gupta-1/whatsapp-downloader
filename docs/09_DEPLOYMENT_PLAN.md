# Deployment, migration, backup and rollback

Release status: not accepted for routine real-client operation until TASK-012/013 pass. One Windows operator; no hosting, service installer or scheduled task is part of this release.

## Prerequisites and configuration

Node >=22.13, installed Edge/Chrome permitted to execute, trusted writable local state and download root supporting hard links, Internet for WhatsApp and enough disk/memory for browser plus attachments. Use `config.json`; keep paths with spaces quoted in terminal commands. No cloud secrets are required. New optional recovery defaults preserve old configuration.

## Installation and startup

For the approved cross-computer packaging extension, see [Windows distribution](12_WINDOWS_DISTRIBUTION.md). The unsigned x64 test installer bundles Node/dependencies, installs per user and keeps private operational data outside program files. Current-computer lifecycle passed; clean second-PC validation is pending. The source-checkout procedure below remains supported. Do not run installed and source copies on the same port simultaneously or copy a linked account into a distribution payload.

Keep `package.json`, `pnpm-lock.yaml` and matching overrides together. Install with `pnpm install --ignore-scripts --frozen-lockfile`; existing launcher can use npm when needed. Source/diagnostic startup is Start Inbox.cmd; installed normal startup uses the Client Invoice Inbox shortcut. Demo is Try Demo.cmd and must show a demo banner. Never copy a real session into the demo directory.

## Before changing an existing installation

Stop the terminal process and allow its browser to close. Preserve a source snapshot separately from operational data. Back up config, `.local` and every current and historical client folder together to an operator-controlled private destination; copying a running WAL database's main file alone is not a consistent backup. Record original paths and version. A session backup grants account access; omit it and relink if it cannot be stored privately.

## Schema migration

The storage migration creates and integrity-checks an SQLite-consistent `before-v2` snapshot before upgrading a nonempty database to schema 2. Version-0 and version-1 fixtures are supported. It retains groups, paths, download records, periods and recovery state, and adds folder ownership/destination snapshots plus explicit import jobs transactionally. Unknown older pause periods are not reconstructed. A snapshot failure aborts migration. Do not delete pre-migration snapshots during initial UAT.

## Validation and release procedure

Run automated checks on fixture data. Start the target application; verify normal account link, actual group routing and real available-history behavior. Execute LIVE cases and document results. Confirm no sensitive operational files enter a source archive. Run local UI/keyboard checks and record open issues before declaring a release.

## Operator backup and restore

With app stopped, copy the full operational set to private storage. Test a restore to a separate location first: run SQLite integrity_check, compare expected group/download counts and sample saved file hashes, and confirm every current/historical root points to the intended restored files. Retain the original installation until validation succeeds. Copying files to a backup destination never implies permission to upload them to a cloud service.

## Rollback

Stop the new application. Retain its entire state/download set as a separate recovery copy. Restore the matching previous source/config and verified pre-migration database in a separate installation first. Version 1.0.0 cannot open schema 2; restore its matching verified pre-v2 database when rolling back. The old database cannot know about files accepted after migration; keep those newer files and reconcile them explicitly rather than deleting them. Do not run old and new versions against the same state folder. Relink if the restored session is unavailable. Re-run basic startup/folder checks before returning to operation.

## Release notes and known issues

Use CHANGELOG for delivered changes and current state for blockers. Browser launch, actual history visibility, real formats and operator restore remain release gates. Integration dependencies can change independently of this tool. Group volumes and resource sizing are unconfirmed; do not claim an unmeasured throughput.

## Schema 3

Version 1.2.0 migrates schema 0/1/2 to 3 after a verified before-v3 snapshot. Adds retained group-link state; no original files/groups/downloads are deleted. Rollback to 1.1.0 requires its matching pre-v3 backup in a separate location. Retain state plus all current/past folder roots.

## Version 1.3/schema 4

Before-v4 consistent snapshot protects layout metadata migration. Existing files/accepted work are not moved; new normal work is flat and new explicit imports use selected-date folders. Installed program location is unchanged; new groups suggest Windows Downloads/client-name, while existing mappings retain their roots. Native picker executable is bundled, hashed and requires Windows .NET Framework; source mode compiles it once during preparation. Rollback to 1.2 requires its matching pre-v4 snapshot, retained new files and a separate location.

31 October candidate changes: new all-user installs default Program Files with administrator-approved setup; per-user fallback remains. Ordinary runtime stays unelevated and operational data/cache/logs stay under each user. Existing install scope is preserved; changing scope requires stopped backup/uninstall/reinstall. Use Stop inbox before updating. Read the local /team-guide; distribute only approved installer plus checksum, pilot then update team register. No automatic internet updater.

1.5: after installation/upgrade run the normal app once as the operator (interactive Finish defaults to starting it). This registers only that operator's default-data-root normal app for quiet sign-in startup; source/demo/custom-data runs never register. Link/select groups once, leave groups Monitoring overnight, inspect catch-up statuses after next sign-in. Toggle startup off on Overview if desired. Saved-session errors retry after network availability. Actual Windows startup may be delayed/blocked by OS policy; no before-login service or security bypass. Uninstall removes only its exact current-user startup command; other profiles remove their own matching entries. Schema5 rollback needs matching pre-v5 consistent backup plus original attachments, not the newer live database.


## Current1.6 deployment

Use the WhatsappDownloader-Setup-1.6.0-x64.exe candidate and adjacent checksum. Stop, consistent backup and uninstall/reinstall are required when changing the existing program folder or scope to the default Program Files target; operational ClientInvoiceInbox data and client folders survive. Setup background permission starts unchecked, with a versioned choice applied by original-user configure-only launch during interactive setup; silent deployment needs a subsequent normal-user launch. Missing metadata fails closed. When allowed, collection starts after Windows sign-in without opening a page. Actual UAC/original-user and sign-in acceptance remain pending. No schema change since1.5, no new automatic updater. See [final verification](testing/INSTALLED_APP_VERIFICATION_2026-10-31.md).


1.6.1 ordinary installer directly requests administrator permission; use regular EXE without QA/verification. Explicit coordinator /CURRENTUSER fallback only. Fresh installation no longer relies on an unconfirmed prior location; actual records still protect relocation. See [setup test report](testing/SETUP_LOCATION_VERIFICATION_2026-10-31.md).


1.6.2 is behavior-preserving code cleanup with schema5/dependencies/data compatibility unchanged. Use the versioned regular installer/checksum after Stop/backup. Same-folder/scope upgrade tested in isolated QA identity; relocation still requires stopped uninstall/reinstall. No automatic operator installation performed. QA-only verifier now refuses regular staff installer. [Cleanup evidence](testing/CODE_CLEANUP_2026-11-01.md).


1.6.4 packages parent-PID identity correction; current operator1.6.3 is already working with backed-up explicit Chrome selection and retained saved login. Do not automatically interrupt it. Stop/back up before optional same-folder/scope update; custom browser configuration persists. Pilot updated installer on one staff machine and verify connect/sample before wider rollout. [Connection test evidence](testing/CONNECTION_RECOVERY_2026-11-02.md).

## 1.6.5 staff pilot

Use the regular1.6.5 installer and matching checksum. Stop/back up, retain program folder/scope, then open the normal shortcut and Connect. If needed choose Google Chrome and Use browser & connect. Preserve retained data/session. Confirm affected-PC QR, harmless save/duplicate and reconnect before wider rollout. Current-machine tests are documented in testing/STAFF_BROWSER_VERIFICATION_2026-11-03.md; they do not certify that PC.


## Desktop pilot1.7.0

Stop the source pilot and close its window, then install the Desktop pilot candidate in the same selected program scope/location on later upgrades. Setup defaults to Program Files and offers unchecked sign-in background permission. WebView2 Runtime is checked before installation. Use the Desktop pilot shortcut, review login/group destinations and verify a harmless sample. Saved pilot data survives uninstall. Apply manual coordinator updates with matching checksum. Actual sign-in and second-PC validation remain release gates.

## Desktop pilot 1.7.2 office update

Share the regular 1.7.2 installer and its checksum through the team channel. For existing desktop installations, stop the collector, close the app window and back up the local data and client folders. Run setup in the existing scope over the existing installation. Setup selects its recorded folder and preserves the existing startup choice. For a per-user installation, use the same Windows account and the existing explicit /CURRENTUSER option. Open the usual shortcut, confirm the version and check a sample attachment. First installations still begin with clean defaults and prompt for startup consent.

## Desktop 1.7.3 office installer

Use the WhatsappDownloader-Desktop-Setup-1.7.3-x64 installer and matching checksum for office distribution. The upgrade procedure above applies to 1.7.2 pilot installations. The existing program folder can still carry its original name, while the new shortcut and Windows app entry show Whatsapp downloader Desktop. A fresh setup uses the new program folder name. Existing client folders stay in place. Use Edit folder to point future downloads at a different validated destination.

## Desktop 1.8.0 sender rules

Use the 1.8.0 desktop installer over the stopped 1.7.3 installation with the same program folder and scope. Retain the stopped-app backup and client folders. The first start creates a consistent pre-schema-6 SQLite snapshot before migration. The previous 1.7.3 program requires its matching pre-upgrade database when rolling back. Configure Blocked senders separately on each intended group and verify an allowed and blocked harmless attachment. Empty initial lists preserve existing collection behavior.

## Desktop 1.8.1 support logging

Upgrade the stopped app in its existing scope and program folder. Version 1.8.1 continues schema 6. Under Support logs, confirm a support ID and successful transfer to the office share under the ordinary staff Windows account. Permission or network failure leaves a local fallback and a visible transfer result. After an incident, collect the installation's four JSONL files promptly and provide the approximate time and app version. Staff-PC connection and duplicate causes must be established from that computer's evidence.

## Desktop 1.8.2 protocol correction

Stop the app, close its window and run the newer setup over the same installation. Schema, account data, support ID and group destinations are retained. Open Connect WhatsApp and verify either saved-session readiness or a new QR. Phone linking is an operator step. On a subsequent failure, send Support logs again, which now include the selected protocol version and source.

## Desktop 1.8.3 readable names

Upgrade the stopped app in the existing program folder and scope. New downloads use the original safe basename with a five-character code before the extension. Older saved files retain their recorded names. Compare a harmless sample against Activity's Saved as field after upgrade. Existing schema 6, account data, groups and destinations are retained.
