# ADR-016. Standalone desktop pilot

Status: user-approved pilot, separate from the production installer.

Plus One BI renders its dashboard using WebView2 and uses a Baileys socket for QR linking and sending. The downloader pilot adopts the desktop window and direct socket architecture while retaining Node, SQLite and the existing downloader, routing and loopback server. WebView2 starts only with the dashboard. The collector has no browser executable dependency.

The pilot pins Baileys 7.0.0-rc14 in a separate package because the upstream project no longer supports the 6.x line used by the reference app. This is an unofficial linked-device implementation and the current pinned release is a release candidate. Pinning makes verification reproducible and the production dependency lock stays independent. The SDK download is pinned and checksum-verified. The WinForms host permits only the pilot loopback origin and disables new windows, web messages, host objects, embedded frames, permissions and browser downloads.

Pilot credentials, inbox, downloaded test files and WebView profile live in a separate per-user root. Group destinations must stay in the pilot Downloads tree. Selected attachment metadata enters a bounded private SQLite index before it is sent to the existing queue. The index retains no text messages and exposes no credentials through HTTP. Byte streams are bounded and verified against the declared SHA-256 before publication. Recovery uses only exposed attachment descriptors and always returns incomplete coverage. Existing folder, pause, date and dedup rules still govern accepted work.

Before replacement, verify independent account linking, live attachment formats, clean-machine installation without Chrome, actual offline redelivery, explicit date-range retrieval, saved-login reconnect and connected idle resource use. Browser-based installed operation remains the baseline while these checks are pending.
