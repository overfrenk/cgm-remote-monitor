/*
 * Runs while the page is still being parsed, right after the dashboard markup,
 * so a browser-selected theme is applied before the first paint instead of
 * after the application bundle has loaded. lib/client/theme-switch.js does the
 * same swap later and is a no-op once this has run.
 */
(function applyStoredTheme () {
  try {
    var stored = window.localStorage.getItem('theme');
    if (!stored) { return; }

    var wantsModern = stored === 'modern';
    var root = document.documentElement;
    if (root.classList.contains('modern-ui') === wantsModern) { return; }

    var alternate = document.getElementById('alternate-dashboard');
    if (!alternate || !alternate.content) { return; }

    var liveToolbar = document.getElementById('toolbar');
    var chart = document.getElementById('chartContainer');
    if (chart && !chart.closest('#container')) { chart.parentNode.remove(); }
    var container = document.getElementById('container');
    if (container) { container.remove(); }

    var fragment = alternate.content.cloneNode(true);
    var newToolbar = fragment.querySelector('#toolbar');
    if (liveToolbar && newToolbar) { newToolbar.parentNode.replaceChild(liveToolbar, newToolbar); }
    alternate.parentNode.insertBefore(fragment, alternate);
    root.classList.toggle('modern-ui', wantsModern);
  } catch (e) { /* the bundle applies the theme later */ }
})();
