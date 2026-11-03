# ADR-001: retain the local single-process stack

Status: accepted within the user-approved local scope, 28 October 2026.

Context: one operator and an existing Node/SQLite/browser implementation. A hosted service or frontend framework introduces deployment, authorization and maintenance work without a confirmed need.

Decision: retain ES modules, native HTTP/node:sqlite, plain UI and installed Edge/Chrome. Keep the unofficial WhatsApp adapter isolated. No new runtime dependency is required for recovery.

Consequences: simple local operation and existing components are preserved; Windows/browser restrictions and WhatsApp compatibility remain release risks. A paid API or hosted architecture would require reviewing whether it supports the user's existing groups.
