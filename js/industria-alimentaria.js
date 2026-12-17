/* Dehesa Index — Industria alimentaria: precios de fábrica (índice de precios de productor, mercado interior) y producción mensual por sector y país. ES5.
   Datos: data/food-industry/index.json (último dato por país y sector) y data/food-industry/<GEO>.json (series mensuales desde 2015), de scripts/update-eurostat-food.py
   (Eurostat sts_inppd_m y sts_inpr_m). Nada se calcula salvo variaciones porcentuales. Las funciones puras se exportan para las pruebas. */
(function () {
  'use strict';
  function yoyOf(pts) {
    if (!pts || !pts.length) return null;
    var last = pts[pts.length - 1], y = (+last[0].slice(0, 4) - 1) + last[0].slice(4), i;
    for (i = pts.length - 1; i >= 0; i--) { if (pts[i][0] === y) return pts[i][1] ? (last[1] / pts[i][1] - 1) * 100 : null; if (pts[i][0] < y) return null; }
    return null;
  }
  function sinceYears(pts, n) { if (!pts || !pts.length) return []; var y = +pts[pts.length - 1][0].slice(0, 4) - n, o = [], i; for (i = 0; i < pts.length; i++) if (+pts[i][0].slice(0, 4) > y || (+pts[i][0].slice(0, 4) === y && pts[i][0].slice(5) >= pts[pts.length - 1][0].slice(5))) o.push(pts[i]); return o; }
  function level(code) { return code.length - 3; }   // C10 -> 0, C101 -> 1, C1011 -> 2
  function rankRows(latest, nace, key) {
    var rows = [], g, r;
    for (g in latest) { if (!latest.hasOwnProperty(g)) continue; r = latest[g][nace]; if (r && typeof r[key] === 'number') rows.push({ g: g, v: r[key], r: r }); }
    var mx = rows.reduce(function (m, x) { return x.r.pp > m ? x.r.pp : m; }, ''), lim = mx ? (+mx.slice(0, 4) - 1) + mx.slice(4) : '';
    rows = rows.filter(function (x) { return !x.r.pp || x.r.pp >= lim; });   // series paradas (p. ej. un país que dejó de publicar en 2021) fuera de la comparación
    rows.sort(function (a, b) { return b.v - a.v; });
    return rows;
  }
  var API = { yoyOf: yoyOf, sinceYears: sinceYears, level: level, rankRows: rankRows };
  if (typeof module !== 'undefined' && module.exports) { module.exports = API; return; }

  var T = {
    es: { title: 'Industria alimentaria: precios de fábrica y producción', sub: 'Cuánto cobran las fábricas de alimentos, bebidas, piensos y fertilizantes por lo que venden en su país, y cuánto producen, mes a mes y por sector. Datos oficiales de Eurostat para la UE y sus vecinos.',
      cty: 'País', sec: 'Sector', sumT: 'Resumen por sector', sumN: 'Índice 2021 = 100: un valor de 120 significa que el precio (o la producción) es un 20 % mayor que la media de 2021. «Precio de fábrica» es el precio de productor en el mercado interior, sin impuestos; la producción es en volumen, corregida de calendario.',
      cols: ['Sector', 'Precio de fábrica', 'Cambio anual', 'Producción', 'Cambio anual', 'Mes'], chP: 'Precio de fábrica', chQ: 'Producción (volumen)', chY: 'Índice 2021 = 100', vsEU: 'Unión Europea', evoT: 'Evolución desde 2015',
      cmpT: 'Comparar países', cmpN: 'Último mes publicado de cada país, ordenado por el cambio anual del precio de fábrica.', cmpCols: ['País', 'Precio de fábrica', 'Cambio anual', 'Producción: cambio anual', 'Mes'],
      gap: 'Las casillas vacías son datos que el país no publica o que Eurostat oculta por secreto estadístico (pocas empresas en el sector).', sugar: 'La producción de azúcar se concentra en la campaña de remolacha (otoño e invierno): fuera de ella el índice está cerca de cero y su cambio anual no significa nada, por eso no se muestra.', infl: 'Türkiye y Ucrania tienen una inflación general mucho más alta: compara sus cambios con cautela.',
      src: 'Fuente: Eurostat, estadísticas coyunturales de empresas (sts_inppd_m, precios de productor en el mercado interior; sts_inpr_m, índice de producción). Licencia de reutilización de Eurostat.', none: 'Sin dato',
      loading: 'Cargando…', err: 'No se han podido cargar los datos. Inténtalo de nuevo más tarde.',
      nace: { C10: 'Alimentación (total)', C101: 'Carne y productos cárnicos', C1011: 'Sacrificio y conservación de carne', C1013: 'Elaborados cárnicos', C102: 'Pescado y marisco', C103: 'Frutas y hortalizas transformadas', C104: 'Aceites y grasas', C1041: 'Aceites y grasas (sin margarina)', C105: 'Productos lácteos', C1051: 'Leche y quesos', C106: 'Molinería y almidones', C1061: 'Harinas y molinería', C107: 'Panadería y pastas', C108: 'Otros alimentos', C1081: 'Azúcar', C1082: 'Cacao, chocolate y confitería', C1083: 'Té y café', C109: 'Piensos', C1091: 'Piensos para animales de granja', C11: 'Bebidas', C1102: 'Vino', C1105: 'Cerveza', C2015: 'Fertilizantes' } },
    en: { title: 'Food industry: factory-gate prices and production', sub: 'What food, drink, feed and fertiliser plants charge for what they sell at home, and how much they produce, month by month and by sector. Official Eurostat data for the EU and its neighbours.',
      cty: 'Country', sec: 'Sector', sumT: 'Summary by sector', sumN: 'Index 2021 = 100: a value of 120 means the price (or output) is 20% above the 2021 average. “Factory-gate price” is the producer price on the domestic market, excluding taxes; production is in volume, calendar adjusted.',
      cols: ['Sector', 'Factory-gate price', 'Annual change', 'Production', 'Annual change', 'Month'], chP: 'Factory-gate price', chQ: 'Production (volume)', chY: 'Index 2021 = 100', vsEU: 'European Union', evoT: 'Trend since 2015',
      cmpT: 'Compare countries', cmpN: 'Latest month published for each country, sorted by the annual change in the factory-gate price.', cmpCols: ['Country', 'Factory-gate price', 'Annual change', 'Production: annual change', 'Month'],
      gap: 'Empty cells are data the country does not publish or that Eurostat withholds for confidentiality (few firms in the sector).', sugar: 'Sugar output is concentrated in the beet campaign (autumn and winter): outside it the index is close to zero and its annual change means nothing, so it is not shown.', infl: 'Türkiye and Ukraine have much higher general inflation: compare their changes with care.',
      src: 'Source: Eurostat, short-term business statistics (sts_inppd_m, producer prices on the domestic market; sts_inpr_m, production index). Eurostat reuse licence.', none: 'No data',
      loading: 'Loading…', err: 'The data could not be loaded. Try again later.',
      nace: { C10: 'Food (total)', C101: 'Meat and meat products', C1011: 'Meat processing and preserving', C1013: 'Meat and poultry products', C102: 'Fish and seafood', C103: 'Processed fruit and vegetables', C104: 'Oils and fats', C1041: 'Oils and fats (excl. margarine)', C105: 'Dairy products', C1051: 'Milk and cheese', C106: 'Grain milling and starches', C1061: 'Flour and grain milling', C107: 'Bakery and pasta', C108: 'Other food products', C1081: 'Sugar', C1082: 'Cocoa, chocolate and confectionery', C1083: 'Tea and coffee', C109: 'Animal feed', C1091: 'Farm animal feed', C11: 'Beverages', C1102: 'Wine', C1105: 'Beer', C2015: 'Fertilisers' } },
    fr: { title: 'Industrie alimentaire : prix à la production et production', sub: 'Ce que facturent les usines d’aliments, de boissons, d’aliments pour animaux et d’engrais pour ce qu’elles vendent dans leur pays, et ce qu’elles produisent, mois par mois et par secteur. Données officielles d’Eurostat pour l’UE et ses voisins.',
      cty: 'Pays', sec: 'Secteur', sumT: 'Résumé par secteur', sumN: 'Indice 2021 = 100 : une valeur de 120 signifie que le prix (ou la production) dépasse de 20 % la moyenne de 2021. Le « prix à la production » est le prix de producteur sur le marché intérieur, hors taxes ; la production est en volume, corrigée des jours ouvrables.',
      cols: ['Secteur', 'Prix à la production', 'Variation annuelle', 'Production', 'Variation annuelle', 'Mois'], chP: 'Prix à la production', chQ: 'Production (volume)', chY: 'Indice 2021 = 100', vsEU: 'Union européenne', evoT: 'Évolution depuis 2015',
      cmpT: 'Comparer les pays', cmpN: 'Dernier mois publié pour chaque pays, trié par la variation annuelle du prix à la production.', cmpCols: ['Pays', 'Prix à la production', 'Variation annuelle', 'Production : variation annuelle', 'Mois'],
      gap: 'Les cases vides sont des données que le pays ne publie pas ou qu’Eurostat masque par secret statistique (peu d’entreprises dans le secteur).', sugar: 'La production de sucre se concentre pendant la campagne betteravière (automne et hiver) : en dehors, l’indice est proche de zéro et sa variation annuelle n’a pas de sens ; elle n’est donc pas affichée.', infl: 'La Türkiye et l’Ukraine ont une inflation générale bien plus élevée : comparez leurs variations avec prudence.',
      src: 'Source : Eurostat, statistiques conjoncturelles des entreprises (sts_inppd_m, prix de production sur le marché intérieur ; sts_inpr_m, indice de production). Licence de réutilisation d’Eurostat.', none: 'Pas de donnée',
      loading: 'Chargement…', err: 'Les données n’ont pas pu être chargées. Réessayez plus tard.',
      nace: { C10: 'Alimentation (total)', C101: 'Viande et produits à base de viande', C1011: 'Transformation et conservation de la viande', C1013: 'Produits à base de viande et de volaille', C102: 'Poisson et fruits de mer', C103: 'Fruits et légumes transformés', C104: 'Huiles et graisses', C1041: 'Huiles et graisses (hors margarine)', C105: 'Produits laitiers', C1051: 'Lait et fromages', C106: 'Meunerie et amidons', C1061: 'Farines et meunerie', C107: 'Boulangerie et pâtes', C108: 'Autres produits alimentaires', C1081: 'Sucre', C1082: 'Cacao, chocolat et confiserie', C1083: 'Thé et café', C109: 'Aliments pour animaux', C1091: 'Aliments pour animaux de ferme', C11: 'Boissons', C1102: 'Vin', C1105: 'Bière', C2015: 'Engrais' } },
    it: { title: 'Industria alimentare: prezzi alla produzione e produzione', sub: 'Quanto fanno pagare gli stabilimenti di alimenti, bevande, mangimi e fertilizzanti per ciò che vendono nel proprio paese, e quanto producono, mese per mese e per settore. Dati ufficiali Eurostat per l’UE e i paesi vicini.',
      cty: 'Paese', sec: 'Settore', sumT: 'Sintesi per settore', sumN: 'Indice 2021 = 100: un valore di 120 significa che il prezzo (o la produzione) è del 20% superiore alla media del 2021. Il «prezzo alla produzione» è il prezzo del produttore sul mercato interno, al netto delle imposte; la produzione è in volume, corretta per i giorni lavorativi.',
      cols: ['Settore', 'Prezzo alla produzione', 'Variazione annua', 'Produzione', 'Variazione annua', 'Mese'], chP: 'Prezzo alla produzione', chQ: 'Produzione (volume)', chY: 'Indice 2021 = 100', vsEU: 'Unione europea', evoT: 'Andamento dal 2015',
      cmpT: 'Confronta i paesi', cmpN: 'Ultimo mese pubblicato per ogni paese, ordinato per variazione annua del prezzo alla produzione.', cmpCols: ['Paese', 'Prezzo alla produzione', 'Variazione annua', 'Produzione: variazione annua', 'Mese'],
      gap: 'Le celle vuote sono dati che il paese non pubblica o che Eurostat nasconde per segreto statistico (poche imprese nel settore).', sugar: 'La produzione di zucchero si concentra nella campagna bieticola (autunno e inverno): al di fuori l’indice è vicino a zero e la variazione annua non ha senso, perciò non viene mostrata.', infl: 'Türkiye e Ucraina hanno un’inflazione generale molto più alta: confronta le loro variazioni con cautela.',
      src: 'Fonte: Eurostat, statistiche congiunturali sulle imprese (sts_inppd_m, prezzi alla produzione sul mercato interno; sts_inpr_m, indice di produzione). Licenza di riutilizzo Eurostat.', none: 'Nessun dato',
      loading: 'Caricamento…', err: 'Impossibile caricare i dati. Riprova più tardi.',
      nace: { C10: 'Alimentari (totale)', C101: 'Carne e prodotti a base di carne', C1011: 'Lavorazione e conservazione della carne', C1013: 'Prodotti a base di carne e pollame', C102: 'Pesce e frutti di mare', C103: 'Frutta e ortaggi lavorati', C104: 'Oli e grassi', C1041: 'Oli e grassi (esclusa margarina)', C105: 'Prodotti lattiero-caseari', C1051: 'Latte e formaggi', C106: 'Molitoria e amidi', C1061: 'Farine e molitoria', C107: 'Prodotti da forno e pasta', C108: 'Altri prodotti alimentari', C1081: 'Zucchero', C1082: 'Cacao, cioccolato e dolciumi', C1083: 'Tè e caffè', C109: 'Mangimi', C1091: 'Mangimi per animali da allevamento', C11: 'Bevande', C1102: 'Vino', C1105: 'Birra', C2015: 'Fertilizzanti' } }
  };
  var SEASONAL = { C1081: 1 }, IDX = null, GEO = {}, ST = { g: 'ES', n: 'C10' }, EU = 'EU27_2020';
  function lang() { return window.DehesaShared && window.DehesaShared.getLang ? window.DehesaShared.getLang() : 'es'; }
  function tt() { return T[lang()] || T.es; }
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function nf(v, d) { if (typeof v !== 'number' || !isFinite(v)) return '–'; try { return v.toLocaleString(lang(), { minimumFractionDigits: d, maximumFractionDigits: d }); } catch (e) { return v.toFixed(d); } }
  function pc(v) { return typeof v === 'number' ? (v > 0 ? '+' : '') + nf(v, 1) + ' %' : '–'; }   /* sin colores: una subida de precio no es «buena» ni «mala» */
  function gname(g) { if (g === EU) return tt().vsEU; var ag = window.DIAgg && window.DIAgg.label && window.DIAgg.label(g, lang()); if (ag) return ag; try { return new Intl.DisplayNames([lang()], { type: 'region' }).of(g === 'EL' ? 'GR' : g) || g; } catch (e) { return g; } }
  function fm(k) { if (!k) return ''; try { return new Date(Date.UTC(+k.slice(0, 4), +k.slice(5, 7) - 1, 1)).toLocaleDateString(lang(), { month: 'short', year: 'numeric', timeZone: 'UTC' }); } catch (e) { return k; } }
  function sname(n) { return tt().nace[n] || (IDX && IDX.naceLabels[n]) || n; }
  var TH = 'padding:4px 10px 4px 0;font-weight:600;vertical-align:bottom', TD = 'padding:4px 10px 4px 0';
  function card(h) { return '<div class="di-card" style="padding:14px 16px;margin-bottom:14px">' + h + '</div>'; }
  function h2(s) { return '<h2 style="font-size:18px;margin:0 0 4px">' + esc(s) + '</h2>'; }
  function hint(s, m) { return '<p class="di-movers-hint" style="margin:' + (m || '0 0 10px') + '">' + s + '</p>'; }
  function sel(id, label, opts, cur) { var o = '', i; for (i = 0; i < opts.length; i++) o += '<option value="' + esc(opts[i][0]) + '"' + (opts[i][0] === cur ? ' selected' : '') + '>' + esc(opts[i][1]) + '</option>'; return '<label style="display:inline-flex;flex-direction:column;font-size:12.5px;gap:3px;margin:0 12px 8px 0">' + esc(label) + '<select id="' + id + '" class="di-compare-select">' + o + '</select></label>'; }
  function geoOpts() { var gs = Object.keys(IDX.latest).filter(function (g) { return IDX.latest[g].C10 || IDX.latest[g].C11; }); gs.sort(function (a, b) { return a === EU ? -1 : b === EU ? 1 : gname(a) < gname(b) ? -1 : 1; }); return gs.map(function (g) { return [g, gname(g)]; }); }
  function naceOpts(g) { var L = IDX.latest[g] || {}; return IDX.nace.filter(function (n) { return L[n] && (L[n].pv != null || L[n].qv != null); }).map(function (n) { return [n, (level(n) === 2 ? '· ' : '') + sname(n)]; }); }
  function summary(t) {
    var L = IDX.latest[ST.g] || {}, h = h2(t.sumT) + hint(esc(t.sumN)) + sel('ia-geo', t.cty, geoOpts(), ST.g), i, n, r, b;
    h += '<div style="overflow:auto"><table class="di-table" style="font-size:13px;border-collapse:collapse;width:100%"><thead><tr>';
    for (i = 0; i < t.cols.length; i++) h += '<th style="text-align:' + (i ? 'right' : 'left') + ';' + TH + '">' + esc(t.cols[i]) + '</th>';
    h += '</tr></thead><tbody>';
    for (i = 0; i < IDX.nace.length; i++) {
      n = IDX.nace[i]; r = L[n]; if (!r || (r.pv == null && r.qv == null)) continue; b = level(n) === 0;
      h += '<tr' + (n === ST.n ? ' style="background:rgba(60,110,160,.10)"' : '') + '><td style="' + TD + ';padding-left:' + (level(n) * 14) + 'px' + (b ? ';font-weight:600' : '') + '"><button type="button" data-n="' + n + '" style="all:unset;cursor:pointer;text-decoration:underline dotted">' + esc(sname(n)) + '</button></td>' +
        '<td style="text-align:right;' + TD + '">' + nf(r.pv, 1) + '</td><td style="text-align:right;' + TD + '">' + pc(r.py) + '</td><td style="text-align:right;' + TD + '">' + nf(r.qv, 1) + '</td><td style="text-align:right;' + TD + '">' + pc(r.qy) + '</td><td style="text-align:right;padding:4px 0;white-space:nowrap">' + esc(fm(r.pp || r.qp)) + '</td></tr>';
    }
    h += '</tbody></table></div>' + hint(esc(t.gap), '8px 0 0') + (L.C1081 ? hint(esc(t.sugar), '4px 0 0') : '') + (ST.g === 'TR' || ST.g === 'UA' ? hint(esc(t.infl), '4px 0 0') : '');
    return card(h);
  }
  function pts(g, n, k) { var s = GEO[g] && GEO[g].series[n]; return s && s[k] ? s[k].map(function (p) { return { x: Date.UTC(+p[0].slice(0, 4), +p[0].slice(5, 7) - 1, 1), y: p[1], l: p[0] }; }) : []; }
  function evo(t) {
    var h = h2(t.evoT + ': ' + sname(ST.n)) + sel('ia-nace', t.sec, naceOpts(ST.g), ST.n), ch = window.DehesaChart, k, ser, p;
    if (!ch || !GEO[ST.g]) return card(h + hint(esc(t.loading)));
    var KS = [['ppi', t.chP], ['prd', t.chQ]];
    for (k = 0; k < KS.length; k++) {
      ser = []; p = pts(ST.g, ST.n, KS[k][0]); if (p.length) ser.push({ name: gname(ST.g), color: '#3b6fa8', pts: p });
      if (ST.g !== EU && GEO[EU]) { p = pts(EU, ST.n, KS[k][0]); if (p.length) ser.push({ name: t.vsEU, color: '#8a8a8a', pts: p }); }
      h += '<h3 style="font-size:15px;margin:10px 0 4px">' + esc(KS[k][1]) + '</h3>' + (ser.length ? ch.render({ series: ser, xMode: 'time', yTitle: t.chY, legend: ser.length > 1, aria: KS[k][1] + ' ' + sname(ST.n) + ' ' + gname(ST.g) }) : hint(esc(t.none)));
    }
    return card(h);
  }
  function compare(t) {
    var rows = rankRows(IDX.latest, ST.n, 'py'), h = h2(t.cmpT + ': ' + sname(ST.n)) + hint(esc(t.cmpN)), i, r;
    h += '<div style="overflow:auto"><table class="di-table" style="font-size:13px;border-collapse:collapse;width:100%"><thead><tr>';
    for (i = 0; i < t.cmpCols.length; i++) h += '<th style="text-align:' + (i ? 'right' : 'left') + ';' + TH + '">' + esc(t.cmpCols[i]) + '</th>';
    h += '</tr></thead><tbody>';
    for (i = 0; i < rows.length; i++) { r = rows[i]; h += '<tr' + (r.g === ST.g ? ' style="background:rgba(60,110,160,.10);font-weight:600"' : '') + '><td style="' + TD + '">' + esc(gname(r.g)) + '</td><td style="text-align:right;' + TD + '">' + nf(r.r.pv, 1) + '</td><td style="text-align:right;' + TD + '">' + pc(r.r.py) + '</td><td style="text-align:right;' + TD + '">' + pc(r.r.qy) + '</td><td style="text-align:right;padding:4px 0;white-space:nowrap">' + esc(fm(r.r.pp)) + '</td></tr>'; }
    h += '</tbody></table></div>' + hint(esc(t.gap), '8px 0 0') + (rows.some(function (x) { return x.g === 'TR' || x.g === 'UA'; }) ? hint(esc(t.infl), '4px 0 0') : '') + (SEASONAL[ST.n] ? hint(esc(t.sugar), '4px 0 0') : '') + hint(esc(t.src), '4px 0 0');
    return card(h);
  }
  function render() {
    var root = document.getElementById('ia-body'), t = tt(); if (!root) return;
    var h1 = document.getElementById('ia-h1'), sb = document.getElementById('ia-sub'); if (h1) h1.textContent = t.title; if (sb) sb.textContent = t.sub; document.title = t.title + ' | Dehesa Index';
    if (!IDX) { root.innerHTML = '<p class="di-movers-hint">' + esc(t.loading) + '</p>'; return; }
    root.innerHTML = summary(t) + evo(t) + compare(t);
    bind(root);
  }
  function load(g) { if (GEO[g]) return Promise.resolve(); return j('data/food-industry/' + g + '.json').then(function (d) { GEO[g] = d; }); }
  function go(focus) { Promise.all([load(ST.g), load(EU)]).then(function () { render(); if (focus) { var e = document.getElementById(focus); if (e) e.focus(); } }).catch(function () { render(); }); }
  function bind(root) {
    var g = root.querySelector('#ia-geo'), n = root.querySelector('#ia-nace'), bs = root.querySelectorAll('[data-n]'), i;
    if (g) g.onchange = function () { ST.g = g.value; if (!(IDX.latest[ST.g] || {})[ST.n]) ST.n = 'C10'; setHash(); render(); go('ia-geo'); };
    if (n) n.onchange = function () { ST.n = n.value; setHash(); render(); var e = document.getElementById('ia-nace'); if (e) e.focus(); };
    for (i = 0; i < bs.length; i++) bs[i].onclick = function () { ST.n = this.getAttribute('data-n'); setHash(); render(); var e = document.getElementById('ia-nace'); if (e) e.focus(); };
  }
  function setHash() { try { history.replaceState(null, '', '#' + ST.g + '/' + ST.n); } catch (e) { } }
  function readHash() { var m = /^#([A-Z0-9_]+)(?:\/(C\d+))?$/.exec(location.hash || ''); if (m) { ST.g = m[1]; if (m[2]) ST.n = m[2]; } }
  function j(u) { return fetch(u).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }); }
  window.DehesaFoodIndustry = API;
  window.DehesaShared.init('informacion');
  var prev = window.DehesaShared.onLangChange;
  window.DehesaShared.onLangChange = function () { if (prev) prev.apply(this, arguments); render(); };
  readHash(); render();
  j('data/food-industry/index.json').then(function (d) { IDX = d; if (!IDX.latest[ST.g]) ST.g = 'ES'; render(); go(); })
    .catch(function () { var r = document.getElementById('ia-body'); if (r) r.innerHTML = '<p class="di-movers-hint">' + esc(tt().err) + '</p>'; });
})();
