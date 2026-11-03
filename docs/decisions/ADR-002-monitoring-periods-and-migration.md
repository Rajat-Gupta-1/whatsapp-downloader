# ADR-002: retain eligibility through durable monitoring periods

Status: selected implementation design under approved recovery scope, 28 October 2026.

Context: a single overwritten enabledAt value discards earlier eligible intervals after a pause. Previously accepted queued attachments must survive restart and pause/resume.

Decision: store half-open [start, end) periods in WhatsApp seconds. Pause closes an open period; resume creates another. New rows require eligibility in a known period. Existing accepted rows retain eligibility, but downloads wait while their group is paused. At most one period per group is open.

Migration: snapshot the existing database consistently, verify integrity, transactionally seed only the known currently enabled period and keep all legacy download records/mappings. Earlier paused history cannot be reconstructed. Reject unknown future schema versions.

Consequences: old pending work is retained, timestamps have one-second precision, and historical period loss is stated rather than guessed. The prototype's previous skipped-on-pause behavior changes deliberately to satisfy PRD-FR-010.
