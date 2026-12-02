# Development execution plan

Scope approved 28 October 2026. All estimates below are engineering estimates, not delivery promises. S ≈ up to 2 focused hours; M ≈ 2–6 hours; L ≈ 6–12 hours; external delays are unbounded. No date/budget commitment is inferred.

## Roadmap, dependencies and status

| ID       | Title                                             | Phase       | Priority | Status    | Depends on      | Estimate     |
| -------- | ------------------------------------------------- | ----------- | -------- | --------- | --------------- | ------------ |
| TASK-001 | Confirm brief and scope                           | Discovery   | P0       | COMPLETED | —               | S            |
| TASK-002 | Requirements, architecture, design and plans      | Planning    | P0       | COMPLETED | 001             | L            |
| TASK-003 | Target-machine WhatsApp feasibility               | Integration | P0       | COMPLETED | 001             | M + external |
| TASK-004 | Preserve source baseline                          | Foundation  | P0       | COMPLETED | 002             | S            |
| TASK-005 | Versioned periods/state migration                 | Foundation  | P0       | COMPLETED | 004             | M            |
| TASK-006 | Retain accepted queue work                        | Collection  | P0       | COMPLETED | 005             | M            |
| TASK-007 | Bounded history adapter                           | Integration | P0       | COMPLETED | 002             | M            |
| TASK-008 | Recovery service and scheduler                    | Recovery    | P0       | COMPLETED | 005,006,007     | M            |
| TASK-009 | Recovery API and interface                        | Experience  | P1       | COMPLETED | 008             | M            |
| TASK-010 | Migration/restore verification                    | QA          | P0       | COMPLETED | 005             | M            |
| TASK-011 | Regression, security and local performance checks | QA          | P0       | COMPLETED | 006,008,009,010 | M            |
| TASK-012 | Real-account and operator acceptance              | Acceptance  | P0       | IN PROGRESS | 003,011       | M + operator |
| TASK-013 | Release and rollback handover                     | Release     | P0       | BLOCKED   | 012,016,023,024,025,026,027,028,029 | M            |
| TASK-014 | Documentation/traceability consistency            | Planning/QA | P1       | COMPLETED | 002             | S            |
| TASK-015 | Windows installer and private installed data      | Packaging   | P1       | COMPLETED | 002,014         | M            |
| TASK-016 | Installer lifecycle and target validation         | Packaging QA | P0      | IN PROGRESS | 015           | M + target PC |
| TASK-017 | Searchable group selection | Experience | P1 | COMPLETED | 014 | S |
| TASK-018 | Selected and retained client destinations | Storage/Collection | P0 | COMPLETED | 014 | L |
| TASK-019 | Explicit date-range historical imports | Integration/Experience | P1 | COMPLETED | 018 | L |
| TASK-020 | Version 1.1.0 candidate verification | QA/Packaging | P0 | COMPLETED | 017,018,019 | M |
| TASK-021 | Dropdown, unlink controls, modern picker and duplicate guidance | Experience/QA | P1 | COMPLETED | 020 | L |
| TASK-022 | Flat/range layouts, activity page and prepared Browse | Experience/QA | P1 | COMPLETED | 021 | L |
| TASK-023 | Security review, hardening and test report | Security/QA | P0 | COMPLETED | 022 | L |
| TASK-024 | Team installation, quiet launch, branding and range cap | Packaging/Experience | P1 | COMPLETED | 023 | L |
| TASK-025 | 91-day calendar, automatic startup/recovery and media retries | Reliability/Experience | P0 | COMPLETED | 024 | L |
| TASK-026 | Installed shutdown/profile recovery, setup consent and UI refinement | Reliability/Packaging/UI | P0 | COMPLETED | 025 | L |
| TASK-027 | Diagnose setup location block and make elevation default | Packaging QA | P0 | COMPLETED | 026 | M |
| TASK-028 | File-by-file code cleanup and regression verification | Maintenance | P1 | COMPLETED | 027 | L |
| TASK-029 | Reused-parent PID recovery and installed connection repair | Reliability/Packaging | P0 | COMPLETED | 028 | M |
| TASK-030 | Private GitHub source repository | Source control | P1 | COMPLETED | 029 | S |
| TASK-031 | Staff browser selection and duplicate launch recovery | Reliability/Packaging/UI | P0 | COMPLETED | 030 | L |
| TASK-032 | Standalone desktop and direct WhatsApp pilot | Integration/UI | P1 | TESTING | 031 | L |
| TASK-033 | Desktop in-place update and compact range requests | Packaging/UI | P1 | COMPLETED | 024,027 | M |
| TASK-034 | Office Desktop branding and client destinations | Packaging/UI | P1 | COMPLETED | 018,033 | M |
| TASK-035 | Group-specific blocked senders | Collection/UI | P1 | COMPLETED | 018,034 | M |
| TASK-036 | Office diagnostics and explicit relink recovery | Reliability/Support | P0 | COMPLETED | 035 | M |
| TASK-037 | Recover rejected WhatsApp protocol versions | Reliability/Packaging | P0 | COMPLETED | 036 | M |
| TASK-038 | Readable original attachment filenames | Collection/UI | P1 | COMPLETED | 037 | M |

IDs below use full TASK prefixes in references even when the dependency table abbreviates them. Statuses are task acceptance results, not forecasts.

## Task contracts

Each task inherits these rules: inspect existing files; implement only approved scope; update current state and traceability at milestones; record actual command/test outcomes. PRD references below omit only the `PRD-` prefix for readability. All technical sections refer to `docs/02_TRD.md`.

### TASK-001 — Confirm brief and scope

Description/instructions: review known requirements and ask only architecture-changing questions; record explicit approval. Requirements: brief BRIEF-001–010. TRD: scope prerequisite. Workflows: all. Files: `docs/00_PROJECT_BRIEF.md`. Acceptance/test: user confirms one operator and recovery and approves scope. Evidence: follow-up answers and 28 October “you can continue now” after approval request; approval recorded in brief. No code test applies.

### TASK-002 — Requirements, architecture, design and plans

Description/instructions: populate requested documents/ADRs with consistent IDs, actual current state and no empty placeholders. Requirements: all PRD IDs; process BRIEF-010. TRD: all. Workflows: WF-001–006. Files: AGENTS, docs/01–11, ADRs, UI/API support, TASKS, CHANGELOG and README index. Acceptance: all required topics addressed, scope not broadened, planned/implemented/verified distinguished. Tests: document-link/reference review and TASK-014. Evidence: All requested project documents and supporting ADR/UI/API/test artifacts populated; local links, IDs and dependency checks passed, with manual consistency review and explicit live gaps.

### TASK-003 — Target-machine WhatsApp feasibility

Description/instructions: run isolated normal linking smoke check; investigate errors without security bypass; operator links only when browser is available. Requirements: FR-001/004/011, SEC-005. TRD: §§12/13/26 and ADR-005/006. Workflow: WF-001/004. Files: adapter, identity/group/media compatibility modules, smoke script and evidence. Acceptance: linking screen appears and real history access is demonstrated with operator. Tests: smoke, TC-ID/TC-MEDIA, LIVE-001 and LIVE-003 recovery. Evidence: 29 October Edge/Chrome QR, operator link and saved-session restart passed. After fixing observed upstream ID/media compatibility failures, both selected groups completed bounded history reads and a file sent while stopped recovered on restart with its expected hash. No browser store/vendor/security modification or dependency change.

### TASK-004 — Preserve source baseline

Description/instructions: snapshot code/config/docs before runtime edits; exclude real state/session/attachments and dependencies. Requirements: FR-014/017, SEC-004. TRD: §§19/23. Workflow: WF-005. Files: private source snapshot under ignored `.local/code-backups/`. Acceptance: snapshot readable and expected source paths present. Tests: inspect archive listing. Evidence: Source snapshot .local/code-backups/before-recovery-2026-10-28.zip created and inspected: 49 entries, excluding operational sessions and attachments.

### TASK-005 — Versioned periods/state migration

Description/instructions: add user_version migration, verified consistent pre-migration SQLite backup, periods and recovery state; transactionally handle pause/resume; retain legacy mappings/downloads. Requirements: FR-009/014/017, BR-003/004. TRD: §§6/7/19/23. Workflow: WF-002/005. Files: storage migrations/store and migration tests. Acceptance: no legacy row changes, one open period, no invented old pauses, idempotent migration and failure abort. Tests: legacy fixture backup/restore, same-second boundaries, future schema. Evidence: Version-1 migration and period tests pass: legacy data/paths retained, consistent snapshot integrity and restore verified, failed backup/migration aborts, future version rejected and reopening idempotent.

### TASK-006 — Retain accepted queue work

Description/instructions: accept new messages against periods; choose pending work only for enabled groups; retain accepted rows when paused; recheck before publication. Requirements: FR-004–010, BR-001–004, NFR-007. TRD: §§5/7/11/13. Workflow: WF-003. Files: downloader/store tests. Acceptance: old accepted work survives pause/resume and wrong-group identities remain blocked. Tests: downloader suite plus new retention cases. Evidence: Downloader regression tests pass, including accepted work retained through mid-download pause/resume, prior enabled periods, wrong identities, collisions and crash publication.

### TASK-007 — Bounded history adapter

Description/instructions: use installed public fetchMessages contract, identity checks, finite progressive windows and truthful boundary metadata. Requirements: FR-011/012, BR-005, NFR-003. TRD: §12/ADR-003. Workflow: WF-004. Files: history adapter utility, real/demo adapters and fixture tests. Acceptance: no unlimited call; cap/no-progress/empty results incomplete; wrong chat rejected. Tests: fake chat contract cases. Evidence: Finite-window adapter fixtures pass for growth, cap, short/empty history and wrong chat/message identities. No live WhatsApp verification is implied.

### TASK-008 — Recovery service and scheduler

Description/instructions: serial group scans on ready/timer/manual, stable through-time, overlapping checkpoint, enqueue-before-advance, per-group errors and stop lifecycle. Requirements: FR-010–013/016/018, NFR-003/006. TRD: §§5/12–14/16/18. Workflow: WF-004. Files: recovery service, configuration, main wiring and tests. Acceptance: incomplete/enqueue-failed scan never advances; exposed eligible files still queue; other groups continue; repeated scans idempotent. Tests: recovery fixtures including same-second and interrupted scans. Evidence: Six recovery cases pass: overlapping same-second checkpoint, incomplete scan, enqueue interruption, group isolation/continuation, period eligibility and trigger coalescing/disconnect.

### TASK-009 — Recovery API and interface

Description/instructions: extend state compatibly, add manual scan and clear per-group status/coverage; preserve controls and text-based rendering. Requirements: FR-007/013, NFR-005, SEC-001/003. TRD: §§4/8/14. Workflows: WF-001/002/004. Files: server/public/API tests. Acceptance: disconnected request rejected; no overlapping scan; UI distinguishes scan and download outcomes; existing group form remains usable. Tests: API fixtures, browser or documented manual UI review. Evidence: Extended API tests pass; isolated UI checked at 1440px/390px with manual recovery and keyboard save/pause/resume. Overflow fixed and rechecked. Full accessibility and real-account UAT remain TASK-012.

### TASK-010 — Migration/restore verification

Description/instructions: inspect legacy snapshot with SQLite integrity_check and reopen it; verify migrated restart and checkpoint/period persistence. Requirements: FR-014/017, SEC-006. TRD: §§19/23. Workflows: WF-005/006. Files: migration/restore tests and deployment instructions. Acceptance: backup restores legacy data exactly and fresh/migrated repeated starts work. Tests: isolated fixture restore; real operator restore remains UAT. Evidence: Legacy snapshot integrity/read-only inspection, restored-copy migration and checkpoint persistence verified in native tests. No real operator state was opened; operator restore remains LIVE-005.

### TASK-011 — Regression, security and performance

Description/instructions: run full native suite; measure state API target; review paths/token/origin/logging and config compatibility. Requirements: all critical FR/BR/SEC, NFR-001–007. TRD: §§15/18/22. Workflows: all. Files: tests, evidence report and traceability. Acceptance: no failing native tests, no routing/overwrite regression; record p95 against PRD target and unresolved UI/live gaps. Tests: node --test, UI check where possible, dependency audit only if dependency changes. Evidence: Latest suite 42 passed/0 failed, including browser shutdown, ID normalization/read-only group discovery and MIME fallback; UI-AUTO-001 passes with isolated headless browser/server. PERF-001 p95 3.70ms below 500ms on 28 October. Remaining acceptance limits recorded in verification report.

### TASK-012 — Real-account and operator acceptance

Description/instructions: operator links account and shares non-sensitive files in two test groups; verify stop/disconnect recovery, pause behavior and paths. Requirements: FR-001/004/006/009–014/017, BR-001–005. TRD: §28. Workflows: all. Files: `docs/testing/live-acceptance.md`. Acceptance: every LIVE case passes, zero misrouting, incomplete history honestly shown. Tests: LIVE-001–006 (new folder/history UAT remains unexecuted). Evidence: LIVE-001/002/004 passed on 29 October: real PDF/XLSX/JPEG, independent same-PDF copies, within-group duplicate, same-name different photos, pause exclusion and accepted-queue retention/resume. LIVE-003 downtime recovery passed; unavailable/truncated history was not reproduced live. LIVE-005 separate recovery copy verified (6 saved files, 7 records, integrity ok); operator review remains pending. No full release acceptance claimed.

### TASK-013 — Release and rollback handover

Description/instructions: apply deployment/security checklist, package selected source, provide config, migration, backup, restore, rollback and known issues. Requirements: FR-014–018, all SEC. TRD: §§19–21/28. Workflows: WF-005/006. Files: deployment/security/current-state/changelog/release notes. Acceptance: prior tasks complete and target-machine/operator acceptance recorded. Tests: startup/smoke on release candidate and rollback rehearsal on copy. Evidence: not releasable yet.

### TASK-014 — Documentation/traceability consistency

Description/instructions: validate links and requirement/task/workflow IDs; compare status to actual test evidence; review required topics and dependency ordering. Requirements: all IDs, BRIEF-010. TRD: §28. Workflows: all. Files: documentation check script and readiness report. Acceptance: no broken local document links or missing critical mappings; unresolved verification is listed. Tests: document checker and human consistency review. Evidence: Local documentation links, all 37 requirement mappings, task/workflow IDs/statuses and dependency acyclicity checked; manual review aligns requirements/design/workflows/evidence and leaves release NOT READY.

### TASK-015 — Windows installer and private installed data

Description: authorized by 29 October installer request. Implement clean Inno Setup source/EXE build, bundled verified Node/production dependencies, safe payload audit and separate writable data root. Priority P1; dependencies TASK-002/014. Requirements PRD-FR-019–022; TRD §§16/20/21, ADR-007; workflow WF-007. Files: installer/, config/default-settings.json, startup/configuration, packaging scripts and fixtures. Instructions: keep source behavior compatible, exclude operator state, avoid links to the development machine, preserve settings/data, retain notices/checksums. Acceptance: compiled clean candidate, imports/config tests and manifest verification pass. Tests: native configuration/startup/payload suite, DIST-003. Evidence: 29 October unsigned EXE compiled; Node 24.22.2 archive/hash/publisher and Inno 7.1.1 hash/publisher verified. Payload 5,264 files matches manifest; no operational folders or links. Bundled imports pass. Native 48/48 including new packaging/config cases; installer checksum recorded. Candidate only, not release approval.

### TASK-016 — Installer lifecycle and target validation

Description: verify install, restart, upgrade and uninstall with isolated temporary data, then manual clean-PC operation. Priority P0; dependency TASK-015. Requirements PRD-FR-019–022; TRD §§20/22/28; workflow WF-007. Files: installer verification script, distribution plan and redacted evidence. Acceptance: bundled app starts without global Node/npm, retained fixture config/records/files survive reinstall/uninstall; separate-PC independent linking passes before distribution release. Tests: DIST-004/005. Evidence: DIST-004 passed on current computer: silent install, 5,264 installed hashes, bundled demo startup with PATH limited to System32, group/sample creation, edited-setting and record/file retention across reinstall, uninstall/shortcut removal with retained data and SQLite integrity. Isolated test registration removed. DIST-005 clean second-PC link/operation and interactive wizard remain not executed. No real operator session/data was used by automated lifecycle checks.

### TASK-017 — Searchable group selection

Description/instructions: filter the existing native selector by group title/client label/full ID, preserving selection and typed text during polling. Phase Experience; P1; dependencies TASK-014. Requirements PRD-FR-023, PRD-NFR-005; TRD §§4/27; WF-002. Files public/app.js/index.html/styles.css, browser fixture. Acceptance: discovered and already-configured groups searchable; no-match displayed; keyboard selection remains usable. Tests UI-AUTO-001 and TC-FOLDER-API-001. Evidence: isolated headless browser search/no-match and 390/1440px controls passed. Real native OS dialog is not part of this task.

### TASK-018 — Selected and retained client destinations

Description/instructions: implement existing-folder selection and explicit remap without moving originals, retaining per-file paths and exclusive historical ownership. Phase Storage/Collection; P0; dependency TASK-014. Requirements PRD-FR-003/014/024, PRD-BR-002, PRD-SEC-002; TRD §§7/11/19/23/27 and ADR-008; WF-002/003/005/006. Files group-folders.js, database-migrations.js, store/downloader/server/picker/public and fixtures. Prepare source snapshot; verified pre-v2 database snapshot before transactional migration. Acceptance: existing config/records/periods survive; new groups require an existing root; equal/nested/current/past other-group or linked/protected roots fail; queued work retains accepted root; old files stay put/dedup remains group-local. Tests TC-FOLDER-001–003, TC-MIG-005–006, TC-FOLDER-API-001, UI-AUTO-001. Evidence: all listed fixtures pass; source migration preserved all seven records, with integrity-checked schema-1 backup. Native picker/live remap remain acceptance in TASK-012/LIVE-006.

### TASK-019 — Explicit date-range historical imports

Description/instructions: persist an enabled-group inclusive message-date request, original timezone/destination and finite cap; resume interrupted scans; retain normal periods/checkpoints. Phase Integration/Experience; P1; dependency TASK-018. Requirements PRD-FR-025, PRD-NFR-003, PRD-BR-001/003/005; TRD §§5/7/8/12/27, ADR-008; WF-008. Files historical-imports.js/import-date-range.js, adapter serialization, store/main/server/public and fixtures. Acceptance: no legacy acceptance absent explicit persisted scope; wrong identities rejected; restart/pause/cancel/partial/retry truthful; normal rules unchanged; per-job file outcomes visible. Tests TC-IMPORT-001–006, TC-DATE-001–002, TC-SERIAL-001, TC-FOLDER-API-001, UI-AUTO-001. Evidence: native and browser fixture assertions pass, including explicit 2020 fixture import; no real account import run. Actual WhatsApp availability remains LIVE-006/TASK-012.

### TASK-020 — Version 1.1.0 candidate verification

Description/instructions: run regression, hidden UI and final rebuilt installer lifecycle; inspect source snapshot/privacy and update traceability/current state. Phase QA/Packaging; P0; dependencies TASK-017/018/019. Requirements PRD-FR-014/019–025 and critical routing/security; TRD §§19–23/27/28; WF-002/003/005/007/008. Files verification/current state/task matrix, installer candidate/checksum/reports. Acceptance: all native tests pass, temporary UI flows pass, final program bytes match clean manifest, install/upgrade/uninstall retains fixture state; machine/live gaps explicit. Tests node --test, UI-AUTO-001, DIST-003/004 and documentation checker. Evidence: 63/63 native pass; updated hidden UI passes; final 1.1.0 manifest has 5,268 files, and bundled startup/install/reinstall/uninstall/data retention all pass on this computer. Source snapshot has 79 safe entries; live schema-2 upgrade retains seven records. Documentation check result and exact final checksum are recorded in verification. Clean second-PC and real-feature UAT stay TASK-016/012, not implied by this task.

### TASK-030 — Private GitHub source repository

3 November 2026 explicit request. Phase Source control; P1; dependency TASK-029. Existing PRD-NFR-002/SEC-001/006 and TRD configuration/security/version-control responsibilities remain. Initialize main, create a private owner repository, include only reviewed source/docs/tests/clean defaults, preserve all ignored operational data and existing app behavior. Files .gitignore, .gitattributes, docs/15_SOURCE_CONTROL.md, task/current-state/README links and Git metadata. Acceptance: staged-file and credential-pattern review, no config/session/attachments/build output in index, verified private visibility and intended owner, successful push with matching local/remote main, clean source working tree and documentation checks. No runtime code change or installer upload. Completion evidence: 145 reviewed source/doc/test/default files uploaded on main; no operational/config/session/attachment/build outputs tracked. Authenticated intended owner and PRIVATE visibility/default branch verified. Initial local/remote main both753e5ec493756267a9aa7d58b9a0a5aaba55ce28; working tree clean after push. Ignore/line-ending rules and source-control guide added; documentation checks pass. Runtime code/installed data unchanged. Estimate S, not a guarantee.

## Phase deliverables and exit criteria

Planning exits with approved scope, populated documents and consistency review. Foundation exits with source snapshot and tested reversible migration. Recovery exits with fixture-verified collection/scan/UI behavior. QA exits with regression/security/performance evidence and explicit live gaps. Acceptance exits only after real account checks. Release exits with operator instructions and tested rollback.

Critical path: TASK-002 → 004 → 005 → 006 → 008 → 009 → 011 → 012 → 013. TASK-007 joins 008; TASK-010 joins 011; TASK-003 independently gates 012. TASK-014 validates documentation before handover. Integration blockage does not justify marking independent fixture work blocked.

Milestones: M1 approved scope/documents; M2 fixture-tested recovery candidate; M3 live UAT passed; M4 release handover. Key risks: browser permission/launch, limited exposed history, unknown legacy pause dates and unmeasured real volumes. Post-launch search/exports/backup scheduling require separate prioritized tasks after scope review.

## Initial post-restart progress — 29 October 2026 (historical)

TASK-003 is IN PROGRESS: Edge and Chrome reach QR normally, browser shutdown compatibility fixed and covered by TC-WA-001, native suite 33/33 and isolated UI-AUTO-001 pass. Operator linked the normal app; API independently confirmed ready. Actual history and live attachment tests still require selected test groups. TASK-012/013 remain blocked by their acceptance dependencies. No release readiness claim.

## Milestone evidence — 28 October 2026

M1 documentation and M2 fixture-tested recovery candidate are complete. M3 real-account acceptance and M4 release remain blocked. Eleven task contracts are complete; TASK-003, TASK-012 and TASK-013 are not. See docs/testing/verification.md and docs/06_CURRENT_STATE.md for actual checks and remaining limitations.

## Pre-restart retest — 29 October 2026 (historical)

TASK-003 remains BLOCKED: after user-reported security-software removal, isolated normal Edge and Chrome launches still returned 1260 before linking. User confirmed no restart after uninstalling. Next diagnostic is operator-controlled Windows restart, then another smoke check; no policy change or bypass is authorized by this result. Native regression remains 32/32 passing and documentation checks pass. TASK-012/013 remain blocked; isolated preview data does not count as live WhatsApp evidence.

## Latest selected live milestone — 29 October 2026

TASK-003 COMPLETED; twelve tasks complete. TASK-012 IN PROGRESS; TASK-013 BLOCKED. Real linking, formats, client isolation, duplicates, filename collisions, downtime recovery and pause/queue behavior passed as recorded in the task contracts. Technical recovery-copy verification passed; operator review and actual unavailable/truncated-history coverage remain acceptance gaps. Latest checks: native 42/42, headless UI pass, documentation checker 28 Markdown files/37 requirements/14 tasks. Earlier milestone/status paragraphs above are historical.

Operator follow-up: “looks okay for now, will come back when I actually start using it.” Backup review is provisional and remaining acceptance/release work is deferred until the user returns. Completion statuses remain unchanged; no further implementation or tests were requested by this response.

## Installer milestone — 29 October 2026

Subsequent explicit request authorized packaging preparation. TASK-015 completed; TASK-016 in progress pending clean second-PC validation. Thirteen tasks complete out of sixteen; TASK-012/016 in progress and TASK-013 blocked. Candidate EXE/source/checksum prepared, native 48/48 and current-PC isolated installer lifecycle passed; latest production audit has zero reported vulnerabilities. See distribution plan/current state for release limits. No public upload or broad-distribution approval was performed.

## Approved folder/history extension — 29 October 2026

User requested group search, selected existing folders and explicit historical dates, then confirmed existing destinations may change while old files stay put. TASK-017/018/019/020 completed against fixture/local candidate acceptance. Seventeen of twenty tasks completed; TASK-012/016 in progress and TASK-013 blocked. New critical path: TASK-018 -> 019 -> 020 -> 013, joining operator TASK-012/LIVE-006 and clean-PC TASK-016 release gates. No scope approval is pending. Native source app migration is verified separately from real feature UAT. Estimates remain estimates.

### TASK-021 — Dropdown, unlink controls, modern picker and duplicate guidance

Description: implement five follow-up requests, including explicit answer authorizing both types of unlink. Phase Experience/QA; P1; dependency TASK-020. PRD-FR-023/026–029, SEC-001/002/005; TRD §29/ADR-009; WF-002/005/009. Files public, adapter/demo, store/migrations, picker helper, API/tests, duplicate guide and updated installer. Instructions: snapshot source, migrate with verified consistent backup, preserve all files/ownership/queue, never unlink real account for automated QA, no new dependencies. Acceptance: popup search/keyboard/no-match, confirmed scoped unlink with retained state, modern foreground-owned picker with longer timeout and no concurrent windows, accurate duplicate guidance; native fixture/UI/payload/lifecycle/docs checks pass. Tests node --test, TC-UNLINK/API, UI-AUTO-001, compile-only helper, DIST-003/004. Evidence: 67 native tests, updated hidden UI/demo unlink and compile-only native helper pass; final 1.2.0 payload has 5,269 matching installed hashes, bundled startup/reinstall/uninstall/data retention pass. Documentation checker passes 34 files/48 requirements/21 tasks. Actual native foreground and real logout remain operator UAT. Estimate L, not a promise.

### TASK-022 — Flat/range layouts, activity page and prepared Browse

Description: implement six latest refinements. Phase Experience/QA; P1; dependency TASK-021. PRD-FR-023/024/028/030–033; TRD §30 and ADR-010; WF-002/003/005/008. Files storage migration/store/downloader/imports, config/default-folder/native helper, server/public/activity, tests/packaging/docs. Instructions: source snapshot, consistent pre-v4 migration, keep old files and accepted layouts, no real Browse/logout during background tests. Acceptance: new normal files flat; explicit ranges named/persisted; codes hidden; ahead-of-time native helper/no topmost Form; activity separate with retry; installed Downloads/client default validated/overridable; isolated tests and installer lifecycle pass. Tests TC-LAYOUT/MIG/PICKER, API/config, UI-AUTO-001, DIST-003/004/docs. Evidence: native 73/73 pass; final hidden UI and native COM/cache checks pass. Final 1.3.0 payload/installed 5,273 hashes match; bundled demo startup, reinstall and uninstall retain isolated data. Source upgrade retains all 22 previous records after valid pre-v4 backup. Documentation checker passes 35 files/52 requirements/22 tasks; manual consistency review completed. Actual visual/native/live and clean second-PC acceptance remain separate. Estimate L, not guarantee.

### TASK-023 — Security review, hardening and test report

Description: user-authorized broad security/adverse-behavior testing and a file of completed tests. Phase Security/QA; P0; dependency TASK-022. PRD-SEC-001–006, FR-003/005/006/009–014/018/022/026–033, NFR-003/007; TRD §§13/15/19/22/28/30 and ADR-011; WF-002–009. Files security tests, downloader/adapter/API/config guards, browser --security checks, final installer, security report/CSV/context. Instructions: fixtures only; no real logout/attachments/security-policy changes; snapshot first; reproduce issues before fixing; record findings, failures, retests, threat-model exclusions and artifact hashes. Acceptance: native/HTTP/browser/packaging checks pass, no known reproduced finding left unaddressed, audit/signature/clean-payload/lifecycle evidence recorded, report lists executed tests and untested scenarios; no absolute safety or production certification claim. Test commands: node --test, node scripts/verify-control-panel.js --security, pnpm audit --prod --json, DIST-003/004 and documentation checker. Evidence: native 147/147 (146 leaves plus matrix container), SEC-UI-001/002 and full fixture browser checks pass. Registry audit reports zero advisories; Node/ISCC/csc expected publishers/signatures verified. Final 1.3.1 clean 5,273-file payload/installed hashes, bundled startup/reinstall/uninstall retention pass. Report/CSV created, final source/artifact consistency checked; documentation links/IDs/dependencies and manual scope review complete. No reproduced finding remains unresolved within the tested boundary; residual risks/UAT are explicit. Estimates L, not a delivery guarantee. Actual WhatsApp/native/clean-PC acceptance remains separate.

### TASK-024 — Team installation, quiet launch, branding and range cap

Authorized 31 October 2026 user follow-ups. Phase Packaging/Experience; P1; dependencies TASK-023. PRD-FR-019/022/025/034–037; TRD §32; WF-007/008/010. Files installer/native launcher, adapter cache/browser discovery, public logo/help/version/stop, import validator, packaging/tests/docs. Implement quiet ordinary-user startup and confirmed graceful stop, Program Files default with per-user fallback/retained scope, private writable cache, clear Demo diagnosis, manual versioned/checksummed team upgrades and three-calendar-month cap. Snapshot before edits; no real unlink or client-file access; evaluate scope changes and avoid unattended updates. Acceptance: native/UI tests and clean payload/compiler verification pass, isolated per-user install/reinstall/uninstall retains data; actual all-user UAC/second-PC QR remain operator acceptance. Tests native suite, UI-AUTO-001, new date/cache/stop tests and DIST-003/004. Completion evidence: 150/150 native checks; full headless UI/injection controls plus cancelled/confirmed Stop pass; actual quiet WinExe startup/stop/log rotation with temporary data passes; 5,277 clean payload hashes match isolated-identity installed final payload; active-runtime upgrade is blocked; bundled startup/reinstall/uninstall retains fixture data. Native/compiler publishers verified, final source/payload/checksum and documentation checks recorded in docs/testing/TEAM_UPDATE_VERIFICATION_2026-10-31.md. Program Files UAC and second-PC linking remain TASK-012/016. Estimate L, not a promise.

### TASK-025 — 91-day calendar, automatic startup/recovery and media retries

Authorized by latest user instructions on 31 October. Phase Reliability/Experience; P0; dependency TASK-024. PRD-FR-025/038–041, FR-009–018/022/034/035, SEC-001–006; TRD §33/ADR-013; WF-003/004/007/008/011. Files calendar/public/API, startup/native helper/launcher, automatic connection/media retry services, migration/store/downloader, config, tests/packaging/docs. Instructions: snapshot source; consistent integrity-checked pre-v5 migration; source/demo/custom-data QA must not register real Windows startup; no real unlink/session inspection. Acceptance: 91 inclusive mid-month/leap/DST boundaries; accessible desktop/mobile calendar Apply/Cancel/Escape/presets; silent installed per-user logon launch/opt-out/duplicate suppression; reconnect on delayed network without reopening links after explicit unlink; recovered offline enabled-period samples and retained pending work without importing pauses; bounded durable retries for transient lookup/media only, new live priority, clear unresolved filter; fixture/native/UI/payload/installer retention checks pass. Actual logon/network/live unavailable-media and Program Files/independent-PC UAT remain TASK-012/016. Test requirements: native suite including migration/restore/retry/registry fixture, hidden UI/security, quiet launcher, DIST-003/004 and document checker. Completion evidence: 164/164 native, full hidden desktop/mobile/calendar/startup/filter/injection UI, native Unicode disposable registry fixture and quiet duplicate/stop/log rotation pass; final 5,282-file clean payload/install hashes and identical-payload isolated QA-identity lifecycle/retention/active-update block pass. Source/default35 assets match; signed compiler/runtime identities verified; p95 state8.85ms below500ms. Final installer/checksum/report and limits recorded in docs/testing/OFFICE_CONTINUITY_VERIFICATION_2026-10-31.md. Actual LIVE-009/Program Files/independent-PC remain acceptance gates, not implied complete. Estimate L, not a promise.

### TASK-026 — Installed shutdown/profile recovery, setup consent and UI refinement

Latest 31 October installed-app feedback and explicit name request. Phase Reliability/Packaging/UI; P0; dependency TASK-025. PRD-FR-034/035/037–039/042–044; TRD §34/ADR-014; WF-001/007/008/010/011. Files lifecycle/private browser helper/main, shared picker/calendar/public, startup/launcher/installer, tests/docs/packaging. Instructions: source snapshot first; preserve AppId/private root/schema5/group ownership; do not delete profile data or close unrelated/live-owned browsers. Retain working unresolved link (operator confirmation), remove QR troubleshooting card, move continuity above duplicates, remove manual dates/center arrows/fit dialog, searchable historical group picker, new public name and short default Program Files path, explicit setup consent. Acceptance: native stop-before-link/abort/failed initialization and scope-policy tests, hidden UI regression/security/calendar at1366x600 and390x640, actual no-link normal installed-process stop and quiet duplicate checks, setup choice yes/no metadata, clean payload/identical installed hashes/lifecycle retention and documentation consistency pass. Actual phone linking, UAC wizard/sign-in and Browse UAT remain separate. Operator-authorized diagnostic found one orphan root with dead parent; validated helper closed only that root, no session files deleted. Operator cannot confirm QR now, so no live fix claim. Completion evidence:169/169 native checks, final hidden UI/security/calendar/selector regression, actual isolated normal no-link background duplicate/Stop/log rotation and Demo equivalent pass. Final5,285 payload/installed hashes and38 current source/default/instruction assets match; setup consent true/false revision, active-runtime update block, bundled startup/reinstall/uninstall retention pass under isolated QA identity. Installer callback type mismatch fixed and retested; missing permission fails closed. Report/testing CSV in docs/testing/INSTALLED_APP_VERIFICATION_2026-10-31.md. Real QR/UAC/sign-in/second-PC UAT stays open. Estimate L, not a guarantee.


### TASK-027 — Setup location diagnosis and default elevation

User reports missing installed program yet setup blocks. Phase Packaging QA; P0; dependency026. PRD-FR-035/044; TRD34/ADR-014; WF-007. Inspect logs/registry read-only, snapshot source, retain data; make ordinary setup request administrator rights directly, with deliberate /CURRENTUSER fallback only. Require confirmed uninstall record and readable nonempty location before comparing; add branch logging, retain genuine folder/scope and active-runtime blocks. Move QA artifacts out of distribution root. Files installer, version/instructions, fixture scripts and documentation. Acceptance:169 native checks, final clean payload/hash/signature/source consistency, isolated no-record fresh install and same-location reinstall pass; deliberate changed location and active-runtime update remain blocked, retained-data uninstall and setup permission metadata pass. Actual UAC/user install is separate operator verification. Completion evidence:169 native checks and full hidden UI/security pass; final5,285 installed manifest hashes and38 source/default/instruction assets match. Isolated no-record fresh install, same-folder upgrade, actual different-folder block, active-runtime block, consent yes/no, bundled startup and retained-data uninstall pass. Tool signatures/hashes verified; QA artifacts moved outside dist. Actual UAC/original-user install and second-PC gates remain separate. Report docs/testing/SETUP_LOCATION_VERIFICATION_2026-10-31.md. Estimate M, not guarantee.


### TASK-028 — File-by-file code cleanup

Explicit user request1 November2026. Phase Maintenance; P1; dependency027. PRD-NFR-001/002/005/007, critical client-integrity/security requirements unchanged; TRD3–5/15/22/34; WF-002–011. Review every first-party source/UI/native/packaging/launcher/test file; record per-file outcomes. Snapshot source; consolidate identical helpers, remove proven unused code/obsolete UI rules, preserve legacy migrations/layouts/internal identities and fixture evidence. Do not clean private data, sessions, downloads or previous artifacts. No stack/dependency/schema change. Deliver source cleanup, review ledger, updated operational docs and versioned regular installer. Acceptance: native/config/migration/backup/recovery/security checks; full hidden UI regression; clean manifest/hash/tool-signature/source consistency; isolated installed lifecycle and quiet launcher pass. Tests must use temporary fixtures; no real logout or startup Run writes. Completion evidence:93 existing files reviewed plus1 shared UI helper; per-file ledger records changed/retained decisions.169/169 final native checks, full hidden UI/security/screenshots,68 JS/PowerShell syntax, local API p955.55ms, actual isolated quiet normal Stop/duplicate/log rotation and final5,286-file QA-identity installer lifecycle/consent/upgrade/uninstall retention pass.39 current source/default/instruction assets match; source snapshot, runtime/compiler signatures/hashes and checksum recorded. Dependencies/schema/operator data unchanged. Report docs/testing/CODE_CLEANUP_2026-11-01.md. Actual live/UAC/independent-PC acceptance remains separate. Estimate L, not a guarantee.


### TASK-029 — Browser parent identity and installed connection repair

2 November2026 user reports installed Connect not working. PRD-FR-001/040/043, NFR-001; TRD34/ADR-014; WF-001/004/010. Snapshot source, diagnose selected installed runtime/profile only, preserve saved login/files, no generic browser termination. Require process creation-time identity in parent-liveness check to reject reused PIDs while protecting a true live parent. Test compiled policy with earlier/equal/newer creation times and existing profile constraints; full native regression, clean payload/tools/hashes and isolated lifecycle before completing packaging. Operator-specific Edge launch exited0 and relaunched; isolated Chrome reached QR. Back up only config, gracefully stop collector, explicitly use installed Chrome, recover exact orphan then restart no-open; actual installed source reports ready without relinking. No logout or profile deletion. Acceptance: operator connection ready verified; native/installer policy/lifecycle/data-retention evidence pass; record remaining second-PC/UAC gates. Estimate M, not guarantee. Completion evidence:173 native checks, full hidden UI/security, new parent-policy self-check, final5,286 installed hashes/39 current assets and isolated installer lifecycle/quiet normal launcher pass. Actual operator saved login reused via explicit Chrome, PDF save/repeated PDF duplicate/two JPEG saves/expected flat destination/byte size/hash/ZoneId3 pass; graceful silent background restart reconnects ready with4 saved/1 duplicate/0 failed/0 pending and startup enabled/registered. Source/helper snapshot and current config backup retained. Regular1.6.4 artifact/checksum/report created; operator currently running repaired1.6.3, no automatic upgrade. See docs/testing/CONNECTION_RECOVERY_2026-11-02.md.


### TASK-031 — Staff browser selection and duplicate launch recovery

3 November2026 user screenshots show already-running diagnostic CMD and real browser-launch Code0 on staff computers; Chrome is installed. Prior1.6.4 corrected orphan PID identity but kept Edge-first defaults; the operator Chrome override was not a portable fix. Scope: prefer installed Chrome in automatic mode, respect explicit browser path, expose validated installed-browser selection while disconnected/error with saved configuration and reconnect, retain profiles/files, provide actionable launch errors, route packaged CMD entry points through native duplicate-aware launcher. PRD-FR-001/034/035/040/043 and new045; TRD34/36; WF-001/007/010/011. Snapshot source; no operator account/session changes, arbitrary executable API, security bypass, schema/dependency change or unbounded fallback. Acceptance: deterministic browser-selection/config persistence/API rejection fixtures, full native/UI/security, fresh isolated default QR, native duplicate/CMD/background/Stop, final clean payload/signatures/source matches and QA install/upgrade/uninstall retention; staff machine verification remains operator gate. No current-machine pass is to be called staff-PC verified. Estimate L, not guarantee. Completion evidence:179 native tests, full hidden UI/security, fresh source and bundled default QR without linking, both actual packaged CMD duplicate/start/Stop checks, quiet native launcher and final isolated QA install/upgrade/uninstall retention passed.5,288 installed hashes and43 current assets match. Tool hashes match previously verified publishers. Regular unsigned1.6.5 installer/checksum created. See docs/testing/STAFF_BROWSER_VERIFICATION_2026-11-03.md. Affected staff-PC pilot remains pending; no operator session/data changed.


### TASK-032 — Standalone desktop and direct WhatsApp pilot

Stopped-screen follow-up. The reported pilot port was closed and its instance lock was gone. The revised page hides stale connected, unlink and QR controls when the collector is unavailable. Hidden UI verifies stopped text and removal of stale controls. Native and isolated CMD/QR/Stop checks passed.

Operator Stop follow-up. Three real files saved, including one sent before the current collector started after Stop. The stopped button now retains a normal pointer and confirms stopped status. Native and hidden UI checks passed. Extended offline and date-range acceptance remain open.

Group setup follow-up. Show validation and save results next to the group form, and resolve the suggested destination at submit time. The hidden UI regression held the preview request while a new group was saved to its suggested folder. Native suite passed all 179 checks.

Explorer launch follow-up. Stage a verified Node runtime with the desktop build. The real CMD passed a cold launch, QR and Stop check with Node removed from PATH.

Approved project-brief extension, PRD-FR-046, ADR-016, TRD §37 and WF-012. Dependency TASK-031. Deliver a separate source desktop build and direct receive adapter with private fixtures. Preserve group routing, pause, folder ownership and deduplication. Acceptance includes native and adapter regression, hidden desktop load/close/Stop, fresh QR, live attachment and recovery operator tests, and a resource comparison. Local fixtures, fresh QR and initial resource measurement passed. Remains TESTING pending linked-account acceptance, date-range coverage and connected comparison. Estimate L. See [pilot verification](docs/testing/STANDALONE_PILOT_VERIFICATION.md).


#### Implementation milestone, 5 November

Approved further gap corrections implemented. Offline append and history batches queue immediately under normal monitoring rules. The operator's new Stop/send/restart JPG saved automatically before manual search, verified by sent and process-start times. Native installed startup/duplicate-window/QR/Stop and fixture consent/opt-out passed. Core179, pilot4, hidden UI and final 2,295-file QA lifecycle/upgrade/uninstall retention passed. A separate unsigned1.7.0 candidate is available. Actual Windows sign-in, original-user UAC and second-PC acceptance keep TASK-032 TESTING. PRD-FR-046/047, TRD37/38, WF-011/012. [Evidence](docs/testing/STANDALONE_GAP_CORRECTIONS_2026-11-05.md).


#### Desktop logo milestone, 5 November

User requested a suitable app logo. Updated SVG, generated seven Windows icon sizes, and assigned the native window icon. Desktop pilot version1.7.1 includes the branding update. Native, embedded-window, payload and isolated branding lifecycle evidence is recorded in the current state. Remaining sign-in and staff-PC acceptance gates apply.


#### Installed operator review, 5 November

The operator installed1.7.1. Read-only checks passed installed identity,2,295 program hashes, connected WhatsApp, monitored destination,11 saved-file existence and correct enabled startup command. New staff installations use empty local state and independent linking. Existing local upgrades retain data. TASK-032 remains TESTING for actual sign-in and second-PC acceptance.


#### Actual restart acceptance, 5 November

The operator completed the Windows restart and sample-send step. Installed1.7.1 was connected after startup and the new PDF saved, verified by file existence and count increase11→12. No files were opened. This closes the operator-PC restart/sign-in collection check. TASK-032 remains TESTING for independent staff-PC acceptance.


#### Independent staff-PC acceptance, 5 November

Operator-reported PASS for empty fresh installation, independent WhatsApp linking and sample document download on one staff computer. Remote hashes, staff sign-in restart and connected resource comparison were not asserted. This closes the previously outstanding staff fresh-install/link/download sample step. Preserve separate remaining acceptance details rather than infer completion of every TASK-032 criterion.

### TASK-033 — Desktop in-place update and compact range requests

Desktop 1.7.2 links to an in-app update guide and upgrades the existing program folder in place. Keep setup consent revision and operator data, and keep active-install and relocation checks. Show three recent historical requests with active jobs prioritized and retain access to others in a bounded disclosure. PRD-FR-048/049, TRD §39, WF-007/008/010. Expected files are the Inno script, Overview, team guide and fixture verifiers. Acceptance requires isolated 1.7.1-to-1.7.2 and fresh setup checks, clean payload verification and hidden browser regression. Scope is coordinator-managed updates.

Evidence. Both isolated lifecycles passed with 2,295 files verified before and after upgrade. Upgrade without a directory argument reused the custom path and retained the per-user startup opt-out, settings, group and saved attachment. Running and relocation blocks held. Core 179, direct adapter 4 and headless UI regression passed. See current state for artifact verification and remaining rollout checks.

### TASK-034 — Office Desktop branding and client destinations

Rename the desktop installer, shortcut, window and release instructions. Keep 1.7.2 update identity and data, replace its old shortcuts, and allow validated destinations outside the original download tree. Preserve existing paths, fallback resolution and folder ownership. PRD-FR-050, TRD §40, WF-002/007/010. Verify configuration, folder validation, UI, clean payload and isolated fresh and upgrade lifecycles.

Evidence. Native 180, desktop adapter 4 and hidden UI checks passed. Both isolated installer lifecycles passed. The 1.7.2 upgrade reused the custom folder, replaced the legacy Start menu shortcut and kept settings, the startup opt-out, group and saved sample. All 2,295 final payload files matched. Operator and staff-PC checks remain separate.

### TASK-035 — Group-specific blocked senders

PRD-FR-051, TRD §41, WF-013. Add a per-group number list with country codes and removable entries. Enforce the current list before media retrieval and publication for live, offline recovery, explicit history and retries. Resolve WhatsApp LIDs through supplied phone aliases or local authenticated mappings. Unknown senders are held when a group has rules. Preserve accepted work and saved files. Verify exact number/group matching, identities, retry and mid-download changes, API access, modal behavior, migration snapshots and installer upgrade. Files include storage, adapters, downloader, Overview and regression fixtures. Complete local acceptance separately from live account verification.

Evidence. Native 187, adapter 5, hidden UI, consistent schema-5 backup/restart, payload privacy and hash checks passed. Final isolated 1.7.3-to-1.8.0 and fresh 1.8.0 install/repeat upgrade/uninstall passed. The upgraded API stores sender rules and existing settings, files and startup preference persist. [Verification record](docs/testing/GROUP_SENDER_BLOCKS_2026-11-28.md). Live sender-rule acceptance remains an operator rollout check.

### TASK-036 — Office diagnostics and explicit relink recovery

PRD-FR-052/053, TRD §42 and WF-014. Add bounded structured local logs and automatic shared-folder copies for the authorized office share. Record connection states/codes, download acceptance/attempts/outcomes, duplicate-copy decisions and recovery/import status, using opaque client/document references. Show transfer status, support ID and explicit send. Keep collection independent of unavailable logging or SMB. Fix explicit Connect from linkRequired while background recovery still waits for operator action in that state. Tests cover privacy, retention, safe copy paths, timeout/single flight, relink behavior, duplicate evidence, native/UI and isolated installer lifecycle. The actual staff-PC disconnect/duplicate causes remain to be established from logs.

Local completion evidence. Native 192, direct adapter 6 and hidden UI passed. The authorized share accepted a harmless probe. Final 1.8.0-to-1.8.1 and fresh-install QA lifecycles passed, retaining settings, group/download records, files and startup preference. Final payload checks passed for 2,298 files and 49 source assets. [Verification record](docs/testing/OFFICE_DIAGNOSTICS_2026-12-01.md). Affected-PC permissions, unexpected logout cause and reported extra copies remain operator diagnosis.

### TASK-037 — Recover rejected WhatsApp protocol versions

PRD-FR-054, TRD §43 and WF-001/014. Shared staff logs show repeated 405 closures before QR. Reproduce with fresh disposable credentials, compare the bundled protocol to the current official version, then release the verified correction. Cache only a version that reached QR or readiness. On 405, use a bounded official version lookup with a five-minute cooldown. Preserve credentials, group data and files. Add validated coordinator override and diagnostic version/source fields. Acceptance requires adapter and configuration fixtures, normal regressions, fresh source and packaged QR without linking, final payload verification and isolated upgrade/fresh lifecycle. Staff linking remains operator UAT.

Local acceptance passed. Native 192, adapter 10, source QR and bundled-runtime packaged QR passed. Final QA upgrade from 1.8.1 and fresh install/repeat-upgrade/uninstall retained settings, group/download data, saved files and startup preference. All 2,299 payload hashes, 50 source assets and binary provenance checks passed. [Evidence](docs/testing/PROTOCOL_RECOVERY_2026-12-01.md). Actual linking on the affected staff computer remains the next operator step.

### TASK-038 — Readable original attachment filenames

PRD-FR-055, TRD §44 and WF-003. Preserve the sender filename with a five-character alphanumeric suffix before the extension for new saves. Reserve the relative filename durably before publication so crashes/retries reuse it, handle collisions without overwrite and recover old deterministic crash paths. Keep existing files, accepted destinations, group isolation and byte deduplication. Show the actual saved name in Activity. Verify naming/extensions, collisions, reserved-path conflicts, crash recovery, old-format recovery, regression/UI and isolated installer upgrade/fresh lifecycle.

Local evidence. Native 195, adapter 10 and hidden UI checks passed, including the Saved as name. Final QA 1.8.2-to-1.8.3 and fresh install/repeat-upgrade/uninstall retained data, files and startup settings. Final payload privacy, 2,299 hashes, 50 source assets and binary publishers passed. [Verification record](docs/testing/READABLE_FILENAMES_2026-12-02.md). A staff sample after upgrade remains operator acceptance.
