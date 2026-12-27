// Resolve the shell theme before first paint to avoid a light flash (CSP-safe external script).
(function () {
  try {
    var stored = localStorage.getItem('studypdf-theme');
    var theme =
      stored === 'light' || stored === 'dark'
        ? stored
        : window.matchMedia('(prefers-color-scheme: dark)').matches
          ? 'dark'
          : 'light';
    document.documentElement.setAttribute('data-theme', theme);
    document.documentElement.style.colorScheme = theme;
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', theme === 'dark' ? '#0c1210' : '#f3f1ea');
  } catch (error) {
    document.documentElement.setAttribute('data-theme', 'light');
  }
})();
