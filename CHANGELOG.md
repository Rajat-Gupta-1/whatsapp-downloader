# Changelog

## Desktop 1.8.3

- Preserve readable original filenames with a five-character alphanumeric suffix before the extension.
- Retain reserved names across retries and restart recovery, with collision checks and no overwrite.
- Show the actual saved filename alongside the original name in Download activity.

## Desktop 1.8.2

- Correct the obsolete bundled WhatsApp protocol version that caused error 405 before QR.
- Retain a successful version and perform a bounded official version refresh after a later 405 rejection.
- Record protocol version and source in support logs.

## Desktop 1.8.1

- Add structured support logs with local rotation and automatic copies to the authorized office share. Overview shows support ID, local path and transfer status with Send logs now.
- Record connection codes and duplicate decisions with client/document references pseudonymized.
- Fix explicit Connect after WhatsApp requires a new link.

## Desktop 1.8.0

- Add Blocked senders to each configured group. Enter international numbers independently for each group, applying the rules to unsaved live, catch-up, historical and retried attachments.
- Hold blocked or unverified senders for review in Download activity. Saved files keep their destinations.
- Upgrade to database schema 6 with a consistent snapshot before migration.

## Desktop 1.7.3

- Use the Whatsapp downloader Desktop name in setup, Windows shortcuts and the app.
- Allow regular client folders outside the original test download tree. Suggest Windows Downloads/client-name for new groups.
- Upgrade Desktop pilot 1.7.2 in place while retaining the installation identity, operator data and existing destinations.

## Desktop pilot 1.7.2

- Add an Update app entry for coordinator-managed in-place upgrades. Setup selects the existing program folder in the same scope and retains the operator's sign-in startup choice.
- Show three recent historical requests on Overview, with active requests first and additional recent requests in a scrollable disclosure.

## Desktop pilot1.7.0, 5 November2026

- Queue offline append deliveries and late history batches automatically, preserving monitoring-period checks.
- Add separate native desktop launch and consent-based silent sign-in startup with opt-out.
- Build an isolated Desktop pilot installer with WebView2 prerequisite checks and retained pilot data.
- Core179/pilot4 and isolated installer tests passed. A new real offline sample saved automatically. Actual sign-in and second-PC acceptance remain open.

## Staff-browser recovery candidate —1.6.5,3 November2026

- Prefer installed Chrome automatically; preserve explicit browser settings and add guarded browser choice/save/reconnect.
- Explain launch failures and use native duplicate-aware launch for installed CMDs.
-179 native checks, hidden UI/security, fresh bundled QR and isolated installer lifecycle pass locally. Affected staff-PC pilot remains pending. No schema/dependency or operator-data changes.


## Connection-recovery candidate —1.6.4,2 November2026

- Correct orphan ownership when Windows reuses an exited parent PID: a newer process cannot own an older private browser. Preserve exact-profile/held-handle/fail-closed checks.
- Operator Edge launch exited0/relaunched; backed-up explicit Chrome selection restored installed1.6.3 saved login. Actual PDF/photo saves, repeated PDF duplicate, byte/hash/path/ZoneId3 and quiet background reconnect verified. No automatic production reinstall or global default change.
-173 native, full hidden UI/security,5,286 installed hashes and final QA lifecycle pass. [Report](docs/testing/CONNECTION_RECOVERY_2026-11-02.md). Independent-PC/UAC/sign-in gates remain.

## Unsigned security candidate — 1.6.3, 1 November 2026

- Independent security review and live probes of an isolated demo instance (host/origin/token, CSRF, traversal, body limits, SQL filter, unsafe destinations). Destination validation now also rejects the user and all-users Windows Start Menu trees, including Startup, so group attachments cannot be saved where Windows runs them at sign-in. Existing mappings are unchanged.
- Newly saved attachments now carry the Windows internet-zone marker (Mark-of-the-Web, ZoneId=3, no URLs), applied before publication. Office opens them in Protected View, internet macros are blocked and programs/scripts trigger SmartScreen warnings. Files already saved are not changed; folders that cannot hold the marker (FAT/exFAT, some network shares) still receive the file.
- Build script downloads use -UseBasicParsing for non-interactive Windows PowerShell. Installer dist/WhatsappDownloader-Setup-1.6.3-x64.exe (SHA-256 7c74539c2777f08fe1687d339ddea6f160f7d1a9213171d6ff4030d06f3f5ec0) passed the isolated QA install/upgrade/uninstall lifecycle on this computer.
- 172 native checks pass. Production audit reports 7 moderate advisories in archiver/glob/minimatch, reached only through the unused RemoteAuth strategy (LocalAuth is used). Real WhatsApp UAT and installer gates are unchanged.

## Unsigned maintenance candidate —1.6.2,1 November2026

- Reviewed93 existing first-party files and added one shared UI request/feedback/action helper. Centralized exact incoming/outgoing group routing.
- Removed unused picker wrappers/test-only queue query/obsolete styles and merged overridden CSS; simplified repeated group-label lookups. Updated current README/help and ignored local operator config.
- Installer automation is now explicitly QA-only; regular staff installer refused. No product, dependency or schema change; all ownership/layout/migration/security compatibility retained.
-169 native checks, full hidden UI/security/screenshots,68 JS/PowerShell syntax,5.55ms API p95, isolated quiet normal Stop and final5,286-file installer lifecycle/data retention pass. Prior real/UAC/independent-PC gates remain. [Report](docs/testing/CODE_CLEANUP_2026-11-01.md).

## Unsigned team pilot — 1.6.1, 31 October 2026

- Ordinary setup directly requests admin approval/default Program Files; deliberate /CURRENTUSER fallback remains.
- Confirm/read/validate and log prior uninstall location before comparing; retain genuine relocation/scope/active-runtime blocks. QA artifacts separated from dist.
-169 native + hidden UI/security pass; final5,285-file isolated fresh install/update/changed-folder protection/uninstall retention pass. Exact historical refusal remains unconfirmed; actual operator UAC/QR/second-PC gates remain.

## Unsigned team pilot — 1.6.0, 31 October 2026

- Rename public app Whatsapp downloader, preserve existing private data/AppId/schema5; default new setup Program Files, explicit unchecked background permission.
- Graceful no-link/in-flight Stop; scoped orphan browser recovery without deleting login. Real QR recovery remains unconfirmed.
- Shared searchable group pickers, calendar-only dates/centered arrows/compact fit, continuity above duplicates; working unresolved link retained and QR-help card removed.
-169 native checks, hidden UI/security, actual isolated normal background Stop and5,285-file final-payload lifecycle/consent yes/no pass. No schema/dependency changes. Real UAC/sign-in/second-PC and prior operator gates remain. See installed-app verification report.

## Unreleased — 1.1.0 folder/history candidate, 29 October 2026

- Search/filter WhatsApp group selection by name, client label or exact ID.
- Select an existing client folder; edit existing destinations while leaving old files and accepted work in place. Reserve every current/past root to its original group, rejecting cross-group overlap, links and protected paths.
- Persist explicit inclusive message-date imports with timezone, bounded scan, restart/pause retention, retry/cancel and per-job outcomes; normal new-only monitoring remains separate.
- Schema 2 uses verified pre-upgrade snapshots and transactional migration. Source upgrade retained all seven original records; no real import/remap run by QA.
- 63 native tests and updated hidden browser checks pass. Final unsigned 1.1.0 installer: 5,268 audited payload files; isolated bundled startup/reinstall/uninstall and retained fixture data pass. Live feature UAT, clean second-PC and prior acceptance remain open.

## Unreleased — Windows installer candidate, 29 October 2026

- Added editable Inno Setup source and compiled unsigned x64 test EXE with official Node 24.22.2, frozen production dependencies, notices, payload manifest and SHA-256.
- Added separate installed operational root and clean first-run defaults, preserving source-checkout paths and edited installed settings. Start-menu/optional desktop shortcuts; no target bootstrap, service, autostart or execution-policy override.
- Installer excludes operator sessions/invoices/configuration and retains operational data on upgrade/uninstall; active installed normal/demo instances must be closed.
- Native suite 48 passed; 5,264-file installed integrity check, bundled demo startup, upgrade and uninstall/data preservation passed in temporary fixtures. Production audit reports zero advisories. Independent clean second-PC/interactive wizard, signing/registration and prior final acceptance remain pending; this is a test candidate.

## Unreleased — browser verification, 29 October 2026

- Both installed browsers reached the isolated QR screen after the operator restarted Windows. Operator linking and saved-session reconnect after app restart passed; real attachments/recovery/restore remain unverified.
- Fixed browser cleanup for the retained Puppeteer 25 override: explicitly close the browser before the WhatsApp library releases authentication state.
- Made UI verification self-contained with temporary data/profile and a dynamically selected loopback port. Checked pause/resume, recovery warnings, three saved samples/one duplicate, folder isolation and desktop/narrow layouts.
- Native suite: 33 passing tests, including shutdown compatibility. No dependencies added or security settings changed. Live acceptance and release remain outstanding.

### Selected real-account acceptance milestone

- Fixed observed upstream group/message-ID drift through read-only descriptors and detached Node identity normalization; retained finite public history calls.
- Added a narrow declared-MIME-type fallback for the library's minified photo error; exact message/group identities are rechecked before download.
- Extended native regression to 42 passing cases; headless UI checks pass.
- Real PDF/XLSX/JPEG, group-local duplicate handling, separate physical same-PDF copies, different content with the same filename, downtime recovery, paused-period exclusion and accepted queue retention/resume verified with the operator's test groups. Latest totals: 6 saved, 1 duplicate, 0 failures.
- Stopped-app recovery copy verified separately: SQLite integrity ok, 2 groups/7 records/4 monitoring periods, all 6 saved files hash-matched, no session copied. Operator review and unexercised live unavailable-history behavior remain release limitations.

## Unreleased — approved recovery scope, 28 October 2026

- Recorded user approval of the project brief and single-operator, best-effort recovery scope.
- Added requirements, architecture decisions, UI/workflows, agent context, task roadmap, traceability, testing, deployment/rollback and security documentation.
- Implemented persistent monitoring periods, retention of accepted work through pause/resume, and versioned SQLite migration with a verified pre-migration snapshot.
- Implemented bounded available-history recovery on connect/timer/manual request, durable overlapping checkpoints and explicit per-group incomplete/failure status.
- Added Check missed files controls, compatible recovery configuration defaults, narrow-layout wrapping and safer isolated-smoke profile cleanup.
- Extended regression coverage to 32 passing tests and verified the local-state performance target and isolated desktop/narrow UI. Real WhatsApp linking/recovery and operator acceptance remain blocked; this is an unreleased candidate.

## Prototype baseline — 27 October 2026

- Local group-to-folder attachment collection, per-group exact-byte duplicates, retry log, SQLite state and isolated demo.
- Initial core/API suite: 17 tests. Real WhatsApp linking remained unverified.

## Unreleased — 1.2.0 interaction refinement, 29 October 2026

- Moved search inside the group dropdown popup, with no-match, keyboard navigation, Enter/Escape and outside-click dismissal.
- Added confirmed Unlink WhatsApp and per-group Remove link. Saved files/records remain; schema 3 retains removed group identity/ownership and closes periods/cancels active searches.
- Replaced the legacy folder tree with Explorer-style IFileDialog and foreground modal ownership; serialized picker requests and extended browser timeout to match selection lifetime. Native helper compiled without showing a window.
- Added dashboard duplicate criteria and detailed operator guide; detection algorithm unchanged.
- 67 native and updated hidden UI checks pass; actual native dialog foreground and real unlink remain operator UAT. No dependencies added or machine security settings changed.

## Unreleased — 1.3.0 layout and activity candidate, 29 October 2026

- New live/normal recovery files save directly in the client folder; new date requests use YYYY-MM-DD to YYYY-MM-DD children. Schema 4 pins layout while preserving old files/accepted month paths.
- Group titles no longer show internal IDs; routing keeps full IDs internally.
- Browse uses a once-prepared/bundled native helper, ordinary foreground ownership and immediate Opening feedback; removed per-click PowerShell compilation/topmost Form.
- Download activity moved to /activity with retry/actual folder paths, desktop table and mobile cards.
- Installed new client setup suggests Windows Downloads/client-name and creates only the explicit validated default on Save; custom folders and existing destinations retained.
- Native suite 73 passes; updated hidden UI/native COM setup pass. Unsigned candidate and final installed lifecycle evidence recorded separately; actual visible Browse/live pilot/clean second-PC remain operator acceptance.

## Unreleased — 1.3.1 security maintenance, 30 October 2026

- Reproduced and fixed unintended post-stop/disconnect publication, lost interrupted attempt budgets, permissive action/media inputs and deleted duplicate-folder recreation. Added current-session callback/history guards and known-oversize preflight.
- Added security HTTP/file/state cases, browser text-injection checks, dependency/tool/payload checks and detailed report/CSV. Final native 147/147, browser/regression and isolated installed lifecycle pass; advisory audit zero findings.
- Schema/dependencies unchanged; source account/invoices not used for tests. Strong hostile-local-user auth, malware scanning, upstream buffering, visible/native/live and clean-PC acceptance remain documented limitations. Unsigned test candidate.

## 1.4.0 — 31 October 2026

Quiet native installed startup and confirmed graceful Stop; Program Files default with admin/per-user choice and retained upgrade scope; writable private WhatsApp cache; standard/per-user Edge/Chrome discovery; original logo; clear Demo QR guidance; version and local manual team-update guide. Historical requests/retries/retained scans limited to three calendar months; existing accepted/completed records and files retained. No dependency/schema change or automatic updater.

## 1.5.0 — 31 October 2026

91 inclusive-day limit/custom range dialog; explicit authorized user-only silent sign-in startup with opt-out and duplicate suppression; saved-session automatic network retry and office catch-up visibility. Schema5 consistent pre-upgrade snapshot adds bounded durable delayed lookup/media retries, prioritizing new live work and preserving original destinations; safety failures do not automatically retry. Activity status filter/next retry, Unicode-safe native startup helper and scoped uninstall cleanup. No npm dependency change; actual logon/live and independent-machine acceptance remain separate.


## Desktop pilot1.7.1, 5 November2026

- Add the chat/download/folder logo in the dashboard and native window, launcher, shortcuts and installer.
- Generate antialiased Windows icon sizes from16 to256px.
- Reuse an identical verified Node binary during a source build when that runtime is already running.
