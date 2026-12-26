/* Bloques extra de las fichas de producto, plegados y que solo bajan datos al abrirse: produccion por pais de la UE (Eurostat apro_cpsh1),
   calendario de siembra y cosecha de España (MAPA) y denominaciones de origen cuyo nombre menciona el producto (registro europeo, data/gi/search.json).
   Uso: DIProductExtra.html(productoId, pais, idioma) y despues DIProductExtra.bind(contenedor) */
(function (global) {
  var PROD = { tomate: 'V3100', pimiento: 'V3600', pepino: 'V3200', calabacin: 'V3420', berenjena: 'V3410', lechuga: 'V2300', escarola: 'V2400', espinaca: 'V2500', col: 'V1300', coliflor: 'V1100', brocoli: 'V1100', alcachofa: 'V2800', esparrago: 'V2600', cebolla: 'V4200', ajo: 'V4600', puerro: 'V2100', zanahoria: 'V4100', 'judia-verde': 'V5200', 'guisante-verde': 'V5100', patata: 'R1000', melon: 'V3510', sandia: 'V3520', manzana: 'F1110', pera: 'F1120', melocoton: 'F1210', nectarina: 'F1220', albaricoque: 'F1230', cereza: 'F1242', ciruela: 'F1250', 'uva-mesa': 'W1200', kiwi: 'F2200', aguacate: 'F2300', platano: 'F2400', naranja: 'T1000', clementina: 'T2200', satsuma: 'T2100', limon: 'T3000', higo: 'F2100', almendra: 'F4300', avellana: 'F4200', nuez: 'F4100', arandano: 'F3300', frambuesa: 'F3200', grosella: 'F3100', 'col-de-bruselas': 'V1200', apio: 'V2200', remolacha: 'V4300', apionabo: 'V4400',
    trigo: 'C1100', cebada: 'C1300', maiz: 'C1500', arroz: 'C2000', colza: 'I1110', soja: 'I1130', avena: 'C1410', oliva: 'O1000' };
  var NOTE = { brocoli: 1, coliflor: 1 };
  /* calendario del MAPA: identificadores de cada producto en data/es-crop-calendar.json */
  var CAL = { tomate: ['tomate-recoleccion-1-i-al-31-v', 'tomate-recoleccion-1-vi-al-30-ix', 'tomate-recoleccion-1-x-al-31-xii', 'tomate-para-conserva'], pimiento: ['pimiento-consumo-fresco', 'pimiento-para-conserva'], pepino: ['pepino'], calabacin: ['calabacin'], berenjena: ['berenjena'], lechuga: ['lechuga-romana', 'lechuga-acogollada'], escarola: ['escarola'], espinaca: ['espinaca'], acelga: ['acelga'], col: ['col-repollo-de-hojas-lisas', 'col-repollo-de-hojas-rizadas-o-de-milan', 'col-roja-o-lombarda'], coliflor: ['coliflor'], brocoli: ['brocoli'], alcachofa: ['alcachofa'], esparrago: ['esparrago'], cebolla: ['cebolla-babosa', 'cebolla-grano-o-valenciana', 'cebolla-medio-grano-o-liria'], ajo: ['ajo'], puerro: ['puerro'], zanahoria: ['zanahoria'], 'judia-verde': ['judias-verdes-consumo-fresco'], 'guisante-verde': ['guisantes-verdes'], 'haba-verde': ['habas-verdes'], champinon: ['champinon'], patata: ['patata-extratemprana-15-ene-15-abr', 'patata-temprana-15-abr-15-jun', 'patata-media-estacion-15-jun-30-sep', 'patata-tardia-30-sep-15-ene'], melon: ['melon-piel-lisa', 'melon-cantalupo', 'melon-tendral', 'otros-melones'], sandia: ['sandia'], fresa: ['fresa-y-freson'], manzana: ['manzano-golden-delicius', 'manzano-gala', 'manzano-fuji', 'manzano-starking', 'otras-manzanas'], pera: ['peral-conferencia', 'peral-blanquilla', 'peral-ercolini', 'peral-limonera', 'otras-peras'], melocoton: ['melocotonero'], nectarina: ['nectarina'], albaricoque: ['albaricoquero'], cereza: ['cerezo-y-guindo'], ciruela: ['ciruelo'], 'uva-mesa': ['vinedo-de-uva-de-mesa'], kiwi: ['kiwi'], aguacate: ['aguacate'], platano: ['platanera'], naranja: ['naranjo-dulce-navel-navelina', 'naranjo-dulce-navel-navel', 'naranjo-dulce-navel-navelate', 'naranjo-dulce-blancas-valencia-late', 'naranjo-dulce-blancas-salustiana'], mandarina: ['mandarino-clementinas', 'mandarino-satsuma', 'mandarino-otras-mandarinas'], clementina: ['mandarino-clementinas'], satsuma: ['mandarino-satsuma'], limon: ['limonero-mesero', 'limonero-berna'], nispero: ['nispero'], higo: ['higuera'], chirimoya: ['chirimoyo'], mango: ['mango'], caqui: ['caqui'], granada: ['granado'], almendra: ['almendro'], avellana: ['avellano'], nuez: ['nogal'], arandano: ['arandano'], frambuesa: ['frambueso'], apio: ['apio'], nabo: ['nabo'], remolacha: ['remolacha-de-mesa'], 'col-de-bruselas': ['col-de-bruselas'],
    trigo: ['trigo-semiduro-y-blando', 'trigo-duro'], cebada: ['cebada-cervecera-dos-carreras', 'cebada-caballar-seis-carreras'], maiz: ['maiz-hibrido'], arroz: ['arroz-japonica', 'arroz-indica'], soja: ['soja'], colza: ['colza'], avena: ['avena'], oliva: ['olivar-de-aceituna-de-almazara'] };
  /* palabras (sin acentos) con las que se reconoce el producto en el nombre de una denominacion; solo categoria fruta y hortalizas (aceite: categoria aceites) */
  var GIW = { tomate: 'tomate|tomates|pomodoro|pomodorino|tomaten|pomidory', pimiento: 'pimiento|pimientos|peperone|peperoni|piment|pimenton|paprika', pepino: 'cetriolo|gurke|gurken|concombre', calabacin: 'zucchina|zucchini', berenjena: 'berenjena|melanzana', lechuga: 'lattuga|salat|lechuga', col: 'kraut|kohl|cavolo|chou|repollo', coliflor: 'cavolfiore|coliflor', alcachofa: 'alcachofa|carciofo|artichaut', esparrago: 'esparrago|asparago|asperge|asperges|spargel', cebolla: 'cebolla|cipolla|cipollotto|oignon|zwiebel', ajo: 'ajo|aglio|ail', zanahoria: 'carota|carotte|mohren', patata: 'patata|patatas|patate|pomme de terre|kartoffel|kartoffeln|potato|potatoes', melon: 'melon|melone', sandia: 'anguria|cocomero|karpouzi', fresa: 'fresa|fragola|fraise|erdbeere', manzana: 'manzana|mela|pomme|apfel|apple|apples|maca|jablka', pera: 'pera|peras|poire|pear|pears|pere', melocoton: 'melocoton|pesca|peche', nectarina: 'nettarina|nectarine', albaricoque: 'albicocca|abricot|abricots|marille|albaricoque|apricot', cereza: 'cereza|cerezas|ciliegia|cerise|kirsche|cherries|cereja', ciruela: 'ciruela|susina|prune|pruneau|pruneaux|ameixa|zwetschge', 'uva-mesa': 'uva|uvas|raisin', kiwi: 'kiwi', aguacate: 'aguacate|avocado', platano: 'platano|banana|banane', naranja: 'naranja|naranjas|arancia|laranja|orange|oranges', mandarina: 'mandarino|mandarine|clementine|mandarina', clementina: 'clementine|clementina|clementines', limon: 'limon|limone|citron|lemon', higo: 'higo|higos|figue|figues|fico|fichi|figo', chirimoya: 'chirimoya', caqui: 'caqui|kaki|cachi', granada: 'melagrana', almendra: 'mandorla|amande|amendoa|almendra', avellana: 'avellana|nocciola|noisette', nuez: 'noix|noce|nuez', pistacho: 'pistacchio|pistachio|pistacho', arandano: 'mirtillo|myrtille', frambuesa: 'lampone|framboise', champinon: 'champignon|champignons|funghi|fungo' };
  var T = {
    es: { prod: 'Producción por país de la UE', prodHow: 'Producción cosechada (Eurostat apro_cpsh1), en toneladas. Cada país, su último año publicado.', ue: 'Los primeros productores', cal: 'Siembra, floración y cosecha · España', calHow: 'Reparto medio por meses, ponderado por las toneladas de cada provincia. Calendario del MAPA, campaña {c}.', s: 'Siembra', f: 'Floración', h: 'Cosecha', gi: 'Denominaciones con este producto en el nombre', oil: 'Aceite de oliva con DOP o IGP', oilHow: 'Del registro europeo.', oilSum: '{n} denominaciones en {c} países.', table: 'Aceitunas de mesa con DOP o IGP', web: 'web', noReg: 'Sin comunidad asignada', giHow: 'Del registro europeo. La lista sale del nombre: puede faltar alguna que no lo mencione.', none: 'No hay datos publicados.', load: 'Cargando…', src: 'Fuente', code: 'Código Eurostat {k}', also: ' (coliflor y brócoli juntos)' },
    en: { prod: 'Production by EU country', prodHow: 'Harvested production (Eurostat apro_cpsh1), in tonnes. Each country’s latest published year.', ue: 'Top producers', cal: 'Sowing, flowering and harvest · Spain', calHow: 'Average monthly share, weighted by each province’s tonnes. MAPA calendar, {c} season.', s: 'Sowing', f: 'Flowering', h: 'Harvest', gi: 'Designations with this product in the name', oil: 'Olive oil with PDO or PGI', oilHow: 'From the EU register.', oilSum: '{n} designations in {c} countries.', table: 'Table olives with PDO or PGI', web: 'website', noReg: 'No region assigned', giHow: 'From the EU register. The list comes from the name, so some may be missing.', none: 'No published data.', load: 'Loading…', src: 'Source', code: 'Eurostat code {k}', also: ' (cauliflower and broccoli together)' },
    fr: { prod: 'Production par pays de l’UE', prodHow: 'Production récoltée (Eurostat apro_cpsh1), en tonnes. Dernière année publiée pour chaque pays.', ue: 'Premiers producteurs', cal: 'Semis, floraison et récolte · Espagne', calHow: 'Répartition mensuelle moyenne, pondérée par les tonnes de chaque province. Calendrier du MAPA, campagne {c}.', s: 'Semis', f: 'Floraison', h: 'Récolte', gi: 'Appellations dont le nom cite ce produit', oil: 'Huile d’olive AOP ou IGP', oilHow: 'Tirées du registre européen.', oilSum: '{n} appellations dans {c} pays.', table: 'Olives de table AOP ou IGP', web: 'site', noReg: 'Sans région attribuée', giHow: 'Tirées du registre européen. La liste vient du nom : il peut en manquer.', none: 'Aucune donnée publiée.', load: 'Chargement…', src: 'Source', code: 'Code Eurostat {k}', also: ' (chou-fleur et brocoli ensemble)' },
    it: { prod: 'Produzione per paese UE', prodHow: 'Produzione raccolta (Eurostat apro_cpsh1), in tonnellate. Ultimo anno pubblicato di ogni paese.', ue: 'Primi produttori', cal: 'Semina, fioritura e raccolta · Spagna', calHow: 'Ripartizione mensile media, ponderata per le tonnellate di ogni provincia. Calendario MAPA, campagna {c}.', s: 'Semina', f: 'Fioritura', h: 'Raccolta', gi: 'Denominazioni con questo prodotto nel nome', oil: 'Olio di oliva DOP o IGP', oilHow: 'Dal registro europeo.', oilSum: '{n} denominazioni in {c} paesi.', table: 'Olive da tavola DOP o IGP', web: 'sito', noReg: 'Senza regione assegnata', giHow: 'Dal registro europeo. L’elenco viene dal nome: ne può mancare qualcuna.', none: 'Nessun dato pubblicato.', load: 'Caricamento…', src: 'Fonte', code: 'Codice Eurostat {k}', also: ' (cavolfiore e broccoli insieme)' }
  };
  var LOC = { es: 'es-ES', en: 'en-GB', fr: 'fr-FR', it: 'it-IT' }, GIR = { es: 'denominaciones', en: 'en/designations', fr: 'fr/appellations', it: 'it/denominazioni' };
  var FILES = {};
  function get(f, txt) { return FILES[f] || (FILES[f] = fetch(f).then(function (r) { if (!r.ok) { delete FILES[f]; throw new Error(r.status); } return txt ? r.text() : r.json(); })); }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function nf(v, d, lg) { try { return v.toLocaleString(LOC[lg], { maximumFractionDigits: d }); } catch (e) { return v.toFixed(d); } }
  function cname(c, lg) { var i = c === 'EL' ? 'GR' : c === 'UK' ? 'GB' : c; try { return new Intl.DisplayNames([LOC[lg]], { type: 'region' }).of(i) || c; } catch (e) { return c; } }
  function row(a, b) { return '<div class="di-info-stat-row"><span>' + a + '</span><span>' + b + '</span></div>'; }
  function src(t, href, name) { return '<p class="di-movers-hint" style="margin:8px 0 0">' + esc(t.src) + ': <a href="' + esc(href) + '" target="_blank" rel="noopener noreferrer">' + esc(name) + '</a></p>'; }
  var EU = 'AT BE BG CY CZ DE DK EE EL ES FI FR HR HU IE IT LT LU LV MT NL PL PT RO SE SI SK'.split(' ');

  function prod(pid, cc, lg) {
    var t = T[lg];
    return get('data/eu-crops-map.json').then(function (d) {
      var c = d.crops.filter(function (x) { return x.code === PROD[pid]; })[0]; if (!c) return '<p class="di-movers-hint">' + esc(t.none) + '</p>';
      var last = function (v) { var y = Object.keys(v).sort().pop(); return { y: y, v: v[y] }; };
      var min = String(new Date().getUTCFullYear() - 3);
      var L = EU.filter(function (k) { return c.countries[k]; }).map(function (k) { var x = last(c.countries[k]); return { c: k, y: x.y, v: x.v }; }).filter(function (x) { return x.v > 0 && x.y >= min; }).sort(function (a, b) { return b.v - a.v; });
      if (!L.length) return '<p class="di-movers-hint">' + esc(t.none) + '</p>';
      var line = function (x, j) { return row((['🥇', '🥈', '🥉'][j] || (j + 1) + '.') + ' ' + esc(cname(x.c, lg)), '<b>' + nf(x.v, 0, lg) + ' t</b> · ' + x.y); };
      var h = L.slice(0, 8).map(line), me = L.map(function (x) { return x.c; }).indexOf(cc);
      if (me > 7) h.push(line(L[me], me));
      return '<p class="di-field-hint" style="margin:8px 0">' + esc(t.prodHow) + ' ' + esc(t.code.replace('{k}', c.code)) + (NOTE[pid] ? esc(t.also) : '') + '.</p><div class="di-info-stat-list" style="max-width:640px">' + h.join('') + '</div>' + src(t, d.source.url, d.source.name);
    });
  }
  /* vista simple: solo siembra y cosecha, en los meses principales (al menos el 10 % del total, o la mitad del mes punta si va muy repartido) */
  var CS = {
    es: { s: 'siembra', h: 'cosecha', S: 'Se siembra', H: 'Se cosecha', now: 'Ahora, en {m}:', none: 'no es mes principal de siembra ni de cosecha.', how: 'Meses principales de cada labor. El reparto completo, con la floración, está debajo.' },
    en: { s: 'sowing', h: 'harvest', S: 'Sowing', H: 'Harvest', now: 'Now, in {m}:', none: 'not a main month for sowing or harvest.', how: 'Main months for each task. The full breakdown, including flowering, is below.' },
    fr: { s: 'semis', h: 'récolte', S: 'On sème', H: 'On récolte', now: 'En ce moment, en {m} :', none: 'ce n’est pas un mois principal de semis ni de récolte.', how: 'Mois principaux de chaque travail. La répartition complète, avec la floraison, est ci-dessous.' },
    it: { s: 'semina', h: 'raccolta', S: 'Si semina', H: 'Si raccoglie', now: 'Ora, a {m}:', none: 'non è un mese principale di semina né di raccolta.', how: 'Mesi principali di ogni lavoro. La ripartizione completa, con la fioritura, è sotto.' }
  };
  function mainMonths(o) {
    var mx = 0, i, out = []; if (!o) return out;
    for (i = 1; i <= 12; i++) if ((o[i] || 0) > mx) mx = o[i];
    for (i = 1; i <= 12; i++) out[i] = mx > 0 && (o[i] || 0) >= Math.min(10, mx / 2);
    return out;
  }
  function calSimple(list, lg) {
    var c = CS[lg], cur = new Date().getMonth() + 1, now = { s: [], h: [] }, any = false;
    var bars = list.map(function (crop) {
      var p = crop.places.ES, m = { s: mainMonths(p.s), h: mainMonths(p.h) }, i, over = false;
      if (!m.s.length && !m.h.length) return '';
      any = true;
      for (i = 1; i <= 12; i++) if (m.s[i] && m.h[i]) over = true;
      var segs = ['s', 'h'].map(function (k) {
        if (m[k][cur]) now[k].push(crop.name);
        var h = '', a = 0, j;
        for (j = 1; j <= 13; j++) {
          if (j < 13 && m[k][j]) { if (!a) a = j; }
          else if (a) { h += '<span class="cs-' + k + '" style="grid-row:' + (over && k === 'h' ? 2 : 1) + ';grid-column:' + a + '/' + j + '" title="' + esc(c[k]) + '">' + (j - a > 1 ? esc(c[k]) : '<span class="visually-hidden">' + esc(c[k]) + '</span>') + '</span>'; a = 0; }
        }
        return h;
      }).join('');
      return (list.length > 1 ? '<div style="font-weight:700;font-size:13.5px;margin-bottom:3px">' + esc(crop.name) + '</div>' : '') + '<div class="cs-bar">' + segs + '</div>';
    }).join('');
    if (!any) return '';
    var mName = new Date(Date.UTC(2000, cur - 1, 1)).toLocaleDateString(LOC[lg], { month: 'long', timeZone: 'UTC' });
    var line = function (k) { return now[k].length ? '<div><span class="cs-chip cs-' + k + '">' + esc(c[k.toUpperCase()]) + '</span> ' + (list.length > 1 ? esc(now[k].join(', ')) : '') + '</div>' : ''; };
    var months = ''; for (var n = 1; n <= 12; n++) months += '<span' + (n === cur ? ' class="cs-cur"' : '') + '>' + esc(new Date(Date.UTC(2000, n - 1, 1)).toLocaleDateString(LOC[lg], { month: 'narrow', timeZone: 'UTC' }).toUpperCase()) + '</span>';
    return '<div class="cs-now"><b>' + esc(c.now.replace('{m}', mName)) + '</b>' + (line('s') + line('h') || '<span>' + esc(c.none) + '</span>') + '</div>' +
      '<div class="cs-months" aria-hidden="true">' + months + '</div>' + bars + '<p class="di-field-hint" style="margin:4px 0 12px">' + esc(c.how) + '</p>';
  }
  function cal(pid, cc, lg) {
    var t = T[lg];
    return get('data/es-crop-calendar.json').then(function (d) {
      var list = d.crops.filter(function (c) { return CAL[pid].indexOf(c.id) > -1 && c.places.ES; });
      var mon = []; for (var m = 0; m < 12; m++) mon.push(new Date(Date.UTC(2000, m, 1)).toLocaleDateString(LOC[lg], { month: 'short', timeZone: 'UTC' }).replace('.', ''));
      var h = list.map(function (c) {
        var p = c.places.ES, rows = ['s', 'f', 'h'].filter(function (k) { return p[k]; }).map(function (k) {
          var mx = 0, i; for (i = 1; i <= 12; i++) if ((p[k][i] || 0) > mx) mx = p[k][i];
          var cells = ''; for (i = 1; i <= 12; i++) { var v = p[k][i] || 0; cells += '<td title="' + esc(mon[i - 1] + ': ' + v + ' %') + '" style="text-align:center;padding:3px 0;font-size:10px;border:1px solid var(--border);background:' + (v ? 'rgba(47,107,74,' + (0.15 + 0.45 * v / mx).toFixed(2) + ')' : 'transparent') + '">' + (v ? Math.round(v) : '') + '</td>'; }
          return '<tr><th scope="row" style="text-align:left;font-size:11px;padding-right:4px;white-space:nowrap">' + esc(t[k]) + '</th>' + cells + '</tr>';
        }).join('');
        return rows ? (list.length > 1 ? '<div style="font-weight:700;font-size:13.5px;margin:10px 0 4px">' + esc(c.name) + '</div>' : '') + '<div style="overflow-x:auto" tabindex="0"><table style="border-collapse:collapse;width:100%;table-layout:auto"><tr><td></td>' + mon.map(function (x) { return '<th scope="col" style="font-size:10px;font-weight:600">' + esc(x.charAt(0).toUpperCase()) + '</th>'; }).join('') + '</tr>' + rows + '</table></div>' : '';
      }).join('');
      if (!h) return '<p class="di-movers-hint">' + esc(t.none) + '</p>';
      return '<p class="di-field-hint" style="margin:8px 0">' + esc(t.calHow.replace('{c}', d.campaign)) + ' (%).</p>' + calSimple(list, lg) + h + src(t, d.url, 'MAPA');
    });
  }
  function norm(s) { return String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim(); }
  function giList(pid) {
    var re = new RegExp(' (' + GIW[pid] + ') ');
    return get('data/gi/search.json').then(function (d) { return d.items.filter(function (i) { var n = ' ' + norm(i[0] + ' ' + i[1]) + ' '; return i[3] === 'fruitveg' && re.test(n) && !(pid === 'manzana' && / pommes? de terre /.test(n)); }).map(function (i) { return { n: i[0], c: d.cs[i[2]], t: d.ty[i[4]], s: i[6] }; }); });
  }
  function gi(pid, cc, lg) {
    if (pid === 'oliva') return oilBlock(cc, lg);
    var t = T[lg], root = GIR[lg];
    return Promise.all([giList(pid), get(root + '/index.html', true)]).then(function (a) {
      var L = a[0], m = /id="gi-cfg">([\s\S]*?)<\/script>/.exec(a[1]), cfg = m ? JSON.parse(m[1]) : { cs: [], detail: false, ty: {} };
      if (!L.length) return '<p class="di-movers-hint">' + esc(t.none) + '</p>';
      var folder = {}; cfg.cs.forEach(function (c) { folder[c[0]] = c[2]; });
      L.sort(function (x, y) { return (y.c === cc) - (x.c === cc) || x.n.localeCompare(y.n); });
      return '<p class="di-field-hint" style="margin:8px 0">' + esc(t.giHow) + '</p><ul style="margin:0;padding-left:18px;max-height:340px;overflow:auto" tabindex="0">' + L.map(function (x) {
        var f = folder[x.c], name = f ? '<a href="' + esc(root + '/' + f + '/' + (cfg.detail ? x.s + '/' : '#' + x.s)) + '">' + esc(x.n) + '</a>' : esc(x.n);
        return '<li style="margin:3px 0">' + name + ' <span class="di-movers-hint">' + esc((cfg.ty[x.t] || x.t) + ' · ' + cname(x.c, lg)) + '</span></li>';
      }).join('') + '</ul>';
    });
  }
  /* aceite de oliva: en el registro va junto a mantequillas y aceites de semillas; el resto de la categoria es de oliva. Muchos nombres no dicen "aceite" (Baena, Siurana) */
  var NOTOLIVE = / (mantequilla|mantega|manteiga|beurre|burro|butter|boter|sviests|smor|maslo|creme|lard|lardo|slanina|essentielle|kurbiskernol|leinol|argan|noix|pumpkin|seed|bucno|bucino|tokmagolaj) /;
  var OLIVES = / (aceituna|aceitunas|olive|olives|olivas|elia|elies|azeitona|azeitonas|zeytin|zeytini) /;
  var CCAA = { AN: 'Andalucía', AR: 'Aragón', AS: 'Asturias', IB: 'Illes Balears', CN: 'Canarias', CB: 'Cantabria', CM: 'Castilla-La Mancha', CL: 'Castilla y León', CT: 'Cataluña', VC: 'Comunitat Valenciana', EX: 'Extremadura', GA: 'Galicia', MD: 'Madrid', MC: 'Murcia', NC: 'Navarra', PV: 'País Vasco', RI: 'La Rioja' };
  function flag(c) { var i = c === 'EL' ? 'GR' : c === 'UK' ? 'GB' : c; return /^[A-Z]{2}$/.test(i) ? String.fromCodePoint(127397 + i.charCodeAt(0), 127397 + i.charCodeAt(1)) : ''; }
  function oilBlock(cc, lg) {
    var t = T[lg], root = GIR[lg];
    return Promise.all([get('data/gi/search.json'), get(root + '/index.html', true)]).then(function (a) {
      var d = a[0], m = /id="gi-cfg">([\s\S]*?)<\/script>/.exec(a[1]), cfg = m ? JSON.parse(m[1]) : { cs: [], detail: false, ty: {} };
      var folder = {}; cfg.cs.forEach(function (c) { folder[c[0]] = c[2]; });
      var by = {}, mesa = [], n = 0;
      d.items.forEach(function (i) {
        var name = ' ' + norm(i[0] + ' ' + i[1]) + ' ', x = { n: i[0], tr: i[1], c: d.cs[i[2]], t: d.ty[i[4]], y: i[5], s: i[6] };
        if (i[3] === 'oil' && !NOTOLIVE.test(name)) { (by[x.c] = by[x.c] || []).push(x); n++; }
        else if (i[3] === 'fruitveg' && OLIVES.test(name)) mesa.push(x);
      });
      var cs = Object.keys(by).sort(function (x, y) { return (y === cc) - (x === cc) || by[y].length - by[x].length || cname(x, lg).localeCompare(cname(y, lg)); });
      var item = function (x, extra, withC) {
        var f = folder[x.c], lab = x.tr && x.tr !== x.n && !/^[\u0000-\u024f]+$/.test(x.n) ? x.tr + ' · ' + x.n : x.n;
        var a = f ? '<a href="' + esc(root + '/' + f + '/' + (cfg.detail ? x.s + '/' : '#' + x.s)) + '">' + esc(lab) + '</a>' : esc(lab);
        var web = extra && extra.u ? ' · <a href="https://' + esc(extra.u) + '" target="_blank" rel="noopener noreferrer">' + esc(t.web) + '</a>' : '';
        return '<li style="margin:5px 0">' + a + ' <span class="di-movers-hint">' + esc((cfg.ty[x.t] || x.t) + (x.y ? ' · ' + x.y : '') + (withC ? ' · ' + cname(x.c, lg) : '')) + web + '</span></li>';
      };
      var ul = function (h) { return '<ul style="margin:4px 0 8px;padding-left:18px">' + h + '</ul>'; };
      var grp = function (key, title, open) { return '<details data-oil="' + esc(key) + '"' + (open ? ' open' : '') + ' style="border-top:1px solid var(--border);padding:8px 0"><summary style="cursor:pointer;font-weight:700">' + title + '</summary><div class="oil-list"><p class="di-movers-hint">' + esc(t.load) + '</p></div></details>'; };
      var first = by[cc] ? cc : '';
      var h = '<p class="di-field-hint" style="margin:8px 0">' + esc(t.oilSum.replace('{n}', n).replace('{c}', cs.length)) + ' ' + esc(t.oilHow) + '</p>' +
        cs.map(function (c) { return grp(c, flag(c) + ' ' + esc(cname(c, lg)) + ' · ' + by[c].length, c === first); }).join('') +
        (mesa.length ? grp('mesa', '🫒 ' + esc(t.table) + ' · ' + mesa.length, false) : '');
      var box = document.createElement('div'); box.innerHTML = h;
      var fill = function (g) {
        if (g.getAttribute('data-done')) return; g.setAttribute('data-done', '1');
        var k = g.getAttribute('data-oil'), el = g.querySelector('.oil-list'), L = (k === 'mesa' ? mesa : by[k]).slice().sort(function (x, y) { return x.n.localeCompare(y.n); });
        if (k === 'mesa') { el.innerHTML = ul(L.map(function (x) { return item(x, null, true); }).join('')); return; }
        get('data/gi/' + k + '.json').then(function (j) { return j; }, function () { return {}; }).then(function (j) {
          var ex = {}; (j.food || []).forEach(function (e) { ex[e.s] = { u: e.g && e.g.u, r: e.r }; });
          if (k !== 'ES') { el.innerHTML = ul(L.map(function (x) { return item(x, ex[x.s]); }).join('')); return; }
          var reg = {}; L.forEach(function (x) { var r = ex[x.s] && ex[x.s].r, key = r && r.length === 1 && CCAA[r[0]] ? CCAA[r[0]] : r && r.length > 1 ? r.map(function (c) { return CCAA[c] || c; }).join(' y ') : t.noReg; (reg[key] = reg[key] || []).push(x); });
          el.innerHTML = Object.keys(reg).sort(function (x, y) { return (x === t.noReg) - (y === t.noReg) || reg[y].length - reg[x].length || x.localeCompare(y); }).map(function (r) { return '<p style="margin:8px 0 0;font-size:13.5px;font-weight:600">' + esc(r) + ' · ' + reg[r].length + '</p>' + ul(reg[r].map(function (x) { return item(x, ex[x.s]); }).join('')); }).join('');
        });
      };
      Array.prototype.forEach.call(box.querySelectorAll('details[data-oil]'), function (g) { g.addEventListener('toggle', function () { if (g.open) fill(g); }); if (g.open) fill(g); });
      return box;
    });
  }
  var FN = { prod: prod, cal: cal, gi: gi };
  function has(kind, pid, cc) { return kind === 'prod' ? !!PROD[pid] : kind === 'cal' ? cc === 'ES' && !!CAL[pid] : !!GIW[pid] || pid === 'oliva'; }
  function html(pid, cc, lg) {
    var t = T[lg] || T.es; lg = T[lg] ? lg : 'es';
    return ['prod', 'cal', 'gi'].filter(function (k) { return has(k, pid, cc); }).map(function (k) {
      return '<section class="di-card ps-rm wp-card gb-card vg-card"><details class="px-blk" data-px="' + k + '" data-pid="' + pid + '" data-cc="' + esc(cc || '') + '" data-lg="' + lg + '"><summary><h2 class="ps-rm-h" style="display:inline">' + esc(k === 'gi' && pid === 'oliva' ? t.oil : t[k]) + '</h2></summary><div class="px-body"><p class="di-movers-hint">' + esc(t.load) + '</p></div></details></section>';
    }).join('');
  }
  function bind(root) {
    Array.prototype.forEach.call(root.querySelectorAll('details.px-blk'), function (d) {
      if (d.getAttribute('data-bound')) return; d.setAttribute('data-bound', '1');
      d.addEventListener('toggle', function () {
        if (!d.open || d.getAttribute('data-done')) return; d.setAttribute('data-done', '1');
        var b = d.querySelector('.px-body');
        FN[d.getAttribute('data-px')](d.getAttribute('data-pid'), d.getAttribute('data-cc'), d.getAttribute('data-lg')).then(function (h) { if (typeof h === 'string') b.innerHTML = h; else { b.innerHTML = ''; b.appendChild(h); } }, function () { d.removeAttribute('data-done'); b.innerHTML = '<p class="di-movers-hint">' + esc(T[d.getAttribute('data-lg')].none) + '</p>'; });
      });
    });
  }
  global.DIProductExtra = { html: html, bind: bind };
})(window);
