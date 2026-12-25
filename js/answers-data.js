/* Dehesa Index — respuestas directas, cuarta parte (24-dic-2026). ES5; navegador (window.DehesaAnswersData) y Node (module.exports).
   Comparar lugares, ver la evolución, pesca, miel, embalses, estado de los cultivos, ecológico, explotaciones y edad, denominaciones,
   comercio total y balanza, PAC, calculadora y resúmenes de lugar.
   Reglas: solo se responde cuando se entiende la pregunta ENTERA (no sobra ninguna palabra); solo cifras publicadas (o una cuenta
   marcada como propia); un país o una región nunca toman el dato de otro. Va antes que las partes 2 y 3. */
(function (root) {
  'use strict';
  var LI = { es: 0, en: 1, fr: 2, it: 3 };
  function L(a, lang) { return a[LI[lang] || 0]; }
  function set(s) { var o = {}; s.split(' ').forEach(function (w) { if (w) o[w] = 1; }); return o; }
  function M() { return root.DehesaAnswersMore || (typeof require === 'function' && typeof module !== 'undefined' ? require('./answers-more.js') : null); }
  function fmt(s, o) { return s.replace(/\{(\w+)\}/g, function (m, k) { return o[k] !== undefined ? o[k] : m; }); }
  function words(n) { return n.trim() ? n.trim().split(' ') : []; }
  function has(ws, s) { return ws.some(function (w) { return s[w]; }); }
  function left(ws, sets) { return ws.filter(function (w) { return w && !FILL[w] && !sets.some(function (s) { return s[w]; }); }); }

  var FILL = set('de del la el los las en y e a al un una unos unas que se por para con es son hay ha han tiene tienen esta estan como cual cuales cuanto cuanta cuantos cuantas donde quien mas hoy ahora actual actualmente dime dame ver muestra ' +
    'the of in on a an is are there how much many what which does do has have show me tell at for to and from ' +
    'le les des du au aux dans et est sont combien quel quelle quels quelles il y a t on en sur montre ' +
    'l d qu s sur sobre dell dall nell sull del della delle dello dei degli al alla allo ai agli dal dalla dalle dallo dai dagli nelle negli su sul sulla si ci ne ' +
    'il lo gli i nel nella in di da quanto quanti quanta quante quale quali c e sono mostra dimmi');

  /* ---------- países ---------- */
  var CCS = 'ES FR DE IT PT BE NL AT PL RO BG CZ DK EE EL FI HR HU IE LT LV SE SI SK CY LU MT UK US CA AU AR CL UY'.split(' ');
  var EXTRA = { US: ['eeuu', 'ee uu', 'usa', 'us', 'estados unidos', 'united states', 'etats unis', 'stati uniti'], UK: ['reino unido', 'united kingdom', 'uk', 'royaume uni', 'regno unito', 'inglaterra'], NL: ['holanda', 'holland', 'hollande', 'olanda'], EL: ['grecia', 'greece', 'grece'], EU: ['ue', 'union europea', 'european union', 'union europeenne', 'unione europea', 'eu', 'europa', 'europe'], CZ: ['republica checa', 'chequia', 'czech republic'] };
  var CT = null;
  function ctable(H) {
    if (CT) return CT;
    var o = {};
    ['es', 'en', 'fr', 'it'].forEach(function (l) { var dn; try { dn = new Intl.DisplayNames([l], { type: 'region' }); } catch (e) { return; } CCS.forEach(function (c) { var x; try { x = dn.of(c === 'UK' ? 'GB' : c === 'EL' ? 'GR' : c); } catch (e2) { x = null; } if (x) o[H.norm(x)] = c; }); });
    Object.keys(EXTRA).forEach(function (c) { EXTRA[c].forEach(function (a) { o[a] = c; }); });
    CT = { map: o, keys: Object.keys(o).sort(function (a, b) { return b.length - a.length; }) }; return CT;
  }
  function countries(n, H) {
    var T = ctable(H), out = [];
    T.keys.forEach(function (k) { var i = n.indexOf(' ' + k + ' '); while (i >= 0) { out.push([i, T.map[k]]); n = n.slice(0, i + 1) + new Array(k.length + 1).join('_') + n.slice(i + k.length + 1); i = n.indexOf(' ' + k + ' '); } });
    out.sort(function (a, b) { return a[0] - b[0]; });
    return { list: out.map(function (x) { return x[1]; }), n: n.replace(/_+/g, ' ').replace(/ +/g, ' ') };
  }
  function cname(c, lang) {
    if (c === 'EU') return L(['Unión Europea', 'European Union', 'Union européenne', 'Unione europea'], lang);
    try { var k = c === 'UK' ? 'GB' : c === 'EL' ? 'GR' : c, r = new Intl.DisplayNames([lang], { type: 'region' }).of(k); return r && r !== k ? r : c; } catch (e) { return c; }
  }
  function places(n) { var out = [], p; while (M() && (p = M().findPlace(n)) && out.length < 4) { out.push(p); n = p.n; } return { list: out, n: n }; }
  function pname(pl, lang) { return pl.t === 'c' ? L(M().CCAA[pl.id][0], lang) : M().PROV[pl.id][1]; }
  function provs(pl) { return !pl ? ['ES'] : pl.t === 'c' ? Object.keys(M().PROV).filter(function (p) { return M().PROV[p][0] === pl.id; }) : [pl.id]; }

  /* ---------- fechas y formato ---------- */
  var MON = { JAN: 1, FEB: 2, MAR: 3, APR: 4, MAY: 5, JUN: 6, JUL: 7, AUG: 8, SEP: 9, OCT: 10, NOV: 11, DEC: 12 };
  function htime(h) { var p = String(h.period), mo, d = 1, m; if (MON[p]) mo = MON[p]; else if ((m = /^(\d{1,2})-(\d{1,2})$/.exec(p))) { mo = +m[1]; d = +m[2]; } else if (/^\d{1,2}$/.test(p)) mo = +p; else return null; return Date.UTC(h.year, mo - 1, d); }
  function iso(t) { return new Date(t).toISOString().slice(0, 10); }
  function dt(s, lang) {
    var p = String(s || '').split('-'); if (p.length < 2) return String(s || '');
    try { return new Date(Date.UTC(+p[0], +p[1] - 1, +(p[2] || 1))).toLocaleDateString(lang, p[2] ? { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' } : { month: 'long', year: 'numeric', timeZone: 'UTC' }); } catch (e) { return s; }
  }
  function sg(H, v, lang, d) { return (v > 0.0001 ? '+' : v < -0.0001 ? '−' : '') + H.nf(Math.abs(v), lang, d); }
  function num(H, v, lang) { var a = Math.abs(v); return H.nf(v, lang, a >= 1000 ? 0 : a >= 100 ? 1 : 2); }
  function card(o) { o.kv = true; o.lines = o.lines || []; return o; }
  function ans(k, heading, cards, notes, link) { return { kind: 'more', heading: heading, cards: cards, notes: notes || [], link: link || null, intent: { kind: 'data', data: k, product: null, regions: [], states: [], countries: [], full: false } }; }
  var MED = ['🥇', '🥈', '🥉'];
  function ranked(rows) { return rows.map(function (r, i) { return (MED[i] || (i + 1) + '.') + ' ' + r.name + ': ' + r.txt; }); }
  var TX = {
    src: { eurostat: 'Eurostat', mapa: 'MAPA', miteco: 'MITECO', nass: 'USDA NASS' },
    open: ['Ver la página', 'Open the page', 'Voir la page', 'Apri la pagina'],
    year: ['hace un año', 'a year ago', 'il y a un an', 'un anno fa'],
    spain: ['España', 'Spain', 'Espagne', 'Spagna']
  };
  function series(d, cc, id) { var c = d && d.countries && d.countries[cc]; return c ? c.series.filter(function (s) { return s.id === id; })[0] || null : null; }
  function low(cc) { return (cc === 'UK' ? 'uk' : cc.toLowerCase()); }

  /* ---------- palabras de cada tema ---------- */
  var RETAIL = set('pan bread pain pane cerveza beer biere birra');
  var PRICEW = set('precio precios price prices prix prezzo prezzi cuesta cuestan vale valen cost costs coute coutent costa costano');
  var FISH = set('pesca pescado pescan pesquera pesqueras capturas captura fishing fish catch catches peche poisson captures pesce pescato catture pescato');
  var FISHX = set('pescar capturado desembarcos desembarco landings debarquements sbarchi toneladas produccion production produzione acuicultura aquaculture acquacoltura sector total');
  var HONEY = set('miel honey miele');
  var HONEYX = set('produccion producen produce producida production produit produzione colmenas colmena hives ruches alveari kilo kg apicultura granel envasada multifloral');
  var DAM = set('embalse embalses pantano pantanos reservoir reservoirs barrage barrages invaso invasi embalsada embalsado');
  var DAMX = set('agua water eau acqua nivel level niveau livello estado quedan queda llenos lleno cuenca rio basin bassin bacino capacidad reserva hidrica reservas tal van');
  var COND = set('estado condicion condiciones condition conditions etat stato condizioni condizione');
  var CONDX = set('cultivo cultivos cosecha crop crops culture cultures coltura colture como va buenas buen');
  var CROPEN = [['corn', 'maiz corn mais'], ['soybeans', 'soja soybeans soybean soy'], ['wheat_winter', 'trigo wheat ble grano frumento'], ['cotton', 'algodon cotton coton cotone'], ['rice', 'arroz rice riz riso'], ['sorghum', 'sorgo sorghum sorgho'], ['barley', 'cebada barley orge orzo'], ['oats', 'avena oats avoine'], ['pasture', 'pastos pasture paturages pascoli'], ['peanuts', 'cacahuete peanuts arachide arachidi'], ['sunflower', 'girasol sunflower tournesol girasole'], ['sugarbeets', 'remolacha sugarbeets betterave barbabietola']];
  var ORG = set('ecologico ecologica ecologicos ecologicas organico organica organic biologique biologiques bio biologico biologica');
  var ORGX = set('produccion superficie hectareas agricultura agriculture agricoltura farmland area land farming production surface produzione cultivo cultivada');
  var FARMS = set('explotaciones explotacion granjas farms holdings exploitations aziende fincas');
  var FARMX = set('agrarias agricolas agricultural agricoles agricole numero number nombre quante quantas existen quedan censo');
  var AGE = set('edad age eta joven jovenes young jeunes giovani envejecimiento mayores viejos old');
  var AGEX = set('agricultores agricultor ganaderos farmers farmer agriculteurs agricoltori jefes gestores managers media titulares campo relevo generacional');
  var GIW = set('denominacion denominaciones origen dop igp pdo pgi appellation appellations appellazione denominazioni denominazione indicaciones geograficas geographical indications');
  var GICAT = [['cheese', 'queso quesos cheese cheeses fromage fromages formaggio formaggi', ['Quesos', 'Cheeses', 'Fromages', 'Formaggi']], ['wine', 'vino vinos wine wines vin vins vini', ['Vinos', 'Wines', 'Vins', 'Vini']], ['spirit', 'licores bebidas espirituosas spirits spiritueux distillati', ['Bebidas espirituosas', 'Spirit drinks', 'Boissons spiritueuses', 'Bevande spiritose']], ['food', 'alimentos alimentarias food foods produits prodotti', ['Alimentos', 'Foods', 'Produits alimentaires', 'Alimenti']]];
  var GIX = set('protegida protegidas protected origin origine number numero lista list');
  var BAL = set('balanza saldo balance deficit superavit surplus bilancia solde');
  var EXPW = set('exporte importe exporta exportan exportaciones exportacion exports export exportations esportazioni esporta');
  var IMPW = set('importa importan importaciones importacion imports import importations importazioni');
  var TOTX = set('total totales en comercio comercial agroalimentario agroalimentaria agroalimentarias agri food agroalimentaire agroalimentare trade commerciale productos products alimentos agrario agraria');
  var PACW = set('pac cap');
  var PACX = set('cobra cobran recibe reciben dinero fondos money receive receives get gets touche recoit riceve prende ayudas ayuda subvenciones subsidies aides aiuti asignacion allocation allocation presupuesto budget');
  var EVO = / (subiendo|bajando|rising|falling|salendo|scendendo|evolucion|evolucionado|evolution|evolue|evoluzione|historico|historial|history|historique|storico|grafico|grafica|chart|graph|graphique|ha subido|ha bajado|han subido|han bajado|subido|bajado|risen|fallen|gone up|gone down|augmente|baisse|salito|sceso|aumentato|diminuito|desde|since|depuis|dal|tendencia|trend|tendance|andamento) /;
  var EVOW = set('subiendo bajando rising falling salendo scendendo evolucion evolucionado evolution evolue evoluzione historico historial history historique storico grafico grafica chart graph graphique subido bajado risen fallen gone up down augmente baisse salito sceso aumentato diminuito desde since depuis dal tendencia trend tendance andamento cambiado changed ' +
    'precio precios price prices prix prezzo prezzi este ano anos year years annee annees anno anni ultimo ultimos last past derniers ultimi was did has been ces ans en in el los');
  var CMPW = set('compara comparar compare comparison comparaison confronta confronto vs versus contra frente entre between y e o or ou and et mas menos more less plus piu quien cual which qui chi tiene tienen has have produce produces mayor region comunidad provincia censo numero con with avec');

  /* ---------- análisis ---------- */
  function parse(q, lang, H) {
    if (!M()) return null;
    var n = ' ' + H.norm(q) + ' ', ws = words(n), x, c, co, pl, st;
    if (ws.length < 1) return null;

    // lo que no publicamos (precio al consumidor de pan o cerveza): se dice, en vez de contestar con otra cosa
    if (has(ws, RETAIL) && !left(ws, [RETAIL, PRICEW, set('barra litro cana')]).length) return { k: 'retail' };

    // ¿cuánto valen N toneladas de X? · ¿cuántos kilos tiene un bushel de X?
    x = parseCalc(n, lang, H); if (x) return x;

    // denominaciones de origen
    if (has(ws, GIW) && / (denominacion|denominaciones|dop|igp|pdo|pgi|appellations?|denominazion[ei]|indicaciones|indications) /.test(n)) {
      co = countries(n, H); var gc = null, gs = {};
      GICAT.forEach(function (g) { var s = set(g[1]); if (!gc && has(words(co.n), s)) { gc = g; gs = s; } });
      if (co.list.length === 1 && co.list[0] !== 'EU' && !left(words(co.n), [GIW, GIX, gs]).length) return { k: 'gi', cc: co.list[0], cat: gc };
      return null;
    }

    var gn = / (torta del casar|queso de la serena|queso ibores|queso manchego|jamon de teruel|dehesa de extremadura|pimenton de la vera|cereza del jerte|queso idiazabal|queso cabrales|azafran de la mancha|miel villuercas ibores) /.exec(n);
    if (gn && !left(words(n.replace(gn[0], ' ')), [set('denominacion origen dop igp que donde cuando registro')]).length) return { k: 'giname', name: gn[1] };

    // ¿cuánto recibe un país de la PAC?
    if (has(ws, PACW) && has(ws, PACX)) {
      co = countries(n, H);
      if (co.list.length === 1 && !left(words(co.n), [PACW, PACX, set('anual ano year annee anno al para')]).length) return { k: 'pac', cc: co.list[0] };
    }

    co = countries(n, H); var cl = co.list, rest = words(co.n);

    // vino a granel (España y Francia), temperatura, noticias, plazos de la PAC
    if (has(ws, WINE) && has(ws, PRICEW) && cl.length === 1 && (cl[0] === 'ES' || cl[0] === 'FR') && !left(rest, [WINE, PRICEW, set('granel bulk vrac sfuso blanco tinto red white blanc rouge bianco rosso')]).length) return { k: 'wine', cc: cl[0] };
    if (has(ws, TEMP) && cl.length === 1 && !left(rest, [TEMP, set('media average moyenne ultimo mes last month')]).length) return { k: 'temp', cc: cl[0] };
    if (has(ws, NEWS) && cl.length <= 1 && (cl.length || / (hoy|today|aujourd|jour|oggi|ultimas|latest|dernieres|ultime|semana|week) /.test(n)) && !left(rest, [NEWS, set('hoy today aujourd hui jour oggi ultimas latest dernieres ultime del agro agrarias agricolas agricultural agricoles semana week')]).length) return { k: 'news', cc: cl[0] || null };
    if (has(ws, PACW) && / (cuando|when|quand|quando|plazo|plazos|fecha|fechas|deadline|deadlines|date|dates|scadenza|scadenze) /.test(n) && cl.length === 1 && cl[0] !== 'ES' && !left(rest, [PACW, set('cuando when quand quando plazo plazos fecha fechas deadline deadlines date dates scadenza scadenze paga pagan cobra cobran paid pay payment versement verse pagata pagamento solicitud solicitar apply application demande domanda')]).length) return { k: 'pacdates', cc: cl[0] };

    // embalses
    if (has(ws, DAM)) { x = co.n; var basin = null; BASINS.forEach(function (b) { if (!basin && x.indexOf(' ' + b[0] + ' ') >= 0) { basin = b[1]; x = x.replace(' ' + b[0] + ' ', ' '); } });
      if (!left(words(x), [DAM, DAMX, set('espana spain')]).length && (!cl.length || cl.length === 1 && (cl[0] === 'ES' || cl[0] === 'US'))) return { k: 'dam', basin: basin, us: cl[0] === 'US' };
      return null; }

    // estado de los cultivos (EE. UU.)
    if (has(ws, COND)) {
      st = H.state(co.n); var y = st ? ' ' + st.n.trim() + ' ' : co.n, crop = null, cs = {};
      CROPEN.forEach(function (r) { var s = set(r[1]); if (!crop && has(words(y), s)) { crop = r[0]; cs = s; } });
      if (!left(words(y), [COND, CONDX, cs]).length && (cl[0] === 'US' && cl.length === 1 || st && !cl.length) && (crop || has(words(y), CONDX))) return { k: 'cond', crop: crop || 'corn', all: !crop, st: st ? st.code : null };
    }

    // pesca y miel
    if (has(ws, FISH) && cl.length <= 1 && !left(rest, [FISH, FISHX]).length && !has(rest, PRICEW)) return { k: 'fish', cc: cl[0] || 'ES' };
    if (has(ws, HONEY) && cl.length <= 1 && !left(rest, [HONEY, HONEYX, PRICEW]).length) return { k: 'honey', cc: cl[0] || null, price: has(rest, PRICEW) };

    // ecológico, explotaciones, edad
    if (has(ws, ORG) && has(ws, ORGX) && !has(ws, PRICEW) && cl.length === 1 && !left(rest, [ORG, ORGX]).length) return { k: 'org', cc: cl[0] };
    pl = places(co.n);
    if (has(ws, FARMS) && !has(ws, AGE) && !left(words(pl.n), [FARMS, FARMX]).length) {
      if (pl.list.length) return { k: 'natonly', what: 'farms', place: pl.list[0] };
      if (cl.length === 1) return { k: 'farms', cc: cl[0] };
    }
    if (has(ws, AGE) && / (agricultor|agricultores|ganaderos|farmers?|agriculteurs|agricoltori|titulares) /.test(n) && !/ (ayudas|subvenciones|aides|aiuti|subsidies|grants) /.test(n) && !left(words(pl.n), [AGE, AGEX]).length) {
      if (pl.list.length) return { k: 'natonly', what: 'age', place: pl.list[0] };
      if (cl.length === 1) return { k: 'age', cc: cl[0] };
    }

    // balanza y comercio agroalimentario total
    if ((has(ws, BAL) || (has(ws, EXPW) || has(ws, IMPW)) && / (total|totales) /.test(n)) && cl.length === 1) {
      var r2 = left(words(co.n), [BAL, EXPW, IMPW, TOTX]);
      if (!r2.length) return { k: 'trade', cc: cl[0], flow: has(ws, BAL) ? 'bal' : has(ws, IMPW) ? 'imp' : 'exp' };
      if (has(ws, BAL)) { var bp = H.product(r2.join(' '), true); if (bp) return { k: 'tradep', cc: cl[0], p: bp, word: r2.join(' ') }; }
    }

    // resumen de un lugar de España o qué se cultiva allí
    if (/ (resumen|summary|resume|riassunto|que se cultiva|que se siembra|que se produce|que produce|what grows|what is grown|que cultive|cosa si coltiva|cultivos de|cultivos en|crops in|cultures en|colture in|datos de|agricultura de|agricultura en|farming in|agriculture en|agricoltura in) /.test(n)) {
      var sm = / (resumen|summary|resume|riassunto|datos|agricultura|farming|agriculture|agricoltura) /.test(n);
      if (pl.list.length === 1 && !cl.length && !left(words(pl.n), [set('resumen summary resume riassunto cultiva siembra produce cultivos cultivo crops grows grown cultures cultive coltiva colture cosa datos agricultura farming agriculture agricoltura campo provincia comunidad principales main principaux principali')]).length) return { k: 'place', pl: pl.list[0], crops: !sm };
      st = H.state(n);
      if (st && !sm && !left(words(' ' + st.n.trim() + ' '), [set('cultiva siembra produce cultivos crops grows grown cultures cultive coltiva colture cosa principales main')]).length) return { k: 'stcrops', st: st.code };
    }

    // ¿qué exporta/importa un país? (sin producto)
    if ((has(ws, EXPW) || has(ws, IMPW)) && cl.length === 1 && cl[0] !== 'EU' && / (que|what|quoi|qu|cosa|che) /.test(n) && !left(words(co.n), [EXPW, IMPW, set('cosa che what quoi sobre principalmente mainly most surtout principalement'), TOTX]).length) return { k: 'whatx', cc: cl[0], dir: has(ws, IMPW) ? 'imp' : 'exp' };

    // comparar dos lugares de España
    if (pl.list.length >= 2 && !cl.length) {
      var ww = words(pl.n), sp = null, sps = {};
      SPEC.forEach(function (r) { var s = set(r[1]); if (!sp && has(ww, s)) { sp = r; sps = s; } });
      if (sp && !has(ww, PRICEW) && !left(ww, [sps, CMPW, set('ganado cabezas')]).length) return { k: 'cmplive', sp: sp, pls: pl.list };
      if (/ (leche|milk|lait|latte) /.test(pl.n) && !has(ww, PRICEW) && !left(ww, [set('leche milk lait latte vaca produccion production produzione'), CMPW]).length) return { k: 'cmpmilk', pls: pl.list };
    }
    // parte de la producción mundial
    if (/ (porcentaje|cuota|share|percentage|part|pourcentage|quota|percentuale|peso) /.test(n) && / (mundial|mundo|world|mondiale|monde|mondo) /.test(n) && cl.length === 1) {
      var r4 = left(words(co.n), [set('porcentaje cuota share percentage part pourcentage quota percentuale peso mundial mundo world mondiale monde mondo produce producen produccion produces production produit produzione global')]);
      var sp4 = r4.length ? H.product(r4.join(' '), true) : null; if (sp4 && PSD[sp4.slug]) return { k: 'share', cc: cl[0], p: sp4 };
    }
    // comparar la producción de dos países
    if (cl.length >= 2 && !has(ws, PRICEW) && / (produce|producen|produccion|produces|production|produit|produisent|produzione|producono) /.test(n)) {
      var r3 = left(words(co.n), [CMPW, set('produce producen produccion produces production produit produisent produzione producono')]);
      if (r3.length) { var cp = H.product(r3.join(' '), true); if (cp && PSD[cp.slug]) return { k: 'cmpprod', ccs: cl, p: cp }; }
    }

    // evolución
    if (EVO.test(n)) return parseEvo(n, co, pl, lang, H);
    return null;
  }
  var SPEC = [['ovino', 'ovejas oveja ovino sheep moutons mouton brebis pecore pecora ovini', ['Ovino', 'Sheep', 'Ovins', 'Ovini']], ['bovino', 'vacas vaca bovino bovinos cows cow cattle vaches vache bovins vacche mucche bovini', ['Bovino', 'Cattle', 'Bovins', 'Bovini']], ['porcino', 'cerdos cerdo porcino pigs pig porcs porc maiali maiale suini', ['Porcino', 'Pigs', 'Porcins', 'Suini']], ['caprino', 'cabras cabra caprino goats goat chevres chevre capre capra caprini', ['Caprino', 'Goats', 'Caprins', 'Caprini']]];
  var BASINS = [['tajo', 'Tajo'], ['tagus', 'Tajo'], ['guadiana', 'Guadiana'], ['guadalquivir', 'Guadalquivir'], ['duero', 'Duero'], ['ebro', 'Ebro'], ['segura', 'Segura'], ['jucar', 'Júcar'], ['mino sil', 'Miño - Sil'], ['mino', 'Miño - Sil'], ['andalucia mediterranea', 'Cuenca Mediterránea Andaluza'], ['galicia costa', 'Galicia Costa']];
  var PSD = { soja_grano: 'soja', oliva: 'oliva', trigo: 'trigo', maiz: 'maiz', arroz: 'arroz', cebada: 'cebada', soja: 'soja', colza: 'colza', cerdo: 'cerdo', vacuno: 'vacuno', pollo: 'pollo', leche: 'leche', azucar: 'azucar' };
  var BUSHEL = { soja_grano: 27.2155, maiz: 25.4012, sorgo: 25.4012, centeno: 25.4012, trigo: 27.2155, soja: 27.2155, cebada: 21.7724, avena: 14.515 };

  var WINE = set('vino vinos wine wines vin vins vini'), TEMP = set('temperatura temperaturas temperature temperatures'), NEWS = set('noticias novedades news actualites nouvelles notizie novita');

  function parseCalc(n, lang, H) {
    var m, rest, p;
    if (/ (bushel|bushels|boisseau|boisseaux|staio) /.test(n) && / (kilo|kilos|kg|kilogramos|kilograms|kilogrammes|chilo|chili|tonelada|toneladas|tonnes?|tons?|pesa|peso|weighs?|weight|pese|convierte|convert|convertir|converti) /.test(n)) {
      rest = left(words(n), [set('bushel bushels boisseau boisseaux staio kilo kilos kg kilogramos kilograms kilogrammes chilo chili tonelada toneladas tonne tonnes ton tons pesa peso weigh weighs weight pese convierte convert convertir converti into equivale tiene one uno')]).filter(function (w) { return !/^\d+$/.test(w); });
      p = rest.length ? H.product(rest.join(' '), true) : null;
      if (p && BUSHEL[p.slug]) { m = / (\d+) /.exec(n); return { k: 'bushel', p: p, q: m ? +m[1] : 1 }; }
      return null;
    }
    m = / (\d+(?: \d{3})*) (toneladas|tonelada|tons|tonnes|tonne|tonnellate|tonnellata|t|kilos|kilo|kg|quintales|bushels|bushel) /.exec(n);
    if (!m) return null;
    rest = n.replace(m[0], ' ');
    var r = H.region(rest.trim()), ws = words(' ' + r.rest + ' ').filter(function (w) { return !FILL[w] && !PRICEW[w] && !/^(cuanto|valen|vale|worth|value|valent|valgono|cuestan|son|serian|would|be)$/.test(w); });
    if (!ws.length) return null; p = H.product(ws.join(' '), true); if (!p || p.fv) return null;
    var u = /^ton|^t$/.test(m[2]) ? 1000 : /^kil|^kg/.test(m[2]) ? 1 : /^quin/.test(m[2]) ? 100 : 0, q = +m[1].replace(/ /g, '');
    if (!u) { if (!BUSHEL[p.slug]) return null; u = BUSHEL[p.slug]; }
    return { k: 'calc', p: p, kg: q * u, q: q, unit: m[2], regions: r.regions };
  }

  function parseEvo(n, co, pl, lang, H) {
    var back = null, since = null, m;
    if ((m = / (?:desde|since|depuis|dal) (?:el |le |il )?((?:19|20)\d\d) /.exec(n))) since = +m[1];
    else if ((m = / (\d{1,2}) (?:anos|years|ans|anni) /.exec(n))) back = +m[1];
    else if (/ (este ano|this year|cette annee|quest anno|questo anno) /.test(n)) back = 0;
    var clean = n.replace(/ (?:19|20)\d\d /g, ' ').replace(/ \d{1,2} (?=anos|years|ans|anni)/g, ' '), ws = words(clean);
    // censo de ganado en España
    var sp = null, sps = {};
    SPEC.forEach(function (r) { var s = set(r[1]); if (!sp && has(ws, s)) { sp = r; sps = s; } });
    var spain = / (espana|spain|espagne|spagna) /.test(n);
    if (sp && !has(ws, PRICEW) && (pl.list.length === 1 || spain && co.list.length === 1)) {
      var w2 = words(places(countries(clean, H).n).n);
      if (!left(w2, [sps, EVOW, set('censo cabana ganado numero cabezas census herd cheptel patrimonio')]).length) return { k: 'evolive', sp: sp, pl: pl.list[0] || null, back: back, since: since };
    }
    ws = words(countries(clean, H).n);
    // producción de un país (series USDA PSD por campaña)
    if (/ (produccion|production|produzione|cosecha|harvest|recolte|raccolto) /.test(n) && co.list.length === 1) {
      var r1 = left(ws, [EVOW, set('produccion production produzione cosecha harvest recolte raccolto')]), p1 = r1.length ? H.product(r1.join(' '), true) : null;
      return p1 && PSD[p1.slug] ? { k: 'evoprod', cc: co.list[0], p: p1, back: back, since: since } : null;
    }
    // precio de un producto
    var rg = H.region(countries(clean, H).n.trim()), rest = left(words(' ' + rg.rest + ' '), [EVOW]);
    if (!rest.length) return null;
    // «cuánto ha subido X» sin plazo ya tiene su respuesta (variación): aquí solo entra si se pide la serie o un plazo
    if (since === null && !(back === 0 || back > 1) && !/ (historico|historial|history|historique|storico|grafico|grafica|chart|graph|graphique|tendencia|trend|tendance|andamento|subiendo|bajando|rising|falling|salendo|scendendo) /.test(n)) return null;
    var p = H.product(rest.join(' '), true); if (!p || p.fv) return null;
    var regions = rg.regions.length ? rg.regions : [];
    if (co.list.length) { var map = { US: 'us', CA: 'ca', UK: 'uk', EU: 'eu' }; if (co.list.length > 1 || !map[co.list[0]]) return null; regions = [map[co.list[0]]]; }
    if (pl.list.length) return null;
    return { k: 'evoprice', p: p, regions: regions, back: back, since: since };
  }

  /* ---------- respuestas ---------- */
  var R = {};
  R.retail = function (I, lang, H) {
    return Promise.resolve(ans('retail', L(['No publicamos ese precio', 'We do not publish that price', 'Nous ne publions pas ce prix', 'Non pubblichiamo quel prezzo'], lang), [],
      [L(['Publicamos precios agrarios y de materias primas, no precios al consumidor de pan o cerveza. Puedes preguntar por el trigo o la cebada.', 'We publish farm and commodity prices, not shop prices for bread or beer. You can ask about wheat or barley.', 'Nous publions des prix agricoles et de matières premières, pas le prix en magasin du pain ou de la bière. Vous pouvez demander le blé ou l’orge.', 'Pubblichiamo prezzi agricoli e delle materie prime, non i prezzi al consumo di pane o birra. Puoi chiedere del grano o dell’orzo.'], lang)],
      { href: H.href('precios.html'), label: L(['Ver precios', 'See prices', 'Voir les prix', 'Vedi i prezzi'], lang) }));
  };

  R.bushel = function (I, lang, H) {
    var kg = BUSHEL[I.p.slug] * I.q, nm = H.pname(I.p, lang);
    return Promise.resolve(ans('bushel', nm + ' · bushel', [card({ title: H.nf(I.q, lang, 0) + ' bushel · ' + nm, big: H.nf(kg, lang, kg >= 100 ? 1 : 2), bigUnit: 'kg', lines: ['1 t = ' + H.nf(1000 / BUSHEL[I.p.slug], lang, 2) + ' bushel'], dateTxt: '—', source: L(['Peso estándar de EE. UU. por bushel', 'US standard bushel weight', 'Poids standard du boisseau (É.-U.)', 'Peso standard USA del bushel'], lang), raw: [{ k: 'kg', v: kg }] })], []));
  };

  R.calc = function (I, lang, H) {
    return H.obs(I.p.slug, I.regions && I.regions.length ? I.regions : null).then(function (list) {
      var per = { t: 1000, tonelada: 1000, ton_corta: 907.18474, cwt: 45.359237, '100kg': 100, kg: 1, bushel: BUSHEL[I.p.slug] }, cards = [];
      (list || []).forEach(function (x) {
        var o = x.o, u = per[o.unit]; if (!u) return;
        var total = o.value * I.kg / u, rn = { eu: ['Europa', 'Europe', 'Europe', 'Europa'], us: ['Estados Unidos', 'United States', 'États-Unis', 'Stati Uniti'], ca: ['Canadá', 'Canada', 'Canada', 'Canada'], uk: ['Reino Unido', 'United Kingdom', 'Royaume-Uni', 'Regno Unito'] }[o.region];
        var base = H.card(o, o.value, o.observationDate, lang);
        cards.push(card({ sid: o.sourceId, title: (base.regionName || (rn ? L(rn, lang) : o.region)), big: H.nf(total, lang, 0), bigUnit: o.currency, lines: [fmt(L(['Cuenta propia: {q} × {p}', 'Our calculation: {q} × {p}', 'Notre calcul : {q} × {p}', 'Calcolo nostro: {q} × {p}'], lang), { q: H.nf(I.q, lang, 0) + ' ' + I.unit, p: base.valueTxt })], period: o.observationDate, dateTxt: base.dateTxt, source: base.source, href: base.href, raw: [{ k: o.region, v: total }] }));
      });
      var nm = H.pname(I.p, lang), first = lang === 'en' ? 'us' : 'eu';
      cards.sort(function (a, b) { return (b.raw[0].k === first) - (a.raw[0].k === first); });
      if (!cards.length) return null;
      return ans('calc', nm + ' · ' + H.nf(I.q, lang, 0) + ' ' + I.unit, cards, [L(['Orientativo: el precio depende del mercado, la calidad y el punto de venta. No es una oferta.', 'Indicative only: the price depends on the market, grade and point of sale. It is not an offer.', 'Indicatif : le prix dépend du marché, de la qualité et du lieu de vente. Ce n’est pas une offre.', 'Indicativo: il prezzo dipende da mercato, qualità e punto di vendita. Non è un’offerta.'], lang)]);
    });
  };

  R.gi = function (I, lang, H) {
    return H.json('gi/' + I.cc + '.json').then(function (d) {
      if (!d) return null;
      var cats = I.cat ? [I.cat] : GICAT, cards = [];
      cats.forEach(function (g) {
        var l = d[g[0]] || []; if (!l.length && !I.cat) return;
        var names = l.map(function (x) { return x.n[0]; });
        cards.push(card({ sid: 'ec_eambrosia', title: L(g[2], lang) + ' · ' + cname(I.cc, lang), big: H.nf(l.length, lang, 0), bigUnit: 'DOP/IGP', lines: names.length ? [names.slice(0, I.cat ? 12 : 4).join(', ') + (names.length > (I.cat ? 12 : 4) ? '…' : '')] : [], dateTxt: dt(String(d.generatedAt || '').slice(0, 10), lang), source: 'eAmbrosia', href: H.href('denominaciones.html?c=' + I.cc), raw: [{ k: g[0], v: l.length }] }));
      });
      var h = L(['Denominaciones de origen', 'Designations of origin', 'Appellations d’origine', 'Denominazioni di origine'], lang) + ' · ' + cname(I.cc, lang);
      return ans('gi', h, cards, cards.length ? [L(['Registro oficial de la UE. Las bebidas espirituosas solo tienen indicación geográfica.', 'Official EU register.', 'Registre officiel de l’UE.', 'Registro ufficiale dell’UE.'], lang)] : [L(['No hay denominaciones registradas en la UE para este país.', 'No designations registered in the EU for this country.', 'Aucune appellation enregistrée dans l’UE pour ce pays.', 'Nessuna denominazione registrata nell’UE per questo paese.'], lang)], { href: H.href('denominaciones.html?c=' + I.cc), label: L(TX.open, lang) });
    });
  };

  R.pac = function (I, lang, H) {
    return H.json('app/v1/pac.json').then(function (d) {
      var p = d && d.pac; if (!p) return null;
      var today = H.today(), yr = today.slice(0, 4), i = p.years.indexOf(yr); if (i < 0) i = p.years.length - 1;
      var get = function (l) { var r = l.filter(function (x) { return x[0] === I.cc; })[0]; return r ? r[1][i] : null; }, dir = get(p.direct), rur = get(p.rural), nm = cname(I.cc, lang), h = 'PAC · ' + nm;
      if (dir === null && rur === null) return ans('pac', h, [], [L(['No hay asignación de la PAC para este país en el reglamento (no es de la UE).', 'There is no CAP allocation for this country in the regulation (not an EU member).', 'Aucune dotation PAC pour ce pays dans le règlement (hors UE).', 'Nessuna assegnazione PAC per questo paese nel regolamento (non UE).'], lang)]);
      var mm = function (v) { return H.nf(v / 1e6, lang, 0); }, lines = [];
      if (dir !== null) lines.push(L(['Pagos directos', 'Direct payments', 'Paiements directs', 'Pagamenti diretti'], lang) + ': ' + mm(dir) + ' M€');
      if (rur !== null) lines.push(L(['Desarrollo rural', 'Rural development', 'Développement rural', 'Sviluppo rurale'], lang) + ': ' + mm(rur) + ' M€');
      return ans('pac', h, [card({ sid: 'eur_lex', title: L(['Asignación', 'Allocation', 'Dotation', 'Assegnazione'], lang) + ' ' + p.years[i], big: mm((dir || 0) + (rur || 0)), bigUnit: 'M€', lines: lines, period: p.years[i], dateTxt: p.years[i], source: 'EUR-Lex · ' + p.act, href: H.href('pac.html'), raw: [{ k: 'direct', v: dir }, { k: 'rural', v: rur }] })],
        [L(['Son los techos que fija el reglamento, no lo pagado.', 'These are the ceilings set by the regulation, not what was paid.', 'Ce sont les plafonds fixés par le règlement, pas les montants versés.', 'Sono i massimali fissati dal regolamento, non quanto pagato.'], lang)], { href: H.href('pac.html'), label: L(TX.open, lang) });
    });
  };

  R.dam = function (I, lang, H) {
    if (I.us) return Promise.resolve(ans('dam', L(['Embalses de EE. UU.', 'US reservoirs', 'Réservoirs des États-Unis', 'Invasi USA'], lang), [], [L(['No hay una media nacional; en la página de sequía está cada embalse.', 'There is no national average; the drought page lists each reservoir.', 'Pas de moyenne nationale ; la page sécheresse liste chaque réservoir.', 'Non c’è una media nazionale; la pagina siccità elenca ogni invaso.'], lang)], { href: H.href('sequia.html?zona=us'), label: L(TX.open, lang) }));
    return H.json('spain-reservoirs.json').then(function (d) {
      if (!d) return null;
      var key = I.basin || 'ES', s = d.series[key]; if (!s) return null;
      var i = s.stored.length - 1, pct = s.stored[i] / s.capacity[i] * 100, date = s.dates[i], nm = I.basin || L(TX.spain, lang), lines = [H.nf(s.stored[i], lang, 0) + ' / ' + H.nf(s.capacity[i], lang, 0) + ' hm³'];
      var target = (+date.slice(0, 4) - 1) + date.slice(4), j = -1, k; for (k = 0; k < s.dates.length; k++) if (Math.abs(Date.parse(s.dates[k]) - Date.parse(target)) <= 4 * 864e5) j = k;
      if (j >= 0) lines.push(L(TX.year, lang) + ': ' + H.nf(s.stored[j] / s.capacity[j] * 100, lang, 1) + ' %');
      var cards = [card({ sid: 'miteco_embalses', title: L(['Agua embalsada', 'Water in reservoirs', 'Eau dans les réservoirs', 'Acqua negli invasi'], lang) + ' · ' + nm, big: H.nf(pct, lang, 1), bigUnit: '%', lines: lines, period: date, dateTxt: dt(date, lang), source: TX.src.miteco, href: H.href('sequia.html'), raw: [{ k: 'stored', v: s.stored[i] }, { k: 'capacity', v: s.capacity[i] }] })];
      return ans('dam', L(['Embalses', 'Reservoirs', 'Réservoirs', 'Invasi'], lang) + ' · ' + nm, cards, [L(['Datos provisionales del boletín hidrológico.', 'Provisional figures from the hydrological bulletin.', 'Données provisoires du bulletin hydrologique.', 'Dati provvisori del bollettino idrologico.'], lang)], { href: H.href('sequia.html'), label: L(TX.open, lang) });
    });
  };

  var CROPNAME = { corn: ['Maíz', 'Corn', 'Maïs', 'Mais'], soybeans: ['Soja', 'Soybeans', 'Soja', 'Soia'], wheat_winter: ['Trigo de invierno', 'Winter wheat', 'Blé d’hiver', 'Grano invernale'], cotton: ['Algodón', 'Cotton', 'Coton', 'Cotone'], rice: ['Arroz', 'Rice', 'Riz', 'Riso'], sorghum: ['Sorgo', 'Sorghum', 'Sorgho', 'Sorgo'], barley: ['Cebada', 'Barley', 'Orge', 'Orzo'], oats: ['Avena', 'Oats', 'Avoine', 'Avena'], pasture: ['Pastos', 'Pasture', 'Pâturages', 'Pascoli'], peanuts: ['Cacahuete', 'Peanuts', 'Arachide', 'Arachidi'], sunflower: ['Girasol', 'Sunflower', 'Tournesol', 'Girasole'], sugarbeets: ['Remolacha', 'Sugarbeets', 'Betterave', 'Barbabietola'] };
  R.cond = function (I, lang, H) {
    return H.json('crop-progress.json').then(function (d) {
      var c = d && d.crops.filter(function (x) { return x.id === I.crop; })[0]; if (!c) return null;
      var nm = L(CROPNAME[I.crop], lang), where = I.st ? H.stateName(I.st) : L(['Estados Unidos', 'United States', 'États-Unis', 'Stati Uniti'], lang), h = nm + ' · ' + where, rows;
      var keys = Object.keys(c.seasons).sort(), season = keys[keys.length - 1];
      if (I.st) rows = (c.states[I.st] || []).map(function (r) { return [r.we, r.ve, r.p, r.f, r.g, r.e]; });
      else rows = c.seasons[season].condition || [];
      var link = { href: H.href('condiciones.html?crop=' + I.crop), label: L(TX.open, lang) };
      if (!rows.length) return ans('cond', h, [], [L(['USDA no publica la valoración de este cultivo para ese estado.', 'USDA does not publish a condition rating for this crop in that state.', 'L’USDA ne publie pas de notation de cette culture pour cet État.', 'L’USDA non pubblica la valutazione di questa coltura per quello stato.'], lang)], link);
      var r = rows[rows.length - 1], good = r[4] + r[5], names = L([['muy buena', 'buena', 'regular', 'mala', 'muy mala'], ['excellent', 'good', 'fair', 'poor', 'very poor'], ['excellente', 'bonne', 'moyenne', 'mauvaise', 'très mauvaise'], ['ottima', 'buona', 'discreta', 'scarsa', 'pessima']], lang);
      var lines = [names.map(function (x, k) { return x + ' ' + [r[5], r[4], r[3], r[2], r[1]][k] + ' %'; }).join(' · ')];
      var cards = [card({ sid: 'usda_nass', title: L(['Buena o muy buena', 'Good or excellent', 'Bonne ou excellente', 'Buona o ottima'], lang), big: H.nf(good, lang, 0), bigUnit: '%', lines: lines, period: r[0], dateTxt: dt(r[0], lang), source: TX.src.nass, href: link.href, raw: [{ k: 'ge', v: good }] })];
      var notes = [L(['Semana terminada en la fecha indicada. En invierno USDA deja de publicarla.', 'Week ending on the date shown. USDA stops publishing it over winter.', 'Semaine se terminant à la date indiquée. L’USDA cesse de la publier l’hiver.', 'Settimana terminata alla data indicata. In inverno l’USDA smette di pubblicarla.'], lang)];
      if (I.all) notes.push(L(['Pregunta por otro cultivo: soja, trigo, algodón…', 'Ask about another crop: soybeans, wheat, cotton…', 'Demandez une autre culture : soja, blé, coton…', 'Chiedi di un’altra coltura: soia, grano, cotone…'], lang));
      return ans('cond', h, cards, notes, link);
    });
  };

  function none(k, h, lang, link) { return ans(k, h, [], [L(['No hay dato publicado para este país en la web.', 'There is no published figure for this country on the site.', 'Aucune donnée publiée pour ce pays sur le site.', 'Nessun dato pubblicato per questo paese sul sito.'], lang)], link); }
  function eurocard(H, lang, s, title, unit, dec, scale, href) { return card({ sid: 'eurostat', title: title, big: H.nf(s.latest / (scale || 1), lang, dec), bigUnit: unit, lines: typeof s.changePct === 'number' ? [sg(H, s.changePct, lang, 1) + ' % ' + L(['frente al dato anterior', 'vs previous figure', 'par rapport à la donnée précédente', 'rispetto al dato precedente'], lang)] : [], period: s.latestPeriod, dateTxt: dt(s.latestPeriod, lang), source: TX.src.eurostat, href: href, raw: [{ k: s.id, v: s.latest }] }); }

  R.fish = function (I, lang, H) {
    return H.json('eurostat-fish-stats.json').then(function (d) {
      if (!d) return null;
      var p = low(I.cc) + '-fish-', href = H.href('pesca.html'), h = L(['Pesca', 'Fishing', 'Pêche', 'Pesca'], lang) + ' · ' + cname(I.cc, lang), cards = [];
      [['ca-total', ['Capturas', 'Catches', 'Captures', 'Catture'], 't'], ['aq-total-tlw', ['Acuicultura', 'Aquaculture', 'Aquaculture', 'Acquacoltura'], 't'], ['ld-total-eur', ['Desembarcos (valor)', 'Landings (value)', 'Débarquements (valeur)', 'Sbarchi (valore)'], 'M€', 1e6]].forEach(function (r) {
        var s = series(d, I.cc, p + r[0]); if (s) cards.push(eurocard(H, lang, s, L(r[1], lang), r[2], 0, r[3], href));
      });
      if (!cards.length) return none('fish', h, lang, { href: href, label: L(TX.open, lang) });
      return ans('fish', h, cards, [L(['Toneladas en peso vivo.', 'Tonnes, live weight.', 'Tonnes en poids vif.', 'Tonnellate di peso vivo.'], lang)], { href: href, label: L(TX.open, lang) });
    });
  };

  R.honey = function (I, lang, H) {
    var link = { href: H.href('miel.html'), label: L(TX.open, lang) };
    if (I.price && (!I.cc || I.cc === 'ES')) return H.json('miel-es.json').then(function (d) {
      if (!d) return null; var cards = [];
      [['multifloral_granel', ['Multifloral a granel', 'Multiflower, bulk', 'Toutes fleurs en vrac', 'Millefiori sfuso']], ['multifloral_envasada', ['Multifloral envasada', 'Multiflower, packed', 'Toutes fleurs conditionné', 'Millefiori confezionato']]].forEach(function (r) {
        var s = d.series[r[0]]; if (!s || !s.points.length) return; var pt = s.points[s.points.length - 1];
        cards.push(card({ sid: 'mapa_es', title: L(r[1], lang) + ' · ' + L(TX.spain, lang), big: H.nf(pt[1], lang, 2), bigUnit: '€/kg', period: pt[0], dateTxt: dt(pt[0], lang), source: TX.src.mapa, href: link.href, raw: [{ k: r[0], v: pt[1] }] }));
      });
      return ans('honey', L(['Precio de la miel', 'Honey price', 'Prix du miel', 'Prezzo del miele'], lang), cards, [], link);
    });
    return H.json('miel-ue.json').then(function (d) {
      if (!d) return null;
      var cc = I.cc || 'ES', row = cc === 'EU' ? d.eu : d.countries[cc], h = L(['Miel', 'Honey', 'Miel', 'Miele'], lang) + ' · ' + cname(cc, lang);
      if (!row) return none('honey', h, lang, link);
      var last = function (o) { var k = Object.keys(o || {}).sort(); return k.length ? [k[k.length - 1], o[k[k.length - 1]]] : null; };
      var key = I.price ? last(row.farm) : last(row.prod); if (!key) return none('honey', h, lang, link);
      var lines = [], hv = last(row.hives), y = last(row.yield), w = last(row.wholesale);
      if (!I.price && hv) lines.push(L(['Colmenas', 'Hives', 'Ruches', 'Alveari'], lang) + ' (' + hv[0] + '): ' + H.nf(hv[1], lang, 0) + ' ' + L(['mil', 'thousand', 'milliers', 'mila'], lang));
      if (!I.price && y) lines.push(L(['Rendimiento', 'Yield', 'Rendement', 'Resa'], lang) + ' (' + y[0] + '): ' + H.nf(y[1], lang, 1) + ' kg');
      if (I.price && w) lines.push(L(['Al por mayor', 'Wholesale', 'Prix de gros', 'All’ingrosso'], lang) + ' (' + w[0] + '): ' + H.nf(w[1], lang, 2) + ' €/kg');
      var c = card({ sid: 'eu_agrifood', title: (I.price ? L(['Precio en la explotación', 'Farm-gate price', 'Prix à la ferme', 'Prezzo alla produzione'], lang) : L(['Producción', 'Production', 'Production', 'Produzione'], lang)), big: H.nf(key[1], lang, I.price ? 2 : 1), bigUnit: I.price ? '€/kg' : L(['mil t', 'thousand t', 'milliers de t', 'mila t'], lang), lines: lines, period: key[0], dateTxt: key[0], source: 'Comisión Europea (DG AGRI)', href: link.href, raw: [{ k: cc, v: key[1] }] });
      return ans('honey', h, [c], [], link);
    });
  };

  R.org = function (I, lang, H) {
    return structure(H, I.cc).then(function (d) {
      var h = L(['Agricultura ecológica', 'Organic farming', 'Agriculture biologique', 'Agricoltura biologica'], lang) + ' · ' + cname(I.cc, lang), link = { href: H.href('paises.html?c=' + I.cc), label: L(TX.open, lang) };
      var p = low(I.cc) + '-es-st-landuse-', s = d && series(d, I.cc, p + 'uaaxk0000_org'), all = d && series(d, I.cc, p + 'uaa');
      if (!s) return none('org', h, lang, link);
      var c = eurocard(H, lang, s, L(['Superficie ecológica o en conversión', 'Organic or in-conversion area', 'Surface bio ou en conversion', 'Superficie biologica o in conversione'], lang), 'ha', 0, 1, link.href);
      if (all && all.latestPeriod === s.latestPeriod) c.lines.unshift(fmt(L(['{p} % de la superficie agraria (cuenta propia)', '{p}% of farmland (our calculation)', '{p} % de la surface agricole (notre calcul)', '{p} % della superficie agricola (calcolo nostro)'], lang), { p: H.nf(s.latest / all.latest * 100, lang, 1) }));
      return ans('org', h, [c], [], link);
    });
  };
  function structure(H, cc) { return H.json('eurostat-structure-stats.json').then(function (d) { return d && d.countries[cc] ? d : H.json('eurostat-structure2-stats.json'); }); }

  R.farms = function (I, lang, H) {
    return structure(H, I.cc).then(function (d) {
      var h = L(['Explotaciones agrarias', 'Farms', 'Exploitations agricoles', 'Aziende agricole'], lang) + ' · ' + cname(I.cc, lang), link = { href: H.href('paises.html?c=' + I.cc), label: L(TX.open, lang) }, s = d && series(d, I.cc, low(I.cc) + '-es-st-farms');
      if (!s) return none('farms', h, lang, link);
      return ans('farms', h, [eurocard(H, lang, s, L(['Número de explotaciones', 'Number of farms', 'Nombre d’exploitations', 'Numero di aziende'], lang), '', 0, 1, link.href)], [], link);
    });
  };
  R.age = function (I, lang, H) {
    return structure(H, I.cc).then(function (d) {
      var h = L(['Edad de los titulares', 'Age of farm managers', 'Âge des chefs d’exploitation', 'Età dei capi azienda'], lang) + ' · ' + cname(I.cc, lang), link = { href: H.href('paises.html?c=' + I.cc), label: L(TX.open, lang) }, p = low(I.cc) + '-es-st-mgr-';
      var tot = d && series(d, I.cc, p + 'total'), old = d && series(d, I.cc, p + 'age-y_ge65'); if (!tot || !old || tot.latestPeriod !== old.latestPeriod) return none('age', h, lang, link);
      var young = ['age-y_lt25', 'age-y25-34', 'age-y35-39'].map(function (k) { return series(d, I.cc, p + k); }), yv = young.every(function (s) { return s && s.latestPeriod === tot.latestPeriod; }) ? young.reduce(function (a, s) { return a + s.latest; }, 0) : null;
      var lines = yv === null ? [] : [L(['Menores de 40', 'Under 40', 'Moins de 40 ans', 'Sotto i 40'], lang) + ': ' + H.nf(yv / tot.latest * 100, lang, 1) + ' %'];
      return ans('age', h, [card({ sid: 'eurostat', title: L(['Con 65 años o más', 'Aged 65 or over', '65 ans ou plus', '65 anni o più'], lang), big: H.nf(old.latest / tot.latest * 100, lang, 1), bigUnit: '%', lines: lines, period: tot.latestPeriod, dateTxt: tot.latestPeriod, source: TX.src.eurostat, href: link.href, raw: [{ k: old.id, v: old.latest }, { k: tot.id, v: tot.latest }] })], [L(['Porcentajes calculados sobre el número de titulares publicado.', 'Percentages computed from the published number of managers.', 'Pourcentages calculés à partir du nombre publié de chefs d’exploitation.', 'Percentuali calcolate sul numero pubblicato di capi azienda.'], lang)], link);
    });
  };
  R.natonly = function (I, lang, H) {
    var nm = pname(I.place, lang);
    return Promise.resolve(ans('natonly', nm, [], [fmt(L(['Ese dato ({w}) solo lo tengo aquí para países enteros, no para {p}. Pregunta por España o mira la página de la región.', 'I only have that figure ({w}) here for whole countries, not for {p}. Ask about Spain or open the region page.', 'Je n’ai cette donnée ({w}) ici que par pays, pas pour {p}. Demandez l’Espagne ou ouvrez la page de la région.', 'Qui ho quel dato ({w}) solo per paesi interi, non per {p}. Chiedi della Spagna o apri la pagina della regione.'], lang), { p: nm, w: I.what === 'farms' ? L(['número de explotaciones', 'number of farms', 'nombre d’exploitations', 'numero di aziende'], lang) : L(['edad de los titulares', 'age of farm managers', 'âge des exploitants', 'età dei capi azienda'], lang) })], { href: H.href('region.html?c=ES&r=' + (I.place.t === 'c' ? I.place.id : M().PROV[I.place.id][0])), label: L(TX.open, lang) }));
  };

  R.trade = function (I, lang, H) {
    var file = I.cc === 'UK' ? 'uk-trade-stats.json' : I.cc === 'EU' ? 'eu-extra-trade-stats.json' : 'eu-trade-stats.json';
    return H.json(file).then(function (d) {
      var cc = I.cc, h = L(['Comercio agroalimentario', 'Agri-food trade', 'Commerce agroalimentaire', 'Commercio agroalimentare'], lang) + ' · ' + cname(cc, lang), link = { href: H.href('comercio-pais.html?c=' + cc), label: L(TX.open, lang) };
      var S = d && d.countries[cc] ? d.countries[cc].series : [], find = function (f) { return S.filter(function (s) { return new RegExp('-trade-' + f + '-agrifood$').test(s.id); })[0]; };
      var names = { bal: ['Saldo (exportaciones − importaciones)', 'Balance (exports − imports)', 'Solde (exportations − importations)', 'Saldo (esportazioni − importazioni)'], exp: ['Exportaciones', 'Exports', 'Exportations', 'Esportazioni'], imp: ['Importaciones', 'Imports', 'Importations', 'Importazioni'] };
      var order = I.flow === 'bal' ? ['bal', 'exp', 'imp'] : [I.flow], cards = [];
      order.forEach(function (f) { var s = find(f); if (!s) return; cards.push(card({ sid: 'eurostat_comext', title: L(names[f], lang), big: (f === 'bal' && s.latest > 0 ? '+' : '') + H.nf(s.latest, lang, 0), bigUnit: 'M€', lines: [], period: s.latestPeriod, dateTxt: dt(s.latestPeriod, lang), source: TX.src.eurostat, href: link.href, raw: [{ k: s.id, v: s.latest }] })); });
      if (!cards.length) return none('trade', h, lang, link);
      return ans('trade', h, cards, [L(['Cifras de un solo mes (el último publicado), capítulos 01 a 24.', 'Single-month figures (latest published), HS chapters 01–24.', 'Chiffres d’un seul mois (le dernier publié), chapitres 01 à 24.', 'Cifre di un solo mese (l’ultimo pubblicato), capitoli 01–24.'], lang)], link);
    });
  };
  R.share = function (I, lang, H) {
    return psd(H).then(function (d) {
      var c = d && d.commodities.filter(function (x) { return x.id === PSD[I.p.slug]; })[0]; if (!c) return null;
      var y = String(c.latestMarketYear), w = c.world[y], k = c.countries[PSDC[I.cc]], v = k && k.years[y] && k.years[y].production, nm = H.pname(I.p, lang), link = { href: H.href('oferta-demanda.html?c=' + c.id), label: L(TX.open, lang) }, h = nm + ' · ' + cname(I.cc, lang);
      if (v == null || !w || !w.production) return ans('share', h, [], [L(['La serie mundial que tengo (USDA) no separa los países de la UE; puedo darte la cuota de la Unión Europea entera.', 'The world series here (USDA) does not split EU countries; I can give the share of the whole European Union.', 'La série mondiale (USDA) ne détaille pas les pays de l’UE ; je peux donner la part de l’Union européenne.', 'La serie mondiale (USDA) non separa i paesi UE; posso dare la quota dell’intera Unione europea.'], lang)], link);
      return ans('share', h, [card({ sid: 'usda_fas_psd', title: L(['Parte de la producción mundial', 'Share of world production', 'Part de la production mondiale', 'Quota della produzione mondiale'], lang) + ' · ' + y, big: H.nf(v / w.production * 100, lang, 1), bigUnit: '%', lines: [H.nf(v, lang, 0) + ' / ' + H.nf(w.production, lang, 0) + ' ' + psdUnit(c, lang)], period: c.publishedMonth, dateTxt: dt(c.publishedMonth, lang), source: 'USDA FAS PSD', href: link.href, raw: [{ k: I.cc, v: v }, { k: 'world', v: w.production }] })], [L(['Porcentaje calculado por nosotros sobre las cifras de la campaña.', 'Percentage computed by us from the marketing-year figures.', 'Pourcentage calculé par nous à partir des chiffres de campagne.', 'Percentuale calcolata da noi sui dati di campagna.'], lang)], link);
    });
  };
  R.tradep = function (I, lang, H) {
    if (I.cc === 'EU') return psd(H).then(function (d) {
      var c = d && d.commodities.filter(function (x) { return x.id === PSD[I.p.slug]; })[0], k = c && c.countries['European Union'], y = c && k && k.years[String(c.latestMarketYear)]; if (!y || y.exports == null || y.imports == null) return null;
      var b = y.exports - y.imports, u = psdUnit(c, lang), link = { href: H.href('oferta-demanda.html?c=' + c.id), label: L(TX.open, lang) };
      return ans('tradep', H.pname(I.p, lang) + ' · ' + cname('EU', lang), [card({ sid: 'usda_fas_psd', title: L(['Saldo, campaña', 'Balance, marketing year', 'Solde, campagne', 'Saldo, campagna'], lang) + ' ' + c.latestMarketYear, big: sg(H, b, lang, 0), bigUnit: u, lines: [L(['Exporta', 'Exports', 'Exporte', 'Esporta'], lang) + ': ' + H.nf(y.exports, lang, 0), L(['Importa', 'Imports', 'Importe', 'Importa'], lang) + ': ' + H.nf(y.imports, lang, 0)], period: c.publishedMonth, dateTxt: dt(c.publishedMonth, lang), source: 'USDA FAS PSD', href: link.href, raw: [{ k: 'exp', v: y.exports }, { k: 'imp', v: y.imports }] })], [L(['Estimación de campaña; el saldo es una resta nuestra.', 'Marketing-year estimate; the balance is our subtraction.', 'Estimation de campagne ; le solde est notre soustraction.', 'Stima di campagna; il saldo è una nostra sottrazione.'], lang)], link);
    });
    var key = TP[I.p.slug]; if (!key) return Promise.resolve(null);
    return H.json('views/trade-products/' + I.cc + '.json').then(function (d) {
      var x = d && d.reporters && d.reporters[I.cc] && d.reporters[I.cc][key]; if (!x || !x.exp || !x.imp) return null;
      var i = d.years.length - 1, e = x.exp.world[i], m = x.imp.world[i]; if (e == null || m == null) return null;
      var nm = H.pname(I.p, lang), h = nm + ' · ' + cname(I.cc, lang), link = { href: H.href('comercio-pais.html?c=' + I.cc + '&p=' + key), label: L(TX.open, lang) };
      return ans('tradep', h, [card({ sid: 'eurostat_comext', title: L(['Saldo comercial', 'Trade balance', 'Solde commercial', 'Saldo commerciale'], lang), big: (e - m > 0 ? '+' : e - m < 0 ? '−' : '') + H.nf(Math.abs(e - m), lang, 0), bigUnit: 'M€', lines: [L(['Exporta', 'Exports', 'Exporte', 'Esporta'], lang) + ': ' + H.nf(e, lang, 0) + ' M€', L(['Importa', 'Imports', 'Importe', 'Importa'], lang) + ': ' + H.nf(m, lang, 0) + ' M€'], period: String(d.years[i]), dateTxt: String(d.years[i]), source: 'Eurostat (Comext)', href: link.href, raw: [{ k: 'exp', v: e }, { k: 'imp', v: m }] })], [L(['Valor de la mercancía, no toneladas. El saldo es una resta nuestra.', 'Value of the goods, not tonnes. The balance is our subtraction.', 'Valeur des marchandises, pas des tonnes. Le solde est notre soustraction.', 'Valore della merce, non tonnellate. Il saldo è una nostra sottrazione.'], lang)], link);
    });
  };
  var TP = { soja_grano: '1201', oliva: '1509', trigo: '1001', maiz: '1005', cebada: '1003', arroz: '1006', soja: '1201', colza: '1205', aceite_oliva: '1509', azucar: '1701', vino: '2204', cerdo: '0203', vacuno: '0201', pollo: '0207', cordero: '0204', leche: '0401', queso: '0406', huevos: '0407', patata: '0701' };
  R.whatx = function (I, lang, H) {
    return H.json('views/trade-products/' + I.cc + '.json').then(function (d) {
      var rep = d && d.reporters && d.reporters[I.cc]; if (!rep) return none('whatx', cname(I.cc, lang), lang, { href: H.href('comercio-pais.html'), label: L(TX.open, lang) });
      var i = d.years.length - 1, rows = [];
      Object.keys(rep).forEach(function (k) { if (k.length !== 2) return; var x = rep[k][I.dir], v = x && x.world && x.world[i]; if (v != null) rows.push({ k: k, v: v, name: chapter(k, lang) || rep[k].name }); });
      rows.sort(function (a, b) { return b.v - a.v; }); if (!rows.length) return null;
      rows = rows.slice(0, 6); rows.forEach(function (r) { r.txt = H.nf(r.v, lang, 0) + ' M€'; });
      var h = (I.dir === 'exp' ? L(['Qué exporta', 'What it exports:', 'Ce qu’exporte', 'Cosa esporta'], lang) : L(['Qué importa', 'What it imports:', 'Ce qu’importe', 'Cosa importa'], lang)) + ' ' + cname(I.cc, lang), link = { href: H.href('comercio-pais.html?c=' + I.cc), label: L(TX.open, lang) };
      return ans('whatx', h, [card({ sid: d.source && /comext|eurostat/i.test(d.source.name) ? 'eurostat_comext' : null, title: L(['Por valor, entre los grupos publicados', 'By value, among the published groups', 'En valeur, parmi les groupes publiés', 'Per valore, tra i gruppi pubblicati'], lang), big: rows[0].name, bigUnit: '', lines: ranked(rows), period: String(d.years[i]), dateTxt: String(d.years[i]), source: d.source ? d.source.name : '', href: link.href, raw: rows.map(function (r) { return { k: r.k, v: r.v }; }) })], [], link);
    });
  };
  var CHAP = { '01': ['animales vivos', 'live animals', 'animaux vivants', 'animali vivi'], '02': ['carne', 'meat', 'viande', 'carne'], '04': ['lácteos, huevos y miel', 'dairy, eggs and honey', 'lait, œufs et miel', 'latte, uova e miele'], '07': ['hortalizas', 'vegetables', 'légumes', 'ortaggi'], '08': ['frutas y frutos secos', 'fruit and nuts', 'fruits et noix', 'frutta e frutta secca'], '10': ['cereales', 'cereals', 'céréales', 'cereali'], '12': ['oleaginosas y semillas', 'oilseeds and seeds', 'oléagineux et graines', 'semi oleosi'], '15': ['grasas y aceites', 'fats and oils', 'graisses et huiles', 'grassi e oli'], '17': ['azúcares', 'sugars', 'sucres', 'zuccheri'], '22': ['bebidas', 'beverages', 'boissons', 'bevande'], '23': ['piensos y residuos', 'animal feed', 'aliments pour animaux', 'mangimi'], '31': ['abonos', 'fertilisers', 'engrais', 'concimi'] };
  function chapter(k, lang) { var c = CHAP[k]; return c ? L(c, lang).replace(/^./, function (x) { return x.toUpperCase(); }) : null; }

  R.place = function (I, lang, H) {
    var pl = I.pl, nm = pname(pl, lang), ps = provs(pl), cc = pl.t === 'c' ? pl.id : M().PROV[pl.id][0], link = { href: H.href('region.html?c=ES&r=' + cc), label: L(TX.open, lang) };
    // solo cultivos sin subtotales (la misma lista que las preguntas por cultivo), para que ninguno salga repetido
    var skip = { CE0000: 1, CE1120: 1, OL1100: 1, HO2520: 1 }, list = M()._.CROPS.filter(function (c) { return !skip[c[1]]; }), groups = [];
    list.forEach(function (c) { if (groups.indexOf(c[0]) < 0) groups.push(c[0]); });
    return Promise.all(groups.map(function (g) { return H.json('spain-crops/crops-' + g + '.json'); }).concat(I.crops ? [] : SPEC.map(function (s) { return H.json('spain-livestock/livestock-' + s[0] + '.json'); }))).then(function (all) {
      var rows = [], year = '', cards = [];
      list.forEach(function (e) {
        var d = all[groups.indexOf(e[0])]; if (!d) return; var ks = Object.keys(d.campaigns).sort(), k = ks[ks.length - 1], c = d.campaigns[k].crops.filter(function (x) { return x.c === e[1]; })[0]; if (!c) return;
        var v = 0, any = false; ps.forEach(function (p) { if (c.v[p] && c.v[p][0] != null) { v += c.v[p][0]; any = true; } });
        if (any && v > 0) { if (k > year) year = k; rows.push({ k: c.c, v: v, name: L(e[2], lang), txt: H.nf(v, lang, 0) + ' ha' }); }
      });
      rows.sort(function (a, b) { return b.v - a.v; }); rows = rows.slice(0, I.crops ? 8 : 5);
      if (rows.length) cards.push(card({ sid: 'mapa_es', title: L(['Cultivos con más superficie', 'Crops with most area', 'Cultures les plus étendues', 'Colture più estese'], lang), big: rows[0].name, bigUnit: '', lines: ranked(rows), period: year, dateTxt: year, source: TX.src.mapa, href: link.href, raw: rows.map(function (r) { return { k: r.k, v: r.v }; }) }));
      if (!I.crops) {
        var lines = [], raw = [], per = '';
        all.slice(groups.length).forEach(function (d, i) { if (!d) return; var j = d.periods.length - 1, v = 0, n = 0; ps.forEach(function (p) { var a = d.v[p] && d.v[p]['01']; if (a && a[j] != null) { v += a[j]; n++; } }); if (n === ps.length) { lines.push(L(SPEC[i][2], lang) + ': ' + H.nf(v, lang, 0)); raw.push({ k: SPEC[i][0], v: v }); per = d.periods[j]; } });
        if (lines.length) cards.push(card({ sid: 'mapa_es', title: L(['Ganado (cabezas)', 'Livestock (head)', 'Cheptel (têtes)', 'Bestiame (capi)'], lang), big: '', lines: lines, period: per, dateTxt: dt(per, lang), source: TX.src.mapa, href: link.href, raw: raw }));
      }
      if (!cards.length) return null;
      return ans('place', (I.crops ? L(['Cultivos', 'Crops', 'Cultures', 'Colture'], lang) : L(['Resumen', 'Summary', 'Résumé', 'Riassunto'], lang)) + ' · ' + nm, cards, [L(['La aceituna incluye todo el olivar y la uva es la de vino.', 'Olives cover all olive groves; grapes are wine grapes.', 'Les olives couvrent toute l’oliveraie ; le raisin est le raisin de cuve.', 'Le olive coprono tutto l’oliveto; l’uva è da vino.'], lang)], link);
    });
  };
  var NASSC = { 'CORN, GRAIN': ['Maíz grano', 'Corn for grain', 'Maïs grain', 'Mais da granella'], 'SOYBEANS': ['Soja', 'Soybeans', 'Soja', 'Soia'], 'WHEAT': ['Trigo', 'Wheat', 'Blé', 'Grano'], 'HAY': ['Heno', 'Hay', 'Foin', 'Fieno'], 'COTTON': ['Algodón', 'Cotton', 'Coton', 'Cotone'], 'SORGHUM, GRAIN': ['Sorgo', 'Sorghum', 'Sorgho', 'Sorgo'], 'BARLEY': ['Cebada', 'Barley', 'Orge', 'Orzo'], 'RICE': ['Arroz', 'Rice', 'Riz', 'Riso'], 'OATS': ['Avena', 'Oats', 'Avoine', 'Avena'], 'PEANUTS': ['Cacahuete', 'Peanuts', 'Arachide', 'Arachidi'], 'SUGARBEETS': ['Remolacha', 'Sugarbeets', 'Betterave', 'Barbabietola'], 'POTATOES': ['Patata', 'Potatoes', 'Pomme de terre', 'Patata'] };
  R.stcrops = function (I, lang, H) {
    return H.json('nass-crops.json').then(function (d) {
      if (!d) return null; var rows = [], year = '';
      Object.keys(NASSC).forEach(function (c) { var s = d.series[c + ' - ACRES HARVESTED'], a = s && s.s && s.s[I.st]; if (a && a.length) { var x = a[a.length - 1]; rows.push({ k: c, y: String(x[0]), v: x[1], name: L(NASSC[c], lang) }); if (String(x[0]) > year) year = String(x[0]); } });
      rows = rows.filter(function (r) { return r.y === year; }).sort(function (a, b) { return b.v - a.v; }).slice(0, 6);
      var nm = H.stateName(I.st), link = { href: H.href('cultivos.html'), label: L(TX.open, lang) }; if (!rows.length) return null;
      rows.forEach(function (r) { r.txt = H.nf(r.v, lang, 0) + ' acres'; });
      return ans('stcrops', L(['Cultivos', 'Crops', 'Cultures', 'Colture'], lang) + ' · ' + nm, [card({ sid: 'usda_nass', title: L(['Superficie cosechada', 'Harvested area', 'Surface récoltée', 'Superficie raccolta'], lang), big: rows[0].name, bigUnit: '', lines: ranked(rows), period: year, dateTxt: year, source: TX.src.nass, href: link.href, raw: rows.map(function (r) { return { k: r.k, v: r.v }; }) })], [], link);
    });
  };

  R.cmplive = function (I, lang, H) {
    return H.json('spain-livestock/livestock-' + I.sp[0] + '.json').then(function (d) {
      if (!d) return null; var j = d.periods.length - 1, P = d.periods[j], rows = [], missing = [];
      I.pls.forEach(function (pl) { var v = 0, ok = true; provs(pl).forEach(function (p) { var a = d.v[p] && d.v[p]['01']; if (a && a[j] != null) v += a[j]; else ok = false; }); if (ok) rows.push({ k: pl.id, v: v, name: pname(pl, lang), txt: H.nf(v, lang, 0) }); else missing.push(pname(pl, lang)); });
      rows.sort(function (a, b) { return b.v - a.v; }); if (rows.length < 2) return null;
      var h = L(I.sp[2], lang) + ' · ' + rows.map(function (r) { return r.name; }).join(' / ');
      return ans('cmplive', h, [card({ sid: 'mapa_es', title: L(['Cabezas', 'Head', 'Têtes', 'Capi'], lang), big: rows[0].name, bigUnit: '', lines: ranked(rows), period: P, dateTxt: dt(P, lang), source: TX.src.mapa, href: H.href('ganaderia.html'), raw: rows.map(function (r) { return { k: r.k, v: r.v }; }) })], missing.length ? [L(['Sin dato completo', 'No complete figure', 'Donnée incomplète', 'Dato incompleto'], lang) + ': ' + missing.join(', ')] : [], { href: H.href('paises.html?c=ES'), label: L(TX.open, lang) });
    });
  };
  R.cmpmilk = function (I, lang, H) {
    var SL = { EX: 'extremadura', AR: 'aragon', GA: 'galicia', CL: 'cyl', CT: 'cataluna', AN: 'andalucia', AS: 'asturias', CB: 'cantabria', NC: 'navarra', PV: 'paisvasco', CM: 'clm', VC: 'valenciana', MC: 'murcia', MD: 'madrid', RI: 'larioja', IB: 'baleares', CN: 'canarias' };
    return H.json('spain-milk/infolac.json').then(function (d) {
      if (!d) return null; var rows = [], per = null, missing = [];
      I.pls.forEach(function (pl) { var c = pl.t === 'c' ? d.ccaa[SL[pl.id]] : null, s = c && c.production, i = s ? s.length - 1 : -1; while (i >= 0 && s[i] == null) i--; if (i < 0 || per !== null && i !== per) { missing.push(pname(pl, lang)); return; } per = i; rows.push({ k: pl.id, v: s[i], name: pname(pl, lang), txt: H.nf(s[i], lang, 0) + ' t' }); });
      rows.sort(function (a, b) { return b.v - a.v; }); if (rows.length < 2) return null;
      var P = d.periods[per];
      return ans('cmpmilk', L(['Leche de vaca', 'Cow’s milk', 'Lait de vache', 'Latte vaccino'], lang) + ' · ' + rows.map(function (r) { return r.name; }).join(' / '), [card({ sid: 'mapa_es', title: L(['Entregas en el mes', 'Deliveries in the month', 'Livraisons du mois', 'Consegne del mese'], lang), big: rows[0].name, bigUnit: '', lines: ranked(rows), period: P, dateTxt: dt(P, lang), source: TX.src.mapa, href: H.href('lacteos.html'), raw: rows.map(function (r) { return { k: r.k, v: r.v }; }) })], missing.length ? [L(['Sin dato', 'No figure', 'Sans donnée', 'Senza dato'], lang) + ': ' + missing.join(', ')] : [], { href: H.href('lacteos.html'), label: L(TX.open, lang) });
    });
  };

  var PSDC = { US: 'United States', CA: 'Canada', AU: 'Australia', AR: 'Argentina', UK: 'United Kingdom', EU: 'European Union' };
  function psd(H) { return H.json('supply-demand.json'); }
  function psdUnit(c, lang) { return c.unit === '1000 MT' ? L(['mil t', 'thousand t', 'milliers de t', 'mila t'], lang) : c.unit; }
  R.cmpprod = function (I, lang, H) {
    return psd(H).then(function (d) {
      var c = d && d.commodities.filter(function (x) { return x.id === PSD[I.p.slug]; })[0]; if (!c) return null;
      var y = String(c.latestMarketYear), rows = [], missing = [];
      I.ccs.forEach(function (cc) { var k = c.countries[PSDC[cc]], v = k && k.years[y] && k.years[y].production; if (v == null) missing.push(cname(cc, lang)); else rows.push({ k: cc, v: v, name: cname(cc, lang), txt: H.nf(v, lang, 0) + ' ' + psdUnit(c, lang) }); });
      var nm = H.pname(I.p, lang), h = L(['Producción', 'Production', 'Production', 'Produzione'], lang) + ' · ' + nm, link = { href: H.href('oferta-demanda.html?c=' + c.id), label: L(TX.open, lang) };
      var note = L(['En las series de USDA los países de la UE van juntos como «Unión Europea», así que no puedo comparar un país de la UE por separado aquí.', 'USDA series group EU countries as “European Union”, so a single EU country cannot be compared here.', 'Les séries de l’USDA regroupent les pays de l’UE, je ne peux donc pas comparer un seul pays de l’UE ici.', 'Le serie USDA raggruppano i paesi UE, quindi qui non posso confrontare un singolo paese UE.'], lang);
      if (rows.length < 2) return ans('cmpprod', h, [], [note], link);
      rows.sort(function (a, b) { return b.v - a.v; });
      return ans('cmpprod', h, [card({ sid: 'usda_fas_psd', title: L(['Campaña', 'Marketing year', 'Campagne', 'Campagna'], lang) + ' ' + y, big: rows[0].name, bigUnit: '', lines: ranked(rows), period: c.publishedMonth, dateTxt: dt(c.publishedMonth, lang), source: 'USDA FAS PSD', href: link.href, raw: rows.map(function (r) { return { k: r.k, v: r.v }; }) })], missing.length ? [note] : [], link);
    });
  };
  R.evoprod = function (I, lang, H) {
    return psd(H).then(function (d) {
      var c = d && d.commodities.filter(function (x) { return x.id === PSD[I.p.slug]; })[0]; if (!c) return null;
      var nm = H.pname(I.p, lang), h = L(['Producción de', 'Production of', 'Production de', 'Produzione di'], lang) + ' ' + nm.toLowerCase() + ' · ' + cname(I.cc, lang), link = { href: H.href('oferta-demanda.html?c=' + c.id), label: L(TX.open, lang) }, k = c.countries[PSDC[I.cc]];
      if (!k) return ans('evoprod', h, [], [L(['La serie por campañas que tengo es de USDA y no separa los países de la UE. Pregunta por la Unión Europea, o mira la ficha del país.', 'The multi-year series here is from USDA and does not split EU countries. Ask about the European Union, or open the country page.', 'La série pluriannuelle vient de l’USDA et ne détaille pas les pays de l’UE. Demandez l’Union européenne ou ouvrez la fiche pays.', 'La serie pluriennale è dell’USDA e non separa i paesi UE. Chiedi dell’Unione europea o apri la scheda paese.'], lang)], { href: H.href('paises.html?c=' + I.cc), label: L(TX.open, lang) });
      var ys = Object.keys(k.years).filter(function (y) { return k.years[y].production != null && +y <= c.latestMarketYear; }).sort(), last = ys[ys.length - 1];
      var from = I.since ? I.since : +last - (I.back || 5), sel = ys.filter(function (y) { return +y >= from; }); if (sel.length < 2) sel = ys.slice(-2);
      var v = function (y) { return k.years[y].production; }, f = sel[0], ch = v(f) ? (v(last) / v(f) - 1) * 100 : null;
      var lines = sel.slice(-8).map(function (y) { return y + ': ' + H.nf(v(y), lang, 0); });
      return ans('evoprod', h, [card({ sid: 'usda_fas_psd', title: L(['Campaña', 'Marketing year', 'Campagne', 'Campagna'], lang) + ' ' + last + (ch === null ? '' : ' · ' + sg(H, ch, lang, 1) + ' % ' + L(['desde', 'since', 'depuis', 'dal'], lang) + ' ' + f), big: H.nf(v(last), lang, 0), bigUnit: psdUnit(c, lang), lines: lines, period: c.publishedMonth, dateTxt: dt(c.publishedMonth, lang), source: 'USDA FAS PSD', href: link.href, raw: [{ k: last, v: v(last) }, { k: f, v: v(f) }] })], I.since && +f > I.since ? [fmt(L(['La serie empieza en {y}.', 'The series starts in {y}.', 'La série commence en {y}.', 'La serie inizia nel {y}.'], lang), { y: f })] : [], link);
    });
  };
  R.evolive = function (I, lang, H) {
    return H.json('spain-livestock/livestock-' + I.sp[0] + '.json').then(function (d) {
      if (!d) return null; var ps = provs(I.pl), j = d.periods.length - 1, P = d.periods[j];
      var val = function (i) { var v = 0; for (var k = 0; k < ps.length; k++) { var a = d.v[ps[k]] && d.v[ps[k]]['01']; if (!a || a[i] == null) return null; v += a[i]; } return v; };
      var from = I.since ? I.since : +P.slice(0, 4) - (I.back || (I.back === 0 ? 1 : 5)), tail = P.slice(4), idx = [], i;
      for (i = 0; i <= j; i++) if (d.periods[i].slice(4) === tail && +d.periods[i].slice(0, 4) >= from && val(i) !== null) idx.push(i);
      var nm = I.pl ? pname(I.pl, lang) : L(TX.spain, lang), h = L(I.sp[2], lang) + ' · ' + nm, link = { href: H.href('ganaderia.html'), label: L(TX.open, lang) };
      if (idx.length < 2) return ans('evolive', h, [], [L(['No hay censos anteriores comparables para ese periodo.', 'There are no comparable earlier censuses for that period.', 'Pas de recensements antérieurs comparables pour cette période.', 'Non ci sono censimenti precedenti confrontabili per quel periodo.'], lang)], link);
      var f = idx[0], ch = (val(j) / val(f) - 1) * 100;
      var lines = idx.slice(-8).map(function (k) { return d.periods[k].slice(0, 4) + ': ' + H.nf(val(k), lang, 0); });
      return ans('evolive', h, [card({ sid: 'mapa_es', title: sg(H, ch, lang, 1) + ' % ' + L(['desde', 'since', 'depuis', 'dal'], lang) + ' ' + d.periods[f].slice(0, 4), big: H.nf(val(j), lang, 0), bigUnit: L(['cabezas', 'head', 'têtes', 'capi'], lang), lines: lines, period: P, dateTxt: dt(P, lang), source: TX.src.mapa, href: link.href, raw: [{ k: P, v: val(j) }, { k: d.periods[f], v: val(f) }] })], [L(['Se compara el censo del mismo mes de cada año.', 'The census for the same month of each year is compared.', 'On compare le recensement du même mois chaque année.', 'Si confronta il censimento dello stesso mese di ogni anno.'], lang)], link);
    });
  };
  R.evoprice = function (I, lang, H) {
    var all = I.regions.length ? I.regions : ['eu', 'us', 'ca', 'uk'], nm = H.pname(I.p, lang);
    return H.obs(I.p.slug, all).then(function (list) {
      var cards = [];
      (list || []).forEach(function (x) {
        var o = x.o, pts = x.pts; if (!pts || pts.length < 2) return;
        var last = pts[pts.length - 1], ly = +last.d.slice(0, 4), from, label;
        if (I.since) { from = I.since + '-01-01'; label = String(I.since); }
        else if (I.back === 0) { from = ly + '-01-01'; label = L(['enero', 'January', 'janvier', 'gennaio'], lang) + ' ' + ly; }
        else { var n = I.back || 5; from = (ly - n) + last.d.slice(4); label = null; }
        var win = pts.filter(function (p) { return p.d >= from; }); if (I.back === 0 || I.since) { if (win.length < 2) return; } else { var before = pts.filter(function (p) { return p.d <= from; }); if (before.length) win.unshift(before[before.length - 1]); if (win.length < 2) return; }
        var first = win[0], ch = first.v ? (last.v / first.v - 1) * 100 : null, hi = win[0], lo = win[0];
        win.forEach(function (p) { if (p.v > hi.v) hi = p; if (p.v < lo.v) lo = p; });
        var base = H.card(o, last.v, last.d, lang), unit = base.valueTxt.replace(/^[\d.,\s  -]+/, '');
        var lines = [dt(first.d, lang) + ': ' + num(H, first.v, lang), L(['Máximo', 'High', 'Maximum', 'Massimo'], lang) + ': ' + num(H, hi.v, lang) + ' (' + dt(hi.d, lang) + ')', L(['Mínimo', 'Low', 'Minimum', 'Minimo'], lang) + ': ' + num(H, lo.v, lang) + ' (' + dt(lo.d, lang) + ')'];
        cards.push(card({ sid: o.sourceId, title: (base.regionName || o.region) + (ch === null ? '' : ' · ' + sg(H, ch, lang, 1) + ' % ' + L(['desde', 'since', 'depuis', 'da'], lang) + ' ' + dt(first.d, lang)), big: num(H, last.v, lang), bigUnit: unit, lines: lines, period: last.d, dateTxt: dt(last.d, lang), source: base.source, href: base.href, side: ch > 0 ? 'up' : ch < 0 ? 'down' : undefined, raw: [{ k: o.region + '|' + last.d, v: last.v }, { k: o.region + '|' + first.d, v: first.v }] }));
      });
      if (!cards.length) return null;
      return ans('evoprice', nm + ' · ' + L(['evolución', 'trend', 'évolution', 'andamento'], lang), cards, [L(['Cada serie en su unidad y moneda; los porcentajes son cuenta nuestra sobre los datos publicados.', 'Each series in its own unit and currency; percentages are our calculation from published figures.', 'Chaque série dans son unité et sa monnaie ; les pourcentages sont notre calcul.', 'Ogni serie nella sua unità e valuta; le percentuali sono un nostro calcolo.'], lang)], { href: H.href('producto.html?p=' + encodeURIComponent(I.p.slug)), label: L(TX.open, lang) });
    });
  };

  R.wine = function (I, lang, H) {
    return H.json('wine-prices.json').then(function (d) {
      if (!d) return null; var link = { href: H.href('precios.html'), label: L(TX.open, lang) }, cards = [];
      [['red', ['Tinto', 'Red', 'Rouge', 'Rosso']], ['white', ['Blanco', 'White', 'Blanc', 'Bianco']]].forEach(function (c) {
        var v, per, date, src, sid, extra = '';
        if (I.cc === 'ES') { var w = d.es.weeks[d.es.weeks.length - 1]; v = w[c[0]]; per = w.week; date = dt(w.to, lang); src = TX.src.mapa; sid = 'mapa_es'; }
        else { var sr = d.fr.series[c[0] + '.aop'], pt = sr[sr.length - 1]; v = pt[1]; per = pt[0]; date = dt(pt[0], lang); src = 'FranceAgriMer'; sid = 'franceagrimer'; extra = ' (AOP)'; }
        if (v != null) cards.push(card({ sid: sid, title: L(c[1], lang) + extra, big: H.nf(v, lang, 2), bigUnit: '€/hl', period: per, dateTxt: date, source: src, href: link.href, raw: [{ k: c[0], v: v }] }));
      });
      return ans('wine', L(['Precio del vino a granel', 'Bulk wine price', 'Prix du vin en vrac', 'Prezzo del vino sfuso'], lang) + ' · ' + cname(I.cc, lang), cards, [L(['Euros por hectolitro, a granel. No es el precio en tienda.', 'Euros per hectolitre, bulk. Not the shop price.', 'Euros par hectolitre, en vrac. Pas le prix en magasin.', 'Euro per ettolitro, sfuso. Non è il prezzo in negozio.'], lang)], link);
    });
  };
  R.temp = function (I, lang, H) {
    return H.json('eu-climate.json').then(function (d) {
      var c = d && d.countries[I.cc === 'UK' ? 'GB' : I.cc], link = { href: H.href('clima.html'), label: L(TX.open, lang) }, h = L(['Temperatura', 'Temperature', 'Température', 'Temperatura'], lang) + ' · ' + cname(I.cc, lang);
      if (!c) return none('temp', h, lang, link);
      var i = c.t.length - 1; while (i >= 0 && c.t[i] == null) i--; if (i < 0) return none('temp', h, lang, link);
      var m = d.months[i], lines = [], j = d.months.indexOf((+m.slice(0, 4) - 1) + m.slice(4));
      if (j >= 0 && c.t[j] != null) lines.push(L(TX.year, lang) + ': ' + H.nf(c.t[j], lang, 1) + ' °C');
      return ans('temp', h, [card({ sid: 'nasa_power', title: L(['Media del mes', 'Monthly mean', 'Moyenne du mois', 'Media del mese'], lang), big: H.nf(c.t[i], lang, 1), bigUnit: '°C', lines: lines, period: m, dateTxt: dt(m, lang), source: 'NASA POWER', href: link.href, raw: [{ k: m, v: c.t[i] }] })], [L(['Media del país calculada sobre un modelo en rejilla, no con estaciones.', 'Country mean from a gridded model, not weather stations.', 'Moyenne nationale issue d’un modèle en grille, pas de stations.', 'Media nazionale da un modello a griglia, non da stazioni.'], lang)], link);
    });
  };
  R.news = function (I, lang, H) {
    return H.json('news.json').then(function (d) {
      if (!d) return null;
      var l = d.items.filter(function (x) { return !I.cc || x.country === I.cc; });
      l.sort(function (a, b) { return a.date < b.date ? 1 : a.date > b.date ? -1 : (b.relevance || 0) - (a.relevance || 0); }); l = l.slice(0, 5);
      var link = { href: H.href('noticias.html'), label: L(TX.open, lang) }, h = L(['Noticias', 'News', 'Actualités', 'Notizie'], lang) + (I.cc ? ' · ' + cname(I.cc, lang) : '');
      if (!l.length) return none('news', h, lang, link);
      var cards = l.map(function (x) { return card({ sid: null, title: x.source, big: '', lines: [x.headline[lang] || x.headline.en], period: x.date, dateTxt: dt(x.date, lang), source: x.source, href: x.url, raw: [{ k: x.id, v: 0 }] }); });
      return ans('news', h, cards, [L(['Titulares en su idioma original.', 'Headlines in their original language.', 'Titres dans leur langue d’origine.', 'Titoli in lingua originale.'], lang)], link);
    });
  };
  R.pacdates = function (I, lang, H) {
    return H.json('cap/index.json').then(function (d) {
      if (!d) return null; var link = { href: H.href('pac.html?c=' + I.cc), label: L(TX.open, lang) }, h = L(['PAC · plazos', 'CAP · dates', 'PAC · échéances', 'PAC · scadenze'], lang) + ' · ' + cname(I.cc, lang), today = H.today();
      var l = (d.watch && d.watch.deadlines || []).filter(function (x) { return x.cc === I.cc && x.date >= today; }).slice(0, 4);
      if (!l.length) return ans('pacdates', h, [], [L(['No tengo recogida una fecha para este país. La página de la PAC enlaza la norma oficial.', 'I have no date on file for this country. The CAP page links the official rules.', 'Je n’ai pas de date pour ce pays. La page PAC renvoie au texte officiel.', 'Non ho una data per questo paese. La pagina PAC rimanda alla norma ufficiale.'], lang)], link);
      var cards = l.map(function (x) { var kind = x.kind === 'deadline' ? L(['Fin de plazo', 'Deadline', 'Date limite', 'Scadenza'], lang) : L(['Apertura', 'Window opens', 'Ouverture', 'Apertura'], lang); return card({ sid: null, title: kind, big: dt(x.date, lang), bigUnit: '', lines: lang === 'es' ? [x.text] : [], period: x.date, dateTxt: dt(x.date, lang), source: x.legalBasis, href: x.officialUrl, raw: [{ k: x.id, v: 0 }] }); });
      return ans('pacdates', h, cards, [L(['Son plazos de solicitud; las fechas de pago las publica cada organismo pagador.', 'These are application dates; payment dates are published by each paying agency.', 'Ce sont des dates de demande ; les dates de paiement sont publiées par chaque organisme payeur.', 'Sono date di domanda; le date di pagamento le pubblica ogni organismo pagatore.'], lang)], link);
    });
  };
  R.giname = function (I, lang, H) {
    return H.json('gi/ES.json').then(function (d) {
      if (!d) return null; var hit = null, cat = null;
      GICAT.forEach(function (g) { (d[g[0]] || []).forEach(function (x) { if (!hit && x.n.some(function (nm) { return H.norm(nm).trim() === I.name; })) { hit = x; cat = g; } }); });
      if (!hit) return null;
      var link = { href: H.href('denominaciones.html?c=ES'), label: L(TX.open, lang) };
      return ans('giname', hit.n[0], [card({ sid: 'ec_eambrosia', title: L(cat[2], lang) + ' · ' + (hit.t === 'PDO' ? 'DOP' : 'IGP'), big: String(hit.y), bigUnit: L(['año de registro', 'year registered', 'année d’enregistrement', 'anno di registrazione'], lang), lines: hit.g ? [hit.g.n] : [], period: hit.d, dateTxt: dt(hit.d, lang), source: 'eAmbrosia', href: hit.u || link.href, raw: [{ k: hit.f, v: hit.y }] })], [], link);
    });
  };

  function answer(query, lang, H) {
    var I; try { I = parse(query, lang, H); } catch (e) { return null; }
    if (!I || !R[I.k]) return null;
    return R[I.k](I, lang, H).catch(function () { return null; });
  }
  var API = { answer: answer, parse: parse, countries: countries, R: R };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.DehesaAnswersData = API;
})(typeof window !== 'undefined' ? window : globalThis);
