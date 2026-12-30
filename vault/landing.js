/* Public marketing page only. No vault records, identities, auth callbacks or tokens. */
(() => {
  "use strict";
  const dialog = document.querySelector("#plan-dialog");
  const title = document.querySelector("#plan-title");
  document.querySelectorAll("[data-plan]").forEach(button => button.addEventListener("click", () => {
    title.textContent = button.dataset.plan + " — coming soon";
    dialog.showModal();
  }));
  document.querySelector("#close-dialog").addEventListener("click", () => dialog.close());
})();
