// Keep deep links intact. The adjacent zero-delay refresh also works without JS.
(() => {
  const to = document.currentScript.dataset.to;
  if (!to || !to.startsWith('https://kilejones.com/glossary/')) return;
  if (location.origin + location.pathname !== to) {
    location.replace(to + location.search + location.hash);
  }
})();
