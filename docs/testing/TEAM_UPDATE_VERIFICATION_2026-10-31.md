# Team update verification — 31 October 2026

Version **1.4.0**, schema **4**, unsigned team-pilot candidate. Approved directly by the user's installation/background/QR/update/logo and three-month-range requests. No dependency changes. [ADR-012](../decisions/ADR-012-team-operation-and-bounded-imports.md) records decisions; [30 October security report](SECURITY_TEST_REPORT_2026-10-30.md) retains earlier threat-model limits.

## Actual executed checks

| Check | Result and evidence |
| --- | --- |
| Native regression/security/migration suite | **150 passed, 0 failed, 0 skipped** (149 leaves plus HTTP matrix container). Includes unchanged isolation/dedup/backup/layout/security cases. Raw test-results/team-update-native.tap. |
| Three-month calendar cap | Exact valid boundary and one day over; month-end clamping, leap February and year transition pass. Inclusive 1 January–31 March; 31 January–29 April. |
| Persisted oversized requests | New rejection creates no job. Retained oversized job fails before any history lookup; retry rejected. A previously accepted file/record and its original physical path survive. |
| Private browser cache | Actual vendor LocalWebCache writes/reads a temporary private data root, not the program working directory. Browser path/timeout/headless options verified. No actual WhatsApp login. |
| HTTP stop/version/assets | JSON strict-true confirmation required; false/string/missing confirmations do not call shutdown. Valid request returns 202 and calls provided shutdown. Running version/capability and allowlisted help/logo routes pass. |
| Headless browser regression | Version/help navigation, mobile/desktop, internal dropdown search, mapped folders, explicit historical import, outcomes, pause/recovery and account/group fixture controls pass. Cancelled Stop does nothing; confirmed Stop invokes once. No visible browser or operator session used. |
| Browser injection controls | SEC-UI-001/002 pass; external names/errors render as literal text. |
| Native quiet launcher | Actual compiled WinExe starts bundled Node in temporary Demo data with spaces, --no-open. HTTP stop exits launcher with code 0, removes instance lock and retains database. Existing 140,000-byte fixture log rotates; current log stays within 256 KiB. No window/browser opened. |
| Payload/privacy | **5277** allowlisted files; all cached seed files first matched previous manifest; no operational folders, links, private defaults or account session. Locked runtime/dependencies unchanged. **31** current source/UI/package/default files match final manifest; installation instructions match too. |
| Tool identity | Bundled Node, Microsoft csc and Inno compiler have valid expected OpenJS/Microsoft/Pyrsys signatures. App/native binaries themselves remain unsigned. |
| Isolated installed lifecycle | Final payload/setup compiled using VerificationBuild identity; **5277 installed hashes** match. Bundled startup, settings/record/attachment retention across reinstall, uninstall/data retention pass. Update while its runtime is running correctly rejected. |
| Documentation | Local links, requirement/task/workflow references, dependency/status checks plus manual consistency review. Final check output test-results/team-update-docs.txt. |

The separate QA build changes only app/registry/shortcut/data-lock names and output suffix; it uses the same final program payload and setup logic. The distributable identity was compiled, not installed over operator shortcuts. The existing-shortcut guard intentionally blocked an initial normal-identity lifecycle attempt. No operator shortcut, WhatsApp session, client attachment or real database was changed. No global security or execution policy was modified. PowerShell-file build was blocked by local script policy; normal native compiler/ISCC invocations and a checksum-verified clean staged payload produced the candidate. No script-policy override was used.

During QA, browser harness expectations were updated for the retained Activity link and duplicate dialog-handler fixture issue. One strengthened retention assertion initially referenced an absent savedPath property; corrected to the stored destinationPath + filePath, then the full final suite passed. That intermediate failure is retained in test-results/team-update-test-assertion-failure.tap. No known reproduced application failure remains within these fixture checks.

## Candidate

- File: dist/ClientInvoiceInbox-Setup-1.4.0-x64.exe
- Bytes: **29933208**
- SHA-256: **42cf408dd45647ecabc3b61ad461036628d49be781265b21d6af25096609c03a**
- Checksum beside installer; dist/build-report.json records staging and verification boundary.
- Coordinator register template: [TEAM_UPDATE_REGISTER.csv](TEAM_UPDATE_REGISTER.csv).
- Live on-device help: /team-guide. Normal shortcut is quiet; Start Inbox.cmd remains a diagnostic console launcher. No default Demo shortcut.

## Unverified / limitations

**NOT READY for broad production certification.** Actual administrator/UAC Program Files install, other-user process blocking and independent second-PC linking remain manual acceptance. Per-user/current-machine QA is not a substitute. The supplied screenshot is Demo (no real QR); the other computer's normal-mode connection message is still needed if linking fails. Missing/blocked browser, network/WhatsApp changes and account availability cannot be diagnosed remotely from that screenshot.

Updates are manual coordinator-distributed installers/checksums with visible running version, backup/stop/pilot/register/rollback guidance. No update hosting, remote version feed, telemetry, silent downloader or signed automatic updater exists. Existing installations retain scope/location; changing to Program Files requires stopped backup/uninstall/reinstall. All operational/session/cache data stays outside Program Files and survives uninstall; never distribute it.

Actual native folder-dialog focus, live new layout/strict-media behavior, real logout/relink, unavailable history, backup acceptance and independent-machine gates remain TASK-012/016. Existing host-trust, malicious attachments, buffering, storage races and unsigned-code limitations from the security report remain. This work does not establish that every scenario is safe. The real collector was not restarted or linked during automated tests; update/restart it deliberately to load new code.

## Subsequent operator clarification — 31 October

Operator reports a similar console in real/live mode and that clicking Connect WhatsApp displays the QR code. This resolves the reported QR-display concern as an operator observation; it does not establish completed linking or downloads on a separate PC, nor identify the tested app version. The earlier request for a connection message is superseded by this clarification. Normal version 1.4 installed shortcuts hide the console; diagnostic CMD launchers remain visible. No application change, installer rebuild or test rerun was necessary for this documentation-only update.
