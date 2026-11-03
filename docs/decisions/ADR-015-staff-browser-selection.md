# ADR-015: portable browser selection and installed launchers

3 November 2026, user-reported staff installation failure. The second screenshot shows a real Code0 browser launch error; the first shows a duplicate raw Node start.1.6.4 fixed orphan-parent identity only. The previous operator repair also set a local Chrome path, which was intentionally excluded from clean installer payloads.

Automatic mode now discovers installed Chrome before Edge. Explicit config paths remain authoritative, and valid WHATSAPP_BROWSER_PATH source overrides remain compatible. There is no browser download, security-policy change or silent deletion/reset of a saved profile. A changed browser may need normal QR linking.

The connection panel lists Automatic and detected installed Chrome/Edge. The local token/host/origin-protected API accepts enum IDs only, resolves paths internally and atomically persists only browserExecutable in the private config, preserving other settings. It rejects changes while ready, connecting, syncing, QR, unlinking, closed or a connection attempt is active. Normal Connect applies an edited selection; Use browser & connect also explicitly saves/retries. Custom pre-existing paths are shown generically without exposing paths or accepting arbitrary executables through HTTP.

Code0 launch and Windows1260 policy-block errors have separate guidance. A policy block requires administrator resolution, not bypass flags. Automatic failures remain visible rather than trying unrelated executables or discarding login data.

Packaged CMD entry points delegate to the same native mutex/launcher used by shortcuts. Direct source Node startup retains its single-instance database guard. Actual normal/Demo packaged CMD tests verify fresh start, duplicate PID preservation, Stop and retained DB. Normal fresh default configuration also reaches QR under bundled runtime without a custom path/environment override or account linking.

These fixtures and current-computer fresh-profile results are not verification of the affected staff PC. That pilot remains required before claiming cross-computer success. AppId, data root, schema5, ownership, files and queue are unchanged.
