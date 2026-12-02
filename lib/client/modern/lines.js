'use strict';

var series = require('./series');

/**
 * Draw the smoothed glucose trace, the target band, the forecast lines and the
 * labels for either the focus chart or (isContext) the brush context chart.
 */
module.exports = function drawModernLines (client, d3, isContext) {
  var chart = client.chart;
  var layer = isContext ? chart.context : chart.focus;
  var xScale = isContext ? chart.xScale2 : chart.xScale;
  var yScale = isContext ? chart.yScale2 : chart.yScale;
  var height = isContext ? chart.contextHeight : chart.focusHeight;

  var lines = layer.selectAll('g.modern-lines').data([null]).join('g').attr('class', 'modern-lines');
  lines.lower();

  var clipId = isContext ? 'modern-context-clip' : 'modern-focus-clip';
  lines.selectAll('clipPath').data([null]).join('clipPath').attr('id', clipId)
    .selectAll('rect').data([null]).join('rect')
    .attr('width', Math.max(0, chart.prevChartWidth))
    .attr('height', Math.max(0, height));

  var plot = lines.selectAll('g.modern-plot').data([null]).join('g')
    .attr('class', 'modern-plot')
    .attr('clip-path', 'url(#' + clipId + ')');

  if (!isContext) {
    var thresholds = client.settings.thresholds;
    var top = yScale(client.utils.scaleMgdl(thresholds.bgTargetTop));
    var bottom = yScale(client.utils.scaleMgdl(thresholds.bgTargetBottom));

    plot.selectAll('rect.modern-target-band').data([null]).join('rect')
      .attr('class', 'modern-target-band')
      .attr('x', 0)
      .attr('y', top)
      .attr('width', chart.prevChartWidth)
      .attr('height', Math.max(0, bottom - top));
  }

  var smooth = d3.line()
    .x(function x (d) { return xScale(new Date(d.mills)); })
    .y(function y (d) { return yScale(client.sbx.scaleEntry(d)); })
    .curve(d3.curveBasis);

  var sgvs = client.entries.filter(function onlySgv (d) { return d.type === 'sgv'; });
  var segments = series.segments(sgvs);

  var connected = new Set();
  segments.forEach(function mark (s) {
    s.points.forEach(function add (p) { connected.add(p); });
  });

  // Dots that sit on the trace are hidden by CSS; only outliers stay visible.
  layer.selectAll(isContext ? 'circle' : 'circle.entry-dot')
    .classed('modern-connected-sample', function isConnected (d) {
      return d && d.type === 'sgv' && connected.has(d) && d.color !== 'red' &&
        !(client.latestSGV && d.mills === client.latestSGV.mills);
    });

  plot.selectAll('path.modern-trace').data(segments).join('path')
    .attr('class', 'modern-trace')
    .attr('stroke', function stroke (s) { return s.color; })
    .attr('d', function path (s) { return smooth(s.points); });

  if (isContext) { return; }

  var forecastLine = d3.line()
    .x(function x (d) { return xScale(new Date(d.mills)); })
    .y(function y (d) { return yScale(client.sbx.scaleEntry(d)); })
    .curve(d3.curveMonotoneX);

  plot.selectAll('path.modern-forecast-line').data(series.forecasts(chart.getForecastData())).join('path')
    .attr('class', 'modern-forecast-line')
    .attr('stroke', function stroke (s) { return s.color; })
    .attr('d', function path (s) { return forecastLine(s.points); });

  layer.selectAll('text.modern-trace-label').data(segments.length ? [null] : []).join('text')
    .attr('class', 'modern-trace-label')
    .attr('x', 8)
    .attr('y', 15)
    .text(client.translate('Smoothed trend'));

  var nowX = xScale(new Date(client.now));
  var showNow = nowX >= 40 && nowX <= chart.prevChartWidth - 20 ? [nowX] : [];
  layer.selectAll('text.modern-now-label').data(showNow).join('text')
    .attr('class', 'modern-now-label')
    .attr('x', function x (d) { return d - 8; })
    .attr('y', 15)
    .text(client.translate('Now'));
};
