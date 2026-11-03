# ADR-014: installed lifecycle, setup consent and Whatsapp downloader branding

Authorized by the latest installed-app feedback on 31 October 2026. Supersedes startup default consent/presentation parts of ADR-013. Internal AppId, ClientInvoiceInbox operational folder, schema5, exact routing and ownership stay unchanged. No dependency addition.

## Lifecycle and profile ownership

The supplied error indicates a saved-profile browser already running. Read-only process metadata found an exact private-profile Edge root whose launcher parent no longer existed. The validated helper closed one such orphan; no login files were removed. Operator cannot confirm QR now, so live linking remains unverified.

Puppeteer25 supports an AbortSignal for its owned browser launch. Cancel it on Stop/failed initialization, including before the library exposes pupBrowser. Failed initialization closes owned browser before retry; identical client/browser close work coalesces; waits bounded. ChildProcess fallback applies only to our captured Puppeteer child. Main awaits worker shutdown/store close, closes connections then exits, avoiding console/library handles keeping the collector running. Port failures retain nonzero exit status. Startup preference initialization completes before exposing controls.

Native AppBrowserRecovery examines only chrome/msedge root processes, parses exact --user-data-dir and requires the expected private .local/.demo session/session suffix. It refuses live/unknown parent ownership and browser children. Before termination it holds a process handle and rechecks command identity/creation/parent status, protecting against PID reuse. No broad process-name kill, profile deletion, account unlink or Windows policy change. Restricted WMI access fails safe. Code policy fixtures cover unrelated/child/different profiles; actual phone connection remains operator UAT.

## Setup permission and installation

Unchecked setup checkbox explicitly asks for silent startup after Windows sign-in. Each setup records enabled/revision under generated program config/startup-choice.json. The original-user configure-only launcher applies it without collector/phone/DB startup. Later in-app changes remain until another setup revision. A stale background launch denied by setup exits before collection. Silent QA skips original-user configuration and tests only isolated metadata/mocks/registry fixture keys.

Default is standard64-bit Program Files/Whatsapp downloader under admin mode; explicit per-user fallback retained. Do not reuse previous privilege/folder/task choices silently. A different prior folder or scope requires stopped uninstall/reinstall; operating data stays outside program folder and survives uninstall. This avoids silent relocation or two registered scopes. Changing public name does not rename private data. Legacy shortcut cleanup runs only in production identity; QA cannot delete operator shortcuts. Generated setup metadata is removed on uninstall; matching own startup entry only.

## UI

Remove QR-help card, retain operator-confirmed working unresolved link, move continuity directly above duplicates. Shared SearchableGroupPicker powers both group controls with text-only labels, search/no-match, keyboard, consistent formatting and disabled paused groups. Calendar-only selection, centered SVG arrows and compact layouts fit tested1366x600 and390x640 windows without scrolling; unusually small windows retain an accessible overflow fallback. Public app/shortcut/installer title is Whatsapp downloader; internal identifiers remain compatible.

## Verification boundary

Native suite, hidden desktop/mobile/security cases, actual normal/no-phone process Stop plus demo/duplicate tests, setup yes/no metadata, clean same-payload isolated install/reinstall/uninstall/data retention and documentation checks gate TASK-026. Actual interactive UAC/setup/original-user consent, Windows sign-in, native Browse, real QR/media/independent machine remain TASK-012/016. No production-readiness claim follows from fixture passes.


## 1.6.1 setup diagnostic follow-up

Operator screenshots/logs used QA in non-admin mode. Full current HKCU/HKLM32/64 uninstall inventory found no app record; historical location error is not fully reproducible from current state, so no stale record is deleted. Ordinary setup now requests admin rights without chooser (commandline-only /CURRENTUSER fallback). Existing-record lookup/read/compare are explicit, validated and logged. Actual prior-folder migration still requires uninstall/reinstall. Fixture gates add clean no-record installation and blocked changed location. Diagnostic Pascal expression probe matched expected behavior; no compiler evaluation-order defect is claimed.


## 2 November parent-PID identity correction

Observed an exact private Edge root whose recorded parent ID belonged to a different process created after the browser. PID existence alone incorrectly blocked recovery. ParentAlive now also requires parent StartTimeUTC <= browser CreationDateUTC, both on initial inspection and held-handle fresh recheck. A later process proves PID reuse and cannot own the older browser; inaccessible/unknown metadata remains protected/fails closed. Compiled self-check uses the current process as a known live parent with earlier/equal/later synthetic browser timestamps; no test process is terminated. Exact profile/root/executable and held-handle browser-identity checks remain.

After scoped orphan recovery this host Edge still relaunched/exited0 before Puppeteer attached. Isolated Chrome reached QR; operator configuration was privately backed up, collector stopped gracefully, browserExecutable explicitly set to installed Chrome and launcher restarted no-open. Actual installed1.6.3 reported ready using retained saved login, no QR/link/logout/files deletion. No global browser-selection/default or Windows-security policy changed.1.6.4 packages the parent-identity fix; this operator remains connected without an automatic reinstall.
