/* Dehesa Index — Miel: precios de España (MAPA), comparativa de la UE por país (Comisión Europea) y cifras de otros países. ES5.
   Datos: data/miel-es.json (script update-miel-mapa.py), data/miel-ue.json (script extract-miel-ue.py), data/miel-otros.json (script build-miel-otros.py).
   Nada se calcula salvo variaciones porcentuales y cambios de unidad que se ven en la propia tabla. Las funciones puras se exportan para las pruebas. */
(function () {
  'use strict';
  function monthKey(y, m) { return (y < 1000 ? '0' : '') + y + '-' + (m < 10 ? '0' : '') + m; }
  function backMonth(key, n) { var y = +key.slice(0, 4), m = +key.slice(5, 7) - n; while (m < 1) { m += 12; y -= 1; } return monthKey(y, m); }
  function valueAt(points, key) { var i; for (i = points.length - 1; i >= 0; i--) { if (points[i][0] === key) return points[i][1]; if (points[i][0] < key) return null; } return null; }
  function pct(a, b) { return (typeof a === 'number' && typeof b === 'number' && b !== 0) ? (a / b - 1) * 100 : null; }
  /* Último dato, variación respecto al mes anterior y respecto al mismo mes del año anterior (solo si ese mes existe en la serie). */
  function changes(points) {
    if (!points || !points.length) return null;
    var last = points[points.length - 1], k = last[0];
    return { month: k, value: last[1], mom: pct(last[1], valueAt(points, backMonth(k, 1))), yoy: pct(last[1], valueAt(points, backMonth(k, 12))) };
  }
  function lastTwo(points) { var n = points.length; if (n < 2) return null; return { period: points[n - 1][0], value: points[n - 1][1], prev: points[n - 2][0], change: pct(points[n - 1][1], points[n - 2][1]) }; }
  function sortRows(rows, key, dir) {
    var out = rows.slice();
    out.sort(function (a, b) {
      var x = a[key], y = b[key], nx = typeof x !== 'number', ny = typeof y !== 'number';
      if (nx && ny) return a.c < b.c ? -1 : 1; if (nx) return 1; if (ny) return -1;
      return x === y ? (a.c < b.c ? -1 : 1) : (x - y) * dir;
    });
    return out;
  }
  function euRows(ue) {
    var rows = [], c, e;
    for (c in ue.countries) { if (!ue.countries.hasOwnProperty(c)) continue; e = ue.countries[c];
      rows.push({ c: c, prod: e.prod ? e.prod['2024'] : null, hives: e.hives ? e.hives['2023'] : null, yld: e.yield ? e.yield['2024'] : null, farm: e.farm ? e.farm['2024'] : null, whole: e.wholesale ? e.wholesale['2024'] : null }); }
    return rows;
  }
  function fill(s, o) { return String(s).replace(/\{(\w+)\}/g, function (m, k) { return o[k] != null ? o[k] : m; }); }
  var API = { monthKey: monthKey, backMonth: backMonth, valueAt: valueAt, pct: pct, changes: changes, lastTwo: lastTwo, sortRows: sortRows, euRows: euRows, fill: fill };
  if (typeof module !== 'undefined' && module.exports) { module.exports = API; return; }

  var T = {
    es: { title: 'Miel: precios, producción y comercio', sub: 'Precios mensuales de la miel en España desde 2011 (MAPA), comparativa de la UE por país (Comisión Europea) y cifras de EE. UU., Canadá, Hungría y Francia. Cada cifra lleva su fuente y su fecha.',
      esT: 'España: precios mensuales', esNote: 'Precios medios nacionales que publica el Ministerio de Agricultura, Pesca y Alimentación (MAPA). «A granel» es la venta a la industria o a un mayorista; «envasada» es la venta de miel envasada al minorista. La campaña va de abril a marzo.',
      viewLbl: 'Ver', views: { granel: 'Multifloral y mielada a granel', envasada: 'Multifloral y mielada envasada', monoGranel: 'Monoflorales a granel', monoEnv: 'Monoflorales envasada' }, chY: 'EUR/kg',
      esCols: ['Tipo de miel', 'Último mes', 'Precio (EUR/kg)', 'Cambio mensual', 'Cambio anual'],
      types: { multifloral_granel: 'Multifloral a granel', mielada_granel: 'Mielada a granel', multifloral_envasada: 'Multifloral envasada', mielada_envasada: 'Mielada envasada', azahar_granel: 'Azahar a granel', eucalipto_granel: 'Eucalipto a granel', romero_granel: 'Romero a granel', azahar_envasada: 'Azahar envasada', eucalipto_envasada: 'Eucalipto envasada', romero_envasada: 'Romero envasada' },
      spread: 'Diferencia entre la miel multifloral envasada (venta al minorista) y a granel (venta a la industria o al mayorista): {v} EUR/kg en {m}.',
      fresh: 'La miel multifloral llega hasta {a} gracias al informe semanal de coyuntura del MAPA. La mielada y las monoflorales llegan hasta {b}, porque solo salen en el informe anual de cada campaña; el último publicado es el de la campaña {c}.',
      gap: 'Un mes queda vacío porque la cifra no se lee en el PDF original: {g}.', esSrc: 'Fuente: MAPA, informes anuales «Precios sector miel» e informe semanal de coyuntura.',
      ueT: 'Unión Europea: comparativa por país', ueNote: 'Datos que los Estados miembros comunican a la Comisión Europea, recogidos en su presentación del mercado de la miel (enero de 2026). Cada país usa sus propios métodos: compara los precios con cautela.',
      ueCols: ['País', 'Producción 2024 (miles de t)', 'Colmenas 2023 (miles)', 'Rendimiento 2024 (kg/colmena)', 'Precio al productor 2024 (EUR/kg)', 'Precio mayorista a granel 2024 (EUR/kg)'],
      euRow: 'UE-27', sortHint: 'Pulsa una cabecera para ordenar.', ueFlags: 'Notas de la Comisión (en inglés)', ueFl: { prod: 'Producción', farm: 'Precio al productor', wholesale: 'Precio mayorista' },
      ueFoot: 'Los precios son de miel multifloral a granel. La Comisión recoge la producción de 2023 y 2024 y los precios de 2022 y 2024; «–» significa que el país no comunicó la cifra.',
      impT: 'Importaciones de miel a la UE por origen', impCols: ['Origen', 'Toneladas 2022', 'Toneladas 2023', 'Toneladas 2024', 'Ene-sep 2025 (t)', 'Valor unitario 2024 (EUR/kg)'], impExtra: 'Total fuera de la UE',
      origins: { China: 'China', Ukraine: 'Ucrania', Argentina: 'Argentina', Chile: 'Chile', Mexico: 'México', Vietnam: 'Vietnam', Moldova: 'Moldavia', Cuba: 'Cuba', Others: 'Otros' },
      impNote: 'Fuente de los datos: Eurostat (Comext), recogidos por la Comisión. Valor unitario = valor de la importación dividido entre el peso.',
      ueSrc: 'Fuente: Comisión Europea, DG AGRI, presentación del mercado de la miel (licencia CC BY 4.0).',
      otT: 'Otros países', otNote: 'Estadísticas oficiales de cada país que ya recogemos. La producción se ha convertido a miles de toneladas para poder compararla.', otChT: 'Producción de miel (miles de t)', otPriceT: 'Precio al productor en la UE (EUR/kg, Eurostat)',
      otCols: ['País', 'Indicador', 'Último dato', 'Periodo', 'Cambio'], otInd: { production: 'Producción', price: 'Precio recibido', price_light: 'Precio recibido, ámbar extra claro', value: 'Valor de la producción', yield: 'Rendimiento', colonies: 'Colonias', imports: 'Importaciones', exports: 'Exportaciones', hives: 'Colmenas', price_buy: 'Precio de compra' },
      units: { kt: 'miles de t', 'USD/lb': 'USD/lb', 'million USD': 'millones USD', 'kg/colony': 'kg/colonia', thousand: 'miles', 'million CAD': 'millones CAD', 'HUF/kg': 'HUF/kg', 'kg/hive': 'kg/colmena' },
      otFoot: 'Cada país usa su propia definición y su año de referencia: el cambio es respecto al dato anterior de la misma serie.', otSrc: 'Fuentes: USDA NASS, Statistics Canada, KSH (Hungría), Agreste (Francia) y Eurostat.',
      loading: 'Cargando…', err: 'No se han podido cargar los datos. Inténtalo de nuevo más tarde.', src: 'Fuente' },
    en: { title: 'Honey: prices, production and trade', sub: 'Monthly honey prices in Spain since 2011 (MAPA), an EU comparison by country (European Commission) and figures for the US, Canada, Hungary and France. Every number comes with its source and date.',
      esT: 'Spain: monthly prices', esNote: 'National average prices published by the Spanish Ministry of Agriculture, Fisheries and Food (MAPA). “Bulk” is a sale to industry or a wholesaler; “packed” is a sale of packed honey to the retailer. The marketing year runs from April to March.',
      viewLbl: 'View', views: { granel: 'Multifloral and honeydew, bulk', envasada: 'Multifloral and honeydew, packed', monoGranel: 'Single-flower honeys, bulk', monoEnv: 'Single-flower honeys, packed' }, chY: 'EUR/kg',
      esCols: ['Type of honey', 'Latest month', 'Price (EUR/kg)', 'Monthly change', 'Annual change'],
      types: { multifloral_granel: 'Multifloral, bulk', mielada_granel: 'Honeydew, bulk', multifloral_envasada: 'Multifloral, packed', mielada_envasada: 'Honeydew, packed', azahar_granel: 'Orange blossom, bulk', eucalipto_granel: 'Eucalyptus, bulk', romero_granel: 'Rosemary, bulk', azahar_envasada: 'Orange blossom, packed', eucalipto_envasada: 'Eucalyptus, packed', romero_envasada: 'Rosemary, packed' },
      spread: 'Difference between packed multifloral honey (sold to the retailer) and bulk (sold to industry or a wholesaler): {v} EUR/kg in {m}.',
      fresh: 'Multifloral honey runs to {a} thanks to the weekly economic bulletin of MAPA. Honeydew and single-flower honeys run to {b}, because they only appear in the annual report of each marketing year; the latest published covers {c}.',
      gap: 'One month is left empty because the figure cannot be read in the original PDF: {g}.', esSrc: 'Source: MAPA, annual “Precios sector miel” reports and weekly economic bulletin.',
      ueT: 'European Union: comparison by country', ueNote: 'Data that member states report to the European Commission, collected in its honey market presentation (January 2026). Each country uses its own methods, so compare prices with care.',
      ueCols: ['Country', 'Production 2024 (thousand t)', 'Hives 2023 (thousand)', 'Yield 2024 (kg/hive)', 'Farm-gate price 2024 (EUR/kg)', 'Wholesale bulk price 2024 (EUR/kg)'],
      euRow: 'EU-27', sortHint: 'Click a column heading to sort.', ueFlags: 'Notes from the Commission', ueFl: { prod: 'Production', farm: 'Farm-gate price', wholesale: 'Wholesale price' },
      ueFoot: 'Prices are for bulk multifloral honey. The Commission reports production for 2023 and 2024 and prices for 2022 and 2024; “–” means the country did not report the figure.',
      impT: 'EU honey imports by origin', impCols: ['Origin', 'Tonnes 2022', 'Tonnes 2023', 'Tonnes 2024', 'Jan-Sep 2025 (t)', 'Unit value 2024 (EUR/kg)'], impExtra: 'Total outside the EU',
      origins: { China: 'China', Ukraine: 'Ukraine', Argentina: 'Argentina', Chile: 'Chile', Mexico: 'Mexico', Vietnam: 'Vietnam', Moldova: 'Moldova', Cuba: 'Cuba', Others: 'Others' },
      impNote: 'Data source: Eurostat (Comext), collected by the Commission. Unit value = import value divided by weight.',
      ueSrc: 'Source: European Commission, DG AGRI, honey market presentation (CC BY 4.0 licence).',
      otT: 'Other countries', otNote: 'Official statistics from each country that we already collect. Production has been converted to thousand tonnes so it can be compared.', otChT: 'Honey production (thousand t)', otPriceT: 'Farm-gate price in the EU (EUR/kg, Eurostat)',
      otCols: ['Country', 'Indicator', 'Latest', 'Period', 'Change'], otInd: { production: 'Production', price: 'Price received', price_light: 'Price received, extra light amber', value: 'Value of production', yield: 'Yield', colonies: 'Colonies', imports: 'Imports', exports: 'Exports', hives: 'Hives', price_buy: 'Purchase price' },
      units: { kt: 'thousand t', 'USD/lb': 'USD/lb', 'million USD': 'million USD', 'kg/colony': 'kg/colony', thousand: 'thousand', 'million CAD': 'million CAD', 'HUF/kg': 'HUF/kg', 'kg/hive': 'kg/hive' },
      otFoot: 'Each country uses its own definition and reference year: the change is against the previous data point of the same series.', otSrc: 'Sources: USDA NASS, Statistics Canada, KSH (Hungary), Agreste (France) and Eurostat.',
      loading: 'Loading…', err: 'The data could not be loaded. Try again later.', src: 'Source' },
    fr: { title: 'Miel : prix, production et commerce', sub: 'Prix mensuels du miel en Espagne depuis 2011 (MAPA), comparaison des pays de l’UE (Commission européenne) et chiffres des États-Unis, du Canada, de la Hongrie et de la France. Chaque chiffre indique sa source et sa date.',
      esT: 'Espagne : prix mensuels', esNote: 'Prix moyens nationaux publiés par le ministère espagnol de l’Agriculture, de la Pêche et de l’Alimentation (MAPA). « En vrac » désigne une vente à l’industrie ou à un grossiste ; « conditionné » une vente de miel conditionné au détaillant. La campagne va d’avril à mars.',
      viewLbl: 'Afficher', views: { granel: 'Toutes fleurs et miellat, en vrac', envasada: 'Toutes fleurs et miellat, conditionné', monoGranel: 'Miels monofloraux, en vrac', monoEnv: 'Miels monofloraux, conditionné' }, chY: 'EUR/kg',
      esCols: ['Type de miel', 'Dernier mois', 'Prix (EUR/kg)', 'Variation mensuelle', 'Variation annuelle'],
      types: { multifloral_granel: 'Toutes fleurs, en vrac', mielada_granel: 'Miellat, en vrac', multifloral_envasada: 'Toutes fleurs, conditionné', mielada_envasada: 'Miellat, conditionné', azahar_granel: 'Fleur d’oranger, en vrac', eucalipto_granel: 'Eucalyptus, en vrac', romero_granel: 'Romarin, en vrac', azahar_envasada: 'Fleur d’oranger, conditionné', eucalipto_envasada: 'Eucalyptus, conditionné', romero_envasada: 'Romarin, conditionné' },
      spread: 'Écart entre le miel toutes fleurs conditionné (vendu au détaillant) et en vrac (vendu à l’industrie ou à un grossiste) : {v} EUR/kg en {m}.',
      fresh: 'Le miel toutes fleurs va jusqu’à {a} grâce au bulletin hebdomadaire de conjoncture du MAPA. Le miellat et les miels monofloraux vont jusqu’à {b}, car ils ne figurent que dans le rapport annuel de chaque campagne ; le dernier publié est celui de la campagne {c}.',
      gap: 'Un mois reste vide car le chiffre n’est pas lisible dans le PDF d’origine : {g}.', esSrc: 'Source : MAPA, rapports annuels « Precios sector miel » et bulletin hebdomadaire de conjoncture.',
      ueT: 'Union européenne : comparaison par pays', ueNote: 'Données que les États membres transmettent à la Commission européenne, reprises dans sa présentation du marché du miel (janvier 2026). Chaque pays utilise ses propres méthodes : comparez les prix avec prudence.',
      ueCols: ['Pays', 'Production 2024 (milliers de t)', 'Ruches 2023 (milliers)', 'Rendement 2024 (kg/ruche)', 'Prix producteur 2024 (EUR/kg)', 'Prix de gros en vrac 2024 (EUR/kg)'],
      euRow: 'UE-27', sortHint: 'Cliquez sur un en-tête pour trier.', ueFlags: 'Notes de la Commission (en anglais)', ueFl: { prod: 'Production', farm: 'Prix producteur', wholesale: 'Prix de gros' },
      ueFoot: 'Les prix concernent le miel toutes fleurs en vrac. La Commission reprend la production de 2023 et 2024 et les prix de 2022 et 2024 ; « – » signifie que le pays n’a pas transmis le chiffre.',
      impT: 'Importations de miel de l’UE par origine', impCols: ['Origine', 'Tonnes 2022', 'Tonnes 2023', 'Tonnes 2024', 'Janv.-sept. 2025 (t)', 'Valeur unitaire 2024 (EUR/kg)'], impExtra: 'Total hors UE',
      origins: { China: 'Chine', Ukraine: 'Ukraine', Argentina: 'Argentine', Chile: 'Chili', Mexico: 'Mexique', Vietnam: 'Viêt Nam', Moldova: 'Moldavie', Cuba: 'Cuba', Others: 'Autres' },
      impNote: 'Source des données : Eurostat (Comext), reprises par la Commission. Valeur unitaire = valeur de l’importation divisée par le poids.',
      ueSrc: 'Source : Commission européenne, DG AGRI, présentation du marché du miel (licence CC BY 4.0).',
      otT: 'Autres pays', otNote: 'Statistiques officielles de chaque pays que nous collectons déjà. La production a été convertie en milliers de tonnes pour pouvoir la comparer.', otChT: 'Production de miel (milliers de t)', otPriceT: 'Prix producteur dans l’UE (EUR/kg, Eurostat)',
      otCols: ['Pays', 'Indicateur', 'Dernière donnée', 'Période', 'Variation'], otInd: { production: 'Production', price: 'Prix reçu', price_light: 'Prix reçu, ambré extra clair', value: 'Valeur de la production', yield: 'Rendement', colonies: 'Colonies', imports: 'Importations', exports: 'Exportations', hives: 'Ruches', price_buy: 'Prix d’achat' },
      units: { kt: 'milliers de t', 'USD/lb': 'USD/lb', 'million USD': 'millions USD', 'kg/colony': 'kg/colonie', thousand: 'milliers', 'million CAD': 'millions CAD', 'HUF/kg': 'HUF/kg', 'kg/hive': 'kg/ruche' },
      otFoot: 'Chaque pays utilise sa propre définition et son année de référence : la variation est calculée par rapport à la donnée précédente de la même série.', otSrc: 'Sources : USDA NASS, Statistics Canada, KSH (Hongrie), Agreste (France) et Eurostat.',
      loading: 'Chargement…', err: 'Les données n’ont pas pu être chargées. Réessayez plus tard.', src: 'Source' },
    it: { title: 'Miele: prezzi, produzione e commercio', sub: 'Prezzi mensili del miele in Spagna dal 2011 (MAPA), confronto tra i paesi dell’UE (Commissione europea) e dati di Stati Uniti, Canada, Ungheria e Francia. Ogni cifra indica la fonte e la data.',
      esT: 'Spagna: prezzi mensili', esNote: 'Prezzi medi nazionali pubblicati dal Ministero spagnolo dell’Agricoltura, della Pesca e dell’Alimentazione (MAPA). «Sfuso» è la vendita all’industria o a un grossista; «confezionato» è la vendita di miele confezionato al dettagliante. La campagna va da aprile a marzo.',
      viewLbl: 'Mostra', views: { granel: 'Millefiori e melata, sfuso', envasada: 'Millefiori e melata, confezionato', monoGranel: 'Mieli monoflora, sfuso', monoEnv: 'Mieli monoflora, confezionato' }, chY: 'EUR/kg',
      esCols: ['Tipo di miele', 'Ultimo mese', 'Prezzo (EUR/kg)', 'Variazione mensile', 'Variazione annua'],
      types: { multifloral_granel: 'Millefiori, sfuso', mielada_granel: 'Melata, sfuso', multifloral_envasada: 'Millefiori, confezionato', mielada_envasada: 'Melata, confezionato', azahar_granel: 'Zagara, sfuso', eucalipto_granel: 'Eucalipto, sfuso', romero_granel: 'Rosmarino, sfuso', azahar_envasada: 'Zagara, confezionato', eucalipto_envasada: 'Eucalipto, confezionato', romero_envasada: 'Rosmarino, confezionato' },
      spread: 'Differenza tra il miele millefiori confezionato (venduto al dettagliante) e sfuso (venduto all’industria o a un grossista): {v} EUR/kg a {m}.',
      fresh: 'Il miele millefiori arriva fino a {a} grazie al bollettino settimanale di congiuntura del MAPA. La melata e i mieli monoflora arrivano fino a {b}, perché compaiono solo nel rapporto annuale di ogni campagna; l’ultimo pubblicato è quello della campagna {c}.',
      gap: 'Un mese resta vuoto perché la cifra non è leggibile nel PDF originale: {g}.', esSrc: 'Fonte: MAPA, rapporti annuali «Precios sector miel» e bollettino settimanale di congiuntura.',
      ueT: 'Unione europea: confronto per paese', ueNote: 'Dati che gli Stati membri comunicano alla Commissione europea, raccolti nella sua presentazione del mercato del miele (gennaio 2026). Ogni paese usa metodi propri: confronta i prezzi con cautela.',
      ueCols: ['Paese', 'Produzione 2024 (migliaia di t)', 'Alveari 2023 (migliaia)', 'Resa 2024 (kg/alveare)', 'Prezzo al produttore 2024 (EUR/kg)', 'Prezzo all’ingrosso sfuso 2024 (EUR/kg)'],
      euRow: 'UE-27', sortHint: 'Clicca su un’intestazione per ordinare.', ueFlags: 'Note della Commissione (in inglese)', ueFl: { prod: 'Produzione', farm: 'Prezzo al produttore', wholesale: 'Prezzo all’ingrosso' },
      ueFoot: 'I prezzi riguardano il miele millefiori sfuso. La Commissione riporta la produzione del 2023 e 2024 e i prezzi del 2022 e 2024; «–» significa che il paese non ha comunicato la cifra.',
      impT: 'Importazioni di miele nell’UE per origine', impCols: ['Origine', 'Tonnellate 2022', 'Tonnellate 2023', 'Tonnellate 2024', 'Gen-set 2025 (t)', 'Valore unitario 2024 (EUR/kg)'], impExtra: 'Totale extra-UE',
      origins: { China: 'Cina', Ukraine: 'Ucraina', Argentina: 'Argentina', Chile: 'Cile', Mexico: 'Messico', Vietnam: 'Vietnam', Moldova: 'Moldavia', Cuba: 'Cuba', Others: 'Altri' },
      impNote: 'Fonte dei dati: Eurostat (Comext), raccolti dalla Commissione. Valore unitario = valore dell’importazione diviso per il peso.',
      ueSrc: 'Fonte: Commissione europea, DG AGRI, presentazione del mercato del miele (licenza CC BY 4.0).',
      otT: 'Altri paesi', otNote: 'Statistiche ufficiali di ogni paese che già raccogliamo. La produzione è stata convertita in migliaia di tonnellate per poterla confrontare.', otChT: 'Produzione di miele (migliaia di t)', otPriceT: 'Prezzo al produttore nell’UE (EUR/kg, Eurostat)',
      otCols: ['Paese', 'Indicatore', 'Ultimo dato', 'Periodo', 'Variazione'], otInd: { production: 'Produzione', price: 'Prezzo ricevuto', price_light: 'Prezzo ricevuto, ambra extra chiaro', value: 'Valore della produzione', yield: 'Resa', colonies: 'Colonie', imports: 'Importazioni', exports: 'Esportazioni', hives: 'Alveari', price_buy: 'Prezzo d’acquisto' },
      units: { kt: 'migliaia di t', 'USD/lb': 'USD/lb', 'million USD': 'milioni USD', 'kg/colony': 'kg/colonia', thousand: 'migliaia', 'million CAD': 'milioni CAD', 'HUF/kg': 'HUF/kg', 'kg/hive': 'kg/alveare' },
      otFoot: 'Ogni paese usa una propria definizione e un proprio anno di riferimento: la variazione è rispetto al dato precedente della stessa serie.', otSrc: 'Fonti: USDA NASS, Statistics Canada, KSH (Ungheria), Agreste (Francia) e Eurostat.',
      loading: 'Caricamento…', err: 'Impossibile caricare i dati. Riprova più tardi.', src: 'Fonte' }
  };
  var ST = { view: 'granel', sort: 'prod', dir: -1 }, ES = null, UE = null, OT = null;
  var VIEWS = { granel: [['multifloral_granel', '#c0662d'], ['mielada_granel', '#3b6fa8']], envasada: [['multifloral_envasada', '#c0662d'], ['mielada_envasada', '#3b6fa8']],
    monoGranel: [['azahar_granel', '#c0662d'], ['eucalipto_granel', '#3b6fa8'], ['romero_granel', '#4d8b4a']], monoEnv: [['azahar_envasada', '#c0662d'], ['eucalipto_envasada', '#3b6fa8'], ['romero_envasada', '#4d8b4a']] };
  var TABLE_ORDER = ['multifloral_granel', 'mielada_granel', 'multifloral_envasada', 'mielada_envasada', 'azahar_granel', 'eucalipto_granel', 'romero_granel', 'azahar_envasada', 'eucalipto_envasada', 'romero_envasada'];
  var OT_ROWS = [['US', 'production'], ['US', 'price'], ['US', 'yield'], ['CA', 'production'], ['CA', 'colonies'], ['CA', 'imports'], ['CA', 'exports'], ['HU', 'production'], ['HU', 'price'], ['FR', 'production'], ['FR', 'hives'], ['FR', 'yield']];
  var OT_COL = { US: '#c0662d', CA: '#3b6fa8', HU: '#4d8b4a', FR: '#8a5ba6', PL: '#c0662d', PT: '#3b6fa8', AT: '#4d8b4a' };
  function lang() { return window.DehesaShared && window.DehesaShared.getLang ? window.DehesaShared.getLang() : 'es'; }
  function tt() { return T[lang()] || T.es; }
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function nf(v, d) { if (typeof v !== 'number' || !isFinite(v)) return '–'; var dd = d != null ? d : (Math.abs(v) >= 1000 ? 0 : 2); try { return v.toLocaleString(lang(), { minimumFractionDigits: dd, maximumFractionDigits: dd }); } catch (e) { return v.toFixed(dd); } }
  function pc(v) { return typeof v === 'number' ? (v > 0 ? '+' : '') + nf(v, 1) + ' %' : '–'; }
  function fm(k) { var d = new Date(Date.UTC(+k.slice(0, 4), +k.slice(5, 7) - 1, 1)); try { return d.toLocaleDateString(lang(), { month: 'long', year: 'numeric', timeZone: 'UTC' }); } catch (e) { return k; } }
  function cname(c) { var ag = window.DIAgg && window.DIAgg.label && window.DIAgg.label(c, lang()); if (ag) return ag; try { return new Intl.DisplayNames([lang()], { type: 'region' }).of(c === 'EL' ? 'GR' : c) || c; } catch (e) { return c; } }
  function cell(v, d, extra) { return '<td style="text-align:right;padding:4px 10px 4px 0' + (extra || '') + '">' + nf(v, d) + '</td>'; }
  var TH = 'padding:4px 10px 4px 0;font-weight:600;vertical-align:bottom';
  function card(inner) { return '<div class="di-card" style="padding:14px 16px;margin-bottom:14px">' + inner + '</div>'; }
  function h2(s) { return '<h2 style="font-size:18px;margin:0 0 4px">' + esc(s) + '</h2>'; }
  function hint(s, st) { return '<p class="di-movers-hint" style="margin:' + (st || '0 0 10px') + '">' + s + '</p>'; }
  function chartHtml(series, yTitle, aria) {
    if (!window.DehesaChart || !series.length) return '';
    return window.DehesaChart.render({ series: series, xMode: 'time', yTitle: yTitle, legend: true, aria: aria });
  }
  function monthPts(points, from) { var o = [], i, p; for (i = 0; i < points.length; i++) { p = points[i]; if (from && p[0] < from) continue; o.push({ x: Date.UTC(+p[0].slice(0, 4), +p[0].slice(5, 7) - 1, 1), y: p[1], l: p[0] }); } return o; }
  function yearPts(points, from) { var o = [], i, p; for (i = 0; i < points.length; i++) { p = points[i]; if (+String(p[0]).slice(0, 4) < from) continue; o.push({ x: Date.UTC(+String(p[0]).slice(0, 4), 0, 1), y: p[1], l: String(p[0]) }); } return o; }
  function spain(t) {
    var v = VIEWS[ST.view], ser = [], i, k, s, h, rows = '', c, g, sp;
    for (i = 0; i < v.length; i++) { s = ES.series[v[i][0]]; if (s) ser.push({ name: t.types[v[i][0]], color: v[i][1], pts: monthPts(s.points) }); }
    var sel = '', vk; for (vk in t.views) { if (t.views.hasOwnProperty(vk)) sel += '<option value="' + vk + '"' + (vk === ST.view ? ' selected' : '') + '>' + esc(t.views[vk]) + '</option>'; }
    h = h2(t.esT) + hint(esc(t.esNote)) + '<label style="display:inline-flex;flex-direction:column;font-size:12.5px;gap:3px;margin-bottom:6px">' + esc(t.viewLbl) + '<select id="ml-view" class="di-compare-select">' + sel + '</select></label>';
    h += chartHtml(ser, t.chY, t.views[ST.view]);
    h += '<div style="overflow:auto;margin-top:10px"><table class="di-table" style="font-size:13px;border-collapse:collapse;width:100%"><thead><tr>';
    for (i = 0; i < t.esCols.length; i++) h += '<th style="text-align:' + (i > 1 ? 'right' : 'left') + ';' + TH + '">' + esc(t.esCols[i]) + '</th>';
    h += '</tr></thead><tbody>';
    for (i = 0; i < TABLE_ORDER.length; i++) { k = TABLE_ORDER[i]; s = ES.series[k]; if (!s) continue; c = changes(s.points);
      rows += '<tr><td style="padding:4px 10px 4px 0">' + esc(t.types[k]) + '</td><td style="padding:4px 10px 4px 0">' + esc(fm(c.month)) + '</td>' + cell(c.value, 2, ';font-weight:600') + '<td style="text-align:right;padding:4px 10px 4px 0">' + pc(c.mom) + '</td><td style="text-align:right;padding:4px 0">' + pc(c.yoy) + '</td></tr>'; }
    h += rows + '</tbody></table></div>';
    var mg = ES.series.multifloral_granel, me = ES.series.multifloral_envasada;
    if (mg && me) { var cg = changes(mg.points), ce = changes(me.points); if (cg && ce && cg.month === ce.month) h += hint(esc(fill(t.spread, { v: nf(ce.value - cg.value, 2), m: fm(cg.month) })), '8px 0 0'); }
    var camp = ES.campaigns[ES.campaigns.length - 1];
    h += hint(esc(fill(t.fresh, { a: fm(ES.lastMonth.multifloral_granel), b: fm(ES.lastMonth.mielada_granel), c: camp.replace('-', '/') })), '8px 0 0');
    if (ES.gaps && ES.gaps.length) { g = ES.gaps[0]; h += hint(esc(fill(t.gap, { g: t.types[g.series] + ', ' + fm(g.month) })), '4px 0 0'); }
    return card(h + hint(esc(t.esSrc), '8px 0 0'));
  }
  function sortTh(t, k, i) { var on = ST.sort === k; return '<th style="text-align:' + (i ? 'right' : 'left') + ';' + TH + '" aria-sort="' + (on ? (ST.dir < 0 ? 'descending' : 'ascending') : 'none') + '"><button type="button" data-sort="' + k + '" style="all:unset;cursor:pointer;font-weight:600;text-decoration:underline dotted">' + esc(t.ueCols[i]) + (on ? (ST.dir < 0 ? ' ↓' : ' ↑') : '') + '</button></th>'; }
  function eu(t) {
    var keys = ['c', 'prod', 'hives', 'yld', 'farm', 'whole'], rows = sortRows(euRows(UE), ST.sort, ST.dir), i, r, h, d = [0, 1, 0, 1, 2, 2], j, notes = '', n;
    if (ST.sort === 'c') rows.sort(function (a, b) { var x = cname(a.c), y = cname(b.c); return x < y ? -ST.dir : x > y ? ST.dir : 0; });
    h = h2(t.ueT) + hint(esc(t.ueNote), '0 0 4px') + hint(esc(t.sortHint), '0 0 8px');
    h += '<div style="overflow:auto"><table class="di-table" style="font-size:13px;border-collapse:collapse;width:100%"><thead><tr>';
    for (i = 0; i < keys.length; i++) h += sortTh(t, keys[i], i);
    h += '</tr></thead><tbody>';
    for (i = 0; i < rows.length; i++) { r = rows[i]; h += '<tr' + (r.c === 'ES' ? ' style="background:rgba(192,102,45,.10);font-weight:600"' : '') + '><td style="padding:4px 10px 4px 0">' + esc(cname(r.c)) + '</td>';
      for (j = 1; j < keys.length; j++) h += cell(r[keys[j]], d[j]); h += '</tr>'; }
    var e = UE.eu; h += '<tr style="border-top:1px solid var(--border,#e2ddd0);font-weight:600"><td style="padding:4px 10px 4px 0">' + esc(t.euRow) + '</td>' + cell(e.prod ? e.prod['2024'] : null, 0) + cell(null) + cell(e.yield ? e.yield['2024'] : null, 1) + cell(e.farm ? e.farm['2024'] : null, 2) + cell(e.wholesale ? e.wholesale['2024'] : null, 2) + '</tr>';
    h += '</tbody></table></div>' + hint(esc(t.ueFoot), '8px 0 0');
    for (n in t.ueFl) { if (t.ueFl.hasOwnProperty(n) && UE.notes[n]) notes += '<li>' + esc(t.ueFl[n]) + ': ' + esc(UE.notes[n]) + '</li>'; }
    h += '<details style="margin-top:6px"><summary style="cursor:pointer;font-size:13px">' + esc(t.ueFlags) + '</summary><ul class="di-movers-hint" style="margin:6px 0 0 18px;padding:0">' + notes + '</ul></details>';
    return card(h + hint(esc(t.ueSrc), '8px 0 0'));
  }
  function imports(t) {
    var o = UE.imports.origins, x = UE.imports.extraEU, h, k, i, v;
    h = h2(t.impT) + '<div style="overflow:auto;margin-top:8px"><table class="di-table" style="font-size:13px;border-collapse:collapse;width:100%"><thead><tr>';
    for (i = 0; i < t.impCols.length; i++) h += '<th style="text-align:' + (i ? 'right' : 'left') + ';' + TH + '">' + esc(t.impCols[i]) + '</th>';
    h += '</tr></thead><tbody>';
    for (k in o) { if (!o.hasOwnProperty(k)) continue; v = o[k]; h += '<tr><td style="padding:4px 10px 4px 0">' + esc(t.origins[k] || k) + '</td>' + cell(v.t2022, 0) + cell(v.t2023, 0) + cell(v.t2024, 0) + cell(v.t2025, 0) + cell(v.v2024, 2) + '</tr>'; }
    h += '<tr style="border-top:1px solid var(--border,#e2ddd0);font-weight:600"><td style="padding:4px 10px 4px 0">' + esc(t.impExtra) + '</td>' + cell(x.t2022, 0) + cell(x.t2023, 0) + cell(x.t2024, 0) + cell(x.t2025, 0) + cell(x.v2024, 2) + '</tr></tbody></table></div>';
    return card(h + hint(esc(t.impNote), '8px 0 0') + hint(esc(t.ueSrc), '4px 0 0'));
  }
  function others(t) {
    var C = OT.countries, ser = [], c, i, h, r, s, l, ps = [], u;
    for (i = 0; i < 4; i++) { c = ['US', 'CA', 'HU', 'FR'][i]; if (C[c] && C[c].production) ser.push({ name: cname(c), color: OT_COL[c], pts: yearPts(C[c].production.points, 2000) }); }
    h = h2(t.otT) + hint(esc(t.otNote)) + '<h3 style="font-size:15px;margin:8px 0 4px">' + esc(t.otChT) + '</h3>' + chartHtml(ser, t.units.kt, t.otChT);
    h += '<div style="overflow:auto;margin-top:10px"><table class="di-table" style="font-size:13px;border-collapse:collapse;width:100%"><thead><tr>';
    for (i = 0; i < t.otCols.length; i++) h += '<th style="text-align:' + (i > 1 ? 'right' : 'left') + ';' + TH + '">' + esc(t.otCols[i]) + '</th>';
    h += '</tr></thead><tbody>';
    for (i = 0; i < OT_ROWS.length; i++) { s = C[OT_ROWS[i][0]] && C[OT_ROWS[i][0]][OT_ROWS[i][1]]; if (!s) continue; l = lastTwo(s.points); if (!l) continue; u = t.units[s.unit] || s.unit;
      h += '<tr><td style="padding:4px 10px 4px 0">' + esc(cname(OT_ROWS[i][0])) + '</td><td style="padding:4px 10px 4px 0">' + esc(t.otInd[OT_ROWS[i][1]] + ' (' + u + ')') + '</td>' + cell(l.value, Math.abs(l.value) >= 100 ? 0 : Math.abs(l.value) >= 10 ? 1 : 2, ';font-weight:600') + '<td style="text-align:right;padding:4px 10px 4px 0">' + esc(l.period) + '</td><td style="text-align:right;padding:4px 0">' + pc(l.change) + '</td></tr>'; }
    h += '</tbody></table></div>' + hint(esc(t.otFoot), '8px 0 0');
    for (i = 0; i < 3; i++) { c = ['PL', 'PT', 'AT'][i]; if (C[c] && C[c].farmprice) ps.push({ name: cname(c), color: OT_COL[c], pts: yearPts(C[c].farmprice.points, 2000) }); }
    if (ps.length) h += '<h3 style="font-size:15px;margin:14px 0 4px">' + esc(t.otPriceT) + '</h3>' + chartHtml(ps, 'EUR/kg', t.otPriceT);
    return card(h + hint(esc(t.otSrc), '8px 0 0'));
  }
  function render() {
    var root = document.getElementById('ml-body'), t = tt(); if (!root) return;
    var h1 = document.getElementById('ml-h1'), sb = document.getElementById('ml-sub'); if (h1) h1.textContent = t.title; if (sb) sb.textContent = t.sub; document.title = t.title + ' | Dehesa Index';
    if (!ES || !UE || !OT) { root.innerHTML = '<p class="di-movers-hint">' + esc(t.loading) + '</p>'; return; }
    root.innerHTML = spain(t) + eu(t) + imports(t) + others(t);
    bind(root);
  }
  function bind(root) {
    var s = root.querySelector('#ml-view'), b = root.querySelectorAll('[data-sort]'), i;
    if (s) s.onchange = function () { ST.view = s.value; render(); var e = document.getElementById('ml-view'); if (e) e.focus(); };
    for (i = 0; i < b.length; i++) b[i].onclick = function () { var k = this.getAttribute('data-sort'); if (ST.sort === k) ST.dir = -ST.dir; else { ST.sort = k; ST.dir = k === 'c' ? 1 : -1; } render(); var e = document.querySelector('[data-sort="' + k + '"]'); if (e) e.focus(); };
  }
  window.DehesaMiel = API;
  window.DehesaShared.init('informacion');
  var prev = window.DehesaShared.onLangChange;
  window.DehesaShared.onLangChange = function () { if (prev) prev.apply(this, arguments); render(); };
  render();
  function j(u) { return fetch(u).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }); }
  Promise.all([j('data/miel-es.json'), j('data/miel-ue.json'), j('data/miel-otros.json')]).then(function (a) { ES = a[0]; UE = a[1]; OT = a[2]; render(); })
    .catch(function () { var r = document.getElementById('ml-body'); if (r) r.innerHTML = '<p class="di-movers-hint">' + esc(tt().err) + '</p>'; });
})();
