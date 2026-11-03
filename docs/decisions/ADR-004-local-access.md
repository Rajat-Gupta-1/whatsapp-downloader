# ADR-004: Windows account and loopback access boundary

Status: accepted single-operator scope, 28 October 2026.

Decision: retain loopback binding, exact host/origin checks, per-run API token and browser CSP. No registration or role system is needed. Store the saved browser profile and SQLite backups in private local state and exclude them from source control.

Trade-off: another process under the same Windows user can access this data. This is a trusted local application, not a multi-tenant security boundary. Network access, staff accounts or cloud storage would require a new architecture/security review.
