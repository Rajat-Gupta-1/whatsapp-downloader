const { element, api, actionButton } = window.createControlPanel(refresh);
let lastDownloads = "";
let refreshing = false;
const filter = element("activity-filter");
const requestedFilter = new URLSearchParams(location.search).get("status");
if (["pending", "saved", "duplicate", "failed"].includes(requestedFilter)) filter.value = requestedFilter;
filter.addEventListener("change", () => { lastDownloads = ""; void refresh(); });
function renderDownloads(state) {
  const signature = JSON.stringify(state.downloads);
  if (signature === lastDownloads) return;
  lastDownloads = signature;
  element("activity-empty").hidden = state.downloads.length > 0;
  element("activity-table").hidden = state.downloads.length === 0;
  element("download-rows").replaceChildren();
  const labels = {
    saved: "Saved",
    duplicate: "Duplicate skipped",
    pending: "In queue",
    failed: "Needs attention",
    skipped: "Skipped",
  };
  for (const entry of state.downloads) {
    const row = document.createElement("tr");
    const file = document.createElement("td");
    const name = document.createElement("span");
    name.className = "file-title";
    name.textContent = entry.originalName || "Attachment awaiting download";
    file.append(name);
    if (entry.filePath && ["saved", "duplicate"].includes(entry.status)) {
      const savedName = document.createElement("small");
      savedName.textContent = "Saved as " + entry.filePath.split(/[\\/]/).at(-1);
      file.append(savedName);
    }
    const detail = document.createElement("small");
    detail.textContent =
      entry.error ||
      (entry.bytes
        ? `${(entry.bytes / 1024).toFixed(1)} KB`
        : `Attempt ${entry.attempts}`);
    if (entry.status === "failed" && entry.nextAutomaticRetryAt) detail.textContent += ` Next automatic retry: ${new Date(entry.nextAutomaticRetryAt).toLocaleString()}.`;
    else if (entry.status === "failed" && entry.automaticRetryCycles) detail.textContent += ` Scheduled retry cycles used: ${entry.automaticRetryCycles}. Use Retry to try again.`;
    file.append(detail);
    if (entry.destinationPath) {
      const folder = document.createElement("small");
      const parent = (entry.filePath || "").split(/[\\/]/).slice(0, -1).join("/");
      folder.textContent = entry.destinationPath + (parent ? " / " + parent : "");
      file.append(folder);
    }
    const client = document.createElement("td");
    client.textContent = entry.clientName;
    const date = document.createElement("td");
    date.textContent = new Date(entry.receivedAt).toLocaleString([], {
      day: "2-digit",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    });
    const status = document.createElement("td");
    const badge = document.createElement("span");
    badge.className = `download-status ${entry.status}`;
    badge.textContent = entry.status === "failed" && entry.nextAutomaticRetryAt ? "Retry scheduled" : labels[entry.status] || entry.status;
    status.append(badge);
    const action = document.createElement("td");
    if (entry.status === "failed")
      action.append(
        actionButton(
          "Retry",
          () => api("downloads/retry", { messageId: entry.messageId }),
          "retry-button",
        ),
      );
    row.append(file, client, date, status, action);
    element("download-rows").append(row);
  }
}


async function refresh() {
  if (refreshing) return;
  refreshing = true;
  try {
    const state = await api("state?view=activity" + (filter.value ? "&status=" + encodeURIComponent(filter.value) : ""));
    element("activity-connection").textContent = state.demo ? "Demo workspace · Fictional files only" : state.connection.detail;
    renderDownloads(state);
  } catch { element("activity-connection").textContent = "Control panel disconnected. Start the inbox and refresh this page."; }
  finally { refreshing = false; }
}
void refresh(); setInterval(() => { void refresh(); }, 2000);
