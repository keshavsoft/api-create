function wireCreateForm({ formId, inputId, statusId, label }) {
  const form = document.getElementById(formId);
  const input = document.getElementById(inputId);
  const status = document.getElementById(statusId);
  const button = form.querySelector('button[type="submit"]');

  input.addEventListener("input", () => {
    input.removeAttribute("aria-invalid");
    if (status.dataset.state === "error") {
      status.textContent = "";
      delete status.dataset.state;
    }
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const path = input.value.trim();

    button.disabled = true;
    input.removeAttribute("aria-invalid");

    try {
      const response = await fetch(form.action, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ path })
      });
      const payload = await response.json();

      if (!response.ok || !payload.ok) {
        status.dataset.state = "error";
        status.textContent = `Error: ${payload.error || `Request failed (${response.status})`}`;
        input.setAttribute("aria-invalid", "true");
        input.focus();
        return;
      }

      if (payload.created) {
        status.dataset.state = "created";
        status.textContent = `Created ${label}: ${payload.path}`;
      } else {
        status.dataset.state = "exists";
        status.textContent = `Already exists: ${payload.path}`;
      }
    } catch (error) {
      status.dataset.state = "error";
      status.textContent = `Error: ${error.message || "Network request failed."}`;
    } finally {
      button.disabled = false;
    }
  });
}

wireCreateForm({
  formId: "folder-form",
  inputId: "folder-path",
  statusId: "folder-status",
  label: "folder"
});

wireCreateForm({
  formId: "file-form",
  inputId: "file-path",
  statusId: "file-status",
  label: "file"
});
