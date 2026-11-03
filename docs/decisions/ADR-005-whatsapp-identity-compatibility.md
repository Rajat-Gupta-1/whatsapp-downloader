# ADR-005: read group descriptors and normalize detached message identities

Status: implemented and fixture-verified, 29 October 2026. Live group discovery and bounded history reads verified; attachment acceptance remains in progress.

Context: the linked account reached ready, but the pinned whatsapp-web.js 1.34.7 `getChats()` returned the minified error `r`. The upstream [issue](https://github.com/wwebjs/whatsapp-web.js/issues/201845) and [proposed fix](https://github.com/wwebjs/whatsapp-web.js/pull/201850) describe serialized message keys moving from `_serialized` to `$1`. Read-only local diagnostics confirmed that selected cached message IDs expose the new field. The installed group serializer also reads last-message keys and participant metadata, which this product does not need for discovery. Version 1.34.7 remained the published latest version when checked; no dependency or unreviewed fork was installed.

Decision: keep compatibility code in the WhatsApp adapter. Discover only group ID/title descriptors from the existing page's chat collection. Resolve history descriptors by the selected exact full group ID, construct the library's GroupChat wrapper and retain its public finite `fetchMessages` calls. Normalize either serialized field on detached Node message wrappers for events, history and get-by-ID. Reject conflicting string identities; never derive identities from names, captions or invoice content.

The adapter does not change page stores, prototypes, security controls, session contents or vendor source. Group discovery does not serialize message bodies or fetch participant lists. Full group IDs still determine immutable folder mappings; display names only support operator selection. History limits, identity validation, monitoring eligibility and checkpoint rules are unchanged.

Verification: TC-ID-001–005, existing history/download/API tests, and live discovery/manual history reads for two explicitly selected test groups. Earlier attachments remain excluded because monitoring was not configured when they arrived. Real format/duplicate/downtime/pause/restore acceptance remains separate.

Consequences: the small read-only descriptor function depends on the upstream page collection and requires maintenance if that interface changes. It fails rather than inventing an ID or silently routing by title. Reassess when a maintained upstream release includes an equivalent fix; changing a dependency still requires compatibility and security review.
