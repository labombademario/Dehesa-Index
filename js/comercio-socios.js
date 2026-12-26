/* Producto x socio del comercio exterior agroalimentario (Eurostat Comext, CC BY 4.0) - ES5, sin librerías.
   Lee data/eu-trade-products.json. Uso: DITradePartners.mount(el, 'ES', lang) */
(function () {
  var T = {
    es: { mapAria: 'Mapa de los socios comerciales: cuanto más oscuro, mayor valor', note3: 'Valor en millones de dólares; compara los últimos 12 meses publicados con los 12 anteriores. El total es la suma de los principales socios que publica USDA GATS, no el total mundial exacto.', sumL: 'Total socios principales', tar: 'Arancel del destino', dn: { US: 'EE. UU.', CA: 'Canadá', MX: 'México' }, tarTxt: function (nm, rk, sh, a) { return nm + ' es el destino n.º ' + rk + ' (' + sh + ' % del total). En el capítulo ' + a.c + ' de su arancel de importación (' + a.n + ' líneas): ' + a.free + ' % libres de arancel, media ad valorem ' + a.avg + ' %, máximo ' + a.max + ' %.'; }, tarLink: 'Ver el arancel →', tarNote: 'Arancel general (NMF) del país de destino (USITC, CBSA o SNICE); en Canadá y México no se aplican las preferencias de los tratados. No incluye medidas adicionales temporales.', conc: 'Concentración de socios', top1: 'Primer socio', top3: 'Tres primeros socios', hhi: 'Índice HHI (mín.)', low: 'baja', mod: 'moderada', high: 'alta', concNote: 'Cuotas sobre el total mundo. El HHI usa solo los 10 mayores socios, así que es un mínimo: el real no puede ser menor. Descriptivo, no una previsión.', title: 'Comercio por producto y socio', product: 'Producto', flow: 'Flujo', year: 'Año', exp: 'Exportaciones (destinos)', imp: 'Importaciones (orígenes)', partner: 'País', value: 'Millones de €', share: '% del total', chg: 'Var. vs año anterior',
      world: 'Total mundo', extra: 'Fuera de la UE', intra: 'Dentro de la UE', top: 'Principales socios', none: 'Sin datos de comercio por socio para este país.',
      note: 'Valor en millones de euros; el ranking muestra los 10 mayores socios del último año completo. Comercio dentro de la UE incluido. En Países Bajos y Bélgica una parte importante es tránsito y reexportación.', note2: 'Valor en moneda local (millones); el ranking muestra los mayores socios del último año completo.', src: 'Fuente', lic: 'Licencia' },
    en: { mapAria: 'Map of trading partners: darker means higher value', note3: 'Value in USD million; compares the latest 12 published months with the 12 before. The total is the sum of the main partners published by USDA GATS, not the exact world total.', sumL: 'Main partners total', tar: 'Destination tariff', dn: { US: 'The US', CA: 'Canada', MX: 'Mexico' }, tarTxt: function (nm, rk, sh, a) { return nm + ' is destination no. ' + rk + ' (' + sh + '% of the total). In chapter ' + a.c + ' of its import tariff (' + a.n + ' lines): ' + a.free + '% duty-free, average ad valorem ' + a.avg + '%, maximum ' + a.max + '%.'; }, tarLink: 'See the tariff →', tarNote: 'General (MFN) rate of the destination country (USITC, CBSA or SNICE); treaty preferences are not applied. Temporary additional measures are not included.', conc: 'Partner concentration', top1: 'Top partner', top3: 'Top three partners', hhi: 'HHI index (min.)', low: 'low', mod: 'moderate', high: 'high', concNote: 'Shares of the world total. The HHI uses only the 10 largest partners, so it is a lower bound: the true value cannot be lower. Descriptive, not a forecast.', title: 'Trade by product and partner', product: 'Product', flow: 'Flow', year: 'Year', exp: 'Exports (destinations)', imp: 'Imports (origins)', partner: 'Country', value: 'EUR million', share: '% of total', chg: 'Change vs previous year',
      world: 'World total', extra: 'Outside the EU', intra: 'Within the EU', top: 'Main partners', none: 'No partner trade data for this country.',
      note: 'Value in EUR million; the ranking shows the 10 largest partners of the latest complete year. Intra-EU trade included. For the Netherlands and Belgium a large share is transit and re-exports.', note2: 'Value in local currency (millions); the ranking shows the largest partners of the latest complete year.', src: 'Source', lic: 'Licence' },
    fr: { mapAria: 'Carte des partenaires commerciaux : plus c’est foncé, plus la valeur est élevée', note3: 'Valeur en millions de dollars ; compare les 12 derniers mois publiés aux 12 précédents. Le total est la somme des principaux partenaires publiés par l’USDA GATS, pas le total mondial exact.', sumL: 'Total principaux partenaires', tar: 'Droit du pays de destination', dn: { US: 'Les États-Unis', CA: 'Le Canada', MX: 'Le Mexique' }, tarTxt: function (nm, rk, sh, a) { return nm + ' est la destination n° ' + rk + ' (' + sh + ' % du total). Au chapitre ' + a.c + ' de son tarif d’importation (' + a.n + ' lignes) : ' + a.free + ' % en franchise, moyenne ad valorem ' + a.avg + ' %, maximum ' + a.max + ' %.'; }, tarLink: 'Voir le tarif →', tarNote: 'Taux général (NPF) du pays de destination (USITC, CBSA ou SNICE) ; préférences conventionnelles non appliquées. Mesures additionnelles temporaires non incluses.', conc: 'Concentration des partenaires', top1: 'Premier partenaire', top3: 'Trois premiers partenaires', hhi: 'Indice HHI (min.)', low: 'faible', mod: 'modérée', high: 'élevée', concNote: 'Parts du total monde. Le HHI n’utilise que les 10 premiers partenaires : c’est un minimum, la valeur réelle ne peut pas être plus basse. Descriptif, pas une prévision.', title: 'Commerce par produit et partenaire', product: 'Produit', flow: 'Flux', year: 'Année', exp: 'Exportations (destinations)', imp: 'Importations (origines)', partner: 'Pays', value: 'Millions d’€', share: '% du total', chg: 'Var. vs année précédente',
      world: 'Total monde', extra: 'Hors UE', intra: 'Dans l’UE', top: 'Principaux partenaires', none: 'Pas de données par partenaire pour ce pays.',
      note: 'Valeur en millions d’euros ; le classement montre les 10 premiers partenaires de la dernière année complète. Commerce intra-UE inclus. Aux Pays-Bas et en Belgique, une part importante est du transit et de la réexportation.', note2: 'Valeur en monnaie locale (millions) ; le classement montre les principaux partenaires de la dernière année complète.', src: 'Source', lic: 'Licence' },
    it: { mapAria: 'Mappa dei partner commerciali: più scuro, maggiore il valore', note3: 'Valore in milioni di dollari; confronta gli ultimi 12 mesi pubblicati con i 12 precedenti. Il totale è la somma dei principali partner pubblicati da USDA GATS, non il totale mondiale esatto.', sumL: 'Totale partner principali', tar: 'Dazio del paese di destinazione', dn: { US: 'Gli USA', CA: 'Il Canada', MX: 'Il Messico' }, tarTxt: function (nm, rk, sh, a) { return nm + ' è la destinazione n. ' + rk + ' (' + sh + '% del totale). Nel capitolo ' + a.c + ' della sua tariffa d’importazione (' + a.n + ' linee): ' + a.free + '% esenti, media ad valorem ' + a.avg + '%, massimo ' + a.max + '%.'; }, tarLink: 'Vedi la tariffa →', tarNote: 'Aliquota generale (NPF) del paese di destinazione (USITC, CBSA o SNICE); preferenze dei trattati non applicate. Misure aggiuntive temporanee non incluse.', conc: 'Concentrazione dei partner', top1: 'Primo partner', top3: 'Primi tre partner', hhi: 'Indice HHI (min.)', low: 'bassa', mod: 'moderata', high: 'alta', concNote: 'Quote sul totale mondo. L’HHI usa solo i 10 maggiori partner, quindi è un minimo: il valore reale non può essere inferiore. Descrittivo, non una previsione.', title: 'Commercio per prodotto e partner', product: 'Prodotto', flow: 'Flusso', year: 'Anno', exp: 'Esportazioni (destinazioni)', imp: 'Importazioni (origini)', partner: 'Paese', value: 'Milioni di €', share: '% del totale', chg: 'Var. vs anno precedente',
      world: 'Totale mondo', extra: 'Fuori dalla UE', intra: 'Dentro la UE', top: 'Principali partner', none: 'Nessun dato per partner per questo paese.',
      note: 'Valore in milioni di euro; la classifica mostra i 10 maggiori partner dell’ultimo anno completo. Commercio intra-UE incluso. Nei Paesi Bassi e in Belgio una quota importante è transito e riesportazione.', note2: 'Valore in valuta locale (milioni); la classifica mostra i maggiori partner dell’ultimo anno completo.', src: 'Fonte', lic: 'Licenza' }
  };
  var P = {
    es: { '080420': 'Higos (frescos y secos)', '0': 'Total agroalimentario', '001': 'Animales vivos', '011': 'Carne de vacuno', '012': 'Otras carnes (incl. ovino)', '022': 'Leche y nata', '024': 'Queso y cuajada', '041': 'Trigo', '043': 'Cebada', '044': 'Maíz', '061': 'Azúcar', '112': 'Bebidas alcohólicas (incl. vino)', '222': 'Oleaginosas (colza, etc.)', '263': 'Algodón', '268': 'Lana', '56': 'Fertilizantes', '01': 'Animales vivos', '02': 'Carne', '04': 'Lácteos, huevos y miel', '07': 'Hortalizas', '08': 'Fruta y frutos secos', '10': 'Cereales', '12': 'Oleaginosas', '15': 'Grasas y aceites', '17': 'Azúcar', '22': 'Bebidas (incl. vino)', '23': 'Piensos y residuos alimentarios', '31': 'Fertilizantes', '1509': 'Aceite de oliva', '45': 'Corcho', '1001': 'Trigo y morcajo', '1002': 'Centeno', '1003': 'Cebada', '1004': 'Avena', '1005': 'Maíz', '1006': 'Arroz', '1201': 'Soja en grano', '1205': 'Colza', '1701': 'Azúcar de caña o remolacha', '0701': 'Patatas', '0201': 'Vacuno fresco o refrigerado', '0202': 'Vacuno congelado', '0203': 'Carne de porcino', '0204': 'Carne de ovino y caprino', '0207': 'Carne de aves', '0401': 'Leche y nata', '0405': 'Mantequilla', '0406': 'Queso y cuajada', '0407': 'Huevos de ave', '2204': 'Vino de uva' },
    en: { '080420': 'Figs (fresh and dried)', '0': 'Agri-food total', '001': 'Live animals', '011': 'Bovine meat', '012': 'Other meat (incl. sheep meat)', '022': 'Milk and cream', '024': 'Cheese and curd', '041': 'Wheat', '043': 'Barley', '044': 'Maize', '061': 'Sugar', '112': 'Alcoholic beverages (incl. wine)', '222': 'Oilseeds (canola etc.)', '263': 'Cotton', '268': 'Wool', '56': 'Fertilisers', '01': 'Live animals', '02': 'Meat', '04': 'Dairy, eggs and honey', '07': 'Vegetables', '08': 'Fruit and nuts', '10': 'Cereals', '12': 'Oilseeds', '15': 'Fats and oils', '17': 'Sugar', '22': 'Beverages (incl. wine)', '23': 'Animal feed and food residues', '31': 'Fertilisers', '1509': 'Olive oil', '45': 'Cork', '1001': 'Wheat and meslin', '1002': 'Rye', '1003': 'Barley', '1004': 'Oats', '1005': 'Maize', '1006': 'Rice', '1201': 'Soya beans', '1205': 'Rapeseed', '1701': 'Cane or beet sugar', '0701': 'Potatoes', '0201': 'Bovine meat, fresh or chilled', '0202': 'Bovine meat, frozen', '0203': 'Pig meat', '0204': 'Sheep and goat meat', '0207': 'Poultry meat', '0401': 'Milk and cream', '0405': 'Butter', '0406': 'Cheese and curd', '0407': 'Birds’ eggs', '2204': 'Wine of fresh grapes' },
    fr: { '080420': 'Figues (fraîches et sèches)', '0': 'Total agroalimentaire', '001': 'Animaux vivants', '011': 'Viande bovine', '012': 'Autres viandes (dont ovine)', '022': 'Lait et crème', '024': 'Fromage et caillé', '041': 'Blé', '043': 'Orge', '044': 'Maïs', '061': 'Sucre', '112': 'Boissons alcoolisées (dont vin)', '222': 'Oléagineux (colza, etc.)', '263': 'Coton', '268': 'Laine', '56': 'Engrais', '01': 'Animaux vivants', '02': 'Viande', '04': 'Produits laitiers, œufs et miel', '07': 'Légumes', '08': 'Fruits et fruits à coque', '10': 'Céréales', '12': 'Oléagineux', '15': 'Graisses et huiles', '17': 'Sucre', '22': 'Boissons (dont vin)', '23': 'Aliments pour animaux et résidus', '31': 'Engrais', '1509': 'Huile d’olive', '45': 'Liège', '1001': 'Blé et méteil', '1002': 'Seigle', '1003': 'Orge', '1004': 'Avoine', '1005': 'Maïs', '1006': 'Riz', '1201': 'Fèves de soja', '1205': 'Colza', '1701': 'Sucre de canne ou de betterave', '0701': 'Pommes de terre', '0201': 'Viande bovine fraîche ou réfrigérée', '0202': 'Viande bovine congelée', '0203': 'Viande de porc', '0204': 'Viande ovine et caprine', '0207': 'Viande de volaille', '0401': 'Lait et crème', '0405': 'Beurre', '0406': 'Fromage et caillé', '0407': 'Œufs d’oiseaux', '2204': 'Vin de raisins frais' },
    it: { '080420': 'Fichi (freschi e secchi)', '0': 'Totale agroalimentare', '001': 'Animali vivi', '011': 'Carne bovina', '012': 'Altre carni (incl. ovina)', '022': 'Latte e panna', '024': 'Formaggio e cagliata', '041': 'Grano', '043': 'Orzo', '044': 'Mais', '061': 'Zucchero', '112': 'Bevande alcoliche (incl. vino)', '222': 'Semi oleosi (colza, ecc.)', '263': 'Cotone', '268': 'Lana', '56': 'Fertilizzanti', '01': 'Animali vivi', '02': 'Carne', '04': 'Latticini, uova e miele', '07': 'Ortaggi', '08': 'Frutta e frutta secca', '10': 'Cereali', '12': 'Semi oleosi', '15': 'Grassi e oli', '17': 'Zucchero', '22': 'Bevande (incl. vino)', '23': 'Mangimi e residui alimentari', '31': 'Fertilizzanti', '1509': 'Olio d’oliva', '45': 'Sughero', '1001': 'Frumento e frumento segalato', '1002': 'Segale', '1003': 'Orzo', '1004': 'Avena', '1005': 'Mais', '1006': 'Riso', '1201': 'Semi di soia', '1205': 'Colza', '1701': 'Zucchero di canna o di barbabietola', '0701': 'Patate', '0201': 'Carne bovina fresca o refrigerata', '0202': 'Carne bovina congelata', '0203': 'Carne suina', '0204': 'Carne ovina e caprina', '0207': 'Carne di pollame', '0401': 'Latte e panna', '0405': 'Burro', '0406': 'Formaggio e cagliata', '0407': 'Uova di volatili', '2204': 'Vino di uve fresche' }
  };
  var FILES = { AU: 'data/au-trade-products.json', US: 'data/us-trade-products.json', UK: 'data/uk-trade-products.json', CL: 'data/cl-trade-products.json', CA: 'data/ca-trade-products.json' }, CACHE = {};
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function nf(v, lang) { if (v == null) return '–'; try { return v.toLocaleString(lang, { maximumFractionDigits: v >= 100 ? 0 : 1 }); } catch (e) { return String(Math.round(v)); } }
  var TAR = null;
  function loadTar(k) { var f = { us: 'data/us-tariffs.json', ca: 'data/tariffs-ca.json', mx: 'data/tariffs-mx.json' }[k]; TAR = TAR || {}; if (!TAR[k]) TAR[k] = fetch(f).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }); return TAR[k]; }
  var TPV = 'AT AU BE BG CA CL CY CZ DE DK EE EL ES FI FR HR HU IE IT LT LU LV MT NL PL PT RO SE SI SK UK US';   /* paises con vista data/views/trade-products/<CC>.json (lo comprueba scripts/qa-site.mjs) */
  function load(cc) {
    var f = FILES[cc] || 'data/eu-trade-products.json', v = 'data/views/trade-products/' + cc + '.json'; /* vista por pais (KB); si no existe, el fichero completo */
    if (TPV.indexOf(cc) < 0) return CACHE[cc] || (CACHE[cc] = Promise.resolve(null));   /* sin datos de socios por producto para este pais: no se pide nada */
    if (!CACHE[cc]) CACHE[cc] = (function () { var J = window.DIJsonOnce = window.DIJsonOnce || {}; return J[v] || (J[v] = fetch(v).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; })); })().then(function (d) { return d ? d : fetch(f).then(function (r2) { return r2.ok ? r2.json() : null; }); }).catch(function () { return null; });
    return CACHE[cc];
  }
  var MAPLIB = null;
  function loadMapLib(cb) {   /* mapa mundial (jsvectormap) solo cuando hace falta */
    if (typeof window.jsVectorMap === 'function' && window.jsVectorMap.maps && window.jsVectorMap.maps.world) return cb(true);
    if (!MAPLIB) MAPLIB = new Promise(function (res) {
      var l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'vendor/jsvectormap/jsvectormap.min.css'; document.head.appendChild(l);
      function js(src, next) { var sc = document.createElement('script'); sc.src = src; sc.onload = next; sc.onerror = function () { res(false); }; document.head.appendChild(sc); }
      js('vendor/jsvectormap/jsvectormap.min.js', function () { js('vendor/jsvectormap/world.js', function () { res(true); }); });
    });
    MAPLIB.then(cb);
  }
  function mount(el, cc, lang) {
    var t = T[lang] || T.es, pn = P[lang] || P.es;
    load(cc).then(function (d) {
      if (!d || !d.reporters || !d.reporters[cc]) { el.innerHTML = ''; return; }
      var prods = d.reporters[cc], keys = Object.keys(prods), st = { p: prods['10'] ? '10' : keys[0], f: 'exp', y: d.years.length - 1 }, qs = new URLSearchParams(window.location.search);
      if (qs.get('tp') && prods[qs.get('tp')]) st.p = qs.get('tp'); if (qs.get('tf') === 'imp' || qs.get('tf') === 'exp') st.f = qs.get('tf'); var yi = d.years.map(String).indexOf(String(qs.get('ty'))); if (yi > -1) st.y = yi;
      function draw() {
        var node = prods[st.p][st.f], i = st.y, last = d.years.length - 1;
        var opts = function (arr, sel, lab) { return arr.map(function (k) { return '<option value="' + esc(k) + '"' + (String(k) === String(sel) ? ' selected' : '') + '>' + esc(lab(k)) + '</option>'; }).join(''); };
        var sl = function (id, label, inner) { return '<label style="font-size:13px;flex:1;min-width:150px">' + label + '<br><select id="' + id + '" class="di-compare-select">' + inner + '</select></label>'; };
        var html = '<div class="di-card" style="padding:16px 18px;margin-top:18px"><div style="font-size:12px;font-weight:700;letter-spacing:.4px;color:var(--text-faint);margin-bottom:10px">' + esc(t.title.toUpperCase()) + '</div>' +
          '<div style="display:flex;gap:14px;flex-wrap:wrap;margin:0 0 12px">' +
          sl('tp-p', t.product, opts(keys, st.p, function (k) { return (prods[k].nm && prods[k].nm[lang]) || pn[k] || prods[k].name; })) +
          sl('tp-f', t.flow, opts(['exp', 'imp'], st.f, function (k) { return t[k]; })) +
          sl('tp-y', t.year, opts(d.years.map(function (y, n) { return n; }).reverse(), st.y, function (n) { return d.years[n]; })) + '</div>';
        if (!node) { el.innerHTML = html + '<p class="di-movers-hint">' + t.none + '</p></div>'; bind(); return; }
        var tot = node.world ? node.world[i] : null, mx = 0;
        node.partners.forEach(function (r) { if (r.v[i] > mx) mx = r.v[i]; });
        var row = function (name, v, prev, bold, bar) {
          var sh = tot && v != null ? v / tot * 100 : null, ch = prev ? (v / prev - 1) * 100 : null;
          return '<tr style="border-top:1px solid var(--border)' + (bold ? ';font-weight:700' : '') + '"><td style="padding:7px 6px">' + esc(name) + (bar && mx && v ? '<div style="height:5px;margin-top:4px;border-radius:3px;background:#2f6b4a;width:' + Math.max(2, Math.round(v / mx * 100)) + '%"></div>' : '') + '</td>' +
            '<td style="padding:7px 6px;text-align:right;white-space:nowrap">' + nf(v, lang) + '</td><td style="padding:7px 6px;text-align:right">' + (sh == null ? '' : nf(sh, lang) + ' %') + '</td>' +
            '<td style="padding:7px 6px;text-align:right;white-space:nowrap;color:' + (ch == null ? 'inherit' : ch >= 0 ? '#2f6b4a' : '#a33') + '">' + (ch == null || i === 0 ? '' : (ch > 0 ? '+' : ch < 0 ? '−' : '') + nf(Math.abs(ch), lang) + ' %') + '</td></tr>';
        };
        var pv = function (arr) { return arr && i > 0 ? arr[i - 1] : null; };
        var shs = node.partners.map(function (r) { return tot && r.v[i] ? r.v[i] / tot * 100 : 0; }).sort(function (x, y) { return y - x; });
        if (tot && shs[0]) {
          var hh = 0; shs.forEach(function (v) { hh += v * v; });
          var lvl = hh < 1500 ? t.low : hh <= 2500 ? t.mod : t.high, t3 = shs[0] + (shs[1] || 0) + (shs[2] || 0);
          var tile = function (l, v) { return '<div style="flex:1;min-width:130px"><div style="font-size:11px;color:var(--text-faint)">' + esc(l) + '</div><div style="font-size:18px;font-weight:700;font-variant-numeric:tabular-nums">' + v + '</div></div>'; };
          html += '<div style="display:flex;gap:14px;flex-wrap:wrap;margin:0 0 6px;padding:10px 12px;border:1px solid var(--border);border-radius:8px"><div style="flex:1 1 100%;font-size:11px;font-weight:700;letter-spacing:.4px;color:var(--text-faint)">' + esc(t.conc.toUpperCase()) + ' ' + (window.DIClear ? window.DIClear.help('hhi', lang, esc) : '') + '</div>' + tile(t.top1, nf(shs[0], lang) + ' %') + tile(t.top3, nf(t3, lang) + ' %') + tile(t.hhi, nf(hh, lang) + ' <span style="font-size:12px;font-weight:600;color:var(--text-muted)">(' + esc(lvl) + ')</span>') + '</div><p class="di-movers-hint" style="margin:0 0 12px">' + esc(t.concNote) + '</p>';
        }
        var dsR = st.f === 'exp' && /^\d{1,4}$/.test(st.p) && st.p !== '45' ? node.partners.slice().sort(function (x, y) { return (y.v[i] || 0) - (x.v[i] || 0); }) : [], dl = [];
        dsR.forEach(function (r, n) { if ((r.c === 'US' || r.c === 'CA' || r.c === 'MX') && r.v[i] && tot) dl.push({ c: r.c, rk: n + 1, sh: nf(r.v[i] / tot * 100, lang) }); });
        if (dl.length) html += '<div id="tp-tar" class="di-card" style="padding:10px 12px;margin:0 0 12px;font-size:13px" data-d=\'' + JSON.stringify(dl) + '\' data-ch="' + (st.p.length <= 2 ? st.p : st.p.slice(0, 2)) + '"></div>';
        if (node.partners.some(function (r) { return r.v[i]; })) html += '<div id="tp-map" role="img" aria-label="' + esc(t.mapAria) + '" style="height:250px;margin:0 0 12px;border:1px solid var(--border);border-radius:8px;overflow:hidden"></div>';
        html += '<div style="overflow-x:auto"><table style="border-collapse:collapse;width:100%;min-width:460px;font-size:13.5px"><tr style="font-size:10.5px;font-weight:700;letter-spacing:.4px;color:var(--text-faint);text-align:left"><th style="padding:6px">' + esc(t.partner) + '</th><th style="padding:6px;text-align:right">' + esc(cc === 'AU' || cc === 'US' || cc === 'UK' || cc === 'CL' || cc === 'CA' ? d.unit : t.value) + '</th><th style="padding:6px;text-align:right">' + esc(t.share) + '</th><th style="padding:6px;text-align:right">' + esc(t.chg) + '</th></tr>';
        if (node.world) html += row(cc === 'US' ? t.sumL : t.world, node.world[i], pv(node.world), true);
        if (node.intra) html += row(t.intra, node.intra[i], pv(node.intra), false);
        if (node.extra) html += row(t.extra, node.extra[i], pv(node.extra), false);
        node.partners.slice().sort(function (a, b) { return (b.v[i] || 0) - (a.v[i] || 0); }).forEach(function (r) { if (r.v[i]) html += row(r.n, r.v[i], pv(r.v), false, true); });
        html += '</table></div><p class="di-movers-hint" style="margin-top:10px">' + (cc === 'US' ? t.note3 : cc === 'AU' || cc === 'UK' || cc === 'CL' || cc === 'CA' ? t.note2 : t.note) + '</p><p class="di-movers-hint">' + t.src + ': <a href="' + esc(d.source.url) + '" target="_blank" rel="noopener">' + esc(d.source.name) + '</a> · ' + t.lic + ': ' + esc(d.source.license) + '</p></div>';
        el.innerHTML = html; bind(); fillTar(); drawMap(node, i, tot);
      }
      function fillTar() {
        var n = document.getElementById('tp-tar'); if (!n) return;
        var dl = JSON.parse(n.getAttribute('data-d')), ch = n.getAttribute('data-ch'), F = { US: 'us', CA: 'ca', MX: 'mx' };
        Promise.all(dl.map(function (x) { return loadTar(F[x.c]); })).then(function (ds) {
          if (document.getElementById('tp-tar') !== n) return;
          var h = '';
          dl.forEach(function (x, k) {
            var D = ds[k], c = D && D.chapters && D.chapters[ch]; if (!c) return;
            var a = { c: ch, n: c.n, free: nf(c.n ? c.free * 100 / c.n : 0, lang), avg: c.avgadv == null ? '–' : nf(c.avgadv, lang), max: c.maxadv ? nf(c.maxadv, lang) : '0' };
            h += '<div style="margin:2px 0"><b>' + esc(t.tar) + ' (' + esc(t.dn[x.c]) + '):</b> ' + esc(t.tarTxt(t.dn[x.c], x.rk, x.sh, a)) + ' <a href="aranceles.html?m=' + F[x.c] + '&ch=' + ch + '">' + esc(t.tarLink) + '</a></div>';
          });
          if (h) n.innerHTML = h + '<div class="di-movers-hint" style="margin-top:4px">' + esc(t.tarNote) + '</div>'; else n.style.display = 'none';
        });
      }
      function bind() {
        var m = { 'tp-p': 'p', 'tp-f': 'f', 'tp-y': 'y' };
        Object.keys(m).forEach(function (id) { var e = document.getElementById(id); if (e) e.onchange = function (ev) { st[m[id]] = id === 'tp-y' ? parseInt(ev.target.value, 10) : ev.target.value; try { var u = new URLSearchParams(window.location.search); u.set('tp', st.p); u.set('tf', st.f); u.set('ty', d.years[st.y]); history.replaceState(null, '', '?' + u.toString() + '#ps-tp'); } catch (x) {} draw(); var n = document.getElementById(id); if (n) n.focus(); }; });
      }
      var MAP = null;
      function drawMap(node, i, tot) {
        var box = document.getElementById('tp-map'); if (!box) return;
        try { if (MAP && MAP.destroy) MAP.destroy(); } catch (x) {} MAP = null;
        var near = function (fn) { if (!('IntersectionObserver' in window)) return fn(); var io = new IntersectionObserver(function (en) { if (en.some(function (x) { return x.isIntersecting; })) { io.disconnect(); fn(); } }, { rootMargin: '600px 0px' }); io.observe(box); };
        near(function () { loadMapLib(function (ok) {   /* el mapa mundial (47 KB comprimidos) se baja solo cuando el bloque se acerca a la pantalla */
          var b = document.getElementById('tp-map'); if (!b || b !== box || !ok || typeof window.jsVectorMap !== 'function') { if (b) b.style.display = 'none'; return; }
          var vals = {}, nm = {}; node.partners.forEach(function (r) { if (r.v[i] && /^[A-Z]{2}$/.test(r.c)) { vals[r.c] = r.v[i]; nm[r.c] = r.n; } });
          try {
            MAP = new window.jsVectorMap({ selector: '#tp-map', map: 'world', backgroundColor: 'transparent', zoomButtons: true, zoomOnScroll: false, showTooltip: true,
              regionStyle: { initial: { fill: '#e6e2d6', stroke: '#c8c3b4', strokeWidth: 0.4, fillOpacity: 1 }, hover: { fillOpacity: 0.85 } },
              onRegionTooltipShow: function (e, tip, code) { if (vals[code]) tip.text(esc(nm[code] || code) + ': ' + nf(vals[code], lang) + (tot ? ' (' + nf(vals[code] / tot * 100, lang) + ' %)' : ''), true); } });
            var mx = 0; for (var k in vals) if (vals[k] > mx) mx = vals[k];
            [].forEach.call(b.querySelectorAll('path[data-code]'), function (pa) {   /* color por valor (raiz cuadrada para que los socios pequenos se vean) */
              var v = vals[pa.getAttribute('data-code')]; if (!v || !mx) return;
              var f = Math.sqrt(v / mx), a = [207, 227, 214], z = [31, 90, 61];
              pa.style.fill = 'rgb(' + a.map(function (c, j) { return Math.round(c + (z[j] - c) * f); }).join(',') + ')';
            });
          } catch (x) { MAP = null; b.style.display = 'none'; }
        }); });
      }
      draw();
    });
  }
  window.DITradePartners = { mount: mount, label: function (k, lang) { return (P[lang] || P.es)[k] || null; } };
})();
