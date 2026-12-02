'use strict';

/**
 * Modern theme behaviour for the Reports page: collapse the filters into a
 * <details> panel and make the report tabs behave like toggle buttons.
 */
module.exports = function initModernReports ($) {
  var filters = $('#report-filters');
  if (filters.length && !filters.parent().hasClass('report-filter-panel')) {
    var panel = $('<details class="report-filter-panel" open></details>');
    panel.append($('<summary></summary>').text(filters.children('legend').text()));
    filters.before(panel);
    panel.append(filters);
  }

  var tabs = $('#tabnav');

  function syncTabs () {
    tabs.find('.menutab').each(function sync () {
      var tab = $(this);
      tab.attr({
        role: 'button'
        , tabindex: '0'
        , 'aria-pressed': tab.hasClass('selected') ? 'true' : 'false'
      });
    });
  }

  tabs.find('.menutab')
    .off('.modernReports')
    .on('click.modernReports', syncTabs)
    .on('keydown.modernReports', function activate (event) {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        $(this).trigger('click');
      }
    });

  syncTabs();
};
