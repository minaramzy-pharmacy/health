/* متابعة الوزن — الحفظ على جهاز الزائر فقط */
(function () {
  'use strict';

  var KEY = 'mrp-weight-log-v1';
  var form = document.getElementById('track-form');
  if (!form) return;

  var el = {
    weight: document.getElementById('t-weight'),
    date: document.getElementById('t-date'),
    weightError: document.getElementById('t-weight-error'),
    dateError: document.getElementById('t-date-error'),
    status: document.getElementById('track-status'),
    summary: document.getElementById('track-summary'),
    current: document.getElementById('t-current'),
    start: document.getElementById('t-start'),
    change: document.getElementById('t-change'),
    rangeBox: document.getElementById('t-range-box'),
    rangeLabel: document.getElementById('t-range-label'),
    range: document.getElementById('t-range'),
    chartWrap: document.getElementById('track-chart-wrap'),
    chart: document.getElementById('track-chart'),
    list: document.getElementById('track-list'),
    empty: document.getElementById('track-empty'),
    clear: document.getElementById('track-clear'),
    height: document.getElementById('height')
  };

  var num = new Intl.NumberFormat('en-US', { maximumFractionDigits: 1 });
  var dateFmt = new Intl.DateTimeFormat('ar-EG-u-nu-latn', { day: 'numeric', month: 'long' });
  var storageOK = true;
  var entries = load();

  /* ---------- storage ---------- */

  function load() {
    try {
      var raw = window.localStorage.getItem(KEY);
      if (!raw) return [];
      var list = JSON.parse(raw);
      if (!Array.isArray(list)) return [];
      return list
        .filter(function (e) {
          return e && typeof e.d === 'string' && isFinite(Number(e.w)) && Number(e.w) >= 30 && Number(e.w) <= 250;
        })
        .map(function (e) { return { d: e.d, w: Math.round(Number(e.w) * 10) / 10 }; });
    } catch (err) {
      storageOK = false;
      return [];
    }
  }

  function save() {
    try {
      window.localStorage.setItem(KEY, JSON.stringify(entries));
      storageOK = true;
    } catch (err) {
      storageOK = false;
    }
    if (!storageOK) {
      el.status.textContent = 'المتصفح مش بيسمح بالحفظ على الجهاز ده، فالسجل هيتمسح أول ما تقفل الصفحة.';
    }
  }

  /* ---------- helpers ---------- */

  function todayISO() {
    var d = new Date();
    var m = String(d.getMonth() + 1);
    var day = String(d.getDate());
    return d.getFullYear() + '-' + (m.length < 2 ? '0' + m : m) + '-' + (day.length < 2 ? '0' + day : day);
  }

  function isoToDate(iso) {
    var parts = iso.split('-');
    return new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
  }

  function byDate(a, b) { return a.d < b.d ? -1 : a.d > b.d ? 1 : 0; }

  function one(n) { return num.format(Math.round(n * 10) / 10); }

  function fixed1(n) { return (Math.round(n * 10) / 10).toFixed(1); }

  function shortDate(iso) {
    try { return dateFmt.format(isoToDate(iso)); } catch (err) { return iso; }
  }

  function heightCm() {
    var v = Number(el.height && el.height.value);
    return isFinite(v) && v >= 120 && v <= 220 ? v : 0;
  }

  /* ---------- render ---------- */

  function render() {
    var data = entries.slice().sort(byDate);
    var has = data.length > 0;

    el.empty.hidden = has;
    el.summary.hidden = !has;
    el.chartWrap.hidden = !has;

    if (!has) {
      el.chart.innerHTML = '';
      el.list.innerHTML = '';
      return;
    }

    var first = data[0];
    var last = data[data.length - 1];
    var diff = Math.round((last.w - first.w) * 10) / 10;

    el.current.textContent = one(last.w);
    el.start.textContent = one(first.w);

    var sign = diff > 0 ? '+' : diff < 0 ? '−' : '';
    el.change.textContent = sign + one(Math.abs(diff)) + ' كجم';
    el.change.className = 'track-stat-value ' + (diff < 0 ? 'is-down' : diff > 0 ? 'is-up' : 'is-flat');

    var h = heightCm();
    if (h) {
      var hm = h / 100;
      el.rangeLabel.textContent = 'الوزن الصحي لطولك (' + num.format(h) + ' سم)';
      el.range.textContent = 'من ' + fixed1(18.5 * hm * hm) + ' لـ ' + fixed1(24.9 * hm * hm);
      el.rangeBox.hidden = false;
    } else {
      el.rangeBox.hidden = true;
    }

    drawChart(data);
    drawList(data);
  }

  function drawList(data) {
    var html = '';
    for (var i = data.length - 1; i >= 0; i--) {
      var e = data[i];
      var delta = i > 0 ? Math.round((e.w - data[i - 1].w) * 10) / 10 : null;
      var dTxt = '';
      var dCls = '';
      if (delta !== null) {
        dTxt = (delta > 0 ? '+' : delta < 0 ? '−' : '') + one(Math.abs(delta));
        dCls = delta < 0 ? 'is-down' : delta > 0 ? 'is-up' : 'is-flat';
      }
      html += '<li class="track-row">' +
        '<span class="track-row-date">' + shortDate(e.d) + '</span>' +
        '<span class="track-row-weight">' + one(e.w) + ' كجم</span>' +
        '<span class="track-row-delta ' + dCls + '">' + (dTxt || '—') + '</span>' +
        '<button class="track-del" type="button" data-date="' + e.d + '" aria-label="احذف قياس ' + shortDate(e.d) + '">حذف</button>' +
        '</li>';
    }
    el.list.innerHTML = html;
  }

  function drawChart(data) {
    var box = el.chart;
    var W = Math.max(260, box.clientWidth || 320);
    var H = W < 480 ? 150 : 200;
    var padL = 34, padR = 10, padT = 14, padB = 26;
    var plotW = W - padL - padR;
    var plotH = H - padT - padB;

    var ws = data.map(function (e) { return e.w; });
    var min = Math.min.apply(null, ws);
    var max = Math.max.apply(null, ws);
    if (max - min < 2) {
      var mid = (max + min) / 2;
      min = mid - 1.2;
      max = mid + 1.2;
    } else {
      var pad = (max - min) * 0.18;
      min -= pad;
      max += pad;
    }

    function x(i) {
      return data.length === 1 ? padL + plotW / 2 : padL + (plotW * i) / (data.length - 1);
    }
    function y(v) { return padT + plotH - ((v - min) / (max - min)) * plotH; }

    var pts = data.map(function (e, i) { return [x(i), y(e.w)]; });
    var line = pts.map(function (p, i) { return (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1); }).join(' ');
    var base = padT + plotH;
    var area = line + ' L' + pts[pts.length - 1][0].toFixed(1) + ' ' + base + ' L' + pts[0][0].toFixed(1) + ' ' + base + ' Z';

    var svg = '<svg viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '" style="direction:ltr" role="img" aria-label="رسم بياني لتغير الوزن من ' + one(data[0].w) + ' كجم لـ ' + one(data[data.length - 1].w) + ' كجم">';
    svg += '<line x1="' + padL + '" y1="' + base + '" x2="' + (W - padR) + '" y2="' + base + '" stroke="#E4DBC7" stroke-width="1"/>';
    svg += '<path d="' + area + '" fill="rgba(31,107,79,.10)"/>';
    svg += '<path d="' + line + '" fill="none" stroke="#1F6B4F" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>';
    pts.forEach(function (p, i) {
      var lastDot = i === pts.length - 1;
      svg += '<circle cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="' + (lastDot ? 4.5 : 3.5) + '" fill="' + (lastDot ? '#0B3D2C' : '#FFFFFF') + '" stroke="' + (lastDot ? '#0B3D2C' : '#1F6B4F') + '" stroke-width="2"><title>' + one(data[i].w) + ' كجم</title></circle>';
    });

    var top = one(Math.max.apply(null, ws));
    var bottom = one(Math.min.apply(null, ws));
    svg += '<text x="' + (padL - 8) + '" y="' + (y(Math.max.apply(null, ws)) + 3) + '" text-anchor="end" font-size="10" fill="#5A6B62">' + top + '</text>';
    svg += '<text x="' + (padL - 8) + '" y="' + (y(Math.min.apply(null, ws)) + 3) + '" text-anchor="end" font-size="10" fill="#5A6B62">' + bottom + '</text>';
    svg += '<text x="' + pts[0][0].toFixed(1) + '" y="' + (H - 8) + '" text-anchor="start" font-size="10" fill="#5A6B62">' + shortDate(data[0].d) + '</text>';
    if (data.length > 1) {
      svg += '<text x="' + pts[pts.length - 1][0].toFixed(1) + '" y="' + (H - 8) + '" text-anchor="end" font-size="10" fill="#5A6B62">' + shortDate(data[data.length - 1].d) + '</text>';
    }
    svg += '</svg>';

    box.innerHTML = svg;
  }

  /* ---------- actions ---------- */

  function showError(node, message) {
    if (!node) return;
    node.textContent = message || '';
    node.hidden = !message;
  }

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    el.status.textContent = '';
    showError(el.weightError, '');
    showError(el.dateError, '');

    var w = Number(el.weight.value);
    var iso = el.date.value || todayISO();

    if (!el.weight.value || !isFinite(w) || w < 30 || w > 250) {
      showError(el.weightError, 'اكتب وزن بين 30 و250 كجم.');
      el.weight.focus();
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) {
      showError(el.dateError, 'اختار تاريخ صحيح.');
      return;
    }
    if (iso > todayISO()) {
      showError(el.dateError, 'التاريخ مش ممكن يكون في المستقبل.');
      return;
    }

    var rounded = Math.round(w * 10) / 10;
    var existing = null;
    for (var i = 0; i < entries.length; i++) {
      if (entries[i].d === iso) { existing = entries[i]; break; }
    }
    if (existing) {
      existing.w = rounded;
      el.status.textContent = 'حدّثنا قياس ' + shortDate(iso) + ' لـ ' + one(rounded) + ' كجم.';
    } else {
      entries.push({ d: iso, w: rounded });
      el.status.textContent = 'تم تسجيل ' + one(rounded) + ' كجم.';
    }

    save();
    el.weight.value = '';
    render();
    el.weight.focus();
  });

  el.list.addEventListener('click', function (event) {
    var btn = event.target.closest ? event.target.closest('.track-del') : null;
    if (!btn) return;
    var d = btn.getAttribute('data-date');
    entries = entries.filter(function (e) { return e.d !== d; });
    save();
    el.status.textContent = 'اتحذف قياس ' + shortDate(d) + '.';
    render();
  });

  el.clear.addEventListener('click', function () {
    if (!entries.length) return;
    if (!window.confirm('هيتمسح السجل كله من الجهاز. متأكد؟')) return;
    entries = [];
    save();
    el.status.textContent = 'السجل اتمسح.';
    render();
  });

  if (el.height) {
    el.height.addEventListener('input', function () { if (entries.length) render(); });
    el.height.addEventListener('change', function () { if (entries.length) render(); });
  }

  var resizeTimer = null;
  window.addEventListener('resize', function () {
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(function () { if (entries.length) drawChart(entries.slice().sort(byDate)); }, 150);
  });

  el.date.value = todayISO();
  el.date.max = todayISO();
  render();
})();
