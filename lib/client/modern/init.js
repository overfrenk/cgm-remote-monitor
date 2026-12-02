'use strict';

/**
 * One-time DOM setup for the modern theme: drawer headers with close buttons,
 * keyboard activation for the range buttons, and a chart redraw when the chart
 * container is resized.
 *
 * @param client
 * @param $           jQuery
 * @param redrawChart function (isInitial) that re-renders the chart
 */
module.exports = function initModernTheme (client, $, redrawChart) {
  // Keep tooltips on the button bar inside the viewport.
  $('#buttonbar .tip').each(function adjust () {
    var tip = $(this).data('tooltip');
    if (!tip) { return; }

    tip.options = $.extend({}, tip.options, {
      offset: 6
      , gravity: function gravity () {
        var center = $(this).offset().left + this.offsetWidth / 2;
        var half = $(this).data('tooltip').tip()[0].offsetWidth / 2;
        var scrollLeft = $(window).scrollLeft();
        if (center - half < scrollLeft + 8) { return 'nw'; }
        if (center + half > scrollLeft + document.documentElement.clientWidth - 8) { return 'ne'; }
        return 'n';
      }
    });
  });

  function addHeader ($drawer, titleId, title, toggleSelector) {
    if (!$drawer.length || $drawer.children('.modern-drawer-header').length) { return false; }

    var $header = $('<div class="modern-drawer-header"></div>');
    $header.append($('<h2></h2>').attr('id', titleId).text(client.translate(title)));
    $header.append($('<button type="button" class="modern-drawer-close">×</button>')
      .attr('aria-label', client.translate('Close'))
      .on('click', function close () {
        client.browserUtils.closeLastOpenedDrawer();
        $(toggleSelector).trigger('focus');
      }));

    $drawer.prepend($header).attr({ role: 'region', 'aria-labelledby': titleId });
    return true;
  }

  if (addHeader($('#drawer'), 'modern-settings-title', 'Settings', '#drawerToggle')) {
    // Keep the Save button pinned below the form content.
    $('#settings-form').append($('#settings-form > .actions'));
  }

  if (addHeader($('#treatmentDrawer'), 'modern-treatment-title', 'Care Portal', '#treatmentDrawerToggle')) {
    $('#treatment-form').append($('<div class="modern-treatment-actions"></div>').append($('#treatment-submit')));
  }

  // Range buttons and the glucose value act like buttons for the keyboard.
  $('.focus-range li[role="button"], .bgButton').on('keydown', function activate (event) {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      $(this).trigger('click');
    }
  });

  var chartContainer = document.getElementById('chartContainer');
  if (window.ResizeObserver && chartContainer) {
    var frame;
    new window.ResizeObserver(function onResize () {
      if (frame) { return; }
      frame = window.requestAnimationFrame(function redraw () {
        frame = null;
        if (client.chart) { redrawChart(false); }
      });
    }).observe(chartContainer);
  }

  var $ranges = $('.focus-range li[data-hours]');
  function syncPressed () {
    $ranges.each(function press () {
      $(this).attr('aria-pressed', $(this).hasClass('selected') ? 'true' : 'false');
    });
  }
  $('.focus-range').on('click', syncPressed);
  syncPressed();
};
