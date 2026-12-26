/* Producción, superficie, rendimiento, censo ganadero y carne de cada país de la UE (Eurostat), con los ficheros que
   ya usan las fichas de país. España y Alemania tienen sus propias fuentes y van antes. */
(function (root) {
  'use strict';
  var FILE = { BE: 'depth', FR: 'depth', IT: 'italy', PL: 'poland', DE: 'euw', ES: 'euw', NL: 'euw', DK: 'euw', SE: 'euw', CZ: 'eu2', EE: 'eu2', HU: 'eu2', LV: 'eu2',
    RO: 'eu3', SI: 'eu3', CY: 'eu3', LU: 'eu3', MT: 'eu3', BG: 'eu', EL: 'eu', FI: 'eu', HR: 'eu', IE: 'eu', LT: 'eu', SK: 'eu', AT: 'austria', PT: 'portugal' };
  var PATH = { depth: 'eurostat-depth-stats.json', italy: 'italy-eurostat-stats.json', poland: 'poland-eurostat-stats.json', euw: 'eurostat-euw-stats.json', eu2: 'eurostat-eu2-stats.json', eu3: 'eurostat-eu3-stats.json', eu: 'eurostat-eu-stats.json', portugal: 'portugal-eurostat-stats.json', austria: 'austria-stats.json' };
  var CC = { francia: 'FR', italia: 'IT', alemania: 'DE', polonia: 'PL', portugal: 'PT', 'paises bajos': 'NL', belgica: 'BE', irlanda: 'IE', austria: 'AT', dinamarca: 'DK', suecia: 'SE', finlandia: 'FI', grecia: 'EL', hungria: 'HU',
    rumania: 'RO', bulgaria: 'BG', chequia: 'CZ', eslovaquia: 'SK', eslovenia: 'SI', croacia: 'HR', lituania: 'LT', letonia: 'LV', estonia: 'EE', luxemburgo: 'LU', chipre: 'CY', malta: 'MT', espana: 'ES',
    'estados unidos': 'US', 'reino unido': 'UK', canada: 'CA', australia: 'AU', suiza: 'CH', argentina: 'AR', chile: 'CL', uruguay: 'UY', 'union europea': 'EU', ue: 'EU' };
  /* producto (como llega la pregunta) → cultivo de Eurostat */
  var CROP = { trigo: 'Common wheat and spelt', 'trigo duro': 'Durum wheat', cebada: 'Barley', maiz: 'Grain maize and corn-cob-mix', avena: 'Oats', centeno: 'Rye', cereales: 'Cereals for the production of grain (including seed)', arroz: 'Rice', sorgo: 'Sorghum', triticale: 'Triticale',
    colza: 'Rape and turnip rape seeds', girasol: 'Sunflower seed', soja: 'Soya', patata: 'Potatoes (including seed potatoes)', remolacha: 'Sugar beet (excluding seed)', aceituna: 'Olives', olivar: 'Olives', uva: 'Grapes for wines', vinedo: 'Grapes for wines',
    tomate: 'Tomatoes', manzana: 'Apples', naranja: 'Oranges', pera: 'Pears', melocoton: 'Peaches', nectarina: 'Nectarines', albaricoque: 'Apricots', cereza: 'Cherries', ciruela: 'Plums', fresa: 'Strawberries', higo: 'Figs', kiwi: 'Kiwis', aguacate: 'Avocados', nuez: 'Walnuts', avellana: 'Hazelnuts', almendra: 'Almonds', castana: 'Chestnuts',
    limon: 'Lemons and acid limes', mandarina: 'Small citrus fruits', lechuga: 'Lettuces', zanahoria: 'Carrots', cebolla: 'Onions', ajo: 'Garlic', pepino: 'Cucumbers', calabacin: 'Courgettes and marrows', berenjena: 'Eggplants', pimiento: 'Peppers (capsicum)', sandia: 'Watermelons', melon: 'Muskmelons', esparrago: 'Asparagus', coliflor: 'Cauliflower and broccoli', brocoli: 'Cauliflower and broccoli', algodon: 'Cotton seed', alfalfa: 'Lucerne', champinon: 'Cultivated mushrooms' };
  var NAME = { 'Common wheat and spelt': ['Trigo blando', 'Common wheat', 'Blé tendre', 'Grano tenero'], 'Durum wheat': ['Trigo duro', 'Durum wheat', 'Blé dur', 'Grano duro'], Barley: ['Cebada', 'Barley', 'Orge', 'Orzo'], 'Grain maize and corn-cob-mix': ['Maíz', 'Grain maize', 'Maïs grain', 'Mais'], Oats: ['Avena', 'Oats', 'Avoine', 'Avena'], Rye: ['Centeno', 'Rye', 'Seigle', 'Segale'],
    'Rape and turnip rape seeds': ['Colza', 'Rapeseed', 'Colza', 'Colza'], 'Sunflower seed': ['Girasol', 'Sunflower seed', 'Tournesol', 'Girasole'], Soya: ['Soja', 'Soybeans', 'Soja', 'Soia'], 'Potatoes (including seed potatoes)': ['Patata', 'Potatoes', 'Pommes de terre', 'Patate'], 'Sugar beet (excluding seed)': ['Remolacha azucarera', 'Sugar beet', 'Betterave sucrière', 'Barbabietola da zucchero'], Olives: ['Aceituna', 'Olives', 'Olives', 'Olive'], 'Grapes for wines': ['Uva de vinificación', 'Wine grapes', 'Raisins de cuve', 'Uva da vino'], Tomatoes: ['Tomate', 'Tomatoes', 'Tomates', 'Pomodori'], Apples: ['Manzana', 'Apples', 'Pommes', 'Mele'] };
  var ANIMAL = { vacas: ['Live bovine animals', ['Ganado vacuno', 'Cattle', 'Bovins', 'Bovini']], cerdos: ['Live swine, domestic species', ['Porcino', 'Pigs', 'Porcins', 'Suini']], ovejas: ['Live sheep', ['Ovino', 'Sheep', 'Ovins', 'Ovini']], cabras: ['Live goats', ['Caprino', 'Goats', 'Caprins', 'Caprini']] };
  var MEAT = { vacuno: ['Bovine meat', ['Carne de vacuno', 'Beef', 'Viande bovine', 'Carne bovina']], ternera: ['Bovine meat', ['Carne de vacuno', 'Beef', 'Viande bovine', 'Carne bovina']], cerdo: ['Pigmeat', ['Carne de porcino', 'Pig meat', 'Viande porcine', 'Carne suina']], cordero: ['Meat of sheep and goats', ['Carne de ovino y caprino', 'Sheep and goat meat', 'Viande ovine et caprine', 'Carne ovina e caprina']], pollo: ['Poultry meat', ['Carne de ave', 'Poultry meat', 'Viande de volaille', 'Carne di pollame']] };
  /* cultivos con dato de todos los países de la UE en un solo fichero (cereales y oleaginosas) */
  var RANK = { trigo: ['Soft wheat', ['trigo blando', 'soft wheat', 'blé tendre', 'grano tenero']], 'trigo duro': ['Durum wheat', ['trigo duro', 'durum wheat', 'blé dur', 'grano duro']], cebada: ['Barley', ['cebada', 'barley', 'orge', 'orzo']], maiz: ['Maize', ['maíz', 'maize', 'maïs', 'mais']], avena: ['Oat', ['avena', 'oats', 'avoine', 'avena']], centeno: ['Rye', ['centeno', 'rye', 'seigle', 'segale']], sorgo: ['Sorghum', ['sorgo', 'sorghum', 'sorgho', 'sorgo']], triticale: ['Triticale', ['triticale', 'triticale', 'triticale', 'triticale']],
    colza: ['Rapeseed', ['colza', 'rapeseed', 'colza', 'colza']], soja: ['Soybean', ['soja', 'soybeans', 'soja', 'soia']], girasol: ['Sunflower seed', ['girasol', 'sunflower seed', 'tournesol', 'girasole']] };
  var IX = { es: 0, en: 1, fr: 2, it: 3 };
  function L4(a, lang) { return a[IX[lang] || 0]; }

  function parse(cq, H) {
    var n = H.norm(cq), m, cc, what;
    if ((m = n.match(/^(produccion|superficie|rendimiento) de (?:carne de )?(.+?) en (.+)$/))) {
      cc = CC[m[3]]; what = m[2]; if (!cc) return null;
      if (m[1] === 'produccion' && (MEAT[what] || / de carne de /.test(n))) return MEAT[what] ? { k: 'meat', cc: cc, what: what } : null;
      return CROP[what] ? { k: m[1] === 'produccion' ? 'harvested production' : m[1] === 'superficie' ? 'cultivated area' : 'yield', cc: cc, what: CROP[what] } : null;
    }
    if ((m = n.match(/^donde se produce mas (.+?) en la (?:union europea|ue)$/))) return RANK[m[1]] ? { k: 'rank', cc: 'EU', what: RANK[m[1]] } : null;
    if ((m = n.match(/^(?:cual es |cuanto es |que |cuanta |hay )?(?:el |la )?(pib por habitante|pib per capita|pib|paro|desempleo|poblacion|peso del campo|peso de la agricultura|inflacion|deuda publica|deuda|sequia) (?:tiene |hay )?(?:de |en |del )(.+)$/))) {
      cc = CC[m[2]]; if (!cc) return null;
      what = { 'pib por habitante': 'gdppc', 'pib per capita': 'gdppc', pib: 'gdp', paro: 'unemp', desempleo: 'unemp', poblacion: 'pop', 'peso del campo': 'agri', 'peso de la agricultura': 'agri', inflacion: 'infl', 'deuda publica': 'debt', deuda: 'debt', sequia: 'drought' }[m[1]];
      return what === 'drought' ? { k: 'drought', cc: cc } : { k: 'macro', cc: cc, what: what };
    }
    if ((m = n.match(/^cuant[oa]s (vacas|cerdos|ovejas|cabras) hay en (.+)$/))) { cc = CC[m[2]]; return cc ? { k: 'herd', cc: cc, what: m[1] } : null; }
    return null;
  }

  function iso(cc) { return cc === 'EL' ? 'GR' : cc === 'UK' ? 'GB' : cc; }
  function cname(cc, lang) { if (cc === 'EU') return L4(['Unión Europea', 'European Union', 'Union européenne', 'Unione europea'], lang); try { var r = new Intl.DisplayNames([lang], { type: 'region' }).of(iso(cc)); return r || cc; } catch (e) { return cc; } }
  function monthName(p, lang) { var s = String(p).split('-'); try { return new Date(Date.UTC(+s[0], +s[1] - 1, 1)).toLocaleDateString(lang, { month: 'long', year: 'numeric', timeZone: 'UTC' }); } catch (e) { return p; } }
  function series(H, path, cc, test) {
    return H.json(path).then(function (d) {
      var c = d && d.countries && d.countries[cc]; if (!c) return [];
      return c.series.filter(function (e) { return test(e.label); });
    });
  }
  function reply(I, lang, H, heading, cards, note) {
    var link = I.cc === 'EU' ? null : { href: H.href('paises.html?c=' + iso(I.cc)), label: L4(['Ver la ficha del país', 'See the country page', 'Voir la fiche du pays', 'Vedi la scheda del paese'], lang) };
    return { kind: 'more', heading: heading, cards: cards, notes: note ? [note] : [], link: link, intent: { kind: 'data', data: 'eunat', product: null, regions: [], states: [], countries: [], full: false } };
  }
  function card(H, lang, title, v, unit, period, dec, id) {
    return { kv: true, lines: [], sid: 'eurostat', title: title, big: H.nf(v, lang, dec), bigUnit: unit, period: period, dateTxt: /-/.test(period) ? monthName(period, lang) : period, source: 'Eurostat', href: H.href('paises.html'), raw: [{ k: id, v: v }] };
  }
  function pctLine(H, lang, a, b, label) { var p = (a / b - 1) * 100; return (p >= 0 ? '+' : '−') + H.nf(Math.abs(p), lang, 1) + ' % ' + label; }

  var METRIC = { 'harvested production': ['Producción', 'Production', 'Production', 'Produzione'], 'cultivated area': ['Superficie', 'Area', 'Surface', 'Superficie'], yield: ['Rendimiento', 'Yield', 'Rendement', 'Resa'] };

  function rank(I, lang, H) {
    return H.json('eu-production-stats.json').then(function (d) {
      if (!d || !d.countries) return null;
      var tail = ': ' + I.what[0] + ' production (', list = [];
      Object.keys(d.countries).forEach(function (cc) {
        if (cc === 'EU') return;
        d.countries[cc].series.forEach(function (e) { if (e.label.indexOf(tail) >= 0 && e.latest !== null) list.push({ cc: cc, v: e.latest, p: String(e.latestPeriod), id: e.id }); });
      });
      if (!list.length) return null;
      // todos de la misma campaña: no se mezclan años
      var year = list.map(function (x) { return x.p; }).sort().pop();
      list = list.filter(function (x) { return x.p === year; }).sort(function (a, b) { return b.v - a.v; });
      var MED = ['🥇', '🥈', '🥉'], top = list.slice(0, 8), name = L4(I.what[1], lang), head = L4(['Mayores productores de la UE', 'Largest EU producers', 'Principaux producteurs de l’UE', 'Maggiori produttori dell’UE'], lang) + ' · ' + name.charAt(0).toUpperCase() + name.slice(1);
      var c = card(H, lang, name.charAt(0).toUpperCase() + name.slice(1) + ' · ' + cname(top[0].cc, lang), top[0].v * 1000, 't', year, 0, top[0].id);
      c.lines = top.map(function (x, i) { return (MED[i] || (i + 1) + '.') + ' ' + cname(x.cc, lang) + ': ' + H.nf(x.v * 1000, lang, 0) + ' t'; });
      return reply(I, lang, H, head, [c], L4(['Cosecha ' + year + ', Comisión Europea (Agri-food Data Portal).', year + ' harvest, European Commission (Agri-food Data Portal).', 'Récolte ' + year + ', Commission européenne (Agri-food Data Portal).', 'Raccolto ' + year + ', Commissione europea (Agri-food Data Portal).'], lang));
    }).catch(function () { return null; });
  }

  var MACRO = { gdp: ['PIB', 'GDP', 'PIB', 'PIL'], gdppc: ['PIB por habitante', 'GDP per capita', 'PIB par habitant', 'PIL pro capite'], pop: ['Población', 'Population', 'Population', 'Popolazione'], unemp: ['Paro', 'Unemployment', 'Chômage', 'Disoccupazione'],
    agri: ['Peso del campo en la economía', 'Share of agriculture in the economy', 'Poids de l’agriculture dans l’économie', 'Peso dell’agricoltura nell’economia'], infl: ['Inflación general', 'Headline inflation', 'Inflation générale', 'Inflazione generale'], debt: ['Deuda pública', 'Government debt', 'Dette publique', 'Debito pubblico'] };
  var SRC = { eurostat: 'Eurostat', bls: 'BLS', statcan: 'Statistics Canada', ons: 'ONS', indec: 'INDEC', world_bank_wdi: 'World Bank', 'wb-central': 'World Bank' };
  function macro(I, lang, H) {
    return H.json('country-macro.json').then(function (d) {
      var c = d && d.countries && d.countries[I.cc], x = c && c[I.what]; if (!x || x.v === null || x.v === undefined) return null;
      var name = L4(MACRO[I.what], lang), period = x.m || String(x.y), big = x.v, unit = '%', dec = 1;
      if (I.what === 'gdp') { big = x.v / 1e9; unit = L4(['miles de millones de USD', 'billion USD', 'milliards de USD', 'miliardi di USD'], lang); dec = 0; }
      else if (I.what === 'gdppc') { unit = 'USD'; dec = 0; } else if (I.what === 'pop') { unit = L4(['habitantes', 'inhabitants', 'habitants', 'abitanti'], lang); dec = 0; }
      var sid = x.src === 'wb-central' || !x.src ? 'world_bank_wdi' : x.src;
      var k = card(H, lang, name, big, unit, period, dec, I.cc + '-' + I.what); k.sid = sid; k.source = SRC[x.src] || 'World Bank';
      if (I.what === 'agri') k.lines.push(L4(['Valor añadido de agricultura, silvicultura y pesca, % del PIB', 'Value added of agriculture, forestry and fishing, % of GDP', 'Valeur ajoutée de l’agriculture, sylviculture et pêche, % du PIB', 'Valore aggiunto di agricoltura, silvicoltura e pesca, % del PIL'], lang));
      if (I.what === 'infl') k.lines.push(L4(['Variación en un año de los precios al consumo (todos, no solo alimentos)', 'Year-on-year change in consumer prices (all items, not only food)', 'Variation sur un an des prix à la consommation (tous, pas seulement l’alimentation)', 'Variazione annua dei prezzi al consumo (tutti, non solo alimentari)'], lang));
      if (I.what === 'debt') k.lines.push(L4(['% del PIB', '% of GDP', '% du PIB', '% del PIL'], lang));
      return reply(I, lang, H, name + ' · ' + cname(I.cc, lang), [k]);
    }).catch(function () { return null; });
  }
  function drought(I, lang, H) {
    return H.json('eu-drought.json').then(function (d) {
      var c = d && d.countries && d.countries[I.cc === 'EU' ? 'EU27' : iso(I.cc)]; if (!c || !c.v || !c.v.length) return null;
      var i = c.v.length - 1, now = c.v[i], sum = function (r) { return r[0] + r[1] + r[2]; }, when = d.periods[i];
      var k = card(H, lang, L4(['Superficie en sequía', 'Area in drought', 'Surface en sécheresse', 'Superficie in siccità'], lang), sum(now), '%', when, 1, I.cc + '-cdi');
      k.sid = 'edo_cdi'; k.source = 'European Drought Observatory (Copernicus)'; k.dateTxt = L4(['década del ', 'ten days from ', 'décade du ', 'decade dal '], lang) + dayName(when, lang);
      k.lines.push(L4(['Vigilancia', 'Watch', 'Vigilance', 'Vigilanza'], lang) + ': ' + H.nf(now[0], lang, 1) + ' % · ' + L4(['aviso', 'warning', 'avertissement', 'avviso'], lang) + ': ' + H.nf(now[1], lang, 1) + ' % · ' + L4(['alerta', 'alert', 'alerte', 'allerta'], lang) + ': ' + H.nf(now[2], lang, 1) + ' %');
      var back = d.periods.indexOf((+when.slice(0, 4) - 1) + when.slice(4));
      if (back >= 0) k.lines.push(L4(['Hace un año: ', 'A year earlier: ', 'Un an plus tôt : ', 'Un anno prima: '], lang) + H.nf(sum(c.v[back]), lang, 1) + ' %');
      var head = L4(['Sequía', 'Drought', 'Sécheresse', 'Siccità'], lang) + ' · ' + cname(I.cc, lang);
      var out = reply(I, lang, H, head, [k], L4(['Porcentaje de toda la superficie del país, no solo de la tierra cultivada.', 'Share of the country’s whole area, not only farmland.', 'Part de toute la surface du pays, pas seulement des terres cultivées.', 'Quota di tutta la superficie del paese, non solo dei terreni coltivati.'], lang));
      out.link = { href: H.href('clima.html'), label: L4(['Ver el mapa de sequía', 'See the drought map', 'Voir la carte de la sécheresse', 'Vedi la mappa della siccità'], lang) };
      return out;
    }).catch(function () { return null; });
  }
  function dayName(p, lang) { var s = String(p).split('-'); try { return new Date(Date.UTC(+s[0], +s[1] - 1, +s[2])).toLocaleDateString(lang, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }); } catch (e) { return p; } }

  function answer(cq, lang, H) {
    var I = parse(cq, H); if (!I) return null;
    if (I.k === 'rank') return rank(I, lang, H);
    if (I.k === 'macro') return macro(I, lang, H);
    if (I.k === 'drought') return drought(I, lang, H);
    var where = cname(I.cc, lang), vs = L4(['sobre', 'vs', 'par rapport à', 'rispetto al'], lang), file = FILE[I.cc];
    if (I.k === 'meat') {
      var mt = MEAT[I.what];
      return series(H, 'eurostat-more-stats.json', I.cc, function (l) { return l.indexOf('Meat, monthly: ' + mt[0] + ' (') === 0; }).then(function (s) {
        var e = s[0]; if (!e || !e.points.length) return null;
        var last = e.points[e.points.length - 1], name = L4(mt[1], lang);
        var prev = e.points.filter(function (p) { return p[0] === (+last[0].slice(0, 4) - 1) + last[0].slice(4); })[0];
        var c = card(H, lang, name + ' · ' + L4(['un mes', 'one month', 'un mois', 'un mese'], lang), last[1] * 1000, 't', last[0], 0, e.id);
        if (prev) c.lines.push(pctLine(H, lang, last[1], prev[1], vs + ' ' + monthName(prev[0], lang)));
        return reply(I, lang, H, name + ' · ' + where, [c], L4(['Peso en canal de los mataderos, por mes.', 'Carcass weight from slaughterhouses, monthly.', 'Poids carcasse des abattoirs, par mois.', 'Peso carcassa dei macelli, mensile.'], lang));
      }).catch(function () { return null; });
    }
    if (!file) return null;
    if (I.k === 'herd') {
      var an = ANIMAL[I.what];
      return series(H, PATH[file], I.cc, function (l) { return l.indexOf(an[0] + ' (') === 0 && !/EUR/.test(l); }).then(function (s) {
        if (!s.length) return null;
        s.sort(function (a, b) { return String(b.latestPeriod).localeCompare(String(a.latestPeriod)) || (/Dec/.test(a.label) ? -1 : 1); });
        var e = s[0], name = L4(an[1], lang), c = card(H, lang, name, e.latest, L4(['cabezas', 'head', 'têtes', 'capi'], lang), String(e.latestPeriod), 0, e.id);
        c.lines.push(/Dec/.test(e.label) ? L4(['Censo de noviembre y diciembre', 'November–December survey', 'Enquête de novembre-décembre', 'Rilevazione di novembre-dicembre'], lang) : L4(['Censo de mayo y junio', 'May–June survey', 'Enquête de mai-juin', 'Rilevazione di maggio-giugno'], lang));
        return reply(I, lang, H, name + ' · ' + where, [c]);
      }).catch(function () { return null; });
    }
    var start = I.what + ': ' + I.k;
    return series(H, PATH[file], I.cc, function (l) { return l.indexOf(start) === 0; }).then(function (s) {
      var e = s[0]; if (!e || e.latest === null || e.latest === undefined) return null;
      var name = NAME[I.what] ? L4(NAME[I.what], lang) : I.what.replace(/ \(.*\)$/, ''), metric = L4(METRIC[I.k], lang);
      var unit = e.unit === 't' && I.k === 'yield' ? 't/ha' : e.unit, c = card(H, lang, metric + ' · ' + name, e.latest, unit, String(e.latestPeriod), I.k === 'yield' ? 2 : 0, e.id);
      var pts = e.points || [], prev = pts.length > 1 ? pts[pts.length - 2] : null;
      if (prev && prev[1]) c.lines.push(pctLine(H, lang, e.latest, prev[1], vs + ' ' + prev[0]));
      return reply(I, lang, H, metric + ' · ' + name + ' · ' + where, [c]);
    }).catch(function () { return null; });
  }

  var API = { answer: answer, parse: parse, CROP: CROP, CC: CC };
  root.DehesaAnswersEu = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : this);
