# Standalone gap corrections, 5 November 2026

Version 1.7.0 is a separate unsigned Desktop pilot installer. TASK-032 remains TESTING for live acceptance and a second computer. The source-only snapshot before these changes is recorded in the private build evidence.

## Automatic catch-up

The prior adapter indexed append deliveries and history batches, but emitted only live notifications into the normal downloader. The ready scan could finish before the remaining history arrived. A manual date-range search found these later attachments.

Every validated selected-group descriptor now enters the existing normal queue after its index write, including deliveries received during syncing and late history batches. The downloader enforces persisted monitoring periods, folder snapshots, client isolation and exact-byte duplicates. Pre-monitoring and paused-period attachments remain eligible only through an explicit allowed import. History coverage stays incomplete when the socket cannot establish a continuous boundary.

The operator's previous overnight test found three PDFs through a 4 November date-range request. After this correction, the operator stopped the pilot, sent a new JPG and restarted. Its WhatsApp timestamp was 06:10:26 UTC and the new collector started at 06:11:11 UTC on 5 November. Before any date-range request, the saved count had increased from 10 to 11 and the JPG existed in the assigned folder. There were zero failed or pending downloads. Automatic catch-up passed for this new sample.

## Silent startup and installer

The new native launcher starts the direct collector without a terminal or dashboard at sign-in. Setup offers unchecked background permission. The saved setup revision and later UI opt-out use the existing startup policy. The pilot owns a separate startup value and separate program identity. Its data root remains WhatsappDownloaderPilot, retaining the pilot login, mappings and downloads.

Setup defaults to Program Files with an explicit coordinator CURRENTUSER fallback. A prerequisite executable checks WebView2 Runtime before installation. Upgrade and uninstall refuse an active installed runtime. Setup retains operational data through upgrades and uninstall. The regular browser edition keeps its own identity and data.

The payload uses locked production dependencies and an explicit program allowlist. It includes no browser automation dependency or operator session. WebView2 renders the open dashboard. The installed direct WhatsApp socket reached QR with PATH limited to Windows System32.

## Executed checks

| Check | Actual result |
| --- | --- |
| Core native regression | 179 passed, zero failed or skipped |
| Pilot adapter fixtures | Four passed, including offline append during sync, late history, pause and pre-monitoring exclusions, group unlink, byte integrity, group-local duplicates, plain text and caption omission |
| Hidden UI regression | Passed selector, folder suggestion race, mapping, ranges, activity, access guards, confirmation and stopped-state checks |
| Isolated installed direct launcher | Background startup, existing collector reuse through hidden desktop verification, fresh QR, graceful Stop and opted-out background launch passed |
| Setup consent | Consent and opt-out applied using the restricted disposable registry fixture outside Windows Run |
| Installer lifecycle | QA identity fresh install, active update block, real location-change block, same-folder upgrade, retained fixture config/file/SQLite rows and uninstall passed |
| Payload integrity | 2,295 installed hashes verified. 46 current source/default/pilot assets match the final payload |
| Dependencies | Pilot production audit reported zero known advisories at verification time |
| Runtime and tools | Official Node and SDK archives matched pinned hashes. Node and WebView2 runtime binaries passed publisher/signature checks. Microsoft compiler and Inno compiler signature checks passed |

The lifecycle test used isolated identities and temporary data. Its Demo checks cover collection and data retention. Its direct adapter checks reached QR without linking an account. Automated startup checks used disposable registry fixtures. Actual Windows sign-in and independent staff-PC linking remain operator acceptance.

## Artifact

Use dist/WhatsappDownloader-DesktopPilot-Setup-1.7.0-x64.exe with its matching checksum. Size is 34,655,572 bytes. SHA-256 is ec92def0329760fc870688e9ebbd1a5ce507b0f7ee35815eb9a11634e52288cf. The installer is unsigned. The verification installer stays under .build/verification-installers.

For a controlled pilot, stop the source collector and close its desktop window before installing. Use the new Desktop pilot shortcut. Review the explicit background permission choice, verify saved-session reconnect and send a harmless sample. A coordinator should check one staff computer before wider distribution.

## Remaining acceptance

Automatic recovery passed the new operator sample. Actual Windows sign-in startup and a second computer remain acceptance tests. Date-range searches continue to cover exposed indexed attachments and may report incomplete coverage. Baileys 7.0.0-rc14 remains an unofficial release-candidate dependency. The deployment has no unattended updater.


## Installed operator review

The operator installed Desktop pilot1.7.1 and authorized a read-only check. The active collector ran from Program Files, all2,295 installed manifest hashes matched, and its WhatsApp state was ready. One group was monitored, all11 saved files existed and there were zero failed or pending items. The enabled Windows startup entry matched the installed native launcher. The installer payload/checksum and46 source assets were reverified. Actual sign-out/sign-in and a separate staff computer remain acceptance steps. The operator permits retained test data on their machine and requires fresh state on new staff computers.


## Actual restart acceptance

On5 November the operator restarted Windows and sent a PDF for the requested startup test. The installed1.7.1 collector was connected with a post-restart process start time and the enabled/registered installed launcher command. The new PDF existed in its assigned folder. Counts increased to12 saved, withzero failed or pending, and all2,295 program hashes matched. This records current-operator restart/sign-in collection acceptance. Independent staff-PC acceptance remains open.


## Staff-PC acceptance

The operator reports that one staff computer installed with empty setup, linked its WhatsApp account and downloaded a sample correctly. These three operator UAT steps pass. This was a user report rather than a remote inspection. Staff sign-in startup after restart remains a follow-up check. Current-operator sign-in, real recovery and installed integrity checks are documented above.
