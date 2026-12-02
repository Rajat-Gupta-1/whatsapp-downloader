# Whatsapp downloader: development instructions

## Purpose and authority

This is a local Windows attachment collector for one operator's selected WhatsApp groups. Client separation is the highest-priority integrity requirement. The approved scope is recorded in `docs/00_PROJECT_BRIEF.md`; product requirements belong in `docs/01_PRD.md`, architecture in `docs/02_TRD.md`, execution in `TASKS.md`, and temporary status in `docs/06_CURRENT_STATE.md`.

## Required workflow

1. Read this file, current state and the relevant task before working. Inspect existing source before edits.
2. Read the task's PRD/TRD and workflow references; complete dependencies first. Keep one primary task active unless work is independent.
3. Preserve existing code, operator data and behavior except changes explicitly covered by the approved scope. Recovery and retained monitoring periods are approved extensions.
4. Prepare a source snapshot before risky changes. Back up existing SQLite databases consistently before schema migration; never copy an open WAL database as a standalone main file.
5. Implement the smallest understandable change. Run meaningful relevant checks, inspect results and record evidence and limitations.
6. Update TASKS and current state after milestones. Check documentation links and requirement/test traceability before handover.

## Coding and file organization

- Use Node.js ES modules, descriptive domain names and small components. Keep SQL and migrations in storage, WhatsApp-specific behavior in the adapter, recovery policy in services, HTTP handling in server and browser interactions in public.
- Keep configurable limits in configuration, validate at startup, and default new optional settings so existing config files remain usable.
- Reuse the existing stack; evaluate maintenance, compatibility and security before adding dependencies. Do not add a framework solely for consistency with another project.
- Name functions for their responsibility; comment business constraints and recovery boundaries. Avoid duplicated policy checks with divergent meaning.
- Use native Node tests. Fixtures must use isolated temporary directories, never `.local`, `.demo`, real client folders or the operator's WhatsApp session.
- Windows packaging uses `installer/` and `scripts/packaging/`. Build only allowlisted program files plus clean defaults and locked production dependencies; never recursively package the working checkout or copy a linked session. Keep `.build/` and `dist/` ignored. Installed operational data belongs outside the program folder and survives upgrades/uninstall; source-checkout paths remain backward compatible.

## Architectural constraints and security

- Route using the exact full WhatsApp group ID. User-selected destinations may change explicitly; retain historical folder ownership and per-download destination snapshots. Never move old files automatically or share/overlap folders across groups. Never route by group title, client label, filename or inferred invoice content.
- Deduplicate by exact bytes within one group only. Never deduplicate across groups, overwrite different content, or merge group folders.
- Normal monitoring eligibility follows persisted enabled periods. Explicit durable date-range imports are the only approved exception for pre-monitoring/paused historical message dates. A stop/disconnect is not a pause. Accepted files keep their destination and survive pause/resume; do not discard them.
- Scan only selected groups. Bound history requests; retain checkpoints when scans fail or do not reach the requested boundary. Queue before checkpoint advancement. Do not call a scan a guarantee of complete WhatsApp history.
- Bind HTTP to loopback; retain host/origin/token checks and CSP. Render external names using text APIs. Do not expose sessions or arbitrary files via HTTP.
- Do not log message bodies, attachment bytes, QR credentials or session secrets. Do not send messages, upload invoices, or execute attachments.
- Never bypass Windows/browser security restrictions to make integration tests pass. Linking and live attachment verification require the account operator's participation.
- Do not delete, move or inspect real attachments/session data unnecessarily. Keep operational data out of Git and documentation examples.

## Testing and completion

Required after relevant changes: `node --test`, configuration/backward-compatibility checks, migration/backup tests, and recovery edge-case tests. For adapter/UI changes, run the applicable fixture/browser checks and identify machine-specific blockers. Recheck production dependencies after dependency changes. No test result substitutes for real WhatsApp UAT.

Every critical requirement needs an identified verification method. A task may be COMPLETED only when its own acceptance criteria pass; live integration and release remain separate tasks. Never mark a planned feature implemented, simulated behavior live-verified, or a release production-ready without evidence.

For installer changes, verify payload privacy/link checks, runtime/tool hashes and publishers, configuration compatibility and isolated install/upgrade/uninstall. Automated installed-app checks use temporary demo data only. A current-machine installer pass does not certify a clean second computer or independent account linking; unsigned candidates are not signed public releases.

## Documentation and prohibited changes

Keep permanent rules here, architecture rationale in ADRs, source requirements in PRD/TRD and changing status in current state. Avoid copying entire requirements across documents. Flag conflicts before consequential edits; request clarification only when the approved scope does not resolve them.

Do not replace the stack, broaden to remote/multi-user access, reconstruct unknown historical monitoring periods, automatically import pre-monitoring history, silently change folder mappings, or relax isolation checks. The 29 October explicit folder/date-import extension is approved; it does not authorize moving existing files or reassigning another group's historical folders. Branding, volumes, backup location and schedule are unconfirmed unless later recorded by the user.

Confirmed link termination: retain group/download/ownership history and accepted queue entries; group unlink closes monitoring and cancels active scans. Account unlink is an explicit confirmed action only, with remote logout and validated scoped LocalAuth cleanup. Automated tests must never unlink the operator account.

Latest layout authority: new normal acceptance stores empty relativeFolder (root files); new requested imports store selected-range child name; null is legacy accepted layout and must retain month publication. Never relocate prior records/files. Installed suggested Downloads/client directories may be created only by explicit validated default Save; current/past ownership remains exclusive. Native picker is prepared/cached/bundled, not compiled on every click; actual native UI is operator UAT. Activity belongs on /activity.

31 October approved extension: new installations default Program Files with administrative setup and explicit per-user fallback; preserve existing scope/data. Ordinary-user quiet native launcher, confirmed graceful Stop, private WhatsApp web cache, original logo and coordinator-managed manual updates. History requests/retries/scans now limited to 91 inclusive calendar days under the subsequent explicit user change; retain accepted/completed work. No unattended updater or hosting has been authorized.

Latest 31 October authority: 91 inclusive days from any start date supersedes calendar-month limits. Per-user silent Windows sign-in startup is authorized, with opt-out and saved-login reconnect/network retries; no before-logon service. Automatic delayed retries apply only to newly classified lookup/media availability failures, remain bounded/durable, yield to live work, respect pause/unlink and never relax identity/size/path/byte checks. Schema 5 requires a consistent pre-v5 snapshot. Tests must never register the operator's real Windows Run entry: use mocks or the restricted disposable registry fixture outside Run.

1.6 authority: public name Whatsapp downloader; keep the existing AppId, ClientInvoiceInbox data root, database and ownership history. New normal setup defaults to Program Files, asks explicit unchecked background permission and applies its versioned choice as the original user before collecting. Changing program folder/scope requires stopped uninstall/reinstall, preserving data. Stop cancels Puppeteer launch and exits only after workers/store close. Scoped orphan recovery may close only an exact app-private .local/.demo session/session root browser whose parent has exited; no generic browser kills or login-file deletion, never take over a live parent's profile. Both group selectors share one searchable component. Calendar manual entry removed; fit ordinary desktop/mobile windows without scrolling, keep accessible fallback on unusually small screens.


1.6.1 installer refinement: normal setup requests administrator rights directly; per-user fallback is explicit coordinator /CURRENTUSER only. Keep QA verification installers outside dist. Compare prior program locations only after confirming and validating the uninstall record; preserve genuine folder/scope/active-runtime safety checks.


1.6.4 parent ownership uses process identity and chronology, not PID existence alone: a process created after the private browser is a reused PID, not its parent. Preserve fail-closed behavior when metadata is inaccessible and recheck exact browser creation identity/profile while holding its process handle.


1.6.5 staff connection authority: Automatic prefers installed Chrome then Edge; respect explicit configured paths. Browser changes via HTTP accept only validated installed-browser IDs, persist only browserExecutable atomically, and are refused during live/syncing/QR/active attempts. Never solve launch errors by deleting login or bypassing browser/Windows security. Packaged CMDs use the native duplicate-aware launcher; source development entry points remain compatible.

Standalone pilot authority. The operator approved a separate Baileys receive adapter, WebView2 desktop window, automatic catch-up corrections, silent sign-in startup and a pilot installer. Preserve the separate pilot identity, WhatsappDownloaderPilot data root and exclusive pilot download tree. Every indexed delivery, including syncing and late history batches, must pass normal persisted monitoring eligibility before automatic download. Explicit range imports remain the exception for earlier or paused message dates. Startup fixture arguments and environment values may select only the restricted disposable registry subtree outside Windows Run. Actual sign-in and staff-PC acceptance remain operator tests.

Desktop office rollout supersedes pilot branding and the exclusive pilot download tree. Use Whatsapp downloader Desktop to distinguish it from the browser edition. Keep the existing desktop AppId, runtime identity, data root, startup registration and previously accepted paths for in-place upgrades. New groups may select any valid existing client destination or explicitly save the suggested Windows Downloads/client folder. Continue to reject linked, protected, shared and overlapping destinations within the edition. Package clean defaults only.

Approved per-group sender blocking. Normalize full international numbers and persist rules per exact group ID. Enforce the current list for unsaved live, recovered, imported and retried files before retrieval and publication. Resolve opaque LIDs through authenticated mappings or supplied alternate phone JIDs. Never infer a phone number from LID digits or a contact name. Hold unverified identities for review when rules exist, preserve saved files and keep blocked attempts out of automatic media retries. Schema 6 requires a consistent pre-migration snapshot.

Office diagnostics are authorized at \\plusone-server\DCSWRepository\Whatsapp downloader logs. Share only allowlisted structured diagnostic files, with local fallback, size rotation and bounded background transfer. Keep client labels, phone numbers, document names/paths/bytes, messages, QR data and credentials out of the logs. Do not redirect raw console or library logs into the share. Fixtures must use temporary destinations or mocked copy processes. An explicit connectivity probe may write only a labelled harmless probe event to the authorized share.

Readable filenames are approved. New attachments retain a safe original basename with a five-character alphanumeric suffix before the extension. Persist the relative filename before publication and reuse it on retries. Preserve existing filenames and recover old deterministic crash publications. Filename changes never replace group-local byte deduplication or no-overwrite checks.
