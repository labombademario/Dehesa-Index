/* Dehesa Index — respuestas del buscador, parte 3 (js/answers.js es la 1 y js/answers-more.js la 2). ES5, navegador y Node, sin librerías ni IA externa.
   1) Regiones fuera de España: ganado, cultivos, lluvia y precio de la tierra por región, estado o provincia, y qué región de un país tiene o produce más.
   2) Comercio de un producto a un destino: «cerdo de España a China», «a quién vende Francia el trigo», «de dónde importa Alemania el maíz».
   Reglas: cada cifra sale tal cual de un fichero ya publicado, en la unidad de su fuente (sin convertir), con su periodo y su cita. Si no hay dato de esa región o ese destino, se dice;
   nunca se pone el de otro sitio. Si queda una palabra que no se entiende, no se responde. */
(function (root) {
  'use strict';
  var P2 = null, LI = { es: 0, en: 1, fr: 2, it: 3 }, RLI = { en: 0, es: 1, fr: 2, it: 3 };
  function L(a, lang) { return a[LI[lang] || 0] || a[0]; }
  function set(s) { var o = {}; s.split(' ').forEach(function (w) { if (w) o[w] = 1; }); return o; }
  function fmt(s, o) { return s.replace(/\{(\w+)\}/g, function (m, k) { return o[k] !== undefined ? o[k] : m; }); }
  function last(a) { return a && a.length ? a[a.length - 1] : null; }
  function RN() { return root.DehesaRegionNames || null; }

  /* ---------- países: nombre en los cuatro idiomas -> ISO2 (con UK y EL, como en el resto de la web) ---------- */
  var CTRY = null, EXTRA = { US: 'eeuu|ee uu|usa|us|estados unidos|etats unis|stati uniti|u s', UK: 'uk|gran bretana|great britain|grande bretagne|gran bretagna|inglaterra|england|angleterre|inghilterra', NL: 'holanda|holland|hollande|olanda', KR: 'corea|corea del sur|south korea|coree|coree du sud|corea del sud|korea', CZ: 'republica checa|czech republic|republique tcheque|repubblica ceca', AE: 'emiratos|emirates|emirats|emirati', SA: 'arabia saudi|arabia saudita|saudi arabia', RU: 'rusia|russia|russie', TR: 'turquia|turkey|turquie|turchia', VN: 'vietnam', CN: 'china|chine|cina', EL: 'grecia|greece|grece', CI: 'costa de marfil|ivory coast', HK: 'hong kong' };
  // adjetivos: dicen de quién es el producto («cerdo español», «French wheat»)
  var ADJ = { ES: 'espanol|espanola|espanoles|espanolas|spanish|espagnol|espagnole|espagnols|espagnoles|spagnolo|spagnola|spagnoli|spagnole', FR: 'frances|francesa|franceses|francesas|french|francais|francaise|francaises|francese|francesi', IT: 'italiano|italiana|italianos|italianas|italian|italien|italienne|italiens|italiennes|italiani|italiane', DE: 'aleman|alemana|alemanes|alemanas|german|allemand|allemande|allemands|allemandes|tedesco|tedesca|tedeschi|tedesche', PT: 'portugues|portuguesa|portugueses|portuguesas|portuguese|portugais|portugaise|portoghese|portoghesi', US: 'estadounidense|estadounidenses|americano|americana|american|americain|americaine|americains|americaines|statunitense|statunitensi', PL: 'polaco|polaca|polacos|polacas|polish|polonais|polonaise|polacco|polacca|polacchi', NL: 'holandes|holandesa|holandeses|dutch|neerlandais|neerlandaise|olandese|olandesi', DK: 'danes|danesa|daneses|danish|danois|danoise|danesi', IE: 'irlandes|irlandesa|irish|irlandais|irlandaise', UK: 'britanico|britanica|british|britannique|britannico', AU: 'australiano|australiana|australian|australien|australienne', CL: 'chileno|chilena|chilenos|chilean|chilien|chilienne|cileno' };
  function countries(H) {
    if (CTRY) return CTRY;
    var o = {}, A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', skip = set('RE GG JE IM DD FX BU SU YU TP ZR AN CS NH DY HV RH VD YD FQ JT MI NQ NT PC PU PZ WK QU UK EU UN XA XB EZ')   /* códigos retirados: «DD» también se llama Alemania */, add = function (al, c) { al = H.norm(al); if (al.length > 1 && !o[al]) o[al] = c; };
    Object.keys(EXTRA).forEach(function (c) { EXTRA[c].split('|').forEach(function (a) { add(a, c); }); });
    ['es', 'en', 'fr', 'it'].forEach(function (l) { var dn; try { dn = new Intl.DisplayNames([l], { type: 'region' }); } catch (e) { return; } for (var i = 0; i < 26; i++) for (var j = 0; j < 26; j++) { var c = A.charAt(i) + A.charAt(j), x = null; if (skip[c]) continue; try { x = dn.of(c); } catch (e) { x = null; } if (x && x !== c) add(x, c === 'GB' ? 'UK' : c === 'GR' ? 'EL' : c); } });
    CTRY = { map: o, keys: Object.keys(o).sort(function (a, b) { return b.length - a.length; }) }; return CTRY;
  }
  function iso(c) { return c === 'GB' ? 'UK' : c === 'GR' ? 'EL' : c; }
  function cname(c, lang) { try { var k = c === 'UK' ? 'GB' : c === 'EL' ? 'GR' : c, r = new Intl.DisplayNames([lang], { type: 'region' }).of(k); return r && r !== k ? r : c; } catch (e) { return c; } }
  // todos los países nombrados, en orden, con la palabra que llevan delante; n queda sin ellos
  var PREP = set('a al to vers verso hacia para aux en in au agli alla ai agl negli de del desde from depuis des du d da dal dai dall dalla dagli of della degli dell');
  function mentions(n, H, adj) {
    var C = countries(H), out = [], m;
    C.keys.forEach(function (a) { while ((m = n.indexOf(' ' + a + ' ')) >= 0) { var before = n.slice(0, m).trim().split(' '), k = before.length - 1, p = before[k]; while (k > 0 && /^(la|los|las|el|the|les|l|le|gli|i|il)$/.test(p)) p = before[--k]; out.push({ c: C.map[a], pos: m, prep: PREP[p] ? p : '' }); n = n.slice(0, m + 1) + new Array(a.length + 1).join('#') + n.slice(m + a.length + 1); } });
    if (adj) Object.keys(ADJ).forEach(function (c) { ADJ[c].split('|').forEach(function (a) { var k = n.indexOf(' ' + a + ' '); if (k >= 0) { out.push({ c: c, pos: k, prep: '', adj: true }); n = n.slice(0, k + 1) + new Array(a.length + 1).join('#') + n.slice(k + a.length + 1); } }); });
    out.sort(function (a, b) { return a.pos - b.pos; });
    return { list: out, n: (' ' + n.replace(/#+/g, ' ') + ' ').replace(/ +/g, ' ') };
  }

  /* ---------- textos ---------- */
  var T = {
    es: { heads: 'cabezas', kheads: 'mil cabezas', prev: 'un año antes', year: 'año', open: 'Ver {c}', area: 'Superficie', prod: 'Producción', mostL: 'Dónde hay más', mostP: 'Dónde se produce más', mostA: 'Dónde hay más superficie', none: 'No tenemos {p} por región en {c}.', noneR: 'No hay dato publicado de {p} en {r}.', someR: 'Dato de {n} de las {m} regiones: las demás no lo publican para ese año.', old: 'Es el último dato por región publicado; no hay uno más reciente.', eu: 'Dato por región de Eurostat, en miles, tal como lo publica.', rain: 'Lluvia', temp: 'Temperatura media', normal: 'frente a lo normal', norm: 'Normal del mes ({b})', dep: 'Media de las estaciones de Météo-France de cada departamento.', deps: 'departamentos', range: 'de {a} a {b}', noRain: 'No tenemos la lluvia de {r} como media de la región.', land: 'Precio de la tierra', landAll: 'media de la región', landDep: 'Precio medio de tierras y prados libres por departamento.', cropL: 'Buena tierra: {v}', wheatD: 'Trigo duro', milk: 'Producción de leche', nat: 'No publicamos {p} por región en {r}. Este es el precio de {c}.', natNo: 'No hay un precio publicado de {p} en {r}.', acre: 'acres',
      expT: 'Exportaciones de {p} de {a}', impT: 'Importaciones de {p} de {a}', exp: 'Exportaciones de {p} de {a} a {b}', imp: 'Importaciones de {p} de {a} desde {b}', dst: 'A quién vende {a}: {p}', src: 'A quién compra {a}: {p}', sh: '{v} % del total exportado', shI: '{v} % del total importado', tot: 'Total', noPart: '{b} no está entre los {n} principales destinos publicados. Estos son los primeros.', noPartI: '{b} no está entre los {n} principales orígenes publicados. Estos son los primeros.', noTrade: 'No tenemos el comercio de {p} de {a} por país.', guess: 'He supuesto que preguntas por {a}. Puedes decir otro país.', flip: 'No tenemos los datos de {x}. Es el mismo comercio visto desde {a}.', val: 'Valor de la mercancía según la fuente oficial, no toneladas.', openT: 'Ver el comercio de {a}', ltm: '12 meses hasta {d}', mil: 'millones de {u}', world: '% del total' },
    en: { heads: 'head', kheads: 'thousand head', prev: 'a year earlier', year: 'year', open: 'See {c}', area: 'Area', prod: 'Production', mostL: 'Where there are most', mostP: 'Where most is produced', mostA: 'Largest area', none: 'We have no {p} by region for {c}.', noneR: 'No {p} figure is published for {r}.', someR: 'Figures for {n} of the {m} regions: the others do not publish that year.', old: 'This is the latest regional figure published; there is none more recent.', eu: 'Eurostat regional figure, in thousands, as published.', rain: 'Rainfall', temp: 'Mean temperature', normal: 'versus normal', norm: 'Normal for the month ({b})', dep: 'Average of the Météo-France stations in each département.', deps: 'départements', range: 'from {a} to {b}', noRain: 'We do not have a region-wide rainfall average for {r}.', land: 'Farmland price', landAll: 'region average', landDep: 'Average price of vacant land and meadows by département.', cropL: 'Good land: {v}', wheatD: 'Durum wheat', milk: 'Milk production', nat: 'We do not publish {p} by region for {r}. This is the price for {c}.', natNo: 'There is no published {p} price for {r}.', acre: 'acres',
      expT: 'Exports of {p} from {a}', impT: 'Imports of {p} into {a}', exp: 'Exports of {p} from {a} to {b}', imp: 'Imports of {p} into {a} from {b}', dst: 'Who {a} sells to: {p}', src: 'Who {a} buys from: {p}', sh: '{v}% of total exports', shI: '{v}% of total imports', tot: 'Total', noPart: '{b} is not among the {n} main destinations published. These are the largest.', noPartI: '{b} is not among the {n} main sources published. These are the largest.', noTrade: 'We do not have {p} trade by country for {a}.', guess: 'I assumed you mean {a}. You can name another country.', flip: 'We do not have figures for {x}. This is the same trade seen from {a}.', val: 'Value of the goods in the official source, not tonnes.', openT: 'See trade of {a}', ltm: '12 months to {d}', mil: 'million {u}', world: '% of the total' },
    fr: { heads: 'têtes', kheads: 'milliers de têtes', prev: 'un an plus tôt', year: 'année', open: 'Voir {c}', area: 'Surface', prod: 'Production', mostL: 'Où il y en a le plus', mostP: 'Où l’on produit le plus', mostA: 'Plus grandes surfaces', none: 'Nous n’avons pas {p} par région : {c}.', noneR: 'Pas de donnée publiée pour {p} : {r}.', someR: 'Données de {n} régions sur {m} : les autres ne les publient pas pour cette année.', old: 'C’est la dernière donnée régionale publiée ; il n’y en a pas de plus récente.', eu: 'Donnée régionale d’Eurostat, en milliers, telle que publiée.', rain: 'Pluie', temp: 'Température moyenne', normal: 'par rapport à la normale', norm: 'Normale du mois ({b})', dep: 'Moyenne des stations Météo-France de chaque département.', deps: 'départements', range: 'de {a} à {b}', noRain: 'Nous n’avons pas la pluie moyenne de toute la région : {r}.', land: 'Prix des terres', landAll: 'moyenne de la région', landDep: 'Prix moyen des terres et prés libres par département.', cropL: 'Bonnes terres : {v}', wheatD: 'Blé dur', milk: 'Production de lait', nat: 'Nous ne publions pas {p} par région ({r}). Voici le prix : {c}.', natNo: 'Pas de prix publié pour {p} : {r}.', acre: 'acres',
      expT: 'Exportations de {p} : {a}', impT: 'Importations de {p} : {a}', exp: 'Exportations de {p} : {a} vers {b}', imp: 'Importations de {p} : {a} depuis {b}', dst: 'À qui vend {a} : {p}', src: 'À qui achète {a} : {p}', sh: '{v} % du total exporté', shI: '{v} % du total importé', tot: 'Total', noPart: '{b} n’est pas parmi les {n} principales destinations publiées. Voici les premières.', noPartI: '{b} n’est pas parmi les {n} principales origines publiées. Voici les premières.', noTrade: 'Nous n’avons pas le commerce de {p} par pays : {a}.', guess: 'J’ai supposé qu’il s’agit de : {a}. Vous pouvez indiquer un autre pays.', flip: 'Nous n’avons pas les données de : {x}. C’est le même commerce vu depuis : {a}.', val: 'Valeur des marchandises selon la source officielle, pas des tonnes.', openT: 'Voir le commerce : {a}', ltm: '12 mois jusqu’à {d}', mil: 'millions de {u}', world: '% du total' },
    it: { heads: 'capi', kheads: 'mila capi', prev: 'un anno prima', year: 'anno', open: 'Vedi {c}', area: 'Superficie', prod: 'Produzione', mostL: 'Dove ce ne sono di più', mostP: 'Dove si produce di più', mostA: 'Superfici maggiori', none: 'Non abbiamo {p} per regione: {c}.', noneR: 'Nessun dato pubblicato per {p}: {r}.', someR: 'Dati di {n} regioni su {m}: le altre non li pubblicano per quell’anno.', old: 'È l’ultimo dato regionale pubblicato; non ce n’è uno più recente.', eu: 'Dato regionale di Eurostat, in migliaia, come pubblicato.', rain: 'Pioggia', temp: 'Temperatura media', normal: 'rispetto alla norma', norm: 'Norma del mese ({b})', dep: 'Media delle stazioni di Météo-France di ogni dipartimento.', deps: 'dipartimenti', range: 'da {a} a {b}', noRain: 'Non abbiamo la pioggia media di tutta la regione: {r}.', land: 'Prezzo dei terreni', landAll: 'media della regione', landDep: 'Prezzo medio di terreni e prati liberi per dipartimento.', cropL: 'Terreni buoni: {v}', wheatD: 'Grano duro', milk: 'Produzione di latte', nat: 'Non pubblichiamo {p} per regione ({r}). Questo è il prezzo: {c}.', natNo: 'Nessun prezzo pubblicato per {p}: {r}.', acre: 'acri',
      expT: 'Esportazioni di {p}: {a}', impT: 'Importazioni di {p}: {a}', exp: 'Esportazioni di {p}: {a} verso {b}', imp: 'Importazioni di {p}: {a} da {b}', dst: 'A chi vende {a}: {p}', src: 'Da chi compra {a}: {p}', sh: '{v} % del totale esportato', shI: '{v} % del totale importato', tot: 'Totale', noPart: '{b} non è tra le {n} principali destinazioni pubblicate. Queste sono le prime.', noPartI: '{b} non è tra le {n} principali origini pubblicate. Queste sono le prime.', noTrade: 'Non abbiamo il commercio di {p} per paese: {a}.', guess: 'Ho supposto che si tratti di: {a}. Puoi indicare un altro paese.', flip: 'Non abbiamo i dati di: {x}. È lo stesso commercio visto da: {a}.', val: 'Valore delle merci secondo la fonte ufficiale, non tonnellate.', openT: 'Vedi il commercio: {a}', ltm: '12 mesi fino a {d}', mil: 'milioni di {u}', world: '% del totale' }
  };
  function tx(l) { return T[l] || T.es; }
  function dt(s, lang) { var p = String(s).split('-'); if (p.length < 2) return String(s); try { return new Date(Date.UTC(+p[0], +p[1] - 1, 1)).toLocaleDateString(lang, { month: 'long', year: 'numeric', timeZone: 'UTC' }); } catch (e) { return String(s); } }

  /* ================= 1. comercio por producto y destino ================= */
  // [nombre, palabras, códigos Comext, clave EE. UU., claves Reino Unido y Chile, claves Australia]
  var TP = [
    [['Carne de cerdo', 'Pork', 'viande porcine', 'carne suina'], 'carne de cerdo|cerdo|porcino|pork|pig meat|viande de porc|viande porcine|porc|carne di maiale|carne suina|maiale|suino', ['0203'], 'cerdo', ['0203'], null],
    [['Carne de vacuno', 'Beef', 'viande bovine', 'carne bovina'], 'carne de vacuno|carne de ternera|vacuno|ternera|beef|viande bovine|boeuf|carne bovina|manzo', ['0201', '0202'], 'vacuno', ['0201-0202'], ['011']],
    [['Carne de ovino y caprino', 'Sheep and goat meat', 'viande ovine et caprine', 'carne ovina e caprina'], 'carne de cordero|carne de ovino|cordero|ovino|lamb|sheep meat|sheepmeat|agneau|viande ovine|agnello|carne ovina', ['0204'], 'ovino', ['0204'], null],
    [['Carne de ave', 'Poultry meat', 'viande de volaille', 'carne avicola'], 'carne de ave|carne de pollo|pollo|aves|poultry|chicken|volaille|poulet|pollame', ['0207'], 'pollo', ['0207'], null],
    [['Carne', 'Meat', 'viande', 'carne'], 'carne|carnes|meat|viande|viandes|carni', ['02'], null, null, null], [['Animales vivos', 'Live animals', 'animaux vivants', 'animali vivi'], 'animales vivos|ganado vivo|live animals|animaux vivants|animali vivi', ['01'], null, ['01'], ['001']],
    [['Aceite de oliva', 'Olive oil', 'huile d’olive', 'olio d’oliva'], 'aceite de oliva|aceite|olive oil|huile d olive|olio di oliva|olio d oliva', ['1509'], 'aceite_oliva', ['1509'], null], [['Vino', 'Wine', 'vin', 'vino'], 'vino|vinos|wine|wines|vin|vins|vini', ['2204'], 'vino', ['2204'], null],
    [['Queso', 'Cheese', 'fromage', 'formaggio'], 'queso|quesos|cheese|fromage|fromages|formaggio|formaggi', ['0406'], 'queso', ['0406'], ['024']], [['Mantequilla', 'Butter', 'beurre', 'burro'], 'mantequilla|butter|beurre|burro', ['0405'], 'mantequilla', null, ['023']], [['Leche y nata', 'Milk and cream', 'lait et crème', 'latte e panna'], 'leche|milk|lait|latte', ['0401'], null, null, ['022']], [['Lácteos, huevos y miel', 'Dairy, eggs and honey', 'produits laitiers, œufs et miel', 'latticini, uova e miele'], 'lacteos|productos lacteos|dairy|produits laitiers|latticini', ['04'], 'lacteos', ['04'], null], [['Huevos', 'Eggs', 'œufs', 'uova'], 'huevos|huevo|eggs|oeufs|uova', ['0407'], 'huevos', null, ['025']],
    [["Tomate", "Tomato", "Tomate", "Pomodoro"], 'tomate|tomates|tomato|tomatoes|pomodoro|pomodori|jitomate', ['070200'], null, null, null],
    [["Pimiento", "Pepper", "Poivron", "Peperone"], 'pimiento|pimientos|pepper|peppers|poivron|poivrons|peperone|peperoni', ['070960'], null, null, null],
    [["Pepino", "Cucumber", "Concombre", "Cetriolo"], 'pepino|pepinos|cucumber|cucumbers|concombre|concombres|cetriolo|cetrioli', ['070700'], null, null, null],
    [["Calabacín", "Courgette", "Courgette", "Zucchina"], 'calabacin|calabacines|courgette|courgettes|zucchina|zucchine', ['070993'], null, null, null],
    [["Berenjena", "Aubergine", "Aubergine", "Melanzana"], 'berenjena|berenjenas|aubergine|aubergines|melanzana|melanzane', ['070930'], null, null, null],
    [["Lechuga", "Lettuce", "Laitue", "Lattuga"], 'lechuga|lechugas|lettuce|lettuces|laitue|laitues|lattuga|lattuge', ['070511-070519'], null, null, null],
    [["Escarola", "Endive (escarole)", "Scarole", "Scarola"], 'escarola|escarolas|endive escarole|endive escaroles|scarole|scaroles|scarola', ['070529'], null, null, null],
    [["Espinaca", "Spinach", "Épinard", "Spinacio"], 'espinaca|espinacas|spinach|spinaches|epinard|epinards|spinacio|spinacii', ['070970'], null, null, null],
    [["Col (repollo)", "Cabbage", "Chou", "Cavolo"], 'col repollo|coles repollo|cabbage|cabbages|chou|chous|cavolo|cavoli|col|coles|repollo', ['070490'], null, null, null],
    [["Coliflor", "Cauliflower", "Chou-fleur", "Cavolfiore"], 'coliflor|coliflores|cauliflower|cauliflowers|chou fleur|chous fleur|cavolfiore|cavolfiori|brocoli|brocolis|broccoli|broccolis|broccolo', ['070410'], null, null, null],
    [["Alcachofa", "Artichoke", "Artichaut", "Carciofo"], 'alcachofa|alcachofas|artichoke|artichokes|artichaut|artichauts|carciofo|carciofi', ['070991'], null, null, null],
    [["Espárrago", "Asparagus", "Asperge", "Asparago"], 'esparrago|esparragos|asparagus|asperge|asperges|asparago|asparagi', ['070920'], null, null, null],
    [["Cebolla", "Onion", "Oignon", "Cipolla"], 'cebolla|cebollas|onion|onions|oignon|oignons|cipolla|cipolle', ['070310'], null, null, null],
    [["Ajo", "Garlic", "Ail", "Aglio"], 'ajo|ajos|garlic|garlics|ail|ails|aglio|aglii', ['070320'], null, null, null],
    [["Puerro", "Leek", "Poireau", "Porro"], 'puerro|puerros|leek|leeks|poireau|poireaus|porro|porri', ['070390'], null, null, null],
    [["Zanahoria", "Carrot", "Carotte", "Carota"], 'zanahoria|zanahorias|carrot|carrots|carotte|carottes|carota|carote', ['070610'], null, null, null],
    [["Judía verde", "Green bean", "Haricot vert", "Fagiolino"], 'judia verde|judias verde|green bean|green beans|haricot vert|haricots vert|fagiolino|fagiolini|judias verdes', ['070820'], null, null, null],
    [["Guisante verde", "Green pea", "Petit pois", "Pisello"], 'guisante verde|guisantes verde|green pea|green peas|petit pois|petits pois|pisello|piselli', ['070810'], null, null, null],
    [["Champiñón", "Mushroom", "Champignon", "Champignon"], 'champinon|champinones|mushroom|mushrooms|champignon|champignons', ['070951'], null, null, null],
    [["Melón", "Melon", "Melon", "Melone"], 'melon|melones|melons|melone|meloni', ['080719'], null, null, null],
    [["Sandía", "Watermelon", "Pastèque", "Anguria"], 'sandia|sandias|watermelon|watermelons|pasteque|pasteques|anguria|angurie', ['080711'], null, null, null],
    [["Fresa", "Strawberry", "Fraise", "Fragola"], 'fresa|fresas|strawberry|strawberries|fraise|fraises|fragola|fragole', ['081010'], null, null, null],
    [["Manzana", "Apple", "Pomme", "Mela"], 'manzana|manzanas|apple|apples|pomme|pommes|mela|mele', ['080810'], null, null, null],
    [["Pera", "Pear", "Poire", "Pera"], 'peras|pear|pears|poire|poires|pera|pere', ['080830'], null, null, null],
    [["Melocotón", "Peach", "Pêche", "Pesca"], 'melocoton|melocotones|peach|peaches|peche|peches|pesce|nectarina|nectarinas|nectarine|nectarines|nettarina|nettarine|pesche|pesca', ['080930'], null, null, null],
    [["Albaricoque", "Apricot", "Abricot", "Albicocca"], 'albaricoque|albaricoques|apricot|apricots|abricot|abricots|albicocca|albicocce', ['080910'], null, null, null],
    [["Cereza", "Cherry", "Cerise", "Ciliegia"], 'cereza|cerezas|cherry|cherries|cerise|cerises|ciliegia|ciliegie', ['080929'], null, null, null],
    [["Ciruela", "Plum", "Prune", "Susina"], 'ciruela|ciruelas|plum|plums|susina|susine|prunes', ['080940'], null, null, null],
    [["Uva de mesa", "Table grape", "Raisin de table", "Uva da tavola"], 'uva de mesa|uvas de mesa|table grape|table grapes|raisin de table|raisins de table|uva da tavola|uve da tavola', ['080610'], null, null, null],
    [["Kiwi", "Kiwifruit", "Kiwi", "Kiwi"], 'kiwi|kiwis|kiwifruit|kiwifruits', ['081050'], null, null, null],
    [["Aguacate", "Avocado", "Avocat", "Avocado"], 'aguacate|aguacates|avocado|avocadoes|avocat|avocats|avocadi', ['080440'], null, null, null],
    [["Plátano", "Banana", "Banane", "Banana"], 'platano|platanos|banana|bananas|banane|bananes', ['080390'], null, null, null],
    [["Naranja", "Orange", "Orange", "Arancia"], 'naranja|naranjas|orange|oranges|arancia|arancie', ['080510'], null, null, null],
    [["Mandarina", "Mandarin", "Mandarine", "Mandarino"], 'mandarina|mandarinas|mandarin|mandarins|mandarine|mandarines|mandarino|mandarini|satsuma|satsumas|satsume', ['080521'], null, null, null],
    [["Clementina", "Clementine", "Clémentine", "Clementina"], 'clementina|clementinas|clementine|clementines', ['080522'], null, null, null],
    [["Limón", "Lemon", "Citron", "Limone"], 'limon|limones|lemon|lemons|citron|citrons|limone|limoni', ['080550'], null, null, null],
    [["Mango", "Mango", "Mangue", "Mango"], 'mango|mangos|mangoes|mangue|mangues|mangi', ['080450'], null, null, null],
    [["Caqui", "Persimmon", "Kaki", "Cachi"], 'caqui|caquis|persimmon|persimmons|kaki|kakis|cachi', ['081070'], null, null, null],
    [["Papaya", "Papaya", "Papaye", "Papaya"], 'papaya|papayas|papaye|papayes', ['080720'], null, null, null],
    [["Piña", "Pineapple", "Ananas", "Ananas"], 'pina|pinas|pineapple|pineapples|ananas', ['080430'], null, null, null],
    [["Almendra", "Almond", "Amande", "Mandorla"], 'almendra|almendras|almond|almonds|amande|amandes|mandorla|mandorle', ['080211-080212'], null, null, null],
    [["Avellana", "Hazelnut", "Noisette", "Nocciola"], 'avellana|avellanas|hazelnut|hazelnuts|noisette|noisettes|nocciola|nocciole', ['080221-080222'], null, null, null],
    [["Nuez", "Walnut", "Noix", "Noce"], 'nuez|nuezes|walnut|walnuts|noix|nueces|noci|noce', ['080231-080232'], null, null, null],
    [["Pistacho", "Pistachio", "Pistache", "Pistacchio"], 'pistacho|pistachos|pistachio|pistachioes|pistache|pistaches|pistacchio|pistacchii', ['080251-080252'], null, null, null],
    [["Arándano", "Blueberry", "Myrtille", "Mirtillo"], 'arandano|arandanos|blueberry|blueberries|myrtille|myrtilles|mirtillo|mirtilli|arandano rojo|arandanos rojo|cranberry|cranberries|canneberge|canneberges|mirtillo rosso|mirtilli rosso', ['081040'], null, null, null],
    [["Frambuesa", "Raspberry", "Framboise", "Lampone"], 'frambuesa|frambuesas|raspberry|raspberries|framboise|framboises|lampone|lamponi|moras|blackberry|blackberries|mure|mures', ['081020'], null, null, null],
    [["Grosella", "Currant", "Groseille", "Ribes"], 'grosella|grosellas|currant|currants|groseille|groseilles|ribes|grosella espinosa|grosellas espinosa|gooseberry|gooseberries|groseille a maquereau|groseilles a maquereau|uva spina|uve spina', ['081030'], null, null, null],
    [["Remolacha de mesa", "Beetroot", "Betterave rouge", "Barbabietola rossa"], 'remolacha de mesa|remolachas de mesa|beetroot|beetroots|betterave rouge|betteraves rouge|barbabietola rossa|barbabietole rossa|apionabo|apionabos|celeriac|celeriacs|celeri rave|celeris rave|sedano rapa|sedani rapa', ['070690'], null, null, null],
    [["Col de bruselas", "Brussels sprout", "Chou de bruxelles", "Cavolo di bruxelles"], 'col de bruselas|coles de bruselas|brussels sprout|brussels sprouts|chou de bruxelles|chous de bruxelles|cavolo di bruxelles|cavoli di bruxelles', ['070420'], null, null, null],
    [["Apio", "Celery", "Céleri", "Sedano"], 'apio|apios|celery|celeries|celeri|celeris|sedano|sedani', ['070940'], null, null, null],
    [['Higos', 'Figs', 'figues', 'fichi'], 'higos|higo|figs|fig|figues|figue|fichi|fico', ['080420'], null, null, null],
    [['Trigo', 'Wheat', 'blé', 'frumento'], 'trigo|wheat|ble|frumento|grano', ['1001'], 'trigo', ['1001'], ['041']], [['Cebada', 'Barley', 'orge', 'orzo'], 'cebada|barley|orge|orzo', ['1003'], 'cebada', ['1003'], ['043']], [['Maíz', 'Maize', 'maïs', 'mais'], 'maiz|corn|maize|mais', ['1005'], 'maiz', ['1005'], ['044']], [['Arroz', 'Rice', 'riz', 'riso'], 'arroz|rice|riz|riso', ['1006'], 'arroz', null, ['042']], [['Avena', 'Oats', 'avoine', 'avena'], 'avena|oats|avoine', ['1004'], 'avena', null, null], [['Centeno', 'Rye', 'seigle', 'segale'], 'centeno|rye|seigle|segale', ['1002'], 'centeno', null, null], [['Cereales', 'Cereals', 'céréales', 'cereali'], 'cereales|cereals|grains|cereali', ['10'], null, null, null],
    [['Soja (grano)', 'Soybeans', 'soja (graines)', 'soia (semi)'], 'soja|soybeans|soybean|soya|soia', ['1201'], 'soja', null, null], [['Colza', 'Rapeseed', 'colza', 'colza'], 'colza|rapeseed|canola', ['1205'], 'colza', null, null], [['Semillas oleaginosas', 'Oilseeds', 'oléagineux', 'semi oleosi'], 'oleaginosas|oilseeds|oleagineux|semi oleosi', ['12'], null, ['12'], ['222']],
    [['Azúcar', 'Sugar', 'sucre', 'zucchero'], 'azucar|sugar|sucre|zucchero', ['1701'], 'azucar', ['17'], ['061']], [['Patata', 'Potatoes', 'pommes de terre', 'patate'], 'patata|patatas|potatoes|potato|pommes de terre|patate', ['0701'], 'patata', null, null], [['Hortalizas', 'Vegetables', 'légumes', 'ortaggi'], 'hortalizas|verduras|verdura|vegetables|legumes|ortaggi|verdure', ['07'], null, ['07'], null], [['Fruta y frutos secos', 'Fruit and nuts', 'fruits et fruits à coque', 'frutta e frutta a guscio'], 'fruta|frutas|fruit|fruits|frutta', ['08'], 'fruta', ['08'], ['057']],
    [['Fertilizantes', 'Fertilisers', 'engrais', 'fertilizzanti'], 'fertilizantes|fertilizante|abonos|abono|fertilizers|fertilisers|fertilizer|engrais|fertilizzanti', ['31'], 'fertilizantes', ['31'], ['56']], [['Piensos y residuos alimentarios', 'Animal feed and food residues', 'aliments pour animaux', 'mangimi e residui alimentari'], 'piensos|pienso|animal feed|aliments pour animaux|mangimi', ['23'], null, null, null], [['Corcho', 'Cork', 'liège', 'sughero'], 'corcho|cork|liege|sughero', ['45'], null, null, null], [['Algodón', 'Cotton', 'coton', 'cotone'], 'algodon|cotton|coton|cotone', null, 'algodon', null, ['263']], [['Lana', 'Wool', 'laine', 'lana'], 'lana|wool|laine', null, null, null, ['268']], [['Sorgo', 'Sorghum', 'sorgho', 'sorgo'], 'sorgo|sorghum|sorgho', null, 'sorgo', null, null], [['Harina de soja', 'Soybean meal', 'tourteau de soja', 'farina di soia'], 'harina de soja|soybean meal|tourteau de soja|farina di soia', null, 'harina_soja', null, null]
  ];
  var TREP = set('BG CL LT PL RO SI AT CA LV PT IT DK MT NL HR UK FR CY SK EL DE HU LU FI IE SE ES US CZ BE EE AU');
  function tkeys(r, cc) { return cc === 'US' ? (r[3] ? [r[3]] : null) : cc === 'UK' || cc === 'CL' ? r[4] : cc === 'AU' ? r[5] : cc === 'CA' ? null : r[2]; }
  var EXPW = set('exportaciones exportacion exporta exportan exportar exportado exports export exported exporting exporte exportent exportations exportation esporta esportano esportazioni esportazione vende venden vendemos vender ventas venta sells sell sales sold vend vendent ventes vente vendono vendite vendita'), IMPW = set('importaciones importacion importa importan importar importado imports import imported importing importe importent importations importation importano importazioni importazione compra compran compramos comprar compras buys buy purchases achete achetent achats acquista acquistano acquisti comprano');
  var WHOW = / (a quien|a que pais|a que paises|a donde|adonde|de donde|quien|quienes|who|whom|where|to whom|which countries|what countries|a qui|qui|ou|d ou|vers quels pays|quels pays|a chi|chi|da dove|dove|quali paesi|destinos?|destinations?|destinazioni|clientes?|customers?|buyers?|compradores?|comprador|acheteurs?|clients?|acquirenti|proveedores?|suppliers?|fournisseurs?|fornitori|origenes?|sources?) /;
  var TFILL = set('desde depuis from dall dalla dagli dal dai dell agli alla alle allo ai negli nel vers destino destinos destination destinations destinazioni cliente clientes customer customers buyer buyers comprador compradores acheteur acheteurs client clients acquirenti proveedor proveedores supplier suppliers fournisseur fournisseurs fornitori origen origenes source sources quien quienes who whom qui chi donde adonde where ou dove hacia vers verso para nuestro nuestra our notre nostro valor value valeur valore comercio trade commerce commercio');

  function parseTrade(n0, lang, H) {
    var ws0 = n0.trim().split(' '), ex = ws0.some(function (w) { return EXPW[w]; }), im = ws0.some(function (w) { return IMPW[w]; }), who = WHOW.test(n0), M = mentions(n0, H, true), ls = M.list, n = M.n, best = null;
    if (/ (precio|precios|price|prices|prix|prezzo|prezzi|arancel|aranceles|tariff|tariffs|empresas|companies|mundo|mundial|world) /.test(n0)) return null;
    TP.forEach(function (r) { r[1].split('|').forEach(function (p) { if (n.indexOf(' ' + p + ' ') >= 0 && (!best || p.length > best.p.length)) best = { r: r, p: p }; }); }); if (!best) return null;
    n = n.replace(' ' + best.p + ' ', ' ');
    if (!ex && !im) { // «cerdo de España a China»: dos países, el primero con «de» y el segundo con «a»
      if (ls.length !== 2 || !/^(a|al|to|vers|verso|hacia|aux)$/.test(ls[1].prep) || !(ls[0].adj || /^(de|del|from|des|du|d|da|dall|dalla|of)$/.test(ls[0].prep))) return null; ex = true; }
    if (ls.length > 2 || !ls.length && !who) return null;
    if (P2._.left(n.trim().split(' '), [EXPW, IMPW, TFILL, P2._.RANK]).length) return null;
    var dir = ex && !im ? 'exp' : im && !ex ? 'imp' : null, S = null, P = null, guess = false, dst = function (m) { return /^(a|al|to|vers|verso|hacia|para|aux|agli|alla|ai|en|in|au|negli)$/.test(m.prep); }, adjs = ls.filter(function (m) { return m.adj; });
    if (!dir) return null;
    // «quién compra más aceite español»: compradores de España, o sea sus exportaciones
    if (dir === 'imp' && ls.length === 1 && adjs.length === 1 && / (quien|quienes|who|qui|chi|paises|countries|pays|paesi) /.test(n0)) { dir = 'exp'; S = adjs[0].c; }
    else if (ls.length === 2) {
      var a = ls[0], b = ls[1];
      if (adjs.length === 1) { S = adjs[0].c; P = (a.adj ? b : a).c; if (dir === 'imp') { S = (a.adj ? b : a).c; P = adjs[0].c; } }
      else if (dir === 'exp') { if (dst(a) && !dst(b)) { S = b.c; P = a.c; } else { S = a.c; P = b.c; } }
      else if (dst(b) && !dst(a)) { S = b.c; P = a.c; } else { S = a.c; P = b.c; }
    } else if (ls.length === 1) {
      var o = ls[0], def = { es: 'ES', en: 'US', fr: 'FR', it: 'IT' }[lang] || 'ES';
      if (dir === 'exp' && /^(a|al|to|vers|verso|hacia|para|agli|alla|ai)$/.test(o.prep) && !o.adj || dir === 'imp' && !TREP[o.c] && !o.adj) { S = def; P = o.c; guess = true; if (S === P) return null; } else S = o.c;
    } else { S = { es: 'ES', en: 'US', fr: 'FR', it: 'IT' }[lang] || 'ES'; guess = true; }
    if (S === P) return null;
    // sin destino ni «a quién», las materias primas de los grandes países ya las responde el balance del USDA (en toneladas)
    if (!P && !who && !guess && set('US CA CN BR AR IN UA RU MX')[S]) return null;
    return { k: 'trade', p: best.r, dir: dir, s: S, d: P, guess: guess, tot: !P && !who };
  }
  var TSRC = { US: 'usda_fas_gats', UK: 'hmrc_uktradeinfo', CL: 'odepa_chile', AU: 'abs', CA: 'statcan' };
  function money(v, u, lang, H) { var c = String(u).replace(/ million$/, ''), d = v >= 100 ? 0 : v >= 1 ? 1 : 2; return { v: H.nf(v, lang, d), u: fmt(tx(lang).mil, { u: c === 'EUR' && lang !== 'en' ? '€' : c }) }; }
  function rTrade(I, lang, H) {
    var t = tx(lang), pn = L(I.p[0], lang).replace(/^./, function (c) { return c.toUpperCase(); }), low = pn.charAt(0).toLowerCase() + pn.slice(1), S = I.s, D = I.d, dir = I.dir, flip = null;
    if (!tkeys(I.p, TREP[S] ? S : 'ES') || !TREP[S]) { if (D && TREP[D] && tkeys(I.p, D)) { flip = S; S = D; D = flip; dir = dir === 'exp' ? 'imp' : 'exp'; } }
    var keys = TREP[S] && tkeys(I.p, S), sn = cname(S, lang), dn = D && cname(D, lang), page = { href: H.href('comercio-pais.html?c=' + S + (dir === 'imp' ? '&f=imp' : '') + (keys ? '&p=' + encodeURIComponent(keys[0]) : '')), label: fmt(t.openT, { a: sn }) }, hd = D ? fmt(dir === 'exp' ? t.exp : t.imp, { p: low, a: sn, b: dn }) : fmt(I.tot ? (dir === 'exp' ? t.expT : t.impT) : dir === 'exp' ? t.dst : t.src, { a: sn, p: low });
    hd = hd.charAt(0).toUpperCase() + hd.slice(1);
    var no = function () { return { kind: 'more', heading: hd, cards: [], notes: [fmt(t.noTrade, { p: low, a: sn })], link: { href: H.href(TREP[S] ? 'comercio-pais.html?c=' + S : 'exportaciones.html'), label: fmt(t.openT, { a: sn }) } }; };
    if (!keys) return Promise.resolve(no());
    return H.json('views/trade-products/' + S + '.json').then(function (d) {
      var R = d && d.reporters && d.reporters[S], cards = [], notes = [], y = d && last(d.years); if (!R) return no();
      var ltm = /^LTM (\d+)\/(\d+)$/.exec(y), per = ltm ? ltm[2] + '-' + ltm[1] : String(y), perT = ltm ? fmt(t.ltm, { d: dt(per, lang) }) : String(y), i = d.years.length - 1;
      keys.forEach(function (k) {
        var x = R[k] && R[k][dir]; if (!x || !x.partners || !x.partners.length) return;
        var nm = keys.length > 1 ? L({ '0201': ['fresca o refrigerada', 'fresh or chilled', 'fraîche ou réfrigérée', 'fresca o refrigerata'], '0202': ['congelada', 'frozen', 'congelée', 'congelata'] }[k] || [k], lang) : '', W = x.world && x.world[i], base = { sid: TSRC[S] || 'eurostat_comext', period: per, dateTxt: perT, source: d.source.name, href: page.href, kv: true, ti: nm };
        var ps = x.partners.filter(function (p) { return p.v && p.v[i] != null; }).sort(function (a, b) { return b.v[i] - a.v[i]; }), hit = D && ps.filter(function (p) { return iso(p.c) === D; })[0], m;
        if (hit) {
          m = money(hit.v[i], d.unit, lang, H); base.title = hd + (nm ? ' (' + nm + ')' : ''); base.big = m.v; base.bigUnit = m.u; base.lines = []; if (i > 0 && hit.v[i - 1] != null) base.lines.push(t.prev + ': ' + money(hit.v[i - 1], d.unit, lang, H).v);
          if (W && S !== 'US') base.lines.push(fmt(dir === 'exp' ? t.sh : t.shI, { v: H.nf(100 * hit.v[i] / W, lang, 1) })); base.raw = [{ k: k + '|' + hit.c, v: hit.v[i] }]; cards.push(base);
        } else {
          if (D) { var s0 = fmt(dir === 'exp' ? t.noPart : t.noPartI, { b: dn, n: x.partners.length }); if (notes.indexOf(s0) < 0) notes.push(s0); }
          var rows = ps.slice(0, 5); if (!rows.length) return; m = money(rows[0].v[i], d.unit, lang, H); base.title = pn + (nm ? ' (' + nm + ')' : '') + ' · ' + m.u; base.big = cname(iso(rows[0].c), lang); base.bigUnit = '';
          if (I.tot && W && S !== 'US') { base.title = hd + (nm ? ' (' + nm + ')' : ''); base.big = money(W, d.unit, lang, H).v; base.bigUnit = m.u; }
          base.lines = rows.map(function (p, j) { return (['🥇', '🥈', '🥉'][j] || (j + 1) + '.') + ' ' + cname(iso(p.c), lang) + ': ' + money(p.v[i], d.unit, lang, H).v + (W && S !== 'US' ? ' (' + H.nf(100 * p.v[i] / W, lang, 0) + ' %)' : ''); }); base.raw = rows.map(function (p) { return { k: k + '|' + p.c, v: p.v[i] }; }); if (I.tot && W && S !== 'US') base.total = W; cards.push(base);
        }
      });
      if (!cards.length) return no();
      if (flip) notes.push(fmt(t.flip, { x: cname(flip, lang), a: sn })); if (I.guess && !flip) notes.push(fmt(t.guess, { a: sn })); notes.push(t.val);
      return { kind: 'more', heading: hd, cards: cards, notes: notes, link: page };
    });
  }

  /* ================= 2. regiones fuera de España ================= */
  var LOCAL = { DE: { BY: 'bayern', NI: 'niedersachsen', HE: 'hessen', SN: 'sachsen', TH: 'thueringen|thuringen', RP: 'rheinland pfalz', NW: 'nordrhein westfalen|renania del norte', ST: 'sachsen anhalt', MV: 'mecklenburg vorpommern' }, FR: { PAC: 'paca|provenza|provence', BFC: 'borgona|bourgogne|burgundy|borgogna', ARA: 'auvernia|auvergne', CVL: 'centre val de loire' }, IT: { TAA: 'trentino', FVG: 'friuli', EMR: 'emilia', VDA: 'valle d aosta', PUG: 'puglia', LOM: 'lombardia' }, PL: { MZ: 'mazowieckie|mazowsze', WP: 'wielkopolskie|wielkopolska', PD: 'podlaskie', LD: 'lodzkie', MA: 'malopolskie', DS: 'dolnoslaskie', LU: 'lubelskie' }, UK: { UKN: 'irlanda del norte|northern ireland|irlande du nord|irlanda del nord' }, AU: { NSW: 'nsw' }, PT: { ALE: 'alentejo' }, NL: { FR: 'friesland' }, US: { DC: 'washington dc' } };
  var GENW = set('norte north nord sur south sud este east est oeste west ouest ovest centro centre centrale central center southern northern eastern western northeast northwest southeast southwest northeastern northwestern southeastern southwestern noreste noroeste sureste sudeste suroeste nordeste nordest nordovest sudest sudovest capital capitale region regione de del of the y and et e la midlands great gran grand grande plain');
  var NEEDC = set('flores florida durazno colonia salto rocha rivera salta chaco marche marches marcas soriano artigas maine georgia victoria pomerania luxembourg luxemburgo lussemburgo hesse'), PRI = 'US FR IT DE UK CA AU PT PL NL BE AT CH IE DK EL HU RO CZ SE FI HR BG SK LT SI AR UY CL'.split(' '), RIX = null;
  function regionIndex(H) {
    if (RIX) return RIX; var N = RN(), o = {}; if (!N) return null;
    var add = function (al, c, r) { al = H.norm(String(al).replace(/\(.*?\)/g, ' ')); if (al.length < 3) return; (o[al] || (o[al] = [])).push([c, r]); };
    Object.keys(N).forEach(function (c) { if (c === 'ES') return; Object.keys(N[c]).forEach(function (r) { N[c][r].split('|').forEach(function (a) { add(a, c, r); }); }); });
    Object.keys(LOCAL).forEach(function (c) { Object.keys(LOCAL[c]).forEach(function (r) { LOCAL[c][r].split('|').forEach(function (a) { add(a, c, r); }); }); });
    RIX = { map: o, keys: Object.keys(o).sort(function (a, b) { return b.length - a.length; }) }; return RIX;
  }
  function findRegion(n, H) {
    var X = regionIndex(H), i, k; if (!X) return null; var M = mentions(n, H, false);
    for (i = 0; i < X.keys.length; i++) {
      var a = X.keys[i]; k = n.indexOf(' ' + a + ' '); if (k < 0) continue;
      var rest = n.slice(0, k + 1) + n.slice(k + a.length + 1), m2 = mentions(rest, H, false), cs = m2.list.map(function (z) { return z.c; }), L0 = X.map[a], generic = a.split(' ').every(function (w) { return GENW[w]; }), pick = null;
      L0.forEach(function (z) { if (!pick && cs.indexOf(z[0]) >= 0) pick = z; });
      if (!pick) {
        if (generic || cs.length) continue;                                                             // «norte» solo es una región si se dice el país; con otro país nombrado, esa no es
        var cand = L0.filter(function (z) { return z[0] !== 'UY' && z[0] !== 'CL'; }); if (!cand.length) continue;
        if (NEEDC[a] && !new RegExp(' (en|in|nelle|nella|dans|les) (el |la |le |the )?' + a + ' ').test(n)) continue;
        if (M.list.some(function (z) { return z.c && a.indexOf(' ') < 0 && countries(H).map[a] === z.c && !L0.some(function (y) { return y[0] === 'US'; }); })) continue;   // el nombre es también un país
        cand.sort(function (x, y) { return PRI.indexOf(x[0]) - PRI.indexOf(y[0]); }); pick = cand[0];
      }
      return { c: pick[0], r: pick[1], n: cs.length ? m2.n : rest };
    }
    return null;
  }
  function rname(c, r, lang) { var N = RN(), v = N && N[c] && N[c][r]; if (!v) return r; var a = v.split('|'); return (a[RLI[lang]] || a[0]).replace(/\s*\(.*?\)/, ''); }
  function rurl(H, c, r) { return H.href('region.html?c=' + c + '&r=' + r); }
  function rlink(H, c, r, lang) { return { href: rurl(H, c, r), label: fmt(tx(lang).open, { c: rname(c, r, lang) }) }; }
  var EUR = set('AT BE BG CH CZ DE DK EL FI FR HR HU IE IT LT NL PL PT RO SE SI SK UK');
  var EAN = { 'bovino|01': 'A2000', 'bovino|11': 'A2300F', 'porcino|01': 'A3100', 'ovino|01': 'A4100', 'caprino|01': 'A4200' };
  var USL = { 'bovino|01': 'CATTLE, INCL CALVES - INVENTORY', 'bovino|11': 'CATTLE, COWS, MILK - INVENTORY', 'porcino|01': 'HOGS - INVENTORY' }, CAL = { 'bovino|01': ['cattle', 'total-cattle'], 'bovino|11': ['cattle', 'dairy-cows'], 'porcino|01': ['hogs', 'hogs-total'], 'ovino|01': ['sheep', 'sheep-and-lambs-total'] }, UYL = { 'bovino|01': 'cattle', 'bovino|11': 'dairy-cattle', 'ovino|01': 'sheep' };
  var SOY = ['x', 'SOJA', ['Soja', 'Soybeans', 'Soja', 'Soia'], ['soja', 'soybeans', 'soybean', 'soya', 'soia']], SORG = ['x', 'SORG', ['Sorgo', 'Sorghum', 'Sorgho', 'Sorgo'], ['sorgo', 'sorghum', 'sorgho']], HAY = ['x', 'HAY', ['Heno', 'Hay', 'Foin', 'Fieno'], ['heno', 'hay', 'foin', 'fieno']], PNUT = ['x', 'PNUT', ['Cacahuete', 'Peanuts', 'Arachide', 'Arachidi'], ['cacahuete', 'cacahuetes', 'mani', 'peanuts', 'arachides', 'arachidi']];
  var ECR = { CE1100: 'C1110', CE1120: 'C1120', CE1300: 'C1300', CE1210: 'C1200', CE1500: 'C1500', CE0000: 'C0000', IN1200: 'I1120', IN1110: 'I1110', SOJA: 'I1130', IN7200: 'R2000', TH1100: 'R1000', OL1000: 'O1000', VI1100: 'W1000' };
  var UCR = { CE1100: 'WHEAT', CE1120: 'WHEAT, SPRING, DURUM', CE1300: 'BARLEY', CE1410: 'OATS', CE1500: 'CORN, GRAIN', CE2000: 'RICE', SOJA: 'SOYBEANS', SORG: 'SORGHUM, GRAIN', IN2300: 'COTTON', HAY: 'HAY', PNUT: 'PEANUTS' }, UU = { BU: ['millones de bushels', 'million bushels', 'millions de boisseaux', 'milioni di bushel'], TONS: ['mil t cortas', 'thousand short tons', 'milliers de short tons', 'mila short ton'], CWT: ['mil cwt', 'thousand cwt', 'milliers de cwt', 'mila cwt'], LB: ['millones de libras', 'million lb', 'millions de livres', 'milioni di libbre'], '480 LB BALES': ['mil balas de 480 lb', 'thousand 480-lb bales', 'milliers de balles de 480 lb', 'mila balle da 480 lb'] }, UD = { BU: 1e6, LB: 1e6, TONS: 1e3, CWT: 1e3, '480 LB BALES': 1e3 };
  var CCR = { CE1100: 'wheat-all', CE1120: 'wheat-durum', CE1300: 'barley', CE1410: 'oats', CE1210: 'rye-all', CE1500: 'corn-for-grain', IN1110: 'canola-rapeseed', SOJA: 'soybeans', LG1500: 'lentils', LG1400: 'chick-peas', IN1200: 'sunflower-seed', IN7200: 'sugar-beets' }, ACR = { CE1100: 'trigo', CE1500: 'maiz', SOJA: 'soja', IN1200: 'girasol', CE1300: 'cebada', CE1410: 'avena', CE2000: 'arroz', IN2300: 'algodon', SORG: 'sorgo', PNUT: 'mani' };

  function parseRegion(n0, lang, H) {
    var _ = P2._, reg = null, n = n0, ws = n.trim().split(' '), byReg = / (region|regiones|regions|regione|regioni|estado|estados|state|states|etat|etats|stato|stati|provincia|provincias|province|provinces|land|laender|bundesland|departamento|departamentos|county|voivodato|canton) /.test(n), rank = _.has(ws, _.RANK), where = / (donde|where|ou|dove|en que|in which|which|que|quelle|quale|dans quelle|in quale) /.test(n);
    reg = findRegion(n, H); var cc = reg && reg.c, ms;
    if (reg) { n = reg.n; if (P2.findPlace && cc === 'US' && false) return null; }
    else { ms = mentions(n, H, true); if (ms.list.length !== 1 || !rank || !(byReg || where)) return null; cc = ms.list[0].c; if (cc === 'ES' || !RN() || !RN()[cc]) return null; n = ms.n; }
    n = n.replace(/ (region|regiones|regions|regione|regioni|estado|estados|state|states|etat|etats|stato|provincia|provincias|province|provinces|land|laender|bundesland|departamento|departamentos|voivodato|canton) /g, ' ');
    ws = n.trim().split(' '); var price = _.has(ws, _.PRICE), prod = _.has(ws, _.PROD), area = _.has(ws, _.AREA), count = _.has(ws, _.COUNT), c;
    var B = function (o) { o.c = cc; o.r = reg && reg.r; return o; }, Lf = function (s, sets) { return _.left(s.trim().split(' '), sets).length; };
    if (reg && (_.has(ws, _.RAIN) || _.has(ws, _.TEMP)) && !Lf(n, [_.RAIN, _.TEMP, _.COUNT, set('media medias caido cae mm normal mucho poca average moyenne tombe caduta')])) return B({ k: 'wrain', temp: _.has(ws, _.TEMP) && !_.has(ws, _.RAIN) });
    if (_.has(ws, _.LAND) && (price || rank && !prod && / (cara|caro|expensive|dearest|cher|chere|valor|value) /.test(n)) && cc !== 'DE' && cc !== 'US' && !Lf(n, [_.LAND, _.PRICE, _.RANK, set('cara caro expensive dearest cher chere valor value agricole agricola arable cultivo')])) return B({ k: reg ? 'wland' : 'wlandrank' });
    if (_.has(ws, _.MILK) && !price && cc === 'US' && !P2._.MILKNOT.test(n) && (prod || rank) && !Lf(n, [_.MILK, _.PROD, _.RANK, _.COUNT, set('vaca cow cows vache vacca')])) return B({ k: reg ? 'wmilk' : 'wmilkrank' });
    c = !price && !prod && _.pick(n, _.SPEC, 3);
    if (c && c.row[1] !== '27' && !Lf(c.n, [_.COUNT, _.RANK, set('ganado livestock betail bestiame')])) { if (!reg) return B({ k: 'wliverank', p: c.row }); if (count || cc !== 'US' && cc !== 'CA') return B({ k: 'wlive', p: c.row }); }
    c = _.pick(n, _.CROPS.filter(function (r) { return r[1] !== 'IN1300' && r[1] !== 'CE1700'; }).concat([SOY, SORG, HAY, PNUT]), 3);
    if (c && !price && cc !== 'DE' && !Lf(c.n, [_.PROD, _.AREA, _.RANK, _.COUNT, set('toneladas tonnes tons tonnellate siembra sembrado')])) { if (!reg) return B({ k: 'wcroprank', p: c.row, area: area && !prod }); if (prod || area || cc !== 'US' && cc !== 'CA' && cc !== 'AU') return B({ k: 'wcrop', p: c.row, area: area && !prod }); }
    if (reg && price && EUR[cc] && cc !== 'UK' && !_.has(ws, _.LAND)) { var q = _.left(ws, [_.PRICE]).join(' '), pr = q && H.product(q, true); if (pr && !/_(us|ca|uk|ab|sk|on|qc|mb|ni)$/.test(pr.slug)) return B({ k: 'wprice', q: q, p: pr }); }
    return null;
  }

  /* datos por región: devuelven [{r, v, y, prev, extra}] en la unidad de la fuente; el mismo lector sirve para una región y para la clasificación */
  function euRows(H, cc, get) { return H.json('eu-regions-' + cc.toLowerCase() + '.json').then(function (d) { return d ? Object.keys(d.regions).map(function (r) { var a = get(d.regions[r]) || [], z = last(a); return z ? { r: r, y: String(z[0]), v: z[1], a: a } : null; }).filter(Boolean) : null; }); }
  function prevOf(a, y) { var py = (+String(y).slice(0, 4) - 1) + String(y).slice(4), z = a.filter(function (p) { return String(p[0]) === py; })[0]; return z && z[1] != null ? z[1] : null; }
  function liveData(I, H, lang) {
    var k = I.p[0] + '|' + I.p[1], t = tx(lang), cc = I.c;
    if (EUR[cc]) return euRows(H, cc, function (r) { return r.animals && r.animals[EAN[k]]; }).then(function (rows) { return rows && { rows: rows, u: t.kheads, sid: cc === 'UK' ? 'eurostat' : 'eurostat', src: 'Eurostat', d: 1, note: t.eu }; });
    if (cc === 'US' && USL[k]) return H.json('nass-livestock.json').then(function (d) { var s = d && d.series[USL[k]]; return s && { rows: Object.keys(s.s).filter(function (r) { return RN().US[r]; }).map(function (r) { var z = last(s.s[r]); return z && { r: r, y: String(z[0]), v: z[1], a: s.s[r] }; }).filter(Boolean), u: t.heads, sid: 'usda_nass', src: 'USDA NASS', d: 0 }; });
    if (cc === 'CA' && CAL[k]) return H.json('canada-provinces.json').then(function (d) { return d && { rows: Object.keys(d.provinces).filter(function (r) { return r !== 'CA' && d.provinces[r][CAL[k][0]] && d.provinces[r][CAL[k][0]][CAL[k][1]]; }).map(function (r) { var a = d.provinces[r][CAL[k][0]][CAL[k][1]].pts, z = last(a); return { r: r, y: String(z[0]), v: z[1], a: a }; }), u: t.kheads, sid: 'statcan', src: 'Statistics Canada', d: 1 }; });
    if (cc === 'UY' && UYL[k]) return H.json('uruguay-departments.json').then(function (d) { var s = d && d.livestock[UYL[k]]; if (!s) return null; var ys = Object.keys(s).sort(), y = last(ys); return { rows: Object.keys(s[y]).filter(function (r) { return s[y][r] != null; }).map(function (r) { return { r: r, y: y, v: s[y][r], a: ys.map(function (q) { return [q, s[q][r]]; }) }; }), u: t.heads, sid: 'uy_open_data', src: 'Uruguay · MGAP', d: 0 }; });
    return Promise.resolve(null);
  }
  function cropData(I, H, lang) {
    var code = I.p[1], cc = I.c, t = tx(lang), mt = L(['mil t', 'thousand t', 'milliers de t', 'mila t'], lang), mh = L(['mil ha', 'thousand ha', 'milliers d’ha', 'mila ha'], lang), ar = I.area;
    if (EUR[cc]) return ECR[code] ? H.json('eu-regions-' + cc.toLowerCase() + '.json').then(function (d) {
      if (!d) return null; var hasP = !ar && Object.keys(d.regions).some(function (r) { var c = (d.regions[r].crops || {})[ECR[code]]; return c && c.prod && c.prod.length; });
      return { area: !hasP, rows: Object.keys(d.regions).map(function (r) { var c = (d.regions[r].crops || {})[ECR[code]], a = c && (hasP ? c.prod : c.area), z = last(a); if (!z) return null; var o = hasP && c.area && c.area.filter(function (q) { return q[0] === z[0]; })[0]; return { r: r, y: String(z[0]), v: z[1], a: a, ex: o ? t.area + ': ' + H.nf(o[1], lang, 1) + ' ' + mh : null }; }).filter(Boolean), u: hasP ? mt : mh, sid: 'eurostat', src: 'Eurostat', d: 1, note: t.eu };
    }) : Promise.resolve(null);
    if (cc === 'US' && UCR[code]) return H.json('nass-crops.json').then(function (d) {
      if (!d) return null; var pre = UCR[code] + ' - ', key = Object.keys(d.series).filter(function (k) { return ar ? k === pre + 'ACRES PLANTED' || k === pre + 'ACRES HARVESTED' : k.indexOf(pre + 'PRODUCTION, MEASURED IN ') === 0 && k.indexOf('$') < 0 && k.indexOf('PCT') < 0; }).sort(function (a) { return /PLANTED/.test(a) ? -1 : 1; })[0], s = key && d.series[key]; if (!s) return null;
      var u = key.split('MEASURED IN ')[1], dv = ar ? 1e3 : UD[u] || 1; return { area: ar, rows: Object.keys(s.s).filter(function (r) { return RN().US[r]; }).map(function (r) { var z = last(s.s[r]); return z && z[1] ? { r: r, y: String(z[0]), v: z[1] / dv, raw: z[1], a: s.s[r].map(function (q) { return [q[0], q[1] / dv]; }) } : null; }).filter(Boolean), u: ar ? L(['mil acres', 'thousand acres', 'milliers d’acres', 'mila acri'], lang) : L(UU[u] || [u], lang), sid: 'usda_nass', src: 'USDA NASS', d: 1 };
    });
    if (cc === 'CA' && CCR[code]) return H.json('canada-provinces.json').then(function (d) { return d && { area: ar, rows: Object.keys(d.provinces).map(function (r) { var c = r !== 'CA' && (d.provinces[r].crops || {})[CCR[code]], a = c && (ar ? c.area : c.prod), z = last(a); return z && z[1] != null ? { r: r, y: String(z[0]), v: z[1], a: a } : null; }).filter(Boolean), u: ar ? mh : mt, sid: 'statcan', src: 'Statistics Canada', d: 1 }; });
    if (cc === 'AR' && ACR[code]) return H.json('ar-provinces.json').then(function (d) { if (!d) return null; var y = d.lastCampaign, ix = d.fields.indexOf(ar ? 'sown_ha' : 'production_t'), py = d.campaigns[d.campaigns.indexOf(y) - 1]; return { area: ar, rows: Object.keys(d.provinces).map(function (r) { var s = d.provinces[r][ACR[code]], z = s && s[y]; return z && z[ix] ? { r: r, y: y, v: z[ix], pv: s[py] ? s[py][ix] : null, a: [] } : null; }).filter(Boolean), u: ar ? 'ha' : 't', sid: 'magyp_estimaciones', src: 'MAGyP (Argentina)', d: 0 }; });
    return Promise.resolve(null);
  }
  function noReg(h, I, lab, lang, H) { var t = tx(lang); return { kind: 'more', heading: h, cards: [], notes: [I.r ? fmt(t.noneR, { p: lab.toLowerCase(), r: rname(I.c, I.r, lang) }) : fmt(t.none, { p: lab.toLowerCase(), c: cname(I.c, lang) })], link: I.r ? rlink(H, I.c, I.r, lang) : { href: H.href('paises.html?c=' + I.c), label: fmt(t.open, { c: cname(I.c, lang) }) } }; }
  function one(D, I, title, lab, lang, H, notes) {
    var t = tx(lang), nm = rname(I.c, I.r, lang), h = lab + ' · ' + nm, x = D && D.rows.filter(function (z) { return z.r === I.r; })[0]; if (!x) return noReg(h, I, lab, lang, H);
    var pv = x.pv !== undefined ? x.pv : prevOf(x.a, x.y), f = function (v) { return H.nf(v, lang, D.d && Math.abs(v) < 10000 ? 1 : 0); }, lines = []; if (pv != null) lines.push(t.prev + ': ' + f(pv)); if (x.ex) lines.push(x.ex);
    var c = { kv: true, sid: D.sid, title: title + ' · ' + nm, big: f(x.v), bigUnit: D.u, lines: lines, period: x.y, dateTxt: dt(x.y.replace('/', '-').length > 7 ? x.y : x.y, lang), source: D.src, href: rurl(H, I.c, I.r), raw: [{ k: x.r, v: x.raw !== undefined ? x.raw : x.v }] }; if (x.y.indexOf('/') > 0) c.dateTxt = x.y;
    if (H.age(x.y.slice(0, 4) + '-12-31') > 1100) notes.push(t.old);
    return { kind: 'more', heading: h, cards: [c], notes: notes, link: rlink(H, I.c, I.r, lang) };
  }
  function many(D, I, lab, top, lang, H, notes) {
    var t = tx(lang), h = lab + ' · ' + cname(I.c, lang) + ' · ' + top; if (!D || !D.rows.length) return noReg(h, I, lab, lang, H);
    var y = D.rows.map(function (r) { return r.y; }).sort().pop(), N = RN()[I.c], rows = D.rows.filter(function (r) { return r.y === y && r.v > 0 && N[r.r]; }).sort(function (a, b) { return b.v - a.v; });
    if (rows.length < 2) return noReg(h, I, lab, lang, H);
    var tot = D.rows.length; if (rows.length < 0.5 * tot) { var ys = {}; D.rows.forEach(function (r) { ys[r.y] = (ys[r.y] || 0) + 1; }); y = Object.keys(ys).sort(function (a, b) { return ys[b] - ys[a] || (a < b ? 1 : -1); })[0]; rows = D.rows.filter(function (r) { return r.y === y && r.v > 0 && N[r.r]; }).sort(function (a, b) { return b.v - a.v; }); }   // si el último periodo solo lo tiene una minoría, se usa el que comparte la mayoría
    var miss = D.rows.filter(function (r) { return r.y !== y && N[r.r]; }).length; if (miss) notes.push(fmt(t.someR, { n: tot - miss, m: tot }));
    var f = function (v) { return H.nf(v, lang, D.d && Math.abs(v) < 10000 ? 1 : 0); };
    if (H.age(y.slice(0, 4) + '-12-31') > 1100) notes.push(t.old);
    return { kind: 'more', heading: h, cards: [{ kv: true, sid: D.sid, title: lab + ' · ' + cname(I.c, lang) + ' · ' + D.u, big: rname(I.c, rows[0].r, lang), bigUnit: '', lines: rows.slice(0, 5).map(function (r, i) { return (['🥇', '🥈', '🥉'][i] || (i + 1) + '.') + ' ' + rname(I.c, r.r, lang) + ': ' + f(r.v); }), period: y, dateTxt: y.indexOf('/') > 0 ? y : dt(y, lang), source: D.src, href: rurl(H, I.c, rows[0].r), raw: rows.slice(0, 5).map(function (r) { return { k: r.r, v: r.raw !== undefined ? r.raw : r.v }; }) }], notes: notes, link: { href: H.href('paises.html?c=' + I.c), label: fmt(t.open, { c: cname(I.c, lang) }) } };
  }
  var R = { trade: rTrade };
  R.wlive = function (I, lang, H) { var lab = L(I.p[2], lang); return liveData(I, H, lang).then(function (D) { return one(D, I, lab, lab, lang, H, D && D.note ? [D.note] : []); }); };
  R.wliverank = function (I, lang, H) { var lab = L(I.p[2], lang); return liveData(I, H, lang).then(function (D) { return many(D, I, lab, tx(lang).mostL, lang, H, D && D.note ? [D.note] : []); }); };
  function cropLab(I, lang) { return I.p[1] === 'CE1100' && EUR[I.c] ? L(['Trigo blando', 'Common wheat', 'Blé tendre', 'Frumento tenero'], lang) : I.p[1] === 'OL1000' ? L(['Aceituna', 'Olives', 'Olives', 'Olive'], lang) : I.p[1] === 'VI1100' ? L(['Viñedo (uva)', 'Vineyards (grapes)', 'Vignes (raisin)', 'Vite (uva)'], lang) : L(I.p[2], lang); }
  R.wcrop = function (I, lang, H) { var t = tx(lang), lab = cropLab(I, lang); return cropData(I, H, lang).then(function (D) { return one(D, I, (D && D.area ? t.area : t.prod) + ' · ' + lab, lab, lang, H, D && D.note ? [D.note] : []); }); };
  R.wcroprank = function (I, lang, H) { var t = tx(lang), lab = cropLab(I, lang); return cropData(I, H, lang).then(function (D) { return many(D, I, lab, D && D.area ? t.mostA : t.mostP, lang, H, D && D.note ? [D.note] : []); }); };
  function usMilk(H, lang) { return H.json('nass-livestock.json').then(function (d) { var s = d && d.series['MILK - PRODUCTION, MEASURED IN LB']; return s && { rows: Object.keys(s.s).filter(function (r) { return RN().US[r]; }).map(function (r) { var z = last(s.s[r]); return z && { r: r, y: String(z[0]), v: z[1] / 1e6, raw: z[1], a: s.s[r].map(function (q) { return [q[0], q[1] / 1e6]; }) }; }).filter(Boolean), u: L(UU.LB, lang), sid: 'usda_nass', src: 'USDA NASS', d: 0 }; }); }
  R.wmilk = function (I, lang, H) { return usMilk(H, lang).then(function (D) { return one(D, I, tx(lang).milk, tx(lang).milk, lang, H, []); }); };
  R.wmilkrank = function (I, lang, H) { return usMilk(H, lang).then(function (D) { return many(D, I, tx(lang).milk, tx(lang).mostP, lang, H, []); }); };

  // lluvia: solo medias de toda la región (rejilla de la NASA, DWD, Met Office, NOAA) o los departamentos de Météo-France; un punto suelto no vale como «la región»
  var GRID = set('AT BE DK EL HU IT NL RO SK'), UKM = { UKL: 'WAL', UKM: 'SCO', UKN: 'NIR' };
  R.wrain = function (I, lang, H) {
    var t = tx(lang), nm = rname(I.c, I.r, lang), h = (I.temp ? t.temp : t.rain) + ' · ' + nm, sg = function (v, d) { return (v > 0 ? '+' : v < 0 ? '−' : '') + H.nf(Math.abs(v), lang, d); }, url = rurl(H, I.c, I.r), link = rlink(H, I.c, I.r, lang), nope = function () { return { kind: 'more', heading: h, cards: [], notes: [fmt(t.noRain, { r: nm })], link: link }; };
    var mk = function (o) { return { kind: 'more', heading: h, cards: [{ kv: true, sid: o.sid, title: h, big: I.temp ? H.nf(o.t, lang, 1) : H.nf(o.p, lang, o.pd), bigUnit: I.temp ? o.tu : o.pu, lines: I.temp ? [sg(o.ta, 1) + ' ' + o.tu + ' ' + t.normal, t.rain + ': ' + H.nf(o.p, lang, o.pd) + ' ' + o.pu] : [(o.b != null ? fmt(t.norm, { b: o.bl }) + ': ' + H.nf(o.b, lang, 1) + ' ' + o.pu + ' · ' : '') + sg(o.pa, 0) + ' % ' + t.normal, t.temp + ': ' + H.nf(o.t, lang, 1) + ' ' + o.tu + ' (' + sg(o.ta, 1) + ' ' + o.tu + ')'], period: o.y, dateTxt: dt(o.y, lang), source: o.src, href: url, raw: [{ k: 'p', v: o.p }, { k: 't', v: o.t }] }], notes: [], link: link }; };
    var C = function (d, u, sid, src) { var m = u && last(u.months); return m && m.precipMm != null && m.tempC != null ? mk({ p: m.precipMm, b: m.precipBaselineMm, bl: d.baseline, pa: m.precipAnomalyPct, t: m.tempC, ta: m.tempAnomalyC, pu: 'mm', pd: 1, tu: '°C', y: m.period, sid: sid, src: src }) : nope(); };
    if (GRID[I.c]) return H.json('region-grid-climate/' + I.c + '.json').then(function (d) { return d ? C(d, d.units.filter(function (u) { return u.mapId === I.r; })[0], 'nasa_power', 'NASA POWER') : nope(); });
    if (I.c === 'DE') return H.json('de-climate-laender.json').then(function (d) { return d ? C(d, d.units.filter(function (u) { return u.region === I.r; })[0], 'dwd_cdc', 'DWD') : nope(); });
    if (I.c === 'US') return H.json('us-climate-states.json').then(function (d) { var m = d && d.states[I.r] && last(d.states[I.r].months); return m ? mk({ p: m.precipIn, b: null, pa: m.precipPctAvg - 100, t: m.tempF, ta: m.tempDepF, pu: L(['pulgadas', 'inches', 'pouces', 'pollici'], lang), pd: 2, tu: '°F', y: m.period, sid: 'noaa_ncei', src: 'NOAA NCEI' }) : nope(); });
    if (I.c === 'UK' && UKM[I.r]) return H.json('uk-climate.json').then(function (d) { var u = d && d.regions[UKM[I.r]], r = u && last(u.rain), q = u && last(u.tmean); if (!r || !q || r[0] !== q[0]) return nope(); var i = +r[0].slice(5) - 1; return mk({ p: r[1], b: u.rainNormal[i], bl: d.normalPeriod, pa: 100 * (r[1] / u.rainNormal[i] - 1), t: q[1], ta: q[1] - u.tmeanNormal[i], pu: 'mm', pd: 1, tu: '°C', y: r[0], sid: 'metoffice', src: 'Met Office' }); });
    if (I.c === 'FR') return H.json('fr-climate-departements.json').then(function (d) {
      var per = d && d.lastPeriod, k = I.temp ? 'tempC' : 'precipMm', D = d ? d.departements.filter(function (z) { return z.region === I.r; }).map(function (z) { var m = last(z.months); return m && m.period === per && m[k] != null ? { n: z.name, id: z.id, v: m[k], a: I.temp ? m.tempAnomalyC : m.precipAnomalyPct } : null; }).filter(Boolean).sort(function (a, b) { return b.v - a.v; }) : []; if (!D.length) return nope();
      var u = I.temp ? '°C' : 'mm', q = I.temp ? 1 : 0, f = function (v) { return H.nf(v, lang, q); }, lo = D[D.length - 1].v, hi = D[0].v;
      return { kind: 'more', heading: h, cards: [{ kv: true, sid: 'meteo_france', title: h + ' · ' + D.length + ' ' + t.deps, big: D.length > 1 ? f(lo) + '–' + f(hi) : f(hi), bigUnit: u, lines: D.slice(0, 6).map(function (z) { return z.n + ': ' + f(z.v) + ' ' + u + (z.a != null ? ' (' + sg(z.a, I.temp ? 1 : 0) + (I.temp ? ' °C' : ' %') + ' ' + t.normal + ')' : ''); }), period: per, dateTxt: dt(per, lang), source: 'Météo-France', href: url, raw: D.slice(0, 6).map(function (z) { return { k: z.id, v: z.v }; }) }], notes: [t.dep], link: link };
    });
    return Promise.resolve(nope());
  };

  // tierra: Italia (CREA), Polonia (GUS), Francia (Agreste, por departamento) y, donde lo publica por región, Eurostat
  function landData(cc, H) {
    if (cc === 'IT') return H.json('italy-land/land.json').then(function (d) { return d && { rows: Object.keys(d.regions).map(function (r) { return { r: r, a: d.years.map(function (y, i) { return [y, d.regions[r][i]]; }).filter(function (p) { return p[1] != null; }) }; }), u: '€/ha', sid: 'crea_fondiario', src: 'CREA' }; });
    if (cc === 'PL') return H.json('poland-land/land.json').then(function (d) { return d && { rows: Object.keys(d.classes.total).map(function (r) { return { r: r, a: d.years.map(function (y, i) { return [y, d.classes.total[r][i]]; }).filter(function (p) { return p[1] != null; }) }; }), u: 'PLN/ha', sid: 'gus_poland', src: 'GUS' }; });
    if (/^(PT|BE|HR|EL)$/.test(cc)) return Promise.all([H.json('eu-land/land.json'), H.json('eu-regions-' + cc.toLowerCase() + '.json')]).then(function (x) { var p = x[0] && x[0].countries[cc] && x[0].countries[cc].price.ARA, G = x[1] && x[1].regions; return p && G ? { rows: Object.keys(G).map(function (r) { var a = null; G[r].nuts.concat(r === 'ALE' ? ['PT1C'] : []).forEach(function (n) { if (!a && p[n]) a = p[n]; }); return a && a.length ? { r: r, a: a } : null; }).filter(Boolean), u: '€/ha', sid: 'eurostat', src: 'Eurostat', arable: 1 } : null; });
    return Promise.resolve(null);
  }
  var ARN = ['Precio de la tierra arable (Eurostat).', 'Arable land price (Eurostat).', 'Prix des terres arables (Eurostat).', 'Prezzo dei seminativi (Eurostat).'], ALN = [' Alentejo con los límites regionales de 2024.', ' Alentejo with its 2024 regional boundaries.', ' Alentejo selon les limites régionales de 2024.', ' Alentejo con i confini regionali del 2024.'];
  function landFix(D) { if (!D) return null; D.rows = D.rows.map(function (r) { var z = last(r.a); return z ? { r: r.r, y: String(z[0]), v: z[1], a: r.a } : null; }).filter(Boolean); D.d = 0; return D; }
  R.wland = function (I, lang, H) {
    var t = tx(lang);
    if (I.c === 'FR') return Promise.all([H.json('france-land/land.json'), H.json('fr-climate-departements.json')]).then(function (x) {
      var d = x[0], nm = rname('FR', I.r, lang), h = t.land + ' · ' + nm, i = d ? d.years.length - 1 : 0, D = d && x[1] ? x[1].departements.filter(function (z) { return z.region === I.r && d.free[z.id] && d.free[z.id][i] != null; }).map(function (z) { return { n: z.name, id: z.id, v: d.free[z.id][i] }; }).sort(function (a, b) { return b.v - a.v; }) : []; if (!D.length) return noReg(h, I, t.land, lang, H);
      return { kind: 'more', heading: h, cards: [{ kv: true, sid: 'agreste_ssp', title: h + ' · ' + D.length + ' ' + t.deps, big: D.length > 1 ? H.nf(D[D.length - 1].v, lang, 0) + '–' + H.nf(D[0].v, lang, 0) : H.nf(D[0].v, lang, 0), bigUnit: '€/ha', lines: D.slice(0, 6).map(function (z) { return z.n + ': ' + H.nf(z.v, lang, 0) + ' €/ha'; }), period: String(d.years[i]), dateTxt: String(d.years[i]), source: 'Agreste', href: rurl(H, 'FR', I.r), raw: D.slice(0, 6).map(function (z) { return { k: z.id, v: z.v }; }) }], notes: [t.landDep], link: rlink(H, 'FR', I.r, lang) };
    });
    return landData(I.c, H).then(landFix).then(function (D) { return one(D, I, t.land, t.land, lang, H, D && D.arable ? [L(ARN, lang) + (I.c === 'PT' && I.r === 'ALE' ? L(ALN, lang) : '')] : []); });
  };
  R.wlandrank = function (I, lang, H) { var t = tx(lang); return landData(I.c, H).then(landFix).then(function (D) { return many(D, I, t.land, L(['dónde es más cara', 'where it is dearest', 'où elle est la plus chère', 'dove è più cara'], lang), lang, H, D && D.arable ? [L(ARN, lang)] : []); }); };
  // precio en una región: no lo hay por región, así que se da el del país y se dice
  R.wprice = function (I, lang, H) {
    var t = tx(lang), nm = rname(I.c, I.r, lang), pn = H.pname(I.p, lang), cn = cname(I.c, lang);
    return H.price(I.q + ' ' + cn, lang).then(function (a) { var cs = a && (a.cards || []).filter(function (c) { return (c.cc || c.region) === I.c; }); if (!cs || !cs.length) return { kind: 'more', heading: pn + ' · ' + nm, cards: [], notes: [fmt(t.natNo, { p: pn.toLowerCase(), r: nm })], link: rlink(H, I.c, I.r, lang) }; return { kind: 'more', heading: pn + ' · ' + cn, cards: cs, notes: [fmt(t.nat, { p: pn.toLowerCase(), r: nm, c: cn })], link: a.link }; });
  };

  function parse(query, lang, H) { if (!P2 && root.DehesaAnswersMore) P2 = root.DehesaAnswersMore; if (!P2) return null; var n = ' ' + H.norm(query) + ' '; if (n.trim().split(' ').length < 2) return null; return parseTrade(n, lang, H) || parseRegion(n, lang, H); }
  function answer(query, lang, H) {
    var I = null; try { I = parse(query, lang, H); } catch (e) { I = null; } if (!I) return null;
    return R[I.k](I, lang, H).then(function (a) { if (a) a.intent = { kind: a.kind, more: I.k, product: I.p && I.p.slug || null, place: I.r || null, cc: I.c || I.s || null, partner: I.d || null, dir: I.dir, regions: [], states: [], countries: [], full: false }; return a; }, function () { return null; });
  }
  var API = { answer: answer, parse: parse, findRegion: findRegion, mentions: mentions };
  if (typeof module !== 'undefined' && module.exports) { P2 = require('./answers-more.js'); require('./region-names.js'); module.exports = API; } else root.DehesaAnswersWorld = API;
})(typeof window !== 'undefined' ? window : globalThis);
