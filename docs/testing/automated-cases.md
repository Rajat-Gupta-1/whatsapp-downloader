# Automated case catalogue

Case IDs identify the actual native test scenarios. All 73 cases passed in the 29 October 2026 regression run recorded in [verification](verification.md). These are fixture/API checks, not LIVE acceptance. File names resolve under `tests/`.

| Case IDs    | Test file                     | Scenarios                                                                          | Requirement coverage            |
| ----------- | ----------------------------- | ---------------------------------------------------------------------------------- | ------------------------------- |
| TC-DL-001   | attachment-downloader.test.js | Same bytes in two groups produce independent files                                 | PRD-FR-003/006, PRD-BR-001      |
| TC-DL-002   | attachment-downloader.test.js | Same-group repeated content and repeated events                                    | PRD-FR-006/012                  |
| TC-DL-003   | attachment-downloader.test.js | Different bytes sharing original filename                                          | PRD-FR-005                      |
| TC-DL-004   | attachment-downloader.test.js | Ignore private/unmapped/old/paused messages                                        | PRD-FR-002/009                  |
| TC-DL-005   | attachment-downloader.test.js | Outgoing attachment uses destination group                                         | PRD-FR-004, PRD-BR-001          |
| TC-DL-006   | attachment-downloader.test.js | Transient/permanent failures and manual retry                                      | PRD-FR-007/008                  |
| TC-DL-007   | attachment-downloader.test.js | Missing earlier physical copy is saved again                                       | PRD-FR-006                      |
| TC-DL-008   | attachment-downloader.test.js | Crash after publication reuses matching file                                       | PRD-NFR-007                     |
| TC-DL-009   | attachment-downloader.test.js | Reject wrong recovered group identity                                              | PRD-BR-001, PRD-SEC-002         |
| TC-DL-010   | attachment-downloader.test.js | Oversize attachment fails without publication                                      | PRD-FR-016                      |
| TC-DL-011   | attachment-downloader.test.js | Rename retains mapping/start                                                       | PRD-BR-002                      |
| TC-DL-012   | attachment-downloader.test.js | Mid-download pause retains work and resume saves                                   | PRD-FR-010                      |
| TC-DL-013   | attachment-downloader.test.js | Earlier enabled period accepted, pause excluded                                    | PRD-FR-009/010, PRD-BR-004      |
| TC-HIST-001 | available-history.test.js     | Finite window growth reaches boundary                                              | PRD-FR-011, PRD-NFR-003         |
| TC-HIST-002 | available-history.test.js     | Short/empty/same-second/capped window incomplete                                   | PRD-BR-004/005                  |
| TC-HIST-003 | available-history.test.js     | Reject foreign chat and message                                                    | PRD-BR-001                      |
| TC-CFG-001  | configuration.test.js         | Legacy defaults, separate demo roots and invalid limits                            | PRD-FR-015/016                  |
| TC-API-001  | control-server.test.js        | Host/origin/token, discovery, unique mapping and recovery endpoint readiness/state | PRD-FR-002/003/013, PRD-SEC-001 |
| TC-MIG-001  | database-migrations.test.js   | Legacy rows retained, consistent backup restored, checkpoint persists              | PRD-FR-014/017                  |
| TC-MIG-002  | database-migrations.test.js   | Half-open periods survive rename/resume                                            | PRD-FR-009, PRD-BR-003/004      |
| TC-MIG-003  | database-migrations.test.js   | Failed migration rolls back; future version rejected                               | PRD-FR-014                      |
| TC-MIG-004  | migration-failure.test.js     | Failed backup stops schema mutation                                                | PRD-FR-014/017                  |
| TC-REC-001  | history-recovery.test.js      | Missed files, overlapping checkpoint and same-second late arrival                  | PRD-FR-011/012                  |
| TC-REC-002  | history-recovery.test.js      | Incomplete scan queues available files and retains checkpoint                      | PRD-FR-012/013, PRD-BR-005      |
| TC-REC-003  | history-recovery.test.js      | Partial enqueue interruption then idempotent retry                                 | PRD-FR-012                      |
| TC-REC-004  | history-recovery.test.js      | Foreign message/error retains prior coverage and next group continues              | PRD-BR-001, PRD-NFR-006         |
| TC-REC-005  | history-recovery.test.js      | Pre-monitoring/pause exclusion with retained old enabled period                    | PRD-FR-009/011                  |
| TC-REC-006  | history-recovery.test.js      | Concurrent triggers coalesce; disconnection retains checkpoint                     | PRD-FR-012/018                  |
| TC-PATH-001 | safe-paths.test.js            | Reserved/traversal filenames cleaned                                               | PRD-SEC-002                     |
| TC-PATH-002 | safe-paths.test.js            | Duplicate labels stay separate; IDs/traversal rejected                             | PRD-FR-003, PRD-SEC-002         |
| TC-PATH-003 | safe-paths.test.js            | Month uses configured timezone                                                     | PRD-FR-016                      |
| TC-PATH-004 | safe-paths.test.js            | Junction cannot redirect one client into another                                   | PRD-SEC-002                     |
| TC-WA-001   | whatsapp-connection.test.js  | Stop explicitly closes browser without legacy isConnected method, then releases authentication | PRD-FR-018, PRD-NFR-001 |
| TC-ID-001   | whatsapp-identity.test.js | Legacy/current ID fields, conflicts rejected, no inferred ID | PRD-BR-001, PRD-SEC-002 |
| TC-ID-002   | whatsapp-identity.test.js | Detached incoming/outgoing wrappers retain routing and correct media lookup ID | PRD-FR-004, PRD-BR-001 |
| TC-ID-003   | whatsapp-identity.test.js | Descriptor-only discovery and exact selected lookup without unrelated message serialization | PRD-FR-002/011, PRD-SEC-004 |
| TC-ID-004   | whatsapp-identity.test.js | Reject malformed, mismatched and repeated group identities | PRD-BR-001, PRD-SEC-002 |
| TC-ID-005   | whatsapp-identity.test.js | Public bounded history calls normalize returned IDs before recovery | PRD-FR-011/012, PRD-NFR-003 |
| TC-MEDIA-001 | whatsapp-media.test.js | Preserve successful normal download and wrap detached message once | PRD-FR-004/008 |
| TC-MEDIA-002 | whatsapp-media.test.js | Exact minified error uses declared MIME type and download progress contract | PRD-FR-004/008 |
| TC-MEDIA-003 | whatsapp-media.test.js | Ordinary errors retain normal retry behavior | PRD-FR-008 |
| TC-MEDIA-004 | whatsapp-media.test.js | Reject wrong group before fallback; missing/reuploading media unavailable | PRD-BR-001, PRD-SEC-002 |
| TC-INSTALL-001 | installation-configuration.test.js | Separate installed data, clean first defaults, edited config preserved, demo isolation | PRD-FR-020 |
| TC-INSTALL-002 | installation-configuration.test.js | Data-root/startup options and invalid/unknown arguments | PRD-FR-019/020 |
| TC-PKG-001 | distribution-payload.test.js | Hash allowlisted files and reject private data/extras | PRD-FR-022 |
| TC-PKG-002 | distribution-payload.test.js | Reject links and machine-specific defaults | PRD-FR-020/022 |
| TC-PKG-003 | distribution-payload.test.js | Permit vendor protocol code named session, reject actual profile artifacts | PRD-FR-022 |
| TC-PKG-004 | distribution-payload.test.js | Reject unexpected config/program assets | PRD-FR-022 |

Additional evidence: PERF-001 is the 20-group/1000-row endpoint measurement; UI-CHK-001 is the isolated 390px/1440px preview and keyboard review. Neither substitutes for LIVE-001–005. Source/log review covers PRD-NFR-002 and PRD-SEC-003–006; target-machine operation, full accessibility and operator restore remain separate acceptance items.

UI-AUTO-001 (`node scripts/verify-control-panel.js`): self-contained headless browser/server with temporary database/files/profile; connect, discover/configure groups, physical saved paths, within/across-group duplicate behavior, pause/resume, manual recovery warnings, 390px/1440px layout and API rejection checks. Passed on 29 October. No normal demo server is required.

DIST-003 compiled clean candidate/imports/manifest/checksum and DIST-004 isolated installed lifecycle passed on 29 October. `node scripts/verify-windows-installer.js` performs the latter against a temporary installed app and demo data, verifies hashes, edited settings/records/file preservation through upgrade/uninstall, then removes its test registration. DIST-005 clean second-PC/real link remains manual and pending.

## Version 1.1.0 extension cases

| Case IDs | Test file | Scenarios | Requirement coverage |
| --- | --- | --- | --- |
| TC-MIG-005–006 | database-migrations.test.js | Pre-v2 consistent snapshot/records, schema-2 transaction rollback | PRD-FR-014/024/025 |
| TC-FOLDER-001–003 | group-destinations.test.js | In-flight destination pin/old originals/dedup; current/past nested/linked/protected collisions; legacy paths materialized | PRD-FR-003/024, PRD-BR-002, PRD-SEC-002 |
| TC-IMPORT-001–006 | historical-imports.test.js | Explicit-only scope/idempotence, partial/retry/cancel, foreign/unapproved identity, restart/pinned root, paused/in-flight cancellation, oversized response | PRD-FR-025, PRD-BR-001/003/005 |
| TC-DATE-001–002 | import-date-range.test.js | Inclusive timezone/DST ranges; invalid/reversed/future/skipped dates | PRD-FR-025 |
| TC-SERIAL-001 | history-scan-serialization.test.js | Automatic/explicit browser history calls serialize, including failures | PRD-NFR-003, PRD-FR-025 |
| TC-FOLDER-API-001 | folder-history-api.test.js | Authenticated picker, required folder, date request, remap/reserved root and preservation of server pause state | PRD-FR-023/024/025, PRD-SEC-001 |

UI-AUTO-001 also exercises group search/no-match, selected folder form, explicit 2020 fixture import (excluded from ordinary monitoring), job counts/destination, remap with old files retained, and desktop/mobile layouts. No native folder window or real WhatsApp history is used.

## Version 1.2.0 additions

TC-UNLINK-001–004 in unlink-controls.test.js verify retained group removal and re-add, schema-2/pre-v3 snapshot, remote-first account logout, and failure/offline/unexpected profile rejection. PRD-FR-026/027; API fixture additionally checks confirmation and retained files. UI-AUTO-001 checks search inside popup, keyboard selection/Escape and both demo unlink controls. Native helper compiled without opening UI; actual foreground/dialog UAT remains pending.

## Version 1.3 additions

TC-LAYOUT-001/002 (historical-imports.test.js): flat live/range child/dedup and retained legacy month publication. TC-LAYOUT-MIG-001/002 (layout-migration.test.js): schema-3/pre-v4 snapshot preservation and failed-layout transaction. TC-PICKER-001/002 (folder-picker.test.js): prepared native executable/cache/COM --verify without UI, redirected/fallback Downloads resolution. Existing API/config/UI cases extended for default suggestions/creation, title-only options and separate activity. Native regression total 73. These checks never display native picker UI or create real client/Downloads folders.

## 30 October security maintenance

SEC-DL-001–008/100–104, SEC-FS-001–004, SEC-PATH-001 and SEC-STATE-001/002: security-downloads.test.js (20 cases). security-http.test.js adds 53 HTTP/private-route/SQL/input cases plus its matrix container (54 runner results). Original 73 cases remain. Final native total 147 (146 leaf tests and one matrix container). See SECURITY_TEST_CASES_2026-10-30.csv for every native title/result and SECURITY_TEST_REPORT_2026-10-30.md for findings/scope/limitations.
