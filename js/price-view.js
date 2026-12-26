/* Dos vistas rapidas de un precio: donde esta dentro de su recorrido (hasta 5 anos) y la minigrafica de los ultimos 12 meses.
   DIPriceView.html(filas [{ts, v}], idioma, formato(v)) -> HTML, o '' si no hay historico suficiente. No rellena huecos: la linea se corta donde faltan datos. */
(function (global) {
  var DAY = 86400000, LOC = { es: 'es-ES', en: 'en-GB', fr: 'fr-FR', it: 'it-IT' };
  var T = {
    es: { r5: 'Dónde está dentro de los últimos 5 años', since: 'Dónde está desde {d}', min: 'mín.', max: 'máx.', lowest: 'En su punto más bajo', highest: 'En su punto más alto', low: 'En el tercio bajo', mid: 'A media altura', high: 'En el tercio alto', y1: 'Últimos 12 meses', vs: 'frente a hace un año' },
    en: { r5: 'Where it sits within the last 5 years', since: 'Where it sits since {d}', min: 'low', max: 'high', lowest: 'At its lowest point', highest: 'At its highest point', low: 'In the bottom third', mid: 'Mid-range', high: 'In the top third', y1: 'Last 12 months', vs: 'vs a year earlier' },
    fr: { r5: 'Position sur les 5 dernières années', since: 'Position depuis {d}', min: 'min.', max: 'max.', lowest: 'Au plus bas', highest: 'Au plus haut', low: 'Dans le tiers bas', mid: 'À mi-hauteur', high: 'Dans le tiers haut', y1: '12 derniers mois', vs: 'sur un an' },
    it: { r5: 'Posizione negli ultimi 5 anni', since: 'Posizione da {d}', min: 'min.', max: 'max.', lowest: 'Al punto più basso', highest: 'Al punto più alto', low: 'Nel terzo basso', mid: 'A metà', high: 'Nel terzo alto', y1: 'Ultimi 12 mesi', vs: 'rispetto a un anno prima' }
  };
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function month(ts, lg) { return new Date(ts).toLocaleDateString(LOC[lg], { month: 'short', year: 'numeric', timeZone: 'UTC' }); }
  function html(rows, lg, fmt) {
    lg = T[lg] ? lg : 'es'; var t = T[lg];
    rows = (rows || []).filter(function (r) { return isFinite(r.ts) && typeof r.v === 'number' && isFinite(r.v); });
    if (rows.length < 12) return '';
    var last = rows[rows.length - 1], end = last.ts, win = rows.filter(function (r) { return r.ts >= end - 5 * 365.25 * DAY - 20 * DAY; });
    var span = end - win[0].ts, out = '';
    if (win.length >= 12 && span >= 700 * DAY) {
      var lo = win[0], hi = win[0];
      win.forEach(function (r) { if (r.v <= lo.v) lo = r; if (r.v >= hi.v) hi = r; });
      if (hi.v > lo.v) {
        var p = (last.v - lo.v) / (hi.v - lo.v) * 100;
        var verdict = last.v <= lo.v ? t.lowest : last.v >= hi.v ? t.highest : p < 33.4 ? t.low : p > 66.6 ? t.high : t.mid;
        var title = span >= 1780 * DAY ? t.r5 : t.since.replace('{d}', month(win[0].ts, lg));
        var a = t.min + ' ' + fmt(lo.v) + ' (' + month(lo.ts, lg) + ')', b = t.max + ' ' + fmt(hi.v) + ' (' + month(hi.ts, lg) + ')';
        out += '<div class="pv-h">' + esc(title) + '</div><div class="pv-track" role="img" aria-label="' + esc(verdict + '. ' + a + ', ' + b) + '"><i style="left:' + p.toFixed(1) + '%"></i></div>' +
          '<div class="pv-ends"><span>' + esc(a) + '</span><span>' + esc(b) + '</span></div><div class="pv-v">' + esc(verdict) + '</div>';
      }
    }
    var yr = rows.filter(function (r) { return r.ts >= end - 372 * DAY; });
    if (yr.length >= 6 && end - yr[0].ts >= 300 * DAY) {
      var mn = Infinity, mx = -Infinity, gaps = [], i;
      for (i = 0; i < yr.length; i++) { if (yr[i].v < mn) mn = yr[i].v; if (yr[i].v > mx) mx = yr[i].v; if (i) gaps.push(yr[i].ts - yr[i - 1].ts); }
      gaps.sort(function (x, y) { return x - y; });
      var med = gaps[Math.floor(gaps.length / 2)], W = 200, H = 34, d = '', t0 = yr[0].ts;
      for (i = 0; i < yr.length; i++) d += (i && yr[i].ts - yr[i - 1].ts <= med * 2.5 ? 'L' : 'M') + (3 + (yr[i].ts - t0) / (end - t0) * (W - 6)).toFixed(1) + ' ' + (mx === mn ? H / 2 : H - 3 - (yr[i].v - mn) / (mx - mn) * (H - 6)).toFixed(1) + ' ';
      /* comparacion con el dato mas cercano a un ano antes (margen de 20 dias) */
      var goal = end - 365 * DAY, prev = null;
      rows.forEach(function (r) { if (!prev || Math.abs(r.ts - goal) < Math.abs(prev.ts - goal)) prev = r; });
      var chg = '', cls = '';
      if (prev && Math.abs(prev.ts - goal) <= 20 * DAY && prev.v > 0) {
        var c = (last.v / prev.v - 1) * 100; cls = c > 0 ? ' pv-up' : c < 0 ? ' pv-down' : '';
        chg = (c > 0 ? '▲ ' : c < 0 ? '▼ ' : '') + Math.abs(c).toLocaleString(LOC[lg], { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + ' % ' + t.vs;
      }
      out += '<div class="pv-h">' + esc(t.y1) + '</div><div class="pv-year' + cls + '"><svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" aria-hidden="true" focusable="false"><path d="' + d + '"/></svg>' + (chg ? '<b>' + esc(chg) + '</b>' : '') + '</div>';
    }
    return out ? '<div class="pv">' + out + '</div>' : '';
  }
  global.DIPriceView = { html: html };
})(window);
