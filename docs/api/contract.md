# Local API contract

Base: http://127.0.0.1:<configured port>. Exact Host/Origin and X-Inbox-Token required for API requests. JSON POST bodies are limited to 16KB. No public/file/session endpoint or CORS. Errors return JSON error, normally 400; access errors 403; unknown routes 404.

| Method/path | Input | Outcome |
| --- | --- | --- |
| GET /api/state | None | Connection/demo/default root; configured/discovered groups; totals/latest 100 downloads; recoveryRunning; historyImports/historyImportAvailable/timeZone/historyToday/historyImportLimit. Group/download destinationPath resolves retained legacy defaults where necessary. |
| POST /api/connect | {} | 202; connection proceeds asynchronously |
| POST /api/groups/refresh | {} | Account groups; requires connection |
| POST /api/groups/save | groupId, clientName, enabled boolean; folderPath (required for new group, optional existing); optional preserveMonitoring boolean | Exact discovered new ID; existing folder validated against protected/linked/current/past ownership; transactional mapping and periods. preserveMonitoring=true preserves current server monitoring state when editing settings, ignoring stale enabled values. Explicit pause/resume omits it. Destination changes pin old queued/file paths and move no files. |
| POST /api/folders/choose | {} | Native Windows folder picker on operator click, returns folderPath or null on cancel; does not save a mapping |
| POST /api/downloads/retry | messageId | Requeue failed record in enabled group; retain accepted destination |
| POST /api/folder/open | configured groupId | Open only validated current group folder on Windows |
| POST /api/recovery/run | {} | 202 when connected; start/coalesce automatic-period recovery |
| POST /api/history/import | groupId, startDate, endDate (YYYY-MM-DD) | 202 with persisted importId for an enabled group; source ready required; inclusive message dates in configured timezone; finite scan cap and pinned destination |
| POST /api/history/retry | importId | Requeue only failed/incomplete scans with their original dates/destination and current configured cap; accepted failed downloads use separate download retry |
| POST /api/history/cancel | importId | Cancel queued/scanning search; already accepted files remain |
| POST /api/demo/send | sample groupId, optional sameContent | Demo only; unavailable in real mode |

Recovery checkedThrough and import since/before are Unix seconds; lastAttemptAt/lastCheckedAt and import createdAt/updatedAt are milliseconds. Explicit import interval is [since,before), derived from inclusive calendar dates. Today ends at request-time complete seconds. Invalid/reversed/future/skipped dates fail validation.

Import statuses: queued/scanning/checked/incomplete/failed/cancelled. Per-job matched/saved/duplicate/pending/failed totals describe linked download rows. Checked means exposed history crossed the lower boundary and eligible rows were queued; it does not promise exhaustive WhatsApp history or successful file downloads. Incomplete/failed normal scans preserve earlier coverage checkpoints. Explicit jobs never change ordinary periods/checkpoints. Connection loss/pause retains queued jobs; restart requeues interrupted scans.

## Confirmed unlink and picker update

POST /api/account/unlink {confirm:true}: requires ready remote source; remote logout and verified scoped auth cleanup; retains settings/files/records, clears discovery/media cache and suppresses automatic reconnect. POST /api/groups/unlink {groupId,confirm:true}: disable/close period, retain originals/queue/ownership, cancel active date searches, hide active group. Neither endpoint removes files or membership. Re-add existing unlinked ID through groups/save opens a new period. GET state lists only active links but retains download outcomes. folders/choose rejects concurrent picker requests; native lifetime 300 seconds, browser timeout 310 seconds.

## Layout/default/activity refinement

GET /activity and /activity.js are allowlisted token-protected-app assets; they never expose arbitrary files. GET state includes suggestedClientFolderRoot, job/download relativeFolder; ?view=overview returns an empty downloads list to reduce the overview payload. Default state retains latest rows. POST folders/suggest {clientName} returns a sanitized default under installed Downloads without creating it. groups/save may send useSuggestedFolder=true with the exact server-generated folderPath; only this path may be created when absent, after ownership/protection validation. Typed/Browse custom paths still require existing folders. Job/download layout uses empty for new normal acceptance, range name for new explicit requests, null for legacy month retention.

1.5 extension: GET /api/state exposes historyMaximumDays=91, windowsStartup {available,enabled,registered,detail}; download entries include automaticRetryCycles/nextAutomaticRetryAt. Optional state?view=activity&status=failed|pending|saved|duplicate returns latest100 matching rows, rejects unknown values (bound SQL). POST /api/app/startup {enabled:boolean} changes this installed operator's own preference/entry; no arbitrary path/key/command parameters. Existing local Host/Origin/token/strict JSON applies. POST connect resumes automatic connection, confirmed account unlink suspends it. No remote updater/startup service or exported session route.
