'use strict';

/**
 * Keep the rendered dashboard in sync with the active theme.
 *
 * The server renders the layout for the server-side THEME and keeps the other
 * layout inert inside <template id="alternate-dashboard">. When the browser
 * setting selects a different layout, swap them before the client caches any
 * of the dashboard's DOM nodes.
 */
function applyTheme (doc, theme) {
  var wantsModern = theme === 'modern';
  var root = doc.documentElement;

  if (root.classList.contains('modern-ui') !== wantsModern) {
    var alternate = doc.getElementById('alternate-dashboard');

    if (alternate && alternate.content) {
      var liveToolbar = doc.getElementById('toolbar');

      // The classic layout keeps the chart outside #container.
      var chart = doc.getElementById('chartContainer');
      if (chart && !chart.closest('#container')) {
        chart.parentNode.remove();
      }

      var container = doc.getElementById('container');
      if (container) {
        container.remove();
      }

      var fragment = alternate.content.cloneNode(true);

      // Both layouts share the same toolbar. Keep the live one so the click
      // handlers already bound to its buttons (menu, Care Portal, ...) survive.
      var newToolbar = fragment.getElementById ? fragment.getElementById('toolbar') : fragment.querySelector('#toolbar');
      if (liveToolbar && newToolbar) {
        newToolbar.parentNode.replaceChild(liveToolbar, newToolbar);
      }

      alternate.parentNode.insertBefore(fragment, alternate);
    }
  }

  root.classList.toggle('modern-ui', wantsModern);
}

module.exports = applyTheme;
