# Current project state

Updated **5 November2026** (Asia/Kolkata). Latest unsigned staff-browser recovery candidate **1.6.5** (retains1.6.3 security fixes), schema **5**, public name **Whatsapp downloader**. [Cleanup review and verification](testing/CODE_CLEANUP_2026-11-01.md), [per-file ledger](testing/CODE_CLEANUP_FILE_REVIEW_2026-11-01.csv), PRD/TRD and TASKS are authoritative. **28 of32 tasks complete; TASK-028/029/030/031 COMPLETED** against maintenance/fixture acceptance. TASK-012/016 IN PROGRESS; TASK-013 BLOCKED by remaining live/operator/independent-PC gates. Broad production certification **NOT READY**; user considers feature set final.

## Current implementation

One local Windows operator; exact full-group-ID routing, exclusive current/historical folders, accepted destination/layout snapshots and group-local exact-byte deduplication. Normal live/recovery files flat; explicitly requested historical files use selected-range child; null legacy accepted layouts retain monthly publication. No files moved on remap or upgrade.

91-inclusive-day calendar imports remain explicit. Normal bounded history recovery uses durable enabled periods/checkpoints after reconnect and periodic/manual scans; pause exclusions retained. Delayed classified media retries remain bounded/durable and yield to live work. Expired/deleted/unexposed media cannot be guaranteed. No new dependency/schema/feature, remote access, sending, attachment execution or unattended updater.

Normal setup directly requests admin approval/default C:\Program Files\Whatsapp downloader; explicit coordinator /CURRENTUSER fallback only. Confirmed records protect folder/scope relocation; Stop, backup and uninstall/reinstall required to relocate. Public name changed earlier; old AppId, ClientInvoiceInbox private data root/schema5 preserved. Background permission unchecked in setup, versioned and applied as original user interactively; silent deployment needs later ordinary-user launch. Later UI opt-out retained until a new setup revision; missing permission metadata fails closed. Starts after Windows sign-in, independently of opening the dashboard, with saved login/network required. No pre-login service.

Stop aborts launch and closes owned browser/workers/store before exit. Exact private-profile orphan recovery requires verified browser identity/dead parent; no generic browser kill or login deletion. Account unlink remains explicit/confirmed; group unlink retains queue/ownership/records.

## Cleanup and latest verified state

Reviewed93 existing first-party project files, added1 shared browser helper. Consolidated duplicate UI requests/feedback/buttons and exact routing helper; removed unused picker wrappers/test-only query/obsolete CSS; retained compatibility and security paths. Current README replaces obsolete accumulated release instructions. Local config.json ignored. Automated installer verifier now refuses regular production-identity runs and requires isolated QA build; QA artifacts outside dist.

- Baseline and final **169 PASS /0 FAIL /0 SKIP** native,168 leaves plus HTTP matrix. Configuration/backward compatibility, migration/snapshot/restore/rollback and recovery/security edge cases pass. Tests retained.
- Full hidden Overview/Activity/selector/history/calendar/filter/remap/confirmation/injection regression passes. Desktop/mobile screenshots reviewed; compact calendar fit1366x600/390x640 preserved.68 JS files and PowerShell syntax pass.
- Local20-group/1000-row/20-request API p95 **5.55ms**, target500ms on source Node24.22.1. Not a network or WhatsApp SLA.
- Final staged native normal-mode quiet duplicate/Stop/exit0/removed lock/retained DB/log rotation passes in isolated data with no linked account/browser opened. No operator Run changes.
- Final clean payload **5,286** files; every installed hash matches; **39** current source/public/package/default/instruction assets match staging. OpenJS runtime/Microsoft csc/Pyrsys ISCC signatures and hashes verified. Dependencies/lock/overrides unchanged; audit not rerun. App/helper/installer unsigned.
- Same-final-payload isolated per-user QA lifecycle passes no-record fresh install, yes/no consent revisions, actual location-change and active-runtime blocks, bundled Demo startup, same-folder upgrade, config/row/file preservation, uninstall/data retention and SQLite integrity. Production identity/UAC not automatically installed.
- Regular dist/WhatsappDownloader-Setup-1.6.2-x64.exe **29,945,943 bytes**, SHA-256 **0c158cd728f23d33207e02c612366a7f869d0265b8bdcfe3e750794fbe5155ab**. Adjacent checksum/build-report. Previous1.6.1 unchanged.
- Source-only93-file snapshot .local/code-backups/code-cleanup-2026-11-01-5c312c5a1e14428cb86514eb443c1d43. No operator sessions/invoices/config/DB in snapshot. File ledger, raw cleanup-* evidence and documentation checks recorded; manual consistency review completed at handover.

## 1.6.3 security candidate

- Independent security review with live probes of an isolated demo instance. Fixes: destinations overlapping the user/all-users Windows Start Menu (including Startup) are rejected; newly saved attachments carry the Mark-of-the-Web internet-zone marker (ZoneId=3, no URLs). Existing mappings and files unchanged; no schema or dependency change.
- **172 PASS / 0 FAIL** native. Production audit: 7 moderate advisories in archiver/glob/minimatch reached only through the unused RemoteAuth strategy.
- Build script downloads now use -UseBasicParsing so non-interactive Windows PowerShell builds work; checksum/signature checks unchanged. Built with pnpm 10.11.0 via corepack.
- Regular dist/WhatsappDownloader-Setup-1.6.3-x64.exe **29,944,756 bytes**, SHA-256 **7c74539c2777f08fe1687d339ddea6f160f7d1a9213171d6ff4030d06f3f5ec0**; clean payload 5,286 files. Same-payload isolated QA lifecycle passed (fresh install, 5,286 installed hashes, running-upgrade and location-change blocks, bundled startup, upgrade/uninstall data retention). A leftover QA 1.5.0 test install was removed first, with operator approval. Unsigned; real-account, UAC and second-PC gates remain.

## Pending operator and release acceptance

Cleanup did not restart/upgrade operator collector or data, inspect attachments, link/unlink the account, close an operator browser or register real Windows startup. Earlier31 October diagnostic closed one verified orphan root without deleting login; operator could not confirm QR then. No new live QR result is inferred from fixture tests or user satisfaction with appearance.

Next operator action: deliberately update stopped/backed-up installation with 1.6.3 when convenient, confirm connection/destinations and harmless sample. Existing LIVE-007/008/009 and DIST-005 gates include actual native Browse/link/logout, UAC/original-user setup, saved-login sign-in without opening browser, delayed network/real-media catch-up, startup opt-out/own uninstall cleanup and independent clean-PC verification. No forced reboot or account operations while operator works.

Windows may delay/disable startup; saved link may expire; bounded unavailable history/retries can remain unresolved and require resend. Permanent backup location/schedule, signing and real volumes remain unconfirmed. Team manual checksum/register updates continue. Schema5 downgrade to1.4 needs matching pre-v5 consistent snapshot and retained original attachments in a separate stopped location. Prior [security review](testing/SECURITY_TEST_REPORT_2026-10-30.md) retains host-trust, buffering, malicious-file and storage-race limits. Dated task/release reports remain historical evidence.

2 November2026 distribution housekeeping: user requested removal of obsolete dist installers. Deleted10 superseded installer EXEs (1.0.0 through1.6.2) and their10 checksums, freeing285.7MiB. Kept current1.6.3 EXE, matching checksum, build-report.json and READ_ME_FIRST.txt; current EXE hash matches build report. Older artifact-retention statements in dated reports are historical. No source/runtime or operator data changed.



## 2 November installed connection repair — verified

TASK-029 COMPLETED. A private Edge orphan had a reused parent PID belonging to a newer unrelated process. Helper now checks creation-time chronology at initial and held-handle recheck.173 native, full hidden UI/security, new compiled parent-policy check, clean5,286 installed hashes/39 current assets, isolated final installer lifecycle and quiet normal launcher pass.

Host Edge then exited0/relaunched before Puppeteer attached; isolated Chrome QR passed. Backed up operator configuration, gracefully stopped collector, explicitly set installed Chrome, recovered only exact orphans and restarted no-open. No saved login deleted or account unlinked. Actual installed1.6.3 and operator panel report ready. Real new PDF saved, repeated PDF duplicate, two JPEG photos saved; expected flat folder, bytes/hash and ZoneId3 verified without semantic content review. Graceful --background restart reconnects saved login without QR. Final4 saved/1 duplicate/0 failed/0 pending, startup enabled/registered. Collector left running.

Current working operator remains repaired1.6.3; no automatic production reinstall.1.6.4 packages permanent parent-PID correction. Regular dist/WhatsappDownloader-Setup-1.6.4-x64.exe29,945,451 bytes, SHA-256c33620cb991e1920f3d5f2ce42a08075d70578b4e311da57992d16946f5c553b; checksum/build report verified. Prior1.6.3 installer removed from dist after validation to keep only latest per user preference. [Connection/release verification](testing/CONNECTION_RECOVERY_2026-11-02.md). Exact Edge host trigger not established; security settings/global browser defaults unchanged.

Current-PC live collection/duplicate/background saved-session restart passed, allowing a controlled operator rollout based on this evidence. Real Windows sign-in/UAC/original-user setup, native Browse and independent-PC acceptance remain; broad production certification not implied. Next: pilot1.6.4 on one staff machine before wider installation, verify connect and harmless sample. Do not interrupt current collector merely to apply the installer while operator works.

## 3 November private source repository

TASK-030 COMPLETED. Private https://github.com/Rajat-Gupta-1/whatsapp-downloader created under the authenticated owner; main uploaded and remote/local initial commit753e5ec493756267a9aa7d58b9a0a5aaba55ce28 matched. Reviewed source/docs/tests/clean defaults only, with145 tracked files; sessions/auth/cache, local config, client attachments/DBs/logs, dependencies/build results/installers excluded. Ignore rules strengthened and source-control instructions/line-ending rules added. Documentation checks pass. No application code, installed operational data or running collector changed; source version/artifact remains1.6.4. No automatic deployment, release upload, collaborators or public access enabled. GitHub CLI authorized by operator; credentials remain outside project.


Active TASK-031: staff1.6.4 still fails browser launch0; screenshots also show a duplicate raw CMD start. Confirmed Chrome installed. Working on automatic Chrome selection plus explicit UI choice/persistence, helpful launch errors and native packaged CMD routing. Operator-specific Chrome setting from previous repair did not transfer through installer. No operator collector/session modification in this task. Snapshot recorded in test-results/staff-browser-snapshot.json.


## 3 November staff-browser candidate — verified locally

TASK-031 COMPLETED against local fixture/build acceptance. Automatic selection now prefers installed Chrome, then Edge; explicit choices persist. Connection browser selection and actionable launch guidance are available; packaged CMDs use native duplicate-aware launch.179 native tests, full hidden UI/security, fresh source and bundled default QR, actual normal/Demo CMD duplicate/Stop and same-payload isolated QA lifecycle passed.5,288 installed hashes/43 current assets match. No dependency/schema/operator account or data changes.1.6.5 regular installer29,942,259 bytes; SHA-25653a96d69125ae6b9e9c57072fe4b6c98ab172a416974cab7371d814aca4a76a8. Unsigned; tool hashes match previously verified publishers.

[Staff-browser verification](testing/STAFF_BROWSER_VERIFICATION_2026-11-03.md) records evidence and limitations. Prior staff1.6.4 pilot failed; affected-PC1.6.5 QR/sample verification remains pending, not inferred from this machine. Next action: stop/back up and pilot1.6.5 on that computer, using Google Chrome selection if needed. Current operator collector was left untouched. Dist retains latest1.6.5 only after checksum validation. Broad release remains NOT READY pending existing operator/independent-PC gates.


## Standalone desktop pilot

TASK-032 remains TESTING. The separate 1.7.1 Desktop pilot installer is built with a direct Baileys socket and embedded WebView2 dashboard. Catch-up now queues offline append deliveries and late history batches automatically through existing monitoring rules. The operator Stop/send/restart test passed on 5 November. A JPG sent about 45 seconds before collector startup saved automatically, bringing the saved count to 11 with zero pending or failed. The installed desktop pilot is connected and running. Text-only messages are ignored and attachment captions are omitted.

The final payload has 2,295 files and 46 current source assets verified. Core179 and pilot4 fixtures, hidden UI/security, native installed background launch/duplicate window/fresh QR/Stop and isolated consent/upgrade/uninstall retention passed. Pilot production dependency audit found zero known advisories. Actual Windows sign-in, UAC/original-user setup and independent staff-PC acceptance remain open. No automatic production installation was performed.

Use dist/WhatsappDownloader-DesktopPilot-Setup-1.7.1-x64.exe for a controlled pilot. It preserves the separate WhatsappDownloaderPilot root, asks unchecked background permission and checks WebView2 Runtime before installation. Installer is unsigned. The browser edition remains a separate candidate. See [gap correction verification](testing/STANDALONE_GAP_CORRECTIONS_2026-11-05.md). Next step is installer/operator and clean staff-PC acceptance, with actual sign-in startup. Historical coverage continues to report incomplete when the socket exposes only indexed attachments.


## Desktop branding1.7.1

A chat/download/folder logo now appears in the dashboard, window, shortcuts and setup. Seven PNG-in-ICO sizes cover16–256px. A hidden native window check loaded successfully and retained the current collector. Version1.7.1 is the current Desktop pilot candidate. [Preview](ui/downloader-logo.png).


Branding verification passed179 native checks, hidden embedded-window load, final payload/signatures/source matching and isolated QA install/upgrade/uninstall retention with disposable startup consent checks. The1.7.1 branding-only lifecycle reused the previously verified direct socket behavior and kept the operator collector running. Final installer SHA-256 e22c7a5f556165361cc4b7e861fd7f7c2591541e6f5098731858db58630dd2a2,34,686,325 bytes. Actual sign-in and second-PC gates remain open.


## Installed operator review, 5 November

Verified1.7.1 running from C:\Program Files\Whatsapp downloader Desktop pilot. All2,295 installed manifest hashes matched. WhatsApp ready, one monitored group with an existing destination,11 saved files present,13 duplicates,zero failed and zero pending. Startup is enabled and registered to the installed StandaloneLauncher.exe. No explicit Windows Startup Apps disable record was present. The collector and account were left running. The operator accepts retained local pilot data. A new staff computer must start with clean defaults and its own QR link. Existing local data is preserved on upgrades. Actual sign-out/sign-in and independent staff-PC linking are the next acceptance steps.


## Actual restart acceptance, 5 November

The operator reported restarting Windows and sending a document as instructed. The installed1.7.1 collector was running from Program Files with process start07:24:10 UTC, saved login connected and its startup command enabled/registered. The new PDF was saved and its existence verified. Totals12 saved,13 duplicate,zero failed and zero pending. All2,295 program hashes matched. Actual restart/sign-in collection passed on this operator computer. Independent staff-PC installation/linking and collection remain the next acceptance gate.


## Staff-PC acceptance, 5 November

The operator reports a separate staff computer installed with empty state, linked that operator's WhatsApp account and downloaded a sample document correctly. Record fresh setup, independent linking and sample collection as operator-reported PASS. This staff result was not inspected remotely. Current-operator restart/sign-in already passed. A restart/sign-in check on the staff computer remains the practical next rollout check. TASK-032 remains TESTING for its remaining connected resource comparison and target acceptance details. The separate unsigned Desktop pilot supports controlled team rollout based on the recorded evidence.

## Desktop pilot 1.7.2 office update, 10 November

TASK-033 completed. Overview now links to the local Update app guide. Desktop setup defaults to the existing program folder in the selected scope and keeps the setup revision so the dashboard startup preference persists. Download older files displays three recent requests with active ones first. The remaining recent requests expand into a scrollable list.

Verified isolated per-user QA 1.7.1-to-1.7.2 upgrade and fresh 1.7.2 install, repeat upgrade and uninstall. Both upgrade runs reused a custom folder without /DIR and kept the opt-out, custom settings, group, download record and saved file. The active-run and relocation blocks held. The hidden browser verified the update link, list counts, active ordering, scroll and access to retry. Core 179 and adapter 4 tests passed. All 2,295 final payload hashes, 46 source files and tool/runtime publisher checks passed. Local evidence is in test-results/desktop-version-upgrade.json, test-results/desktop-distribution-lifecycle.json and test-results/desktop-gap-artifact.json.

The unsigned regular office installer is dist/WhatsappDownloader-DesktopPilot-Setup-1.7.2-x64.exe with SHA-256 cd4153ab3e2d126e76fcbb5d4727b8c6f353da7e4183d239e50e514ae86cda07. Automated checks used the separate QA identity and disposable data and registry fixtures. No live upgrade or separate staff-PC 1.7.2 upgrade has been verified. The next rollout check is a same-scope upgrade on one staff PC, followed by startup and a sample attachment.

The operator confirmed on 10 November that they are using the Desktop pilot 1.7.2 installer for the office rollout. Staff installation and upgrade outcomes for this version have yet to be reported.

## Desktop 1.7.3 office installer, 10 November

TASK-034 completed. Setup, Windows app entry, shortcuts and dashboard identify Whatsapp downloader Desktop. Fresh setup uses the new program folder name. A 1.7.2 upgrade keeps its program path, installation identity, private data and startup preference. New group suggestions use the user's Downloads folder. Browse and typed paths can select existing client folders outside the former test tree, subject to the group-ownership, link and protected-path checks. Existing groups and accepted files retain their locations.

Local checks passed for 180 native tests, 4 direct adapter tests, hidden control-panel regression, and isolated 1.7.2-to-1.7.3 and fresh 1.7.3 install/repeat upgrade/uninstall. The upgrade reused a custom path, changed the Windows app entry, replaced the former Start menu shortcut and retained the test group, download, settings and startup opt-out. All 2,295 payload hashes, 46 source assets and bundled binary provenance checks passed. Local reports are in test-results/desktop-release-upgrade.log, test-results/desktop-release-fresh.log and test-results/desktop-gap-artifact.json.

Distribute dist/WhatsappDownloader-Desktop-Setup-1.7.3-x64.exe and its matching checksum. SHA-256 is 81e413a94090dcb27f16642110e7d70449af2a02c6ec8be94777448222e5575f. This unsigned build supersedes 1.7.2 for distribution. Live staff-PC upgrade and a native Browse selection on a staff PC remain operator checks.

## Desktop 1.8.0 group-specific sender blocks, 28 November

TASK-035 completed locally. Each configured group has a Blocked senders dialog accepting international numbers. Lists persist per exact group ID and apply before retrieving and publishing unsaved live, recovered, explicitly imported and retried attachments. Blocked senders and unresolvable numbers appear as reviewable failed records without automatic media retries. Clear a block and use Retry to reconsider held records. Saved files and previously accepted paths remain intact.

Native 187 and desktop adapter 5 tests passed. The hidden UI passed save, normalization, validation, cancel, clear, narrow layout and existing dashboard/activity regression. Schema 6 produces a consistent pre-migration snapshot. Both final-payload QA lifecycles passed, including 1.7.3-to-1.8.0 upgrade, custom-folder reuse, startup opt-out, retained settings/groups/files, the new sender API and uninstall retention. All 2,296 payload files, 47 source assets and bundled runtime publisher checks passed.

The unsigned installer is dist/WhatsappDownloader-Desktop-Setup-1.8.0-x64.exe with SHA-256 f7d8e55a1d51e7af03a1f5adf94cfc109cb373e616dc43cf0645776b1443a5d4. It supersedes 1.7.3 for office distribution. [Verification record](testing/GROUP_SENDER_BLOCKS_2026-11-28.md). The operator's installed app and account were left running. The next check is one allowed and blocked sample on an upgraded linked staff computer, including the same sender in another group. Rollback requires the matching pre-schema-6 stopped backup.

## Desktop 1.8.1 support diagnostics, 1 December

TASK-036 completed locally. Structured, bounded logs now record connection states/codes, health, queue/download and duplicate decisions and recovery/import results. The desktop copies the four log files to the authorized office share once per minute under its own support ID. Overview provides Support logs, transfer state, local fallback location and Send logs now. A validated harmless probe succeeded from the development computer. Actual staff-account share access remains to be checked.

Fixed the connection supervisor's explicit Connect path from linkRequired. Background retries still wait in that state. The actual reason for the staff computer's disconnects and extra invoice copies remains unknown. Exact-byte deduplication fixtures pass. Logs now distinguish missing or changed earlier copies and same-name different-byte files. No existing operator session, files or installation were modified.

Native 192, direct adapter 6 and hidden UI checks passed. The final-payload QA 1.8.0-to-1.8.1 upgrade and fresh install/repeat-upgrade/uninstall passed, retaining settings, group/download records, client files and startup preference. All 2,298 payload hashes, 49 source assets and runtime/tool publishers passed. Schema remains 6. [Verification record](testing/OFFICE_DIAGNOSTICS_2026-12-01.md).

Distribute dist/WhatsappDownloader-Desktop-Setup-1.8.1-x64.exe with its checksum. SHA-256 a662db61cd51eb91b60370e7bb289bd11f62e91afa3a2f9fe77f8b63398077e7. The installer is unsigned. Next, upgrade the affected staff computer, check Support logs transfer status and collect its support-ID folder after a recurrence, together with the approximate time and installed version.

## Main branch publication, 1 December

The operator requested publishing the latest code to main in Rajat-Gupta-1/whatsapp-downloader. Source commit b06e72e97373aecccc42a1760f7222a7d26d6bfc includes Desktop 1.8.1, sender rules, shared diagnostics, installer refinements and their verification documents. The desktop history was fast-forwarded onto main and pushed successfully. Remote main was verified against that source commit.

Publication checks passed for 192 native tests, 6 direct-adapter tests, documentation consistency and staged-file privacy. Operational settings, accounts, downloads, log files, build caches and installer binaries remain ignored. The local checkout is on main. Affected staff-PC incident diagnosis remains the next application task.

## Desktop 1.8.2 protocol correction, 1 December

Shared staff support logs were accessible and showed repeated 405 closures before QR on 1.8.1. A fresh disposable socket reproduced that rejection using the pinned integration's default protocol 2.3000.1043857760. The official version 2.3000.1056665813 reached QR with the same library and browser identity. The corrected adapter now uses that verified version, retains a successful private version cache and performs a bounded official lookup only after a subsequent 405 rejection. Protocol version and source are logged. Credentials and group data remain intact.

TASK-037 completed locally. Native 192 and adapter 10 tests passed. Both the source adapter and the final packaged adapter under bundled Node reached a fresh QR without linking a phone. Final QA 1.8.1-to-1.8.2 and fresh-install/repeat-upgrade/uninstall passed, retaining operational data and startup preference. All 2,299 payload hashes, 50 source assets and runtime/tool publisher checks passed. Schema and dependency pins remain unchanged. [Verification record](testing/PROTOCOL_RECOVERY_2026-12-01.md).

The unsigned installer is dist/WhatsappDownloader-Desktop-Setup-1.8.2-x64.exe with SHA-256 e3dca4f25cab345718f4d4fe013ef41d65e2049fd4f888c9de16026f592995f3. Update the affected staff computer in place, verify connected readiness or operator QR linking and a harmless attachment, then inspect its new support logs if another failure occurs. The operator's active local installation/account was not stopped or altered during these checks.

## Desktop 1.8.3 readable filenames, 2 December

TASK-038 completed locally. New saved filenames use the original safe basename followed by an underscore and five uppercase letters/digits before the extension. The relative filename is reserved in the existing pending record before writing and reused on retry/restart. Collision checks and byte validation prevent overwrite. Old-format crash publications and existing saved paths are retained. Activity shows the original filename and Saved as basename.

Native 195, direct adapter 10 and hidden UI passed. Final-payload QA upgrade from 1.8.2 and fresh install/repeat upgrade/uninstall retained settings, group/download records, files and startup preference. Final payload privacy, 2,299 file hashes, 50 source assets and binary provenance passed. Schema and dependencies remain unchanged. [Verification record](testing/READABLE_FILENAMES_2026-12-02.md).

Distribute dist/WhatsappDownloader-Desktop-Setup-1.8.3-x64.exe and its checksum, SHA-256 651fd169d8a15ab05a47ae29da4decca4039498a1703e54d33300c5fa11bd57c. Installer is unsigned. The operator's existing files/account were not modified. After upgrading one staff computer, check a harmless document's original and Saved as names and repeat its bytes to verify Duplicate skipped.
