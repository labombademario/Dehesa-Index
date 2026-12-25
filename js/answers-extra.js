/* Dehesa Index — respuestas directas, quinta parte (25-dic-2026). ES5; navegador (window.DehesaAnswersExtra) y Node (module.exports).
   Seguir la conversación («¿y en Aragón?», «¿y la cebada?»), peso del campo, PIB y paro por región, previsión del tiempo,
   focos en España, noticias por tema, denominaciones por comunidad, gasóleo por país y fechas de siembra y cosecha.
   Reglas: solo se responde cuando se entiende la pregunta ENTERA; solo cifras publicadas (o una cuenta marcada como propia);
   si no lo tenemos se dice, nunca se pone el dato de otro sitio. */
(function (root) {
  'use strict';
  var LI = { es: 0, en: 1, fr: 2, it: 3 };
  function L(a, lang) { return a[LI[lang] || 0]; }
  function node() { return typeof module !== 'undefined' && !!module.exports && typeof require === 'function'; }
  function MORE() { return root.DehesaAnswersMore || (node() ? require('./answers-more.js') : null); }
  function WORLD() { return root.DehesaAnswersWorld || (node() ? require('./answers-world.js') : null); }
  function DATA() { return root.DehesaAnswersData || (node() ? require('./answers-data.js') : null); }
  function set(s) { var o = {}; s.split(' ').forEach(function (w) { if (w) o[w] = 1; }); return o; }
  function words(n) { var t = n.trim(); return t ? t.split(/ +/) : []; }
  function has(ws, s) { return ws.some(function (w) { return s[w]; }); }
  function left(ws, sets) { return ws.filter(function (w) { return w && !FILL[w] && !/^\d+$/.test(w) && !sets.some(function (s) { return s[w]; }); }); }
  function fmt(s, o) { return s.replace(/\{(\w+)\}/g, function (m, k) { return o[k] !== undefined ? o[k] : m; }); }

  var FILL = set('de del la el los las lo en y e a al un una unos unas que se por para con es son hay ha han tiene tienen esta estan como cual cuales cuanto cuanta cuantos cuantas donde quien mas hoy ahora actual actualmente dime dame sobre ultimo ultimos ultimas ' +
    'the of in on an is are there how much many what which does do has have show me tell at for to and from about latest ' +
    'le les des du au aux dans et est sont combien quel quelle quels quelles il t sur montre ' +
    'l d qu s dell dall nell sull della delle dello dei degli al alla allo ai agli dal dalla dalle nel nella nelle negli su sul sulla si ci ne il lo gli i in di da quanto quanti quanta quante quale quali c sono mostra dimmi');

  /* ---------- seguir la conversación ---------- */
  var FOLLOW = { es: /^ (y que hay de|y que tal|que tal|y si|y) /, en: /^ (and what about|what about|how about|and) /, fr: /^ (et qu en est il (de|pour)|qu en est il de|et pour|et) /, it: /^ (e invece|invece|e per|e) / };
  var LEAD = /^(?:en|in|a|al|to|au|aux|para|de|del|la|el|los|las|con|the|for|pour|per|le|les|il|i|gli|of|d|l|nel|nella|dans) /;
  var DEST = /^(?:a|al|to|au|aux|vers|hacia|verso) /;
  var NOTPROD = set('precio precios price prices prix prezzo produce produccion production mas menos quien pais region este esta ano mes hoy exportaciones importaciones exporta importa campo agricultura tierra mercado dato datos total');
  function wholeLoc(g, H) {
    var p = ' ' + g + ' ', D = DATA(), M = MORE(), W = WORLD(), r;
    if (D && D.countries) { r = D.countries(p, H); if (r.list.length === 1 && !r.n.trim()) return true; }
    if (M) { r = M.findPlace(' en ' + g + ' '); if (r && r.n.trim() === 'en') return true; }
    if (W && W.findRegion) { r = W.findRegion(' en ' + g + ' ', H); if (r && r.n.trim() === 'en') return true; }
    r = H.state(p); if (r && !r.n.trim()) return true;
    if (W && W.mentions) { r = W.mentions(p, H, false); if (r.list.length === 1 && !r.n.trim()) return true; }   // países de destino (Japón, Marruecos…)
    return false;
  }
  function slotType(g, H) {
    if (FILL[g] || NOTPROD[g] || /^\d+$/.test(g)) return null;
    if (GDP[g] || UNEMP[g] || POP[g]) return 'metric';
    var i; for (i = 0; i < DIS.length; i++) { var dm = DIS[i][1].exec(' ' + g + ' '); if (dm && dm[0].trim() === g) return 'disease'; }
    if (wholeLoc(g, H)) return 'loc';
    var M = MORE(); if (M) { var c = M._.pick(' ' + g + ' ', M._.SPEC, 3); if (c && !c.n.trim()) return 'item'; }
    if (g.split(' ').length <= 3 && H.product(g, true)) return 'item';
    return null;
  }
  function slots(ws, H) {   // [{type, i, j}] sin solaparse, la frase más larga primero
    var out = [], i = 0, len, g, t;
    while (i < ws.length) {
      for (len = Math.min(4, ws.length - i); len > 0; len--) {
        if (FILL[ws[i]] || (len > 1 && FILL[ws[i + len - 1]])) continue;
        g = ws.slice(i, i + len).join(' '); t = slotType(g, H); if (t) break;
      }
      if (len > 0 && t) { out.push({ type: t, i: i, j: i + len, text: g }); i += len; } else i++;
      t = null;
    }
    return out;
  }
  // Devuelve {q: pregunta completa} si entiende el seguimiento; {stop: true} si es un seguimiento que no sabe completar; null si no es un seguimiento
  function follow(q, prev, lang, H) {
    var n = ' ' + H.norm(q) + ' ', m = null;   // se puede preguntar en español con la web en inglés: valen las cuatro fórmulas
    [lang, 'es', 'en', 'fr', 'it'].forEach(function (l) { if (!m && FOLLOW[l]) m = FOLLOW[l].exec(n); });
    if (!m || !prev) return null;
    var rest = n.slice(m[0].length).trim(); if (!rest) return { stop: true };
    if (/ (ano|anos|year|years|an|ans|anno|anni|mes|month|mois|mese) /.test(' ' + rest + ' ') || /(19|20)\d\d/.test(rest)) return null;   // fechas: las resuelve el motor de precios
    if (/ (precio|price|prix|prezzo|cuanto|cuantas|cuantos|how|combien|quanto|noticias|news) /.test(' ' + rest + ' ')) return { q: rest };   // es una pregunta completa
    var dest = DEST.test(rest), bare = rest; while (LEAD.test(bare)) bare = bare.replace(LEAD, '');
    var rw = words(bare), rs = slots(rw, H);
    if (!rs.length || left(rw.filter(function (w, k) { return !rs.some(function (s) { return k >= s.i && k < s.j; }); }), []).length) return { stop: true };
    var pw = words(H.norm(prev));
    rs.forEach(function (s) {
      var ps = slots(pw, H).filter(function (x) { return x.type === s.type; }), pickd = null;
      if (s.type === 'loc' && dest) pickd = ps.filter(function (x) { return x.i > 0 && DEST.test(pw[x.i - 1] + ' '); })[0] || (ps.length > 1 ? ps[ps.length - 1] : null);
      pickd = pickd || ps[0];
      if (pickd) Array.prototype.splice.apply(pw, [pickd.i, pickd.j - pickd.i].concat(s.text.split(' ')));
      else if (s.type === 'loc') pw.push(dest ? 'a' : (lang === 'en' || lang === 'it' ? 'in' : 'en'), s.text);
      else pw.push(s.text);
      pw = words(pw.join(' '));
    });
    return { q: pw.join(' ') };
  }
  var UNDERSTOOD = ['Entendido como: «{q}»', 'Read as: “{q}”', 'Compris comme : « {q} »', 'Inteso come: «{q}»'];
  function understood(q, lang) { return fmt(L(UNDERSTOOD, lang), { q: q }); }

  /* ---------- utilidades de respuesta ---------- */
  function card(o) { o.kv = true; o.lines = o.lines || []; return o; }
  function ans(k, heading, cards, notes, link) { return { kind: 'more', heading: heading, cards: cards || [], notes: notes || [], link: link || null, intent: { kind: 'data', data: k, product: null, regions: [], states: [], countries: [], full: false } }; }
  function dt(s, lang) {
    var p = String(s || '').split('-'); if (p.length < 2) return String(s || '');
    try { return new Date(Date.UTC(+p[0], +p[1] - 1, +(p[2] || 1))).toLocaleDateString(lang, p[2] ? { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' } : { month: 'long', year: 'numeric', timeZone: 'UTC' }); } catch (e) { return String(s); }
  }
  function lastPt(a) { return a && a.length ? a[a.length - 1] : null; }
  function cname(c, lang) { try { var k = c === 'UK' ? 'GB' : c === 'EL' ? 'GR' : c, r = new Intl.DisplayNames([lang], { type: 'region' }).of(k); return r && r !== k ? r : c; } catch (e) { return c; } }
  function rname(c, r, lang) { var N = root.DehesaRegionNames, v = N && N[c] && N[c][r]; if (!v) return r; var a = v.split('|'); return (a[{ en: 0, es: 1, fr: 2, it: 3 }[lang]] || a[0]).replace(/\s*\(.*?\)/, ''); }

  // una región de Europa (o de España, o una provincia de España) escrita en la pregunta: {cc, r, prov, n}
  function place(n, H) {
    var M = MORE(), W = WORLD(), p = M && M.findPlace(n);
    if (p) return { cc: 'ES', r: p.t === 'c' ? p.id : M.PROV[p.id][0], prov: p.t === 'p' ? p.id : null, n: p.n };
    var g = W && W.findRegion && W.findRegion(n, H); return g ? { cc: g.c, r: g.r, prov: null, n: g.n } : null;
  }
  function esName(r, lang) { var M = MORE(); return L(M.CCAA[r][0], lang); }
  function placeLabel(p, lang) { return p.prov ? MORE().PROV[p.prov][1] : p.cc === 'ES' ? esName(p.r, lang) : rname(p.cc, p.r, lang); }

  /* ---------- palabras ---------- */
  var GDP = set('pib gdp pil'), UNEMP = set('paro desempleo unemployment chomage disoccupazione'), POP = set('poblacion habitantes population inhabitants popolazione abitanti');
  var FARMECO = / (peso del campo|peso de la agricultura|peso agrario|pesa el campo|pesa la agricultura|importancia de la agricultura|importancia del campo|weight of farming|weight of agriculture|share of agriculture|agriculture share|how much does (farming|agriculture) weigh|poids de l agriculture|poids agricole|pese l agriculture|peso dell agricoltura|pesa l agricoltura) /;
  var ECOX = set('economia economy economie regional region economique economica per capita habitante tasa rate taux tasso total');
  var FC = set('helar helara helada heladas temperatura temperaturas nevar nevara frio calor frost freeze temperature temperatures gel geler gelee gelata rain pluie pleuvoir piovera tiempo llover llovera weather forecast meteo pronostico prevision previsions previsioni'), FCX = set('va vaya lluvia rain pluie pioggia pleuvoir piovera piovere will it going semana week semaine settimana dias days jours giorni proximos proximo next manana tomorrow demain domani hara fait fara fa temps che tempo il del frio calor heladas this ce questo este esta fin finde weekend end fine settimana noche tarde mediodia hace habra there be');
  var FOCOW = set('foco focos brote brotes outbreak outbreaks foyer foyers focolaio focolai casos cases cas casi');
  var DIS = [['bluetongue', /( lengua azul | bluetongue | blue tongue | fievre catarrhale | lingua blu )/, ['lengua azul', 'bluetongue', 'fievre catarrhale', 'lingua blu', 'blue tongue']],
    ['asf', /( peste porcina( africana)? | (african )?swine fever | peste porcine( africaine)? | peste suina( africana)? | asf | ppa )/, ['peste porcina', 'swine fever', 'peste porcine', 'peste suina']],
    ['hpai', /( gripe aviar | influenza aviar | bird flu | avian (flu|influenza) | grippe aviaire | influenza aviaria | aviaria )/, ['gripe aviar', 'influenza aviar', 'bird flu', 'avian influenza', 'grippe aviaire', 'aviaria']]];
  var NEWSW = set('noticias noticia news actualites actualite actu notizie notizia');
  var GIW = / (denominacion|denominaciones|dop|igp|pdo|pgi|appellations?|denominazion[ei]|designations?) /, GIX = set('denominacion denominaciones origen dop igp pdo pgi appellation appellations denominazione denominazioni indicaciones geograficas protegida protegidas lista tipo provincia comunidad designations designation protected of origin protegees protegee protette origine');
  var DIESEL = set('gasoil gasoleo diesel gazole gasolio'), DAGRI = set('agricola agricolas agricolo agricoli b agri farm agricole agricoles gnr rural'), PRICEW = set('precio precios price prices prix prezzo prezzi cuesta vale cost costs coute costa esta cuanto');
  var SOWW = / (se siembra|se siembran|se cosecha|se cosechan|se recoge|se recogen|se planta|se plantan|siembra|cosecha|recoleccion|planted|sown|harvested|sowing|planting|harvest|seme|semis|recolte|recolte t on|semina|semine|semina il|si semina|si raccoglie|raccolta) /;
  var WHEN = set('cuando when quand quando fecha fechas epoca mes meses date dates month months periodo calendario calendar calendrier');

  /* ---------- análisis ---------- */
  function parse(q, lang, H) {
    var n = ' ' + H.norm(q) + ' ', ws = words(n), D = DATA(), p, co, x;
    if (ws.length < 2) return null;

    // PIB, paro, población y peso del campo por región
    var want = FARMECO.test(n) ? 'agri' : has(ws, GDP) ? 'gdp' : has(ws, UNEMP) ? 'unemp' : has(ws, POP) ? 'pop' : null;
    if (want) {
      p = place(n, H); if (!p) return null;
      x = p.n.replace(FARMECO, ' ');
      return left(words(x), [GDP, UNEMP, POP, ECOX]).length ? null : { k: 'macro', want: want, p: p };
    }

    // noticias de un tema
    if (has(ws, NEWSW)) {
      var rest = n, dis = null; DIS.forEach(function (d) { if (!dis && d[1].test(rest)) { dis = d; rest = rest.replace(d[1], ' '); } });
      co = D && D.countries ? D.countries(rest, H) : { list: [], n: rest };
      var rw = left(words(co.n), [NEWSW, set('hoy today aujourd hui jour oggi latest dernieres ultime recientes recent semana week')]);
      var prod = !dis && rw.length ? H.product(rw.join(' '), true) : null;
      if (!dis && !prod) return null;
      return { k: 'topicnews', dis: dis, prod: prod, cc: co.list[0] || null, word: dis ? dis[2][LI[lang] || 0] || dis[2][0] : null };
    }

    // focos de enfermedades (España)
    var disease = null, dn = n; DIS.forEach(function (d) { if (!disease && d[1].test(dn)) { disease = d[0]; dn = dn.replace(d[1], ' '); } });
    var bare = disease && !has(ws, FOCOW) && MORE() && MORE().findPlace(dn);
    if (bare && words(bare.n).every(function (w) { return /^(en|de|la|el|hay|in|the|there|is|a|au|y)$/.test(w); })) return { k: 'focos', disease: disease, place: bare, other: null };
    if (has(ws, FOCOW)) {
      p = MORE() && MORE().findPlace(dn); if (p) dn = p.n;
      co = D && D.countries ? D.countries(dn, H) : { list: [], n: dn };
      if (left(words(co.n), [FOCOW, set('enfermedad enfermedades disease diseases maladie maladies malattia malattie animal animales sanidad activos recientes')]).length) return null;
      return { k: 'focos', disease: disease, place: p, other: co.list.filter(function (c) { return c !== 'ES'; })[0] || null };
    }

    // previsión del tiempo
    var future = / che tempo (fa|fara) /.test(n) || has(ws, FC) && (has(ws, set('tiempo weather forecast meteo pronostico prevision previsions previsioni llover llovera pleuvoir piovera helar helara heladas nevar nevara')) || / (va a|will|going to) /.test(n) || has(ws, set('hara manana semana finde weekend tomorrow demain domani')) || / fin de semana /.test(n));
    var when = / (fin de semana|finde|weekend|week end|fine settimana) /.test(n) ? 'weekend' : null;
    var ask = / (helar|helara|helada|heladas|frost|freeze|geler|gelee|gelata) /.test(n) ? 'frost' : null;
    if (future && !ws.some(function (w) { return PRICEW[w] && w !== 'esta'; })) {
      p = place(n, H);
      if (p && !left(words(p.n), [FC, FCX]).length) return { k: 'forecast', p: p, when: when, ask: ask };
      // no es una región ni una provincia: puede ser un pueblo de España (lista de GeoNames, se mira al responder)
      var tw = words(n).filter(function (w) { return !FC[w] && !FCX[w]; });
      return tw.length && tw.length <= 9 ? { k: 'towncast', words: tw, when: when, ask: ask } : null;
    }

    // denominaciones de un lugar de España
    if (GIW.test(n)) {
      p = MORE() && MORE().findPlace(n);
      if (p && !(p.id === 'RI' && !/ la rioja /.test(n)) && !left(words(p.n), [GIX]).length) return { k: 'giplace', t: p.t, id: p.id };
      return null;
    }

    // gasóleo de un país
    if (has(ws, DIESEL)) {
      co = D && D.countries ? D.countries(n, H) : { list: [], n: n };
      var agri = has(words(co.n), DAGRI), cc = co.list[0] || (/ (gasoleo|gasoil|diesel) b /.test(n) ? 'ES' : null);   // sin país, «gasóleo agrícola» sigue abriendo su ficha; el «gasóleo B» es el agrícola de España
      if (cc && cc !== 'US' && cc !== 'CA' && cc !== 'UK' && co.list.length <= 1 && !left(words(co.n), [DIESEL, DAGRI, PRICEW, set('litro litre liter automocion road')]).length) return { k: 'diesel', cc: cc, agri: agri, assumed: !co.list.length };
      return null;
    }

    // ¿cuándo se siembra o se cosecha? No publicamos calendario de fechas
    if (SOWW.test(n) && has(ws, WHEN)) {
      co = D && D.countries ? D.countries(n, H) : { list: [], n: n };
      p = place(co.n, H); x = (p ? p.n : co.n).replace(SOWW, ' ').replace(SOWW, ' ');
      var cw = left(words(x), [WHEN, set('el la se si on t il is are va')]);
      if (cw.length && H.product(cw.join(' '), true)) return { k: 'sowdates', us: co.list[0] === 'US' };
      return null;
    }
    return null;
  }

  /* ---------- respuestas ---------- */
  var R = {};
  var MAC = {
    agri: ['Peso del campo en la economía', 'Weight of farming in the economy', 'Poids de l’agriculture dans l’économie', 'Peso dell’agricoltura nell’economia'],
    gdp: ['PIB', 'GDP', 'PIB', 'PIL'], unemp: ['Paro', 'Unemployment', 'Chômage', 'Disoccupazione'], pop: ['Población', 'Population', 'Population', 'Popolazione']
  };
  R.macro = function (I, lang, H) {
    return H.json('eu-regions-macro.json').then(function (d) {
      var p = I.p, row = d && d.regions[p.cc] && d.regions[p.cc][p.r], h = L(MAC[I.want], lang) + ' · ' + (p.prov ? esName(p.r, lang) : placeLabel(p, lang));
      var link = { href: H.href('region.html?c=' + p.cc + '&r=' + p.r), label: L(['Ver la región', 'Open the region', 'Voir la région', 'Apri la regione'], lang) };
      var s = row && row[I.want], z = lastPt(s);
      if (!z) return ans('macro', h, [], [L(['No tenemos ese dato para esa región.', 'We do not have that figure for that region.', 'Nous n’avons pas ce chiffre pour cette région.', 'Non abbiamo quel dato per questa regione.'], lang)], link);
      var unit = I.want === 'gdp' ? L(['millones €', 'million €', 'millions €', 'milioni €'], lang) : I.want === 'pop' ? L(['habitantes', 'inhabitants', 'habitants', 'abitanti'], lang) : '%';
      var dec = I.want === 'gdp' || I.want === 'pop' ? 0 : 1, lines = [], prev = s[s.length - 2], notes = [];
      if (prev) lines.push(L(['Dato anterior', 'Previous', 'Donnée précédente', 'Dato precedente'], lang) + ' (' + prev[0] + '): ' + H.nf(prev[1], lang, dec) + (dec ? ' %' : ''));
      var gp = I.want === 'gdp' && lastPt(row.gdppc); if (gp) lines.push(L(['PIB por habitante (cuenta propia)', 'GDP per inhabitant (our calculation)', 'PIB par habitant (notre calcul)', 'PIL per abitante (calcolo nostro)'], lang) + ' (' + gp[0] + '): ' + H.nf(gp[1], lang, 0) + ' €');
      if (I.want === 'agri') notes.push(L(['Parte del valor añadido bruto regional que viene de agricultura, silvicultura y pesca. Cálculo de Dehesa Index con cifras de Eurostat.', 'Share of regional gross value added from agriculture, forestry and fishing. Computed by Dehesa Index from Eurostat figures.', 'Part de la valeur ajoutée brute régionale issue de l’agriculture, la sylviculture et la pêche. Calcul de Dehesa Index à partir d’Eurostat.', 'Quota del valore aggiunto lordo regionale da agricoltura, silvicoltura e pesca. Calcolo di Dehesa Index su dati Eurostat.'], lang));
      if (p.prov) notes.push(L(['Por provincia no lo tenemos: es el dato de la comunidad.', 'Not available by province: this is the region’s figure.', 'Pas disponible par province : chiffre de la communauté.', 'Non disponibile per provincia: è il dato della regione.'], lang));
      return ans('macro', h, [card({ sid: 'eurostat', title: h, big: H.nf(z[1], lang, dec), bigUnit: unit, lines: lines, period: String(z[0]), dateTxt: String(z[0]), source: 'Eurostat', href: link.href, raw: [{ k: I.want, v: z[1] }] })], notes, link);
    });
  };

  // Los días que se enseñan (el fin de semana si se pide) y, si preguntan por heladas, la respuesta delante.
  function pickDays(all, I, today) {
    var days = all.filter(function (x) { return x[0] >= today; });
    if (I.when === 'weekend') { var w = [], k; for (k = 0; k < days.length && w.length < 2; k++) { var dw = new Date(days[k][0] + 'T00:00:00Z').getUTCDay(); if (dw === 6 || dw === 0) { w.push(days[k]); if (dw === 0) break; } } if (w.length) return w; }
    return days.slice(0, 5);
  }
  function frostNote(days, I, lang, H) {
    if (I.ask !== 'frost' || !days.length) return null;
    var min = days.reduce(function (a, x) { return x[2] < a[2] ? x : a; }, days[0]);
    return (min[2] <= 0 ? L(['Sí, se prevé helada: {t} °C el {d}.', 'Yes, frost expected: {t} °C on {d}.', 'Oui, gel prévu : {t} °C le {d}.', 'Sì, prevista gelata: {t} °C il {d}.'], lang) : L(['No se prevé helada: la mínima más baja son {t} °C, el {d}.', 'No frost expected: the lowest is {t} °C, on {d}.', 'Pas de gel prévu : minimale de {t} °C le {d}.', 'Nessuna gelata prevista: minima di {t} °C il {d}.'], lang)).replace('{t}', H.nf(min[2], lang, 1)).replace('{d}', dt(min[0], lang));
  }
  R.forecast = function (I, lang, H) {
    return H.json('weather-forecast.json').then(function (d) {
      if (!d) return null; var p = I.p;
      var pt = p.prov ? d.provinces.ES[p.prov] : d.points[p.cc] && d.points[p.cc][p.r], h = L(['Previsión del tiempo', 'Weather forecast', 'Prévisions météo', 'Previsioni del tempo'], lang) + ' · ' + placeLabel(p, lang);
      var link = { href: H.href('region.html?c=' + p.cc + '&r=' + p.r), label: L(['Ver la región', 'Open the region', 'Voir la région', 'Apri la regione'], lang) };
      var today = H.today(), days = pt ? pickDays(pt.days, I, today) : [];
      if (!days.length) return ans('forecast', h, [], [L(['No tenemos previsión al día para ese lugar.', 'No current forecast for that place.', 'Pas de prévision à jour pour ce lieu.', 'Nessuna previsione aggiornata per quel luogo.'], lang)], link);
      var line = function (x) { return dt(x[0], lang) + ': ' + H.nf(x[2], lang, 0) + ' / ' + H.nf(x[1], lang, 0) + ' °C · ' + H.nf(x[3], lang, 1) + ' mm'; };
      var rain = days.reduce(function (a, x) { return a + x[3]; }, 0);
      var c = card({ sid: 'met_norway', title: L(['Lluvia prevista en {n} días', 'Rain expected over {n} days', 'Pluie prévue sur {n} jours', 'Pioggia prevista in {n} giorni'], lang).replace('{n}', days.length), big: H.nf(rain, lang, 1), bigUnit: 'mm', lines: days.map(line), date: days[0][0], dateTxt: dt(days[0][0], lang), source: 'MET Norway', href: link.href, raw: [{ k: 'rain', v: rain }] });
      var fr = frostNote(days, I, lang, H);
      return ans('forecast', h, [c], (fr ? [fr] : []).concat([(pt.place ? L(['Un solo punto: {p}.', 'A single point: {p}.', 'Un seul point : {p}.', 'Un solo punto: {p}.'], lang).replace('{p}', pt.place) : L(['Un punto representativo, no la media de la región.', 'One representative point, not a regional average.', 'Un point représentatif, pas une moyenne régionale.', 'Un punto rappresentativo, non la media regionale.'], lang)) + ' ' + L(['Temperaturas mínima / máxima.', 'Low / high temperatures.', 'Températures mini / maxi.', 'Temperature minima / massima.'], lang)]), link);
    });
  };

  /* ---------- previsión por pueblo (España): lista en data/es-towns.json, dato en el worker (/api/tiempo) ---------- */
  var TFILL = set('en de del a al para por the in at for of on to a au aux pour sur dans di da per nel nella su el la los las que que hay esta este hoy manana how is what qu quel quelle il lo com e pueblo town village ville paese municipio dime dame me por favor');
  // El nombre más largo de la lista escrito en la pregunta, siempre que lo demás sean palabras de relleno (o la provincia).
  function findTown(tw, towns, H) {
    var idx = {}; towns.forEach(function (t) { t[1].split('/').forEach(function (nm) { var k = H.norm(nm).trim(); if (k) (idx[k] = idx[k] || []).push(t); }); });
    var M = MORE();
    for (var len = tw.length; len > 0; len--) {
      for (var i = 0; i + len <= tw.length; i++) {
        var hit = idx[tw.slice(i, i + len).join(' ')]; if (!hit) continue;
        var rest = tw.slice(0, i).concat(tw.slice(i + len)), prov = null;
        if (rest.length) { var pl = M && M.findPlace(' ' + rest.join(' ') + ' '); if (pl && pl.t === 'p') { prov = pl.id; rest = words(pl.n); } }
        if (rest.some(function (w) { return !TFILL[w] && !FILL[w]; })) continue;
        var list = hit.filter(function (t) { return !prov || t[2] === prov; });
        if (list.length) return { town: list[0], others: list.slice(1) };
      }
    }
    return null;
  }
  R.towncast = function (I, lang, H) {
    return H.json('es-towns.json').then(function (d) {
      var f = d && findTown(I.words, d.towns, H); if (!f) return null;
      var M = MORE(), t = f.town, prov = M.PROV[t[2]] ? M.PROV[t[2]][1] : '';
      var h = L(['Previsión del tiempo', 'Weather forecast', 'Prévisions météo', 'Previsioni del tempo'], lang) + ' · ' + t[1] + (prov && prov !== t[1] ? ' (' + prov + ')' : '');
      var link = M.PROV[t[2]] ? { href: H.href('region.html?c=ES&r=' + M.PROV[t[2]][0]), label: L(['Ver la región', 'Open the region', 'Voir la région', 'Apri la regione'], lang) } : null;
      var no = function () { return ans('forecast', h, [], [L(['Ahora mismo no hemos podido pedir la previsión de ese pueblo. Prueba en unos minutos, o mira la de su provincia en la ficha de la región.', 'We could not fetch the forecast for that town right now. Try again in a few minutes, or see its province on the region page.', 'Impossible d’obtenir la prévision de cette commune pour l’instant. Réessayez dans quelques minutes, ou voyez la province sur la page de la région.', 'Al momento non siamo riusciti a ottenere la previsione di quel paese. Riprova tra qualche minuto, o guarda la provincia nella scheda della regione.'], lang)], link); };
      return H.town(t[0]).then(function (x) {
        var today = H.today(), days = x && x.days ? pickDays(x.days, I, today) : [];
        if (!days.length) return no();
        var rain = days.reduce(function (a, r) { return a + r[3]; }, 0);
        var line = function (r) { return dt(r[0], lang) + ': ' + H.nf(r[2], lang, 0) + ' / ' + H.nf(r[1], lang, 0) + ' °C · ' + H.nf(r[3], lang, 1) + ' mm'; };
        var c = card({ sid: 'met_norway', title: L(['Lluvia prevista en {n} días', 'Rain expected over {n} days', 'Pluie prévue sur {n} jours', 'Pioggia prevista in {n} giorni'], lang).replace('{n}', days.length), big: H.nf(rain, lang, 1), bigUnit: 'mm', lines: days.map(line), date: days[0][0], dateTxt: dt(days[0][0], lang), source: 'MET Norway', href: link && link.href, raw: [{ k: 'rain', v: rain }] });
        var notes = [L(['Temperaturas mínima / máxima. Previsión de MET Norway para el punto del pueblo (posición de GeoNames), resumida por Dehesa Index.', 'Low / high temperatures. MET Norway forecast for the town’s location (position from GeoNames), summarised by Dehesa Index.', 'Températures mini / maxi. Prévision MET Norway pour la commune (position GeoNames), résumée par Dehesa Index.', 'Temperature minima / massima. Previsione MET Norway per il paese (posizione GeoNames), riassunta da Dehesa Index.'], lang)];
        var more = f.others.map(function (o) { return M.PROV[o[2]] ? M.PROV[o[2]][1] : ''; }).filter(function (p, i, a) { return p && p !== prov && a.indexOf(p) === i; });
        if (more.length) notes.push(L(['Hay otro {t} en {l}: añade la provincia a la pregunta.', 'There is another {t} in {l}: add the province to your question.', 'Il existe un autre {t} ({l}) : ajoutez la province à la question.', 'C’è un altro {t} in {l}: aggiungi la provincia alla domanda.'], lang).replace('{t}', t[1]).replace('{l}', more.join(', ')));
        var fr = frostNote(days, I, lang, H); if (fr) notes.unshift(fr);
        return ans('forecast', h, [c], notes, link);
      }, no);
    });
  };

  R.focos = function (I, lang, H) {
    var link = { href: H.href('ganaderia.html'), label: L(['Ver la sanidad animal', 'Open animal health', 'Voir la santé animale', 'Apri la sanità animale'], lang) };
    var head = L(['Focos de enfermedades animales', 'Animal disease outbreaks', 'Foyers de maladies animales', 'Focolai di malattie animali'], lang);
    if (I.other) return Promise.resolve(ans('focos', head + ' · ' + cname(I.other, lang), [], [L(['Publicamos los focos de España (MAPA) y los de los países que notifican en el sistema europeo ADIS. De ese país no tenemos datos.', 'We publish outbreaks for Spain (MAPA) and for countries reporting to the EU system ADIS. We have no data for that country.', 'Nous publions les foyers d’Espagne (MAPA) et des pays qui notifient dans le système européen ADIS. Pas de données pour ce pays.', 'Pubblichiamo i focolai della Spagna (MAPA) e dei paesi che notificano nel sistema europeo ADIS. Per quel paese non abbiamo dati.'], lang)], link));
    return H.json('spain-health/focos.json').then(function (d) {
      if (!d) return null; var M = MORE(), p = I.place;
      var rows = d.focos.filter(function (f) {
        if (I.disease && f.kind !== I.disease) return false;
        if (!p) return true;
        var w = M.findPlace(' en ' + H.norm(p.t === 'p' ? f.province : f.ccaa) + ' '); return !!w && (p.t === 'p' ? w.t === 'p' && w.id === p.id : (w.t === 'c' ? w.id : M.PROV[w.id][0]) === p.id);
      }).sort(function (a, b) { return a.date < b.date ? 1 : -1; });
      var where = p ? (p.t === 'p' ? M.PROV[p.id][1] : esName(p.id, lang)) : L(['España', 'Spain', 'Espagne', 'Spagna'], lang), h = head + ' · ' + where;
      var since = L(['Contamos desde el {d}: el MAPA solo publica los 15 últimos y el histórico se acumula desde entonces.', 'Counted since {d}: MAPA only publishes the last 15 and the history builds up from then.', 'Compté depuis le {d} : le MAPA ne publie que les 15 derniers, l’historique s’accumule depuis.', 'Conteggio dal {d}: il MAPA pubblica solo gli ultimi 15 e lo storico si accumula da allora.'], lang).replace('{d}', dt(d.since, lang));
      if (!rows.length) return ans('focos', h, [], [L(['No consta ninguno en ese lugar para esa enfermedad.', 'None recorded there for that disease.', 'Aucun enregistré à cet endroit pour cette maladie.', 'Nessuno registrato lì per questa malattia.'], lang), since], link);
      var lines = rows.slice(0, 5).map(function (f) { return dt(f.date, lang) + ' · ' + f.disease + ' · ' + f.municipality + ' (' + f.province.charAt(0) + f.province.slice(1).toLowerCase() + ')'; });
      return ans('focos', h, [card({ sid: 'mapa_es', title: L(['Focos registrados', 'Recorded outbreaks', 'Foyers enregistrés', 'Focolai registrati'], lang), big: String(rows.length), bigUnit: '', lines: lines, date: rows[0].date, dateTxt: dt(rows[0].date, lang), source: 'MAPA · RASVE', href: link.href, raw: [{ k: 'focos', v: rows.length }] })], [since], link);
    });
  };

  R.topicnews = function (I, lang, H) {
    return H.json('news.json').then(function (d) {
      if (!d) return null;
      var slug = I.prod && I.prod.slug.split('_')[0], keys = I.dis ? I.dis[2] : null, CC = { UK: 'GB', EL: 'GR' };
      var rows = d.items.filter(function (x) {
        if (I.cc && x.country !== (CC[I.cc] || I.cc)) return false;
        if (slug) return (x.products || []).indexOf(slug) >= 0 || (x.products || []).indexOf(I.prod.slug) >= 0;
        var t = ' ' + H.norm(Object.keys(x.headline).map(function (k) { return x.headline[k]; }).join(' ')) + ' ';
        return keys.some(function (k) { return t.indexOf(' ' + k + ' ') >= 0; });
      }).sort(function (a, b) { return a.date < b.date ? 1 : -1; }).slice(0, 4);
      var h = L(['Noticias', 'News', 'Actualités', 'Notizie'], lang) + ' · ' + (I.word || H.pname(I.prod, lang)) + (I.cc ? ' · ' + cname(I.cc, lang) : ''), link = { href: H.href('noticias.html'), label: L(['Ver todas las noticias', 'See all news', 'Voir toutes les actualités', 'Vedi tutte le notizie'], lang) };
      if (!rows.length) return ans('topicnews', h, [], [L(['No hay titulares recientes sobre eso.', 'No recent headlines on that.', 'Pas de titres récents à ce sujet.', 'Nessun titolo recente sull’argomento.'], lang)], link);
      return ans('topicnews', h, rows.map(function (x) { return card({ title: x.headline[lang] || x.headline.es, big: '', bigUnit: '', lines: [x.source], date: x.date, dateTxt: dt(x.date, lang), source: x.source, href: link.href, raw: [{ k: x.id, v: 1 }] }); }), [L(['Titulares tal como los publica cada medio.', 'Headlines as published by each outlet.', 'Titres tels que publiés par chaque média.', 'Titoli come pubblicati da ciascuna testata.'], lang)], link);
    });
  };

  var GICAT = [['cheese', ['Quesos', 'Cheeses', 'Fromages', 'Formaggi']], ['wine', ['Vinos', 'Wines', 'Vins', 'Vini']], ['food', ['Alimentos', 'Foods', 'Aliments', 'Alimenti']], ['spirit', ['Bebidas espirituosas', 'Spirit drinks', 'Boissons spiritueuses', 'Bevande spiritose']]];
  R.giplace = function (I, lang, H) {
    return H.json('gi/ES.json').then(function (d) {
      if (!d) return null; var M = MORE(), c = I.t === 'c' ? I.id : M.PROV[I.id][0], lines = [], tot = 0;
      GICAT.forEach(function (g) { var l = (d[g[0]] || []).filter(function (x) { return x.r && x.r.indexOf(c) >= 0; }); if (l.length) { tot += l.length; lines.push(L(g[1], lang) + ' (' + l.length + '): ' + l.map(function (x) { return x.n[0]; }).join(', ')); } });
      var h = L(['Denominaciones', 'Designations', 'Appellations', 'Denominazioni'], lang) + ' · ' + esName(c, lang), link = { href: H.href('region.html?c=ES&r=' + c), label: L(['Ver la región', 'Open the region', 'Voir la région', 'Apri la regione'], lang) };
      var notes = [L(['Según los listados del MAPA por comunidad. Las que abarcan varias (Rioja, Cava, Jabugo…) no figuran en ninguna.', 'From MAPA’s lists by region. Those spanning several (Rioja, Cava, Jabugo…) are not listed under any.', 'D’après les listes du MAPA par communauté. Celles à cheval sur plusieurs (Rioja, Cava, Jabugo…) n’y figurent pas.', 'Dagli elenchi MAPA per regione. Quelle su più regioni (Rioja, Cava, Jabugo…) non compaiono.'], lang)];
      if (I.t === 'p') notes.unshift(L(['Por provincia no las tenemos: estas son las de la comunidad.', 'We do not have them by province: these are the region’s.', 'Pas de liste par province : voici celles de la communauté.', 'Non le abbiamo per provincia: queste sono quelle della regione.'], lang));
      return ans('giplace', h, tot ? [card({ sid: 'mapa_es', title: L(['Con protección registrada', 'With registered protection', 'Avec protection enregistrée', 'Con protezione registrata'], lang), big: String(tot), bigUnit: '', lines: lines, period: '2026', dateTxt: dt('2026-07-02', lang), source: 'MAPA', href: link.href, raw: [{ k: c, v: tot }] })] : [], notes, link);
    });
  };

  R.diesel = function (I, lang, H) {
    return H.json('diesel-eu-countries.json').then(function (d) {
      var r = d && d.countries[I.cc]; if (!r) return null;
      var link = { href: H.href('paises.html?c=' + I.cc), label: L(['Ver el país', 'Open the country', 'Voir le pays', 'Apri il paese'], lang) };
      var h = L(['Gasóleo de automoción', 'Road diesel', 'Gazole routier', 'Gasolio per autotrazione'], lang) + ' · ' + cname(I.cc, lang), notes = [];
      if (I.agri) notes.push(L(['No publicamos el gasóleo agrícola (B) de ese país: este es el de automoción, con impuestos.', 'We do not publish farm diesel for that country: this is road diesel, taxes included.', 'Nous ne publions pas le gazole agricole de ce pays : voici le gazole routier, taxes comprises.', 'Non pubblichiamo il gasolio agricolo di quel paese: questo è quello per autotrazione, tasse incluse.'], lang));
      if (I.assumed) notes.push(L(['No has dicho país: se muestra {c}.', 'No country given: showing {c}.', 'Pays non précisé : {c} affiché.', 'Paese non indicato: mostrato {c}.'], lang).replace('{c}', cname(I.cc, lang)));
      var c = card({ sid: 'eu_oil_bulletin', title: h, big: H.nf(r.price, lang, 3), bigUnit: '€/l', lines: typeof r.changePct === 'number' ? [(r.changePct > 0 ? '+' : '−') + H.nf(Math.abs(r.changePct), lang, 1) + ' % ' + L(['frente a la semana anterior', 'vs previous week', 'par rapport à la semaine précédente', 'sulla settimana precedente'], lang)] : [], date: r.observationDate, dateTxt: dt(r.observationDate, lang), source: L(['Comisión Europea · Boletín del Petróleo', 'European Commission · Oil Bulletin', 'Commission européenne · Bulletin pétrolier', 'Commissione europea · Bollettino petrolifero'], lang), href: link.href, raw: [{ k: I.cc, v: r.price }] });
      return ans('diesel', h, [c], notes, link);
    });
  };

  R.sowdates = function (I, lang, H) {
    var h = L(['Fechas de siembra y cosecha', 'Sowing and harvest dates', 'Dates de semis et de récolte', 'Date di semina e raccolta'], lang);
    return Promise.resolve(ans('sowdates', h, [], [L(['De fechas de siembra y cosecha solo tenemos el calendario de España (MAPA).', 'For sowing and harvest dates we only have Spain’s calendar (MAPA).', 'Pour les dates de semis et de récolte, nous n’avons que le calendrier de l’Espagne (MAPA).', 'Per le date di semina e raccolta abbiamo solo il calendario della Spagna (MAPA).'], lang) + (I.us ? ' ' + L(['Para EE. UU. sí está el avance semanal de siembra y cosecha.', 'For the U.S. there is weekly planting and harvest progress.', 'Pour les États-Unis, il y a l’avancement hebdomadaire.', 'Per gli USA c’è l’avanzamento settimanale.'], lang) : '')], I.us ? { href: H.href('cultivos.html'), label: L(['Ver el estado de los cultivos', 'Open crop conditions', 'Voir l’état des cultures', 'Vedi lo stato delle colture'], lang) } : null));
  };

  function answer(query, lang, H) {
    var I; try { I = parse(query, lang, H); } catch (e) { return null; }
    if (!I || !R[I.k]) return null;
    return R[I.k](I, lang, H).catch(function () { return null; });
  }
  var API = { answer: answer, parse: parse, follow: follow, understood: understood };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.DehesaAnswersExtra = API;
})(typeof window !== 'undefined' ? window : globalThis);
