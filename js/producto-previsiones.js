/* Dehesa Index — «Previsiones oficiales» de la ficha de producto: junta lo que publican el USDA y la Comision Europea, cada cifra con
   su organismo, campaña y fecha. No calcula ni predice nada; solo muestra ficheros que ya se descargan. ES5. */
(function () {
  'use strict';
  /* producto de la web -> nombre en cada fuente */
  var MAP = {
    trigo: { w: 'wheat', wp: null, e: 'Wheat', eu: 'wheat', psd: 'trigo' },
    maiz: { w: 'corn', e: 'Corn', eu: 'maize', psd: 'maiz' },
    cebada: { w: 'barley', e: 'Barley', eu: 'barley', psd: 'cebada' },
    avena: { w: 'oats', e: 'Oats', eu: 'oats' },
    arroz: { w: 'rice', e: 'Rice', psd: 'arroz' },
    soja: { w: 'soybeans', e: 'Soybeans', psd: 'soja' },
    colza: { psd: 'colza' },
    oliva: { psd: 'oliva' },
    azucar: { w: 'sugar', psd: 'azucar' },
    leche: { w: 'milk', wp: 'milk', e: 'Dairy', psd: 'leche' },
    vacuno: { w: 'beef', wp: 'steers', e: 'Beef', psd: 'vacuno' },
    cerdo: { w: 'pork', wp: 'barrows-and-gilts', e: 'Pork', psd: 'cerdo' },
    pollo: { w: 'broiler', wp: 'broilers', e: 'Chicken', psd: 'pollo' },
    huevos: { w: 'eggs', wp: 'eggs', e: 'Egg' }
  };
  var ERSA = { price: ['Farm price', 'Beef cattle, farm price', 'Hogs, farm price', 'Broilers, farm price', 'Eggs, farm price', 'Prices: All milk'], prod: ['Production', 'Commercial production', 'Milk production'] };
  var UNITS = {
    'Million bushels': ['millones de bushels', 'million bushels', 'millions de boisseaux', 'milioni di bushel'],
    'Million metric tons': ['millones de t', 'million t', 'millions de t', 'milioni di t'],
    'Million cwt': ['millones de cwt', 'million cwt', 'millions de cwt', 'milioni di cwt'], 'Million cwt.': ['millones de cwt', 'million cwt', 'millions de cwt', 'milioni di cwt'],
    'Million pounds': ['millones de libras', 'million pounds', 'millions de livres', 'milioni di libbre'],
    'Billion pounds': ['miles de millones de libras', 'billion pounds', 'milliards de livres', 'miliardi di libbre'],
    'Thousand short tons': ['miles de toneladas cortas', 'thousand short tons', 'milliers de tonnes courtes', 'migliaia di tonnellate corte'],
    '1,000 short tons, raw value': ['miles de toneladas cortas (valor crudo)', 'thousand short tons, raw value', 'milliers de tonnes courtes (valeur brute)', 'migliaia di tonnellate corte (valore grezzo)'],
    'Million dozen': ['millones de docenas', 'million dozen', 'millions de douzaines', 'milioni di dozzine'],
    'Thousand bales': ['miles de balas', 'thousand bales', 'milliers de balles', 'migliaia di balle'],
    'USD/bushel': ['$/bushel', '$/bushel', '$/boisseau', '$/bushel'], 'Dollars per bushel': ['$/bushel', '$/bushel', '$/boisseau', '$/bushel'],
    'USD/cwt': ['$/cwt', '$/cwt', '$/cwt', '$/cwt'], 'Dollars per cwt.': ['$/cwt', '$/cwt', '$/cwt', '$/cwt'],
    'cents/lb': ['centavos $/libra', 'cents/lb', 'cents $/livre', 'centesimi $/libbra'], 'Cents per pound': ['centavos $/libra', 'cents/lb', 'cents $/livre', 'centesimi $/libbra'],
    'cents/dozen': ['centavos $/docena', 'cents/dozen', 'cents $/douzaine', 'centesimi $/dozzina'], 'Cents per dozen': ['centavos $/docena', 'cents/dozen', 'cents $/douzaine', 'centesimi $/dozzina']
  };
  var T = {
    title: ['Previsiones oficiales', 'Official forecasts', 'Prévisions officielles', 'Previsioni ufficiali'],
    hint: ['Cifras de organismos públicos, con su fecha', 'Figures from public bodies, with their date', 'Chiffres d’organismes publics, avec leur date', 'Cifre di enti pubblici, con la data'],
    disc: ['Son cifras de esos organismos, no de Dehesa Index. Pueden cambiar en la siguiente edición.', 'These are their figures, not Dehesa Index’s. They can change in the next edition.', 'Ce sont leurs chiffres, pas ceux de Dehesa Index. Ils peuvent changer à la prochaine édition.', 'Sono cifre di questi enti, non di Dehesa Index. Possono cambiare alla prossima edizione.'],
    ec: ['Comisión Europea · cereales en la UE-27', 'European Commission · EU-27 cereals', 'Commission européenne · céréales dans l’UE-27', 'Commissione europea · cereali nell’UE-27'],
    us: ['USDA · Estados Unidos (informe WASDE de {0})', 'USDA · United States (WASDE report, {0})', 'USDA · États-Unis (rapport WASDE de {0})', 'USDA · Stati Uniti (rapporto WASDE di {0})'],
    psd: ['USDA · mundo y Unión Europea (publicado {0})', 'USDA · world and European Union (published {0})', 'USDA · monde et Union européenne (publié {0})', 'USDA · mondo e Unione europea (pubblicato {0})'],
    ers: ['USDA · Estados Unidos a diez años (edición {0})', 'USDA · United States, ten years ahead (edition {0})', 'USDA · États-Unis à dix ans (édition {0})', 'USDA · Stati Uniti a dieci anni (edizione {0})'],
    ersN: ['Proyección a largo plazo con supuestos fijos del USDA; no es una previsión de mercado.', 'Long-term projection under fixed USDA assumptions; not a market forecast.', 'Projection à long terme sous des hypothèses fixes de l’USDA ; ce n’est pas une prévision de marché.', 'Proiezione di lungo periodo con ipotesi fisse dell’USDA; non è una previsione di mercato.'],
    psdN: ['La campaña {0} es previsión del USDA. «2026» significa la campaña que empieza en 2026, salvo en carnes, que es el año.', 'Marketing year {0} is a USDA forecast. “2026” means the season starting in 2026; for meats it is the calendar year.', 'La campagne {0} est une prévision USDA. « 2026 » désigne la campagne qui commence en 2026 ; pour les viandes, l’année.', 'La campagna {0} è una previsione USDA. «2026» indica la campagna che inizia nel 2026; per le carni, l’anno.'],
    ecN: ['La campaña en curso es previsión; la anterior, estimación. Campaña de julio a junio. Cifras en miles de toneladas. Actualizado el {0}.', 'The current marketing year is a forecast; the previous one an estimate. July to June. Thousand tonnes. Updated {0}.', 'La campagne en cours est une prévision ; la précédente, une estimation. De juillet à juin. Milliers de tonnes. Mis à jour le {0}.', 'La campagna in corso è una previsione; la precedente una stima. Da luglio a giugno. Migliaia di tonnellate. Aggiornato il {0}.'],
    f: ['prev.', 'fcst.', 'prév.', 'prev.'], est: ['est.', 'est.', 'est.', 'stima'],
    usN: ['«prev.» es previsión y «est.» estimación del USDA. «Antes» es lo que decía el informe anterior.', '“fcst.” is a USDA forecast, “est.” an estimate. “Was” is the figure in the previous report.', '« prév. » : prévision ; « est. » : estimation de l’USDA. « Avant » : chiffre du rapport précédent.', '«prev.» è una previsione e «stima» una stima USDA. «Prima» è il dato del rapporto precedente.'],
    noEc: ['De la Comisión Europea solo tenemos aquí el balance de cereales.', 'From the European Commission we only carry the cereals balance here.', 'De la Commission européenne, nous n’avons ici que le bilan céréalier.', 'Della Commissione europea abbiamo qui solo il bilancio dei cereali.'],
    zero: ['«—»: el USDA no da esa cifra (en su base figura como 0).', '“—”: USDA does not give this figure (it shows as 0 in its database).', '« — » : l’USDA ne donne pas ce chiffre (0 dans sa base).', '«—»: l’USDA non fornisce il dato (nella sua base è 0).'],
    sto: ['Comisión Europea · carne, leche y oleaginosas en la UE', 'European Commission · EU meat, milk and oilseeds', 'Commission européenne · viande, lait et oléagineux dans l’UE', 'Commissione europea · carne, latte e semi oleosi nell’UE'],
    stoN: ['Perspectiva a corto plazo, edición de {0}. Los porcentajes son la variación sobre el año o la campaña anterior.', 'Short-term outlook, {0} edition. Percentages are the change on the previous year or season.', 'Perspectives à court terme, édition {0}. Les pourcentages sont la variation sur l’année ou la campagne précédente.', 'Prospettive a breve termine, edizione {0}. Le percentuali sono la variazione sull’anno o sulla campagna precedente.'],
    autumn: ['otoño', 'autumn', 'd’automne', 'autunno'], summer: ['verano', 'summer', 'd’été', 'estate'], spring: ['primavera', 'spring', 'de printemps', 'primavera'], winter: ['invierno', 'winter', 'd’hiver', 'inverno'],
    imp: ['Importaciones', 'Imports', 'Importations', 'Importazioni'], milk_supply: ['Producción de leche', 'Milk supply', 'Production de lait', 'Produzione di latte'],
    cheese_exp: ['Exportaciones de queso', 'Cheese exports', 'Exportations de fromage', 'Esportazioni di formaggio'], butter_prod: ['Producción de mantequilla', 'Butter production', 'Production de beurre', 'Produzione di burro'], butter_exp: ['Exportaciones de mantequilla', 'Butter exports', 'Exportations de beurre', 'Esportazioni di burro'],
    smp_prod: ['Producción de leche desnatada en polvo', 'Skimmed milk powder production', 'Production de lait écrémé en poudre', 'Produzione di latte scremato in polvere'], smp_exp: ['Exportaciones de leche desnatada en polvo', 'Skimmed milk powder exports', 'Exportations de lait écrémé en poudre', 'Esportazioni di latte scremato in polvere'], wmp_prod: ['Producción de leche entera en polvo', 'Whole milk powder production', 'Production de lait entier en poudre', 'Produzione di latte intero in polvere'],
    mt: ['millones de t', 'million t', 'millions de t', 'milioni di t'],
    measure: ['Concepto', 'Measure', 'Rubrique', 'Voce'], before: ['antes {0}', 'was {0}', 'avant {0}', 'prima {0}'],
    price: ['Precio medio al productor', 'Average farm price', 'Prix moyen à la production', 'Prezzo medio alla produzione'], priceL: ['Precio de referencia del USDA', 'USDA benchmark price', 'Prix de référence USDA', 'Prezzo di riferimento USDA'],
    prod: ['Producción', 'Production', 'Production', 'Produzione'], exp: ['Exportaciones', 'Exports', 'Exportations', 'Esportazioni'], end: ['Existencias finales', 'Ending stocks', 'Stocks finaux', 'Scorte finali'],
    wProd: ['Producción mundial', 'World production', 'Production mondiale', 'Produzione mondiale'], wEnd: ['Existencias finales mundiales', 'World ending stocks', 'Stocks finaux mondiaux', 'Scorte finali mondiali'],
    eProd: ['Producción UE', 'EU production', 'Production UE', 'Produzione UE'], eEnd: ['Existencias finales UE', 'EU ending stocks', 'Stocks finaux UE', 'Scorte finali UE'], kt: ['miles de t', 'thousand t', 'milliers de t', 'migliaia di t'],
    wheat: ['Trigo blando (no incluye el duro).', 'Common wheat (durum not included).', 'Blé tendre (blé dur non compris).', 'Frumento tenero (escluso il duro).'],
    src: ['Fuente', 'Source', 'Source', 'Fonte'], none: ['No hay previsiones oficiales cargadas para este producto.', 'No official forecasts loaded for this product.', 'Aucune prévision officielle chargée pour ce produit.', 'Nessuna previsione ufficiale caricata per questo prodotto.'],
    fail: ['No se pudo cargar: {0}.', 'Could not load: {0}.', 'Chargement impossible : {0}.', 'Impossibile caricare: {0}.']
  };
  var LG = ['es', 'en', 'fr', 'it'];
  function li() { var S = window.DehesaShared, l = (S && S.getLang ? S.getLang() : document.documentElement.lang) || 'es', i = LG.indexOf(l); return i < 0 ? 0 : i; }
  function tx(k, a) { var v = T[k][li()]; return a === undefined ? v : v.replace('{0}', a); }
  function esc(s) { return String(s === null || s === undefined ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function nf(v) { if (v === null || v === undefined) return '—'; var a = Math.abs(v), d = a >= 100 ? 0 : a >= 10 ? 1 : 2; try { return v.toLocaleString(LG[li()], { maximumFractionDigits: d, useGrouping: 'always' }); } catch (e) { return v.toFixed(d); } }
  function unit(u) { return UNITS[u] ? UNITS[u][li()] : u; }
  function month(ym) { try { return new Date(ym + '-15T00:00:00Z').toLocaleDateString(LG[li()], { month: 'long', year: 'numeric', timeZone: 'UTC' }); } catch (e) { return ym; } }
  /* tabla compacta (concepto + pocos años): cabe en un movil sin apilarse */
  function table(cols, rows) {
    var pad = 'padding:6px 4px;vertical-align:top';
    return '<div class="pt-tblwrap"><table class="pt-table di-nosort" data-no-cards data-no-rows style="width:100%;min-width:0"><thead><tr><th style="' + pad + '">' + esc(tx('measure')) + '</th>' + cols.map(function (c) { return '<th class="r" style="' + pad + ';text-align:right">' + esc(c) + '</th>'; }).join('') + '</tr></thead><tbody>' +
      rows.map(function (r) { return '<tr><td style="' + pad + '">' + esc(r.n) + (r.u ? '<br><span class="pt-sub">' + esc(r.u) + '</span>' : '') + '</td>' + r.v.map(function (c) { return '<td class="r" style="' + pad + ';text-align:right">' + (typeof c[0] === 'string' ? esc(c[0]) : nf(c[0])) + (c[1] !== undefined && c[1] !== null && c[1] !== c[0] ? '<br><span class="pt-sub">' + esc(tx('before', nf(c[1]))) + '</span>' : '') + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>';
  }
  function sec(title, body, note, url, name) {
    return '<h3 style="font-size:14px;margin:14px 0 6px">' + esc(title) + '</h3>' + body + '<p class="pt-src">' + (note ? esc(note) + ' ' : '') + esc(tx('src')) + ': <a href="' + esc(url) + '" rel="noopener">' + esc(name) + '</a></p>';
  }
  function htmlEU(d, m) {
    if (!d || !m.eu || !d.campaigns) return '';
    var ys = Object.keys(d.campaigns).sort().slice(-2), cols = ys.map(function (y, i) { return d.campaigns[y].label + ' ' + tx(i === ys.length - 1 ? 'f' : 'est'); });
    var rows = [['prod', 'production'], ['exp', 'exports'], ['end', 'endingStocks']].map(function (r) { return { n: tx(r[0]), v: ys.map(function (y) { var p = d.campaigns[y].v[m.eu]; return [p ? p[r[1]] : null]; }) }; });
    if (!rows.some(function (r) { return r.v[r.v.length - 1][0] !== null && r.v[r.v.length - 1][0] !== undefined; })) return '';
    var up = /last updated (\d{4}-\d{2}-\d{2})/.exec(d.source.table || '');
    return sec(tx('ec'), table(cols, rows), (m.eu === 'wheat' ? tx('wheat') + ' ' : '') + tx('ecN', up ? up[1] : String(d.generatedAt).slice(0, 10)), d.source.url, 'European Commission, DG AGRI');
  }
  var STO = { vacuno: 1, cerdo: 1, pollo: 1, leche: 1, soja: 1, colza: 1 };
  function htmlSTO(d, pid) {
    var list = d && d.products && d.products[pid]; if (!list) return '';
    var season = list[0].p === 'season', col = (season ? d.season : d.year) + ' ' + tx('f'), ed = d.edition.split('-');
    var rows = list.map(function (r) { var v = nf(r.v); return { n: tx(r.m), u: r.u === 'Mt' ? tx('mt') : '', v: [[r.u === 'pct' ? (r.v > 0 ? '+' : '') + v + ' %' : v]] }; });
    return sec(tx('sto'), table([col], rows), tx('stoN', tx(ed[1]) + ' ' + ed[0]), d.url, 'European Commission, DG AGRI');
  }
  function htmlUS(d, m) {
    if (!d || !m.w) return '';
    var by = {}; d.items.forEach(function (i) { by[i.id] = i; });
    var price = null; d.items.forEach(function (i) { if (i.c === m.w && /^avg-(farm-)?price/.test(i.id.split('|')[1])) price = price || i; });
    var list = [[price || (m.wp && by['animalprices|' + m.wp]), price ? 'price' : 'priceL'], [by[m.w + '|production'], 'prod'], [by[m.w + '|ending-stocks'], 'end']].filter(function (x) { return x[0] && x[0].rows && x[0].rows.length; });
    if (!list.length) return '';
    var yrs = []; list.forEach(function (x) { x[0].rows.forEach(function (r) { if (yrs.indexOf(r.my) < 0) yrs.push(r.my); }); }); yrs = yrs.sort().slice(-2);
    var rows = list.map(function (x) { return { n: tx(x[1]), u: unit(x[0].u), v: yrs.map(function (y) { var r = x[0].rows.filter(function (q) { return q.my === y; })[0]; return r ? [r.v, r.prev] : [null]; }) }; });
    var cols = yrs.map(function (y) { var st = ''; list.forEach(function (x) { x[0].rows.forEach(function (r) { if (r.my === y && r.st) st = r.st; }); }); return y + (st === 'Proj.' ? ' ' + tx('f') : st === 'Est.' ? ' ' + tx('est') : ''); });
    return sec(tx('us', month(d.reportMonth)), table(cols, rows), tx('usN'), d.pageUrl, 'USDA OCE, WASDE');
  }
  function htmlPSD(d, m) {
    if (!d || !m.psd) return '';
    var c = d.commodities.filter(function (x) { return x.id === m.psd; })[0]; if (!c) return '';
    var zero = false, y = c.latestMarketYear, ys = [String(y - 1), String(y)], eu = (c.countries['European Union'] || {}).years || {};
    var rows = [['wProd', c.world, 'production'], ['wEnd', c.world, 'endingStocks'], ['eProd', eu, 'production'], ['eEnd', eu, 'endingStocks']]
      .map(function (r) { return { n: tx(r[0]), v: ys.map(function (k) { var o = r[1][k], v = o && o[r[2]] !== undefined ? o[r[2]] : null; if (v === 0) { zero = true; v = null; } return [v]; }) }; })
      .filter(function (r) { return r.v[0][0] !== null || r.v[1][0] !== null || zero; });
    if (!rows.length) return '';
    var u = c.unit === '1000 MT CWE' ? tx('kt') + ' CWE' : tx('kt');
    rows.forEach(function (r) { r.u = u; });
    return sec(tx('psd', month(c.publishedMonth)), table([ys[0], ys[1] + ' ' + tx('f')], rows), tx('psdN', String(y)) + (zero ? ' ' + tx('zero') : ''), d.source.url, 'USDA FAS, PSD Online');
  }
  function htmlERS(d, m) {
    if (!d || !m.e) return '';
    var list = d.series.filter(function (s) { return s.commodity === m.e; });
    var pick = function (names) { var i, j; for (i = 0; i < names.length; i++) for (j = 0; j < list.length; j++) if (list[j].attribute === names[i]) return list[j]; return null; };
    var sel = [[pick(ERSA.price), 'price'], [pick(ERSA.prod), 'prod']].filter(function (x) { return x[0]; });
    if (!sel.length) return '';
    var ys = sel[0][0].years, idx = [1, Math.round((ys.length - 1) / 2) + 1, ys.length - 1];
    var rows = sel.map(function (x) { return { n: tx(x[1]), u: unit(x[0].unit), v: idx.map(function (i) { return [x[0].values[i]]; }) }; });
    return sec(tx('ers', d.edition), table(idx.map(function (i) { return ys[i]; }), rows), tx('ersN'), d.pageUrl, 'USDA ERS, Agricultural Baseline');
  }
  function html(data, pid) {
    var m = MAP[pid] || {}, out = htmlEU(data.eu, m) + htmlSTO(data.sto, pid) + htmlUS(data.wasde, m) + htmlPSD(data.psd, m) + htmlERS(data.ers, m);
    var miss = data.failed && data.failed.length ? '<div class="pt-note">' + esc(tx('fail', data.failed.join(', '))) + '</div>' : '';
    if (!out) return miss || '<div class="pt-note">' + esc(tx('none')) + '</div>';
    return '<p class="pt-sub">' + esc(tx('disc')) + (m.eu || STO[pid] ? '' : ' ' + esc(tx('noEc'))) + '</p>' + miss + out;
  }
  /* cada fuente se carga por separado: si una falla se dice cual y se muestran las demas */
  function load(J, pid) {
    var m = MAP[pid] || {}, data = { failed: [] };
    var get = function (key, need, file, name) { return need ? J(file).then(function (d) { data[key] = d; }, function () { data.failed.push(name); }) : Promise.resolve(); };
    return Promise.all([get('sto', STO[pid], 'eu-short-term-outlook.json', 'European Commission'), get('eu', m.eu, 'supply-balances/eu.json', 'European Commission'), get('wasde', m.w, 'us-markets/wasde.json', 'WASDE'), get('psd', m.psd, 'supply-demand.json', 'USDA PSD'), get('ers', m.e, 'us-markets/baseline.json', 'USDA ERS')])
      .then(function () { if (data.failed.length && !data.sto && !data.eu && !data.wasde && !data.psd && !data.ers) throw new Error('forecasts'); return data; });
  }
  window.DIForecast = { has: function (pid) { return !!MAP[pid]; }, title: function () { return tx('title'); }, hint: function () { return tx('hint'); }, load: load, html: html };
})();
