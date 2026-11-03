# ADR-006: narrow declared-type media download fallback

Status: implemented; fixture and selected live photo verified, 29 October 2026.

Context: PDF/Excel downloads succeeded, but a selected photo failed with the minified error `t`. The [upstream issue](https://github.com/wwebjs/whatsapp-web.js/issues/201908) and [proposed fix](https://github.com/wwebjs/whatsapp-web.js/pull/201914/files) identify missing declared MIME type when calling WhatsApp's download manager. Read-only local diagnostics confirmed a resolved image with available download metadata. The first local fallback attempt also exposed an incorrect progress-callback parameter; it was corrected to the inspected `downloadQpl` contract before the successful live retry.

Decision: retain the library's normal download first. Only its exact minified `t`/`t: t` failure invokes an adapter fallback using WhatsApp's existing download manager with the message's declared MIME type and progress callback. Resolve the exact message ID and revalidate the full destination group ID before accessing media. Return unavailable for missing/reuploading media or HTTP 404; propagate other failures through the existing bounded retry queue. Do not guess MIME type from filenames or implement custom decryption.

The fallback changes only detached Node message methods. It does not patch page stores/prototypes, vendor files or security controls; it sends no messages and uploads no files. Eligibility, maximum decoded size, per-group hash checks and atomic file publication remain in the existing downloader. Its existing buffering limitation still applies.

Verification: TC-MEDIA-001–004, native regression and actual selected photo retry. The failed photo subsequently saved with zero remaining failures; additional photos saved during downtime recovery and queued pause/resume. Other media formats beyond the tested PDF/XLSX/JPEG remain supported by design rather than exhaustively live-verified.

Consequence: this is a narrow maintenance boundary for the pinned integration. Reassess alongside ADR-005 when upstream publishes a maintained equivalent; preserve the normal successful path and ordinary-error behavior when replacing it.
