# Security and unintended-behavior test report

**Date:** 30 October 2026, Asia/Kolkata. **Tested application:** Client Invoice Inbox **1.3.1**, SQLite schema 4. **Requested by:** operator, for security testing and a record of tests performed.

**Result:** listed automated controls pass after remediation. The review found and fixed unintended behaviors. This is a scoped engineering review, not an independent penetration-test certification or a guarantee that every attack/failure is impossible. Production/broad-release readiness remains NOT READY while the operator/clean-PC acceptance gaps below remain.

## 1. What was tested

| Evidence | Actual result |
| --- | --- |
| Native regression/security run | **147 passed, 0 failed, 0 skipped**; Node counts include one matrix container, so 146 individual leaf tests |
| Added native security coverage | 74 runner results, including 53 HTTP/input cases + their container and 20 file/session/state cases; prior 73 regressions retained |
| Browser injection checks | SEC-UI-001/002 passed; group names/client labels/filenames/errors stayed literal text, with no injected elements or script execution |
| Browser regression | Search/keyboard, folders/remap, flat/range paths, duplicates, pause/recovery, separate activity, responsive layouts, fictional unlink/reconnect and API rejection passed |
| Dependency advisory audit | 0 info/low/moderate/high/critical reported; 146 dependency entries including optional entries; this is advisory-database coverage, not a proof of package safety |
| Tool/runtime identity | Valid Authenticode with expected publishers for Node, ISCC and Windows C# compiler; hashes recorded below |
| Distribution privacy/integrity | 5,273 allowlisted files audited; no source sessions/invoices/SQLite databases/operator config/profile artifacts or filesystem links in payload |
| Installed lifecycle | Current-PC isolated install, all 5,273 installed hashes, bundled startup, reinstall and uninstall/data-retention checks passed |
| Local-state performance | 20 groups/1,000 rows, 20 requests; p95 **8.28 ms** vs target 500 ms, Windows x64/Node v24.22.1; no live downloads in this fixture |
| Source/payload/artifact consistency | Final check recorded in project verification/current state; installer hash below identifies the tested candidate |

## 2. Test boundaries and data protection

Automated application tests used temporary databases, fictional group IDs/labels and synthetic attachment bytes. They did not use the operator's .local/.demo data, saved WhatsApp session, real invoice folders or attachment contents. Native helper tests used --verify without showing its window. A harmless command-looking text file was saved as test data; it was never executed. Disk-full and permission errors were injected in the isolated worker, not created by filling a real volume or changing its permissions. No real account unlink, group removal, WhatsApp messages, security-policy change or invoice upload was performed for testing.

The package audit sent dependency metadata to the package-registry advisory service; no client files/session secrets were submitted. Static review examined app code, launchers, installer and locked package declarations. It did not constitute a manual audit of every line in every third-party dependency or WhatsApp's remote JavaScript.

Source-only snapshot: .local/code-backups/security-review-2026-10-30. Operational state was excluded. Raw evidence under ignored test-results/security-2026-10-30 is engineering evidence, not part of the distributed app. The attached [CSV](SECURITY_TEST_CASES_2026-10-30.csv) and Appendix A list every final native test result.

## 3. Findings and remediation

Severity describes this local, authenticated, trusted-host scope; it is not a formal CVSS assessment.

| Finding | Severity / initial behavior | Fix and verification |
| --- | --- | --- |
| SEC-FIND-001 publication after stop/disconnect | Medium integrity: a media request completing after collection stopped or disconnected could still publish; interrupted attempts could exhaust the retry budget | Recheck stop/readiness/session epoch after awaits and on errors; retain pending work, restore its attempt budget and drop stale cached wrappers. SEC-DL-001/002/005/006 pass |
| SEC-FIND-002 permissive action request shapes | Low–medium robustness, authenticated only: null/array/scalar bodies or wrong content types could start a connection; string boolean flags were accepted ambiguously | Require bounded application/json objects and real booleans before actions/side effects; generic malformed JSON errors. SEC-HTTP-019–028, SEC-INPUT-2/3/4 and config checks pass |
| SEC-FIND-003 malformed media metadata | Medium integrity: invalid base64 was decoded permissively; an object-valued filename could produce a file before SQLite rejected the metadata, leaving unrecorded output | Validate filename/MIME/base64 types and encoding before publication. SEC-DL-100–104 pass. Known oversized metadata now blocks download before it starts (SEC-DL-008); actual byte limits remain |
| SEC-FIND-004 duplicate lookup created directories | Low unintended side effect: checking a missing old copy recreated its deleted month directory | Original lookup is read-only; only existing safe regular files qualify. SEC-DL-003 and SEC-FS-004 pass |
| SEC-FIND-005 stale session callbacks/history | Review-detected hardening risk: old callbacks or history work could affect a later ready session | Client identity guards for callbacks and source sessionVersion checks around history/download awaits. SEC-STATE-001/002 and session-switch regression pass. No real cross-account incident was observed or claimed |

The initial targeted before-fix run contains **64 runner results: 48 pass, 16 fail** (15 failing leaf cases plus their matrix container). Its original TAP is retained. The final full run contains 147 results and all pass. Test-development synchronization was corrected once to observe an intermediate session transition before automatic retry, and an intentionally blocked fixture run was stopped; these harness events are not presented as application vulnerabilities or passing runs.

## 4. Controls exercised

| Area | Scenarios and verification |
| --- | --- |
| Access/CSRF/DNS rebinding | Missing/empty/wrong/short/long/nonhex tokens; tokens in cookies/query; foreign/null/other-loopback origins; foreign/alias/suffix Host headers; per-instance token rotation; exact loopback listener; no CORS access |
| HTTP/actions | Unsupported GET/PUT/DELETE/OPTIONS, malformed/oversized/null/array/scalar JSON, wrong/missing content type, unconfirmed/string-confirmed unlink, unknown groups/paths, real-mode demo route denial, no side-effect counters after rejected requests |
| Private resources | Direct requests for configuration, SQLite, session Cookies, source, installer, executable output, manifest and literal/encoded traversal paths fail; no arbitrary file endpoint |
| Browser injection | Script-looking titles/labels/filenames/errors render as text on group dropdown, group rows, connection detail and activity. No added img/svg nodes or executed marker; CSP/no-store/nosniff/referrer/frame protections checked |
| SQL/data boundaries | SQL-looking client labels round-trip as literal bound data; hostile retry IDs cannot modify tables; malformed/conflicting mappings fail without changing group state |
| Client isolation | Full-ID routing, unknown/private/outgoing/status messages, same-name groups, same content across groups, current/past/nested folder conflicts, retained ownership after remap/unlink, junction rejection and pinned accepted destinations |
| File integrity | Unsafe/reserved/traversal/control-character filename corpus; same-name differing bytes; exact-byte group-local dedup; actual original rehash; missing/modified original behavior; atomic no-overwrite publication and crash retry |
| Failure side effects | Simulated disk-full and publication permission errors leave no staging/final files and report failure. Conflicting preexisting target stays unchanged. Missing duplicate folders are not recreated. Passive command-looking bytes are not executed |
| Recovery/history | Finite history caps, foreign identities, paused/old message periods, overlapping checkpoints, partial/enqueue failures, retained failed coverage, explicit date authorization/range/DST, retry/cancel/pause/restart and original destinations; old-session history rejected |
| Lifecycle/unlink | Shutdown/disconnect/session replacement retains pending work; no post-stop publication. Confirmed fake account logout is remote-first/scoped; offline/unexpected-profile/remote failure retained safely; group unlink preserves queue/files/ownership and closes periods |
| Defaults/native picker | Suggested folders create nothing before Save; exact validated Downloads/client suggestion only; arbitrary/default-mismatch and cross-group conflicts fail. Picker requests serialize, cancel returns null, helper cache and native COM configuration work without displaying UI |
| Storage/upgrades | Configuration compatibility, numeric/boolean validation, consistent pre-migration backup/integrity, transactional rollback, future schema rejection, retained old layout/records and stopped-copy recovery fixtures |
| Packaging | Clean allowlist/profile/link rejection, locked runtime dependencies, valid expected tool publishers, manifest/checksum match and isolated retained-data install/reinstall/uninstall. No target services/autostart/security bypass introduced |

## 5. Tested installer and tool identities

Historical artifact: ClientInvoiceInbox-Setup-1.3.1-x64.exe and its checksum were verified for this dated review. Obsolete installers were removed at the operator's request on2 November2026. Use the latest candidate identified in [current state](../06_CURRENT_STATE.md); this report's hashes/results remain historical evidence. Older1.3.0 did not contain these fixes.

- Installer size: **29,985,195 bytes**.
- Installer SHA-256: **3c5f03693e2c247855dd96b86fcd18ac9f1b3c0a5f0e545bbed8c9a6f79f54a6**.
- App/native helper: unsigned test-candidate application code. A valid compiler/runtime signature does not sign the generated app/helper.
- Installed lifecycle used its own temporary demo data and bundled Node 24.22.2, with global PATH restricted to System32. Reinstall/upgrade preservation here is an isolated reinstall check plus separate schema-migration fixtures, not a certified old-version/clean-PC deployment.

| Tool | Observed publisher | Authenticode | SHA-256 |
| --- | --- | --- | --- |
| ISCC.exe | CN=Pyrsys B.V., O=Pyrsys B.V., S=Noord-Holland, C=NL | Valid | e0f9f1dc32032650c6629f6dee41eb6d20ba140e4e3c07c25d8a24f9ba781644 |
| node.exe | CN=OpenJS Foundation, O=OpenJS Foundation, L=San Francisco, S=California, C=US | Valid | 1c331340fa6cac5e4294725959070a143fa0507195a78ad77eed7943f719aac9 |
| csc.exe | CN=Microsoft Windows, O=Microsoft Corporation, L=Redmond, S=Washington, C=US | Valid | eca02e6b15cde93009a59a3d129d5a77fb5008f2e1cf62cf573b6737c747ecc3 |

## 6. Important residual risks and scenarios not verified

1. **Untrusted local processes/accounts are outside the trust model.** Loopback is reachable by other local processes. The per-run token is in served HTML, so a process/local user able to request that HTML can obtain it. This is a cross-origin browser defense, not Windows-user authentication, encrypted storage or isolation from malware. Do not treat this app as safe for an untrusted/shared host without a separately approved stronger boundary.
2. **Attachments are not malware scanned by the app.** PDFs, Office macros, scripts and archives may be dangerous when an operator opens them. The tests prove the app's passive-save behavior for fixtures, not that received documents are harmless. Archives are not extracted or executed automatically.
3. **The WhatsApp session grants broad account access.** Protect private session/state/backups. The unofficial library and WhatsApp Web can change independently; zero advisory hits cannot prove their safety. Browser updates, Windows policies and upstream network behavior were not exhaustively penetration tested.
4. **Resource exhaustion is not eliminated.** Known oversize metadata is blocked before download; missing/false size metadata can still reach an upstream full-buffer media download. Extreme attachments, queue/history growth, unlimited long-term storage, a full host or malicious local traffic may interrupt operation. No heavy denial-of-service/filling-disk test was run on this working computer.
5. **Trusted filesystem race assumptions remain.** Path/link checks handle seeded attacks and normal changes. They are not protection against privileged/same-user malware repeatedly replacing directories between checks. Network shares, unusual filesystems, EFS/AV interference and every storage/controller failure were not certified.
6. **Manual assignment matters.** The app cannot infer which real client a selected group or an existing unmanaged folder belongs to. Metadata/old ownership checks prevent app-managed overlap, not an operator choosing the wrong real-world client/group or starting with already mixed documents.
7. **Real/manual UAT remains open.** Visible native Browse speed/focus/Cancel, real logout/relink, newly tightened media checks on all real formats, actual new flat/range output, unavailable/truncated WhatsApp history and final operator backup review need participation. No real account was logged out for this review.
8. **Independent clean-PC/public distribution remains unverified.** Second-computer linking, interactive wizard, code signing/registration and broad release acceptance remain pending. Uninstall deliberately retains private data/session; computer retirement needs intentional unlinking and separate retained-data handling.
9. **Physical failures and exhaustive adversarial work were not performed.** Power cuts, OS/kernel compromise, full independent third-party source audit, malware reverse engineering, remote account takeover, all Unicode/protocol permutations and every possible race cannot be certified by this run. No legal/compliance certification is implied.

## 7. Reproduce the isolated checks

Run from the project root; these scripts use temporary fixtures:

~~~powershell
node --test --test-reporter=tap
node scripts/verify-control-panel.js --security
pnpm audit --prod --json
node scripts/measure-state-performance.js
node scripts/verify-windows-installer.js dist/ClientInvoiceInbox-Setup-1.3.1-x64.exe
node scripts/check-documentation.js
~~~

The installer lifecycle script refuses to replace an existing non-test installation. It retains its isolated fixture data for evidence and removes its test registration/shortcuts. Do not point test fixtures at real client/state/session directories.

## 8. Evidence files

- Before fixes: test-results/security-2026-10-30/before-fixes.tap.
- Final native run/summary/cases: native-tests.tap, native-summary.json and case-results.json in the same ignored directory.
- Browser checks: browser-checks.txt; screenshots use fictional data under test-results.
- Audit/tool/performance/installed lifecycle: dependency-audit.json, tool-signatures.json, state-performance.json, installer-lifecycle.json.
- Source/installer consistency and operational restart outcome: project verification/current state. Actual source invoices/session were not used by automated tests.
- Human-readable native list: [CSV](SECURITY_TEST_CASES_2026-10-30.csv) and Appendix A below. Counts do not include imagined/unexecuted scenarios.

## Appendix A — every final native runner result

The matrix container is explicitly identified. Other rows are individual test cases; some exercise several input variants.

| # | Result | Test |
| --- | --- | --- |
| 1 | PASS | same file sent to two client groups produces independent physical files |
| 2 | PASS | repeated content is skipped only within its own group; repeated events are idempotent |
| 3 | PASS | different content with the same original filename never overwrites |
| 4 | PASS | unmapped groups, direct chats, old messages, and paused groups are ignored |
| 5 | PASS | outgoing attachments use their destination group |
| 6 | PASS | transient failures retry; permanent failures can be retried manually |
| 7 | PASS | missing duplicate source files are saved again |
| 8 | PASS | crash after file publication is recovered without writing another file |
| 9 | PASS | recovered messages are blocked if WhatsApp returns a different group identity |
| 10 | PASS | oversized files fail without being published |
| 11 | PASS | renaming a group or client keeps its original folder and monitoring start time |
| 12 | PASS | a group paused during a download cannot publish that attachment |
| 13 | PASS | recovery can accept a message from an earlier enabled period but not from the pause |
| 14 | PASS | history grows a finite window until it crosses the lower timestamp boundary |
| 15 | PASS | short, empty, same-second and capped histories report incomplete |
| 16 | PASS | history rejects a different chat or a foreign message before queueing |
| 17 | PASS | old configuration receives recovery defaults and explicit invalid bounds are rejected |
| 18 | PASS | control API enforces local access and accepts only account-discovered group mappings |
| 19 | PASS | legacy migration preserves records and produces a valid restorable pre-migration snapshot |
| 20 | PASS | periods exclude intentional pauses and retain earlier enabled intervals across resume and rename |
| 21 | PASS | unsupported future schema and failed migrations leave the old data intact |
| 22 | PASS | version-1 upgrade snapshots existing records and adds folder/import metadata without inventing paths |
| 23 | PASS | a failed version-2 migration rolls back new columns and retains the version-1 checkpoint |
| 24 | PASS | distribution audit hashes an allowlisted payload and rejects private data or developer extras |
| 25 | PASS | distribution audit rejects portable links and machine-specific defaults |
| 26 | PASS | vendor protocol session source is permitted but browser profile artifacts are rejected |
| 27 | PASS | only clean defaults and expected program assets are distributed |
| 28 | PASS | folder and historical API requires explicit scoped requests and retains old destinations |
| 29 | PASS | folder helper prepares once and verifies native COM options without opening a dialog |
| 30 | PASS | Downloads default resolves redirected folders and falls back without changing the registry |
| 31 | PASS | destination changes pin accepted work, retain old files and deduplicate across own previous destinations |
| 32 | PASS | current, historical, nested, linked and protected destinations cannot be shared |
| 33 | PASS | remapping a legacy group materializes old record paths without moving files |
| 34 | PASS | only an explicit range accepts legacy files; imports preserve periods/checkpoints and remain idempotent |
| 35 | PASS | incomplete range scans retain exposed files and truthful outcomes; retry and cancellation persist |
| 36 | PASS | foreign identities and unapproved imports cannot bypass historical eligibility |
| 37 | PASS | interrupted explicit scans requeue after restart and retain their original destination |
| 38 | PASS | current pause retains the requested range and cancellation prevents acceptance after an in-flight scan |
| 39 | PASS | historical service rejects oversized history windows before accepting messages |
| 40 | PASS | new live files stay flat while requested date-range files use only the selected-range folder |
| 41 | PASS | accepted legacy rows keep their monthly publication path after the layout change |
| 42 | PASS | recovery queues missed files, overlaps checkpoints and deduplicates repeated same-second messages |
| 43 | PASS | incomplete history still queues exposed eligible files without advancing the checkpoint |
| 44 | PASS | partial enqueue failure retains checkpoint and retry does not duplicate earlier accepted files |
| 45 | PASS | recovery rejects foreign messages, preserves successful coverage on errors and continues another group |
| 46 | PASS | recovery excludes pre-monitoring and paused periods while accepting earlier enabled files after resume |
| 47 | PASS | concurrent triggers share one recovery run and disconnect retains the old checkpoint |
| 48 | PASS | automatic and explicit history requests share a serial browser queue and a failure does not block the next |
| 49 | PASS | inclusive message dates use configured calendar boundaries including DST |
| 50 | PASS | invalid, reversed, future and nonexistent calendar dates are rejected |
| 51 | PASS | installed first run creates private defaults and preserves edited settings across upgrades |
| 52 | PASS | startup options handle quoted data locations and reject invalid or unknown arguments |
| 53 | PASS | schema-3 layout upgrade snapshots accepted rows and preserves legacy layout as null |
| 54 | PASS | failed layout migration keeps schema-3 records and rolls back new metadata |
| 55 | PASS | backup creation failure aborts migration before schema mutation |
| 56 | PASS | unsafe and reserved Windows filenames become ordinary leaf filenames |
| 57 | PASS | same names have different folders and invalid group IDs are rejected |
| 58 | PASS | month folders use the configured timezone |
| 59 | PASS | junctions inside a client folder cannot redirect downloads to another client |
| 60 | PASS | SEC-DL-001 connection loss during media download retains pending work without publishing |
| 61 | PASS | SEC-DL-002 shutdown during media download cannot publish after stop was requested |
| 62 | PASS | SEC-DL-005 replacing a ready session blocks stale media and retains work for a fresh retry |
| 63 | PASS | SEC-DL-006 disconnect exceptions do not consume the last retry or discard accepted work |
| 64 | PASS | SEC-STATE-001 connection epochs change at ready boundaries but not harmless detail updates |
| 65 | PASS | SEC-STATE-002 history descriptor from a replaced session cannot be scanned |
| 66 | PASS | SEC-DL-003 checking a missing duplicate original never recreates its old directory |
| 67 | PASS | SEC-DL-100 invalid media encoding or filename cannot publish a file |
| 68 | PASS | SEC-DL-101 invalid media encoding or filename cannot publish a file |
| 69 | PASS | SEC-DL-102 invalid media encoding or filename cannot publish a file |
| 70 | PASS | SEC-DL-103 invalid media encoding or filename cannot publish a file |
| 71 | PASS | SEC-DL-104 invalid media encoding or filename cannot publish a file |
| 72 | PASS | SEC-DL-004 executable-looking attachments are saved as data and never executed |
| 73 | PASS | SEC-FS-001 disk-full write failure removes temporary output and records failure |
| 74 | PASS | SEC-FS-002 publication permission failure removes staging and never claims success |
| 75 | PASS | SEC-FS-003 conflicting content at the deterministic target is never overwritten |
| 76 | PASS | SEC-FS-004 modified duplicate originals are not trusted and are never overwritten |
| 77 | PASS | SEC-DL-007 hostile message metadata cannot create queued files |
| 78 | PASS | SEC-DL-008 advertised oversize attachments are rejected before downloading media |
| 79 | PASS | SEC-PATH-001 hostile filename corpus stays in one safe Windows leaf |
| 80 | PASS | SEC-HTTP-001 no token |
| 81 | PASS | SEC-HTTP-002 empty token |
| 82 | PASS | SEC-HTTP-003 nonhex token |
| 83 | PASS | SEC-HTTP-004 short token |
| 84 | PASS | SEC-HTTP-005 long token |
| 85 | PASS | SEC-HTTP-006 incorrect token |
| 86 | PASS | SEC-HTTP-007 foreign origin |
| 87 | PASS | SEC-HTTP-008 opaque origin |
| 88 | PASS | SEC-HTTP-009 other loopback origin |
| 89 | PASS | SEC-HTTP-010 foreign Host |
| 90 | PASS | SEC-HTTP-011 localhost Host alias |
| 91 | PASS | SEC-HTTP-012 spoofed suffix Host |
| 92 | PASS | SEC-HTTP-013 token in query is insufficient |
| 93 | PASS | SEC-HTTP-014 token in cookie is insufficient |
| 94 | PASS | SEC-HTTP-015 GET cannot unlink |
| 95 | PASS | SEC-HTTP-016 DELETE cannot mutate |
| 96 | PASS | SEC-HTTP-017 PUT cannot mutate |
| 97 | PASS | SEC-HTTP-018 CORS preflight not enabled |
| 98 | PASS | SEC-HTTP-019 malformed JSON |
| 99 | PASS | SEC-HTTP-020 oversized JSON |
| 100 | PASS | SEC-HTTP-021 null cannot start connection |
| 101 | PASS | SEC-HTTP-022 array cannot start connection |
| 102 | PASS | SEC-HTTP-023 boolean cannot start connection |
| 103 | PASS | SEC-HTTP-024 string cannot start connection |
| 104 | PASS | SEC-HTTP-025 wrong content type |
| 105 | PASS | SEC-HTTP-026 missing content type |
| 106 | PASS | SEC-HTTP-027 unconfirmed logout |
| 107 | PASS | SEC-HTTP-028 string confirmation rejected |
| 108 | PASS | SEC-HTTP-029 unconfigured group unlink |
| 109 | PASS | SEC-HTTP-030 real-mode demo route blocked |
| 110 | PASS | SEC-HTTP-031 unknown folder route cannot open arbitrary path |
| 111 | PASS | SEC-PRIVATE-1 private/traversal route /config.json |
| 112 | PASS | SEC-PRIVATE-2 private/traversal route /.local/inbox.sqlite |
| 113 | PASS | SEC-PRIVATE-3 private/traversal route /.local/session/session/Default/Cookies |
| 114 | PASS | SEC-PRIVATE-4 private/traversal route /src/main.js |
| 115 | PASS | SEC-PRIVATE-5 private/traversal route /installer/client-invoice-inbox.iss |
| 116 | PASS | SEC-PRIVATE-6 private/traversal route /dist/private.exe |
| 117 | PASS | SEC-PRIVATE-7 private/traversal route /../config.json |
| 118 | PASS | SEC-PRIVATE-8 private/traversal route /%2e%2e/config.json |
| 119 | PASS | SEC-PRIVATE-9 private/traversal route /BUILD_MANIFEST.json |
| 120 | PASS | SEC-HTTP-032 loopback and security headers |
| 121 | PASS | SEC-HTTP-033 tokens differ between server instances |
| 122 | PASS | SEC-HTTP-034 picker is serialized and cancellation creates nothing |
| 123 | PASS | SEC-SQL-001 SQL-like client labels remain literal data |
| 124 | PASS | SEC-INPUT-1 reject invalid or conflicting mapping |
| 125 | PASS | SEC-INPUT-2 reject invalid or conflicting mapping |
| 126 | PASS | SEC-INPUT-3 reject invalid or conflicting mapping |
| 127 | PASS | SEC-INPUT-4 reject invalid or conflicting mapping |
| 128 | PASS | SEC-INPUT-5 reject invalid or conflicting mapping |
| 129 | PASS | SEC-INPUT-6 reject invalid or conflicting mapping |
| 130 | PASS | SEC-INPUT-7 reject invalid or conflicting mapping |
| 131 | PASS | SEC-SQL-002 injected retry ID cannot alter database |
| 132 | PASS | SEC-HTTP-035 no unexpected pending jobs or download rows after negative matrix |
| 133 | PASS | Security HTTP access and unintended-action matrix (matrix container) |
| 134 | PASS | group unlink retains folders/records/pending work, closes periods and persists across restart |
| 135 | PASS | schema-2 upgrade produces a verified backup before adding durable link state |
| 136 | PASS | account unlink logs out remotely before scoped profile removal and permits manual reconnect |
| 137 | PASS | account unlink rejects offline and unexpected profiles, and retains local auth when remote logout fails |
| 138 | PASS | stopping closes the browser even when the library's legacy connection check is absent |
| 139 | PASS | identifier normalization accepts both field names and rejects conflicts without inventing IDs |
| 140 | PASS | detached messages retain full incoming/outgoing identities and media lookup uses the normalized ID |
| 141 | PASS | group discovery reads only descriptors and selected history lookup does not serialize other chats |
| 142 | PASS | group discovery rejects mismatched, malformed and duplicate returned identities |
| 143 | PASS | adapter retains bounded public history calls and normalizes returned message IDs |
| 144 | PASS | media compatibility preserves successful downloads and wraps each detached message once |
| 145 | PASS | minified media error retries with declared MIME type and exact attachment/group identities |
| 146 | PASS | ordinary media errors retain normal retry behavior without the MIME fallback |
| 147 | PASS | MIME fallback rejects a different group before downloading and preserves unavailable media |

## Final consistency and operational note

Final source check: all 26 application/browser files match the tested staging payload, and the EXE hash matches the report. Source snapshot inspected: 100 program/document/test/config-template files, no operational sessions/attachments/databases/dependencies. One own interrupted-test temporary directory was removed after checking its exact temp-root/prefix/content boundaries; installed lifecycle fixture evidence is retained separately.

The ordinary source panel was not reachable at the final operational check, and its old tool session no longer existed. No real account was started, linked or unlinked for the review; next launch of Start Inbox.cmd loads the updated source. Use installer 1.3.1 for installed copies. Documentation checks pass 37 Markdown files / 52 requirements / 23 tasks with manual consistency review. This operational note does not substitute for a real WhatsApp UAT pass.
