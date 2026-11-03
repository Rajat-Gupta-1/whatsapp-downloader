# ADR-011: security/adverse-behavior review, 30 October 2026

Status: user authorized security testing, remediation and a report. Scope remains one operator/trusted Windows computer, no new remote/multi-user authentication. No dependency or schema change.

Security regression tests first reproduced stale network publication after stop/disconnect, retry-budget loss on disconnect, permissive request/media metadata and duplicate-lookup directory creation. Preserve original baseline TAP rather than rewriting it as passed evidence.

API: after existing host/origin/token/method checks, POST requires application/json and a JSON object under 16 KiB counted by bytes. Generic malformed-JSON errors avoid echoing request snippets. Optional boolean flags and config suggestion flags must be real booleans. Invalid requests cannot trigger connection/native dialogs/logout or filesystem work.

Downloads: snapshot source sessionVersion for each attempt. Ready-boundary changes increment it; after async media work and on errors, stop/disconnect/version mismatch retains pending work and restores the attempt budget. Drop cached old-session wrappers before retry. Stale adapter message/auth/QR callbacks are ignored by client identity; history rechecks client/version after awaits, preventing old-session results from advancing coverage. Group pause/remap rules remain separate and unchanged.

Media: reject nontext filename/MIME/data and malformed base64 before publication. Use advertised rawData.size to reject known oversize files before download, then retain actual encoded/decoded limits. Advertised size may be absent/wrong and upstream buffers media, so this is a mitigation, not a streaming/memory guarantee. Duplicate original lookup is read-only, validates existing regular files/parents and never recreates deleted old folders.

Tests simulate filesystem errors and use harmless command-looking bytes without executing them. Browser fixtures assert text-only DOM rendering, not just reliance on CSP. Report separates native counts, leaf cases, browser checks, current-PC installer checks, static review and untested real scenarios. New security maintenance artifact is 1.3.1; 1.3.0 remains unchanged and does not contain these fixes.

Important trust limit: loopback plus a per-run token in served HTML defends against external websites/accidental cross-origin browser use, not hostile same-machine processes or other local accounts that can request HTML. A shared/untrusted machine requires a separately approved stronger authentication/IPC design. Invoices are not malware scanned/encrypted by this app; no file is executed automatically. Keep these residual risks visible rather than silently broadening scope.
