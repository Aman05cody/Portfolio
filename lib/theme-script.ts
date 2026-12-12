// Applied in the head so a saved preference is available before the first paint.
export const themeScript = `(() => {
  const apply = () => {
    try {
      const value = localStorage.getItem("portfolio-theme");
      if (value === "dark" || value === "light") document.documentElement.dataset.theme = value;
      else delete document.documentElement.dataset.theme;
    } catch {}
  };
  apply();
  window.addEventListener("storage", (event) => {
    if (event.key === "portfolio-theme" || event.key === null) apply();
  });
})();`;
