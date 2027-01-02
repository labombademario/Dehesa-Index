/* Dehesa Index — respuestas del buscador, parte 2 (la parte 1 es js/answers.js). ES5, navegador y Node, sin librerías ni IA externa.
   Aquí van las preguntas que la parte 1 no entendía: comunidades y provincias de España (lluvia, tierra, ganado, sacrificio, leche, cultivos, precios), «quién produce o exporta más»,
   máximo / mínimo / media de un precio, valor de la tierra por estado de EE. UU., fechas de pago de la PAC y dos países a la vez.
   Reglas: cada cifra sale tal cual de un fichero publicado, con su fecha y su fuente; lo único que se calcula (sumas de provincias, medias, cuotas) se rotula como cálculo propio;
   si queda una palabra que no se entiende, no se responde. Un lugar sin dato lo dice: nunca se rellena con el de otro. */
(function (root) {
  'use strict';
  var LI = { es: 0, en: 1, fr: 2, it: 3 };
  function L(a, lang) { return a[LI[lang] || 0] || a[0]; }
  function set(s) { var o = {}; s.split(' ').forEach(function (w) { if (w) o[w] = 1; }); return o; }
  function sum(a) { return a.reduce(function (x, y) { return x + y; }, 0); }

  /* ---------- lugares ---------- */
  // provincia INE -> [comunidad, nombre, alias normalizados]. Las comunidades de una sola provincia se tratan como comunidad.
  var PROV = {
    '01': ['PV', 'Álava', 'alava araba'], '20': ['PV', 'Gipuzkoa', 'gipuzkoa guipuzcoa'], '48': ['PV', 'Bizkaia', 'bizkaia vizcaya biscay'],
    '02': ['CM', 'Albacete', 'albacete'], '13': ['CM', 'Ciudad Real', 'ciudad_real'], '16': ['CM', 'Cuenca', '=cuenca'], '19': ['CM', 'Guadalajara', 'guadalajara'], '45': ['CM', 'Toledo', 'toledo tolede'],
    '03': ['VC', 'Alicante', 'alicante alacant'], '12': ['VC', 'Castellón', 'castellon castello'], '46': ['VC', 'Valencia', 'valencia valence'],
    '04': ['AN', 'Almería', 'almeria'], '11': ['AN', 'Cádiz', 'cadiz cadix cadice'], '14': ['AN', 'Córdoba', 'cordoba cordoue cordova'], '18': ['AN', 'Granada', '=granada =grenade'], '21': ['AN', 'Huelva', 'huelva'], '23': ['AN', 'Jaén', 'jaen'], '29': ['AN', 'Málaga', 'malaga'], '41': ['AN', 'Sevilla', 'sevilla seville siviglia'],
    '05': ['CL', 'Ávila', 'avila'], '09': ['CL', 'Burgos', 'burgos'], '24': ['CL', 'León', 'leon'], '34': ['CL', 'Palencia', 'palencia'], '37': ['CL', 'Salamanca', 'salamanca salamanque'], '40': ['CL', 'Segovia', 'segovia segovie'], '42': ['CL', 'Soria', 'soria'], '47': ['CL', 'Valladolid', 'valladolid'], '49': ['CL', 'Zamora', 'zamora'],
    '06': ['EX', 'Badajoz', 'badajoz'], '10': ['EX', 'Cáceres', 'caceres'],
    '08': ['CT', 'Barcelona', 'barcelona barcelone barcellona'], '17': ['CT', 'Girona', 'girona gerona gerone'], '25': ['CT', 'Lleida', 'lleida lerida'], '43': ['CT', 'Tarragona', 'tarragona tarragone'],
    '15': ['GA', 'A Coruña', 'coruna a_coruna la_coruna corogne'], '27': ['GA', 'Lugo', 'lugo'], '32': ['GA', 'Ourense', 'ourense orense'], '36': ['GA', 'Pontevedra', 'pontevedra'],
    '22': ['AR', 'Huesca', 'huesca'], '44': ['AR', 'Teruel', 'teruel'], '50': ['AR', 'Zaragoza', 'zaragoza saragossa saragosse saragozza'],
    '35': ['CN', 'Las Palmas', 'las_palmas'], '38': ['CN', 'Santa Cruz de Tenerife', 'santa_cruz_de_tenerife tenerife'],
    '07': ['IB', 'Baleares', ''], '26': ['RI', 'La Rioja', ''], '28': ['MD', 'Madrid', ''], '30': ['MC', 'Murcia', ''], '31': ['NC', 'Navarra', ''], '33': ['AS', 'Asturias', ''], '39': ['CB', 'Cantabria', '']
  };
  var CCAA = {
    AN: [['Andalucía', 'Andalusia', 'Andalousie', 'Andalusia'], 'andalucia andalusia andalousie', 'andalucia'], AR: [['Aragón', 'Aragon', 'Aragon', 'Aragona'], 'aragon aragona', 'aragon'], AS: [['Asturias', 'Asturias', 'Asturies', 'Asturie'], 'principado_de_asturias asturias asturies asturie', 'asturias'],
    CN: [['Canarias', 'Canary Islands', 'Îles Canaries', 'Canarie'], 'islas_canarias canary_islands iles_canaries canarias canaries canarie', 'canarias'], CB: [['Cantabria', 'Cantabria', 'Cantabrie', 'Cantabria'], 'cantabria cantabrie', 'cantabria'],
    CL: [['Castilla y León', 'Castile and León', 'Castille-et-León', 'Castiglia e León'], 'castilla_y_leon castilla_leon castile_and_leon castille_et_leon castiglia_e_leon cyl', 'cyl'], CM: [['Castilla-La Mancha', 'Castilla-La Mancha', 'Castille-La Manche', 'Castiglia-La Mancia'], 'castilla_la_mancha castille_la_manche castiglia_la_mancia la_mancha', 'clm'],
    CT: [['Cataluña', 'Catalonia', 'Catalogne', 'Catalogna'], 'cataluna catalunya catalonia catalogne catalogna', 'cataluna'], EX: [['Extremadura', 'Extremadura', 'Estrémadure', 'Estremadura'], 'extremadura estremadure estremadura', 'extremadura'], GA: [['Galicia', 'Galicia', 'Galice', 'Galizia'], 'galicia galice galizia', 'galicia'],
    IB: [['Islas Baleares', 'Balearic Islands', 'Îles Baléares', 'Isole Baleari'], 'islas_baleares balearic_islands iles_baleares isole_baleari baleares baleari mallorca menorca', 'baleares'], RI: [['La Rioja', 'La Rioja', 'La Rioja', 'La Rioja'], 'la_rioja rioja', 'larioja'], MD: [['Comunidad de Madrid', 'Madrid', 'Madrid', 'Madrid'], 'comunidad_de_madrid madrid', 'madrid'],
    MC: [['Región de Murcia', 'Murcia', 'Murcie', 'Murcia'], 'region_de_murcia murcia murcie', 'murcia'], NC: [['Navarra', 'Navarre', 'Navarre', 'Navarra'], 'navarra navarre', 'navarra'], PV: [['País Vasco', 'Basque Country', 'Pays basque', 'Paesi Baschi'], 'pais_vasco basque_country pays_basque paesi_baschi euskadi', 'paisvasco'],
    VC: [['Comunidad Valenciana', 'Valencian Community', 'Communauté valencienne', 'Comunità Valenciana'], 'comunidad_valenciana comunitat_valenciana valencian_community communaute_valencienne comunita_valenciana', 'valenciana']
  };
  function provsOf(cc) { return Object.keys(PROV).filter(function (p) { return PROV[p][0] === cc; }); }
  var PLACES = [];   // [alias, tipo, código, exige «en»]
  Object.keys(CCAA).forEach(function (c) { CCAA[c][1].split(' ').forEach(function (a) { PLACES.push([a.replace(/_/g, ' '), 'c', c, false]); }); });
  Object.keys(PROV).forEach(function (p) { PROV[p][2].split(' ').forEach(function (a) { if (a) PLACES.push([a.replace(/^=/, '').replace(/_/g, ' '), 'p', p, a.charAt(0) === '=']); }); });
  PLACES.sort(function (a, b) { return b[0].length - a[0].length; });
  // «granada» es también una fruta y «cuenca» una cuenca hidrográfica: solo son el lugar si se dice «en» o «provincia de»
  function findPlace(n) {
    for (var i = 0; i < PLACES.length; i++) {
      var x = PLACES[i], k = n.indexOf(' ' + x[0] + ' '); if (k < 0) continue;
      if (x[3] && !new RegExp(' (en|in|a|provincia de|province of|province de|provincia di) ' + x[0] + ' ').test(n)) continue;
      return { t: x[1], id: x[2], n: n.slice(0, k + 1) + n.slice(k + x[0].length + 1) };
    }
    return null;
  }
  function placeName(pl, lang) { return pl.t === 'c' ? L(CCAA[pl.id][0], lang) : PROV[pl.id][1]; }
  function placeCc(pl) { return pl.t === 'c' ? pl.id : PROV[pl.id][0]; }
  function placeProvs(pl) { return pl.t === 'c' ? provsOf(pl.id) : [pl.id]; }

  /* ---------- palabras ---------- */
  var SPAIN = / (espana|espanol|espanola|espanoles|espanolas|spain|spanish|espagne|espagnol|espagnole|spagna|spagnolo|spagnola) /g;
  var OTHER = / (argentina|argentine|mexico|mexique|messico|chile|chili|cile|colombia|colombie|peru|ohio|usa|us|eeuu|ee uu|estados unidos|united states|etats unis|stati uniti|francia|france|italia|italy|italie|portugal|alemania|germany|allemagne|germania|polonia|poland|pologne|reino unido|uk|united kingdom|royaume uni|regno unito|marruecos|morocco|maroc|europa|europe|ue|eu|union europea|european union|union europeenne|unione europea|canada|brasil|brazil|bresil|brasile|uruguay|australia|china|chine|cina) /;
  var FILL = set('de del la el los las en y a al un una unos unas que se por para con lo es son hay ha han tiene tienen tenido fue cual cuales donde quien quienes cuanto cuanta cuantos cuantas como hoy ahora actual actuales actualmente ultimo ultima ultimos ultimas dato datos este esta mes ano anos sobre dime total totales numero cifra cifras region regiones of the in is are was there how many much what which who where does do did has have had it to by for from on about latest current now today number total figure figures data per each le les des du d l un une et est sont y a il au aux dans en qui quel quelle quels quelles ou combien aujourd hui dernier derniere nombre chiffre par pour della delle dei degli del dello nel nella nelle di da il lo gli i e ci che chi quale quali dove quanto quanta quanti quante sono oggi ultimo ultima numero dato dati provincia provincias province provinces comunidad comunidades autonoma autonomas communaute communautes comunita regione regioni last year s tengo hace mundo mundial world worldwide global monde mondial mondiale mondo pais paises country countries pays paese paesi agricola agricolas agrario agraria agricultural farm');
  var COUNT = set('cuantos cuantas cuanto cuanta numero cabezas censo cabana many number heads head census herd inventory combien nombre tetes cheptel recensement quanti quante capi numero censimento patrimonio');
  var RANK = set('mas mayor mayores principal principales most largest biggest top main leading highest plus premier premiere premiers principaux maggiore maggiori principale principali primo piu lider lideres ranking first');
  var PRICE = set('precio precios price prices prix prezzo prezzi cotizacion cotizaciones cotation quotazione quotazioni vale valen cuesta cuestan cost costs coute costa costano pagan paga pagado lonja lonjas kilo euros');
  var PROD = set('produccion produce producen producir producido producidas cosecha cosechas cultiva cultivan cultivo cultivos recoge recogen production produces produced produce produisent produit recolte recoltes grown grow grows harvest harvested output producer producers producing productor productores productora productoras producteur producteurs producing produttore produttori produzione produce producono raccolto coltiva coltivano coltivata cultive cultivee cultivent');
  var AREA = set('superficie superficies hectareas hectarea ha area areas acreage hectares hectare surface surfaces ettari ettaro planted plantadas sembradas sembrada plantada');
  var LAND = set('tierra tierras terreno terrenos finca fincas parcela parcelas suelo hectarea hectareas ha land farmland farmlands acre acres hectare hectares terre terres terrain terrains terra terreni terreno ettaro ettari rustica rustico rusticas cultivo');
  var RENT = set('alquiler alquileres arrendamiento arrendamientos arrendar alquilar renta rentas canon canones rent rents rental lease loyer loyers fermage fermages location bail affitto affitti');
  var RAIN = set('lluvia lluvias llovido llovio llueve lluvioso precipitacion precipitaciones rain rainfall rained precipitation precipitations pluie pluies plu pluviometrie pluviometria pioggia piogge piovuto precipitazioni');
  var TEMP = set('temperatura temperaturas clima temperature temperatures climate climat meteo');
  var DRY = set('sequia sequias drought droughts secheresse secheresses siccita');
  var SLAU = set('sacrificadas sacrificados sacrificado sacrificada sacrificio sacrificios sacrifican mataderos matadero slaughter slaughtered slaughtering abattage abattages abattus abattues macellazione macellazioni macellati macellate');
  var MILK = set('leche milk lait latte'), MILKNOT = / (cabra|cabras|oveja|ovejas|goat|goats|sheep|ewe|ewes|chevre|brebis|capra|capre|pecora|pecore|polvo|powder|poudre|polvere|litro|litre|liter) /;

  // especie -> [fichero, variable, nombre, palabras]
  var SPEC = [
    ['porcino', '27', ['Porcino ibérico', 'Iberian pigs', 'Porcs ibériques', 'Suini iberici'], ['cerdos ibericos', 'cerdo iberico', 'porcino iberico', 'iberian pigs', 'iberian pig', 'porcs iberiques', 'porc iberique', 'suini iberici', 'maiali iberici', 'ibericos']],
    ['bovino', '11', ['Vacas lecheras', 'Dairy cows', 'Vaches laitières', 'Vacche da latte'], ['vacas lecheras', 'vacas de leche', 'dairy cows', 'milk cows', 'vaches laitieres', 'vacche da latte', 'ganado lechero']],
    ['bovino', '01', ['Bovino', 'Cattle', 'Bovins', 'Bovini'], ['ganado vacuno', 'ganado bovino', 'vacas', 'vaca', 'vacuno', 'bovino', 'bovinos', 'cattle', 'cows', 'cow', 'bovins', 'vaches', 'bovini', 'vacche', 'mucche']],
    ['ovino', '01', ['Ovino', 'Sheep', 'Ovins', 'Ovini'], ['ganado ovino', 'ovejas', 'oveja', 'ovino', 'ovinos', 'sheep', 'ewes', 'ovins', 'moutons', 'brebis', 'ovini', 'pecore']],
    ['caprino', '01', ['Caprino', 'Goats', 'Caprins', 'Caprini'], ['ganado caprino', 'cabras', 'cabra', 'caprino', 'caprinos', 'goats', 'caprins', 'chevres', 'caprini', 'capre']],
    ['porcino', '01', ['Porcino', 'Pigs', 'Porcins', 'Suini'], ['ganado porcino', 'cerdos', 'cerdo', 'porcino', 'porcinos', 'pigs', 'pig', 'hogs', 'porcins', 'porcs', 'porc', 'cochons', 'suini', 'maiali', 'maiale']]
  ];
  var SLSPEC = SPEC.slice(2).map(function (s) { return [s[0], s[2], s[3]]; }).concat([
    ['aves', ['Aves', 'Poultry', 'Volailles', 'Pollame'], ['aves', 'pollos', 'pollo', 'poultry', 'chickens', 'chicken', 'volailles', 'poulets', 'pollame', 'polli']],
    ['conejos', ['Conejos', 'Rabbits', 'Lapins', 'Conigli'], ['conejos', 'conejo', 'rabbits', 'lapins', 'conigli']],
    ['equino', ['Equino', 'Horses', 'Équidés', 'Equini'], ['equino', 'caballos', 'horses', 'chevaux', 'cavalli', 'equini']]]);
  SLSPEC[0][2] = SLSPEC[0][2].concat(['terneros', 'ternera', 'terneras', 'calves', 'beef']); SLSPEC[1][2] = SLSPEC[1][2].concat(['corderos', 'cordero', 'lambs', 'lamb', 'agneaux', 'agnelli']); SLSPEC[2][2] = SLSPEC[2][2].concat(['cabritos', 'chivos']);

  // cultivo: [grupo, código MAPA, nombre, palabras]. Los nombres largos primero.
  var CROPS = [
    ['cereales', 'CE1120', ['Trigo duro', 'Durum wheat', 'Blé dur', 'Grano duro'], ['trigo duro', 'durum wheat', 'durum', 'ble dur', 'grano duro', 'frumento duro']], ['cereales', 'CE1100', ['Trigo', 'Wheat', 'Blé', 'Frumento'], ['trigo', 'wheat', 'ble', 'frumento']],
    ['cereales', 'CE1300', ['Cebada', 'Barley', 'Orge', 'Orzo'], ['cebada', 'barley', 'orge', 'orzo']], ['cereales', 'CE1410', ['Avena', 'Oats', 'Avoine', 'Avena'], ['avena', 'oats', 'avoine']], ['cereales', 'CE1210', ['Centeno', 'Rye', 'Seigle', 'Segale'], ['centeno', 'rye', 'seigle', 'segale']],
    ['cereales', 'CE1500', ['Maíz grano', 'Grain maize', 'Maïs grain', 'Mais da granella'], ['maiz', 'corn', 'maize', 'mais']], ['cereales', 'CE2000', ['Arroz cáscara', 'Paddy rice', 'Riz paddy', 'Risone'], ['arroz', 'rice', 'riz', 'riso']], ['cereales', 'CE1600', ['Triticale', 'Triticale', 'Triticale', 'Triticale'], ['triticale']], ['cereales', 'CE0000', ['Cereales grano', 'Cereals', 'Céréales', 'Cereali'], ['cereales', 'cereal', 'cereals', 'cereali', 'grain']],
    ['industriales', 'IN1200', ['Girasol', 'Sunflower', 'Tournesol', 'Girasole'], ['girasol', 'sunflower', 'tournesol', 'girasole']], ['industriales', 'IN1110', ['Colza', 'Rapeseed', 'Colza', 'Colza'], ['colza', 'rapeseed']], ['industriales', 'IN2300', ['Algodón bruto', 'Raw cotton', 'Coton brut', 'Cotone grezzo'], ['algodon', 'cotton', 'coton', 'cotone']], ['industriales', 'IN7200', ['Remolacha azucarera', 'Sugar beet', 'Betterave sucrière', 'Barbabietola da zucchero'], ['remolacha azucarera', 'remolacha', 'sugar beet', 'betterave', 'barbabietola']], ['industriales', 'IN3000', ['Tabaco', 'Tobacco', 'Tabac', 'Tabacco'], ['tabaco', 'tobacco', 'tabac', 'tabacco']], ['industriales', 'IN5150', ['Azafrán', 'Saffron', 'Safran', 'Zafferano'], ['azafran', 'saffron', 'safran', 'zafferano']], ['industriales', 'IN5110', ['Pimiento para pimentón', 'Peppers for paprika', 'Piment pour paprika', 'Peperone per paprika'], ['pimenton', 'paprika']],
    ['olivar', 'OL1100', ['Aceituna de mesa', 'Table olives', 'Olives de table', 'Olive da tavola'], ['aceituna de mesa', 'aceitunas de mesa', 'table olives', 'olives de table', 'olive da tavola']], ['olivar', 'OL1000', ['Aceituna (todo el olivar)', 'Olives (all groves)', 'Olives (toutes oliveraies)', 'Olive (tutti gli oliveti)'], ['aceite de oliva', 'olive oil', 'huile d olive', 'olio di oliva', 'olio d oliva', 'aceituna', 'aceitunas', 'olivar', 'olivares', 'olivos', 'olivo', 'oliva', 'olives', 'olive', 'olive groves', 'oliviers', 'uliveti', 'oliveti', 'aceite']],
    ['vinedo', 'VI1200', ['Uva de mesa', 'Table grapes', 'Raisin de table', 'Uva da tavola'], ['uva de mesa', 'uvas de mesa', 'table grapes', 'raisin de table', 'uva da tavola']], ['vinedo', 'VI1100', ['Uva para vino', 'Wine grapes', 'Raisin de cuve', 'Uva da vino'], ['uva para vino', 'uva de vinificacion', 'wine grapes', 'raisin de cuve', 'uva da vino', 'uva', 'uvas', 'vinedo', 'vinedos', 'vino', 'wine', 'vin', 'vineyards', 'vineyard', 'vigne', 'vignes', 'vigneti', 'grapes', 'raisin']],
    ['leguminosas', 'LG1400', ['Garbanzo', 'Chickpeas', 'Pois chiches', 'Ceci'], ['garbanzo', 'garbanzos', 'chickpeas', 'pois chiches', 'ceci']], ['leguminosas', 'LG1500', ['Lenteja', 'Lentils', 'Lentilles', 'Lenticchie'], ['lenteja', 'lentejas', 'lentils', 'lentilles', 'lenticchie']],
    ['tuberculos', 'TH1100', ['Patata', 'Potatoes', 'Pommes de terre', 'Patate'], ['patata', 'patatas', 'potato', 'potatoes', 'pomme de terre', 'pommes de terre', 'patate']],
    ['citricos', 'CI1000', ['Naranja', 'Oranges', 'Oranges', 'Arance'], ['naranja', 'naranjas', 'naranjos', 'orange', 'oranges', 'arance', 'arancia']], ['citricos', 'CI3000', ['Mandarina', 'Mandarins', 'Mandarines', 'Mandarini'], ['mandarina', 'mandarinas', 'mandarins', 'mandarines', 'mandarini', 'clementinas']], ['citricos', 'CI4000', ['Limón', 'Lemons', 'Citrons', 'Limoni'], ['limon', 'limones', 'lemon', 'lemons', 'citrons', 'limoni']],
    ['frutales', 'NC5100', ['Almendra (con cáscara)', 'Almonds (in shell)', 'Amandes (en coque)', 'Mandorle (in guscio)'], ['almendra', 'almendras', 'almendros', 'almonds', 'almond', 'amandes', 'mandorle']], ['frutales', 'NC2420', ['Cereza', 'Cherries', 'Cerises', 'Ciliegie'], ['cereza', 'cerezas', 'cherries', 'cherry', 'cerises', 'ciliegie']], ['frutales', 'NC2100', ['Melocotón (sin paraguayo)', 'Peaches (excl. flat)', 'Pêches (hors plates)', 'Pesche (escluse piatte)'], ['melocoton', 'melocotones', 'peaches', 'peach', 'peches', 'pesche']], ['frutales', 'NC1100', ['Manzana', 'Apples', 'Pommes', 'Mele'], ['manzana', 'manzanas', 'apples', 'apple', 'pommes', 'mele']], ['frutales', 'NC1200', ['Pera', 'Pears', 'Poires', 'Pere'], ['pera', 'peras', 'pears', 'poires']], ['frutales', 'NC3300', ['Aguacate', 'Avocados', 'Avocats', 'Avocado'], ['aguacate', 'aguacates', 'avocados', 'avocado', 'avocats']], ['frutales', 'NC3400', ['Plátano', 'Bananas', 'Bananes', 'Banane'], ['platano', 'platanos', 'bananas', 'bananes', 'banane']], ['frutales', 'NC2500', ['Ciruela', 'Plums', 'Prunes', 'Susine'], ['ciruela', 'ciruelas', 'plums', 'susine']], ['frutales', 'NC3100', ['Higo', 'Figs', 'Figues', 'Fichi'], ['higo', 'higos', 'figs', 'figues', 'fichi']],
    ['otros_lenosos', 'XL1600', ['Trufa', 'Truffles', 'Truffes', 'Tartufi'], ['trufa', 'trufas', 'truffles', 'truffes', 'tartufi']],
    ['hortalizas', 'HO2520', ['Tomate de industria', 'Processing tomatoes', 'Tomates d’industrie', 'Pomodoro da industria'], ['tomate de industria', 'tomate industria', 'tomate para industria', 'processing tomatoes', 'processing tomato', 'tomate d industrie', 'pomodoro da industria']], ['hortalizas', 'HO2500', ['Tomate', 'Tomatoes', 'Tomates', 'Pomodori'], ['tomate', 'tomates', 'tomato', 'tomatoes', 'pomodoro', 'pomodori']], ['hortalizas', 'HO2610', ['Pimiento', 'Peppers', 'Poivrons', 'Peperoni'], ['pimiento', 'pimientos', 'peppers', 'poivrons', 'peperoni']], ['hortalizas', 'HO1400', ['Lechuga', 'Lettuce', 'Laitues', 'Lattuga'], ['lechuga', 'lechugas', 'lettuce', 'laitue', 'lattuga']], ['hortalizas', 'HO2100', ['Sandía', 'Watermelons', 'Pastèques', 'Angurie'], ['sandia', 'sandias', 'watermelon', 'watermelons', 'pasteques', 'angurie']], ['hortalizas', 'HO2200', ['Melón', 'Melons', 'Melons', 'Meloni'], ['melon', 'melones', 'melons', 'meloni']], ['hortalizas', 'HO3210', ['Brócoli', 'Broccoli', 'Brocolis', 'Broccoli'], ['brocoli', 'broccoli']], ['hortalizas', 'HO2330', ['Pepino', 'Cucumbers', 'Concombres', 'Cetrioli'], ['pepino', 'pepinos', 'cucumbers', 'concombres', 'cetrioli']],
    ['frutales', 'NC5200', ['Nuez', 'Walnuts', 'Noix', 'Noci'], ['nuez', 'nueces', 'nogal', 'walnut', 'walnuts', 'noix', 'noci', 'noce']],
    ['frutales', 'NC5300', ['Avellana', 'Hazelnuts', 'Noisettes', 'Nocciole'], ['avellana', 'avellanas', 'avellano', 'hazelnut', 'hazelnuts', 'noisette', 'noisettes', 'nocciole', 'nocciola']],
    ['frutales', 'NC5400', ['Castaña', 'Chestnuts', 'Châtaignes', 'Castagne'], ['castana', 'castanas', 'castano', 'chestnut', 'chestnuts', 'chataigne', 'chataignes', 'castagne', 'castagna']],
    ['frutales', 'NC5500', ['Pistacho', 'Pistachios', 'Pistaches', 'Pistacchi'], ['pistacho', 'pistachos', 'pistachio', 'pistachios', 'pistache', 'pistaches', 'pistacchio', 'pistacchi']],
    ['frutales', 'NC2300', ['Albaricoque', 'Apricots', 'Abricots', 'Albicocche'], ['albaricoque', 'albaricoques', 'apricot', 'apricots', 'abricot', 'abricots', 'albicocca', 'albicocche']],
    ['frutales', 'NC2200', ['Nectarina', 'Nectarines', 'Nectarines', 'Nettarine'], ['nectarina', 'nectarinas', 'nectarine', 'nectarines', 'nettarine']],
    ['frutales', 'NC3200', ['Kiwi', 'Kiwis', 'Kiwis', 'Kiwi'], ['kiwi', 'kiwis', 'kiwifruit']],
    ['hortalizas', 'HO6000', ['Fresa y fresón', 'Strawberries', 'Fraises', 'Fragole'], ['fresa', 'fresas', 'freson', 'fresones', 'strawberry', 'strawberries', 'fraise', 'fraises', 'fragola', 'fragole']],
    ['hortalizas', 'HO4100', ['Ajo', 'Garlic', 'Ail', 'Aglio'], ['ajo', 'ajos', 'garlic', 'aglio']],
    ['hortalizas', 'HO4210', ['Cebolla', 'Onions', 'Oignons', 'Cipolle'], ['cebolla', 'cebollas', 'onion', 'onions', 'oignon', 'oignons', 'cipolla', 'cipolle']],
    ['hortalizas', 'HO4500', ['Zanahoria', 'Carrots', 'Carottes', 'Carote'], ['zanahoria', 'zanahorias', 'carrot', 'carrots', 'carotte', 'carottes', 'carota', 'carote']],
    ['hortalizas', 'HO2400', ['Berenjena', 'Eggplants', 'Aubergines', 'Melanzane'], ['berenjena', 'berenjenas', 'eggplant', 'eggplants', 'aubergine', 'aubergines', 'melanzana', 'melanzane']],
    ['hortalizas', 'HO2320', ['Calabacín', 'Courgettes', 'Courgettes', 'Zucchine'], ['calabacin', 'calabacines', 'zucchini', 'courgette', 'courgettes', 'zucchine', 'zucchina']],
    ['hortalizas', 'HO1200', ['Espárrago', 'Asparagus', 'Asperges', 'Asparagi'], ['esparrago', 'esparragos', 'asparagus', 'asperge', 'asperges', 'asparagi', 'asparago']],
    ['hortalizas', 'HO3220', ['Coliflor', 'Cauliflower', 'Chou-fleur', 'Cavolfiore'], ['coliflor', 'coliflores', 'cauliflower', 'cauliflowers', 'chou fleur', 'cavolfiore']],
    ['hortalizas', 'HO3100', ['Alcachofa', 'Artichokes', 'Artichauts', 'Carciofi'], ['alcachofa', 'alcachofas', 'artichoke', 'artichokes', 'artichaut', 'artichauts', 'carciofo', 'carciofi']],
    ['hortalizas', 'HO7100', ['Champiñón', 'Mushrooms', 'Champignons', 'Funghi champignon'], ['champinon', 'champinones', 'mushroom', 'mushrooms', 'champignon', 'champignons']],
    ['leguminosas', 'LG1100', ['Guisante seco', 'Dry peas', 'Pois secs', 'Piselli secchi'], ['guisante seco', 'guisantes secos', 'dry peas', 'field peas', 'pois secs', 'piselli secchi']],
    ['industriales', 'IN1300', ['Soja', 'Soybeans', 'Soja', 'Soia'], ['soja', 'soya', 'soybean', 'soybeans', 'soia']],
    ['cereales', 'CE1700', ['Sorgo', 'Sorghum', 'Sorgho', 'Sorgo'], ['sorgo', 'sorghum', 'sorgho']]
  ];
  // tipos de tierra que publica el MAPA
  var LTYPE = { PT: ['Media general', 'All land', 'Moyenne générale', 'Media generale'], GEN: ['Media general', 'All land', 'Moyenne générale', 'Media generale'], TAS: ['Tierra arable de secano', 'Rainfed arable land', 'Terres arables non irriguées', 'Seminativo asciutto'], TAR: ['Tierra arable de regadío', 'Irrigated arable land', 'Terres arables irriguées', 'Seminativo irriguo'], OLS: ['Olivar de secano', 'Rainfed olive groves', 'Oliveraie non irriguée', 'Oliveto asciutto'], OLR: ['Olivar de regadío', 'Irrigated olive groves', 'Oliveraie irriguée', 'Oliveto irriguo'], VIS: ['Viñedo de secano', 'Rainfed vineyards', 'Vigne non irriguée', 'Vigneto asciutto'], VIR: ['Viñedo de regadío', 'Irrigated vineyards', 'Vigne irriguée', 'Vigneto irriguo'], PST: ['Pastizal', 'Rough grazing', 'Pâturage', 'Pascolo'], PRD: ['Prados', 'Meadows', 'Prairies', 'Prati'], ARZ: ['Arrozal', 'Rice paddies', 'Rizière', 'Risaia'], CIT: ['Cítricos', 'Citrus', 'Agrumes', 'Agrumi'], FSS: ['Frutos secos de secano', 'Rainfed nut trees', 'Fruits à coque non irrigués', 'Frutta a guscio asciutta'], FSR: ['Frutos secos de regadío', 'Irrigated nut trees', 'Fruits à coque irrigués', 'Frutta a guscio irrigua'], HUE: ['Huerta', 'Vegetable land', 'Terres maraîchères', 'Orti'], CBP: ['Cultivos bajo plástico', 'Greenhouses', 'Cultures sous plastique', 'Colture sotto plastica'], FCR: ['Frutal de regadío', 'Irrigated fruit trees', 'Vergers irrigués', 'Frutteto irriguo'], FCS: ['Frutal de secano', 'Rainfed fruit trees', 'Vergers non irrigués', 'Frutteto asciutto'], SBT: ['Cultivos subtropicales', 'Subtropical crops', 'Cultures subtropicales', 'Colture subtropicali'], PLT: ['Platanera', 'Banana plantations', 'Bananeraies', 'Bananeti'] };
  var LWORD = [['olivar olivares olivos oliva olive olives oliveraie oliveto', ['OLS', 'OLR']], ['vinedo vinedos vina vinas vineyard vineyards vigne vignes vigneto', ['VIS', 'VIR']], ['pasto pastos pastizal pastizales dehesa dehesas pasture pastures grazing paturage paturages pascolo prado prados prairie prairies prati', ['PST', 'PRD']], ['regadio irrigated irrigable irriguee irriguees irriguo irrigua', ['TAR']], ['secano dryland rainfed asciutto', ['TAS']], ['arroz arrozal rice riz riso', ['ARZ']], ['citricos citrus agrumes agrumi naranjos', ['CIT']], ['almendros almendro almonds nuts', ['FSS', 'FSR']], ['huerta huertas', ['HUE']], ['invernadero invernaderos greenhouse greenhouses', ['CBP']]];

  // precios sin ficha propia en el panel: serie de los Precios Medios Nacionales del MAPA
  var PMN = [
    ['lechon-20-kg', ['Lechón de 20 kg', 'Piglet, 20 kg', 'Porcelet de 20 kg', 'Suinetto da 20 kg'], ['lechon', 'lechones', 'piglet', 'piglets', 'porcelet', 'porcelets', 'suinetto', 'suinetti', 'lattonzoli'], ['€/unidad', '€/head', '€/tête', '€/capo']],
    ['garbanzos', ['Garbanzos', 'Chickpeas', 'Pois chiches', 'Ceci'], ['garbanzo', 'garbanzos', 'chickpea', 'chickpeas', 'pois chiches', 'ceci']], ['habas-secas', ['Habas secas', 'Dry field beans', 'Fèves sèches', 'Fave secche'], ['habas secas', 'habas', 'fava beans', 'feves', 'fave']], ['guisantes-secos', ['Guisantes secos', 'Dry peas', 'Pois secs', 'Piselli secchi'], ['guisantes secos', 'dry peas', 'pois secs', 'piselli secchi']],
    ['conejo-1-8-2-2', ['Conejo vivo (1,8-2,2 kg)', 'Live rabbit (1.8-2.2 kg)', 'Lapin vif (1,8-2,2 kg)', 'Coniglio vivo (1,8-2,2 kg)'], ['conejo', 'conejos', 'rabbit', 'rabbits', 'lapin', 'coniglio', 'conigli']], ['alfalfa-balas-1-categoria-16-5-18-proteina', ['Alfalfa en balas (1.ª categoría)', 'Alfalfa bales (1st grade)', 'Luzerne en balles (1re catégorie)', 'Erba medica in balle (1ª categoria)'], ['alfalfa en balas', 'balas de alfalfa']], ['pipa-de-girasol-convencional', ['Pipa de girasol', 'Sunflower seed', 'Graine de tournesol', 'Seme di girasole'], ['pipa de girasol', 'pipas de girasol']]
  ];
  // Castilla y León (Junta): palabra -> producto del fichero
  var JCYL = [['CERDO CEBO IBÉRICO', ['cerdo de cebo iberico', 'cerdo cebo iberico', 'cerdo iberico de cebo', 'iberico de cebo', 'cebo iberico', 'cerdo iberico', 'cerdos ibericos', 'iberico', 'iberian pig', 'iberian pigs', 'porc iberique', 'maiale iberico']], ['LECHE DE CABRA', ['leche de cabra', 'goat milk', 'lait de chevre', 'latte di capra']], ['LECHE DE OVEJA', ['leche de oveja', 'sheep milk', 'lait de brebis', 'latte di pecora']], ['LECHE DE VACA', ['leche de vaca', 'leche', 'milk', 'lait', 'latte']], ['CORDERO LECHAL', ['cordero lechal', 'lechazo']], ['CORDERO PASCUAL', ['cordero pascual', 'cordero']], ['TERNEROS/AS', ['terneros', 'ternero', 'ternera', 'terneras']], ['TRIGO BLANDO', ['trigo blando', 'trigo', 'wheat', 'ble', 'frumento']], ['CEBADA 2 C.C.', ['cebada', 'barley', 'orge', 'orzo']], ['MAIZ GRANO', ['maiz', 'corn', 'maize', 'mais']], ['AVENA', ['avena', 'oats', 'avoine']], ['CENTENO', ['centeno', 'rye', 'seigle', 'segale']], ['GIRASOL', ['girasol', 'sunflower', 'tournesol', 'girasole']], ['COLZA', ['colza', 'rapeseed']], ['ALFALFA HENO', ['alfalfa', 'heno', 'heno de alfalfa']], ['REMOLACHA AZUCARERA', ['remolacha azucarera', 'remolacha', 'sugar beet']], ['PATATA MEDIA ESTACION Y TARDIA', ['patata', 'patatas', 'potatoes', 'potato']], ['GARBANZO', ['garbanzo', 'garbanzos']], ['LENTEJA', ['lenteja', 'lentejas']], ['AJO SECO', ['ajo', 'ajos']], ['ZANAHORIA', ['zanahoria', 'zanahorias']], ['HUEVOS', ['huevos', 'huevo', 'eggs']]];
  var LONJA = [['trigo_duro', ['trigo duro', 'durum wheat', 'ble dur', 'grano duro']], ['trigo', ['trigo', 'wheat', 'ble', 'frumento']], ['cebada', ['cebada', 'barley', 'orge', 'orzo']], ['maiz', ['maiz', 'corn', 'maize', 'mais']]];
  var OIL = ['aceite de oliva virgen extra', 'aceite virgen extra', 'aceite de oliva', 'aceite', 'aove', 'oliva virgen extra', 'extra virgin olive oil', 'olive oil', 'huile d olive vierge extra', 'huile d olive', 'olio extra vergine di oliva', 'olio extravergine', 'olio di oliva', 'olio d oliva'];

  // Denominaciones de ibérico: las cuatro DOP de jamón y paleta ibéricos del registro de la UE (datos del registro en data/gi/ES.json)
  var IBDOP = [['PDO-ES-0076', ['dehesa de extremadura']], ['PDO-ES-0077', ['guijuelo']], ['PDO-ES-0009', ['jabugo', 'jamon de huelva']], ['PDO-ES-0506', ['los pedroches', 'pedroches']]];
  var IBW = set('iberico ibericos iberica ibericas iberian iberique iberiques iberici iberiche');
  var IBDEN = set('denominacion denominaciones dop igp designation designations appellation appellations denominazione denominazioni aop pdo');
  var IBHAM = set('jamon jamones paleta paletas ham hams shoulder shoulders jambon jambons epaule prosciutto prosciutti spalla embutido embutidos');
  var IBDAT = set('producto productos product products produit produits prodotto prodotti datos data donnees dati');
  var IBPROD = set('produccion produce producen production produced produzione toneladas tonnes tons tonnellate piezas pieces pezzi valor value valeur valore ventas sales ventes vendite');
  var IBFILL = set('denominacion denominaciones dop origen protegida protegidas designation designations appellation appellations denominazione denominazioni aop pdo protected origin origine controlee protegee protetta de del con sobre tenemos teneis tienes tiene hay tengo dame ver muestra cuales que cuantas cuantos son existen es los las el la un una do we have you got is are there which what how many any of the about show list with quelles quels sont avons nous y a il des le les sur avec quali quante sono abbiamo ci i gli su sui con espana spain espagne spagna espanol spanish espagnol spagnolo relacionados relacionadas related bellota cebo pata negra');

  // Más preguntas sobre el ibérico: censo (cerdas, cebo, peso sobre el total, evolución), precio y su recorrido, datos de cada DOP y lo que no se publica
  var IBPIG = set('cerdo cerdos porcino porcinos cochino cochinos marrano marranos guarro guarros ganado cabana censo cabezas animales pig pigs swine hog hogs herd census head porc porcs porcin porcins cheptel cochon cochons suino suini suinicolo maiale maiali mandria censimento capi');
  var IBSOW = set('cerda cerdas madre madres reproductora reproductoras reproductor reproductores sow sows breeding truie truies reproductrices scrofa scrofe riproduttrici');
  var IBFAT = set('cebo cebados engorde fattening fattened engraissement ingrasso');
  var IBCOUNT = set('cuantos cuantas cuanto numero censo cabezas total hay how many number census head combien nombre effectif tetes quanti quante numero censimento capi');
  var IBSHARE = set('porcentaje proporcion peso parte cuota pct percentage percent share proportion pourcentage part percentuale quota proporzione');
  var IBTREND = set('evolucion tendencia subido sube subiendo bajado baja bajando caido crecido crece aumentado aumenta disminuido historico historia grafico serie anos trend evolution history historical rose risen fallen fell up down increased decreased growth chart evolution tendance augmente baisse historique andamento salito sceso aumentato diminuito storico');
  var IBEXT = set('maximo minimo record mas alto bajo caro barato highest lowest maximum minimum peak plus haut bas massimo minimo piu alto basso');
  var IBRANK = set('mas mayor mayores principal principales ranking donde lider lideres most top largest biggest where plus ou principaux piu dove maggiore principale');
  var IBNOP = set('bellota bellotas montanera acorn acorns gland glands ghianda ghiande montanara fed alimentados alimentado nourri nourris alimentati');
  var IBSLAU = set('sacrificio sacrificios sacrificados sacrificadas matanza matanzas slaughter slaughtered abattage abattages macellazione macellazioni');
  var IBEXP = set('exportacion exportaciones exporta exportan exportado importacion importaciones export exports exported import imports exportation exportations esportazione esportazioni importazioni');
  var IBDOPQ = set('cuando registro registrada registrado registrar consejo regulador sede direccion contacto pliego condiciones documento donde esta ficha informacion info desde ano fecha when was registered registration regulatory council address contact specification where is date since quand enregistree enregistrement conseil regulateur adresse cahier charges ou depuis quando registrata registrazione consiglio regolatore indirizzo contatto disciplinare dove dal');
  var IBMORE = set('hoy actual ahora ultimo ultima dato datos cifra cifras espana spain espagne spagna spanish iberico ibericos iberica ibericas iberian iberique iberiques iberici iberiche today current latest data figure figures actuel aujourd hui dernier donnees chiffres oggi attuale ultimo dati cifre ci sono il y a t en ha han como va van de del tipo raza race breed razza vivo vivos live on in at en the of are is there il la le les los un una che qual cual cuales what which que quel quelle quale quali sur su sul sulla');
  // Comunidad o provincia de la sede del consejo regulador de cada DOP (la zona de producción puede ser más amplia: se dice en la respuesta)
  var IBSEAT = { 'PDO-ES-0076': ['EX', '06'], 'PDO-ES-0077': ['CL', '37'], 'PDO-ES-0009': ['AN', '21'], 'PDO-ES-0506': ['AN', '14'] };

  function parseIber(n) {
    var spain = false, m = n.replace(SPAIN, function () { spain = true; return ' '; }), ws = m.trim() ? m.trim().split(' ') : [];
    var iber = has(ws, IBW), ham = has(ws, IBHAM), bel = has(ws, IBNOP), one = pick(m, IBDOP, 1), pl, rest, rw, ok;
    if (!iber && !ham && !bel && !one) return null;
    var only = function (w, extra) { return !left(w, [IBFILL, IBMORE].concat(extra)).length; };
    // una DOP por su nombre: alta, consejo regulador, pliego…
    if (one) {
      rw = one.n.trim() ? one.n.trim().split(' ') : [];
      return (has(rw, IBDOPQ) || has(ws, IBHAM) || has(rw, IBW) || has(rw, IBDEN) || has(rw, IBNOP)) && only(rw, [IBDOPQ, IBHAM, IBDEN, IBDAT, IBPROD, IBNOP, PRICE, IBCOUNT]) ? { k: 'ibgi', one: one.row[0] } : null;
    }
    pl = findPlace(m); rest = pl ? pl.n : m; rw = rest.trim() ? rest.trim().split(' ') : [];
    var price = has(ws, PRICE) || / (a cuanto|a como) /.test(m), pig = has(rw, IBPIG) || has(rw, IBSOW), dop = has(rw, IBDEN) || ham;
    // denominaciones según la comunidad o provincia de la sede
    if (pl && dop && !pig && !price) {
      var cc = placeCc(pl.pl || pl), id = (pl.pl || pl).id, seat = Object.keys(IBSEAT).filter(function (f) { var z = IBSEAT[f]; return (pl.pl || pl).t === 'c' ? z[0] === id : z[1] === id; });
      if (seat.length && (iber || bel || id === 'EX' || (pl.pl || pl).t === 'p') && only(rw, [IBHAM, IBDEN, IBDAT, IBNOP, IBCOUNT, IBPROD])) return { k: 'ibgi', seat: seat };
      return null;
    }
    // exportación o sacrificio del ibérico: no se publica separado
    if ((iber || bel) && (has(rw, IBEXP) || has(rw, IBSLAU)) && only(rw, [IBPIG, IBHAM, IBEXP, IBSLAU, IBCOUNT, IBTREND, IBPROD, IBNOP])) return pl ? null : { k: 'ibno', what: has(rw, IBEXP) ? 'exp' : 'slau' };
    // bellota, montanera o jamón: no hay precio publicado
    // «precio de la bellota» y «precio del jamón ibérico de bellota» ya tenían su respuesta: no se tocan
    if (price && bel && !(iber && ham) && (ham || iber || / montanera /.test(m)) && only(rw, [IBHAM, IBPIG, IBNOP, IBFAT, PRICE, IBTREND, IBEXT])) return { k: 'ibno', what: 'price' };
    if (!price && bel && (ham || iber) && only(rw, [IBHAM, IBDEN, IBDAT, IBNOP, IBPIG, IBPROD, IBCOUNT])) return pig ? null : { k: 'ibgi' };
    if (!iber) return null;
    // precio del cerdo: recorrido, máximo y mínimo
    if ((price || has(rw, IBTREND) && !pig && has(rw, IBFAT)) && (has(rw, IBTREND) || has(rw, IBEXT)) && only(rw, [IBPIG, IBFAT, PRICE, IBTREND, IBEXT]) && (!pl || placeCc(pl.pl || pl) === 'CL')) return { k: 'ibprice' };
    if (price || pl && !has(rw, IBSHARE)) return null;
    if (has(rw, IBSOW) && only(rw, [IBPIG, IBSOW, IBCOUNT, IBTREND])) return { k: 'ibcensus', s: 'iberianSows' };
    if (has(rw, IBFAT) && (pig || has(rw, IBCOUNT)) && only(rw, [IBPIG, IBFAT, IBCOUNT, IBTREND])) return { k: 'ibcensus', s: 'iberianFattening' };
    if (has(rw, IBSHARE) && only(rw, [IBPIG, IBSHARE, IBCOUNT])) return pl ? { k: 'live', p: SPEC[0], pl: pl.pl || pl } : { k: 'ibcensus', s: 'iberian', share: true };
    if (has(rw, IBTREND) && only(rw, [IBPIG, IBTREND, IBCOUNT])) return { k: 'ibcensus', s: 'iberian', trend: true };
    if (pig && has(rw, IBRANK) && only(rw, [IBPIG, IBRANK, IBCOUNT, set('provincia provincias province provinces hay')])) return { k: 'liverank', p: SPEC[0], by: / (comunidad|comunidades|region|regions|regione|regioni) /.test(m) ? 'c' : 'p' };
    if (pig && has(rw, IBCOUNT) && only(rw, [IBPIG, IBCOUNT])) return { k: 'live', p: SPEC[0], pl: null };
    return null;
  }

  /* ---------- textos ---------- */
  var T = {
    es: { calc: 'Suma de provincias y cuotas: cálculo de Dehesa Index con las cifras de la fuente.', share: 'del total de España', prev: 'un año antes', prov: 'provisional', camp: 'campaña', ares: 'Superficie', prodl: 'Producción', harv: 'Superficie cosechada', openR: 'Ver {c}', openEs: 'Ver España', rain: 'Lluvia', norm: 'Normal del mes ({b})', vs: 'frente a lo normal', tmp: 'Temperatura media', cap: 'Punto de {c}, no la media de la provincia. Es un reanálisis de la NASA, no una estación.', reg: 'Media de toda la comunidad. Es un reanálisis de la NASA, no una estación.', dry: 'La sequía de España se publica por cuenca, no por comunidad ni provincia.', dryL: 'Ver la sequía por cuencas', priceL: 'Precio de la tierra', rentL: 'Arrendamiento de la tierra', perYear: 'al año', noProvRent: 'El MAPA publica el arrendamiento por comunidad, no por provincia. Este es el de {c}.', noType: 'No hay precio publicado de ese tipo de tierra en {c}.', heads: 'cabezas', most: 'Dónde hay más', mostP: 'Dónde se produce más', mostA: 'Dónde hay más superficie', dearest: 'Dónde es más cara la tierra', slau: 'Sacrificio', carc: 'Peso canal', thou: 'miles', sum12: 'Suma de los 12 meses publicados (cálculo de Dehesa Index).', sumN: 'Suma de los {n} meses publicados de {y}; faltan los demás (cálculo de Dehesa Index).', noSl: 'No hay sacrificio publicado de {p} en {c}.', milk: 'Producción de leche de vaca', noCrop: 'El MAPA no publica {p} en {c}.', noLive: 'No hay censo publicado de {p} en {c}.', wine: 'Es uva para vino, no litros de vino.', oil: 'Son toneladas de aceituna, no de aceite.', noPrice: 'No hay un precio publicado de {p} en {c}. Este es el de España.', noPrice0: 'No hay un precio publicado de {p} en {c}.', isIn: 'Lo hay en: {l}.', lonL: 'Ver los mercados con precio', noJam: 'No publicamos el precio del jamón. Esto es el cerdo ibérico de cebo vivo.', onlyCyl: 'Es el precio de Castilla y León, no el de toda España.', max: 'Máximo', min: 'Mínimo', avg: 'Media', series: 'serie desde {d}', pts: '{n} datos', calcAvg: 'Media simple de los datos publicados del periodo (cálculo de Dehesa Index).', partial: 'El año {y} no está completo: llega hasta {d}.', histNote: 'Precios tal como se publicaron, sin descontar la inflación.', wr: { production: 'Mayores productores', exports: 'Mayores exportadores', imports: 'Mayores importadores', consumption: 'Mayores consumidores' }, wn: 'La UE cuenta como un solo bloque. Estimación del USDA para la campaña {y}.', wl: 'Ver el balance mundial', wl2: 'Ver la producción mundial', wshare: 'del total mundial', pac: 'Cuándo se cobra la PAC', adv: 'Anticipo', bal: 'Saldo', advT: 'desde el {d}, hasta el {p} % de los pagos directos', balT: 'del {d} al {e}', pacN: 'Paga cada comunidad autónoma, que decide el día dentro de esos plazos.', pacL: 'Ver la PAC en España', aid: 'Ayudas de la PAC en España', aidN: 'Los importes por hectárea, los ecorregímenes y el complemento para jóvenes están en la página de la PAC, con calculadora.', cost: 'Costes de producción', costN: 'No publicamos un coste único por litro o por kilo. En esta página están los costes agrarios de cada país.', costL: 'Ver costes por país', marg: 'Calcular el margen', margN: 'El margen depende de tus costes: ponlos en la calculadora y usa el precio publicado.', margL: 'Abrir la calculadora', dirN: 'El directorio solo tiene mataderos, lácteas y fábricas de pienso. No tiene almazaras, bodegas ni otras empresas.', dirH: 'Directorio de empresas', dirL: 'Abrir el directorio', elec: 'Precio de la electricidad', elecN: 'No publicamos el precio de la luz para riego.', elecL: 'Ver el monitor de insumos', usl: { lv_all: 'Tierra agraria con edificios', lv_crop: 'Tierra de cultivo', lv_pasture: 'Pastos', rt_crop: 'Tierra de cultivo', rt_crop_irr: 'Cultivo de regadío', rt_crop_dry: 'Cultivo de secano', rt_pasture: 'Pastos' }, acre: 'USD por acre', both: 'Cada precio va en la unidad de su fuente: no son comparables sin más.', week: 'semana del', vsw: 'semana anterior', yago: 'hace un año' },
    en: { calc: 'Sums of provinces and shares: computed by Dehesa Index from the source figures.', share: 'of Spain’s total', prev: 'a year earlier', prov: 'provisional', camp: 'season', ares: 'Area', prodl: 'Production', harv: 'Harvested area', openR: 'See {c}', openEs: 'See Spain', rain: 'Rainfall', norm: 'Normal for the month ({b})', vs: 'versus normal', tmp: 'Mean temperature', cap: 'Point at {c}, not a province average. NASA reanalysis, not a weather station.', reg: 'Average over the whole region. NASA reanalysis, not a weather station.', dry: 'Drought in Spain is published by river basin, not by region or province.', dryL: 'See drought by basin', priceL: 'Farmland price', rentL: 'Farmland rent', perYear: 'per year', noProvRent: 'The ministry publishes rents by region, not by province. This is the one for {c}.', noType: 'There is no published price for that type of land in {c}.', heads: 'head', most: 'Where there are most', mostP: 'Where most is produced', mostA: 'Largest area', dearest: 'Where farmland is dearest', slau: 'Slaughter', carc: 'Carcass weight', thou: 'thousand', sum12: 'Sum of the 12 published months (computed by Dehesa Index).', sumN: 'Sum of the {n} months published for {y}; the rest are missing (computed by Dehesa Index).', noSl: 'No slaughter figures are published for {p} in {c}.', milk: 'Cow’s milk production', noCrop: 'The ministry publishes no {p} in {c}.', noLive: 'No {p} census is published for {c}.', wine: 'These are wine grapes, not litres of wine.', oil: 'These are tonnes of olives, not of oil.', noPrice: 'There is no published {p} price for {c}. This is the one for Spain.', noPrice0: 'There is no published {p} price for {c}.', isIn: 'It is published for: {l}.', lonL: 'See the markets with prices', noJam: 'We do not publish ham prices. This is the live Iberian fattening pig.', onlyCyl: 'This is the price in Castile and León, not in all of Spain.', max: 'High', min: 'Low', avg: 'Average', series: 'series since {d}', pts: '{n} readings', calcAvg: 'Simple average of the published readings in the period (computed by Dehesa Index).', partial: 'Year {y} is not complete: it runs to {d}.', histNote: 'Prices as published, not adjusted for inflation.', wr: { production: 'Largest producers', exports: 'Largest exporters', imports: 'Largest importers', consumption: 'Largest consumers' }, wn: 'The EU counts as a single bloc. USDA estimate for the {y} marketing year.', wl: 'See the world balance', wl2: 'See world production', wshare: 'of the world total', pac: 'When CAP payments are made in Spain', adv: 'Advance', bal: 'Balance', advT: 'from {d}, up to {p}% of direct payments', balT: 'from {d} to {e}', pacN: 'Each autonomous community pays, and picks the day within those windows.', pacL: 'See the CAP in Spain', aid: 'CAP support in Spain', aidN: 'Amounts per hectare, eco-schemes and the young-farmer top-up are on the CAP page, with a calculator.', cost: 'Production costs', costN: 'We do not publish a single cost per litre or per kilo. This page has farm costs for each country.', costL: 'See costs by country', marg: 'Work out the margin', margN: 'The margin depends on your costs: enter them in the calculator and use the published price.', margL: 'Open the calculator', dirN: 'The directory only covers slaughterhouses, dairies and feed mills. It has no oil mills, wineries or other companies.', dirH: 'Company directory', dirL: 'Open the directory', elec: 'Electricity price', elecN: 'We do not publish electricity prices for irrigation.', elecL: 'See the input monitor', usl: { lv_all: 'Farmland incl. buildings', lv_crop: 'Cropland', lv_pasture: 'Pasture', rt_crop: 'Cropland', rt_crop_irr: 'Irrigated cropland', rt_crop_dry: 'Non-irrigated cropland', rt_pasture: 'Pasture' }, acre: 'USD per acre', both: 'Each price is in its source’s unit: they are not directly comparable.', week: 'week of', vsw: 'previous week', yago: 'a year ago' },
    fr: { calc: 'Sommes de provinces et parts : calcul de Dehesa Index à partir des chiffres de la source.', share: 'du total de l’Espagne', prev: 'un an plus tôt', prov: 'provisoire', camp: 'campagne', ares: 'Surface', prodl: 'Production', harv: 'Surface récoltée', openR: 'Voir {c}', openEs: 'Voir l’Espagne', rain: 'Pluie', norm: 'Normale du mois ({b})', vs: 'par rapport à la normale', tmp: 'Température moyenne', cap: 'Point de {c}, pas la moyenne de la province. Réanalyse de la NASA, pas une station.', reg: 'Moyenne de toute la région. Réanalyse de la NASA, pas une station.', dry: 'La sécheresse en Espagne est publiée par bassin, pas par région ni par province.', dryL: 'Voir la sécheresse par bassin', priceL: 'Prix des terres', rentL: 'Fermage', perYear: 'par an', noProvRent: 'Le ministère publie les fermages par région, pas par province. Voici celui de {c}.', noType: 'Aucun prix publié pour ce type de terre : {c}.', heads: 'têtes', most: 'Où il y en a le plus', mostP: 'Où l’on produit le plus', mostA: 'Plus grandes surfaces', dearest: 'Où la terre est la plus chère', slau: 'Abattages', carc: 'Poids carcasse', thou: 'milliers', sum12: 'Somme des 12 mois publiés (calcul de Dehesa Index).', sumN: 'Somme des {n} mois publiés de {y} ; les autres manquent (calcul de Dehesa Index).', noSl: 'Pas d’abattages publiés pour {p} : {c}.', milk: 'Production de lait de vache', noCrop: 'Le ministère ne publie pas {p} : {c}.', noLive: 'Pas de recensement publié pour {p} : {c}.', wine: 'Il s’agit de raisin de cuve, pas de litres de vin.', oil: 'Il s’agit de tonnes d’olives, pas d’huile.', noPrice: 'Pas de prix publié pour {p} : {c}. Voici celui de l’Espagne.', noPrice0: 'Pas de prix publié pour {p} : {c}.', isIn: 'Il est publié pour : {l}.', lonL: 'Voir les marchés avec prix', noJam: 'Nous ne publions pas le prix du jambon. Voici le porc ibérique d’engraissement vif.', onlyCyl: 'C’est le prix de Castille-et-León, pas de toute l’Espagne.', max: 'Maximum', min: 'Minimum', avg: 'Moyenne', series: 'série depuis {d}', pts: '{n} données', calcAvg: 'Moyenne simple des données publiées de la période (calcul de Dehesa Index).', partial: 'L’année {y} n’est pas complète : elle va jusqu’au {d}.', histNote: 'Prix tels que publiés, non corrigés de l’inflation.', wr: { production: 'Premiers producteurs', exports: 'Premiers exportateurs', imports: 'Premiers importateurs', consumption: 'Premiers consommateurs' }, wn: 'L’UE compte comme un seul bloc. Estimation de l’USDA pour la campagne {y}.', wl: 'Voir le bilan mondial', wl2: 'Voir la production mondiale', wshare: 'du total mondial', pac: 'Quand la PAC est versée en Espagne', adv: 'Avance', bal: 'Solde', advT: 'à partir du {d}, jusqu’à {p} % des paiements directs', balT: 'du {d} au {e}', pacN: 'Chaque communauté autonome verse les aides et choisit le jour dans ces délais.', pacL: 'Voir la PAC en Espagne', aid: 'Aides de la PAC en Espagne', aidN: 'Les montants par hectare, les éco-régimes et le complément jeunes sont sur la page de la PAC, avec un calculateur.', cost: 'Coûts de production', costN: 'Nous ne publions pas de coût unique par litre ou par kilo. Cette page donne les coûts agricoles de chaque pays.', costL: 'Voir les coûts par pays', marg: 'Calculer la marge', margN: 'La marge dépend de vos coûts : saisissez-les dans le calculateur avec le prix publié.', margL: 'Ouvrir le calculateur', dirN: 'L’annuaire ne couvre que les abattoirs, les laiteries et les usines d’aliments. Il n’a ni moulins à huile, ni caves, ni autres entreprises.', dirH: 'Annuaire des entreprises', dirL: 'Ouvrir l’annuaire', elec: 'Prix de l’électricité', elecN: 'Nous ne publions pas le prix de l’électricité pour l’irrigation.', elecL: 'Voir le suivi des intrants', usl: { lv_all: 'Terres agricoles avec bâtiments', lv_crop: 'Terres cultivées', lv_pasture: 'Pâturages', rt_crop: 'Terres cultivées', rt_crop_irr: 'Terres cultivées irriguées', rt_crop_dry: 'Terres cultivées non irriguées', rt_pasture: 'Pâturages' }, acre: 'USD par acre', both: 'Chaque prix est dans l’unité de sa source : ils ne sont pas directement comparables.', week: 'semaine du', vsw: 'semaine précédente', yago: 'il y a un an' },
    it: { calc: 'Somme di province e quote: calcolo di Dehesa Index sulle cifre della fonte.', share: 'del totale della Spagna', prev: 'un anno prima', prov: 'provvisorio', camp: 'campagna', ares: 'Superficie', prodl: 'Produzione', harv: 'Superficie raccolta', openR: 'Vedi {c}', openEs: 'Vedi la Spagna', rain: 'Pioggia', norm: 'Norma del mese ({b})', vs: 'rispetto alla norma', tmp: 'Temperatura media', cap: 'Punto di {c}, non la media della provincia. Rianalisi della NASA, non una stazione.', reg: 'Media di tutta la regione. Rianalisi della NASA, non una stazione.', dry: 'La siccità in Spagna è pubblicata per bacino, non per regione né provincia.', dryL: 'Vedi la siccità per bacino', priceL: 'Prezzo dei terreni', rentL: 'Affitto dei terreni', perYear: 'all’anno', noProvRent: 'Il ministero pubblica gli affitti per regione, non per provincia. Questo è quello di {c}.', noType: 'Nessun prezzo pubblicato per quel tipo di terreno: {c}.', heads: 'capi', most: 'Dove ce ne sono di più', mostP: 'Dove si produce di più', mostA: 'Superfici maggiori', dearest: 'Dove la terra è più cara', slau: 'Macellazioni', carc: 'Peso carcassa', thou: 'migliaia', sum12: 'Somma dei 12 mesi pubblicati (calcolo di Dehesa Index).', sumN: 'Somma dei {n} mesi pubblicati del {y}; mancano gli altri (calcolo di Dehesa Index).', noSl: 'Nessuna macellazione pubblicata per {p}: {c}.', milk: 'Produzione di latte vaccino', noCrop: 'Il ministero non pubblica {p}: {c}.', noLive: 'Nessun censimento pubblicato per {p}: {c}.', wine: 'È uva da vino, non litri di vino.', oil: 'Sono tonnellate di olive, non di olio.', noPrice: 'Nessun prezzo pubblicato per {p}: {c}. Questo è quello della Spagna.', noPrice0: 'Nessun prezzo pubblicato per {p}: {c}.', isIn: 'È pubblicato per: {l}.', lonL: 'Vedi i mercati con prezzo', noJam: 'Non pubblichiamo il prezzo del prosciutto. Questo è il suino iberico da ingrasso vivo.', onlyCyl: 'È il prezzo di Castiglia e León, non di tutta la Spagna.', max: 'Massimo', min: 'Minimo', avg: 'Media', series: 'serie dal {d}', pts: '{n} dati', calcAvg: 'Media semplice dei dati pubblicati del periodo (calcolo di Dehesa Index).', partial: 'L’anno {y} non è completo: arriva al {d}.', histNote: 'Prezzi come pubblicati, non corretti per l’inflazione.', wr: { production: 'Maggiori produttori', exports: 'Maggiori esportatori', imports: 'Maggiori importatori', consumption: 'Maggiori consumatori' }, wn: 'L’UE conta come un unico blocco. Stima USDA per la campagna {y}.', wl: 'Vedi il bilancio mondiale', wl2: 'Vedi la produzione mondiale', wshare: 'del totale mondiale', pac: 'Quando si paga la PAC in Spagna', adv: 'Anticipo', bal: 'Saldo', advT: 'dal {d}, fino al {p} % dei pagamenti diretti', balT: 'dal {d} al {e}', pacN: 'Paga ogni comunità autonoma, che sceglie il giorno entro questi termini.', pacL: 'Vedi la PAC in Spagna', aid: 'Aiuti PAC in Spagna', aidN: 'Gli importi per ettaro, gli ecoschemi e il complemento per i giovani sono nella pagina della PAC, con calcolatrice.', cost: 'Costi di produzione', costN: 'Non pubblichiamo un costo unico per litro o per chilo. In questa pagina ci sono i costi agricoli di ogni paese.', costL: 'Vedi i costi per paese', marg: 'Calcolare il margine', margN: 'Il margine dipende dai tuoi costi: inseriscili nella calcolatrice con il prezzo pubblicato.', margL: 'Apri la calcolatrice', dirN: 'L’elenco copre solo macelli, caseifici e mangimifici. Non ha frantoi, cantine né altre imprese.', dirH: 'Elenco delle imprese', dirL: 'Apri l’elenco', elec: 'Prezzo dell’elettricità', elecN: 'Non pubblichiamo il prezzo dell’elettricità per l’irrigazione.', elecL: 'Vedi il monitor degli input', usl: { lv_all: 'Terreni agricoli con edifici', lv_crop: 'Seminativi', lv_pasture: 'Pascoli', rt_crop: 'Seminativi', rt_crop_irr: 'Seminativi irrigui', rt_crop_dry: 'Seminativi non irrigui', rt_pasture: 'Pascoli' }, acre: 'USD per acro', both: 'Ogni prezzo è nell’unità della sua fonte: non sono direttamente confrontabili.', week: 'settimana del', vsw: 'settimana precedente', yago: 'un anno fa' }
  };
  var MAPA = 'MAPA', NASA = 'NASA POWER', EC = 'Comisión Europea · Agri-food Data Portal';
  function tx(l) { return T[l] || T.es; }
  function fmt(s, o) { return s.replace(/\{(\w+)\}/g, function (m, k) { return o[k] !== undefined ? o[k] : m; }); }
  function dt(iso, lang) {   // «2026-11» -> noviembre de 2026; «2026-12-13» -> 13 de diciembre de 2026; «2025» tal cual
    var p = String(iso).split('-'); if (p.length < 2) return String(iso);
    try { return new Date(Date.UTC(+p[0], +p[1] - 1, +(p[2] || 1))).toLocaleDateString(lang, p[2] ? { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' } : { month: 'long', year: 'numeric', timeZone: 'UTC' }); } catch (e) { return String(iso); }
  }
  function dm(mmdd, lang) { var p = mmdd.split('-'); try { return new Date(Date.UTC(2026, +p[0] - 1, +p[1])).toLocaleDateString(lang, { day: 'numeric', month: 'long', timeZone: 'UTC' }); } catch (e) { return mmdd; } }

  /* ---------- análisis de la pregunta ---------- */
  function cut(n, phrases) { // quita la primera frase (la más larga) que aparece; devuelve el texto sin ella o null
    var b = null; phrases.forEach(function (p) { if (n.indexOf(' ' + p + ' ') >= 0 && (!b || p.length > b.length)) b = p; });
    return b ? n.replace(' ' + b + ' ', ' ') : null;
  }
  function pick(n, table, ix) { // fila cuya frase más larga aparece en el texto
    var best = null; table.forEach(function (r) { r[ix].forEach(function (p) { if (n.indexOf(' ' + p + ' ') >= 0 && (!best || p.length > best.p.length)) best = { r: r, p: p }; }); });
    return best ? { row: best.r, n: n.replace(' ' + best.p + ' ', ' ') } : null;
  }
  function has(ws, s) { return ws.some(function (w) { return s[w]; }); }
  function left(ws, sets) { return ws.filter(function (w) { return w && !FILL[w] && !/^\d+$/.test(w) && !sets.some(function (s) { return s[w]; }); }); }

  function parse(q, lang, H) {
    var n = ' ' + H.norm(q) + ' ', spain = false, x, ws, other = OTHER.test(n);
    var W = function () { return n.trim() ? n.trim().split(' ') : []; };
    ws = W(); if (ws.length < 2) return null;
    var year = (/ (20[0-3]\d) /.exec(n) || [])[1] || null;
    var fam = / (que|which|quelle|quelles|quale|quali|cual|cuales|what) (provincia|provincias|province|provinces) /.test(n) || / (por provincias?|by province|par province|per provincia|provincias?|provinces) /.test(n) && has(ws, RANK) ? 'p' : 'c';
    var byReg = / (comunidad|comunidades|provincia|provincias|province|provinces|region|regiones|regions|regione|regioni|communaute|communautes) /.test(n);

    // ---- PAC de España: fechas de cobro y ayudas
    if ((/ (pac|cap payments?|cap subsid(y|ies)) /.test(n) || lang === 'en' && / cap .*(spain|spanish) /.test(n)) && !other) {
      if (/ (cobra|cobran|cobrar|cobro|pagan|paga|pago|pagos|ingresan|ingreso|anticipo|anticipos|payments?|paid|versee|versement|paiement|pagata|pagamento|pagano) /.test(n) && / (cuando|when|quand|quando|fecha|fechas|date|dates|anticipo|anticipos) /.test(n) && !left(ws, [set('pac cap cobra cobran cobrar cobro pagan paga pago pagos ingresan ingreso anticipo anticipos payment payments paid versee versement paiement pagata pagamento pagano cuando when quand quando fecha fechas date dates si made espana spain espagne spagna spanish')]).length) return { k: 'pacdate' };
    }
    if (/ (subvenciones|subvencion|ayudas|subsidies|aides|sussidi|aiuti) /.test(n) && / (jovenes|joven|young|jeunes|giovani|agricultores|ganaderos|farmers|agriculteurs|agricoltori|pac) /.test(n) && !other && !findPlace(n) && !left(ws, [set('subvenciones subvencion ayudas subsidies aides sussidi aiuti jovenes joven young jeunes giovani agricultores agricultor ganaderos ganadero farmers agriculteurs agricoltori agricoltore pac cap directas espana spain espagne spagna')]).length) return { k: 'aid' };

    // ---- valor y alquiler de la tierra en un estado de EE. UU.
    var st = H.state(n);
    if (st) {
      ws = st.n.trim().split(' ');
      if (((has(ws, LAND) || / cash rents? /.test(st.n)) && (has(ws, PRICE) || has(ws, RENT) || / (value|values|valor) /.test(st.n))) && !left(ws, [LAND, PRICE, RENT, set('value values valor cash pasture pastures pastos cropland cultivo')]).length) return { k: 'usland', st: st.code, rent: has(ws, RENT) };
      return null;
    }

    // ---- quién produce, exporta, importa o consume más en el mundo
    x = parseWorld(n, H, byReg); if (x) return x;

    // ---- máximo, mínimo o media de un precio
    x = parseStat(n, H, year); if (x) return x;

    // ---- temas que llevan a una página
    if (/ (cuanto cuesta producir|coste de producir|costes? de produccion|costo de produccion|cost of producing|cost to produce|combien coute la production|cout de production|costo di produzione|quanto costa produrre) /.test(n) && !other && H.product(n.replace(/ (cuanto|cuesta|producir|coste|costes|costo|produccion|cost|producing|produce|to|of|how|much|does|it|combien|coute|la|production|cout|di|produzione|quanto|costa|produrre|un|una|litro|kilo|tonelada|litre|liter|kg|de|a|en|in|espana|spain|espagne|spagna) /g, function () { return ' '; })) && / (litro|litre|liter|kilo|kg|espana|spain|espagne|spagna) /.test(n)) return { k: 'topic', id: 'cost' };
    if (/ (margen|margenes|margin|margins|marge|marges|margine|margini) /.test(n) && !/ (finca|fabrica|factory|gate|usine|industria) /.test(n)) { x = n.replace(/ (margen|margenes|margin|margins|marge|marges|margine|margini|beneficio|del|de|la|el|per|por|hectarea|ha|on|of|du|di|le) /g, ' ').replace(/ (del|de|la|el|per|por|on|of|du|di|le) /g, ' '); if (x.trim() && H.product(x)) return { k: 'topic', id: 'marg' }; }
    if (/ (empresas|companies|entreprises|imprese|aziende|almazaras|bodegas|cooperativas) /.test(n) && !/ (precio|price|prix|prezzo) /.test(n) && / (aceite|vino|almazaras|bodegas|oil|wine|huile|vin|olio|cooperativas) /.test(n) && !left(ws, [set('empresas companies entreprises imprese aziende almazaras bodegas cooperativas aceite oliva vino oil olive wine huile vin olio')]).filter(function (w) { return !findPlace(' ' + w + ' '); }).length) return { k: 'topic', id: 'dir' };
    if (/ (luz|electricidad|electricity|electricite|elettricita) /.test(n) && !left(ws, [PRICE, set('luz electricidad electricity electricite elettricita riego regadio irrigation campo tarifa')]).length) return { k: 'topic', id: 'elec' };

    // ---- denominaciones de ibérico, o una de las cuatro DOP preguntada por su nombre
    x = pick(n, IBDOP, 1);
    if (x) {
      var xw = x.n.trim() ? x.n.trim().split(' ') : [];
      if ((has(xw, IBHAM) || has(xw, IBPROD) || has(xw, PRICE) || has(xw, IBDAT)) && !left(xw, [IBFILL, IBW, IBHAM, IBDAT, IBPROD, PRICE]).length) return { k: 'ibgi', one: x.row[0] };
    } else if (has(ws, IBW) && (has(ws, IBDEN) || has(ws, IBHAM) || has(ws, IBDAT)) && !has(ws, PRICE) && !left(ws, [IBFILL, IBW, IBHAM, IBDAT, IBPROD]).length) return { k: 'ibgi' };

    // ---- jamón y cerdo ibérico
    if (/ (jamon|jamones|ham|jambon|prosciutto) /.test(n) && / (iberico|ibericos|iberian|iberique) /.test(n) && has(ws, PRICE) && !left(ws, [PRICE, set('jamon jamones ham jambon prosciutto iberico ibericos iberian iberique iberici bellota cebo pata negra acorn fed gland ghianda')]).length) return { k: 'jcyl', p: { row: JCYL[0] }, pl: { t: 'c', id: 'CL' }, ham: true, only: true };

    // ---- a partir de aquí, España
    n = n.replace(SPAIN, function () { spain = true; return ' '; }); var pl = findPlace(n); if (pl) n = pl.n;
    if (other) return null;
    ws = W();
    var rank = has(ws, RANK) || / (donde se|where is|where are|ou est|dove si) /.test(n), price = has(ws, PRICE), prod = has(ws, PROD), area = has(ws, AREA), c;

    // cerdo ibérico preguntado en otro sitio («en Extremadura») o por arrobas: solo publica precio Castilla y León, y se dice
    if ((price || / (a cuanto|a como) /.test(n)) && !(pl && placeCc(pl) === 'CL')) {
      c = cut(n, JCYL[0][1]); if (c && (pl || / arrobas? /.test(n)) && !left(c.trim().split(' '), [PRICE, set('cebo vivo esta va sale anda se como ibericos arroba arrobas')]).length) return { k: 'jcyl', p: { row: JCYL[0] }, pl: { t: 'c', id: 'CL' }, only: true };
    }

    // precio nacional de lo que no tiene ficha (lechón, garbanzos…) y del cerdo ibérico
    if (price && !pl) {
      c = pick(n, PMN, 2); if (c && !left(c.n.trim().split(' '), [PRICE]).length) return { k: 'pmn', p: c };
    }
    // «a cuánto está el cebo ibérico»: se entiende como pregunta de precio aunque no diga «precio»
    if ((price || / (a cuanto|a como) /.test(n)) && !pl) {
      c = cut(n, JCYL[0][1]); if (c && !left(c.trim().split(' '), [PRICE, set('cebo vivo esta va sale anda se como ibericos')]).length) return { k: 'jcyl', p: { row: JCYL[0] }, pl: { t: 'c', id: 'CL' }, only: true };
    }
    if (!pl && !spain && !byReg && !(lang === 'es' && has(ws, SLAU))) return null;   // en español, «cabezas sacrificadas» sin país es España (y la respuesta lo dice)

    // lluvia, temperatura, sequía
    if (pl && (has(ws, RAIN) || has(ws, TEMP) || has(ws, DRY)) && !left(ws, [RAIN, TEMP, DRY, COUNT, set('media medias caido cae mm normal mucho poca average moyenne tombe caduta')]).length) return { k: 'rain', pl: pl, dry: has(ws, DRY), temp: has(ws, TEMP) && !has(ws, RAIN) };

    // tierra: precio o alquiler
    var rent = has(ws, RENT), lt = null; LWORD.forEach(function (r) { var s = set(r[0]); if (!lt && has(ws, s)) lt = { ty: r[1], s: s }; });
    if (has(ws, LAND) && (price || rent || / (cara|caro|cher|chere|expensive|valor|value|dearest) /.test(n)) && !left(ws, [LAND, PRICE, RENT, RANK, lt ? lt.s : {}, set('cara caro cher chere expensive valor value dearest cultivo labor arable agricole agricola')]).length) {
      if (pl) return { k: 'land', pl: pl, rent: rent, ty: lt && lt.ty };
      if (rank && !rent) return { k: 'landrank' };
    }
    if (pl && lt && price && !left(ws, [PRICE, lt.s]).length && / (olivar|dehesa|vinedo|pastos|pastizal|regadio|secano) /.test(n)) return { k: 'land', pl: pl, rent: rent, ty: lt.ty };

    // sacrificio
    if (has(ws, SLAU)) { c = pick(n, SLSPEC, 2); if (c && !left(c.n.trim().split(' '), [SLAU, COUNT, set('animales animals')]).length) return { k: 'slau', p: c.row, pl: pl, year: year }; return null; }

    // leche de vaca
    if (has(ws, MILK) && !price && !MILKNOT.test(n) && (prod || rank || pl) && !left(ws, [MILK, PROD, RANK, COUNT, set('vaca vacas cow cows vache vacca litros litres')]).length) { if (pl) return { k: 'milk', pl: pl }; if (rank) return { k: 'milkrank' }; }

    // cabezas de ganado
    c = !price && !prod && pick(n, SPEC, 3);
    if (c && !left(c.n.trim().split(' '), [COUNT, RANK, set('ganado livestock betail bestiame animales')]).length) {
      if (rank && !pl) return { k: 'liverank', p: c.row, by: fam };
      if (pl || spain && has(ws, COUNT)) return { k: 'live', p: c.row, pl: pl };
    }

    // cultivos
    c = pick(n, CROPS, 3);
    if (c && !price) {
      var rest = left(c.n.trim().split(' '), [PROD, AREA, RANK, COUNT, set('toneladas tonnes tons tonnellate siembra sembrado')]);
      if (!rest.length) {
        if (rank && !pl) return { k: 'croprank', p: c.row, by: fam, area: area && !prod };
        if (pl) return { k: 'crop', p: c.row, pl: pl, area: area && !prod };
        if (spain && (prod || area)) return { k: 'crop', p: c.row, pl: null, area: area && !prod };
      }
    }

    // precio de un producto en una provincia o comunidad
    if (pl) {
      var y = cut(n, OIL), clean = function (s) { return !left(s.trim().split(' '), [PRICE, set('virgen extra tonelada blando pienso panificable hoy semana')]).length; };
      if (y && (price || / (virgen|extra|aove) /.test(n)) && clean(y)) return { k: 'oil', pl: pl };
      if (price) {
        var lo = pick(n, LONJA, 1); if (lo && clean(lo.n)) return { k: 'lonja', p: lo.row, pl: pl };
        var jc = pick(n, JCYL, 1); if (jc && placeCc(pl) === 'CL' && clean(jc.n)) return { k: 'jcyl', p: jc, pl: pl };
        var pr = H.product(left(ws, [PRICE]).join(' '), true); if (pr && !/_(us|ca|uk|ab|sk|on|qc|mb|ni)$/.test(pr.slug)) return { k: 'natprice', q: left(ws, [PRICE]).join(' '), p: pr, pl: pl };
      }
    }
    return null;
  }

  var WATTR = [['exports', set('exportador exportadora exportadores exporta exportan exporter exporters exports export exportateur exportateurs exporte exportent esportatore esportatori esporta esportano exportaciones')], ['imports', set('importador importadora importadores importa importan importer importers imports import importateur importateurs importe importent importatore importatori importano importaciones')], ['consumption', set('consumidor consumidores consume consumen consumer consumers consumes consommateur consommateurs consomme consomment consumatore consumatori consumano consumano')], ['production', PROD]];
  var WPSD = { trigo: 'trigo', maiz: 'maiz', arroz: 'arroz', cebada: 'cebada', soja_grano: 'soja', harina_soja: 'harina_soja', colza: 'colza', oliva: 'oliva', cerdo: 'cerdo', vaca: 'vacuno', pollo: 'pollo', leche: 'leche', azucar: 'azucar' };
  function parseWorld(n, H, byReg) {
    var ws = n.trim().split(' '), at = null;
    if (byReg || / (espana|spain|espagne|spagna|ue|eu|europa|europe|union|estado|estados|state|states) /.test(n) || findPlace(n) || !has(ws, RANK)) return null;
    WATTR.forEach(function (a) { if (!at && has(ws, a[1])) at = a; }); if (!at) return null;
    if (!/ (pais|paises|country|countries|pays|paese|paesi|mundo|mundial|world|mondial|mondiale|monde|mondo|quien|quienes|who|qui|chi|donde|where|ou|dove|exportador|exportadores|exportadora|importador|importadores|productor|productores|productora|consumidor|consumidores|exporter|exporters|importer|importers|producer|producers|consumer|consumers|exportateur|exportateurs|importateur|importateurs|producteur|producteurs|consommateur|consommateurs|esportatore|esportatori|importatore|importatori|produttore|produttori|consumatore|consumatori) /.test(n)) return null;
    var rest = left(ws, [RANK, at[1], set('se is')]); if (!rest.length) return null;
    var p = H.product(rest.join(' '), true); if (!p) return null;
    return { k: 'world', attr: at[0], p: p };
  }
  var SMAX = set('maximo maxima maximos highest high peak maximum max record records massimo massima plus_haut'), SMIN = set('minimo minima minimos lowest low minimum min plus_bas'), SAVG = set('media medio promedio average mean moyenne moyen');
  function parseStat(n, H, year) {
    var m = n.replace(/ plus haut /, ' plus_haut ').replace(/ plus bas /, ' plus_bas ').replace(/ (all time|de todos los tiempos|de la historia|di sempre|de tous les temps) /, ' historico '), ws = m.trim().split(' ');
    var hist = / (historico|historica|historicos|historic|historical|historique|storico|storica|record|records|nunca|ever|jamais) /.test(m), kind = has(ws, SMAX) ? 'max' : has(ws, SMIN) ? 'min' : year && has(ws, SAVG) ? 'avg' : null;
    if (!kind || !(hist || year) || findPlace(n)) return null;
    var rest = left(ws, [SMAX, SMIN, SAVG, PRICE, set('historico historica historicos historic historical historique storico storica nunca ever jamais alcanzado durante during')]); if (!rest.length) return null;
    var r = H.region(rest.join(' ')); var p = r.rest && H.product(r.rest, true); if (!p || p.fv) return null;
    return { k: 'stat', kind: kind, year: year ? +year : null, p: p, regions: r.regions };
  }

  /* ---------- respuestas ---------- */
  function regUrl(H, cc) { return H.href('region.html?c=ES&r=' + cc); }
  function lk(H, pl, lang) { var t = tx(lang); return pl ? { href: regUrl(H, placeCc(pl)), label: fmt(t.openR, { c: L(CCAA[placeCc(pl)][0], lang) }) } : { href: H.href('paises.html?c=ES'), label: t.openEs }; }
  function kv(o) { o.kv = true; o.lines = o.lines || []; return o; }
  function where(pl, lang) { return pl ? placeName(pl, lang) : L(['España', 'Spain', 'Espagne', 'Spagna'], lang); }
  function none(h, note, link) { return { kind: 'more', heading: h, cards: [], notes: [note], link: link }; }
  var MED = ['🥇', '🥈', '🥉'];
  function rankCard(rows, o) { // rows: [{name, v, extra}] ordenadas; tres medallas y número en el resto
    o.big = rows[0].name; o.bigUnit = ''; o.lines = rows.slice(0, 5).map(function (r, i) { return (MED[i] || (i + 1) + '.') + ' ' + r.name + ': ' + r.txt; });
    o.raw = rows.slice(0, 5).map(function (r) { return { k: r.k, v: r.v }; }); return kv(o);
  }

  var R = {};
  R.rain = function (I, lang, H) {
    var t = tx(lang), prov = I.pl.t === 'p';
    return H.json(prov ? 'es-climate-provinces.json' : 'region-grid-climate/ES.json').then(function (d) {
      var u = d && (prov ? d.provinces.filter(function (x) { return x.id === I.pl.id; })[0] : d.units.filter(function (x) { return x.mapId === I.pl.id; })[0]); if (!u) return null;
      var m = u.months[u.months.length - 1], nf = H.nf, sg = function (v, dd) { return (v > 0 ? '+' : v < 0 ? '−' : '') + nf(Math.abs(v), lang, dd); }, nm = placeName(I.pl, lang);
      var rn = [t.norm.replace('{b}', d.baseline) + ': ' + nf(m.precipBaselineMm, lang, 1) + ' mm · ' + sg(m.precipAnomalyPct, 0) + ' % ' + t.vs], tl = t.tmp + ': ' + nf(m.tempC, lang, 1) + ' °C (' + sg(m.tempAnomalyC, 1) + ' °C ' + t.vs + ')';
      var c = I.temp ? kv({ title: t.tmp + ' · ' + nm, big: nf(m.tempC, lang, 1), bigUnit: '°C', lines: [sg(m.tempAnomalyC, 1) + ' °C ' + t.vs, t.rain + ': ' + nf(m.precipMm, lang, 1) + ' mm'] }) : kv({ title: t.rain + ' · ' + nm, big: nf(m.precipMm, lang, 1), bigUnit: 'mm', lines: rn.concat([tl]) });
      c.sid = 'nasa_power'; c.period = m.period; c.dateTxt = dt(m.period, lang); c.source = NASA; c.href = regUrl(H, placeCc(I.pl)); c.raw = [{ k: 'precipMm', v: m.precipMm }, { k: 'tempC', v: m.tempC }];
      return { kind: 'more', heading: (I.temp ? t.tmp : t.rain) + ' · ' + nm, cards: [c], notes: (I.dry ? [t.dry] : []).concat([prov ? fmt(t.cap, { c: u.city }) : t.reg]), link: I.dry ? { href: H.href('sequia.html?zona=eu#esute'), label: t.dryL } : lk(H, I.pl, lang) };
    });
  };
  function lastNN(a) { for (var i = (a || []).length - 1; i >= 0; i--) if (a[i] !== null && a[i] !== undefined) return i; return -1; }
  R.land = function (I, lang, H) {
    var t = tx(lang), cc = placeCc(I.pl), prov = I.pl.t === 'p' && !I.rent;
    return H.json('spain-land/land.json').then(function (d) {
      if (!d) return null;
      var S = {}, yr = 0, src = I.rent ? d.rent.ccaa[cc] : d.price.ccaa[cc];
      if (prov) { var pv = d.price.prov.values[I.pl.id] || {}; yr = d.price.prov.year; Object.keys(pv).forEach(function (k) { S[k] = { v: pv[k] }; }); }
      else Object.keys(src || {}).forEach(function (k) { var j = lastNN(src[k]); if (j < 0) return; S[k] = { v: src[k][j], y: d.years[j], p: j > 0 ? src[k][j - 1] : null }; if (d.years[j] > yr) yr = d.years[j]; });
      Object.keys(S).forEach(function (k) { if (S[k].y && S[k].y !== yr) delete S[k]; });
      var nm = I.rent && I.pl.t === 'p' ? L(CCAA[cc][0], lang) : placeName(I.pl, lang), order = I.ty || ['PT', 'GEN', 'TAS', 'TAR', 'OLS', 'OLR', 'VIS', 'PST', 'PRD'], ks = order.filter(function (k) { return S[k]; }), h = (I.rent ? t.rentL : t.priceL) + ' · ' + nm;
      if (!ks.length) return none(h, fmt(t.noType, { c: nm }), lk(H, I.pl, lang));
      var u = '€/ha' + (I.rent ? ' ' + t.perYear : ''), f = S[ks[0]], st = d.status[yr];
      var c = kv({ sid: 'mapa_es', title: L(LTYPE[ks[0]], lang) + ' · ' + nm, big: H.nf(f.v, lang, 0), bigUnit: u, lines: (f.p ? [t.prev + ': ' + H.nf(f.p, lang, 0) + ' €/ha'] : []).concat(ks.slice(1, 6).map(function (k) { return L(LTYPE[k], lang) + ': ' + H.nf(S[k].v, lang, 0) + ' €/ha'; })), period: String(yr), dateTxt: yr + (st === 'provisional' ? ' (' + t.prov + ')' : ''), source: MAPA, href: regUrl(H, cc), raw: ks.slice(0, 6).map(function (k) { return { k: k, v: S[k].v }; }) });
      return { kind: 'more', heading: h, cards: [c], notes: I.rent && I.pl.t === 'p' ? [fmt(t.noProvRent, { c: nm })] : [], link: lk(H, I.pl, lang) };
    });
  };
  R.landrank = function (I, lang, H) {
    var t = tx(lang);
    return H.json('spain-land/land.json').then(function (d) {
      if (!d) return null; var j = d.years.length - 1, y = d.years[j];
      var rows = Object.keys(CCAA).filter(function (c) { return d.price.ccaa[c] && d.price.ccaa[c].PT && d.price.ccaa[c].PT[j] != null; }).map(function (c) { var v = d.price.ccaa[c].PT[j]; return { k: c, v: v, name: L(CCAA[c][0], lang), txt: H.nf(v, lang, 0) + ' €/ha' }; }).sort(function (a, b) { return b.v - a.v; });
      if (!rows.length) return null;
      return { kind: 'more', heading: t.dearest + ' · ' + where(null, lang), cards: [rankCard(rows, { sid: 'mapa_es', title: L(LTYPE.PT, lang) + ' · €/ha', period: String(y), dateTxt: y + (d.status[y] === 'provisional' ? ' (' + t.prov + ')' : ''), source: MAPA, href: regUrl(H, rows[0].k) })], notes: [], link: lk(H, null, lang) };
    });
  };
  function liveVal(d, vr, ps, j) { var s = 0, n = 0; ps.forEach(function (p) { var a = d.v[p] && d.v[p][vr]; if (a && a[j] != null) { s += a[j]; n++; } }); return n === ps.length ? s : null; }   // si falta una provincia no hay suma
  R.live = function (I, lang, H) {
    var t = tx(lang), sp = I.p, nm = where(I.pl, lang), lab = L(sp[2], lang);
    return H.json('spain-livestock/livestock-' + sp[0] + '.json').then(function (d) {
      if (!d) return null; var j = d.periods.length - 1, P = d.periods[j], ps = I.pl ? placeProvs(I.pl) : ['ES'], v = liveVal(d, sp[1], ps, j), tot = d.v.ES[sp[1]] && d.v.ES[sp[1]][j];
      if (v === null) return none(lab + ' · ' + nm, fmt(t.noLive, { p: lab.toLowerCase(), c: nm }), lk(H, I.pl, lang));
      var py = (+P.slice(0, 4) - 1) + P.slice(4), j0 = d.periods.indexOf(py), v0 = j0 >= 0 ? liveVal(d, sp[1], ps, j0) : null, lines = [];
      if (sp[0] === 'bovino' && sp[1] === '01') [['11', ['Vacas lecheras', 'Dairy cows', 'Vaches laitières', 'Vacche da latte']], ['12', ['Otras vacas', 'Other cows', 'Autres vaches', 'Altre vacche']]].forEach(function (z) { var q = liveVal(d, z[0], ps, j); if (q !== null) lines.push(L(z[1], lang) + ': ' + H.nf(q, lang, 0)); });
      if (v0) lines.push(t.prev + ': ' + H.nf(v0, lang, 0));
      if (I.pl && tot) lines.push(H.nf(100 * v / tot, lang, 1) + ' % ' + t.share);
      return { kind: 'more', heading: lab + ' · ' + nm, cards: [kv({ sid: 'mapa_es', title: lab + ' · ' + nm, big: H.nf(v, lang, 0), bigUnit: t.heads, lines: lines, period: P, dateTxt: dt(P, lang), source: MAPA, href: I.pl ? regUrl(H, placeCc(I.pl)) : H.href('ganaderia.html'), raw: [{ k: sp[1], v: v }] })], notes: I.pl ? [t.calc] : [], link: lk(H, I.pl, lang) };
    });
  };
  function placeRows(by, val, fmtv, lang) { // clasificación por comunidad o provincia: solo las que tienen dato completo
    var ks = by === 'p' ? Object.keys(PROV) : Object.keys(CCAA);
    return ks.map(function (k) { var pl = { t: by === 'p' ? 'p' : 'c', id: k }, v = val(placeProvs(pl), pl); return v ? { k: k, v: v, cc: placeCc(pl), name: placeName(pl, lang), txt: fmtv(v) } : null; }).filter(Boolean).sort(function (a, b) { return b.v - a.v; });
  }
  R.liverank = function (I, lang, H) {
    var t = tx(lang), sp = I.p, lab = L(sp[2], lang);
    return H.json('spain-livestock/livestock-' + sp[0] + '.json').then(function (d) {
      if (!d) return null; var j = d.periods.length - 1, rows = placeRows(I.by, function (ps) { return liveVal(d, sp[1], ps, j); }, function (v) { return H.nf(v, lang, 0) + ' ' + t.heads; }, lang); if (!rows.length) return null;
      return { kind: 'more', heading: lab + ' · ' + t.most, cards: [rankCard(rows, { sid: 'mapa_es', title: lab + ' · ' + where(null, lang), period: d.periods[j], dateTxt: dt(d.periods[j], lang), source: MAPA, href: regUrl(H, rows[0].cc) })], notes: I.by === 'p' ? [] : [t.calc], link: { href: H.href('ganaderia.html'), label: t.openEs } };
    });
  };
  R.slau = function (I, lang, H) {
    var t = tx(lang), lab = L(I.p[1], lang), nm = where(I.pl, lang);
    return H.json('spain-slaughter/slaughter.json').then(function (d) {
      if (!d) return null; var k = I.p[0], s = I.pl ? (d.ccaa[CCAA[placeCc(I.pl)][2]] || {})[k] : d.national[k], h = t.slau + ' · ' + lab, link = lk(H, I.pl, lang), big, per, notes = [], cw, lines = [], big0;
      if (I.pl && I.pl.t === 'p') nm = L(CCAA[placeCc(I.pl)][0], lang);
      var u = (k === 'aves' || k === 'conejos' ? t.thou + ' ' : '') + (k === 'aves' || k === 'conejos' ? '' : t.heads), P = d.periods; if (!s) return none(h, fmt(t.noSl, { p: lab.toLowerCase(), c: nm }), link);
      if (I.year) { var ix = P.map(function (p, i) { return p.slice(0, 4) === String(I.year) && s.heads[i] != null ? i : -1; }).filter(function (i) { return i >= 0; }); if (!ix.length) return none(h + ' · ' + nm, fmt(t.noSl, { p: lab.toLowerCase(), c: nm + ', ' + I.year }), link);
        big0 = sum(ix.map(function (i) { return s.heads[i]; })); cw = ix.every(function (i) { return s.carcass[i] != null; }) ? sum(ix.map(function (i) { return s.carcass[i]; })) : null; per = String(I.year); notes.push(ix.length === 12 ? t.sum12 : fmt(t.sumN, { n: ix.length, y: I.year })); }
      else { var j = lastNN(s.heads); if (j < 0) return none(h + ' · ' + nm, fmt(t.noSl, { p: lab.toLowerCase(), c: nm }), link); big0 = s.heads[j]; cw = s.carcass[j]; per = P[j]; if (j >= 12 && s.heads[j - 12] != null) lines.push(t.prev + ': ' + H.nf(s.heads[j - 12], lang, 0)); }
      big = H.nf(big0, lang, 0); if (cw != null) lines.push(t.carc + ': ' + H.nf(cw, lang, 0) + ' t');
      return { kind: 'more', heading: h + ' · ' + nm, cards: [kv({ sid: 'mapa_es', title: h + ' · ' + nm, big: big, bigUnit: u.trim(), lines: lines, period: per, dateTxt: dt(per, lang), source: MAPA, href: link.href, raw: [{ k: k, v: big0 }] })], notes: notes, link: link };
    });
  };
  R.milk = function (I, lang, H) {
    var t = tx(lang), cc = placeCc(I.pl), nm = L(CCAA[cc][0], lang);
    return H.json('spain-milk/infolac.json').then(function (d) {
      var s = d && d.ccaa[CCAA[cc][2]], j = s ? lastNN(s.production) : -1; if (j < 0) return null; var v = s.production[j], nt = d.national.deliveries[j], lines = [];
      if (j >= 12 && s.production[j - 12] != null) lines.push(t.prev + ': ' + H.nf(s.production[j - 12], lang, 0) + ' t'); if (nt) lines.push(H.nf(100 * v / nt, lang, 1) + ' % ' + t.share);
      return { kind: 'more', heading: t.milk + ' · ' + nm, cards: [kv({ sid: 'mapa_es', title: t.milk + ' · ' + nm, big: H.nf(v, lang, 0), bigUnit: 't', lines: lines, period: d.periods[j], dateTxt: dt(d.periods[j], lang), source: MAPA, href: regUrl(H, cc), raw: [{ k: cc, v: v }] })], notes: [t.calc], link: lk(H, I.pl, lang) };
    });
  };
  R.milkrank = function (I, lang, H) {
    var t = tx(lang);
    return H.json('spain-milk/infolac.json').then(function (d) {
      if (!d) return null; var j = lastNN(d.national.deliveries), rows = Object.keys(CCAA).map(function (c) { var s = d.ccaa[CCAA[c][2]], v = s && s.production[j]; return v ? { k: c, v: v, name: L(CCAA[c][0], lang), txt: H.nf(v, lang, 0) + ' t' } : null; }).filter(Boolean).sort(function (a, b) { return b.v - a.v; }); if (!rows.length) return null;
      return { kind: 'more', heading: t.milk + ' · ' + t.mostP, cards: [rankCard(rows, { sid: 'mapa_es', title: t.milk + ' · ' + where(null, lang), period: d.periods[j], dateTxt: dt(d.periods[j], lang), source: MAPA, href: regUrl(H, rows[0].k) })], notes: [], link: { href: H.href('lacteos.html'), label: t.openEs } };
    });
  };
  function cropRow(d, code) { var ks = Object.keys(d.campaigns).sort(), k = ks[ks.length - 1], C = d.campaigns[k], r = C.crops.filter(function (c) { return c.c === code; })[0]; return r ? { y: k, st: C.status, r: r } : null; }
  function cropSum(r, ps, i) { var s = 0, n = 0; ps.forEach(function (p) { var v = r.v[p]; if (v && v[i] != null) { s += v[i]; n++; } }); return n ? s : null; }   // provincia ausente en el libro del MAPA = no se cultiva allí
  function cropNotes(I, t) { return I.p[1] === 'VI1100' && !I.area ? [t.wine] : I.p[1] === 'OL1000' && !I.area ? [t.oil] : []; }
  R.crop = function (I, lang, H) {
    var t = tx(lang), lab = L(I.p[2], lang), nm = where(I.pl, lang);
    return H.json('spain-crops/crops-' + I.p[0] + '.json').then(function (d) {
      var x = d && cropRow(d, I.p[1]); if (!x) return null; var ps = I.pl ? placeProvs(I.pl) : null, g = function (i) { return ps ? cropSum(x.r, ps, i) : x.r.t[i]; }, a = g(0), p = g(4), h = lab + ' · ' + nm;
      if (!a && !p) return none(h, fmt(t.noCrop, { p: lab.toLowerCase(), c: nm }), lk(H, I.pl, lang));
      var ar = I.area && a || !p, main = ar ? a : p, i0 = ar ? 0 : 4, lines = []; if (ar && p) lines.push(t.prodl + ': ' + H.nf(p, lang, 0) + ' t'); if (!ar && a) lines.push(t.ares + ': ' + H.nf(a, lang, 0) + ' ha');
      if (ps && x.r.t[i0]) lines.push(H.nf(100 * main / x.r.t[i0], lang, 1) + ' % ' + t.share);
      return { kind: 'more', heading: h, cards: [kv({ sid: 'mapa_es', title: (ar ? t.ares : t.prodl) + ' · ' + h, big: H.nf(main, lang, 0), bigUnit: ar ? 'ha' : 't', lines: lines, period: x.y, dateTxt: x.y + (x.st === 'provisional' ? ' (' + t.prov + ')' : ''), source: MAPA, href: I.pl ? regUrl(H, placeCc(I.pl)) : H.href('paises.html?c=ES#es-crops'), raw: [{ k: I.p[1], v: main }] })], notes: cropNotes(I, t).concat(ps ? [t.calc] : []), link: { href: H.href('paises.html?c=ES#es-crops'), label: t.openEs } };
    });
  };
  R.croprank = function (I, lang, H) {
    var t = tx(lang), lab = L(I.p[2], lang), i = I.area ? 0 : 4;
    return H.json('spain-crops/crops-' + I.p[0] + '.json').then(function (d) {
      var x = d && cropRow(d, I.p[1]); if (!x) return null; var rows = placeRows(I.by, function (ps) { return cropSum(x.r, ps, i); }, function (v) { return H.nf(v, lang, 0) + (I.area ? ' ha' : ' t') + (x.r.t[i] ? ' (' + H.nf(100 * v / x.r.t[i], lang, 0) + ' %)' : ''); }, lang); if (!rows.length) return null;
      return { kind: 'more', heading: lab + ' · ' + (I.area ? t.mostA : t.mostP), cards: [rankCard(rows, { sid: 'mapa_es', title: lab + ' · ' + where(null, lang) + ' (% ' + t.share + ')', period: x.y, dateTxt: x.y + (x.st === 'provisional' ? ' (' + t.prov + ')' : ''), source: MAPA, href: regUrl(H, rows[0].cc) })], notes: cropNotes(I, t).concat([t.calc]), link: { href: H.href('paises.html?c=ES#es-crops'), label: t.openEs } };
    });
  };
  // precio nacional como apoyo, diciendo claramente que no es el del lugar
  function national(I, lang, H, q, lab) {
    var t = tx(lang), nm = placeName(I.pl, lang);
    return H.price(q, lang).then(function (a) { var cs = a && (a.cards || []).filter(function (c) { if (c.cc === 'ES') return true; var rn = ' ' + H.norm(c.regionName) + ' '; return c.region === 'eu' && c.sid !== 'world_bank' && c.sid !== 'eia' && / (espana|spain|espagne|spagna) /.test(rn) && !Object.keys(PROV).some(function (p) { return rn.indexOf(' ' + H.norm(PROV[p][1]) + ' ') >= 0; }); });   /* el precio de otra provincia no vale como «el de España» */ if (!cs || !cs.length) return none(lab + ' · ' + nm, fmt(t.noPrice0, { p: lab.toLowerCase(), c: nm }), a && a.link || lk(H, I.pl, lang)); return { kind: 'more', heading: lab + ' · ' + nm, cards: cs, notes: [fmt(t.noPrice, { p: lab.toLowerCase(), c: nm })], link: a.link }; });
  }
  R.oil = function (I, lang, H) {
    var t = tx(lang), lab = L(['Aceite de oliva virgen extra', 'Extra virgin olive oil', 'Huile d’olive vierge extra', 'Olio extra vergine di oliva'], lang), ps = placeProvs(I.pl).map(function (p) { return H.norm(PROV[p][1]); });
    return H.json('eu/aceite.json').then(function (d) {
      var s = d && d.series.filter(function (x) { return x.id === 'extra-virgin-olive-oil-up-to-0-8'; })[0]; if (!s) return null;
      var hit = s.regions.filter(function (r) { return r.c === 'ES' && ps.indexOf(H.norm(String(r.m).replace(/\(.*$/, ''))) >= 0 && H.age(r.last[0]) <= 60; });
      if (!hit.length) return national(I, lang, H, 'aceite de oliva', lab);
      return { kind: 'more', heading: lab + ' · ' + placeName(I.pl, lang), cards: hit.slice(0, 4).map(function (r) { var n = String(r.m).replace(/\s*\(.*$/, ''); return kv({ sid: 'eu_agrifood', title: lab + ' · ' + n, big: H.nf(r.last[1], lang, 1), bigUnit: s.unit, lines: [t.vsw + ': ' + H.nf(r.prev[1], lang, 1)].concat(r.yoy ? [t.yago + ': ' + H.nf(r.yoy[1], lang, 1)] : []), period: r.last[0], dateTxt: dt(r.last[0], lang), source: EC, href: H.href('lonjas.html?c=ES&f=aceite'), raw: [{ k: r.m, v: r.last[1] }] }); }), notes: [], link: { href: H.href('lonjas.html?c=ES&f=aceite'), label: t.openEs } };
    });
  };
  R.lonja = function (I, lang, H) {
    var t = tx(lang), k = I.p[0], lab = L({ trigo_duro: ['Trigo duro', 'Durum wheat', 'Blé dur', 'Grano duro'], trigo: ['Trigo blando', 'Common wheat', 'Blé tendre', 'Frumento tenero'], cebada: ['Cebada', 'Barley', 'Orge', 'Orzo'], maiz: ['Maíz', 'Maize', 'Maïs', 'Mais'] }[k], lang), ps = placeProvs(I.pl).map(function (p) { return H.norm(PROV[p][1]); });
    return H.json('views/lonjas.json').then(function (d) {
      var M = d && d.countries.ES && d.countries.ES[k] || [], hit = M.filter(function (m) { return ps.indexOf(H.norm(m.m)) >= 0 && H.age(m.p[m.p.length - 1][0]) <= 60; });
      if (!hit.length) { var jc = placeCc(I.pl) === 'CL' && JCYL.filter(function (r) { return r[1].indexOf(I.p[1][0]) >= 0; })[0]; if (jc) return R.jcyl({ p: { row: jc }, pl: I.pl }, lang, H); var oth = []; M.forEach(function (m) { if (oth.indexOf(m.m) < 0) oth.push(m.m); }); return none(lab + ' · ' + placeName(I.pl, lang), fmt(t.noPrice0, { p: lab.toLowerCase(), c: placeName(I.pl, lang) }) + (oth.length ? ' ' + fmt(t.isIn, { l: oth.join(', ') }) : ''), { href: H.href('lonjas.html?c=ES&f=cereales'), label: t.lonL }); }
      return { kind: 'more', heading: lab + ' · ' + placeName(I.pl, lang), cards: hit.slice(0, 4).map(function (m) { var l = m.p[m.p.length - 1], b = m.p[m.p.length - 2], va = d.labels['var'][m['var']], sg = d.labels.st[m.st]; return kv({ sid: 'eu_agrifood', title: lab + (va && L(va, lang) ? ' ' + L(va, lang) : '') + ' · ' + m.m, big: H.nf(l[1], lang, 1), bigUnit: '€/t', lines: (sg ? [L(sg, lang)] : []).concat(b ? [t.vsw + ': ' + H.nf(b[1], lang, 1)] : []), period: l[0], dateTxt: dt(l[0], lang), source: EC, href: H.href('lonjas.html?c=ES&f=cereales'), raw: [{ k: m.m + '|' + m['var'], v: l[1] }] }); }), notes: [], link: { href: H.href('lonjas.html?c=ES&f=cereales'), label: t.openEs } };
    });
  };
  R.jcyl = function (I, lang, H) {
    var t = tx(lang), name = I.p.row[0];
    return H.json('es-jcyl-prices.json').then(function (d) {
      var p = d && d.products.filter(function (x) { return x.name === name; })[0]; if (!p) return null;
      var sc = I.pl.t === 'c' ? 'CYL' : I.pl.id, s = p.series[sc], lab = (name.charAt(0) + name.slice(1).toLowerCase()).replace('estacion', 'estación').replace('tardia', 'tardía').replace('Maiz', 'Maíz'), nm = placeName(I.pl, lang), iso = function (k) { return String(k).slice(0, 4) + '-' + String(k).slice(4); }, l = s && s[s.length - 1];
      if (!l || H.age(iso(l[0]) + '-28') > 370) return none(lab + ' · ' + nm, fmt(t.noPrice0, { p: lab.toLowerCase(), c: nm }), lk(H, I.pl, lang));
      var y = s.filter(function (z) { return z[0] === l[0] - 100; })[0];
      return { kind: 'more', heading: lab + ' · ' + nm, cards: [kv({ sid: 'jcyl_open_data', title: lab + ' · ' + nm, big: H.nf(l[1], lang, 2), bigUnit: p.unit, lines: y ? [t.yago + ': ' + H.nf(y[1], lang, 2)] : [], period: iso(l[0]), dateTxt: dt(iso(l[0]), lang), source: 'Junta de Castilla y León', href: I.only ? H.href('dehesa.html') : regUrl(H, 'CL'), raw: [{ k: sc, v: l[1] }] })], notes: (I.ham ? [t.noJam] : []).concat(I.only ? [t.onlyCyl] : []), link: I.only ? { href: H.href('dehesa.html'), label: L(['Ver los mercados de la dehesa', 'See the dehesa markets', 'Voir les marchés de la dehesa', 'Vedi i mercati della dehesa'], lang) } : lk(H, I.pl, lang) };
    });
  };
  R.natprice = function (I, lang, H) { return national(I, lang, H, I.q, H.pname(I.p, lang)); };
  R.pmn = function (I, lang, H) {
    var t = tx(lang), r = I.p.row, lab = L(r[1], lang);
    return H.json('spain-prices/pmn.json').then(function (d) {
      var s = d && d.series.filter(function (x) { return x.id === r[0]; })[0], j = s ? lastNN(s.v) : -1; if (j < 0 || H.age(d.weeks[j]) > 120) return null; var b = j > 0 ? s.v[j - 1] : null;
      return { kind: 'more', heading: lab + ' · ' + where(null, lang), cards: [kv({ sid: 'mapa_es', title: lab + ' · ' + where(null, lang), big: H.nf(s.v[j], lang, 2), bigUnit: r[3] ? L(r[3], lang) : s.unit, lines: b != null ? [t.vsw + ': ' + H.nf(b, lang, 2)] : [], period: d.weeks[j], dateTxt: t.week + ' ' + dt(d.weeks[j], lang), source: MAPA, href: H.href('precios.html?region=eu'), raw: [{ k: r[0], v: s.v[j] }] })], notes: [], link: { href: H.href('paises.html?c=ES&g=prices'), label: t.openEs } };
    });
  };
  var WUNIT = { '1000 MT': ['mil t', 'thousand t', 'milliers de t', 'mila t'], '1000 MT CWE': ['mil t canal', 'thousand t carcass', 'milliers de t carcasse', 'mila t carcassa'], MT: ['t', 't', 't', 't'], '1000 60 KG BAGS': ['mil sacos de 60 kg', 'thousand 60-kg bags', 'milliers de sacs de 60 kg', 'mila sacchi da 60 kg'], '1000 480 lb. Bales': ['mil balas de 480 lb', 'thousand 480-lb bales', 'milliers de balles de 480 lb', 'mila balle da 480 lb'] };
  R.world = function (I, lang, H) {
    var t = tx(lang), slug = I.p.slug, id = WPSD[slug], pn = H.pname(I.p, lang), at = I.attr;
    return H.json(id ? 'supply-demand.json' : 'world-production.json').then(function (d) {
      var alt = slug === 'girasol' || slug === 'pipa_girasol' ? 'girasol' : slug, c = d && d.commodities.filter(function (x) { return x.id === (id || alt); })[0]; if (!c) return null;
      var y = c.latestMarketYear, W = c.world && c.world[y] && c.world[y][at], rows = Object.keys(c.countries).map(function (k) { var o = c.countries[k], r = o.years && o.years[y], v = r && r[at], en = o.name || k; return v ? { k: k, v: v, name: /^European Union/.test(en) ? L(['Unión Europea', 'European Union', 'Union européenne', 'Unione europea'], lang) : H.country(en, lang), txt: H.nf(v, lang, 0) + ' ' + (L(WUNIT[c.unit] || [c.unit], lang)) + (W ? ' (' + H.nf(100 * v / W, lang, 0) + ' %)' : '') } : null; }).filter(Boolean).sort(function (a, b) { return b.v - a.v; });
      if (rows.length < 3) return null;
      // el fichero no trae todos los países: solo se listan los puestos que ningún país ausente podría ocupar (total mundial menos lo listado)
      if (W) { var resid = Math.max(0, W - sum(rows.map(function (r) { return r.v; }))); rows = rows.slice(0, 5).filter(function (r) { return r.v >= resid; }); if (!rows.length) return null; }
      var yy = y + '/' + String(y + 1).slice(2), page = id ? 'oferta-demanda.html?c=' + id : 'produccion-mundial.html';
      return { kind: 'more', heading: t.wr[at] + ' · ' + pn, cards: [rankCard(rows, { sid: 'usda_fas_psd', title: t.wr[at] + ' · ' + pn + (W ? ' (% ' + t.wshare + ')' : ''), period: c.publishedMonth, dateTxt: dt(c.publishedMonth, lang), source: 'USDA FAS · PSD Online', href: H.href(page) })], notes: [fmt(t.wn, { y: /CWE|pollo/.test(c.unit + c.id) || c.id === 'leche' ? String(y) : yy })], link: { href: H.href(page), label: id ? t.wl : t.wl2 } };
    });
  };
  R.stat = function (I, lang, H) {
    var t = tx(lang), pn = H.pname(I.p, lang), y = I.year;
    return H.obs(I.p.slug, I.regions).then(function (rows) {
      var cards = [], notes = [];
      rows.forEach(function (r) {
        var pts = r.pts.filter(function (x) { return x.v && (!y || x.d.slice(0, 4) === String(y)); }); if (!pts.length || !y && r.pts.length < 24) return;
        var last = pts[pts.length - 1], c, v, m = pts[0]; pts.forEach(function (x) { if (I.kind === 'max' ? x.v > m.v : x.v < m.v) m = x; }); v = I.kind === 'avg' ? sum(pts.map(function (x) { return x.v; })) / pts.length : m.v;
        c = H.card(r.o, v, I.kind === 'avg' ? String(y) : m.d, lang); c.date = I.kind === 'avg' ? String(y) : m.d; c.dateTxt = I.kind === 'avg' ? y + ' · ' + fmt(t.pts, { n: pts.length }) : dt(r.freq === 'monthly' ? m.d.slice(0, 7) : m.d, lang) + (y ? '' : ' · ' + fmt(t.series, { d: r.pts[0].d.slice(0, 4) })); c.stat = I.kind; cards.push(c);
        if (y && y === +r.pts[r.pts.length - 1].d.slice(0, 4) && last.d.slice(5, 7) !== '12') { var s = fmt(t.partial, { y: y, d: dt(r.freq === 'monthly' ? last.d.slice(0, 7) : last.d, lang) }); if (notes.indexOf(s) < 0) notes.push(s); }
      });
      if (!cards.length) return null;
      return { kind: 'price', heading: t[I.kind] + ' · ' + pn + (y ? ' · ' + y : ''), cards: cards, notes: (I.kind === 'avg' ? [t.calcAvg] : []).concat(notes, [t.histNote], cards.length > 1 ? [t.both] : []), link: { href: H.href('producto.html?p=' + encodeURIComponent(I.p.slug)), label: H.open(lang) } };
    });
  };
  R.usland = function (I, lang, H) {
    var t = tx(lang), nm = H.stateName(I.st);
    return H.json('us-states/' + I.st + '.json').then(function (d) {
      if (!d || !d.series) return null; var ks = (I.rent ? ['rt_crop', 'rt_crop_irr', 'rt_crop_dry', 'rt_pasture'] : ['lv_all', 'lv_crop', 'lv_pasture']).filter(function (k) { return d.series[k] && d.series[k].points.length; }); if (!ks.length) return null;
      var last = function (k) { var p = d.series[k].points; return p[p.length - 1]; }, f = last(ks[0]), P0 = d.series[ks[0]].points, pv = P0[P0.length - 2], yr = f[0], u; ks = ks.filter(function (k) { return last(k)[0] === yr; });
      u = t.acre + (I.rent ? ' ' + t.perYear : ''); var h = (I.rent ? t.rentL : t.priceL) + ' · ' + nm, url = H.href('region.html?c=US&r=' + I.st);
      return { kind: 'more', heading: h, cards: [kv({ sid: 'usda_nass', title: t.usl[ks[0]] + ' · ' + nm, big: H.nf(f[1], lang, 0), bigUnit: u, lines: (pv ? [t.prev + ': ' + H.nf(pv[1], lang, 0)] : []).concat(ks.slice(1).map(function (k) { return t.usl[k] + ': ' + H.nf(last(k)[1], lang, last(k)[1] % 1 ? 1 : 0); })), period: yr, dateTxt: yr, source: 'USDA NASS', href: url, raw: ks.map(function (k) { return { k: k, v: last(k)[1] }; }) })], notes: [], link: { href: url, label: fmt(t.openR, { c: nm }) } };
    });
  };
  R.ibgi = function (I, lang, H) {
    var opt = function (f) { return H.json(f).catch(function () { return null; }); };
    return Promise.all([opt('gi/ES.json'), opt('dehesa.json'), opt('es-jcyl-prices.json')]).then(function (r) {
      var food = r[0] && r[0].food; if (!food) return null;
      var base = lang === 'es' ? 'denominaciones/espana/' : 'en/designations/spain/';
      var dops = IBDOP.map(function (d) { return food.filter(function (f) { return f.f === d[0]; })[0]; }).filter(function (f) { return f && (!I.one || f.f === I.one) && (!I.seat || I.seat.indexOf(f.f) >= 0); });
      if (!dops.length) return null;
      var snap = String(r[0].generatedAt || '').slice(0, 10), snapTxt = snap ? dt(snap, lang) : '';   // fecha de la copia del registro, no la del alta de la DOP
      var head = I.one ? dops[0].n[0] + ' · DOP' : L(['Denominaciones de ibérico', 'Iberian designations', 'Appellations ibériques', 'Denominazioni iberiche'], lang);
      var cards = dops.map(function (f) {
        var iso = f.d, day = dt(iso, lang);
        return kv({ sid: 'eambrosia', title: f.n[0], big: 'DOP', bigUnit: '', lines: [L(['Registrada en la UE: ', 'Registered in the EU: ', 'Enregistrée dans l’UE : ', 'Registrata nell’UE: '], lang) + day].concat(f.g && f.g.a ? [L(['Consejo regulador: ', 'Regulatory council: ', 'Conseil régulateur : ', 'Consiglio regolatore: '], lang) + f.g.a] : []), period: snap, dateTxt: snapTxt, source: 'eAmbrosia', href: H.href(base + f.s + '/') });
      });
      var notes = [L(['No publicamos la producción, el valor ni el precio de estas denominaciones.', 'We do not publish production, value or prices for these designations.', 'Nous ne publions ni la production, ni la valeur, ni le prix de ces appellations.', 'Non pubblichiamo produzione, valore né prezzo di queste denominazioni.'], lang)];
      if (I.seat) notes.push(L(['Filtradas por la sede del consejo regulador: la zona de producción puede abarcar otras regiones (está en cada pliego).', 'Filtered by the regulatory council’s seat: the production area may cover other regions (see each specification).', 'Filtrées selon le siège du conseil régulateur : la zone de production peut couvrir d’autres régions (voir chaque cahier des charges).', 'Filtrate per sede del consiglio regolatore: la zona di produzione può comprendere altre regioni (vedi il disciplinare).'], lang));
      if (!I.one && !I.seat) {
        cards.unshift(kv({ sid: 'eambrosia', title: L(['Jamón y paleta ibéricos · España', 'Iberian ham · Spain', 'Jambon ibérique · Espagne', 'Prosciutto iberico · Spagna'], lang), big: String(dops.length), bigUnit: 'DOP', lines: [dops.map(function (f) { return f.n[0]; }).join(' · ')], period: snap, dateTxt: snapTxt, source: 'eAmbrosia', href: H.href(base) }));
        var se = r[1] && r[1].pigs && r[1].pigs.es && r[1].pigs.es.iberian, lp = se && se[se.length - 1];
        if (lp) cards.push(kv({ sid: 'mapa_es', title: L(['Cerdos ibéricos · España', 'Iberian pigs · Spain', 'Porcs ibériques · Espagne', 'Suini iberici · Spagna'], lang), big: H.nf(lp[1], lang, 0), bigUnit: L(['cabezas', 'head', 'têtes', 'capi'], lang), period: lp[0], dateTxt: dt(lp[0], lang), source: MAPA, href: H.href('dehesa.html') }));
        var jc = r[2] && r[2].products.filter(function (p) { return p.name === JCYL[0][0]; })[0], s = jc && jc.series.CYL, l = s && s[s.length - 1];
        if (l) { var iso = String(l[0]).slice(0, 4) + '-' + String(l[0]).slice(4); if (H.age(iso + '-28') <= 370) cards.push(kv({ sid: 'jcyl_open_data', title: L(['Cerdo de cebo ibérico · Castilla y León', 'Iberian fattening pig · Castile and León', 'Porc ibérique d’engraissement · Castille-et-León', 'Suino iberico da ingrasso · Castiglia e León'], lang), big: H.nf(l[1], lang, 2), bigUnit: jc.unit, period: iso, dateTxt: dt(iso, lang), source: 'Junta de Castilla y León', href: H.href('dehesa.html') })); }
      }
      return { kind: 'more', heading: head, cards: cards, notes: notes, link: { href: H.href('dehesa.html'), label: L(['Ver los mercados de la dehesa', 'See the dehesa markets', 'Voir les marchés de la dehesa', 'Vedi i mercati della dehesa'], lang) } };
    });
  };
  function ibLink(H, lang) { return { href: H.href('dehesa.html'), label: L(['Ver los mercados de la dehesa', 'See the dehesa markets', 'Voir les marchés de la dehesa', 'Vedi i mercati della dehesa'], lang) }; }
  function ibAns(h, cards, notes, H, lang) { return { kind: 'more', heading: h, cards: cards, notes: notes, link: ibLink(H, lang) }; }
  R.ibcensus = function (I, lang, H) {
    return H.json('dehesa.json').then(function (d) {
      var S = d && d.pigs && d.pigs.es, se = S && S[I.s], lp = se && se[se.length - 1]; if (!lp) return null;
      var t = tx(lang), py = (+lp[0].slice(0, 4) - 1) + lp[0].slice(4), prev = se.filter(function (z) { return z[0] === py; })[0], lines = [], notes = [];
      var name = L({ iberian: ['Cerdos ibéricos', 'Iberian pigs', 'Porcs ibériques', 'Suini iberici'], iberianSows: ['Cerdas ibéricas', 'Iberian sows', 'Truies ibériques', 'Scrofe iberiche'], iberianFattening: ['Cerdos ibéricos de cebo', 'Iberian fattening pigs', 'Porcs ibériques à l’engrais', 'Suini iberici da ingrasso'] }[I.s], lang);
      var title = name + ' · ' + where(null, lang), total = S.total && S.total.filter(function (z) { return z[0] === lp[0]; })[0];
      if (prev) { var ch = 100 * (lp[1] / prev[1] - 1); lines.push(t.prev + ': ' + H.nf(prev[1], lang, 0) + ' (' + (ch > 0 ? '+' : '') + H.nf(ch, lang, 1) + ' %)'); notes.push(L(['La variación es un cálculo de Dehesa Index con las dos cifras del censo.', 'The change is Dehesa Index’s own calculation from the two census figures.', 'La variation est un calcul de Dehesa Index à partir des deux chiffres du recensement.', 'La variazione è un calcolo di Dehesa Index sulle due cifre del censimento.'], lang)); }
      if (I.trend) se.slice(-6, -1).forEach(function (z) { lines.push(dt(z[0], lang) + ': ' + H.nf(z[1], lang, 0)); });
      var card = { sid: 'mapa_es', title: title, big: H.nf(lp[1], lang, 0), bigUnit: t.heads, lines: lines, period: lp[0], dateTxt: dt(lp[0], lang), source: MAPA, href: H.href('dehesa.html'), raw: [{ k: I.s, v: lp[1] }] };
      if (I.share) { if (!total) return null; card.big = H.nf(100 * lp[1] / total[1], lang, 1); card.bigUnit = L(['% del porcino', '% of all pigs', '% des porcins', '% dei suini'], lang); card.lines = [H.nf(lp[1], lang, 0) + ' / ' + H.nf(total[1], lang, 0) + ' ' + t.heads].concat(lines); notes = [L(['Porcentaje calculado por Dehesa Index: cerdos ibéricos entre todo el porcino del censo.', 'Share computed by Dehesa Index: Iberian pigs over all pigs in the census.', 'Part calculée par Dehesa Index : porcs ibériques sur l’ensemble des porcins.', 'Quota calcolata da Dehesa Index: suini iberici su tutti i suini.'], lang)]; }
      return ibAns(title, [kv(card)], notes, H, lang);
    });
  };
  R.ibprice = function (I, lang, H) {
    return H.json('es-jcyl-prices.json').then(function (d) {
      var p = d && d.products.filter(function (x) { return x.name === JCYL[0][0]; })[0], s = p && p.series.CYL, l = s && s[s.length - 1]; if (!l) return null;
      var t = tx(lang), iso = function (k) { return String(k).slice(0, 4) + '-' + String(k).slice(4); }; if (H.age(iso(l[0]) + '-28') > 370) return null;
      var y = s.filter(function (z) { return z[0] === l[0] - 100; })[0], hi = s[0], lo = s[0]; s.forEach(function (z) { if (z[1] > hi[1]) hi = z; if (z[1] < lo[1]) lo = z; });
      var f = function (z) { return H.nf(z[1], lang, 2) + ' (' + dt(iso(z[0]), lang) + ')'; }, lines = [];
      if (y) { var ch = 100 * (l[1] / y[1] - 1); lines.push(t.yago + ': ' + H.nf(y[1], lang, 2) + ' (' + (ch > 0 ? '+' : '') + H.nf(ch, lang, 1) + ' %)'); }
      lines.push(L(['Máximo', 'High', 'Maximum', 'Massimo'], lang) + ': ' + f(hi)); lines.push(L(['Mínimo', 'Low', 'Minimum', 'Minimo'], lang) + ': ' + f(lo));
      var title = L(['Cerdo de cebo ibérico · Castilla y León', 'Iberian fattening pig · Castile and León', 'Porc ibérique d’engraissement · Castille-et-León', 'Suino iberico da ingrasso · Castiglia e León'], lang);
      var note = L(['Máximo y mínimo desde {d}. Variación calculada por Dehesa Index.', 'High and low since {d}. Change computed by Dehesa Index.', 'Maximum et minimum depuis {d}. Variation calculée par Dehesa Index.', 'Massimo e minimo da {d}. Variazione calcolata da Dehesa Index.'], lang).replace('{d}', dt(iso(s[0][0]), lang));
      return ibAns(title, [kv({ sid: 'jcyl_open_data', title: title, big: H.nf(l[1], lang, 2), bigUnit: p.unit, lines: lines, period: iso(l[0]), dateTxt: dt(iso(l[0]), lang), source: 'Junta de Castilla y León', href: H.href('dehesa.html'), raw: [{ k: 'CYL', v: l[1] }] })], [note, tx(lang).onlyCyl], H, lang);
    });
  };
  R.ibno = function (I, lang, H) {
    var h = L({ price: ['Precio de la bellota y del jamón', 'Acorn and ham prices', 'Prix du gland et du jambon', 'Prezzo della ghianda e del prosciutto'], exp: ['Comercio exterior del ibérico', 'Iberian pig trade', 'Commerce extérieur de l’ibérique', 'Commercio estero dell’iberico'], slau: ['Sacrificio de ibérico', 'Iberian pig slaughter', 'Abattage de porcs ibériques', 'Macellazione di suini iberici'] }[I.what], lang);
    var n = L({ price: ['No publicamos precio de la bellota, de la montanera ni del jamón. El único precio de ibérico que tenemos es el del cerdo de cebo en Castilla y León.', 'We do not publish a price for acorns, montanera pigs or ham. The only Iberian price we have is the fattening pig in Castile and León.', 'Nous ne publions pas de prix du gland, de la montanera ni du jambon. Le seul prix ibérique disponible est celui du porc d’engraissement en Castille-et-León.', 'Non pubblichiamo il prezzo della ghianda, della montanera né del prosciutto. L’unico prezzo iberico è quello del suino da ingrasso in Castiglia e León.'],
      exp: ['No publicamos el comercio exterior separado para el ibérico: las cifras de porcino juntan todas las razas.', 'We do not publish foreign trade for Iberian pork separately: pork figures cover all breeds.', 'Nous ne publions pas le commerce de l’ibérique à part : les chiffres du porc réunissent toutes les races.', 'Non pubblichiamo il commercio estero dell’iberico a parte: i dati sul suino comprendono tutte le razze.'],
      slau: ['No publicamos el sacrificio separado para el ibérico: el dato de sacrificio junta todas las razas.', 'We do not publish Iberian slaughter separately: slaughter figures cover all breeds.', 'Nous ne publions pas l’abattage des ibériques à part : les chiffres réunissent toutes les races.', 'Non pubblichiamo la macellazione degli iberici a parte: i dati comprendono tutte le razze.'] }[I.what], lang);
    return Promise.resolve(ibAns(h, [], [n], H, lang));
  };
  R.pacdate = function (I, lang, H) {
    var t = tx(lang);
    return H.json('cap/index.json').then(function (d) {
      var D = d && d.watch && d.watch.deadlines || [], g = function (id) { return D.filter(function (x) { return x.cc === 'ES' && x.id === id; })[0]; }, a = g('advance'), b = g('balance'); if (!a || !b) return null;
      var pc = (/hasta el (\d+) ?%/.exec(a.text) || [])[1], end = /al 30 de junio/.test(b.text) ? '06-30' : null; if (!pc || !end) return null;   // si cambia el texto legal, no se responde con una fecha vieja
      var mk = function (ti, big) { return kv({ sid: 'boe_es', title: ti, big: '', lines: [big], period: 'RD 1048/2022', dateTxt: 'RD 1048/2022, art. 118', source: 'BOE', href: H.href('pac.html') }); };
      return { kind: 'more', heading: t.pac, cards: [mk(t.adv, fmt(t.advT, { d: dm(a.date.slice(5), lang), p: pc })), mk(t.bal, fmt(t.balT, { d: dm(b.date.slice(5), lang), e: dm(end, lang) }))], notes: [t.pacN], link: { href: H.href('pac.html'), label: t.pacL } };
    });
  };
  R.aid = function (I, lang, H) { var t = tx(lang); return Promise.resolve(none(t.aid, t.aidN, { href: H.href('pac.html'), label: t.pacL })); };
  var TOPIC = { cost: ['cost', 'costN', 'costes-pais.html', 'costL'], marg: ['marg', 'margN', 'calculadora.html', 'margL'], dir: ['dirH', 'dirN', 'directorio.html', 'dirL'], elec: ['elec', 'elecN', 'monitor-insumos.html', 'elecL'] };
  R.topic = function (I, lang, H) { var t = tx(lang), x = TOPIC[I.id]; return Promise.resolve(none(t[x[0]], t[x[1]], { href: H.href(x[2]), label: t[x[3]] })); };

  // Preguntas del ibérico: se miran antes que el resto (parseIber solo responde si entiende todas las palabras)
  function iber(query, lang, H) {
    var I = null; try { I = parseIber(' ' + H.norm(query) + ' '); } catch (e) { I = null; }
    return I ? run(I, lang, H) : null;
  }
  // Devuelve una promesa con la respuesta, o null si la pregunta no es de las de este módulo
  function answer(query, lang, H) {
    var I = null; try { I = parse(query, lang, H); } catch (e) { I = null; }
    return I ? run(I, lang, H) : null;
  }
  function run(I, lang, H) {
    return R[I.k](I, lang, H).then(function (a) {
      if (a) a.intent = { kind: a.kind, more: I.k, product: I.p && I.p.slug || null, place: I.pl ? I.pl.id : null, by: I.by, stat: I.kind, regions: I.regions || [], states: I.st ? [I.st] : [], countries: [], full: false };
      return a;
    }, function () { return null; });
  }
  var API = { answer: answer, iber: iber, parse: parse, PROV: PROV, CCAA: CCAA, findPlace: findPlace, _: { left: left, has: has, pick: pick, RANK: RANK, PRICE: PRICE, PROD: PROD, AREA: AREA, LAND: LAND, RAIN: RAIN, TEMP: TEMP, MILK: MILK, MILKNOT: MILKNOT, COUNT: COUNT, SPEC: SPEC, CROPS: CROPS } };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.DehesaAnswersMore = API;
})(typeof window !== 'undefined' ? window : globalThis);
