# Group search, selected folders and historical dates

Authorized 29 October 2026: searchable group dropdown, explicit folder assignment and legacy downloads by date range. Operator confirmed existing group destinations may change while old files stay put. Requirements: PRD-FR-003/009/023–025, BR-001/002; architecture: [ADR-008](decisions/ADR-008-selected-folders-and-range-imports.md).

## User flow

Search by group name, configured client label or exact group ID. Select the exact account group. For a new group, browse/paste an existing folder and enter the client label; save creates the mapping, not an automatic client-named folder. New live/recovery downloads are flat in the client root; new explicit imports use a YYYY-MM-DD to YYYY-MM-DD child. Earlier accepted work retains its old layout (ADR-010). Equal/nested folders belonging to another group are rejected.

For a configured group, use Edit folder or select it in the form. Save updates the destination for future work without changing monitoring status, moving files or redirecting already accepted downloads. Previous roots remain owned by that group and visible on prior activity/import records. Pause/resume remains a separate action.

Download older files selects an enabled configured group and inclusive From/Through message dates in the displayed timezone. Submitting persists an explicit job/destination before scanning. Pre-monitoring/former-pause dates are allowed only through that job. Today includes complete seconds at request time. Invalid/reversed/future ranges are rejected. UI shows queued/scanning/available-range checked/incomplete/failed/cancelled plus matched/saved/duplicate/pending/failed totals and destination. Retry rechecks a bounded window; Cancel stops searching, keeping accepted files. Normal recovery and period rules remain unchanged.

WhatsApp may expose too little history or expired files. The configurable maximumHistoryImportMessages cap defaults to 10,000 recent messages; older ranges may be outside that window. No claim of exhaustive account history or invoice-content date matching is made.

## Migration and operational safety

Version-1/legacy SQLite state upgrades transactionally to version 2 only after a verified consistent snapshot. Existing data/paths/checkpoints/periods survive; no source attachments are moved. Before mapping changes, record unresolved old file destinations using the known old root, not guessed historical locations. Latest installer candidate is 1.3.0/schema 4; earlier versions/backups remain separate. Rollback to 1.2 requires matching pre-v4 state. Never run the old application against schema 2.

Backups must include private state and every current/historical group folder, including folders outside the configured default root. Source vs installed roots remain independent. A folder picker opens only after the operator clicks Browse; typed paths remain available if that system dialog cannot run. It uses no execution-policy override. Automated checks inject a fixture picker and use temporary data; they never display a native dialog or access real account files.

## Verification

New native checks cover remap during a queued download, retained originals/dedup across own old/new roots, equal/nested/linked/protected rejection, legacy destination materialization, version-1 backup/restore and failed-v2 rollback, date/DST boundaries, explicit-only imports, invalid identities, incomplete/repeated jobs, paused/cancelled/interrupted requests and serialized history reads. API fixtures test authenticated picker/import/folder requests. Hidden browser checks exercise search/no-match, chosen folders, import status and remap at desktop/narrow widths.

Installer rebuild/privacy/lifecycle evidence and actual test counts are recorded in [verification](testing/verification.md)/[current state](06_CURRENT_STATE.md). The source backend was stopped before any real database upgrade; native fixtures and browser QA use temporary data. Real historical availability/native folder dialog and second-PC linking remain operator UAT; never substitute demo results for those.
