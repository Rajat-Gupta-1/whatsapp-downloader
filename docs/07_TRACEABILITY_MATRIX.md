# Requirements traceability

This matrix links requirements to implementation/verification responsibility. Code presence is not live verification. `fixture` means native isolated tests; LIVE cases require an operator/account. Evidence belongs in [verification](testing/verification.md) and [current state](06_CURRENT_STATE.md).

Milestone update, 28 October: periods, reversible migration, retained queue work, bounded adapter, recovery orchestration and status UI are now implemented and verified with fixtures/API checks. The final column below preserves the initial gap classification rather than declaring live acceptance. Actual stable test case IDs and source files are in the [automated case catalogue](testing/automated-cases.md). Live verification remains outstanding wherever indicated.

Screens: UI-01 connection, UI-02 group setup/recovery, UI-03 download activity, UI-04 explicit older-file imports. Common tasks: TASK-002 defines requirements; TASK-014 checks document consistency. Individual task acceptance is in [TASKS](../TASKS.md).

29 October update: TC-WA-001 verifies explicit browser shutdown (FR-018/NFR-001). Edge/Chrome isolated QR checks pass; operator linking and saved-session restart pass LIVE-001 (FR-001). UI-AUTO-001 verifies isolated desktop/narrow controls, pause/resume/recovery warnings and file destinations (FR-003/006/009/013, NFR-005); one rerun timed out without identifying its step, and a rerun with added step diagnostics passed. Real files/history and full accessibility remain unverified. Initial-gap cells below remain historical.

Later 29 October live milestone supersedes those earlier live gaps: TC-ID-001–005 and ADR-005 verify full-ID descriptor/message compatibility (FR-002/004/011/012, BR-001, SEC-002/004); TC-MEDIA-001–004 and ADR-006 verify the declared-type fallback (FR-004/008, BR-001, SEC-002). LIVE-002 passed real formats, within/across-group duplicates and same-name different bytes (FR-003–006, BR-001/002). LIVE-003 downtime recovery passed (FR-011/012); actual unavailable/truncated history remains unexercised live (BR-005). LIVE-004 passed pause exclusion and retained queue/resume (FR-009/010, BR-003/004). LIVE-005 technical copy passed integrity/count/hash checks (FR-017, SEC-006); operator review remains pending. Latest native suite 42/42; see live acceptance for remaining release gates.

| PRD ID      | Technical component                  | Screen           | Workflow       | Tasks           | Verification                              | Initial gap                    |
| ----------- | ------------------------------------ | ---------------- | -------------- | --------------- | ----------------------------------------- | ------------------------------ |
| PRD-FR-001  | WhatsAppConnection                   | UI-01            | WF-001         | 003,012         | LIVE-001, smoke                           | Live blocked                   |
| PRD-FR-002  | control-server, group discovery      | UI-02            | WF-002         | 009,011         | control-server.test.js                    | Fixture only                   |
| PRD-FR-003  | safe-paths, store                    | UI-02            | WF-002/003     | 005,006,012     | safe-paths/downloader + LIVE-002          | Live unverified                |
| PRD-FR-004  | source, downloader                   | UI-03            | WF-003         | 006,012         | downloader + LIVE-002                     | Real formats unverified        |
| PRD-FR-005  | downloader publication               | UI-03            | WF-003         | 006,011         | same-filename test                        | Existing fixture               |
| PRD-FR-006  | per-group hash lookup                | UI-03            | WF-003         | 006,012         | duplicate/isolation tests + LIVE-002      | Live unverified                |
| PRD-FR-007  | store, API, activity renderer        | UI-03            | WF-003         | 009,011         | API/download tests, UI check              | UI extension pending           |
| PRD-FR-008  | downloader retry/manual API          | UI-03            | WF-003         | 006,011         | transient/permanent failure test          | Existing fixture               |
| PRD-FR-009  | monitoring periods                   | UI-02            | WF-002         | 005,006         | migration/interval tests                  | Not implemented at baseline    |
| PRD-FR-010  | eligible queue selection             | UI-02/03         | WF-002/003     | 006,008         | pause/resume retention tests              | Baseline bug                   |
| PRD-FR-011  | history/recovery/main                | UI-02            | WF-004         | 007,008,012     | history/recovery tests + LIVE-003         | Not implemented at baseline    |
| PRD-FR-012  | checkpoint + queue persistence       | UI-02            | WF-004         | 005,008         | partial/enqueue/same-second/restart tests | Not implemented at baseline    |
| PRD-FR-013  | recovery state/API/UI                | UI-02            | WF-004         | 008,009         | recovery/API/UI checks                    | Not implemented at baseline    |
| PRD-FR-014  | migrations + SQLite snapshot         | Operator startup | WF-005         | 005,010         | migration backup/restore tests            | Not implemented at baseline    |
| PRD-FR-015  | DemoConnection, separate config      | UI-01–03         | WF-001–004     | 009,011         | demo review, separate root tests          | Demo baseline verified         |
| PRD-FR-016  | configuration                        | Startup/UI-02    | WF-004         | 008,011         | config defaults/bounds tests              | Recovery settings pending      |
| PRD-FR-017  | migration + deployment procedure     | Operator files   | WF-005/006     | 010,012,013     | fixture restore + LIVE-005                | Operator restore unverified    |
| PRD-FR-018  | main lifecycle/instance guard        | UI-01            | WF-001/003/004 | 008,011,013     | stop/restart fixtures, operator launch    | Target launch blocked          |
| PRD-FR-019 | installer/build script/bundled runtime | Windows setup/UI-01 | WF-007 | 015,016 | DIST-003/004/005 | Packaging extension; verification pending |
| PRD-FR-020 | configuration/startup options/data root | Windows setup | WF-007/006 | 015,016 | DIST-001/004 | Configuration fixtures pass; lifecycle pending |
| PRD-FR-021 | installed launchers/shortcuts/instructions | Windows setup/UI-01 | WF-007/001 | 015,016 | DIST-004/005 | Installer verification pending |
| PRD-FR-022 | clean staging/payload audit/manifest | Build process | WF-007 | 015,016 | DIST-002/003 | Audit fixtures pass; compile pending |
| PRD-FR-023 | dropdown filter/public UI | UI-02 | WF-002 | 017,020 | UI-AUTO-001 search/no-match | Fixture/UI pass; live UAT pending |
| PRD-FR-024 | group-folders/schema2/store/downloader/picker/API | UI-02/03 | WF-002/003/005/006 | 018,020 | TC-FOLDER, TC-MIG-005–006, TC-FOLDER-API-001, UI-AUTO-001, LIVE-006 | Fixture/UI/migration pass; native/live UAT pending |
| PRD-FR-025 | historical-imports/date-range/store/shared adapter queue | UI-04/03 | WF-008 | 019,020 | TC-IMPORT/DATE/SERIAL, TC-FOLDER-API-001, UI-AUTO-001, LIVE-006 | Fixture/UI pass; actual history availability pending |
| PRD-FR-026 | WhatsAppConnection unlink/API | UI-01 | WF-009 | 021 | TC-UNLINK-003/004, API/UI demo, operator UAT | Fixture verified; real logout unexecuted |
| PRD-FR-027 | groups.linked/period transaction/API | UI-02 | WF-009 | 021 | TC-UNLINK-001/002, API/UI | Fixture verified; real removal unexecuted |
| PRD-FR-028 | native IFileDialog helper/serialized route | UI-02 | WF-002 | 021 | compile-only check, API fixture, operator foreground UAT | Compiles; native UI unverified |
| PRD-FR-029 | dashboard and duplicate guide | UI-03 | WF-003 | 021 | source review, existing duplicate tests, UI | Documented; existing detection unchanged |
| PRD-FR-030 | relativeFolder/download publication | UI-02/03 | WF-003 | 022 | TC-LAYOUT-001/002, UI-AUTO-001 | Native/UI fixtures; live UAT pending |
| PRD-FR-031 | persisted import/download layouts | UI-04/03 | WF-008 | 022 | TC-LAYOUT/MIG, history/UI | Native/UI fixtures; availability limits retained |
| PRD-FR-032 | /activity assets, API view, cards | UI-03 | WF-003 | 022 | API/UI navigation/rows/retry | Fixture verified; operator usability pending |
| PRD-FR-033 | Downloads resolver/suggestion/default save | UI-02 | WF-002 | 022 | TC-PICKER-002, config/API/UI | Isolated paths only; clean-PC pending |
| PRD-NFR-001 | launchers, config, adapter           | UI-01            | WF-001         | 003,011,013     | startup/smoke                             | Browser launch failing         |
| PRD-NFR-002 | module boundaries                    | All              | All            | 002,011,014     | source review                             | Review required                |
| PRD-NFR-003 | finite serial history scans          | UI-02            | WF-004         | 007,008         | cap/concurrency tests                     | Pending                        |
| PRD-NFR-004 | state endpoint                       | All              | WF-002         | 011             | 20-group/1000-row p95 test                | Unmeasured                     |
| PRD-NFR-005 | responsive semantic UI               | All              | All            | 009,012         | 390/1440 keyboard/layout UAT              | New UI unverified              |
| PRD-NFR-006 | per-group recovery errors            | UI-02            | WF-004         | 008             | failing-first-group test                  | Pending                        |
| PRD-NFR-007 | deterministic file publication       | UI-03            | WF-003         | 006,011         | crash publication test                    | Existing fixture               |
| PRD-BR-001  | group identity/path policy           | UI-02/03         | WF-002/003/004 | 006,007,012     | wrong identity + LIVE-002                 | Critical live evidence missing |
| PRD-BR-002  | current/past root ownership                    | UI-02            | WF-002         | 005,011         | rename/duplicate-label tests              | Existing fixture               |
| PRD-BR-003  | durable periods                      | UI-02            | WF-002/004     | 005,008         | pause vs stop fixtures + LIVE-004         | Pending                        |
| PRD-BR-004  | seconds/overlap/accepted eligibility | UI-02/03         | WF-003/004     | 005,006,008     | boundary/retention tests                  | Pending                        |
| PRD-BR-005  | conservative scan status             | UI-02            | WF-004         | 007,008,009,012 | short/empty/capped history + LIVE-003     | Pending/live unknown           |
| PRD-BR-006  | collect without invoice claims       | UI-03            | WF-003         | 002,011         | UI/source review                          | Preserve behavior              |
| PRD-SEC-001 | loopback host/origin/token           | All              | All            | 009,011         | HTTP negative cases                       | Existing fixture               |
| PRD-SEC-002 | safe-paths                           | UI-02/03         | WF-002/003     | 006,011         | traversal/reserved/junction tests         | Existing fixture               |
| PRD-SEC-003 | renderer/CSP/route allowlist         | All              | All            | 009,011         | source/headers/injected-label check       | UI review pending              |
| PRD-SEC-004 | ignores/logging/private state        | Operator files   | All            | 004,011,014     | ignore/console/source review              | Review required                |
| PRD-SEC-005 | adapter no-send/no-bypass            | All              | WF-001/003     | 003,007,011     | adapter calls and failure handling review | Retain protection              |
| PRD-SEC-006 | private snapshot/backup procedure    | Operator files   | WF-005/006     | 010,012,013     | snapshot location + LIVE-005              | Operator backup pending        |

Full task names use the TASK- prefix; numerical cells are references to that task catalogue. New tests listed here are planned until the verification record records an actual passing run. Current-state and release evidence override no requirement; they describe verification status only.

Packaging milestone, 29 October: FR-019–022 have configuration/payload fixture evidence, compiled EXE and current-PC installed lifecycle evidence (DIST-001–004). Native 48/48, exact manifest match for 5,264 installed files, setting/data preservation through upgrade/uninstall and zero reported production audit advisories. DIST-005 independent clean-PC operation remains unverified; pending cells above preserve initial packaging gaps rather than current completion claims.

Folder/history milestone: 63 native cases pass, including schema-2 backup/rollback and pinned destination ownership; UI-AUTO-001 covers all three additions. Actual source upgrade preserved seven existing records with zero import jobs created; no actual folder remap/history import was run. FR-003/014, BR-001/002 and SEC-002 additionally map to TASK-018/020 and new folder/API/migration cases. Shared serialization extends NFR-003. LIVE-006 and independent DIST-005 remain unverified; fixture results cannot close those gates.

FR-023 title-only selection and FR-028 prepared native Browse additionally map to TASK-022/ADR-010, TC-PICKER-001 and updated UI checks. Empty/current flat, range and retained monthly outputs remain under exact group ownership; security/path/dedup mappings are extended by layout/API negative cases.

TASK-023/ADR-011/security report extend SEC-001 with SEC-HTTP-001–035 and private routes; SEC-002/FR-003/005/006 with SEC-PATH/FS/DL and original routing tests; SEC-003 with SEC-UI-001/002; SEC-004/006 with source/payload/backup review; SEC-005 with passive-attachment/no-send review and scoped unlink cases; FR-018/NFR-007 with SEC-DL-001/002/005/006 and SEC-STATE guards. Earlier mappings remain; no fixture closes a LIVE/DIST-005 gate.

| PRD-FR-034 | launcher/main/server | Overview stop | WF-010 | 024 | API confirmation + UI cancelled/confirmed stop + isolated process stop | Native/UI/quiet fixture pass |
| PRD-FR-035 | installer/cache options | Setup | WF-007/010 | 024 | cache fixture, manifest/signatures, install lifecycle; all-user UAT | Private cache/per-user lifecycle pass; all-user pending |
| PRD-FR-036 | state/help/manual release | Overview/help | WF-010 | 024 | version/help browser, checksums/retention | No automatic updater |
| PRD-FR-037 | SVG/ICO/adapter/help | Brand/Demo/QR | WF-001/010 | 024 | browser render, native compile; second-PC operator report | Second-PC pending |

PRD-FR-025 three-month cap additionally maps to TASK-024, import-date-range and historical-import tests (calendar/leap/month-end, one day over, blocked retained range/retry).

| PRD-FR-038 | date-range-calendar/import-date-range | Range dialog | WF-008 | 025 | 91-day/leap/DST unit and desktop/mobile presets/jumps/typed/Cancel/Escape browser | Native/UI fixture pass; LIVE-009 pending |
| PRD-FR-039 | WindowsStartup/helper/launcher/installer | Startup toggle/status | WF-007/011 | 025 | Mock and native disposable Unicode registry fixture, opt-out/foreign ownership, hidden launcher/duplicate/uninstall | Actual logon pending |
| PRD-FR-040 | AutomaticConnection/recovery | Connection/recovery summary | WF-004/011 | 025 | Network-late retry/suspend/coalescing and durable overnight/weekend fixture | Real logon/network UAT pending |
| PRD-FR-041 | downloader/media_retry_schedule/MediaRetries | Filtered activity/next retry | WF-003/011 | 025 | Reopen/backoff/caps/pause/live-priority/safety-classification/migration fixtures | Real unavailable media UAT pending |

PRD-FR-025 now maps to TASK-025's 91-day tests; schema5 migration/restore extends FR-014/022 and SEC-006. Earlier calendar-month candidate evidence is historical, not the current limit.

| PRD-FR-042 | shared picker/calendar/public | Overview/history/dialog | WF-008/010 | 026 | Hidden UI search/no-match/keyboard/paused/text injection, order/removal/compact heights | Final169 native + UI fixture pass; live gates separate |
| PRD-FR-043 | main/adapter/AbortSignal/native recovery | Stop/connection | WF-001/004/010 | 026 | Native no-link stop, launch-abort/failure cleanup, helper policy, process fixture | Scope/Stop fixtures pass; QR live unconfirmed |
| PRD-FR-044 | installer/launcher/startup preferences | Setup/branding | WF-007/011 | 026 | Choice revision/opt-out, setup metadata, exact payload/lifecycle/shortcuts | Setup yes/no + lifecycle pass; UAC/sign-in pending |


PRD-FR-035/044 additionally map to TASK-027, installer explicit record validation/elevation and DIST-004 fresh-no-record/same-folder-upgrade/changed-folder-block checks. Current-machine fresh/upgrade/changed-folder/lifecycle checks pass in setup verification report; real UAC stays separate.


TASK-028 additionally verifies existing PRD-NFR-001/002/005/007 and critical routing/recovery/security requirements under behavior-preserving maintenance: shared UI/helper ownership, removed dead code/styles, native169 cases, full UI/injection/compact layouts,68 syntax checks and source/payload/installer lifecycle evidence. See [cleanup review](testing/CODE_CLEANUP_2026-11-01.md) and [per-file decisions](testing/CODE_CLEANUP_FILE_REVIEW_2026-11-01.csv). No new product requirement or live verification claim.


TASK-029 maps PRD-FR-001/040/043 and NFR-001 to compiled parent-creation policy regression, full173-result native suite, exact scoped operator orphan recovery and actual installed ready-status verification using explicit Chrome. Same-payload installer lifecycle/clean manifest/tool provenance gate1.6.4 packaging; no broader independent-PC/UAC certification.


| PRD-FR-045 | browser-discovery / ConnectionBrowser / API / native CMD entry points | Connection card | WF-001/007/010/011 | 031 | Deterministic discovery/config persistence/API denial fixtures, UI normal Connect plus recovery button, actual packaged CMD fresh/default QR/duplicate/Stop, installer retention | Fixture/current-machine checks; affected staff-PC pilot pending |

TASK-031 also extends FR-001/034/035/040/043. Target-computer screenshots are observed failures, not evidence of completed remediation on that computer.


| Requirement | Component | Screen and workflow | Task | Verification and evidence |
| --- | --- | --- | --- | --- |
| PRD-FR-046 | WebView2 host, Baileys connection, separate root and attachment index | Dashboard, WF-012 | TASK-032 | Adapter fixtures, desktop smoke and fresh direct QR pass. Live account and recovery verification pending. [Local evidence](testing/STANDALONE_PILOT_VERIFICATION.md). |
| PRD-FR-047 | Baileys batch delivery, downloader periods, native launcher and setup startup choice | Dashboard, WF-012 and WF-011 | TASK-032 | Offline batch fixtures and isolated launcher/setup tests pass. Fresh automatic offline and actual Windows sign-in acceptance pending. [Gap correction evidence](testing/STANDALONE_GAP_CORRECTIONS_2026-11-05.md). |
| PRD-FR-048 | Inno Setup and local team guide | Overview, Update app and setup | WF-007 and WF-010 | TASK-033 | Isolated version upgrade, custom directory, startup preference, preserved data and navigation |
| PRD-FR-049 | Overview rendering and disclosure | Download older files | WF-008 | TASK-033 | Hidden browser fixture with active and completed requests, count, scroll and request controls |
| PRD-FR-050 | Desktop setup, native window, configuration and folder validation | Desktop setup, Overview and client folder form | WF-002, WF-007, WF-010 | TASK-034 | Upgrade from 1.7.2 QA, renamed shortcuts and uninstall entry, external folder and ownership tests, clean payload |
| PRD-FR-051 | Schema 6, sender resolution and downloader checks | Group Blocked senders dialog and Activity | WF-013 | TASK-035 | Exact-group/number, LID/PN, history/retry/concurrency, migration, authenticated API and hidden modal tests |
| PRD-FR-052 | DiagnosticLog, fixed-file SMB worker and collection instrumentation | Support logs on Overview | WF-014 | TASK-036 | Allowlist/privacy, rotation, persistence, copy isolation, timeout, duplicate evidence, share probe, protected API and hidden UI |
| PRD-FR-053 | AutomaticConnection explicit resume and direct-adapter close code | Connect WhatsApp | WF-001, WF-014 | TASK-036 | Scheduled linkRequired hold, manual relink and disconnect-code fixture |
| PRD-FR-054 | Protocol helper, direct socket and private successful-version cache | Connect WhatsApp and Support logs | WF-001, WF-014 | TASK-037 | Bundled 405 reproduction, corrected fresh QR, rejection/cache/cooldown/override fixtures and installed QR |
| PRD-FR-055 | Downloader filename reservation and atomic publication | Activity original and saved names | WF-003 | TASK-038 | Original stem/extension, collision, restart, reserved conflict and old publication recovery fixtures, hidden Activity and installer lifecycle |
