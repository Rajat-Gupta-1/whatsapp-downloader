# Staff browser and installer verification — 3 November 2026

Version 1.6.5 addresses the reported staff-PC browser launch failure and raw command-file duplicate-start error. TASK-031 is complete against local fixture/build acceptance. Verification on an affected staff computer remains pending under the release/operator gates; this report does not certify that computer.

## Changes and diagnosis

The prior operator repair explicitly selected Chrome in local configuration. That setting correctly was not distributed with the installer, whose automatic discovery still preferred Edge. Automatic discovery now prefers installed Chrome, then Edge, while preserving explicit configuration. The connection card offers installed-browser selection and saves/reconnects through a strict enum-only, authenticated local API. Launch-code 0/1260 messages provide actionable guidance without changing security policy. Installed Start Inbox.cmd and Try Demo.cmd now invoke the native duplicate-aware launcher instead of starting a second raw Node collector.

No dependency, database schema, group routing, deduplication, folder ownership or accepted-download policy changed. No operator account was linked/unlinked, session deleted, operational collector restarted or real startup entry registered during these checks. A source-only snapshot was taken before changes.

## Executed checks

| Check | Actual result | Evidence in ignored test-results/ |
| --- | --- | --- |
| Native regression, including config/migrations/backups/recovery/security | 179 passed, 0 failed, 0 skipped | staff-browser-native.txt |
| Browser policy and persistence | Chrome/Edge discovery, explicit override, unavailable/invalid/live selection rejection and preserved unrelated settings passed | native suite; connection-browser.test.js |
| Browser API | Token/origin guards, strict selection, busy/demo restrictions and no executable-path disclosure passed | native suite; browser-choice-api.test.js |
| Full hidden UI/security regression | Normal Connect and explicit recovery choice, selectors, calendar, activity, injection controls and stop passed | staff-browser-ui.txt |
| Fresh source default connection | QR reached with no browser-path override; no account linked | staff-browser-qr.txt |
| Actual packaged normal and Demo CMDs | Start, duplicate same PID, authenticated graceful Stop and retained database passed using isolated roots | staff-installed-commands.json |
| Fresh bundled normal connection | Default configuration reached QR, without scanning/linking or logging QR credentials | staff-browser-installed-qr.txt |
| Native quiet launcher | Duplicate/stop/lock cleanup/log rotation passed | staff-launcher-1.txt |
| API performance fixture | p95 10.62ms, target 500ms, 20 groups/1,000 rows/20 requests | staff-browser-performance.json |
| Isolated QA install lifecycle | Fresh absent-record install, 5,288 installed hashes, permission yes/no, active upgrade/location blocks, bundled startup, upgrade/uninstall data retention and SQLite integrity passed | staff-browser-lifecycle.json |
| Final source/payload consistency | 43 current source/public/default/package/instruction/command assets matched | staff-browser-artifact.json |
| Runtime/compiler provenance | Hashes match previously verified signed OpenJS/Microsoft/Pyrsys tools; not a fresh revocation-chain check | staff-browser-tool-provenance.json |

The Windows test fixture uses a directory junction to test invalid configuration-file rejection; it does not require symlink privilege or relax policy. Automated QA lifecycle used its own identity and temporary demo data, not the production install or account. Dependencies are unchanged; no new vulnerability advisory audit is claimed.

## Artifact and remaining acceptance

Regular installer: `dist/WhatsappDownloader-Setup-1.6.5-x64.exe`, 29,942,259 bytes. SHA-256: `53a96d69125ae6b9e9c57072fe4b6c98ab172a416974cab7371d814aca4a76a8`. Installer is unsigned. Matching checksum/build report accompany it; QA installer remains outside dist.

On one affected staff PC: stop the inbox, back up consistently, update in the same program folder/scope, open the normal shortcut and connect. If necessary select Google Chrome and choose Use browser & connect. Confirm QR/account connection, harmless sample save/duplicate and saved-login restart before wider distribution. Do not delete retained application data. A previous explicit Edge choice is preserved and may need this deliberate change.

Current-machine fresh QR proves that the shipped default can launch locally; it does not establish the staff machine's browser policy, profile state or WhatsApp availability. Actual affected-PC acceptance, Windows UAC/original-user setup, real sign-in startup and remaining native/live gates stay open. Unavailable WhatsApp history/media cannot be guaranteed. TASK-012/016 and blocked release TASK-013 remain separate.
