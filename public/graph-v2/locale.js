(() => {
  const key = "model-chronicle.locale";
  function prepare(event) {
    const link = event.target.closest?.("a[data-language-switch]");
    if (!link) return;
    const url = new URL(link.href);
    url.search = location.search;
    url.hash = location.hash;
    link.href = url.href;
    if (event.type === "click" && !event.defaultPrevented) {
      try {
        localStorage.setItem(key, link.dataset.languageSwitch);
      } catch {
        // The user can navigate without saving a preference.
      }
    }
  }
  // Static forms and the interactive timeline update the URL without reloading.
  for (const event of ["pointerover", "pointerdown", "focusin", "contextmenu", "click"])
    document.addEventListener(event, prepare, true);
})();
