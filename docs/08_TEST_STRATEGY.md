# Test strategy and release gates

Authority: PRD acceptance criteria and [traceability](07_TRACEABILITY_MATRIX.md). Each failure must remain recorded until fixed or explicitly accepted as a non-release limitation. No live account is used by automated tests.

## Unit testing

Native `node --test`: safe paths, timestamps, interval eligibility, duplicate hashes, file publication/retry, finite history windows and checkpoint decisions. Pass: all assertions pass, no cross-group output, no overwrite of differing bytes, no unlimited fetch, and checkpoints unchanged on seeded incomplete/error cases.

Identity compatibility tests cover legacy/current serialized fields, conflicting/missing IDs, detached incoming/outgoing wrappers, media lookup IDs, descriptor-only discovery, selected-only history lookup and retained bounded public history requests. Page fixtures must not read message bodies or modify source models during discovery.

Media compatibility tests preserve successful normal downloads, exercise declared MIME type/progress callback forwarding for the specific minified error, propagate ordinary errors, and reject a different group before download. Missing/reuploading media remains unavailable.

## Integration and migration testing

Use temporary SQLite databases and fixture attachments. Seed the exact version-0 and version-1 schemas, migrate, inspect backup integrity, reopen snapshot and compare legacy records; reopen migrated DB to verify periods/checkpoints. Test transactional failures and unsupported versions. Pass: preserved rows/mappings, valid snapshot, idempotent reopening and no guessed old intervals.

## API testing

Start a local isolated server with fake source/recovery. Test invalid host, origin, missing/malformed token, unconfigured group, invalid label/path, manual recovery readiness and state compatibility. Pass: rejected requests do not alter data, legitimate requests return intended outcomes, existing endpoints remain usable.

## UI testing

Test connection/QR/errors, group selection/save, unchanged form input during polling, recovery control states, per-group last coverage and incomplete/failure wording, activity retry. At 390px/1440px, no page overflow; table may scroll internally. Keyboard reaches all core actions with visible focus and descriptive labels. Existing browser script can run when machine browser execution is available; otherwise identify exactly which checks were not executed.

## End-to-end testing

Real WhatsApp cases LIVE-001–006 in [live acceptance](testing/live-acceptance.md). Pass requires recorded account-owner participation and saved-file evidence from two non-sensitive groups, including downtime/reconnect and intentional pause. Fixture or demo behavior cannot satisfy this gate.

## Security testing

Negative HTTP access, filename traversal, Windows reserved names, junction redirection, wrong message/chat identity, injected labels, no arbitrary-file route and no sensitive logging. Review ignores and backup access. Pass: no unauthorized mutation or write outside the assigned group and no additional sending/uploading/security bypass introduced.

## Performance testing

Build a temporary 20-group/1000-record fixture, warm up, issue 20 sequential state requests and compute p95; target <500ms without network/download activity. Report machine and duration. Exercise configured history cap and single-run behavior independently. A local endpoint target is not a WhatsApp SLA or proof of production capacity.

## Regression testing

Rerun the native suite after behavior/schema changes. Retain original tests for same-content across clients, same-name files, unmapped/private chats, outgoing messages, failure retries, missing duplicate originals, crash publication, group identity, size limits, rename persistence and unsafe paths. Update the paused-file expectation deliberately from discarded to retained pending under the approved scope.

## User acceptance testing

Operator verifies correct actual folders, usable errors and pause/recovery meaning, then accepts deployment and stopped-app restore instructions. Missing operator confirmation remains outstanding, never inferred from silence. Release requires zero P0 defects and all critical LIVE cases passed.

## Evidence conventions

Installer extension: DIST-001/002 native fixtures cover installed defaults/config preservation and clean payload/link/profile rejection. DIST-003 verifies signed official build inputs, runtime imports, file manifest and compiled checksum. DIST-004 uses a temporary per-user installation plus isolated demo data to verify bundled startup, edited settings/records/files across upgrade and uninstall, and cleanup of its own shortcuts/registration. Never use the real session or operational root for these tests. DIST-005 clean second-PC install/independent linking and interactive wizard review remain manual release gates.

Record actual command, date, counts, exit status, test type and limitations in [verification](testing/verification.md). Keep real message/session contents out of evidence; use redacted group labels and fixture data. Do not repeatedly rerun unrelated suites after a passing check without a new change/failure to justify it.

## Selected folders and explicit history extension

PRD-FR-023–025: native fixtures verify current/past folder collision, nesting, link/system/state rejection; remap with an in-flight download; old-file retention and same-group dedup across original roots; transactional schema-2 failure and pre-v2 restore. Date fixtures cover inclusive end dates, India and 23/25-hour DST boundaries, invalid/reversed/future/nonexistent dates. History fixtures require a persisted enabled-group request, reject foreign/oversized responses, retain interrupted/paused requests and original destinations, test cancellation and repeated imports, and assert ordinary periods/checkpoints never change. Automatic and explicit adapter requests share one serial queue.

API/UI fixtures verify authenticated native-picker dispatch (injected picker only), required existing folders, search/no-match, stale settings preserving current pause state, imports/counters and remap at 390/1440px. Pass: zero wrong-group writes, zero moved originals, no legacy acceptance without explicit request and no false complete-history claim. Actual native dialog and WhatsApp old-file visibility remain LIVE-006, separate from fixture success.

## Unlink and picker refinement

TC-UNLINK-001–004 cover group disable/period/queue/ownership/restart/re-add, schema-2 backup migration, remote-first account logout/compatible cleanup/reconnect, offline/unexpected-profile/remote-failure retention. Existing API fixture rejects unconfirmed removal and verifies confirmed group/account actions with DemoConnection. UI-AUTO-001 tests dropdown popup search/no-match/keyboard/Escape, both demo unlink controls and reconnect. Modern dialog is compiled without displaying a window; actual Explorer appearance/foreground/cancel remains operator UAT.

## Version 1.3 extension checks

New layout fixtures assert normal flat publication, selected-range-only children, same-group duplicate references across layouts and retained legacy publication. Migration fixtures verify pre-v4 integrity/old pending rows and transactional failure. Native helper fixture compiles once, coalesces reuse, checks file timestamps/temporary cleanup and runs --verify without UI to exercise real COM configuration. Downloads resolver fixture tests redirected/fallback paths; API checks suggestion-only read, explicit default creation, path mismatch and cross-group collision rejection, plus separate activity route. Hidden UI verifies title-only group options, suggested defaults, actual flat/range fixture files, separate activity/back navigation and responsive cards. Real visual Browse speed/focus and live new-layout UAT remain operator tests.

Security review adds 74 runner checks (including one HTTP matrix container) to the prior 73, for 147 total/146 leaves. HTTP token/host/origin/method/body/type/private routes, real-mode demo denial, SQL-like metadata, picker coalescing, retained disconnect/session work, immutable originals, simulated disk/permission failure, invalid media and passive executable-looking attachments are isolated fixtures. Browser --security checks injected labels/names/errors remain literal text with no elements/script execution. Dependency audit and signed tool/runtime plus payload/install lifecycle are separate evidence. No AV/power-cut/untrusted-local-user/remote-phone test is implied.

TASK-024 adds three-calendar-month boundaries/leap/month-end validation, rejected request with zero persisted jobs, oversized retained scan/retry refusal, private cache write/read fixture, version/help/logo routes, strict stop confirmation plus cancelled/confirmed browser controls. DIST-004 uses explicit /CURRENTUSER for isolated non-elevated fixtures. Program Files/all-user UAC, other-user process safety and actual second-PC QR remain manual acceptance.

TASK-025: add 91/92 inclusive day boundaries with mid-month/leap/DST, calendar presets/month-year/typed/Apply/Cancel/Escape/mobile-visible action, strict startup API flags/status filter, startup opt-out/relaunch/foreign-entry protection and Unicode native registry helper in a disposable key outside Run. Actual background launcher uses temporary Demo data only, no browser/popup or production startup registration, duplicate invocation keeps same collector PID. Durable overnight/weekend restart fixture and failed-network reconnection validate recovery triggers; schema4-to5 backup integrity and original records/layout/periods preserved; delayed media backoff survives restart, respects pause/offline/budget, yields to live and excludes permanent validation/identity/size errors. Native/hidden UI/security/clean payload and same-payload isolated installer lifecycle required. Actual Windows sign-in, real media retry availability and second-PC/Program Files acceptance remain manual.

TASK-026 adds normal mode no-phone/no-connect process Stop, cancelled initialization, owned failed-browser cleanup and policy verification excluding ordinary/child/different/live-owned profiles. Actual orphan diagnosis/release is process-only operator-authorized work, not a phone-link/media UAT. Shared selectors/search/no-match/keyboard/paused semantics, no QR card, continuity order/link retained, no manual dates and calendar no-scroll at1366x600/390x640; setup allow/deny/revision metadata and original-user configure-only flow. Same-payload isolated installer lifecycle must preserve existing production shortcuts/private data; actual UAC/phone/sign-in remains separate.


TASK-027 setup regression: verify no-record fresh installation branch, genuine different-location block before any program writes, same-folder upgrade, consent revisions, running-runtime block and uninstall/data retention under QA identity. No operator installation records may be created/deleted by fixture tests. QA binaries reside outside normal distribution folder; interactive UAC remains operator verification.


Maintenance TASK-028 gates: compare169-test baseline/final; retain compatibility/migration/backup/recovery/security fixtures; run full hidden Overview/Activity regression after shared helper/CSS changes; inspect compact screenshots; check syntax/performance, source hashes/clean manifest/tool identity, normal quiet launcher and final QA-only installer retention. File ledger distinguishes changed, deliberately retained, generated metadata and binary artwork. No production installer/account/startup entry used in automation.


TASK-029 parent-reuse regression: compiled helper compares a known live process with browser timestamps earlier/equal/later; late parent is not an owner, actual earlier/equal parent remains protected. Existing exact profile/foreign/renderer guards retained. No test invokes recovery against operator profiles. Operator-authorized diagnosis/recovery is recorded separately from fixtures; Chrome smoke uses a new temporary profile, prints only QR availability, and never links an account.


TASK-031: Chrome+Edge/Edge-only/no-browser/explicit/environment discovery fixtures; settings preservation/reopen/invalid enum/missing browser/active state/unsafe settings rejection; authenticated API/origin/token and disabled live switching; UI selector via normal Connect and explicit recovery button; clean normal packaged CMD reaches QR with no custom executable/environment override; normal/Demo CMD duplicate keeps PID and authenticated Stop exits, no real account linked. Isolated installer hashes/retention and staff-PC QR pilot remain separate gates. File symlink fixture initially hit Windows EPERM; a supported directory-junction invalid-settings fixture now exercises rejection without changing Windows permissions.


Desktop pilot checks include delayed append/history events, syncing acceptance, pause/pre-monitoring/unlink exclusion, caption/plain-text omission, native silent startup and WebView lifecycle, a fresh direct QR without linking, setup consent/opt-out in a disposable registry fixture, payload privacy/hashes and isolated QA install/upgrade/uninstall retention. Require actual Windows sign-in and staff-PC acceptance before wider rollout.

TASK-033 uses two Desktop QA versions to verify a newer installer can reuse a custom program folder without a directory argument. Assert running and relocation blocks, preserved setup revision and dashboard startup opt-out, compatible settings, retained group and sample file, upgraded payload hashes and uninstall retention. Hidden browser checks cover the Update app link and the compact list with active-first ordering and usable overflow.

TASK-035 adds sender-number normalization, exact-group isolation, live and explicit historical enforcement, retry and in-flight list changes, unresolved sender handling, preserved saved files and schema-5 snapshot/restart fixtures. Test PN and LID identities, supplied alternate JIDs and old private-index descriptors in the desktop adapter, plus authenticated browser LID mappings. The hidden UI covers save, deduplication, invalid-entry rejection, cancel, clear and narrow layout. Installer acceptance upgrades a separate QA 1.7.3 installation and checks the new rules API after migration. Actual sender-block verification on a linked account is an operator test.

TASK-036 verifies privacy allowlists before local logging and again before copying to the share, opaque reference stability, bounded rotation, fixed filenames, link rejection, unavailable-server handling and single-flight transfers. Capture duplicate evidence for identical bytes within one group, separate copies for other groups, missing originals and changed bytes under the same name. Test explicit linkRequired recovery separately from scheduled retries. Exercise protected diagnostics endpoints and transfer status in the hidden UI. Actual office-share probes may contain only labelled test events. Installer tests use Demo or isolated startup fixtures with shared copies disabled.

TASK-037 reproduces the bundled-version 405 and verifies fresh QR with the corrected version using disposable credentials only. Fixture tests cover the exact socket version, bounded refresh on 405, cooldown, invalid/unavailable responses, explicit overrides, successful cache/reopen and linked cache rejection. Verify the final installed payload can reach QR using a fresh disposable desktop root. The operator's active port/profile must remain untouched.

TASK-038 verifies original stem/extension, five-character suffix, forced collision selection, unchanged older files, durable filename reservation, crash-after-publication reuse and recovery of old timestamp/hash paths. A reserved path with conflicting bytes must fail without overwrite. Run group-local deduplication, remap/layout and Activity UI regression plus isolated installer upgrade/fresh lifecycle.
