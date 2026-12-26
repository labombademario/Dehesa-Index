/* Preguntas en inglés, francés e italiano: se pasan a la forma en español que el buscador ya entiende y se responden
   en el idioma original. Solo actúa cuando reconoce la frase entera, el producto y el lugar: si no, no inventa nada. */
(function (root) {
  'use strict';

  /* producto en español (como lo entiende el motor) | inglés | francés | italiano. Sinónimos separados por «,» y ya sin acentos */
  var P = [
    ['aceite de oliva', 'olive oil,extra virgin olive oil,virgin olive oil', 'huile d olive,huiles d olive', 'olio d oliva,olio di oliva,olio extravergine'],
    ['aceite', 'oil', 'huile', 'olio'],
    ['leche de cabra', 'goat milk,goat s milk', 'lait de chevre', 'latte di capra,latte caprino'],
    ['leche de oveja', 'sheep milk,sheep s milk,ewe milk,ewe s milk', 'lait de brebis', 'latte di pecora,latte ovino'],
    ['leche', 'milk,raw milk,cow milk,cow s milk', 'lait,lait de vache', 'latte,latte vaccino'],
    ['trigo duro', 'durum wheat,durum', 'ble dur', 'grano duro,frumento duro'],
    ['trigo', 'wheat,soft wheat,common wheat,milling wheat,bread wheat', 'ble,ble tendre,froment', 'grano,grano tenero,frumento'],
    ['cebada', 'barley,malting barley,feed barley', 'orge', 'orzo'],
    ['maíz', 'corn,maize,grain corn', 'mais', 'mais,granoturco'],
    ['avena', 'oats,oat', 'avoine', 'avena'],
    ['centeno', 'rye', 'seigle', 'segale'],
    ['sorgo', 'sorghum,milo', 'sorgho', 'sorgo'],
    ['triticale', 'triticale', 'triticale', 'triticale'],
    ['arroz', 'rice,paddy rice', 'riz', 'riso'],
    ['soja', 'soybeans,soybean,soya,soy,soya beans', 'soja', 'soia'],
    ['colza', 'rapeseed,canola,oilseed rape', 'colza,canola', 'colza'],
    ['girasol', 'sunflower,sunflowers,sunflower seed,sunflower seeds', 'tournesol', 'girasole,girasoli'],
    ['algodón', 'cotton', 'coton', 'cotone'],
    ['azúcar', 'sugar,white sugar', 'sucre', 'zucchero'],
    ['remolacha', 'sugar beet,sugarbeet,beet', 'betterave,betterave sucriere', 'barbabietola,barbabietole'],
    ['patata', 'potatoes,potato,spuds', 'pomme de terre,pommes de terre,patates', 'patata,patate'],
    ['tomate', 'tomatoes,tomato', 'tomate,tomates', 'pomodoro,pomodori'],
    ['cebolla', 'onions,onion', 'oignon,oignons', 'cipolla,cipolle'],
    ['ajo', 'garlic', 'ail', 'aglio'],
    ['pimiento', 'peppers,pepper,bell peppers,sweet peppers', 'poivron,poivrons', 'peperone,peperoni'],
    ['lechuga', 'lettuce,lettuces', 'laitue,salade', 'lattuga'],
    ['zanahoria', 'carrots,carrot', 'carotte,carottes', 'carota,carote'],
    ['pepino', 'cucumbers,cucumber', 'concombre,concombres', 'cetriolo,cetrioli'],
    ['calabacín', 'zucchini,courgettes,courgette', 'courgette,courgettes', 'zucchine,zucchina'],
    ['berenjena', 'eggplant,eggplants,aubergine,aubergines', 'aubergine,aubergines', 'melanzana,melanzane'],
    ['coliflor', 'cauliflower,cauliflowers', 'chou fleur', 'cavolfiore'],
    ['brócoli', 'broccoli', 'brocoli', 'broccoli'],
    ['espárrago', 'asparagus', 'asperge,asperges', 'asparagi,asparago'],
    ['naranja', 'oranges,orange', 'orange,oranges', 'arance,arancia'],
    ['mandarina', 'mandarins,mandarin,tangerines,clementines', 'mandarine,mandarines,clementine,clementines', 'mandarini,clementine'],
    ['limón', 'lemons,lemon', 'citron,citrons', 'limone,limoni'],
    ['manzana', 'apples,apple', 'pomme,pommes', 'mele,mela'],
    ['pera', 'pears,pear', 'poire,poires', 'pere,pera'],
    ['melocotón', 'peaches,peach', 'peche,peches', 'pesche,pesca'],
    ['nectarina', 'nectarines,nectarine', 'nectarine,nectarines', 'nettarine,pesche noci'],
    ['albaricoque', 'apricots,apricot', 'abricot,abricots', 'albicocca,albicocche'],
    ['ciruela', 'plums,plum', 'prune,prunes', 'prugna,prugne,susine'],
    ['cereza', 'cherries,cherry', 'cerise,cerises', 'ciliegia,ciliegie'],
    ['fresa', 'strawberries,strawberry', 'fraise,fraises', 'fragole,fragola'],
    ['sandía', 'watermelons,watermelon', 'pasteque,pasteques', 'anguria,angurie,cocomero'],
    ['melón', 'melons,melon', 'melon,melons', 'melone,meloni'],
    ['uva', 'grapes,grape,table grapes', 'raisin,raisins', 'uva'],
    ['kiwi', 'kiwis,kiwi,kiwifruit', 'kiwi,kiwis', 'kiwi'],
    ['aguacate', 'avocados,avocado', 'avocat,avocats', 'avocado'],
    ['higo', 'figs,fig', 'figue,figues', 'fichi,fico'],
    ['almendra', 'almonds,almond', 'amande,amandes', 'mandorle,mandorla'],
    ['nuez', 'walnuts,walnut', 'noix', 'noci,noce'],
    ['pistacho', 'pistachios,pistachio', 'pistache,pistaches', 'pistacchio,pistacchi'],
    ['avellana', 'hazelnuts,hazelnut', 'noisette,noisettes', 'nocciole,nocciola'],
    ['castaña', 'chestnuts,chestnut', 'chataigne,chataignes,marrons', 'castagne,castagna'],
    ['aceituna', 'olives,olive,table olives', 'olive,olives', 'olive,oliva'],
    ['vino', 'wine,wines,bulk wine', 'vin,vins', 'vino,vini'],
    ['corcho', 'cork', 'liege', 'sughero'],
    ['madera', 'timber,wood,lumber,roundwood', 'bois', 'legname,legno'],
    ['miel', 'honey', 'miel', 'miele'],
    ['lana', 'wool', 'laine', 'lana'],
    ['alfalfa', 'alfalfa,lucerne', 'luzerne', 'erba medica'],
    ['heno', 'hay', 'foin', 'fieno'],
    ['paja', 'straw', 'paille', 'paglia'],
    ['cerdo', 'pork,pigs,pig,hogs,hog,pig meat,pigmeat,swine', 'porc,porcs,cochon,cochons', 'maiale,maiali,suino,suini'],
    ['lechón', 'piglets,piglet,weaner pigs', 'porcelet,porcelets', 'suinetto,suinetti'],
    ['cordero', 'lamb,lambs,lamb meat', 'agneau,agneaux', 'agnello,agnelli'],
    ['ternera', 'veal', 'veau,veaux', 'vitello,vitelli'],
    ['vacuno', 'beef,cattle,beef cattle,beef meat', 'boeuf,bovins,viande bovine', 'manzo,bovini,carne bovina'],
    ['pollo', 'chicken,chickens,broilers,broiler,poultry', 'poulet,poulets,volaille', 'pollo,polli'],
    ['pavo', 'turkey meat,turkeys', 'dinde,dindes', 'tacchino,tacchini'],
    ['conejo', 'rabbit,rabbits', 'lapin,lapins', 'coniglio,conigli'],
    ['cabrito', 'kid goat,kid goats,goat kid,goat kids', 'chevreau,chevreaux', 'capretto,capretti'],
    ['huevos', 'eggs,egg', 'oeufs,oeuf', 'uova,uovo'],
    ['mantequilla', 'butter', 'beurre', 'burro'],
    ['queso', 'cheese,cheeses', 'fromage,fromages', 'formaggio,formaggi'],
    ['leche desnatada en polvo', 'skimmed milk powder,skim milk powder,smp', 'lait ecreme en poudre,poudre de lait ecreme', 'latte scremato in polvere'],
    ['gasóleo', 'diesel,agricultural diesel,farm diesel,red diesel', 'gazole,gasoil,gnr', 'gasolio,gasolio agricolo'],
    ['urea', 'urea', 'uree', 'urea'],
    ['abono', 'fertiliser,fertilizer,fertilisers,fertilizers', 'engrais', 'concime,concimi,fertilizzanti'],
    ['pienso', 'feed,animal feed,compound feed', 'aliment du betail', 'mangime,mangimi']
  ];
  /* animales para «cuántos… hay» */
  var A = [
    ['ovejas', 'sheep,ewes', 'moutons,brebis,ovins', 'pecore,ovini'],
    ['cabras', 'goats,goat', 'chevres,caprins', 'capre,caprini'],
    ['vacas', 'cows,cow,cattle,head of cattle,bovines', 'vaches,bovins', 'mucche,vacche,bovini'],
    ['cerdos', 'pigs,pig,hogs,swine', 'porcs,cochons', 'maiali,suini']
  ];
  /* país en español | inglés | francés | italiano */
  var C = [
    ['España', 'spain', 'espagne', 'spagna'], ['Francia', 'france', 'france', 'francia'], ['Italia', 'italy', 'italie', 'italia'],
    ['Alemania', 'germany', 'allemagne', 'germania'], ['Estados Unidos', 'united states of america,united states,usa,us,u s,america', 'etats unis', 'stati uniti,usa'],
    ['Polonia', 'poland', 'pologne', 'polonia'], ['Portugal', 'portugal', 'portugal', 'portogallo'], ['Reino Unido', 'united kingdom,great britain,britain,uk', 'royaume uni', 'regno unito'],
    ['Canadá', 'canada', 'canada', 'canada'], ['Australia', 'australia', 'australie', 'australia'], ['Países Bajos', 'netherlands,holland', 'pays bas', 'paesi bassi,olanda'],
    ['Bélgica', 'belgium', 'belgique', 'belgio'], ['Irlanda', 'ireland', 'irlande', 'irlanda'], ['Austria', 'austria', 'autriche', 'austria'], ['Dinamarca', 'denmark', 'danemark', 'danimarca'],
    ['Suecia', 'sweden', 'suede', 'svezia'], ['Finlandia', 'finland', 'finlande', 'finlandia'], ['Grecia', 'greece', 'grece', 'grecia'], ['Hungría', 'hungary', 'hongrie', 'ungheria'],
    ['Rumanía', 'romania', 'roumanie', 'romania'], ['Bulgaria', 'bulgaria', 'bulgarie', 'bulgaria'], ['Chequia', 'czechia,czech republic', 'tchequie', 'cechia,repubblica ceca'],
    ['Eslovaquia', 'slovakia', 'slovaquie', 'slovacchia'], ['Eslovenia', 'slovenia', 'slovenie', 'slovenia'], ['Croacia', 'croatia', 'croatie', 'croazia'], ['Lituania', 'lithuania', 'lituanie', 'lituania'],
    ['Letonia', 'latvia', 'lettonie', 'lettonia'], ['Estonia', 'estonia', 'estonie', 'estonia'], ['China', 'china', 'chine', 'cina'], ['Brasil', 'brazil', 'bresil', 'brasile'],
    ['Argentina', 'argentina', 'argentine', 'argentina'], ['México', 'mexico', 'mexique', 'messico'], ['Marruecos', 'morocco', 'maroc', 'marocco'], ['Japón', 'japan', 'japon', 'giappone'],
    ['Ucrania', 'ukraine', 'ukraine', 'ucraina'], ['Rusia', 'russia', 'russie', 'russia'], ['India', 'india', 'inde', 'india'], ['Turquía', 'turkey,turkiye', 'turquie', 'turchia'],
    ['Nueva Zelanda', 'new zealand', 'nouvelle zelande', 'nuova zelanda'], ['Unión Europea', 'european union,europe,eu', 'union europeenne,europe,ue', 'unione europea,europa,ue']
  ];
  var IX = { en: 1, fr: 2, it: 3 };

  function escre(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
  function table(rows, i) {
    var out = [];
    rows.forEach(function (r) { r[i].split(',').forEach(function (a) { out.push([a, r[0]]); }); });
    out.sort(function (a, b) { return b[0].length - a[0].length; });
    return out;
  }
  var cache = {};
  function dict(lang) { var i = IX[lang]; return cache[lang] || (cache[lang] = { p: table(P, i), a: table(A, i), c: table(C, i) }); }

  /* sustituye cada nombre conocido por una marca y devuelve la lista en el orden de la frase */
  function mark(s, pairs, tag, found) {
    pairs.forEach(function (x) {
      var re = new RegExp(' ' + escre(x[0]) + ' ', 'g');
      while (re.test(s)) { s = s.replace(re, ' ' + tag + found.length + ' '); found.push(x[1]); re.lastIndex = 0; }
    });
    return s;
  }
  function markPlaces(s, lang, M, out) {
    if (M) {
      var guard = 0, pl;
      // comunidades y provincias (con sus nombres en los cuatro idiomas), antes que los países
      while (guard++ < 3 && (pl = M.findPlace(s.replace(/ (in|a|en) (zzl\d) /g, ' $1 $2 ')))) {
        var es = pl.t === 'c' ? M.CCAA[pl.id][0][0] : M.PROV[pl.id][1];
        s = pl.n.length < s.length ? insert(s, pl.n, ' zzl' + out.length + ' ') : s; out.push(es);
      }
    }
    return mark(s, dict(lang).c, 'zzl', out);
  }
  function insert(before, after, tok) {   // «after» es «before» sin el nombre del lugar: la marca va en ese hueco
    var i = 0; while (i < after.length && before[i] === after[i]) i++;
    var cut = before.length - after.length, head = before.slice(0, i).replace(/ $/, ''), tail = before.slice(i + cut).replace(/^ /, '');
    return head + tok + tail;
  }

  /* ---------- frases ---------- */
  var L = '(?:(?:in|for|at|of|from|across|en|au|aux|a|dans|dans les|dans la|nel|negli|nelle|nella|per|di) (?:the |la |le |les |l )?)?zzl(\\d)';
  var p = 'zzp(\\d)', a = 'zza(\\d)', ART = '(?:(?:the|a|an|le|la|les|l|du|de la|de l|des|de|d|il|lo|i|gli|del|dello|della|dell|dei|degli|delle|di|my|mon|ma|mes|mio|mia) )?';
  var P_ = ART + p, L2 = L + ' (?:and|vs|versus|or|compared (?:to|with)|et|e|ed|ou|o) ' + L;
  var WHEN = { en: [['today|now|right now|currently', ''], ['tomorrow', ' mañana'], ['this week', ' esta semana'], ['this weekend|at the weekend|on the weekend', ' este fin de semana']],
    fr: [['aujourd hui|maintenant', ''], ['demain', ' mañana'], ['cette semaine', ' esta semana'], ['ce week end', ' este fin de semana']],
    it: [['oggi|adesso|ora', ''], ['domani', ' mañana'], ['questa settimana', ' esta semana'], ['questo fine settimana|nel fine settimana', ' este fin de semana']] };

  /* [regex, plantilla]. {P} producto, {A} animal, {L} y {M} lugares, {n} número o año, {T} texto libre */
  function R(src, out, groups) { return [new RegExp('^(?:' + src + ')$'), out, groups]; }
  var EN = [], FR = [], IT = [];
  function add(list, out, groups, forms) { forms.forEach(function (f) { list.push(R(f, out, groups)); }); }

  var W = '(?:what is|what s|whats|how much is|tell me|show me|give me)';
  var PW = '(?:price|prices|cost|quote|quotes|quotation|market price|market|value|rate)';
  add(EN, 'precio del {P} en {L} y {M}', 'PLM', [
    '(?:compare )?(?:the )?' + p + ' ' + PW + ' (?:between )?' + L2, '(?:compare )?(?:the )?' + PW + ' of ' + P_ + ' (?:between )?' + L2,
    'compare ' + P_ + ' (?:prices? )?(?:in |between )?' + L2, L2 + ' ' + p + ' ' + PW,
    '(?:what is the )?difference (?:in|between) (?:the )?' + p + ' prices? (?:between )?' + L2]);
  add(EN, 'precio del {P} en {L}', 'PL', [
    '(?:' + W + ' )?(?:the )?(?:current |latest |today s )?' + PW + ' (?:of|for) ' + P_ + ' ' + L + '(?: today| now)?',
    '(?:' + W + ' )?(?:the )?(?:current |latest |today s )?' + p + ' ' + PW + ' ' + L + '(?: today| now)?',
    L + ' ' + p + ' ' + PW + '(?: today)?', p + ' ' + L + ' ' + PW,
    'how much (?:is|are|does|do) ' + P_ + ' (?:cost )?' + L + '(?: today| now)?', 'how much (?:is|are) ' + P_ + ' (?:selling for|worth|trading at|going for) ' + L,
    'what (?:does|do) ' + P_ + ' cost ' + L, 'what (?:is|are) ' + P_ + ' (?:selling for|going for|worth|trading at) ' + L,
    'how much are they paying for ' + P_ + ' ' + L, P_ + ' ' + L]);
  add(EN, 'precio del {P}', 'P', [
    '(?:' + W + ' )?(?:the )?(?:current |latest |today s )?' + PW + ' (?:of|for) ' + P_ + '(?: today| now| right now)?',
    '(?:' + W + ' )?(?:the )?(?:current |latest |today s )?' + p + ' ' + PW + '(?: today| now| right now)?',
    'how much (?:is|are) ' + P_ + '(?: today| now| right now)?', 'how much (?:does|do) ' + P_ + ' cost(?: today| now)?',
    'what (?:does|do) ' + P_ + ' cost(?: today| now)?', 'how much (?:is|are) ' + P_ + ' (?:selling for|worth|trading at|going for|fetching)(?: today| now)?',
    'what (?:is|are) ' + P_ + ' (?:selling for|going for|worth|trading at|fetching)(?: today| now)?', 'how much (?:is|are) (?:being paid|they paying) for ' + P_,
    'how is ' + P_ + ' (?:doing|trading)(?: today)?', p + ' today']);
  add(EN, 'ha subido el precio del {P}', 'P', [
    '(?:has|have|did) (?:the )?' + PW + ' (?:of|for) ' + P_ + ' (?:gone up|gone down|risen|fallen|go up|go down|changed|increased|dropped)(?: lately| recently)?',
    '(?:has|have|did) ' + P_ + ' (?:prices? )?(?:gone up|gone down|risen|fallen|go up|go down|changed|increased|dropped)(?: lately| recently| in price)?',
    '(?:is|are) (?:the )?(?:price of )?' + P_ + ' (?:prices? )?(?:going up or down|rising or falling|up or down)',
    '(?:' + W + ' )?(?:the )?' + p + ' price change', 'how (?:has|have) (?:the )?' + P_ + ' (?:prices? )?changed', 'how (?:has|have) the price of ' + P_ + ' changed',
    p + ' up or down']);
  add(EN, 'precio del {P} hace un año', 'P', [
    '(?:' + W + ' )?(?:the )?(?:price of|price for) ' + P_ + ' (?:a|one) year ago', '(?:the )?' + p + ' prices? (?:(?:a|one) year ago|last year)',
    'how much (?:was|were|did) ' + P_ + ' (?:cost )?(?:(?:a|one) year ago|last year)', '(?:' + W + ' )?(?:the )?price of ' + P_ + ' last year']);
  add(EN, 'precio del {P} en {L} en {n}', 'PLn', [
    '(?:the )?' + p + ' prices? ' + L + ' in (\\d{4})', '(?:the )?price of ' + P_ + ' ' + L + ' in (\\d{4})', 'how much did ' + P_ + ' cost ' + L + ' in (\\d{4})']);
  add(EN, 'precio del {P} en {n}', 'Pn', [
    'how much (?:did|was|were) ' + P_ + ' (?:cost )?in (\\d{4})', '(?:the )?(?:price of|price for) ' + P_ + ' in (\\d{4})', '(?:the )?' + p + ' prices? in (\\d{4})', '(?:the )?' + p + ' (\\d{4}) price']);
  add(EN, 'precio medio del {P} en {n}', 'Pn', [
    '(?:' + W + ' )?(?:the )?average (?:price of )?' + P_ + '(?: price)? in (\\d{4})', '(?:' + W + ' )?(?:the )?average ' + p + ' price (?:for )?(\\d{4})', '(\\d{4}) average ' + p + ' price'
  ]);
  add(EN, 'es caro el {P}', 'P', ['(?:is|are) ' + P_ + ' (?:expensive|cheap|dear|pricey)(?: now| right now| at the moment| today)?']);
  add(EN, 'dónde está más caro el {P}', 'P', ['where (?:is|are) ' + P_ + ' (?:the )?(?:most expensive|dearest|priciest)', 'where (?:is|are) ' + P_ + ' prices? (?:the )?highest', '(?:which country has )?(?:the )?(?:most expensive|highest) ' + p + '(?: price)?(?: in europe)?']);
  add(EN, 'dónde está más barato el {P}', 'P', ['where (?:is|are) ' + P_ + ' (?:the )?cheapest', 'where (?:is|are) ' + P_ + ' prices? (?:the )?lowest', 'where (?:can i )?(?:buy )?(?:the )?cheapest ' + p, '(?:which country has )?(?:the )?cheapest ' + p + '(?: price)?(?: in europe)?']);
  add(EN, 'gráfico del precio del {P}', 'P', ['(?:' + W + ' )?(?:the )?' + p + ' (?:price )?(?:chart|graph|trend|history|historical prices?|price history|price trend|price evolution)', '(?:' + W + ' )?(?:a |the )?(?:chart|graph|history|trend|evolution) of ' + P_ + ' prices?', '(?:' + W + ' )?(?:the )?price (?:history|trend|evolution|chart) (?:of|for) ' + P_]);
  add(EN, 'máximo histórico del {P}', 'P', ['(?:' + W + ' )?(?:the )?(?:all time high|record|highest|record high|peak|maximum) (?:price (?:of|for|ever for) ' + P_ + '|' + p + ' price(?: ever)?)', '(?:' + W + ' )?(?:the )?' + p + ' (?:record price|price record|all time high)', 'what was the highest ' + p + ' price(?: ever)?']);
  add(EN, 'mínimo histórico del {P}', 'P', ['(?:' + W + ' )?(?:the )?(?:all time low|record low|lowest|minimum) (?:price (?:of|for|ever for) ' + P_ + '|' + p + ' price(?: ever)?)', 'what was the lowest ' + p + ' price(?: ever)?']);
  add(EN, 'debo vender el {P} ahora', 'P', ['should i sell (?:my )?' + P_ + '(?: now| today| yet)?', 'is (?:it|now) (?:a )?good time to sell ' + P_, 'when should i sell (?:my )?' + P_, 'sell ' + P_ + ' now or wait']);
  add(EN, 'va a subir el {P}', 'P', ['will ' + P_ + ' (?:prices? )?(?:go up|go down|rise|fall|increase|drop)(?: this year| soon)?', 'will the price of ' + P_ + ' (?:go up|go down|rise|fall|increase|drop)(?: soon)?', p + ' price (?:forecast|prediction|outlook)', '(?:forecast|prediction|outlook) (?:for|of) ' + p + ' prices?']);
  add(EN, 'producción de {P} en {L}', 'PL', [
    '(?:' + W + ' )?(?:the )?' + p + ' (?:production|output|harvest|crop) ' + L, '(?:' + W + ' )?(?:the )?(?:production|output|harvest) of ' + P_ + ' ' + L, L + ' ' + p + ' (?:production|output|harvest)',
    'how much ' + p + ' (?:does|did) (?:the )?zzl(\\d) (?:produce|grow|harvest)', 'how much ' + p + ' (?:is|was) (?:produced|grown|harvested) ' + L, 'how much ' + p + ' (?:is|was) there ' + L]);
  add(EN, 'producción de {P}', 'P', ['(?:' + W + ' )?(?:the )?' + p + ' (?:production|output)', '(?:' + W + ' )?(?:the )?production of ' + P_, 'how much ' + p + ' (?:is|was) (?:produced|grown|harvested)']);
  add(EN, 'dónde se produce más {P}', 'P', ['where (?:is|are) (?:the )?most ' + p + ' (?:produced|grown)', 'who (?:produces|grows) (?:the )?most ' + p, 'where (?:is|are) ' + P_ + ' (?:produced|grown)', '(?:top|biggest|largest|main|leading) ' + p + ' (?:producers?|producing (?:countries|regions|areas))', '(?:which|what) (?:country|region|countries|regions) (?:produces?|grows?) (?:the )?most ' + p, 'which are the (?:biggest|largest|main|top) ' + p + ' producers']);
  add(EN, 'superficie de {P} en {L}', 'PL', ['(?:' + W + ' )?(?:the )?(?:area|acreage|hectares|hectarage) (?:of|under|planted (?:to|with)|sown (?:to|with)) ' + P_ + ' ' + L, '(?:' + W + ' )?(?:the )?' + p + ' (?:area|acreage|hectares|planted area|growing area|grove area) ' + L,
    'how many (?:hectares|acres) of ' + p + ' (?:are there |are planted |are grown )?' + L, 'how many (?:hectares|acres) of ' + p + ' (?:does|did) zzl(\\d) (?:grow|plant|have)']);
  add(EN, 'cuántas {A} hay en {L}', 'AL', [
    'how many ' + a + ' (?:are there|are|live|are kept|are raised) ' + L, 'how many ' + a + ' (?:does|did) zzl(\\d) (?:have|keep|raise)', 'how many ' + a + ' ' + L,
    '(?:' + W + ' )?(?:the )?number of ' + a + ' ' + L, '(?:' + W + ' )?(?:the )?' + a + ' (?:population|herd|census|numbers|inventory|headcount|count|flock) ' + L, L + ' ' + a + ' (?:population|herd|census|numbers)']);
  add(EN, 'exportaciones de pollo de {L}', 'PL', ['turkey meat exports (?:from |of |by )?(?:the )?zzl(\\d)']);
  add(EN, 'importaciones de pollo de {L}', 'PL', ['turkey meat imports (?:into |to |of |by )?(?:the )?zzl(\\d)']);
  add(EN, 'exportaciones de {P} de {L}', 'PL', [
    '(?:' + W + ' )?(?:the )?' + p + ' exports (?:from |of |by )?(?:the )?zzl(\\d)', '(?:' + W + ' )?(?:the )?exports of ' + P_ + ' (?:from |by )(?:the )?zzl(\\d)', L + ' ' + p + ' exports',
    'how much ' + p + ' (?:does|did) (?:the )?zzl(\\d) export', 'how much ' + p + ' (?:is|was) exported (?:from|by) (?:the )?zzl(\\d)', '(?:who|where) does (?:the )?zzl(\\d) (?:export|sell) (?:its )?' + p + ' to', '(?:where|who) (?:does|do) (?:the )?zzl(\\d) export (?:its )?' + p + '(?: to)?']);
  add(EN, 'importaciones de {P} de {L}', 'PL', [
    '(?:' + W + ' )?(?:the )?' + p + ' imports (?:into |to |of |by )?(?:the )?zzl(\\d)', '(?:' + W + ' )?(?:the )?imports of ' + P_ + ' (?:into |by |to )(?:the )?zzl(\\d)', L + ' ' + p + ' imports', 'how much ' + p + ' (?:does|did) (?:the )?zzl(\\d) import', 'how much ' + p + ' (?:is|was) imported (?:into|by) (?:the )?zzl(\\d)']);
  add(EN, 'cuánto son {n} toneladas de {P}', 'nP', ['how much (?:is|are) (\\d+) (?:tonnes?|tons?|t) (?:of )?' + p, '(?:what is )?(?:the )?value of (\\d+) (?:tonnes?|tons?|t) (?:of )?' + p, '(\\d+) (?:tonnes?|tons?|t) (?:of )?' + p + ' (?:price|value)', 'how much (?:is|are) (\\d+) (?:tonnes?|tons?|t) (?:of )?' + p + ' worth']);
  add(EN, 'cuánto cuestan {n} toneladas de {P}', 'nP', ['how much (?:do|does|would) (\\d+) (?:tonnes?|tons?|t) (?:of )?' + p + ' cost', 'cost of (\\d+) (?:tonnes?|tons?|t) (?:of )?' + p]);
  add(EN, 'cuándo se siembra el {P}', 'P', ['when (?:is|are) ' + P_ + ' (?:sown|planted|seeded)', 'when (?:to|do you|should i|do farmers) (?:sow|plant|seed) ' + P_, '(?:sowing|planting|seeding) (?:time|date|dates|season|window) (?:for|of) ' + P_, p + ' (?:sowing|planting|seeding)(?: time| dates?| season| calendar)?']);
  add(EN, 'cuándo se cosecha el {P}', 'P', ['when (?:is|are) ' + P_ + ' (?:harvested|picked)', 'when (?:to|do you|should i|do farmers) (?:harvest|pick) ' + P_, '(?:harvest|picking) (?:time|date|dates|season|window) (?:for|of) ' + P_, p + ' harvest (?:time|dates?|season|calendar)']);
  add(EN, 'noticias del {P}', 'P', ['(?:latest )?' + p + ' news', '(?:latest )?news (?:about|on) ' + P_, 'what is happening with ' + P_]);
  add(EN, 'aranceles del {P}', 'P', [p + ' (?:tariffs?|duties|import duty|customs duty)', '(?:tariffs?|duties|import duty) (?:on|for) ' + P_]);
  add(EN, 'quién compra {P}', 'P', ['who buys ' + P_, 'where (?:can|do) i sell (?:my )?' + P_, '(?:buyers|who is buying) (?:of |for )?' + P_]);

  var LT = [['embalses', '(?:reservoirs?|reservoir levels?|water reservoirs?|dam levels?|dams|water levels?|water storage)'], ['sequía', '(?:drought|drought status|drought situation)'], ['ayudas PAC', '(?:cap (?:payments?|subsidies|aid|support)|farm (?:subsidies|payments)|agricultural subsidies|eu farm aid)'],
    ['renta agraria', '(?:farm income|agricultural income|farmers? income)'], ['seguro agrario', '(?:crop insurance|farm insurance|agricultural insurance)'], ['mataderos', '(?:slaughterhouses?|abattoirs?)'], ['lecherías', '(?:dairies|dairy plants|dairy companies|milk processors)'],
    ['cooperativas', '(?:cooperatives?|co ops?|farm cooperatives?|agricultural cooperatives?)'], ['fábricas de piensos', '(?:feed mills?|feed factories|feed manufacturers)'], ['denominaciones de origen', '(?:designations? of origin|protected designations? of origin|pdos?|pgis?|geographical indications|protected foods|protected products)'],
    ['población', '(?:population|inhabitants)'], ['paro', '(?:unemployment|unemployment rate|jobless rate)'], ['PIB', '(?:gdp|gross domestic product|economy size)'], ['peso del campo', '(?:share of (?:agriculture|farming)(?: in the economy| in gdp)?|weight of (?:agriculture|farming)|importance of (?:agriculture|farming))'],
    ['inflación de alimentos', '(?:food inflation|food price inflation)'], ['tipo de interés agrario', '(?:farm (?:loan )?interest rates?|agricultural (?:loan )?interest rates?)'], ['alquiler de tierras', '(?:farmland rents?|farm land rents?|land rents?|agricultural land rents?|rent of farmland)'], ['precio de la tierra', '(?:farmland (?:price|prices|value|values)|land (?:price|prices|values)|agricultural land (?:price|prices)|price of (?:farmland|agricultural land|a hectare(?: of (?:farm)?land)?))']];
  LT.forEach(function (x) {
    var es = x[0] === 'denominaciones de origen' ? 'denominaciones de origen de {L}' : x[0] === 'PIB' ? 'PIB de {L}' : x[0] === 'precio de la tierra' ? 'cuánto vale una hectárea en {L}' : x[0] + ' en {L}';
    add(EN, es, 'L', ['(?:' + W + ' |how are )?(?:the )?' + x[1] + ' ' + L, L + ' ' + x[1], '(?:' + W + ' )?(?:the )?' + x[1] + ' (?:numbers |figures |data |list )?(?:of |for )?zzl(\\d)', 'how (?:many|much) ' + x[1] + ' (?:are there |is there )?' + L]);
  });
  add(EN, 'cuánto ha llovido en {L}', 'L', ['how much (?:has it |did it )?rain(?:ed)? ' + L, 'how much rain (?:has there been |fell )?' + L, '(?:' + W + ' )?(?:the )?(?:rainfall|precipitation|rain) ' + L, L + ' (?:rainfall|precipitation)']);
  add(EN, 'cuánto vale una hectárea en {L}', 'L', ['how much (?:is|does) (?:a )?(?:hectare|acre)(?: of (?:farm ?land|land|agricultural land))? (?:cost |worth )?' + L, 'what does (?:a )?(?:hectare|acre)(?: of (?:farm ?)?land)? cost ' + L]);
  add(EN, 'cuándo se paga la PAC en {L}', 'L', ['when (?:is|are) (?:the )?(?:cap|cap payments?|farm subsidies) (?:paid|made) ' + L, '(?:' + W + ' )?(?:the )?(?:cap )?payment dates? ' + L, L + ' cap payment dates?']);
  add(EN, 'noticias de {L}', 'L', ['(?:latest )?(?:farm |agricultural |farming )?news (?:from|in|about) (?:the )?zzl(\\d)', L + ' (?:farm |agricultural |farming )?news']);
  [['lengua azul', '(?:bluetongue|blue tongue)'], ['gripe aviar', '(?:bird flu|avian influenza|avian flu|hpai)'], ['peste porcina', '(?:swine fever|african swine fever|asf)']].forEach(function (d) {
    add(EN, 'focos de ' + d[0] + ' en {L}', 'L', ['(?:' + W + ' )?(?:the )?' + d[1] + '(?: outbreaks?| cases?)? ' + L, '(?:is there|are there|any) (?:any )?' + d[1] + '(?: outbreaks?| cases?)? ' + L, L + ' ' + d[1] + '(?: outbreaks?| cases?)?', '(?:outbreaks?|cases?) of ' + d[1] + ' ' + L]);
  });
  add(EN, 'tiempo en {T}', 'T', ['(?:' + W + ' )?(?:the )?(?:weather|forecast|weather forecast) (?:like )?(?:in|for|at) (.+)', '(.+?) (?:weather|forecast|weather forecast)', 'how is the weather in (.+)']);
  add(EN, 'va a llover en {T}', 'T', ['(?:will it|is it going to|is it gonna|does it) rain (?:in|at) (.+)', '(?:is )?rain (?:expected )?(?:in|for) (.+)', '(?:will it be|is it) rainy in (.+)']);
  add(EN, 'va a helar en {T}', 'T', ['(?:will it|is it going to|is there going to be|will there be) (?:a )?(?:freeze|frost) (?:in|at) (.+)', '(?:frost|frosts|frost risk|frost forecast|risk of frost) (?:in|for) (.+)']);
  add(EN, 'temperatura en {T}', 'T', ['(?:' + W + ' )?(?:the )?temperatures? (?:in|at|for) (.+)', 'how (?:hot|cold|warm) (?:is it|will it be) (?:in|at) (.+)']);

  var PF = '(?:prix|cours|cotation|tarif)';
  add(FR, 'precio del {P} en {L} y {M}', 'PLM', ['(?:comparer |comparaison (?:du |des )?)?(?:le |les )?' + PF + ' ' + P_ + ' (?:entre )?' + L2]);
  add(FR, 'precio del {P} en {L}', 'PL', ['(?:quel est (?:le )?)?' + PF + ' ' + P_ + ' ' + L + '(?: aujourd hui)?', 'combien (?:coute|coutent|vaut|valent) ' + P_ + ' ' + L]);
  add(FR, 'precio del {P}', 'P', ['(?:quel est (?:le )?)?' + PF + ' ' + P_ + '(?: aujourd hui)?', p + ' ' + PF, 'combien (?:coute|coutent|vaut|valent) ' + P_, 'a combien (?:est|sont) ' + P_, 'c est combien ' + P_, 'ou en (?:est|sont) ' + P_, 'comment (?:va|vont) ' + P_, 'combien (?:paie|paye) t on ' + P_, p + ' ' + PF, 'pris ' + P_, 'prix ud ' + p]);
  add(FR, 'ha subido el precio del {P}', 'P', ['(?:le )?prix ' + P_ + ' (?:a t il|a t elle) (?:augmente|baisse)', P_ + ' (?:a t il|a t elle) (?:augmente|baisse)', P_ + ' (?:monte|montent) ou (?:baisse|baissent|descend)', '(?:evolution|variation) du prix ' + P_]);
  add(FR, 'precio del {P} hace un año', 'P', ['(?:le )?' + PF + ' ' + P_ + ' (?:il y a un an|l an dernier|l annee derniere)']);
  add(FR, 'precio del {P} en {n}', 'Pn', ['combien (?:coutait|coutaient|valait|valaient) ' + P_ + ' en (\\d{4})', '(?:le )?' + PF + ' ' + P_ + ' en (\\d{4})']);
  add(FR, 'precio medio del {P} en {n}', 'Pn', ['(?:le )?prix moyen ' + P_ + ' en (\\d{4})']);
  add(FR, 'es caro el {P}', 'P', ['est ce que ' + P_ + ' (?:est|sont) (?:cher|chere|chers|cheres)', P_ + ' (?:est il|est elle|sont ils|sont elles) (?:cher|chere|chers|cheres)']);
  add(FR, 'dónde está más caro el {P}', 'P', ['ou ' + P_ + ' (?:est il|est elle|sont ils|sont elles|est) (?:le|la|les) plus (?:cher|chere|chers|cheres)']);
  add(FR, 'dónde está más barato el {P}', 'P', ['ou ' + P_ + ' (?:est il|est elle|sont ils|sont elles|est) (?:le|la|les) moins (?:cher|chere|chers|cheres)']);
  add(FR, 'gráfico del precio del {P}', 'P', ['(?:graphique|courbe|historique|evolution) (?:du |des )?prix ' + P_]);
  add(FR, 'máximo histórico del {P}', 'P', ['(?:record historique|prix record|plus haut historique) ' + P_]);
  add(FR, 'debo vender el {P} ahora', 'P', ['(?:dois je|faut il) vendre ' + P_ + '(?: maintenant)?']);
  add(FR, 'va a subir el {P}', 'P', [P_ + ' (?:va t il|va t elle|vont ils|vont elles) (?:augmenter|monter|baisser)', '(?:prevision|previsions) (?:du |des )?prix ' + P_]);
  add(FR, 'producción de {P} en {L}', 'PL', ['(?:la )?production ' + P_ + ' ' + L]);
  add(FR, 'dónde se produce más {P}', 'P', ['ou (?:produit on|est produit) le plus ' + P_, 'ou produit on le plus de ' + p]);
  add(FR, 'superficie de {P} en {L}', 'PL', ['(?:la )?surface (?:de |d |des )?' + P_ + ' ' + L]);
  add(FR, 'cuántas {A} hay en {L}', 'AL', ['combien (?:de |d )' + a + ' (?:y a t il |il y a )?' + L, '(?:le )?nombre (?:de |d )' + a + ' ' + L, '(?:le )?cheptel (?:de |d )?' + a + ' ' + L]);
  add(FR, 'exportaciones de {P} de {L}', 'PL', ['(?:les )?exportations ' + P_ + ' (?:de |d |des |du )?zzl(\\d)']);
  add(FR, 'importaciones de {P} de {L}', 'PL', ['(?:les )?importations ' + P_ + ' (?:de |d |des |du |en |au |aux )?zzl(\\d)']);
  add(FR, 'cuánto son {n} toneladas de {P}', 'nP', ['combien font (\\d+) tonnes ' + P_]);
  add(FR, 'cuánto cuestan {n} toneladas de {P}', 'nP', ['combien coutent (\\d+) tonnes ' + P_]);
  add(FR, 'cuándo se siembra el {P}', 'P', ['quand (?:seme|plante) t on ' + P_, 'quand semer ' + P_]);
  add(FR, 'cuándo se cosecha el {P}', 'P', ['quand (?:recolte|cueille) t on ' + P_, 'quand recolter ' + P_]);
  add(FR, 'noticias del {P}', 'P', ['(?:actualites|nouvelles) ' + P_]);
  add(FR, 'aranceles del {P}', 'P', ['(?:droits de douane|tarifs douaniers) (?:sur )?' + P_]);
  add(FR, 'quién compra {P}', 'P', ['qui achete ' + P_]);
  [['embalses', '(?:barrages|reservoirs|retenues)'], ['sequía', 'secheresse'], ['ayudas PAC', '(?:aides pac|aides de la pac)'], ['renta agraria', 'revenu agricole'], ['seguro agrario', '(?:assurance recolte|assurance agricole)'], ['mataderos', 'abattoirs'], ['lecherías', 'laiteries'], ['cooperativas', 'cooperatives'], ['denominaciones de origen', 'appellations d origine'],
    ['población', 'population'], ['paro', 'chomage'], ['PIB', 'pib'], ['peso del campo', 'poids de l agriculture'], ['inflación de alimentos', 'inflation alimentaire'], ['tipo de interés agrario', 'taux d interet agricole'], ['alquiler de tierras', '(?:fermage|loyer des terres)']].forEach(function (x) {
    add(FR, x[0] === 'denominaciones de origen' || x[0] === 'PIB' ? x[0] + ' de {L}' : x[0] + ' en {L}', 'L', ['(?:les |la |le |l )?' + x[1] + ' (?:de |d |des |du )?' + L, '(?:les |la |le |l )?' + x[1] + ' (?:de |d |des |du )?zzl(\\d)']);
  });
  add(FR, 'cuánto ha llovido en {L}', 'L', ['combien (?:a t il )?plu ' + L, '(?:pluie|pluviometrie|precipitations) ' + L]);
  add(FR, 'cuánto vale una hectárea en {L}', 'L', ['(?:combien vaut|prix d) (?:un )?hectare ' + L]);
  add(FR, 'cuándo se paga la PAC en {L}', 'L', ['quand la pac est elle payee ' + L]);
  add(FR, 'noticias de {L}', 'L', ['(?:actualites|nouvelles) (?:de |d |des |du )?zzl(\\d)']);
  [['lengua azul', 'fievre catarrhale(?: ovine)?'], ['gripe aviar', '(?:grippe|influenza) aviaire'], ['peste porcina', 'peste porcine(?: africaine)?']].forEach(function (d) { add(FR, 'focos de ' + d[0] + ' en {L}', 'L', ['(?:les )?(?:foyers|cas) de (?:la )?' + d[1] + ' ' + L, d[1] + ' ' + L]); });
  add(FR, 'tiempo en {T}', 'T', ['(?:quelle est la )?meteo (?:a |de |pour )?(.+)', 'quel temps (?:fait il|fera t il) (?:a |en )(.+)']);
  add(FR, 'va a llover en {T}', 'T', ['(?:va t il pleuvoir|il va pleuvoir|pleuvra t il) (?:a |en )(.+)']);
  add(FR, 'va a helar en {T}', 'T', ['(?:va t il geler|il va geler|gel) (?:a |en )(.+)']);
  add(FR, 'temperatura en {T}', 'T', ['temperatures? (?:a |en )(.+)']);

  var PI = '(?:prezzo|prezzi|quotazione|quotazioni|borsa merci|costo)';
  add(IT, 'precio del {P} en {L} y {M}', 'PLM', ['(?:confronta |confronto )?(?:il )?' + PI + ' ' + P_ + ' (?:tra )?' + L2]);
  add(IT, 'precio del {P} en {L}', 'PL', ['(?:qual e il )?' + PI + ' ' + P_ + ' ' + L + '(?: oggi)?', 'quanto (?:costa|costano|vale|valgono) ' + P_ + ' ' + L]);
  add(IT, 'precio del {P}', 'P', ['(?:qual e il |che )?' + PI + ' ' + P_ + '(?: oggi)?', p + ' ' + PI, 'quanto (?:costa|costano|vale|valgono|sta|stanno) ' + P_, 'a quanto (?:va|vanno|sta) ' + P_, 'come (?:va|vanno) ' + P_, 'quanto pagano ' + P_, 'che prezzo (?:ha|hanno) ' + P_, '(?:prezo|przezzo|prezzo dle) ' + P_]);
  add(IT, 'ha subido el precio del {P}', 'P', ['(?:il )?prezzo ' + P_ + ' (?:e )?(?:aumentato|salito|sceso|calato)', P_ + ' (?:sale|salgono) o (?:scende|scendono|cala)', '(?:andamento|variazione) del prezzo ' + P_, P_ + ' e (?:aumentato|aumentata|salito|sceso)']);
  add(IT, 'precio del {P} hace un año', 'P', ['(?:il )?' + PI + ' ' + P_ + ' (?:un anno fa|l anno scorso)']);
  add(IT, 'precio del {P} en {n}', 'Pn', ['quanto (?:costava|costavano|valeva) ' + P_ + ' nel (\\d{4})', '(?:il )?' + PI + ' ' + P_ + ' nel (\\d{4})']);
  add(IT, 'precio medio del {P} en {n}', 'Pn', ['(?:il )?prezzo medio ' + P_ + ' nel (\\d{4})']);
  add(IT, 'es caro el {P}', 'P', [P_ + ' (?:e|sono) (?:caro|cara|cari|care|costoso)']);
  add(IT, 'dónde está más caro el {P}', 'P', ['dove (?:costa|costano) di piu ' + P_, 'dove ' + P_ + ' (?:e|sono) piu (?:caro|cara|cari|care)']);
  add(IT, 'dónde está más barato el {P}', 'P', ['dove (?:costa|costano) (?:di )?meno ' + P_]);
  add(IT, 'gráfico del precio del {P}', 'P', ['(?:grafico|storico|andamento) (?:del |dei )?prezzo ' + P_]);
  add(IT, 'máximo histórico del {P}', 'P', ['(?:massimo storico|prezzo record) ' + P_]);
  add(IT, 'debo vender el {P} ahora', 'P', ['(?:devo|conviene) vendere ' + P_ + '(?: adesso| ora)?']);
  add(IT, 'va a subir el {P}', 'P', [P_ + ' (?:aumentera|aumenteranno|salira|scendera)', 'previsioni (?:del |sul )?prezzo ' + P_]);
  add(IT, 'producción de {P} en {L}', 'PL', ['(?:la )?produzione ' + P_ + ' ' + L]);
  add(IT, 'dónde se produce más {P}', 'P', ['dove si produce (?:di )?piu ' + P_]);
  add(IT, 'superficie de {P} en {L}', 'PL', ['(?:la )?superficie (?:a |di )?' + P_ + ' ' + L]);
  add(IT, 'cuántas {A} hay en {L}', 'AL', ['quant[ie] ' + a + ' ci sono ' + L, '(?:il )?numero di ' + a + ' ' + L]);
  add(IT, 'exportaciones de {P} de {L}', 'PL', ['(?:le )?esportazioni ' + P_ + ' (?:di |d |da |del |della |dell |dalla |dall |degli |dagli )?zzl(\\d)']);
  add(IT, 'importaciones de {P} de {L}', 'PL', ['(?:le )?importazioni ' + P_ + ' (?:di |d |in |del |della |dell |nel |negli |degli )?zzl(\\d)']);
  add(IT, 'cuánto son {n} toneladas de {P}', 'nP', ['quanto fanno (\\d+) tonnellate ' + P_]);
  add(IT, 'cuánto cuestan {n} toneladas de {P}', 'nP', ['quanto costano (\\d+) tonnellate ' + P_]);
  add(IT, 'cuándo se siembra el {P}', 'P', ['quando si (?:semina|seminano|pianta) ' + P_]);
  add(IT, 'cuándo se cosecha el {P}', 'P', ['quando si (?:raccoglie|raccolgono) ' + P_]);
  add(IT, 'noticias del {P}', 'P', ['(?:notizie|ultime notizie) (?:su |sul |sulla |sulle )?' + P_]);
  add(IT, 'aranceles del {P}', 'P', ['(?:dazi|dazio) (?:su |sul )?' + P_]);
  add(IT, 'quién compra {P}', 'P', ['chi compra ' + P_]);
  [['embalses', '(?:invasi|dighe|bacini)'], ['sequía', 'siccita'], ['ayudas PAC', '(?:aiuti pac|contributi pac)'], ['renta agraria', 'reddito agricolo'], ['seguro agrario', 'assicurazione agricola'], ['mataderos', 'macelli'], ['lecherías', 'caseifici'], ['cooperativas', 'cooperative'], ['denominaciones de origen', '(?:denominazioni di origine|dop)'],
    ['población', 'popolazione'], ['paro', 'disoccupazione'], ['PIB', 'pil'], ['peso del campo', 'peso dell agricoltura'], ['inflación de alimentos', 'inflazione alimentare'], ['tipo de interés agrario', 'tasso d interesse agricolo'], ['alquiler de tierras', 'affitto dei terreni']].forEach(function (x) {
    add(IT, x[0] === 'denominaciones de origen' || x[0] === 'PIB' ? x[0] + ' de {L}' : x[0] + ' en {L}', 'L', ['(?:gli |le |la |il |l )?' + x[1] + ' (?:di |d |del |della |dell |degli )?' + L, '(?:gli |le |la |il |l )?' + x[1] + ' (?:di |d |del |della |dell |degli )?zzl(\\d)']);
  });
  add(IT, 'cuánto ha llovido en {L}', 'L', ['quanto ha piovuto ' + L, '(?:pioggia|piogge|precipitazioni) ' + L]);
  add(IT, 'cuánto vale una hectárea en {L}', 'L', ['quanto (?:vale|costa) un ettaro ' + L]);
  add(IT, 'cuándo se paga la PAC en {L}', 'L', ['quando si paga la pac ' + L]);
  add(IT, 'noticias de {L}', 'L', ['notizie (?:di |d |dalla |dall |dagli )?zzl(\\d)']);
  [['lengua azul', '(?:lingua blu|blue tongue)'], ['gripe aviar', 'influenza aviaria'], ['peste porcina', 'peste suina(?: africana)?']].forEach(function (d) { add(IT, 'focos de ' + d[0] + ' en {L}', 'L', ['(?:i )?(?:focolai|casi) di ' + d[1] + ' ' + L, d[1] + ' ' + L]); });
  add(IT, 'tiempo en {T}', 'T', ['(?:il )?meteo (?:a |di |per )?(.+)', 'che tempo (?:fa|fara) a (.+)']);
  add(IT, 'va a llover en {T}', 'T', ['(?:piovera|sta per piovere) a (.+)']);
  add(IT, 'va a helar en {T}', 'T', ['(?:gelera|gelate) a (.+)']);
  add(IT, 'temperatura en {T}', 'T', ['temperature? a (.+)']);

  var RULES = { en: EN, fr: FR, it: IT };
  var LEAD = { en: /^(?:(?:hi|hello|hey|please|ok|so|and) )*(?:(?:can|could|would) you (?:please )?(?:tell|show|give) me |i (?:want|would like|need) to (?:know|see) |do you (?:know|have) |i m looking for )?/,
    fr: /^(?:(?:bonjour|salut) )?(?:peux tu me (?:dire|donner) |je voudrais (?:savoir|connaitre) |dis moi |donne moi )?/,
    it: /^(?:(?:ciao|buongiorno) )?(?:puoi dirmi |vorrei sapere |dimmi |mi dici )?/ };

  /* erratas más habituales en la palabra «precio» */
  var TYPO = { en: [/(^| )(pirce|prcie|prise|pric|proce)(?= |$)/g, '$1price', / fo /g, ' of '], fr: [/(^| )(prxi|pris|pirx)(?= |$)/g, '$1prix', / ud /g, ' du '], it: [/(^| )(prezo|przezzo|prrezzo)(?= |$)/g, '$1prezzo', / dle /g, ' del '] };

  /* canon(frase, idioma, ayudas, módulo de lugares) → la misma pregunta en español, o null */
  function canon(query, lang, H, M) {
    var rules = RULES[lang]; if (!rules) return null;
    var n = H.norm(query).replace(LEAD[lang], '').replace(/ (?:please|svp|per favore|per piacere|s il vous plait)$/, '');
    if (!n || n.length > 120) return null;
    n = n.replace(TYPO[lang][0], TYPO[lang][1]).replace(TYPO[lang][2], TYPO[lang][3]);
    var when = '';
    WHEN[lang].forEach(function (w) { var re = new RegExp('(?:^| )(?:' + w[0] + ')$'); if (re.test(n) && w[1]) { when = w[1]; n = n.replace(re, ''); } });
    var places = [], s = markPlaces(' ' + n + ' ', lang, M, places), d = dict(lang), prods = [], anim = [];
    var sa = mark(s, d.a, 'zza', anim).trim(), sp = mark(s, d.p, 'zzp', prods).trim();
    for (var i = 0; i < rules.length; i++) {
      var r = rules[i], g = r[2], str = g.indexOf('A') >= 0 ? sa : g === 'T' ? n : sp, m = str.match(r[0]);
      if (!m) continue;
      var out = r[1], k = 1, ok = true, li = 0;
      for (var j = 0; j < g.length && ok; j++) {
        var c = g[j], v = m[k++];
        while (v === undefined && k < m.length) v = m[k++];
        if (v === undefined) { ok = false; break; }
        if (c === 'P') v = prods[+v]; else if (c === 'A') v = anim[+v]; else if (c === 'L' || c === 'M') { v = places[+v]; li++; }
        if (c === 'P' && g.indexOf('P') >= 0 && !/\{P\}/.test(r[1])) v = v === 'pavo' ? v : undefined;
        if (v === undefined) ok = false; else out = out.replace('{' + c + '}', v);
      }
      // sobra un producto o un lugar que la plantilla no usa: no es esta frase
      if (!ok || (g !== 'T' && (places.length > li || (g.indexOf('P') >= 0 && prods.length > 1)))) continue;
      return out + (/ (mañana|esta semana|este fin de semana)$/.test(out) ? '' : when);
    }
    return null;
  }

  /* Si la respuesta es de otro producto parecido (paja no es fresa, la leche en polvo no es leche), es mejor no responder */
  var OTHER = [
    [/sugar ?beet|betterave|barbabietol/, /\b(sugar|sucre|zucchero)\b(?! beet)/i],
    [/milk powder|lait ecreme|poudre de lait|latte scremato/, /^(milk|lait|latte)\b/i],
    [/(sheep|goat|ewe)( s)? milk|lait de (brebis|chevre)|latte di (pecora|capra)/, /^(milk|lait|latte|lamb|agneau|agnello)\b(?! de brebis| de chevre| di)/i],
    [/\b(straw|paille|paglia)\b/, /strawberr|fraise|fragol/i],
    [/(?<!huile d |huiles d |olio d |olio di )\bolives?\b(?! oil| groves?)|(?<!d |di )\boliva\b$/, /olive oil|huile d.olive|olio d.oliva/i],
    [/\b(animal |compound )?feed\b(?! (barley|wheat|mill))|aliment du betail|mangim/, /\b(barley|orge|orzo)\b/i],
    [/\b(grapes?|raisins?|uva)\b/, /gooseberr|groseille|uva spina/i]
  ];
  function wrong(query, answer, H) {
    var n = H.norm(query), h = String(answer && answer.heading || '');
    return OTHER.some(function (x) { return x[0].test(n) && x[1].test(h); });
  }

  var API = { canon: canon, wrong: wrong, P: P, C: C };
  root.DehesaAnswersLang = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : this);
