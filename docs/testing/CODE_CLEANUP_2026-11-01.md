# Code cleanup review — 1 November 2026

Version **1.6.2**, TASK-028. Explicit user-authorized maintenance against the existing approved product. [Per-file review ledger](CODE_CLEANUP_FILE_REVIEW_2026-11-01.csv) records each file and whether it changed or was deliberately retained.

## Review scope and decisions

Reviewed **93 existing first-party project files** and added **one shared browser helper**. The scope includes every application/service/storage/adapter/UI file, native helper/setup source, developer/verification/build script, test file, clean default and project entry file. Generated dependency-lock metadata was checked against pinned versions and its unchanged hash; binary icon review used its first-party generator and SVG. Vendor code in node_modules was not edited or represented as hand-reviewed application source. Historical evidence and private operational files were outside the cleanup scope.

The source-only snapshot is .local/code-backups/code-cleanup-2026-11-01-5c312c5a1e14428cb86514eb443c1d43, with a93-file SHA-256 manifest. It contains no operator config, downloaded attachments, browser sessions or databases. No schema migration, dependency addition/upgrade, account action or production startup-registry change was performed.

| Change | Purpose and preservation |
| --- | --- |
| public/control-panel.js | One authenticated request, feedback, action and button implementation shared by Overview and Activity. Same token header, timeout, errors, confirmations and per-page refresh behavior. |
| public/app.js / activity.js | Remove duplicate helpers and unused picker wrappers; remove redundant pre-edit render; precompute duplicate-title counts/client labels rather than repeatedly scanning groups. Existing label order and exact selected IDs preserved. |
| public/styles.css | Remove obsolete local-badge, former standalone-search and native date-input selectors. Merge superseded preset/arrow/select/footer/page-link declarations, preserving media-query precedence and compact dialog behavior. |
| message-identity and callers | One Node-side incoming/outgoing group-direction helper for downloads, normal recovery, explicit imports, history validation and MIME fallback. No inferred identity, title-based routing or validation relaxation. Browser-evaluated callbacks remain self-contained because they execute in a different JavaScript environment. |
| download-store.js | Allocate fixed update-field allowlists once. Remove a test-only pending-list query; unlink tests now verify the real worker dequeue API while also asserting retained pending records. No schema or stored-layout change. |
| Demo adapter | Remove the unused since argument binding; retain deliberately incomplete in-memory history semantics. |
| Installer verifier | Remove production-identity automation branch; require explicit isolated QA mode and a verification installer. Default verification location is outside dist. Rejected invocation checks run before registry/setup actions. |
| Packaging / security checks | Explicitly allowlist the shared public asset; extend existing HTTP security-header verification to that asset. No general static-file serving added. |
| README / help / .gitignore | Replace accumulated contradictory version instructions with a current operator/developer guide; correct obsolete per-user chooser wording; ignore operator config.json. Dated release reports and existing artifacts retained. |

Deliberately retained: all schema0–5 migration/backup paths, null-layout legacy month publication, historical folder ownership and destination snapshots, exact-byte duplicate original checks, private-browser ownership/AbortSignal/close fallbacks, link termination and queue retention, separate automatic versus explicitly authorized history policies, bounded media retry handling, source command compatibility and meaningful regression fixtures. Old-looking code is not obsolete when deployed state or library compatibility still requires it. Legacy skipped-status display/count compatibility remains without adding a new collection status.

## Verification

| Check | Result |
| --- | --- |
| Baseline native suite | **169 PASS /0 FAIL /0 SKIP** before cleanup. |
| Final native suite | **169 PASS /0 FAIL /0 SKIP**,168 leaf results plus HTTP matrix container. Includes client separation, exact-byte deduplication, old configuration, migration snapshots/rollback/restore, offline/pause recovery, retry safety, path/publication failure and startup registry fixtures. No meaningful tests removed. |
| Source syntax |68 JavaScript files and PowerShell source parse checks pass. Final installer-verifier changes also execute successfully in its guarded tests/lifecycle. |
| Hidden browser | Full Overview/Activity/search/history/remap/retry/filter/confirmation/compact-calendar regression plus SEC-UI-001/002 pass. Tested390px/1440px layouts and1366x600/390x640 calendar fit. Desktop/mobile calendar screenshots visually reviewed. No operator browser window used. |
| Loopback/security | Native HTTP matrix and new shared-asset header checks pass; token/host/origin/CSP, literal text and private-route restrictions remain. |
| Local performance |20 groups/1000 rows/20 requests: p95 **5.55ms**, target500ms, on source Node24.22.1. Fixture API measurement, not a real-network/media guarantee. |
| Quiet normal launcher |Final staged native launcher with isolated data, no linked account/browser opening: duplicate PID suppression, graceful authenticated Stop/exit0, lock removal, retained DB and bounded log rotation pass. |
| Packaging |**5,286** clean allowlisted manifest files; **39** current source/public/package/default/instruction assets match staging. Runtime/dependency seed first verified against prior manifest. No operational data or links included. |
| Tool provenance | Valid expected OpenJS Node, Microsoft csc and Pyrsys ISCC signatures plus SHA-256 hashes recorded. Native helpers unchanged from verified seed; their original sources reviewed. Dependencies/lock/overrides unchanged; no new advisory-audit result claimed. |
| Installer lifecycle |Final same-payload isolated QA identity tests check absent-record fresh install, every installed hash, consent yes/no revisions, genuine location-change and active-runtime blocks, bundled Demo startup, same-folder reinstall and config/row/file/uninstall retention. **PASS**: all lifecycle assertions passed on the current Windows computer. Actual UAC and operator installation are separate. |

Evidence commands: node --test; node scripts/verify-control-panel.js --security; node scripts/measure-state-performance.js; node --check over source/test scripts; PowerShell parser; payload-manifest/source comparison; native quiet-launcher verification; isolated installer verification; documentation checker. Raw cleanup-* reports are in ignored test-results. Historical tests remain in dated reports; this task did not send messages, inspect/open attachments, link/unlink a real account, restart the operator collector or register its actual Windows Run entry.

## Artifact and handover

Regular team candidate: **dist/WhatsappDownloader-Setup-1.6.2-x64.exe**, **29,945,943 bytes**. SHA-256 **0c158cd728f23d33207e02c612366a7f869d0265b8bdcfe3e750794fbe5155ab**. Adjacent checksum and dist/build-report.json describe the final artifact. Existing1.6.1 installer remains unchanged. QA binary is outside dist.

Stop and back up before upgrading; retain the existing scope/program folder or use the documented stopped uninstall/reinstall procedure for relocation. Internal AppId, ClientInvoiceInbox data root, schema5, group IDs, folder ownership, accepted destinations and publication layouts remain compatible. No automatic production installation or remote updater was added.

This is a behavior-preserving maintenance candidate. Real account QR/reconnection, Windows sign-in/UAC/original-user setup, native Browse and independent-PC/remaining live acceptance were not repeated or newly certified. TASK-012/016 and release gates remain separate. Earlier security host-trust, passive malicious-file, storage/network/history availability and unsigned-distribution limits still apply. The user considers the current feature set final; this review does not invent missing live test evidence.
