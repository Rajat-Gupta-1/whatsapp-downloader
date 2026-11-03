# Installed connection recovery — 2 November 2026

TASK-029; PRD-FR-001/040/043, NFR-001; TRD34 and ADR-014. The operator's installed1.6.3 would not connect after uninstall/reinstall. Current connection was repaired;1.6.4 packages the parent-process policy correction. These are separate outcomes.

## Cause and changes

Read-only inspection found an exact app-private Edge root browser whose parent PID had been reused by an unrelated process created later than that browser. The old recovery helper treated any live PID as the original parent and refused legitimate orphan recovery.

Parent ownership now requires both liveness and parent StartTimeUTC <= browser CreationDateUTC. The check runs during initial inspection and again after opening a handle and re-reading browser identity/creation/profile. Unknown or inaccessible metadata remains protected/fails closed. Existing exact private profile, root browser, executable, renderer exclusion and held-handle safeguards remain. No generic browser termination or profile-file deletion.

After verified scoped orphan recovery, Edge on this host exited with code0 and relaunched before Puppeteer could attach. An isolated Chrome profile reached the QR screen normally. The precise host-specific Edge relaunch trigger was not established; Windows/browser security and compatibility settings were not changed. Global browser defaults were not changed.

The operator's configuration was privately backed up, the collector stopped gracefully, browserExecutable explicitly changed to installed Chrome and launcher restarted without opening a window. **Installed1.6.3 reached ready using the saved login; no QR/relink was required.** Two exact orphan roots were closed during the authorized diagnosis, no session files deleted. Normal Chrome windows and unrelated processes were untouched. Explicit Chrome selection persists through upgrades because operational configuration is retained.

Source snapshot: .local/code-backups/browser-parent-reuse-be69c3fbd0d9404593020a4e78fbe49b. Operator config backup remains with private operational data, not source or payload. No real account logout/unlink, message sending, invoice semantic inspection or registry startup modification was performed by tests.

## Verified checks

| Check | Actual outcome |
| --- | --- |
| Compiled parent policy | Known live process with synthetic browser times before/equal/after its creation: a newer reused PID cannot own an older browser; earlier/equal real parent remains protected. No process termination in fixture self-check. |
| Existing profile policy | Exact private root allowed; other profiles, browser children and unrelated executables rejected. Missing private profile remains a no-op. |
| Native regression | **173 PASS /0 FAIL /0 SKIP**, including earlier security1.6.3 fixes, client isolation, duplicate checks, configuration compatibility, migrations/consistent snapshots, backup/rollback, recovery and retries. |
| Hidden UI/security | Full Overview/Activity/history/pickers/calendar/remap/filter/confirmation checks and SEC-UI-001/002 pass using temporary fictional data. |
| Actual installed connection | API and operator both confirmed Connected and listening with an enabled group after Chrome selection. Saved login reused. |
| Actual live samples | Operator sent samples to their selected monitored group. New PDF saved, repeated PDF marked duplicate, two JPEG photo records saved. All referenced files exist at assigned flat client destination; byte counts and SHA-256 match records; ZoneId3 internet markers verified. No error in these four sample outcomes. File contents not interpreted. |
| Actual background restart | Authenticated graceful Stop, then installed launcher --background. Saved session reconnected to ready without opening browser/QR; records retained. Final totals4 saved/1 duplicate/0 failed/0 pending. Startup reports enabled and registered. This is not an actual Windows sign-out/sign-in test. |
| Isolated quiet normal launcher | Final1.6.4 staged payload: no-link normal background launch, duplicate suppression, Stop/exit0, lock removal, retained DB/log rotation pass. No production Run writes. |
| Payload/provenance | Clean5,286-file manifest and installed hashes;39 current source/public/default/package/instruction assets match. Node24.22.2, Microsoft csc and Pyrsys ISCC signatures/publishers/hashes verified. Native helper newly compiled from corrected source; app/helpers/installer unsigned. No dependency or schema change. |
| Installer lifecycle | Same final payload/setup under QA identity: fresh-no-record install, yes/no setup permission, active-runtime and genuine location-change blocks, bundled startup, same-folder update, retained config/rows/files and uninstall/SQLite integrity pass. |

Evidence is in test-results/parent-reuse-*, operator-connection-repaired-2026-11-02.json, operator-background-reconnect-2026-11-02.json and live-connect-fix-samples-2026-11-02.json. Reports contain status/metadata only, not QR credentials, attachment contents or copied sessions. An initial direct compiler invocation used an invalid relative slash path; corrected absolute-path compilation and all self-checks passed. Build-report BOM handling was corrected in the staging command; final payload/compiler verification passed.

## Rollout artifact and limits

Regular staff installer: **dist/WhatsappDownloader-Setup-1.6.4-x64.exe**, **29,945,451 bytes**; SHA-256 **c33620cb991e1920f3d5f2ce42a08075d70578b4e311da57992d16946f5c553b**. Adjacent checksum/build-report; QA installer outside dist. No production reinstall was automatically performed. Current operator process remains installed1.6.3, repaired by explicit Chrome configuration and left connected/running.1.6.4 includes the permanent parent-identity correction for subsequent installs/updates.

The current computer's connection, real PDF/photo save, duplicate behavior and quiet saved-session restart passed. An initial controlled rollout can use that evidence; it is not a guarantee of every file/scenario or every staff machine. Actual Windows sign-in/UAC/original-user setup, native Browse, independent-PC linking and earlier outstanding live gates remain separate acceptance. Multi-client isolation this turn was fixture-tested, not repeated with a second real group. Temporary/unavailable WhatsApp history/media limits remain. Retain the earlier security report/advisory and unsigned-release caveats; dependencies unchanged, no new audit claimed.

Stop/back up before applying1.6.4 at the existing program folder/scope; operator browser configuration, saved login, schema5, queue, folder ownership and file layouts are preserved. No automatic updater or new hosting introduced.
