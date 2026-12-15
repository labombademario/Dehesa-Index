/* Colorea el mapa de un país por una métrica regional (sequía, producción agraria, superficie, exportaciones…) con los mismos ficheros de data/ que leen los perfiles.
   Solo colorea lo que la fuente publica: las regiones sin dato quedan en gris y se dice. Lo usan paises.js y region.js. */
(function () {
  'use strict';
  // Argentina: por qué hay provincias en gris (Mario, 21-oct-2026: «nos faltan datos de muchas regiones de Argentina, ¿por qué?»)
  var AR_NOTE = { es: 'En gris: la provincia no figura con este cultivo en las Estimaciones agrícolas del Ministerio de Agricultura argentino (MAGyP), que solo recogen los cultivos extensivos. En la Patagonia, Cuyo y la Ciudad de Buenos Aires apenas se siembran; allí pesan más la fruta, la vid y el ganado.',
    en: 'Grey: the province does not appear with this crop in the crop estimates of Argentina’s Ministry of Agriculture (MAGyP), which only cover field crops. Patagonia, Cuyo and the City of Buenos Aires grow very little of them; fruit, vines and livestock matter more there.',
    fr: 'En gris : la province ne figure pas avec cette culture dans les estimations agricoles du ministère argentin de l’Agriculture (MAGyP), qui ne couvrent que les grandes cultures. La Patagonie, le Cuyo et la ville de Buenos Aires en sèment très peu ; les fruits, la vigne et l’élevage y pèsent davantage.',
    it: 'In grigio: la provincia non compare con questa coltura nelle stime agricole del Ministero dell’Agricoltura argentino (MAGyP), che coprono solo i seminativi. In Patagonia, nel Cuyo e nella Città di Buenos Aires se ne seminano pochissimi; lì contano di più frutta, vite e allevamento.' };
  var L4 = { en: 0, es: 1, fr: 2, it: 3 }, G = ['#e8f1e4', '#bfdcb8', '#8cc08c', '#4f9a62', '#1f6b43'], O = ['#fdecc8', '#f9c97a', '#ef9b4a', '#d4622d', '#a32d1f'], NODATA = '#e4e4e0';
  var cache = {};
  function get(u) { return cache[u] || (cache[u] = fetch(u).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; })); }
  function rid(a) { return (/[?&]r=([^&]+)/.exec(a.getAttribute('href') || '') || [])[1] || a.getAttribute('data-r'); }   // el id sale del enlace o, si el mapa no enlaza (Uruguay, Chile), de data-r
  function last(a) { for (var i = (a || []).length - 1; i >= 0; i--) if (a[i][1] != null) return a[i]; return null; }
  function at(a, y) { for (var i = 0; i < (a || []).length; i++) if (+a[i][0] === +y && a[i][1] != null) return a[i][1]; return null; }
  var EU_FILE = { ES: 'es', FR: 'fr', IT: 'it', DE: 'de' };
  var M = {
    US: [
      { id: 'drought', ramp: O, unit: ' %', label: ['Drought (moderate or worse)', 'Sequía (moderada o peor)', 'Sécheresse (modérée ou pire)', 'Siccità (moderata o peggiore)'], dec: 1 },
      { id: 'cattle', sec: 'live', ramp: G, unit: '', label: ['Cattle on feed (thousand head)', 'Vacuno en cebaderos (miles de cabezas)', 'Bovins en engraissement (milliers de têtes)', 'Bovini in ingrasso (migliaia di capi)'], dec: 0 },
      { id: 'landval', sec: 'agri', ramp: G, unit: ' USD/acre', label: ['Cropland value (USD per acre)', 'Valor de la tierra de cultivo (USD por acre)', 'Valeur des terres de culture (USD par acre)', 'Valore dei seminativi (USD per acro)'], dec: 0 },
      { id: 'milk', sec: 'live', ramp: G, unit: ' M lb', label: ['Milk production, latest month (million lb)', 'Producción de leche, último mes (millones de lb)', 'Production de lait, dernier mois (millions de lb)', 'Produzione di latte, ultimo mese (milioni di lb)'], dec: 0 },
      { id: 'sales', ramp: G, unit: ' M USD', label: ['Agricultural sales, 2022 Census (million USD)', 'Ventas agrarias, Censo 2022 (millones de USD)', 'Ventes agricoles, recensement 2022 (millions USD)', 'Vendite agricole, censimento 2022 (milioni USD)'], dec: 0 },
      { id: 'tax', ramp: G, unit: ' %', label: ['State sales tax rate', 'Impuesto estatal sobre las ventas', 'Taxe de vente de l’État', 'Imposta statale sulle vendite'], dec: 2 }],
    CA: [
      { id: 'drought', ramp: O, unit: ' %', label: ['Drought (moderate or worse)', 'Sequía (moderada o peor)', 'Sécheresse (modérée ou pire)', 'Siccità (moderata o peggiore)'], dec: 1 },
      { id: 'receipts', ramp: G, unit: ' M CAD', label: ['Farm cash receipts (M CAD)', 'Ingresos en efectivo de las explotaciones (M CAD)', 'Recettes agricoles en espèces (M CAD)', 'Ricavi agricoli in contanti (M CAD)'], dec: 0 }],
    AU: [
      { id: 'agrifood', ramp: G, unit: ' A$ M', label: ['Agri-food exports (A$ M)', 'Exportaciones agroalimentarias (M A$)', 'Exportations agroalimentaires (M A$)', 'Esportazioni agroalimentari (M A$)'], dec: 0 },
      { id: 'beef', sec: 'live', ramp: G, unit: ' A$ M', label: ['Beef exports (A$ M)', 'Exportaciones de carne bovina (M A$)', 'Exportations de viande bovine (M A$)', 'Esportazioni di carne bovina (M A$)'], dec: 0 },
      { id: 'wheat', sec: 'agri', ramp: G, unit: ' A$ M', label: ['Wheat exports (A$ M)', 'Exportaciones de trigo (M A$)', 'Exportations de blé (M A$)', 'Esportazioni di frumento (M A$)'], dec: 0 },
      { id: 'wine', sec: 'agri', ramp: G, unit: ' A$ M', label: ['Wine and spirits exports (A$ M)', 'Exportaciones de vino y bebidas (M A$)', 'Exportations de vin et boissons (M A$)', 'Esportazioni di vino e bevande (M A$)'], dec: 0 }]
  };
  var EU = [
    { id: 'output', ramp: G, unit: ' M EUR', label: ['Agricultural industry output (M EUR)', 'Producción de la rama agraria (M EUR)', 'Production de la branche agricole (M EUR)', 'Produzione del ramo agricolo (M EUR)'], dec: 0 },
    { id: 'crop', sec: 'agri', ramp: G, unit: ' M EUR', label: ['Crop output (M EUR)', 'Producción de la rama agrícola (vegetal, M EUR)', 'Production végétale (M EUR)', 'Produzione vegetale (M EUR)'], dec: 0 },
    { id: 'animal', sec: 'live', ramp: G, unit: ' M EUR', label: ['Animal output: livestock and animal products (M EUR)', 'Producción de la rama ganadera: ganado y productos animales (M EUR)', 'Production animale : animaux et produits animaux (M EUR)', 'Produzione animale: animali e prodotti animali (M EUR)'], dec: 0 },
    { id: 'uaa', sec: 'agri', ramp: G, unit: ' kha', label: ['Utilised agricultural area (thousand ha)', 'Superficie agraria útil (miles de ha)', 'Surface agricole utilisée (milliers d’ha)', 'Superficie agricola utilizzata (migliaia di ha)'], dec: 0 },
    { id: 'perha', sec: 'agri', ramp: G, unit: ' EUR/ha', label: ['Output per hectare of farmland (EUR/ha)', 'Producción por hectárea de superficie agraria (EUR/ha)', 'Production par hectare de surface agricole (EUR/ha)', 'Produzione per ettaro di superficie agricola (EUR/ha)'], dec: 0 }];
  EU.push({ id: 'mgr65', ramp: O, unit: ' %', label: ['Farm managers aged 65 or over (% of holdings; Dehesa Index calculation from Eurostat)', 'Jefes de explotación de 65 años o más (% de explotaciones; cálculo de Dehesa Index con Eurostat)', 'Chefs d’exploitation de 65 ans ou plus (% des exploitations ; calcul de Dehesa Index à partir d’Eurostat)', 'Capi azienda di 65 anni o più (% delle aziende; calcolo di Dehesa Index su dati Eurostat)'], dec: 1 });
  ['ES', 'FR', 'IT', 'DE', 'NL', 'AT', 'BE', 'DK', 'PL', 'PT', 'CH', 'IE', 'EL', 'FI', 'BG', 'HR', 'LT', 'SK', 'CZ', 'HU', 'RO', 'SE', 'SI', 'UK'].forEach(function (c) { M[c] = EU; });
  // Reino Unido y Bulgaria: sin cuentas economicas regionales publicables (ver scripts/update-eurostat-regions.py): solo superficie
  M.UK = EU.filter(function (m) { return m.id === 'uaa'; }); M.BG = EU.filter(function (m) { return m.id === 'uaa' || m.id === 'mgr65'; });
  M.AR = [
    { id: 'soja', sec: 'agri', ramp: G, unit: ' kt', label: ['Soybean production, latest season (thousand t)', 'Producción de soja, última campaña (miles de t)', 'Production de soja, dernière campagne (milliers de t)', 'Produzione di soia, ultima campagna (migliaia di t)'], dec: 0 },
    { id: 'maiz', sec: 'agri', ramp: G, unit: ' kt', label: ['Maize production, latest season (thousand t)', 'Producción de maíz, última campaña (miles de t)', 'Production de maïs, dernière campagne (milliers de t)', 'Produzione di mais, ultima campagna (migliaia di t)'], dec: 0 },
    { id: 'trigo', sec: 'agri', ramp: G, unit: ' kt', label: ['Wheat production, latest season (thousand t)', 'Producción de trigo, última campaña (miles de t)', 'Production de blé, dernière campagne (milliers de t)', 'Produzione di frumento, ultima campagna (migliaia di t)'], dec: 0 }];
  // vista precalculada (scripts/build-views.py -> data/views/region-metrics.json, ~7 KB): el mapa no baja el fichero regional entero; si falta, se calcula aquí
  function compute(cc, id) {
    return get('data/views/region-metrics.json').then(function (V) { var m = V && V.countries && V.countries[cc] && V.countries[cc][id]; return m && m.vals ? { vals: m.vals, period: m.period, note: cc === 'AR' ? AR_NOTE : null } : computeFull(cc, id); });
  }
  function computeFull(cc, id) {
    var v = {}, per = '';
    if (cc === 'US' && /^(landval|milk|sales)$/.test(id)) return Promise.resolve(null);
    if (cc === 'US' && id === 'drought') return get('data/drought.json').then(function (d) { if (!d || !d.states) return null; Object.keys(d.states).forEach(function (k) { var r = d.states[k]; if (r && r.length) { v[k] = r[r.length - 1][2]; if (String(r[r.length - 1][0]) > per) per = String(r[r.length - 1][0]); } }); return { vals: v, period: per }; });
    if (cc === 'US' && id === 'cattle') return Promise.all([get('data/cattle-on-feed.json'), window.DehesaRegionNames ? 1 : 0]).then(function (a) { var d = a[0], N = window.DehesaRegionNames && window.DehesaRegionNames.US; if (!d || !d.reports || !N) return null; var r = d.reports[d.reports.length - 1], en = {}; Object.keys(N).forEach(function (k) { en[N[k].split('|')[0]] = k; }); (r.states || []).forEach(function (s) { if (en[s.state]) v[en[s.state]] = s.current; }); return { vals: v, period: r.inventoryDate }; });
    if (cc === 'US' && id === 'tax') return get('data/other-tax.json').then(function (d) { var S = d && d.us && d.us.states; if (!S) return null; Object.keys(S).forEach(function (k) { v[k] = S[k].noStateSalesTax ? 0 : S[k].rate; }); return { vals: v, period: d.reviewedAt || '' }; });
    if (cc === 'CA' && id === 'drought') return get('data/canada-drought.json').then(function (d) { if (!d || !d.provinces) return null; Object.keys(d.provinces).forEach(function (k) { var r = d.provinces[k].v[d.periods.length - 1]; if (r) v[k] = r[1]; }); return { vals: v, period: d.asOf }; });
    if (cc === 'CA' && id === 'receipts') return get('data/canada-provinces.json').then(function (d) { if (!d || !d.provinces) return null; Object.keys(d.provinces).forEach(function (k) { if (k === 'CA') return; var o = d.provinces[k].receipts && d.provinces[k].receipts['total-farm-cash-receipts'], p = o && last(o.pts); if (p) { v[k] = p[1]; if (String(p[0]) > per) per = String(p[0]); } }); return { vals: v, period: per }; });
    if (cc === 'AR') return get('data/ar-provinces.json').then(function (d) { if (!d || !d.provinces) return null; var c = d.lastCampaign; Object.keys(d.provinces).forEach(function (k) { var q = d.provinces[k][id] && d.provinces[k][id][c]; if (q && q[2] > 0) v[k] = q[2] / 1000; }); return { vals: v, period: c, note: AR_NOTE }; });
    if (cc === 'UY') return get('data/uruguay-departments.json').then(function (d) { if (!d) return null;
      if (id === 'forest') { var fo = d.forest; if (!fo || !fo.byDept) return null; Object.keys(fo.byDept).forEach(function (k) { if (fo.byDept[k].total != null) v[k] = fo.byDept[k].total / 1000; }); return { vals: v, period: String(fo.year) }; }
      var sp = { cattle: 'cattle', sheep: 'sheep', dairy: 'dairy-cattle' }[id], tab = sp ? d.livestock && d.livestock[sp] : d.land && d.land[id === 'landsale' ? 'sale' : 'rent'], ys = tab ? Object.keys(tab).sort() : [], y = ys[ys.length - 1]; if (!y) return null;
      Object.keys(tab[y]).forEach(function (k) { var x = tab[y][k]; v[k] = sp ? x / 1000 : x.usdHa; }); return { vals: v, period: y }; });
    if (cc === 'AU') return get('data/au-states.json').then(function (d) { if (!d || !d.states) return null; Object.keys(d.states).forEach(function (k) { var p = d.states[k][id] && last(d.states[k][id]); if (p) { v[k] = p[1]; if (String(p[0]) > per) per = String(p[0]); } }); return { vals: v, period: per }; });
    if (/^cos_/.test(id)) return companyMetric(cc, id);
    var f = EU_FILE[cc] || cc.toLowerCase();
    return get('data/eu-regions-' + f + '.json').then(function (d) { if (!d || !d.regions) return null;
      Object.keys(d.regions).forEach(function (k) { var b = d.regions[k], o = b.eaa && b.eaa.AM180000, ua = b.crops && b.crops.UAA && b.crops.UAA.area;
        if (id === 'output') { var p = last(o); if (p && p[1] > 0) { v[k] = p[1]; if (String(p[0]) > per) per = String(p[0]); } }
        else if (id === 'crop') { var c1 = last(b.eaa && b.eaa.AM100000); if (c1 && c1[1] > 0) { v[k] = c1[1]; if (String(c1[0]) > per) per = String(c1[0]); } }
        else if (id === 'animal') { var a1 = last(b.eaa && b.eaa.AM110000), a2 = a1 && at(b.eaa.AM120000, a1[0]); if (a1 && a2 != null && a1[1] + a2 > 0) { v[k] = a1[1] + a2; if (String(a1[0]) > per) per = String(a1[0]); } }
        else if (id === 'uaa') { var q = last(ua); if (q) { v[k] = q[1]; if (String(q[0]) > per) per = String(q[0]); } }
        else if (id === 'mgr65') { var mg = b.managers, ys = mg ? Object.keys(mg).sort() : [], yy = ys[ys.length - 1], e = yy && mg[yy]; if (e && e.TOTAL && e.Y_GE65 != null) { v[k] = e.Y_GE65 / e.TOTAL * 100; if (yy > per) per = yy; } }
        else if (id === 'perha') { var p2 = last(o), u2 = p2 && at(ua, p2[0]); if (p2 && p2[1] > 0 && u2) { v[k] = p2[1] / u2 * 1000; if (String(p2[0]) > per) per = String(p2[0]); } } });
      return { vals: v, period: per }; });
  }
  // empresas del sector (data/companies/index.json) por region; los cocientes usan la cabaña o la leche de Eurostat (data/eu-regions-XX.json)
  function companyMetric(cc, id) {
    return get('data/companies/index.json').then(function (ix) {
      var C = ix && ix.countries && ix.countries[cc], R = C && C.regions; if (!R) return null; var v = {}, per = String(C.asOf || '').slice(0, 10), k = id.slice(4, 5);
      if (id === 'cos_m' || id === 'cos_l' || id === 'cos_p') { Object.keys(R).forEach(function (r) { var n = R[r].counts && R[r].counts[k]; if (n > 0) v[r] = n; }); return { vals: v, period: per }; }
      return get('data/eu-regions-' + (EU_FILE[cc] || cc.toLowerCase()) + '.json').then(function (d) {
        if (!d || !d.regions) return null;
        Object.keys(R).forEach(function (r) { var n = R[r].counts && R[r].counts[id === 'cos_mr' ? 'm' : 'l'], b = d.regions[r]; if (!(n > 0) || !b) return;
          if (id === 'cos_mr') { var y = last(b.animals && b.animals.A2000), tot = 0, ok = !!y; if (ok) ['A2000', 'A3100', 'A4100', 'A4200'].forEach(function (c) { var q = at(b.animals[c], y[0]); if (q != null) tot += q; }); if (ok && tot > 0) v[r] = n / tot * 100; }
          else { var mk = last(b.milk); if (mk && mk[1] > 0) v[r] = n / mk[1] * 100; } });
        return { vals: v, period: per };
      });
    });
  }
  function distinct(a) { var o = {}, c = 0; a.forEach(function (x) { if (!o[x]) { o[x] = 1; c++; } }); return c; }
  function breaks(vals, n) { var a = vals.slice().sort(function (x, y) { return x - y; }), b = []; for (var i = 1; i < n; i++) b.push(a[Math.min(a.length - 1, Math.floor(a.length * i / n))]); return b; }
  function fmt(v, m, lg) { try { return v.toLocaleString(lg, { minimumFractionDigits: 0, maximumFractionDigits: m.dec }) + m.unit; } catch (e) { return v + m.unit; } }
  function esc(x) { return String(x == null ? '' : x).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  M.UY = [
    { id: 'cattle', sec: 'live', ramp: G, unit: ' k', label: ['Cattle on holdings, DICOSE (thousand head)', 'Bovinos en los establecimientos, DICOSE (miles de cabezas)', 'Bovins dans les exploitations, DICOSE (milliers de têtes)', 'Bovini negli allevamenti, DICOSE (migliaia di capi)'], dec: 0 },
    { id: 'sheep', sec: 'live', ramp: G, unit: ' k', label: ['Sheep on holdings, DICOSE (thousand head)', 'Ovinos en los establecimientos, DICOSE (miles de cabezas)', 'Ovins dans les exploitations, DICOSE (milliers de têtes)', 'Ovini negli allevamenti, DICOSE (migliaia di capi)'], dec: 0 },
    { id: 'dairy', sec: 'live', ramp: G, unit: ' k', label: ['Dairy cattle on holdings, DICOSE (thousand head)', 'Bovinos de leche en los establecimientos, DICOSE (miles de cabezas)', 'Bovins laitiers dans les exploitations, DICOSE (milliers de têtes)', 'Bovini da latte negli allevamenti, DICOSE (migliaia di capi)'], dec: 0 },
    { id: 'landsale', sec: 'agri', ramp: G, unit: ' USD/ha', label: ['Land sales: average price (USD/ha, MGAP)', 'Compraventas de tierra: precio medio (USD/ha, MGAP)', 'Ventes de terres : prix moyen (USD/ha, MGAP)', 'Compravendite di terreni: prezzo medio (USD/ha, MGAP)'], dec: 0 },
    { id: 'landrent', sec: 'agri', ramp: G, unit: ' USD/ha/yr', label: ['Land rents: average annual rent (USD/ha/year, MGAP)', 'Arrendamientos de tierra: renta anual media (USD/ha/año, MGAP)', 'Locations de terres : loyer annuel moyen (USD/ha/an, MGAP)', 'Affitti di terreni: canone annuo medio (USD/ha/anno, MGAP)'], dec: 0 },
    { id: 'forest', sec: 'agri', ramp: G, unit: ' k ha', label: ['Planted forest (thousand ha, MGAP forestry map)', 'Bosque plantado (miles de ha, cartografía forestal del MGAP)', 'Forêt plantée (milliers d’ha, carte forestière du MGAP)', 'Foresta piantata (migliaia di ha, cartografia forestale del MGAP)'], dec: 0 }];
  // empresas del sector: recuentos por region y cocientes con la cabaña y la leche (los cocientes solo donde hay datos regionales de Eurostat)
  (function () {
    var SUF = [' — companies only, sole traders not counted', ' — solo sociedades, sin autónomos', ' — sociétés seulement, hors entrepreneurs individuels', ' — solo società, senza ditte individuali'];
    var suf = function (a) { return a.map(function (t, i) { return t + SUF[i]; }); };
    var cnt = function (k, es, en, fr, it) { return { id: 'cos_' + k, sec: 'live', ramp: G, unit: '', label: suf([en, es, fr, it]), dec: 0 }; };
    var base = [cnt('m', 'Mataderos (registros oficiales)', 'Slaughterhouses (official registers)', 'Abattoirs (registres officiels)', 'Macelli (registri ufficiali)'), cnt('l', 'Lácteas (registros oficiales)', 'Dairies (official registers)', 'Laiteries (registres officiels)', 'Caseifici (registri ufficiali)')];
    var feed = cnt('p', 'Fábricas de pienso (registros oficiales)', 'Feed mills (official registers)', 'Usines d’aliments (registres officiels)', 'Mangimifici (registri ufficiali)');
    var ratio = [{ id: 'cos_mr', sec: 'live', ramp: O, unit: '', label: suf(['Slaughterhouses per 100,000 cattle, pigs, sheep and goats', 'Mataderos por cada 100.000 bovinos, porcinos, ovinos y caprinos', 'Abattoirs pour 100 000 bovins, porcins, ovins et caprins', 'Macelli ogni 100.000 bovini, suini, ovini e caprini']), dec: 1 },
      { id: 'cos_lr', sec: 'live', ramp: O, unit: '', label: suf(['Dairies per 100 kt of milk', 'Lácteas por cada 100 kt de leche', 'Laiteries pour 100 kt de lait', 'Caseifici ogni 100 kt di latte']), dec: 1 }];
    ['US', 'ES', 'FR', 'UK', 'IT', 'PL', 'IE', 'AT', 'HR', 'FI'].forEach(function (c) { var extra = base.slice(); if (c === 'US' || c === 'ES' || c === 'FR') extra.push(feed); if (c !== 'US') extra = extra.concat(ratio); M[c] = (M[c] || []).concat(extra); });
  })();
  var TXT = { es: { none: 'Sin dato', by: 'Colorear por', as: 'dato de', hl: 'Solo resaltar' }, en: { none: 'No data', by: 'Colour by', as: 'data for', hl: 'Highlight only' }, fr: { none: 'Pas de donnée', by: 'Colorier par', as: 'donnée de', hl: 'Surligner seulement' }, it: { none: 'Nessun dato', by: 'Colora per', as: 'dato del', hl: 'Solo evidenzia' } };
  /* pinta los <path> del svg (cada uno dentro de <a href="...r=ID">) y devuelve el HTML de la leyenda */
  function paint(svg, cc, id, lg, selected) {
    var list = M[cc] || [], m = list.filter(function (x) { return x.id === id; })[0], t = TXT[lg] || TXT.es, li = L4[lg] == null ? 1 : L4[lg];
    var paths = svg.querySelectorAll('a path');
    var clear = function () { [].forEach.call(paths, function (p) { var a = p.parentNode, r = rid(a), on = r === selected; p.setAttribute('fill', on ? '#2f6b4a' : '#cfd8cc'); p.setAttribute('stroke', '#fff'); p.setAttribute('stroke-width', '1'); }); };
    if (!m) { clear(); return Promise.resolve(''); }
    return compute(cc, id).then(function (res) {
      if (!res || !Object.keys(res.vals).length) { clear(); return ''; }
      var vals = Object.keys(res.vals).map(function (k) { return res.vals[k]; }), n = Math.min(5, Math.max(1, distinct(vals))), br = breaks(vals, n), miss = 0;
      var cls = function (x) { var c = 0; for (var i = 0; i < br.length; i++) if (x >= br[i]) c++; return Math.min(c, n - 1); };
      [].forEach.call(paths, function (p) {
        var a = p.parentNode, r = rid(a), x = res.vals[r], ti = p.querySelector('title'), nm = ti ? ti.getAttribute('data-n') || ti.textContent.split(' — ')[0] : '';
        if (ti) { ti.setAttribute('data-n', nm); ti.textContent = nm + ' — ' + (x == null ? t.none : fmt(x, m, lg)); }
        p.setAttribute('fill', x == null ? NODATA : m.ramp[Math.round(cls(x) * (m.ramp.length - 1) / Math.max(1, n - 1))]);
        var on = r === selected; p.setAttribute('stroke', on ? '#111' : '#fff'); p.setAttribute('stroke-width', on ? '2.5' : '1'); if (on && a.parentNode) a.parentNode.appendChild(a);
        if (x == null) miss++;
      });
      var sw = []; for (var i = 0; i < n; i++) { var lo = i === 0 ? Math.min.apply(null, vals) : br[i - 1], hi = i === n - 1 ? Math.max.apply(null, vals) : br[i];
        sw.push('<span style="display:inline-flex;align-items:center;gap:4px;margin-right:10px"><i style="width:14px;height:14px;border-radius:3px;background:' + m.ramp[Math.round(i * (m.ramp.length - 1) / Math.max(1, n - 1))] + ';display:inline-block;border:1px solid rgba(0,0,0,.15)"></i>' + esc(fmt(lo, m, lg).replace(m.unit, '')) + ' – ' + esc(fmt(hi, m, lg)) + '</span>'); }
      if (miss) sw.push('<span style="display:inline-flex;align-items:center;gap:4px"><i style="width:14px;height:14px;border-radius:3px;background:' + NODATA + ';display:inline-block;border:1px solid rgba(0,0,0,.15)"></i>' + esc(t.none) + '</span>');
      return '<div class="di-movers-hint" style="margin:8px 0 0;font-size:12px">' + esc(m.label[li]) + (res.period ? ' · ' + esc(t.as + ' ' + String(res.period).slice(0, 10)) : '') + '<div style="margin-top:4px">' + sw.join('') + '</div>' + (miss && res.note ? '<div style="margin-top:4px">' + esc(res.note[lg] || res.note.es) + '</div>' : '') + '</div>';
    });
  }
  function selectHtml(cc, lg, idAttr, current, only) {
    var list = only || M[cc] || [], t = TXT[lg] || TXT.es, li = L4[lg] == null ? 1 : L4[lg]; if (!list.length) return '';
    return '<label style="font-size:13px;display:block;margin:0 0 8px">' + esc(t.by) + ' <select id="' + idAttr + '" class="di-compare-select"><option value="">' + esc(t.hl) + '</option>' + list.map(function (m) { return '<option value="' + m.id + '"' + (m.id === current ? ' selected' : '') + '>' + esc(m.label[li]) + '</option>'; }).join('') + '</select></label>';
  }
  window.DehesaRegionMetrics = { list: function (cc) { return M[cc] || []; }, paint: paint, selectHtml: selectHtml, compute: compute };
})();
