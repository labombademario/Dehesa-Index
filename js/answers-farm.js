/* Dehesa Index — respuestas directas, sexta parte (25-dic-2026). ES5; navegador (window.DehesaAnswersFarm) y Node (module.exports).
   Comparar un precio entre países de la UE, cuentas del agricultor (trigo que cuesta una tonelada de urea) y fertilizantes en España.
   Reglas: solo se responde cuando se entiende la pregunta ENTERA; se comparan precios de la MISMA fuente, serie, unidad y fecha;
   las cuentas propias se marcan como tales; si no hay dato se dice, nunca se pone el de otro sitio. */
(function (root) {
  'use strict';
  var LI = { es: 0, en: 1, fr: 2, it: 3 };
  function L(a, lang) { return a[LI[lang] || 0]; }
  function node() { return typeof module !== 'undefined' && !!module.exports && typeof require === 'function'; }
  function DATA() { return root.DehesaAnswersData || (node() ? require('./answers-data.js') : null); }
  function MORE() { return root.DehesaAnswersMore || (node() ? require('./answers-more.js') : null); }
  function set(s) { var o = {}; s.split(' ').forEach(function (w) { if (w) o[w] = 1; }); return o; }
  function words(n) { var t = n.trim(); return t ? t.split(/ +/) : []; }
  function fmt(s, o) { return s.replace(/\{(\w+)\}/g, function (m, k) { return o[k] !== undefined ? o[k] : m; }); }
  var FILL = set('de del la el los las lo en y e a al un una unos unas que se por para con es son hay ha han esta estan como cual cuales cuanto cuanta cuantos cuantas donde quien hoy ahora actual actualmente dime ' +
    'the of in on an is are do does it what which who where how much many today now show me tell for to and ' +
    'le les des du au aux dans et est sont il elle ou quel quelle quels quelles combien ' +
    'l d s qu lo gli i nel nella in di da che qual quale quali quanto quanta quanti quante dove si e');
  function leftOver(n, allowed) { return words(n).filter(function (w) { return !FILL[w] && !/^\d+$/.test(w) && !allowed[w]; }); }
  function cname(c, lang) {
    try { var k = c === 'EL' ? 'GR' : c === 'UK' ? 'GB' : c, r = new Intl.DisplayNames([lang], { type: 'region' }).of(k); return r && r !== k ? r : c; } catch (e) { return c; }
  }
  function dt(s, lang) {
    var p = String(s || '').split('-'); if (p.length < 2) return String(s || '');
    try { return new Date(Date.UTC(+p[0], +p[1] - 1, +(p[2] || 1))).toLocaleDateString(lang, p[2] ? { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' } : { month: 'long', year: 'numeric', timeZone: 'UTC' }); } catch (e) { return String(s); }
  }
  function ans(k, heading, cards, notes, link) { return { kind: 'more', heading: heading, cards: cards, notes: notes || [], link: link || null, intent: { kind: 'farm', data: k, product: null, regions: [], states: [], countries: [] } }; }
  function card(o) { o.kv = true; o.lines = o.lines || []; return o; }
  var MED = ['🥇', '🥈', '🥉'];

  /* ---------- comparar países de la UE: una serie por producto, la misma para todos ---------- */
  // [palabras, familia, serie, nombre es/en/fr/it, fase]
  var SILO = ['salida de silo', 'ex-silo', 'départ silo', 'uscita silo'];
  var EUP = [
    [['trigo pienso', 'trigo de pienso', 'trigo forrajero', 'feed wheat', 'ble fourrager', 'grano foraggero'], 'cereales', 'feed-wheat-departure-from-silo-after-some-storage-on-truck-or-other-tr', ['Trigo pienso', 'Feed wheat', 'Blé fourrager', 'Frumento foraggero'], SILO],
    [['trigo blando', 'trigo panificable', 'trigo', 'milling wheat', 'wheat', 'ble tendre', 'ble', 'frumento', 'grano tenero', 'grano'], 'cereales', 'milling-wheat-departure-from-silo-after-some-storage-on-truck-or-other', ['Trigo panificable', 'Milling wheat', 'Blé meunier', 'Frumento panificabile'], SILO],
    [['cebada', 'barley', 'orge', 'orzo'], 'cereales', 'feed-barley-departure-from-silo-after-some-storage-on-truck-or-other-t', ['Cebada pienso', 'Feed barley', 'Orge fourragère', 'Orzo foraggero'], SILO],
    [['maiz', 'maize', 'corn', 'mais'], 'cereales', 'feed-maize-departure-from-silo-after-some-storage-on-truck-or-other-tr', ['Maíz pienso', 'Feed maize', 'Maïs fourrager', 'Mais foraggero'], SILO],
    [['girasol', 'pipas de girasol', 'sunflower', 'sunflower seed', 'tournesol', 'girasole'], 'oleaginosas', 'sunflower-seed-standard-depsilo', ['Girasol', 'Sunflower seed', 'Tournesol', 'Girasole'], SILO],
    [['leche ecologica', 'organic milk', 'lait bio', 'latte biologico'], 'leche', 'organic-raw-milk', ['Leche cruda ecológica', 'Organic raw milk', 'Lait cru bio', 'Latte crudo biologico'], ['en la explotación', 'farm-gate', 'à la ferme', 'alla stalla']],
    [['leche de vaca', 'leche', 'cow milk', 'milk', 'lait de vache', 'lait', 'latte vaccino', 'latte'], 'leche', 'raw-milk', ['Leche cruda de vaca', 'Raw cow’s milk', 'Lait cru de vache', 'Latte crudo vaccino'], ['en la explotación', 'farm-gate', 'à la ferme', 'alla stalla']],
    [['lechon', 'lechones', 'piglet', 'piglets', 'porcelet', 'porcelets', 'suinetto', 'suinetti'], 'cerdo', 'piglet', ['Lechón', 'Piglet', 'Porcelet', 'Suinetto'], ['en granja', 'farm', 'en élevage', 'in allevamento']],
    [['cerdo', 'cerdos', 'carne de cerdo', 'pig', 'pigs', 'pork', 'porc', 'porcs', 'suino', 'suini', 'maiale', 'maiali'], 'cerdo', 's', ['Canal de cerdo (clase S)', 'Pig carcass (class S)', 'Carcasse de porc (classe S)', 'Carcassa suina (classe S)'], ['en matadero', 'at slaughterhouse', 'à l’abattoir', 'al macello']],
    [['vaca', 'vacas', 'cow', 'cows', 'vache', 'vaches', 'vacca', 'vacche'], 'vacuno', 'cows-do3', ['Canal de vaca (O3)', 'Cow carcass (O3)', 'Carcasse de vache (O3)', 'Carcassa di vacca (O3)'], ['en matadero', 'at slaughterhouse', 'à l’abattoir', 'al macello']],
    [['carne de vacuno', 'vacuno', 'anojo', 'beef', 'bovin', 'bovins', 'viande bovine', 'bovino', 'bovini', 'carne bovina'], 'vacuno', 'young-bulls-ar3', ['Canal de añojo (R3)', 'Young bull carcass (R3)', 'Carcasse de jeune bovin (R3)', 'Carcassa di vitellone (R3)'], ['en matadero', 'at slaughterhouse', 'à l’abattoir', 'al macello']],
    [['cordero lechal', 'lechal', 'light lamb', 'agneau leger', 'agnello leggero'], 'ovino', 'light-lamb', ['Canal de cordero ligero', 'Light lamb carcass', 'Carcasse d’agneau léger', 'Carcassa di agnello leggero'], ['en matadero', 'at slaughterhouse', 'à l’abattoir', 'al macello']],
    [['cordero', 'corderos', 'lamb', 'agneau', 'agneaux', 'agnello', 'agnelli'], 'ovino', 'heavy-lamb', ['Canal de cordero pesado', 'Heavy lamb carcass', 'Carcasse d’agneau lourd', 'Carcassa di agnello pesante'], ['en matadero', 'at slaughterhouse', 'à l’abattoir', 'al macello']],
    [['aceite de oliva', 'aceite', 'olive oil', 'huile d olive', 'olio d oliva', 'olio di oliva'], 'aceite', 'extra-virgin-olive-oil-up-to-0-8', ['Aceite de oliva virgen extra', 'Extra virgin olive oil', 'Huile d’olive vierge extra', 'Olio extravergine'], ['a granel', 'bulk', 'en vrac', 'sfuso']],
    [['huevos', 'huevo', 'eggs', 'egg', 'oeufs', 'oeuf', 'uova', 'uovo'], 'huevos', 'barn', ['Huevos de gallinas en suelo', 'Barn eggs', 'Œufs au sol', 'Uova a terra'], ['en centro de embalaje', 'packing station', 'centre d’emballage', 'centro di imballaggio']],
    [['pollo', 'chicken', 'poulet'], 'pollo', 'whole-broiler-65-selling-price', ['Pollo entero (65 %)', 'Whole chicken (65%)', 'Poulet entier (65 %)', 'Pollo intero (65 %)'], ['precio de venta', 'selling price', 'prix de vente', 'prezzo di vendita']],
    [['mantequilla', 'butter', 'beurre', 'burro'], 'lacteos', 'butter', ['Mantequilla', 'Butter', 'Beurre', 'Burro'], ['en fábrica', 'ex-factory', 'sortie usine', 'franco fabbrica']]
  ];
  var STAGE = {
    'Departure from silo': SILO,
    'Departure from farm or from production area': ['salida de explotación', 'ex-farm', 'départ exploitation', 'uscita azienda'],
    'Deliver to first customer': ['entregado al primer comprador', 'delivered to first buyer', 'livré au premier acheteur', 'consegnato al primo acquirente'],
    'Price at farm gate': ['en la explotación', 'farm-gate', 'à la ferme', 'in azienda'],
    'Rendu Port': ['entregado en puerto', 'delivered to port', 'rendu port', 'reso porto'],
    'Free On Board': ['FOB puerto', 'FOB', 'FOB', 'FOB']
  };
  var DEAR = / (mas caro|mas cara|mas caros|mas caras|pagan mas|paga mas|mas pagan|mas paga|mas alto|most expensive|dearest|highest|pays the most|pays most|pay the most|pay most|plus cher|plus chere|plus chers|plus cheres|paie le plus|paye le plus|plus eleve|piu caro|piu cara|piu cari|piu care|paga di piu|pagano di piu|piu alto) /;
  var CHEAP = / (mas barato|mas barata|mas baratos|pagan menos|paga menos|mas bajo|cheapest|least expensive|lowest|pays the least|pays least|moins cher|moins chere|moins chers|moins cheres|plus bas|meno caro|meno cara|meno cari|meno care|costa meno|piu basso|piu economico) /;
  var RANKW = / (ranking|clasificacion|classement|classifica|comparar precios|compara precios|comparacion de precios|compare prices|price comparison|comparer les prix|confronta i prezzi|confronto prezzi) /;
  var CMPOK = set('o or ou oppure y e and et mas menos caro cara caros caras barato barata baratos pagan paga pagado pais paises precio precios vale valen cuesta cuestan ranking clasificacion comparar compara comparacion comparativa frente vs versus entre contra europa ue union europea ' +
    'most least expensive cheapest dearest highest lowest pays pay paid price prices country countries compare comparison between europe eu european ' +
    'plus moins cher chere chers cheres paie ils les sont paye pays prix le la classement comparer comparaison eleve bas europe ue ' +
    'piu meno caro cara cari care paga pagano paese paesi prezzo prezzi costa costano classifica confronta confronto tra fra alto basso economico europa');

  function eup(n) {   // el producto: la frase más larga que aparezca
    var best = null, len = 0;
    EUP.forEach(function (p) { p[0].forEach(function (w) { if (w.length > len && n.indexOf(' ' + w + ' ') >= 0) { best = [p, w]; len = w.length; } }); });
    return best;
  }
  function parseCmp(n, H) {
    var D = DATA(), co = D.countries(n, H), list = co.list.filter(function (c) { return c !== 'EU'; }), dear = DEAR.test(n), cheap = CHEAP.test(n), rank = RANKW.test(n);
    // dos países sin «más caro», «más barato» o «ranking» los sigue comparando el buscador como siempre
    var many = list.length >= 2 && (dear || cheap || rank);
    if (!many && !((dear || cheap || rank) && !list.length)) return null;
    if (list.some(function (c) { return c === 'US' || c === 'CA' || c === 'AU' || c === 'AR' || c === 'CL' || c === 'UY' || c === 'UK'; })) return null;
    var p = eup(co.n); if (!p) return null;
    var rest = co.n.replace(' ' + p[1] + ' ', ' ');
    if (leftOver(rest, CMPOK).length) return null;
    return { k: 'eucmp', p: p[0], ccs: list, cheap: cheap && !dear };
  }

  var R = {};
  R.eucmp = function (I, lang, H) {
    return H.json('eu/' + I.p[1] + '.json').then(function (d) {
      var s = d && d.series.filter(function (x) { return x.id === I.p[2]; })[0]; if (!s) return null;
      var stage = I.p[4];
      // cereales: la Comisión publica una serie por fase; se usa la que más países tiene al día (y los que se piden)
      if (I.p[1] === 'cereales') {
        var score = function (x) {
          var m = x.regions.reduce(function (a, r) { return r.last && r.last[0] > a ? r.last[0] : a; }, ''), seen = {}, n = 0, asked = 0;
          x.regions.forEach(function (r) { if (r.c.length === 2 && r.c !== 'EU' && r.c !== 'UK' && r.last && Date.parse(m) - Date.parse(r.last[0]) <= 14 * 864e5 && !seen[r.c]) { seen[r.c] = 1; n++; if (I.ccs.indexOf(r.c) >= 0) asked++; } });
          return (Date.parse(H.today()) - Date.parse(m)) / 864e5 > 45 ? -1 : asked * 1000 + n;
        };
        d.series.filter(function (x) { return x.parts[0] === s.parts[0] && STAGE[x.parts[1].split(' - ')[0]]; }).forEach(function (x) { if (score(x) > score(s)) s = x; });
        stage = STAGE[s.parts[1].split(' - ')[0]] || stage;
      }
      var regs = s.regions.filter(function (r) { return r.c.length === 2 && r.c !== 'EU' && r.c !== 'UK' && r.last; });
      var max = regs.reduce(function (a, r) { return r.last[0] > a ? r.last[0] : a; }, ''), t = Date.parse(max), span = (s.freq === 'monthly' ? 35 : 14) * 864e5;
      var age = (Date.parse(H.today()) - t) / 864e5;
      var name = L(I.p[3], lang), head = name + ' · ' + L(['precio por país', 'price by country', 'prix par pays', 'prezzo per paese'], lang), link = { href: H.href('europa.html'), label: L(['Ver los precios de la UE', 'See EU prices', 'Voir les prix de l’UE', 'Vedi i prezzi UE'], lang) };
      if (!max || age > 90) return ans('eucmp', head, [], [L(['No hay un dato reciente por país para comparar.', 'There is no recent country data to compare.', 'Pas de données récentes par pays.', 'Non ci sono dati recenti per paese.'], lang)], link);
      // varios mercados por país (cereales, aceite): media simple de los mercados con dato reciente, marcada como cuenta propia
      var by = {}, order = [], multi = false;
      regs.forEach(function (r) { if (t - Date.parse(r.last[0]) > span) return; var b = by[r.c]; if (!b) { b = by[r.c] = { c: r.c, sum: 0, n: 0, last: ['', 0] }; order.push(b); } b.sum += r.last[1]; b.n++; if (r.last[0] > b.last[0]) b.last[0] = r.last[0]; });
      var fresh = order.map(function (b) { if (b.n > 1) multi = true; return { c: b.c, n: b.n, last: [b.last[0], b.sum / b.n] }; });
      var unit = s.unit, dec = unit === '€/t' ? 0 : 2;
      var rows = fresh.slice().sort(function (a, b) { return I.cheap ? a.last[1] - b.last[1] : b.last[1] - a.last[1]; });
      var line = function (r, i) { return (MED[i] || (i + 1) + '.') + ' ' + cname(r.c, lang) + ': ' + H.nf(r.last[1], lang, dec) + ' ' + unit + (r.n > 1 ? ' (' + r.n + ' ' + L(['mercados', 'markets', 'marchés', 'mercati'], lang) + ')' : ''); };
      var lines, missing = [], shown = rows;
      if (I.ccs.length) {
        shown = rows.filter(function (r) { return I.ccs.indexOf(r.c) >= 0; });
        missing = I.ccs.filter(function (c) { return !shown.some(function (r) { return r.c === c; }); });
      }
      if (!shown.length || (I.ccs.length && shown.length < 2)) return ans('eucmp', head, [], [fmt(L(['No hay dato reciente de {c} en esta serie, así que no puedo comparar.', 'No recent data for {c} in this series, so I cannot compare.', 'Pas de donnée récente pour {c} dans cette série.', 'Nessun dato recente per {c} in questa serie.'], lang), { c: missing.map(function (c) { return cname(c, lang); }).join(', ') })], link);
      lines = shown.map(line);
      var eu = s.regions.filter(function (r) { return r.c === 'EU' && r.last && t - Date.parse(r.last[0]) <= span; })[0];
      if (eu) lines.push('— ' + L(['Media UE', 'EU average', 'Moyenne UE', 'Media UE'], lang) + ': ' + H.nf(eu.last[1], lang, dec) + ' ' + unit);
      var top = shown[0];
      var title = I.ccs.length ? L(['Comparación', 'Comparison', 'Comparaison', 'Confronto'], lang) : I.cheap ? L(['Donde está más barato', 'Where it is cheapest', 'Où c’est le moins cher', 'Dove costa meno'], lang) : L(['Donde está más caro', 'Where it is highest', 'Où c’est le plus cher', 'Dove costa di più'], lang);
      var notes = [fmt(L(['Misma fuente, unidad y fase ({f}). Fecha del último dato de cada país, entre el {a} y el {b}.', 'Same source, unit and stage ({f}). Each country’s latest figure, dated {a} to {b}.', 'Même source, unité et stade ({f}). Dernière donnée de chaque pays, du {a} au {b}.', 'Stessa fonte, unità e fase ({f}). Ultimo dato di ogni paese, dal {a} al {b}.'], lang), { f: L(stage, lang), a: dt(shown.reduce(function (a, r) { return r.last[0] < a ? r.last[0] : a; }, max), lang), b: dt(max, lang) })];
      if (shown.reduce(function (a, r) { return r.last[0] < a ? r.last[0] : a; }, max) === max) notes[0] = fmt(L(['Misma fuente, unidad y fase ({f}). Datos del {b}.', 'Same source, unit and stage ({f}). Figures dated {b}.', 'Même source, unité et stade ({f}). Données du {b}.', 'Stessa fonte, unità e fase ({f}). Dati del {b}.'], lang), { f: L(stage, lang), b: dt(max, lang) });
      if (!I.ccs.length && fresh.length < 10) notes.push(fmt(L(['Solo {n} países han publicado hace poco en esta fase.', 'Only {n} countries have recently reported at this stage.', 'Seuls {n} pays ont publié récemment à ce stade.', 'Solo {n} paesi hanno pubblicato di recente in questa fase.'], lang), { n: fresh.length }));
      if (multi) notes.push(L(['Donde un país tiene varios mercados, se da la media simple de los que han publicado (cálculo de Dehesa Index).', 'Where a country has several markets, the figure is the simple average of those that reported (our calculation).', 'Quand un pays a plusieurs marchés, c’est la moyenne simple de ceux qui ont publié (notre calcul).', 'Se un paese ha più mercati, è la media semplice di quelli che hanno pubblicato (calcolo nostro).'], lang));
      if (missing.length) notes.push(L(['Sin dato reciente', 'No recent data', 'Sans donnée récente', 'Senza dato recente'], lang) + ': ' + missing.map(function (c) { return cname(c, lang); }).join(', ') + '.');
      else if (!I.ccs.length) notes.push(L(['Solo salen los países de la UE con dato reciente; los que faltan no han publicado.', 'Only EU countries with a recent figure are listed.', 'Seuls les pays de l’UE avec une donnée récente sont listés.', 'Sono elencati solo i paesi UE con un dato recente.'], lang));
      return ans('eucmp', head, [card({ sid: 'eu_agrifood', title: title, big: cname(top.c, lang), bigUnit: H.nf(top.last[1], lang, dec) + ' ' + unit, lines: lines, period: max, dateTxt: dt(max, lang), source: L(['Comisión Europea', 'European Commission', 'Commission européenne', 'Commissione europea'], lang), href: link.href, raw: shown.map(function (r) { return { k: r.c, v: r.last[1] }; }) })], notes, link);
    });
  };

  /* ---------- fertilizante frente a grano: cuántas toneladas cuesta una ---------- */
  var FERT = [
    { id: 'urea', w: ['urea 46', 'urea'], es: 'es-pag-urea-46', us: 'urea', name: ['urea 46 %', 'urea 46%', 'urée 46 %', 'urea 46%'] },
    { id: 'nitrato', w: ['nitrato amonico 33 5', 'nitrato amonico', 'ammonium nitrate', 'ammonitrate', 'nitrate d ammonium', 'nitrato di ammonio', 'nitrato ammonico'], es: 'es-pag-nitrato-amonico-33-5', us: null, name: ['nitrato amónico 33,5 %', 'ammonium nitrate 33.5%', 'ammonitrate 33,5 %', 'nitrato ammonico 33,5%'] }
  ];
  var GRAIN = [
    { id: 'trigo', w: ['trigo', 'wheat', 'ble', 'frumento', 'grano'], es: 'es-perc-trigo', name: ['trigo', 'wheat', 'blé', 'frumento'] },
    { id: 'cebada', w: ['cebada', 'barley', 'orge', 'orzo'], es: 'es-perc-cebada', name: ['cebada', 'barley', 'orge', 'orzo'] },
    { id: 'maiz', w: ['maiz', 'maize', 'corn', 'mais'], es: 'es-perc-maiz', name: ['maíz', 'maize', 'maïs', 'mais'] }
  ];
  var RATIOW = set('cuantas cuantos toneladas tonelada t kilos kilo kg comprar compra compran cuesta cuestan vale valen equivale equivalen relacion ratio precio entre hace falta hacen faltan necesito necesitan pagar ' +
    'tonnes tonne tons ton buy buys cost costs need needed takes take price worth ' +
    'acheter faut il coute rapport prix pour ' +
    'servono serve comprare costa rapporto prezzo tonnellate tonnellata chili per');
  function pickw(list, n) { var best = null, len = 0; list.forEach(function (e) { e.w.forEach(function (w) { if (w.length > len && n.indexOf(' ' + w + ' ') >= 0) { best = [e, w]; len = w.length; } }); }); return best; }
  function parseRatio(n, lang, H) {
    var f = pickw(FERT, n); if (!f) return null;
    var rest = n.replace(' ' + f[1] + ' ', ' '), g = pickw(GRAIN, rest); if (!g) return null;
    rest = rest.replace(' ' + g[1] + ' ', ' ');
    if (!/ (cuantas|cuantos|how many|how much|combien|quante|quanti|quanto|relacion|ratio|rapport|rapporto|comprar|cuesta|toneladas|kilos) /.test(n)) return null;
    var co = DATA().countries(rest, H); if (co.list.length > 1) return null;
    if (leftOver(co.n, RATIOW).length) return null;
    var m = new RegExp(' (\\d+) (?:t |toneladas |tonelada |tonnes |tonne |tons |ton |tonnellate )?(?:de |of |d |di )?' + f[1] + ' ').exec(n);
    return { k: 'ratio', f: f[0], g: g[0], cc: co.list[0] || null, q: m ? +m[1] : 1 };
  }
  function findSeries(d, id) {
    var found = null;
    (function walk(o) {
      if (found || !o || typeof o !== 'object') return;
      if (o.id === id && o.points) { found = o; return; }
      Object.keys(o).forEach(function (k) { walk(o[k]); });
    })(d);
    return found;
  }
  function esRatio(I, lang, H) {
    return H.json('spain-stats.json').then(function (d) {
      var f = d && findSeries(d, I.f.es), g = d && findSeries(d, I.g.es); if (!f || !g) return null;
      var gm = {}; g.points.forEach(function (p) { gm[p[0]] = p[1]; });
      var i = f.points.length - 1; while (i >= 0 && !gm[f.points[i][0]]) i--; if (i < 0) return null;
      var per = f.points[i][0], fv = f.points[i][1], gv = gm[per], x = I.q * fv / gv, gn = L(I.g.name, lang), fn = L(I.f.name, lang);
      var y = (+per.slice(0, 4) - 1) + per.slice(4), fy = f.points.filter(function (p) { return p[0] === y; })[0], lines = [
        fn + ': ' + H.nf(fv, lang, 2) + ' €/100 kg (' + L(['pagado, sin IVA', 'paid, excl. VAT', 'payé, hors TVA', 'pagato, IVA esclusa'], lang) + ')',
        gn.charAt(0).toUpperCase() + gn.slice(1) + ': ' + H.nf(gv, lang, 2) + ' €/100 kg (' + L(['cobrado por el agricultor', 'received by farmers', 'perçu par l’agriculteur', 'percepito dall’agricoltore'], lang) + ')'
      ];
      if (fy && gm[y]) lines.push(L(['Hace un año', 'A year earlier', 'Un an avant', 'Un anno prima'], lang) + ': ' + H.nf(I.q * fy[1] / gm[y], lang, 2) + ' t');
      return card({ sid: 'mapa_es', title: L(['España', 'Spain', 'Espagne', 'Spagna'], lang) + ' · ' + H.nf(I.q, lang, 0) + ' t ' + fn, big: H.nf(x, lang, 2), bigUnit: 't ' + L(['de', 'of', 'de', 'di'], lang) + ' ' + gn, lines: lines, period: per, dateTxt: dt(per, lang), source: 'MAPA', href: H.href('paises.html?c=ES&g=inputs_f'), raw: [{ k: 'es', v: x }] });
    });
  }
  var KG = { bushel: { trigo: 27.2155, maiz: 25.4012, cebada: 21.7724 }, tonelada: 1000, ton_corta: 907.18474 };
  function usRatio(I, lang, H) {
    if (!I.f.us) return Promise.resolve(null);
    return H.json('prices/latest/us.json').then(function (d) {
      var obs = d && d.observations || [], pick = function (p) { return obs.filter(function (o) { return o.product === p && o.currency === 'USD'; })[0]; }, f = pick(I.f.us), g = pick(I.g.id); if (!f || !g) return null;
      var kg = function (o) { return o.unit === 'bushel' ? KG.bushel[I.g.id] : KG[o.unit]; }; if (!kg(f) || !kg(g)) return null;
      var ft = f.value / kg(f) * 1000, gt = g.value / kg(g) * 1000, x = I.q * ft / gt, gn = L(I.g.name, lang), fn = L(I.f.name, lang);
      var un = function (o) { return o.unit === 'bushel' ? 'USD/bu' : o.unit === 'ton_corta' ? L(['USD/tonelada corta', 'USD/short ton', 'USD/tonne courte', 'USD/tonnellata corta'], lang) : 'USD/t'; };
      return card({ sid: 'usda_ams_mars', title: L(['EE. UU.', 'United States', 'États-Unis', 'Stati Uniti'], lang) + ' · ' + H.nf(I.q, lang, 0) + ' t ' + fn, big: H.nf(x, lang, 2), bigUnit: 't ' + L(['de', 'of', 'de', 'di'], lang) + ' ' + gn,
        lines: [fn + ' (Illinois): ' + H.nf(f.value, lang, 0) + ' ' + un(f) + ' · ' + dt(f.observationDate, lang), gn + ' (' + L(['media del país', 'national average', 'moyenne nationale', 'media nazionale'], lang) + '): ' + H.nf(g.value, lang, 2) + ' ' + un(g) + ' · ' + dt(g.observationDate, lang)],
        period: f.observationDate, dateTxt: dt(f.observationDate, lang), source: 'USDA AMS / NASS', href: H.href('insumos.html'), raw: [{ k: 'us', v: x }] });
    });
  }
  R.ratio = function (I, lang, H) {
    var want = I.cc ? [I.cc] : lang === 'en' ? ['US', 'ES'] : ['ES', 'US'];
    var head = L(['{f} medida en {g}', '{f} measured in {g}', '{f} mesurée en {g}', '{f} misurata in {g}'], lang);
    head = fmt(head, { g: L(I.g.name, lang), f: L(I.f.name, lang) }); head = head.charAt(0).toUpperCase() + head.slice(1);
    return Promise.all(want.map(function (c) { return c === 'ES' ? esRatio(I, lang, H) : c === 'US' ? usRatio(I, lang, H) : null; })).then(function (cards) {
      cards = cards.filter(Boolean);
      var link = { href: H.href('insumos.html'), label: L(['Ver los insumos', 'See farm inputs', 'Voir les intrants', 'Vedi i mezzi tecnici'], lang) };
      if (!cards.length) return ans('ratio', head, [], [L(['No tengo los dos precios, en la misma moneda, para ese país. Los tengo para España (MAPA) y EE. UU. (USDA).', 'I do not have both prices for that country. I have them for Spain (MAPA) and the US (USDA).', 'Je n’ai pas les deux prix pour ce pays. Je les ai pour l’Espagne et les États-Unis.', 'Non ho entrambi i prezzi per quel paese. Li ho per Spagna e Stati Uniti.'], lang)], link);
      return ans('ratio', head, cards, [L(['Cuenta propia: precio del fertilizante dividido por el del grano. Es orientativa; tu precio puede ser otro.', 'Our own calculation: fertiliser price divided by grain price. Indicative only.', 'Calcul propre : prix de l’engrais divisé par celui du grain. Indicatif.', 'Calcolo nostro: prezzo del concime diviso quello del cereale. Indicativo.'], lang)], link);
    });
  };

  /* ---------- precio de un fertilizante en España ---------- */
  function parseFert(n, H) {
    var f = pickw(FERT, n); if (!f) return null;
    var rest = n.replace(' ' + f[1] + ' ', ' '); if (!/ (espana|spain|espagne|spagna) /.test(rest)) return null;
    if (!/ (precio|price|prix|prezzo|cuanto|cuesta|vale|cost|costs|coute|costa) /.test(n)) return null;
    if (leftOver(rest.replace(/ (espana|spain|espagne|spagna) /, ' '), set('precio price prix prezzo cuesta vale cost costs coute costa abono fertilizante fertilizer engrais concime')).length) return null;
    return { k: 'fertes', f: f[0] };
  }
  R.fertes = function (I, lang, H) {
    return H.json('spain-stats.json').then(function (d) {
      var f = d && findSeries(d, I.f.es); if (!f) return null;
      var i = f.points.length - 1, per = f.points[i][0], v = f.points[i][1], y = (+per.slice(0, 4) - 1) + per.slice(4), fy = f.points.filter(function (p) { return p[0] === y; })[0];
      var name = L(I.f.name, lang), head = name.charAt(0).toUpperCase() + name.slice(1) + ' · ' + L(['España', 'Spain', 'Espagne', 'Spagna'], lang), link = { href: H.href('paises.html?c=ES&g=inputs_f'), label: L(['Ver los fertilizantes', 'See fertilisers', 'Voir les engrais', 'Vedi i concimi'], lang) };
      var c = card({ sid: 'mapa_es', title: L(['Precio pagado por el agricultor, sin IVA', 'Price paid by farmers, excl. VAT', 'Prix payé par l’agriculteur, hors TVA', 'Prezzo pagato, IVA esclusa'], lang), big: H.nf(v, lang, 2), bigUnit: '€/100 kg', lines: fy ? [L(['Hace un año', 'A year earlier', 'Un an avant', 'Un anno prima'], lang) + ': ' + H.nf(fy[1], lang, 2)] : [], period: per, dateTxt: dt(per, lang), source: 'MAPA', href: link.href, raw: [{ k: 'es', v: v }] }); c.cc = 'ES';
      return ans('fertes', head, [c], [], link);
    });
  };

  /* ---------- ¿cuándo se siembra y se cosecha? Calendario oficial del MAPA (2014-2016) ---------- */
  var CROPS = [
    ['trigo duro|durum|ble dur|grano duro|frumento duro', 'trigo-duro'],
    ['trigo blando|trigo|wheat|ble|frumento|grano tenero', 'trigo-semiduro-y-blando trigo-duro'],
    ['cebada cervecera|malting barley', 'cebada-cervecera-dos-carreras'],
    ['cebada|barley|orge|orzo', 'cebada-cervecera-dos-carreras cebada-caballar-seis-carreras'],
    ['avena|oats|oat|avoine', 'avena'], ['centeno|rye|seigle|segale', 'centeno'], ['triticale', 'triticale'],
    ['arroz|rice|riz|riso', 'arroz-japonica arroz-indica'], ['maiz|maize|corn|mais', 'maiz-hibrido otro-maiz'], ['sorgo|sorghum|sorgho', 'sorgo'], ['quinoa', 'quinoa'],
    ['judias secas|alubias|dry beans|haricots secs|fagioli secchi', 'judias-secas'], ['habas|broad beans|feves|fave', 'habas-secas habas-verdes'], ['lentejas|lenteja|lentils|lentilles|lenticchie', 'lentejas'],
    ['garbanzos|garbanzo|chickpeas|pois chiches|ceci', 'garbanzos'], ['guisantes|peas|pois|piselli', 'guisantes-secos guisantes-verdes'], ['veza|vetch', 'veza'],
    ['remolacha|sugar beet|betterave|barbabietola', 'remolacha-azucarera-recoleccion-invierno remolacha-azucarera-recoleccion-verano'], ['algodon|cotton|coton|cotone', 'algodon-bruto'],
    ['girasol|sunflower|tournesol|girasole', 'girasol'], ['soja|soybean|soybeans|soya|soia', 'soja'], ['colza|rapeseed|canola', 'colza'], ['cacahuete|cacahuetes|peanuts|arachide', 'cacahuete'],
    ['tabaco|tobacco|tabac|tabacco', 'tabaco-seco-no-fermentado'], ['azafran|saffron|safran|zafferano', 'azafran-estigmas-tostados'], ['pimiento para pimenton|pimenton|paprika', 'pimiento-para-pimenton-desecado'],
    ['patata|patatas|papa|papas|potato|potatoes|pomme de terre|pommes de terre|patate', 'patata-temprana-15-abr-15-jun patata-media-estacion-15-jun-30-sep patata-tardia-30-sep-15-ene patata-extratemprana-15-ene-15-abr'],
    ['boniato|batata|sweet potato|patate douce|patata dolce', 'boniato batata'],
    ['aceituna de mesa|table olives', 'olivar-de-aceituna-de-mesa'], ['aceituna|aceitunas|olivo|olivos|olivar|olive|olives|olivier|ulivo', 'olivar-de-aceituna-de-almazara olivar-de-aceituna-de-mesa'],
    ['uva de mesa|table grapes', 'vinedo-de-uva-de-mesa'], ['uva|uvas|vina|vinedo|vid|grape|grapes|raisin|raisins|vigne|uve|vite', 'vinedo-de-uva-de-vinificacion vinedo-de-uva-de-mesa'],
    ['tomate de industria|tomate para conserva|tomate conserva|processing tomatoes|tomate d industrie|pomodoro da industria', 'tomate-para-conserva'],
    ['tomate|tomates|tomato|tomatoes|pomodoro|pomodori', 'tomate-para-conserva tomate-recoleccion-1-vi-al-30-ix tomate-recoleccion-1-i-al-31-v tomate-recoleccion-1-x-al-31-xii'],
    ['pimiento|pimientos|pepper|peppers|poivron|peperone|peperoni', 'pimiento-consumo-fresco pimiento-para-conserva'], ['ajo|ajos|garlic|ail|aglio', 'ajo'],
    ['cebolla|cebollas|onion|onions|oignon|oignons|cipolla|cipolle', 'cebolla-grano-o-valenciana cebolla-medio-grano-o-liria cebolla-babosa'], ['puerro|puerros|leek', 'puerro'], ['zanahoria|zanahorias|carrot|carrots|carotte|carota', 'zanahoria'],
    ['lechuga|lettuce|laitue|lattuga', 'lechuga-romana lechuga-acogollada'], ['espinaca|espinacas|spinach|epinard|spinaci', 'espinaca'], ['acelga|acelgas', 'acelga'], ['esparrago|esparragos|asparagus|asperge|asparagi', 'esparrago'],
    ['coliflor|cauliflower', 'coliflor'], ['brocoli|broccoli', 'brocoli'], ['alcachofa|alcachofas|artichoke|artichaut|carciofi', 'alcachofa'],
    ['sandia|sandias|watermelon|pasteque|anguria', 'sandia'], ['melon|melones|melone', 'melon-piel-lisa melon-tendral melon-cantalupo otros-melones'],
    ['calabaza|pumpkin|citrouille|zucca', 'calabaza'], ['calabacin|zucchini|courgette|zucchine', 'calabacin'], ['pepino|cucumber|concombre|cetriolo', 'pepino'], ['berenjena|aubergine|eggplant|melanzana', 'berenjena'],
    ['fresa|fresas|freson|strawberry|strawberries|fraise|fraises|fragola|fragole', 'fresa-y-freson'],
    ['cereza|cerezas|cerezo|cerezos|picota|cherry|cherries|cerise|cerises|ciliegia|ciliegie', 'cerezo-y-guindo'],
    ['melocoton|melocotones|peach|peaches|peche|peches|pesca|pesche', 'melocotonero'], ['nectarina|nectarinas|nectarine', 'nectarina'], ['ciruela|ciruelas|plum|plums|prune|susine', 'ciruelo'],
    ['albaricoque|albaricoques|apricot|abricot|albicocche', 'albaricoquero'], ['higo|higos|higuera|fig|figs|figue|fichi', 'higuera'], ['almendra|almendras|almendro|almond|almonds|amande|mandorle', 'almendro'],
    ['nuez|nueces|nogal|walnut|walnuts|noix|noci', 'nogal'], ['castana|castanas|castano|chestnut|chataigne|castagne', 'castano'], ['granado|pomegranate', 'granado'], ['kiwi|kiwis', 'kiwi'], ['aguacate|aguacates|avocado|avocat', 'aguacate'],
    ['caqui|caquis|persimmon', 'caqui'], ['platano|platanos|banana|bananas', 'platanera'],
    ['manzana|manzanas|manzano|apple|apples|pomme|pommes|mela|mele', 'manzano-golden-delicius manzano-gala manzano-fuji manzano-starking'],
    ['pera|peras|peral|pear|pears|poire|poires|pere', 'peral-conferencia peral-blanquilla peral-ercolini peral-limonera'],
    ['naranja|naranjas|naranjo|orange|oranges|arancia|arance', 'naranjo-dulce-navel-navelina naranjo-dulce-blancas-valencia-late naranjo-dulce-navel-navelate naranjo-dulce-blancas-salustiana'],
    ['mandarina|mandarinas|clementina|clementinas|mandarin|clementine|mandarino|mandarini', 'mandarino-clementinas mandarino-satsuma mandarino-otras-mandarinas'],
    ['limon|limones|limonero|lemon|lemons|citron|citrons|limone|limoni', 'limonero-berna limonero-mesero'], ['pomelo|grapefruit', 'pomelo']
  ];
  var SOW = / (siembra|siembran|siembro|sembrar|plantar|plantan|planta|plantacion|sow|sowing|sown|planting|semer|semis|seme|semina|seminare|seminano|piantare) /;
  var HARV = / (cosecha|cosechan|cosechar|cosecho|recoleccion|recolecta|recolectan|recolectar|recoge|recogen|recoger|vendimia|vendimian|harvest|harvested|harvesting|picking|picked|recolte|recolter|recoltes|vendange|vendanges|raccolta|raccoglie|raccolgono|raccogliere|vendemmia) /;
  var FLOW = / (florece|florecen|floracion|flower|flowering|bloom|blossom|floraison|fleurit|fleurissent|fioritura|fiorisce|fioriscono) /;
  var WHENW = / (cuando|fecha|fechas|epoca|mes|meses|calendario|when|date|dates|month|months|time|calendar|quand|periode|mois|calendrier|quando|periodo|mese|mesi) /;
  var VINT = / (vendimia|vendimian|vendange|vendanges|vendemmia) /;
  var CALOK = set('se es s are is the o or e y and ou oppure tiempo suele suelen normalmente usually habitual best mejor momento on si il lo la i gli to should can you do we they a au en in de del d l para of for son va c est');
  function more() { return root.DehesaAnswersMore || (node() ? require('./answers-more.js') : null); }
  function parseCal(n, lang, H) {
    var sow = SOW.test(n), harv = HARV.test(n), flo = FLOW.test(n);
    if (!(sow || harv || flo) || !WHENW.test(n)) return null;
    var co = DATA().countries(n, H);
    if (co.list.some(function (c) { return c !== 'ES'; })) return null;
    var M = more(), rest = co.n, pl = M && M.findPlace(rest); if (pl) rest = pl.n;
    var best = null, word = '';
    CROPS.forEach(function (c) { c[0].split('|').forEach(function (w) { if (w.length > word.length && rest.indexOf(' ' + w + ' ') >= 0) { best = c[1]; word = w; } }); });
    if (!best && VINT.test(n)) best = 'vinedo-de-uva-de-vinificacion';
    if (!best) return null;
    if (word) rest = rest.replace(' ' + word + ' ', ' ');
    [SOW, HARV, FLOW, WHENW].forEach(function (re) { var g = new RegExp(re.source, 'g'); rest = rest.replace(g, ' ').replace(g, ' '); });
    if (leftOver(rest, CALOK).length) return null;
    return { k: 'cal', ids: best.split(' '), place: pl ? { t: pl.t, id: pl.id } : null, want: sow ? 's' : flo ? 'f' : 'h' };
  }
  function monthName(m, lang) { return new Date(Date.UTC(2001, m - 1, 1)).toLocaleDateString(lang, { month: 'long', timeZone: 'UTC' }); }
  // meses en el orden de la campaña: se empieza tras el hueco más largo («octubre 40 % · noviembre 50 % · diciembre 10 %»)
  function season(o) {
    var on = Object.keys(o).map(Number).sort(function (a, b) { return a - b; }), start = 0, gap = -1;
    on.forEach(function (m, i) { var prev = on[(i + on.length - 1) % on.length], g = (m - prev + 12) % 12 || 12; if (g > gap) { gap = g; start = i; } });
    return on.slice(start).concat(on.slice(0, start));
  }
  R.cal = function (I, lang, H) {
    return H.json('es-crop-calendar.json').then(function (d) {
      if (!d) return null;
      var M = more(), code = I.place ? I.place.id : 'ES';
      var where = !I.place ? L(['España', 'Spain', 'Espagne', 'Spagna'], lang) : I.place.t === 'c' ? L(M.CCAA[code][0], lang) : M.PROV[code][1];
      var kind = { s: ['Siembra', 'Sowing', 'Semis', 'Semina'], f: ['Floración', 'Flowering', 'Floraison', 'Fioritura'], h: ['Recolección', 'Harvest', 'Récolte', 'Raccolta'] };
      var head = L(['Calendario de siembra y recolección', 'Sowing and harvest calendar', 'Calendrier des semis et récoltes', 'Calendario di semina e raccolta'], lang) + ' · ' + where;
      var by = {}; d.crops.forEach(function (c) { by[c.id] = c; });
      var size = function (c) { var p = c.places[code]; return p.t || (p.a ? p.a[0] : 0); };
      // primero las variedades con más producción en ese sitio; como mucho tres
      var found = I.ids.map(function (id) { return by[id]; }).filter(function (c) { return c && c.places[code]; }).sort(function (a, b) { return size(b) - size(a); }).slice(0, 3);
      var link = { href: d.url, label: L(['Ver el calendario del MAPA', 'Open the MAPA calendar', 'Voir le calendrier du MAPA', 'Vedi il calendario del MAPA'], lang) };
      if (!found.length) return ans('cal', head, [], [fmt(L(['El calendario del MAPA no recoge ese cultivo en {p}.', 'The MAPA calendar does not list that crop in {p}.', 'Le calendrier du MAPA ne recense pas cette culture : {p}.', 'Il calendario del MAPA non riporta quella coltura: {p}.'], lang), { p: where })], link);
      var cards = found.map(function (c) {
        var p = c.places[code], want = p[I.want] ? I.want : p.h ? 'h' : p.s ? 's' : 'f', lines = [];
        ['s', 'f', 'h'].forEach(function (k) { if (p[k]) lines.push(L(kind[k], lang) + ': ' + season(p[k]).map(function (m) { return monthName(m, lang) + ' ' + H.nf(p[k][m], lang, 0) + ' %'; }).join(' · ')); });
        if (p.a && p.a[1] === 'ha') lines.push(L(['Superficie', 'Area', 'Superficie', 'Superficie'], lang) + ': ' + H.nf(p.a[0], lang, 0) + ' ha');
        var peak = season(p[want]).reduce(function (a, m) { return p[want][m] > p[want][a] ? m : a; });
        return card({ sid: 'mapa_es', title: c.name, big: monthName(peak, lang), bigUnit: L(kind[want], lang) + ' · ' + L(['mes principal', 'peak month', 'mois principal', 'mese principale'], lang), lines: lines, period: d.campaign, dateTxt: d.campaign, source: 'MAPA', href: d.url, raw: [{ k: c.id + '|' + code + '|' + want + '|' + peak, v: p[want][peak] }] });
      });
      var notes = [L(['Porcentaje de la superficie sembrada o en flor y de la producción recogida cada mes. Son las fechas habituales de 2014-2016, no las de esta campaña.', 'Share of area sown or in flower and of production harvested each month. These are usual dates from 2014-2016, not this season’s.', 'Part de la surface semée ou en fleur et de la production récoltée chaque mois. Dates habituelles de 2014-2016, pas celles de cette campagne.', 'Quota di superficie seminata o in fiore e di produzione raccolta ogni mese. Date abituali del 2014-2016, non di questa campagna.'], lang)];
      if (I.want === 's' && !found.some(function (c) { return c.places[code].s; })) notes.unshift(L(['De los árboles el calendario da la floración y la recolección, no la plantación.', 'For trees the calendar gives flowering and harvest, not planting.', 'Pour les arbres, le calendrier donne la floraison et la récolte, pas la plantation.', 'Per gli alberi il calendario dà fioritura e raccolta, non l’impianto.'], lang));
      if (!I.place) notes.push(L(['Total de España. Añade tu provincia para verlo en tu zona.', 'Spain total. Add your province to see your area.', 'Total Espagne. Ajoutez votre province pour voir votre zone.', 'Totale Spagna. Aggiungi la provincia per la tua zona.'], lang));
      return ans('cal', head, cards, notes, link);
    });
  };

  /* ---------- focos de enfermedades fuera de España (Comisión Europea, ADIS) ---------- */
  var ADIS_URL = 'https://webgate.ec.europa.eu/tracesnt/adis/public/notification';
  // [clave, palabras, prefijos del nombre en ADIS, nombre es/en/fr/it]
  var ADIS_DIS = [
    ['asf', 'peste porcina africana|peste porcina|african swine fever|swine fever|peste porcine africaine|peste porcine|peste suina africana|peste suina|asf|ppa', ['A.S.F.'], ['Peste porcina africana', 'African swine fever', 'Peste porcine africaine', 'Peste suina africana']],
    ['hpai', 'gripe aviar|influenza aviar|bird flu|avian influenza|avian flu|grippe aviaire|influenza aviaria|aviaria', ['HPAI', 'High pathogenicity avian'], ['Gripe aviar de alta patogenicidad', 'Highly pathogenic avian influenza', 'Influenza aviaire hautement pathogène', 'Influenza aviaria ad alta patogenicità']],
    ['bluetongue', 'lengua azul|bluetongue|blue tongue|fievre catarrhale|lingua blu', ['Bluetongue'], ['Lengua azul', 'Bluetongue', 'Fièvre catarrhale ovine', 'Lingua blu']],
    ['fmd', 'fiebre aftosa|glosopeda|foot and mouth disease|foot and mouth|fievre aphteuse|afta epizootica', ['Foot and mouth'], ['Fiebre aftosa', 'Foot and mouth disease', 'Fièvre aphteuse', 'Afta epizootica']],
    ['lsd', 'dermatosis nodular contagiosa|dermatosis nodular|lumpy skin disease|lumpy skin|dermatose nodulaire|dermatite nodulare', ['Lumpy skin'], ['Dermatosis nodular', 'Lumpy skin disease', 'Dermatose nodulaire', 'Dermatite nodulare']],
    ['newcastle', 'newcastle|enfermedad de newcastle', ['Newcastle disease virus (Inf'], ['Enfermedad de Newcastle (aves de corral)', 'Newcastle disease (poultry)', 'Maladie de Newcastle (volailles)', 'Malattia di Newcastle (pollame)']],
    ['sgp', 'viruela ovina|viruela caprina|sheep pox|clavelee|vaiolo ovino', ['Sheep pox'], ['Viruela ovina y caprina', 'Sheep and goat pox', 'Clavelée et variole caprine', 'Vaiolo ovicaprino']],
    ['ppr', 'peste de los pequenos rumiantes|peste des petits ruminants|peste dei piccoli ruminanti', ['Peste des petits'], ['Peste de los pequeños rumiantes', 'Peste des petits ruminants', 'Peste des petits ruminants', 'Peste dei piccoli ruminanti']],
    ['rabies', 'rabia|rabies|la rage|rabbia', ['Rabies'], ['Rabia', 'Rabies', 'Rage', 'Rabbia']],
    ['wnf', 'fiebre del nilo|virus del nilo|nilo occidental|west nile|fievre du nil|febbre del nilo', ['West Nile'], ['Fiebre del Nilo Occidental', 'West Nile fever', 'Fièvre du Nil occidental', 'Febbre del Nilo occidentale']],
    ['ehd', 'enfermedad hemorragica epizootica|enfermedad hemorragica|ehe|epizootic hemorrhagic disease|maladie hemorragique epizootique|malattia emorragica epizootica', ['Epizootic hemorrhagic'], ['Enfermedad hemorrágica epizoótica', 'Epizootic haemorrhagic disease', 'Maladie hémorragique épizootique', 'Malattia emorragica epizootica']],
    ['anthrax', 'carbunco|antrax|anthrax|carbonchio', ['Anthrax'], ['Carbunco', 'Anthrax', 'Charbon bactéridien', 'Carbonchio']],
    ['tb', 'tuberculosis bovina|tuberculosis|bovine tuberculosis|tuberculose bovine|tubercolosi bovina', ['Mycobacterium tuberculosis'], ['Tuberculosis', 'Tuberculosis', 'Tuberculose', 'Tubercolosi']]
  ];
  var ADIS_CC = 'AT:austria|autriche BE:belgica|belgium|belgique|belgio BG:bulgaria|bulgarie CY:chipre|cyprus|chypre|cipro CZ:chequia|republica checa|czechia|czech republic|tchequie|repubblica ceca|cechia DE:alemania|germany|allemagne|germania DK:dinamarca|denmark|danemark|danimarca ES:espana|spain|espagne|spagna EE:estonia|estonie FI:finlandia|finland|finlande FR:francia|france GR:grecia|greece|grece HR:croacia|croatia|croatie|croazia HU:hungria|hungary|hongrie|ungheria IE:irlanda|ireland|irlande IT:italia|italy|italie LT:lituania|lithuania|lituanie LU:luxemburgo|luxembourg|lussemburgo LV:letonia|latvia|lettonie|lettonia MT:malta|malte XI:irlanda del norte|northern ireland|irlande du nord|irlanda del nord NL:paises bajos|holanda|netherlands|pays bas|paesi bassi|olanda PL:polonia|poland|pologne PT:portugal|portogallo RO:rumania|romania|roumanie SK:eslovaquia|slovakia|slovaquie|slovacchia SI:eslovenia|slovenia|slovenie SE:suecia|sweden|suede|svezia AL:albania|albanie AD:andorra|andorre BA:bosnia y herzegovina|bosnia|bosnie CH:suiza|switzerland|suisse|svizzera IS:islandia|iceland|islande|islanda LI:liechtenstein MD:moldavia|moldova|moldavie MK:macedonia del norte|north macedonia|macedonia ME:montenegro NO:noruega|norway|norvege|norvegia RS:serbia|serbie TR:turquia|turkey|turkiye|turquie|turchia UA:ucrania|ukraine|ucraina XK:kosovo'.split(/ (?=[A-Z]{2}:)/).map(function (x) { return [x.slice(0, 2), x.slice(3).split('|')]; });
  var EUW = / (europa|europe|union europea|european union|union europeenne|unione europea|la ue|the eu|otros paises|fuera de espana|por paises|por pais|outside spain|by country|par pays|per paese) /;
  var FOCW = / (foco|focos|brote|brotes|outbreak|outbreaks|foyer|foyers|focolaio|focolai|casos|cases|cas|casi) /;
  var OUTOK = set('donde hay enfermedad enfermedades disease diseases maladie maladies malattia malattie animal animales animali animaux sanidad activos recientes ultimos ultimas este ano year this there where any are ou quels actuellement dove ci sono quest anno foco focos brote brotes outbreak outbreaks foyer foyers focolaio focolai casos cases cas casi en in de la el las los les le il del della avec con');
  function parseOut(n) {
    var rest = n, dis = null, cc = null, len = 0;
    ADIS_DIS.forEach(function (d) { d[1].split('|').forEach(function (w) { if (w.length > len && n.indexOf(' ' + w + ' ') >= 0) { dis = d[0]; len = w.length; rest = n.replace(' ' + w + ' ', ' '); } }); });
    var word = '';
    ADIS_CC.forEach(function (c) { c[1].forEach(function (w) { if (w.length > word.length && rest.indexOf(' ' + w + ' ') >= 0) { cc = c[0]; word = w; } }); });
    if (word) rest = rest.replace(' ' + word + ' ', ' ');
    var eu = EUW.test(rest); if (eu) rest = rest.replace(EUW, ' ');
    var foc = FOCW.test(n), where = / (donde hay|where is there|where are|ou y a t il|dove c e|dove ci sono) /.test(n);
    if (!dis && !foc) return null;
    if (!foc && !where && !cc && !eu) return null;
    // España con las tres enfermedades del MAPA (o sin país) la sigue contestando el MAPA
    var mapa = !dis || dis === 'asf' || dis === 'hpai' || dis === 'bluetongue';
    if (!eu && !where && (!cc || cc === 'ES') && mapa) return null;
    if (leftOver(rest, OUTOK).length) return null;
    return { k: 'adis', dis: dis, cc: eu ? null : cc };
  }
  var CAT = [['A.S.F. in domestic pigs', ['cerdos domésticos', 'domestic pigs', 'porcs domestiques', 'suini domestici']], ['A.S.F. in wild boar', ['jabalíes', 'wild boar', 'sangliers', 'cinghiali']], ['HPAI(NON-P) in Captive', ['aves cautivas', 'captive birds', 'oiseaux captifs', 'volatili in cattività']], ['HPAI(NON-P) in Wild', ['aves silvestres', 'wild birds', 'oiseaux sauvages', 'uccelli selvatici']], ['High pathogenicity avian', ['aves de corral', 'poultry', 'volailles', 'pollame']]];
  function catName(name, lang) {
    var base = null; CAT.forEach(function (c) { if (name.indexOf(c[0]) === 0) base = L(c[1], lang); });
    var sero = / \/ (.+)$/.exec(name), s = sero ? sero[1].replace('Untyped or partially typed', L(['sin tipar', 'untyped', 'non typé', 'non tipizzato'], lang)).replace('(N untyped)', L(['(N sin tipar)', '(N untyped)', '(N non typé)', '(N non tipizzato)'], lang)) : '';
    if (base) return base + (s ? ' · ' + s : '');
    if (s) return (/^Bluetongue/.test(name) ? L(['serotipo ', 'serotype ', 'sérotype ', 'sierotipo '], lang) : L(['tipo ', 'type ', 'type ', 'tipo '], lang)) + s;
    return '';
  }
  R.adis = function (I, lang, H) {
    return H.json('eu-outbreaks.json').then(function (d) {
      if (!d) return null;
      var dis = I.dis && ADIS_DIS.filter(function (x) { return x[0] === I.dis; })[0];
      var mine = function (x) { return !dis || dis[2].some(function (p) { return x.name.indexOf(p) === 0; }); };
      var rows = d.diseases.filter(mine), where = I.cc ? cname(I.cc, lang) : L(['Europa', 'Europe', 'Europe', 'Europa'], lang);
      var head = (dis ? L(dis[3], lang) : L(['Focos de enfermedades animales', 'Animal disease outbreaks', 'Foyers de maladies animales', 'Focolai di malattie animali'], lang)) + ' · ' + where;
      var link = { href: d.url, label: L(['Ver ADIS', 'Open ADIS', 'Voir ADIS', 'Vedi ADIS'], lang) }, range = dt(d.from, lang) + ' – ' + dt(d.to, lang);
      var notes = [fmt(L(['Focos notificados por cada país a la UE del {r}. No son necesariamente focos activos.', 'Outbreaks each country notified to the EU, {r}. They are not necessarily still active.', 'Foyers notifiés par chaque pays à l’UE, {r}. Ils ne sont pas forcément encore actifs.', 'Focolai notificati da ogni paese all’UE, {r}. Non sono necessariamente ancora attivi.'], lang), { r: range })];
      var src = L(['Comisión Europea, ADIS', 'European Commission, ADIS', 'Commission européenne, ADIS', 'Commissione europea, ADIS'], lang);
      var make = function (title, big, unit, lines, date, raw) { return card({ sid: 'eu_adis', title: title, big: big, bigUnit: unit, lines: lines, date: date, dateTxt: dt(date, lang), source: src, href: d.url, raw: raw }); };
      var latest = function (a) { return a.reduce(function (m, x) { return x > m ? x : m; }, ''); };
      var unitN = L(['focos', 'outbreaks', 'foyers', 'focolai'], lang), lastW = L(['último', 'latest', 'dernier', 'ultimo'], lang);
      if (I.cc && d.countries.indexOf(I.cc) < 0) return null;
      if (I.cc) {
        var hit = rows.filter(function (x) { return x.c[I.cc]; }).sort(function (a, b) { return a.c[I.cc][1] < b.c[I.cc][1] ? 1 : -1; });
        if (!hit.length) return ans('adis', head, [], [fmt(L(['ADIS no recoge ninguno notificado por ese país entre el {r}.', 'ADIS lists none notified by that country, {r}.', 'ADIS ne recense aucun foyer notifié par ce pays, {r}.', 'ADIS non riporta focolai notificati da quel paese, {r}.'], lang), { r: range })], link);
        if (dis) {
          var total = hit.reduce(function (a, x) { return a + x.c[I.cc][0]; }, 0), last = latest(hit.map(function (x) { return x.c[I.cc][1]; }));
          var lines = hit.map(function (x) { var c = catName(x.name, lang); return (c ? c.charAt(0).toUpperCase() + c.slice(1) + ': ' : '') + H.nf(x.c[I.cc][0], lang, 0) + ' · ' + lastW + ' ' + dt(x.c[I.cc][1], lang); });
          if (hit.length > 1) notes.push(L(['El total es la suma de las categorías (cálculo de Dehesa Index); un foco con dos serotipos puede contar dos veces.', 'The total adds up the categories (Dehesa Index calculation); an outbreak with two serotypes may count twice.', 'Le total additionne les catégories (calcul de Dehesa Index) ; un foyer à deux sérotypes peut compter deux fois.', 'Il totale somma le categorie (calcolo di Dehesa Index); un focolaio con due sierotipi può contare due volte.'], lang));
          return ans('adis', head, [make(where, H.nf(total, lang, 0), unitN, lines, last, hit.map(function (x) { return { k: x.id + '|' + I.cc, v: x.c[I.cc][0] }; }))], notes, link);
        }
        var shown = hit.slice(0, 8), ls = shown.map(function (x) { return x.name + ': ' + H.nf(x.c[I.cc][0], lang, 0) + ' · ' + dt(x.c[I.cc][1], lang); });
        notes.push(L(['Los nombres de las enfermedades van como los publica ADIS, en inglés.', 'Disease names are as published by ADIS.', 'Noms des maladies tels que publiés par ADIS, en anglais.', 'Nomi delle malattie come pubblicati da ADIS, in inglese.'], lang));
        if (hit.length > 8) notes.push(fmt(L(['Se muestran las 8 con focos más recientes, de {n}.', 'Showing the 8 most recent of {n}.', 'Les 8 plus récentes sur {n}.', 'Le 8 più recenti su {n}.'], lang), { n: hit.length }));
        return ans('adis', head, [make(where, String(hit.length), L(['enfermedades con focos', 'diseases with outbreaks', 'maladies avec foyers', 'malattie con focolai'], lang), ls, latest(hit.map(function (x) { return x.c[I.cc][1]; })), shown.map(function (x) { return { k: x.id + '|' + I.cc, v: x.c[I.cc][0] }; }))], notes, link);
      }
      if (!dis) return ans('adis', head, [], [L(['Dime de qué enfermedad o de qué país, por ejemplo «focos de peste porcina en Europa» o «focos en Francia».', 'Name a disease or a country, e.g. “swine fever outbreaks in Europe”.', 'Indiquez une maladie ou un pays, par exemple « foyers de peste porcine en Europe ».', 'Indica una malattia o un paese, ad esempio «focolai di peste suina in Europa».'], lang)], link);
      var by = {};
      rows.forEach(function (x) { Object.keys(x.c).forEach(function (cc) { var b = by[cc] || (by[cc] = { cc: cc, n: 0, d: '', raw: [] }); b.n += x.c[cc][0]; if (x.c[cc][1] > b.d) b.d = x.c[cc][1]; b.raw.push({ k: x.id + '|' + cc, v: x.c[cc][0] }); }); });
      var list = Object.keys(by).map(function (k) { return by[k]; }).sort(function (a, b) { return b.n - a.n; });
      if (!list.length) return ans('adis', head, [], [fmt(L(['ADIS no recoge ninguno entre el {r}.', 'ADIS lists none, {r}.', 'ADIS n’en recense aucun, {r}.', 'ADIS non ne riporta, {r}.'], lang), { r: range })], link);
      var top = list.slice(0, 10), rank = top.map(function (b, i) { return (MED[i] || (i + 1) + '.') + ' ' + cname(b.cc, lang) + ': ' + H.nf(b.n, lang, 0) + ' · ' + lastW + ' ' + dt(b.d, lang); });
      if (rows.length > 1) notes.push(L(['Cada país suma las categorías de la enfermedad (cálculo de Dehesa Index).', 'Each country adds up the disease’s categories (Dehesa Index calculation).', 'Chaque pays additionne les catégories de la maladie (calcul de Dehesa Index).', 'Per ogni paese si sommano le categorie della malattia (calcolo di Dehesa Index).'], lang));
      if (list.length > 10) notes.push(fmt(L(['Los 10 países con más focos, de {n}.', 'Top 10 of {n} countries.', 'Les 10 premiers sur {n} pays.', 'I primi 10 di {n} paesi.'], lang), { n: list.length }));
      return ans('adis', head, [make(L(['Países con más focos', 'Countries with most outbreaks', 'Pays avec le plus de foyers', 'Paesi con più focolai'], lang), String(list.length), L(['países con focos', 'countries with outbreaks', 'pays touchés', 'paesi con focolai'], lang), rank, latest(list.map(function (b) { return b.d; })), [].concat.apply([], top.map(function (b) { return b.raw; })))], notes, link);
    });
  };

  /* ---------- huecos (25-dic): embalses de una comunidad, mataderos de un lugar de España, corcho y precios que no publicamos ---------- */
  var GW = {
    price: set('precio precios cuanto cuesta vale a como esta price prices prix prezzo cost costs coute costa the of is what how much de del la el los las en hoy'),
    dam: set('embalse embalses pantano pantanos reservoir reservoirs barrage barrages invaso invasi agua hay cuanta cuanto queda quedan nivel llenos estan como estado water how much in the of eau dans les acqua negli de del la el los las en y'),
    co: set('matadero mataderos abattoir abattoirs slaughterhouse slaughterhouses macelli lecheria lecherias dairies dairy laiteries caseifici fabrica fabricas pienso piensos feed mills mill hay cuantos cuantas donde lista directorio empresas de del la el los las en y in the of how many are there'),
    cork: set('corcho cork liege sughero produccion producido production produzione cuanto cuanta se saca hay precio precios price prices prix prezzo vale cuesta a como esta de del la el los las en the of in how much is espana spain')
  };
  function only(ws, s) { return ws.every(function (w) { return s[w]; }); }
  function words1(n) { var t = n.trim(); return t ? t.split(/ +/) : []; }
  var PRICEQ = / (precio|precios|price|prices|prix|prezzo|cuanto (cuesta|vale)|a como|a cuanto) /;
  // Precios que se preguntan y no publicamos (antes se contestaba con otro producto parecido)
  var NOPRICE = [['bellota', /^(bellota|bellotas|acorn|acorns|gland|glands|ghianda|ghiande)$/, ['bellota', 'acorns', 'glands', 'ghiande']],
    ['tomind', /^tomates? (de|para) industria$|^processing tomatoes$|^tomates? d industrie$|^pomodoro da industria$/, ['tomate de industria', 'processing tomatoes', 'tomates d’industrie', 'pomodoro da industria']],
    ['lidia', /^toros? (de )?lidia$|^toros? bravos?$|^fighting bulls?$|^taureaux? de combat$|^tori da combattimento$/, ['toro de lidia', 'fighting bulls', 'taureaux de combat', 'tori da combattimento']],
    ['uvavino', /^uvas? (de|para) (vino|vinificacion)$|^wine grapes$|^raisin de cuve$|^uva da vino$/, ['uva de vino', 'wine grapes', 'raisin de cuve', 'uva da vino']]];
  function parseGap(n, H) {
    var M = MORE(); if (!M) return null;
    var ws = words1(n), pl, rest;
    // precio de algo que no publicamos, o la uva de mesa (se aclara cuál es)
    if (PRICEQ.test(n)) {
      var x = words1(n.replace(PRICEQ, ' ')).filter(function (w) { return !/^(del|la|el|los|las|the|of|is|what|hoy|de la)$/.test(w); });
      while (x[0] === 'de') x.shift();
      var t = x.join(' ');
      for (var i = 0; i < NOPRICE.length; i++) if (NOPRICE[i][1].test(t)) return { k: 'noprice', what: i };
      if (/^(uva|uvas)$/.test(t)) return { k: 'uvamesa' };
    }
    pl = M.findPlace(n); rest = words1(pl ? pl.n : n);
    if (/ (embalse|embalses|pantano|pantanos|reservoir|reservoirs|barrages?|invas[oi]) /.test(n) && pl && only(rest, GW.dam)) return { k: 'damplace', pl: pl };
    var kinds = []; if (/ (matadero|mataderos|abattoirs?|slaughterhouses?|macelli) /.test(n)) kinds.push('m'); if (/ (lecherias?|dairies|laiteries|caseifici) /.test(n)) kinds.push('l'); if (/ (fabricas? de piensos?|feed mills?) /.test(n)) kinds.push('p');
    if (kinds.length && pl && only(rest, GW.co)) return { k: 'coplace', pl: pl, kinds: kinds };
    if (/ (corcho|cork|liege|sughero) /.test(n) && only(rest, GW.cork)) return { k: 'cork', pl: pl, price: PRICEQ.test(n) };
    return null;
  }
  var LG = function (a, lang) { return a[{ es: 0, en: 1, fr: 2, it: 3 }[lang] || 0]; };
  function gcard(o) { o.kv = true; o.lines = o.lines || []; return o; }
  function gans(k, heading, cards, notes, link) { return { kind: 'more', heading: heading, cards: cards || [], notes: notes || [], link: link || null, intent: { kind: 'data', data: k, product: null, regions: [], states: [], countries: [], full: false } }; }
  function gdate(s, lang) { var p = String(s).split('-'); try { return new Date(Date.UTC(+p[0], +p[1] - 1, +p[2])).toLocaleDateString(lang, { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }); } catch (e) { return String(s); } }
  function plName(pl, lang) { var M = MORE(); return pl.t === 'c' ? LG(M.CCAA[pl.id][0], lang) : M.PROV[pl.id][1]; }

  R.noprice = function (I, lang, H) {
    var nm = LG(NOPRICE[I.what][2], lang);
    return Promise.resolve(gans('noprice', nm.charAt(0).toUpperCase() + nm.slice(1), [], [LG(['No publicamos precio de {p}. No damos el de otro producto parecido.', 'We do not publish a price for {p}, and we will not give you a similar product instead.', 'Nous ne publions pas de prix pour : {p}. Nous n’en donnons pas un autre à la place.', 'Non pubblichiamo il prezzo di: {p}. Non ne diamo un altro al suo posto.'], lang).replace('{p}', nm)], { href: H.href('precios.html'), label: LG(['Ver los precios que sí hay', 'See the prices we have', 'Voir les prix disponibles', 'Vedi i prezzi disponibili'], lang) }));
  };
  R.uvamesa = function (I, lang, H) {
    return H.price(LG(['precio de la uva de mesa', 'table grape price', 'prix du raisin de table', 'prezzo uva da tavola'], lang), lang).then(function (a) {
      if (a) (a.notes = a.notes || []).unshift(LG(['Es uva de mesa. No publicamos precio de la uva de vino.', 'This is table grapes. We do not publish a wine grape price.', 'Il s’agit du raisin de table. Nous ne publions pas de prix du raisin de cuve.', 'È uva da tavola. Non pubblichiamo il prezzo dell’uva da vino.'], lang));
      return a;
    });
  };
  R.damplace = function (I, lang, H) {
    return H.json('spain-reservoirs.json').then(function (d) {
      if (!d) return null;
      var ex = I.pl.t === 'c' ? I.pl.id === 'EX' : MORE().PROV[I.pl.id][0] === 'EX';
      var cards = (ex ? ['Guadiana', 'Tajo'] : ['ES']).map(function (b) {
        var x = d.series[b], i = x.stored.length - 1, nm = b === 'ES' ? LG(['España', 'Spain', 'Espagne', 'Spagna'], lang) : LG(['Cuenca del {b}', '{b} basin', 'Bassin du {b}', 'Bacino del {b}'], lang).replace('{b}', b);
        return gcard({ sid: 'miteco_embalses', title: nm, big: H.nf(x.stored[i] / x.capacity[i] * 100, lang, 1), bigUnit: '%', lines: [H.nf(x.stored[i], lang, 0) + ' / ' + H.nf(x.capacity[i], lang, 0) + ' hm³'], period: x.dates[i], dateTxt: gdate(x.dates[i], lang), source: 'MITECO', href: H.href('sequia.html'), raw: [{ k: b + '|stored', v: x.stored[i] }] });
      });
      var note = ex ? LG(['Los embalses se publican por cuenca, no por comunidad. Extremadura está sobre todo en las del Tajo y el Guadiana, que también incluyen embalses de fuera.', 'Reservoirs are published by river basin, not by region. Extremadura lies mostly in the Tagus and Guadiana basins, which also include reservoirs outside it.', 'Les réservoirs sont publiés par bassin, pas par région. L’Estrémadure relève surtout du Tage et du Guadiana, qui couvrent aussi d’autres régions.', 'Gli invasi sono pubblicati per bacino, non per regione. L’Estremadura rientra soprattutto nei bacini di Tago e Guadiana, che comprendono anche altre zone.'], lang)
        : LG(['Los embalses se publican por cuenca, no por comunidad ni provincia: aquí va el total de España. Pregunta por una cuenca (Ebro, Duero, Guadalquivir…).', 'Reservoirs are published by river basin, not by region or province: this is Spain’s total. Ask for a basin (Ebro, Duero, Guadalquivir…).', 'Les réservoirs sont publiés par bassin, pas par région : voici le total de l’Espagne. Demandez un bassin (Èbre, Duero, Guadalquivir…).', 'Gli invasi sono pubblicati per bacino, non per regione: questo è il totale della Spagna. Chiedi un bacino (Ebro, Duero, Guadalquivir…).'], lang);
      return gans('damplace', LG(['Embalses', 'Reservoirs', 'Réservoirs', 'Invasi'], lang) + ' · ' + plName(I.pl, lang), cards, [note], { href: H.href('sequia.html'), label: LG(['Ver los embalses', 'See reservoirs', 'Voir les réservoirs', 'Vedi gli invasi'], lang) });
    });
  };
  var CONAME = { m: ['mataderos', 'slaughterhouses', 'abattoirs', 'macelli'], l: ['lecherías', 'dairies', 'laiteries', 'caseifici'], p: ['fábricas de pienso', 'feed mills', 'usines d’aliments', 'mangimifici'] };
  R.coplace = function (I, lang, H) {
    var M = MORE(), cc = I.pl.t === 'c' ? I.pl.id : M.PROV[I.pl.id][0];
    return H.json('companies/ES-' + cc + '.json').then(function (d) {
      if (!d) return null;
      var idx = -1; if (I.pl.t === 'p') d.provinces.forEach(function (nm, i) { if (H.norm(nm) === H.norm(M.PROV[I.pl.id][1])) idx = i + 1; });
      if (I.pl.t === 'p' && idx < 0 && d.provinces.length > 1) return null;
      var rows = d.rows.filter(function (r) { return idx < 0 || r[2] === idx; });
      var cards = I.kinds.map(function (k) {
        var list = rows.filter(function (r) { return r[3].indexOf(k) >= 0; }), towns = {};
        list.forEach(function (r) { towns[r[1]] = (towns[r[1]] || 0) + 1; });
        var top = Object.keys(towns).sort(function (a, b) { return towns[b] - towns[a] || (a < b ? -1 : 1); }).slice(0, 5);
        return gcard({ sid: d.source, title: LG(CONAME[k], lang), big: H.nf(list.length, lang, 0), bigUnit: LG(CONAME[k], lang), lines: top.length ? [top.map(function (t) { return t + ' (' + towns[t] + ')'; }).join(' · ')] : [], period: d.asOf, dateTxt: gdate(d.asOf, lang), source: 'AESAN (RGSEAA) · MAPA (SILUM)', href: H.href('region.html?c=ES&r=' + cc), raw: [{ k: k, v: list.length }] });
      });
      return gans('coplace', I.kinds.map(function (k) { var c = LG(CONAME[k], lang); return c.charAt(0).toUpperCase() + c.slice(1); }).join(' · ') + ' · ' + plName(I.pl, lang), cards, [LG(['Recuento de las sociedades del registro oficial. Los autónomos y las personas físicas no se muestran ni se cuentan aquí.', 'Count of companies in the official register. Sole traders and individuals are neither shown nor counted here.', 'Décompte des sociétés du registre officiel. Les entrepreneurs individuels ne sont ni affichés ni comptés ici.', 'Conteggio delle società del registro ufficiale. Le ditte individuali non sono mostrate né contate qui.'], lang)], { href: H.href('region.html?c=ES&r=' + cc), label: LG(['Ver la lista y el mapa', 'See the list and map', 'Voir la liste et la carte', 'Vedi elenco e mappa'], lang) });
    });
  };
  R.cork = function (I, lang, H) {
    return Promise.all([H.json('es-cork.json'), H.json('es-cork-anuario2021.json')]).then(function (r) {
      var d = r[0], a = r[1]; if (!d || !a) return null; var M = MORE();
      var year = Object.keys(d.years).sort().pop(), y = d.years[year], cc = I.pl ? (I.pl.t === 'c' ? I.pl.id : M.PROV[I.pl.id][0]) : null;
      var code = cc === 'VC' ? 'CV' : cc, link = { href: H.href('bosque.html'), label: LG(['Ver el bosque', 'See forestry', 'Voir la forêt', 'Vedi il bosco'], lang) };
      var head = LG(['Corcho', 'Cork', 'Liège', 'Sughero'], lang) + (I.pl ? ' · ' + plName(I.pl, lang) : ' · ' + LG(['España', 'Spain', 'Espagne', 'Spagna'], lang));
      var cards = [], notes = [];
      if (I.price) {
        var z = a.series.filter(function (x) { return x.production && x.value; }).pop(), v = z.value * 1000 / z.production;
        cards.push(gcard({ sid: 'miteco_forestal', title: LG(['Valor medio del corcho en España', 'Average value of cork in Spain', 'Valeur moyenne du liège en Espagne', 'Valore medio del sughero in Spagna'], lang), big: H.nf(v, lang, 0), bigUnit: '€/t', period: String(z.year), dateTxt: String(z.year), source: 'MITECO', href: link.href, raw: [{ k: 'price', v: v }] }));
        notes.push(LG(['No hay cotización al día. Es el valor total dividido por las toneladas de {y} (cálculo de Dehesa Index), el último año con las dos cifras.', 'There is no current quotation. This is total value divided by tonnes for {y} (Dehesa Index calculation), the latest year with both figures.', 'Pas de cotation à jour. Valeur totale divisée par les tonnes de {y} (calcul de Dehesa Index).', 'Non esiste una quotazione aggiornata. È il valore totale diviso per le tonnellate del {y} (calcolo di Dehesa Index).'], lang).replace('{y}', z.year));
      }
      var t = code ? y.ccaa[code] : y.total;
      if (t != null) cards.push(gcard({ sid: 'miteco_forestal', title: LG(['Producción de corcho', 'Cork production', 'Production de liège', 'Produzione di sughero'], lang), big: H.nf(t, lang, 0), bigUnit: 't', period: year, dateTxt: year, source: 'MITECO', href: link.href, raw: [{ k: 'prod', v: t }] }));
      else notes.push(LG(['MITECO no publica corcho para esa comunidad en {y}.', 'MITECO publishes no cork figure for that region in {y}.', 'Le MITECO ne publie pas de liège pour cette région en {y}.', 'Il MITECO non pubblica sughero per quella regione nel {y}.'], lang).replace('{y}', year));
      if (I.pl && I.pl.t === 'p') notes.push(LG(['Por provincia no lo tenemos: es el dato de la comunidad.', 'Not available by province: this is the region’s figure.', 'Pas disponible par province : chiffre de la région.', 'Non disponibile per provincia: è il dato della regione.'], lang));
      return gans('cork', head, cards, notes, link);
    });
  };

  /* ---------- precios del MAPA que no salían, renta agraria, comparar dos cultivos, PAC y seguro, jamón y lo que no publicamos (25-dic) ---------- */
  // precio que se pide → series de spain-stats.json (MAPA). paid = precio que paga el ganadero, no el que cobra el agricultor.
  var MPRICE = [
    [/^paja( de cereales?)?$|^(wheat |barley )?straw$|^paille$|^paglia$/, ['es-pag-paja-cereales'], ['Paja', 'Straw', 'Paille', 'Paglia']],
    [/^(heno de )?alfalfa( deshidratada)?$|^luzerne$|^erba medica$/, ['es-perc-heno-de-alfalfa', 'es-pag-alfalfa-deshidratada'], ['Alfalfa', 'Alfalfa', 'Luzerne', 'Erba medica']],
    [/^aceitunas?( de (almazara|mesa|aderezo))?$/, ['es-perc-aceituna-de-almazara', 'es-perc-aceituna-para-aderezo'], ['Aceituna', 'Olives', 'Olives', 'Olive']],
    [/^(cereza|cerezas|picota|picotas)( del? jerte)?$/, ['es-perc-cereza'], ['Cereza', 'Cherries', 'Cerises', 'Ciliegie'], /jerte|picota/],
    [/^leche (de )?cabra$/, ['es-perc-leche-cabra'], ['Leche de cabra', 'Goat milk', 'Lait de chèvre', 'Latte di capra']],
    [/^leche (de )?oveja$/, ['es-perc-leche-oveja'], ['Leche de oveja', 'Sheep milk', 'Lait de brebis', 'Latte di pecora']],
    [/^cabritos?( lechal(es)?)?$/, ['es-perc-cabrito-lechal'], ['Cabrito lechal', 'Suckling kid', 'Chevreau de lait', 'Capretto da latte']]
  ];
  var MSTOP = /^(de|del|la|el|los|las|en|the|of|is|what|hoy|y|ahora|actual|espana|spain|espagne|spagna|euros?|kilo|kg)$/;
  function priceWords(n) { return words1(n.replace(/ (precio|precios|price|prices|prix|prezzo|a como|a cuanto) /g, ' ').replace(/ (cuanto|a cuanto) (cuesta|vale|esta|se paga) | (cuanto (cuesta|vale)) /g, ' ')); }
  function trim1(x) { while (x.length && MSTOP.test(x[0])) x.shift(); while (x.length && MSTOP.test(x[x.length - 1])) x.pop(); return x.join(' '); }
  var CMPP = { trigo: ['es-perc-trigo', 'trigo', 'wheat', 'blé', 'grano'], cebada: ['es-perc-cebada', 'cebada', 'barley', 'orge', 'orzo'], maiz: ['es-perc-maiz', 'maíz', 'maize', 'maïs', 'mais'], avena: ['es-perc-avena', 'avena', 'oats', 'avoine', 'avena'], centeno: ['es-perc-centeno', 'centeno', 'rye', 'seigle', 'segale'] };
  var CMPW = [['trigo', 'trigo|wheat|ble|grano|frumento'], ['cebada', 'cebada|barley|orge|orzo'], ['maiz', 'maiz|maize|corn|mais'], ['avena', 'avena|oats|avoine'], ['centeno', 'centeno|rye|seigle|segale']];
  var CMPX = set('que cual es esta mas caro cara barato barata o y entre el la de del precio comparar compara which what is more expensive cheaper or and between price of the plus cher chere moins qui est ou le lequel piu caro cara meno costa quale e tra il lo vale mejor paga se paga hoy espana en spain espagne spagna');
  /* Otra forma de preguntar lo mismo («a cómo va el trigo»). Solo se usa cuando la pregunta tal cual no tiene respuesta. */
  var REPH = [
    [/^(?:a )?como (?:va|esta|anda|se paga|se vende) (?:hoy )?(?:el |la |los |las )?(.+?)(?: hoy| ahora)?$/, 'precio'],
    [/^(?:que|cual es el) precio (?:tiene|tienen|lleva|de) (?:hoy )?(?:el |la |los |las )?(.+?)(?: hoy| ahora)?$/, 'precio'],
    [/^(?:a )?cuanto (?:pagan|se paga|estan pagando) (?:por )?(?:el |la |los |las )?(.+?)(?: hoy| ahora)?$/, 'precio'],
    [/^(?:a )?cuanto (?:costaba|valia|estaba|se pagaba) (?:el |la |los |las )?(.+? (?:en )?(?:19|20)\d\d)$/, 'precio'],
    [/^(?:es|esta) (?:muy )?(?:caro|cara|barato|barata) (?:ahora )?(?:el |la )?(.+?)(?: ahora| hoy)?$/, 'caro'],
    [/^(?:el |la )?(.+?) (?:es|esta) (?:muy )?(?:caro|cara|barato|barata)(?: ahora| hoy)?$/, 'caro'],
    [/^(?:debo|deberia|me conviene|es buen momento para|cuando) vender (?:ya |ahora )?(?:el |la |los |las |mi |mis )?(.+?)(?: ya| ahora)?$/, 'futuro'],
    [/^(?:vendo (?:ya |ahora )?)(?:el |la |los |las |mi |mis )?(.+?)(?: o espero| ya| ahora)?$/, 'futuro'],
    [/^(?:va a (?:subir|bajar)|subira|bajara) (?:el precio (?:del |de la |de los )?|el |la |los |las )?(.+?)(?: este ano| pronto)?$/, 'futuro'],
    [/^(?:should i sell) (?:my |the )?(.+?)(?: now)?$/, 'futuro'],
    [/^(?:will) (?:the )?(.+?) (?:price )?(?:go up|go down|rise|fall|drop)$/, 'futuro']
  ];
  function rephrase(q, lang, H, qlang) {
    qlang = qlang || lang;
    var n = H.norm(q).trim().replace(/\bdle\b/g, 'del'), kind = null, x = null, i, m;
    for (i = 0; i < REPH.length; i++) { m = n.match(REPH[i][0]); if (m) { x = m[1]; kind = REPH[i][1]; break; } }
    var en = qlang === 'en';
    var out = x === null ? n : kind === 'precio' ? (en ? x + ' price' : 'precio del ' + x) : (en ? x + ' price change' : 'ha subido el precio del ' + x);
    var note = null;
    if (kind === 'caro') note = LG(['No decimos si es caro o barato. Aquí va cómo ha cambiado, para compararlo.', 'We do not say whether it is dear or cheap. Here is how it has changed, to compare.', 'Nous ne disons pas si c’est cher. Voici son évolution, pour comparer.', 'Non diciamo se è caro. Ecco come è cambiato, per confrontare.'], lang);
    if (kind === 'futuro') note = LG(['No hacemos predicciones ni aconsejamos cuándo vender. Esto es lo que ha pasado en el último año.', 'We do not forecast prices or advise when to sell. This is what happened over the last year.', 'Nous ne faisons pas de prévisions et ne conseillons pas quand vendre. Voici l’évolution sur un an.', 'Non facciamo previsioni né consigliamo quando vendere. Ecco cosa è successo nell’ultimo anno.'], lang);
    // el vino se publica por país: sin país, España
    var w = out.match(/^precio (?:del |de )?vino( blanco| tinto)?(?: (hace un ano|en (?:19|20)\d\d))?(?: en (.+))?$/);
    if (w && qlang === 'es') {
      var pl = w[3] ? MORE().findPlace(' en ' + w[3] + ' ') : null;
      if (w[3] && !pl) return null;
      out = 'precio del vino en España';
      note = pl && !(pl.t === 'c' && pl.id === 'ES') ? LG(['No tenemos precio del vino por comunidad ni provincia: es la media de España.', 'We have no wine price by region or province: this is the Spanish average.', 'Nous n’avons pas de prix du vin par région ni province : c’est la moyenne de l’Espagne.', 'Non abbiamo il prezzo del vino per regione o provincia: è la media della Spagna.'], lang) : note;
    }
    return out === H.norm(q).trim() ? null : { q: out, note: note };
  }

  function parseMore(n, lang, H) {
    var M = MORE(), ws = words1(n), pl = M.findPlace(n), rest = pl ? pl.n : n, x, t, i, es;
    var foreign = / (francia|france|italia|italy|portugal|alemania|germany|polonia|reino unido|uk|eeuu|ee uu|estados unidos|usa|united states|canada|australia|europa|europe|ue|eu) /.test(rest);
    // dos cultivos: cuál está más caro
    if (!foreign && / (mas (caro|cara|barato|barata)|more expensive|cheaper|plus cher|moins cher|piu car[oa]|meno car[oa]) /.test(n)) {
      var two = [], left2 = rest;
      CMPW.forEach(function (c) { var re = new RegExp(' (' + c[1] + ') '); if (re.test(left2)) { two.push(c[0]); left2 = left2.replace(re, ' '); } });
      if (two.length === 2 && words1(left2).every(function (w) { return CMPX[w]; })) return { k: 'twocrops', a: two[0], b: two[1], pl: pl };
    }
    if (PRICEQ.test(n) && !foreign) {
      t = trim1(priceWords(rest));
      es = / (espana|spain|espagne|spagna) /.test(n);
      for (i = 0; i < MPRICE.length; i++) if (MPRICE[i][0].test(t)) {
        if (MPRICE[i][3] && !MPRICE[i][3].test(t) && !es && !pl) break;   // «precio de la cereza» ya tiene su respuesta semanal por países
        if (lang === 'en' && MPRICE[i][1][0] === 'es-perc-heno-de-alfalfa' && !es && !pl) break;   // en inglés, sin decir España, sigue el heno de Norteamérica
        return { k: 'mapaprice', i: i, pl: pl };
      }
    }
    if (/ (renta agraria|renta del campo|farm income|agricultural income|revenu agricole|reddito agricolo) /.test(n) && !foreign) {
      x = words1(rest.replace(/ (renta agraria|renta del campo|farm income|agricultural income|revenu agricole|reddito agricolo) /, ' '));
      if (x.every(function (w) { return /^(cuanto|cuanta|es|la|el|de|del|en|y|como|va|esta|the|of|in|what|is|le|il|in|dans|nel|ultimo|ultima|actual|hoy|espana|spain|espagne|spagna|sube|baja|ha|subido|bajado)$/.test(w); })) return { k: 'renta', pl: pl };
    }
    if (pl && / (pac|cap) /.test(n) && words1(rest).every(function (w) { return /^(pac|cap|ayudas?|subvenciones?|de|la|las|los|el|en|cuanto|cuanta|hay|dinero|fondos|aids?|payments?|in|the)$/.test(w); })) return { k: 'pacplace', pl: pl };
    if (!foreign && / (seguro|seguros)( agrari[oa]s?| agricolas?)? (para|de|del) (el |la |los |las )?(?!cosecha )[a-z]+/.test(n) && ws.length <= 6 && !/ (social|coche|casa|hogar|vida|medico|salud|viaje|moto|paro|desempleo|animales de compania|perro|gato) /.test(n)) return { k: 'seguroes' };
    if (!foreign && / (jamon|jamones) /.test(n) && / (exporta|exportan|exportacion|exportaciones|exportado) /.test(n)) return { k: 'ham' };
    if (/ (jornal|salario|sueldo|cuanto (cobra|gana)) /.test(n) && / (campo|agrario|agricola|pastor|pastores|jornalero|jornaleros|tractorista|vendimia|aceituna) /.test(n)) return { k: 'nodata', what: 'wage' };
    if (/ (poblacion|habitantes|paro) /.test(n) && !pl && H.town && words1(n).filter(function (w) { return !/^(cuanta|cuantos|que|hay|tiene|de|del|en|la|el|poblacion|habitantes|paro)$/.test(w); }).length) return { k: 'townpop', words: words1(n).filter(function (w) { return !/^(cuanta|cuantos|que|hay|tiene|de|en|la|el|poblacion|habitantes|paro)$/.test(w); }) };
    return null;
  }
  function mapaSeries(d, id) { return d.countries.ES.series.filter(function (s) { return s.id === id; })[0]; }
  function monthTxt(p, lang) { var a = String(p).split('-'); try { return new Date(Date.UTC(+a[0], +a[1] - 1, 15)).toLocaleDateString(lang, { month: 'long', year: 'numeric', timeZone: 'UTC' }); } catch (e) { return p; } }
  function yearAgo(s, per) { var y = (+per.slice(0, 4) - 1) + per.slice(4); return s.points.filter(function (p) { return p[0] === y; })[0]; }
  function pctTxt(a, b, H, lang) { var c = (a / b - 1) * 100; return (c > 0 ? '+' : '') + H.nf(c, lang, 1) + ' %'; }
  R.mapaprice = function (I, lang, H) {
    var m = MPRICE[I.i];
    return H.json('spain-stats.json').then(function (d) {
      if (!d) return null;
      var cards = m[1].map(function (id) {
        var s = mapaSeries(d, id); if (!s) return null;
        var paid = /^es-pag-/.test(id), fy = yearAgo(s, s.latestPeriod);
        var title = /aderezo/.test(id) ? LG(['Para aderezo (mesa)', 'Table olives', 'Olives de table', 'Olive da tavola'], lang) : /almazara/.test(id) ? LG(['De almazara (aceite)', 'For oil', 'Pour huile', 'Da olio'], lang) : /heno/.test(id) ? LG(['Heno de alfalfa', 'Alfalfa hay', 'Foin de luzerne', 'Fieno di erba medica'], lang) : /deshidratada/.test(id) ? LG(['Alfalfa deshidratada', 'Dehydrated alfalfa', 'Luzerne déshydratée', 'Erba medica disidratata'], lang) : LG(m[2], lang);
        var sub = paid ? LG(['Precio que paga el ganadero, sin IVA', 'Price paid by farmers, excl. VAT', 'Prix payé par l’éleveur, hors TVA', 'Prezzo pagato dall’allevatore, IVA esclusa'], lang) : LG(['Precio que cobra el agricultor o ganadero', 'Price received by farmers', 'Prix perçu par le producteur', 'Prezzo percepito dal produttore'], lang);
        var lines = [sub]; if (fy) lines.push(pctTxt(s.latest, fy[1], H, lang) + ' ' + LG(['en un año', 'over a year', 'sur un an', 'in un anno'], lang));
        return gcard({ sid: 'mapa_es', title: title, big: H.nf(s.latest, lang, 2), bigUnit: s.unit.replace(' (sin IVA)', ''), lines: lines, period: s.latestPeriod, dateTxt: monthTxt(s.latestPeriod, lang), source: 'MAPA', href: H.href('paises.html?c=ES'), raw: [{ k: id, v: s.latest }] });
      }).filter(Boolean);
      if (!cards.length) return null;
      var notes = [LG(['Media de España, mensual. No es la cotización de una lonja.', 'Monthly Spanish average, not a market quotation.', 'Moyenne mensuelle en Espagne, pas une cotation de marché.', 'Media mensile spagnola, non una quotazione di mercato.'], lang)];
      if (I.pl && !(I.pl.t === 'c' && I.pl.id === 'ES')) notes.unshift(LG(['No tenemos este precio de {p}: es la media de España.', 'We do not have this price for {p}: this is the Spanish average.', 'Pas de prix pour {p} : voici la moyenne de l’Espagne.', 'Non abbiamo questo prezzo per {p}: è la media della Spagna.'], lang).replace('{p}', plName(I.pl, lang)));
      return gans('mapaprice', LG(m[2], lang) + ' · ' + LG(['España', 'Spain', 'Espagne', 'Spagna'], lang), cards, notes, { href: H.href('paises.html?c=ES'), label: LG(['Ver los precios de España', 'See Spanish prices', 'Voir les prix en Espagne', 'Vedi i prezzi in Spagna'], lang) });
    });
  };
  R.twocrops = function (I, lang, H) {
    return H.json('spain-stats.json').then(function (d) {
      var a = d && mapaSeries(d, CMPP[I.a][0]), b = d && mapaSeries(d, CMPP[I.b][0]); if (!a || !b) return null;
      var bm = {}; b.points.forEach(function (p) { bm[p[0]] = p[1]; });
      var i = a.points.length - 1; while (i >= 0 && !bm[a.points[i][0]]) i--; if (i < 0) return null;
      var per = a.points[i][0], va = a.points[i][1], vb = bm[per], li = ({ es: 1, en: 2, fr: 3, it: 4 })[lang] || 1;
      var hi = va >= vb ? [I.a, va, I.b, vb] : [I.b, vb, I.a, va], cap = function (w) { return w.charAt(0).toUpperCase() + w.slice(1); };
      var cards = [[I.a, va, a], [I.b, vb, b]].map(function (c) { var fy = yearAgo(c[2], per); return gcard({ sid: 'mapa_es', title: cap(CMPP[c[0]][li]), big: H.nf(c[1], lang, 2), bigUnit: '€/100 kg', lines: fy ? [pctTxt(c[1], fy[1], H, lang) + ' ' + LG(['en un año', 'over a year', 'sur un an', 'in un anno'], lang)] : [], period: per, dateTxt: monthTxt(per, lang), source: 'MAPA', href: H.href('paises.html?c=ES'), raw: [{ k: c[2].id, v: c[1] }] }); });
      var note = va === vb ? LG(['Están igual.', 'They are level.', 'Ils sont au même prix.', 'Sono allo stesso prezzo.'], lang) : LG(['Más caro: {a}, un {p} % por encima de {b}. Precio percibido por el agricultor, media de España.', 'Dearer: {a}, {p}% above {b}. Price received by farmers, Spanish average.', 'Le plus cher : {a}, {p} % au-dessus de {b}. Prix perçu, moyenne d’Espagne.', 'Più caro: {a}, {p}% sopra {b}. Prezzo percepito, media della Spagna.'], lang).replace('{a}', CMPP[hi[0]][li]).replace('{b}', CMPP[hi[2]][li]).replace('{p}', H.nf((hi[1] / hi[3] - 1) * 100, lang, 1));
      var notes = [note]; if (I.pl) notes.push(LG(['No tenemos estos precios por comunidad ni provincia.', 'These prices are not available by region.', 'Pas de prix par région.', 'Prezzi non disponibili per regione.'], lang));
      return gans('twocrops', cap(CMPP[I.a][li]) + ' / ' + CMPP[I.b][li], cards, notes, { href: H.href('paises.html?c=ES'), label: LG(['Ver los precios de España', 'See Spanish prices', 'Voir les prix en Espagne', 'Vedi i prezzi in Spagna'], lang) });
    });
  };
  R.renta = function (I, lang, H) {
    return H.json('spain-income/cea.json').then(function (d) {
      if (!d) return null;
      var M = MORE(), link = { href: H.href('paises.html?c=ES'), label: LG(['Ver las cuentas del campo', 'See farm accounts', 'Voir les comptes agricoles', 'Vedi i conti agricoli'], lang) };
      var RE = /RENTA AGRARIA/, years = d.years, v, year, where = LG(['España', 'Spain', 'Espagne', 'Spagna'], lang), prev, prov = null, notes = [];
      if (I.pl) {
        var cc = I.pl.t === 'c' ? I.pl.id : M.PROV[I.pl.id][0], key = H.norm(M.CCAA[cc][0][0]);
        var ys = Object.keys(d.regional).sort(), y = ys[ys.length - 1], t = d.regional[y], col = -1;
        t.regions.forEach(function (r, i) { var x = H.norm(r); if (col < 0 && (x.indexOf(key) >= 0 || key.indexOf(x) >= 0 || (/balear/.test(x) && /balear/.test(key)))) col = i; });
        var it = t.items.filter(function (z) { return RE.test(z.label); })[0]; if (col < 0 || !it) return null;
        year = y; v = it.v[col]; where = M.CCAA[cc][0][{ es: 0, en: 1, fr: 2, it: 3 }[lang] || 0];
        var t0 = d.regional[String(+y - 1)], it0 = t0 && t0.items.filter(function (z) { return RE.test(z.label); })[0], c0 = t0 ? t0.regions.indexOf(t.regions[col]) : -1; prev = it0 && c0 >= 0 ? it0.v[c0] : null;
        prov = /\*/.test(it.label);
        if (I.pl.t === 'p') notes.push(LG(['No se publica por provincia: es la comunidad.', 'Not published by province: this is the region.', 'Pas publié par province : voici la région.', 'Non pubblicato per provincia: è la regione.'], lang));
      } else {
        var row = d.national.filter(function (z) { return RE.test(z.label); })[0]; if (!row) return null;
        var i = row.v.length - 1; year = String(years[i]); v = row.v[i]; prev = row.v[i - 1]; prov = /\*/.test(row.label);
      }
      var lines = [LG(['Valores corrientes', 'Current prices', 'Valeurs courantes', 'Valori correnti'], lang)];
      if (prev) lines.push(pctTxt(v, prev, H, lang) + ' ' + LG(['sobre', 'vs', 'par rapport à', 'rispetto al'], lang) + ' ' + (year - 1));
      notes.push(LG(['La última estimación del MAPA puede revisarse.', 'The latest MAPA estimate may be revised.', 'La dernière estimation du MAPA peut être révisée.', 'L’ultima stima del MAPA può essere rivista.'], lang));
      return gans('renta', LG(['Renta agraria', 'Farm income', 'Revenu agricole', 'Reddito agricolo'], lang) + ' · ' + where, [gcard({ sid: 'mapa_es', title: where, big: H.nf(v, lang, 0), bigUnit: LG(['millones €', 'million €', 'millions €', 'milioni €'], lang), lines: lines, period: String(year), dateTxt: String(year), source: 'MAPA', href: link.href, raw: [{ k: 'renta', v: v }] })], notes, link);
    });
  };
  R.pacplace = function (I, lang, H) {
    var D = DATA();
    return D.R.pac({ cc: 'ES' }, lang, H).then(function (a) {
      if (!a) return null;
      a.notes = [LG(['La PAC no se publica por comunidad ni provincia en Dehesa Index: esto es el total de España.', 'CAP figures are not broken down by region or province here: this is the total for Spain.', 'La PAC n’est pas détaillée par région ici : voici le total de l’Espagne.', 'La PAC qui non è suddivisa per regione: è il totale della Spagna.'], lang)].concat(a.notes || []);
      a.intent = { kind: 'data', data: 'pacplace', product: null, regions: [], states: [], countries: [], full: false };
      return a;
    });
  };
  R.seguroes = function (I, lang, H) {
    return H.json('enesa-contratacion.json').then(function (d) {
      if (!d) return null;
      var z = d.annual.filter(function (a) { return !a.provisional; }).pop(), link = { href: H.href('seguro.html'), label: LG(['Ver el seguro agrario', 'See farm insurance', 'Voir l’assurance agricole', 'Vedi l’assicurazione agricola'], lang) };
      return gans('seguroes', LG(['Seguro agrario · España', 'Farm insurance · Spain', 'Assurance agricole · Espagne', 'Assicurazione agricola · Spagna'], lang), [gcard({ sid: 'mapa_es', title: LG(['Pólizas contratadas', 'Policies taken out', 'Polices souscrites', 'Polizze sottoscritte'], lang), big: H.nf(z.polizas, lang, 0), bigUnit: '', lines: [LG(['Capital asegurado', 'Sum insured', 'Capital assuré', 'Capitale assicurato'], lang) + ': ' + H.nf(z.capital_meur, lang, 0) + ' M€'], period: String(z.year), dateTxt: String(z.year), source: 'ENESA (MAPA)', href: link.href, raw: [{ k: 'polizas', v: z.polizas }] })],
        [LG(['No publicamos primas ni condiciones por cultivo: consúltalo con Agroseguro o tu mediador. Esta serie es histórica y ENESA no la ha continuado.', 'We do not publish premiums or terms by crop: ask Agroseguro or your broker. This historical series has not been continued by ENESA.', 'Nous ne publions pas les primes par culture : voyez Agroseguro ou votre courtier. Cette série historique n’est plus actualisée.', 'Non pubblichiamo premi per coltura: chiedi ad Agroseguro o al tuo intermediario. Questa serie storica non è più aggiornata.'], lang)], link);
    });
  };
  R.ham = function (I, lang, H) {
    return H.json('eu-trade-products.json').then(function (d) {
      var r = d && d.reporters.ES && d.reporters.ES['0203']; if (!r) return null;
      var i = d.years.length - 1, v = r.exp.world[i], prev = r.exp.world[i - 1], year = d.years[i], link = { href: H.href('comercio-pais.html?c=ES'), label: LG(['Ver el comercio de España', 'See Spain’s trade', 'Voir le commerce de l’Espagne', 'Vedi il commercio della Spagna'], lang) };
      return gans('ham', LG(['Exportación de jamón · España', 'Ham exports · Spain', 'Exportations de jambon · Espagne', 'Esportazioni di prosciutto · Spagna'], lang), [gcard({ sid: 'eurostat_comext', title: LG(['Carne de porcino fresca y congelada (HS 0203)', 'Fresh and frozen pig meat (HS 0203)', 'Viande porcine fraîche et congelée (SH 0203)', 'Carne suina fresca e congelata (SA 0203)'], lang), big: H.nf(v, lang, 0), bigUnit: 'M€', lines: prev ? [pctTxt(v, prev, H, lang) + ' ' + LG(['sobre', 'vs', 'par rapport à', 'rispetto al'], lang) + ' ' + d.years[i - 1]] : [], period: year, dateTxt: year, source: 'Eurostat (Comext)', href: link.href, raw: [{ k: '0203', v: v }] })],
        [LG(['No publicamos el jamón por separado. Esta cifra es carne de cerdo sin curar y no incluye el jamón curado.', 'We do not publish ham separately. This figure is uncured pig meat and does not include cured ham.', 'Le jambon n’est pas publié à part. Ce chiffre est de la viande porcine non salée et n’inclut pas le jambon sec.', 'Il prosciutto non è pubblicato a parte. Questa cifra è carne suina non stagionata e non include il prosciutto crudo.'], lang)], link);
    });
  };
  R.nodata = function (I, lang, H) {
    return Promise.resolve(gans('nodata', LG(['Jornales y sueldos del campo', 'Farm wages', 'Salaires agricoles', 'Salari agricoli'], lang), [], [LG(['No publicamos jornales ni sueldos del campo. Los fija el convenio colectivo de cada provincia.', 'We do not publish farm wages. In Spain they are set by each province’s collective agreement.', 'Nous ne publions pas les salaires agricoles. En Espagne, ils sont fixés par la convention de chaque province.', 'Non pubblichiamo i salari agricoli. In Spagna li fissa il contratto collettivo di ogni provincia.'], lang)], null));
  };
  R.townpop = function (I, lang, H) {
    return H.json('es-towns.json').then(function (d) {
      var q = I.words.join(' '); if (!d || !d.towns.some(function (t) { return H.norm(t[1]) === q; })) return null;
      var name = d.towns.filter(function (t) { return H.norm(t[1]) === q; })[0][1];
      return gans('townpop', name, [], [LG(['No publicamos población ni paro por pueblo, solo por provincia y comunidad.', 'We do not publish population or unemployment by town, only by province and region.', 'Nous ne publions pas la population ni le chômage par commune, seulement par province et région.', 'Non pubblichiamo popolazione né disoccupazione per comune, solo per provincia e regione.'], lang)], null);
    });
  };

  function parse(q, lang, H) {
    if (!DATA()) return null;
    var n = ' ' + H.norm(q) + ' ';
    return parseMore(n, lang, H) || parseGap(n, H) || parseOut(n) || parseRatio(n, lang, H) || parseFert(n, H) || parseCal(n, lang, H) || parseCmp(n, H);
  }
  function answer(query, lang, H) {
    var I = parse(query, lang, H); if (!I || !R[I.k]) return null;
    return R[I.k](I, lang, H).catch(function () { return null; });
  }

  /* ---------- erratas: «presio de la zebada» ---------- */
  // Solo se usa cuando la pregunta escrita no tiene respuesta. Se corrige una palabra si hay UNA sola candidata clara,
  // y la respuesta dice siempre cómo se ha entendido.
  var VOCAB = ('precio precios cuanto cuantos cuantas cuesta cuestan vale valen toneladas tonelada comprar donde paises pais barato barata caro cara pagan leche cerdo cordero ternero ternera vacuno ' +
    'trigo cebada maiz girasol colza avena centeno arroz aceite oliva aceituna vino huevos pollo lechon mantequilla queso miel patata tomate cebolla naranja limon manzana pera fresa sandia melon ' +
    'urea nitrato abono fertilizante pienso gasoil gasoleo diesel tierra arrendamiento alquiler embalses embalse sequia lluvia temperatura tiempo prevision noticias focos gripe aviar peste porcina lengua azul ' +
    'produccion exporta importa exportaciones importaciones censo ganado vacas ovejas cabras cerdos explotaciones agricultores ecologica denominacion origen siembra cosecha recoleccion siembran cosechan ' +
    'europa espana iberico cebo lonja mercado subvenciones ayudas ' +
    'price prices wheat barley maize sunflower rapeseed milk beef lamb chicken butter cheese cheapest expensive fertiliser fertilizer weather forecast drought rainfall harvest sowing ' +
    'prix lait orge tournesol mais porc agneau engrais secheresse recolte semis cher ' +
    'prezzo prezzi latte frumento orzo girasole maiale agnello concime siccita raccolto semina caro').split(' ');
  function phon(w) {
    return w.replace(/h/g, '').replace(/v/g, 'b').replace(/z/g, 's').replace(/c(?=[ei])/g, 's').replace(/qu(?=[ei])/g, 'k').replace(/c(?![h])/g, 'k').replace(/g(?=[ei])/g, 'j').replace(/ll/g, 'y').replace(/(.)\1+/g, '$1');
  }
  function dist1(a, b) {   // una letra cambiada, de más, de menos o dos traspuestas
    if (a === b) return true;
    var la = a.length, lb = b.length, i = 0; if (Math.abs(la - lb) > 1) return false;
    while (i < la && i < lb && a.charAt(i) === b.charAt(i)) i++;
    if (la === lb) return a.slice(i + 1) === b.slice(i + 1) || (a.charAt(i) === b.charAt(i + 1) && a.charAt(i + 1) === b.charAt(i) && a.slice(i + 2) === b.slice(i + 2));
    return la > lb ? a.slice(i + 1) === b.slice(i) : a.slice(i) === b.slice(i + 1);
  }
  var SKIP = set('becas cuando como esta este estos estas sobre entre desde hasta para porque quien cual cuales ayer hoy manana semana what when where which will with from this that than then there quel quand comment pour avec quale quando come dove questo');
  function fix(query, H, extraWords) {
    var ws = words(H.norm(query)); if (!ws.length || ws.length > 14) return null;
    var vocab = {}, list = [], own = set(VOCAB.join(' '));
    VOCAB.concat(extraWords || []).forEach(function (w) { if (w && w.length >= 4 && !vocab[w]) { vocab[w] = 1; list.push(w); } });
    var changed = false, out = ws.map(function (w) {
      if (w.length < 4 || vocab[w] || FILL[w] || SKIP[w] || /\d/.test(w)) return w;
      if (vocab[w.replace(/(es|s)$/, '')]) return w;
      var p = phon(w), same = list.filter(function (v) { return phon(v) === p; });
      // una letra mal: solo contra la lista propia (con los nombres de productos saldrían cosas como «carbón» → «cartón»)
      if (!same.length && w.length >= 5) same = list.filter(function (v) { return own[v] && dist1(w, v); });
      if (!same.length && w.length >= 5) same = list.filter(function (v) { return own[v] && v.length >= 5 && dist1(p, phon(v)); });
      if (!same.length && w.length === 4) same = list.filter(function (v) { return own[v] && v.length === 5 && v.charAt(0) === w.charAt(0) && dist1(w, v); });
      // singular y plural de la misma palabra cuentan como una
      var uniq = same.filter(function (v) { return !same.some(function (u) { return u !== v && (v === u + 's' || v === u + 'es'); }); });
      if (uniq.length !== 1) return w;
      changed = true; return uniq[0];
    });
    return changed ? out.join(' ') : null;
  }
  function understood(q, lang) { return fmt(L(['Entendido como: «{q}».', 'Understood as: “{q}”.', 'Compris comme : « {q} ».', 'Interpretato come: «{q}».'], lang), { q: q }); }

  var API = { answer: answer, parse: parse, fix: fix, understood: understood, rephrase: rephrase };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.DehesaAnswersFarm = API;
})(typeof window !== 'undefined' ? window : globalThis);
