# Technical requirements and architecture

Version 1.1.0, 29 October 2026; original recovery design approved 28 October. Product authority: [PRD](01_PRD.md). Existing components are retained. Schema, scan behavior and limits below are the selected implementation design within the approved scope. Selected live compatibility checks passed; remaining acceptance gaps are recorded in current state.

## 1. Technical overview

One Node process serves a local control panel, owns the SQLite connection, receives WhatsApp events and runs serial download and history workers. No external backend or database server is required.

## 2. System architecture

```mermaid
flowchart LR
  Operator --> UI[Local browser control panel]
  UI --> HTTP[Loopback HTTP API]
  HTTP --> Store[SQLite store and migrations]
  HTTP --> Imports[Explicit date-range imports]
  Imports --> Store
  Imports --> Adapter
  Imports --> Download
  HTTP --> Recovery[History recovery service]
  Adapter[WhatsApp Web adapter] --> Download[Attachment downloader]
  Recovery --> Adapter
  Recovery --> Download
  Download --> Store
  Download --> Files[Unique group and month folders]
  Recovery --> Store
```

## 3. Technology stack

Retain Node >=22.13 ES modules, native HTTP and node:sqlite, plain HTML/CSS/JS, whatsapp-web.js 1.34.7, installed Edge/Chrome, qrcode and mime-types. Existing Puppeteer 25.16 override is retained; verify compatibility rather than upgrading incidentally. See ADR-001/002.

## 4. Frontend architecture

`public/app.js` requests state every two seconds; server remains active if its tab is closed. Render external values with textContent and stable section signatures. Add per-group recovery detail and one manual recovery action without replacing the interface.

## 5. Backend architecture

`src/main.js` wires configuration, store, source, downloader, recovery and HTTP lifecycle. Normal download eligibility lives in persisted periods; explicit imports require a separately persisted exact group/date scope; the downloader handles media/storage; recovery handles scan orchestration. HTTP must not implement duplicate or timestamp policy itself.

## 6. Database architecture

SQLite WAL and foreign keys. Use prepared statements. `PRAGMA user_version` controls migration; unsupported future versions fail explicitly. Changes to groups and their periods are transactional.

## 7. Database schema and relationships

Existing `groups(groupId PK, groupName, clientName, folderName UNIQUE NOCASE, enabled, enabledAt)` and `downloads(messageId PK, groupId FK, sentAt, receivedAt, originalName, status, attempts, contentHash, filePath, bytes, error, updatedAt)` remain intact.

Add `monitoring_periods(periodId PK, groupId FK, startedAt seconds, endedAt nullable seconds)` and a unique partial index permitting at most one open period per group. Add `recovery_state(groupId PK/FK, status, checkedThrough nullable seconds, lastAttemptAt milliseconds, lastCheckedAt nullable milliseconds, detail)`. Status and attempt changes must not erase the previous successful checkpoint on error.

An existing accepted download row is durable evidence of eligibility; do not retroactively discard it because the latest group enable time changed. New ordinary rows require a timestamp in a known enabled period; explicit imports instead require a matching persisted scanning job scope. Migration cannot reconstruct earlier pauses: seed only the currently known open period of enabled groups; preserve all existing downloads and document the history limitation.

Schema 2 adds nullable destinationPath to groups/downloads (legacy paths remain derivable until remap); folder_assignments(folderKey PK, folderPath, groupId FK); history_imports(importId PK, groupId FK, startDate, endDate, timeZone, since, before, messageLimit, destinationPath, status, detail, createdAt, updatedAt); history_import_messages(importId FK, messageId FK, composite PK). Imports have an index by status. Old and current folder roots retain the same owner, and new accepted rows pin their root before download. See ADR-008.

Current schema5 additionally adds media_retry_schedule(messageId PK/FK,cycles,nextAttemptAt) and due index; schema3 linked flags and schema4 relativeFolder remain. See §33/ADR-013 for transactional retry behavior and pre-v5 backup.

## 8. API architecture

Retain `GET /api/state` and POST connect, groups/refresh, groups/save, downloads/retry, folder/open and demo/send. Add `POST /api/recovery/run` returning 202 while connected. Extend state with persisted per-group recovery results and an overall running flag. Existing paths remain; new group saves now require folderPath while existing mappings may omit it. Add folders/choose and history/import/retry/cancel; see the contract for exact payloads. See [API contract](api/contract.md).

## 9. Authentication and authorization

Local per-run token in the served HTML, exact loopback host/origin checks and no-store headers. This protects browser requests; it is not a multi-user authentication system. The Windows account is the host trust boundary.

## 10. Role-based access control

Not applicable to the approved single-operator scope. Do not expose the listener to a network to imitate shared access.

## 11. File storage architecture

Full group ID selects an explicitly owned destination. Schema 2 retains current/historical assignments and per-download path snapshots; explicit remaps leave old files and accepted work in place. Equal/nested other-group roots, protected paths and links are rejected. Content hashes remain group-local, including copies saved in the group's older roots. Deterministic names, containment checks, fsync and same-directory hard-link publication protect integrity. See [ADR-008](decisions/ADR-008-selected-folders-and-range-imports.md).

## 12. Third-party integrations and scan contract

The adapter exposes `fetchHistory(groupId, { since, through, limit })` returning `{ messages, boundaryReached, detail }`. It uses the public chat fetchMessages method, progressively enlarging a finite recent-message window. It does not patch browser stores or request unlimited history. Identity-check the resolved chat and all returned messages.

Group discovery reads only ID/title descriptors from the existing page collection, avoiding the 1.34.7 all-chat serializer failure. A selected exact-ID descriptor constructs the library GroupChat wrapper for public bounded fetchMessages. Detached Node message wrappers accept either `_serialized` or `$1` with conflict rejection; browser models/prototypes and vendor files are not modified. See [ADR-005](decisions/ADR-005-whatsapp-identity-compatibility.md).

For the specific minified media-type failure, retain the normal download first, then use the exact message's declared MIME type with WhatsApp's existing download manager. Revalidate message/group identity before that fallback. Normal errors retain existing retry behavior; unavailable/404 media stays unavailable. See [ADR-006](decisions/ADR-006-declared-media-type-fallback.md).

Use `oldest timestamp < since` as conservative evidence that the exposed window crosses the requested lower boundary. Fewer returned messages, empty history, a cap or no progress alone do not establish complete history. See ADR-003. Source: [library Chat API](https://docs.wwebjs.dev/Chat.html), verified against installed `src/structures/Chat.js` on 28 October 2026.

## 13. Error handling

Persist scan failure/incompleteness by group and continue other groups. Retain checkpoint on partial enqueue failure. Live/file failures stay in the download log. A paused group leaves accepted downloads pending. Browser launch errors are actionable and do not change Windows protections. Smoke-test temporary profile cleanup must tolerate short-lived browser file locks and report cleanup problems separately.

The retained Puppeteer 25 override has a `connected` property instead of the library's legacy `isConnected()` check. The adapter explicitly closes the browser before calling library cleanup on stop/reconnect. Verify this compatibility boundary with the shutdown test and isolated QR smoke check.

## 14. Logging and monitoring

Operational records are in SQLite; console output contains connection/error summaries only. No invoice contents, QR payloads or session secrets. Latest 100 download rows and every configured group's latest scan outcome appear in the UI. A scan's checked status does not mean all attachments downloaded successfully.

## 15. Security architecture

Apply PRD-SEC-001–006 and [security plan](10_SECURITY_PLAN.md). Cap history memory by message count and media writes by decoded size; current library still buffers media before this size check. Use text DOM APIs and retain CSP.

## 16. Configuration management

Retain current config keys and defaults. Add optional `recoveryIntervalSeconds` default 300 (range 30–86400) and `maximumRecoveryMessages` default 2000 (range 100–20000). Defaults are engineering choices, not guaranteed capacity. Old config files must load without adding these keys. Stop the application before editing settings.

## 17. Environment variables

Existing `WHATSAPP_BROWSER_PATH` may select an installed browser if no explicit configured executable is supplied. No tokens or passwords belong in config or environment templates. No cloud secrets are required.

## 18. Performance and scalability

Recovery scans groups serially; live downloads use their own serial queue. Yield between group scans. Limit window growth to the configured cap. Avoid repeatedly loading all pending records just to select the next active group's download. Measure the PRD local-state target separately from network behavior.

## 19. Backup and recovery

Before migrating a nonempty legacy database, use SQLite `VACUUM INTO` to create a consistent uniquely named snapshot beside the state file, then verify `integrity_check`. Apply schema changes in a transaction, retain user_version and preserve snapshot on failure. Migration tests must inspect both restored legacy rows and the new database. File/system backups are a stopped-app operator procedure; see deployment plan.

## 20. Deployment architecture

Existing Windows launchers, local Node installation or bundled runtime, and already installed browser. No hosting, Windows service or scheduled task is introduced. Source snapshot before implementation excludes session/attachments. See [deployment plan](09_DEPLOYMENT_PLAN.md).

Approved installer extension: Inno Setup x64 test candidate (new all-user Program Files default and explicit per-user fallback under §32) bundles official Node and locked dependencies, with application files separate from a launcher-selected writable data root. `--data-root` controls operational config/state/files; omitted option preserves source paths. Defaults copy exclusively on first installed run. Upgrades/uninstall retain operational data. Build and verification details: [ADR-007](decisions/ADR-007-windows-installer.md), [distribution plan](12_WINDOWS_DISTRIBUTION.md), WF-007, TASK-015/016. No program bootstrap downloads or execution-policy overrides on targets.

## 21. CI/CD strategy

No Git repository/remote CI is configured. Local scripted checks are the initial gate. Do not claim a hosted pipeline exists. Add CI only after a repository and hosting policy are selected; never use real sessions in CI.

## 22. Testing strategy

Native tests cover interval boundaries, crash/retry, identity isolation, legacy backup/migration, incomplete scans, interrupted enqueues, duplicate overlap and API security. Adapter tests use a fake chat with the same method contract; actual account tests remain separate release evidence. UI checks cover 390/1440 layouts, accessible status and preservation of form input.

## 23. Migration strategy

Schema version 0 is the legacy prototype; version 1 added periods/recovery; version 2 adds destination/ownership snapshots and explicit history jobs. Both old versions migrate atomically after verified before-v2 snapshots. Source snapshot precedes edits; automated database snapshot precedes runtime migration. Migration tests use isolated copies; the authorized source app upgrade is separately recorded, not fixture testing. Existing paused-group intervals are unknown and must not be reconstructed from guesses.

## 24. Technical dependencies

Node, browser, filesystem hard links and WhatsApp/network availability are required. The unofficial library's API is a maintenance boundary. No dependency additions are required for recovery.

## 25. Infrastructure requirements

One trusted Windows user, writable private local state/download roots, space for attachments plus backup, and sufficient browser/attachment memory. Exact resource sizing awaits real volumes. Operator opens the local URL; outside devices cannot connect.

## 26. Technical risks

Browser launch/linking now passes on this machine after the operator restart. Upstream identity-field changes required the adapter compatibility boundary in ADR-005; later page changes remain a maintenance risk. WhatsApp may expose truncated history. Lost legacy pause dates are unrecoverable. Local UI is not a defense against a malicious process running as the same Windows user.

## 27. Architecture decisions

ADR-008 supersedes blanket folder immutability/automatic-only eligibility for explicitly requested remaps/date imports. Schema 2 adds groups/downloads destinationPath, folder_assignments, history_imports and history_import_messages. Verified before-v2 snapshot and one transaction protect legacy/v1 state. HistoricalImports owns durable range jobs; import-date-range resolves local calendar boundaries; group-folders owns folder validation; normal recovery checkpoints stay separate. The real adapter serializes manual/automatic history reads. Configuration adds optional maximumHistoryImportMessages default 10000 (100–20000); old config files retain defaults. New API/UI routes and tests are in the group/history update plan.

ADR-001 retains stack/local deployment; ADR-002 defines identity, intervals and transactional migration; ADR-003 defines conservative bounded recovery/checkpoints; ADR-004 records local access/session boundaries; ADR-005 defines read-only group discovery and detached message-ID compatibility; ADR-006 defines the narrow declared-type download fallback. Proposed deviations require impact review across PRD, workflows, tasks and tests.

## 28. Definition of Done

A code task meets its listed fixture/review criteria with evidence, documents are synchronized, and relevant tests pass. Live UAT and target-machine operation are separate mandatory release tasks. Readiness may remain NOT READY while safe independent implementation proceeds within approved scope.

## 29. Interaction and unlink extension

ADR-009 defines the custom searchable popup, modern IFileDialog helper and confirmed unlink endpoints. Schema 3 adds groups.linked; verified before-v3 migration preserves state. Active lists omit unlinked groups; ownership validation includes them. Group removal transaction closes periods/cancels active imports and retains accepted work. Account unlink suppresses reconnect and removes only the verified expected auth profile after remote logout. folders/choose is serialized and the browser allows 310 seconds. No dependency additions. See API contract and ADR-009.

## 30. Flat live output, range layouts, native helper and activity page

ADR-010 supersedes earlier month defaults and picker ownership. Schema 4 adds nullable relativeFolder to downloads/import jobs; empty=new flat live, selected-range name=new explicit import, null=retained legacy month layout. /activity and activity.js are allowlisted assets with existing access/CSP; overview requests state?view=overview to omit rows. Prepared native picker is compiled once/cached for source, bundled under runtime for installation, with no per-click PowerShell or transparent topmost window. Installed suggestedClientFolderRoot reads redirected Downloads without modifying registry; validated useSuggestedFolder explicitly creates a client leaf on Save. Existing configs/mappings remain. Packaging allowlist includes only the added activity assets and named native executable. Native helper uses Windows .NET Framework; no npm dependencies added.

## 31. Security maintenance

ADR-011 defines strict POST/media validation, read-only duplicate original lookup, source sessionVersion publication/history guards, retry-budget retention and the test/report evidence model. Schema remains 4. Loopback/token is a cross-origin browser defense on a trusted host, not per-Windows-user authentication or resistance to same-user malware. Known oversize metadata is rejected before media download; buffering remains upstream.

## 32. Team candidate 1.4

User-approved 31 October extension; ADR-012. Native .NET WinExe launcher starts bundled Node hidden as ordinary Windows user, redirects bounded local startup logs and reports failure. Existing diagnostic CMDs remain. Confirmed token/Host/Origin-protected POST /api/app/stop invokes main graceful shutdown; no unlink. Installed default {autopf}, admin with per-user dialog override; existing scope retained. Setup checks current locks and WMI executable identity for the target runtime before upgrade/uninstall, fails closed if WMI unavailable. All-user changes/UAC remain acceptance. WhatsApp local webVersionCache explicitly under stateFolder/web-cache; additional browser discovery locations, bounded Puppeteer transport/launch timeouts. Logo SVG and PNG-in-ICO generated locally; no dependencies. /team-guide and /logo.svg are explicit allowlisted static assets; state exposes applicationVersion/canStop only. Coordinator-managed manual updates with checksums and per-PC register, no update server/telemetry/download execution. Three-month validation applies to new requests, retries and scans of retained oversized jobs; accepted records/files and completed jobs unchanged. Inclusive end precedes clamped start+3-calendar-month anniversary. Existing schema 4 remains.

## 33. Automatic office continuity and 91-day calendar

Latest explicit user changes supersede the earlier calendar-month cap and no-autostart scope in §32/ADR-012. ADR-013 is current authority. import-date-range uses start+90 calendar days and retains configured timezone/DST conversion. Custom plain-JS dialog under /date-range-calendar.js; no new npm dependency. State includes historyMaximumDays and windowsStartup capability/intent/registration detail; confirmed user action changes startup through POST /api/app/startup with strict boolean. Download activity accepts only known status filters and binds SQL parameters.

WindowsStartup persists per-operator intent/last owned command under stateFolder. First installed normal run at the default user data root registers HKCU Run via a bundled .NET registry helper; Unicode command transport is UTF-8/base64, not localized reg.exe output. Source/demo/custom-data fixtures unavailable. Foreign existing commands are not replaced/deleted; only remembered/current owned commands may change. Background native launcher suppresses console/browser/failure pop-ups, mutex coalesces duplicate launchers; user-launched existing instance opens its panel. Uninstall removes only exact matching current-user entry; other Windows profiles require their own cleanup. Windows sign-in, not pre-logon boot, is the trigger and Windows may delay/block startup.

AutomaticConnection polls at 30 seconds using saved credentials; errors/disconnection retry, QR/sync/ready do not. Manual Connect resumes; explicit Unlink suspends; Stop ends polling. Ready triggers downloader, normal recovery and manual jobs. Existing durable periods/checkpoints already support overnight recovery; automatic recovery remains capped and reports incomplete coverage, separate from 91-day explicit imports.

Schema 5 adds media_retry_schedule(messageId FK/PK, cycles >=0, nextAttemptAt) and due index. VACUUM INTO/integrity-checked pre-v5 snapshot then transaction preserves all v0–4 state/layout. Downloader classifies phase lookup/media only for delayed scheduling after quick attempts; identity, advertised size and publication validation failures do not schedule. Delays exponential, at most 6h, finite default 8 cycles; config defaults keep old configs usable. MediaRetries checks every 30s when ready/worker idle, queues max25 eligible rows transactionally and increments durable cycle once; nextPending prioritizes live/manual over deferred work. Success/permanent failure cancels next time; manual Retry resets cycle state. No reclassification of unknown old failures. Runtime retries do not change group destinations, layouts, periods or import boundaries.

## 34. Installed reliability and presentation1.6

ADR-014 supersedes first-run default startup consent and public naming. Public Whatsapp downloader, private AppId/data root/schema5 unchanged. Installer defaults admin Program Files/new name, does not reuse prior folder/privilege mode silently; requires uninstall/reinstall to change folder/scope, data retained. An unchecked background task records enabled/revision in generated config/startup-choice.json; a non-silent original-user configure-only launcher applies it without starting collector/auth/DB. First normal runtime also applies new revision before listening/collecting; operator toggles persist until next revision. Background launch denied exits without collecting. Silent QA skips applying operator registration; tests inspect choice metadata only.

Startup settings settle before HTTP becomes available. Main Stop cancels source/queues, closes store/connections and exits0 to avoid library or console handles holding the process open; bind failures exit1. Puppeteer25 launch AbortSignal prevents late untracked browsers. Failed initialization aborts/cleans owned client before retry; close waits bounded and identical client/browser closure coalesces. Own ChildProcess fallback only. AppBrowserRecovery native WMI helper validates exact private profile suffix, parsed --user-data-dir, root browser with no --type, dead parent and fresh identity/creation while holding process handle before closing. Unknown/live/ordinary profiles untouched; no profile deletion. Missing/restricted recovery fails safe with human-readable guidance.

Shared SearchableGroupPicker drives both selectors via text-only models and existing local select values; disabled paused groups cannot select. Main QR-help card removed, continuity moved above duplicate explanation and unresolved link retained. Calendar-only controls, SVG-centered arrows, compact responsive heights. No npm/schema changes. All new public assets/native files explicitly allowlisted. Actual live linking remains operator acceptance; one existing orphan was released but QR remains unconfirmed.


1.6.1 setup refinement: ordinary launch uses admin elevation without a privilege-mode chooser; explicit coordinator /CURRENTUSER is the fallback. Before location comparison, require an existing uninstall key and read/validate its InstallLocation in separate statements. Log absent-record versus confirmed prior folder; missing/empty recorded location has a distinct repair error. Genuine folder/scope and running-collector protection retained. QA artifacts live outside dist to prevent operator selection.


## 35. Behavior-preserving maintenance1.6.2

TASK-028/PRD-NFR-002: public/control-panel.js owns identical authenticated fetch/feedback/action-button plumbing for both pages; each page passes its own refresh and owns rendering state. It is explicitly allowlisted in HTTP and packaging. Node exact group-direction routing is centralized in message-identity; browser-evaluated callbacks remain self-contained. Storage field allowlists allocated once, redundant test-only pending-list query removed in favor of worker dequeue API. Obsolete/overridden CSS consolidated while preserving responsive precedence. Installer verifier requires QA identity/build outside dist; production test branch removed. No schema/dependency or product-policy change; all old data/migration/layout safeguards retained.


1.6.4 private browser recovery corrects parent PID reuse: a parent must exist and have creation time no later than the browser. Re-read browser identity and parent chronology while holding target handle before termination; access/metadata uncertainty never authorizes closing. Native parent self-check covers earlier/equal/newer timestamps. Operator-specific browserExecutable remains supported and survives upgrades; global browser defaults unchanged.


## 36. Staff browser selection and installed entry points1.6.5

ADR-015/PRD-FR-045: browser-discovery.js owns installed Chrome/Edge enumeration, explicit path/environment precedence and Chrome-first automatic selection. Existing findBrowser export remains compatible. connection-browser.js owns state/validated enum selection and atomic private config.json updates, preserving unknown settings and never accepting arbitrary executable paths via HTTP. /api/app/browser retains host/origin/token/JSON checks; source must be disconnected/error with no connectionTask, closed/unlinking false. Only then save the discovered executable path (empty for Automatic), update the shared configuration object and trigger ordinary reconnect. Active connections/QR/sync remain untouched. No profile deletion, account unlink, automatic security-policy workaround or schema/dependency change.

Overview exposes non-path browser IDs/labels and a selector; normal Connect respects a changed draft selection, Use browser & connect explicitly saves/retries. Code0 browser exits and Windows1260 blocks have separate actionable wording. Packaged CMDs delegate to the existing native mutex/launcher; source development CMD behavior is retained. Native duplicate-aware launcher remains the Start menu target. Both CMD entry points are tested in isolated data with actual CMD/native runtime, including a fresh normal default QR without custom path/environment override and duplicate PID preservation.

Important rollout distinction: previous1.6.4 fixed parent-PID recovery only; the working operator's explicit Chrome choice was local configuration and was not shipped to staff.1.6.5 changes portable default selection and offers explicit UI recovery. Target staff-PC QR remains operator acceptance, separate from same-machine fresh-profile tests.


## 37. Standalone desktop pilot

ADR-016 defines the separate source pilot. A WebView2 WinForms window renders the existing dashboard and the Node collector uses a receive-only Baileys adapter. The loopback API and downloader continue to enforce existing safeguards. The edition runs on port 3220 with its own data root and pilot-only download destinations. A bounded SQLite index holds exposed selected-group media descriptors for retry and partial history. A history result from this source never advances coverage. The production installer and dependency lock remain independent.


## 38. Automatic desktop delivery and installation

The operator-approved gap extension emits every validated selected attachment after its private index write, including syncing, append and history delivery. The shared downloader performs monitoring eligibility and durable acceptance. The direct source keeps incomplete history coverage. The native StandaloneLauncher owns the pilot sign-in command and opens a separate embedded window for interactive launch. WindowsStartup preserves setup revisions and opt-out using a pilot-specific registry value. Disposable fixture arguments are restricted outside Windows Run. The desktop build stages only allowlisted source, locked production packages, verified Node, WebView2 SDK files and native helpers. Separate installer identities protect pilot and browser data. Setup checks WebView2 availability and blocks active-runtime update/uninstall.

## 39. Desktop upgrade and compact range requests

Desktop setup looks up the edition's uninstall record in the selected registry scope and defaults to its installed location. Existing folder, scope, WebView2 and active-process checks still apply. For an in-place upgrade with existing startup consent, setup keeps the choice file and its revision, allowing each user's later dashboard choice to remain authoritative. Fresh setup still asks for consent. The local Update app entry opens the coordinator-managed upgrade procedure.

Overview prioritizes active jobs within the existing recent-request response and shows the first three. An accessible disclosure exposes the remaining rows in a scrollable region. Job data, query limit and retry and cancel calls use the existing implementation.

## 40. Office desktop branding and destinations

Desktop setup 1.7.3 retains the standalone installer identity and resolves a previous folder before upgrade. It replaces the previous branded shortcuts after creating the new ones. The existing app-data root, fixed port, startup value and fallback download root are compatibility identifiers. The fallback root still resolves records accepted before the change.

Desktop uses the same Windows Downloads suggestion and validated Browse or typed-path workflow as the browser edition. The protected paths include its own private dashboard and the other edition's private data root. Destination changes remain explicit, and the database keeps historical ownership and per-download paths.

## 41. Group-specific sender blocking

Schema 6 adds blocked_senders keyed by the exact group ID and normalized international number. Reuse VACUUM INTO pre-migration backup and transaction handling. The authenticated groups/blocked-senders POST atomically replaces one linked group's list. Empty lists preserve existing collection behavior.

The receive adapter retains sender JID and supplied alternate JID in its private attachment index. Earlier indexed records recover the participant JID from their existing message ID. Resolve opaque LIDs using the current socket's authenticated local mapping. The browser adapter uses its LID-to-phone mapping. The shared downloader checks before media retrieval and again before publication against the current list. An unresolved number in a restricted group or a blocked number becomes a reviewable failed record with no automatic media retry. Manual retry and explicit historical processing apply the current rule. Existing saved records and destinations remain intact.

## 42. Support diagnostics and relink recovery

DiagnosticLog writes structured events beneath the existing private state folder with four 1 MB rotating files. It accepts allowlisted event names and fields, maps arbitrary errors to bounded codes and pseudonymizes group/message/content/name/destination references with an installation-specific HMAC. Computer name, app version, PID and UTC time identify a run. A stable random support ID persists locally. Attachments, sessions, raw exception strings and identifiable client labels are excluded.

The desktop default diagnosticsSharedFolder is the authorized office UNC folder. An optional absolute override or empty string is validated at configuration load. Demo ignores shared logging. A child process copies only the four fixed log filenames into a support-ID child folder through temporary-file publication, rejecting links and unexpected source types. A 10-second timeout and one active transfer bound the effect of an unavailable SMB server. Rotation bounds local and per-installation remote files. Old events age out by volume. The existing token/Host/Origin-protected API exposes diagnostics status and accepts Send logs now. No generic filesystem or remote execution endpoint is added.

The direct adapter logs numeric disconnect codes and collection records retain the existing deduplication policy. Local evidence distinguishes exact-byte duplicates, unavailable/changed prior copies and same-name different-byte files. Actual affected-PC diagnosis remains open. AutomaticConnection.resume explicitly permits linkRequired, while scheduled checks continue to wait for operator action in that state.

## 43. Protocol rejection recovery

Staff diagnostic logs established a repeated 405 before QR. A fresh probe reproduced that rejection with the pinned library's bundled 2.3000.1043857760 version. Version 2.3000.1056665813, retrieved through the official WhatsApp Web endpoint, reached QR under the same browser identity. The integration dependency remains pinned.

The desktop protocol helper starts with that verified release value or a valid previously successful private cache. It performs a bounded official lookup only after a 405 rejection, with an eight-second timeout and five-minute cooldown, and validates a changed numeric [2,3000,revision] tuple before using it. QR or readiness confirms the private cache through an atomic write. Invalid/linked caches are ignored. An optional whatsappWebVersion configuration override is validated and remains authoritative. Diagnostics record protocol_selected with version and source. No session removal or account relinking is automated.

## 44. Readable attachment names

New saves use safeFileName to retain the original basename and supported extension, then append a random five-character base-36 suffix before the extension. A bounded collision check chooses an unused candidate. Persist the chosen relative path in the existing download record before writing bytes. Resume reads that path and only reuses an existing physical copy after verifying its bytes.

For pending pre-change records lacking a path, first check their old timestamp/full-message-hash name to recover a prior crash publication. New short-name reservations preserve existing relative folder and destination snapshots. No schema migration is needed. Existing hard-link publication, no-overwrite and per-group deduplication checks remain in effect. Activity shows the original filename and actual saved basename.
