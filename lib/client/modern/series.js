'use strict';

// Helpers that turn glucose entries into continuous, colour-coded segments.

var MAX_GAP = 5 * 60 * 1000;

function valid (entry, minMgdl) {
  return Number.isFinite(entry.mills) &&
    Number.isFinite(entry.mgdl) &&
    entry.mgdl >= (minMgdl || 39) &&
    entry.color !== 'transparent';
}

// Split points into runs of one colour. A run ends at a gap larger than
// 1.5x the typical reading interval (capped at five minutes).
function segments (points, minMgdl) {
  function isValid (p) {
    return valid(p, minMgdl);
  }

  var sorted = points.slice().sort(function byTime (a, b) {
    return a.mills - b.mills;
  });

  var gaps = [];
  sorted.forEach(function collectGaps (p, i) {
    if (!i) { return; }
    var prev = sorted[i - 1];
    var gap = p.mills - prev.mills;
    if (isValid(p) && isValid(prev) && gap > 0 && gap <= MAX_GAP) {
      gaps.push(gap);
    }
  });
  gaps.sort(function numeric (a, b) {
    return a - b;
  });

  var median = gaps.length ? gaps[Math.floor((gaps.length - 1) / 2)] : MAX_GAP;
  var maxGap = 1.5 * Math.min(MAX_GAP, median);

  var result = [];
  var current;

  sorted.forEach(function build (p, i) {
    var prev = sorted[i - 1];
    if (!isValid(p) || !prev || !isValid(prev) || p.mills <= prev.mills || p.mills - prev.mills > maxGap) {
      current = null;
      return;
    }
    var color = p.color || 'grey';
    if (current && current.color === color) {
      current.points.push(p);
    } else {
      current = { color: color, points: [prev, p] };
      result.push(current);
    }
  });

  return result;
}

// One set of segments per forecast series.
function forecasts (points) {
  var groups = new Map();

  points.forEach(function group (p) {
    var key = JSON.stringify([p.info && p.info.type, p.forecastType, p.forecastSeries, p.color]);
    if (!groups.has(key)) { groups.set(key, []); }
    groups.get(key).push(p);
  });

  var result = [];
  groups.forEach(function addGroup (group) {
    result = result.concat(segments(group, 13));
  });
  return result;
}

module.exports = { segments: segments, forecasts: forecasts, valid: valid };
