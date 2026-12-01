const { element, api, showFeedback, perform, actionButton } = window.createControlPanel(refresh);
let currentState;
const dateRangeCalendar = new window.InvoiceDateRangeCalendar();
const groupPicker = new window.SearchableGroupPicker({
  root: "group-picker", button: "group-picker-button", text: "group-picker-text",
  popup: "group-picker-popup", search: "group-search", options: "group-options",
  empty: "group-options-empty", select: "group-select",
}, "Select a client’s WhatsApp group");
const historyPicker = new window.SearchableGroupPicker({
  root: "history-picker", button: "history-picker-button", text: "history-picker-text",
  popup: "history-picker-popup", search: "history-search", options: "history-options",
  empty: "history-options-empty", select: "history-group",
}, "Select an enabled client group");
let lastGroups = "";

let refreshing = false;
let lastHistoryJobs = "";
const visibleHistoryRequests = 3;
const isActiveHistoryRequest = job => ["queued", "scanning"].includes(job.status);

let manuallyChosenDestination = false;
let suggestionRequest = 0;
let lastBrowserChoices = "";
let senderRulesGroupId = null;
element("send-diagnostics").addEventListener("click", () =>
  void perform(() => api("diagnostics/send", {}), "Log transfer requested. Check Support logs for the result."));

function editBlockedSenders(group) {
  senderRulesGroupId = group.groupId;
  element("blocked-senders-group").textContent = group.clientName + " · " + group.groupName;
  element("blocked-senders-numbers").value = (group.blockedSenders || []).map(number => "+" + number).join("\n");
  element("blocked-senders-feedback").hidden = true;
  element("blocked-senders-dialog").showModal();
  element("blocked-senders-numbers").focus();
}

element("blocked-senders-cancel").addEventListener("click", () => element("blocked-senders-dialog").close());
element("blocked-senders-form").addEventListener("submit", async event => {
  event.preventDefault();
  const button = element("blocked-senders-save");
  button.disabled = true;
  try {
    const text = element("blocked-senders-numbers").value.trim();
    const numbers = text ? text.split(/[,\r\n]+/).map(number => number.trim()).filter(Boolean) : [];
    await api("groups/blocked-senders", { groupId: senderRulesGroupId, numbers });
    element("blocked-senders-dialog").close();
    showFeedback("Blocked senders saved for this group.");
    await refresh();
  } catch (error) {
    showFeedback(error.message, true, "blocked-senders-feedback");
  } finally { button.disabled = false; }
});

function renderConnectionBrowser(browser) {
  element("connection-browser-controls").hidden = !browser;
  if (!browser) return;
  const select = element("connection-browser");
  const signature = JSON.stringify(browser.choices);
  if (signature !== lastBrowserChoices) {
    lastBrowserChoices = signature;
    select.replaceChildren(...browser.choices.map(choice => {
      const option = new Option(choice.label, choice.id);
      option.disabled = Boolean(choice.disabled);
      return option;
    }));
    select.value = browser.selected;
  } else if (document.activeElement !== select && !browser.canChange) {
    select.value = browser.selected;
  }
  select.disabled = !browser.canChange;
  element("apply-connection-browser").disabled = !browser.canChange;
}

function editGroup(group) {
  element("group-search").value = "";
  element("group-select").value = group.groupId;
  element("client-name").value = group.clientName;
  element("destination-folder").value = group.destinationPath;
  manuallyChosenDestination = true;
  renderGroupOptions(currentState);
  element("destination-folder").focus();
}

function renderGroups(state) {
  const signature = JSON.stringify([state.groups, state.demo, state.recovery]);
  if (signature === lastGroups) return;
  lastGroups = signature;
  element("group-list").replaceChildren();
  if (!state.groups.length) {
    const empty = document.createElement("p");
    empty.className = "section-description";
    empty.textContent =
      "No groups added yet. Connect WhatsApp, refresh your groups, then choose your first client.";
    element("group-list").append(empty);
  }
  for (const group of state.groups) {
    const fragment = element("group-template").content.cloneNode(true);
    fragment.querySelector(".client-avatar").textContent = group.clientName
      .split(/\s+/)
      .map((word) => word[0])
      .slice(0, 2)
      .join("")
      .toUpperCase();
    fragment.querySelector("h3").textContent = group.clientName;
    fragment.querySelector(".group-name").textContent = group.groupName;
    fragment.querySelector(".group-folder").textContent =
      `${group.destinationPath}`;
    const check = state.recovery?.find(
      (item) => item.groupId === group.groupId,
    );
    const checkText = fragment.querySelector(".group-recovery");
    const checkLabels = {
      never: "Not checked",
      waiting: "Waiting to check",
      scanning: "Checking available files",
      checked: "Checked available history",
      incomplete: "History check incomplete",
      failed: "History check failed",
    };
    const coverage =
      check?.checkedThrough != null
        ? ` Last successful coverage: ${new Date(check.checkedThrough * 1000).toLocaleString()}.`
        : "";
    checkText.textContent = `${checkLabels[check?.status] || "Not checked"}. ${check?.detail || ""}${coverage}`;
    checkText.classList.toggle(
      "needs-attention",
      ["incomplete", "failed"].includes(check?.status),
    );
    const status = fragment.querySelector(".group-status");
    status.textContent = group.enabled ? "● Monitoring" : "Paused";
    status.classList.toggle("paused", !group.enabled);
    const actions = fragment.querySelector(".group-actions");
    actions.append(
      actionButton("Open folder", () =>
        api("folder/open", { groupId: group.groupId }),
      ),
    );
    actions.append(
      actionButton(group.enabled ? "Pause" : "Resume", () =>
        api("groups/save", {
          groupId: group.groupId,
          clientName: group.clientName,
          enabled: !group.enabled,
        }),
      ),
    );
    if (state.demo && group.enabled) {
      actions.append(
        actionButton("Sample file", () =>
          api("demo/send", { groupId: group.groupId }),
        ),
      );
      actions.append(
        actionButton("Repeat file", () =>
          api("demo/send", { groupId: group.groupId, sameContent: true }),
        ),
      );
    }
    actions.append(actionButton("Remove link", async () => {
      if (!window.confirm("Remove the link for " + group.clientName + "? Monitoring stops and active searches are cancelled. Files, queued work and folder ownership are retained. You can add this exact group again later.")) return;
      await api("groups/unlink", { groupId: group.groupId, confirm: true });
    }));
    actions.append(actionButton("Blocked senders" + (group.blockedSenders?.length ? " (" + group.blockedSenders.length + ")" : ""),
      () => editBlockedSenders(group)));
    actions.append(actionButton("Edit folder", () => editGroup(group)));
    element("group-list").append(fragment);
  }
}

function renderGroupOptions(state) {
  const groups = [...new Map(
    [...state.groups, ...state.availableGroups].map(group => [group.groupId, group]),
  ).values()];
  const clientNames = new Map(state.groups.map(group => [group.groupId, group.clientName]));
  const titleCounts = new Map();
  const titlePositions = new Map();
  for (const group of groups)
    titleCounts.set(group.groupName, (titleCounts.get(group.groupName) || 0) + 1);

  groupPicker.update(groups.map(group => {
    const clientName = clientNames.get(group.groupId) || "";
    const position = (titlePositions.get(group.groupName) || 0) + 1;
    titlePositions.set(group.groupName, position);
    return {
      value: group.groupId,
      label: titleCounts.get(group.groupName) > 1
        ? `${group.groupName} — ${clientName || `Group ${position}`}` : group.groupName,
      searchText: `${group.groupName} ${group.groupId} ${clientName}`,
    };
  }));
}

function renderHistory(state) {
  dateRangeCalendar.update(state.historyToday, state.historyMaximumDays || 91);
  element("history-timezone").textContent = state.timeZone || "the configured timezone";
  element("history-limit").textContent = `Maximum 91 days per request, including both dates. Each check reads at most ${state.historyImportLimit} recent messages from the selected group. Older ranges may report incomplete coverage. Today includes completed seconds at request time. Matches include files already collected; those are not copied again.`;
  historyPicker.update(state.groups.map(group=>({value:group.groupId, label:group.clientName+" · "+group.groupName+(group.enabled?"":" (paused)"), searchText:group.clientName+" "+group.groupName+" "+group.groupId, disabled:!group.enabled})));
  element("start-history-import").disabled = !state.historyImportAvailable || state.connection.state !== "ready";
  const signature = JSON.stringify(state.historyImports);
  if (signature === lastHistoryJobs) return;
  lastHistoryJobs = signature;
  const jobs = (state.historyImports || []).slice().sort((first, second) =>
    Number(isActiveHistoryRequest(second)) - Number(isActiveHistoryRequest(first)));
  const rows = jobs.map(job => {
    const row = document.createElement("article");
    row.className = "history-job";
    const heading = document.createElement("h3");
    heading.textContent = `${job.clientName} · ${job.startDate} to ${job.endDate} (${job.timeZone})`;
    const status = document.createElement("p");
    const labels = { queued: "Queued / waiting", scanning: "Checking available history", checked: "Available range checked",
      incomplete: "Range check incomplete", failed: "Range check failed", cancelled: "Search cancelled" };
    status.textContent = `${labels[job.status]} · ${job.matched} matched · ${job.saved} saved · ${job.duplicate} duplicate · ${job.pending} queued · ${job.failed} failed`;
    const detail = document.createElement("p");
    detail.textContent = job.detail;
    const folder = document.createElement("code");
    folder.textContent = job.destinationPath + (job.relativeFolder ? " / " + job.relativeFolder : "");
    row.append(heading, status, detail, folder);
    if (isActiveHistoryRequest(job)) row.append(actionButton("Cancel search", () => api("history/cancel", { importId: job.importId })));
    if (["failed", "incomplete"].includes(job.status)) row.append(actionButton("Retry range check", () => api("history/retry", { importId: job.importId })));
    return row;
  });
  const olderRows = rows.slice(visibleHistoryRequests);
  element("history-jobs").replaceChildren(...rows.slice(0, visibleHistoryRequests));
  element("more-history-jobs").hidden = olderRows.length === 0;
  element("more-history-summary").textContent = "More recent requests (" + olderRows.length + ")";
  element("older-history-jobs").replaceChildren(...olderRows);
}

async function refresh() {
  if (refreshing) return;
  refreshing = true;
  try {
    const state = await api("state?view=overview");
    currentState = state;
    const support = state.diagnostics;
    element("diagnostic-panel").hidden = !support;
    if (support) {
      const labels = { waiting: "Waiting to send", sending: "Sending", sent: "Sent to shared folder",
        unavailable: "Shared folder unavailable. Logs remain on this computer", off: "Shared logging is off" };
      element("diagnostic-status").textContent = "Support ID " + (support.supportId || "unavailable") + " · " +
        (support.localState === "ready" ? labels[support.sharedState] : "Local logs could not be written") +
        (support.lastSharedAt ? " · Last sent " + new Date(support.lastSharedAt).toLocaleString() : "");
      element("diagnostic-local-folder").textContent = support.localFolder;
      element("diagnostic-shared-folder").textContent = support.sharedFolder || "Off";
      element("send-diagnostics").disabled = !support.sharedFolder || support.sharedState === "sending" || support.localState !== "ready";
    }
    renderConnectionBrowser(state.connectionBrowser);
    const startup = state.windowsStartup || { available: false, detail: "Available in the installed normal app." };
    element("start-with-windows").disabled = !startup.available;
    element("start-with-windows").checked = Boolean(startup.enabled && startup.registered);
    element("startup-detail").textContent = startup.detail;
    const checks = state.recovery.filter(item => state.groups.some(group => group.enabled && group.groupId === item.groupId));
    const count = status => checks.filter(item => item.status === status).length;
    element("recovery-summary").textContent = !checks.length ? "Add an enabled group to use automatic recovery." : `Recovery: ${count("scanning")} checking · ${count("checked")} checked · ${count("incomplete") + count("failed")} need review · ${checks.filter(item => ["never", "waiting"].includes(item.status)).length} waiting. Leave groups set to Monitoring when you shut down.`;
    element("app-version").textContent = `Whatsapp downloader ${state.applicationVersion || ""}${state.demo ? " · DEMO" : ""}`;
    element("stop-inbox").hidden = !state.canStop;
    element("demo-banner").hidden = !state.demo;
    element("download-root").textContent = state.suggestedClientFolderRoot || state.downloadFolder;
    element("connection-title").textContent = {
      ready: "Connected and listening",
      connecting: "Opening WhatsApp…",
      qr: "Link your WhatsApp account",
      syncing: "Getting things ready…",
      unlinking: "Unlinking WhatsApp…",
      error: "Connection needs attention",
      linkRequired: "Review linked devices",
      disconnected: "Ready when you are",
    }[state.connection.state];
    element("connection-detail").textContent = state.connection.detail;
    element("connect-button").hidden = false;
    element("qr-container").hidden = !state.connection.qrCode;
    if (state.connection.qrCode)
      element("qr-code").src = state.connection.qrCode;
    else element("qr-code").removeAttribute("src");
    element("connect-button").disabled = [
      "ready",
      "connecting",
      "qr",
      "syncing",
      "unlinking",
    ].includes(state.connection.state);
    element("connect-button").textContent =
      state.connection.state === "ready"
        ? "✓ Connected"
        : state.demo
          ? "Connect demo →"
          : "Connect WhatsApp →";
    element("unlink-account").hidden = state.connection.state !== "ready";
    element("refresh-groups").disabled = state.connection.state !== "ready";
    element("run-recovery").disabled =
      state.connection.state !== "ready" || state.recoveryRunning;
    element("run-recovery").textContent = state.recoveryRunning
      ? "Checking available files…"
      : "Check missed files";
    for (const key of ["saved", "duplicate", "pending", "failed"])
      element(`${key}-count`).textContent = state.summary[key];
    renderGroups(state);
    renderGroupOptions(state);

    renderHistory(state);
  } catch (error) {
    renderConnectionBrowser(null);
    element("qr-container").hidden = true;
    element("qr-code").removeAttribute("src");
    element("connect-button").hidden = true;
    element("unlink-account").hidden = true;
    for (const id of ["refresh-groups", "run-recovery", "start-history-import"])
      element(id).disabled = true;
    if (stopRequested) {
      clearInterval(refreshTimer);
      element("stop-inbox").textContent = "Inbox stopped";
      element("connection-title").textContent = "Inbox stopped";
      element("connection-detail").textContent = "Open the app again to resume automatic downloads.";
      showFeedback("Inbox stopped. Your saved files and WhatsApp login are retained.");
      return;
    }
    element("connection-title").textContent = "Control panel disconnected";
    element("connection-detail").textContent =
      "The collector is stopped or unavailable. Launch Whatsapp downloader again and refresh this page. Closing the browser alone does not stop collection.";
  } finally {
    refreshing = false;
  }
}

element("connect-button").addEventListener("click", () =>
  perform(() => {
    const browser = currentState?.connectionBrowser;
    const selected = element("connection-browser").value;
    return browser?.canChange && selected && selected !== browser.selected
      ? api("app/browser", { browser: selected }) : api("connect", {});
  }),
);
element("apply-connection-browser").addEventListener("click", async () => {
  const button = element("apply-connection-browser");
  button.disabled = true;
  await perform(() => api("app/browser", { browser: element("connection-browser").value }),
    "Browser choice saved. Connecting WhatsApp; link only if a QR code is requested.");
});
element("refresh-groups").addEventListener("click", () =>
  perform(
    () => api("groups/refresh", {}),
    "Groups refreshed. Select a group and enter its client name.",
  ),
);
element("group-select").addEventListener("change", () => {
  if (currentState) renderGroupOptions(currentState);
  const selectedGroup = currentState?.groups.find(
    (group) => group.groupId === element("group-select").value,
  );
  element("client-name").value = selectedGroup?.clientName || "";
  element("destination-folder").value = selectedGroup?.destinationPath || "";
  manuallyChosenDestination = Boolean(selectedGroup);
  void suggestDestination();
});


element("choose-folder").addEventListener("click", async () => {
  element("choose-folder").disabled = true;
  element("choose-folder").textContent = "Opening…";
  try {
    const result = await api("folders/choose", {}, 310000);
    if (result.folderPath) { element("destination-folder").value = result.folderPath; manuallyChosenDestination = true; }
  } catch (error) { showFeedback(error.message, true, "group-feedback"); }
  finally { element("choose-folder").disabled = false; element("choose-folder").textContent = "Browse…"; }
});

element("history-form").addEventListener("submit", (event) => {
  event.preventDefault();
  if (!element("history-group").value) { historyPicker.open(); showFeedback("Choose an enabled client group first.", true); return; }
  if (!element("history-start").value || !element("history-end").value) { showFeedback("Choose a start and end date first.", true); dateRangeCalendar.open(); return; }
  void perform(() => api("history/import", {
    groupId: element("history-group").value,
    startDate: element("history-start").value,
    endDate: element("history-end").value,
  }), "Date-range import requested. Check its coverage and file outcomes below.");
});
element("run-recovery").addEventListener("click", () =>
  perform(
    () => api("recovery/run", {}),
    "History check requested. Review each group’s result and the download activity.",
  ),
);
element("group-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const save = element("save-client-group");
  if (save.disabled) return;
  const groupId = element("group-select").value;
  if (!groupId) {
    groupPicker.open();
    showFeedback("Choose a WhatsApp group first. Refresh your groups if the list is empty.", true, "group-feedback");
    return;
  }
  const clientName = element("client-name").value.trim();
  if (!clientName || clientName.length > 100) {
    showFeedback("Enter a client name between 1 and 100 characters.", true, "group-feedback");
    element("client-name").focus();
    return;
  }
  const existing = currentState?.groups.find(
    (group) => group.groupId === groupId,
  );
  const useSuggestedFolder = Boolean(!manuallyChosenDestination && currentState?.suggestedClientFolderRoot);
  const typedFolder = element("destination-folder").value.trim();
  if (!useSuggestedFolder && !typedFolder) {
    showFeedback("Choose or enter an existing destination folder.", true, "group-feedback");
    element("destination-folder").focus();
    return;
  }
  save.disabled = true;
  showFeedback("Saving client group…", false, "group-feedback");
  try {
    await perform(async () => {
      // The preview request may still be pending when the operator clicks Save.
      const folderPath = useSuggestedFolder
        ? (await api("folders/suggest", { clientName })).folderPath : typedFolder;
      await api("groups/save", {
        groupId, clientName, folderPath, useSuggestedFolder,
        enabled: existing ? Boolean(existing.enabled) : true,
        preserveMonitoring: true,
      });
      element("group-form").reset();
      manuallyChosenDestination = false; suggestionRequest++;
      if (currentState) renderGroupOptions(currentState);
    }, "Client group saved.", "group-feedback");
  } finally {
    save.disabled = false;
  }
});
void refresh();
const refreshTimer = setInterval(() => {
  void refresh();
}, 2000);

element("unlink-account").addEventListener("click", () => {
  if (!window.confirm("Unlink this computer from WhatsApp? Downloads stop until you link again. Saved files, client folders and records are retained.")) return;
  element("unlink-account").disabled = true;
  void perform(() => api("account/unlink", { confirm: true }, 120000), "WhatsApp link terminated. Files and records retained.")
    .finally(() => { element("unlink-account").disabled = false; });
});

async function suggestDestination() {
  const id = ++suggestionRequest;
  if (!currentState?.suggestedClientFolderRoot || manuallyChosenDestination) return;
  const name = element("client-name").value.trim();
  if (!name) { element("destination-folder").value = ""; return; }
  try {
    const result = await api("folders/suggest", { clientName: name });
    if (id !== suggestionRequest || manuallyChosenDestination) return;
    element("destination-folder").value = result.folderPath;
  } catch { /* Save requests the current suggestion independently. */ }
}
element("client-name").addEventListener("input", () => { void suggestDestination(); });
element("destination-folder").addEventListener("input", () => { manuallyChosenDestination = true; suggestionRequest++; });

let stopRequested = false;
element("stop-inbox").addEventListener("click", async () => {
  const button = element("stop-inbox");
  if (button.disabled || !window.confirm("Stop automatic downloads on this computer? Saved files and login will be retained. Launch the app to resume; automatic startup also resumes at your next sign-in if enabled.")) return;
  const originalLabel = button.textContent;
  button.disabled = true;
  button.textContent = "Stopping inbox…";
  try {
    await api("app/stop", { confirm: true });
    stopRequested = true;
    showFeedback("Inbox is stopping. Wait for Inbox stopped before restarting.");
    void refresh();
  } catch (error) {
    button.disabled = false;
    button.textContent = originalLabel;
    showFeedback(error.message, true);
  }
});

element("start-with-windows").addEventListener("change", async () => {
  const checkbox = element("start-with-windows"); const enabled = checkbox.checked; checkbox.disabled = true;
  await perform(() => api("app/startup", {enabled}), enabled ? "The inbox will start silently after you sign into Windows." : "Automatic Windows startup turned off.");
});
