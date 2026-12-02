# UI/UX specification

This specifies intended behavior; actual verification is recorded in current state. Existing interface: `public/index.html`, `styles.css`, `app.js`. Related requirements: FR-001–003, FR-007–013, NFR-005, SEC-003.

Installer extension (PRD-FR-019–022): use Inno Setup's native modern English wizard with the existing working product name, current-user install location, optional desktop shortcut and an unchecked post-install launch. Show the installation/linking/data-retention instructions after setup. Start-menu actions launch the normal inbox or clearly separate fictional demo. No custom branding or silent account linking is assumed. Silent lifecycle verification passed; interactive wizard visual/keyboard review on a second test PC remains pending. Existing web screens/design tokens are unchanged.

## 1. Design objectives

Make group destination and unfinished work easy to inspect. A green connection indicator alone must not imply successful recovery.

## 2. Target user experience

Launch, link, refresh groups, assign destinations, then inspect outcomes. Reconnection and periodic scans require no repeated configuration.

## 3. Design principles

Plain language, explicit destinations, readable status, restrained visual hierarchy and no hidden client-routing inference.

## 4. Brand identity

Client Invoice Inbox is a working name. Existing visual identity is retained; branding has not been provided by the user.

## 5. Colour palette

Retain primary #236856, background #f6f8f7, text #233c39 and border #e2e9e5. Warnings/errors require text, not color alone. See [tokens](ui/design-tokens.json).

## 6. Typography

Segoe UI/system sans-serif; existing body/control scale retained. Use code styling for folder paths, not for entire labels.

## 7. Spacing system

Use a four-pixel base with 8/12/16/24/32 spacing steps. Existing 26px panel padding is retained rather than restyling functioning screens during recovery work.

## 8. Layout rules

Sidebar and content on desktop; stacked content and compact navigation on narrow viewports. Long paths wrap without displacing controls.

## 9. Responsive breakpoints

Retain 1150px compact and 760px narrow breakpoints, plus the existing 1500px spacing adjustment. Verify at 390px and 1440px.

## 10. Component inventory

Connection card/QR; summary cards; searchable group selector/name/destination form; current folder label; group edit/pause/open actions; recovery action and per-group detail; activity table; retry button; inline feedback.

## 11. Navigation structure

Overview has Client groups/Download older files anchors; Download activity is a separate /activity page. Recovery is placed with client groups, not a new management section.

## 12. Information architecture

Connection tells whether collection can run; group rows tell where files go and what recovery checked; download log tells each file's result. See [wireframe](ui/screens.md).

## 13. Page inventory

The real and demo dashboards use the same screen with clearly labeled separate data. No login/register/admin page is required for one trusted local operator.

## 14. Screen specification

Header and connection first, four totals second, client form/list and recovery controls third, explicit date-range imports and duplicate guidance next; activity appears only on its own page. The demo banner must remain visible when demo data is used.

## 15. Dashboard layout

Preserve saved/duplicate/pending/failed totals. Add Check missed files near Refresh groups. In each group row show status detail, last successful checked-through date when present and whether newer checks failed/incomplete.

## 16. Forms and validation

Group must be an account-discovered ID; client name 1–100 characters. Show server errors inline; retain entered data on errors. Rename preserves the folder unless an explicit existing destination is selected; editing settings preserves current monitoring state. Browse opens a native Windows folder dialog only after a click, with a typed absolute-path alternative. Reject overlapping/protected/linked destinations. Explain that old files and accepted work retain their paths.

## 17. Tables and data grids

Columns: file, client, receipt time, outcome and retry action. Latest 100 rows shown; total record retained. Allow horizontal scrolling inside the table wrapper.

## 18. Search and filtering

A labeled search input filters the native group dropdown by group name, configured client label or full group ID, with an explicit no-match option. Polling preserves typed search/form values. This is selection filtering, not invoice-content search.

## 19. Loading states

Disable connection while connecting/linking/ready. Disable scan while disconnected or an active scan runs. Show Checking available files instead of success during a scan. Keep the rest of the UI usable.

## 20. Empty states

No configured groups: guide connect/refresh/add. No downloads: show where new outcomes will appear. No history: describe incomplete availability, not zero missed files.

## 21. Error states

Connection errors remain actionable; scan failure is separate from download failure. Show the earlier successful coverage date even if the latest check fails. Do not display a stack trace or sensitive QR payload.

## 22. Success states

Group saved includes a clear destination; Saved means a file was published; Duplicate skipped means no extra copy in that group. Recovery says Checked available history, never All invoices recovered.

## 23. Confirmation dialogs

No routine modal is required for non-destructive pause, retry or scan. This release has no destructive delete/merge control. Database restore is an explicit stopped-app operation, not a silent UI action.

## 24. Accessibility requirements

Native labeled controls, visible keyboard focus, status text and polite live feedback. Preserve semantic table headings and readable contrast. Keyboard/UAT accessibility is required and not implied by CSS alone.

## 25. Responsive behavior

Stack group actions, wrap folder/recovery text and keep status outside clipped table content. Test long client labels and error details.

## 26. Interaction patterns

Two-second polling must not reset a user's form input. Buttons make explicit authenticated API requests; the server validates selected folder paths and never exposes arbitrary files. Per-group recovery detail updates independently from connection status.

## 27. Design acceptance

At target widths no page overflow or unreachable core action; keyboard can select/save/pause/scan/retry; incomplete/failed scans remain distinguishable with text; group folder labels and existing features remain present. Search/no-match, selected-folder editing and inclusive date-range requests must work at both widths. Actual browser evidence is tracked separately.

## 28. Explicit older-file requests (UI-04)

An enabled configured group selector, From/Through native date fields, displayed timezone and search cap, and Download older files button. Future/reversed/invalid dates fail visibly. Each persisted request shows selected dates, original destination, timezone, scan outcome/detail and matched/saved/duplicate/pending/failed counts. Retry is offered for failed/incomplete scans; Cancel for queued/scanning requests. Cancellation retains accepted files. A scan checked outcome never claims all files were available or downloaded. Normal recovery remains a separate action. Activity rows show their actual original destination after remapping.

## 29. Refined interactions

Group search now lives inside an anchored Excel-style dropdown popup, with labeled search/listbox, keyboard arrows/Enter/Escape, selected indication, no-match and outside-click dismissal. The separate search field is removed. Browse opens an Explorer-style folder picker with foreground owner only on click; typed paths remain. Account card offers Unlink WhatsApp when ready; group row offers Remove link, both with explicit retention/confirmation text. Duplicate criteria appear as a readable dashboard list. Test both widths and keyboard selection; compile checks do not prove native foreground behavior.

## 30. Current page layout and storage wording

Overview contains connection/totals/groups/date imports/duplicate guidance and navigation to /activity. Activity has its own page with retry, latest 100 outcomes, actual original paths and Overview navigation visible at narrow widths. Mobile rows use readable cards; desktop uses a table. Group popup shows titles without ID suffixes; duplicate titles use client/ordinal labels. Group folder rows show the root without YYYY-MM. Installer new client entry suggests Downloads/client-name as the label is typed; Browse or typing overrides it. Suggestions create nothing before Save. Browse shows Opening immediately, uses the precompiled helper, and restores its label on selection/Cancel. Date request rows show the selected-range subfolder; prior duplicate references stay at their actual paths.

31 October extension: Overview header retains Activity and adds Help & updates plus confirmed Stop inbox; footer shows running version and Demo label. Branded invoice/inbox SVG replaces placeholder arrows, favicon and Windows ICO. Demo explicitly states no real QR, normal connection troubleshooting is available beside status. Historical panel now explains the91-inclusive-day maximum under1.5; server errors preserve selected dates for correction. Native installed launcher has no console; startup failures show a local log location.

1.5: replace OS date inputs with a local dialog: 91 inclusive days from any start; desktop dual/month mobile single grid, quick7/30/91, month/year navigation, count, optional collapsed manual ISO entry, Apply/Cancel/Escape, sticky reachable action and no horizontal overflow at390px. Overview adds startup opt-out/registration detail and automatic recovery waiting/checking/checked/review counts. Activity status filter finds latest100 matching unresolved/scheduled rows, displays next retry and permits explicit Retry. Background sign-in opens no page/console/dialog; manual launch opens the existing panel. No design framework added.


## Current 1.6 presentation

ADR-014 supersedes optional manual dates and QR troubleshooting-card placement. Both group fields share the searchable picker; history includes disabled paused choices. Remove the QR-help card, preserve the unresolved link and place continuity immediately above duplicates. Calendar uses centered SVG arrows, calendar-only selection and compact heights at1366x600/390x640, with accessible overflow fallback for unusually small windows. Public name Whatsapp downloader. Setup asks unchecked background permission; dashboard shows resulting status/opt-out.


1.6.5 connection card: Connection browser selector lists Automatic (Chrome first), detected Chrome/Edge, and a disabled Custom label for an existing custom path. No executable paths shown. Selection and Use browser & connect are disabled during ready/connecting/syncing/QR/unlinking or active attempts; they are available while disconnected/error. Normal Connect applies a changed selection too. Show a short retained-login/possible QR linking explanation. Code0 errors point to these controls. Mobile controls wrap without horizontal overflow. Demo normally hides these controls; hidden UI tests inject fictional browser choices only.


## Desktop logo refinement

The approved logo uses a cream chat bubble, dark download arrow and mint folder on the existing dark-green rounded square. The SVG appears in the dashboard. The Windows icon embeds seven antialiased sizes from 16 to 256 pixels. The desktop window explicitly uses its executable icon. [Logo preview](ui/downloader-logo.png).

Overview links directly to Update app in the local team guide. Download older files shows three recent requests, with active requests first. More recent requests shows its count and opens a keyboard-scrollable list with the same request actions.

Each configured group has a Blocked senders button showing its count when nonzero. A separate accessible modal identifies the client and group, accepts international numbers on separate lines or separated by commas, and offers Save and Cancel. Validation errors stay in the dialog. Empty Save clears the list. Activity shows the reason for a held download and offers the existing Retry after the operator changes the rule.

Support logs is a collapsed section beneath the duplicate explanation. It shows the support ID, local diagnostic folder, shared target, transfer result and last successful transfer time. Send logs now is disabled during transfer or when sharing or local logging is unavailable. A share failure explicitly explains that local logs remain available.

Activity retains the original attachment name as its primary label and shows Saved as with the actual basename for saved and duplicate rows. New filenames follow Invoice 123_A7K2P.pdf. Filename sanitation and supported path-length limits still apply.
