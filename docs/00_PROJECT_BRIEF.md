# Project brief: Client Invoice Inbox

## Approved standalone pilot

The operator approved a separate Windows pilot modeled on Plus One BI. A local WebView2 window shows the dashboard and a direct, receive-only Baileys socket connects by QR. Closing the window keeps the collector running. Use independent data and credentials, preserve routing and deduplication rules, and verify both missed-file and date-range recovery before considering replacement. Compare background resources against 1.6.5. Approval covers the pilot build and verification.

On 5 November the operator authorized further gap corrections after review of automatic catch-up, silent sign-in startup and installer acceptance. This extends the separate pilot through an installable test candidate and the remaining operator tests.

**Status:** APPROVED scope baseline — user authorized continuation on 28 October 2026 after this brief was presented for approval.

**Prepared:** 27 October 2026, Asia/Kolkata.

**Working application name:** Client Invoice Inbox. This is the existing codebase name, not a user-confirmed branding decision.

## Approved packaging extension — 29 October 2026

User requested preparing an “ISS.exe” for installation/distribution across computers. Implement this as an Inno Setup `.iss` source and compiled Windows `.exe` test installer. Each installation remains an independent single-operator local app; no shared server, account/session distribution or cloud synchronization is introduced. First target: Windows 10/11 x64 with installed Edge/Chrome. Bundle a verified official Node runtime and locked application dependencies; preserve per-user operational data outside program files through upgrades/uninstall. Existing source-checkout paths remain compatible and are not migrated automatically. This request authorizes packaging work; it does not close the prior real-use acceptance gaps or approve public release/signing/publishing.

## 1. Purpose and business problem

29 October folder/history extension: user explicitly requested searchable group selection, choosing a particular group destination and legacy downloads by date range. Follow-up authorizes changing existing destinations while leaving old files where they are. This supersedes earlier blanket exclusions of explicit pre-monitoring import/folder changes only for these actions. Normal monitoring stays new-only. Date ranges refer to WhatsApp message dates, inclusive local calendar days in the configured timezone. Persist approved import jobs separately, retain old folder ownership and pin accepted downloads/imports to their selected destination; never merge clients or automatically move files.

Clients send purchase invoices and supporting files through their separate WhatsApp groups. Manually downloading and sorting those attachments takes time and can mix documents belonging to different clients.

Build a maintainable local tool that collects eligible attachments, places them in the folder assigned to the originating group, and shows the operator what was saved, skipped, or could not be downloaded.

## 2. Confirmed requirements

The following requirements come from the user's instructions and follow-up answers.

| ID        | Confirmed requirement                                                                                                                             |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| BRIEF-001 | The first release serves one operator on one Windows computer.                                                                                    |
| BRIEF-002 | Use WhatsApp Web or the desktop environment; the tool must run on the computer rather than as a phone application.                                |
| BRIEF-003 | Monitor selected existing client groups and automatically save their new downloadable attachments.                                                |
| BRIEF-004 | Accept documents and media in the formats WhatsApp makes downloadable, including Excel, PDF, photos and other attachments.                        |
| BRIEF-005 | Keep each group in its respective folder. Files belonging to different client groups must never be merged.                                        |
| BRIEF-006 | Prevent repeated downloads, retain different files with identical names, and avoid overwriting files.                                             |
| BRIEF-007 | Attempt to recover eligible attachments missed while the application was stopped or disconnected, where WhatsApp still makes them available.      |
| BRIEF-008 | Normal monitoring starts with new files. The later approved explicit date-range feature is the sole exception for older attachments. |
| BRIEF-009 | Use meaningful names, modular responsibilities and understandable code. Keep variable settings configurable where useful.                         |
| BRIEF-010 | Follow requirements-first development, approval of the project brief, traceable documentation and tasks, and evidence-based completion reporting. |

Automatic recovery in BRIEF-007 follows known enabled periods. The approved explicit date-import extension has a separate durable authorization/range; it never reconstructs old monitoring periods.

## 3. Proposed first-release scope

These implementation choices are recommendations for approval with this brief. Existing behavior is identified separately below; prior implementation alone does not mean a product decision was approved.

### Operator setup and everyday use

1. Launch the Windows tool and open its local browser control panel.
2. Link the operator's WhatsApp account, then retain its local browser session for subsequent starts.
3. Discover groups from that account and explicitly select the groups to monitor.
4. Assign a client label to each group and show its actual destination folder before use.
5. Automatically collect eligible attachments while connected.
6. After startup or reconnection, reconcile available eligible messages against the local download records.
7. Show connection and recovery status, download results, and items requiring attention.
8. Allow the operator to pause or resume a group, open its folder, and retry failed downloads.

One-time account linking or relinking requires the account owner's phone through WhatsApp's normal linking process. Routine downloading runs on the Windows computer. A completely phone-free initial account-linking flow is not proposed.

### Client routing and file storage

- Retain exact group-ID-based routing and exclusive current/historical folder ownership. Group names and filenames must not determine the client destination.
- Let every new group select an existing exclusive folder; existing mappings may be explicitly changed without moving old files. Use month subfolders based on the WhatsApp message date in the configured timezone.
- Preserve the folder assignment when a group or client label is renamed.
- Store the original attachment bytes without conversion or execution.
- Compare exact file content within the originating group only. The same file shared in two groups receives a separate saved copy in each group's folder.
- Keep a download record for each eligible message, including duplicate and failure outcomes.
- Preserve existing configuration, download records and files through any schema migration. Prepare a verified backup and rollback procedure before migrations are applied to operator data.

For this release, one WhatsApp group is one isolated filing destination. Several groups are not combined into one client folder, even if their client labels match.

### Meaning of recovery and pause

- A stopped process, sleeping computer or lost connection does not itself cancel monitoring. On reconnection, attempt to recover available attachments from enabled periods.
- Never advance the recorded recovery position past unprocessed messages merely because a partial scan or download failed.
- Overlap and message-ID checks must prevent boundary timestamps and repeated scans from losing or duplicating files. The detailed scan and checkpoint design belongs in the TRD after approval.
- Show incomplete recovery, unavailable messages and failed attachments explicitly. Do not claim a scan is complete when WhatsApp has not exposed the relevant interval.
- An intentional operator pause excludes attachments sent during that pause. Resume begins a new enabled period; previously eligible work remains recorded and must be handled according to those periods.
- Attachment availability is controlled by WhatsApp. Recovery is an attempt with visible results, not a guarantee that deleted or expired attachments can be retrieved.

The enabled-period approach requires review of the prototype's single `enabledAt` field. This is a planned design change, not an implemented capability.

### Access and confidentiality

- Run the control panel on the local computer's loopback interface.
- Use the operator's Windows account as the access boundary for this single-user release. Separate application accounts, remote access and role management are outside the proposed scope.
- Keep invoices, metadata and the linked browser session locally. No invoice extraction service or AI upload is proposed.
- Treat the browser session as sensitive account access. Exclude sessions, invoices and operational databases from source control.
- Include documented backup and restore instructions for configuration, operational records and attachments. An automated backup scheduler is not included in this scope.

## 4. Existing implementation and verification baseline

The codebase already contains a Node.js application, a browser control panel, SQLite records, a WhatsApp Web integration, a separate fictional demo and Windows launchers.

| Area                                                   | Current evidence and limitation                                                                                                                                                      |
| ------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Modular download and storage components                | Present in `src/`, with separate connection, queue, storage, path and server responsibilities.                                                                                       |
| Group isolation, content duplicates and safe filenames | Covered by existing automated tests. These tests do not establish real-account WhatsApp behavior.                                                                                    |
| Retries and known queued messages                      | Present; existing tests cover transient failure, manual retry and a simulated interrupted file publication.                                                                          |
| Recovery of messages never received by the process     | Not implemented. There is no catch-up scan or persistent recovery checkpoint.                                                                                                        |
| Pause history                                          | A single `enabledAt` value is stored. Durable enabled-period history is not implemented.                                                                                             |
| Local API access checks                                | Present and covered by an automated API test.                                                                                                                                        |
| Demo                                                   | Previously checked through the control panel: separate group folders, three saved fictional files and one duplicate skipped.                                                         |
| Automated baseline                                     | `node --test` was rerun during discovery on 27 October 2026: 17 passed, 0 failed. No application changes followed that run before preparing this brief.                              |
| Live WhatsApp integration                              | Not verified end to end. Earlier browser checks exited with Windows code 1260. The current status of that machine restriction has not been rechecked during this brief-writing step. |
| Formal project documentation                           | This draft brief is the first document in the requested documentation sequence. PRD, TRD, task tracking, traceability and readiness documents have not yet been created.             |

The existing Node.js, SQLite and plain browser interface are recommended for retention because they fit the proposed local single-operator scope. They remain subject to the architecture review; no stack replacement is proposed.

The current integration uses unofficial `whatsapp-web.js`. Its availability and compatibility are dependencies, not capabilities this application can guarantee. Changes to the integration approach require a documented decision and review of effects on existing groups.

## 5. Release acceptance gates

Approval of this brief is approval of the proposed scope, not acceptance of the current prototype as a verified release.

1. Demonstrate account linking on the target computer without changing or bypassing its security protections.
2. In two non-sensitive test groups, prove that all test files reach only the originating group's folder. The permitted cross-group misrouting count is zero.
3. Verify a PDF, spreadsheet and image through the real WhatsApp connection, with saved document bytes matching the attachment WhatsApp supplied.
4. Verify that a repeated exact attachment in one group creates no extra physical copy, while the same attachment in the second group is saved separately.
5. Verify that different content with the same original filename remains intact in separate saved files.
6. Stop the application, share a new attachment during an enabled period, restart and demonstrate recovery where WhatsApp exposes it. Repeat for a connection interruption.
7. Verify normal collection excludes attachments dated before monitoring and during intentional pauses, while interrupted eligible work is not silently discarded.
8. Verify partial scans, same-second messages, unavailable attachments, repeated recovery runs and process interruptions. Unfinished work must remain visible and retryable where possible.
9. Verify the state migration, backup/restore and rollback procedure using a copy of operational data before changing the operator's database.
10. Keep requirement-to-test evidence current. All required automated checks must pass, and live acceptance results must be recorded separately from simulated tests.

Detailed PRD acceptance criteria, performance targets and release evidence will be defined after this brief is approved. No unmeasured capacity or download-time guarantee is made here.

## 6. Out of scope for the proposed first release

- A public or shared multi-user service, remote administration, user roles or client logins.
- A mobile application or automatic WhatsApp account creation.
- Automatically importing pre-monitoring attachments without an explicit date-range request.
- Invoice OCR, tax or accounting validation, automatic invoice classification, bookkeeping entries or accounting-software integration.
- Sending WhatsApp messages, contacting clients or automatically requesting missing documents.
- Cloud invoice storage, scheduled automated backups, or claims of guaranteed recovery of unavailable WhatsApp content.

The tool collects all eligible downloadable attachments in enabled groups. It does not identify which attachments are purchase invoices.

## 7. Documentation and delivery sequence

| Stage                        | Deliverable and exit condition                                                                                                                               |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Discovery                    | This project brief; user explicitly approves the scope or requests revisions.                                                                                |
| Product and architecture     | PRD, TRD and relevant ADRs; confirmed requirements are separated from recommendations and unresolved decisions.                                              |
| Experience and logic         | UI/UX specifications, supporting design artifacts and relevant workflows; recovery and pause behavior agree with the requirements.                           |
| Context and execution        | `AGENTS.md`, project context, current state, `TASKS.md` and changelog; tasks have dependencies, acceptance criteria and evidence fields.                     |
| Quality and release planning | Traceability matrix, test strategy, deployment and security plans, and readiness report. Gaps and blockers are stated honestly.                              |
| Implementation               | Execute approved tasks against the existing code, starting with integration feasibility and recovery design. Update task and state records after milestones. |
| Acceptance and handover      | Real-account verification, release notes, operator instructions, backup/restore and rollback instructions, known issues and an improvement backlog.          |

Documents will be populated with substantive project-specific content. Supporting files will be created only when useful; no empty placeholders or unnecessary authentication phases are planned.

## 8. Risks and outstanding details

**Release blockers:** successful target-machine WhatsApp linking, verification that the integration can expose enough message history for the agreed recovery behavior, and implementation/verification of recovery itself.

**Technical risks to assess:** upstream WhatsApp changes, incomplete history visibility, confidential session access, crashes during scanning or publication, schema migration integrity, and attachments being buffered in memory by the current integration.

**Details to collect during specification:** expected number of groups, typical daily attachment volume and sizes, final storage location, backup destination, preferred branding, and any delivery-date or budget constraints. These are not treated as confirmed requirements or invented performance guarantees. A consequential new constraint will be brought back for scope review.

## 9. Approval record

**User approval:** received on 28 October 2026: “you can continue now”, in response to the explicit brief/scope approval request.

Approval requested: retain the existing local single-operator architecture, formalize its requirements and documentation, and include the proposed recovery and enabled-period behavior in the first release.

The approved scope guides the PRD, TRD, implementation tasks and readiness review. Historical implementation observations above remain a baseline snapshot; ongoing status belongs in `06_CURRENT_STATE.md` once created. Approval does not waive live verification or release gates.

## 29 October interaction and unlink extension

User requested search inside the dropdown, modern foreground folder selection and written duplicate criteria. Follow-up explicitly confirmed both account unlink and individual group link removal. Saved files and records remain; group folder ownership stays reserved, pending work held, active searches cancelled. Account unlink requires ready remote connection and explicit confirmation; no logout is performed during development against the real account.

## 29 October folder layout and activity refinement

User authorized flat live files, date-range-only subfolders named for selected dates, group display without appended internal codes, Browse speed/stability improvements, separate activity page and installer default Downloads/client-name destinations. Interpreted final point as default download location, not installation program directory. Old files and already accepted layouts remain unchanged; same-group dedup may still reference an older copy outside a newly requested range folder.


### Staff installation data rule, 5 November

The operator explicitly accepts retained pilot data on their computer. New staff installations must start with empty local state and their own WhatsApp link. Distribute the verified installer containing program files and clean defaults. Upgrade preservation continues to protect each operator's existing local data.

### Desktop updates and range request history

The operator requested in-app access to future updates without uninstalling and a shorter older-download section. Keep coordinator-managed distribution and upgrade the Desktop edition in place, retaining each operator's settings and data. Keep older range requests available without extending the Overview page.

For office distribution, the operator requested removal of pilot branding and the test-only destination restriction. The desktop edition continues its existing upgrade line and permits regular validated client folders.

## Group-specific sender blocking, 28 November

The operator requested blocking downloads from particular phone numbers only in selected groups. Each configured group has its own editable list. Rules apply to unsaved files in live collection, recovery, explicit history and retries. Full international numbers are required. If sender identity cannot be verified for a group with a list, hold the file for review. Saved files remain at their original destinations.

## Office support diagnostics, 1 December

The operator reports unexpected WhatsApp disconnections, an unresponsive Connect button after disconnect, and duplicate invoices on a separate staff computer. The operator authorized diagnostic logs at \\plusone-server\DCSWRepository\Whatsapp downloader logs for troubleshooting. Keep local rotating copies, record structured connection and download evidence and show the computer's support ID and sharing result. Client content and login secrets remain excluded. Diagnose actual duplicate and disconnect causes from the affected computer's evidence.

## Readable attachment filenames, 2 December

The operator requested original downloaded filenames with a short optional uniqueness code. New files preserve the safe original basename with a five-character alphanumeric suffix before the extension. Existing names, group destinations and byte-based duplicate rules are retained. Activity shows the original and saved names for comparison.
