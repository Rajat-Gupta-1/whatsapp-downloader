# How duplicate documents are identified

This describes the implemented collector; no new classification feature is implied. Requirement PRD-FR-029; code attachment-downloader.js and DownloadStore.contentMatches/addMessage.

1. **Same message:** the full WhatsApp message ID is unique in the local database. Replayed events and repeated history scans reuse that row instead of creating a second queue entry. A failed row uses explicit Retry; it is not silently reset by a rescan.
2. **Same file content:** after downloading, SHA-256 is calculated over the original decoded file bytes. The lookup combines the exact group ID, content hash and a previously saved outcome.
3. **Same group only:** equal bytes sent in two different groups produce separate physical copies. Client names, matching group titles or matching folder names never authorize cross-group deduplication.
4. **Validate the earlier copy:** the original saved path must exist under that group's recorded current/previous root, pass containment/link checks and hash to the same value when read again. A missing or modified original does not qualify; a newly received available copy is saved again.
5. **Names do not decide:** identical bytes under a different filename are duplicates within a group. Different bytes with the same filename are retained independently; deterministic message-based names and atomic publication prevent overwrite.
6. **Remapped folders:** a valid original in the same group's older destination still qualifies. The duplicate record points to that actual original path; no file is moved. All old/current roots stay reserved to the group.
7. **Crash retry:** if publication completed before success was recorded, the deterministic destination is reused only when its content hash matches. Conflicting content is rejected, not overwritten.

These are content-fingerprint checks, not invoice-number, amount, date, OCR, semantic or visual checks. The same invoice rescanned, photographed again, compressed or edited may have different bytes and be saved again. Identical byte content receives the same SHA-256 fingerprint; the app relies on that cryptographic fingerprint rather than a business assessment of duplicate invoices. An already successful message row is not automatically redownloaded merely because its file was later deleted.

Verification: TC-DL-001–003/007–008, TC-FOLDER-001–003, LIVE-002 prior real-file tests and UI-AUTO-001 fictional checks. No source attachment needs to be inspected to explain this policy.
