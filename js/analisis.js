/* Dehesa Index — Análisis técnico de precios. ES5.
   Datos: data/views/compare/index.json + data/views/compare/<producto>.json (series mensuales en unidad y moneda ORIGINALES, medias mensuales de la fuente).
   Tres vistas, todas calculadas en el navegador sobre los puntos publicados (nada se inventa ni se convierte):
   - medias móviles de 3, 6 y 12 meses sobre el precio;
   - estacionalidad: un año contra otro, mes a mes, con la media de los años completos;
   - diferencias: variación frente al mismo mes del año anterior, variación mensual y diferencia entre dos series de la misma unidad y moneda. */
(function () {
  'use strict';
  var T = {
    es: { title: 'Análisis técnico de precios', sub: 'Medias móviles, estacionalidad año contra año y diferencias entre meses o países, calculadas sobre los datos publicados.',
      prod: 'Producto', ser: 'Serie', tabMa: 'Medias móviles', tabSe: 'Estacionalidad', tabDf: 'Diferencias', price: 'Precio', ma: 'Media de {n} meses',
      maNote: 'Cada media móvil es el promedio de los últimos {n} meses publicados; empieza cuando hay {n} meses de dato seguidos.',
      posAbove: 'El último dato ({v}) está un {p} % por encima de la media de {n} meses ({m}).', posBelow: 'El último dato ({v}) está un {p} % por debajo de la media de {n} meses ({m}).',
      posNote: 'Es una descripción del dato, no una señal de compra ni de venta.',
      years: 'Años', avg: 'Media de años completos', idxMode: 'Índice (media del año = 100)', origMode: 'Valor original', seaNote: 'Cada línea es un año; solo se dibujan los años con al menos 9 meses de dato. La media se calcula con los años completos (12 meses), sin contar el año en curso.',
      seaBest: 'Mes de media más alta: {a}; más baja: {b} (años completos: {n}).', seaNone: 'Esta serie no tiene años completos suficientes para calcular una estacionalidad.',
      yoy: 'Frente al mismo mes del año anterior', mom: 'Frente al mes anterior', spread: 'Diferencia entre dos series', vs: 'Comparar con', pct: 'Variación (%)', diff: 'Diferencia',
      spreadNote: 'Solo se pueden restar series con la misma moneda y unidad. No es lo mismo el producto, la calidad ni la fecha exacta de cada fuente: la diferencia es orientativa.', noPair: 'No hay otra serie de este producto con la misma moneda y unidad.',
      none: 'Sin datos para esta selección.', short: 'Esta serie tiene muy pocos datos para este análisis.', src: 'Fuente', last: 'Último dato', lastPartial: 'El último mes puede estar incompleto (media de las cotizaciones publicadas hasta la fecha).',
      stale: 'Atención: el último dato de esta serie es antiguo ({d}).', meth: 'Metodología', unit: 'Unidad', orig: 'valor original', months: ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'], vsLbl: '{a} menos {b}', avg12: 'Media 12 meses' },
    en: { title: 'Technical price analysis', sub: 'Moving averages, year-on-year seasonality and differences between months or countries, calculated on the published data.',
      prod: 'Product', ser: 'Series', tabMa: 'Moving averages', tabSe: 'Seasonality', tabDf: 'Differences', price: 'Price', ma: '{n}-month average',
      maNote: 'Each moving average is the mean of the last {n} published months; it starts once {n} consecutive months of data exist.',
      posAbove: 'The latest value ({v}) is {p} % above the {n}-month average ({m}).', posBelow: 'The latest value ({v}) is {p} % below the {n}-month average ({m}).',
      posNote: 'This describes the data; it is not a buy or sell signal.',
      years: 'Years', avg: 'Average of full years', idxMode: 'Index (year average = 100)', origMode: 'Original value', seaNote: 'Each line is one year; only years with at least 9 months of data are drawn. The average uses full years (12 months), leaving out the current year.',
      seaBest: 'Month with the highest average: {a}; lowest: {b} (full years: {n}).', seaNone: 'This series does not have enough full years to calculate seasonality.',
      yoy: 'Versus the same month a year earlier', mom: 'Versus the previous month', spread: 'Difference between two series', vs: 'Compare with', pct: 'Change (%)', diff: 'Difference',
      spreadNote: 'Only series with the same currency and unit can be subtracted. Product, grade and exact date differ between sources, so the difference is indicative.', noPair: 'There is no other series for this product with the same currency and unit.',
      none: 'No data for this selection.', short: 'This series has too little data for this analysis.', src: 'Source', last: 'Latest data', lastPartial: 'The latest month may be incomplete (average of the quotes published so far).',
      stale: 'Note: the latest data point of this series is old ({d}).', meth: 'Methodology', unit: 'Unit', orig: 'original value', months: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], vsLbl: '{a} minus {b}', avg12: '12-month average' },
    fr: { title: 'Analyse technique des prix', sub: 'Moyennes mobiles, saisonnalité année par année et écarts entre mois ou pays, calculés sur les données publiées.',
      prod: 'Produit', ser: 'Série', tabMa: 'Moyennes mobiles', tabSe: 'Saisonnalité', tabDf: 'Écarts', price: 'Prix', ma: 'Moyenne sur {n} mois',
      maNote: 'Chaque moyenne mobile est la moyenne des {n} derniers mois publiés ; elle commence quand il existe {n} mois consécutifs de données.',
      posAbove: 'La dernière valeur ({v}) est {p} % au-dessus de la moyenne sur {n} mois ({m}).', posBelow: 'La dernière valeur ({v}) est {p} % en dessous de la moyenne sur {n} mois ({m}).',
      posNote: 'Il s’agit d’une description des données, pas d’un signal d’achat ou de vente.',
      years: 'Années', avg: 'Moyenne des années complètes', idxMode: 'Indice (moyenne de l’année = 100)', origMode: 'Valeur d’origine', seaNote: 'Chaque ligne est une année ; seules les années avec au moins 9 mois de données sont tracées. La moyenne utilise les années complètes (12 mois), sans l’année en cours.',
      seaBest: 'Mois à la moyenne la plus haute : {a} ; la plus basse : {b} (années complètes : {n}).', seaNone: 'Cette série n’a pas assez d’années complètes pour calculer une saisonnalité.',
      yoy: 'Par rapport au même mois un an plus tôt', mom: 'Par rapport au mois précédent', spread: 'Écart entre deux séries', vs: 'Comparer avec', pct: 'Variation (%)', diff: 'Écart',
      spreadNote: 'Seules des séries de même devise et de même unité peuvent être soustraites. Produit, qualité et date exacte diffèrent selon les sources : l’écart est indicatif.', noPair: 'Il n’existe pas d’autre série de ce produit avec la même devise et la même unité.',
      none: 'Aucune donnée pour cette sélection.', short: 'Cette série a trop peu de données pour cette analyse.', src: 'Source', last: 'Dernière donnée', lastPartial: 'Le dernier mois peut être incomplet (moyenne des cotations publiées à ce jour).',
      stale: 'Attention : la dernière donnée de cette série est ancienne ({d}).', meth: 'Méthodologie', unit: 'Unité', orig: 'valeur d’origine', months: ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'], vsLbl: '{a} moins {b}', avg12: 'Moyenne 12 mois' },
    it: { title: 'Analisi tecnica dei prezzi', sub: 'Medie mobili, stagionalità anno su anno e differenze tra mesi o paesi, calcolate sui dati pubblicati.',
      prod: 'Prodotto', ser: 'Serie', tabMa: 'Medie mobili', tabSe: 'Stagionalità', tabDf: 'Differenze', price: 'Prezzo', ma: 'Media a {n} mesi',
      maNote: 'Ogni media mobile è la media degli ultimi {n} mesi pubblicati; parte quando ci sono {n} mesi consecutivi di dati.',
      posAbove: 'L’ultimo dato ({v}) è il {p} % sopra la media a {n} mesi ({m}).', posBelow: 'L’ultimo dato ({v}) è il {p} % sotto la media a {n} mesi ({m}).',
      posNote: 'È una descrizione del dato, non un segnale di acquisto o di vendita.',
      years: 'Anni', avg: 'Media degli anni completi', idxMode: 'Indice (media dell’anno = 100)', origMode: 'Valore originale', seaNote: 'Ogni linea è un anno; si tracciano solo gli anni con almeno 9 mesi di dati. La media usa gli anni completi (12 mesi), senza l’anno in corso.',
      seaBest: 'Mese con la media più alta: {a}; più bassa: {b} (anni completi: {n}).', seaNone: 'Questa serie non ha abbastanza anni completi per calcolare una stagionalità.',
      yoy: 'Rispetto allo stesso mese dell’anno prima', mom: 'Rispetto al mese precedente', spread: 'Differenza tra due serie', vs: 'Confronta con', pct: 'Variazione (%)', diff: 'Differenza',
      spreadNote: 'Si possono sottrarre solo serie con la stessa valuta e unità. Prodotto, qualità e data esatta cambiano da fonte a fonte: la differenza è indicativa.', noPair: 'Non c’è un’altra serie di questo prodotto con la stessa valuta e unità.',
      none: 'Nessun dato per questa selezione.', short: 'Questa serie ha troppo pochi dati per questa analisi.', src: 'Fonte', last: 'Ultimo dato', lastPartial: 'L’ultimo mese può essere incompleto (media delle quotazioni pubblicate finora).',
      stale: 'Attenzione: l’ultimo dato di questa serie è vecchio ({d}).', meth: 'Metodologia', unit: 'Unità', orig: 'valore originale', months: ['gen', 'feb', 'mar', 'apr', 'mag', 'giu', 'lug', 'ago', 'set', 'ott', 'nov', 'dic'], vsLbl: '{a} meno {b}', avg12: 'Media 12 mesi' }
  };
  var COL = ['#2f6b4a', '#c0662d', '#3b6fa8', '#8c5a9e', '#b08a1f', '#5f6b70', '#7a3b3b', '#2d6e7e'];
  var ST = { tab: 'ma', p: 'trigo', s: 0, ma: { 3: false, 6: true, 12: true }, idx: false, df: 'yoy', vs: null }, IX = null, PD = {};
  function lang() { return window.DehesaShared && window.DehesaShared.getLang ? window.DehesaShared.getLang() : 'es'; }
  function tt() { return T[lang()] || T.es; }
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function fmt(s, o) { return String(s).replace(/\{(\w+)\}/g, function (m, k) { return o[k] !== undefined ? o[k] : m; }); }
  function nf(v, d) { if (typeof v !== 'number' || !isFinite(v)) return '–'; var dd = d != null ? d : (Math.abs(v) >= 1000 ? 0 : Math.abs(v) >= 100 ? 1 : 2); try { return v.toLocaleString(lang(), { minimumFractionDigits: dd, maximumFractionDigits: dd }); } catch (e) { return v.toFixed(dd); } }
  function ts(ym) { return Date.UTC(+ym.slice(0, 4), +ym.slice(5, 7) - 1, 1); }
  function iso(c) { return c === 'EL' ? 'GR' : c === 'UK' ? 'GB' : c; }
  function cname(c) { if (c === 'EU') return { es: 'Unión Europea', en: 'European Union', fr: 'Union européenne', it: 'Unione europea' }[lang()]; var ag = window.DIAgg && window.DIAgg.label && window.DIAgg.label(c, lang()); if (ag) return ag; try { return new Intl.DisplayNames([lang()], { type: 'region' }).of(iso(c)) || c; } catch (e) { return c; } }
  function sname(s) { return cname(s.c) + (s.m ? ' · ' + s.m : ''); }
  function monthLbl(ym) { return DehesaChart.fmtMonth(ts(ym)); }
  /* ---------- cálculos (funciones puras, expuestas para las pruebas) ---------- */
  function consecutive(points) { // puntos mensuales; devuelve los índices donde el mes es el siguiente al anterior
    var ok = [true], i, a, b;
    for (i = 1; i < points.length; i++) { a = points[i - 1][0]; b = points[i][0]; ok.push((+b.slice(0, 4)) * 12 + (+b.slice(5, 7)) === (+a.slice(0, 4)) * 12 + (+a.slice(5, 7)) + 1); }
    return ok;
  }
  function sma(points, n) { // media móvil de n meses seguidos; null si faltan meses
    var ok = consecutive(points), out = [], i, j, s, run = 0;
    for (i = 0; i < points.length; i++) {
      run = ok[i] ? run + 1 : 1;
      if (run < n) { out.push(null); continue; }
      s = 0; for (j = i - n + 1; j <= i; j++) s += points[j][1];
      out.push(s / n);
    }
    return out;
  }
  function byMonth(points) { var m = {}; points.forEach(function (p) { m[p[0]] = p[1]; }); return m; }
  function seasonal(points) { // {years:{año:[12 valores|null]}, full:[años completos], avg:[12]|null}
    var Y = {}, full = [], avg = null, cur = points.length ? +points[points.length - 1][0].slice(0, 4) : 0;
    points.forEach(function (p) { var y = p[0].slice(0, 4), m = +p[0].slice(5, 7) - 1; if (!Y[y]) { Y[y] = []; for (var k = 0; k < 12; k++) Y[y].push(null); } Y[y][m] = p[1]; });
    Object.keys(Y).forEach(function (y) { var n = Y[y].filter(function (v) { return v !== null; }).length; if (n === 12 && +y < cur) full.push(y); });
    if (full.length >= 2) { avg = []; for (var m = 0; m < 12; m++) avg.push(full.reduce(function (a, y) { return a + Y[y][m]; }, 0) / full.length); }
    return { years: Y, full: full, avg: avg };
  }
  function changeYoy(points) { var m = byMonth(points), out = []; points.forEach(function (p) { var k = (+p[0].slice(0, 4) - 1) + p[0].slice(4), o = m[k]; if (o != null && o !== 0) out.push([p[0], (p[1] / o - 1) * 100]); }); return out; }
  function changeMom(points) { var ok = consecutive(points), out = [], i; for (i = 1; i < points.length; i++) if (ok[i] && points[i - 1][1] !== 0) out.push([points[i][0], (points[i][1] / points[i - 1][1] - 1) * 100]); return out; }
  function spreadOf(a, b) { var mb = byMonth(b), out = []; a.forEach(function (p) { if (mb[p[0]] != null) out.push([p[0], p[1] - mb[p[0]]]); }); return out; }
  /* ---------- pantalla ---------- */
  function cur() { var p = PD[ST.p]; return p && p.series[ST.s] ? p.series[ST.s] : null; }
  function pts(arr, name) { return arr.map(function (q) { return { x: ts(q[0]), y: q[1], l: monthLbl(q[0]) }; }); }
  function srcLine(s, t) {
    var h = '<p class="di-movers-hint">' + esc(t.src) + ': ' + esc(s.src || '') + ' · ' + esc(t.unit) + ': ' + esc(s.unit) + ' · ' + esc(t.last) + ': ' + esc(s.latest[0]) + ' (' + esc(nf(s.latest[1], 2) + ' ' + s.unit) + ')</p>';
    try { if (window.DICite && s.sourceId) h += '<div class="ds-cites">' + window.DICite.html(s.sourceId, { period: s.latest[0] }) + '</div>'; } catch (e) { }
    return h;
  }
  function tabMa(s, t) {
    var P = s.points, h = '', ser = [{ name: t.price, color: COL[0], pts: pts(P) }], vf = {}, u = s.unit, ci = 1, notes = [];
    vf[t.price] = function (y) { return nf(y) + ' ' + u; };
    h += '<div class="di-compare-bar" style="display:flex;gap:14px;flex-wrap:wrap;margin:0 0 8px">';
    [3, 6, 12].forEach(function (n) { h += '<label style="font-size:13px"><input type="checkbox" data-ma="' + n + '"' + (ST.ma[n] ? ' checked' : '') + '> ' + esc(fmt(t.ma, { n: n })) + '</label>'; });
    h += '</div>';
    [3, 6, 12].forEach(function (n) {
      if (!ST.ma[n]) return;
      var a = sma(P, n), q = []; a.forEach(function (v, i) { if (v !== null) q.push({ x: ts(P[i][0]), y: v, l: monthLbl(P[i][0]) }); });
      if (!q.length) return;
      var nm = fmt(t.ma, { n: n }); vf[nm] = vf[t.price]; ser.push({ name: nm, color: COL[ci++ % COL.length], pts: q, dash: n === 12 });
    });
    h += DehesaChart.render({ series: ser, xMode: 'time', yTitle: u, legend: true, vFmtS: vf, aria: t.tabMa + ' · ' + u });
    var last = P[P.length - 1], pos = [12, 6, 3].filter(function (n) { return ST.ma[n]; })[0];
    if (pos) { var a2 = sma(P, pos), m = a2[a2.length - 1]; if (m) { var pc = (last[1] / m - 1) * 100; h += '<p style="margin:10px 0 4px"><strong>' + esc(fmt(pc >= 0 ? t.posAbove : t.posBelow, { v: nf(last[1]) + ' ' + u, p: nf(Math.abs(pc), 1), n: pos, m: nf(m) + ' ' + u })) + '</strong> <span class="di-movers-hint">' + esc(t.posNote) + '</span></p>'; } }
    h += '<p class="di-movers-hint">' + esc(fmt(t.maNote, { n: '3 / 6 / 12' })) + '</p>';
    return h;
  }
  function tabSe(s, t) {
    var S = seasonal(s.points), u = s.unit, yrs = Object.keys(S.years).filter(function (y) { return S.years[y].filter(function (v) { return v !== null; }).length >= 9; }).sort().slice(-7), ser = [], vf = {}, h = '', i;
    if (yrs.length < 2) return '<p class="di-movers-hint">' + esc(t.short) + '</p>';
    h += '<div class="di-compare-bar" style="margin:0 0 8px"><label style="font-size:13px"><input type="checkbox" data-idx="1"' + (ST.idx ? ' checked' : '') + '> ' + esc(t.idxMode) + '</label></div>';
    function norm(arr) { if (!ST.idx) return arr; var v = arr.filter(function (x) { return x !== null; }); var m = v.reduce(function (a, b) { return a + b; }, 0) / v.length; return arr.map(function (x) { return x === null ? null : x / m * 100; }); }
    function mk(arr, name, color, dash) { var q = []; arr.forEach(function (v, m) { if (v !== null) q.push({ x: m + 1, y: v, l: t.months[m] }); }); vf[name] = function (y) { return ST.idx ? nf(y, 1) : nf(y) + ' ' + u; }; return { name: name, color: color, pts: q, dash: dash }; }
    yrs.forEach(function (y, k) { ser.push(mk(norm(S.years[y]), y, COL[k % COL.length])); });
    if (S.avg) ser.push(mk(norm(S.avg), t.avg, '#444', true));
    var labels = {}; t.months.forEach(function (m, k) { labels[k + 1] = m; });
    h += DehesaChart.render({ series: ser, xMode: 'index', xLabels: labels, yTitle: ST.idx ? t.idxMode : u, legend: true, vFmtS: vf, aria: t.tabSe + ' · ' + u });
    if (S.avg) { var hi = 0, lo = 0; S.avg.forEach(function (v, m) { if (v > S.avg[hi]) hi = m; if (v < S.avg[lo]) lo = m; }); h += '<p style="margin:10px 0 4px"><strong>' + esc(fmt(t.seaBest, { a: t.months[hi], b: t.months[lo], n: S.full.length })) + '</strong></p>'; }
    else h += '<p class="di-movers-hint">' + esc(t.seaNone) + '</p>';
    h += '<p class="di-movers-hint">' + esc(t.seaNote) + '</p>';
    return h;
  }
  function tabDf(s, t, p) {
    var h = '<div class="di-compare-bar" style="display:flex;gap:8px;flex-wrap:wrap;margin:0 0 10px">', arr, name, vf = {}, yt, pair = null;
    [['yoy', t.yoy], ['mom', t.mom], ['spread', t.spread]].forEach(function (x) { h += '<button type="button" class="di-compare-select" data-df="' + x[0] + '" aria-pressed="' + (ST.df === x[0]) + '" style="cursor:pointer;' + (ST.df === x[0] ? 'font-weight:700;border-color:var(--gold,#b08a1f)' : '') + '">' + esc(x[1]) + '</button>'; });
    h += '</div>';
    if (ST.df === 'spread') {
      var cands = p.series.map(function (z, i) { return { z: z, i: i }; }).filter(function (o) { return o.i !== ST.s && o.z.cur === s.cur && o.z.unit === s.unit; });
      if (!cands.length) return h + '<p class="di-movers-hint">' + esc(t.noPair) + '</p>';
      if (!ST.vs || !cands.some(function (o) { return o.i === ST.vs; })) ST.vs = cands[0].i;
      h += '<p style="margin:0 0 8px"><label style="font-size:13px">' + esc(t.vs) + ' <select class="di-compare-select" id="an-vs">' + cands.map(function (o) { return '<option value="' + o.i + '"' + (o.i === ST.vs ? ' selected' : '') + '>' + esc(sname(o.z)) + '</option>'; }).join('') + '</select></label></p>';
      pair = p.series[ST.vs]; arr = spreadOf(s.points, pair.points); name = fmt(t.vsLbl, { a: sname(s), b: sname(pair) }); yt = t.diff + ' (' + s.unit + ')';
      vf[name] = function (y) { return (y > 0 ? '+' : y < 0 ? '−' : '') + nf(Math.abs(y), 2) + ' ' + s.unit; };
    } else if (ST.df === 'yoy') { arr = changeYoy(s.points); name = t.yoy; yt = t.pct; vf[name] = function (y) { return (y > 0 ? '+' : y < 0 ? '−' : '') + nf(Math.abs(y), 1) + ' %'; }; }
    else { arr = changeMom(s.points); name = t.mom; yt = t.pct; vf[name] = function (y) { return (y > 0 ? '+' : y < 0 ? '−' : '') + nf(Math.abs(y), 1) + ' %'; }; }
    if (arr.length < 3) return h + '<p class="di-movers-hint">' + esc(t.short) + '</p>';
    if (ST.df !== 'spread') arr = arr.slice(-96);
    h += DehesaChart.render({ series: [{ name: name, color: COL[ST.df === 'yoy' ? 0 : ST.df === 'mom' ? 1 : 2], pts: pts(arr) }], xMode: 'time', yTitle: yt, noLegend: true, vFmtS: vf, aria: name });
    var lastv = arr[arr.length - 1]; h += '<p style="margin:10px 0 4px"><strong>' + esc(monthLbl(lastv[0])) + ': ' + esc(vf[name](lastv[1])) + '</strong></p>';
    if (ST.df === 'spread') h += '<p class="di-movers-hint">' + esc(t.spreadNote) + '</p>' + srcLine(pair, t);
    return h;
  }
  function render() {
    var root = document.getElementById('an-body'), t = tt(); if (!root || !IX) return;
    var h1 = document.getElementById('an-h1'), sb = document.getElementById('an-sub'); if (h1) h1.textContent = t.title; if (sb) sb.textContent = t.sub; document.title = t.title + ' | Dehesa Index';
    var p = PD[ST.p], s = cur(), h = '';
    h += '<div class="di-card" style="padding:12px 14px;margin-bottom:12px"><div style="display:flex;gap:12px;flex-wrap:wrap;align-items:center">';
    h += '<label style="font-size:13px">' + esc(t.prod) + ' <select class="di-compare-select" id="an-p">' + Object.keys(IX.products).map(function (k) { return '<option value="' + k + '"' + (k === ST.p ? ' selected' : '') + '>' + esc(IX.products[k].label[lang()] || k) + '</option>'; }).join('') + '</select></label>';
    if (p) h += '<label style="font-size:13px">' + esc(t.ser) + ' <select class="di-compare-select" id="an-s">' + p.series.map(function (z, i) { return '<option value="' + i + '"' + (i === ST.s ? ' selected' : '') + '>' + esc(sname(z)) + ' (' + esc(z.unit) + ')</option>'; }).join('') + '</select></label>';
    h += '</div></div>';
    if (!s || !s.points || s.points.length < 6) { root.innerHTML = h + '<p class="di-movers-hint">' + esc(t.none) + '</p>'; bind(root); return; }
    h += '<div class="di-compare-bar" role="tablist" style="display:flex;gap:8px;flex-wrap:wrap;margin:0 0 10px">';
    [['ma', t.tabMa], ['se', t.tabSe], ['df', t.tabDf]].forEach(function (x) { h += '<button type="button" role="tab" class="di-compare-select" data-tab="' + x[0] + '" aria-selected="' + (ST.tab === x[0]) + '" style="cursor:pointer;' + (ST.tab === x[0] ? 'font-weight:700;border-color:var(--gold,#b08a1f)' : '') + '">' + esc(x[1]) + '</button>'; });
    h += '</div><div class="di-card" style="padding:12px 14px;margin-bottom:12px">';
    h += '<div style="font-weight:600;font-size:13px;margin:0 0 4px">' + esc(p.label[lang()] || ST.p) + ' · ' + esc(sname(s)) + ' <span style="font-weight:400;color:var(--text-faint)">· ' + esc(s.unit) + '</span></div>';
    h += ST.tab === 'ma' ? tabMa(s, t) : ST.tab === 'se' ? tabSe(s, t) : tabDf(s, t, p);
    h += '</div>';
    var old = (Date.now() - Date.parse(s.latest[0])) / 864e5 > 180;
    if (old) h += '<div class="pt-note" role="note" style="margin:0 0 10px">' + esc(fmt(t.stale, { d: s.latest[0] })) + '</div>';
    h += srcLine(s, t);
    if (s.aggregation && s.aggregation.points === 'monthly_mean') h += '<p class="di-movers-hint">' + esc(t.lastPartial) + ' <a href="metodologia.html" style="color:inherit">' + esc(t.meth) + '</a></p>';
    root.innerHTML = h; bind(root);
    try { var q = new URLSearchParams(); q.set('p', ST.p); q.set('s', ST.s); q.set('t', ST.tab); history.replaceState(null, '', '?' + q.toString()); } catch (e) { }
  }
  function load(k) { return PD[k] ? Promise.resolve(PD[k]) : fetch('data/views/compare/' + k + '.json').then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).then(function (x) { PD[k] = x; return x; }); }
  function bind(root) {
    var q = function (sel) { return root.querySelector(sel); }, each = function (sel, fn) { Array.prototype.forEach.call(root.querySelectorAll(sel), fn); };
    var sp = q('#an-p'); if (sp) sp.onchange = function (e) { ST.p = e.target.value; ST.s = 0; ST.vs = null; load(ST.p).then(render, render); };
    var ss = q('#an-s'); if (ss) ss.onchange = function (e) { ST.s = +e.target.value; render(); };
    each('[data-tab]', function (b) { b.onclick = function () { ST.tab = b.getAttribute('data-tab'); render(); }; });
    each('[data-ma]', function (b) { b.onchange = function () { ST.ma[b.getAttribute('data-ma')] = b.checked; render(); }; });
    each('[data-df]', function (b) { b.onclick = function () { ST.df = b.getAttribute('data-df'); render(); }; });
    each('[data-idx]', function (b) { b.onchange = function () { ST.idx = b.checked; render(); }; });
    var vs = q('#an-vs'); if (vs) vs.onchange = function (e) { ST.vs = +e.target.value; render(); };
  }
  var API = { sma: sma, seasonal: seasonal, changeYoy: changeYoy, changeMom: changeMom, spreadOf: spreadOf, consecutive: consecutive, _T: T };
  if (typeof module !== 'undefined' && module.exports) { module.exports = API; return; }
  window.DehesaAnalysis = API;
  window.DehesaShared.init('informacion');
  var prev = window.DehesaShared.onLangChange;
  window.DehesaShared.onLangChange = function () { if (prev) prev.apply(this, arguments); render(); };
  var qs = new URLSearchParams(location.search); if (qs.get('p')) ST.p = qs.get('p').replace(/[^a-z_]/g, ''); if (/^\d+$/.test(qs.get('s') || '')) ST.s = +qs.get('s'); if (/^(ma|se|df)$/.test(qs.get('t') || '')) ST.tab = qs.get('t');
  fetch('data/views/compare/index.json').then(function (r) { return r.json(); }).then(function (ix) { IX = ix; if (!IX.products[ST.p]) ST.p = 'trigo'; return load(ST.p); }).then(function () { if (!PD[ST.p].series[ST.s]) ST.s = 0; render(); }).catch(function () { var r = document.getElementById('an-body'); if (r) r.innerHTML = '<p class="di-movers-hint">' + tt().none + '</p>'; });
})();
