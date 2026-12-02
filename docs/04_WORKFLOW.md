# Workflows and business logic

Authority: [PRD](01_PRD.md), [TRD](02_TRD.md). All workflows use one local operator; application registration, approval messaging and shared-user administration do not apply.

## WF-001: link and reconnect

| Field                        | Specification                                                                                                               |
| ---------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| Purpose / starting condition | Establish collection after launch or a lost session.                                                                        |
| Actor / permissions          | Local operator with the account owner's normal linking access.                                                              |
| Preconditions                | Installed browser, writable state, Internet and permitted browser execution.                                                |
| Process                      | Launch; reuse saved session or request Connect; show QR; operator links; wait for ready; resume queue and request recovery. |
| Rules / decisions            | Ready means adapter available, not scan complete. Revoked link requires normal relinking; no security bypass.               |
| Validation                   | Verify readiness before discovery, downloads and history access.                                                            |
| Success                      | Ready state and independently visible recovery status.                                                                      |
| Failure / error handling     | Show browser/network/auth error; retain groups/records; allow retry.                                                        |
| Data                         | Local browser session and connection status; no credentials copied into application records.                                |
| Notifications                | Local inline/console summary only; no WhatsApp sends.                                                                       |
| Audit                        | Record technical test outcome without QR/session content.                                                                   |
| Acceptance                   | PRD-FR-001/018; live test LIVE-001; TASK-003/012.                                                                           |

## WF-002: configure and pause a group

| Field                        | Specification                                                                                                                                                                 |
| ---------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Purpose / starting condition | Establish or change monitoring for a selected account group.                                                                                                                  |
| Actor / permissions          | Local operator; only discovered new IDs can be added.                                                                                                                         |
| Preconditions                | Account discovery for a new mapping; existing mapping for rename/pause/resume.                                                                                                |
| Process                      | Search/select group; enter label; browse/paste an existing exclusive folder; validate; transactionally save mapping/ownership and periods. Explicit Edit folder retains old ownership/file paths; settings preserve monitoring state. Pause closes the period; resume opens another. |
| Rules / decisions            | Rename changes display text only. Stop/disconnect never closes the period. Pending accepted work waits while paused.                                                          |
| Validation                   | Group-ID format, discovered membership, label length, safe unique folder and one open period maximum.                                                                         |
| Success                      | Mapping persists; new eligibility follows known periods.                                                                                                                      |
| Failure / error handling     | Reject invalid route/path; roll back partial DB changes; preserve old mapping.                                                                                                |
| Data                         | Groups, periods and group recovery record.                                                                                                                                    |
| Notifications                | Inline saved status, monitoring/paused text and actual folder.                                                                                                                |
| Audit                        | Persist period timestamps; retain old mapping and downloads.                                                                                                                  |
| Acceptance                   | FR-002/003/009/010/023/024; interval/folder/API/UI tests; TASK-005/006/009/017/018.                                                                                                                     |

## WF-003: accept and save an attachment

For new 1.8.3 publication, reserve the original safe basename with a five-character code before the extension in the existing pending record before writing. Retry and restart reuse that path. Check old deterministic publication paths for pre-change crash recovery. Activity presents both the original and saved names.

| Field                        | Specification                                                                                                                                                                                         |
| ---------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Purpose / starting condition | Incoming/outgoing media event, normal recovery result or explicitly scoped import result.                                                                                                                                                     |
| Actor / permissions          | Adapter/recovery worker on behalf of operator; configured enabled group only for new acceptance.                                                                                                      |
| Preconditions                | Exact group/message identity and enabled period, or explicit persisted matching date-import scope; accepted existing row may be replayed.                                                                                                     |
| Process                      | Resolve group from message direction; validate; persist pending ID and accepted destination; download with retries; recheck group enabled; hash bytes; check same-group duplicates; atomically publish if new; record outcome. |
| Rules / decisions            | Retain accepted destination after remap; never overwrite different bytes or compare duplicates across groups. Pause after acceptance leaves work pending.                                                                                      |
| Validation                   | Exact message/group identity again before reading media; file-size limit, clean leaf filename, contained non-linked path.                                                                             |
| Success                      | Saved file or duplicate reference plus durable per-message outcome.                                                                                                                                   |
| Failure / error handling     | Retry transient failures; persist failed state/manual retry; stop/disconnect retains pending.                                                                                                         |
| Data                         | Downloads and immutable file content.                                                                                                                                                                 |
| Notifications                | Activity outcome, queue/failure totals; no external notification.                                                                                                                                     |
| Audit                        | ID, group, content hash, path, attempts, status and error; no message body.                                                                                                                           |
| Acceptance                   | FR-004–008/010, NFR-007; downloader/path tests; TASK-006/011/012.                                                                                                                                     |

```mermaid
flowchart TD
  M[Attachment event or available-history result] --> E{Known eligible group and message?}
  E -- No --> Ignore[No download row or file]
  E -- Yes --> Q[Persist pending message]
  Q --> P{Group currently enabled?}
  P -- No --> Wait[Keep pending until resumed]
  P -- Yes --> D[Download and validate identity/bytes]
  D --> H{Same bytes saved in this group?}
  H -- Yes --> Dup[Record duplicate; no extra copy]
  H -- No --> F[Publish without overwrite; record saved]
  D -- Unavailable --> Retry[Bounded retries; failed outcome]
```

## WF-004: recover missed files

| Field                        | Specification                                                                                                                                                                                                                                                                                                         |
| ---------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Purpose / starting condition | Ready/reconnected, timer or manual Check missed files.                                                                                                                                                                                                                                                                |
| Actor / permissions          | Serial recovery service; only configured enabled groups.                                                                                                                                                                                                                                                              |
| Preconditions                | Source ready, known periods and no concurrent scan runner.                                                                                                                                                                                                                                                            |
| Process                      | Set scanning; choose previous full second as through; overlap last successful checkpoint or use earliest known start; fetch bounded recent history; validate identities; queue exposed eligible messages; assess boundary; update checkedThrough only after durable enqueue and boundary success; process next group. |
| Rules / decisions            | Queue available eligible files even when the window is incomplete. Failed/partial scans retain the old checkpoint. Repeat scans use message-ID uniqueness; file completion is independent.                                                                                                                            |
| Validation                   | Returned group/IDs/timestamps, finite cap, lower-bound reach, shutdown/disconnect and current enabled state.                                                                                                                                                                                                          |
| Success                      | Checked available history with checkpoint; individual download failures remain visible separately.                                                                                                                                                                                                                    |
| Failure / error handling     | Incomplete on empty/truncated/capped/no-progress history; failed on adapter/enqueue exception; do not hide gaps or block another group.                                                                                                                                                                               |
| Data                         | Recovery state/checkpoint and new pending download records.                                                                                                                                                                                                                                                           |
| Notifications                | Per-group detail and running status; no external messages.                                                                                                                                                                                                                                                            |
| Audit                        | Attempt time, status, retained/successful coverage and reason.                                                                                                                                                                                                                                                        |
| Acceptance                   | FR-011–013, BR-003–005, NFR-003/006; recovery/adapter fixtures and LIVE-003; TASK-007/008/009/012.                                                                                                                                                                                                                    |

```mermaid
flowchart TD
  Start[Ready / timer / manual] --> Scan[Choose enabled group and stable interval]
  Scan --> Fetch[Fetch finite exposed-history window]
  Fetch --> Queue[Validate and durably queue eligible messages]
  Queue --> Boundary{Window crosses lower boundary?}
  Boundary -- Yes --> Checkpoint[Advance checkedThrough; checked available history]
  Boundary -- No --> Incomplete[Report incomplete; retain checkpoint]
  Fetch -- Error --> Failed[Report failed; retain checkpoint]
  Queue -- Error --> Failed
  Checkpoint --> Next[Next group]
  Incomplete --> Next
  Failed --> Next
```

## WF-005: migrate existing state

| Field                        | Specification                                                                                                                                                              |
| ---------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Purpose / starting condition | Open a version-0/1 database with schema-2 application code.                                                                                                                |
| Actor / permissions          | Local storage component with write access beside the database.                                                                                                             |
| Preconditions                | One app instance, known schema version, source snapshot and working disk.                                                                                                  |
| Process                      | Create SQLite-consistent snapshot; verify snapshot integrity; begin transaction; add periods/recovery tables for legacy state, plus destination/ownership/import metadata; seed only known periods; set schema version 2; commit. |
| Rules / decisions            | Existing group folders/downloads remain unchanged. Unknown pause history is not guessed. Unsupported future version fails without migration.                               |
| Validation                   | Backup integrity and legacy row equality; idempotent second startup.                                                                                                       |
| Success                      | Version-2 schema with retained data and a usable pre-upgrade snapshot.                                                                                                          |
| Failure / error handling     | Abort if backup fails; roll back transaction on schema failure; retain snapshot and report.                                                                                |
| Data                         | New schema, periods/recovery state and private backup file.                                                                                                                |
| Notifications                | Technical migration result; no attachment contents.                                                                                                                        |
| Audit                        | Version and snapshot path; keep backup out of source control.                                                                                                              |
| Acceptance                   | FR-014/017; migration/backup tests; TASK-005/010.                                                                                                                          |

## WF-006: operator backup, restore and rollback

| Field                        | Specification                                                                                                                                                                                                              |
| ---------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Purpose / starting condition | Operator prepares release recovery or restores after failure.                                                                                                                                                              |
| Actor / permissions          | Authorized local operator with private backup destination.                                                                                                                                                                 |
| Preconditions                | Application stopped and browser profile closed; no concurrent file writes.                                                                                                                                                 |
| Process                      | Back up config, state and every current/historical client folder as a consistent stopped set; record paths; verify a copy. Restore to a separate folder first. For rollback use matching old source and pre-migration DB; retain newer data separately. |
| Rules / decisions            | Never overwrite the only copy or claim newer downloads were rolled back with a DB restore. Session backup is sensitive and optional; relink when omitted.                                                                  |
| Validation                   | Integrity_check, configured root consistency and sample file hashes.                                                                                                                                                       |
| Success                      | Verified recovery set and clear operator restart steps.                                                                                                                                                                    |
| Failure / error handling     | Keep original installation and backup; inspect mismatches before running.                                                                                                                                                  |
| Data                         | Private backup copies, validation notes; no cloud upload.                                                                                                                                                                  |
| Notifications / audit        | Local instructions and backup verification record only.                                                                                                                                                                    |
| Acceptance                   | FR-017, SEC-006; fixture migration restore plus operator UAT; TASK-010/012/013.                                                                                                                                            |

## WF-007: build, install, upgrade and uninstall

Purpose/start: authorized packaging request or operator installation/upgrade. Actors: builder and local Windows operator. Preconditions: explicit clean payload, verified runtime/tool, stopped installed app and retained backup before real upgrade. Builder stages allowlisted sources/dependencies, rejects private data/links, hashes payload and compiles setup. Operator installs per user, launches, creates private defaults if absent, links independently and selects groups. Upgrade replaces only program files; uninstall removes programs/shortcuts and preserves operational data.

Business/validation rules: exact full-ID routing and per-group dedup remain unchanged; no session/client-data distribution or automatic source-state migration. Active installed process blocks upgrade/uninstall; no forced stop/security bypass. Success: portable candidate and working independent target installation with retained data. Failure: fail the build/checksum/privacy check or retain the existing operational set; show actionable setup/startup errors. Permissions: ordinary-user runtime; Program Files setup may require administrator approval, with per-user fallback. No service or remote access. Data: clean payload/build report, installed files, private operational root; no external notification. Audit: checksums, versions and redacted lifecycle evidence. Acceptance: PRD-FR-019–022, TASK-015/016 and DIST-001–005.

## WF-008: explicitly import an older message-date range

| Field | Specification |
| --- | --- |
| Purpose / start | Operator requests older files, including dates before monitoring or during previous pauses. |
| Actors / permissions | Trusted local operator, enabled configured exact group ID only. |
| Preconditions | Source ready; valid inclusive From/Through dates, configured timezone and exclusive current destination. |
| Process | Persist job with [since,before), cap/timezone/destination; scan through shared serial adapter queue; validate every returned identity; accept only in-range attachments; link outcomes; record checked/incomplete/failed. |
| Business rules / decisions | Explicit job is the sole historical eligibility exception. Normal periods/checkpoints unchanged. Known accepted rows retain original paths; dedup remains group-local. Today includes completed request-time seconds. |
| Validation | Real calendar dates, no future/reversed range, finite response within cap, correct full identities and timestamp, enabled group while accepting. |
| Success | Exposed in-range attachments queued with per-job counts and truthful available-history outcome. |
| Failure / recovery | Failed/incomplete may retry same range/destination. Pause/disconnect retains queued work. Restart requeues interrupted scan. Cancel stops new acceptance and retains already accepted files. File retry is separate. |
| Data | history_imports, history_import_messages, downloads; original folder ownership/period/checkpoint retained. |
| Notifications / audit | Local dates/timezone/cap/status/detail and matched/saved/duplicate/pending/failed totals. No sends/uploads or bodies/QR/bytes logged. |
| Acceptance | PRD-FR-025; TASK-019/020; TC-IMPORT/TC-DATE/TC-SERIAL, UI-AUTO-001 and LIVE-006. |

~~~mermaid
flowchart TD
  Request[Operator selects group and message dates] --> Validate[Validate and persist scope and destination]
  Validate --> Scan[Finite available history in serial queue]
  Scan --> IDs{Exact identities and valid response?}
  IDs -- No --> Failed[Failed search; retry available]
  IDs -- Yes --> Accept[Queue only in-range media with original destination]
  Accept --> Result[Checked or incomplete with file outcomes]
  Scan --> Pause[Disconnect or pause: retain queued request]
  Pause --> Scan
  Accept --> Cancel[Cancel search: retain accepted files]
~~~

## WF-009: terminate a computer or group link

Purpose/start: operator explicitly requests removal. Actor: trusted local operator. Preconditions: authenticated local API; confirm=true; existing linked group or ready account. Group steps: confirm retention -> transactionally disable/close period -> retain old destination/ownership/downloads -> cancel queued/scanning imports -> set linked=0 -> hide active mapping. Explicit re-add opens a new period; pending accepted work retained. Account steps: confirm -> block reconnect/acceptance -> remote logout -> close browser -> validate/clean only expected local auth profile -> show disconnected; preserve all saved files/settings/records. Errors remain actionable; remote failure cannot claim success. No group membership changes or external messages. Audit/data: durable linked flag/period/import outcomes, local connection status without secrets. Acceptance PRD-FR-026/027, TASK-021, TC-UNLINK and API/UI fixtures; real logout is operator UAT.

~~~mermaid
flowchart TD
  Start[Operator requests termination] --> Confirm{Confirmed?}
  Confirm -- No --> Keep[Keep current link]
  Confirm -- Group --> Disable[Close period and cancel active searches]
  Disable --> Retain[Retain files, records, queue and ownership]
  Retain --> Hide[Mark link removed]
  Confirm -- Account --> Logout[Remote logout and scoped session cleanup]
  Logout --> Disconnected[Disconnected; manual linking available]
  Logout -- Failure --> Error[Show failure; retain files and recovery options]
~~~

## Updated WF-002/003/008 publication and navigation

WF-002 installed setup suggests a sanitized Downloads/client leaf without creating it. On explicit Save validate exact suggestion, ownership/protection and parent, then create that leaf; custom existing-folder selection remains. Titles hide internal IDs while exact values route as before. WF-003 newly accepted normal files pin empty relativeFolder and publish in the root. WF-008 newly requested imports pin the selected range name and publish inside it; legacy null-layout work keeps its month folder. Both retain ordinary dedup and original accepted paths. Operator inspects outcomes/retries on /activity, reachable from both widths, instead of an Overview table.

## WF-010: quiet operation and coordinated update

Desktop 1.7.2 exposes these steps through Update app. The newer setup defaults to the existing program location in the selected scope and keeps the operator's startup preference. Run it over the stopped installation.

## WF-013: manage a group's blocked senders

The operator selects Blocked senders on a configured group, enters international numbers and saves. The server validates all entries before replacing the group's list in one transaction. Cancel leaves the stored list intact. Empty Save removes restrictions for that group.

Each eligible unsaved attachment resolves its actual sender before media retrieval when the group has rules. An exact blocked number or unresolvable identity produces a reviewable outcome in Download activity. Recheck the current list before publishing so a block added while bytes are downloading takes effect. Following an unblock, the operator can Retry held downloads. Other groups use their own lists. Existing files and accepted queue records are retained. PRD-FR-051, TASK-035.

## WF-014: report an office collection problem

The running collector records structured local events and health counts. Every minute a separate bounded worker copies the log files to the authorized share under the installation's support ID. Network or permission failure leaves local logs and collection available, with a failed transfer status.

After a connection or duplicate problem, the operator opens Support logs, notes its ID and clicks Send logs now. Share that folder with support together with the version and approximate incident time. Support correlates opaque message/group/content references and connection codes. If sharing fails, send the four JSONL files from the displayed local folder. Logs rotate by size, so collect them promptly after a problem. Client documents and credential folders are unnecessary.

If WhatsApp requires a new link, an explicit Connect click starts the linking attempt. Scheduled retry waits for that explicit action. A fresh QR still requires the operator. PRD-FR-052/053, TASK-036.

Actor trusted operator/coordinator. Normal Start-menu shortcut starts hidden ordinary-user collector and browser. Close page keeps collection running; confirmed Stop inbox responds then closes source, workers and store, retaining login/files. Before update stop all users of this installation, back up stopped data plus destinations, verify approved installer checksum, install same scope/account, reopen and verify version/link/mappings/test attachment. New Program Files installs ask administrator approval; explicit per-user fallback supported. Scope changes require old program uninstall first, data retained. Error: startup failure shows local log location; blocked active-process/WMI check refuses upgrade; no force termination or security bypass. Audit: coordinator register/version/checksum/test; no upload or unattended update. Acceptance PRD-FR-034–037; TASK-024; native stop/cache checks, UI and DIST-004; all-user and independent-PC UAT pending.

WF-008 range extension: reject more than91 inclusive calendar days before creating jobs, retrying or scanning retained oversized jobs. Preserve completed and accepted data. Split longer history into explicit separate requests; never silently truncate dates.

## WF-011: Windows sign-in, office catch-up and deferred media recovery

Actor trusted local operator; preconditions installed normal first-run setup and authorized saved WhatsApp session. First normal run defaults per-user startup on; explicit checkbox opt-out persists. Sign-in starts a quiet background launcher without console/browser, duplicate launch coalesces, saved session attempts connection. If network late, retry errors/disconnected every30s; QR/relink waits for operator. Ready triggers bounded selected-group recovery from persisted checkpoint, retains earlier checkpoint on missing boundary, queues before advance, and preserves known paused exclusions. Display checking/checked/waiting/review counts.

File lookup/media unavailable: quick retries first, then durable bounded delayed schedule. Poll ready/idle, queue at most25 enabled linked records, increment cycle atomically, preserve original destination/layout and yield to fresh live work. Re-fetch exact message/group identity each attempt. Save bytes/dedup normally or schedule next backoff; exhausted/unavailable remains visible and manual Retry can restart attempts. Identity/size/path/validation failures do not enter automatic retry. Old unclassified failures need manual Retry. Pause/unlink excludes scheduled work without deleting it; Stop/offline retains work. Explicit account unlink suspends reconnect until manual Connect. Notifications are local status/activity, never external sends. Data: startup-preferences JSON/current-user own startup entry, media_retry_schedule, existing downloads/recovery/period records. Acceptance PRD-FR-038–041; TASK-025; automated fixtures and actual live/logon UAT distinguished.

WF-008 current limit is **91 inclusive calendar days**, not calendar months. Dialog supports arbitrary mid-month starts, leap/DST-safe count, presets/jumps/typed dates and cancelling without modifying committed scope. Oversized prior jobs remain recorded, fail before scanning and can be replaced with smaller explicit requests; accepted/completed files remain.

~~~mermaid
flowchart TD
  SignIn[Windows user signs in] --> Quiet[One quiet installed collector]
  Quiet --> Saved[Reconnect saved WhatsApp session]
  Saved --> Network{Connection ready?}
  Network -- No network --> Retry[Retry after 30 seconds]
  Retry --> Saved
  Network -- Needs relink --> Operator[Operator opens panel to link]
  Network -- Yes --> CatchUp[Bounded recovery of enabled groups]
  CatchUp --> Queue[Persist exact-group accepted files]
  Queue --> Media{Media available and valid?}
  Media -- Yes --> Save[Save or group-local duplicate]
  Media -- Temporarily unavailable --> Later[Durable bounded delayed retries]
  Later --> Queue
  Media -- Invalid or budget exhausted --> Review[Unresolved activity and manual review]
~~~

1.6 updates WF-001/004: before a new connect, close prior owned client and recover only verified exact-profile root orphans whose parent exited. Abort launch on Stop/failure, bound owned browser close, retain credentials and accepted queue. Stop closes all workers/store and exits; no browser/phone needed. Existing live-parent profile blocks with readable guidance. WF-007 setup asks unchecked allow-background choice, writes revisioned metadata and applies as original user without launching collection; silent QA skips that action. Folder/scope changes require stopped uninstall/reinstall with data retained. WF-008 now uses shared searchable client picker and calendar-only date selection; no manual fields,91-day limit unchanged. WF-010/011 preserve browser-independent startup; denying setup choice suppresses stale background launches before connection. User confirmed unresolved link works, so keep it.


1.6.1 WF-007: ordinary setup requests elevation directly (no per-user chooser). Coordinator-only explicit /CURRENTUSER fallback remains. Confirm uninstall record, read and validate prior location, then compare. Absent record permits fresh setup; missing/empty path on a present record produces a distinct repair message. Log the selected branch. Keep genuine scope/folder changes and active-runtime block.


1.6.5 WF-001/010/011: fresh Automatic connection resolves installed Chrome first, then Edge; explicit configured path remains authoritative. On error/disconnected, operator chooses a listed browser; API validates enum, installed availability and idle/disconnected state, atomically saves only browserExecutable while preserving other settings, then starts an ordinary connection attempt. Profiles and accepted work retained; QR may require operator linking. Ready/sync/QR/active requests cannot be switched. WF-007 packaged Start Inbox.cmd/Try Demo.cmd now use the same native instance-aware launcher as shortcuts; a duplicate invocation reuses the collector, not a second raw Node start.


## WF-012: Open and verify the standalone pilot

The operator launches the desktop window, then scans the QR using Linked devices. The direct collector indexes only selected-group attachment descriptors and passes eligible notifications to the standard queue. Closing the window leaves the collector active. Reopening uses the same collector. Stop shuts it down without unlinking. On restart, the saved pilot link can reconnect. A recovery or date-range request checks the exposed index and reports incomplete coverage. Acceptance uses the two-group, pause, restart and history checks in [pilot verification](testing/STANDALONE_PILOT_VERIFICATION.md).


### WF-012 gap correction

Offline and history events now enter the normal queue as they arrive, including after the initial connection scan. The queue enforces normal monitoring periods. The installed background startup path honors consent and later opt-out. Interactive launch reuses the collector and opens the desktop window. Explicit Stop ends collection and the page clears stale connection controls. Actual sign-in and second-PC acceptance remain operator steps.
