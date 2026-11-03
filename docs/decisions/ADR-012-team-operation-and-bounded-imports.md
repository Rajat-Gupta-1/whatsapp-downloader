# ADR-012: team operation, installation and bounded imports

Accepted for implementation 31 October 2026 by direct user requests. Supplements ADR-007/010/011; schema stays 4 and dependencies unchanged.

New installations default to Program Files using administrator-approved all-user setup with an explicit per-user fallback. Existing scope/location is retained for upgrades; changing scope is a stopped backup/uninstall/reinstall procedure. Runtime is always an ordinary user process, with settings/auth/cache/logs under that user's data root. WhatsApp's default working-directory cache would be unsuitable in Program Files, so set it explicitly under stateFolder/web-cache. Installer checks the current user's locks and target runtime executable across processes; failed process-query checks block updates rather than force terminating work.

Use a small existing-framework .NET WinExe launcher to hide the console without a service, autostart, execution-policy override or deprecated script-host dependency. It waits for the child, captures bounded logs, and presents startup failures. Diagnostic CMD files remain. A token/Origin/Host-protected confirmed Stop action calls existing graceful shutdown and never unlinks the account. Launcher verification uses explicit temporary data and --no-open.

The supplied screenshot is Demo. Demo cannot issue a real QR. Remove the default Demo shortcut to reduce confusion; keep deliberate demo access and explicit guidance. Actual second-PC error diagnosis awaits its operator's connection message. Expand ordinary Edge/Chrome discovery paths without altering security settings.

Team updates are manual coordinator-controlled versioned installers/checksums plus an on-device version/help page and pilot/register/backup/rollback instructions. Hosting, trusted signing identity and unattended-update authority were not supplied. An unsigned self-updater would add unnecessary execution risk. No remote version check, telemetry or silent update installation is added.

Three calendar months means inclusive end before the clamped three-month anniversary: 1 January–31 March; 31 January–29 April. New requests and retries reject larger scopes, and retained oversized scans fail with instructions to split them; accepted/completed data remains intact. Calendar/leap/month-end boundary fixtures verify the rule; WhatsApp history remains best effort.

Original invoice/inbox/checkmark logo is repository-native SVG with a locally generated PNG-in-ICO. No downloaded artwork or dependency is required. All-user UAC, independent-PC linking and real background/live acceptance remain separate release gates.
