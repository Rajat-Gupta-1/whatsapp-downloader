# Installed-app verification — 31 October 2026

Candidate **1.6.0**, public name **Whatsapp downloader**, schema **5**, unsigned team pilot. [ADR-014](../decisions/ADR-014-installed-lifecycle-consent-and-brand.md), PRD-FR-042–044 and TASK-026 cover these changes. Existing AppId, ClientInvoiceInbox private data root, group ownership and accepted files remain compatible. No dependency or schema change.

## Executed checks

| Area | Actual result |
| --- | --- |
| Native regression | **169 PASS / 0 FAIL / 0 SKIP**, 168 leaves plus HTTP matrix container. [All runner items](INSTALLED_APP_TEST_CASES_2026-10-31.csv) include previous routing, byte deduplication, isolation, migration/backup, security, retry and recovery tests. |
| Stop and failed connection | Tests stop before linking, abort an in-flight launch, close an owned failed client before retry, coalesce closure and avoid logout. Final bundled normal-mode background process with isolated data exits0 after authenticated Stop, removes its lock and retains DB. Duplicate quiet launch preserves collector PID; bounded log rotation passes. Demo equivalent also passed. |
| Private browser policy | Compiled native helper self-verification passes: exact app-private root profile only, browser root not renderer, dead parent required; ordinary/other profiles excluded. Missing profile is a no-op. No generic browser kill or login-file deletion. |
| Setup permission | Mock tests verify versioned yes/no choice, retained later operator opt-out, foreign command protection, registry errors and missing-choice refusal. Actual native registry fixture uses a disposable key outside Windows Run, including Unicode command preservation. |
| Installed setup metadata | Same payload/setup with isolated QA identity installs with consent true, reinstalls with consent false and a new revision; generated metadata verified. Silent QA intentionally skips original-user production startup registration. |
| Shared selectors | Hidden browser checks both searchable selectors, no-match, keyboard selection, disabled paused groups, title-only presentation and text rendering. Existing destination/history flows pass. |
| Calendar/layout | Manual entry absent, SVG arrows centered; 91-day bound, navigation/presets/Apply/Cancel/Escape pass. Dialog has no internal scrollbar at1366x600 and390x640; small-window fallback retained. QR-help card absent; continuity precedes duplicates; working unresolved-download link retained. |
| Browser security | Full UI regression and SEC-UI-001/002 pass: external labels/filenames/errors stay literal text without injected elements or script execution. |
| Payload | **5,285** clean allowlisted manifest files, all installed hashes match. **38** current source/public/package/default/instruction assets match staging. Runtime/dependency seed verified against prior clean manifest. No operator sessions, attachments or operational config packaged. |
| Lifecycle | Isolated per-user QA installation with spaced path: bundled startup, active-runtime update block, settings/row/file retention through reinstall, uninstall/data retention and SQLite integrity pass. QA shortcuts removed; production identity/shortcuts untouched. |
| Tool identity | Expected valid OpenJS Node, Microsoft csc and Pyrsys ISCC publishers checked. App/helper/installer unsigned. Dependencies unchanged; 30 October audit remains historical rather than claimed as rerun. |

Commands: node --test; node scripts/verify-control-panel.js --security; node scripts/verify-quiet-launcher.js with final staged payload and --normal; node scripts/verify-windows-installer.js with isolated identity; payload-manifest, source hash comparison, native compilation and documentation checker. Raw installed-refinements-* and distribution-lifecycle.json evidence is in ignored test-results.

## Failures found and retested

An installer callback initially used empty strings where Inno expected character parameters in GetDateTimeString. Setup logged a runtime type mismatch and omitted the permission metadata. Correct character parameters now produce both checked/unchecked metadata; final lifecycle passes. Runtime additionally refuses automatic startup if setup metadata is missing instead of inheriting an earlier enabled preference.

A fast browser fixture occasionally requested recovery before the first monitoring second had finished. Recovery correctly reported waiting. The test now waits for that explicit eligibility boundary before requesting its incomplete-history check; final UI run passes. Two earlier normal-mode harness assertions retained Demo lock/log assumptions; those were corrected, and final normal Stop checks pass. These fixture corrections are not represented as live WhatsApp fixes.

## Operator diagnostic and unverified connection

Separately from automated fixtures, read-only process inspection found one exact app-private Edge root with an exited parent. The validated recovery helper closed that one root (**closed1/active0**), without deleting saved login files. This changed the operator's orphan browser process; tests did not upgrade their DB/app, change their startup registration, unlink their account or inspect invoices. The operator cannot test Connect now. **Actual QR display and account reconnection remain unconfirmed**, despite fixture policy/cleanup passing.

## Artifact and installation

- Installer: dist/WhatsappDownloader-Setup-1.6.0-x64.exe; **29,941,430 bytes**.
- SHA-256: **ced5d5578399da0c8d52ac3e1782e21da1244b309c919327bf6d3fe8d6e1107e**. Adjacent checksum and dist/build-report.json record final artifact.
- New normal setup defaults to C:\Program Files\Whatsapp downloader and offers explicit per-user fallback. Existing different-folder/scope installations require stopping, backing up, uninstalling then reinstalling; operational data is retained. No old attachments are moved. Private data intentionally remains under %LOCALAPPDATA%\ClientInvoiceInbox, separate from program files.
- Setup's background permission starts unchecked. Interactive setup applies it as the original user; normal launch also reconciles a new setup revision before collecting. Silent deployment records the choice but needs a subsequent normal-user launch to apply registration. No unattended updater added.
- When allowed, the collector starts silently **after that Windows user signs in**, independently of opening the browser or dashboard. Saved linking/network must be available. Windows startup policy may delay/disable it. This is not a before-sign-in service.

## Remaining acceptance

**NOT READY for broad production certification.** TASK-012/016 remain in progress and TASK-013 blocked. Actual QR/reconnection, interactive administrator Program Files/UAC and original-user permission application, real Windows sign-in/opt-out/uninstall behavior, second-computer independent linking, actual native Browse and remaining LIVE-007/008/009 are operator acceptance gates. Native UI appearance was not exercised while the user worked.

Offline recovery uses existing bounded selected-group history scans and persisted monitoring periods/checkpoints; no new guarantee of complete history. Expired/deleted/unexposed media may stay unresolved despite bounded delayed retries. Schema5 rollback to1.4 requires the matching pre-v5 consistent backup, original attachments and a separate stopped location. Permanent backup location, signing and broad release remain unapproved. The [security report](SECURITY_TEST_REPORT_2026-10-30.md) retains its host-trust and passive-file handling limits.
