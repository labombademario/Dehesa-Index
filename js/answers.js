/* Dehesa Index — respuestas directas del buscador (fase 1). ES5, funciona en el navegador y en Node (pruebas).
   Entiende una pregunta con REGLAS (producto, región, estado de EE. UU., qué se pregunta) y la resuelve leyendo los ficheros de data/.
   No usa ningún modelo ni servidor y NUNCA calcula nada que no esté en los datos: cada cifra sale de una observación publicada,
   con su unidad y moneda originales, su fecha y su fuente. Si no sabe responder, devuelve null y el buscador sigue como siempre.

   DehesaAnswers.answer(query, lang, env) -> Promise<respuesta | null>
     env = { products: [{slug, names:{es,en,fr,it}, kw, u}], tokScore(q, w), provider: { json(rutaRelativaADatos) -> Promise }, href(u), identity? }
   DehesaAnswers.parse(query, lang, env) -> intención (sin leer datos)
   DehesaAnswers.render(respuesta, lang, esc) -> HTML */
(function (root) {
  'use strict';
  var LANGS = ['es', 'en', 'fr', 'it'];

  /* ---------- textos ---------- */
  var T = {
    es: { head: 'Respuesta', tradeHead: 'Comercio agroalimentario', tExp: 'Exportaciones a', tImp: 'Importaciones desde', tTopExp: 'Mayor país de destino', tTopImp: 'Mayor país de origen', tNone: 'No tenemos ese comercio publicado para {c}.', tNote: 'Valores anuales de la fuente oficial, en su moneda y unidad; no son una previsión.', tOpen: 'Ver comercio de {c}', price: 'Último dato publicado', since: 'vs dato anterior', y12: 'en 12 meses', noY12: 'sin 12 meses de histórico', date: 'Dato de', src: 'Fuente', open: 'Abrir la ficha', directional: 'Orientativa',
      notComp: 'Cada precio va en la unidad y la moneda de su fuente: no se comparan entre regiones.', none: 'No tenemos ese dato publicado', noneReg: 'No tenemos {p} publicado para {r}.', noneProd: 'Tenemos {p} en: {r}.',
      localHead: 'Precios locales (cash bids)', range: 'Rango entre mercados', markets: 'mercados', on: 'el', localLink: 'Ver todos los mercados', noLocal: 'No hay precios locales publicados de {p} en {s}.', localNoProd: 'Precios locales de grano en {s}',
      localNote: 'Precio al contado de compradores locales; no se calcula una media del estado.', premHead: 'Prima orgánica frente a convencional', prem: 'Orgánico', conv: 'Convencional', premium: 'Prima', sample: 'series', premNote: 'Comparación indicativa entre dos informes USDA (cobertura geográfica distinta); no es un precio oficial.', premNone: 'Todavía no hay datos suficientes para calcular la prima orgánica de {p}.',
      costHead: 'Coste de producción (USDA ERS, EE. UU., media nacional)', costTotal: 'Total de costes listados', perAcre: 'USD por acre sembrado', imputed: 'Imputados (tierra y mano de obra no remunerada)', yld: 'rendimiento', costNote: 'Es una referencia nacional, no el coste de tu explotación. Puedes cargarla en la calculadora.', costLink: 'Abrir la calculadora',
      calHead: 'Calendario de publicaciones', calText: 'Las fechas de los informes oficiales están en el calendario.', calLink: 'Abrir el calendario', calNone: 'No hay una fecha de {r} en el calendario oficial cargado.', calSrc: 'Fechas del calendario oficial de USDA (NASS y WASDE), en hora del este de EE. UU. (ET).', countryHead: 'Perfil de país', countryText: 'Producción, comercio, costes y precios de {c}.', countryLink: 'Abrir el perfil', month: 'Datos mensuales', multi: 'Dos productos distintos: pregunta por uno cada vez.' },
    en: { head: 'Answer', tradeHead: 'Agri-food trade', tExp: 'Exports to', tImp: 'Imports from', tTopExp: 'Largest destination country', tTopImp: 'Largest source country', tNone: 'We have no published trade for {c}.', tNote: 'Annual values from the official source, in its currency and unit; not a forecast.', tOpen: 'See trade of {c}', price: 'Latest published figure', since: 'vs previous reading', y12: 'over 12 months', noY12: 'less than 12 months of history', date: 'Data from', src: 'Source', open: 'Open the product page', directional: 'Indicative',
      notComp: 'Each price is in the unit and currency of its source: they are not compared across regions.', none: 'We do not have that figure published', noneReg: 'We have no published {p} for {r}.', noneProd: 'We have {p} for: {r}.',
      localHead: 'Local prices (cash bids)', range: 'Range across markets', markets: 'markets', on: 'on', localLink: 'See all markets', noLocal: 'No local prices published for {p} in {s}.', localNoProd: 'Local grain prices in {s}',
      localNote: 'Spot prices from local buyers; no state average is computed.', premHead: 'Organic premium over conventional', prem: 'Organic', conv: 'Conventional', premium: 'Premium', sample: 'series', premNote: 'Indicative comparison between two USDA reports (different geographic coverage); not an official price.', premNone: 'There is not yet enough data to compute the organic premium for {p}.',
      costHead: 'Production cost (USDA ERS, U.S., national average)', costTotal: 'Total costs listed', perAcre: 'USD per planted acre', imputed: 'Imputed (land and unpaid labour)', yld: 'yield', costNote: 'A national reference, not the cost of any particular farm. You can load it in the calculator.', costLink: 'Open the calculator',
      calHead: 'Release calendar', calText: 'The dates of official reports are in the calendar.', calLink: 'Open the calendar', calNone: 'There is no date for {r} in the official calendar loaded.', calSrc: 'Dates from the official USDA calendar (NASS and WASDE), in U.S. Eastern time (ET).', countryHead: 'Country profile', countryText: 'Production, trade, costs and prices for {c}.', countryLink: 'Open the profile', month: 'Monthly data', multi: 'Two different products: ask about one at a time.' },
    fr: { head: 'Réponse', tradeHead: 'Commerce agroalimentaire', tExp: 'Exportations vers', tImp: 'Importations depuis', tTopExp: 'Premier pays de destination', tTopImp: 'Premier pays d’origine', tNone: 'Nous n’avons pas ce commerce publié pour {c}.', tNote: 'Valeurs annuelles de la source officielle, dans sa devise et son unité ; ce n’est pas une prévision.', tOpen: 'Voir le commerce de {c}', price: 'Dernière donnée publiée', since: 'vs donnée précédente', y12: 'sur 12 mois', noY12: 'moins de 12 mois d’historique', date: 'Donnée :', src: 'Source', open: 'Ouvrir la fiche', directional: 'Indicative',
      notComp: 'Chaque prix est dans l’unité et la devise de sa source : ils ne sont pas comparés entre régions.', none: 'Nous n’avons pas cette donnée', noneReg: 'Nous n’avons pas de {p} publié pour {r}.', noneProd: 'Nous avons {p} pour : {r}.',
      localHead: 'Prix locaux (cash bids)', range: 'Fourchette entre marchés', markets: 'marchés', on: 'le', localLink: 'Voir tous les marchés', noLocal: 'Pas de prix locaux publiés pour {p} en {s}.', localNoProd: 'Prix locaux des grains : {s}',
      localNote: 'Prix comptant d’acheteurs locaux ; aucune moyenne de l’État n’est calculée.', premHead: 'Prime bio par rapport au conventionnel', prem: 'Bio', conv: 'Conventionnel', premium: 'Prime', sample: 'séries', premNote: 'Comparaison indicative entre deux rapports de l’USDA (couverture géographique différente) ; ce n’est pas un prix officiel.', premNone: 'Pas encore assez de données pour calculer la prime bio de {p}.',
      costHead: 'Coût de production (USDA ERS, États-Unis, moyenne nationale)', costTotal: 'Total des coûts listés', perAcre: 'USD par acre semé', imputed: 'Imputés (terre et travail non rémunéré)', yld: 'rendement', costNote: 'Une référence nationale, pas le coût d’une exploitation précise. Vous pouvez la charger dans le calculateur.', costLink: 'Ouvrir le calculateur',
      calHead: 'Calendrier des publications', calText: 'Les dates des rapports officiels sont dans le calendrier.', calLink: 'Ouvrir le calendrier', calNone: 'Aucune date pour {r} dans le calendrier officiel chargé.', calSrc: 'Dates du calendrier officiel de l\'USDA (NASS et WASDE), en heure de l\'Est des États-Unis (ET).', countryHead: 'Profil de pays', countryText: 'Production, commerce, coûts et prix : {c}.', countryLink: 'Ouvrir le profil', month: 'Données mensuelles', multi: 'Deux produits différents : posez la question pour un seul à la fois.' },
    it: { head: 'Risposta', tradeHead: 'Commercio agroalimentare', tExp: 'Esportazioni verso', tImp: 'Importazioni da', tTopExp: 'Primo paese di destinazione', tTopImp: 'Primo paese di origine', tNone: 'Non abbiamo questo commercio pubblicato per {c}.', tNote: 'Valori annuali della fonte ufficiale, nella sua valuta e unità; non è una previsione.', tOpen: 'Vedi il commercio di {c}', price: 'Ultimo dato pubblicato', since: 'vs dato precedente', y12: 'in 12 mesi', noY12: 'meno di 12 mesi di storico', date: 'Dato:', src: 'Fonte', open: 'Apri la scheda', directional: 'Indicativa',
      notComp: 'Ogni prezzo è nell’unità e nella valuta della sua fonte: non si confrontano tra regioni.', none: 'Non abbiamo questo dato', noneReg: 'Non abbiamo {p} pubblicato per {r}.', noneProd: 'Abbiamo {p} per: {r}.',
      localHead: 'Prezzi locali (cash bids)', range: 'Intervallo tra mercati', markets: 'mercati', on: 'il', localLink: 'Vedi tutti i mercati', noLocal: 'Nessun prezzo locale pubblicato per {p} in {s}.', localNoProd: 'Prezzi locali dei cereali: {s}',
      localNote: 'Prezzo a pronti di acquirenti locali; nessuna media dello stato viene calcolata.', premHead: 'Premio biologico rispetto al convenzionale', prem: 'Biologico', conv: 'Convenzionale', premium: 'Premio', sample: 'serie', premNote: 'Confronto indicativo tra due rapporti USDA (copertura geografica diversa); non è un prezzo ufficiale.', premNone: 'Non ci sono ancora dati sufficienti per calcolare il premio biologico di {p}.',
      costHead: 'Costo di produzione (USDA ERS, USA, media nazionale)', costTotal: 'Totale dei costi elencati', perAcre: 'USD per acro seminato', imputed: 'Imputati (terra e lavoro non retribuito)', yld: 'resa', costNote: 'Un riferimento nazionale, non il costo di una specifica azienda. Puoi caricarlo nel calcolatore.', costLink: 'Apri il calcolatore',
      calHead: 'Calendario delle pubblicazioni', calText: 'Le date dei rapporti ufficiali sono nel calendario.', calLink: 'Apri il calendario', calNone: 'Nessuna data per {r} nel calendario ufficiale caricato.', calSrc: 'Date del calendario ufficiale USDA (NASS e WASDE), in ora della costa orientale USA (ET).', countryHead: 'Profilo paese', countryText: 'Produzione, commercio, costi e prezzi: {c}.', countryLink: 'Apri il profilo', month: 'Dati mensili', multi: 'Due prodotti diversi: chiedi di uno alla volta.' }
  };
  /* ---------- textos de las respuestas nuevas (oferta y demanda, Alemania, mayores variaciones, comparar) ---------- */
  var T2 = {
    es: { camp: 'Campaña {y}/{y2}', prev: 'campaña anterior', world: 'Mundo', supNote: 'Balance del USDA (PSD), en miles de toneladas tal como lo publica la fuente. La campaña más reciente es una previsión que el USDA revisa cada mes.', supNone: 'No tenemos {a} de {p} para {c} en el balance del USDA.', supOpen: 'Ver oferta y demanda de {p}',
      attrs: { production: 'Producción', consumption: 'Consumo', endingStocks: 'Existencias finales', beginningStocks: 'Existencias iniciales', exports: 'Exportaciones', imports: 'Importaciones', area: 'Superficie', feed: 'Pienso', totalSupply: 'Oferta total', crush: 'Trituración' },
      deProd: 'Producción', deYield: 'Rendimiento', deArea: 'Superficie', deHarv: 'Cosecha {y}', deProv: 'estimación provisional', deTop: 'Mayores estados productores', de: 'Alemania', deLandHead: 'Tierra agrícola · {l}', dePrice: 'Precio de compra', deRent: 'Alquiler', deSales: 'ventas', deIn: 'en', deKinds: { lf: 'toda la tierra agrícola', acker: 'tierra de cultivo', gruen: 'pastos' }, deNoPrice: 'No hay precio de compra publicado para {l}.', deNoRent: 'No hay alquiler publicado para {l}.', deNoProd: 'No hay {c} publicado para {l}.',
      deLandNote: 'El precio es la media de las ventas registradas ese año (los estados pequeños tienen pocas operaciones). El alquiler solo se publica en los años de censo agrario y es la media de toda la tierra arrendada.', deProdNote: 'Datos de Destatis. La cosecha del año en curso es una estimación provisional.', deOpen: 'Abrir el perfil de Alemania',
      movUp: 'Mayores subidas', movDn: 'Mayores bajadas', movNote: 'Variación respecto al dato anterior de cada fuente: el intervalo (semanal o mensual) y la fecha cambian de un producto a otro, así que no es un ranking estricto.', movNone: 'No hay variaciones publicadas.', movOpen: 'Abrir el panel de precios',
      cmpNote: 'Cada precio va en la unidad y la moneda de su fuente: no se comparan cifras de productos distintos.', cmpHead: 'Comparación' },
    en: { camp: 'Marketing year {y}/{y2}', prev: 'previous year', world: 'World', supNote: 'USDA balance sheet (PSD), in thousand tonnes as published by the source. The latest marketing year is a forecast that USDA revises every month.', supNone: 'We have no {a} of {p} for {c} in the USDA balance sheet.', supOpen: 'See supply and demand of {p}',
      attrs: { production: 'Production', consumption: 'Consumption', endingStocks: 'Ending stocks', beginningStocks: 'Beginning stocks', exports: 'Exports', imports: 'Imports', area: 'Area', feed: 'Feed use', totalSupply: 'Total supply', crush: 'Crush' },
      deProd: 'Production', deYield: 'Yield', deArea: 'Area', deHarv: 'Harvest {y}', deProv: 'provisional estimate', deTop: 'Largest producing states', de: 'Germany', deLandHead: 'Farmland · {l}', dePrice: 'Purchase price', deRent: 'Rent', deSales: 'sales', deIn: 'in', deKinds: { lf: 'all farmland', acker: 'arable land', gruen: 'grassland' }, deNoPrice: 'No purchase price is published for {l}.', deNoRent: 'No rent is published for {l}.', deNoProd: 'No {c} is published for {l}.',
      deLandNote: 'The price is the average of the sales recorded that year (small states have few transactions). Rent is only published in farm-census years and is the average over all rented land.', deProdNote: 'Data from Destatis. The current year’s harvest is a provisional estimate.', deOpen: 'Open the Germany profile',
      movUp: 'Biggest rises', movDn: 'Biggest falls', movNote: 'Change versus each source’s previous reading: the interval (weekly or monthly) and the date differ between products, so this is not a strict ranking.', movNone: 'No changes are published.', movOpen: 'Open the price dashboard',
      cmpNote: 'Each price is in the unit and currency of its source: figures of different products are not compared.', cmpHead: 'Comparison' },
    fr: { camp: 'Campagne {y}/{y2}', prev: 'campagne précédente', world: 'Monde', supNote: 'Bilan de l’USDA (PSD), en milliers de tonnes tel que publié par la source. La campagne la plus récente est une prévision que l’USDA révise chaque mois.', supNone: 'Nous n’avons pas {a} de {p} pour {c} dans le bilan de l’USDA.', supOpen: 'Voir l’offre et la demande de {p}',
      attrs: { production: 'Production', consumption: 'Consommation', endingStocks: 'Stocks finaux', beginningStocks: 'Stocks initiaux', exports: 'Exportations', imports: 'Importations', area: 'Surface', feed: 'Alimentation animale', totalSupply: 'Offre totale', crush: 'Trituration' },
      deProd: 'Production', deYield: 'Rendement', deArea: 'Surface', deHarv: 'Récolte {y}', deProv: 'estimation provisoire', deTop: 'Principaux Länder producteurs', de: 'Allemagne', deLandHead: 'Terres agricoles · {l}', dePrice: 'Prix d’achat', deRent: 'Loyer', deSales: 'ventes', deIn: 'en', deKinds: { lf: 'toutes les terres agricoles', acker: 'terres arables', gruen: 'prairies' }, deNoPrice: 'Aucun prix d’achat publié pour {l}.', deNoRent: 'Aucun loyer publié pour {l}.', deNoProd: 'Pas de {c} publié pour {l}.',
      deLandNote: 'Le prix est la moyenne des ventes enregistrées dans l’année (les petits Länder ont peu de transactions). Le loyer n’est publié que les années de recensement agricole et c’est la moyenne de toutes les terres louées.', deProdNote: 'Données de Destatis. La récolte de l’année en cours est une estimation provisoire.', deOpen: 'Ouvrir le profil de l’Allemagne',
      movUp: 'Plus fortes hausses', movDn: 'Plus fortes baisses', movNote: 'Variation par rapport à la donnée précédente de chaque source : l’intervalle (hebdomadaire ou mensuel) et la date changent d’un produit à l’autre ; ce n’est pas un classement strict.', movNone: 'Aucune variation publiée.', movOpen: 'Ouvrir le tableau des prix',
      cmpNote: 'Chaque prix est dans l’unité et la devise de sa source : les chiffres de produits différents ne sont pas comparés.', cmpHead: 'Comparaison' },
    it: { camp: 'Campagna {y}/{y2}', prev: 'campagna precedente', world: 'Mondo', supNote: 'Bilancio USDA (PSD), in migliaia di tonnellate come pubblicato dalla fonte. La campagna più recente è una previsione che l’USDA rivede ogni mese.', supNone: 'Non abbiamo {a} di {p} per {c} nel bilancio USDA.', supOpen: 'Vedi offerta e domanda di {p}',
      attrs: { production: 'Produzione', consumption: 'Consumo', endingStocks: 'Scorte finali', beginningStocks: 'Scorte iniziali', exports: 'Esportazioni', imports: 'Importazioni', area: 'Superficie', feed: 'Uso zootecnico', totalSupply: 'Offerta totale', crush: 'Frantumazione' },
      deProd: 'Produzione', deYield: 'Resa', deArea: 'Superficie', deHarv: 'Raccolto {y}', deProv: 'stima provvisoria', deTop: 'Principali Land produttori', de: 'Germania', deLandHead: 'Terra agricola · {l}', dePrice: 'Prezzo di acquisto', deRent: 'Affitto', deSales: 'vendite', deIn: 'nel', deKinds: { lf: 'tutta la terra agricola', acker: 'seminativi', gruen: 'prati e pascoli' }, deNoPrice: 'Nessun prezzo di acquisto pubblicato per {l}.', deNoRent: 'Nessun affitto pubblicato per {l}.', deNoProd: 'Nessun dato di {c} pubblicato per {l}.',
      deLandNote: 'Il prezzo è la media delle vendite registrate nell’anno (i Land piccoli hanno poche operazioni). L’affitto è pubblicato solo negli anni di censimento agricolo ed è la media di tutta la terra in affitto.', deProdNote: 'Dati di Destatis. Il raccolto dell’anno in corso è una stima provvisoria.', deOpen: 'Apri il profilo della Germania',
      movUp: 'Maggiori rialzi', movDn: 'Maggiori ribassi', movNote: 'Variazione rispetto al dato precedente di ciascuna fonte: l’intervallo (settimanale o mensile) e la data cambiano da un prodotto all’altro, quindi non è una classifica rigorosa.', movNone: 'Nessuna variazione pubblicata.', movOpen: 'Apri il pannello dei prezzi',
      cmpNote: 'Ogni prezzo è nell’unità e nella valuta della sua fonte: le cifre di prodotti diversi non si confrontano.', cmpHead: 'Confronto' }
  };
  function t2(lang) { return T2[lang] || T2.es; }
  var REGN = { eu: { es: 'Unión Europea', en: 'European Union', fr: 'Union européenne', it: 'Unione europea' }, us: { es: 'EE. UU.', en: 'United States', fr: 'États-Unis', it: 'Stati Uniti' }, ca: { es: 'Canadá', en: 'Canada', fr: 'Canada', it: 'Canada' }, uk: { es: 'Reino Unido', en: 'United Kingdom', fr: 'Royaume-Uni', it: 'Regno Unito' } };
  // mercado de la cifra: etiqueta publicada en data/market-labels.json; los precios internacionales (Banco Mundial, EIA) están archivados con la región «eu» y no son de la UE
  function mktName(env, o, lang) {
    var M = env.marketData, i = { es: 0, en: 1, fr: 2, it: 3 }[lang] || 0, m = M && M.byId && M.byId[o.id];
    if (m) return m[i];
    if (o.region === 'eu' && (o.sourceId === 'world_bank' || o.sourceId === 'eia')) return (o.sourceId === 'eia' ? WORLDN_EIA : WORLDN)[lang] || WORLDN.es;
    return REGN[o.region] ? REGN[o.region][lang] : o.region;
  }
  var WORLDN_EIA = { es: 'Mercado internacional (EIA)', en: 'International market (EIA)', fr: 'Marché international (EIA)', it: 'Mercato internazionale (EIA)' };
  var WORLDN = { es: 'Mercado internacional (Banco Mundial)', en: 'International market (World Bank)', fr: 'Marché international (Banque mondiale)', it: 'Mercato internazionale (Banca mondiale)' };
  var UNIT = { tonelada: 't', bushel: 'bu', cwt: 'cwt', '100kg': '100 kg', kg: 'kg', litro: 'L', mmbtu: 'MMBtu', barril: 'bbl', docena: { es: 'docena', en: 'dozen', fr: 'douzaine', it: 'dozzina' }, lb: 'lb', gal: 'gal', ton_corta: 'short ton', index_2020_100: '2020 = 100' };
  var SRC = { eu_agrifood: 'Comisión Europea · Agri-food Data Portal', usda_nass: 'USDA NASS (Quick Stats)', statcan: 'Statistics Canada', defra: 'DEFRA', eurostat: 'Eurostat', world_bank: 'Banco Mundial', usda_ams_mars: 'USDA AMS', european_commission: 'Comisión Europea', eu_oil_bulletin: 'Boletín Petrolero de la UE', eia: 'U.S. EIA', usda_ers: 'USDA ERS' };

  /* ---------- léxicos (texto normalizado: minúsculas, sin acentos) ---------- */
  var REGION_WORDS = [
    ['eu', ['union europea', 'european union', 'union europeenne', 'unione europea', 'europa', 'europe', 'europea', 'europeo', 'europeenne', 'europeen', 'ue', 'eu', 'ue 27']],
    ['us', ['estados unidos', 'united states', 'etats unis', 'stati uniti', 'ee uu', 'eeuu', 'usa', 'us', 'u s', 'americano', 'estadounidense', 'american', 'americain', 'americana']],
    ['ca', ['canada', 'canadian', 'canadiense', 'canadese', 'canadien']],
    ['uk', ['reino unido', 'united kingdom', 'royaume uni', 'regno unito', 'gran bretana', 'great britain', 'britain', 'british', 'uk', 'britanico']]
  ];
  var COUNTRY_WORDS = [ // país con perfil propio (no es una región de precios)
    ['PL', { es: 'Polonia', en: 'Poland', fr: 'Pologne', it: 'Polonia' }, ['polonia', 'poland', 'pologne', 'polaco', 'polish', 'polonais', 'polacco']], ['IE', { es: 'Irlanda', en: 'Ireland', fr: 'Irlande', it: 'Irlanda' }, ['irlanda', 'ireland', 'irlande', 'irlandes', 'irish']],
    ['HU', { es: 'Hungría', en: 'Hungary', fr: 'Hongrie', it: 'Ungheria' }, ['hungria', 'hungary', 'hongrie', 'ungheria', 'hungaro']], ['CZ', { es: 'Chequia', en: 'Czechia', fr: 'Tchéquie', it: 'Cechia' }, ['chequia', 'republica checa', 'czechia', 'czech republic', 'tchequie', 'republique tcheque', 'cechia', 'repubblica ceca']],
    ['RO', { es: 'Rumanía', en: 'Romania', fr: 'Roumanie', it: 'Romania' }, ['rumania', 'romania', 'roumanie']], ['SE', { es: 'Suecia', en: 'Sweden', fr: 'Suède', it: 'Svezia' }, ['suecia', 'sweden', 'suede', 'svezia']],
    ['FI', { es: 'Finlandia', en: 'Finland', fr: 'Finlande', it: 'Finlandia' }, ['finlandia', 'finland', 'finlande']], ['EL', { es: 'Grecia', en: 'Greece', fr: 'Grèce', it: 'Grecia' }, ['grecia', 'greece', 'grece']],
    ['BG', { es: 'Bulgaria', en: 'Bulgaria', fr: 'Bulgarie', it: 'Bulgaria' }, ['bulgaria', 'bulgarie']], ['HR', { es: 'Croacia', en: 'Croatia', fr: 'Croatie', it: 'Croazia' }, ['croacia', 'croatia', 'croatie', 'croazia']],
    ['SI', { es: 'Eslovenia', en: 'Slovenia', fr: 'Slovénie', it: 'Slovenia' }, ['eslovenia', 'slovenia', 'slovenie']], ['SK', { es: 'Eslovaquia', en: 'Slovakia', fr: 'Slovaquie', it: 'Slovacchia' }, ['eslovaquia', 'slovakia', 'slovaquie', 'slovacchia']],
    ['LT', { es: 'Lituania', en: 'Lithuania', fr: 'Lituanie', it: 'Lituania' }, ['lituania', 'lithuania', 'lituanie']], ['LV', { es: 'Letonia', en: 'Latvia', fr: 'Lettonie', it: 'Lettonia' }, ['letonia', 'latvia', 'lettonie', 'lettonia']],
    ['EE', { es: 'Estonia', en: 'Estonia', fr: 'Estonie', it: 'Estonia' }, ['estonia', 'estonie']], ['CH', { es: 'Suiza', en: 'Switzerland', fr: 'Suisse', it: 'Svizzera' }, ['suiza', 'switzerland', 'suisse', 'svizzera']],
    ['CL', { es: 'Chile', en: 'Chile', fr: 'Chili', it: 'Cile' }, ['chile', 'chili', 'cile']],
    ['ES', { es: 'España', en: 'Spain', fr: 'Espagne', it: 'Spagna' }, ['espana', 'spain', 'espagne', 'spagna', 'espanol', 'spanish']], ['FR', { es: 'Francia', en: 'France', fr: 'France', it: 'Francia' }, ['francia', 'france', 'frances', 'french', 'francais']],
    ['DE', { es: 'Alemania', en: 'Germany', fr: 'Allemagne', it: 'Germania' }, ['alemania', 'germany', 'allemagne', 'germania', 'aleman', 'german']], ['PT', { es: 'Portugal', en: 'Portugal', fr: 'Portugal', it: 'Portogallo' }, ['portugal', 'portogallo', 'portugues']],
    ['NL', { es: 'Países Bajos', en: 'Netherlands', fr: 'Pays-Bas', it: 'Paesi Bassi' }, ['paises bajos', 'netherlands', 'pays bas', 'paesi bassi', 'holanda', 'holland']], ['BE', { es: 'Bélgica', en: 'Belgium', fr: 'Belgique', it: 'Belgio' }, ['belgica', 'belgium', 'belgique', 'belgio']],
    ['AT', { es: 'Austria', en: 'Austria', fr: 'Autriche', it: 'Austria' }, ['austria', 'autriche']], ['DK', { es: 'Dinamarca', en: 'Denmark', fr: 'Danemark', it: 'Danimarca' }, ['dinamarca', 'denmark', 'danemark', 'danimarca']],
    ['AU', { es: 'Australia', en: 'Australia', fr: 'Australie', it: 'Australia' }, ['australia', 'australie', 'australiano']], ['IT', { es: 'Italia', en: 'Italy', fr: 'Italie', it: 'Italia' }, ['italia', 'italy', 'italie', 'italiano']],
    ['AR', { es: 'Argentina', en: 'Argentina', fr: 'Argentine', it: 'Argentina' }, ['argentina', 'argentine', 'argentino']], ['UY', { es: 'Uruguay', en: 'Uruguay', fr: 'Uruguay', it: 'Uruguay' }, ['uruguay', 'uruguayo']],
    ['CY', { es: 'Chipre', en: 'Cyprus', fr: 'Chypre', it: 'Cipro' }, ['chipre', 'cyprus', 'chypre', 'cipro']], ['LU', { es: 'Luxemburgo', en: 'Luxembourg', fr: 'Luxembourg', it: 'Lussemburgo' }, ['luxemburgo', 'luxembourg', 'lussemburgo']],
    ['MT', { es: 'Malta', en: 'Malta', fr: 'Malte', it: 'Malta' }, ['malta', 'malte']]
  ];
  // Irlanda del Norte es Reino Unido (precios de DAERA), no Irlanda: se cambia antes de buscar países
  var NIRL = ['irlanda del norte', 'northern ireland', 'irlande du nord', 'irlanda del nord'];
  var STATES = [ // [código, [nombres normalizados]]
    ['AR', ['arkansas']], ['CA', ['california']], ['CO', ['colorado']], ['IA', ['iowa']], ['IL', ['illinois']], ['IN', ['indiana']], ['KS', ['kansas']], ['KY', ['kentucky']], ['MD', ['maryland']], ['MN', ['minnesota']], ['MO', ['missouri']], ['MS', ['mississippi']],
    ['MT', ['montana']], ['NC', ['carolina del norte', 'north carolina', 'caroline du nord', 'carolina del nord']], ['ND', ['dakota del norte', 'north dakota', 'dakota du nord', 'dakota del nord']], ['NE', ['nebraska']], ['OH', ['ohio']], ['OK', ['oklahoma']],
    ['PA', ['pensilvania', 'pennsylvania', 'pennsylvanie', 'pennsylvania']], ['SC', ['carolina del sur', 'south carolina', 'caroline du sud', 'carolina del sud']], ['SD', ['dakota del sur', 'south dakota', 'dakota du sud', 'dakota del sud']], ['TN', ['tennessee']], ['TX', ['texas']], ['VA', ['virginia']], ['WY', ['wyoming']]
  ];
  var STATE_NAME = { AR: 'Arkansas', CA: 'California', CO: 'Colorado', IA: 'Iowa', IL: 'Illinois', IN: 'Indiana', KS: 'Kansas', KY: 'Kentucky', MD: 'Maryland', MN: 'Minnesota', MO: 'Missouri', MS: 'Mississippi', MT: 'Montana', NC: 'North Carolina', ND: 'North Dakota', NE: 'Nebraska', OH: 'Ohio', OK: 'Oklahoma', PA: 'Pennsylvania', SC: 'South Carolina', SD: 'South Dakota', TN: 'Tennessee', TX: 'Texas', VA: 'Virginia', WY: 'Wyoming' };
  var CASH = { maiz: 'corn', soja_grano: 'soybeans', trigo: 'wheat', sorgo: 'sorghum', cebada: 'barley', avena: 'oats' };
  var CASH_NAME = { corn: { es: 'maíz', en: 'corn', fr: 'maïs', it: 'mais' }, soybeans: { es: 'soja', en: 'soybeans', fr: 'soja', it: 'soia' }, wheat: { es: 'trigo', en: 'wheat', fr: 'blé', it: 'frumento' }, sorghum: { es: 'sorgo', en: 'sorghum', fr: 'sorgho', it: 'sorgo' }, barley: { es: 'cebada', en: 'barley', fr: 'orge', it: 'orzo' }, oats: { es: 'avena', en: 'oats', fr: 'avoine', it: 'avena' } };
  var ERS = { maiz: 'maiz', soja_grano: 'soja', trigo: 'trigo', cebada: 'cebada', avena: 'avena' };
  var PREM = { maiz: ['corn-yellow'], soja_grano: ['soybeans'], trigo: ['wheat-hrw', 'wheat-srw'] };
  var KIND_WORDS = {
    change: 'anual anuales annuel annuelle annuels annuale annuali annual yearly yoy interanual subido sube subir subida sube bajado baja bajar bajada caido caida cae variacion variaciones cambio cambios evolucion evoluciono tendencia rose rise risen rising rises up down fell fall falling drop dropped change changes changed trend moved movement evolution gain gained loss lost augmente augmenter baisse baisser hausse variation variations tendance evolue evolution monte descendu aumentato aumento aumentare sceso scendere salito salita calo variazione variazioni cambiamento tendenza ano anos year years annee annees anno anni mes meses month months mois mese mesi semana semanas week weeks ytd',
    premium: 'ecologico ecologica ecologicos ecologicas ecologique ecologiques prime primes premio premi organico organicos organica organic organique organiques biologico biologici bio premium prima primas',
    cost: 'coste costes costo costos costi costs cout couts',
    calendar: 'cuando sale salen publica publican publicacion publicaciones calendario informe informes wasde release releases released publie publient publiee publie quand uscita esce escono pubblicato pubblica calendrier calendar report reports rapport rapports rapporto rapporti fecha fechas date dates next proximo proxima prochain prochaine prossimo prossima'
  };
  var REPORT_WORDS = [ // informes oficiales de USDA que se pueden preguntar por su nombre (solo se reconocen si la pregunta lleva palabras de calendario)
    ['wasde', ['wasde']], ['crop-progress', ['crop progress', 'progreso de cultivos', 'progreso de los cultivos', 'estado de los cultivos']],
    ['crop-production', ['crop production', 'produccion de cultivos']], ['cattle-on-feed', ['cattle on feed', 'ganado en cebo', 'cebaderos']],
    ['milk-production', ['milk production', 'produccion de leche', 'production de lait', 'produzione di latte']], ['hogs-and-pigs', ['hogs and pigs']],
    ['grain-stocks', ['grain stocks', 'existencias de granos', 'existencias de cereales']], ['agricultural-prices', ['agricultural prices', 'precios agricolas']], ['cold-storage', ['cold storage']]
  ];
  var FILLER = 'ofertas bids bid offres offerte agrarias agrarios agraria agrario agroalimentarias agroalimentarios agrarie agrari vers verso depuis desde hacia principal principales mayor mayores main largest biggest top premier première principale principaux plus grand grande primo prima principali maggiore della delle degli dei qui quien quienes who whom chi quoi an ans locales local locali locaux perfil perfiles profile profil profilo does do did sur sul sulla sullo nel nella nello negli dans au aux pour avec con per at from durante en el sobre hace kilo kilos kilogramo precio precios price prices prix prezzo prezzi cuanto cuesta cuestan vale valen costar cost costa combien coute quanto how much is are what whats the cual cuales que quel quelle quali che es son hoy actual actuales ultimo ultima ultimos ultimas reciente recientes latest current now today aujourd hui dernier derniere derniers attuale oggi dato datos data donnee donnees dati lonja lonjas values value valor valores valeur valeurs valore valori se paga pagan pagado paid pay pays paye payes pagato pagati pagano ha han he este estos estas this cette ce questo questa quest dame dime muestrame muestra show me tell give donne dimmi mostrami ahora del de la el los las en of in for por para al y and et e le les du des di il lo da un una un l a to el cuando sale when what\'s pais paese paesi country page pagina pays mercado mercados market markets marche marches mercato mercati agricultura agriculture agricoltura acre acres cash spot ha han cotizacion cotizaciones cotiza cotation cotations cours quotazione quotazioni quote quotes esta estan sta stanno est sont has have had one une uno over currently actualmente attualmente actuellement en cours del sobre about on a ver vs versus frente contra entre between con with compara comparar compare comparer confronta confronto when next is quand sort rapport quando prossimo prochain proximo proxima'.split(' ');

  var TRADE_EXP = toSet('exportaciones exportacion exportar exporta exportan exports export exportations exportation exporte exportent esportazioni esportazione esporta esportano destino destinos destination destinations destinazione destinazioni vende venden vender sell sells selling vend vendent vendre vendono');
  var TRADE_IMP = toSet('importaciones importacion importar importa importan imports import importations importation importe importent importazioni importazione importano origen origenes origin origins origine origini compra compran comprar buy buys buying achete achetent acheter comprano');
  var TRADE_GEN = toSet('comercio trade commerce commercio');
  var TRADE_CC = { ES: 1, FR: 1, DE: 1, BE: 1, AT: 1, PT: 1, DK: 1, NL: 1, CA: 1, AU: 1 };
  var PARTY_EN = { ES: ['Spain'], FR: ['France'], DE: ['Germany'], PT: ['Portugal'], NL: ['Netherlands'], BE: ['Belgium'], AT: ['Austria'], DK: ['Denmark'], AU: ['Australia'], IT: ['Italy'], US: ['United States', 'United States of America'], GB: ['United Kingdom'], CA: ['Canada'] };
  var PW = toSet0('producir produccion production producing produce produire produrre produzione produrre growing cultivar');
  function toSet0(s) { var o = {}; s.split(' ').forEach(function (w) { if (w) o[w] = 1; }); return o; }
  function toSet(s) { var o = {}; s.split(' ').forEach(function (w) { if (w) o[w] = 1; }); return o; }
  var KW = {}; Object.keys(KIND_WORDS).forEach(function (k) { KW[k] = toSet(KIND_WORDS[k]); });
  var FILL = {}; FILLER.forEach(function (w) { if (w) FILL[w] = 1; });

  /* ---------- léxicos de las respuestas nuevas ---------- */
  function addW(map, val, str) { str.split(' ').forEach(function (w) { if (w) map[w] = val; }); }
  var PSD = { trigo: 'trigo', maiz: 'maiz', arroz: 'arroz', cebada: 'cebada', soja_grano: 'soja', harina_soja: 'harina_soja', colza: 'colza', oliva: 'oliva', cerdo: 'cerdo', pollo: 'pollo', leche: 'leche', azucar: 'azucar' };
  var PSD_KEY = { eu: 'European Union', us: 'United States', ca: 'Canada', CN: 'China', BR: 'Brazil', AR: 'Argentina', IN: 'India', UA: 'Ukraine', RU: 'Russia', MX: 'Mexico' };
  var XC = [ // países que solo existen en el balance mundial del USDA (no tienen perfil propio)
    ['CN', { es: 'China', en: 'China', fr: 'Chine', it: 'Cina' }, ['china', 'chine', 'cina', 'chino']], ['BR', { es: 'Brasil', en: 'Brazil', fr: 'Brésil', it: 'Brasile' }, ['brasil', 'brazil', 'bresil', 'brasile']],
    ['AR', { es: 'Argentina', en: 'Argentina', fr: 'Argentine', it: 'Argentina' }, ['argentina', 'argentine']], ['IN', { es: 'India', en: 'India', fr: 'Inde', it: 'India' }, ['india', 'inde']],
    ['UA', { es: 'Ucrania', en: 'Ukraine', fr: 'Ukraine', it: 'Ucraina' }, ['ucrania', 'ukraine', 'ucraina']], ['RU', { es: 'Rusia', en: 'Russia', fr: 'Russie', it: 'Russia' }, ['rusia', 'russia', 'russie']],
    ['MX', { es: 'México', en: 'Mexico', fr: 'Mexique', it: 'Messico' }, ['mexico', 'mexique', 'messico']]
  ];
  var SUPW = {}; addW(SUPW, 'endingStocks', 'existencias stocks stock inventario inventarios reservas reserves scorte'); addW(SUPW, 'consumption', 'consumo consumption consommation consumi'); addW(SUPW, 'area', 'superficie superficies area areas surface superficie'); addW(SUPW, 'generic', 'oferta demanda balance supply demand offre demande offerta domanda psd');
  var WORLDW = toSet('mundo mundial mundiales world global worldwide monde mondial mondiale mondiaux mondo');
  var LANDW = toSet('tierra tierras terreno terrenos farmland land lands terre terres terra terreni'), RENTW = toSet('alquiler alquileres arrendamiento arrendamientos rent rents rental pacht loyer loyers fermage affitto affitti');
  var HARVW = toSet('cosecha cosechas harvest harvests recolte recoltes raccolto raccolti rendimiento rendimientos yield yields rendement resa'), ACKERW = toSet('labor labranza arable arables cultivable acker seminativi seminativo cropland'), GRUENW = toSet('pasto pastos prado prados grassland pasture pastures prairie prairies pascoli');
  var LAND_ROWS = [ // el orden importa: los nombres largos antes que los cortos que contienen
    ['NW', ['renania del norte westfalia', 'north rhine westphalia', 'rhenanie du nord westphalie', 'renania settentrionale vestfalia', 'nordrhein westfalen']], ['RP', ['renania palatinado', 'rhineland palatinate', 'rhenanie palatinat', 'renania palatinato', 'rheinland pfalz']],
    ['NI', ['baja sajonia', 'lower saxony', 'basse saxe', 'bassa sassonia', 'niedersachsen']], ['ST', ['sajonia anhalt', 'saxony anhalt', 'saxe anhalt', 'sassonia anhalt', 'sachsen anhalt']],
    ['MV', ['mecklemburgo pomerania occidental', 'mecklenburg western pomerania', 'mecklembourg pomeranie occidentale', 'meclemburgo pomerania anteriore', 'mecklenburg vorpommern', 'mecklemburgo']],
    ['BW', ['baden wurttemberg', 'baden wurtemberg', 'bade wurtemberg']], ['SH', ['schleswig holstein']], ['BY', ['baviera', 'bavaria', 'baviere', 'bayern']], ['BE', ['berlin', 'berlino']], ['BB', ['brandeburgo', 'brandenburg', 'brandebourg']],
    ['HB', ['bremen', 'breme', 'brema']], ['HH', ['hamburgo', 'hamburg', 'hambourg', 'amburgo']], ['HE', ['hesse', 'hessen', 'assia']], ['SL', ['sarre', 'saarland']], ['SN', ['sajonia', 'saxony', 'saxe', 'sassonia', 'sachsen']], ['TH', ['turingia', 'thuringia', 'thuringe', 'thuringen']]
  ];
  var LNAME = { BW: 'Baden-Württemberg|Baden-Wurtemberg|Bade-Wurtemberg|Baden-Württemberg', BY: 'Bavaria|Baviera|Bavière|Baviera', BE: 'Berlin|Berlín|Berlin|Berlino', BB: 'Brandenburg|Brandeburgo|Brandebourg|Brandeburgo', HB: 'Bremen|Bremen|Brême|Brema', HH: 'Hamburg|Hamburgo|Hambourg|Amburgo', HE: 'Hesse|Hesse|Hesse|Assia', MV: 'Mecklenburg-Western Pomerania|Mecklemburgo-Pomerania Occidental|Mecklembourg-Poméranie-Occidentale|Meclemburgo-Pomerania Anteriore', NI: 'Lower Saxony|Baja Sajonia|Basse-Saxe|Bassa Sassonia', NW: 'North Rhine-Westphalia|Renania del Norte-Westfalia|Rhénanie-du-Nord-Westphalie|Renania Settentrionale-Vestfalia', RP: 'Rhineland-Palatinate|Renania-Palatinado|Rhénanie-Palatinat|Renania-Palatinato', SL: 'Saarland|Sarre|Sarre|Saarland', SN: 'Saxony|Sajonia|Saxe|Sassonia', ST: 'Saxony-Anhalt|Sajonia-Anhalt|Saxe-Anhalt|Sassonia-Anhalt', SH: 'Schleswig-Holstein|Schleswig-Holstein|Schleswig-Holstein|Schleswig-Holstein', TH: 'Thuringia|Turingia|Thuringe|Turingia' };
  var CROPN = { cereals: 'Cereals|Cereales|Céréales|Cereali', wheat: 'Wheat|Trigo|Blé|Frumento', rye: 'Rye|Centeno|Seigle|Segale', barley: 'Barley|Cebada|Orge|Orzo', oats: 'Oats|Avena|Avoine|Avena', triticale: 'Triticale|Triticale|Triticale|Triticale', maize: 'Grain maize|Maíz grano|Maïs grain|Mais da granella', rapeseed: 'Rapeseed|Colza|Colza|Colza', sunflower: 'Sunflower|Girasol|Tournesol|Girasole', sugarbeet: 'Sugar beet|Remolacha azucarera|Betterave sucrière|Barbabietola da zucchero', potato: 'Potatoes|Patata|Pommes de terre|Patate', silage: 'Silage maize|Maíz forrajero|Maïs fourrage|Mais da foraggio' };
  var LI = { en: 0, es: 1, fr: 2, it: 3 };
  function pickN(map, k, lang) { var v = map[k]; if (!v) return k; var a = v.split('|'); return a[LI[lang]] || a[0]; }
  var DE_CROP = { trigo: 'wheat', maiz: 'maize', cebada: 'barley', avena: 'oats', centeno: 'rye', colza: 'rapeseed' };
  var CROP_X = [ // cultivos alemanes que no son un producto de precios; se buscan solo cuando la pregunta es sobre Alemania o un Land
    ['silage', ['maiz de silo', 'maiz forrajero', 'maiz para ensilar', 'silage maize', 'silage', 'maize silage', 'mais fourrage', 'ensilage', 'mais da foraggio', 'insilato', 'silomais']], ['sugarbeet', ['remolacha azucarera', 'remolacha', 'sugar beet', 'sugarbeet', 'sugar beets', 'betterave sucriere', 'betterave', 'barbabietola da zucchero', 'barbabietola']],
    ['potato', ['patatas', 'patata', 'potatoes', 'potato', 'pommes de terre', 'pomme de terre', 'patate', 'patata']], ['sunflower', ['girasol', 'sunflower', 'tournesol', 'girasole']], ['triticale', ['triticale']], ['cereals', ['cereales', 'cereals', 'cereal', 'cereales', 'cereali', 'cereale']]
  ];
  var DEFILL = toSet('agricola agricolas agricole agricoles agricolo agricoli agricultural agrarian farm farms'), PRICEW = toSet('precio precios price prices prix prezzo prezzi cotiza cotizacion paga pagan paid payé paye pagato');
  var RANKW = toSet('mas mayor mayores top biggest largest most plus piu maggiori maggiore principales best worst mejores peores');
  var UPW = toSet('subido sube suben subida subidas subir rise rises rising risen up gain gains gainers gainer climbed hausse hausses monte rialzo rialzi salito salita'), DNW = toSet('bajado baja bajan bajada bajadas bajar caido caida cae caen fell fall falls falling down drop drops dropped losers loser baisse baisses ribasso ribassi sceso scesa calo');
  var MOVW = toSet('movers'), CONNW = toSet('y and et e vs versus con with contra compara comparar compare comparer confronta confronto frente entre between o or ou');
  var MOVFILL = toSet('mas mayor mayores top biggest largest most plus piu maggiori maggiore principales best worst mejores peores fortes forte fuertes fuerte strongest strong ha han has have hoy esta este this producto productos product products produit produits prodotto prodotti gainers gainer losers loser movers hausses hausse baisses baisse rialzo rialzi ribasso ribassi cuales cual which quels quelle quali is');

  function norm(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/œ/g, 'oe').replace(/ß/g, 'ss').replace(/[^a-z0-9]+/g, ' ').trim(); }
  function toks(s) { var n = norm(s); return n ? n.split(' ') : []; }
  function fmt(s, o) { return String(s).replace(/\{(\w+)\}/g, function (m, k) { return o[k] !== undefined ? o[k] : m; }); }
  function tx(lang) { return T[lang] || T.es; }

  /* ---------- formato ---------- */
  function nf(v, lang, d) { try { return v.toLocaleString(lang, { minimumFractionDigits: d, maximumFractionDigits: d }); } catch (e) { return v.toFixed(d); } }
  function numFmt(v, lang) { var a = Math.abs(v); return nf(v, lang, a >= 1000 ? 0 : a >= 100 ? 1 : 2); }
  function pct(v, lang) { return (v > 0.0001 ? '+' : v < -0.0001 ? '−' : '') + nf(Math.abs(v), lang, 1) + ' %'; }
  function dateTxt(s, lang) {
    var p = String(s || '').split('-'); if (p.length < 2) return String(s || '');
    try { return new Date(Date.UTC(+p[0], +p[1] - 1, p[2] ? +p[2] : 1)).toLocaleDateString(lang, p[2] ? { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' } : { month: 'short', year: 'numeric', timeZone: 'UTC' }); } catch (e) { return s; }
  }
  function unitTxt(u, lang) { var x = UNIT[u]; if (x && typeof x === 'object') return x[lang] || x.es; return x || u; }
  function money(v, cur, lang, d) { var s = nf(v, lang, d === undefined ? 2 : d); return cur === 'USD' ? '$' + s : cur === 'EUR' ? s + ' €' : s + ' ' + cur; }

  /* ---------- análisis de la pregunta ---------- */
  function takePhrases(n, table, lenientCodes) {
    var found = [];
    table.forEach(function (row) {
      var code = row[0], words = row[row.length - 1];
      words.slice().sort(function (a, b) { return b.length - a.length; }).forEach(function (w) {
        var re = ' ' + w + ' ';
        if (n.indexOf(re) >= 0) { if (found.indexOf(code) < 0) found.push(code); n = n.split(re).join(' '); }
      });
    });
    return { n: n, found: found };
  }
  var curLang = 'es';
  function bestProduct(pt, env, nums) {
    var best = null;
    if (pt.length === 1 && ALIAS[pt[0]]) { var al = (env.products || []).filter(function (p) { return p.slug === ALIAS[pt[0]]; })[0]; if (al) return al; }
    (env.products || []).forEach(function (p) {
      if (!p.slug) return;
      if (!p._w) { p._w = []; LANGS.forEach(function (l) { p._w = p._w.concat(toks(p.names[l])); }); p._w = p._w.concat(toks(p.kw || '')); p._t = {}; LANGS.forEach(function (l) { p._t[l] = toks(p.names[l]).length; }); }
      var tot = 0, ok = true;
      for (var i = 0; i < pt.length; i++) {
        var b = 0; for (var j = 0; j < p._w.length; j++) { var s = pt[i].length < 3 || pt[i].length < 4 && pt[i] !== p._w[j] ? 0 : env.tokScore(pt[i], p._w[j]); if (s > b) b = s; if (b === 1) break; }
        if (b < (p.fv ? 0.85 : 0.6)) { ok = false; break; } tot += b;   // fruta y hortaliza: sin erratas dudosas («abogado» no es aguacate)
      }
      if (!ok) return;
      var sc = tot / pt.length - Math.min(p._t.es + p._t.en, 12) / 200 - Math.min(p._t[curLang] || 0, 12) / 60;
      (nums || []).forEach(function (d) { if (p._w.indexOf(d) >= 0) sc += 0.04; });
      var own = toks(p.names[curLang] || ''); if (pt.every(function (w) { return own.some(function (o) { return env.tokScore(w, o) >= 0.95; }); })) sc += 0.1;   // «grano» en italiano es el trigo; en español, un grano cualquiera
      if (!best || sc > best.sc) best = { p: p, sc: sc };
    });
    return best && best.sc >= 0.55 ? best.p : null;
  }
  // Si la pregunta es el nombre completo de una ficha (todas sus palabras, nada más), es esa ficha aunque nombre un país, un estado o una región.
  var PLACEW = null;
  function placeWords() { var o = {}; [REGION_WORDS, COUNTRY_WORDS, XC, STATES].forEach(function (T) { T.forEach(function (r) { r[r.length - 1].forEach(function (a) { a.split(' ').forEach(function (w) { o[w] = 1; }); }); }); }); return o; }
  function fullProduct(raw, env) {
    PLACEW = PLACEW || placeWords();
    var qt = toks(raw).filter(function (w) { return !FILL[w] && !KW.change[w]; });
    if (qt.length < 2) return null;
    var best = null;
    (env.products || []).forEach(function (p) {
      if (!p.slug) return;
      if (!p._nt) { p._nt = {}; LANGS.forEach(function (l) { p._nt[l] = toks(p.names[l]).filter(function (w) { return !FILL[w]; }); }); }
      LANGS.forEach(function (l) {
        var nt = p._nt[l];
        if (nt.length < 2 || nt.length !== qt.length || nt.filter(function (w) { return !PLACEW[w]; }).length < 2) return;
        var m = function (a, b) { return /^\d+$/.test(a) || /^\d+$/.test(b) || a.length < 3 || b.length < 3 ? a === b : env.tokScore(a, b) >= (a.length >= 5 ? 0.6 : 0.8); };
        if (!nt.every(function (w) { return qt.some(function (q) { return m(q, w); }); })) return;
        if (!qt.every(function (q) { return nt.some(function (w) { return m(q, w); }); })) return;
        var sc = 0; qt.forEach(function (q) { var b = 0; nt.forEach(function (w) { var v = q === w ? 1 : env.tokScore(q, w); if (v > b) b = v; }); sc += b; });   // «novillos» antes que «novillas»
        if (!best || sc > best.sc || sc === best.sc && nt.length > best.n) best = { p: p, n: nt.length, sc: sc };
      });
    });
    return best ? best.p : null;
  }
  function firstPos(n, aliases) { var best = -1; aliases.forEach(function (a) { var i = n.indexOf(' ' + a + ' '); if (i >= 0 && (best < 0 || i < best)) best = i; }); return best; }
  function parse(query, lang, env) {
    var raw = String(query || ''), n = ' ' + norm(raw) + ' '; curLang = lang;
    if (n.trim().length < 2) return null;
    var fp = fullProduct(raw, env);
    if (fp) return { kind: toks(raw).some(function (w) { return KW.change[w]; }) ? 'change' : 'price', reports: [], product: fp, pair: null, regions: [], states: [], countries: [], parties: [], tdir: {}, lands: [], crop: null, de: {}, attrs: [], scopes: [], world: false, wantChange: false, full: true };
    NIRL.forEach(function (w) { n = n.split(' ' + w + ' ').join(' reino unido '); });
    var states = [], m;
    var up = raw.match(/\b[A-Z]{2}\b/g) || [];
    up.forEach(function (c) { if (STATE_NAME[c] && c !== 'CA' && c !== 'IN' && c !== 'OK' && c !== 'US' && c !== 'EU' && c !== 'UK') n = n.split(' ' + c.toLowerCase() + ' ').join(' '); });
    up.forEach(function (c) { if (c !== 'CA' && c !== 'IN' && c !== 'OK' && c !== 'US' && c !== 'EU' && c !== 'UK' && STATE_NAME[c] && states.indexOf(c) < 0) states.push(c); });
    m = takePhrases(n, STATES); n = m.n; m.found.forEach(function (c) { if (states.indexOf(c) < 0) states.push(c); });
    m = takePhrases(n, LAND_ROWS); n = m.n; var lands = m.found; // estados federados alemanes
    var n0 = n, parties = []; // países nombrados, en el orden en que aparecen (el primero es el sujeto del comercio)
    COUNTRY_WORDS.forEach(function (c) { var pos = firstPos(n, c[2]); if (pos >= 0) parties.push({ code: c[0], pos: pos }); });
    REGION_WORDS.forEach(function (r) { var code = { us: 'US', uk: 'GB', ca: 'CA' }[r[0]]; if (!code) return; var pos = firstPos(n, r[1].filter(function (a) { return a !== 'us' && a !== 'uk' || /[A-Z]{2}/.test(raw); })); if (pos >= 0) parties.push({ code: code, pos: pos }); });
    parties.sort(function (a, b) { return a.pos - b.pos; });
    m = takePhrases(n, REGION_WORDS); n = m.n; var regions = m.found;
    var cm = takePhrases(n, COUNTRY_WORDS.map(function (c) { return [c[0], c[2]]; })); n = cm.n; var countries = cm.found;
    var xm = takePhrases(n, XC.map(function (c) { return [c[0], c[2]]; })); n = xm.n; var xcountries = xm.found;
    var priceHit0 = toks(raw).some(function (w) { return PRICEW[w]; });   // en Alemania, «patata» sin «precio» es la cosecha de Destatis
    var RCC = { us: 'US', uk: 'UK', ca: 'CA' }, rcc = !countries.length && regions.length === 1 && RCC[regions[0]] && !states.length ? RCC[regions[0]] : null;
    var cfam = null; if (countries.length || rcc) {
      var fm0 = takePhrases(n, CFAM_ROWS.filter(function (r) { return r[0] === 'tierra'; }).map(function (r) { return [r[0], r[2]]; }));
      if (rcc && fm0.found.length) { countries = [rcc]; regions = []; }
    }
    if (countries.length && (!(countries.indexOf('DE') >= 0 || lands.length) || priceHit0 && !lands.length)) { var fm = takePhrases(n, CFAM_ROWS.filter(function (r) { return r[0] !== 'tierra' || countries.indexOf('DE') < 0; }).map(function (r) { return [r[0], r[2]]; })); if (fm.found.length === 1) { n = fm.n; var fr = CFAM_ROWS.filter(function (r) { return r[0] === fm.found[0]; })[0]; cfam = { slug: fr[0], names: fr[1], pseudo: true }; } }
    var deCtx = lands.length > 0 || countries.indexOf('DE') >= 0, xcrops = [];
    if (deCtx) { m = takePhrases(n, CROP_X); n = m.n; xcrops = m.found; }
    var calHit = n.trim().split(' ').some(function (w) { return KW.calendar && KW.calendar[w]; });
    var rp = calHit ? takePhrases(n, REPORT_WORDS) : { found: [], n: n }; n = rp.n; var reports = rp.found;
    var words = n.trim() ? n.trim().split(' ') : [], kinds = {}, rest = [], prodW = false, weakCost = false, tdir = {}, sup = {}, df = {}, world = false;
    words.forEach(function (w) {
      if (calHit && (w === 'se' || w === 'si')) return;   // «cuándo se publica»
      if (TRADE_EXP[w]) { tdir.exp = 1; return; } if (TRADE_IMP[w]) { tdir.imp = 1; return; } if (TRADE_GEN[w]) { tdir.gen = 1; return; }
      if (PW[w]) { prodW = true; return; }
      if (WORLDW[w]) { world = true; return; }
      if (deCtx && DEFILL[w]) return;
      if (LANDW[w]) { df.land = 1; return; } if (RENTW[w]) { df.rent = 1; return; } if (HARVW[w]) { df.harv = 1; return; } if (ACKERW[w]) { df.acker = 1; return; } if (GRUENW[w]) { df.gruen = 1; return; }
      if (SUPW[w]) { if (SUPW[w] === 'area') { df.area = 1; } sup[SUPW[w]] = 1; return; }
      if (w === 'cost' || w === 'costa' || w === 'cuesta' || w === 'cuestan' || w === 'coute' || w === 'coutent') weakCost = true;
      var hit = false; Object.keys(KW).forEach(function (k) { if (KW[k][w]) { kinds[k] = 1; hit = true; } });
      if (hit || FILL[w] || /^\d+$/.test(w) || w.length < 2) return;
      rest.push(w);
    });
    if (reports.length) kinds.calendar = 1;
    if (weakCost && prodW) kinds.cost = 1;
    // mayores subidas / bajadas: sin producto, estado ni país distinto de una región de precios
    var mv = { rank: 0, up: 0, dn: 0, mov: 0 };
    n.trim().split(' ').forEach(function (w) { if (RANKW[w]) mv.rank = 1; if (UPW[w]) mv.up = 1; if (DNW[w]) mv.dn = 1; if (MOVW[w]) mv.mov = 1; });
    var restM = rest.filter(function (w) { return !MOVFILL[w] && !UPW[w] && !DNW[w]; });
    if ((mv.up || mv.dn || mv.mov) && (mv.rank || mv.mov) && !restM.length && !states.length && !countries.length && !lands.length && !xcountries.length && !tdir.exp && !tdir.imp && !prodW && !kinds.calendar && !kinds.cost && !kinds.premium)
      return { kind: 'movers', dir: mv.up && !mv.dn ? 'up' : mv.dn && !mv.up ? 'down' : mv.mov && !mv.up && !mv.dn ? 'both' : 'both', reports: [], product: null, regions: regions, states: [], countries: [], parties: [], tdir: {} };
    var nums = n.trim().split(' ').filter(function (w) { return /^\d+$/.test(w); });
    var product = rest.length ? bestProduct(rest, env, nums) : cfam, pair = null, i;
    if (cfam && rest.length) product = null;
    // «banana en Europa»: la fruta (platano) no tiene precio por región; la ficha regional del Banco Mundial (banana_ue) sí
    if (product && product.fv && regions.length === 1) { var sf = { us: 'us', eu: 'ue' }[regions[0]], fw = {}; LANGS.forEach(function (l) { var t0 = toks(product.names[l])[0]; if (t0) fw[t0] = 1; });
      var rp = (env.products || []).filter(function (p) { return !p.fv && sf && new RegExp('_' + sf + '$').test(p.slug) && LANGS.some(function (l) { return fw[toks(p.names[l])[0]]; }); })[0]; if (rp) product = rp; }
    var conn = toks(raw).some(function (w) { return CONNW[w]; });
    if (!product && rest.length >= 2 && conn) for (i = 1; i < rest.length && !pair; i++) { var pa = bestProduct(rest.slice(0, i), env), pb = bestProduct(rest.slice(i), env); if (pa && pb && pa.slug !== pb.slug) pair = [pa, pb]; }
    if (rest.length && !product && !pair) return null; // palabras que no entendemos: mejor no responder
    var priceHit = toks(raw).some(function (w) { return PRICEW[w]; });
    var crop = xcrops[0] || (product && DE_CROP[product.slug]) || null, deKind = null;
    if (deCtx && !states.length && !pair) {
      if (df.rent || df.land) deKind = 'land';
      else if (crop && (prodW || df.harv || df.area || (!priceHit && (lands.length || xcrops.length || countries.indexOf('DE') >= 0)))) deKind = 'prod';
      else if (lands.length && !crop && !product && !tdir.exp && !tdir.imp && !tdir.gen) deKind = 'land';
    }
    var attrs = Object.keys(sup).filter(function (k) { return k !== 'generic'; });
    if (product && PSD[product.slug] && (attrs.length || sup.generic || prodW || tdir.exp || tdir.imp)) countries = countries.filter(function (c) { if (PSD_KEY[c]) { xcountries.push(c); return false; } return true; });
    if (prodW && attrs.indexOf('production') < 0) attrs.push('production'); if (tdir.exp) attrs.push('exports'); if (tdir.imp) attrs.push('imports');
    var scopes = [], badParty = parties.some(function (p) { return p.code !== 'US' && p.code !== 'CA' && !(PSD_KEY[p.code] && xcountries.indexOf(p.code) >= 0); }) || regions.some(function (r) { return !PSD_KEY[r]; });
    regions.forEach(function (r) { if (PSD_KEY[r]) scopes.push(r); }); xcountries.forEach(function (c) { scopes.push(c); });
    var supOk = !!(product && PSD[product.slug] && (attrs.length || sup.generic) && !states.length && !kinds.cost && !kinds.premium && !deKind && !badParty && !countries.length);
    var kind = null, tradeOk = (tdir.exp || tdir.imp || tdir.gen) && !product && !states.length && parties.length && TRADE_CC[parties[0].code] && !lands.length;
    if (tradeOk && parties.length === 1 && /(^| )(a|to|vers|verso|para|hacia)$/.test(n0.slice(0, parties[0].pos).trim())) tradeOk = false; // «exportaciones a España»: el sujeto sería otro país
    if ((tdir.exp || tdir.imp || tdir.gen) && !tradeOk && !deKind && !supOk) return null; // comercio sin sujeto claro (p. ej. «exports to Spain»): mejor la búsqueda normal
    if (tradeOk) kind = 'trade';
    else if (deKind) kind = deKind === 'land' ? 'de_land' : 'de_prod';
    else if (states.length) kind = 'local';
    else if (supOk) kind = 'supply';
    else if (kinds.premium && product && PREM[product.slug]) kind = 'premium';
    else if (kinds.cost && product && ERS[product.slug]) kind = 'cost';
    else if (pair && !kinds.calendar) kind = 'compare';
    else if (kinds.calendar && !product) kind = 'calendar';
    else if (product && kinds.change) kind = 'change';
    else if (product) kind = 'price';
    else if (countries.length && !regions.length) kind = 'country';
    else if (kinds.calendar) kind = 'calendar';
    if (!kind) return null;
    if ((kind === 'price' || kind === 'country') && (prodW || attrs.length) && !deKind) return null;   // «producción de leche en Francia»: no es una pregunta de precios; mejor la búsqueda normal
    if (lands.length && !deKind && (kind === 'price' || kind === 'change' || kind === 'country')) return null;   // «leche en Baviera»: hay datos por Land, pero no precios; que decida la búsqueda
    if (kind === 'local' && (df.land || df.rent)) return null;   // «arrendamiento tierra Iowa»: no hay alquileres por estado en precios locales
    if ((kind === 'price' || kind === 'change') && xcountries.length) return null;   // «petróleo en Rusia»: no hay precio ruso; mejor la búsqueda normal que precios de otros mercados
    if (kind === 'price' && countries.length && !regions.length) kind = 'country';
    return { kind: kind, reports: reports, product: product, pair: pair, regions: regions, states: states, countries: countries, parties: parties.map(function (x) { return x.code; }), tdir: tdir,
      lands: lands, crop: crop, de: { land: !!df.land, rent: !!df.rent, acker: !!df.acker, gruen: !!df.gruen, area: !!df.area, harv: !!df.harv, prod: prodW }, attrs: attrs, scopes: scopes, world: world, wantChange: !!kinds.change };
  }

  /* ---------- lectura de datos ---------- */
  function J(env, p) { return env.provider.json(p).catch(function () { return null; }); }
  function obsFor(env, slug, regions) {
    var rs = regions && regions.length ? regions : ['eu', 'us', 'ca', 'uk'];
    return Promise.all(rs.map(function (r) { return J(env, 'prices/latest/' + r + '.json'); })).then(function (docs) {
      var out = []; docs.forEach(function (d) { (d && d.observations || []).forEach(function (o) { if (o.product === slug) out.push(o); }); });
      return out;
    });
  }
  function identityLine(env, o, lang) {
    var I = root.DIIdentity; if (!I || !env.identityData) return '';
    try { I.data(env.identityData); var e = I.get(o.id); return e ? I.line(e, lang) : ''; } catch (e) { return ''; }
  }
  var MONTHS = { JAN: 1, FEB: 2, MAR: 3, APR: 4, MAY: 5, JUN: 6, JUL: 7, AUG: 8, SEP: 9, OCT: 10, NOV: 11, DEC: 12 };
  function histDate(h) {
    var p = String(h.period), mo, d = 1;
    if (MONTHS[p]) mo = MONTHS[p]; else if (/^\d{1,2}-\d{1,2}$/.test(p)) { mo = +p.split('-')[0]; d = +p.split('-')[1]; } else if (/^\d{1,2}$/.test(p)) mo = +p; else return null;
    return Date.UTC(h.year, mo - 1, d);
  }
  function yoy(hist, o) { // variación a 12 meses SOLO si existe un dato del año anterior (±21 días); nada se interpola
    var pts = (hist && hist.history || []).map(function (h) { return { t: histDate(h), v: h.value }; }).filter(function (x) { return x.t && typeof x.v === 'number'; });
    if (!pts.length) return null;
    var last = pts[pts.length - 1], target = last.t - 365 * 86400000, best = null;
    pts.forEach(function (x) { var dd = Math.abs(x.t - target); if (dd <= 21 * 86400000 && (!best || dd < best.dd)) best = { dd: dd, v: x.v }; });
    if (!best || !best.v) return null;
    if (o && typeof o.value === 'number' && Math.abs(last.v - o.value) > Math.abs(o.value) * 0.001 + 1e-9) return null; // el histórico no cuadra con el último dato: no se calcula
    return (last.v / best.v - 1) * 100;
  }
  function card(env, o, lang, withY12) {
    var t = tx(lang), idl = identityLine(env, o, lang);
    var c = { region: o.region, regionName: mktName(env, o, lang), ident: idl, value: o.value, valueTxt: unitCurrency(o, lang), date: o.observationDate, dateTxt: dateTxt(o.observationDate, lang), changePct: typeof o.changePct === 'number' ? o.changePct : null, sid: o.sourceId, pub: o.publicationDate,
      directional: o.comparability === 'directional', source: SRC[o.sourceId] || o.sourceId, href: env.href('producto.html?p=' + encodeURIComponent(o.product)), y12: null, y12Known: false, id: o.id, product: o.product };
    return c;
  }
  function unitCurrency(o, lang) {
    if (o.unit === 'index_2020_100') return numFmt(o.value, lang) + ' (2020 = 100)';
    return numFmt(o.value, lang) + ' ' + o.currency + '/' + unitTxt(o.unit, lang);
  }
  function pname(p, lang) { return p.names[lang] || p.names.es; }

  /* ---------- resolutores ---------- */
  function rPrice(intent, lang, env, wantY12) {
    var t = tx(lang), slug = intent.product.slug, pn = pname(intent.product, lang);
    return obsFor(env, slug, intent.regions).then(function (obs) {
      // «banana en EE. UU.»: si el producto no tiene dato en esa región pero existe su variante con la región en el nombre (banana_us), se usa esa ficha
      if (!obs.length && intent.regions.length === 1) {
        var suf = { us: 'us', eu: 'ue', ca: 'ca', uk: 'uk' }[intent.regions[0]], base = slug.split('_')[0];
        var sib = (env.products || []).filter(function (p) { return p.slug === base + '_' + suf; })[0];
        if (sib && sib.slug !== slug) return rPrice({ kind: intent.kind, product: sib, regions: [], states: [], countries: [] }, lang, env, wantY12);
      }
      // Fertilizantes en EE. UU.: no hay serie nacional, pero sí los informes estatales de costes de USDA AMS (precio por estado, nunca una media inventada).
      // Vale también cuando el panel tiene el dato de un solo estado (urea de Illinois): se enseñan todos.
      var FERT = { urea: 'urea', amoniaco: 'amoniaco', dap: 'dap', map: 'map', potasa: 'potasa', uan: 'uan' };
      var byState = !!(FERT[slug] && intent.regions.length === 1 && intent.regions[0] === 'us');
      var stateList = function () { return J(env, 'us-fertilizers.json').then(function (d) {
          var P = d && (d.products || []).filter(function (p) { return p.id === FERT[slug]; })[0];
          if (!P || !P.states || !P.states.length) return null;
          var Sh = root.DehesaShared, fd = function (p) { return Sh && Sh.fmtDate ? Sh.fmtDate(p, lang) : p; };
          var cards = P.states.slice().sort(function (a, b) { return a.date < b.date ? 1 : a.date > b.date ? -1 : 0; }).slice(0, 4).map(function (x) {
            return { sid: 'usda_ams_mars', trade: true, label: pn + ' · ' + x.state + (x.spec ? ' (' + x.spec + ')' : ''), id: x.state, value: x.avg, valueTxt: nf(x.avg, lang, 0) + ' USD/short ton', unit: 'USD/short ton', date: x.date, dateTxt: fd(x.date), src: 'USDA AMS', region: 'us', href: env.href('insumos.html') };
          });
          return { kind: 'price', heading: pn + ' · ' + REGN.us[lang], cards: cards, notes: [({ es: 'Precio medio por estado de los informes de costes de producción de USDA AMS. No es una media nacional.', en: 'State average from USDA AMS production cost reports. Not a national average.', fr: 'Prix moyen par État des rapports de coûts de production de l’USDA AMS. Ce n’est pas une moyenne nationale.', it: 'Prezzo medio per stato dai rapporti sui costi di produzione USDA AMS. Non è una media nazionale.' })[lang]], link: { href: env.href('insumos.html'), label: ({ es: 'Ver insumos', en: 'See inputs', fr: 'Voir les intrants', it: 'Vedi gli input' })[lang] } };
        }); };
      if (byState && obs.length) return stateList().then(function (r) { return r || rPrice({ kind: intent.kind, product: intent.product, regions: [], states: [], countries: [] }, lang, env, wantY12); });
      if (!obs.length) {
          var noneHere = function () {
          if (intent.regions.length) return obsFor(env, slug, null).then(function (all) {
            var Sh = root.DehesaShared;
            var where = all.map(function (o) { return (Sh && Sh.marketLabel && Sh.marketLabel(o, lang)) || REGN[o.region][lang]; }).filter(function (x, i, a) { return a.indexOf(x) === i; }).join(', ');
            return { kind: 'price', heading: pn, cards: [], notes: [(fmt(t.noneReg, { p: pn, r: intent.regions.map(function (r) { return REGN[r][lang]; }).join(', ') }) + (where ? ' ' + fmt(t.noneProd, { p: pn, r: where }) : '')).replace(/\.\./g, '.')], link: { href: env.href('producto.html?p=' + encodeURIComponent(slug)), label: t.open } };
          });
          return { kind: 'price', heading: pn, cards: [], notes: [t.none + ': ' + pn + '.'], link: intent.product.u ? { href: env.href(intent.product.u), label: t.open } : null };
        };
        if (byState) return stateList().then(function (r) { return r || noneHere(); });
        // otra ficha de la misma familia con dato en esa región («huevos en el Reino Unido» -> huevos_todos_uk, «lamb UK» -> corderos_ni)
        if (intent.regions.length === 1) {
          var rg = intent.regions[0], fw = toks(pname(intent.product, 'es'))[0];
          return J(env, 'prices/latest/' + rg + '.json').then(function (d) {
            var have = {}; (d && d.observations || []).forEach(function (o) { have[o.product] = 1; });
            var allT = function (p) { return /todos|all types|tous|tutti/i.test(p.names.es + ' ' + p.names.en) ? 0 : 1; };
            var fam = (env.products || []).filter(function (p) { return have[p.slug] && !p.fv && p.slug !== slug && fw && env.tokScore(fw, toks(p.names.es)[0] || '') >= 0.85; }).sort(function (a, b) { return allT(a) - allT(b) || a.names.es.length - b.names.es.length; })[0];
            return fam ? rPrice({ kind: intent.kind, product: fam, regions: [rg], states: [], countries: [] }, lang, env, wantY12) : noneHere();
          });
        }
        return noneHere();
      }

      return Promise.all([J(env, 'instrument-identity.json'), J(env, 'market-labels.json')]).then(function (d) { env.identityData = d[0]; env.marketData = d[1]; }).then(function () {
        var cards = obs.map(function (o) { return card(env, o, lang); });
        var done = Promise.resolve();
        if (wantY12) done = Promise.all(obs.map(function (o, i) { return J(env, 'prices/history/' + o.region + '/' + o.product + '.json').then(function (h) { var y = yoy(h, o); cards[i].y12 = y; cards[i].y12Known = y !== null; }); }));
        return done.then(function () {
          return { kind: wantY12 ? 'change' : 'price', heading: pn, cards: cards, notes: cards.length > 1 ? [t.notComp] : [], link: { href: env.href('producto.html?p=' + encodeURIComponent(slug)), label: t.open }, y12: !!wantY12 };
        });
      });
    });
  }
  function rLocal(intent, lang, env) {
    var t = tx(lang), st = intent.states[0], sn = STATE_NAME[st], slug = intent.product && intent.product.slug, com = slug && CASH[slug];
    var base = 'precios-locales.html?s=' + st + (com ? '&c=' + com : '');
    if (!intent.product) return Promise.resolve({ kind: 'local', heading: fmt(t.localNoProd, { s: sn }), cards: [], notes: [], link: { href: env.href('precios-locales.html?s=' + st), label: t.localLink } });
    var pn = pname(intent.product, lang);
    if (!com) return Promise.resolve({ kind: 'local', heading: t.localHead, cards: [], notes: [fmt(t.noLocal, { p: pn, s: sn })], link: { href: env.href('precios-locales.html?s=' + st), label: t.localLink } });
    return J(env, 'us-cash-bids/' + st + '/' + com + '.json').then(function (d) {
      if (!d || !d.series || !d.series.length) return { kind: 'local', heading: t.localHead, cards: [], notes: [fmt(t.noLocal, { p: pn, s: sn })], link: { href: env.href('precios-locales.html?s=' + st), label: t.localLink } };
      var latest = d.series.reduce(function (m, s) { return s.date && s.date > m ? s.date : m; }, '');
      var cur = d.series.filter(function (s) { return s.date === latest && typeof s.avg === 'number'; });
      // misma especificación: la más frecuente (clase, grado, comprador); no se mezclan especificaciones distintas
      var cnt = {}; cur.forEach(function (s) { var k = [s.commodityClass, s.grade, s.deliveryPoint, s.unit].join('|'); cnt[k] = (cnt[k] || 0) + 1; });
      var key = Object.keys(cnt).sort(function (a, b) { return cnt[b] - cnt[a]; })[0];
      var grp = cur.filter(function (s) { return [s.commodityClass, s.grade, s.deliveryPoint, s.unit].join('|') === key; });
      if (!grp.length) return { kind: 'local', heading: t.localHead, cards: [], notes: [fmt(t.noLocal, { p: pn, s: sn })], link: { href: env.href(base), label: t.localLink } };
      var avgs = grp.map(function (s) { return s.avg; }), lo = Math.min.apply(null, avgs), hi = Math.max.apply(null, avgs), s0 = grp[0];
      var spec = [s0.commodityClass, s0.grade, s0.deliveryPoint].filter(Boolean).join(' · ');
      return { kind: 'local', heading: sn + ' · ' + (CASH_NAME[com] ? CASH_NAME[com][lang] : com), cards: [{ sid: 'usda_ams_mars', localRange: true, lo: lo, hi: hi, n: grp.length, cur: s0.currency, unit: s0.unit, date: latest, dateTxt: dateTxt(latest, lang), spec: spec, loTxt: money(lo, s0.currency, lang), hiTxt: money(hi, s0.currency, lang), unitTxt: unitTxt(s0.unit, lang), source: SRC.usda_ams_mars, href: env.href(base) }],
        notes: [t.localNote], link: { href: env.href(base), label: t.localLink } };
    });
  }
  function rPremium(intent, lang, env) {
    var t = tx(lang), pn = pname(intent.product, lang);
    return J(env, 'premium-tracker.json').then(function (d) {
      var ids = PREM[intent.product.slug], cells = d && d.cells ? d.cells.filter(function (c) { return ids.indexOf(c.id) >= 0; }) : [];
      var link = { href: env.href('producto.html?p=' + encodeURIComponent(intent.product.slug)), label: t.open };
      if (!cells.length) return { kind: 'premium', heading: t.premHead, cards: [], notes: [fmt(t.premNone, { p: pn })], link: link };
      var cards = [], notes = [];
      cells.forEach(function (c) {
        if (c.premium === null) { notes.push(fmt(t.premNone, { p: pn + (c['class'] ? ' ' + c['class'] : '') })); return; }
        cards.push({ sid: 'usda_ams_mars', date: c.date, premium: true, name: pn + (c['class'] ? ' · ' + c['class'] : ''), orgTxt: money(c.organic.median, 'USD', lang) + '/' + unitTxt(c.unit === 'bu' ? 'bushel' : c.unit, lang), convTxt: money(c.conventional.median, 'USD', lang) + '/' + unitTxt(c.unit === 'bu' ? 'bushel' : c.unit, lang), diffTxt: (c.premium >= 0 ? '+' : '−') + money(Math.abs(c.premium), 'USD', lang), pctTxt: pct(c.premiumPct, lang), nOrg: c.organic.n, nConv: c.conventional.n, dateTxt: dateTxt(c.date, lang), source: SRC.usda_ams_mars, href: link.href });
      });
      notes.unshift(t.premNote);
      return { kind: 'premium', heading: t.premHead, cards: cards, notes: notes, link: link };
    });
  }
  function rCost(intent, lang, env) {
    var t = tx(lang), pn = pname(intent.product, lang);
    return J(env, 'ers-cost-reference.json').then(function (d) {
      var c = d && d.crops && d.crops[ERS[intent.product.slug]];
      if (!c) return null;
      return { kind: 'cost', heading: t.costHead, cards: [{ sid: 'usda_ers', cost: true, name: pn, year: c.year, totalTxt: '$' + nf(c.totalCostsListed, lang, 0), unitTxt: t.perAcre, imputedTxt: '$' + nf(c.imputed, lang, 0), yieldTxt: c.yieldBuPerAcre ? nf(c.yieldBuPerAcre, lang, 0) + ' bu/ac' : null, source: SRC.usda_ers, href: env.href('calculadora.html') }],
        notes: [t.costNote], link: { href: env.href('calculadora.html'), label: t.costLink } };
    });
  }
  function rCalendar(intent, lang, env) {
    var t = tx(lang), U = root.DIUsdaCal, link = { href: env.href('calendario.html'), label: t.calLink };
    var base = { kind: 'calendar', heading: t.calHead, cards: [], notes: [t.calText], link: link };
    if (!U) return Promise.resolve(base);
    return J(env, 'usda-calendar.json').then(function (doc) {
      if (!doc) return base;
      var td = env.today || U.today(), ids = intent.reports && intent.reports.length ? intent.reports : null, rel = [], notes = [];
      function line(r) { return ((U.NAMES[r.id] || {})[lang] || r.name) + ': ' + U.fmtDate(r.date, lang) + (r.time ? ' · ' + r.time + ' ET' : ''); }
      if (ids) ids.forEach(function (id) { var n = U.next(doc, id, td); if (n) { rel.push(n); notes.push(line(n)); } else notes.push(fmt(t.calNone, { r: (U.NAMES[id] || {})[lang] || id })); });
      else { rel = U.upcoming(doc, td, 14).slice(0, 8); rel.forEach(function (r) { notes.push(line(r)); }); if (!rel.length) return base; }
      notes.push(t.calSrc);
      var cs = [], seen = {}; rel.forEach(function (r) { var sid = r.agency === 'OCE' ? 'usda_oce_wasde' : 'usda_nass'; if (!seen[sid]) { seen[sid] = 1; cs.push({ sid: sid }); } });
      return { kind: 'calendar', heading: t.calHead, cards: [], notes: notes, releases: rel, cites: cs, link: link };
    });
  }
  var REGN2 = null;
  function partnerName(en, lang) { // nombre del país socio en el idioma de la pantalla (Intl.DisplayNames), o el original si no se reconoce
    try {
      if (!REGN2) { REGN2 = {}; var dn = new Intl.DisplayNames(['en'], { type: 'region' }), A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', i, j, c, x; for (i = 0; i < 26; i++) for (j = 0; j < 26; j++) { c = A.charAt(i) + A.charAt(j); try { x = dn.of(c); } catch (e) { x = null; } if (x && x !== c) REGN2[x.toLowerCase()] = c; } REGN2['united states of america'] = 'US'; REGN2['united states'] = 'US'; REGN2['united kingdom'] = 'GB'; REGN2['south korea'] = 'KR'; REGN2['korea, republic of'] = 'KR'; REGN2['czechia'] = 'CZ'; REGN2['turkey'] = 'TR'; REGN2['korea, south'] = 'KR'; REGN2['burma'] = 'MM'; REGN2['cote d\'ivoire'] = 'CI'; }
      var cc = REGN2[String(en).toLowerCase()]; if (!cc) return en; var r = new Intl.DisplayNames([lang], { type: 'region' }).of(cc); return r && r !== cc ? r : en;
    } catch (e) { return en; }
  }
  function moneyUnit(v, u, lang) {
    var m = /^(\S+) million(?: \(.*\))?$/.exec(u), d = v >= 100 ? 0 : 1; if (!m) return nf(v, lang, d) + ' ' + u;
    return { es: nf(v, lang, d) + ' millones de ' + m[1], en: m[1] + ' ' + nf(v, lang, d) + ' million', fr: nf(v, lang, d) + ' millions de ' + m[1], it: nf(v, lang, d) + ' milioni di ' + m[1] }[lang];
  }
  function rTrade(intent, lang, env) {
    var t = tx(lang), subj = intent.parties[0], partner = intent.parties[1] || null, row = COUNTRY_WORDS.filter(function (c) { return c[0] === subj; })[0];
    var sname = row ? row[1][lang] : { CA: { es: 'Canadá', en: 'Canada', fr: 'Canada', it: 'Canada' } }[subj][lang];
    var dirs = intent.tdir.exp && !intent.tdir.imp ? ['exp'] : intent.tdir.imp && !intent.tdir.exp ? ['imp'] : ['exp', 'imp'];
    return Promise.all([env.provider.json('catalog/' + subj + '.json'), env.provider.json('license-registry.json').catch(function () { return null; })]).then(function (r) {
      var S = (r[0].series || []).filter(function (x) { return x.group === 'partners' && x.latest != null; }), reg = r[1] && r[1].sources || {}, cards = [];
      var nameOf = function (x) { var m = /^(Exports to|Imports from) (.+?):/.exec(x.label); return m ? m[2] : null; };
      dirs.forEach(function (d) {
        var pre = d === 'exp' ? 'Exports to ' : 'Imports from ', L = S.filter(function (x) { return x.label.indexOf(pre) === 0 && nameOf(x) !== 'European Union'; }), an = L.filter(function (x) { return x.freq === 'annual'; }); if (an.length) L = an;
        var pick = null;
        if (partner) { var ens = PARTY_EN[partner] || []; pick = L.filter(function (x) { return ens.indexOf(nameOf(x)) >= 0; }).sort(function (a, b) { return b.latestPeriod < a.latestPeriod ? -1 : 1; })[0]; }
        else pick = L.sort(function (a, b) { return b.latest - a.latest; })[0];
        if (!pick) return;
        var nm = partnerName(nameOf(pick), lang), sr = reg[pick.sourceId];
        cards.push({ sid: pick.sourceId, trade: true, label: partner ? (d === 'exp' ? t.tExp : t.tImp) + ' ' + nm : (d === 'exp' ? t.tTopExp : t.tTopImp) + ': ' + nm, id: pick.id, value: pick.latest, valueTxt: moneyUnit(pick.latest, pick.unit, lang), unit: pick.unit, date: pick.latestPeriod, dateTxt: pick.latestPeriod, src: sr ? sr.name : '', cc: subj, region: subj, href: env.href('paises.html?c=' + subj + '&g=partners&s=' + encodeURIComponent(pick.id)) });
      });
      if (!cards.length) return null;
      return { kind: 'trade', heading: sname + ' · ' + t.tradeHead, cards: cards, notes: [t.tNote], link: { href: env.href('paises.html?c=' + subj + '&g=partners'), label: fmt(t.tOpen, { c: sname }) } };
    });
  }
  // «Precio del trigo en Francia»: con producto + país se busca la cotización del propio país en su catálogo (auditoría 8-oct-2026).
  // Solo precios en moneda (nunca índices 2020=100); si no hay ninguna, se dice claramente y se ofrece el perfil, sin sustituir otro mercado en silencio.
  var CPRICE = { trigo: /\bwheat\b|\bbl[ée]s?\b|\btrigo\b|pszenic|\bspelt\b/i, maiz: /\bmaize\b|\bcorn\b|\bma[iï]s\b|\bma[ií]z\b|kukurydz/i, cebada: /\bbarley\b|\borge\b|\bcebada\b|j[eę]czmie/i,
    avena: /\boats?\b|\bavoine\b|\bavena\b|\bowies/i, centeno: /\brye\b|\bseigle\b|\bcenteno\b|[zż]yto/i, colza: /rapeseed|canola|\brape\b|\bcolza\b|rzepak/i, soja: /\bsoy|\bsoja\b/i, girasol: /sunflower|tournesol|girasol/i,
    leche: /\bmilk\b|\blait\b|\bleche\b|\blatte\b|\bmleko\b/i, vacuno: /\bcattle\b|\bcows?\b|\bbeef\b|\bbulls?\b|\bsteers?\b|\bheifers?\b|\bbovin|\bvacuno\b|\bvaches?\b|\bveal\b|\bcalf\b|\bcalves\b|\bb(o|œ)euf/i,
    cerdo: /\bpigs?\b|\bpork\b|\bhogs?\b|\bporcs?\b|\bcerdo\b|\bporcino\b|\bswine\b|wieprz|\bpiglets?\b/i, cordero: /\blambs?\b|\bagneaux?\b|\bcordero\b|\bagnell/i, pollo: /chicken|broiler|poulet|\bpollo\b|kurcz/i,
    huevos: /\beggs?\b|\b(o|œ)eufs?\b|\bhuevos?\b|\buova\b|\bjaj/i, arroz: /\brice\b|\briz\b|\barroz\b|\briso\b|\bpaddy\b/i, urea: /\burea\b|\bur[ée]e\b/i, oliva: /olive oil|huile d.olive|aceite de oliva|olio d.oliva/i,
    patata: /potato|pommes? de terre|\bpatatas?\b|ziemniak/i, mantequilla: /\bbutter\b|\bbeurre\b|mantequilla|\bburro\b|mas[lł]o/i, queso: /cheese|fromage|\bqueso\b|formaggio|cheddar|emmental|gouda|\bgauda\b/i };
  CPRICE.tierra = /agricultural land (price|rent)|\bland (sales|rents?)\b|farmland (sale )?price|mean rent|ag land.*value|precio de la tierra|prix des terres/i;
  var CPRICE_GRP = { tierra: { inputs: 0, prices: 1, income: 2 } };   // el precio de la tierra está entre los insumos (Eurostat apri_lprc)
  var GRAINNOT = /flour|harina|farine|farina|\bbran\b|semolina|semoule|straw|paille|paja|silage|ensilage|green maize|fourrage|malt\b|meal\b|tourteau|\bcake\b|\boil\b|huile|aceite|olio/i;
  var CPRICE_NOT = { queso: /head ?cheese/i, vacuno: /milk|\blait|leche|latte|mleko|hides?|leather|compound feed|feedingstuff|\bfeed,|pienso|aliment/i, pollo: /\beggs?\b|(o|œ)eufs?|huevos|uova|compound feed|feedingstuff|\bfeed,|pienso|aliment/i, cerdo: /lard\b|manteca|compound feed|feedingstuff|\bfeed,|pienso|aliment/i,
    trigo: GRAINNOT, maiz: GRAINNOT, cebada: GRAINNOT, avena: GRAINNOT, centeno: GRAINNOT, arroz: /\bbran\b|flour|harina/i, colza: /\boil\b|huile|aceite|olio|meal\b|tourteau|\bcake\b|harina/i, soja: /\boil\b|huile|aceite|olio|meal\b|tourteau|\bcake\b|harina|farina/i, leche: /powder|poudre|polvo|lactos|whey|butter|beurre|replacer|cheese|fromage/i, oliva: /olives? for/i };
  // menos preferidas dentro de la familia (se muestran si no hay otra): trigo duro, leche de cabra u oveja, ecológico
  var CPRICE_LOW = { trigo: /durum|\bdur\b/i, leche: /goat|ewe|sheep|ch[eè]vre|brebis|cabra|oveja/i, vacuno: /calves|calf\b|breeding/i, cerdo: /piglets?|breeding|weaners?/i, tierra: /rent|irrigable|area in|number of/i, girasol: /\boil\b|huile|aceite|olio/i };
  var CMONEY = /€|\beur\b|eur\/|usd|\$|£|gbp|chf|sek|dkk|pln|huf|czk|ron|bgn|nok|clp|uyu|ars|\bct\b|ct\/|cent|pence|\bp\/kg|kr\//i;
  // producto del índice -> familia del país (soja_grano es la soja, vaca el vacuno…)
  var CFAM = { soja_grano: 'soja', vaca: 'vacuno', aceite_girasol: 'girasol', queso_bloque_ca: 'queso', cheddar: 'queso', mantequilla_ca: 'mantequilla', huevos_docena_ca: 'huevos', leche_1l_ca: 'leche', leche_4l_ca: 'leche' };
  // familias que no tienen ficha de precio propia: se reconocen solo cuando la pregunta nombra un país
  var CFAM_ROWS = [
    ['patata', { es: 'Patata', en: 'Potatoes', fr: 'Pommes de terre', it: 'Patate' }, ['pommes de terre', 'pomme de terre', 'patatas', 'patata', 'potatoes', 'potato', 'patate', 'papas', 'papa']],
    ['girasol', { es: 'Girasol', en: 'Sunflower', fr: 'Tournesol', it: 'Girasole' }, ['pipas de girasol', 'semillas de girasol', 'sunflower seeds', 'sunflower seed', 'girasol', 'sunflower', 'tournesol', 'girasole']],
    ['tierra', { es: 'Tierra agrícola', en: 'Farmland', fr: 'Terres agricoles', it: 'Terreni agricoli' }, ['tierra agricola', 'tierras agricolas', 'tierra de cultivo', 'tierras', 'tierra', 'terrenos', 'terreno', 'farmland', 'agricultural land', 'land', 'terres agricoles', 'terre agricole', 'terres', 'terre', 'terreni agricoli', 'terreni', 'terra', 'fincas', 'hectarea']],
    ['queso', { es: 'Queso', en: 'Cheese', fr: 'Fromage', it: 'Formaggio' }, ['quesos', 'queso', 'cheeses', 'cheese', 'fromages', 'fromage', 'formaggi', 'formaggio']]
  ];
  // palabras genéricas que la gente usa para un producto y que el índice reparte entre varias fichas
  var ALIAS = { beef: 'vaca', boeuf: 'vaca', manzo: 'vaca', bovino: 'vaca', bovini: 'vaca', bovins: 'vaca', vacuno: 'vaca', pork: 'cerdo', porc: 'cerdo', maiale: 'cerdo', suino: 'cerdo', suini: 'cerdo', maiali: 'cerdo', porcino: 'cerdo', porcini: 'cerdo', cerdos: 'cerdo', hog: 'cerdo', hogs: 'cerdo', pig: 'cerdo', pigs: 'cerdo', porcs: 'cerdo', terneros: 'vaca', ternero: 'vaca', terneras: 'vaca', calves: 'vaca', calf: 'vaca', veaux: 'vaca', veau: 'vaca', vitelli: 'vaca', vitello: 'vaca', lambs: 'cordero', agneaux: 'cordero', agnelli: 'cordero', corderos: 'cordero', soybean: 'soja_grano', soybeans: 'soja_grano', soy: 'soja_grano' };
  var PGRP = { quotes: 0, prices_lv: 1, milk: 1, prices: 2, prices_fv: 2, prices_paid: 3 };
  var CTX2 = {
    es: { chart: 'Ver gráfico e histórico de {p} en {c}', found: 'Precios de {p} en {c}', none: 'No hay un precio verificado de {p} en {c} en nuestros datos. El perfil del país tiene producción, comercio y otros indicadores; los precios de otros mercados no equivalen al de {c}.', open: 'Abrir el perfil de {c}', note: 'Último dato publicado de cada serie, en su unidad original.' },
    en: { chart: 'See the {p} chart and history for {c}', found: '{p} prices in {c}', none: 'There is no verified {p} price for {c} in our data. The country profile has production, trade and other indicators; prices from other markets are not equivalent to {c}.', open: 'Open the {c} profile', note: 'Latest published figure of each series, in its original unit.' },
    fr: { chart: 'Voir le graphique et l’historique : {p} en {c}', found: 'Prix : {p} en {c}', none: 'Aucun prix vérifié pour {p} en {c} dans nos données. Le profil du pays présente production, commerce et autres indicateurs ; les prix d’autres marchés n’équivalent pas à celui de {c}.', open: 'Ouvrir le profil : {c}', note: 'Dernière donnée publiée de chaque série, dans son unité d’origine.' },
    it: { chart: 'Vedi grafico e storico: {p} in {c}', found: 'Prezzi: {p} in {c}', none: 'Non c’è un prezzo verificato di {p} per {c} nei nostri dati. Il profilo del paese ha produzione, commercio e altri indicatori; i prezzi di altri mercati non equivalgono a quello di {c}.', open: 'Apri il profilo: {c}', note: 'Ultimo dato pubblicato di ogni serie, nella sua unità originale.' } };
  /* nombre de la serie en el idioma de la página si el traductor de etiquetas está cargado (si falta una pieza se deja el original) */
  function tlab(l, lang) { var T = root.DILabelTl; return T && T.ready && T.ready(lang) ? T.tl(l, lang) : l; }
  /* trigo duro (durum): «duro» en las fichas de EE. UU. es «hard» (HRW, trigo rojo duro de invierno), no el trigo duro de la pasta. Se contestan solo series de durum. */
  var DURN = { es: 'trigo duro', en: 'durum wheat', fr: 'blé dur', it: 'grano duro' };
  var DURUM_RE = /(^| )(trigo duro|trigo cristalino|trigos duros|durum|durum wheat|ble dur|bles durs|grano duro|frumento duro|semola di grano duro)( |$)/, DURUM_NOT = /(^| )(rojo|rojos|red|rouge|rosso|invierno|winter|hiver|inverno|primavera|spring|printemps|hrw|hrs|hard|dur rojo)( |$)/;
  var DUR_CC = ['IT', 'ES', 'FR', 'US'];
  function rDurum(intent, lang, env) {
    var tri = (env.products || []).filter(function (p) { return p.slug === 'trigo'; })[0] || intent.product;
    if (!tri) return Promise.resolve(null);
    return Promise.all(DUR_CC.map(function (cc) { return rCountry({ kind: 'country', countries: [cc], product: tri, durum: true }, lang, env).catch(function () { return null; }); })).then(function (rs) {
      var cards = [], notes = null;
      rs.forEach(function (r) { if (r && r.cards && r.cards.length) { cards.push(r.cards[0]); notes = notes || r.notes; } });
      if (!cards.length) return null;
      var H = { es: 'Precios del trigo duro por país', en: 'Durum wheat prices by country', fr: 'Prix du blé dur par pays', it: 'Prezzi del grano duro per paese' };
      return { kind: 'country', heading: H[lang] || H.es, cards: cards, notes: notes, link: { href: cards[0].href, label: { es: 'Ver el gráfico y el historial del trigo duro', en: 'See the durum wheat chart and history', fr: 'Voir le graphique et l’historique du blé dur', it: 'Vedi grafico e storico del grano duro' }[lang] } };
    });
  }
  function rCountry(intent, lang, env) {
    var t = tx(lang), cc = intent.countries[0], row = COUNTRY_WORDS.filter(function (c) { return c[0] === cc; })[0], name = row ? row[1][lang] : (REGN[{ US: 'us', UK: 'uk', CA: 'ca' }[cc]] || {})[lang] || cc;
    var base = { kind: 'country', heading: t.countryHead + ' · ' + name, cards: [], notes: [fmt(t.countryText, { c: name })], link: { href: env.href('paises.html?c=' + cc), label: t.countryLink } };
    var DN = intent.durum ? DURN[lang] : null;
    var slug = intent.product && intent.product.slug, fam = slug && (CFAM[slug] || (CPRICE[slug] ? slug : CPRICE[slug.split('_')[0]] ? slug.split('_')[0] : slug)), re = fam && CPRICE[fam], not = fam && CPRICE_NOT[fam], low = fam && CPRICE_LOW[fam];
    if (DN) { re = /durum|\bdur\b|\bdure?\b/i; low = null; }   // trigo duro: solo series de trigo duro (no el blando, ni «hard red winter»)
    if (!re) return Promise.resolve(base);
    if (fam !== slug && !CFAM[slug]) { var fp = (env.products || []).filter(function (p) { return p.slug === fam; })[0]; if (fp) intent = { kind: intent.kind, countries: intent.countries, product: fp }; }   // «feed barley» -> nombre de la familia (cebada), no de la ficha de Alberta
    var k2 = CTX2[lang] || CTX2.es, pn = (DN || pname(intent.product, lang)).toLowerCase();
    return Promise.all([J(env, 'catalog/' + cc + '.json'), J(env, 'license-registry.json')]).then(function (rr) {
      var cat = rr[0], reg = (rr[1] && rr[1].sources) || {};
      var G = CPRICE_GRP[fam] || PGRP;
      var S = ((cat && cat.series) || []).filter(function (x) { return G[x.group] != null && x.latest != null && re.test(x.label || '') && !(not && not.test(x.label || '')) && CMONEY.test(x.unit || '') && !/2020=100|index|= ?100/i.test((x.unit || '') + ' ' + (x.label || '')) && x.fs !== 'HISTORICAL' && x.fs !== 'DISCONTINUED'; });
      var org = function (x) { return (/organic|biolog|ecol/i.test(x.label) ? 1 : 0) + (low && low.test(x.label) ? 2 : 0) + (/retail|minorista|al por menor|\bdetail\b|dettaglio|consumer prices?|prix [àa] la consommation|precio al consumo/i.test(x.label) ? 0.5 : 0); };   /* el precio de venta al público va detrás del de mercado, FOB o productor cuando hay ambos */
      S.sort(function (a, b) { return (org(a) - org(b)) || (G[a.group] - G[b.group]) || (String(b.latestPeriod) > String(a.latestPeriod) ? 1 : String(b.latestPeriod) < String(a.latestPeriod) ? -1 : 0); });
      var Sh = root.DehesaShared, fd = function (p) { return Sh && Sh.fmtDate ? Sh.fmtDate(p, lang) : p; };
      var cards = S.slice(0, 3).map(function (x) {
        return { sid: x.sourceId, trade: true, label: tlab(x.label, lang), id: x.id, value: x.latest, valueTxt: nf(x.latest, lang, Math.abs(x.latest) >= 100 ? 1 : 2) + ' ' + x.unit, unit: x.unit, date: x.latestPeriod, dateTxt: fd(x.latestPeriod), src: (reg[x.sourceId] && reg[x.sourceId].name) || '', cc: cc, region: cc,
          href: env.href('paises.html?c=' + cc + '&g=' + encodeURIComponent(x.group) + '&s=' + encodeURIComponent(x.id)) + '#ps-explorer' };   /* abre directamente el gráfico de esa serie, no la cabecera del perfil */
      });
      if (!cards.length) return { kind: 'country', heading: fmt(k2.found, { p: DN || pname(intent.product, lang), c: name }), cards: [], notes: [fmt(k2.none, { p: pn, c: name })], link: { href: env.href('paises.html?c=' + cc), label: fmt(k2.open, { c: name }) } };
      return { kind: 'country', heading: fmt(k2.found, { p: DN ? DN : lang === 'en' ? pname(intent.product, lang) : pn, c: name }), cards: cards, notes: [k2.note], link: { href: cards[0].href, label: fmt(k2.chart, { p: pn, c: name }) } };
    }, function () { return base; });
  }

  /* ---------- resolutores nuevos: oferta y demanda (USDA PSD), Alemania (Destatis), mayores variaciones, comparar productos ---------- */
  function kv(o) { o.kv = true; return o; }
  function scopeName(sc, lang) { if (REGN[sc]) return REGN[sc][lang]; var r = XC.filter(function (c) { return c[0] === sc; })[0]; return r ? r[1][lang] : sc; }
  var PSDU = { '1000 MT': ['mil t', 'thousand t', 'milliers de t', 'mila t'], '1000 MT CWE': ['mil t (peso canal)', 'thousand t (carcass weight)', 'milliers de t (poids carcasse)', 'mila t (peso carcassa)'] };   // «1000 MT» del USDA son miles de toneladas: la misma cifra, escrita en cada idioma
  function psdUnit(u, lang) { return PSDU[u] ? PSDU[u][{ es: 0, en: 1, fr: 2, it: 3 }[lang] || 0] : u; }
  function rSupply(intent, lang, env) {
    var t = tx(lang), u = t2(lang), slug = PSD[intent.product.slug], pn = pname(intent.product, lang);
    var link = { href: env.href('oferta-demanda.html?c=' + slug), label: fmt(u.supOpen, { p: pn }) };
    return J(env, 'supply-demand.json').then(function (d) {
      var com = d && (d.commodities || []).filter(function (c) { return c.id === slug; })[0];
      if (!com) return null;
      var y = com.latestMarketYear, scopes = intent.scopes.length ? intent.scopes.slice(0, 3) : ['world'];
      var attrs = intent.attrs.length ? intent.attrs : ['production', 'consumption', 'endingStocks', 'exports', 'imports'];
      var cards = [], notes = [], rawAll = [];
      scopes.forEach(function (sc) {
        var nm = sc === 'world' ? u.world : scopeName(sc, lang), rec, prev;
        if (sc === 'world') { rec = com.world && com.world[y]; prev = com.world && com.world[y - 1]; }
        else { var c = com.countries && com.countries[PSD_KEY[sc]]; rec = c && c.years && c.years[y]; prev = c && c.years && c.years[y - 1]; }
        if (!rec) { notes.push(fmt(u.supNone, { a: attrs.map(function (a) { return u.attrs[a].toLowerCase(); }).join(', '), p: pn, c: nm })); return; }
        var lines = [], raw = [];
        attrs.forEach(function (a) {
          if (typeof rec[a] !== 'number') { notes.push(fmt(u.supNone, { a: u.attrs[a].toLowerCase(), p: pn, c: nm })); return; }
          raw.push({ k: a, v: rec[a], prev: prev && typeof prev[a] === 'number' ? prev[a] : null });
          lines.push(u.attrs[a] + ': ' + nf(rec[a], lang, 0) + ' ' + psdUnit(com.unit, lang) + (prev && typeof prev[a] === 'number' ? ' (' + u.prev + ': ' + nf(prev[a], lang, 0) + ')' : ''));
        });
        if (!raw.length) return;
        var first = raw[0];
        cards.push(kv({ sid: 'usda_fas_psd', title: pn + ' · ' + nm + ' · ' + fmt(u.camp, { y: y, y2: y + 1 }), big: lines.length === 1 ? nf(first.v, lang, 0) : null, bigUnit: psdUnit(com.unit, lang), lines: lines.length === 1 ? (prev && first.prev !== null ? [u.prev + ': ' + nf(first.prev, lang, 0) + ' ' + psdUnit(com.unit, lang)] : []) : lines, period: String(com.publishedMonth || ''), dateTxt: dateTxt(com.publishedMonth, lang), source: 'USDA FAS · PSD Online', href: link.href, raw: raw, scope: sc, marketYear: y, com: slug }));
      });
      if (!cards.length) { if (!notes.length) return null; return { kind: 'supply', heading: pn, cards: [], notes: notes, link: link }; }
      notes.unshift(u.supNote);
      return { kind: 'supply', heading: u.attrs[attrs[0]] && attrs.length === 1 ? u.attrs[attrs[0]] + ' · ' + pn : pn, cards: cards, notes: notes, link: link };
    });
  }
  function ptGet(a, y) { for (var i = 0; i < (a || []).length; i++) if (a[i][0] === y) return a[i][1]; return null; }
  function ptLast(a) { return a && a.length ? a[a.length - 1] : null; }
  function yrsOk(A, crop, vn) { // años con al menos 6 estados publicados (igual que la pestaña de producción)
    var nat = (A.production.nat[crop] || {})[vn] || [], L = A.production.land[crop] || {}, res = [];
    nat.forEach(function (p) { if (p[0] >= 2010) { var c = 0, k; for (k in L) if (ptGet(L[k][vn], p[0]) != null) c++; if (c >= 6) res.push(p[0]); } });
    return res;
  }
  function rDEProd(intent, lang, env) {
    var t = tx(lang), u = t2(lang), crop = intent.crop, cn = pickN(CROPN, crop, lang), lk = intent.lands[0], link = { href: env.href('paises.html?c=DE'), label: u.deOpen };
    return J(env, 'germany-agri.json').then(function (A) {
      if (!A || !A.production || !A.production.nat[crop]) return null;
      var ys = yrsOk(A, crop, 'prod'); if (!ys.length) return null;
      var y = ys[ys.length - 1], now = (env.today ? +String(env.today).slice(0, 4) : new Date().getFullYear()), prov = y >= now;
      var yl = String(y) + (prov ? ' (' + u.deProv + ')' : '');
      var L = A.production.land[crop] || {}, N = A.production.nat[crop], cards = [], notes = prov ? [u.deProdNote] : [];
      function lines(src) { var o = [], raw = []; [['yield', u.deYield, 'dt/ha', 1], ['area', u.deArea, 'ha', 0]].forEach(function (x) { var v = ptGet(src[x[0]], y); if (v != null) { o.push(x[1] + ': ' + nf(v, lang, x[3]) + ' ' + x[2]); raw.push({ k: x[0], v: v }); } }); return { o: o, raw: raw }; }
      function card(title, src, scope) {
        var p = ptGet(src.prod, y); if (p == null) return null; var l = lines(src);
        return kv({ sid: 'destatis', title: title, big: nf(p, lang, 0), bigUnit: 't', lines: l.o, period: String(y), dateTxt: yl, source: 'Destatis (GENESIS-Online)', href: link.href, raw: [{ k: 'prod', v: p }].concat(l.raw), scope: scope, year: y, crop: crop });
      }
      if (lk) {
        var c = L[lk] ? card(cn + ' · ' + pickN(LNAME, lk, lang), L[lk], lk) : null;
        if (c) cards.push(c); else notes.unshift(fmt(u.deNoProd, { c: cn.toLowerCase(), l: pickN(LNAME, lk, lang) }));
        var cn2 = card(cn + ' · ' + u.de, N, 'DE'); if (cn2 && c) cards.push(cn2);
      } else {
        var cn3 = card(cn + ' · ' + u.de, N, 'DE'); if (cn3) cards.push(cn3);
        var rows = []; Object.keys(L).forEach(function (k) { var v = ptGet(L[k].prod, y); if (v != null) rows.push({ k: k, v: v }); }); rows.sort(function (a, b) { return b.v - a.v; });
        if (rows.length >= 3) cards.push(kv({ sid: 'destatis', title: u.deTop + ' · ' + cn, big: null, bigUnit: 't', lines: rows.slice(0, 3).map(function (r, i) { return (i + 1) + '. ' + pickN(LNAME, r.k, lang) + ': ' + nf(r.v, lang, 0) + ' t'; }), period: String(y), dateTxt: yl, source: 'Destatis (GENESIS-Online)', href: link.href, raw: rows.slice(0, 3).map(function (r) { return { k: 'top:' + r.k, v: r.v }; }), scope: 'top', year: y, crop: crop }));
      }
      if (!cards.length) return { kind: 'de_prod', heading: cn + ' · ' + u.de, cards: [], notes: notes, link: link };
      return { kind: 'de_prod', heading: cn + ' · ' + (lk ? pickN(LNAME, lk, lang) : u.de), cards: cards, notes: notes, link: link };
    });
  }
  function rDELand(intent, lang, env) {
    var t = tx(lang), u = t2(lang), lk = intent.lands[0], K = intent.de.acker ? 'acker' : intent.de.gruen ? 'gruen' : 'lf', link = { href: env.href('paises.html?c=DE'), label: u.deOpen };
    var wantP = intent.de.land || !intent.de.rent, wantR = intent.de.rent || !intent.de.land, nm = lk ? pickN(LNAME, lk, lang) : u.de;
    return J(env, 'germany-agri.json').then(function (A) {
      if (!A || !A.landPrice || !A.rent) return null;
      var cards = [], notes = [u.deLandNote], kn = u.deKinds[K];
      if (wantP) {
        var P = lk ? (A.landPrice.land[lk] && A.landPrice.land[lk][K]) : A.landPrice.nat[K], pl = P && ptLast(P.p);
        if (pl) {
          var n = P.n ? ptGet(P.n, pl[0]) : null, p21 = ptGet(P.p, 2021), lines = [kn];
          if (n != null) lines.push(nf(n, lang, 0) + ' ' + u.deSales); if (p21 != null && pl[0] !== 2021) lines.push(u.deIn + ' 2021: ' + nf(p21, lang, 0) + ' €/ha');
          cards.push(kv({ sid: 'destatis', title: u.dePrice + ' · ' + nm, big: nf(pl[1], lang, 0), bigUnit: '€/ha', lines: lines, period: String(pl[0]), dateTxt: String(pl[0]), source: 'Destatis (GENESIS-Online)', href: link.href, raw: [{ k: 'price', v: pl[1], y: pl[0] }, { k: 'sales', v: n }], scope: lk || 'DE', kindK: K }));
        } else notes.unshift(fmt(u.deNoPrice, { l: nm }));
      }
      if (wantR) {
        var R = lk ? (A.rent.land[lk] && A.rent.land[lk][K]) : A.rent.nat[K], rl = R && ptLast(R);
        if (rl) cards.push(kv({ sid: 'destatis', title: u.deRent + ' · ' + nm, big: nf(rl[1], lang, 0), bigUnit: '€/ha', lines: [kn, u.deIn + ' 2010: ' + (ptGet(R, 2010) != null ? nf(ptGet(R, 2010), lang, 0) + ' €/ha' : '—')].slice(0, ptGet(R, 2010) != null && rl[0] !== 2010 ? 2 : 1), period: String(rl[0]), dateTxt: String(rl[0]), source: 'Destatis (GENESIS-Online)', href: link.href, raw: [{ k: 'rent', v: rl[1], y: rl[0] }], scope: lk || 'DE', kindK: K }));
        else notes.unshift(fmt(u.deNoRent, { l: nm }));
      }
      return { kind: 'de_land', heading: fmt(u.deLandHead, { l: nm }), cards: cards, notes: notes, link: link };
    });
  }
  function rMovers(intent, lang, env) {
    var t = tx(lang), u = t2(lang), rs = intent.regions.length ? intent.regions : ['eu', 'us', 'ca', 'uk'], names = {};
    (env.products || []).forEach(function (p) { names[p.slug] = p; });
    return Promise.all(rs.map(function (r) { return J(env, 'prices/latest/' + r + '.json'); })).then(function (docs) {
      var all = []; docs.forEach(function (d) { (d && d.observations || []).forEach(function (o) { if (typeof o.changePct === 'number' && isFinite(o.changePct) && Math.abs(o.changePct) > 0.0001 && names[o.product]) all.push(o); }); });
      if (!all.length) return { kind: 'movers', heading: u.movUp, cards: [], notes: [u.movNone], link: { href: env.href('precios.html'), label: u.movOpen } };
      var sides = intent.dir === 'up' ? ['up'] : intent.dir === 'down' ? ['down'] : ['up', 'down'], cards = [], per = sides.length === 1 ? 5 : 3;
      sides.forEach(function (s) {
        var L = all.filter(function (o) { return s === 'up' ? o.changePct > 0 : o.changePct < 0; }).sort(function (a, b) { return s === 'up' ? b.changePct - a.changePct : a.changePct - b.changePct; }).slice(0, per);
        L.forEach(function (o) { var pn = pname(names[o.product], lang); cards.push(kv({ sid: o.sourceId, title: (s === 'up' ? '▲ ' : '▼ ') + pn + ' · ' + (REGN[o.region] ? REGN[o.region][lang] : o.region), big: pct(o.changePct, lang), bigUnit: t.since, lines: [unitCurrency(o, lang)], period: o.observationDate, date: o.observationDate, dateTxt: dateTxt(o.observationDate, lang), source: SRC[o.sourceId] || o.sourceId, href: env.href('producto.html?p=' + encodeURIComponent(o.product)), raw: [{ k: 'changePct', v: o.changePct, id: o.id, region: o.region }], side: s, pub: o.publicationDate })); });
      });
      return { kind: 'movers', heading: sides.length === 1 ? (sides[0] === 'up' ? u.movUp : u.movDn) : u.movUp + ' / ' + u.movDn, cards: cards, notes: [u.movNote], link: { href: env.href('precios.html'), label: u.movOpen } };
    });
  }
  function rCompare(intent, lang, env) {
    var t = tx(lang), u = t2(lang), A = intent.pair[0], B = intent.pair[1], pa = pname(A, lang), pb = pname(B, lang), wantY = intent.wantChange;
    return Promise.all([obsFor(env, A.slug, intent.regions), obsFor(env, B.slug, intent.regions)]).then(function (r) {
      var oa = r[0], ob = r[1];
      if (!oa.length || !ob.length) return { kind: 'compare', heading: pa + ' · ' + pb, cards: [], notes: [t.none + ': ' + (!oa.length ? pa : pb) + '.'], link: null };
      var common = {}; oa.forEach(function (o) { ob.forEach(function (q) { if (q.region === o.region) common[o.region] = 1; }); });
      var keep = Object.keys(common).length ? function (o) { return common[o.region]; } : function () { return true; };
      var obs = oa.filter(keep).concat(ob.filter(keep));
      obs.sort(function (a, b) { return a.region === b.region ? (a.product === A.slug ? -1 : 1) : (a.region < b.region ? -1 : 1); });
      return Promise.all([J(env, 'instrument-identity.json'), J(env, 'market-labels.json')]).then(function (d) { env.identityData = d[0]; env.marketData = d[1]; }).then(function () {
        var cards = obs.map(function (o) { var c = card(env, o, lang); c.regionName = pname(o.product === A.slug ? A : B, lang) + ' · ' + c.regionName; return c; });
        var done = wantY ? Promise.all(obs.map(function (o, i) { return J(env, 'prices/history/' + o.region + '/' + o.product + '.json').then(function (h) { var y = yoy(h, o); cards[i].y12 = y; cards[i].y12Known = y !== null; }); })) : Promise.resolve();
        return done.then(function () { return { kind: 'compare', heading: pa + ' · ' + pb, cards: cards, notes: [u.cmpNote], link: { href: env.href('producto.html?p=' + encodeURIComponent(A.slug)), label: t.open + ': ' + pa }, y12: wantY }; });
      });
    });
  }

  // Productos del índice del buscador: fichas de precios (precios.html?…product=tab:slug) y de fruta y hortaliza (producto.html?p=slug, fv)
  function productsFrom(entries) {
    return (entries || []).filter(function (e) { return e.t === 'product'; }).map(function (e) {
      var m = /product=([^&]+)/.exec(e.u); if (m) return { slug: decodeURIComponent(m[1]).split(':')[1], names: e.n, kw: e.k + (e.a ? ' ' + e.a : ''), u: e.u };
      var f = /^producto\.html\?p=([^&#]+)/.exec(e.u); return f ? { slug: decodeURIComponent(f[1]), names: e.n, kw: e.k + (e.a ? ' ' + e.a : ''), u: e.u, fv: true, sub: e.s } : null;
    }).filter(function (p) { return p && p.slug; });
  }
  // Fruta y hortaliza: el precio semanal por país está en su ficha; no hay una cifra única que dar aquí
  var FVT = { es: 'Precio semanal por país, lo que cobra el agricultor y dónde se cultiva.', en: 'Weekly price by country, what farmers get and where it is grown.', fr: 'Prix hebdomadaire par pays, prix agricole et lieux de culture.', it: 'Prezzo settimanale per paese, prezzo agricolo e dove si coltiva.' };
  var FVL = { es: 'Abrir la ficha de {p}', en: 'Open the {p} page', fr: 'Ouvrir la fiche : {p}', it: 'Apri la scheda: {p}' };
  var FVX = {
    prev: { es: 'frente al dato anterior', en: 'versus the previous data point', fr: 'par rapport à la donnée précédente', it: 'rispetto al dato precedente' },
    ago: { es: 'hace un año', en: 'a year ago', fr: 'il y a un an', it: 'un anno fa' },
    none: { es: 'No tenemos precio publicado de {p} en {c} con fecha reciente.', en: 'We have no recently dated published price for {p} in {c}.', fr: 'Nous n’avons pas de prix publié récent pour {p} en {c}.', it: 'Non abbiamo un prezzo pubblicato recente per {p} in {c}.' },
    stg: { pack: { es: 'salida de almacén', en: 'packing-house price', fr: 'sortie de station', it: 'uscita magazzino' }, farm: { es: 'en finca', en: 'farm-gate', fr: 'à la ferme', it: 'in azienda' }, retail: { es: 'compra del minorista', en: 'retailer buying price', fr: 'achat du détaillant', it: 'acquisto del dettagliante' } },
    perc: { es: 'precio percibido por el agricultor (mensual)', en: 'price received by farmers (monthly)', fr: 'prix perçu par l’agriculteur (mensuel)', it: 'prezzo percepito dall’agricoltore (mensile)' },
    ann: { es: 'precio anual al productor', en: 'annual producer price', fr: 'prix annuel au producteur', it: 'prezzo annuale al produttore' },
    uk: { es: 'precio mayorista (semanal)', en: 'wholesale price (weekly)', fr: 'prix de gros (hebdomadaire)', it: 'prezzo all’ingrosso (settimanale)' },
    src: { eu: { es: 'Comisión Europea · Agri-food Data Portal', en: 'European Commission · Agri-food Data Portal', fr: 'Commission européenne · Agri-food Data Portal', it: 'Commissione europea · Agri-food Data Portal' }, mapa: 'MAPA', defra: 'Defra', usda_nass: 'USDA NASS', eurostat: 'Eurostat', ksh_hu: 'KSH' }
  };
  function cname(cc, lang) { try { var c = cc === 'EL' ? 'GR' : cc === 'UK' ? 'GB' : cc, r = new Intl.DisplayNames([lang], { type: 'region' }).of(c); return r && r !== c ? r : cc; } catch (e) { return cc; } }
  function ageDays(s, env) { var p = String(s || '').split('-'); if (p.length < 2) return 1e9; return (Date.parse(env.today || new Date().toISOString().slice(0, 10)) - Date.UTC(+p[0], +p[1] - 1, p[2] ? +p[2] : 15)) / 864e5; }
  function fvCards(fp, uk, lang, env, href) {   // todo dato ya publicado, con su unidad y fecha; ninguna cifra se convierte ni se estima
    var out = [], mk = function (kind, o) {
      var lines = []; if (o.sub) lines.push(o.sub);
      if (typeof o.ch === 'number') lines.push(pct(o.ch, lang) + ' ' + FVX.prev[lang]);
      if (typeof o.ago === 'number') lines.push(FVX.ago[lang] + ': ' + numFmt(o.ago, lang) + ' ' + o.unit);
      return { kv: true, kind: kind, cc: o.cc, d: o.d, value: o.v, id: o.id, title: o.title, big: numFmt(o.v, lang), bigUnit: o.unit, lines: lines, dateTxt: dateTxt(o.d, lang), source: o.source, sid: o.sid, href: href };
    };
    var eu = fp.eu && fp.eu.latest || {}, ccs = Object.keys(eu).filter(function (c) { return typeof eu[c].v === 'number' && ageDays(eu[c].d, env) <= 400; });
    ccs.sort(function (a, b) { return (b === 'ES') - (a === 'ES') || (eu[a].d < eu[b].d ? 1 : eu[a].d > eu[b].d ? -1 : 0); });
    ccs.forEach(function (c) { var e = eu[c], st = (FVX.stg[e.stage] || {})[lang] || e.stage || ''; out.push(mk('eu', { cc: c === 'EL' ? 'GR' : c, d: e.d, v: e.v, unit: '€/kg', id: e.series, title: cname(c, lang), sub: [e.variant, st].filter(Boolean).join(' · '), ch: typeof e.p === 'number' && e.p > 0 ? (e.v / e.p - 1) * 100 : null, ago: typeof e.y === 'number' ? e.y : null, source: FVX.src.eu[lang], sid: 'eu_agrifood' })); });
    if (fp.perc && typeof fp.perc.v === 'number' && ageDays(fp.perc.m, env) <= 400) out.push(mk('perc', { cc: 'ES', d: fp.perc.m, v: fp.perc.v, unit: '€/kg', title: cname('ES', lang) + ' · ' + FVX.perc[lang], ago: typeof fp.perc.y === 'number' ? fp.perc.y : null, source: FVX.src.mapa, sid: 'mapa_es' }));
    (fp.uk || []).forEach(function (u) { var s = uk && uk[u.id]; if (s && typeof s.v === 'number' && ageDays(s.d, env) <= 400) out.push(mk('uk', { cc: 'GB', d: s.d, v: s.v, unit: 'GBP/kg', title: cname('GB', lang) + ' · ' + FVX.uk[lang] + (u.label && u.label[lang] ? ' · ' + u.label[lang] : ''), ch: typeof s.p === 'number' && s.p > 0 ? (s.v / s.p - 1) * 100 : null, ago: typeof s.y === 'number' ? s.y : null, source: FVX.src.defra, sid: 'defra' })); });
    (fp.annual || []).forEach(function (a) { var l = a.pts && a.pts[a.pts.length - 1], pv = a.pts && a.pts[a.pts.length - 2]; if (!l || typeof l[1] !== 'number') return; out.push(mk('ann', { cc: a.cc, d: String(l[0]), v: l[1], unit: a.unit, title: cname(a.cc, lang) + ' · ' + FVX.ann[lang] + (a.label && a.label[lang] ? ' · ' + a.label[lang] : ''), ago: pv ? pv[1] : null, source: FVX.src[a.src] || a.src, sid: a.src })); });
    return out;
  }
  function rFV(intent, lang, env) {
    var p = intent.product, pn = pname(p, lang), href = env.href(p.u), link = { href: href, label: fmt(FVL[lang] || FVL.es, { p: lang === 'en' ? pn : pn.toLowerCase() }) };
    var base = { kind: 'fv', heading: pn, cards: [], notes: [FVT[lang] || FVT.es], link: link };
    return Promise.all([J(env, 'fv-products.json'), J(env, 'views/fv-uk.json')]).then(function (r) {
      var fp = r[0] && (r[0].products || []).filter(function (x) { return x.id === p.slug; })[0]; if (!fp) return base;
      var uk = {}; try { r[1].items.forEach(function (s) { uk[s.id] = s; }); } catch (e) { /* sin Reino Unido */ }
      var all = fvCards(fp, uk, lang, env, href), cc = (intent.countries || [])[0], rg = (intent.regions || [])[0], want = cc ? (cc === 'UK' ? 'GB' : cc) : rg === 'uk' ? 'GB' : rg === 'us' ? 'US' : null, cards;
      if (want) {
        cards = all.filter(function (c) { return c.cc === want; });
        if (!cards.length) { base.notes = [fmt(FVX.none[lang], { p: lang === 'en' ? pn : pn.toLowerCase(), c: cname(want, lang) })].concat(base.notes); return base; }
      } else if (rg === 'eu') cards = all.filter(function (c) { return c.kind === 'eu'; }).slice(0, 3);
      else cards = all.slice(0, 3);
      base.cards = cards.slice(0, 4); return base;
    }, function () { return base; });
  }
  // «en dólares», «en euros», «por bushel», «por tonelada»: se entiende como el mercado que publica en esa moneda o unidad (EE. UU., UE, Canadá, Reino Unido). Nunca se convierte una cifra.
  var UH_CUR = [['us', 'dolares dolar dollars dollar usd dollari dollaro'], ['eu', 'euros euro eur euri'], ['uk', 'gbp sterling esterlinas sterline'], ['ca', 'cad']], UH_UNIT = [['us', 'bushel bushels cwt quintal quintales hundredweight'], ['eu', 'tonelada toneladas tonne tonnes tonnellata tonnellate']];
  var UH_NOTE = { es: 'Cada mercado publica en su moneda y unidad (EE. UU.: USD y bushel; UE: EUR y tonelada…). Mostramos las cifras tal como las publica la fuente, sin convertir.', en: 'Each market publishes in its own currency and unit (US: USD and bushel; EU: EUR and tonne…). Figures are shown as the source publishes them, without conversion.', fr: 'Chaque marché publie dans sa devise et son unité (États-Unis : USD et boisseau ; UE : EUR et tonne…). Chiffres tels que publiés par la source, sans conversion.', it: 'Ogni mercato pubblica nella propria valuta e unità (USA: USD e bushel; UE: EUR e tonnellata…). Cifre come le pubblica la fonte, senza conversione.' };
  function unitHint(qn) {
    var words = qn.trim().split(' '), cur = null, unit = null, drop = {};
    words.forEach(function (w) { UH_CUR.forEach(function (r) { if (r[1].split(' ').indexOf(w) >= 0) { cur = cur || r[0]; drop[w] = 1; } }); UH_UNIT.forEach(function (r) { if (r[1].split(' ').indexOf(w) >= 0) { unit = unit || r[0]; drop[w] = 1; } }); });
    if (/ \$ | us dollars? /.test(' ' + qn + ' ') && !cur) cur = 'us';
    var region = cur || unit; if (!region) return null;
    return { region: region, q: words.filter(function (w) { return !drop[w]; }).join(' ') };
  }
  /* ---------- Empresas del sector (data/companies/index.json): «mataderos en Croacia», «dairies in Finland»… Solo recuentos del registro oficial, sin cifras estimadas ---------- */
  var CO_CC = [
    ['US', { es: 'Estados Unidos', en: 'United States', fr: 'États-Unis', it: 'Stati Uniti' }, ['estados unidos', 'united states', 'etats unis', 'stati uniti', 'ee uu', 'eeuu', 'usa']],
    ['ES', { es: 'España', en: 'Spain', fr: 'Espagne', it: 'Spagna' }, ['espana', 'spain', 'espagne', 'spagna']],
    ['FR', { es: 'Francia', en: 'France', fr: 'France', it: 'Francia' }, ['francia', 'france']],
    ['UK', { es: 'Reino Unido', en: 'United Kingdom', fr: 'Royaume-Uni', it: 'Regno Unito' }, ['reino unido', 'united kingdom', 'royaume uni', 'regno unito', 'uk']],
    ['IT', { es: 'Italia', en: 'Italy', fr: 'Italie', it: 'Italia' }, ['italia', 'italy', 'italie']],
    ['PL', { es: 'Polonia', en: 'Poland', fr: 'Pologne', it: 'Polonia' }, ['polonia', 'poland', 'pologne']],
    ['IE', { es: 'Irlanda', en: 'Ireland', fr: 'Irlande', it: 'Irlanda' }, ['irlanda', 'ireland', 'irlande']],
    ['AT', { es: 'Austria', en: 'Austria', fr: 'Autriche', it: 'Austria' }, ['austria', 'autriche']],
    ['HR', { es: 'Croacia', en: 'Croatia', fr: 'Croatie', it: 'Croazia' }, ['croacia', 'croatia', 'croatie', 'croazia']],
    ['FI', { es: 'Finlandia', en: 'Finland', fr: 'Finlande', it: 'Finlandia' }, ['finlandia', 'finland', 'finlande']]
  ];
  var CO_KINDS = [
    ['m', /\b(matadero|mataderos|slaughterhouse|slaughterhouses|slaughter plants?|abattoir|abattoirs|macello|macelli)\b/],
    ['l', /\b(lactea|lacteas|centrales? lecher[ao]s?|dairies|dairy plants?|dairy processors?|dairy establishments?|laiterie|laiteries|caseificio|caseifici)\b/],
    ['p', /\b(fabricas? de pienso|piensos? compuestos?|feed mills?|feed plants?|compound feed|usines? d aliments?|fabriques? d aliments?|mangimificio|mangimifici)\b/]
  ];
  var CO_T = {
    es: { m: 'mataderos', l: 'lácteas', p: 'fábricas de pienso', head: 'Empresas del sector', hid: 'más con nombre de persona o autónomo, que se cuentan pero no se muestran', note: 'Registro oficial descargado el {d}. Solo se muestran sociedades; los autónomos y las personas físicas se cuentan pero no se publican.', link: 'Ver empresas, buscador y mapa de {c}', total: 'con nombre' },
    en: { m: 'slaughterhouses', l: 'dairies', p: 'feed mills', head: 'Companies in the sector', hid: 'more under a personal or sole-trader name, counted but not shown', note: 'Official register downloaded {d}. Only companies are shown; sole traders and individuals are counted but not published.', link: 'See companies, search and map for {c}', total: 'named' },
    fr: { m: 'abattoirs', l: 'laiteries', p: 'usines d’aliments', head: 'Entreprises du secteur', hid: 'autres sous un nom de personne ou d’entrepreneur individuel, comptées mais non affichées', note: 'Registre officiel téléchargé le {d}. Seules les sociétés sont affichées ; les entrepreneurs individuels et les personnes physiques sont comptés mais non publiés.', link: 'Voir les entreprises, la recherche et la carte : {c}', total: 'nommés' },
    it: { m: 'macelli', l: 'caseifici', p: 'mangimifici', head: 'Imprese del settore', hid: 'altri sotto nome di persona o ditta individuale, conteggiati ma non mostrati', note: 'Registro ufficiale scaricato il {d}. Sono mostrate solo le società; ditte individuali e persone fisiche sono conteggiate ma non pubblicate.', link: 'Vedi imprese, ricerca e mappa: {c}', total: 'con nome' }
  };
  var CO_PRICE = /\b(precio|precios|price|prices|prix|prezzo|prezzi|cotizacion|cotiza|cuesta|cost|costo|coste|euros?|dolares?)\b/;
  function companyIntent(qn) {
    if (CO_PRICE.test(qn)) return null;
    var qk = qn.replace(/ (da|di|per|de|del|pour|for) (macello|macelli|matadero|mataderos|abattoir|abattoirs|slaughterhouse) /g, ' ');   // «manzi da macello», «novillos de matadero»: ganado para sacrificio, no la lista de mataderos
    var kinds = CO_KINDS.filter(function (k) { return k[1].test(qk); }).map(function (k) { return k[0]; }), cc = null, i, j;
    if (!kinds.length) return null;
    for (i = 0; i < CO_CC.length && !cc; i++) for (j = 0; j < CO_CC[i][2].length; j++) if (qn.indexOf(' ' + CO_CC[i][2][j] + ' ') >= 0) { cc = CO_CC[i][0]; break; }
    return cc ? { kind: 'companies', cc: cc, kinds: kinds } : null;
  }
  function rCompanies(intent, lang, env) {
    var t = CO_T[lang] || CO_T.es, row = CO_CC.filter(function (c) { return c[0] === intent.cc; })[0], name = row[1][lang];
    return J(env, 'companies/index.json').then(function (idx) {
      var c = idx && idx.countries && idx.countries[intent.cc]; if (!c || !c.regions) return null;
      var RN = root.DehesaRegionNames && root.DehesaRegionNames[intent.cc], li = { en: 0, es: 1, fr: 2, it: 3 }[lang];
      var rid = Object.keys(c.regions).filter(function (r) { var n = c.regions[r].counts || {}; return intent.kinds.some(function (k) { return n[k] > 0; }); });
      if (!rid.length) return null;
      var tot = { m: 0, l: 0, p: 0 }, hid = 0;
      Object.keys(c.regions).forEach(function (r) { var x = c.regions[r]; ['m', 'l', 'p'].forEach(function (k) { tot[k] += (x.counts || {})[k] || 0; }); hid += x.hidden || 0; });
      var sum = intent.kinds.reduce(function (a, k) { return a + tot[k]; }, 0);
      rid.sort(function (a, b) { var f = function (r) { return intent.kinds.reduce(function (s, k) { return s + (c.regions[r].counts[k] || 0); }, 0); }; return f(b) - f(a); });
      var src = idx.sources && idx.sources[intent.cc], d = String(c.asOf || '').slice(0, 10), Sh = root.DehesaShared;
      var cards = rid.slice(0, 6).map(function (r) {
        var n = c.regions[r].counts, rn = RN && RN[r] ? RN[r].split('|')[li] || RN[r].split('|')[0] : r, nn = intent.kinds.reduce(function (s, k) { return s + (n[k] || 0); }, 0);
        return kv({ sid: src && src.id, title: rn, big: nf(nn, lang, 0), bigUnit: intent.kinds.map(function (k) { return t[k]; }).join(' + '), lines: [['m', 'l', 'p'].filter(function (k) { return n[k] > 0; }).map(function (k) { return nf(n[k], lang, 0) + ' ' + t[k]; }).join(' · ')], period: d, dateTxt: Sh && Sh.fmtDate ? Sh.fmtDate(d, lang) : d, source: src ? src.name : '', href: env.href('region.html?c=' + intent.cc + '&r=' + r), region: r, raw: n });
      });
      var heading = intent.kinds.map(function (k) { return nf(tot[k], lang, 0) + ' ' + t[k]; }).join(' · ') + ' · ' + name;
      return { kind: 'companies', heading: heading, cards: cards, notes: [fmt(t.note, { d: d }) + (hid ? ' (' + nf(hid, lang, 0) + ' ' + t.hid + ').' : '')], link: { href: env.href('region.html?c=' + intent.cc + '&r=' + rid[0]), label: fmt(t.link, { c: name }) }, intent: { kind: 'companies', cc: intent.cc, kinds: intent.kinds, total: sum, regions: [], states: [], countries: [intent.cc] } };
    }, function () { return null; });
  }

  // Fecha pedida en la pregunta («trigo en marzo de 2025», «maíz 2024», «¿y el año pasado?»): se busca ese dato en el histórico publicado; si no existe, se dice, y nunca se interpola
  var MON = { enero: 1, febrero: 2, marzo: 3, abril: 4, mayo: 5, junio: 6, julio: 7, agosto: 8, septiembre: 9, setiembre: 9, octubre: 10, noviembre: 11, diciembre: 12, january: 1, february: 2, march: 3, april: 4, june: 6, july: 7, august: 8, september: 9, october: 10, november: 11, december: 12, janvier: 1, fevrier: 2, mars: 3, avril: 4, mai: 5, juin: 6, juillet: 7, aout: 8, septembre: 9, octobre: 10, novembre: 11, decembre: 12, gennaio: 1, febbraio: 2, aprile: 4, maggio: 5, giugno: 6, luglio: 7, settembre: 9, ottobre: 10, dicembre: 12 };
  var REL_YEAR = /\b(el ano pasado|ano pasado|hace un ano|last year|a year ago|l annee derniere|annee derniere|il y a un an|l anno scorso|anno scorso|un anno fa)\b/;
  var AGO_N = { dos: 2, tres: 3, cuatro: 4, cinco: 5, diez: 10, two: 2, three: 3, four: 4, five: 5, ten: 10, deux: 2, trois: 3, quatre: 4, cinq: 5, dix: 10, due: 2, tre: 3, quattro: 4, cinque: 5, dieci: 10 }, AGO_T = { es: 'hace {n} años', en: '{n} years earlier', fr: '{n} ans plus tôt', it: '{n} anni prima' };
  function whenIntent(qn) {
    var ago = /\b(hace (\d{1,2}|dos|tres|cuatro|cinco|diez) anos|(\d{1,2}|two|three|four|five|ten) years ago|il y a (\d{1,2}|deux|trois|quatre|cinq|dix) ans|(\d{1,2}|due|tre|quattro|cinque|dieci) anni fa)\b/.exec(qn);
    if (ago) { var nw = ago[2] || ago[3] || ago[4] || ago[5], nn = +nw || AGO_N[nw]; if (nn > 0) return { rel: true, n: nn, rest: qn.replace(ago[0], ' ').replace(/\s+/g, ' ').trim() }; }
    var rel = REL_YEAR.exec(qn), my = /\b(20[0-3]\d)\b/.exec(qn), m = null, rest = qn;
    if (rel) return { rel: true, rest: qn.replace(REL_YEAR, ' ').replace(/\b(y|and|et|e)\b/g, ' ').replace(/\s+/g, ' ').trim() };
    if (!my) return null;
    qn.split(' ').forEach(function (w) { if (MON[w]) m = MON[w]; });
    if (m) rest = rest.replace(new RegExp('\\b(' + Object.keys(MON).join('|') + ')\\b'), ' ');
    rest = rest.replace(my[0], ' ').replace(/\b(de|del|in|en|di|dans|durante|during|of)\b/g, ' ').replace(/\s+/g, ' ').trim();
    return { y: +my[1], m: m, rest: rest };
  }
  var WH_T = {
    es: { none: 'No tenemos un dato publicado de {p} para {w}. El último publicado es de {l}.', note: 'Dato histórico tal como se publicó; no se interpola ni se estima.', rel: 'hace un año', last: 'el último dato' },
    en: { none: 'We have no published {p} figure for {w}. The latest published is from {l}.', note: 'Historical figure as published; nothing is interpolated or estimated.', rel: 'a year earlier', last: 'the latest figure' },
    fr: { none: 'Nous n’avons pas de donnée publiée pour {p} en {w}. La dernière publiée date de {l}.', note: 'Donnée historique telle que publiée ; rien n’est interpolé ni estimé.', rel: 'un an plus tôt', last: 'la dernière donnée' },
    it: { none: 'Non abbiamo un dato pubblicato per {p} a {w}. L’ultimo pubblicato è di {l}.', note: 'Dato storico come pubblicato; nulla viene interpolato o stimato.', rel: 'un anno prima', last: 'l’ultimo dato' }
  };
  function perTxt(freq, y, m, d, lang) {
    try { return new Date(Date.UTC(y, m - 1, d || 1)).toLocaleDateString(lang, freq === 'monthly' ? { month: 'long', year: 'numeric', timeZone: 'UTC' } : { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }); } catch (e) { return y + '-' + m; }
  }
  function rPriceAt(intent, wh, lang, env) {
    var t = tx(lang), w = WH_T[lang] || WH_T.es, slug = intent.product.slug, pn = pname(intent.product, lang);
    var whTxt = wh.rel ? (wh.n > 1 ? fmt(AGO_T[lang] || AGO_T.es, { n: wh.n }) : w.rel) : (wh.m ? perTxt('monthly', wh.y, wh.m, 1, lang) : String(wh.y));
    return obsFor(env, slug, intent.regions).then(function (obs) {
      if (!obs.length) return rPrice(intent, lang, env, false);
      return Promise.all([J(env, 'instrument-identity.json'), J(env, 'market-labels.json')]).then(function (d) {
        env.identityData = d[0]; env.marketData = d[1];
        return Promise.all(obs.map(function (o) { return J(env, 'prices/history/' + o.region + '/' + o.product + '.json').then(function (h) { return { o: o, h: h }; }); }));
      }).then(function (rows) {
        var cards = [], lastTxt = '';
        rows.forEach(function (r) {
          var pts = (r.h && r.h.history || []).map(function (x) { return { t: histDate(x), v: x.value, y: x.year, p: x }; }).filter(function (x) { return x.t && typeof x.v === 'number'; });
          if (!pts.length) return;
          var last = pts[pts.length - 1], pick = null, freq = r.h.frequency;
          lastTxt = perTxt(freq, new Date(last.t).getUTCFullYear(), new Date(last.t).getUTCMonth() + 1, new Date(last.t).getUTCDate(), lang);
          if (wh.rel) { var tg = last.t - (wh.n > 1 ? Math.round(365.25 * wh.n) : 365) * 86400000; pts.forEach(function (x) { var dd = Math.abs(x.t - tg); if (dd <= 21 * 86400000 && (!pick || dd < pick.dd)) pick = { dd: dd, x: x }; }); pick = pick && pick.x; }
          else pts.forEach(function (x) { var dt = new Date(x.t); if (dt.getUTCFullYear() === wh.y && (!wh.m || dt.getUTCMonth() + 1 === wh.m)) pick = x; });
          if (!pick || !pick.v) return;
          var o2 = {}; Object.keys(r.o).forEach(function (k) { o2[k] = r.o[k]; });
          var dt2 = new Date(pick.t); o2.value = pick.v; o2.changePct = null; o2.observationDate = dt2.toISOString().slice(0, 10);
          var c = card(env, o2, lang); c.dateTxt = perTxt(freq, dt2.getUTCFullYear(), dt2.getUTCMonth() + 1, dt2.getUTCDate(), lang); c.date = o2.observationDate; c.changePct = null;
          cards.push(c);
        });
        var link = { href: env.href('producto.html?p=' + encodeURIComponent(slug)), label: t.open };
        if (!cards.length) return { kind: 'price', heading: pn, cards: [], notes: [fmt(w.none, { p: pn, w: whTxt, l: lastTxt || '—' })], link: link, when: true };
        return { kind: 'price', heading: pn + ' · ' + whTxt, cards: cards, notes: (cards.length > 1 ? [t.notComp] : []).concat([w.note]), link: link, when: true };
      });
    });
  }

  // Temas sin cifra propia en la respuesta: llevan a la página que los trata (aranceles, tipos de cambio, denominaciones). No se inventa ningún dato.
  var TOPIC_T = {
    tariff: { es: ['Aranceles agroalimentarios', 'Las tarifas por producto y país están en la página de aranceles; aquí no se calcula ninguna.', 'Ver aranceles'], en: ['Agri-food tariffs', 'Tariffs by product and country are on the tariffs page; none is calculated here.', 'See tariffs'], fr: ['Droits de douane agroalimentaires', 'Les droits par produit et par pays sont sur la page des droits de douane; aucun n’est calculé ici.', 'Voir les droits de douane'], it: ['Dazi agroalimentari', 'I dazi per prodotto e paese sono nella pagina dei dazi; qui non se ne calcola nessuno.', 'Vedi i dazi'] },
    fx: { es: ['Tipos de interés y de cambio', 'Los tipos de cambio y de interés oficiales están en la página de cada país; aquí no se convierte ninguna cifra.', 'Ver tipos de cambio'], en: ['Interest and exchange rates', 'Official exchange and interest rates are on each country page; no figure is converted here.', 'See exchange rates'], fr: ['Taux d’intérêt et de change', 'Les taux de change et d’intérêt officiels sont sur la page de chaque pays; aucun chiffre n’est converti ici.', 'Voir les taux de change'], it: ['Tassi di interesse e di cambio', 'I tassi di cambio e di interesse ufficiali sono nella pagina di ogni paese; qui non si converte nessuna cifra.', 'Vedi i tassi di cambio'] },
    gihub: { es: ['Denominaciones de origen protegidas', 'Todas las DOP, IGP y ETG del registro europeo, con buscador por país y producto.', 'Ver las denominaciones'], en: ['Protected designations of origin', 'All PDO, PGI and TSG names in the European register, searchable by country and product.', 'See the designations'], fr: ['Appellations d’origine protégées', 'Toutes les AOP, IGP et STG du registre européen, avec recherche par pays et par produit.', 'Voir les appellations'], it: ['Denominazioni di origine protette', 'Tutte le DOP, IGP e STG del registro europeo, con ricerca per paese e prodotto.', 'Vedi le denominazioni'] },
    ginews: { es: ['Novedades de denominaciones', 'Denominaciones registradas, modificadas y solicitudes en trámite, tal como las publica el registro europeo.', 'Ver las novedades'], en: ['Designation news', 'Newly registered, amended and pending applications, as published by the EU register.', 'See the news'], fr: ['Nouveautés des appellations', 'Appellations enregistrées, modifiées et demandes en cours, telles que publiées par le registre européen.', 'Voir les nouveautés'], it: ['Novità delle denominazioni', 'Denominazioni registrate, modificate e domande in corso, come pubblicate dal registro europeo.', 'Vedi le novità'] }
  };
  var TOPIC_URL = { tariff: { all: 'aranceles.html' }, fx: { all: 'paises.html?c=EU&g=rates' }, gihub: { es: 'denominaciones/', en: 'en/designations/', fr: 'fr/appellations/', it: 'it/denominazioni/' }, ginews: { es: 'denominaciones/novedades/', en: 'en/designations/news/', fr: 'fr/appellations/nouveautes/', it: 'it/denominazioni/novita/' } };
  var GI_WORDS = /\b(dop|igp|etg|aop|aoc|stg|pdo|pgi|tsg|docg?|igt|denominacion|denominaciones|denominazione|denominazioni|appellation|appellations|designation|designations|origen|origin|origine|protegida|protegidas|protected|protette|protegee|protegees|de|del|la|el|los|las|of|the|d|di|delle|des|du|et|y|e|and|protegido|protegidos|en|in|et)\b/g;
  function topicIntent(qn) {
    if (/\b(arancel|aranceles|tariff|tariffs|droits? de douane|dazi|dazio|tarifs douaniers)\b/.test(qn)) return 'tariff';
    if (/\b(tipos? de cambio|exchange rates?|taux de change|tass[oi] di cambio|eur ?usd|euro dolar|euro dollar|dolar euro|dollar euro|euro to dollar|euro en dolares)\b/.test(qn)) return 'fx';
    var gi = /\b(dop|igp|etg|aop|aoc|stg|pdo|pgi|tsg|denominacion|denominaciones|denominazione|denominazioni|appellation|appellations|designation|designations)\b/.test(qn);
    if (!gi) return null;
    if (/\b(novedades|novedad|nuevas|nuevos|recientes|ultimas|news|new|latest|recent|nouveautes|nouvelles|nouveaux|recentes|novita|nuove|ultime)\b/.test(qn)) return 'ginews';
    var rest = qn.replace(GI_WORDS, ' ').replace(/\s+/g, ' ').trim();
    return rest ? null : 'gihub';
  }
  function rTopic(k, lang, env) {
    var t = TOPIC_T[k][lang] || TOPIC_T[k].es, u = TOPIC_URL[k];
    return { kind: 'topic', heading: t[0], cards: [], notes: [t[1]], link: { href: env.href(u.all || u[lang] || u.es), label: t[2] }, intent: { kind: 'topic', topic: k, product: null, regions: [], states: [], countries: [], full: false } };
  }

  // Lo que necesita la parte 2 (js/answers-more.js): los mismos productos, precios, nombres y formatos de aquí, para no tener dos versiones de nada
  function helpers(lang, env) {
    curLang = lang;
    return {
      norm: norm, nf: nf, href: env.href, json: function (p) { return J(env, p); }, town: function (id) { return env.town ? env.town(id) : Promise.reject(new Error('sin worker')); }, country: partnerName, pname: pname, open: function (l) { return tx(l).open; },
      age: function (d) { return ageDays(d, env); }, stateName: function (c) { return STATE_NAME[c] || c; },
      today: function () { return env.today || new Date().toISOString().slice(0, 10); },
      state: function (n) { var m = takePhrases(n, STATES); return m.found.length === 1 ? { code: m.found[0], n: m.n } : null; },
      region: function (s) { var m = takePhrases(' ' + s + ' ', REGION_WORDS); return { regions: m.found, rest: m.n.trim() }; },
      product: function (s, strict) { var w = toks(s).filter(function (x) { return !FILL[x] || x === 'grano'; }), p = w.length ? bestProduct(w, env, []) : null; return p && strict && !(w.length === 1 && ALIAS[w[0]]) && !w.every(function (x) { return p._w.some(function (y) { return env.tokScore(x, y) >= 0.8; }); }) ? null : p; },   // strict: sin erratas dudosas («gasolina» no es gasóleo)
      price: function (q, l) { return base(q, l, env); },
      obs: function (slug, regions) {
        return obsFor(env, slug, regions).then(function (obs) {
          return Promise.all([J(env, 'instrument-identity.json'), J(env, 'market-labels.json')]).then(function (d) { env.identityData = d[0]; env.marketData = d[1]; return Promise.all(obs.map(function (o) { return J(env, 'prices/history/' + o.region + '/' + o.product + '.json').then(function (h) {
            return { o: o, freq: h && h.frequency, pts: (h && h.history || []).map(function (x) { var t = histDate(x); return t && typeof x.value === 'number' ? { d: new Date(t).toISOString().slice(0, 10), v: x.value } : null; }).filter(Boolean) }; }); })); });
        });
      },
      card: function (o, v, d, l) { var o2 = {}; Object.keys(o).forEach(function (k) { o2[k] = o[k]; }); o2.value = v; o2.changePct = null; o2.observationDate = d; o2.publicationDate = null; return card(env, o2, l); }
    };
  }
  // «compara leche España y Francia»: un producto en dos países, cada uno con su propia serie
  function twoCountries(query, lang, env) {
    var i = null; try { i = parse(query, lang, env); } catch (e) { return null; }
    if (!i || i.kind !== 'country' || !i.product || i.product.fv || i.countries.length !== 2 || i.regions.length || !toks(query).some(function (w) { return CONNW[w]; })) return null;
    return Promise.all(i.countries.map(function (c) { return rCountry({ kind: 'country', countries: [c], product: i.product }, lang, env); })).then(function (rr) {
      var cards = [], names = []; rr.forEach(function (r, k) { var c = r && r.cards[0], row = COUNTRY_WORDS.filter(function (x) { return x[0] === i.countries[k]; })[0], nm = row ? row[1][lang] : i.countries[k]; names.push(nm); if (c) { c.label = nm + ' · ' + c.label; cards.push(c); } });
      if (cards.length < 2) return null;
      return { kind: 'country', heading: pname(i.product, lang) + ' · ' + names.join(' / '), cards: cards, notes: [tx(lang).notComp], link: { href: cards[0].href, label: tx(lang).countryLink }, intent: { kind: 'country', product: i.product.slug, regions: [], states: [], countries: i.countries, full: false } };
    });
  }
  // En inglés, francés e italiano: si la frase se reconoce entera, se responde como su equivalente en español, en el idioma original
  function answer(query, lang, env) {
    lang = LANGS.indexOf(lang) >= 0 ? lang : 'es';
    var T2 = TRAD || root.DehesaAnswersLang, cq = null;
    if (lang !== 'es' && T2) { try { cq = T2.canon(query, lang, helpers(lang, env), MORE || root.DehesaAnswersMore); } catch (e) { cq = null; } }
    var ok = function (a) { return a && lang !== 'es' && T2 && T2.wrong(query, a, helpers(lang, env)) ? null : a; };
    if (!cq) return Promise.resolve(native(query, lang, env)).then(ok);
    var e4 = {}; Object.keys(env).forEach(function (k) { e4[k] = env[k]; }); e4.noFix = true; e4.prev = null;
    var full = function (a) { return !!(a && a.cards && a.cards.length); };
    var mine = eunat(cq, lang, e4, function () { return route(cq, lang, e4); }).then(function (a) { if (a && a.intent) a.intent.q = cq; return a || retry(cq, 'es', lang, env); }).then(ok);
    return mine.then(function (a) {
      if (full(a)) { a.intent.q = query; return a; }
      return Promise.resolve(native(query, lang, env)).then(ok).then(function (b) { if (full(b) || !a) return b; a.intent.q = query; return a; });
    });
  }
  // otra forma de preguntar lo mismo («a cómo va», «¿vendo?»): qlang es el idioma de la frase, lang el de la respuesta
  function retry(query, qlang, lang, env) {
    var FA = FARM || root.DehesaAnswersFarm, alt = null;
    if (!FA) return null;
    try { alt = FA.rephrase(query, lang, helpers(lang, env), qlang); } catch (e) { alt = null; }
    if (!alt) return null;
    var e3 = {}; Object.keys(env).forEach(function (k) { e3[k] = env[k]; }); e3.noFix = true;
    return Promise.resolve(route(alt.q, lang, e3)).then(function (a) {
      if (!a) return null;
      if (alt.note) (a.notes = a.notes || []).unshift(alt.note);
      a.intent.q = alt.q; return a;
    });
  }
  function native(query, lang, env) {
    var run = route(query, lang, env), FA = FARM || root.DehesaAnswersFarm;
    if (lang === 'es') { var first = run; run = eunat(query, lang, env, function () { return first || Promise.resolve(null); }).then(function (a) { if (a && a.intent && !a.intent.q) a.intent.q = query; return a; }); }
    if (!FA || env.noFix) return run || Promise.resolve(null);
    return Promise.resolve(run).then(function (r) {
      if (r) return r;
      return Promise.resolve(retry(query, lang, lang, env)).then(function (a) { return a || typo(); });
    });
    function typo() {
      var q2 = null; try { q2 = FA.fix(query, helpers(lang, env), vocabOf(env)); } catch (e) { q2 = null; }
      if (!q2) return null;
      var e2 = {}; Object.keys(env).forEach(function (k) { e2[k] = env[k]; }); e2.noFix = true;
      return Promise.resolve(route(q2, lang, e2)).then(function (a) { if (a) { (a.notes = a.notes || []).unshift(FA.understood(q2, lang)); if (a.intent && !a.intent.q) a.intent.q = q2; } return a; });
    }
  }
  function vocabOf(env) {
    if (env._vocab) return env._vocab;
    var out = [];
    (env.products || []).forEach(function (p) { ['es', 'en', 'fr', 'it'].forEach(function (l) { out = out.concat(toks(p.names[l] || '')); }); });
    var M = MORE || root.DehesaAnswersMore;
    if (M && M._) { ['CCAA', 'PROV'].forEach(function (k) { var o = M._[k]; if (o) Object.keys(o).forEach(function (id) { out = out.concat(toks(k === 'CCAA' ? o[id][0][0] : o[id][1])); }); }); }
    env._vocab = out; return out;
  }
  // Eurostat por país. España y Alemania tienen fuentes propias: ahí solo si no hay otra respuesta
  function eunat(cq, lang, env, run) {
    var E = EUNAT || root.DehesaAnswersEu, I = E && E.parse(cq, helpers(lang, env));
    var full = function (a) { return !!(a && a.cards && a.cards.length); };
    // «producción de carne de cordero en Aragón»: por comunidad lo que se publica es el sacrificio
    var meat = !I && helpers(lang, env).norm(cq).match(/^produccion de (?:carne de )?(vacuno|ternera|cordero|cerdo) en (.+)$/);
    if (meat) return Promise.resolve(run()).then(function (a) {
      if (full(a)) return a;
      return Promise.resolve(route('sacrificio de ' + meat[1] + ' en ' + meat[2], lang, env)).then(function (b) { return full(b) ? b : a; });
    });
    // «dónde se produce más fresa»: sin dato mundial, queda el reparto por provincias de España (la tarjeta lo dice)
    var top = !I && helpers(lang, env).norm(cq).match(/^donde se produce mas (?:el |la )?(.+)$/);
    if (top && !/ en /.test(' ' + top[1] + ' ')) return Promise.resolve(run()).then(function (a) {
      if (full(a)) return a;
      return Promise.resolve(route('en que provincia se produce mas ' + top[1], lang, env)).then(function (b) { return full(b) ? b : a; });
    });
    if (!I) return run();
    var own = I.cc === 'ES' || (I.cc === 'DE' && I.k !== 'herd'), mine = function () { return E.answer(cq, lang, helpers(lang, env)) || Promise.resolve(null); };
    return Promise.resolve(own ? run() : mine()).then(function (a) {
      if (full(a)) return a;
      return Promise.resolve(own ? mine() : run()).then(function (b) { return full(b) || !a ? b : a; });
    });
  }
  function route(query, lang, env) {
    var X = EXTRA || root.DehesaAnswersExtra;
    if (X && env.prev && env.prev.query) {   // «¿y en Aragón?»: se completa con la pregunta anterior y se responde esa
      var f = null; try { f = X.follow(query, env.prev.query, lang, helpers(lang, env)); } catch (e) { f = null; }
      if (f && f.stop) return Promise.resolve(null);
      if (f && f.q) {
        var e2 = {}; Object.keys(env).forEach(function (k) { e2[k] = env[k]; }); e2.prev = null;
        return answer(f.q, lang, e2).then(function (a) { if (a) { (a.notes = a.notes || []).unshift(X.understood(f.q, lang)); a.intent.follow = f.q; if (!a.intent.q) a.intent.q = f.q; } return a; });
      }
    }
    var IB = MORE || root.DehesaAnswersMore, ib = IB && IB.iber && IB.iber(query, lang, helpers(lang, env));
    if (ib) return ib.then(function (r) { if (r) { r.intent.q = query; return r; } return farm(query, lang, env, X); });
    return farm(query, lang, env, X);
  }
  function farm(query, lang, env, X) {
    var FA = FARM || root.DehesaAnswersFarm;
    if (FA) { var fa = null; try { fa = FA.answer(query, lang, helpers(lang, env)); } catch (e) { fa = null; } if (fa) return fa.then(function (r) { if (r) { r.intent.q = query; return r; } return extra(query, lang, env, X); }); }
    return extra(query, lang, env, X);
  }
  function extra(query, lang, env, X) {
    if (X) { var y = null; try { y = X.answer(query, lang, helpers(lang, env)); } catch (e) { y = null; } if (y) return y.then(function (r) { if (r) { r.intent.q = query; return r; } return direct(query, lang, env); }); }
    return direct(query, lang, env);
  }
  function direct(query, lang, env) {
    var M = MORE || root.DehesaAnswersMore, a = null, D = DATA || root.DehesaAnswersData;
    if (M && D) { var x = null; try { x = D.answer(query, lang, helpers(lang, env)); } catch (e) { x = null; } if (x) return x.then(function (r) { return r || rest(query, lang, env, M); }); }
    return rest(query, lang, env, M);
  }
  function rest(query, lang, env, M) {
    var a = null;
    if (M) { var full = null; try { full = fullProduct(query, env); } catch (e) { full = null; } if (!full) { a = M.answer(query, lang, helpers(lang, env)); var W = WORLD || root.DehesaAnswersWorld; if (!a && W) a = W.answer(query, lang, helpers(lang, env)); a = a || twoCountries(query, lang, env); } }
    return a ? a.then(function (r) { return r || base(query, lang, env); }) : base(query, lang, env);
  }
  function base(query, lang, env) {
    var qn = ' ' + norm(query) + ' ', ci = companyIntent(qn);
    if (ci) return rCompanies(ci, lang, env);
    var tp = topicIntent(qn); if (tp) return Promise.resolve(rTopic(tp, lang, env));
    var durum = DURUM_RE.test(qn) && !DURUM_NOT.test(qn);
    if (durum) query = qn.replace(DURUM_RE, ' trigo ').replace(/ +/g, ' ').trim();
    var uh = unitHint(qn); if (uh && uh.q) query = uh.q; else uh = null;
    var intent, wh = whenIntent(qn), whenOn = false;
    try { intent = parse(query, lang, env); } catch (e) { return Promise.resolve(null); }
    if (wh) {   // fecha o «el año pasado»: solo cambia la respuesta de precio de un producto; las demás preguntas siguen como estaban
      var i2 = null; try { i2 = parse(wh.rest, lang, env); } catch (e) { i2 = null; }
      if (!(i2 && i2.product && (i2.kind === 'price' || i2.kind === 'change')) && env.prev && env.prev.query && (!intent || wh.rel)) { try { i2 = parse(env.prev.query, lang, env); } catch (e) { i2 = null; } if (i2) query = env.prev.query; }
      if (i2 && i2.product && !i2.product.fv && (i2.kind === 'price' || i2.kind === 'change')) { intent = i2; intent.kind = 'price'; whenOn = true; }
    }
    if (!intent) return Promise.resolve(null);
    if (uh && (intent.kind === 'price' || intent.kind === 'change') && !(intent.regions && intent.regions.length) && !(intent.states && intent.states.length) && !(intent.countries && intent.countries.length)) intent.regions = [uh.region]; else uh = null;
    if (durum) {
      var RC = { us: 'US', ca: 'CA', uk: 'UK' };
      if (intent.kind === 'price' && intent.regions && intent.regions.length === 1 && RC[intent.regions[0]] && !(intent.states && intent.states.length)) intent = { kind: 'country', countries: [RC[intent.regions[0]]], product: intent.product, durum: true };
      if (intent.kind === 'country' && intent.countries && intent.countries.length) intent.durum = true;
      else if (intent.kind === 'price' && !(intent.regions && intent.regions.length) && !(intent.states && intent.states.length)) return rDurum(intent, lang, env).then(function (a) { if (a) a.intent = { kind: 'country', product: 'trigo', regions: [], states: [], countries: [], full: false, durum: true }; return a; }, function () { return null; });
      else return Promise.resolve(null);
    }
    var p;
    if (intent.kind === 'country' && intent.product && !intent.product.fv) { var sl = intent.product.slug, fm = CFAM[sl] || (CPRICE[sl] ? sl : CPRICE[sl.split('_')[0]] ? sl.split('_')[0] : null);
      if (!fm) { var nm = norm(pname(intent.product, 'es')), twin = (env.products || []).filter(function (p) { return p.fv && norm(p.names.es) === nm; })[0]; if (twin) intent.product = twin; } }
    if (intent.product && intent.product.fv && (intent.kind === 'price' || intent.kind === 'change' || intent.kind === 'country' && !CPRICE[intent.product.slug])) intent.kind = 'fv';
    else if (intent.product && intent.product.fv && intent.kind !== 'country') return Promise.resolve(null);
    switch (intent.kind) {
      case 'fv': p = rFV(intent, lang, env); break;
      case 'price': p = whenOn ? rPriceAt(intent, wh, lang, env) : rPrice(intent, lang, env, false); break;
      case 'change': p = rPrice(intent, lang, env, true); break;
      case 'local': p = rLocal(intent, lang, env); break;
      case 'premium': p = rPremium(intent, lang, env); break;
      case 'cost': p = rCost(intent, lang, env); break;
      case 'calendar': p = rCalendar(intent, lang, env); break;
      case 'country': p = rCountry(intent, lang, env); break;
      case 'trade': p = rTrade(intent, lang, env); break;
      case 'supply': p = rSupply(intent, lang, env); break;
      case 'de_prod': p = rDEProd(intent, lang, env); break;
      case 'de_land': p = rDELand(intent, lang, env); break;
      case 'movers': p = rMovers(intent, lang, env); break;
      case 'compare': p = rCompare(intent, lang, env); break;
      default: p = Promise.resolve(null);
    }
    return p.then(function (a) { if (a && uh) (a.notes = a.notes || []).push(UH_NOTE[lang] || UH_NOTE.es); if (a) a.intent = { kind: intent.kind, product: intent.product && intent.product.slug, pair: intent.pair && intent.pair.map(function (x) { return x.slug; }), lands: intent.lands, crop: intent.crop, scopes: intent.scopes, attrs: intent.attrs, dir: intent.dir, regions: intent.regions, states: intent.states, countries: intent.countries, full: !!intent.full, q: whenOn ? (env.prev && env.prev.query && query === env.prev.query ? query : wh.rest) : query }; return a; }, function () { return null; });
  }

  /* ---------- HTML ---------- */
  function render(a, lang, esc) {
    if (!a) return '';
    var t = tx(lang), h = '<div class="ds-ans" role="region" aria-label="' + esc(t.head) + '"><div class="ds-ans-h">' + esc(a.heading || t.head) + '</div>';
    (a.cards || []).forEach(function (c) {
      if (c.localRange) {
        h += '<a class="ds-card" href="' + esc(c.href) + '"><div class="ds-c-v">' + esc(c.loTxt) + ' — ' + esc(c.hiTxt) + '<small>/' + esc(c.unitTxt) + '</small></div><div class="ds-c-s">' + esc(t.range) + ' · ' + c.n + ' ' + esc(t.markets) + ' ' + esc(t.on) + ' ' + esc(c.dateTxt) + '</div><div class="ds-c-s">' + esc(c.spec) + ' · ' + esc(t.src) + ': ' + esc(c.source) + '</div></a>';
      } else if (c.kv) {
        var big = c.big ? '<div class="ds-c-v">' + (c.side ? '<span class="ds-chg ' + (c.side === 'up' ? 'up' : 'dn') + '" style="font-size:22px">' + esc(c.big) + '</span>' : esc(c.big)) + ' <small>' + esc(c.bigUnit) + '</small></div>' : '';
        h += '<a class="ds-card" href="' + esc(c.href) + '"><div class="ds-c-r">' + esc(c.title) + '</div>' + big + (c.lines || []).map(function (l) { return '<div class="ds-c-s">' + esc(l) + '</div>'; }).join('') + '<div class="ds-c-s">' + esc(t.date) + ' ' + esc(c.dateTxt) + ' · ' + esc(t.src) + ': ' + esc(c.source) + '</div></a>';
      } else if (c.trade) {
        h += '<a class="ds-card" href="' + esc(c.href) + '"><div class="ds-c-r">' + esc(c.label) + '</div><div class="ds-c-v">' + esc(c.valueTxt) + '</div><div class="ds-c-s">' + esc(t.date) + ' ' + esc(c.dateTxt) + (c.src ? ' · ' + esc(t.src) + ': ' + esc(c.src) : '') + '</div></a>';
      } else if (c.premium) {
        h += '<a class="ds-card" href="' + esc(c.href) + '"><div class="ds-c-r">' + esc(c.name) + '</div><div class="ds-c-v">' + esc(c.pctTxt) + ' <small>' + esc(t.premium) + ' (' + esc(c.diffTxt) + ')</small></div><div class="ds-c-s">' + esc(t.prem) + ' ' + esc(c.orgTxt) + ' (' + c.nOrg + ' ' + esc(t.sample) + ') · ' + esc(t.conv) + ' ' + esc(c.convTxt) + ' (' + c.nConv + ')</div><div class="ds-c-s">' + esc(t.date) + ' ' + esc(c.dateTxt) + ' · ' + esc(t.src) + ': ' + esc(c.source) + '</div></a>';
      } else if (c.cost) {
        h += '<a class="ds-card" href="' + esc(c.href) + '"><div class="ds-c-r">' + esc(c.name) + ' · ' + c.year + '</div><div class="ds-c-v">' + esc(c.totalTxt) + ' <small>' + esc(c.unitTxt) + '</small></div><div class="ds-c-s">' + esc(t.costTotal) + ' · ' + esc(t.imputed) + ': ' + esc(c.imputedTxt) + (c.yieldTxt ? ' · ' + esc(t.yld) + ' ' + esc(c.yieldTxt) : '') + '</div><div class="ds-c-s">' + esc(t.src) + ': ' + esc(c.source) + '</div></a>';
      } else {
        var ch = c.changePct === null ? '' : ' <span class="ds-chg ' + (c.changePct > 0 ? 'up' : c.changePct < 0 ? 'dn' : '') + '">' + esc(pct(c.changePct, lang)) + '</span> <span class="ds-c-s2">' + esc(t.since) + '</span>';
        var y = a.y12 ? '<div class="ds-c-s">' + (c.y12Known ? '<span class="ds-chg ' + (c.y12 > 0 ? 'up' : c.y12 < 0 ? 'dn' : '') + '">' + esc(pct(c.y12, lang)) + '</span> ' + esc(t.y12) : esc(t.noY12)) + '</div>' : '';
        h += '<a class="ds-card" href="' + esc(c.href) + '"><div class="ds-c-r">' + esc(c.regionName) + (c.directional ? ' <em>' + esc(t.directional) + '</em>' : '') + '</div>' + (c.ident ? '<div class="ds-c-id">' + esc(c.ident) + '</div>' : '') + '<div class="ds-c-v">' + esc(c.valueTxt) + ch + '</div>' + y + '<div class="ds-c-s">' + esc(t.date) + ' ' + esc(c.dateTxt) + ' · ' + esc(t.src) + ': ' + esc(c.source) + '</div></a>';
      }
    });
    (a.notes || []).forEach(function (n) { h += '<div class="ds-ans-n">' + esc(n) + '</div>'; });
    var Q = root.DICite, seenC = {}, ch = '';
    if (Q) (a.cards || []).concat(a.cites || []).forEach(function (c) { // la cita va fuera de las tarjetas (son enlaces): una por fuente y periodo
      var per = c.period || c.date || c.year || '', k = (c.sid || '') + '|' + per; if (!c.sid || seenC[k]) return; seenC[k] = 1;
      ch += Q.html(c.sid, { period: per ? String(per) : '', pub: c.pub });
    });
    if (ch) h += '<div class="ds-cites">' + ch + '</div>';
    if (a.link) h += '<a class="ds-ans-l" href="' + esc(a.link.href) + '">' + esc(a.link.label) + ' →</a>';
    return h + '</div>';
  }

  var MORE = typeof module !== 'undefined' && module.exports && typeof require === 'function' ? require('./answers-more.js') : null, WORLD = MORE ? require('./answers-world.js') : null, DATA = MORE ? require('./answers-data.js') : null, FARM = MORE ? require('./answers-farm.js') : null, TRAD = MORE ? require('./answers-lang.js') : null, EUNAT = MORE ? require('./answers-eu.js') : null, EXTRA = MORE ? require('./answers-extra.js') : null;
  var API = { answer: answer, parse: parse, render: render, productsFrom: productsFrom, _norm: norm, _yoy: yoy };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.DehesaAnswers = API;
})(typeof window !== 'undefined' ? window : globalThis);
