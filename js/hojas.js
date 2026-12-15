/* Dehesa Index — Excel y Google Sheets. ES5.
   Guía para usar la API pública (data/api/v1) desde una hoja de cálculo. El código de Google Sheets es sheets/dehesa.gs (se muestra tal cual, con botón de copiar).
   Excel: data/api/v1/latest.csv (Datos > Desde la web) y búsqueda del valor por id de serie; para historiales, la consulta de Power Query de la página de la API. */
(function () {
  'use strict';
  var T = {
    es: { title: 'Excel y Google Sheets: datos de Dehesa Index en tu hoja', sub: 'Precios con su fuente dentro de tu hoja de cálculo, sin claves ni cuentas. Se actualizan solos.',
      gsT: 'Google Sheets: la función =DEHESA', gsS: ['Abre tu hoja y ve a Extensiones > Apps Script.', 'Borra lo que haya, pega el código de abajo y pulsa Guardar.', 'Vuelve a la hoja y escribe la fórmula en una celda. La primera vez Google puede pedirte permiso para conectarse a internet: es para descargar los datos de Dehesa Index.'],
      copy: 'Copiar el código', copied: 'Copiado', exT: 'Ejemplos', exSep: 'Si tu hoja usa coma como separador de argumentos, escribe =DEHESA("maiz","us"). Con punto y coma: =DEHESA("maiz";"us").',
      ex: [['=DEHESA("maiz";"us")', 'Último precio publicado del maíz en EE. UU.'], ['=DEHESA("trigo";"eu";"fecha")', 'Fecha de ese dato'], ['=DEHESA("leche";"eu";"cambio")', 'Variación (%) frente al dato anterior'], ['=DEHESA("maiz";"us";"fuente")', 'Nombre de la fuente (úsalo para citarla)'], ['=DEHESA_HISTORIAL("trigo";"eu";52)', 'Tabla con los últimos 52 puntos (fecha y valor)']],
      fT: 'Campos', fL: 'valor, fecha, unidad, moneda, cambio, anterior, fuente, atribucion, frecuencia.', rL: 'Regiones: us (EE. UU.), eu (Europa), uk (Reino Unido) y ca (Canadá). Los códigos de producto son los de la lista de series de la página de la API (por ejemplo maiz, trigo, leche, cerdo).',
      xT: 'Excel: consulta web y búsqueda', xS: ['Datos > Obtener datos > Desde otras fuentes > Desde la web (o «Desde la web»).', 'Pega esta dirección y acepta: ', 'Carga la tabla en una hoja (la llamaremos Latest). Para actualizar, Datos > Actualizar todo.', 'Busca un dato con la función de búsqueda: '],
      xN: 'En Excel en español la función se llama BUSCARX (XLOOKUP). Con versiones antiguas usa INDICE y COINCIDIR. La tabla incluye valor, fecha, unidad, moneda, fuente y atribución.',
      xH: 'Para el historial completo de una serie en Excel, usa la consulta de Power Query de la página de la API.', apiL: 'Ver la API y la lista de series',
      cT: 'Citar la fuente y condiciones', cP: 'Cada dato lleva la fuente que lo publica y su atribución (campos fuente y atribucion). Si usas las cifras en un informe o en un producto, cita la fuente. Las condiciones de uso comercial de cada fuente están en la página de condiciones.', cL: 'Condiciones de uso comercial',
      lim: 'Los datos son los que publica la API v1 (EE. UU., Europa, Reino Unido y Canadá). No hay futuros ni precios en tiempo real: cada serie tiene su propia frecuencia y fecha.' },
    en: { title: 'Excel and Google Sheets: Dehesa Index data in your spreadsheet', sub: 'Prices with their source inside your spreadsheet, no keys or accounts. They update themselves.',
      gsT: 'Google Sheets: the =DEHESA function', gsS: ['Open your sheet and go to Extensions > Apps Script.', 'Delete what is there, paste the code below and click Save.', 'Go back to the sheet and type the formula in a cell. The first time Google may ask for permission to connect to the internet: it is needed to download the Dehesa Index data.'],
      copy: 'Copy the code', copied: 'Copied', exT: 'Examples', exSep: 'If your sheet uses a comma as the argument separator, write =DEHESA("maiz","us"). With a semicolon: =DEHESA("maiz";"us").',
      ex: [['=DEHESA("maiz";"us")', 'Latest published corn price in the US'], ['=DEHESA("trigo";"eu";"date")', 'Date of that data point'], ['=DEHESA("leche";"eu";"change")', 'Change (%) versus the previous data point'], ['=DEHESA("maiz";"us";"source")', 'Name of the source (use it to cite it)'], ['=DEHESA_HISTORIAL("trigo";"eu";52)', 'Table with the last 52 points (date and value)']],
      fT: 'Fields', fL: 'value, date, unit, currency, change, previous, source, attribution, frequency (Spanish names also work: valor, fecha, unidad…).', rL: 'Regions: us (United States), eu (Europe), uk (United Kingdom) and ca (Canada). Product codes are the ones in the series list on the API page (for example maiz, trigo, leche, cerdo).',
      xT: 'Excel: web query and lookup', xS: ['Data > Get Data > From Other Sources > From Web.', 'Paste this address and accept: ', 'Load the table into a sheet (we will call it Latest). To refresh, Data > Refresh All.', 'Look up a value with the lookup function: '],
      xN: 'In older Excel versions use INDEX and MATCH. The table includes value, date, unit, currency, source and attribution.',
      xH: 'For a series’ full history in Excel, use the Power Query code on the API page.', apiL: 'See the API and the series list',
      cT: 'Citing the source and terms', cP: 'Every data point carries the source that publishes it and its attribution (fields source and attribution). If you use the figures in a report or a product, cite the source. The commercial-use terms of each source are on the terms page.', cL: 'Commercial-use terms',
      lim: 'The data is what API v1 publishes (US, Europe, UK and Canada). There are no futures or real-time prices: each series has its own frequency and date.' },
    fr: { title: 'Excel et Google Sheets : les données de Dehesa Index dans votre feuille', sub: 'Des prix avec leur source dans votre tableur, sans clé ni compte. Ils se mettent à jour tout seuls.',
      gsT: 'Google Sheets : la fonction =DEHESA', gsS: ['Ouvrez votre feuille puis Extensions > Apps Script.', 'Effacez le contenu, collez le code ci-dessous et cliquez sur Enregistrer.', 'Revenez à la feuille et saisissez la formule dans une cellule. La première fois, Google peut demander l’autorisation de se connecter à internet : c’est nécessaire pour télécharger les données de Dehesa Index.'],
      copy: 'Copier le code', copied: 'Copié', exT: 'Exemples', exSep: 'Si votre feuille utilise la virgule comme séparateur d’arguments, écrivez =DEHESA("maiz","us"). Avec le point-virgule : =DEHESA("maiz";"us").',
      ex: [['=DEHESA("maiz";"us")', 'Dernier prix publié du maïs aux États-Unis'], ['=DEHESA("trigo";"eu";"date")', 'Date de cette donnée'], ['=DEHESA("leche";"eu";"change")', 'Variation (%) par rapport à la donnée précédente'], ['=DEHESA("maiz";"us";"source")', 'Nom de la source (pour la citer)'], ['=DEHESA_HISTORIAL("trigo";"eu";52)', 'Tableau des 52 derniers points (date et valeur)']],
      fT: 'Champs', fL: 'value, date, unit, currency, change, previous, source, attribution, frequency (les noms espagnols fonctionnent aussi : valor, fecha, unidad…).', rL: 'Régions : us (États-Unis), eu (Europe), uk (Royaume-Uni) et ca (Canada). Les codes de produit sont ceux de la liste des séries de la page de l’API (par exemple maiz, trigo, leche, cerdo).',
      xT: 'Excel : requête web et recherche', xS: ['Données > Obtenir des données > À partir d’autres sources > À partir du web.', 'Collez cette adresse et validez : ', 'Chargez le tableau dans une feuille (nous l’appellerons Latest). Pour actualiser, Données > Actualiser tout.', 'Cherchez une valeur avec la fonction de recherche : '],
      xN: 'En français la fonction s’appelle RECHERCHEX (XLOOKUP). Avec les anciennes versions, utilisez INDEX et EQUIV. Le tableau contient valeur, date, unité, devise, source et attribution.',
      xH: 'Pour l’historique complet d’une série dans Excel, utilisez le code Power Query de la page de l’API.', apiL: 'Voir l’API et la liste des séries',
      cT: 'Citer la source et conditions', cP: 'Chaque donnée porte la source qui la publie et son attribution (champs source et attribution). Si vous utilisez ces chiffres dans un rapport ou un produit, citez la source. Les conditions d’usage commercial de chaque source figurent sur la page des conditions.', cL: 'Conditions d’usage commercial',
      lim: 'Les données sont celles que publie l’API v1 (États-Unis, Europe, Royaume-Uni et Canada). Il n’y a ni contrats à terme ni prix en temps réel : chaque série a sa fréquence et sa date.' },
    it: { title: 'Excel e Google Sheets: i dati di Dehesa Index nel tuo foglio', sub: 'Prezzi con la loro fonte nel tuo foglio di calcolo, senza chiavi né account. Si aggiornano da soli.',
      gsT: 'Google Sheets: la funzione =DEHESA', gsS: ['Apri il foglio e vai su Estensioni > Apps Script.', 'Cancella il contenuto, incolla il codice qui sotto e premi Salva.', 'Torna al foglio e scrivi la formula in una cella. La prima volta Google può chiedere il permesso di connettersi a internet: serve per scaricare i dati di Dehesa Index.'],
      copy: 'Copia il codice', copied: 'Copiato', exT: 'Esempi', exSep: 'Se il tuo foglio usa la virgola come separatore degli argomenti, scrivi =DEHESA("maiz","us"). Con il punto e virgola: =DEHESA("maiz";"us").',
      ex: [['=DEHESA("maiz";"us")', 'Ultimo prezzo pubblicato del mais negli USA'], ['=DEHESA("trigo";"eu";"date")', 'Data di quel dato'], ['=DEHESA("leche";"eu";"change")', 'Variazione (%) rispetto al dato precedente'], ['=DEHESA("maiz";"us";"source")', 'Nome della fonte (per citarla)'], ['=DEHESA_HISTORIAL("trigo";"eu";52)', 'Tabella con gli ultimi 52 punti (data e valore)']],
      fT: 'Campi', fL: 'value, date, unit, currency, change, previous, source, attribution, frequency (funzionano anche i nomi spagnoli: valor, fecha, unidad…).', rL: 'Regioni: us (Stati Uniti), eu (Europa), uk (Regno Unito) e ca (Canada). I codici prodotto sono quelli dell’elenco delle serie nella pagina dell’API (per esempio maiz, trigo, leche, cerdo).',
      xT: 'Excel: query web e ricerca', xS: ['Dati > Recupera dati > Da altre origini > Da Web.', 'Incolla questo indirizzo e conferma: ', 'Carica la tabella in un foglio (lo chiameremo Latest). Per aggiornare, Dati > Aggiorna tutto.', 'Cerca un valore con la funzione di ricerca: '],
      xN: 'In italiano la funzione si chiama CERCA.X (XLOOKUP). Con le versioni vecchie usa INDICE e CONFRONTA. La tabella include valore, data, unità, valuta, fonte e attribuzione.',
      xH: 'Per lo storico completo di una serie in Excel, usa il codice Power Query della pagina dell’API.', apiL: 'Vedi l’API e l’elenco delle serie',
      cT: 'Citare la fonte e condizioni', cP: 'Ogni dato porta la fonte che lo pubblica e la sua attribuzione (campi source e attribution). Se usi le cifre in un rapporto o in un prodotto, cita la fonte. Le condizioni d’uso commerciale di ogni fonte sono nella pagina delle condizioni.', cL: 'Condizioni d’uso commerciale',
      lim: 'I dati sono quelli che pubblica l’API v1 (USA, Europa, Regno Unito e Canada). Non ci sono future né prezzi in tempo reale: ogni serie ha la sua frequenza e data.' }
  };
  var XF = '=XLOOKUP("us/maiz",Latest[id],Latest[value])', URL = 'https://dehesaindex.com/data/api/v1/latest.csv', CODE = null;
  function lang() { return window.DehesaShared && window.DehesaShared.getLang ? window.DehesaShared.getLang() : 'es'; }
  function tt() { return T[lang()] || T.es; }
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  var PRE = 'style="background:var(--surface-2,#f1ede2);border:1px solid var(--border,#e2ddd0);border-radius:8px;padding:10px 12px;overflow:auto;font-size:12.5px;line-height:1.5;margin:6px 0"';
  function render() {
    var root = document.getElementById('hs-body'), t = tt(); if (!root) return;
    var h1 = document.getElementById('hs-h1'), sb = document.getElementById('hs-sub'); if (h1) h1.textContent = t.title; if (sb) sb.textContent = t.sub; document.title = t.title + ' | Dehesa Index';
    var h = '<div class="di-card" style="padding:14px 16px;margin-bottom:14px"><h2 style="font-size:18px;margin:0 0 8px">' + esc(t.gsT) + '</h2><ol style="margin:0 0 8px 18px;padding:0">' + t.gsS.map(function (s) { return '<li style="margin:4px 0">' + esc(s) + '</li>'; }).join('') + '</ol>';
    h += '<p style="margin:10px 0 4px"><button type="button" class="di-compare-select" id="hs-copy" style="cursor:pointer">' + esc(t.copy) + '</button> <span id="hs-ok" class="di-movers-hint" aria-live="polite"></span></p>';
    h += '<pre ' + PRE + ' tabindex="0"><code id="hs-code">' + esc(CODE || '…') + '</code></pre>';
    h += '<h3 style="font-size:15px;margin:14px 0 6px">' + esc(t.exT) + '</h3><div style="overflow:auto"><table class="di-table" style="font-size:13px;border-collapse:collapse"><tbody>' + t.ex.map(function (e) { return '<tr><td style="padding:3px 14px 3px 0"><code>' + esc(e[0]) + '</code></td><td>' + esc(e[1]) + '</td></tr>'; }).join('') + '</tbody></table></div>';
    h += '<p class="di-movers-hint">' + esc(t.exSep) + '</p><p class="di-movers-hint"><strong>' + esc(t.fT) + ':</strong> ' + esc(t.fL) + '</p><p class="di-movers-hint">' + esc(t.rL) + '</p></div>';
    h += '<div class="di-card" style="padding:14px 16px;margin-bottom:14px"><h2 style="font-size:18px;margin:0 0 8px">' + esc(t.xT) + '</h2><ol style="margin:0 0 8px 18px;padding:0"><li style="margin:4px 0">' + esc(t.xS[0]) + '</li><li style="margin:4px 0">' + esc(t.xS[1]) + '<code>' + esc(URL) + '</code></li><li style="margin:4px 0">' + esc(t.xS[2]) + '</li><li style="margin:4px 0">' + esc(t.xS[3]) + '<code>' + esc(XF) + '</code></li></ol><p class="di-movers-hint">' + esc(t.xN) + '</p><p class="di-movers-hint">' + esc(t.xH) + ' <a href="api.html">' + esc(t.apiL) + ' →</a></p></div>';
    h += '<div class="di-card" style="padding:14px 16px;margin-bottom:14px"><h2 style="font-size:18px;margin:0 0 8px">' + esc(t.cT) + '</h2><p style="margin:0 0 6px">' + esc(t.cP) + '</p><p class="di-movers-hint">' + esc(t.lim) + '</p><p style="margin:6px 0 0"><a href="condiciones.html">' + esc(t.cL) + ' →</a></p></div>';
    root.innerHTML = h;
    var b = root.querySelector('#hs-copy'); if (b) b.onclick = function () {
      var done = function () { var o = root.querySelector('#hs-ok'); if (o) o.textContent = t.copied; };
      try { if (navigator.clipboard && CODE) { navigator.clipboard.writeText(CODE).then(done, function () { }); return; } } catch (e) { }
      try { var r = document.createRange(); r.selectNodeContents(root.querySelector('#hs-code')); var s = window.getSelection(); s.removeAllRanges(); s.addRange(r); document.execCommand('copy'); done(); } catch (e) { }
    };
  }
  var API = { _T: T };
  if (typeof module !== 'undefined' && module.exports) { module.exports = API; return; }
  window.DehesaSheets = API;
  window.DehesaShared.init('informacion');
  var prev = window.DehesaShared.onLangChange;
  window.DehesaShared.onLangChange = function () { if (prev) prev.apply(this, arguments); render(); };
  render();
  fetch('sheets/dehesa.gs').then(function (r) { return r.ok ? r.text() : ''; }).then(function (c) { CODE = c; render(); }).catch(function () { });
})();
