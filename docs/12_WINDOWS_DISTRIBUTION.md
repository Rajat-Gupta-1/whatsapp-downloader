# Windows installation and distribution

User authorization: 29 October 2026 request to prepare an ISS.exe for installation/distribution. Scope/requirements: brief packaging addendum and PRD-FR-019–022. Architecture: [ADR-007](decisions/ADR-007-windows-installer.md). This extends packaging; prior live-release gaps remain open.

## Target and delivered artifacts

First candidate targets Windows 10/11 Intel/AMD x64 with Edge or Chrome installed. ARM64/32-bit and a clean second computer have not been certified. Inno Setup source is `installer/client-invoice-inbox.iss`; the compiled candidate, checksum and build report go under ignored `dist/`. Each target links its own authorized WhatsApp account and chooses groups; no source operator data is distributed.

## Build process

Run `scripts/build-windows-installer.ps1` from a normal permitted PowerShell session with Node and pnpm on PATH. No execution-policy override is used. It stages only program sources, UI, clean defaults and package metadata in a new `.build/windows-<id>/payload` directory; installs frozen production dependencies using a hoisted copy layout; downloads official Node 24.22.2 and verifies its archive SHA-256 and executable publisher. Node itself and its LICENSE are bundled; npm/browser downloads are not.

The script can use `-CompilerExecutable` for an existing compiler. Otherwise it downloads checksum-pinned Inno Setup 7.1.1 from the official release, verifies publisher Pyrsys and installs the build tool silently into `.build/tools/`. It does not change the machine's security policies. The payload audit rejects operational/profile files and links, creates THIRD_PARTY_NOTICES/BUILD_MANIFEST, verifies runtime imports, compiles setup and writes the EXE SHA-256. Build cache/staging/output remain ignored.

Sources: [Inno downloads](https://jrsoftware.org/isdl.php), [Inno license](https://github.com/jrsoftware/issrc/blob/is-7_1_1/license.txt), [setup command-line switches](https://jrsoftware.org/ishelp/topic_setupcmdline.htm), [official Node archives](https://nodejs.org/dist/v24.22.2/). Runtime/tool versions are pinned engineering choices, not branding or production approval.

## Installed operation

New all-user program default: `%PROGRAMFILES%\Client Invoice Inbox`; per-user fallback/old installation: `%LOCALAPPDATA%\Programs\Client Invoice Inbox`. Operational root: `%LOCALAPPDATA%\ClientInvoiceInbox`, selected by the installed launcher. First run creates config from `config/default-settings.json` only if absent. Existing settings survive an app upgrade; data roots and original source checkout are independent. No automatic copy/migration of source state is attempted. One operator per installation; every PC has its own monitoring periods/folders/checkpoints.

Use the Start menu shortcut; scan through normal Linked devices on first use, refresh groups, explicitly select destinations and verify two samples. The local panel is on 3210; demo uses 3211 and separate state. Keep the collector/computer online for collection; normal installed shortcut is quiet. Installed normal mode registers this user's silent sign-in startup under1.5; no Windows service or remote listener. Browser protections remain intact.

## Upgrade, uninstall and rollback

Stop the inbox using Stop inbox (or Ctrl+C in a diagnostic console) before setup/uninstall. Setup checks the installed operational lock and asks the operator to close an active process; it does not force-close the app. Uninstall deletes program files and registered shortcuts, retaining operational root and any separately configured invoice root. Reinstallation reuses that data. Retiring a computer additionally requires the operator to revoke its WhatsApp link and manage retained private files.

Before a real upgrade, back up the stopped operational set as in [deployment](09_DEPLOYMENT_PLAN.md). Roll back only using matching source/runtime and a verified pre-upgrade state copy in a separate location. Do not overwrite the only backup or discard files accepted after it. User backup location/schedule and signing identity remain unconfirmed.

## Verification and release gates

DIST-001: configuration tests prove clean first run, edited-config preservation, source compatibility and separate demo root. DIST-002: payload audit fixtures prove private-data/link rejection and required clean defaults. DIST-003: compile and inspect payload imports/manifest/checksum. DIST-004: silent install into an isolated temporary folder, use bundled runtime against isolated demo data, reinstall and uninstall while verifying data hashes/rows remain. No real account/session is used by automated installer tests.

DIST-005 remains manual: on a clean second Windows PC without Codex/Node/npm, install normally; link independently; select two test groups; verify PDF/Excel/photo and paths; upgrade/uninstall; inspect retained private data. No clean-PC result or production readiness is inferred from one developer computer. Signing, final branding and broad distribution need separate release decisions.

## Current evidence

Latest: `dist/ClientInvoiceInbox-Setup-1.1.0-x64.exe`, 29,973,379 bytes, unsigned. SHA-256: `acf12a3a1396dd6f688d56f750c42f1c7d97eb1171ac4f5ea081e914ff875d9d`. Prior 1.0.0 candidate retained separately. Node 24.22.2 and Inno Setup 7.1.1 signatures/publishers and official download hashes passed. Payload: 5,268 audited files with exact manifest match. Native tests: 63 passed; previous production dependency audit: zero reported advisories (dependencies unchanged).

DIST-004 passed on this Windows computer: install under a temporary path containing spaces, verify every installed payload hash, start its own runtime with global PATH limited to System32, configure a fictional demo group/sample, stop cleanly, reinstall, verify edited settings/records/file hash, uninstall and verify retained data/SQLite integrity and shortcut removal. The test's registration was removed. No real account/session was used. An initial QA harness kept its pipe open after shutdown; its input stream cleanup was fixed and the final run passed.

The compiler's registration banner was “Non-commercial use only”; no registration or signing identity was configured. Compiler license/registration information is linked above; no commercial-license or signed-release claim is made. The compiler itself is not in the distributed app payload.

DIST-005, interactive wizard review and clean second-computer account linking remain pending. Prior live unavailable-history/operator-release gaps also remain. Run the installer on a second test PC first; do not treat this candidate as a production-certified distribution. Source and installed copies default to the same port, so stop one before starting the other on the same computer, or configure distinct ports. Actual evidence is in [verification](testing/verification.md) and [current state](06_CURRENT_STATE.md).

Version 1.1.0 adds selected existing roots/remap and explicit historical dates; new group setup requires a folder choice. Back up all current/past client roots. Schema 2 cannot be read by 1.0.0; use its matching pre-v2 backup for rollback in a separate location. Final rebuild used the existing publisher-verified compiler directly after the Windows PowerShell script-policy rejection, with no policy change. Updated native/browser/installed lifecycle all passed; native Browse and real historical availability remain LIVE-006.

## Latest candidate: 1.2.0

Use dist/ClientInvoiceInbox-Setup-1.2.0-x64.exe (29,978,070 bytes), SHA-256 c172cdff8f6418387aa1aa733422fecec41183e02b15e2025a18f83cac04339e. Prior 1.1.0/1.0.0 candidates retained. 5,269 audited payload files; 67 native tests and updated headless UI pass. Schema 3 rollback requires a matching pre-v3 backup. Modern picker compiles; native foreground and real logout UAT unexecuted. Final lifecycle result is in current state/verification. Unsigned candidate; clean second-PC and signing/registration caveats remain.


## Latest candidate: 1.3.0

Use dist/ClientInvoiceInbox-Setup-1.3.0-x64.exe (29,988,704 bytes), SHA-256 06b969d93e2e929c6d1498b6b5446443c88baf94d335c7141c504fff13ba602f. Prior candidates retained. Clean 5,273-file payload includes the precompiled Windows folder picker and dedicated activity page. Native regression 73 pass, updated UI checks pass. Normal installed group setup suggests redirected/standard Downloads/client-name; overrides and existing mappings retained. Operational root/program location unchanged. No native compilation on installed Browse. Schema 4 requires matching pre-v4 data for rollback to 1.2. Native helper uses .NET Framework, has its own manifest hash and is unsigned application code; Microsoft signature belongs to the compiler, not to the helper. Actual visible Browse/new-layout and clean second-PC UAT remain unexecuted. Final lifecycle outcome is in current state/verification.

## Latest security-maintenance candidate 1.3.1

Use dist/ClientInvoiceInbox-Setup-1.3.1-x64.exe (29,985,195 bytes), SHA-256 3c5f03693e2c247855dd96b86fcd18ac9f1b3c0a5f0e545bbed8c9a6f79f54a6. Includes security fixes in ADR-011; 1.3.0 remains unchanged. Final 5,273 audited/installed hashes and isolated install/bundled startup/reinstall/uninstall retention pass; expected Node/ISCC/csc publishers verified. No source sessions/private invoices distributed. Report testing/SECURITY_TEST_REPORT_2026-10-30.md records actual tests and residual risks. App/helper remain unsigned test code; clean second-PC and operator UAT still pending.

## 31 October 1.4 installation authority

Supersedes earlier per-user-only/console defaults for new installs: default Program Files with administrator approval and explicit per-user option, preserving old scope/location on upgrade. Normal shortcut points to native quiet InboxLauncher.exe, not CMD; no default Demo shortcut. Source/diagnostic CMDs remain. Settings/auth/cache/logs remain user-private outside program files. Use Stop inbox; do not force-close or uninstall a running collector. WMI checks exact target runtime across users; unavailable query fails closed. Existing per-user to all-user switch requires backup, uninstall, reinstall, then normal-user start. Installer /CURRENTUSER remains for isolated non-elevated QA. Current-PC QA may use VerificationBuild (separate registry/shortcut identity, same payload and setup logic) to preserve operator shortcuts. Administrator/all-user UAC and second-PC real QR remain manual. Read /team-guide for coordinator installer/checksum/register/rollback steps.

## Current team candidate 1.4.0

29933208 bytes; SHA-256 42cf408dd45647ecabc3b61ad461036628d49be781265b21d6af25096609c03a. Clean 5,277-file payload/current 31 source/default assets verified; actual quiet launcher and final-payload isolated QA identity lifecycle pass. Existing operator shortcuts retained. Default-identity EXE compiled; administrator Program Files and independent-PC QR acceptance pending. See [team verification](testing/TEAM_UPDATE_VERIFICATION_2026-10-31.md).

1.5 packaging adds one public calendar script, service/startup modules and one bundled native WindowsStartupEntry.exe; named allowlist only. Existing verified Node/dependencies/helper retained; compile launcher/startup helper with publisher-verified Microsoft compiler. Interactive Finish starts normal app by default under original user; silent QA never starts it automatically. User-only Run registration occurs only in default-root installed normal operation, never isolated/demo tests. Native background duplicate verification and Unicode disposable registry fixture precede isolated same-payload install/reinstall/uninstall. Actual sign-in and non-admin/all-user credential-scope acceptance remain operator tests.

## Current office continuity candidate1.5.0

29943818 bytes; SHA-256 5394459c1830ad40c28c2ebc96784bdc259d4d2e837a9238feb15761ece0fa58. Clean5,282-file payload/installed hashes and35 current source/default assets verified; isolated same-payload QA-identity lifecycle and quiet duplicate/stop pass. Runtime24.22.2 and production dependencies unchanged; launcher/startup helper unsigned compiled code. Source/default custom/demo tests never register operator startup. See [current report](testing/OFFICE_CONTINUITY_VERIFICATION_2026-10-31.md). Actual sign-in/UAC/media/independent-PC gates remain. Schema5 requires matching pre-v5 backup for downgrade to1.4.


## Current installed-feedback candidate1.6.0

Public name Whatsapp downloader; artifact dist/WhatsappDownloader-Setup-1.6.0-x64.exe,29,941,430 bytes, SHA-256 ced5d5578399da0c8d52ac3e1782e21da1244b309c919327bf6d3fe8d6e1107e.5,285 payload/installed hashes and38 source/default/instruction assets match.169 native checks, hidden UI/security and isolated consent-yes/no lifecycle pass. New default C:\Program Files\Whatsapp downloader; private data remains ClientInvoiceInbox. Changing existing folder/scope requires stopped backup/uninstall/reinstall. Setup background permission is explicitly unchecked, versioned and applied in original-user context during interactive setup; silent deployment needs a later normal-user launch. Runtime metadata absence fails closed. Prior default-on startup paragraphs are historical. No browser/dashboard required after permitted Windows sign-in launch. Program Files UAC, real sign-in, QR recovery and independent-PC remain acceptance. Manual team updates only. [Report/test list](testing/INSTALLED_APP_VERIFICATION_2026-10-31.md).


## Current1.6.1 regular installer

Use dist/WhatsappDownloader-Setup-1.6.1-x64.exe (29,945,645 bytes), SHA-2569b583622d5b1512008c8cf4ef1c66879b50a061ededb91b4729532ff431c8c01. Normal launch requests admin directly/default Program Files; /CURRENTUSER fallback explicit. QA means Quality Assurance and test binaries now live outside dist.169 native, full hidden UI/security,5,285 installed hashes,38 current assets, no-record fresh install/same-folder upgrade/genuine moved-folder and active-runtime blocks/consent/uninstall retention pass. [Verification](testing/SETUP_LOCATION_VERIFICATION_2026-10-31.md). Actual UAC/original-user and existing real/independent-PC gates remain.


## Current maintenance candidate1.6.2 —1 November2026

Regular dist/WhatsappDownloader-Setup-1.6.2-x64.exe,29,945,943 bytes, SHA-2560c158cd728f23d33207e02c612366a7f869d0265b8bdcfe3e750794fbe5155ab. Clean5,286 files/installed hashes and39 current source/default/instruction assets match.169 native checks, full hidden UI/security, quiet normal launcher and final isolated QA lifecycle/data retention pass. Existing1.6.1 retained. Operator/clean-PC/UAC acceptance remains separate. [File review/test report](testing/CODE_CLEANUP_2026-11-01.md).

## Current security candidate 1.6.3 — 1 November 2026

Regular dist/WhatsappDownloader-Setup-1.6.3-x64.exe, 29,944,756 bytes, SHA-256 7c74539c2777f08fe1687d339ddea6f160f7d1a9213171d6ff4030d06f3f5ec0. Adds the Start Menu/Startup destination block and Mark-of-the-Web marker on new attachments. Clean 5,286-file payload; same-payload isolated QA lifecycle passed on this computer. Unsigned; DIST-005 and live gates remain. See [current state](06_CURRENT_STATE.md).


## Current1.6.4 connection-recovery candidate —2 November2026

Use dist/WhatsappDownloader-Setup-1.6.4-x64.exe,29,945,451 bytes; SHA-256c33620cb991e1920f3d5f2ce42a08075d70578b4e311da57992d16946f5c553b.173 native/full hidden UI-security,5,286 installed hashes/39 current assets, quiet normal launcher and final QA-only lifecycle pass. Current operator actual connection/PDF-photo/duplicate/flat destination/ZoneId3 and background saved-login restart verified after explicit Chrome selection. Installed operator still1.6.3; no automatic reinstall. Global browser default unchanged; root Edge trigger host-specific/unconfirmed. [Report](testing/CONNECTION_RECOVERY_2026-11-02.md). Latest-only dist retained; independent-PC/UAC/sign-in gates remain.
