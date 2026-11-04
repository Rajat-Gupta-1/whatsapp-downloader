# Standalone pilot verification

The source pilot builds and runs on the development PC. The existing installer remains the production baseline. The pilot uses its own state and data.

| Check | Result |
| --- | --- |
| Existing native suite | 179 passed, 0 failed. Covers configuration, storage migration, backup, recovery, pause and security fixtures. |
| Pilot adapter suite | 3 passed. Exercises exact group routing, incoming and own messages, selected history, index persistence, bounded streaming, integrity, pause exclusion and group-local duplicates through the existing downloader. |
| Dashboard regression | Hidden browser check passed. Covers selectors, remaps, range imports, downloads, duplicates, recovery, layouts, access guards and Stop. |
| Standalone desktop smoke | Built WinForms x64 window using the checksum-verified Microsoft SDK and verified Microsoft compiler signature. Hidden WebView2 loaded the dashboard, then closed. The isolated collector remained responsive and stopped gracefully on confirmation. |
| Direct connection | Fresh isolated Baileys socket reached the WhatsApp QR screen. No phone scanned the code. |
| Pilot dependencies | Frozen dependency lock and production audit. Audit reported zero known advisories at test time. Baileys is an unofficial linked-device library and the pin is a release candidate. |

In a local ten-second comparison with both dashboards closed and both collectors at an unlinked QR screen, the version 1.6.5 browser path had 438.4 MiB of private memory across its process tree, including eight browser processes. The pilot had 134.1 MiB and zero browser processes in its collector tree. This was a single snapshot per path. The approximate CPU time accumulated over the sampling interval was 0.329 seconds and 0.016 seconds respectively. Measure again with a real linked account under the same groups and workload before estimating office resource use.

Operator tests remain open for actual account linking, downloads after dashboard close, offline restart redelivery, date-range coverage and remote unlink. The pilot checks only the bounded private index of exposed attachments, so it cannot currently fetch arbitrary historical ranges. A separate clean-PC installer and sign-in startup have not been verified for this source pilot. See [pilot operation and test steps](../../pilot/README.md).
