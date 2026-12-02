'use strict';

var series = require('./series');

var MAX_SERIES_GAP = 5 * 60 * 1000;

/**
 * Column hover for the focus chart: snaps to the nearest reading time and
 * reports every dot (glucose, BG checks, forecasts) at that time.
 *
 * @param client
 * @param d3
 * @param onColumn  function (event, nodes, mills)
 * @param onLeave   function ()
 * @param onSuppress function () called while the pointer is over other elements
 * @returns function (event, mills) that re-runs the column lookup
 */
module.exports = function attachModernHover (client, d3, onColumn, onLeave, onSuppress) {
  var chart = client.chart;
  var focus = chart.focus;

  client.tooltip.classed('modern-chart-tooltip', true);

  var columns = new Map();
  var forecastSeries = new Map();

  focus.selectAll('circle.entry-dot, circle.forecast-dot').each(function collect (d) {
    var cx = +this.getAttribute('cx');
    if (!['sgv', 'mbg', 'forecast'].includes(d.type) ||
      !series.valid(d, d.type === 'forecast' ? 13 : 39) ||
      cx < 0 || cx > chart.prevChartWidth) {
      return;
    }

    var mills = d.type === 'forecast' && Number.isFinite(d.forecastMills) ? d.forecastMills : d.mills;
    if (!columns.has(mills)) { columns.set(mills, { mills: mills, nodes: [] }); }
    columns.get(mills).nodes.push(this);

    if (d.type === 'forecast') {
      var key = JSON.stringify([d.info && d.info.type, d.forecastType, d.forecastSeries]);
      if (!forecastSeries.has(key)) { forecastSeries.set(key, []); }
      forecastSeries.get(key).push({ mills: mills, node: this });
    }
  });

  var sorted = Array.from(columns.values()).sort(function byTime (a, b) {
    return a.mills - b.mills;
  });
  var nearest = d3.bisector(function time (c) { return c.mills; }).center;

  function lookup (event, mills) {
    if (!sorted.length) {
      onLeave();
      return;
    }

    var column = sorted[nearest(sorted, mills)];
    var nodes = column.nodes.filter(function notForecast (node) {
      return d3.select(node).datum().type !== 'forecast';
    });

    forecastSeries.forEach(function addForecast (points) {
      var point = points[nearest(points, column.mills)];
      if (Math.abs(point.mills - column.mills) <= points.tolerance) {
        nodes.push(point.node);
      }
    });

    onColumn(event, nodes, column.mills);
  }

  // Half the typical spacing of each forecast series decides how far it reaches.
  forecastSeries.forEach(function tolerance (points) {
    points.sort(function byTime (a, b) { return a.mills - b.mills; });
    var gaps = points.slice(1)
      .map(function gap (p, i) { return p.mills - points[i].mills; })
      .filter(function inRange (g) { return g > 0 && g <= MAX_SERIES_GAP; })
      .sort(function numeric (a, b) { return a - b; });
    points.tolerance = (gaps.length ? gaps[Math.floor((gaps.length - 1) / 2)] : MAX_SERIES_GAP) / 2;
  });

  focus.selectAll('rect.modern-hover-area').data([null]).join('rect')
    .attr('class', 'modern-hover-area')
    .attr('width', chart.prevChartWidth)
    .attr('height', chart.focusHeight)
    .attr('fill', 'transparent')
    .attr('pointer-events', 'all')
    .lower();

  focus.on('mousemove.modern-column', function onMove (event) {
    var overOther = event.target.closest &&
      event.target.closest('.treatment-dot, .draggable-treatment, .g-duration, .g-profile, .drag-area');
    if (event.buttons || client.editMode || overOther) {
      focus.selectAll('.modern-hover-dot, .modern-hover-guide').remove();
      if (onSuppress) { onSuppress(); }
      return;
    }

    var pointer = d3.pointer(event, focus.node());
    if (!sorted.length || pointer[0] < 0 || pointer[0] > chart.prevChartWidth ||
      pointer[1] < 0 || pointer[1] > chart.focusHeight) {
      onLeave();
    } else {
      lookup(event, +chart.xScale.invert(pointer[0]));
    }
  }).on('mouseleave.modern-column', onLeave);

  return lookup;
};
