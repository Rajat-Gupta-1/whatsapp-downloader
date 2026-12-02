# Product requirements

Version 1.0, 28 October 2026. Scope authority: [approved brief](00_PROJECT_BRIEF.md). Status evidence: [current state](06_CURRENT_STATE.md). IDs in this document are authoritative; implementation is not implied by a requirement.

## 1. Document purpose

Define a testable first release and distinguish requested outcomes from the prototype's current capabilities.

## 2. Product overview

Client Invoice Inbox saves eligible attachments from explicitly selected WhatsApp groups into isolated local folders for one Windows operator.

## 3. Business problem

Manual attachment collection loses time and can misfile confidential invoices under another client.

## 4. Product vision

The operator can identify each attachment's group, destination and outcome and investigate missed files without merging clients.

## 5. Business objectives

Eliminate cross-group routing in acceptance tests, eliminate extra copies for exact repeated content within a group, and make incomplete recovery visible. Actual time savings require operator measurement after UAT.

## 6. Target users and personas

One accounting-office operator maintains client groups on a trusted Windows account. Clients continue sharing files in their existing groups; they do not log into this tool.

## 7. User problems and use cases

Configure group destinations; collect varied attachments; inspect failures; recover after a stopped process or lost link; retain queued work across intentional pauses; recover an operational backup.

## 8. Functional requirements

| ID         | Requirement and observable acceptance                                                                                                                                                                    |
| ---------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| PRD-FR-001 | Link through a dedicated saved WhatsApp Web session; show connecting, QR, ready and error states. Verify a real account before release.                                                                  |
| PRD-FR-002 | Discover actual account groups and allow explicit configuration; reject a new group ID not discovered from the account.                                                                                  |
| PRD-FR-003 | Each full group ID owns an exclusive current destination and retains ownership of previously used folders. Explicit destination changes leave existing files and queued-file destinations intact; no equal or overlapping folders across different groups. |
| PRD-FR-004 | Save incoming and account-owner downloadable attachments from eligible groups; test a PDF, spreadsheet and image. No extension allowlist may reject an otherwise downloadable document solely by format. |
| PRD-FR-005 | Keep different content with identical original names as different files; verify both byte sequences remain intact.                                                                                       |
| PRD-FR-006 | Skip repeated exact bytes only within a group; the same bytes in two groups must create two separate saved copies.                                                                                       |
| PRD-FR-007 | Record per-message pending, saved, duplicate and failed outcomes, attempt count and actionable errors. Display the latest 100 outcomes and retain the full local record.                                 |
| PRD-FR-008 | Retry unavailable attachments using configured attempts/delay; expose manual retry for failed records in enabled groups.                                                                                 |
| PRD-FR-009 | Persist monitoring periods on configure/pause/resume. Normal monitoring excludes pre-monitoring/paused-period messages; only an explicitly requested durable date-range import may accept those historical timestamps. |
| PRD-FR-010 | Retain already accepted pending records across restart and pause/resume. Do not publish while their group is paused; resume processing after it is enabled.                                              |
| PRD-FR-011 | Run bounded recovery after connection, periodically and on operator request. Reconcile available messages since a durable checkpoint or earliest known enabled period.                                   |
| PRD-FR-012 | Persist messages before advancing the scan checkpoint; never advance on a failed/incomplete boundary scan. Repeated and same-second scans must remain idempotent.                                        |
| PRD-FR-013 | Display per-group recovery status: checking, checked available history, incomplete, failed or not yet checked. Show the last successful coverage and any limitation.                                     |
| PRD-FR-014 | Preserve existing groups, folder mappings, download records and hashes when migrating the database; create and verify a consistent pre-migration backup. Unknown old pause dates must not be invented.   |
| PRD-FR-015 | Provide a clearly separate demo database/files and fictional groups; a demo event must not access the real session.                                                                                      |
| PRD-FR-016 | Provide validated configurable storage root, timezone, file-size limit, retry settings and recovery bounds, including compatible defaults for old config files.                                          |
| PRD-FR-017 | Provide documented stopped-app backup, restore and rollback procedures covering config, state and attachments. Verify the migration recovery path on fixture data.                                       |
| PRD-FR-018 | Preserve queued work and close resources on shutdown; prevent two app instances using the same state folder.                                                                                             |
| PRD-FR-019 | Provide a Windows x64 test installer with new Program Files/all-user default and explicit per-user option, containing Node and locked production dependencies; a target with Edge/Chrome must start without Codex, npm or a separate Node installation. Verify bundled startup. |
| PRD-FR-020 | Keep installed settings/session/database/downloads outside program files, initialize defaults only when absent, and retain existing operational data through upgrade/uninstall. Preserve source-checkout paths. Verify isolated lifecycle and configuration tests. |
| PRD-FR-021 | Provide Start-menu launch shortcuts and optional desktop shortcut; show setup/linking/storage/backup instructions. A fresh installation must contain no prelinked account or selected client groups. |
| PRD-FR-022 | Build from an explicit clean payload allowlist, verify runtime/tool checksums and publishers, reject operational data and filesystem links, retain third-party notices and produce a payload manifest plus installer SHA-256. |
| PRD-FR-023 | Provide search inside the group dropdown popup (Excel-style), filtered by case-insensitive name, client label or full group ID as the operator types; preserve safe exact-ID selection and show a no-match state. Display group names without appended internal codes; duplicate titles may use client labels or local ordinal labels. Verify keyboard/form behavior. |
| PRD-FR-024 | Let the operator browse or enter an existing folder when adding/editing a group, or explicitly save a validated installed Downloads/client-name suggestion that is created on Save. Reject unsafe/protected/equal/overlapping other-group folders; retain historical ownership and original per-file paths through remap/restart. No old files are moved or overwritten. |
| PRD-FR-025 | Allow explicit imports for one configured enabled group and inclusive start/end message dates in the configured timezone, at most 91 inclusive calendar days per request, starting on any day. Persist job/range/destination, bound scans, use existing per-group dedup/size/path checks, expose scan/download outcomes and retry/cancel. Do not alter monitoring periods or recovery checkpoints; resume interrupted requested jobs safely. |
| PRD-FR-026 | Provide confirmed account unlink while connected; remote logout then scoped local session cleanup; suppress automatic reconnect; retain files/settings/records and allow explicit relinking. Report failure without claiming logout success. |
| PRD-FR-027 | Provide confirmed per-group link removal, closing monitoring, cancelling queued/scanning searches and hiding the active mapping while retaining original ownership, files, records and accepted work. Explicit re-add of that exact group opens a new period. |
| PRD-FR-028 | Browse opens the modern Windows filesystem-folder dialog from an ahead-of-time prepared helper, owned by the current foreground window without an invisible always-topmost owner, one picker at a time, no compilation on each click, explicit cancellation and a request timeout exceeding the dialog lifetime. Preserve typed-path fallback and path checks. |
| PRD-FR-029 | Explain message-ID idempotence, group-local SHA-256 content checks, physical-copy revalidation and visual/OCR limits in the dashboard and operator documentation. |
| PRD-FR-030 | Save newly accepted live and normal-recovery attachments directly in the assigned client root, without month subfolders. Preserve previously accepted publication layout and existing saved paths. |
| PRD-FR-031 | Save newly requested date imports in a child folder named YYYY-MM-DD to YYYY-MM-DD from the selected inclusive dates. Persist layout with jobs/downloads; retain group-local dedup, original accepted paths and truthful job outcomes. |
| PRD-FR-032 | Show download activity on a separate /activity page with latest outcomes, actual paths and retry controls; overview omits the activity table and provides navigation on desktop/mobile. |
| PRD-FR-033 | Installed new group setup suggests the Windows user's Downloads/client-name destination (including redirected Downloads), creates only that validated default on explicit Save, permits existing-folder overrides, and preserves configured/accepted destinations. Reject other-group collisions and mismatched default requests. |



| PRD-FR-034 | Installed normal shortcut starts an ordinary-user collector without a console; confirmed Stop inbox gracefully closes collection without unlinking or deleting files. Closing the page alone keeps collection running. |
| PRD-FR-035 | Default new all-user installation uses Program Files with administrator approval; support per-user fallback, require stopped uninstall/reinstall when changing installation scope or program folder, and keep all operational/cache writes outside the program folder. Reject upgrades while that installation's collector runs, including another Windows user's process. |
| PRD-FR-036 | Display running version and local Help & updates; document checksum-verified coordinator distribution, backup, stop/upgrade/restart/pilot and rollback. Never silently download/execute updates or distribute linked data. |
| PRD-FR-037 | Provide original invoice/inbox logo assets and clear Demo/no-real-QR messaging, connection guidance and browser discovery for standard/per-user Edge and Chrome. Do not claim a second computer is fixed without its operator's verification. |

| PRD-FR-038 | Replace OS date dropdowns with an accessible local range dialog: month/year jumps, desktop dual/mobile single calendar, 7/30/91-day presets, inclusive count, calendar-only selection, Apply/Cancel/Escape and invalid/future/>91-day rejection. |
| PRD-FR-039 | Setup asks explicit background-start permission with an unchecked option; apply that revisioned choice as the original Windows user, then register this operator's own quiet Windows sign-in startup only when allowed; expose opt-out and actual registration state, retain preference across upgrades, avoid duplicate collectors/pop-ups/browser opening at logon, and remove only this installation's matching current-user startup entry on uninstall. Never register source/demo/isolated custom-data runs. |
| PRD-FR-040 | Reuse a saved session after logon and retry disconnected/error connection attempts every 30 seconds while enabled; pause retries for QR/sync/explicit account unlink/stop. Run normal bounded recovery on readiness and periodically, preserve downtime eligibility/checkpoints/accepted work, and expose incomplete/failed/waiting status. No claim of complete or real-time delivery while powered off. |
| PRD-FR-041 | Classify only lookup/media availability failures for persisted delayed retries: default 8 cycles starting at 5 minutes with exponential backoff capped at 6 hours, configurable 0–20 cycles/1–360-minute base. Reopen safely, skip paused/unlinked groups and offline sources, prioritize fresh live work and bound queue batches to 25. Never auto-retry identity/path/size/byte-validation failures. Show next retry and unresolved status filter; keep manual Retry and accepted destinations. Old unclassified failures require explicit Retry. |

| PRD-FR-042 | Remove the Overview QR-help card; keep the working unresolved link; place continuity immediately above duplicates. Historical client group selection shares the main searchable picker implementation, formatting, no-match, keyboard and disabled-state behavior. Calendar arrows centered, no manual entry, all controls fit tested1366x600/390x640 windows without internal scrolling. |
| PRD-FR-043 | Stop with no linked phone or during initialization must end the owned collector/launcher after durable worker/store closure. Cancel owned browser launch, bound close waits and clean failed initialization before reconnect. Recover only exact app-private orphan root browsers with dead parents; never close ordinary/other/live-owned profiles or delete login files. |
| PRD-FR-044 | Public app/shortcut/installer name is Whatsapp downloader. Default new all-user target is standard64-bit Program Files/Whatsapp downloader; no silent program-folder/scope relocation. Preserve internal AppId/private data root/schema/paths. Setup records allow/deny background choice, applies under original user, honors later in-app choice until next setup revision and exits stale background launches before collection when denied. |
| PRD-FR-045 | Automatic browser selection prefers installed Chrome then Edge while retaining explicit configured paths. While disconnected/error and no attempt is active, the local authenticated panel permits only Automatic/installed Chrome/installed Edge selection, atomically preserves unrelated settings and reconnects without deleting profiles. Connected/syncing/QR/active attempts reject changes. Code0 launch errors offer this recovery action; packaged CMD entry points reopen the existing native collector rather than launching a second Node process. |
| PRD-FR-046 | The separate Windows pilot opens the dashboard in a desktop window, links by QR without a WhatsApp browser process, and leaves collection running when the window closes. It keeps its own credentials, records and download destinations. Live collection and recovery require operator verification before replacement. |
| PRD-FR-047 | Selected-group attachments delivered during syncing or through append and history batches enter the durable normal queue automatically. Persisted monitoring periods exclude pre-monitoring and paused message dates. Setup provides an unchecked sign-in startup choice for the separate desktop pilot and preserves later opt-out until a new setup revision. |
| PRD-FR-048 | Provide an Update app entry with in-place upgrade instructions. Desktop setup reuses the recorded same-scope program folder and retains the operator's startup choice. A newer installer replaces program files without uninstalling and preserves operational data. |
| PRD-FR-049 | Show at most three recent range requests by default, with queued and scanning requests prioritized. Provide the other recent requests in a collapsed, height-limited list with existing retry and cancel actions. |
| PRD-FR-050 | Brand the standalone office build Whatsapp downloader Desktop across setup, shortcuts and app UI. Upgrade the existing desktop identity in place and allow regular validated client folders, suggesting Windows Downloads/client-name for new groups. Retain prior destinations, startup settings, account data and group isolation. |
| PRD-FR-051 | Let the operator save and clear up to 100 international sender numbers separately for each linked group. Normalize formatting and compare exact country-code numbers. Check the current list before retrieving and publishing unsaved live, recovered, imported and retried attachments. Hold blocked or unresolvable senders for review without automatic media retries. Preserve existing files and group ownership. Existing groups default to empty lists and migration creates a consistent snapshot. |
| PRD-FR-052 | Keep four rotating local support JSONL files of at most 1 MB each, recording connection states/codes, app health, queue/download and duplicate decisions and recovery/import status. Desktop copies only these log files to the authorized office share once per minute and on explicit Send logs now. Each installation has a stable support ID, local fallback and visible transfer result. Bound each share attempt to 10 seconds in a separate process. Exclude names, phone numbers, file paths, document/message content, credentials and QR data from log records. Include computer name, version, timestamps and opaque references. Existing configuration remains usable. |
| PRD-FR-053 | Explicit Connect from linkRequired starts a new connection attempt and can display a new QR. Background retries remain suspended in that state. Log the disconnect code without raw transport error strings. A real WhatsApp logout can still require operator linking. |
| PRD-FR-054 | Use a release-verified protocol version for the desktop WhatsApp connection. On a 405 rejection, check the official WhatsApp version endpoint with an eight-second bound and at most one lookup per five minutes. Persist a version only after QR or readiness, validate cached/explicit versions, and log the selected version/source. Preserve existing authentication, files and monitoring state. |
| PRD-FR-055 | Save new attachments as the original safe basename plus an underscore and five uppercase alphanumeric characters before the extension. Preserve the original extension, reserve a collision-free filename durably before writing, reuse that reservation on retry/restart and recover old-format crash publications. Do not rename existing files or change group-local byte deduplication. Show both original and saved names in Activity. |

## 9. Non-functional requirements

| ID          | Requirement and pass/fail criterion                                                                                                                                                   |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| PRD-NFR-001 | Run on a Windows computer with supported Node and installed Edge/Chrome; startup must report missing/invalid prerequisites before indicating ready.                                   |
| PRD-NFR-002 | Use descriptive modular code; no direct WhatsApp internals in UI or file-routing policy. Review component ownership against TRD.                                                      |
| PRD-NFR-003 | Bound each recovery request to a configurable finite number of messages and one group at a time; never use an unlimited history request.                                              |
| PRD-NFR-004 | In a local 20-group/1,000-record fixture, measure 20 state requests; target p95 below 500 ms with no network downloads. This is an engineering target, not a measured capacity claim. |
| PRD-NFR-005 | At 390 px and 1440 px widths, primary controls must be reachable; tables may scroll horizontally without causing page overflow. Test keyboard focus and visible error text.           |
| PRD-NFR-006 | A recovery failure in one group must not prevent the next group's scan or live queue processing. Test a failing first adapter request.                                                |
| PRD-NFR-007 | Following a simulated crash after file publication, retry must reuse the identical file without overwrite or an extra copy.                                                           |

## 10. Feature catalogue

Connection/setup (FR-001–003), collection/integrity (FR-004–006), operational log/retries (FR-007–008), periods/recovery (FR-009–014), local operation (FR-015–018), packaging (FR-019–022) and searchable groups/selected folders/explicit historical dates (FR-023–025).

## 11. MVP scope

All FR requirements above plus the business/security requirements below. Real linking, recovery and two-group UAT are release gates.

## 12. Future feature scope

Optional exports, invoice-content search, automated backup scheduling and richer operational reports require separate scope review. Multi-user access, OCR and accounting integration are not implicitly promised.

## 13. User stories

As the operator, I select a group and see its selected destination (FR-002/003); receive a duplicate without an extra copy (FR-006); return after downtime and see both recovered files and unresolved gaps (FR-011–013); pause filing without losing accepted work (FR-009/010).

## 14. Acceptance criteria

The requirement tables define individual checks. The release passes only when critical tests and live cases in [test strategy](08_TEST_STRATEGY.md) pass, with zero cross-group writes or overwritten differing files and no unresolved P0 integrity defect.

## 15. Business rules

| ID         | Rule                                                                                                                                                                                                                 |
| ---------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| PRD-BR-001 | Full group ID determines routing. Names, captions and file content never select another client's folder.                                                                                                             |
| PRD-BR-002 | Folder changes require explicit operator selection. Old folders remain owned by the original group, old files stay put, and accepted downloads/imports retain their destination. Matching labels never authorize merging. |
| PRD-BR-003 | Stopping, sleeping and disconnecting retain enabled status. Intentional pause closes an enabled period.                                                                                                              |
| PRD-BR-004 | WhatsApp timestamps have one-second resolution. Use persisted half-open intervals [start, end), conservative scan overlap and message IDs; disclose boundary precision. Previously accepted rows retain eligibility. |
| PRD-BR-005 | A history window is evidence of exposed history only; deletion/expiration gaps cannot be guaranteed detectable. Never label unavailable history fully recovered.                                                     |
| PRD-BR-006 | Collect all eligible attachments; no assertion that a file is an invoice, tax-valid or accounting-ready.                                                                                                             |

## 16. User roles and permissions

The sole operator uses their Windows account. No public registration, staff roles or remote authorization is included. Session linking requires the account owner.

## 17. Reporting requirements

FR-007 and FR-013 are the first-release operational reports. Show queue and failure totals, original filenames where available, client labels and recovery warnings. CSV exports are future scope.

## 18. Data requirements

Group IDs/labels/current and historical folder ownership, pinned per-download destinations, monitoring periods, message metadata/outcomes/hashes/paths, normal checkpoints, explicit date-range jobs/matched messages and migration version. Do not store message bodies or attachment bytes in the database.

## 19. External integrations

Existing unofficial WhatsApp Web adapter and installed browser. The initial phone link remains necessary; automation compatibility is unverified until real UAT. No paid hosting or API subscription is planned.

## 20. Security and privacy requirements

| ID          | Requirement and verification                                                                                                                         |
| ----------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| PRD-SEC-001 | Bind only to loopback; reject wrong host/origin and missing or invalid API token. Verify HTTP negative cases.                                        |
| PRD-SEC-002 | Enforce destination containment, clean Windows filenames and reject managed-tree symlinks/junctions; verify traversal and junction tests.            |
| PRD-SEC-003 | Render external labels as text, apply CSP, and expose no arbitrary file/session download endpoint; inspect routes and injected-label behavior.       |
| PRD-SEC-004 | Keep sessions, databases, attachments and backups out of source control; avoid QR/session/body/byte logging. Inspect ignore rules and code.          |
| PRD-SEC-005 | Never execute attachments, send messages, upload invoices to another service or bypass machine protections. Inspect entry points/adapter calls.      |
| PRD-SEC-006 | Backups inherit the operator's private storage boundary; document encryption/access responsibility and exclude session backups from routine sharing. |

## 21. Performance expectations

Use NFR-003/004 as initial targets. Recovery depends on WhatsApp/network availability, so no universal completion-time SLA is claimed. Collect actual group/file volumes before raising capacity commitments.

## 22. Constraints and dependencies

One computer, NTFS-compatible atomic file publication, adequate storage/memory, browser permissions, Internet for WhatsApp, periodic account relinking and upstream message visibility. Local log/folder viewing can work without WhatsApp being online.

## 23. Risks and mitigations

Wrong-client filing: strict IDs and negative tests. Missing history: bounded scans with explicit incomplete results. Crashes: persistent queue/checkpoints and atomic publication. Bad migration: consistent backup and transaction. Upstream breakage: separate adapter and live release gate.

## 24. Success metrics

Release fixtures: zero misrouted writes, zero overwritten differing files, exactly one saved physical copy for repeated exact bytes per group, all exposed eligible fixture attachments queued after recovery, and all seeded incomplete/error scans visibly identified. Operational time savings remain unmeasured.

## 25. Out-of-scope items

See brief §6 and its approved extension. No automatic pre-monitoring import, cloud filing, automated sending, invoice interpretation, multi-user service or guaranteed expired-file recovery. Historical imports require an explicit group/date request.

## 26. Open questions

Actual group/file volumes, final root and backup destination, branding, budget and date constraints remain unprovided. Live adapter availability is a technical release blocker; these details are not invented requirements.

## 27. Assumptions

The operator controls the linked account and has normal access to selected groups; Windows storage is trusted and sufficiently available. Confirm during UAT. New engineering targets and defaults are recommendations within approved scope, not user-provided measurements.

## 28. Requirement traceability

All IDs map to components, workflow, task, test and evidence in [traceability](07_TRACEABILITY_MATRIX.md). Missing live evidence is explicitly distinct from a passing fixture test.

Security review verification update: existing SEC-001–006/FR-018/NFR-007 are covered by TASK-023 and the 30 October report. JSON/media shape validation, session-boundary publication and read-only duplicate lookup implement those existing safety requirements; no new authentication scope or guarantee of malware-free attachments is introduced.


1.6.1 clarification for PRD-FR-035/044: ordinary setup requests administrator permission directly and defaults to standard Program Files; an administrator/coordinator can explicitly invoke /CURRENTUSER for per-user fallback. Reject location changes only for confirmed existing installation records with a readable nonempty path; do not claim an old installation based on an absent record. Existing scope/running-program protections remain.
