// Shared authenticated requests and feedback for Overview and Download activity.
// Each page supplies its own refresh function and owns its rendering state.
window.createControlPanel = function createControlPanel(refresh) {
  const token = document.querySelector('meta[name="inbox-token"]').content;
  const element = (id) => document.getElementById(id);

  async function api(route, body, timeout = 30000) {
    const response = await fetch(`/api/${route}`, {
      method: body === undefined ? "GET" : "POST",
      headers: { "X-Inbox-Token": token, "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(timeout),
    });
    const result = await response.json();
    if (!response.ok)
      throw new Error(result.error || "The action could not be completed.");
    return result;
  }

  function showFeedback(message, error = false, feedbackId = "feedback") {
    const feedback = element(feedbackId);
    feedback.textContent = message;
    feedback.classList.toggle("error", error);
    feedback.hidden = false;
  }

  async function perform(action, successMessage, feedbackId) {
    try {
      await action();
      if (successMessage) showFeedback(successMessage, false, feedbackId);
      await refresh();
    } catch (error) {
      showFeedback(error.message, true, feedbackId);
    }
  }

  function actionButton(label, action, className = "") {
    const button = document.createElement("button");
    button.type = "button";
    button.className = className;
    button.textContent = label;
    button.addEventListener("click", async () => {
      button.disabled = true;
      try {
        await perform(action);
      } finally {
        button.disabled = false;
      }
    });
    return button;
  }

  return { element, api, showFeedback, perform, actionButton };
};
