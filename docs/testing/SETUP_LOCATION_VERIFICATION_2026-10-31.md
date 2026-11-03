# Setup location verification — 31 October 2026

Candidate **1.6.1**, TASK-027, PRD-FR-035/044, TRD34 and WF-007. Public name Whatsapp downloader; AppId/private ClientInvoiceInbox root/schema5 unchanged. No dependency or application-collection change.

## Observed problem

Operator screenshots and latest setup logs identify the **QA verification installer in non-admin/per-user mode**, explaining the AppData target. An earlier log records the different-location refusal. Current HKCU/HKLM uninstall inventory, including 32/64 views, has **no registered app or QA installation**. No record was deleted. The exact historical location refusal is not reproduced from that current state; do not tell the operator to uninstall a nonexistent program or claim a proven compiler defect.

A separate minimal Pascal expression diagnostic matched expected behavior. A read-only Inno registry diagnostic also confirmed absent QA key and false location-query result. Both intentionally aborted before installation. These probes are supporting diagnostics, not evidence that the earlier user failure was reproduced.

## Changes

- Ordinary setup requests administrator permission directly, with standard64-bit Program Files as default. There is no privilege-mode chooser. The deliberate non-admin fallback remains /CURRENTUSER for a coordinator.
- Confirm the uninstall key exists; read its path in a separate statement; reject missing/empty recorded paths with a distinct repair message. Compare/log only a confirmed location. Fresh installation logs the no-record branch. Genuine different-folder/scope and active-runtime blocks remain.
- QA means Quality Assurance: its separate identity is only for installation fixtures. All verification EXEs moved from dist into .build/verification-installers; only regular team candidates remain in dist.
- Native/private data, saved login and client files are unchanged. No operator process stopped, production installation run, session opened or account unlinked by these diagnostics/tests.

## Verification evidence

Native suite **169 PASS /0 FAIL /0 SKIP**, including config compatibility, migration/consistent backup/recovery and security regression. Full hidden browser/UI/security checks pass after version assertion was made dynamic. Current source/default/instruction **38 assets** match staging; clean payload **5,285 files**. Signed OpenJS runtime, Microsoft compiler and Pyrsys ISCC identities/hashes recorded; app/installer remain unsigned. Production dependencies unchanged; no new audit result claimed.

Final isolated installer lifecycle **PASS**: result is recorded in test-results/setup-fix-installer.txt and distribution-lifecycle.json; it checks fresh-no-record install, consent yes/no revisions, every installed payload hash, active-runtime rejection, different-folder rejection, same-folder reinstall, retained config/row/file and uninstall/SQLite integrity. Tests use QA identity and synthetic data; they never register operator Windows Run. Interactive UAC and original-user setup/sign-in remain operator acceptance.

Installer dist/WhatsappDownloader-Setup-1.6.1-x64.exe: **29,945,645 bytes**; SHA-256 **9b583622d5b1512008c8cf4ef1c66879b50a061ededb91b4729532ff431c8c01**. Adjacent checksum and dist/build-report.json provide artifact details after validation.

## Operator next action and limits

Run the regular1.6.1 installer and accept Windows administrator permission. On a normal C-drive Windows system the default is C:\Program Files\Whatsapp downloader. There is currently no app record to uninstall. If installation fails, retain its new setup log: it now distinguishes absent record, confirmed prior folder and running-process checks. Saved login/settings remain in %LOCALAPPDATA%\ClientInvoiceInbox, not Program Files.

No interactive Program Files/UAC acceptance or real QR verification was performed while the operator worked. TASK-012/016 and broad release remain open. Prior [installed-app verification](INSTALLED_APP_VERIFICATION_2026-10-31.md) and [security report](SECURITY_TEST_REPORT_2026-10-30.md) retain their scopes and limits. Previous1.6.0 final-payload evidence is historical, not certification of1.6.1 on an independent machine.
