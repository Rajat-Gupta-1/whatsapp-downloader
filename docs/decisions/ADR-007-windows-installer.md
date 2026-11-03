# ADR-007: per-user Windows installer with separate operational data

Status: authorized by the user's 29 October installer request; unsigned candidate compiled and current-computer lifecycle verified. Clean second-PC acceptance remains pending.

Decision: Inno Setup `.iss` produces a Windows 10/11 x64 `.exe` test candidate. Bundle official Node 24.22.2 x64 plus the existing locked production dependency versions. Installed Edge/Chrome remains a prerequisite; do not download a browser or run dependency installation on target computers. An unsigned test build is not a signed public release.

Program files default to `%LOCALAPPDATA%\Programs\Client Invoice Inbox`. Launchers pass `--data-root "%LOCALAPPDATA%\ClientInvoiceInbox"`; settings/state/session/files live there, with the existing `.local`/`.demo` separation. Copy clean defaults exclusively on first run. Source checkouts keep their existing defaults. Never automatically copy this developer's configuration/session/invoices or migrate another installation's state.

Install per user without elevation or startup/service registration. Add Start-menu shortcuts and an optional desktop shortcut. Setup does not launch the app silently. Upgrade/uninstall require the operator to close the installed inbox; neither force-closes it nor deletes operational data. Uninstall removes registered program files/shortcuts only. Reinstallation reuses retained settings. The operator must revoke an old computer's WhatsApp link separately when retiring it.

Build a fresh staging tree from src/public/clean defaults/package metadata. Install production dependencies with the frozen lock and copy-based hoisted layout; strip package-manager machine-path metadata. Reject symbolic links, unexpected top-level files and operational/profile artifacts; allow a vendor protocol module literally named session without allowing actual browser profiles. Include runtime/dependency licenses, file hashes and final installer checksum. Download tools/runtime only from official sources, verify hashes and Authenticode publishers.

No automatic updates, multi-user server, cross-PC data synchronization, application code signing or new branding is implied. Separate-PC linking and clean Windows acceptance remain release checks. See [distribution plan](../12_WINDOWS_DISTRIBUTION.md).
