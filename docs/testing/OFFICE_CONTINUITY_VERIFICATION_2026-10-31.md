# Office continuity verification — 31 October 2026

Candidate **1.5.0**, schema **5**, unsigned team pilot. Direct user scope: 91-day arbitrary-start range, modern calendar, office-offline catch-up, silent Windows startup and direct/deferred media downloads despite temporary availability failures. [ADR-013](../decisions/ADR-013-office-continuity-and-media-retries.md) is current architecture; TASK-025 implementation/fixture acceptance. No new npm dependency, service, remote access or automatic updater.

## Executed checks

| Area | Actual result |
| --- | --- |
| Native suite | **164 PASS / 0 FAIL / 0 SKIP**, 163 leaves plus one HTTP matrix container. Every runner item is in [test-case CSV](OFFICE_CONTINUITY_TEST_CASES_2026-10-31.csv). Includes prior path/client/dedup/media/security/migration/recovery regressions. |
| Date boundaries | Exactly91 inclusive days and day92; arbitrary mid-month, leap February, year transitions and India/New York DST timezone conversion pass. No calendar-month restriction remains. |
| Modern range UI | Hidden browser1440px/390px: month/year jumps, same-day selection, recent91-day preset/count, typed mid-month91/92 rejection, Apply/Cancel/Escape, retained committed dates, reachable mobile Apply/no horizontal overflow. Desktop/mobile screenshots visually reviewed. |
| Startup preference | Defaults on only in eligible installed normal/default root; opt-out survives re-open; own previous command can update; foreign command/string flags/invalid preference/access denial blocked safely. Source/demo/custom roots unavailable; real-location alias fixture validates equivalent Windows paths. |
| Native Windows registry | Actual compiled .NET helper queries/writes/deletes a disposable key outside Run; Unicode/spaced command round-trips and unrelated fixture value retained. The operator's production Run entry was not registered or changed by tests. |
| Background launcher | Actual final native executable with temporary Demo data and --background, no visible browser/console; duplicate invocation exits0 and leaves the same collector lock/PID; authenticated Stop exits0, removes lock, retains SQLite and rotates bounded logs. Eligibility unavailable in Demo. |
| Late network / explicit control | AutomaticConnection retries failed startup then reaches ready, coalesces in-flight attempts, does not restart QR/sync/ready/unlink states, suspends on explicit unlink and stops cleanly. Main saved-session check requires the actual LocalAuth profile, so an empty post-unlink parent does not trigger reconnect. |
| Office/weekend recovery | Real SQLite close/reopen across two days retains enabled period/checkpoint and accepted work. Three harmless fixture files recovered/saved once; paused group excluded, no historical import job created, repeated scan idempotent. Capped/failed/incomplete history regressions retain checkpoints. |
| Missing media | Undefined/unavailable media becomes failed with next retry; no premature attempt, offline/paused skips, delay survives database reopen, fresh attempt saves when available and stops retrying. Original accepted destination survives group remap. |
| Retry safety/resource limits | Exponential delay/cycle exhaustion, opt-out/reduced budget, manual reset, live-work priority, and atomic failure/schedule rollback pass. Identity/adapter-identity/size/bad-base64 fail after one attempt and never schedule delayed retry. Accepted files are never executed or moved. |
| Activity / API / injected text | Startup strict-boolean route/status; known-only SQL-bound status filter; browser toggle and unresolved filter; next retry labels. Full prior UI flows and SEC-UI-001/002 injection controls pass. |
| Schema4 to5 | Integrity-checked pre-v5 snapshot, unchanged accepted rows/layouts/monitoring periods, empty new schedule and backup user_version4 verified. Existing v0–3 migration/rollback/future-version tests pass. No real operator migration run. |
| Performance | Local20-group/1000-record/20-request state p95 **8.85ms** vs500ms target on Node24.22.1. Fixture API metric, not a WhatsApp/network/download guarantee. |
| Clean distribution | **5282** allowlisted files and same number of installed hashes; **35** current program/default assets match final staging; runtime/dependency seed first matched previous clean manifest. No private operational files/links or linked account. |
| Tool identity | OpenJS Node, Microsoft csc, Pyrsys Inno publishers/signatures valid. Native application/helper and installer remain unsigned. Dependencies unchanged; previous audit remains dated30 October, not represented as rerun. |
| Installed lifecycle | Final identical program payload/setup under isolated QA identity: installed bundled startup, block update while runtime active, edited config/row/file retention through reinstall, uninstall/data retention all pass. Existing production shortcuts protected. Actual default identity/UAC/other-user installation not run. |
| Documentation | Requirement/task/workflow links/IDs/status/dependencies checked; current state and traceability manually reconciled. Final output in test-results/continuity-docs.txt. |

Commands/evidence: node --test; node scripts/verify-control-panel.js --security; node scripts/verify-quiet-launcher.js with final staged payload; node scripts/verify-windows-installer.js with isolated VerificationBuild; node scripts/measure-state-performance.js; native Microsoft compiler/verified ISCC; payload-manifest and source consistency check; document checker. Raw continuity-* reports in ignored test-results. No real WhatsApp messages sent, account unlinked, attachments opened or Windows policy changed.

## Startup timing and retained fixture

First cold packaged launch exceeded the original10-second harness bound, but subsequently served a healthy panel. It was stopped through its authenticated, identity-checked temporary Demo endpoint. A bounded45-second startup window then passed, including duplicate/stop verification. No production startup timing SLA is claimed.

Automatic tool approval review rejected a compound command containing recursive cleanup. The stopped temporary Demo folder inbox-quiet-launch-with spaces-Dm3smd was retained instead; its collector lock is gone. It contains only synthetic test data. The rejected deletion was not retried through another mechanism. Other normally completed temporary fixtures cleaned up through their existing scoped routines. No operator startup entry or client data was changed.

## Artifact and usage

- File dist/ClientInvoiceInbox-Setup-1.5.0-x64.exe; **29943818 bytes**.
- SHA-256 **5394459c1830ad40c28c2ebc96784bdc259d4d2e837a9238feb15761ece0fa58**; checksum beside executable, dist/build-report.json authoritative artifact details.
- Install/update after stopping the old collector. First normal installed launch (interactive Finish defaults on) configures this Windows account's quiet startup. Link once, select groups, leave them Monitoring; next sign-in reuses the saved login and performs bounded catch-up. Checkbox on Overview disables future sign-in startup; Stop only ends this run.
- Startup runs **after Windows sign-in**, and Windows may delay/block startup: [Microsoft behavior](https://learn.microsoft.com/en-us/windows/win32/setupapi/run-and-runonce-registry-keys). No before-login service or account-security bypass.
- Default delayed media retries: eight cycles, five-minute initial delay, increasing to at most six hours. Fresh live/manual work gets priority; original paths/layouts stay. Old unclassified failures require one explicit Retry; do not guess which historic failure was safe to retry.
- Schema 5 downgrade requires the matching pre-v5 snapshot and stopped-app backup, never opening the newer DB with1.4. Permanent backup destination/schedule remain operator decisions.

## Remaining acceptance and limits

**NOT READY for broad production certification.** LIVE-009 actual Windows sign-in, production own Run entry/opt-out/uninstall cleanup, saved login with a late real network, real skipped-media recovery and independent PC are operator tests, not simulated as live verification. Program Files/UAC/other-user process cleanup, native Browse/logout and earlier LIVE-007/008/DIST-005 gaps remain. Current-user uninstall cleanup cannot delete another user's startup entry; each profile manages its own. Windows may disable startup apps despite a registered entry. A saved WhatsApp session must remain valid; relinking still needs the operator.

The local PC cannot fetch while powered off. WhatsApp may no longer expose history/media or may cap what a bounded scan reaches. Unknown omissions cannot be enumerated from unavailable history. Retry exhaustion stays unresolved; sender resend may be necessary. No promise every file will become available, no malicious-attachment scanner/encryption/host-malware isolation, and no complete power-failure/storage-race certification. See [security report](SECURITY_TEST_REPORT_2026-10-30.md) for unchanged trust boundaries. Existing operator application/DB/startup were not upgraded by automated QA; install/restart deliberately to use1.5.
