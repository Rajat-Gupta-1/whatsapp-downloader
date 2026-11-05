# Project documentation index

[Private GitHub source-control instructions](15_SOURCE_CONTROL.md) cover repository ownership, operational-data exclusions and the source workflow.

Scope approved 28 October 2026. Recovery is fixture-tested and selected real-account checks now pass; operator acceptance and release remain in progress. Read [current state](06_CURRENT_STATE.md) before continuing work.

| Document                                                                       | Purpose                                                            |
| ------------------------------------------------------------------------------ | ------------------------------------------------------------------ |
| [Approved brief](00_PROJECT_BRIEF.md)                                          | Scope, confirmed user requirements and approval record             |
| [PRD](01_PRD.md)                                                               | Authoritative product requirements and acceptance rules            |
| [TRD](02_TRD.md)                                                               | Architecture, schema, API and recovery design                      |
| [UI/UX](03_UI_UX.md)                                                           | Screens, states, controls and responsive behavior                  |
| [Workflows](04_WORKFLOW.md)                                                    | Group setup, collection, recovery, migration and restore           |
| [Project context](05_PROJECT_CONTEXT.md)                                       | Stable terminology, scope and architecture summary                 |
| [Current state](06_CURRENT_STATE.md)                                           | Completed work, actual evidence and blockers                       |
| [Traceability](07_TRACEABILITY_MATRIX.md)                                      | Requirement → component → screen → workflow → task → test          |
| [Test strategy](08_TEST_STRATEGY.md)                                           | Automated, UI, security, performance and operator acceptance gates |
| [Deployment plan](09_DEPLOYMENT_PLAN.md)                                       | Installation, config, migration, backup, restore and rollback      |
| [Security plan](10_SECURITY_PLAN.md)                                           | Local trust boundaries, controls and residual risks                |
| [Readiness report](11_PROJECT_READINESS.md)                                    | Honest readiness decision and remaining gaps                       |
| [Task roadmap](../TASKS.md)                                                    | Task contracts, dependencies, status, estimates and evidence       |
| [Agent instructions](../AGENTS.md)                                             | Mandatory development rules                                        |
| [Changelog](../CHANGELOG.md)                                                   | Candidate changes versus released functionality                    |
| [Test cases](testing/automated-cases.md)                                       | Stable IDs for 73 actual native test scenarios                     |
| [Verification record](testing/verification.md)                                 | Executed checks and measured results                               |
| [Live acceptance](testing/live-acceptance.md)                                  | Passed live cases and remaining acceptance gaps                    |
| [API contract](api/contract.md)                                                | Local endpoints and access rules                                   |
| [Stack ADR](decisions/ADR-001-technology-stack.md)                             | Local architecture rationale                                       |
| [Periods/migration ADR](decisions/ADR-002-monitoring-periods-and-migration.md) | Retained eligibility and safe schema evolution                     |
| [Recovery ADR](decisions/ADR-003-recovery-checkpoints.md)                      | Finite available-history windows and conservative checkpoints      |
| [Local access ADR](decisions/ADR-004-local-access.md)                          | Single-operator access/session boundaries                          |
| [Identity compatibility ADR](decisions/ADR-005-whatsapp-identity-compatibility.md) | Read-only group descriptors and detached message IDs             |
| [Media compatibility ADR](decisions/ADR-006-declared-media-type-fallback.md) | Exact-ID declared-type download fallback                           |
| [Windows installer ADR](decisions/ADR-007-windows-installer.md)                | Bundled runtime, per-user setup and separate retained data          |
| [Windows distribution](12_WINDOWS_DISTRIBUTION.md)                             | Build/install/upgrade/uninstall, candidate evidence and target checks |
| [Selected folders and history](13_GROUP_FOLDERS_AND_HISTORY.md)                 | Operator flow, schema extension and bounded date-import limits |
| [Folder/history ADR](decisions/ADR-008-selected-folders-and-range-imports.md) | Retained folder ownership and explicit historical eligibility |
| [Screen wireframe](ui/screens.md)                                              | Editable text design and operator journey                          |
| [Design tokens](ui/design-tokens.json)                                         | Retained visual values                                             |

Permanent requirements/design belong in PRD/TRD, changing evidence in current state/verification, and execution status in TASKS. Historical baseline notes in the brief and traceability do not supersede current evidence.

Interaction extension: [picker/unlink ADR](decisions/ADR-009-picker-and-link-removal.md) and [duplicate detection](14_DUPLICATE_DETECTION.md).

Latest layout/native ownership decision: [ADR-010](decisions/ADR-010-flat-live-layout-and-native-picker.md). Current native catalogue: 73 scenarios; separate /activity and installed default suggestions are fixture-tested.

30 October security review: [test report](testing/SECURITY_TEST_REPORT_2026-10-30.md), [all native results CSV](testing/SECURITY_TEST_CASES_2026-10-30.csv) and [hardening ADR](decisions/ADR-011-security-boundary-hardening.md).


Latest installed-feedback evidence: [1.6 verification](testing/INSTALLED_APP_VERIFICATION_2026-10-31.md), [169 runner items](testing/INSTALLED_APP_TEST_CASES_2026-10-31.csv), [ADR-014](decisions/ADR-014-installed-lifecycle-consent-and-brand.md).


Latest [1.6.1 setup verification](testing/SETUP_LOCATION_VERIFICATION_2026-10-31.md): ordinary elevation/default destination and fresh-install diagnostics.


Latest [1.6.2 code-cleanup review](testing/CODE_CLEANUP_2026-11-01.md) and [per-file ledger](testing/CODE_CLEANUP_FILE_REVIEW_2026-11-01.csv): behavior-preserving maintenance, current checks and deliberate compatibility retention.


Latest [installed connection recovery and rollout checks](testing/CONNECTION_RECOVERY_2026-11-02.md): parent PID reuse correction, current operator Chrome repair/live samples/background reconnect and1.6.4 packaging.

Latest [staff browser and installer verification](testing/STAFF_BROWSER_VERIFICATION_2026-11-03.md):1.6.5 Chrome-first defaults, persisted browser choice, packaged command launch and local installer evidence; affected-PC pilot pending.


The [standalone pilot verification](testing/STANDALONE_PILOT_VERIFICATION.md) records direct QR, dashboard lifecycle and local resource measurements. [Pilot operation](../pilot/README.md) covers linking and sample tests.


Latest [standalone gap corrections](testing/STANDALONE_GAP_CORRECTIONS_2026-11-05.md) cover automatic offline collection, silent startup, the separate1.7.0 installer and current acceptance limits.
