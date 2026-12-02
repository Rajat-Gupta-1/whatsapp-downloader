# Project context

Purpose: collect new WhatsApp attachments for one Windows operator while keeping exclusive current/historical local folders for every group. The user approved the [brief](00_PROJECT_BRIEF.md) on 28 October 2026 and explicitly included best-effort downtime recovery.

## Confirmed requirements and rules

Authoritative product rules: [PRD](01_PRD.md), particularly BR-001–006. Exact group ID determines exclusive destination ownership; remaps keep old files/accepted destinations. Duplicate hashes include group ID; stop/disconnect differs from pause. Normal monitoring excludes pre-monitoring history, with the later approved explicit date-range import as the sole exception. All exposed attachment formats are eligible, without invoice classification.

## Stack and architecture

Node ES modules/native HTTP/node:sqlite, plain browser UI, installed Edge/Chrome and isolated unofficial whatsapp-web.js adapter. No hosted service or separate app-user login. See [TRD](02_TRD.md) for component contracts, configuration and schema. Preserve existing stack and launchers.

## Terminology and data

**Group:** globally identified WhatsApp filing source. **Client label:** editable display text, not a routing key. **Period:** persisted [start,end) enabled interval in WhatsApp seconds. **Accepted record:** durable eligible message that may still be pending. **Checkpoint:** exposed-history observation boundary, not proof all files downloaded. **Incomplete:** requested history boundary was not established.

Groups own current/historical folder assignments, downloads with accepted destination snapshots, monitoring periods, explicit history jobs/matched-message links and one latest normal recovery-state record. Files store bytes; SQLite stores identities/outcomes/hashes/relative paths. Migration cannot reconstruct lost legacy pauses.

## Integration, decisions and dependencies

See [ADR directory](decisions/ADR-001-technology-stack.md), [period decision](decisions/ADR-002-monitoring-periods-and-migration.md), [recovery decision](decisions/ADR-003-recovery-checkpoints.md) and [access decision](decisions/ADR-004-local-access.md). Browser/network/history availability and one-time normal phone linking remain dependencies. Do not work around Windows protections.

[Identity compatibility](decisions/ADR-005-whatsapp-identity-compatibility.md) keeps group ID/title discovery read-only and normalizes `_serialized`/`$1` only on detached Node messages. Public bounded history calls and strict full-ID routing remain unchanged. Never patch live page stores or prototypes to compensate for integration drift.

[Declared-type media fallback](decisions/ADR-006-declared-media-type-fallback.md) preserves successful library downloads and handles its specific minified MIME-type error through the same WhatsApp download manager, with exact message/group validation. It does not add custom decryption or alter file-routing policy.

## Scope and working references

No OCR/accounting integration, sending, automatic pre-monitoring import, public access or multi-user roles. Explicit searchable groups, selected/remapped folders and date imports were authorized later on 29 October; see [ADR-008](decisions/ADR-008-selected-folders-and-range-imports.md) and [feature update](13_GROUP_FOLDERS_AND_HISTORY.md). Actual volumes, backup location and branding remain unconfirmed. Use TASKS/current state for evidence and pending work; do not infer completion from this context summary.

User subsequently authorized Windows installer preparation on 29 October. [ADR-007](decisions/ADR-007-windows-installer.md) and [distribution plan](12_WINDOWS_DISTRIBUTION.md) retain independent single-operator installations, bundle runtime/dependencies and separate installed operational data using `--data-root`. Source paths stay compatible; no account/client data is shipped or automatically moved. This is a test candidate, not a shared service or approved public release.

29 October follow-up: account and group unlink both authorized; schema 3 retains disabled unlinked groups and all folder ownership (ADR-009). Group search is inside its popup; Browse uses modern foreground-owned IFileDialog. Duplicate criteria: docs/14_DUPLICATE_DETECTION.md. No real session unlink is implied by development/testing.

Latest user refinement: see ADR-010. Schema 4 persists publication relativeFolder; new normal output flat, new explicit ranges get named children, null legacy layouts retained. Separate /activity page; group codes hidden. Installed new-client defaults are Downloads/client-name, explicit custom overrides allowed. Prepared native helper removes per-click PowerShell compilation and topmost Form ownership.

30 October security maintenance: ADR-011 and testing/SECURITY_TEST_REPORT_2026-10-30.md define strict shapes, session-epoch publication/history checks, retained interrupted attempts and read-only duplicate lookup. Candidate 1.3.1, schema unchanged. No strong local-process authentication or malware scanning is implied by loopback/token/passive saves.

31 October 1.4 extension: quiet ordinary-user native launcher plus confirmed graceful Stop, Program Files default/admin setup with per-user fallback and retained existing scope, private WhatsApp web cache, local version/help/manual coordinator updates, original SVG/ICO branding, and inclusive historical requests capped at three calendar months. ADR-012 and TASK-024 govern implementation/evidence. No remote updater or second-PC certification.

Current 1.5 authority ADR-013/TASK-025 supersedes 1.4 month/no-startup defaults: 91 inclusive days, custom dialog, user-owned silent sign-in registration/opt-out, saved-login connection retries, existing bounded downtime recovery, durable classified delayed-media retries with live priority, schema5 consistent migration/backup. No actual operator startup registration/session changes in automated tests. Files unavailable from WhatsApp are not guaranteed; old unclassified failures need manual Retry.


Current1.6 ADR-014/TASK-026 supersedes first-run default startup and public branding: Whatsapp downloader with old AppId/private data/schema5 retained. Setup records explicit unchecked revisioned permission; runtime reconciles before collecting. Program Files default, stopped uninstall/reinstall for folder/scope change. Stop aborts launch and exits after closure; exact dead-parent private-profile recovery preserves saved login. Shared selectors and calendar-only dates; real QR/UAC/sign-in remains unverified. Current state/report are authoritative evidence.


1.6.1 TASK-027: normal setup direct elevation (no privilege chooser), explicit /CURRENTUSER fallback; existing uninstall record must be confirmed/read/validated before comparing its folder, with diagnostic branch logging. QA artifacts outside dist. Current-state/setup report hold actual results; no operator record cleanup performed.


1 November1.6.2 maintenance: shared public/control-panel.js plus exact messageGroupId helper; existing architecture/security/data invariants unchanged. Installer verification is QA-only and cannot select ordinary staff EXE. File-by-file decisions/test results are in testing/CODE_CLEANUP_2026-11-01.md and CSV; current state supersedes earlier candidate paragraphs.


2 November1.6.4: parent ownership includes UTC creation-time identity to reject a reused PID; exact-profile/held-handle/fail-closed guards retained. Operator host explicitly uses Chrome after Edge launch0/relaunch, saved login reused and live samples/background restart verified. Global default unchanged. Current state/report distinguish running repaired1.6.3 from packaged1.6.4.

1.6.5: automatic browser discovery prefers installed Chrome then Edge; explicit executable configuration remains authoritative. A disconnected/error operator can persist a detected-browser enum through the guarded local API and reconnect. Packaged CMDs use the native launcher. ADR-015 records rationale; affected-PC acceptance is tracked separately from local fixture success.


The approved desktop pilot now has a separate unsigned1.7.0 installer and its own startup value. Automatic offline/history batch queuing is implemented and passed one fresh operator Stop/send/restart sample. Original browser installations remain separate. [Gap correction evidence](testing/STANDALONE_GAP_CORRECTIONS_2026-11-05.md) distinguishes fixture/installed checks from remaining actual sign-in and second-PC tests.

Group-specific sender rules use PRD-FR-051 and TRD §41. Schema 6 adds normalized international numbers per exact group ID. The shared downloader enforces current rules before retrieval and publication for all collection entry points. Unresolvable sender identity is held only when the group has rules. The desktop index retains participant JIDs and alternate PN JIDs, with legacy participant extraction from existing IDs. Rules persist across restart and re-linking a group.

Office diagnostics use PRD-FR-052/053 and TRD §42. Desktop logs rotate locally and copy once per minute to the authorized office share using a bounded process. Only structured allowlisted fields are exported, with opaque client and attachment references and no session or document content. Fixtures suppress shared copies. An explicit Connect can restart linkRequired, while background retries continue to wait for operator input in that state.

Desktop protocol recovery uses PRD-FR-054 and TRD §43. Version 1.8.2 corrects a reproduced 405 caused by the integration's obsolete bundled protocol. A successful protocol version is cached privately, and only a 405 enables the bounded official refresh. Retain exact group isolation and operator authentication. Release verification distinguishes a fresh QR from actual phone linking.

Readable filename publication uses PRD-FR-055 and TRD §44. Persist the chosen original-stem/five-character-code name in the pending record before writing bytes. Retry reuses the reserved path. Older crash publications retain their timestamp/hash filename. The original record name remains available separately from the saved basename in Activity.
