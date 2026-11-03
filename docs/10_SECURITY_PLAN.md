# Security and privacy plan

Threat boundary: one trusted Windows account, loopback control panel, sensitive invoices/session and an external WhatsApp/browser integration. This is not a multi-tenant application. Requirements: PRD-SEC-001–006 and ADR-004.

## Data flow and confidentiality

WhatsApp/browser delivers attachment bytes to the local downloader; files enter unique group folders and metadata enters SQLite. No model/OCR/cloud upload or message sending is included. Scan reads only configured groups, but linking gives the browser account-level access; the operator must own/control that account.

## Controls and checks

| Surface                | Required control                                                    | Verification                                        |
| ---------------------- | ------------------------------------------------------------------- | --------------------------------------------------- |
| Local HTTP             | Loopback, exact host/origin, per-run token, no-store, CSP           | Negative HTTP tests and header review               |
| Client identity        | Exact IDs; exclusive current/past roots and pinned file destinations            | Wrong-ID and two-group tests                        |
| File publication       | Safe leaf names, contained path, reject junctions, no overwrite     | Path/crash/collision tests                          |
| New/recovered messages | Enabled periods or explicit persisted group/date scope; finite serial scans; queue before checkpoint | Interval/partial-scan tests                         |
| UI                     | Render labels/details as text; no raw HTML                          | Source and injected-label review                    |
| Secrets                | Private session/state/backups; no QR/body/bytes logs                | Ignore/log review and operator guidance             |
| Dependencies           | Locked known packages; no unreviewed additions/install scripts      | Audit after dependency changes; compatibility smoke |
| Environment            | Normal browser execution only                                       | Report launch restriction; never weaken protection  |

## Retention, deletion and backups

No automated deletion policy is inferred. Download outcomes and files remain until the operator manages them. Backups include state and all current/historical selected roots, including roots outside the default location. Backups are sensitive local copies; destination/access/encryption remain operator decisions. No UI delete/merge action is introduced. Preserve originals during migration/rollback.

## Residual risks

Distribution boundary: package only allowlisted program files, clean default settings, verified runtime and locked fresh production dependencies. Reject operational/profile artifacts and filesystem links, preserve licenses/notices and hash the payload/installer. The installer includes no source account/session/invoices. Installed data is per Windows user, outside program files, and retained on uninstall. Unsigned candidate status and independent target-PC linking/validation must remain explicit; no browser/Windows protection is disabled. See [distribution plan](12_WINDOWS_DISTRIBUTION.md).

Same-user malware/processes can access files and tokens. WhatsApp changes can break the unofficial integration and unavailable messages may leave undetectable gaps. Media is buffered before application size validation. NTFS path checks assume the trusted operator is not racing directory replacement. These are stated limitations, not claims of isolation against a malicious host.

## Release checklist

Record pass/fail evidence for HTTP/path/identity negative cases, migration backup integrity, no sensitive archive/log leakage, no message-send/upload addition, no network binding change, and operator acceptance of session storage. Any P0 routing/access defect blocks release. Regulatory/legal compliance is not assessed or promised by this implementation.

Confirmed unlink actions remain token/origin/host protected. Group removal is non-deleting and retains isolation ownership. Account cleanup validates the exact LocalAuth profile and rejects links before remote logout/local cleanup; no arbitrary deletion path or automatic logout exposed. Native picker uses static source and modal owner, only on explicit Browse.

Default client folder creation is restricted to exact server-generated Downloads/client-name suggestions on explicit Save. No arbitrary create-folder endpoint. Ownership/protection/link checks precede creation. Activity assets stay allowlisted; original token/CSP rules remain. Native helper contains static source only, no user command interpolation; cached/bundled exe integrity tracked. It uses normal foreground ownership, without changing Windows focus/security policies.

30 October ADR-011/report records strict request/media shapes, session-epoch publication and history guards, retry retention, advertised-size preflight and read-only duplicate lookup. Explicit trust limitation: any local process/account that can request the HTML can obtain its token; it is not per-Windows-user authentication. Malware scanning, hostile-host isolation, upstream memory bounds and exhaustive power/network-failure tests are not provided. See testing/SECURITY_TEST_REPORT_2026-10-30.md for actual results/residual risks.

31 October changes: signed compiler/runtime verification, clean allowlist expanded only for named logo/help/native launcher files, confirmed authenticated graceful-stop route, bounded startup logs (review before sharing), private writable web cache instead of Program Files writes, manual trusted-channel checksum updates. Installer cross-user executable-path query protects target runtime without inspecting other users' session data; inability to query fails closed. No permission bypass, remote updater or real account in tests.

1.5: user explicitly authorized own per-user persistence. Token-protected strict boolean startup action; native helper accesses only own HKCU value with restricted disposable test-key alternative, Unicode-safe base64 transport; remembers ownership and refuses foreign commands. Normal source/demo/custom-data tests never write operator Run. Exact matching own entry only on uninstall; no global policy changes/service. Deferred retries bounded and durable, yield to live, and cannot bypass identity/size/path/byte guards; adapter identity errors coded permanent. Schema5 atomic migration has consistent verified pre-v5 backup. Custom date UI renders date text only; activity filter values allowlisted/SQL-bound. Actual sign-in/network/expired-media UAT remains separate.

1 November security review: destinations overlapping the user or all-users Windows Start Menu (including Startup) are rejected, because attachment bytes come from other group members. At the operator's request, newly saved files carry a Mark-of-the-Web internet-zone marker (ZoneId=3, no URL or message details), so Windows and Office warn or block before running programs, scripts or macros. Existing files are not backfilled; the marker is lost on copies to filesystems without alternate data streams.
