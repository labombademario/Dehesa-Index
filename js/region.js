/* Dehesa Index — Perfil de región (estados de EE. UU. y provincias de Canadá). ES5.
   Cada bloque lee un fichero que ya existe en data/ y muestra solo lo que ese fichero publica para la región; lo que no hay se lista como «sin dato», nunca se rellena.
   URL: region.html?c=US&r=IA  /  region.html?c=CA&r=SK */
(function () {
  'use strict';
  var L4 = { en: 0, es: 1, fr: 2, it: 3 };
  var US = window.DehesaRegionNames.US;
  var CA = window.DehesaRegionNames.CA;
  var BE = window.DehesaRegionNames.BE, DK = window.DehesaRegionNames.DK, PL = window.DehesaRegionNames.PL, PT = window.DehesaRegionNames.PT, CH = window.DehesaRegionNames.CH, IE = window.DehesaRegionNames.IE, EL = window.DehesaRegionNames.EL, ES = window.DehesaRegionNames.ES, FR = window.DehesaRegionNames.FR, IT = window.DehesaRegionNames.IT, DE = window.DehesaRegionNames.DE, AU = window.DehesaRegionNames.AU, NL = window.DehesaRegionNames.NL, AT = window.DehesaRegionNames.AT;
  var CA_SLUG = { SK: 'saskatchewan', AB: 'alberta', MB: 'manitoba', ON: 'ontario', QC: 'quebec' };
  var CA_CITY = { SK: ['regina', 'saskatoon'], AB: ['calgary', 'edmonton'], MB: ['winnipeg'], ON: ['toronto'], QC: ['montreal'], BC: ['vancouver'] };
  var CA_CITY_N = { regina: 'Regina', saskatoon: 'Saskatoon', calgary: 'Calgary', edmonton: 'Edmonton', winnipeg: 'Winnipeg', toronto: 'Toronto', montreal: 'Montréal', vancouver: 'Vancouver' };
  var C = {
    US: { flag: '🇺🇸', names: US, map: 'DEHESA_US_STATES', country: ['United States', 'Estados Unidos', 'États-Unis', 'Stati Uniti'], kind: ['State', 'Estado', 'État', 'Stato'], kinds: ['states', 'estados', 'États', 'stati'], profile: 'paises.html?c=US' },
    CA: { flag: '🇨🇦', names: CA, map: 'DEHESA_CA_PROVINCES', country: ['Canada', 'Canadá', 'Canada', 'Canada'], kind: ['Province or territory', 'Provincia o territorio', 'Province ou territoire', 'Provincia o territorio'], kinds: ['provinces and territories', 'provincias y territorios', 'provinces et territoires', 'province e territori'], profile: 'paises.html?c=CA' },
    FR: { flag: '🇫🇷', names: FR, map: 'DEHESA_FR_REGIONS', country: ['France', 'Francia', 'France', 'Francia'], kind: ['Region', 'Región', 'Région', 'Regione'], kinds: ['regions', 'regiones', 'régions', 'regioni'], profile: 'paises.html?c=FR' },
    IT: { flag: '🇮🇹', names: IT, map: 'DEHESA_IT_REGIONS', country: ['Italy', 'Italia', 'Italie', 'Italia'], kind: ['Region', 'Región', 'Région', 'Regione'], kinds: ['regions', 'regiones', 'régions', 'regioni'], profile: 'paises.html?c=IT' },
    DE: { flag: '🇩🇪', names: DE, map: 'DEHESA_DE_LAENDER', country: ['Germany', 'Alemania', 'Allemagne', 'Germania'], kind: ['State (Land)', 'Estado federado (Land)', 'Land', 'Land'], kinds: ['federal states', 'estados federados', 'Länder', 'Länder'], profile: 'paises.html?c=DE' },
    AU: { flag: '🇦🇺', names: AU, map: 'DEHESA_AU_STATES', country: ['Australia', 'Australia', 'Australie', 'Australia'], kind: ['State or territory', 'Estado o territorio', 'État ou territoire', 'Stato o territorio'], kinds: ['states and territories', 'estados y territorios', 'États et territoires', 'stati e territori'], profile: 'paises.html?c=AU' },
    BE: { flag: '🇧🇪', names: BE, map: 'DEHESA_BE_PROVINCES', country: ['Belgium', 'Bélgica', 'Belgique', 'Belgio'], kind: ['Province', 'Provincia', 'Province', 'Provincia'], kinds: ['provinces', 'provincias', 'provinces', 'province'], profile: 'paises.html?c=BE' },
    PL: { flag: '🇵🇱', names: PL, map: 'DEHESA_PL_VOIVODESHIPS', country: ['Poland', 'Polonia', 'Pologne', 'Polonia'], kind: ['Voivodeship', 'Voivodía', 'Voïvodie', 'Voivodato'], kinds: ['voivodeships', 'voivodías', 'voïvodies', 'voivodati'], profile: 'paises.html?c=PL' },
    PT: { flag: '🇵🇹', names: PT, map: 'DEHESA_PT_REGIONS', country: ['Portugal', 'Portugal', 'Portugal', 'Portogallo'], kind: ['Region', 'Región', 'Région', 'Regione'], kinds: ['regions', 'regiones', 'régions', 'regioni'], profile: 'paises.html?c=PT' },
    CH: { flag: '🇨🇭', names: CH, map: 'DEHESA_CH_REGIONS', country: ['Switzerland', 'Suiza', 'Suisse', 'Svizzera'], kind: ['Major region', 'Gran región', 'Grande région', 'Grande regione'], kinds: ['major regions', 'grandes regiones', 'grandes régions', 'grandi regioni'], profile: 'paises.html?c=CH' },
    IE: { flag: '🇮🇪', names: IE, map: 'DEHESA_IE_REGIONS', country: ['Ireland', 'Irlanda', 'Irlande', 'Irlanda'], kind: ['Region', 'Región', 'Région', 'Regione'], kinds: ['regions', 'regiones', 'régions', 'regioni'], profile: 'paises.html?c=IE' },
    EL: { flag: '🇬🇷', names: EL, map: 'DEHESA_EL_REGIONS', country: ['Greece', 'Grecia', 'Grèce', 'Grecia'], kind: ['Region', 'Región', 'Région', 'Regione'], kinds: ['regions', 'regiones', 'régions', 'regioni'], profile: 'paises.html?c=EL' },
    FI: { flag: '🇫🇮', names: window.DehesaRegionNames.FI, map: 'DEHESA_FI_REGIONS', country: ['Finland', 'Finlandia', 'Finlande', 'Finlandia'], kind: ['Region', 'Región', 'Région', 'Regione'], kinds: ['regions', 'regiones', 'régions', 'regioni'], profile: 'paises.html?c=FI' },
    BG: { flag: '🇧🇬', names: window.DehesaRegionNames.BG, map: 'DEHESA_BG_REGIONS', country: ['Bulgaria', 'Bulgaria', 'Bulgarie', 'Bulgaria'], kind: ['Region', 'Región', 'Région', 'Regione'], kinds: ['regions', 'regiones', 'régions', 'regioni'], profile: 'paises.html?c=BG' },
    HR: { flag: '🇭🇷', names: window.DehesaRegionNames.HR, map: 'DEHESA_HR_REGIONS', country: ['Croatia', 'Croacia', 'Croatie', 'Croazia'], kind: ['Region', 'Región', 'Région', 'Regione'], kinds: ['regions', 'regiones', 'régions', 'regioni'], profile: 'paises.html?c=HR' },
    LT: { flag: '🇱🇹', names: window.DehesaRegionNames.LT, map: 'DEHESA_LT_REGIONS', country: ['Lithuania', 'Lituania', 'Lituanie', 'Lituania'], kind: ['Region', 'Región', 'Région', 'Regione'], kinds: ['regions', 'regiones', 'régions', 'regioni'], profile: 'paises.html?c=LT' },
    SK: { flag: '🇸🇰', names: window.DehesaRegionNames.SK, map: 'DEHESA_SK_REGIONS', country: ['Slovakia', 'Eslovaquia', 'Slovaquie', 'Slovacchia'], kind: ['Region', 'Región', 'Région', 'Regione'], kinds: ['regions', 'regiones', 'régions', 'regioni'], profile: 'paises.html?c=SK' },
    CZ: { flag: '🇨🇿', names: window.DehesaRegionNames.CZ, map: 'DEHESA_CZ_REGIONS', country: ['Czechia', 'Chequia', 'Tchéquie', 'Cechia'], kind: ['Region', 'Región', 'Région', 'Regione'], kinds: ['regions', 'regiones', 'régions', 'regioni'], profile: 'paises.html?c=CZ' },
    HU: { flag: '🇭🇺', names: window.DehesaRegionNames.HU, map: 'DEHESA_HU_REGIONS', country: ['Hungary', 'Hungría', 'Hongrie', 'Ungheria'], kind: ['Region', 'Región', 'Région', 'Regione'], kinds: ['regions', 'regiones', 'régions', 'regioni'], profile: 'paises.html?c=HU' },
    RO: { flag: '🇷🇴', names: window.DehesaRegionNames.RO, map: 'DEHESA_RO_REGIONS', country: ['Romania', 'Rumanía', 'Roumanie', 'Romania'], kind: ['Region', 'Región', 'Région', 'Regione'], kinds: ['regions', 'regiones', 'régions', 'regioni'], profile: 'paises.html?c=RO' },
    SE: { flag: '🇸🇪', names: window.DehesaRegionNames.SE, map: 'DEHESA_SE_REGIONS', country: ['Sweden', 'Suecia', 'Suède', 'Svezia'], kind: ['Region', 'Región', 'Région', 'Regione'], kinds: ['regions', 'regiones', 'régions', 'regioni'], profile: 'paises.html?c=SE' },
    SI: { flag: '🇸🇮', names: window.DehesaRegionNames.SI, map: 'DEHESA_SI_REGIONS', country: ['Slovenia', 'Eslovenia', 'Slovénie', 'Slovenia'], kind: ['Region', 'Región', 'Région', 'Regione'], kinds: ['regions', 'regiones', 'régions', 'regioni'], profile: 'paises.html?c=SI' },
    UK: { flag: '🇬🇧', names: window.DehesaRegionNames.UK, map: 'DEHESA_UK_REGIONS', country: ['United Kingdom', 'Reino Unido', 'Royaume-Uni', 'Regno Unito'], kind: ['Region', 'Región', 'Région', 'Regione'], kinds: ['regions', 'regiones', 'régions', 'regioni'], profile: 'paises.html?c=UK' },
    UY: { flag: '🇺🇾', names: window.DehesaRegionNames.UY, map: 'DEHESA_UY_DEPTS', country: ['Uruguay', 'Uruguay', 'Uruguay', 'Uruguay'], kind: ['Department', 'Departamento', 'Département', 'Dipartimento'], kinds: ['departments', 'departamentos', 'départements', 'dipartimenti'], profile: 'paises.html?c=UY' },
    AR: { flag: '🇦🇷', names: window.DehesaRegionNames.AR, map: 'DEHESA_AR_PROVINCES', country: ['Argentina', 'Argentina', 'Argentine', 'Argentina'], kind: ['Province', 'Provincia', 'Province', 'Provincia'], kinds: ['provinces', 'provincias', 'provinces', 'province'], profile: 'paises.html?c=AR' },
    DK: { flag: '🇩🇰', names: DK, map: 'DEHESA_DK_REGIONS', country: ['Denmark', 'Dinamarca', 'Danemark', 'Danimarca'], kind: ['Region', 'Región', 'Région', 'Regione'], kinds: ['regions', 'regiones', 'régions', 'regioni'], profile: 'paises.html?c=DK' },
    NL: { flag: '🇳🇱', names: NL, map: 'DEHESA_NL_PROVINCES', country: ['Netherlands', 'Países Bajos', 'Pays-Bas', 'Paesi Bassi'], kind: ['Province', 'Provincia', 'Province', 'Provincia'], kinds: ['provinces', 'provincias', 'provinces', 'province'], profile: 'paises.html?c=NL' },
    AT: { flag: '🇦🇹', names: AT, map: 'DEHESA_AT_LAENDER', country: ['Austria', 'Austria', 'Autriche', 'Austria'], kind: ['State (Land)', 'Estado federado (Land)', 'Land', 'Land'], kinds: ['federal states', 'estados federados', 'Länder', 'Länder'], profile: 'paises.html?c=AT' },
    ES: { flag: '🇪🇸', names: ES, map: 'DEHESA_ES_CCAA', country: ['Spain', 'España', 'Espagne', 'Spagna'], kind: ['Autonomous community', 'Comunidad autónoma', 'Communauté autonome', 'Comunità autonoma'], kinds: ['autonomous communities', 'comunidades autónomas', 'communautés autonomes', 'comunità autonome'], profile: 'paises.html?c=ES' }
  };
  var T = {
    es: { sub: 'Lo que publican las fuentes oficiales para esta región. Lo que no hay se indica; nada se rellena ni se estima.', home: 'Perfil de país', pick: 'Elegir', mapAlt: 'Mapa. Pulsa una región para abrir su perfil.', missing: 'Todavía sin dato de esta región', missingHint: 'Los datos de estas áreas no se publican para esta región o aún no los tenemos:', loading: 'Cargando…', unknown: 'No conocemos esta región. Elige una en el mapa.',
      drought: 'Sequía', droughtSub: 'Porcentaje de la superficie de la región en cada clase (acumulativo: «moderada o peor» incluye severa, extrema y excepcional).', d0: 'Seco o peor', d1: 'Moderada o peor', d2: 'Severa o peor', d3: 'Extrema o peor', d4: 'Excepcional', week: 'Semana del', month: 'Mes de', trend: 'Evolución', d1n: 'Moderada o peor', d3n: 'Extrema o peor',
      crops: 'Cultivos', cropsSub: 'Superficie cosechada, rendimiento y producción del último año publicado (USDA NASS). Unidades de EE. UU., tal como las publica la fuente. Si el año aún no ha terminado, las cifras son previsiones de la fuente.', crop: 'Cultivo', area: 'Superficie cosechada', yield: 'Rendimiento', prod: 'Producción', year: 'Año',
      cattle: 'Ganado vacuno en cebaderos', cattleSub: 'Existencias en cebaderos de 1.000 o más cabezas (USDA NASS, informe mensual).', onfeed: 'En cebadero', yago: 'Hace un año', prevm: 'Mes anterior', vsya: 'frente al año anterior', kh: 'miles de cabezas', asof: 'a',
      bids: 'Precios locales de granos', bidsSub: 'Ofertas de compra al contado en los mercados del estado (USDA AMS), último día con dato.', commodity: 'Producto', range: 'Rango entre mercados', mkts: 'mercados', more: 'Ver el detalle por mercado',
      fert: 'Fertilizantes', fertSub: 'Precio medio al por menor en el estado (USDA AMS, informes de costes de producción).', product: 'Producto', price: 'Precio', yoyl: 'Hace un año', date: 'Fecha', usdt: 'USD por tonelada corta',
      tax: 'Impuesto', taxSub: 'Impuesto estatal sobre las ventas (tipo general, sin impuestos locales).', rate: 'Tipo estatal', nostate: 'Sin impuesto estatal sobre las ventas', taxCalc: 'Usarlo en la calculadora',
      cacrops: 'Cultivos', cacropsSub: 'Superficie, rendimiento y producción del último año publicado (Statistics Canada, sistema métrico). Si el año aún no ha terminado, las cifras son previsiones de la fuente.', seeded: 'Superficie sembrada', shareCa: 'Peso en Canadá', farmPrice: 'Precio en finca', kha: 'miles de ha', kt: 'miles de t', kgha: 'kg/ha', cadt: 'CAD/t',
      lvst: 'Ganado', lvstSub: 'Existencias a 1 de enero y 1 de julio (Statistics Canada), miles de cabezas.', head: 'Existencias', per: 'Fecha', yoyc: 'Mismo mes, año anterior', cattleN: 'Vacuno', hogsN: 'Porcino', sheepN: 'Ovino',
      inc: 'Renta agraria', incSub: 'Cuentas agrarias de la provincia (Statistics Canada), millones de dólares canadienses, anual.', netInc: 'Renta neta', cashRec: 'Ingresos en efectivo', opExp: 'Gastos de explotación', netCash: 'Renta neta en efectivo', depr: 'Amortización',
      recCrop: 'Cultivos', recLv: 'Ganadería y productos',
      rec: 'Ingresos por producto', recSub: 'Ingresos en efectivo de las explotaciones por producto (Statistics Canada), millones de dólares canadienses, último año. Los nombres de los productos son los que publica la fuente, en inglés.', prevY: 'Año anterior', terr: 'Statistics Canada no publica estas tablas para los territorios.',
      costs: 'Costes de las explotaciones', costsSub: 'Gastos de explotación por partida, Statistics Canada (millones de dólares canadienses, anual).', item: 'Partida', total: 'Total de gastos', share: 'del total', cad: 'M CAD',
      prices: 'Precios de referencia', pricesSub: 'Productos cuya provincia de referencia es esta (Statistics Canada, mensual) y las ofertas semanales de Alberta Agriculture.', unit: 'Unidad', vs: 'Variación',
      fuel: 'Combustible', fuelSub: 'Precio al consumidor por ciudad (Statistics Canada, mensual), centavos de dólar canadiense por litro.', city: 'Ciudad', fuelkind: 'Combustible', note: 'Fuente' },
    en: { sub: 'What the official sources publish for this region. Anything missing is stated; nothing is filled in or estimated.', home: 'Country profile', pick: 'Choose', mapAlt: 'Map. Select a region to open its profile.', missing: 'No data for this region yet', missingHint: 'Data for these areas is not published for this region or we do not have it yet:', loading: 'Loading…', unknown: 'We do not know this region. Pick one on the map.',
      drought: 'Drought', droughtSub: 'Share of the region’s area in each class (cumulative: “moderate or worse” includes severe, extreme and exceptional).', d0: 'Dry or worse', d1: 'Moderate or worse', d2: 'Severe or worse', d3: 'Extreme or worse', d4: 'Exceptional', week: 'Week of', month: 'Month of', trend: 'Trend', d1n: 'Moderate or worse', d3n: 'Extreme or worse',
      crops: 'Crops', cropsSub: 'Harvested area, yield and production for the latest published year (USDA NASS). U.S. units, as published by the source. If the year is not over yet, figures are the source’s forecasts.', crop: 'Crop', area: 'Harvested area', yield: 'Yield', prod: 'Production', year: 'Year',
      cattle: 'Cattle on feed', cattleSub: 'Inventory in feedlots of 1,000 head or more (USDA NASS, monthly report).', onfeed: 'On feed', yago: 'A year ago', prevm: 'Previous month', vsya: 'vs. a year earlier', kh: 'thousand head', asof: 'as of',
      bids: 'Local grain prices', bidsSub: 'Cash bids at the state’s markets (USDA AMS), latest day with data.', commodity: 'Commodity', range: 'Range across markets', mkts: 'markets', more: 'See the market-by-market detail',
      fert: 'Fertilizers', fertSub: 'Average retail price in the state (USDA AMS, production cost reports).', product: 'Product', price: 'Price', yoyl: 'A year ago', date: 'Date', usdt: 'USD per short ton',
      tax: 'Tax', taxSub: 'State sales tax (general rate, excluding local taxes).', rate: 'State rate', nostate: 'No state sales tax', taxCalc: 'Use it in the calculator',
      cacrops: 'Crops', cacropsSub: 'Area, yield and production for the latest published year (Statistics Canada, metric). If the year is not over yet, figures are the source’s forecasts.', seeded: 'Seeded area', shareCa: 'Share of Canada', farmPrice: 'Farm price', kha: 'thousand ha', kt: 'thousand t', kgha: 'kg/ha', cadt: 'CAD/t',
      lvst: 'Livestock', lvstSub: 'Inventories at 1 January and 1 July (Statistics Canada), thousand head.', head: 'Inventory', per: 'Date', yoyc: 'Same date, last year', cattleN: 'Cattle', hogsN: 'Hogs', sheepN: 'Sheep',
      inc: 'Farm income', incSub: 'Provincial farm accounts (Statistics Canada), million Canadian dollars, annual.', netInc: 'Net income', cashRec: 'Cash receipts', opExp: 'Operating expenses', netCash: 'Net cash income', depr: 'Depreciation',
      recCrop: 'Crops', recLv: 'Livestock and products',
      rec: 'Receipts by product', recSub: 'Farm cash receipts by product (Statistics Canada), million Canadian dollars, latest year. Product names are as published by the source.', prevY: 'Previous year', terr: 'Statistics Canada does not publish these tables for the territories.',
      costs: 'Farm costs', costsSub: 'Farm operating expenses by item, Statistics Canada (million Canadian dollars, annual).', item: 'Item', total: 'Total expenses', share: 'of total', cad: 'M CAD',
      prices: 'Reference prices', pricesSub: 'Products whose reference province is this one (Statistics Canada, monthly) and weekly Alberta Agriculture bids.', unit: 'Unit', vs: 'Change',
      fuel: 'Fuel', fuelSub: 'Consumer price by city (Statistics Canada, monthly), Canadian cents per litre.', city: 'City', fuelkind: 'Fuel', note: 'Source' },
    fr: { sub: 'Ce que publient les sources officielles pour cette région. Ce qui manque est indiqué ; rien n’est comblé ni estimé.', home: 'Profil du pays', pick: 'Choisir', mapAlt: 'Carte. Sélectionnez une région pour ouvrir son profil.', missing: 'Pas encore de données pour cette région', missingHint: 'Les données de ces domaines ne sont pas publiées pour cette région ou nous ne les avons pas encore :', loading: 'Chargement…', unknown: 'Région inconnue. Choisissez-en une sur la carte.',
      drought: 'Sécheresse', droughtSub: 'Part de la superficie de la région dans chaque classe (cumulatif : « modérée ou pire » inclut grave, extrême et exceptionnelle).', d0: 'Sec ou pire', d1: 'Modérée ou pire', d2: 'Grave ou pire', d3: 'Extrême ou pire', d4: 'Exceptionnelle', week: 'Semaine du', month: 'Mois de', trend: 'Évolution', d1n: 'Modérée ou pire', d3n: 'Extrême ou pire',
      crops: 'Cultures', cropsSub: 'Superficie récoltée, rendement et production de la dernière année publiée (USDA NASS). Unités américaines, telles que publiées. Si l’année n’est pas terminée, ce sont des prévisions de la source.', crop: 'Culture', area: 'Superficie récoltée', yield: 'Rendement', prod: 'Production', year: 'Année',
      cattle: 'Bovins en engraissement', cattleSub: 'Effectifs dans les parcs de 1 000 têtes ou plus (USDA NASS, rapport mensuel).', onfeed: 'En engraissement', yago: 'Il y a un an', prevm: 'Mois précédent', vsya: 'par rapport à l’an dernier', kh: 'milliers de têtes', asof: 'au',
      bids: 'Prix locaux des céréales', bidsSub: 'Offres d’achat au comptant sur les marchés de l’État (USDA AMS), dernier jour avec données.', commodity: 'Produit', range: 'Écart entre marchés', mkts: 'marchés', more: 'Voir le détail par marché',
      fert: 'Engrais', fertSub: 'Prix moyen de détail dans l’État (USDA AMS, rapports de coûts de production).', product: 'Produit', price: 'Prix', yoyl: 'Il y a un an', date: 'Date', usdt: 'USD par tonne courte',
      tax: 'Taxe', taxSub: 'Taxe de vente de l’État (taux général, hors taxes locales).', rate: 'Taux de l’État', nostate: 'Pas de taxe de vente d’État', taxCalc: 'L’utiliser dans le calculateur',
      cacrops: 'Cultures', cacropsSub: 'Superficie, rendement et production de la dernière année publiée (Statistique Canada, système métrique). Si l’année n’est pas terminée, ce sont des prévisions de la source.', seeded: 'Superficie ensemencée', shareCa: 'Part du Canada', farmPrice: 'Prix à la ferme', kha: 'milliers d’ha', kt: 'milliers de t', kgha: 'kg/ha', cadt: 'CAD/t',
      lvst: 'Élevage', lvstSub: 'Effectifs au 1er janvier et au 1er juillet (Statistique Canada), milliers de têtes.', head: 'Effectifs', per: 'Date', yoyc: 'Même date, an dernier', cattleN: 'Bovins', hogsN: 'Porcins', sheepN: 'Ovins',
      inc: 'Revenu agricole', incSub: 'Comptes agricoles de la province (Statistique Canada), millions de dollars canadiens, annuel.', netInc: 'Revenu net', cashRec: 'Recettes monétaires', opExp: 'Dépenses d’exploitation', netCash: 'Revenu net monétaire', depr: 'Amortissement',
      recCrop: 'Cultures', recLv: 'Élevage et produits',
      rec: 'Recettes par produit', recSub: 'Recettes monétaires agricoles par produit (Statistique Canada), millions de dollars canadiens, dernière année. Les noms des produits sont ceux de la source, en anglais.', prevY: 'Année précédente', terr: 'Statistique Canada ne publie pas ces tableaux pour les territoires.',
      costs: 'Coûts des exploitations', costsSub: 'Dépenses d’exploitation par poste, Statistique Canada (millions de dollars canadiens, annuel).', item: 'Poste', total: 'Total des dépenses', share: 'du total', cad: 'M CAD',
      prices: 'Prix de référence', pricesSub: 'Produits dont la province de référence est celle-ci (Statistique Canada, mensuel) et offres hebdomadaires d’Alberta Agriculture.', unit: 'Unité', vs: 'Variation',
      fuel: 'Carburant', fuelSub: 'Prix à la consommation par ville (Statistique Canada, mensuel), cents canadiens par litre.', city: 'Ville', fuelkind: 'Carburant', note: 'Source' },
    it: { sub: 'Ciò che pubblicano le fonti ufficiali per questa regione. Ciò che manca è indicato; nulla viene riempito o stimato.', home: 'Profilo del paese', pick: 'Scegli', mapAlt: 'Mappa. Seleziona una regione per aprire il suo profilo.', missing: 'Ancora nessun dato per questa regione', missingHint: 'I dati di queste aree non sono pubblicati per questa regione o non li abbiamo ancora:', loading: 'Caricamento…', unknown: 'Regione sconosciuta. Sceglierne una sulla mappa.',
      drought: 'Siccità', droughtSub: 'Quota della superficie della regione in ogni classe (cumulativo: «moderata o peggio» include severa, estrema ed eccezionale).', d0: 'Secco o peggio', d1: 'Moderata o peggio', d2: 'Severa o peggio', d3: 'Estrema o peggio', d4: 'Eccezionale', week: 'Settimana del', month: 'Mese di', trend: 'Andamento', d1n: 'Moderata o peggio', d3n: 'Estrema o peggio',
      crops: 'Colture', cropsSub: 'Superficie raccolta, resa e produzione dell’ultimo anno pubblicato (USDA NASS). Unità statunitensi, come pubblicate. Se l’anno non è concluso, sono previsioni della fonte.', crop: 'Coltura', area: 'Superficie raccolta', yield: 'Resa', prod: 'Produzione', year: 'Anno',
      cattle: 'Bovini in ingrasso', cattleSub: 'Consistenza negli allevamenti di 1.000 capi o più (USDA NASS, rapporto mensile).', onfeed: 'In ingrasso', yago: 'Un anno fa', prevm: 'Mese precedente', vsya: 'rispetto a un anno prima', kh: 'migliaia di capi', asof: 'al',
      bids: 'Prezzi locali dei cereali', bidsSub: 'Offerte di acquisto a pronti sui mercati dello Stato (USDA AMS), ultimo giorno con dati.', commodity: 'Prodotto', range: 'Intervallo tra mercati', mkts: 'mercati', more: 'Vedi il dettaglio per mercato',
      fert: 'Fertilizzanti', fertSub: 'Prezzo medio al dettaglio nello Stato (USDA AMS, rapporti sui costi di produzione).', product: 'Prodotto', price: 'Prezzo', yoyl: 'Un anno fa', date: 'Data', usdt: 'USD per tonnellata corta',
      tax: 'Imposta', taxSub: 'Imposta statale sulle vendite (aliquota generale, escluse le imposte locali).', rate: 'Aliquota statale', nostate: 'Nessuna imposta statale sulle vendite', taxCalc: 'Usala nel calcolatore',
      cacrops: 'Colture', cacropsSub: 'Superficie, resa e produzione dell’ultimo anno pubblicato (Statistics Canada, sistema metrico). Se l’anno non è concluso, sono previsioni della fonte.', seeded: 'Superficie seminata', shareCa: 'Quota del Canada', farmPrice: 'Prezzo in azienda', kha: 'migliaia di ha', kt: 'migliaia di t', kgha: 'kg/ha', cadt: 'CAD/t',
      lvst: 'Bestiame', lvstSub: 'Consistenze al 1° gennaio e al 1° luglio (Statistics Canada), migliaia di capi.', head: 'Consistenza', per: 'Data', yoyc: 'Stessa data, anno scorso', cattleN: 'Bovini', hogsN: 'Suini', sheepN: 'Ovini',
      inc: 'Reddito agricolo', incSub: 'Conti agricoli della provincia (Statistics Canada), milioni di dollari canadesi, annuale.', netInc: 'Reddito netto', cashRec: 'Ricavi in contanti', opExp: 'Spese di esercizio', netCash: 'Reddito netto in contanti', depr: 'Ammortamento',
      recCrop: 'Colture', recLv: 'Bestiame e prodotti',
      rec: 'Ricavi per prodotto', recSub: 'Ricavi in contanti delle aziende per prodotto (Statistics Canada), milioni di dollari canadesi, ultimo anno. I nomi dei prodotti sono quelli della fonte, in inglese.', prevY: 'Anno precedente', terr: 'Statistics Canada non pubblica queste tabelle per i territori.',
      costs: 'Costi delle aziende', costsSub: 'Spese di esercizio per voce, Statistics Canada (milioni di dollari canadesi, annuale).', item: 'Voce', total: 'Totale spese', share: 'del totale', cad: 'M CAD',
      prices: 'Prezzi di riferimento', pricesSub: 'Prodotti la cui provincia di riferimento è questa (Statistics Canada, mensile) e offerte settimanali di Alberta Agriculture.', unit: 'Unità', vs: 'Variazione',
      fuel: 'Carburante', fuelSub: 'Prezzo al consumo per città (Statistics Canada, mensile), centesimi di dollaro canadese al litro.', city: 'Città', fuelkind: 'Carburante', note: 'Fonte' }
  };
  var LBL = {
    crops: { 'CORN, GRAIN': ['Corn', 'Maíz', 'Maïs', 'Mais'], SOYBEANS: ['Soybeans', 'Soja', 'Soja', 'Soia'], WHEAT: ['Wheat', 'Trigo', 'Blé', 'Frumento'], BARLEY: ['Barley', 'Cebada', 'Orge', 'Orzo'], OATS: ['Oats', 'Avena', 'Avoine', 'Avena'], 'SORGHUM, GRAIN': ['Sorghum', 'Sorgo', 'Sorgho', 'Sorgo'], RICE: ['Rice', 'Arroz', 'Riz', 'Riso'], COTTON: ['Cotton', 'Algodón', 'Coton', 'Cotone'], HAY: ['Hay', 'Heno', 'Foin', 'Fieno'], PEANUTS: ['Peanuts', 'Cacahuetes', 'Arachides', 'Arachidi'] },
    fert: { amoniaco: ['Anhydrous ammonia', 'Amoníaco anhidro', 'Ammoniac anhydre', 'Ammoniaca anidra'], urea: ['Urea', 'Urea', 'Urée', 'Urea'], dap: ['DAP', 'DAP', 'DAP', 'DAP'], map: ['MAP', 'MAP', 'MAP', 'MAP'], potasa: ['Potash', 'Potasa', 'Potasse', 'Potassa'], uan: ['Liquid nitrogen (UAN)', 'Nitrógeno líquido (UAN)', 'Azote liquide (UAN)', 'Azoto liquido (UAN)'] },
    grain: { corn: ['Corn', 'Maíz', 'Maïs', 'Mais'], soybeans: ['Soybeans', 'Soja', 'Soja', 'Soia'], wheat: ['Wheat', 'Trigo', 'Blé', 'Frumento'], barley: ['Barley', 'Cebada', 'Orge', 'Orzo'], oats: ['Oats', 'Avena', 'Avoine', 'Avena'], sorghum: ['Sorghum', 'Sorgo', 'Sorgho', 'Sorgo'] },
    cacrop: { 'wheat-all': ['Wheat (all)', 'Trigo (total)', 'Blé (total)', 'Frumento (totale)'], 'wheat-durum': ['Durum wheat', 'Trigo duro', 'Blé dur', 'Frumento duro'], barley: ['Barley', 'Cebada', 'Orge', 'Orzo'], oats: ['Oats', 'Avena', 'Avoine', 'Avena'], 'rye-all': ['Rye', 'Centeno', 'Seigle', 'Segale'], 'canola-rapeseed': ['Canola', 'Canola (colza)', 'Canola', 'Canola'], 'corn-for-grain': ['Grain corn', 'Maíz grano', 'Maïs-grain', 'Mais da granella'], soybeans: ['Soybeans', 'Soja', 'Soja', 'Soia'], 'peas-dry': ['Dry peas', 'Guisantes secos', 'Pois secs', 'Piselli secchi'], lentils: ['Lentils', 'Lentejas', 'Lentilles', 'Lenticchie'], flaxseed: ['Flaxseed', 'Lino', 'Lin', 'Lino'], 'sunflower-seed': ['Sunflower seed', 'Girasol', 'Tournesol', 'Girasole'], 'mustard-seed': ['Mustard seed', 'Mostaza', 'Moutarde', 'Senape'], 'chick-peas': ['Chickpeas', 'Garbanzos', 'Pois chiches', 'Ceci'], 'canary-seed': ['Canary seed', 'Alpiste', 'Alpiste', 'Scagliola'] },
    calv: { 'total-cattle': ['Total cattle', 'Total vacuno', 'Total bovins', 'Totale bovini'], 'dairy-cows': ['Dairy cows', 'Vacas lecheras', 'Vaches laitières', 'Vacche da latte'], 'beef-cows': ['Beef cows', 'Vacas de carne', 'Vaches allaitantes', 'Vacche da carne'], 'calves-under-1-year': ['Calves under 1 year', 'Terneros menores de 1 año', 'Veaux de moins d’un an', 'Vitelli sotto 1 anno'], 'total-heifers': ['Heifers', 'Novillas', 'Génisses', 'Manze'], 'hogs-total': ['Total hogs', 'Total porcino', 'Total porcins', 'Totale suini'], 'sows-and-gilts-6-months-and-over': ['Sows and gilts', 'Cerdas y primalas', 'Truies et cochettes', 'Scrofe e scrofette'], 'sheep-and-lambs-total': ['Sheep and lambs', 'Ovejas y corderos', 'Moutons et agneaux', 'Pecore e agnelli'], ewes: ['Ewes', 'Ovejas', 'Brebis', 'Pecore'], 'lambs-for-marketing': ['Lambs for marketing', 'Corderos para mercado', 'Agneaux de marché', 'Agnelli da mercato'] },
    fuel: { diesel: ['Diesel', 'Diésel', 'Diesel', 'Diesel'], gasoline: ['Gasoline', 'Gasolina', 'Essence', 'Benzina'] }
  };
  var CACHE = {}, Q = (function () { var o = {}, s = location.search.replace(/^\?/, '').split('&'); s.forEach(function (p) { var k = p.split('='); if (k[0]) o[k[0]] = decodeURIComponent(k[1] || ''); }); return o; })();
  var ST = { c: (Q.c || 'US').toUpperCase(), r: (Q.r || '').toUpperCase() };
  function lang() { return window.DehesaShared && window.DehesaShared.getLang ? window.DehesaShared.getLang() : 'es'; }
  function li() { var i = L4[lang()]; return i == null ? 1 : i; }
  function tt() { return T[lang()] || T.es; }
  function esc(x) { return String(x == null ? '' : x).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function nf(v, d) { try { return v.toLocaleString(lang(), { minimumFractionDigits: d, maximumFractionDigits: d }); } catch (e) { return Number(v).toFixed(d); } }
  function dec(v) { return Math.abs(v) < 10 ? 2 : Math.abs(v) < 100 ? 1 : 0; }
  function ms(iso) { var p = iso.split('-'); return Date.UTC(+p[0], +p[1] - 1, +(p[2] || 1)); }
  function day(iso) { var p = iso.split('-'); try { return new Date(Date.UTC(+p[0], +p[1] - 1, +(p[2] || 1))).toLocaleDateString(lang(), p.length > 2 ? { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' } : { month: 'long', year: 'numeric', timeZone: 'UTC' }); } catch (e) { return iso; } }
  function pct(v) { return v == null ? '' : (v > 0 ? '+' : v < 0 ? '−' : '') + nf(Math.abs(v), 1) + ' %'; }
  function get(url) { if (!CACHE[url]) CACHE[url] = fetch(url).then(function (r) { if (!r.ok) throw new Error(url); return r.json(); }).catch(function () { return null; }); return CACHE[url]; }
  function nm(cfg, id, idx) { var s = cfg.names[id]; if (!s) return id; var p = s.split('|'); return p[idx != null ? idx : li()] || p[0]; }
  function nameEn(cfg, id) { return cfg.names[id].split('|')[0]; }
  function card(title, sub, body, src) { return '<section class="di-card" style="padding:16px 18px;margin-top:14px"><h2 class="cof-h2" style="margin:0 0 4px">' + esc(title) + '</h2>' + (sub ? '<p class="di-movers-hint" style="margin:0 0 10px">' + esc(sub) + '</p>' : '') + body + (src || '') + '</section>'; }
  function cite(id, period, note) { var o = {}; if (period) o.period = period; if (note) o.note = note; return window.DICite && window.DICite.html ? window.DICite.html(id, o) : ''; }
  var TH = 'padding:8px 6px;', TD = 'padding:7px 6px;border-top:1px solid var(--border);';
  function table(heads, rows, min) { return '<div style="overflow-x:auto"><table style="border-collapse:collapse;width:100%;min-width:' + (min || 460) + 'px;font-size:13.5px"><tr style="font-size:11px;font-weight:700;color:var(--text-faint);text-align:left">' + heads.map(function (h, i) { return '<th style="' + TH + (i ? 'text-align:right' : '') + '">' + esc(h) + '</th>'; }).join('') + '</tr>' + rows.map(function (r) { return '<tr' + (r.sep ? ' style="border-top:2px solid var(--border)"' : '') + '>' + r.map(function (c, i) { return '<td style="' + TD + (i ? 'text-align:right;font-variant-numeric:tabular-nums' : '') + '">' + c + '</td>'; }).join('') + '</tr>'; }).join('') + '</table></div>'; }

  /* ---------- bloques EE. UU. ---------- */
  function usDrought(x) {
    return get('data/drought.json').then(function (d) {
      var rows = d && d.states && d.states[x.r]; if (!rows || !rows.length) return null; var t = tt(), l = rows[rows.length - 1];
      var cells = [[t.d1, l[2]], [t.d2, l[3]], [t.d3, l[4]], [t.d4, l[5]], [t.d0, l[1]]];
      var body = '<p class="di-movers-hint" style="margin:0 0 8px">' + esc(t.week) + ' ' + esc(day(l[0])) + '</p>' + '<div style="display:flex;gap:10px;flex-wrap:wrap">' + cells.map(function (c, i) { return '<div style="flex:1;min-width:110px"><div style="font-size:12px;color:var(--text-faint)">' + esc(c[0]) + '</div><div style="font-size:22px;font-weight:700">' + nf(c[1], 1) + ' %</div></div>'; }).join('') + '</div>';
      var a = [], b = []; rows.forEach(function (r) { a.push({ x: ms(r[0]), y: r[2], l: r[0] }); b.push({ x: ms(r[0]), y: r[4], l: r[0] }); });
      body += window.DehesaChart.render({ series: [{ name: t.d1n, color: '#e08a3a', pts: a }, { name: t.d3n, color: '#b03a2e', pts: b }], xMode: 'time', yMin: 0, yMax: 100, yTitle: '%', aria: t.drought + ' ' + nm(C.US, x.r), vFmt: function (v) { return nf(v, 1) + ' %'; }, yFmt: function (v) { return nf(v, 0); } });
      return card(t.drought, t.droughtSub, body, cite('us_drought_monitor', l[0].slice(0, 7)));
    });
  }
  function usCrops(x) {
    return get('data/nass-crops.json').then(function (d) {
      if (!d || !d.series) return null; var t = tt(), by = {};
      Object.keys(d.series).forEach(function (k) {
        var s = d.series[k], i = k.indexOf(' - '), crop = k.slice(0, i), st = k.slice(i + 3); if (!LBL.crops[crop] || !s.s || !s.s[x.r]) return;
        var kind = st === 'ACRES HARVESTED' ? 'area' : /^YIELD, MEASURED IN/.test(st) ? 'yield' : /^PRODUCTION, MEASURED IN/.test(st) && !/\$|PCT/.test(st) ? 'prod' : null; if (!kind) return;
        var pts = s.s[x.r].filter(function (p) { return p[1] != null && p[1] > 0; }); if (!pts.length) return;
        by[crop] = by[crop] || {}; by[crop][kind] = { pts: pts, unit: st.replace(/^.*MEASURED IN /, '').toLowerCase() };
      });
      var rows = Object.keys(by).map(function (crop) {
        var o = by[crop], yr = 0; ['area', 'yield', 'prod'].forEach(function (k) { if (o[k]) yr = Math.max(yr, +o[k].pts[o[k].pts.length - 1][0]); });
        var cell = function (k, u) { var e = o[k]; if (!e) return '<span style="color:var(--text-faint)">—</span>'; var p = e.pts[e.pts.length - 1]; if (+p[0] !== yr) return '<span style="color:var(--text-faint)">—</span>'; return nf(p[1], dec(p[1])) + ' <span style="color:var(--text-faint);font-size:12px">' + esc(u || e.unit) + '</span>'; };
        return { crop: crop, yr: yr, a: (o.area && +o.area.pts[o.area.pts.length - 1][0] === yr) ? o.area.pts[o.area.pts.length - 1][1] : null, cells: [esc(LBL.crops[crop][li()]), cell('area', 'acres'), cell('yield'), cell('prod'), String(yr)] };
      }).filter(function (r) { return r.yr >= 2020; }).sort(function (a, b) { return a.cells[0] < b.cells[0] ? -1 : 1; });
      if (!rows.length) return null;
      var soU = medalSort(rows, rows.map(function (r) { return r.a; })); rows = soU.items; var rkU = soU.rk;
      return card(t.crops, t.cropsSub, table([t.crop, t.area, t.yield, t.prod, t.year], rows.map(function (r, i) { var c0 = r.cells.slice(); c0[0] = rankTag(rkU[i], i + 1) + c0[0]; return c0; }), 560) + medalNote('area'), cite('usda_nass'));
    });
  }
  function usCattle(x) {
    return get('data/cattle-on-feed.json').then(function (d) {
      if (!d || !d.reports || !d.reports.length) return null; var r = d.reports[d.reports.length - 1], en = nameEn(C.US, x.r), t = tt(), s = null;
      (r.states || []).forEach(function (q) { if (q.state === en) s = q; }); if (!s) return null;
      var body = '<p class="di-movers-hint" style="margin:0 0 8px">' + esc(t.asof) + ' ' + esc(day(r.inventoryDate)) + ' · ' + esc(t.kh) + '</p><div style="display:flex;gap:10px;flex-wrap:wrap"><div style="flex:1;min-width:130px"><div style="font-size:12px;color:var(--text-faint)">' + esc(t.onfeed) + '</div><div style="font-size:22px;font-weight:700">' + nf(s.current, 0) + '</div><div class="di-movers-hint" style="margin:0">' + esc(pct(s.pctYearAgo - 100)) + ' ' + esc(t.vsya) + '</div></div><div style="flex:1;min-width:130px"><div style="font-size:12px;color:var(--text-faint)">' + esc(t.yago) + '</div><div style="font-size:22px;font-weight:700">' + nf(s.yearAgo, 0) + '</div></div><div style="flex:1;min-width:130px"><div style="font-size:12px;color:var(--text-faint)">' + esc(t.prevm) + '</div><div style="font-size:22px;font-weight:700">' + nf(s.prevMonth, 0) + '</div></div></div>';
      return card(t.cattle, t.cattleSub, body, cite('usda_nass', r.inventoryDate.slice(0, 7)));
    });
  }
  function usBids(x) {
    return get('data/us-cash-bids/manifest.json').then(function (m) {
      var st = m && m.states && m.states[x.r]; if (!st) return null; var t = tt(), ks = Object.keys(st.commodities);
      return Promise.all(ks.map(function (k) { return get('data/us-cash-bids/' + st.commodities[k].shard); })).then(function (sh) {
        var rows = [];
        ks.forEach(function (k, i) {
          var d = sh[i]; if (!d || !d.series) return; var last = ''; d.series.forEach(function (s) { if (s.date > last) last = s.date; });
          var v = d.series.filter(function (s) { return s.date === last && s.avg != null && /^(LIVE|FRESH|EXPECTED_DELAY)$/.test(s.freshness); }).map(function (s) { return s.avg; }); if (!v.length) return;
          var lo = Math.min.apply(null, v), hi = Math.max.apply(null, v), u = d.series[0].unit || '';
          rows.push([esc((LBL.grain[k] || [m.commodities[k] ? m.commodities[k].name : k])[li()] || k), lo === hi ? nf(lo, 2) : nf(lo, 2) + ' – ' + nf(hi, 2), esc('USD/' + u), esc(day(last)), String(v.length)]);
        });
        if (!rows.length) return null;
        var body = table([t.commodity, t.range, '', t.date, t.mkts], rows, 520) + '<p class="di-movers-hint" style="margin:8px 0 0"><a href="precios-locales.html">' + esc(t.more) + ' →</a></p>';
        return card(t.bids, t.bidsSub, body, cite('usda_ams_mars'));
      });
    });
  }
  /* Fertilizantes del estado: precios al por menor de USDA AMS (solo donde AMS publica un informe estatal) y, para los 50 estados, el gasto de las explotaciones en fertilizantes, cal y enmiendas (USDA ERS, Farm Income and Wealth Statistics; es gasto en dólares, no precio ni toneladas). */
  var FERTX = {
    es: { h: 'Gasto en fertilizantes', s: 'Lo que gastan las explotaciones del estado en fertilizantes, cal y enmiendas del suelo (USDA ERS, Farm Income and Wealth Statistics), millones de dólares corrientes. Es gasto, no precio ni cantidad. El último año puede ser una previsión de ERS. La cuota sobre los gastos de producción la calcula Dehesa Index.', yr: 'Año', sp: 'Gasto (M USD)', sh: 'Cuota de los gastos de producción', yy: 'Frente al año anterior', fc: 'previsión' },
    en: { h: 'Fertilizer spending', s: 'What the state’s farms spend on fertilizer, lime and soil conditioners (USDA ERS, Farm Income and Wealth Statistics), million current dollars. It is spending, not price or quantity. The latest year may be an ERS forecast. The share of production expenses is calculated by Dehesa Index.', yr: 'Year', sp: 'Spending (USD M)', sh: 'Share of production expenses', yy: 'Vs previous year', fc: 'forecast' },
    fr: { h: 'Dépenses en engrais', s: 'Ce que les exploitations de l’État dépensent en engrais, chaux et amendements (USDA ERS, Farm Income and Wealth Statistics), millions de dollars courants. Ce sont des dépenses, pas un prix ni une quantité. La dernière année peut être une prévision de l’ERS. La part des dépenses de production est calculée par Dehesa Index.', yr: 'Année', sp: 'Dépenses (M USD)', sh: 'Part des dépenses de production', yy: 'Par rapport à l’année précédente', fc: 'prévision' },
    it: { h: 'Spesa per fertilizzanti', s: 'Ciò che le aziende dello Stato spendono in fertilizzanti, calce e ammendanti (USDA ERS, Farm Income and Wealth Statistics), milioni di dollari correnti. È spesa, non prezzo né quantità. L’ultimo anno può essere una previsione dell’ERS. La quota sulle spese di produzione è calcolata da Dehesa Index.', yr: 'Anno', sp: 'Spesa (M USD)', sh: 'Quota delle spese di produzione', yy: 'Rispetto all’anno precedente', fc: 'previsione' }
  };
  function usFert(x) {
    return Promise.all([get('data/us-fertilizers.json'), get('data/us-states/' + x.r + '.json')]).then(function (a) {
      var d = a[0], S = a[1] && a[1].series, en = nameEn(C.US, x.r), t = tt(), f = FERTX[lang()] || FERTX.es, rows = [], body = '', src = '';
      if (d && d.products) d.products.forEach(function (p) { p.states.forEach(function (s) { if (s.state === en) rows.push([esc((LBL.fert[p.id] || [p.id, p.id, p.id, p.id])[li()]) + ' <span style="color:var(--text-faint);font-size:12px">' + esc(s.spec) + '</span>', nf(s.avg, 0), s.yoy != null ? nf(s.yoy, 0) : '—', esc(day(s.date))]); }); });
      if (rows.length) { body += table([t.product, t.price, t.yoyl, t.date], rows, 520); src = cite('usda_ams_mars'); }
      var F = S && S.ers_fert_expense, E = S && S.ers_expenses;
      if (F && F.points && F.points.length > 1) {
        var pts = F.points.slice(-6).reverse(), ex = {}; ((E && E.points) || []).forEach(function (p) { ex[p[0]] = p[1]; });
        var prev = {}; F.points.forEach(function (p) { prev[p[0]] = p[1]; });
        var last = F.points[F.points.length - 1][0], now = new Date().getFullYear();
        var fr = pts.map(function (p) { var v = p[1], b = prev[String(+p[0] - 1)], e = ex[p[0]]; return [esc(p[0]) + (+p[0] >= now ? ' <span style="color:var(--text-faint);font-size:12px">(' + esc(f.fc) + ')</span>' : ''), nf(v / 1e3, v >= 1e5 ? 0 : 1), e ? nf(v / e * 100, 1) + ' %' : '—', b ? esc(pct((v / b - 1) * 100)) : '—']; });
        body += (rows.length ? '<h3 style="margin:14px 0 4px;font-size:14px">' + esc(f.h) + '</h3><p class="di-movers-hint" style="margin:0 0 6px">' + esc(f.s) + '</p>' : '') + table([f.yr, f.sp, f.sh, f.yy], fr, 480);
        src += ' ' + cite('usda_ers', String(last));
      }
      if (!body) return null;
      return card(t.fert, rows.length ? t.fertSub + ' ' + t.usdt + '.' : f.s, body, src);
    });
  }
  function usTax(x) {
    return get('data/other-tax.json').then(function (d) {
      var s = d && d.us && d.us.states && d.us.states[x.r]; if (!s) return null; var t = tt();
      var body = '<div style="font-size:22px;font-weight:700">' + (s.noStateSalesTax ? esc(t.nostate) : nf(s.rate, 2) + ' %') + '</div><p class="di-movers-hint" style="margin:6px 0 0">' + esc(d.us.name + ' · ' + (d.us.source ? d.us.source.name : '')) + '. <a href="calculadora.html">' + esc(t.taxCalc) + ' →</a></p>';
      return card(t.tax, t.taxSub, body, '');
    });
  }
  /* ---------- bloques Canadá ---------- */
  function caDrought(x) {
    return get('data/canada-drought.json').then(function (d) {
      var p = d && d.provinces && d.provinces[x.r]; if (!p) return null; var t = tt(), n = d.periods.length - 1, l = p.v[n];
      var cells = [[t.d1, l[1]], [t.d2, l[2]], [t.d3, l[3]], [t.d4, l[4]], [t.d0, l[0]]];
      var body = '<p class="di-movers-hint" style="margin:0 0 8px">' + esc(t.month) + ' ' + esc(day(d.asOf.slice(0, 7))) + '</p><div style="display:flex;gap:10px;flex-wrap:wrap">' + cells.map(function (c) { return '<div style="flex:1;min-width:110px"><div style="font-size:12px;color:var(--text-faint)">' + esc(c[0]) + '</div><div style="font-size:22px;font-weight:700">' + nf(c[1], 1) + ' %</div></div>'; }).join('') + '</div>';
      var a = [], b = []; d.periods.forEach(function (q, i) { a.push({ x: ms(q), y: p.v[i][1], l: q }); b.push({ x: ms(q), y: p.v[i][3], l: q }); });
      body += window.DehesaChart.render({ series: [{ name: t.d1n, color: '#e08a3a', pts: a }, { name: t.d3n, color: '#b03a2e', pts: b }], xMode: 'time', yMin: 0, yMax: 100, yTitle: '%', aria: t.drought + ' ' + nm(C.CA, x.r), vFmt: function (v) { return nf(v, 1) + ' %'; }, yFmt: function (v) { return nf(v, 0); } });
      return card(t.drought, t.droughtSub + ' ' + (lang() === 'es' ? 'Es la superficie total de la provincia, no solo la agrícola.' : lang() === 'fr' ? 'C’est la superficie totale de la province, pas seulement agricole.' : lang() === 'it' ? 'È la superficie totale della provincia, non solo quella agricola.' : 'This is the province’s total area, not only farmland.'), body, cite('aafc_drought', d.asOf.slice(0, 7)));
    });
  }
  var EXP_L = { total: ['Total expenses', 'Total de gastos', 'Total des dépenses', 'Totale spese'], interest: ['Interest', 'Intereses', 'Intérêts', 'Interessi'], 'machinery-fuel': ['Machinery fuel', 'Combustible de maquinaria', 'Carburant des machines', 'Carburante macchinari'], feed: ['Feed', 'Piensos', 'Aliments du bétail', 'Mangimi'], 'fertiliser-and-lime': ['Fertiliser and lime', 'Fertilizantes y cal', 'Engrais et chaux', 'Fertilizzanti e calce'] };
  function caCosts(x) {
    var slug = CA_SLUG[x.r]; if (!slug) return Promise.resolve(null);
    return get('data/catalog/CA.json').then(function (d) {   // catalogo del pais (220 KB): mismos id, etiqueta, ultimo valor y periodo que el monolito canada-stats.json (1,5 MB)
      var S = d && d.series; if (!S) return null; var t = tt(), tot = null, rows = [], per = null;
      var cv = [];
      S.forEach(function (s) { if (s.id.indexOf('ca-exp-' + slug + '-') !== 0) return; var k = s.id.slice(('ca-exp-' + slug + '-').length); if (k === 'total-expenses') { tot = s; per = s.latestPeriod; } });
      if (!tot) return null;
      S.forEach(function (s) { if (s.id.indexOf('ca-exp-' + slug + '-') !== 0) return; var k = s.id.slice(('ca-exp-' + slug + '-').length); if (k === 'total-expenses' || !EXP_L[k]) return; rows.push([esc(EXP_L[k][li()]), nf(s.latest, 0), nf(s.latest / tot.latest * 100, 1) + ' %', esc(s.latestPeriod)]); cv.push(s.latest); });
      rows.unshift(['<b>' + esc(t.total) + '</b>', '<b>' + nf(tot.latest, 0) + '</b>', '', esc(per)]); cv.unshift(null);
      var rkC = rankRows(rows, cv, 'value', function (i) { return i === 0; });
      return card(t.costs, t.costsSub, table([t.item, t.cad, t.share, t.year], rkC.rows, 460) + rkC.note, cite('statcan', per));
    });
  }
  function caPrices(x) {
    return get('data/prices/latest/ca.json').then(function (d) {   // fragmento por region (el monolito data/latest.json no se descarga)
      if (!d || !d.observations) return null; var t = tt(), N = (window.DehesaData && window.DehesaData.NAMES && window.DehesaData.NAMES[lang()]) || {}, en = nameEn(C.CA, x.r), rows = [];
      d.observations.forEach(function (o) { if (o.region !== 'ca' || o.province !== en || o.value == null) return; rows.push([esc(N[o.product] || o.product), nf(o.value, dec(o.value)) + ' <span style="color:var(--text-faint);font-size:12px">' + esc(o.currency || 'CAD') + '/' + esc(o.unit) + '</span>', esc(pct(o.changePct)), esc(day(o.observationDate)), o.sourceId]); });
      if (!rows.length) return null; rows.sort(function (a, b) { return a[0] < b[0] ? -1 : 1; });
      var srcs = {}; rows.forEach(function (r) { srcs[r[4]] = 1; });
      return card(t.prices, t.pricesSub, table([t.product, t.price, t.vs, t.date], rows.map(function (r) { return r.slice(0, 4); }), 520), Object.keys(srcs).map(function (s) { return cite(s); }).join(''));
    });
  }
  function caFuel(x) {
    var cities = CA_CITY[x.r]; if (!cities) return Promise.resolve(null);
    return get('data/catalog/CA.json').then(function (d) {   // catalogo del pais (220 KB): mismos id, etiqueta, ultimo valor y periodo que el monolito canada-stats.json (1,5 MB)
      var S = d && d.series; if (!S) return null; var t = tt(), rows = [], per = '';
      S.forEach(function (s) { cities.forEach(function (c) { if (s.id.indexOf('ca-fuel-' + c + '-') !== 0) return; var k = /diesel/.test(s.id) ? 'diesel' : 'gasoline'; rows.push([esc(CA_CITY_N[c]), esc(LBL.fuel[k][li()]), nf(s.latest, 1), esc(day(s.latestPeriod))]); per = s.latestPeriod; }); });
      if (!rows.length) return null;
      return card(t.fuel, t.fuelSub, table([t.city, t.fuelkind, 'c/L', t.date], rows, 420), cite('statcan', per));
    });
  }
  function caProv(r) { return get('data/canada-provinces.json').then(function (d) { return d && d.provinces ? d : null; }); }
  function lastOf(a) { return a && a.length ? a[a.length - 1] : null; }
  function ptAt(a, p) { for (var i = 0; i < a.length; i++) if (a[i][0] === p) return a[i][1]; return null; }
  function caCrops(x) {
    return caProv().then(function (d) {
      var P = d && d.provinces[x.r], N = d && d.provinces.CA; if (!P || !P.crops) return null; var t = tt(), rows = [];
      Object.keys(P.crops).forEach(function (k) {
        var c = P.crops[k], pr = lastOf(c.prod); if (!pr) return; var yr = pr[0], nat = N && N.crops && N.crops[k] && N.crops[k].prod ? ptAt(N.crops[k].prod, yr) : null, g = function (tag) { return c[tag] ? ptAt(c[tag], yr) : null; }, f = function (v, d2) { return v == null ? '<span style="color:var(--text-faint)">—</span>' : nf(v, d2); };
        rows.push({ k: k, v: pr[1], cells: [esc(LBL.cacrop[k] ? LBL.cacrop[k][li()] : c.name), f(g('area'), 1), f(g('yield'), 0), f(pr[1], 1), nat ? nf(pr[1] / nat * 100, 1) + ' %' : '—', String(yr)] });
      });
      if (!rows.length) return null; rows.sort(function (a, b) { return b.v - a.v; });
      var soC = medalSort(rows, rows.map(function (q) { return q.v; }), function (i) { return rows[i].k !== 'wheat-durum' && !/^total/.test(rows[i].k || ''); }); rows = soC.items; var rkC = soC.rk;
      return card(t.cacrops, t.cacropsSub, table([t.crop, t.seeded + ' (' + t.kha + ')', t.yield + ' (' + t.kgha + ')', t.prod + ' (' + t.kt + ')', t.shareCa, t.year], rows.map(function (q, i) { var c0 = q.cells.slice(); c0[0] = rankTag(rkC[i], i + 1) + c0[0]; return c0; }), 560) + medalNote('prod'), cite('statcan'));
    });
  }
  function caLivestock(x) {
    return caProv().then(function (d) {
      var P = d && d.provinces[x.r]; if (!P) return null; var t = tt(), rows = [], lv = [];
      [['cattle', t.cattleN], ['hogs', t.hogsN], ['sheep', t.sheepN]].forEach(function (g) {
        var B = P[g[0]]; if (!B) return;
        Object.keys(B).forEach(function (k) { var s = B[k], l = lastOf(s.pts); if (!l) return; var py = (+l[0].slice(0, 4) - 1) + l[0].slice(4), ya = ptAt(s.pts, py); rows.push([esc(g[1] + ': ' + (LBL.calv[k] ? LBL.calv[k][li()] : s.name)), nf(l[1], dec(l[1])), esc(day(l[0])), ya == null ? '' : esc(pct((l[1] / ya - 1) * 100))]); lv.push(l[1]); });
      });
      if (!rows.length) return null;
      var rkL = rankRows(rows, lv, 'heads');
      return card(t.lvst, t.lvstSub, table([t.item, t.head, t.per, t.yoyc], rkL.rows, 520) + rkL.note, cite('statcan'));
    });
  }
  function caIncome(x) {
    return caProv().then(function (d) {
      var P = d && d.provinces[x.r]; if (!P || !P.income) return null; var t = tt(), I = P.income, keys = [['cash-receipts-total', t.cashRec, '#2f6b4a'], ['operating-expenses-after-rebates', t.opExp, '#b03a2e'], ['net-income-total', t.netInc, '#3a5f8a']];
      var any = keys.filter(function (k) { return I[k[0]]; }); if (!any.length) return null;
      var tbl = [['cash-receipts-total', t.cashRec], ['operating-expenses-after-rebates', t.opExp], ['net-cash-income', t.netCash], ['net-income-total', t.netInc]].filter(function (k) { return I[k[0]]; }).map(function (k) { var l = lastOf(I[k[0]].pts), pv = I[k[0]].pts.length > 1 ? I[k[0]].pts[I[k[0]].pts.length - 2] : null; return [esc(k[1]), nf(l[1], 0), pv ? esc(pct(pv[1] ? (l[1] / pv[1] - 1) * 100 : null)) : '', esc(l[0])]; });
      var ser = any.map(function (k) { return { name: k[1], color: k[2], pts: I[k[0]].pts.map(function (p) { return { x: Date.UTC(+p[0], 0, 1), y: p[1], l: p[0] }; }) }; });
      var ch = window.DehesaChart.render({ series: ser, xMode: 'time', yTitle: t.cad, aria: t.inc + ' ' + nm(C.CA, x.r), vFmt: function (v) { return nf(v, 0); }, yFmt: function (v) { return nf(v, 0); }, xFmt: function (v) { return new Date(v).getUTCFullYear(); } });
      return card(t.inc, t.incSub, table([t.item, t.cad, t.vs, t.year], tbl, 420) + ch, cite('statcan'));
    });
  }
  function caReceipts(x) {
    return caProv().then(function (d) {
      var P = d && d.provinces[x.r]; if (!P || !P.receipts) return null; var t = tt(), R = P.receipts, ks = Object.keys(R), tot = R['total-farm-cash-receipts'];
      var rows = ks.filter(function (k) { return !/^total-/.test(k); }).map(function (k) { var s = R[k], l = lastOf(s.pts), pv = s.pts.length > 1 ? s.pts[s.pts.length - 2][1] : null; return { v: l[1], l: l, pv: pv, name: s.name }; }).sort(function (a, b) { return b.v - a.v; }).slice(0, 12);
      if (!rows.length) return null; var tl = tot ? lastOf(tot.pts) : null;
      var soR = medalSort(rows, rows.map(function (q) { return q.v; })); rows = soR.items; var rkR = soR.rk; var body = table([t.item, t.cad, t.share, t.prevY, t.vs], rows.map(function (q, i) { return [rankTag(rkR[i], i + 1) + esc(q.name), nf(q.v, dec(q.v)), tl ? nf(q.v / tl[1] * 100, 1) + ' %' : '', q.pv == null ? '' : nf(q.pv, dec(q.pv)), q.pv ? esc(pct((q.v / q.pv - 1) * 100)) : '']; }), 560) + medalNote('value');
      return card(t.rec + (tl ? ' · ' + tl[0] : ''), t.recSub, (tl ? '<p style="margin:0 0 8px"><b>' + nf(tl[1], 0) + ' ' + esc(t.cad) + '</b>' + [['total-crop-receipts', t.recCrop], ['total-livestock-and-livestock-product-receipts', t.recLv]].map(function (z) { var e = R[z[0]], l2 = e && lastOf(e.pts); return l2 ? ' · ' + esc(z[1]) + ': ' + nf(l2[1], 0) : ''; }).join('') + '</p>' : '') + body, cite('statcan'));
    });
  }

  /* ---------- España: RECAN por comunidad autónoma ---------- */
  var TX = {
    es: { recan: 'Renta y costes de las explotaciones', recanSub: 'Red Contable Agraria Nacional (MAPA): valores medios por explotación en el último ejercicio publicado, para los tipos de explotación con más explotaciones representadas. Cada fila es la clase de dimensión económica con más explotaciones; las celdas confidenciales no se publican y nada se promedia entre clases.', rcType: 'Tipo de explotación', rcSize: 'Dimensión económica predominante', rcFarms: 'Explotaciones representadas', rcSample: 'Muestra', rcSau: 'SAU (ha)', rcOut: 'Producción bruta (€)', rcCost: 'Costes totales (€)', rcNet: 'Renta neta (€)', rcSubs: 'Subvenciones corrientes (€)', rcTotal: 'explotaciones representadas en las celdas publicadas', rcAll: 'Ver todas las variables, tipos y ejercicios', rcNote: 'Los nombres de los tipos y las clases son los del MAPA.' },
    en: { recan: 'Farm income and costs', recanSub: 'Spanish Farm Accountancy Data Network (MAPA): per-farm averages for the latest published year, for the farm types with the most farms represented. Each row is the economic-size class with the most farms; confidential cells are not published and nothing is averaged across classes.', rcType: 'Farm type', rcSize: 'Main economic size class', rcFarms: 'Farms represented', rcSample: 'Sample', rcSau: 'UAA (ha)', rcOut: 'Gross output (€)', rcCost: 'Total costs (€)', rcNet: 'Net income (€)', rcSubs: 'Current subsidies (€)', rcTotal: 'farms represented in the published cells', rcAll: 'See all variables, types and years', rcNote: 'Farm-type and size-class names are as published by MAPA, in Spanish.' },
    fr: { recan: 'Revenus et coûts des exploitations', recanSub: 'Réseau comptable agricole espagnol (MAPA) : moyennes par exploitation pour la dernière année publiée, pour les types d’exploitation les plus représentés. Chaque ligne est la classe de dimension économique comptant le plus d’exploitations ; les cellules confidentielles ne sont pas publiées et rien n’est moyenné entre classes.', rcType: 'Type d’exploitation', rcSize: 'Classe économique principale', rcFarms: 'Exploitations représentées', rcSample: 'Échantillon', rcSau: 'SAU (ha)', rcOut: 'Production brute (€)', rcCost: 'Coûts totaux (€)', rcNet: 'Revenu net (€)', rcSubs: 'Subventions courantes (€)', rcTotal: 'exploitations représentées dans les cellules publiées', rcAll: 'Voir toutes les variables, types et années', rcNote: 'Les noms des types et des classes sont ceux du MAPA, en espagnol.' },
    it: { recan: 'Reddito e costi delle aziende', recanSub: 'Rete contabile agraria spagnola (MAPA): valori medi per azienda nell’ultimo anno pubblicato, per i tipi di azienda con più aziende rappresentate. Ogni riga è la classe di dimensione economica con più aziende; le celle riservate non sono pubblicate e nulla viene mediato tra classi.', rcType: 'Tipo di azienda', rcSize: 'Classe economica principale', rcFarms: 'Aziende rappresentate', rcSample: 'Campione', rcSau: 'SAU (ha)', rcOut: 'Produzione lorda (€)', rcCost: 'Costi totali (€)', rcNet: 'Reddito netto (€)', rcSubs: 'Sussidi correnti (€)', rcTotal: 'aziende rappresentate nelle celle pubblicate', rcAll: 'Vedi tutte le variabili, i tipi e gli anni', rcNote: 'I nomi dei tipi e delle classi sono quelli del MAPA, in spagnolo.' }
  };
  Object.keys(TX).forEach(function (l) { Object.keys(TX[l]).forEach(function (k) { T[l][k] = TX[l][k]; }); });
  var RC_CCAA = { AN: 'Andalucía', AR: 'Aragón', AS: 'Principado de Asturias', CN: 'Canarias', CB: 'Cantabria', CL: 'Castilla y León', CM: 'Castilla-La Mancha', CT: 'Cataluña', EX: 'Extremadura', GA: 'Galicia', IB: 'Islas Baleares', RI: 'La Rioja', MD: 'Comunidad de Madrid', MC: 'Región de Murcia', NC: 'Comunidad Foral de Navarra', PV: 'País Vasco', VC: 'Comunidad Valenciana' };
  function esRecan(x) {
    return get('data/recan.json').then(function (D) {
      if (!D || !D.rows) return null; var t = tt(), ci = D.ccaa.indexOf(RC_CCAA[x.r]); if (ci < 0) return null;
      var vi = {}; D.vars.forEach(function (v, i) { vi[v[0]] = i; });
      var rows = D.rows.filter(function (r) { return r[1] === ci; }); if (!rows.length) return null;
      var yr = Math.max.apply(null, rows.map(function (r) { return r[0]; })); rows = rows.filter(function (r) { return r[0] === yr; });
      var by = {}; rows.forEach(function (r) { var b = by[r[2]] = by[r[2]] || { t: r[2], sum: 0, best: null }; b.sum += r[5] || 0; if (!b.best || (r[5] || 0) > (b.best[5] || 0)) b.best = r; });
      var list = Object.keys(by).map(function (k) { return by[k]; }).sort(function (a, b) { return b.sum - a.sum; }), tot = list.reduce(function (a, b) { return a + b.sum; }, 0);
      if (!list.length || !tot) return null;
      var cell = function (r, id) { var v = r[6][vi[id]]; return v == null ? '<span style="color:var(--text-faint)">—</span>' : nf(v, dec(v)); };
      var body = '<p style="margin:0 0 8px"><b>' + nf(tot, 0) + '</b> ' + esc(t.rcTotal) + ' · ' + D.years[yr] + '</p>' + table([t.rcType, t.rcFarms, t.rcSize, t.rcSample, t.rcSau, t.rcOut, t.rcCost, t.rcNet, t.rcSubs], list.slice(0, 8).map(function (b) {
        var ty = D.types[b.t], r = b.best;
        return [esc(ty[0] === ty[1] ? ty[0] : ty[1]), nf(b.sum, 0), esc(D.dims[r[3]]), r[4] != null ? nf(r[4], 0) : '—', cell(r, 'SE025'), cell(r, 'SE131'), cell(r, 'SE270'), cell(r, 'SE420'), cell(r, 'SE605')];
      }), 900) + '<p class="di-movers-hint" style="margin:8px 0 0">' + esc(t.rcNote) + ' <a href="recan.html">' + esc(t.rcAll) + '</a></p>';
      return card(t.recan, t.recanSub, body, cite('mapa_es', String(D.years[yr])));
    });
  }
  /* ---------- UE: datos regionales de Eurostat (España, Francia, Italia y Alemania) ---------- */
  var TE = {
    es: { eIdxT: 'Frente al año anterior', eIdxV: 'Volumen de la producción', eIdxP: 'Precio de la producción', eIdxN: 'Índices de Eurostat (año anterior = 100): el volumen mide cuánto se produjo a precios constantes; el precio, cuánto subieron o bajaron los precios de lo producido.', cmpIntro: "Entre las {n} regiones de {k} países con dato en {y}: puesto {a} en volumen y puesto {b} en precio (1.º = mayor subida).", cmpOpen: "Ver las {n} regiones de Europa", cmpCols: ["Región", "País", "Volumen", "Precio"], cmpNote: "Cambio frente al año anterior de la producción agraria total (índices de Eurostat). Todas las regiones están en el mismo año. Austria, Bélgica, Bulgaria, Portugal y Reino Unido no tienen índice regional en Eurostat.", eaa: 'Producción y renta agraria', eaaSub: 'Cuentas económicas de la agricultura de la región (Eurostat), millones de euros a precios corrientes. Último año publicado.', eaOut: 'Producción de la rama agraria', eaNote: 'Eurostat publica estas cuentas con uno o dos años de retraso. La suma de las regiones coincide con el total nacional de Eurostat', ec: 'Peso en el país', eaYoy: 'frente al año anterior', evolution: 'Evolución', eMeUr: 'M€', prodMix: 'De dónde viene la producción', item: 'Partida', val: 'Valor', shareOut: '% de la producción', yearL: 'Año',
      ercrops: 'Cultivos', ercropsSub: 'Superficie y producción de la región (Eurostat, estadísticas de cultivos). El rendimiento es producción dividida por superficie, calculado por Dehesa Index. En cultivos permanentes solo se publica la superficie principal.', areaH: 'Superficie', prodH: 'Producción', yieldH: 'Rendimiento', kha2: 'mil ha', kt2: 'mil t', tha: 't/ha', cropH: 'Cultivo', uaaLine: 'Superficie agraria útil', ofWhich: 'de ella',
      erlive: 'Ganado y leche', erliveSub: 'Efectivos de la región (Eurostat, miles de cabezas) y leche de vaca producida en granja (miles de toneladas).', animalH: 'Efectivos', headsH: 'Miles de cabezas', milkL: 'Leche de vaca en granja', ktL: 'mil t',
      erfarms: 'Explotaciones', erfarmsSub: 'Censo agrario de la UE (Eurostat): explotaciones, superficie, trabajo y producción estándar de la región.', holdings: 'Explotaciones', uaaH: 'SAU', avgSize: 'Tamaño medio', lsuH: 'Unidades ganaderas', awuH: 'Trabajo (UTA)', soH: 'Producción estándar', typeH: 'Tipo de explotación', chgH: 'Cambio desde', haH: 'ha', mEur: 'M€', stdOut: 'La producción estándar es una estimación del valor de la producción potencial.', since: 'desde',
      deprices: 'Precios de la leche y del ganado', depricesSub: 'Precios de la BLE para el grupo de Länder al que pertenece este Land: la BLE publica estos precios por grupos de Länder, no por Land.', group: 'Grupo publicado', kind: 'Tipo', pricesCt: 'ct/kg', per100: '€/100 kg canal', organic: 'ecológica', conv: 'convencional', milkStd: 'Leche, precio en granja estandarizado', date2: 'Fecha',
      euNote: 'Cifras de Eurostat; los rendimientos, los pesos y las sumas los calcula Dehesa Index. Eurostat no es responsable de esos cálculos.', frNote: ' (Francia: sin territorios de ultramar)' },
    en: { eIdxT: 'Against the previous year', eIdxV: 'Output volume', eIdxP: 'Output price', eIdxN: 'Eurostat indices (previous year = 100): volume measures how much was produced at constant prices; price, how much the prices of what was produced rose or fell.', cmpIntro: "Among the {n} regions in {k} countries with data for {y}: rank {a} for volume and rank {b} for price (1st = largest rise).", cmpOpen: "See all {n} regions in Europe", cmpCols: ["Region", "Country", "Volume", "Price"], cmpNote: "Change from the previous year in total agricultural output (Eurostat indices). All regions are for the same year. Austria, Belgium, Bulgaria, Portugal and the UK have no regional index in Eurostat.", eaa: 'Output and farm income', eaaSub: 'Economic accounts for agriculture for the region (Eurostat), million euro at current prices. Latest published year.', eaOut: 'Agricultural industry output', eaNote: 'Eurostat publishes these accounts one or two years late. The regions add up to Eurostat’s national total', ec: 'Share of the country', eaYoy: 'vs. a year earlier', evolution: 'Trend', eMeUr: 'M€', prodMix: 'Where the output comes from', item: 'Item', val: 'Value', shareOut: '% of output', yearL: 'Year',
      ercrops: 'Crops', ercropsSub: 'Area and production for the region (Eurostat crop statistics). Yield is production divided by area, computed by Dehesa Index. For permanent crops only the main area is published.', areaH: 'Area', prodH: 'Production', yieldH: 'Yield', kha2: 'thousand ha', kt2: 'thousand t', tha: 't/ha', cropH: 'Crop', uaaLine: 'Utilised agricultural area', ofWhich: 'of which',
      erlive: 'Livestock and milk', erliveSub: 'Animal numbers in the region (Eurostat, thousand head) and cow’s milk produced on farms (thousand tonnes).', animalH: 'Animals', headsH: 'Thousand head', milkL: 'Cow’s milk on farms', ktL: 'thousand t',
      erfarms: 'Farms', erfarmsSub: 'EU farm structure survey (Eurostat): holdings, land, labour and standard output of the region.', holdings: 'Holdings', uaaH: 'UAA', avgSize: 'Average size', lsuH: 'Livestock units', awuH: 'Labour (AWU)', soH: 'Standard output', typeH: 'Farm type', chgH: 'Change since', haH: 'ha', mEur: 'M€', stdOut: 'Standard output is an estimate of the value of potential production.', since: 'since',
      deprices: 'Milk and livestock prices', depricesSub: 'BLE prices for the group of Länder this Land belongs to: BLE publishes these prices by groups of Länder, not by Land.', group: 'Published group', kind: 'Type', pricesCt: 'ct/kg', per100: '€/100 kg carcass', organic: 'organic', conv: 'conventional', milkStd: 'Milk, standardised farm-gate price', date2: 'Date',
      euNote: 'Figures are Eurostat’s; yields, shares and sums are computed by Dehesa Index. Eurostat is not responsible for those calculations.', frNote: ' (France: excluding overseas territories)' },
    fr: { eIdxT: 'Par rapport à l’année précédente', eIdxV: 'Volume de la production', eIdxP: 'Prix de la production', eIdxN: 'Indices d’Eurostat (année précédente = 100) : le volume mesure ce qui a été produit à prix constants ; le prix, la hausse ou la baisse des prix de ce qui a été produit.', cmpIntro: "Parmi les {n} régions de {k} pays avec données pour {y} : {a}e rang pour le volume et {b}e rang pour le prix (1er = plus forte hausse).", cmpOpen: "Voir les {n} régions d’Europe", cmpCols: ["Région", "Pays", "Volume", "Prix"], cmpNote: "Variation par rapport à l’année précédente de la production agricole totale (indices d’Eurostat). Toutes les régions sont sur la même année. L’Autriche, la Belgique, la Bulgarie, le Portugal et le Royaume-Uni n’ont pas d’indice régional dans Eurostat.", eaa: 'Production et revenu agricoles', eaaSub: 'Comptes économiques de l’agriculture de la région (Eurostat), millions d’euros aux prix courants. Dernière année publiée.', eaOut: 'Production de la branche agricole', eaNote: 'Eurostat publie ces comptes avec un ou deux ans de retard. La somme des régions coïncide avec le total national d’Eurostat', ec: 'Part du pays', eaYoy: 'par rapport à l’an dernier', evolution: 'Évolution', eMeUr: 'M€', prodMix: 'D’où vient la production', item: 'Poste', val: 'Valeur', shareOut: '% de la production', yearL: 'Année',
      ercrops: 'Cultures', ercropsSub: 'Superficie et production de la région (Eurostat, statistiques des cultures). Le rendement est la production divisée par la superficie, calculé par Dehesa Index. Pour les cultures permanentes, seule la superficie principale est publiée.', areaH: 'Superficie', prodH: 'Production', yieldH: 'Rendement', kha2: 'milliers d’ha', kt2: 'milliers de t', tha: 't/ha', cropH: 'Culture', uaaLine: 'Surface agricole utilisée', ofWhich: 'dont',
      erlive: 'Élevage et lait', erliveSub: 'Effectifs de la région (Eurostat, milliers de têtes) et lait de vache produit à la ferme (milliers de tonnes).', animalH: 'Effectifs', headsH: 'Milliers de têtes', milkL: 'Lait de vache à la ferme', ktL: 'milliers de t',
      erfarms: 'Exploitations', erfarmsSub: 'Enquête européenne sur la structure des exploitations (Eurostat) : exploitations, surfaces, travail et production standard de la région.', holdings: 'Exploitations', uaaH: 'SAU', avgSize: 'Taille moyenne', lsuH: 'Unités gros bétail', awuH: 'Travail (UTA)', soH: 'Production standard', typeH: 'Type d’exploitation', chgH: 'Variation depuis', haH: 'ha', mEur: 'M€', stdOut: 'La production standard est une estimation de la valeur de la production potentielle.', since: 'depuis',
      deprices: 'Prix du lait et du bétail', depricesSub: 'Prix de la BLE pour le groupe de Länder auquel appartient ce Land : la BLE publie ces prix par groupes de Länder, pas par Land.', group: 'Groupe publié', kind: 'Type', pricesCt: 'ct/kg', per100: '€/100 kg carcasse', organic: 'biologique', conv: 'conventionnel', milkStd: 'Lait, prix à la ferme standardisé', date2: 'Date',
      euNote: 'Chiffres d’Eurostat ; les rendements, parts et sommes sont calculés par Dehesa Index. Eurostat n’est pas responsable de ces calculs.', frNote: ' (France : hors outre-mer)' },
    it: { eIdxT: 'Rispetto all’anno precedente', eIdxV: 'Volume della produzione', eIdxP: 'Prezzo della produzione', eIdxN: 'Indici Eurostat (anno precedente = 100): il volume misura quanto si è prodotto a prezzi costanti; il prezzo, quanto sono saliti o scesi i prezzi di ciò che è stato prodotto.', cmpIntro: "Tra le {n} regioni di {k} paesi con dati per il {y}: posizione {a} per il volume e {b} per il prezzo (1ª = maggiore aumento).", cmpOpen: "Vedi le {n} regioni d’Europa", cmpCols: ["Regione", "Paese", "Volume", "Prezzo"], cmpNote: "Variazione rispetto all’anno precedente della produzione agricola totale (indici Eurostat). Tutte le regioni si riferiscono allo stesso anno. Austria, Belgio, Bulgaria, Portogallo e Regno Unito non hanno indice regionale in Eurostat.", eaa: 'Produzione e reddito agricolo', eaaSub: 'Conti economici dell’agricoltura della regione (Eurostat), milioni di euro a prezzi correnti. Ultimo anno pubblicato.', eaOut: 'Produzione del ramo agricolo', eaNote: 'Eurostat pubblica questi conti con uno o due anni di ritardo. La somma delle regioni coincide con il totale nazionale di Eurostat', ec: 'Peso nel paese', eaYoy: 'rispetto all’anno prima', evolution: 'Andamento', eMeUr: 'M€', prodMix: 'Da dove viene la produzione', item: 'Voce', val: 'Valore', shareOut: '% della produzione', yearL: 'Anno',
      ercrops: 'Colture', ercropsSub: 'Superficie e produzione della regione (Eurostat, statistiche sulle colture). La resa è la produzione divisa per la superficie, calcolata da Dehesa Index. Per le colture permanenti si pubblica solo la superficie principale.', areaH: 'Superficie', prodH: 'Produzione', yieldH: 'Resa', kha2: 'migliaia di ha', kt2: 'migliaia di t', tha: 't/ha', cropH: 'Coltura', uaaLine: 'Superficie agricola utilizzata', ofWhich: 'di cui',
      erlive: 'Bestiame e latte', erliveSub: 'Consistenze della regione (Eurostat, migliaia di capi) e latte vaccino prodotto in azienda (migliaia di tonnellate).', animalH: 'Consistenze', headsH: 'Migliaia di capi', milkL: 'Latte vaccino in azienda', ktL: 'migliaia di t',
      erfarms: 'Aziende', erfarmsSub: 'Indagine UE sulla struttura delle aziende agricole (Eurostat): aziende, superfici, lavoro e produzione standard della regione.', holdings: 'Aziende', uaaH: 'SAU', avgSize: 'Dimensione media', lsuH: 'Unità di bestiame', awuH: 'Lavoro (ULA)', soH: 'Produzione standard', typeH: 'Tipo di azienda', chgH: 'Variazione dal', haH: 'ha', mEur: 'M€', stdOut: 'La produzione standard è una stima del valore della produzione potenziale.', since: 'dal',
      deprices: 'Prezzi del latte e del bestiame', depricesSub: 'Prezzi BLE per il gruppo di Länder a cui appartiene questo Land: la BLE pubblica questi prezzi per gruppi di Länder, non per Land.', group: 'Gruppo pubblicato', kind: 'Tipo', pricesCt: 'ct/kg', per100: '€/100 kg carcassa', organic: 'biologico', conv: 'convenzionale', milkStd: 'Latte, prezzo alla stalla standardizzato', date2: 'Data',
      euNote: 'Cifre di Eurostat; rese, quote e somme sono calcolate da Dehesa Index. Eurostat non è responsabile di tali calcoli.', frNote: ' (Francia: esclusi i territori d’oltremare)' }
  };
  Object.keys(TE).forEach(function (l) { Object.keys(TE[l]).forEach(function (k) { T[l][k] = TE[l][k]; }); });
  var EL = { // [en, es, fr, it]
    AM180000: ['Agricultural industry output', 'Producción de la rama agraria', 'Production de la branche agricole', 'Produzione del ramo agricolo'], AM160000: ['Agricultural output', 'Producción agraria', 'Production agricole', 'Produzione agricola'],
    AM100000: ['Crop output', 'Producción vegetal', 'Production végétale', 'Produzione vegetale'], AM110000: ['Animals (livestock sold)', 'Animales (ganado vendido)', 'Animaux', 'Animali'], AM120000: ['Animal products', 'Productos animales', 'Produits animaux', 'Prodotti animali'],
    AM010000: ['Cereals', 'Cereales', 'Céréales', 'Cereali'], AM020000: ['Industrial crops', 'Cultivos industriales', 'Cultures industrielles', 'Colture industriali'], AM030000: ['Forage plants', 'Plantas forrajeras', 'Plantes fourragères', 'Piante foraggere'], AM040000: ['Vegetables and horticulture', 'Hortalizas y horticultura', 'Légumes et horticulture', 'Ortaggi e orticoltura'], AM050000: ['Potatoes', 'Patatas', 'Pommes de terre', 'Patate'], AM060000: ['Fruit', 'Fruta', 'Fruits', 'Frutta'], AM070000: ['Wine', 'Vino', 'Vin', 'Vino'], AM080000: ['Olive oil', 'Aceite de oliva', 'Huile d’olive', 'Olio d’oliva'],
    AM111000: ['Cattle', 'Vacuno', 'Bovins', 'Bovini'], AM112000: ['Pigs', 'Porcino', 'Porcins', 'Suini'], AM114000: ['Sheep and goats', 'Ovino y caprino', 'Ovins et caprins', 'Ovini e caprini'], AM115000: ['Poultry', 'Aves', 'Volaille', 'Pollame'], AM121000: ['Milk', 'Leche', 'Lait', 'Latte'], AM122000: ['Eggs', 'Huevos', 'Œufs', 'Uova'],
    AM200000: ['Intermediate consumption', 'Consumos intermedios', 'Consommations intermédiaires', 'Consumi intermedi'], AM206000: ['of which feed', 'de ellos piensos', 'dont aliments pour animaux', 'di cui mangimi'], AM203000: ['of which fertilisers', 'de ellos fertilizantes', 'dont engrais', 'di cui fertilizzanti'], AM202000: ['of which energy', 'de ella energía', 'dont énergie', 'di cui energia'],
    AM260000: ['Gross value added', 'Valor añadido bruto', 'Valeur ajoutée brute', 'Valore aggiunto lordo'], AM280000: ['Net value added', 'Valor añadido neto', 'Valeur ajoutée nette', 'Valore aggiunto netto'], AM310000: ['Other subsidies on production', 'Otras subvenciones a la producción', 'Autres subventions à la production', 'Altri contributi alla produzione'], AM320000: ['Factor income', 'Renta de los factores', 'Revenu des facteurs', 'Reddito dei fattori'], AM330000: ['Net operating surplus / mixed income', 'Excedente neto de explotación / renta mixta', 'Excédent net d’exploitation / revenu mixte', 'Risultato netto di gestione / reddito misto'], AM370000: ['Entrepreneurial income', 'Renta empresarial', 'Revenu entrepreneurial', 'Reddito imprenditoriale']
  };
  var EC = {
    UAA: ['Utilised agricultural area', 'Superficie agraria útil', 'Surface agricole utilisée', 'Superficie agricola utilizzata'], ARA: ['Arable land', 'Tierra arable', 'Terres arables', 'Seminativi'], J0000: ['Permanent grassland', 'Prados y pastos permanentes', 'Prairies permanentes', 'Prati permanenti'],
    C0000: ['Cereals (grain)', 'Cereales (grano)', 'Céréales (grain)', 'Cereali (granella)'], C1110: ['Common wheat', 'Trigo blando', 'Blé tendre', 'Frumento tenero'], C1120: ['Durum wheat', 'Trigo duro', 'Blé dur', 'Frumento duro'], C1200: ['Rye', 'Centeno', 'Seigle', 'Segale'], C1300: ['Barley', 'Cebada', 'Orge', 'Orzo'], C1500: ['Grain maize', 'Maíz grano', 'Maïs grain', 'Mais da granella'],
    R1000: ['Potatoes', 'Patata', 'Pomme de terre', 'Patata'], R2000: ['Sugar beet', 'Remolacha azucarera', 'Betterave sucrière', 'Barbabietola da zucchero'], I1110: ['Rapeseed', 'Colza', 'Colza', 'Colza'], I1120: ['Sunflower', 'Girasol', 'Tournesol', 'Girasole'], I1130: ['Soya', 'Soja', 'Soja', 'Soia'],
    P0000: ['Dry pulses and protein crops', 'Leguminosas grano y proteaginosas', 'Légumineuses à grains et protéagineux', 'Legumi secchi e proteaginose'], G3000: ['Green maize', 'Maíz forrajero', 'Maïs fourrage', 'Mais da foraggio'], F0000: ['Fruit, berries and nuts', 'Frutales, bayas y frutos secos', 'Fruits, baies et fruits à coque', 'Frutta, bacche e frutta a guscio'], T0000: ['Citrus', 'Cítricos', 'Agrumes', 'Agrumi'], W1000: ['Vines (grapes)', 'Viñedo', 'Vignes', 'Vite'], O1000: ['Olives', 'Olivar', 'Oliviers', 'Olivo']
  };
  var EAN = { A2000: ['Cattle', 'Vacuno', 'Bovins', 'Bovini'], A2300F: ['Dairy cows', 'Vacas lecheras', 'Vaches laitières', 'Vacche da latte'], A2300G: ['Other cows', 'Vacas no lecheras', 'Vaches allaitantes', 'Vacche non da latte'], A3100: ['Pigs', 'Porcino', 'Porcins', 'Suini'], A4100: ['Sheep', 'Ovino', 'Ovins', 'Ovini'], A4200: ['Goats', 'Caprino', 'Caprins', 'Caprini'] };
  var EFT = { FT1: ['Field crops', 'Cultivos herbáceos', 'Grandes cultures', 'Seminativi'], FT2: ['Horticulture', 'Horticultura', 'Horticulture', 'Orticoltura'], FT3: ['Permanent crops', 'Cultivos permanentes', 'Cultures permanentes', 'Colture permanenti'], FT4: ['Grazing livestock', 'Herbívoros', 'Herbivores', 'Erbivori'], FT5: ['Granivores', 'Granívoros (porcino y aves)', 'Granivores', 'Granivori'], FT6: ['Mixed cropping', 'Policultivo', 'Polyculture', 'Policoltura'], FT7: ['Mixed livestock', 'Policría', 'Polyélevage', 'Poliallevamento'], FT8: ['Mixed crops and livestock', 'Cultivos y ganado mixtos', 'Polyculture-élevage', 'Colture e allevamento misti'], FT9: ['Non-classified', 'Sin clasificar', 'Non classées', 'Non classificate'] };
  LBL.deMeat = ['Slaughter prices by region (BLE)', 'Precios de sacrificio por región (BLE)', 'Prix d’abattage par région (BLE)', 'Prezzi di macellazione per regione (BLE)'];
  var EAA_COLS = [['AM180000'], ['AM260000'], ['AM320000'], ['AM370000']];
  /* Medallas: oro, plata y bronce para las tres partidas que más pesan de la lista (según el criterio indicado al pie) */
  var MEDW = { es: [['Oro', 'Lo que más produce'], ['Plata', 'Segundo'], ['Bronce', 'Tercero']], en: [['Gold', 'Biggest'], ['Silver', 'Second'], ['Bronze', 'Third']], fr: [['Or', 'Le plus important'], ['Argent', 'Deuxième'], ['Bronze', 'Troisième']], it: [['Oro', 'Il più importante'], ['Argento', 'Secondo'], ['Bronzo', 'Terzo']] };
  var MEDC = { area: { es: 'superficie', en: 'area', fr: 'superficie', it: 'superficie' }, prod: { es: 'producción', en: 'production', fr: 'production', it: 'produzione' }, heads: { es: 'número de animales', en: 'animal numbers', fr: 'effectifs', it: 'numero di capi' }, value: { es: 'valor', en: 'value', fr: 'valeur', it: 'valore' }, farm: { es: 'valor de producción de las explotaciones (producción estándar)', en: 'standard output of the farms', fr: 'production standard des exploitations', it: 'produzione standard delle aziende' } };
  var MEDI = ['\uD83E\uDD47', '\uD83E\uDD48', '\uD83E\uDD49'];
  function medal(i) { if (i == null || i < 0 || i > 2) return ''; var w = (MEDW[lang()] || MEDW.es)[i]; return '<span role="img" title="' + esc(w[0] + ': ' + w[1]) + '" aria-label="' + esc(w[0]) + '" style="margin-right:5px;cursor:help">' + MEDI[i] + '</span>'; }
  function numTag(n) { return '<span style="display:inline-block;min-width:21px;margin-right:5px;text-align:center;font-size:12px;font-weight:700;color:var(--text-faint)">' + n + '</span>'; }
  function rankTag(rk, n) { return rk >= 0 ? medal(rk) : numTag(n); }
  function medalNote(crit) { var l = lang(), pre = { es: 'Medallas: las tres partidas de la lista con más ', en: 'Medals: the three items on the list with the highest ', fr: 'Médailles : les trois postes de la liste avec le plus ', it: 'Medaglie: le tre voci della lista con più ' }[l] || ''; var mc = (MEDC[crit] || MEDC.value)[l] || ''; return '<p class="di-movers-hint" style="margin:6px 0 0">' + MEDI.join('') + ' ' + esc(pre + mc) + '.</p>'; }
  function ranks(vals, ok) { /* devuelve, para cada posición, 0/1/2 si está entre las tres mayores (entre las que cumplen ok), o -1 */ var ix = vals.map(function (v, i) { return i; }).filter(function (i) { return vals[i] != null && vals[i] > 0 && (!ok || ok(i)); }).sort(function (a, b) { return vals[b] - vals[a]; }), r = vals.map(function () { return -1; }); ix.slice(0, 3).forEach(function (i, k) { r[i] = k; }); return r; }
  function medalSort(items, vals, ok) { /* campeones primero (oro, plata, bronce) y el resto de mayor a menor; devuelve la lista reordenada y su ranking */ var rk = ranks(vals, ok), idx = items.map(function (x, i) { return i; }); idx.sort(function (a, b) { var ra = rk[a] >= 0 ? rk[a] : 99, rb = rk[b] >= 0 ? rk[b] : 99; return ra !== rb ? ra - rb : (vals[b] || 0) - (vals[a] || 0); }); return { items: idx.map(function (i) { return items[i]; }), rk: idx.map(function (i) { return rk[i]; }) }; }
  function rankRows(rows, vals, crit, skip) { /* medallas y números en una tabla de partidas; con menos de 4 filas no se ordena ni se añade nada. skip(i) deja fuera filas como los totales */
    var keep = [], fixed = []; rows.forEach(function (r, i) { (skip && skip(i) ? fixed : keep).push({ r: r, v: vals[i] }); });
    if (keep.length < 4) return { rows: rows, note: '' };
    var so = medalSort(keep, keep.map(function (k) { return k.v; }));
    return { rows: fixed.map(function (f) { return f.r; }).concat(so.items.map(function (k, i) { var c = k.r.slice(); c[0] = rankTag(so.rk[i], i + 1) + c[0]; return c; })), note: medalNote(crit) };
  }
  var PCOL = ['#2f6b4a', '#e08a3a', '#3a5f8a', '#b03a2e', '#7b5ea7', '#8a6d3b'];
  function yrSeries(arr, name, color) { return arr && arr.length > 1 ? { name: name, color: color, pts: arr.map(function (p) { return { x: Date.UTC(p[0], 0, 1), y: p[1], l: String(p[0]) }; }) } : null; }
  function twoViews(ser, pieHtml, unit, aria) { // líneas (evolución) + tarta (reparto del último año), con selector
    var DC = window.DehesaChart, line = ser.length ? DC.render({ series: ser, xMode: 'time', yMin: 0, yTitle: unit, aria: aria, vFmt: function (v) { return nf(v, dec(v)); }, yFmt: function (v) { return nf(v, 0); }, xFmt: function (v) { return new Date(v).getUTCFullYear(); } }) : '';
    return DC.switcher({ line: line, pie: pieHtml });
  }
  function euData(cc) { return get('data/eu-regions-' + cc.toLowerCase() + '.json'); }
  function ycell(p, y) { for (var i = p.length - 1; i >= 0; i--) if (p[i][0] === y) return p[i][1]; return null; }
  function lastP(p) { return p && p.length ? p[p.length - 1] : null; }
  function countryTotal(D, pick, y) { var s = 0, n = 0, k; for (k in D.regions) { var p = pick(D.regions[k]); var v = p ? ycell(p, y) : null; if (v == null) return null; s += v; n++; } return n ? s : null; }
  function euNote(cc) { return cite('eurostat', '', tt().euNote + (cc === 'FR' ? tt().frNote : '')); }
  function sharePct(v, tot) { return tot ? nf(v / tot * 100, v / tot < .1 ? 1 : 0) + ' %' : '<span style="color:var(--text-faint)">—</span>'; }
  var cmpScope = 'c';   // no se guarda en el navegador: al entrar sale siempre el propio pais
  var CMPL = { // [es, en, fr, it]
    lab: ['Comparar con', 'Compare with', 'Comparer avec', 'Confronta con'], eu: ['Europa', 'Europe', 'Europe', 'Europa'],
    intro: ['Entre las {n} regiones de {c} con dato en {y}: puesto {a} en volumen y puesto {b} en precio (1.º = mayor subida).', 'Among the {n} regions in {c} with data for {y}: rank {a} for volume and rank {b} for price (1st = largest rise).', 'Parmi les {n} régions ({c}) avec données pour {y} : {a}e rang pour le volume et {b}e rang pour le prix (1er = plus forte hausse).', 'Tra le {n} regioni ({c}) con dati per il {y}: posizione {a} per il volume e {b} per il prezzo (1ª = maggiore aumento).'],
    open: ['Ver las {n} regiones de {c}', 'See all {n} regions in {c}', 'Voir les {n} régions : {c}', 'Vedi le {n} regioni: {c}'],
    note: ['Cambio frente al año anterior de la producción agraria total (índices de Eurostat), de mayor a menor volumen. Medallas: las tres regiones con mayor subida de volumen.', 'Change from the previous year in total agricultural output (Eurostat indices), sorted by volume. Medals: the three regions with the largest rise in volume.', 'Variation par rapport à l’année précédente de la production agricole totale (indices d’Eurostat), classée par volume. Médailles : les trois régions avec la plus forte hausse en volume.', 'Variazione rispetto all’anno precedente della produzione agricola totale (indici Eurostat), in ordine di volume. Medaglie: le tre regioni con il maggior aumento di volume.'] };
  if (!window.__rgCmp) { window.__rgCmp = 1; document.addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('[data-cmpscope]') : null; if (!b) return; var box = b.closest('.rg-cmp'), v = b.getAttribute('data-cmpscope'); if (!box) return;
    cmpScope = v;
    Array.prototype.forEach.call(box.querySelectorAll('[data-cmpscope]'), function (x) { x.setAttribute('aria-pressed', x.getAttribute('data-cmpscope') === v ? 'true' : 'false'); });
    Array.prototype.forEach.call(box.querySelectorAll('[data-cmp]'), function (x) { x.hidden = x.getAttribute('data-cmp') !== v; });
  }); }
  function cmpEaa(CP, x, t) {
    var rows = CP && CP.rows, own = null, i, ks = {}, n, mine, cfg = C[x.c], li4 = { es: 0, en: 1, fr: 2, it: 3 }[lang()] || 0;
    if (!rows || rows.length < 20) return '';
    n = rows.length;
    for (i = 0; i < n; i++) { ks[rows[i][0]] = 1; if (rows[i][0] === x.c && rows[i][1] === x.r) own = rows[i]; }
    if (!own) return '';
    mine = rows.filter(function (r) { return r[0] === x.c; });
    var view = function (list, intro, open, note, withCountry) {
      var a = 1 + list.filter(function (r) { return r[2] > own[2]; }).length, b = 1 + list.filter(function (r) { return r[3] > own[3]; }).length;
      var tb = list.slice().sort(function (p, q) { return q[2] - p[2]; }).map(function (r, ix) {
        var cf = C[r[0]], me = r[0] === x.c && r[1] === x.r, nmx = cf ? nm(cf, r[1]) : r[1];
        var row = [(ix < 3 ? '<span aria-hidden="true" style="margin-right:5px">' + MEDI[ix] + '</span>' : numTag(ix + 1)) + (me ? '<strong>' : '') + '<a href="region.html?c=' + r[0] + '&amp;r=' + r[1] + '">' + esc(nmx) + '</a>' + (me ? '</strong>' : '')];
        if (withCountry) row.push(esc((cf ? cf.flag + ' ' : '') + (cf ? cf.country[li()] || cf.country[0] : r[0])));
        row.push(r[2] != null ? esc(pct(r[2] - 100)) : '–', r[3] != null ? esc(pct(r[3] - 100)) : '–'); return row;
      });
      var cols = withCountry ? t.cmpCols : [t.cmpCols[0], t.cmpCols[2], t.cmpCols[3]];
      return '<p style="margin:8px 0 0;font-size:13px">' + esc(intro.replace('{a}', a).replace('{b}', b)) + '</p><details style="margin-top:6px"><summary style="cursor:pointer;font-size:13px;font-weight:600">' + esc(open) + '</summary>' + table(cols, tb, withCountry ? 380 : 300) + '<p class="di-movers-hint" style="margin:4px 0 0">' + esc(note) + '</p></details>';
    };
    var all = function () { return view(rows, t.cmpIntro.replace('{n}', n).replace('{k}', Object.keys(ks).length).replace('{y}', CP.year), t.cmpOpen.replace('{n}', n), CMPL.note[li4] + ' ' + t.cmpNote, true); };
    if (mine.length < 3 || !cfg) return all();
    var cn = cfg.country[li()] || cfg.country[0], fill = function (s) { return s.replace('{n}', mine.length).replace('{c}', cn).replace('{y}', CP.year); };
    var btn = function (v, label) { return '<button type="button" class="sec-btn" data-cmpscope="' + v + '" aria-pressed="' + (cmpScope === v ? 'true' : 'false') + '">' + esc(label) + '</button>'; };
    return '<div class="rg-cmp" style="margin-top:12px"><div class="sec-bar" role="group" aria-label="' + esc(CMPL.lab[li4]) + '"><span class="sec-lab">' + esc(CMPL.lab[li4]) + '</span>' + btn('c', cfg.flag + ' ' + cn) + btn('e', CMPL.eu[li4]) + '</div>'
      + '<div data-cmp="c"' + (cmpScope === 'c' ? '' : ' hidden') + '>' + view(mine, fill(CMPL.intro[li4]), fill(CMPL.open[li4]), CMPL.note[li4], false) + '</div>'
      + '<div data-cmp="e"' + (cmpScope === 'e' ? '' : ' hidden') + '>' + all() + '</div></div>';
  }
  function euEaa(x) {
    return Promise.all([euData(x.c), get('data/eu-regions-eaa-compare.json')]).then(function (R) {
      var D = R[0], CPD = R[1];
      var b = D && D.regions && D.regions[x.r], o = b && b.eaa; /* producción 0 en todas las partidas (Bruselas-Capital, 2023): no es un dato, se lista como «sin dato» */ if (!o || !o.AM180000 || !(lastP(o.AM180000)[1] > 0)) return null; var t = tt(), y = lastP(o.AM180000)[0], f = function (it) { return o[it] ? ycell(o[it], y) : null; };
      var yoy = function (it) { var a = f(it), c = o[it] ? ycell(o[it], y - 1) : null; return a != null && c ? (a / c - 1) * 100 : null; };
      var tiles = EAA_COLS.map(function (c) { var it = c[0], v = f(it); if (v == null) return ''; var yy = yoy(it), tt0 = countryTotal(D, function (r) { return r.eaa && r.eaa[it]; }, y);
        return '<div style="flex:1;min-width:140px"><div style="font-size:12px;color:var(--text-faint)">' + esc(EL[it][li()]) + '</div><div style="font-size:22px;font-weight:700">' + nf(v, dec(v)) + ' <span style="font-size:13px;font-weight:400;color:var(--text-faint)">' + esc(t.eMeUr) + '</span></div><div style="font-size:12px;color:var(--text-faint)">' + (yy != null ? esc(pct(yy)) + ' ' + esc(t.eaYoy) : '') + (tt0 ? ' · ' + esc(t.ec) + ' ' + sharePct(v, tt0) : '') + '</div></div>'; }).join('');
      var body = '<p class="di-movers-hint" style="margin:0 0 8px">' + esc(t.yearL) + ' ' + y + '</p><div style="display:flex;gap:10px;flex-wrap:wrap">' + tiles + '</div>';
      var ix = b.eaaIdx, iv = ix && ix.AM180000_VOL ? ycell(ix.AM180000_VOL, y) : null, ip = ix && ix.AM180000_NP ? ycell(ix.AM180000_NP, y) : null;   /* aact_eaa05_r: índice n-1 = 100 */
      if (iv != null || ip != null) body += '<p style="margin:10px 0 0;font-size:13px"><strong>' + esc(t.eIdxT) + ' (' + y + '):</strong> ' + (iv != null ? esc(t.eIdxV) + ' ' + esc(pct(iv - 100)) : '') + (iv != null && ip != null ? ' · ' : '') + (ip != null ? esc(t.eIdxP) + ' ' + esc(pct(ip - 100)) : '') + '</p><p class="di-movers-hint" style="margin:2px 0 0">' + esc(t.eIdxN) + '</p>';
      body += cmpEaa(CPD, x, t);
      var cs = [['AM180000', '#2f6b4a'], ['AM200000', '#b03a2e'], ['AM260000', '#e08a3a']].map(function (c) { return o[c[0]] ? { name: EL[c[0]][li()], color: c[1], pts: o[c[0]].map(function (p) { return { x: Date.UTC(p[0], 0, 1), y: p[1], l: String(p[0]) }; }) } : null; }).filter(Boolean);
      if (cs.length) body += window.DehesaChart.render({ series: cs, xMode: 'time', yMin: 0, yTitle: t.eMeUr, aria: t.eaa + ' ' + nm(C[x.c], x.r), vFmt: function (v) { return nf(v, dec(v)) + ' ' + t.eMeUr; }, yFmt: function (v) { return nf(v, 0); }, xFmt: function (v) { return new Date(v).getUTCFullYear(); } });
      var base = f('AM160000'), items = ['AM100000', 'AM110000', 'AM120000', 'AM010000', 'AM020000', 'AM030000', 'AM040000', 'AM050000', 'AM060000', 'AM070000', 'AM080000', 'AM111000', 'AM112000', 'AM114000', 'AM115000', 'AM121000', 'AM122000'];
      var rows = items.map(function (it) { var v = f(it); return v == null || v <= 0 ? null : { it: it, v: v }; }).filter(Boolean);
      var grp = rows.filter(function (r) { return ['AM100000', 'AM110000', 'AM120000'].indexOf(r.it) >= 0; }), det = rows.filter(function (r) { return ['AM100000', 'AM110000', 'AM120000'].indexOf(r.it) < 0; }).sort(function (a, c) { return c.v - a.v; });
      var rkM = ranks(det.map(function (r) { return r.v; })), mk = function (r) { var yy = yoy(r.it), di = det.indexOf(r); return [(di >= 0 ? (rkM[di] >= 0 ? medal(rkM[di]) : numTag(di + 1)) : '') + esc(EL[r.it][li()]), nf(r.v, dec(r.v)), base ? nf(r.v / base * 100, 1) + ' %' : '', yy == null ? '' : esc(pct(yy))]; };
      if (base && rows.length) body += '<h3 style="margin:14px 0 4px;font-size:14px">' + esc(t.prodMix) + '</h3>' + table([t.item, t.eMeUr, t.shareOut, t.eaYoy], grp.concat(det).map(function (r) { return mk(r); }).map(function (row, i) { if (i === grp.length) row.sep = true; return row; }), 460) + medalNote('value');
      body += '<p class="di-movers-hint" style="margin:8px 0 0">' + esc(t.eaNote) + (x.c === 'FR' ? esc(t.frNote) : '') + '.</p>';
      return card(t.eaa, t.eaaSub, body, euNote(x.c));
    });
  }
  function euCrops(x) {
    return euData(x.c).then(function (D) {
      var b = D && D.regions && D.regions[x.r], c = b && b.crops; if (!c) return null; var t = tt(), rows = [], head = '';
      Object.keys(c).forEach(function (k) {
        var e = c[k], a = lastP(e.area), pr = lastP(e.prod), y = a ? a[0] : pr ? pr[0] : null; if (!EC[k] || y == null) return;
        var av = a && a[0] === y ? a[1] : null, pv = pr && pr[0] === y ? pr[1] : null; if (!(av > 0) && !(pv > 0)) return;
        var tot = av != null ? countryTotal(D, function (r) { return r.crops && r.crops[k] && r.crops[k].area; }, y) : null;
        rows.push({ k: k, y: y, av: av, pv: pv, tot: tot });
      });
      var uaa = rows.filter(function (r) { return r.k === 'UAA'; })[0];
      if (uaa) head = '<p style="margin:0 0 8px"><b>' + nf(uaa.av, dec(uaa.av)) + ' ' + esc(t.kha2) + '</b> ' + esc(EC.UAA[li()].toLowerCase()) + ' · ' + uaa.y + [['ARA', 0], ['J0000', 0]].map(function (z) { var r = rows.filter(function (q) { return q.k === z[0]; })[0]; return r ? ' · ' + esc(EC[z[0]][li()].toLowerCase()) + ' ' + nf(r.av, dec(r.av)) : ''; }).join('') + '</p>';
      rows = rows.filter(function (r) { return r.k !== 'UAA'; }).sort(function (p, q) { return (q.av || 0) - (p.av || 0); });
      if (!rows.length) return null;
      var soE = medalSort(rows, rows.map(function (r) { return r.av; }), function (i) { return ['ARA', 'C0000'].indexOf(rows[i].k) < 0; }); rows = soE.items; var rkE = soE.rk;
      var nE = 3, tb = table([t.cropH, t.areaH + ' (' + t.kha2 + ')', t.prodH + ' (' + t.kt2 + ')', t.yieldH + ' (' + t.tha + ')', t.ec, t.yearL], rows.map(function (r, ri) {
        var dash = '<span style="color:var(--text-faint)">—</span>', agg = ['ARA', 'C0000'].indexOf(r.k) >= 0; if (rkE[ri] < 0 && !agg) nE++;
        return [(rkE[ri] >= 0 ? medal(rkE[ri]) : agg ? '' : numTag(nE)) + esc(EC[r.k][li()]), r.av != null ? nf(r.av, dec(r.av)) : dash, r.pv != null ? nf(r.pv, dec(r.pv)) : dash, r.av > 0 && r.pv != null ? nf(r.pv / r.av, 1) : dash, r.av != null && r.tot ? sharePct(r.av, r.tot) : dash, String(r.y)];
      }), 640) + medalNote('area');
      var DC = window.DehesaChart, cv = function (k) { var r = rows.filter(function (q) { return q.k === k; })[0]; return r && r.av > 0 ? r.av : 0; }, uaaV = uaa && uaa.av > 0 ? uaa.av : 0, parts = [], used = 0;
      ['C1110', 'C1120', 'C1200', 'C1300', 'C1500'].forEach(function (k) { used += cv(k); });
      var oc = cv('C0000') - used; // el resto de cereales hasta el total de cereales
      ['C1110', 'C1120', 'C1200', 'C1300', 'C1500', 'R1000', 'R2000', 'I1110', 'I1120', 'I1130', 'P0000', 'G3000', 'F0000', 'T0000', 'W1000', 'O1000', 'J0000'].forEach(function (k) { if (cv(k) > 0) parts.push({ name: EC[k][li()], v: cv(k) }); });
      if (oc > 0.5) parts.push({ name: ({ es: 'Otros cereales', en: 'Other cereals', fr: 'Autres céréales', it: 'Altri cereali' })[lang()] || 'Otros cereales', v: oc });
      var psum = parts.reduce(function (a, q) { return a + q.v; }, 0);
      if (uaaV > psum * 1.001) parts.push({ name: ({ es: 'Resto de la superficie agraria', en: 'Rest of agricultural land', fr: 'Reste de la surface agricole', it: 'Resto della superficie agricola' })[lang()] || 'Resto', v: uaaV - psum, color: '#b8b2a2' });
      var yrC = rows.length ? rows[0].y : '';
      var pieC = uaaV > 0 ? DC.pie({ items: parts, unit: t.kha2, center: nf(uaaV, dec(uaaV)), centerLabel: EC.UAA[li()].split(' ').slice(0, 2).join(' ') + ' ' + yrC, aria: t.ercrops + ' ' + nm(C[x.c], x.r) }) : '';
      var serC = rows.filter(function (r) { return ['ARA', 'C0000'].indexOf(r.k) < 0 && r.av > 0; }).slice(0, 5).map(function (r, i) { return yrSeries(c[r.k].area, EC[r.k][li()], PCOL[i % PCOL.length]); }).filter(Boolean);
      return card(t.ercrops, t.ercropsSub, head + twoViews(serC, pieC, t.kha2, t.ercrops + ' ' + nm(C[x.c], x.r)) + tb, euNote(x.c));
    });
  }
  function euLive(x) {
    return euData(x.c).then(function (D) {
      var b = D && D.regions && D.regions[x.r], an = b && b.animals; if (!an) return null; var t = tt(), rows = [];
      Object.keys(EAN).forEach(function (k) { var p = an[k], l = lastP(p); if (!l || !(l[1] > 0)) return; var pv = ycell(p, l[0] - 1), tot = countryTotal(D, function (r) { return r.animals && r.animals[k]; }, l[0]);
        rows.push([{ k: k, v: l[1] }, esc(EAN[k][li()]), nf(l[1], dec(l[1])), pv ? esc(pct((l[1] / pv - 1) * 100)) : '', tot ? sharePct(l[1], tot) : '', String(l[0])]); });
      var soL = medalSort(rows, rows.map(function (r) { return r[0].v; }), function (i) { return rows[i][0].k !== 'A2300F' && rows[i][0].k !== 'A2300G'; }); rows = soL.items; var rkL = soL.rk;
      var nL = 3, body = rows.length ? table([t.animalH, t.headsH, t.eaYoy, t.ec, t.yearL], rows.map(function (r, i) { var c0 = r.slice(1), sub = r[0].k === 'A2300F' || r[0].k === 'A2300G'; if (rkL[i] < 0 && !sub) nL++; c0[0] = (rkL[i] >= 0 ? medal(rkL[i]) : sub ? '' : numTag(nL)) + c0[0]; return c0; }), 480) + medalNote('heads') : '';
      var m = lastP(b.milk);
      if (m) { var mp = ycell(b.milk, m[0] - 1), mt = countryTotal(D, function (r) { return r.milk; }, m[0]); body += '<p style="margin:10px 0 0"><b>' + nf(m[1], 0) + ' ' + esc(t.ktL) + '</b> ' + esc(t.milkL.toLowerCase()) + ' · ' + m[0] + (mp ? ' · ' + esc(pct((m[1] / mp - 1) * 100)) + ' ' + esc(t.eaYoy) : '') + (mt ? ' · ' + esc(t.ec) + ' ' + sharePct(m[1], mt) : '') + '</p>';
        if (b.milk.length > 3) body += window.DehesaChart.render({ series: [{ name: t.milkL, color: '#2f6b4a', pts: b.milk.map(function (p) { return { x: Date.UTC(p[0], 0, 1), y: p[1], l: String(p[0]) }; }) }], xMode: 'time', yMin: 0, yTitle: t.ktL, noLegend: true, aria: t.milkL + ' ' + nm(C[x.c], x.r), vFmt: function (v) { return nf(v, 0) + ' ' + t.ktL; }, yFmt: function (v) { return nf(v, 0); }, xFmt: function (v) { return new Date(v).getUTCFullYear(); } }); }
      var DC = window.DehesaChart, aks = Object.keys(EAN).filter(function (k) { return k !== 'A2300F' && k !== 'A2300G' && an[k] && lastP(an[k]) && lastP(an[k])[1] > 0; });
      var pieA = DC.pie({ items: aks.map(function (k) { return { name: EAN[k][li()], v: lastP(an[k])[1] }; }), unit: t.headsH.toLowerCase(), aria: t.erlive + ' ' + nm(C[x.c], x.r), centerLabel: t.yearL + ' ' + (aks.length ? lastP(an[aks[0]])[0] : '') });
      var serA = aks.map(function (k, i) { return yrSeries(an[k], EAN[k][li()], PCOL[i % PCOL.length]); }).filter(Boolean);
      if (pieA || serA.length) body = twoViews(serA, pieA, t.headsH, t.erlive + ' ' + nm(C[x.c], x.r)) + body;
      if (!body) return null;
      return card(t.erlive, t.erliveSub, body, euNote(x.c));
    });
  }
  function euFarms(x) {
    return euData(x.c).then(function (D) {
      var b = D && D.regions && D.regions[x.r], F = b && b.farms, T0 = F && F.TOTAL; if (!T0) return null; var t = tt(), ys = Object.keys(T0).sort(), y = ys[ys.length - 1], f = T0[y], y0 = ys[0], f0 = T0[y0];
      if (!f || !f.HLD) return null;
      var tile = function (lab, v, unit, sub) { return '<div style="flex:1;min-width:130px"><div style="font-size:12px;color:var(--text-faint)">' + esc(lab) + '</div><div style="font-size:20px;font-weight:700">' + v + (unit ? ' <span style="font-size:13px;font-weight:400;color:var(--text-faint)">' + esc(unit) + '</span>' : '') + '</div>' + (sub ? '<div style="font-size:12px;color:var(--text-faint)">' + sub + '</div>' : '') + '</div>'; };
      var chg = f0 && f0.HLD && y0 !== y ? esc(pct((f.HLD / f0.HLD - 1) * 100)) + ' ' + esc(t.since) + ' ' + y0 : '';
      var body = '<p class="di-movers-hint" style="margin:0 0 8px">' + esc(t.yearL) + ' ' + y + '</p><div style="display:flex;gap:10px;flex-wrap:wrap">' + tile(t.holdings, nf(f.HLD, 0), '', chg) + (f.HA ? tile(t.uaaH, nf(f.HA / 1000, dec(f.HA / 1000)), t.kha2, '') + tile(t.avgSize, nf(f.HA / f.HLD, 1), t.haH, '') : '') + (f.AWU ? tile(t.awuH, nf(f.AWU, 0), '', '') : '') + (f.EUR ? tile(t.soH, nf(f.EUR / 1e6, 0), t.mEur, '') : '') + '</div>';
      var types = Object.keys(EFT).map(function (k) { var e = F[k] && F[k][y]; return e && e.HLD ? { k: k, e: e } : null; }).filter(Boolean).sort(function (p, q) { return q.e.HLD - p.e.HLD; });
      var soF = medalSort(types, types.map(function (r) { return r.e.EUR || 0; })); types = soF.items; var rkF = soF.rk;
      if (types.length) body += '<h3 style="margin:14px 0 4px;font-size:14px">' + esc(t.typeH) + '</h3>' + table([t.typeH, t.holdings, '%', t.uaaH + ' (' + t.haH + ')', t.soH + ' (' + t.mEur + ')'], types.map(function (r, ri) { return [rankTag(rkF[ri], ri + 1) + esc(EFT[r.k][li()]), nf(r.e.HLD, 0), nf(r.e.HLD / f.HLD * 100, 0) + ' %', r.e.HA ? nf(r.e.HA, 0) : '', r.e.EUR ? nf(r.e.EUR / 1e6, 0) : '']; }), 560) + (rkF.some(function (q) { return q >= 0; }) ? medalNote('farm') : '') + '<p class="di-movers-hint" style="margin:8px 0 0">' + esc(t.stdOut) + '</p>';
      if (types.length > 1) {
        var DC = window.DehesaChart, serF = types.slice(0, 5).map(function (r, i) { var arr = ys.map(function (yy) { var e = F[r.k][yy]; return e && e.HLD ? [+yy, e.HLD] : null; }).filter(Boolean); return yrSeries(arr, EFT[r.k][li()], PCOL[i % PCOL.length]); }).filter(Boolean);
        var pieF = DC.pie({ items: types.map(function (r) { return { name: EFT[r.k][li()], v: r.e.HLD }; }), unit: t.holdings.toLowerCase(), aria: t.typeH + ' ' + nm(C[x.c], x.r), center: nf(f.HLD, 0), centerLabel: t.holdings + ' ' + y });
        body += '<h3 style="margin:14px 0 4px;font-size:14px">' + esc(t.typeH) + '</h3>' + twoViews(serF, pieF, t.holdings, t.typeH + ' ' + nm(C[x.c], x.r));
      }
      body += mgrHtml(b.managers);
      return card(t.erfarms, t.erfarmsSub, body, euNote(x.c));
    });
  }
  /* Edad de los jefes de explotación de la región (Eurostat ef_m_farmang, NUTS 2): barras por edad del último año; % calculados por Dehesa Index */
  var MGR = [['Y_LT25', ['Menos de 25 años', 'Under 25', 'Moins de 25 ans', 'Meno di 25 anni']], ['Y25-34', ['25 a 34 años', '25 to 34', '25 à 34 ans', '25-34 anni']], ['Y35-39', ['35 a 39 años', '35 to 39', '35 à 39 ans', '35-39 anni']],
    ['Y40-44', ['40 a 44 años', '40 to 44', '40 à 44 ans', '40-44 anni']], ['Y35-44', ['35 a 44 años', '35 to 44', '35 à 44 ans', '35-44 anni']], ['Y45-54', ['45 a 54 años', '45 to 54', '45 à 54 ans', '45-54 anni']],
    ['Y55-64', ['55 a 64 años', '55 to 64', '55 à 64 ans', '55-64 anni']], ['Y_GE65', ['65 años o más', '65 or over', '65 ans ou plus', '65 anni o più']]];
  var MGT = { hold: ['explotaciones', 'holdings', 'exploitations', 'aziende'], h: ['Edad de los jefes de explotación', 'Age of farm managers', 'Âge des chefs d’exploitation', 'Età dei capi azienda'], old: ['De 65 años o más', 'Aged 65 or over', '65 ans ou plus', '65 anni o più'],
    young: ['Menores de 40 años', 'Under 40', 'Moins de 40 ans', 'Meno di 40 anni'], women: ['Dirigidas por mujeres', 'Managed by women', 'Dirigées par des femmes', 'Dirette da donne'],
    note: ['Explotaciones según la edad de su jefe (Eurostat, censo agrario y encuestas de estructura). Porcentajes calculados por Dehesa Index sobre el total de jefes de la región. Los menores de 40 solo se pueden contar desde 2016, cuando Eurostat separa 35-39 y 40-44.',
           'Holdings by age of the manager (Eurostat, agricultural census and farm structure surveys). Percentages calculated by Dehesa Index over the region’s total of managers. Managers under 40 can only be counted from 2016, when Eurostat splits 35-39 and 40-44.',
           'Exploitations selon l’âge du chef (Eurostat, recensement agricole et enquêtes sur la structure). Pourcentages calculés par Dehesa Index sur le total des chefs de la région. Les moins de 40 ans ne se comptent que depuis 2016, quand Eurostat sépare 35-39 et 40-44.',
           'Aziende secondo l’età del capo azienda (Eurostat, censimento agricolo e indagini sulla struttura). Percentuali calcolate da Dehesa Index sul totale dei capi azienda della regione. I minori di 40 anni si contano solo dal 2016, quando Eurostat separa 35-39 e 40-44.'] };
  function mgrHtml(M) {
    if (!M) return ''; var ys = Object.keys(M).sort(), y = ys[ys.length - 1], m = M[y], i = { es: 0, en: 1, fr: 2, it: 3 }[lang()]; if (i == null) i = 0;   // textos de este bloque en orden es, en, fr, it (L4 de este fichero va en, es, fr, it) if (!m || !m.TOTAL) return '';
    var y0 = ys[0], m0 = y0 !== y ? M[y0] : null, P = function (v, tot) { return v != null && tot ? v / tot * 100 : null; };
    var bands = MGR.filter(function (b) { return m[b[0]] != null; }), mx = Math.max.apply(null, bands.map(function (b) { return m[b[0]]; })) || 1;
    var young = m['Y35-39'] != null && m.Y_LT25 != null && m['Y25-34'] != null ? P(m.Y_LT25 + m['Y25-34'] + m['Y35-39'], m.TOTAL) : null;
    var tile = function (lab, v, sub) { return '<div style="flex:1;min-width:130px"><div style="font-size:12px;color:var(--text-faint)">' + esc(lab) + '</div><div style="font-size:20px;font-weight:700">' + v + '</div>' + (sub ? '<div style="font-size:12px;color:var(--text-faint)">' + esc(sub) + '</div>' : '') + '</div>'; };
    var old = P(m.Y_GE65, m.TOTAL), old0 = m0 ? P(m0.Y_GE65, m0.TOTAL) : null, w = P(m.F, m.TOTAL), w0 = m0 ? P(m0.F, m0.TOTAL) : null;
    var tiles = (old != null ? tile(MGT.old[i], nf(old, 1) + ' %', old0 != null ? y0 + ': ' + nf(old0, 1) + ' %' : '') : '') + (young != null ? tile(MGT.young[i], nf(young, 1) + ' %', '') : '') + (w != null ? tile(MGT.women[i], nf(w, 1) + ' %', w0 != null ? y0 + ': ' + nf(w0, 1) + ' %' : '') : '');
    var bars = bands.map(function (b) { var v = m[b[0]], p = P(v, m.TOTAL); return '<div style="display:flex;gap:10px;align-items:center;font-size:13px;padding:3px 0"><span style="min-width:120px">' + esc(b[1][i]) + '</span><span style="flex:1;height:9px;background:var(--border);border-radius:5px;overflow:hidden"><i style="display:block;height:100%;background:var(--accent);width:' + (v / mx * 100).toFixed(1) + '%"></i></span><b style="min-width:56px;text-align:right">' + nf(p, 1) + ' %</b><span style="min-width:70px;text-align:right;font-size:12px;color:var(--text-faint)">' + nf(v, 0) + '</span></div>'; }).join('');
    return '<h3 id="rg-managers" style="margin:16px 0 4px;font-size:14px">' + esc(MGT.h[i]) + ' · ' + esc(y) + '</h3><div style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:8px">' + tiles + '</div><div style="display:flex;gap:18px;flex-wrap:wrap;align-items:center"><div style="flex:1 1 360px;max-width:640px">' + bars + '</div>' + (window.DehesaChart && window.DehesaChart.pie ? '<div style="flex:0 1 340px">' + window.DehesaChart.pie({ items: bands.map(function (b) { return { name: b[1][i], v: m[b[0]] }; }), unit: MGT.hold[i], aria: MGT.h[i] + ' ' + y, center: nf(m.TOTAL, 0), centerLabel: MGT.hold[i] + ' ' + y, maxN: 10, minShare: 0 }) + '</div>' : '') + '</div><p class="di-movers-hint" style="margin:8px 0 0">' + esc(MGT.note[i]) + '</p>';
  }
  /* Alemania: precios BLE por grupo de Länder */
  var DE_EN = { BW: 'Baden-Württemberg', BY: 'Bavaria', BE: 'Berlin', BB: 'Brandenburg', HB: 'Bremen', HH: 'Hamburg', HE: 'Hesse', MV: 'Mecklenburg-Western Pomerania', NI: 'Lower Saxony', NW: 'North Rhine-Westphalia', RP: 'Rhineland-Palatinate', SL: 'Saarland', SN: 'Saxony', ST: 'Saxony-Anhalt', SH: 'Schleswig-Holstein', TH: 'Thuringia' };
  function deGroupHas(txt, en) { return txt.split(/\s*\/\s*|,\s*|\s+and\s+/).some(function (z) { return z === en; }); }
  function dePrices(x) {
    return get('data/catalog/DE.json').then(function (d) {   // catalogo del pais (160 KB) en lugar de germany-stats.json (1,2 MB)
      var S = d && d.series, en = DE_EN[x.r]; if (!S || !en) return null; var t = tt(), milk = [], meat = [];
      S.forEach(function (s) {
        if (s.latest == null) return;
        if (s.group === 'milk_regions') { var m = /^(.*), (organic|conventional) milk/.exec(s.label); if (m && deGroupHas(m[1], en)) milk.push([esc(m[1]), esc(t[m[2] === 'organic' ? 'organic' : 'conv']), nf(s.latest, 2) + ' <span style="color:var(--text-faint);font-size:12px">' + esc(t.pricesCt) + '</span>', s.changePct != null ? esc(pct(s.changePct)) : '', esc(day(s.latestPeriod))]); }
        else if (s.group === 'meat_regions') { var q = /^(.*): (.*)$/.exec(s.label); if (q && deGroupHas(q[2], en)) meat.push([esc(q[1]), esc(q[2]), nf(s.latest, 2) + ' <span style="color:var(--text-faint);font-size:12px">' + esc(t.per100) + '</span>', s.changePct != null ? esc(pct(s.changePct)) : '', esc(day(s.latestPeriod))]); }
      });
      if (!milk.length && !meat.length) return null;
      milk.sort(function (a, c) { return a[0] < c[0] ? -1 : 1; }); meat.sort(function (a, c) { return a[0] < c[0] ? -1 : 1; });
      var body = (milk.length ? '<h3 style="margin:0 0 4px;font-size:14px">' + esc(t.milkStd) + '</h3>' + table([t.group, t.kind, t.price, t.vs, t.date2], milk, 560) : '') + (meat.length ? '<h3 style="margin:14px 0 4px;font-size:14px">' + esc(LBL.deMeat[li()]) + '</h3>' + table([t.product, t.group, t.price, t.vs, t.date2], meat, 620) : '');
      return card(t.deprices, t.depricesSub, body, cite('ble'));
    });
  }
  /* ---------- Australia: exportaciones por estado (ABS) ---------- */
  var TAU = {es: { auex: 'Exportaciones agroalimentarias', auexSub: 'Valor de las exportaciones de mercancías del estado por año natural completo (ABS, comercio internacional por estado de origen), millones de dólares australianos. Los estados suman algo menos que el total nacional porque la ABS no asigna toda la mercancía a un estado.', auAll: 'Total agroalimentario', auShare: 'Peso en Australia', auProd: 'Producto', auNote: 'No hay dato publicado de producción, superficie ni precios por estado en una fuente abierta que podamos reutilizar; por eso esta página solo muestra comercio.', auLive: 'Animales vivos', auBeef: 'Carne bovina', auSheep: 'Otras carnes (ovino)', auMilk: 'Leche y nata', auCheese: 'Queso', auWheat: 'Trigo', auBarley: 'Cebada', auMaize: 'Maíz', auSugar: 'Azúcar', auWine: 'Bebidas alcohólicas (vino)', auOil: 'Oleaginosas', auCotton: 'Algodón', auWool: 'Lana' },
    en: { auex: 'Agri-food exports', auexSub: 'Value of the state’s merchandise exports by full calendar year (ABS, international trade by state of origin), million Australian dollars. States add up to a little less than the national total because the ABS does not allocate every shipment to a state.', auAll: 'Agri-food total', auShare: 'Share of Australia', auProd: 'Product', auNote: 'No production, area or price data by state is published in an open source we can reuse, so this page only shows trade.', auLive: 'Live animals', auBeef: 'Bovine meat', auSheep: 'Other meat (incl. sheep meat)', auMilk: 'Milk and cream', auCheese: 'Cheese', auWheat: 'Wheat', auBarley: 'Barley', auMaize: 'Maize', auSugar: 'Sugar', auWine: 'Alcoholic beverages (wine)', auOil: 'Oilseeds', auCotton: 'Cotton', auWool: 'Wool' },
    fr: { auex: 'Exportations agroalimentaires', auexSub: 'Valeur des exportations de marchandises de l’État par année civile complète (ABS, commerce international par État d’origine), millions de dollars australiens. Les États totalisent un peu moins que le total national car l’ABS n’attribue pas toute la marchandise à un État.', auAll: 'Total agroalimentaire', auShare: 'Part de l’Australie', auProd: 'Produit', auNote: 'Aucune donnée de production, de superficie ou de prix par État n’est publiée dans une source ouverte réutilisable ; cette page ne montre donc que le commerce.', auLive: 'Animaux vivants', auBeef: 'Viande bovine', auSheep: 'Autres viandes (ovine)', auMilk: 'Lait et crème', auCheese: 'Fromage', auWheat: 'Blé', auBarley: 'Orge', auMaize: 'Maïs', auSugar: 'Sucre', auWine: 'Boissons alcooliques (vin)', auOil: 'Oléagineux', auCotton: 'Coton', auWool: 'Laine' },
    it: { auex: 'Esportazioni agroalimentari', auexSub: 'Valore delle esportazioni di merci dello stato per anno solare completo (ABS, commercio internazionale per stato di origine), milioni di dollari australiani. Gli stati sommano un po’ meno del totale nazionale perché l’ABS non attribuisce tutta la merce a uno stato.', auAll: 'Totale agroalimentare', auShare: 'Peso in Australia', auProd: 'Prodotto', auNote: 'Non ci sono dati di produzione, superficie o prezzi per stato in una fonte aperta riutilizzabile; questa pagina mostra quindi solo il commercio.', auLive: 'Animali vivi', auBeef: 'Carne bovina', auSheep: 'Altre carni (ovine)', auMilk: 'Latte e panna', auCheese: 'Formaggio', auWheat: 'Frumento', auBarley: 'Orzo', auMaize: 'Mais', auSugar: 'Zucchero', auWine: 'Bevande alcoliche (vino)', auOil: 'Semi oleosi', auCotton: 'Cotone', auWool: 'Lana' } };
  Object.keys(TAU).forEach(function (l) { Object.keys(TAU[l]).forEach(function (k) { T[l][k] = TAU[l][k]; }); });
  var AU_P = [['agrifood', 'auAll'], ['beef', 'auBeef'], ['sheepmeat', 'auSheep'], ['wheat', 'auWheat'], ['barley', 'auBarley'], ['maize', 'auMaize'], ['oilseeds', 'auOil'], ['cotton', 'auCotton'], ['wool', 'auWool'], ['wine', 'auWine'], ['sugar', 'auSugar'], ['milk', 'auMilk'], ['cheese', 'auCheese'], ['live', 'auLive']];
  function auExports(x) {
    return get('data/au-states.json').then(function (d) {
      var S = d && d.states, b = S && S[x.r]; if (!b || !b.agrifood) return null; var t = tt(), y = b.agrifood[b.agrifood.length - 1][0], rows = [], av = [], ak = [];
      var tot = function (k, yy) { var s = 0; Object.keys(S).forEach(function (st) { s += (S[st][k] ? ycell(S[st][k], yy) : 0) || 0; }); return s; };
      AU_P.forEach(function (z) { var p = b[z[0]], v = p ? ycell(p, y) : null; if (v == null || v <= 0) return; var pv = ycell(p, y - 1), all = tot(z[0], y);
        rows.push([esc(t[z[1]]), nf(v, dec(v)), pv ? esc(pct((v / pv - 1) * 100)) : '', all ? sharePct(v, all) : '']); av.push(v); ak.push(z[0]); });
      var rkA = rankRows(rows, av, 'value', function (i) { return ak[i] === 'agrifood'; });
      var body = '<p class="di-movers-hint" style="margin:0 0 8px">' + esc(t.yearL) + ' ' + y + '</p>' + table([t.auProd, 'A$ M', t.eaYoy, t.auShare], rkA.rows, 460) + rkA.note;
      body += window.DehesaChart.render({ series: [{ name: t.auAll, color: '#2f6b4a', pts: b.agrifood.map(function (p) { return { x: Date.UTC(p[0], 0, 1), y: p[1], l: String(p[0]) }; }) }], xMode: 'time', yMin: 0, yTitle: 'A$ M', noLegend: true, aria: t.auex + ' ' + nm(C.AU, x.r), vFmt: function (v) { return nf(v, dec(v)) + ' A$ M'; }, yFmt: function (v) { return nf(v, 0); }, xFmt: function (v) { return new Date(v).getUTCFullYear(); } });
      body += '<p class="di-movers-hint" style="margin:8px 0 0">' + esc(t.auNote) + '</p>';
      return card(t.auex, t.auexSub, body, cite('abs'));
    });
  }

  /* Argentina: cultivos extensivos de la provincia (MAGyP, Estimaciones agricolas, CC BY 4.0) */
  var ART = { es: ['Cultivos extensivos', 'Superficie sembrada, producción y rendimiento de la provincia en la última campaña, y su peso en el total de Argentina.', 'Cultivo', 'Sembrada (ha)', 'Producción (t)', 'Rendimiento (kg/ha)', 'Frente a la campaña anterior', 'Parte de Argentina', 'Campaña', 'Producción por campaña (miles de t)', 'Suma de los departamentos que publica el Ministerio; el rendimiento es producción entre superficie cosechada.'],
    en: ['Field crops', 'Area sown, production and yield in the province in the latest season, and its share of Argentina’s total.', 'Crop', 'Sown (ha)', 'Production (t)', 'Yield (kg/ha)', 'Vs previous season', 'Share of Argentina', 'Season', 'Production by season (thousand t)', 'Sum of the departments published by the Ministry; yield is production divided by harvested area.'],
    fr: ['Grandes cultures', 'Surface semée, production et rendement de la province lors de la dernière campagne, et sa part dans le total de l’Argentine.', 'Culture', 'Semée (ha)', 'Production (t)', 'Rendement (kg/ha)', 'Par rapport à la campagne précédente', 'Part de l’Argentine', 'Campagne', 'Production par campagne (milliers de t)', 'Somme des départements publiés par le ministère ; le rendement est la production divisée par la surface récoltée.'],
    it: ['Colture estensive', 'Superficie seminata, produzione e resa della provincia nell’ultima campagna, e la sua quota sul totale dell’Argentina.', 'Coltura', 'Seminata (ha)', 'Produzione (t)', 'Resa (kg/ha)', 'Rispetto alla campagna precedente', 'Quota dell’Argentina', 'Campagna', 'Produzione per campagna (migliaia di t)', 'Somma dei dipartimenti pubblicati dal Ministero; la resa è la produzione divisa per la superficie raccolta.'] };
  var ARC = { soja: ['Soybean', 'Soja', 'Soja', 'Soia'], maiz: ['Maize', 'Maíz', 'Maïs', 'Mais'], trigo: ['Wheat', 'Trigo', 'Blé', 'Frumento'], girasol: ['Sunflower', 'Girasol', 'Tournesol', 'Girasole'], cebada: ['Barley', 'Cebada', 'Orge', 'Orzo'], sorgo: ['Sorghum', 'Sorgo', 'Sorgho', 'Sorgo'], mani: ['Groundnut', 'Maní', 'Arachide', 'Arachide'], algodon: ['Cotton', 'Algodón', 'Coton', 'Cotone'], arroz: ['Rice', 'Arroz', 'Riz', 'Riso'], avena: ['Oats', 'Avena', 'Avoine', 'Avena'] };
  function arCrops(x) {
    return get('data/ar-provinces.json').then(function (d) {
      var P = d && d.provinces && d.provinces[x.r]; if (!P) return null;
      var L = ART[lang()] || ART.es, li = L4[lang()] || 0, cs = d.campaigns, c = d.lastCampaign, pc = cs[cs.length - 2], rows = [];
      Object.keys(P).map(function (k) { return [k, (P[k][c] || [0, 0, 0])[2]]; }).sort(function (a, b) { return b[1] - a[1]; }).forEach(function (z) {
        var k = z[0], v = P[k][c]; if (!v || !(v[2] > 0)) return; var pv = P[k][pc], n = d.national[k] && d.national[k][c];
        rows.push([esc((ARC[k] || [k, k, k, k])[li]), nf(v[0], 0), nf(v[2], 0), v[3] ? nf(v[3], 0) : '–', pv && pv[2] ? esc(pct((v[2] / pv[2] - 1) * 100)) : '–', n && n[2] ? sharePct(v[2], n[2]) : '–']);
      });
      if (!rows.length) return null;
      var body = '<p class="di-movers-hint" style="margin:0 0 8px">' + esc(L[8]) + ' ' + esc(c) + '</p>' + table([L[2], L[3], L[4], L[5], L[6], L[7]], rows, 620);
      var cols = { soja: '#2f6b4a', maiz: '#c99a2e', trigo: '#8a5a2b' }, ser = [];
      ['soja', 'maiz', 'trigo'].forEach(function (k) { if (!P[k]) return; ser.push({ name: (ARC[k] || [k])[li], color: cols[k], pts: cs.filter(function (cc) { return P[k][cc]; }).map(function (cc) { return { x: Date.UTC(+cc.slice(0, 4), 6, 1), y: P[k][cc][2] / 1000, l: cc }; }) }); });
      if (ser.length && window.DehesaChart) body += '<h3 style="font-size:14px;margin:14px 0 4px">' + esc(L[9]) + '</h3>' + window.DehesaChart.render({ series: ser, xMode: 'time', yMin: 0, yTitle: 'kt' });
      body += '<p class="di-movers-hint" style="margin:8px 0 0">' + esc(L[10]) + '</p>';
      return card(L[0], L[1], body, cite('magyp_estimaciones', c));
    });
  }
  var UYT = {
    es: { h1: 'Ganado y tierra', sub: 'Existencias de ganado declaradas a DICOSE y precios de la tierra del Ministerio de Ganadería (MGAP) del departamento en el último año publicado, y su peso en el total de Uruguay.', c0: 'Concepto', c1: 'Último año', c2: 'Valor', c3: 'Frente al año anterior', c4: 'Parte de Uruguay', c5: 'Puesto',
      forest: 'Bosque plantado (ha)', vs: 'frente a', fnote: 'Bosque plantado: superficie de la cartografía forestal nacional del MGAP (imágenes Sentinel-2) sumada por departamento. Son ediciones puntuales (2018 y 2021), no una serie anual; la variación compara las dos y puede reflejar cambios de método además de cambios reales.', sp: { cattle: 'Bovinos (cabezas)', sheep: 'Ovinos (cabezas)', 'dairy-cattle': 'Bovinos de leche (cabezas)' }, sale: 'Compraventa de tierra (USD/ha)', rent: 'Arrendamiento de tierra (USD/ha al año)',
      note: 'Existencias DICOSE «propios y ajenos dentro del establecimiento» al departamento donde está registrado el tenedor, que puede diferir de donde pastan los animales; bovinos y bovinos de leche son categorías distintas y no se suman. Tierra: promedio ponderado por hectárea de las operaciones del año; solo se publica con los dos semestres. El puesto ordena los departamentos con dato.' },
    en: { h1: 'Livestock and land', sub: 'Livestock declared to DICOSE and land prices from the Ministry of Livestock (MGAP) for the department in the latest published year, and its share of Uruguay’s total.', c0: 'Item', c1: 'Latest year', c2: 'Value', c3: 'Vs previous year', c4: 'Share of Uruguay', c5: 'Rank',
      forest: 'Planted forest (ha)', vs: 'vs', fnote: 'Planted forest: area from the national forest map of the Ministry of Livestock (MGAP, Sentinel-2 imagery) summed by department. These are one-off editions (2018 and 2021), not an annual series; the change compares the two and may reflect method changes as well as real ones.', sp: { cattle: 'Cattle (head)', sheep: 'Sheep (head)', 'dairy-cattle': 'Dairy cattle (head)' }, sale: 'Land sales (USD/ha)', rent: 'Land rent (USD/ha per year)',
      note: 'DICOSE holdings “own and others’ animals inside the holding” are assigned to the department where the holder is registered, which can differ from where the animals graze; cattle and dairy cattle are separate categories and are not added up. Land: hectare-weighted average of the year’s transactions; published only when both half-years exist. Rank orders the departments that have data.' },
    fr: { h1: 'Élevage et terres', sub: 'Cheptel déclaré à la DICOSE et prix des terres du ministère de l’Élevage (MGAP) pour le département lors de la dernière année publiée, et sa part dans le total de l’Uruguay.', c0: 'Poste', c1: 'Dernière année', c2: 'Valeur', c3: 'Par rapport à l’année précédente', c4: 'Part de l’Uruguay', c5: 'Rang',
      forest: 'Forêt plantée (ha)', vs: 'par rapport à', fnote: 'Forêt plantée : superficie de la cartographie forestière nationale du MGAP (images Sentinel-2) additionnée par département. Ce sont des éditions ponctuelles (2018 et 2021), pas une série annuelle ; la variation compare les deux et peut refléter des changements de méthode en plus de changements réels.', sp: { cattle: 'Bovins (têtes)', sheep: 'Ovins (têtes)', 'dairy-cattle': 'Bovins laitiers (têtes)' }, sale: 'Vente de terres (USD/ha)', rent: 'Fermage des terres (USD/ha par an)',
      note: 'Effectifs DICOSE « propres et d’autrui dans l’exploitation » rattachés au département où le détenteur est enregistré, qui peut différer de celui où paissent les animaux ; bovins et bovins laitiers sont des catégories distinctes, non additionnées. Terres : moyenne pondérée à l’hectare des transactions de l’année ; publiée seulement avec les deux semestres. Le rang classe les départements disposant de données.' },
    it: { h1: 'Bestiame e terra', sub: 'Capi dichiarati alla DICOSE e prezzi della terra del Ministero dell’Allevamento (MGAP) per il dipartimento nell’ultimo anno pubblicato, e la sua quota sul totale dell’Uruguay.', c0: 'Voce', c1: 'Ultimo anno', c2: 'Valore', c3: 'Rispetto all’anno prima', c4: 'Quota dell’Uruguay', c5: 'Posizione',
      forest: 'Bosco piantato (ha)', vs: 'rispetto al', fnote: 'Bosco piantato: superficie della cartografia forestale nazionale del MGAP (immagini Sentinel-2) sommata per dipartimento. Sono edizioni puntuali (2018 e 2021), non una serie annuale; la variazione confronta le due e può riflettere cambi di metodo oltre a cambiamenti reali.', sp: { cattle: 'Bovini (capi)', sheep: 'Ovini (capi)', 'dairy-cattle': 'Bovini da latte (capi)' }, sale: 'Compravendita di terra (USD/ha)', rent: 'Affitto di terra (USD/ha all’anno)',
      note: 'Consistenze DICOSE «propri e altrui nello stabilimento» assegnate al dipartimento in cui è registrato il detentore, che può differire da quello dove pascolano gli animali; bovini e bovini da latte sono categorie distinte e non si sommano. Terra: media ponderata per ettaro delle operazioni dell’anno; pubblicata solo con i due semestri. La posizione ordina i dipartimenti con dati.' } };
  function uyDept(x) {
    return get('data/uruguay-departments.json').then(function (d) {
      if (!d || !d.livestock) return null;
      var L = UYT[lang()] || UYT.es, rows = [], r = x.r;
      function last(o) { var ys = Object.keys(o || {}).sort(); return ys.length ? ys[ys.length - 1] : null; }
      function line(label, y, v, pv, nat, rank, n, dec) {
        rows.push([esc(label), esc(y), nf(v, dec), pv ? esc(pct((v / pv - 1) * 100)) : '–', nat ? sharePct(v, nat) : '–', rank ? rank + ' / ' + n : '–']);
      }
      ['cattle', 'sheep', 'dairy-cattle'].forEach(function (sp) {
        var S = d.livestock[sp], y = last(S); if (!y || !S[y] || S[y][r] == null) return;
        var py = String(+y - 1), tot = 0, ks = Object.keys(S[y]), better = 0; ks.forEach(function (k) { tot += S[y][k]; if (S[y][k] > S[y][r]) better++; });
        line(L.sp[sp], y, S[y][r], S[py] && S[py][r], tot, better + 1, ks.length, 0);
      });
      ['sale', 'rent'].forEach(function (kd) {
        var S = d.land && d.land[kd], y = last(S); if (!y || !S[y] || !S[y][r]) return;
        var py = String(+y - 1), ks = Object.keys(S[y]), better = 0; ks.forEach(function (k) { if (S[y][k].usdHa > S[y][r].usdHa) better++; });
        line(L[kd], y, S[y][r].usdHa, S[py] && S[py][r] && S[py][r].usdHa, 0, better + 1, ks.length, 0);
      });
      var F = d.forest && d.forest.byDept;
      if (F && F[r] && F[r].total > 0) {
        var fk = Object.keys(F), ft = 0, fb = 0; fk.forEach(function (k) { ft += F[k].total; if (F[k].total > F[r].total) fb++; });
        var FP = d.forest.previous && d.forest.previous.byDept && d.forest.previous.byDept[r], fch = FP && FP.total > 0 ? pct((F[r].total / FP.total - 1) * 100) + ' (' + L.vs + ' ' + d.forest.previous.year + ')' : '–';
        rows.push([esc(L.forest), esc(d.forest.year), nf(F[r].total, 0), esc(fch), sharePct(F[r].total, ft), (fb + 1) + ' / ' + fk.length]);
      }
      if (!rows.length) return null;
      var body = table([L.c0, L.c1, L.c2, L.c3, L.c4, L.c5], rows, 620) + '<p class="di-movers-hint" style="margin:8px 0 0">' + esc(L.note + (F && F[r] ? ' ' + L.fnote : '')) + '</p>';
      return card(L.h1, L.sub, body, cite('uruguay_datos_abiertos', last(d.livestock.cattle)));
    });
  }
  var MODS = { UY: [['uydept', uyDept]], AR: [['arcrops', arCrops]], US: [['drought', usDrought], ['crops', usCrops], ['cattle', usCattle], ['bids', usBids], ['fert', usFert], ['tax', usTax]], CA: [['drought', caDrought], ['cacrops', caCrops], ['lvst', caLivestock], ['inc', caIncome], ['rec', caReceipts], ['costs', caCosts], ['prices', caPrices], ['fuel', caFuel]], ES: [['eaa', euEaa], ['recan', esRecan], ['ercrops', euCrops], ['erlive', euLive], ['erfarms', euFarms]], FR: [['eaa', euEaa], ['ercrops', euCrops], ['erlive', euLive], ['erfarms', euFarms]], NL: [['eaa', euEaa], ['ercrops', euCrops], ['erlive', euLive], ['erfarms', euFarms]], AT: [['eaa', euEaa], ['ercrops', euCrops], ['erlive', euLive], ['erfarms', euFarms]], BE: [['eaa', euEaa], ['ercrops', euCrops], ['erlive', euLive], ['erfarms', euFarms]], DK: [['eaa', euEaa], ['ercrops', euCrops], ['erlive', euLive], ['erfarms', euFarms]], PL: [['eaa', euEaa], ['ercrops', euCrops], ['erlive', euLive], ['erfarms', euFarms]], PT: [['eaa', euEaa], ['ercrops', euCrops], ['erlive', euLive], ['erfarms', euFarms]], CH: [['eaa', euEaa], ['ercrops', euCrops], ['erlive', euLive], ['erfarms', euFarms]], IE: [['eaa', euEaa], ['ercrops', euCrops], ['erlive', euLive], ['erfarms', euFarms]], EL: [['eaa', euEaa], ['ercrops', euCrops], ['erlive', euLive], ['erfarms', euFarms]], FI: [['eaa', euEaa], ['ercrops', euCrops], ['erlive', euLive], ['erfarms', euFarms]], BG: [['eaa', euEaa], ['ercrops', euCrops], ['erlive', euLive], ['erfarms', euFarms]], HR: [['eaa', euEaa], ['ercrops', euCrops], ['erlive', euLive], ['erfarms', euFarms]], LT: [['eaa', euEaa], ['ercrops', euCrops], ['erlive', euLive], ['erfarms', euFarms]], SK: [['eaa', euEaa], ['ercrops', euCrops], ['erlive', euLive], ['erfarms', euFarms]], CZ: [['eaa', euEaa], ['ercrops', euCrops], ['erlive', euLive], ['erfarms', euFarms]], HU: [['eaa', euEaa], ['ercrops', euCrops], ['erlive', euLive], ['erfarms', euFarms]], RO: [['eaa', euEaa], ['ercrops', euCrops], ['erlive', euLive], ['erfarms', euFarms]], SE: [['eaa', euEaa], ['ercrops', euCrops], ['erlive', euLive], ['erfarms', euFarms]], SI: [['eaa', euEaa], ['ercrops', euCrops], ['erlive', euLive], ['erfarms', euFarms]], UK: [['eaa', euEaa], ['ercrops', euCrops], ['erlive', euLive], ['erfarms', euFarms]], IT: [['eaa', euEaa], ['ercrops', euCrops], ['erlive', euLive], ['erfarms', euFarms]], AU: [['auex', auExports]], DE: [['eaa', euEaa], ['ercrops', euCrops], ['erlive', euLive], ['erfarms', euFarms], ['deprices', dePrices]] };
  /* Denominaciones de origen de vinos y quesos con zona en la región (Francia: aires géographiques del INAO; nombres de eAmbrosia, CE) */
  var GIT = { es: ['Denominaciones de origen', 'Vinos y quesos con nombre protegido en la UE cuya zona de producción incluye esta región. Una denominación puede abarcar varias regiones.', 'Vinos', 'Quesos', 'protegida desde', 'Fuentes: © Unión Europea, eAmbrosia (CC BY 4.0); región según ', 'DOP', 'IGP', 'también en'],
    en: ['Designations of origin', 'Wines and cheeses with an EU-protected name whose production area includes this region. A designation can span several regions.', 'Wines', 'Cheeses', 'protected since', 'Sources: © European Union, eAmbrosia (CC BY 4.0); region according to ', 'PDO', 'PGI', 'also in'],
    fr: ['Appellations d’origine', 'Vins et fromages au nom protégé dans l’UE dont l’aire de production comprend cette région. Une appellation peut couvrir plusieurs régions.', 'Vins', 'Fromages', 'protégée depuis', 'Sources : © Union européenne, eAmbrosia (CC BY 4.0) ; région selon ', 'AOP', 'IGP', 'aussi en'],
    it: ['Denominazioni di origine', 'Vini e formaggi con nome protetto nell’UE la cui zona di produzione comprende questa regione. Una denominazione può coprire più regioni.', 'Vini', 'Formaggi', 'protetta dal', 'Fonti: © Unione europea, eAmbrosia (CC BY 4.0); regione secondo ', 'DOP', 'IGP', 'anche in'] };
  var GIP = { es: 'Solo las regiones con listado abierto tienen esta información; una denominación puede tener zona también en regiones sin listado.', en: 'Only regions with an open list have this information; a designation can also have area in regions without one.', fr: 'Seules les régions disposant d’une liste ouverte ont cette information ; une appellation peut aussi avoir une aire dans des régions sans liste.', it: 'Solo le regioni con un elenco aperto hanno questa informazione; una denominazione può avere zona anche in regioni senza elenco.' };
  function gizLoad() { return new Promise(function (ok) { var sc = document.createElement('script'); sc.src = 'js/gi-zone.js?v=20261015'; sc.onload = function () { window.GIZ.info().then(ok); }; sc.onerror = function () { ok(null); }; document.head.appendChild(sc); }); }
  function regGi(x) {
    var pre = x.c === 'FR' ? gizLoad() : Promise.resolve(null);
    return Promise.all([get('data/gi/' + x.c + '.json'), pre]).then(function (rr) {
      var d = rr[0], inao = rr[1], zset = {}; if (inao && inao.z) inao.z.forEach(function (f) { zset[f] = 1; });
      if (!d) return null; var g = GIT[lang()] || GIT.es, L4i = L4[lang()] || 0;
      var pick = function (k) { return (d[k] || []).filter(function (e) { return e.r && e.r.indexOf(x.r) > -1; }); };
      var W = pick('wine'), Q = pick('cheese'); if (!W.length && !Q.length) return null;
      var rn = function (r) { var v = C[x.c].names[r]; return v ? v.split('|')[L4i] : r; };
      var li = function (e) { var other = e.r.filter(function (r) { return r !== x.r; }); return '<li class="di-gi-item"><span class="di-gi-name">' + (e.u ? '<a href="' + esc(e.u) + '" target="_blank" rel="noopener noreferrer">' + esc(e.n.join(' / ')) + '</a>' : esc(e.n.join(' / '))) + '</span> <span class="di-gi-tag di-gi-' + esc(e.t) + '">' + esc(e.t === 'PDO' ? g[6] : e.t === 'PGI' ? g[7] : e.t) + '</span>' + (e.y ? ' <span class="di-gi-year">' + esc(g[4]) + ' ' + e.y + '</span>' : '') + (inao && inao.e && inao.e[e.f] ? ' <span class="di-gi-year">· ' + esc(inao.e[e.f].map(function (i) { return window.GIZ.cat(inao.cats[i], lang()); }).join(', ')) + '</span>' : '') + (zset[e.f] ? window.GIZ.btn(e.f, lang()) : '') + (other.length ? ' <span class="di-gi-year">· ' + esc(g[8]) + ' ' + esc(other.map(rn).join(', ')) + '</span>' : '') + '</li>'; };
      var part = function (lbl, A) { return A.length ? '<h3 style="font-size:14px;margin:12px 0 4px">' + esc(lbl) + ' (' + A.length + ')</h3><ul class="di-gi-list">' + A.map(li).join('') + '</ul>' : ''; };
      return '<section class="di-card" style="padding:14px 18px"><h2 style="margin:0 0 4px;font-size:17px">' + esc(g[0]) + '</h2><p class="di-movers-hint" style="margin:0">' + esc(g[1]) + '</p>' + part(g[2], W) + part(g[3], Q) + '<p class="di-movers-hint" style="margin:10px 0 0">' + esc(g[5] + (d.regionSource ? d.regionSource.name + ' (' + d.regionSource.license + ').' : '')) + (d.regionSource && d.regionSource.partial ? ' ' + esc(GIP[lang()] || GIP.es) : '') + '</p></section>';
    });
  }
  var MOD_NAME = { census: 'census', gi: 'gi', auex: 'auex', recan: 'recan', eaa: 'eaa', ercrops: 'ercrops', erlive: 'erlive', erfarms: 'erfarms', deprices: 'deprices', cacrops: 'cacrops', lvst: 'lvst', inc: 'inc', rec: 'rec', drought: 'drought', crops: 'crops', cattle: 'cattle', bids: 'bids', fert: 'fert', tax: 'tax', costs: 'costs', prices: 'prices', fuel: 'fuel' };
  /* Economía y población de la región (Eurostat NUTS 2): PIB, PIB por habitante (calculado), población y paro. Solo lo que Eurostat publica para esa región. */
  var MAC = {
    es: { t: 'Economía y población', sub: 'PIB, población, paro y peso del campo en la región según Eurostat (nivel NUTS 2). Solo se muestra lo que la fuente publica.', gdp: 'PIB', gdppc: 'PIB por habitante', pop: 'Población', unemp: 'Paro (15-74 años)', agri: 'Peso del campo', agriu: 'del VAB', agrin: 'El peso del campo es la parte del valor añadido bruto (VAB) de la región que aportan la agricultura, la silvicultura y la pesca; el porcentaje lo calcula Dehesa Index con cifras de Eurostat. No es comparable con el «% del PIB» de la ficha de país. ', yoy: 'frente al año anterior', note: 'El PIB por habitante lo calcula Dehesa Index dividiendo el PIB por la población de 1 de enero. La tasa de paro y el resto de cifras aparecen solo cuando Eurostat las publica para esa región; Dehesa Index no las estima ni suma tasas.', mn: ' M', bn: ' mil M' },
    en: { t: 'Economy and population', sub: 'GDP, population, unemployment and weight of farming in the region from Eurostat (NUTS 2 level). Only what the source publishes is shown.', gdp: 'GDP', gdppc: 'GDP per inhabitant', pop: 'Population', unemp: 'Unemployment (15-74)', agri: 'Weight of farming', agriu: 'of GVA', agrin: 'The weight of farming is the share of the region’s gross value added (GVA) that comes from agriculture, forestry and fishing; Dehesa Index calculates the percentage from Eurostat figures. It is not comparable with the “% of GDP” on the country page. ', yoy: 'vs previous year', note: 'GDP per inhabitant is calculated by Dehesa Index as GDP divided by the 1 January population. The unemployment rate and the other figures appear only when Eurostat publishes them for that region; Dehesa Index does not estimate them or add up rates.', mn: ' M', bn: ' bn' },
    fr: { t: 'Économie et population', sub: 'PIB, population, chômage et poids de l’agriculture dans la région selon Eurostat (niveau NUTS 2). Seul ce que la source publie est affiché.', gdp: 'PIB', gdppc: 'PIB par habitant', pop: 'Population', unemp: 'Chômage (15-74 ans)', agri: 'Poids de l’agriculture', agriu: 'de la VAB', agrin: 'Le poids de l’agriculture est la part de la valeur ajoutée brute (VAB) de la région qui vient de l’agriculture, de la sylviculture et de la pêche ; Dehesa Index calcule ce pourcentage à partir des chiffres d’Eurostat. Il n’est pas comparable au « % du PIB » de la fiche pays. ', yoy: 'par rapport à l’année précédente', note: 'Le PIB par habitant est calculé par Dehesa Index en divisant le PIB par la population au 1er janvier. Le taux de chômage et les autres chiffres n’apparaissent que si Eurostat les publie pour cette région ; Dehesa Index ne les estime pas et n’additionne pas de taux.', mn: ' M', bn: ' Md' },
    it: { t: 'Economia e popolazione', sub: 'PIL, popolazione, disoccupazione e peso dell’agricoltura nella regione secondo Eurostat (livello NUTS 2). Si mostra solo ciò che la fonte pubblica.', gdp: 'PIL', gdppc: 'PIL pro capite', pop: 'Popolazione', unemp: 'Disoccupazione (15-74 anni)', agri: 'Peso dell’agricoltura', agriu: 'del VAL', agrin: 'Il peso dell’agricoltura è la quota del valore aggiunto lordo (VAL) della regione che viene da agricoltura, silvicoltura e pesca; Dehesa Index calcola la percentuale con dati Eurostat. Non è confrontabile con il «% del PIL» della scheda paese. ', yoy: 'rispetto all’anno precedente', note: 'Il PIL pro capite è calcolato da Dehesa Index dividendo il PIL per la popolazione al 1° gennaio. Il tasso di disoccupazione e le altre cifre compaiono solo se Eurostat le pubblica per quella regione; Dehesa Index non le stima e non somma tassi.', mn: ' M', bn: ' mld' }
  };
  function euMacro(x) {
    return get('data/eu-regions-macro.json').then(function (d) {
      var R = d && d.regions && d.regions[x.c] && d.regions[x.c][x.r]; if (!R) return null;
      var m = MAC[lang()] || MAC.es, tiles = [], yrs = [];
      var last = function (a) { return a && a.length ? a[a.length - 1] : null; };
      var add = function (k, fmt) {
        var a = R[k], l = last(a); if (!l || l[0] < new Date().getFullYear() - 5) return; /* series paradas hace años no se muestran como actuales */ var pv = a.length > 1 && a[a.length - 2][0] === l[0] - 1 ? a[a.length - 2][1] : null; yrs.push(l[0]);
        tiles.push('<div style="min-width:130px"><div style="font-size:11px;color:var(--text-faint)">' + esc(m[k]) + '</div><div style="font-size:18px;font-weight:700;font-variant-numeric:tabular-nums">' + fmt(l[1]) + ' <span style="font-weight:400;font-size:12px;color:var(--text-faint)">(' + l[0] + ')</span></div>' +
          (pv ? '<div style="font-size:11px;color:var(--text-muted)">' + (k === 'unemp' || k === 'agri' ? esc((l[1] - pv > 0 ? '+' : l[1] - pv < 0 ? '−' : '') + nf(Math.abs(l[1] - pv), 1) + ' pp') : esc(pct((l[1] / pv - 1) * 100))) + ' ' + esc(m.yoy) + '</div>' : '') + '</div>');
      };
      add('gdp', function (v) { return nf(v, 0) + m.mn + ' €'; });
      add('gdppc', function (v) { return nf(v, 0) + ' €'; });
      add('pop', function (v) { return v >= 1e6 ? nf(v / 1e6, 2) + m.mn : nf(v / 1000, 0) + ' k'; });
      add('unemp', function (v) { return nf(v, 1) + ' %'; });
      var nb = tiles.length;
      add('agri', function (v) { return nf(v, 1) + ' % <span style="font-weight:400;font-size:12px;color:var(--text-muted)">' + esc(m.agriu) + '</span>'; });
      if (!tiles.length) return null;
      var body = '<div style="display:flex;flex-wrap:wrap;gap:14px 28px">' + tiles.join('') + '</div><p class="di-movers-hint" style="margin:10px 0 0">' + esc((tiles.length > nb ? m.agrin : '') + m.note) + '</p>';
      return card(m.t, m.sub, body, cite('eurostat', String(Math.max.apply(null, yrs))));
    });
  }
  ['ES', 'FR', 'IT', 'DE', 'NL', 'AT', 'BE', 'DK', 'PL', 'PT', 'CH', 'IE', 'EL', 'FI', 'BG', 'HR', 'LT', 'SK', 'CZ', 'HU', 'RO', 'SE', 'SI', 'UK'].forEach(function (c) { if (MODS[c]) MODS[c].unshift(['macro', euMacro]); else MODS[c] = [['macro', euMacro]]; });
  /* Economía y población de cada estado de EE. UU.: PIB (BEA), población (Census), paro (BLS) y PIB por habitante (calculado). */
  var MACUS = {
    es: { subUK: 'Población, paro y valor añadido bruto de la región o nación según la Oficina Nacional de Estadística (ONS, vía NOMIS). Solo se muestra lo que la fuente publica.', noteUK: 'La tasa de paro la calcula Dehesa Index como parados entre población activa de 16 años o más (Encuesta Anual de Población, media de 12 meses terminada en el mes indicado); no es una cifra publicada tal cual por el ONS. El valor añadido bruto (VAB) no es el PIB. El VAB por habitante lo calcula Dehesa Index con la población del mismo año. Desde el Brexit Eurostat no publica el Reino Unido, por eso estas cifras vienen del ONS.', gva: 'Valor añadido bruto (VAB)', gvapc: 'VAB por habitante', subCA: 'PIB, población y paro de la provincia o territorio según Statistics Canada. Solo se muestra lo que la fuente publica.', noteCA: 'El PIB por habitante lo calcula Dehesa Index dividiendo el PIB del año por la población a 1 de julio. El paro es la tasa mensual desestacionalizada de la población de 15 años o más; Statistics Canada no la publica para los territorios y Dehesa Index no la estima ni suma tasas.', sub: 'PIB, población y paro del estado según BEA, Census Bureau y BLS. Solo se muestra lo que las fuentes publican.', note: 'El PIB por habitante lo calcula Dehesa Index dividiendo el PIB del año por la población a 1 de julio. El paro es la tasa mensual desestacionalizada de BLS (LAUS); Dehesa Index no estima ni suma tasas.', subAU: 'Población, edad mediana, paro y tasa de empleo del estado o territorio según el ABS. Solo se muestra lo que la fuente publica; el ABS no publica el PIB por estado en esta API y no se estima.', noteAU: 'La edad mediana la calcula Dehesa Index sobre las edades simples de la población residente estimada a 30 de junio; no es una cifra publicada por el ABS. La tasa de paro y la de empleo son mensuales y desestacionalizadas (Encuesta de Población Activa, 15 años o más). Dehesa Index no estima ni suma tasas.', trendAU: 'Para el Territorio del Norte y el Territorio de la Capital el ABS solo publica la serie de tendencia (no hay serie desestacionalizada) y es la que se muestra.', epop: 'Tasa de empleo', edu: 'Con grado universitario', age: 'Edad mediana', yrs: ' años', noteacs: 'La tasa de empleo es el cociente entre empleados y población de 16 años o más (BLS, LAUS, mensual y desestacionalizada). El % con grado universitario (bachelor o superior, adultos de 25 años o más) y la edad mediana son estimaciones a 5 años de la Encuesta sobre la Comunidad Estadounidense (Census Bureau); el periodo indicado son los 5 años que cubren.', unemp: 'Paro', mn: ' M', bn: ' mil M' },
    en: { subUK: 'Population, unemployment and gross value added of the region or nation from the Office for National Statistics (ONS, via NOMIS). Only what the source publishes is shown.', noteUK: 'The unemployment rate is calculated by Dehesa Index as unemployed divided by the economically active population aged 16 and over (Annual Population Survey, 12-month average ending in the month shown); it is not a figure published as such by the ONS. Gross value added (GVA) is not GDP. GVA per inhabitant is calculated by Dehesa Index with the same year’s population. Eurostat has not published the United Kingdom since Brexit, so these figures come from the ONS.', gva: 'Gross value added (GVA)', gvapc: 'GVA per inhabitant', subCA: 'GDP, population and unemployment of the province or territory from Statistics Canada. Only what the source publishes is shown.', noteCA: 'GDP per inhabitant is calculated by Dehesa Index as the year’s GDP divided by the 1 July population. Unemployment is the seasonally adjusted monthly rate for people aged 15 and over; Statistics Canada does not publish it for the territories, and Dehesa Index does not estimate it or add up rates.', sub: 'GDP, population and unemployment of the state from BEA, the Census Bureau and BLS. Only what the sources publish is shown.', note: 'GDP per inhabitant is calculated by Dehesa Index as the year’s GDP divided by the 1 July population. Unemployment is the seasonally adjusted monthly rate from BLS (LAUS); Dehesa Index does not estimate it or add up rates.', subAU: 'Population, median age, unemployment and employment rate of the state or territory from the ABS. Only what the source publishes is shown; the ABS API does not publish GDP by state and it is not estimated.', noteAU: 'Median age is calculated by Dehesa Index from single-year estimated resident population at 30 June; it is not a figure published by the ABS. Unemployment and employment rates are monthly and seasonally adjusted (Labour Force Survey, aged 15 and over). Dehesa Index does not estimate or add up rates.', trendAU: 'For the Northern Territory and the Australian Capital Territory the ABS only publishes the trend series (there is no seasonally adjusted series) and that is what is shown.', epop: 'Employment rate', edu: 'With a university degree', age: 'Median age', yrs: ' years', noteacs: 'The employment rate is employed people divided by the population aged 16+ (BLS, LAUS, monthly, seasonally adjusted). The share with a university degree (bachelor’s or higher, adults aged 25+) and the median age are 5-year estimates from the American Community Survey (Census Bureau); the period shown is the 5 years they cover.', unemp: 'Unemployment', mn: ' M', bn: ' bn' },
    fr: { subUK: 'Population, chômage et valeur ajoutée brute de la région ou de la nation selon l’Office for National Statistics (ONS, via NOMIS). Seul ce que la source publie est affiché.', noteUK: 'Le taux de chômage est calculé par Dehesa Index comme les chômeurs divisés par la population active de 16 ans et plus (Annual Population Survey, moyenne sur 12 mois se terminant le mois indiqué) ; ce n’est pas un chiffre publié tel quel par l’ONS. La valeur ajoutée brute (VAB) n’est pas le PIB. La VAB par habitant est calculée par Dehesa Index avec la population de la même année. Depuis le Brexit, Eurostat ne publie plus le Royaume-Uni : ces chiffres viennent de l’ONS.', gva: 'Valeur ajoutée brute (VAB)', gvapc: 'VAB par habitant', subCA: 'PIB, population et chômage de la province ou du territoire selon Statistique Canada. Seul ce que la source publie est affiché.', noteCA: 'Le PIB par habitant est calculé par Dehesa Index en divisant le PIB de l’année par la population au 1er juillet. Le chômage est le taux mensuel désaisonnalisé des 15 ans et plus ; Statistique Canada ne le publie pas pour les territoires et Dehesa Index ne l’estime pas et n’additionne pas de taux.', sub: 'PIB, population et chômage de l’État selon le BEA, le Census Bureau et le BLS. Seul ce que les sources publient est affiché.', note: 'Le PIB par habitant est calculé par Dehesa Index en divisant le PIB de l’année par la population au 1er juillet. Le chômage est le taux mensuel désaisonnalisé du BLS (LAUS) ; Dehesa Index ne l’estime pas et n’additionne pas de taux.', subAU: 'Population, âge médian, chômage et taux d’emploi de l’État ou du territoire selon l’ABS. Seul ce que la source publie est affiché ; l’API de l’ABS ne publie pas le PIB par État et il n’est pas estimé.', noteAU: 'L’âge médian est calculé par Dehesa Index à partir de la population résidente estimée par âge simple au 30 juin ; ce n’est pas un chiffre publié par l’ABS. Les taux de chômage et d’emploi sont mensuels et désaisonnalisés (enquête sur la population active, 15 ans et plus). Dehesa Index ne les estime pas et n’additionne pas de taux.', trendAU: 'Pour le Territoire du Nord et le Territoire de la capitale, l’ABS ne publie que la série de tendance (pas de série désaisonnalisée) ; c’est celle qui est affichée.', epop: 'Taux d’emploi', edu: 'Diplômés de l’université', age: 'Âge médian', yrs: ' ans', noteacs: 'Le taux d’emploi est le rapport entre les personnes en emploi et la population de 16 ans et plus (BLS, LAUS, mensuel, désaisonnalisé). La part de diplômés de l’université (bachelor ou plus, adultes de 25 ans et plus) et l’âge médian sont des estimations sur 5 ans de l’American Community Survey (Census Bureau) ; la période indiquée est celle des 5 ans couverts.', unemp: 'Chômage', mn: ' M', bn: ' Md' },
    it: { subUK: 'Popolazione, disoccupazione e valore aggiunto lordo della regione o nazione secondo l’Office for National Statistics (ONS, via NOMIS). Si mostra solo ciò che la fonte pubblica.', noteUK: 'Il tasso di disoccupazione è calcolato da Dehesa Index come disoccupati diviso popolazione attiva di 16 anni e più (Annual Population Survey, media su 12 mesi che termina nel mese indicato); non è un dato pubblicato tale e quale dall’ONS. Il valore aggiunto lordo (VAL) non è il PIL. Il VAL per abitante è calcolato da Dehesa Index con la popolazione dello stesso anno. Dalla Brexit Eurostat non pubblica più il Regno Unito: questi dati vengono dall’ONS.', gva: 'Valore aggiunto lordo (VAL)', gvapc: 'VAL per abitante', subCA: 'PIL, popolazione e disoccupazione della provincia o del territorio secondo Statistics Canada. Si mostra solo ciò che la fonte pubblica.', noteCA: 'Il PIL pro capite è calcolato da Dehesa Index dividendo il PIL dell’anno per la popolazione al 1° luglio. La disoccupazione è il tasso mensile destagionalizzato dei 15 anni e più; Statistics Canada non lo pubblica per i territori e Dehesa Index non lo stima e non somma tassi.', sub: 'PIL, popolazione e disoccupazione dello stato secondo BEA, Census Bureau e BLS. Si mostra solo ciò che le fonti pubblicano.', note: 'Il PIL pro capite è calcolato da Dehesa Index dividendo il PIL dell’anno per la popolazione al 1° luglio. La disoccupazione è il tasso mensile destagionalizzato del BLS (LAUS); Dehesa Index non lo stima e non somma tassi.', subAU: 'Popolazione, età mediana, disoccupazione e tasso di occupazione dello stato o territorio secondo l’ABS. Si mostra solo ciò che la fonte pubblica; l’API dell’ABS non pubblica il PIL per stato e non viene stimato.', noteAU: 'L’età mediana è calcolata da Dehesa Index dalla popolazione residente stimata per età singola al 30 giugno; non è una cifra pubblicata dall’ABS. I tassi di disoccupazione e di occupazione sono mensili e destagionalizzati (indagine sulle forze di lavoro, 15 anni e più). Dehesa Index non li stima e non somma tassi.', trendAU: 'Per il Territorio del Nord e il Territorio della Capitale l’ABS pubblica solo la serie di tendenza (non c’è una serie destagionalizzata) ed è quella mostrata.', epop: 'Tasso di occupazione', edu: 'Con laurea', age: 'Età mediana', yrs: ' anni', noteacs: 'Il tasso di occupazione è il rapporto tra occupati e popolazione di 16 anni e più (BLS, LAUS, mensile, destagionalizzato). La quota di laureati (bachelor o superiore, adulti di 25 anni e più) e l’età mediana sono stime a 5 anni dell’American Community Survey (Census Bureau); il periodo indicato è quello dei 5 anni coperti.', unemp: 'Disoccupazione', mn: ' M', bn: ' mld' }
  };
  function nMacro(file, cur, srcs, k, x) {
    return get(file).then(function (d) {
      var R = d && d.regions && d.regions[x.r]; if (!R) return null;
      var m = MAC[lang()] || MAC.es, u = MACUS[lang()] || MACUS.es, tiles = [], yrs = [];
      var last = function (a) { return a && a.length ? a[a.length - 1] : null; };
      var add = function (k, fmt, lab) {
        var a = R[k], l = last(a); if (!l) return; var mo = typeof l[0] === 'string'; var pv = null;
        if (mo) { var y = +l[0].slice(0, 4), p = (y - 1) + l[0].slice(4); for (var i = 0; i < a.length; i++) if (a[i][0] === p) pv = a[i][1]; yrs.push(y); }
        else { pv = a.length > 1 && a[a.length - 2][0] === l[0] - 1 ? a[a.length - 2][1] : null; yrs.push(l[0]); }
        var per = mo ? l[0].slice(0, 4) + '-' + l[0].slice(5) : (k === 'edu' || k === 'age' ? (l[0] - 4) + '–' + l[0] : String(l[0]));
        if (mo) { try { per = new Date(Date.UTC(+l[0].slice(0, 4), +l[0].slice(5) - 1, 1)).toLocaleDateString(lang(), { month: 'short', year: 'numeric', timeZone: 'UTC' }); } catch (e) {} }
        tiles.push('<div style="min-width:130px"><div style="font-size:11px;color:var(--text-faint)">' + esc(lab) + '</div><div style="font-size:18px;font-weight:700;font-variant-numeric:tabular-nums">' + fmt(l[1]) + ' <span style="font-weight:400;font-size:12px;color:var(--text-faint)">(' + esc(per) + ')</span></div>' +
          (pv != null ? '<div style="font-size:11px;color:var(--text-muted)">' + (k === 'unemp' || k === 'epop' || k === 'edu' || k === 'age' ? esc((l[1] - pv > 0 ? '+' : l[1] - pv < 0 ? '−' : '') + nf(Math.abs(l[1] - pv), 1) + (k === 'age' ? ' ' + u.yrs : ' pp')) : esc(pct((l[1] / pv - 1) * 100))) + ' ' + esc(m.yoy) + '</div>' : '') + '</div>');
      };
      add('gdp', function (v) { return cur[0] + nf(v / 1000, 1) + m.bn + cur[1]; }, m.gdp);
      add('gva', function (v) { return cur[0] + nf(v / 1000, 1) + m.bn + cur[1]; }, u.gva || 'GVA');
      add('gvapc', function (v) { return cur[0] + nf(v, 0) + cur[1]; }, u.gvapc || 'GVA per head');
      add('gdppc', function (v) { return cur[0] + nf(v, 0) + cur[1]; }, m.gdppc);
      add('pop', function (v) { return v >= 1e6 ? nf(v / 1e6, 2) + m.mn : nf(v / 1000, 0) + ' k'; }, m.pop);
      add('unemp', function (v) { return nf(v, 1) + ' %'; }, u.unemp);
      add('epop', function (v) { return nf(v, 1) + ' %'; }, u.epop);
      add('edu', function (v) { return nf(v, 1) + ' %'; }, u.edu);
      add('age', function (v) { return nf(v, 1) + ' ' + u.yrs; }, u.age);
      if (!tiles.length) return null;
      var body = '<div style="display:flex;flex-wrap:wrap;gap:14px 28px">' + tiles.join('') + '</div><p class="di-movers-hint" style="margin:10px 0 0">' + esc(u['note' + k] || u.note) + (k === '' && (R.edu || R.age) ? ' ' + esc(u.noteacs) : '') + (R.adj === 'trend' ? ' ' + esc(u.trendAU) : '') + '</p>';
      return card(m.t, u['sub' + k] || u.sub, body, srcs(R));
    });
  }
  var perOf = function (a) { return a && a.length ? String(a[a.length - 1][0]) : ''; };
  function usMacro(x) { return nMacro('data/us-states-macro.json', ['$', ''], function (R) { return cite('bea', perOf(R.gdp)) + ' ' + cite('census', perOf(R.pop)) + ' ' + cite('bls', perOf(R.unemp)) + (R.edu ? ' ' + cite('census', perOf(R.edu), 'ACS 5-year') : ''); }, '', x); }
  function auMacro(x) { return nMacro('data/australia-states-macro.json', ['A$', ''], function (R) { return cite('abs', perOf(R.pop)) + ' ' + cite('abs', perOf(R.unemp)); }, 'AU', x); }
  function ukMacro(x) { return nMacro('data/uk-regions-macro.json', ['£', ''], function (R) { return cite('ons', perOf(R.pop)); }, 'UK', x); }
  function caMacro(x) { return nMacro('data/canada-provinces-macro.json', ['', ' CAD'], function (R) { return cite('statcan', perOf(R.gdp)); }, 'CA', x); }
  (function () { MODS.US.unshift(['macro', usMacro]); MODS.CA.unshift(['macro', caMacro]); if (!MODS.AU) MODS.AU = []; MODS.AU.unshift(['macro', auMacro]); if (MODS.UK) MODS.UK = MODS.UK.filter(function (m) { return m[0] !== 'macro'; }); else MODS.UK = []; MODS.UK.unshift(['macro', ukMacro]); })();
  MOD_NAME.macro = 'macro'; ['es', 'en', 'fr', 'it'].forEach(function (l) { if (T[l]) T[l].macro = MAC[l].t; });
  /* bloques adicionales (js/region-more.js): clima, seguros, mercados locales, cultivos y ganado de España por comunidad, agua y maíz de Francia, producción, tierra y ganado de Alemania, CBS de Países Bajos */
  var OPTIONAL = { gi: 1 };
  /* ---------- Inglaterra: renta agraria regional (Defra, Total income from farming for the regions of England) ---------- */
  var TIFFT = {
    es: { t: 'Renta agraria de la región', sub: 'Cuenta agraria regional de Defra: lo que vale lo producido, lo que se gasta en producirlo y lo que queda como renta de los agricultores (millones de libras, precios corrientes).', lead: 'Renta agraria', ha: 'por hectárea', vs: 'vs año anterior', item: 'Partida', y: 'Año', prev: 'Año anterior', chg: 'Cambio', acc: 'De la producción a la renta', prod: 'De dónde sale la producción', terr: 'Por territorio (condados y autoridades unitarias)', terrSub: 'Defra reparte la cuenta regional entre territorios con sus propias estimaciones. Ordenado por renta agraria del último año.', area: 'Territorio', out: 'Producción', tiff: 'Renta agraria', share: 'Peso en la región', ij: 'Defra publica Londres y el Sudeste como una sola región; las cifras regionales son de las dos juntas.', note: 'La renta agraria (Total Income from Farming) es lo que queda a agricultores y socios tras pagar consumos, amortizaciones, salarios, arrendamientos e intereses, sumando las ayudas. Cifras oficiales de Defra, no recalculadas.', ch: 'Renta agraria, millones de £', items: { 12: 'Producción a precios de mercado', 13: 'Ayudas ligadas al producto', 25: 'Consumos intermedios (semillas, energía, abonos, piensos…)', 27: 'Valor añadido bruto', 28: 'Amortizaciones', 31: 'Otras ayudas', 33: 'Salarios', 34: 'Arrendamientos', 35: 'Intereses', 36: 'Renta agraria' }, prods: { 1: 'Cereales', 2: 'Cultivos industriales', 3: 'Forrajes', 4: 'Hortalizas y horticultura', 5: 'Patata', 6: 'Fruta', 7: 'Otros cultivos', 8: 'Ganado (carne)', 9: 'Leche, huevos y otros', 10: 'Otras actividades agrarias', 11: 'Diversificación' } },
    en: { t: 'Regional farm income', sub: 'Defra regional agricultural account: what output is worth, what it costs to produce and what is left as farmers’ income (£ million, current prices).', lead: 'Total income from farming', ha: 'per hectare', vs: 'vs previous year', item: 'Item', y: 'Year', prev: 'Previous year', chg: 'Change', acc: 'From output to income', prod: 'Where output comes from', terr: 'By area (counties and unitary authorities)', terrSub: 'Defra splits the regional account across areas with its own estimates. Sorted by farm income in the latest year.', area: 'Area', out: 'Output', tiff: 'Farm income', share: 'Share of region', ij: 'Defra publishes London and the South East as a single region; regional figures cover both.', note: 'Total Income from Farming is what is left to farmers and partners after paying inputs, depreciation, wages, rent and interest, including subsidies. Official Defra figures, not recalculated.', ch: 'Total income from farming, £ million', items: { 12: 'Output at market prices', 13: 'Subsidies on products', 25: 'Intermediate consumption (seed, energy, fertiliser, feed…)', 27: 'Gross value added', 28: 'Depreciation', 31: 'Other subsidies', 33: 'Wages', 34: 'Rent', 35: 'Interest', 36: 'Total income from farming' }, prods: { 1: 'Cereals', 2: 'Industrial crops', 3: 'Forage', 4: 'Vegetables and horticulture', 5: 'Potatoes', 6: 'Fruit', 7: 'Other crops', 8: 'Livestock (meat)', 9: 'Milk, eggs and other', 10: 'Other farm activities', 11: 'Diversification' } },
    fr: { t: 'Revenu agricole de la région', sub: 'Compte agricole régional de Defra : ce que vaut la production, ce qu’elle coûte et ce qui reste comme revenu des agriculteurs (millions de livres, prix courants).', lead: 'Revenu agricole', ha: 'par hectare', vs: 'vs année précédente', item: 'Poste', y: 'Année', prev: 'Année précédente', chg: 'Variation', acc: 'De la production au revenu', prod: 'D’où vient la production', terr: 'Par territoire (comtés et autorités unitaires)', terrSub: 'Defra répartit le compte régional entre territoires avec ses propres estimations. Trié par revenu agricole de la dernière année.', area: 'Territoire', out: 'Production', tiff: 'Revenu agricole', share: 'Part de la région', ij: 'Defra publie Londres et le Sud-Est comme une seule région ; les chiffres régionaux couvrent les deux.', note: 'Le revenu agricole (Total Income from Farming) est ce qui reste aux agriculteurs et associés après consommations, amortissements, salaires, fermages et intérêts, aides comprises. Chiffres officiels de Defra, non recalculés.', ch: 'Revenu agricole, millions de £', items: { 12: 'Production aux prix de marché', 13: 'Aides sur les produits', 25: 'Consommations intermédiaires (semences, énergie, engrais, aliments…)', 27: 'Valeur ajoutée brute', 28: 'Amortissements', 31: 'Autres aides', 33: 'Salaires', 34: 'Fermages', 35: 'Intérêts', 36: 'Revenu agricole' }, prods: { 1: 'Céréales', 2: 'Cultures industrielles', 3: 'Fourrages', 4: 'Légumes et horticulture', 5: 'Pommes de terre', 6: 'Fruits', 7: 'Autres cultures', 8: 'Bétail (viande)', 9: 'Lait, œufs et autres', 10: 'Autres activités agricoles', 11: 'Diversification' } },
    it: { t: 'Reddito agricolo della regione', sub: 'Conto agricolo regionale di Defra: quanto vale la produzione, quanto costa produrla e cosa resta come reddito degli agricoltori (milioni di sterline, prezzi correnti).', lead: 'Reddito agricolo', ha: 'per ettaro', vs: 'vs anno precedente', item: 'Voce', y: 'Anno', prev: 'Anno precedente', chg: 'Variazione', acc: 'Dalla produzione al reddito', prod: 'Da dove viene la produzione', terr: 'Per territorio (contee e autorità unitarie)', terrSub: 'Defra ripartisce il conto regionale tra territori con stime proprie. Ordinato per reddito agricolo dell’ultimo anno.', area: 'Territorio', out: 'Produzione', tiff: 'Reddito agricolo', share: 'Quota della regione', ij: 'Defra pubblica Londra e il Sud-Est come un’unica regione; i dati regionali coprono entrambe.', note: 'Il reddito agricolo (Total Income from Farming) è ciò che resta ad agricoltori e soci dopo consumi, ammortamenti, salari, affitti e interessi, aiuti compresi. Dati ufficiali Defra, non ricalcolati.', ch: 'Reddito agricolo, milioni di £', items: { 12: 'Produzione ai prezzi di mercato', 13: 'Aiuti ai prodotti', 25: 'Consumi intermedi (sementi, energia, concimi, mangimi…)', 27: 'Valore aggiunto lordo', 28: 'Ammortamenti', 31: 'Altri aiuti', 33: 'Salari', 34: 'Affitti', 35: 'Interessi', 36: 'Reddito agricolo' }, prods: { 1: 'Cereali', 2: 'Colture industriali', 3: 'Foraggi', 4: 'Ortaggi e orticoltura', 5: 'Patate', 6: 'Frutta', 7: 'Altre colture', 8: 'Bestiame (carne)', 9: 'Latte, uova e altro', 10: 'Altre attività agricole', 11: 'Diversificazione' } }
  };
  function ukTiff(x) {
    var code = x.r === 'UKI' || x.r === 'UKJ' ? 'TLIJ' : 'TL' + String(x.r).slice(2);
    return get('data/uk-tiff-regions.json').then(function (d) {
      var R = d && d.itl1 && d.itl1[code]; if (!R) return null;
      var u = TIFFT[lang()] || TIFFT.es, Y = d.years, n = Y.length, yl = Y[n - 1], yp = Y[n - 2];
      var byNo = function (no) { for (var k in R.items) if (R.items.hasOwnProperty(k) && new RegExp('^' + no + ' ').test(k)) return R.items[k]; return null; };
      var tf = byNo(36); if (!tf || tf[n - 1] == null) return null;
      var ch = function (a, b) { return a != null && b != null && b > 0 ? pct((a / b - 1) * 100) : ''; };
      var m = function (v) { return v == null ? '' : (v < 0 ? '−' : '') + '£' + nf(Math.abs(v), Math.abs(v) >= 100 ? 0 : 1) + u.mn; };
      u.mn = lang() === 'en' ? 'm' : ' M';
      var ha = R.perHa && R.perHa['Total income from farming'];
      var head = '<p style="margin:0 0 10px;font-size:15px"><b>' + esc(u.lead) + ' ' + esc(yl) + ': ' + m(tf[n - 1]) + '</b>' + (ch(tf[n - 1], tf[n - 2]) ? ' <span style="color:var(--text-faint)">(' + esc(ch(tf[n - 1], tf[n - 2])) + ' ' + esc(u.vs) + ')</span>' : '') + (ha && ha[n - 1] != null ? ' · £' + nf(ha[n - 1], 0) + ' ' + esc(u.ha) : '') + '</p>';
      var acc = [12, 13, 25, 27, 28, 31, 33, 34, 35, 36].map(function (no) { var v = byNo(no); if (!v || v[n - 1] == null || (!v[n - 1] && !v[n - 2])) return null; var r = [(no === 36 ? '<b>' : '') + esc(u.items[no]) + (no === 36 ? '</b>' : ''), m(v[n - 1]), m(v[n - 2]), esc(ch(v[n - 1], v[n - 2]))]; if (no === 36) r.sep = true; return r; }).filter(Boolean);
      var tot = byNo(12), prows = []; for (var i = 1; i <= 11; i++) { var v = byNo(i); if (v && v[n - 1] != null && v[n - 1] > 0) prows.push({ no: i, v: v[n - 1], pv: v[n - 2] }); }
      prows.sort(function (a, b) { return b.v - a.v; });
      var prod = table([u.item, yl, u.share, u.chg], prows.map(function (q) { return [esc(u.prods[q.no]), m(q.v), tot && tot[n - 1] ? nf(q.v / tot[n - 1] * 100, 1) + ' %' : '', esc(ch(q.v, q.pv))]; }), 420);
      var chart = window.DehesaChart ? window.DehesaChart.render({ series: [{ name: u.lead, color: '#2f6b4a', pts: Y.map(function (y, j) { return tf[j] == null ? null : { x: Date.UTC(+y, 0, 1), y: tf[j], l: y }; }).filter(Boolean) }], xMode: 'time', yTitle: u.ch, aria: u.ch, vFmt: function (v) { return nf(v, 0); }, yFmt: function (v) { return nf(v, 0); }, xFmt: function (v) { return new Date(v).getUTCFullYear(); } }) : '';
      var pre = code === 'TLIJ' ? (x.r === 'UKI' ? ['TLI'] : ['TLJ', 'TLI']) : [code];
      var it = Object.keys(d.itl3 || {}).map(function (k) { var a = d.itl3[k]; return { n: a.n, r: a.r, t: a.items['Total income from farming'], o: a.items['Output at market prices'] }; }).filter(function (a) { return pre.indexOf(a.r) >= 0 && a.t && a.t[n - 1] != null; });
      it.sort(function (a, b) { return b.t[n - 1] - a.t[n - 1]; });
      var terr = it.length ? '<h3 class="cof-h2" style="font-size:15px;margin:16px 0 4px">' + esc(u.terr) + '</h3><p class="di-movers-hint" style="margin:0 0 8px">' + esc(u.terrSub) + '</p>' + table([u.area, u.out + ' ' + yl, u.tiff + ' ' + yl, u.share, u.vs], it.map(function (a) { return [esc(a.n), m(a.o && a.o[n - 1]), m(a.t[n - 1]), nf(a.t[n - 1] / tf[n - 1] * 100, 1) + ' %', esc(a.t[n - 2] != null && a.t[n - 2] >= 1 ? ch(a.t[n - 1], a.t[n - 2]) : '')]; }), 560) : '';
      var body = head + '<h3 class="cof-h2" style="font-size:15px;margin:8px 0 4px">' + esc(u.acc) + '</h3>' + table([u.item, yl, yp, u.chg], acc, 460) + chart + '<h3 class="cof-h2" style="font-size:15px;margin:16px 0 4px">' + esc(u.prod) + '</h3>' + prod + terr + '<p class="di-movers-hint" style="margin:10px 0 0">' + (code === 'TLIJ' ? esc(u.ij) + ' ' : '') + esc(u.note) + '</p>';
      return card(u.t + ' · ' + yl, u.sub, body, cite('defra', yl));
    });
  }
  MODS.UK.push(['tiff', ukTiff]); MOD_NAME.tiff = 'tiff'; OPTIONAL.tiff = 1; ['es', 'en', 'fr', 'it'].forEach(function (l) { if (T[l]) T[l].tiff = TIFFT[l].t; });
  if (MODS.FR) MODS.FR.push(['gi', regGi]);
  if (MODS.IT) MODS.IT.push(['gi', regGi]);
  if (MODS.ES) MODS.ES.push(['gi', regGi]);
  ['es', 'en', 'fr', 'it'].forEach(function (l) { if (T[l]) T[l].gi = GIT[l][0]; });
  (function () {
    if (!window.DehesaRegionMore) return;
    var mon = function (p) { if (!/^\d{4}-\d{2}$/.test(String(p))) return String(p); var q = String(p).split('-'); try { return new Date(Date.UTC(+q[0], +q[1] - 1, 1)).toLocaleDateString(lang(), { month: 'short', year: 'numeric', timeZone: 'UTC' }); } catch (e) { return String(p); } };
    var M = window.DehesaRegionMore({ get: get, card: card, cite: cite, table: table, medal: medal, numTag: numTag, ranks: ranks, medalNote: medalNote, rankRows: rankRows, nf: nf, esc: esc, tt: tt, day: day, pct: pct, dec: dec, lang: lang, plabel: mon,
      nameFr: function (r) { var s = C.FR.names[r]; return s ? s.split('|')[2] : r; }, yearWord: function () { return tt().yearL || ''; } });
    Object.keys(M.T).forEach(function (l) { if (!T[l]) return; Object.keys(M.T[l]).forEach(function (k) { if (T[l][k] == null) T[l][k] = M.T[l][k]; }); });
    Object.keys(M.mods).forEach(function (c) { if (!MODS[c]) MODS[c] = []; M.mods[c].forEach(function (m) { MODS[c].push(m); MOD_NAME[m[0]] = m[0]; }); });
    OPTIONAL = M.optional || {};
  })();
  /* Censo agrario de Eurostat de la región (js/farm-census.js, data/views/census/<PAIS>.json): jefes, mano de obra, tecnología, riego, prácticas y estructura. */
  var CENSUS_CC = ['ES', 'FR', 'DE', 'BE', 'AT', 'PT', 'IT', 'DK', 'NL', 'PL', 'EL', 'IE', 'FI', 'BG', 'HR', 'LT', 'SK', 'CZ', 'HU', 'RO', 'SE', 'SI'];
  var censusJs = null;
  function euCensus(x) {
    censusJs = censusJs || new Promise(function (ok) { if (window.DIFarmCensus) return ok(); var sc = document.createElement('script'); sc.src = 'js/farm-census.js?v=0'; sc.onload = ok; sc.onerror = ok; document.head.appendChild(sc); });
    return censusJs.then(function () { return window.DIFarmCensus ? window.DIFarmCensus.html(lang(), x.c, x.r) : ''; }).then(function (h) { return h || null; });
  }
  (function () {
    var TX = { es: 'Censo agrario', en: 'Farm census', fr: 'Recensement agricole', it: 'Censimento agricolo' };
    Object.keys(TX).forEach(function (l) { if (T[l]) T[l].census = TX[l]; });
    MOD_NAME.census = 'census'; OPTIONAL.census = true;   // regiones sin cifras del censo (p. ej. las que Eurostat no publica) no se listan como «sin datos»
    CENSUS_CC.forEach(function (c) { if (MODS[c]) MODS[c].push(['census', euCensus]); });
  })();
  /* Previsión a 7 días (js/region-forecast.js, data/weather-forecast.json, MET Norway): en todas las regiones; si no hay previsión reciente no se lista como «sin datos». */
  (function () {
    if (!window.DehesaRegionForecast) return;
    var F = window.DehesaRegionForecast({ get: get, card: card, cite: cite, esc: esc, nf: nf, lang: lang });
    ['es', 'en', 'fr', 'it'].forEach(function (l) { if (T[l]) T[l].fcst = F.T[l]; });
    MOD_NAME.fcst = 'fcst'; OPTIONAL.fcst = true;
    Object.keys(C).forEach(function (c) { if (!MODS[c]) MODS[c] = []; MODS[c].push(['fcst', F.mod]); });
  })();
  /* Empresas del sector (js/region-companies.js, data/companies/<PAIS>-<REGION>.json): mataderos, lacteas y fabricas de pienso de registros oficiales; EE. UU., Espana, Francia, Reino Unido e Italia. Sin fichero o con datos de mas de 180 dias no se lista como «sin datos». */
  (function () {
    if (!window.DehesaRegionCompanies) return;
    var K = window.DehesaRegionCompanies({ get: get, card: card, cite: cite, esc: esc, nf: nf, lang: lang });
    ['es', 'en', 'fr', 'it'].forEach(function (l) { if (T[l]) T[l].cos = K.T[l]; });
    MOD_NAME.cos = 'cos'; OPTIONAL.cos = true;
    ['US', 'ES', 'FR', 'UK', 'IT', 'PL', 'IE', 'AT', 'HR', 'FI'].forEach(function (c) { if (!MODS[c]) MODS[c] = []; MODS[c].push(['cos', K.mod]); });
  })();
  (function () {
    /* Orden unico en todos los paises: resumen, precios y mercado, costes, produccion (cuentas, cultivos, ganado, explotaciones), PAC y seguros, clima y comercio. Estable: dentro de cada grupo se respeta el orden de cada pais. */
    var RANK = { macro: 0, fcst: 1, usprices: 10, prices: 10, bids: 11, local: 12, deprices: 13, mb: 14, fert: 20, fuel: 21, usfuel: 21, costs: 22, tax: 23, usland: 24, deland: 24,
      eaa: 30, recan: 31, inc: 32, rec: 33, usincome: 34, usrecv: 35, crops: 40, cacrops: 40, ercrops: 40, escrops: 40, vig: 80, cere: 41, deprod: 41, nlcrops: 41, usstocks: 42,
      cattle: 50, lvst: 50, erlive: 50, eslv: 51, essl: 52, esmilk: 53, usslaughter: 54, usdairy: 55, delive: 56, erfarms: 60, census: 62, uscensus: 61, usarc: 70, ins: 71, uscins: 72, uscdrought: 80, cos: 90, cacensus: 63, ausa2c: 62, aulv: 55, aulga: 65, ausa4: 66, ausa2h: 64, delzs: 63, delzc: 64, delzl: 57, dekrs: 65, dekrl: 66, dekrz: 67, dekmy: 68, dekmc: 69, dekmj: 71, dekmh: 72, plpws: 65, plpwl: 66, plpwc: 67, plpwa: 68, itprs: 69, esmus: 73, esmuc: 74, esmul: 75, esmua: 76, frcms: 69, frcml: 70, frcmc: 71, frcma: 72, frepc: 66, frepo: 67, itprl: 70, itprc: 71, itpra: 72, itprz: 73, itprg: 74, itprt: 75, itpri: 76, plgms: 69, plgml: 70, plgmc: 71, plgma: 72, cayields: 64, candvi: 82, insca: 71, drought: 80, eudr: 80, clim: 81, auex: 90 };
    Object.keys(MODS).forEach(function (c) { var L = MODS[c].map(function (m, i) { return [m, i, RANK[m[0]] == null ? 65 : RANK[m[0]]]; }); L.sort(function (a, b) { return a[2] - b[2] || a[1] - b[1]; }); MODS[c] = L.map(function (e) { return e[0]; }); });
  })();
  /* ---------- mapa y página ---------- */
  function mapSvg(cfg, r) {
    var M = window[cfg.map]; if (!M) return '';
    var R = window.DehesaRegionMetrics;
    return (R ? R.selectHtml(ST.c, lang(), 'rg-metric', '') : '') + '<svg id="rg-svg" viewBox="' + M.viewBox + '" role="group" aria-label="' + esc(tt().mapAlt) + '" style="width:100%;height:auto;display:block">' + M.states.map(function (s) { var on = s.id === r, name = nm(cfg, s.id); return '<a href="region.html?c=' + ST.c + '&amp;r=' + s.id + '"><path d="' + s.d + '" fill="' + (on ? '#2f6b4a' : '#cfd8cc') + '" stroke="#fff" stroke-width="1" style="cursor:pointer"><title>' + esc(name) + '</title></path></a>'; }).join('') + '</svg><div id="rg-legend"></div>';
  }
  function bindMetric() {
    var R = window.DehesaRegionMetrics, sel = document.getElementById('rg-metric'), svg = document.getElementById('rg-svg'), lg = document.getElementById('rg-legend'); if (!R || !sel || !svg || !lg) return;
    sel.onchange = function () { R.paint(svg, ST.c, sel.value, lang(), ST.r).then(function (h) { lg.innerHTML = h; }); };
  }
  var seq = 0;
  // canonical y og:url propios por region (la pagina es una sola con ?c=&r=)
  function setCanonical() { var S = window.DehesaRegionStatic, st = S && S[ST.c] && S[ST.c][ST.r], u = st ? 'https://dehesaindex.com/regiones/' + st + '/' : 'https://dehesaindex.com/region' + (C[ST.c] && C[ST.c].names[ST.r] ? '?c=' + ST.c + '&r=' + ST.r : ''), c = document.querySelector('link[rel="canonical"]'), o = document.querySelector('meta[property="og:url"]'); if (c) c.setAttribute('href', u); if (o) o.setAttribute('content', u); }
  function render() {
    setCanonical();
    var root = document.getElementById('rg-body'), t = tt(), cfg = C[ST.c]; if (!root) return;
    if (!cfg) { root.innerHTML = '<p class="di-movers-hint">' + esc(t.unknown) + '</p>'; return; }
    var ids = Object.keys(cfg.names).sort(function (a, b) { return nm(cfg, a) < nm(cfg, b) ? -1 : 1; }), known = !!cfg.names[ST.r];
    var h1 = document.getElementById('pg-h1'), sub = document.getElementById('pg-sub'), cr = document.getElementById('rg-crumb');
    if (cr) { var HP = { es: ['Inicio', 'Países'], en: ['Home', 'Countries'], fr: ['Accueil', 'Pays'], it: ['Home', 'Paesi'] }[lang()] || ['Inicio', 'Países'], F = window.DehesaShared && window.DehesaShared.frame; if (F) F.crumbs(cr, [[HP[0], 'index.html'], [HP[1], 'paises.html'], [cfg.country[li()], cfg.profile], [known ? nm(cfg, ST.r) : cfg.kinds[li()], null]]); }
    if (h1) h1.textContent = known ? nm(cfg, ST.r) : cfg.kinds[li()].charAt(0).toUpperCase() + cfg.kinds[li()].slice(1); if (sub) sub.textContent = t.sub;
    document.title = (known ? nm(cfg, ST.r) + ' · ' + cfg.country[li()] : cfg.country[li()]) + ' | Dehesa Index';
    var side = '<div class="di-card" style="padding:12px 14px"><label style="font-size:13px;display:block;margin-bottom:8px">' + esc(cfg.kind[li()]) + '<br><select id="rg-sel" class="di-compare-select"><option value="">' + esc(t.pick) + '…</option>' + ids.map(function (i) { return '<option value="' + i + '"' + (i === ST.r ? ' selected' : '') + '>' + esc(nm(cfg, i)) + '</option>'; }).join('') + '</select></label>' + mapSvg(cfg, ST.r) + '</div>';
    var hb0 = document.getElementById('rg-bar'); if (hb0) { hb0.innerHTML = ''; hb0.hidden = true; }
    if (!known) { root.innerHTML = side; bind(); return; }
    root.innerHTML = '<div style="display:flex;gap:16px;flex-wrap:wrap;align-items:flex-start"><div style="flex:1 1 300px;max-width:420px" class="rg-side">' + side + '</div><div id="rg-main" style="flex:2 1 420px;min-width:0"><p class="di-movers-hint">' + esc(t.loading) + '</p></div></div>';
    bind(); bindMetric(); var my = ++seq, x = { c: ST.c, r: ST.r };
    Promise.all(MODS[ST.c].map(function (m) { return m[1](x).catch(function () { return null; }); })).then(function (out) {
      if (my !== seq) return; var el = document.getElementById('rg-main'); if (!el) return; var miss = [];
      // vista por sector (js/sector.js): lo de la otra vista se pliega al final, no se borra; lo común se ve siempre
      var SEC = window.DehesaSector, toc = [], tocA = [], tocB = [], barA = [], barB = [], main = [], folded = [], first = [];
      out.forEach(function (h, i) { var k = MODS[ST.c][i][0]; if (!h) { if (!OPTIONAL[k] && t[MOD_NAME[k]]) miss.push(t[MOD_NAME[k]]); return; }
        var lbl = t[MOD_NAME[k]] || blockTitle(h) || k;   // muchos bloques (municipios, distritos…) solo tienen nombre en su propio titulo
        var blk = '<div id="rg-' + k + '" class="rg-blk">' + h + '</div>', sec = SEC ? SEC.ofModule(k) : 'common';
        if (SEC && !SEC.visible(sec)) { folded.push(blk); return; }
        var lead = SEC && SEC.get() !== 'all' && sec !== 'common', a = '<a href="#rg-' + k + '">' + esc(lbl) + '</a>'; (lead ? first : main).push(blk); (lead ? tocA : tocB).push(a); (lead ? barA : barB).push(['rg-' + k, lbl]); });
      toc = tocA.concat(tocB); var barItems = barA.concat(barB);
      var html = (SEC ? '<div id="rg-sector">' + SEC.barHtml() + '</div>' : '') + first.join('') + main.join('') + (folded.length ? SEC.foldHtml(folded.length, folded.join('')) : '');
      if (miss.length) html += '<section class="di-card" style="padding:14px 18px;margin-top:14px"><b>' + esc(t.missing) + '</b><p class="di-movers-hint" style="margin:6px 0 0">' + esc(t.missingHint) + ' ' + esc(miss.join(', ')) + '.</p></section>';
      html += staticLinks();
      el.innerHTML = html;
      regionBar(barItems);
      if (SEC) SEC.bind(document.getElementById('rg-sector'), function () { render(); });
    });
  }
  function blockTitle(h) { var m = /<h2[^>]*>([^<]+)<\/h2>/.exec(h); return m ? m[1].replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&') : ''; }
  /* Barra de secciones en una sola fila, como la ficha de pais (js/shared.js frBar): las primeras partidas a la vista y el resto en «Más datos ▾» */
  var MORE_L = { es: 'Más datos', en: 'More data', fr: 'Plus de données', it: 'Altri dati' };
  function regionBar(items) {
    var host = document.getElementById('rg-bar'), F = window.DehesaShared && window.DehesaShared.frame; if (!host) return;
    if (!F || !ST.r || !C[ST.c]) { host.innerHTML = ''; host.hidden = true; return; }
    var N = 4, shown = items.slice(0, N), rest = items.slice(N);
    if (rest.length > 1) shown.push([rest[0][0], MORE_L[lang()] || MORE_L.es, rest]); else if (rest.length === 1) shown.push(rest[0]);
    F.bar(host, nm(C[ST.c], ST.r), shown);
  }
  var SL = { es: ['Resumen fijo de ', 'Todas las regiones: '], en: ['Fixed summary page for ', 'All regions: '], fr: ['Page de synthèse de ', 'Toutes les régions : '], it: ['Pagina di sintesi di ', 'Tutte le regioni: '] };
  function staticLinks() {
    var U = window.DehesaRegionUrls; if (!U) return ''; var l = lang(), a = U.page(ST.c, ST.r, l), h = U.hub(ST.c, l), cfg = C[ST.c], v = SL[l] || SL.es; if (!a) return '';
    return '<p class="di-movers-hint" style="margin-top:14px"><a href="' + a + '">' + esc(v[0] + nm(cfg, ST.r)) + '</a> · <a href="' + h + '">' + esc(v[1] + cfg.country[li()]) + '</a></p>';
  }
  function bind() { var s = document.getElementById('rg-sel'); if (s) s.onchange = function () { if (!s.value) return; ST.r = s.value; try { history.pushState(null, '', 'region.html?c=' + ST.c + '&r=' + ST.r); } catch (e) {} render(); }; }
  window.DehesaShared.init('informacion');
  var prev = window.DehesaShared.onLangChange;
  window.DehesaShared.onLangChange = function () { if (prev) prev.apply(this, arguments); render(); };
  window.addEventListener('popstate', function () { var s = location.search; var m = /[?&]c=([A-Za-z]+)/.exec(s), r = /[?&]r=([A-Za-z]+)/.exec(s); ST.c = m ? m[1].toUpperCase() : 'US'; ST.r = r ? r[1].toUpperCase() : ''; render(); });
  Promise.all([window.DICite ? window.DICite.load().catch(function () {}) : Promise.resolve()]).then(render, render);
})();
