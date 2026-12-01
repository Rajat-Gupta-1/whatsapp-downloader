# Standalone Windows pilot

The office installer is Whatsapp downloader Desktop 1.7.3 under dist. Stop the collector and close its window before installing. Fresh setup offers unchecked background permission, with a dashboard opt-out. Desktop setup upgrades the 1.7.2 pilot installation in place and keeps its startup choice. Use Update app on Overview for the team procedure. [Gap correction verification](../docs/testing/STANDALONE_GAP_CORRECTIONS_2026-11-05.md) records the automatic catch-up results.

This source pilot opens the downloader dashboard in a Windows window. Microsoft WebView2 renders the dashboard while it is open. The Baileys collector connects directly to WhatsApp and can keep running after the window closes.

## Open the pilot

On the development PC where the desktop window and dependencies are already built, double-click **Start Desktop Pilot.cmd** in this folder. Choose **Connect WhatsApp**, then scan the QR code from WhatsApp → Linked devices. Use a test account or harmless sample groups for source testing. Refresh groups and choose a safe client folder or use the suggested Windows Downloads/client folder. Closing the window leaves the collector running. To stop it, reopen the window and choose **Stop inbox**.

For a fresh source checkout on Windows x64, install the root dependencies using the root lockfile, then install the pilot's separate pinned dependencies and build the window:

```cmd
pnpm --dir pilot install --ignore-workspace --frozen-lockfile --ignore-scripts
node pilot/build-desktop.js
node pilot/launch.js
```

Node 22.13+ is required to build from source. The build uses the Windows .NET Framework compiler and a pinned WebView2 SDK, then stages a checksum-verified, signed Node runtime for **Start Desktop Pilot.cmd**. Double-clicking the built command needs Microsoft Edge WebView2 Runtime and does not require Node on PATH. The pilot uses loopback port 3220 and `%LOCALAPPDATA%\WhatsappDownloaderPilot`. The supported setup for the existing installer remains separate. Sign-in startup is configured through the installed edition.

## What to verify

1. Select two harmless groups and assign separate suggested destinations. Send the same PDF twice to one group and once to the other. Expect two saved copies and one duplicate. Send a photo and spreadsheet as well.
2. Close the desktop window. Send another sample and reopen the window to check Activity.
3. Pause one group, send a sample, then resume it. The paused-period sample should stay out of normal downloads. Try an explicit historical request for that date separately.
4. Stop the pilot, send a new sample to an enabled group and restart it. Check whether WhatsApp exposed the missed sample. Run **Download older files** for a known date range and compare with the group on your phone. Partial results should remain marked as partial.

History and retry use a bounded, local index of selected-group attachments the linked device actually receives. A historical request does not pull an arbitrary date range from WhatsApp in this build. An attachment absent from the index or unavailable on WhatsApp may still need to be resent. The index includes the private media data needed for retries. Treat the pilot state folder as sensitive.

Run `node --test pilot/verify-connection.js` for the adapter fixtures. Run `node pilot/verify-desktop.js --qr` for an isolated hidden dashboard and fresh QR check. Stop any running pilot before running the desktop check.


Build the candidate and QA installer with node pilot/build-installer.js --both. Automated lifecycle checks require the QA installer and --isolated-identity --desktop-pilot. All startup tests use restricted disposable registry fixtures.
