/* Dehesa Index — Mis compras: tus compras y ventas guardadas en ESTE navegador (localStorage) y comparadas con varios precios de mercado a la vez.
   Nada se sube a ningun servidor. El dato de mercado de cada fecha sale de data/api/v1 (ver js/market-lookup.js); sin dato = sin comparar. ES5. */
(function () {
  'use strict';
  var S = window.DehesaShared, DL = window.DehesaLookup, KEY = 'dehesaMisCompras';
  var T = {
    es: { h1: 'Mis compras', sub: 'Guarda tus compras y ventas en este navegador y compáralas con varios precios de mercado a la vez. Nada se sube a ningún servidor.',
      add: 'Añadir una operación', d: 'Fecha', s: 'Precio de mercado de referencia', k: 'Tipo', buy: 'Compra', sell: 'Venta', q: 'Cantidad', p: 'Tu precio', n: 'Nota (opcional)', addB: 'Guardar', bad: 'Revisa la fecha (AAAA-MM-DD o DD/MM/AAAA), la cantidad y el precio.',
      sumT: 'Resumen por precio de mercado', sc: ['Mercado', 'Tipo', 'Cantidad', 'Tu precio medio', 'Mercado medio', 'Diferencia', 'Total'], lnT: 'Tus operaciones', lc: ['Fecha', 'Tipo', 'Mercado', 'Cantidad', 'Tu precio', 'Mercado ese día', 'Diferencia', 'Nota', ''],
      nomk: 'sin dato de mercado para esa fecha', nof: 'no se pudo cargar el dato de mercado', retry: 'Reintentar', cov: 'El resumen usa {a} de {b} operaciones. {c} quedan fuera de los totales porque no tienen dato de mercado; siguen guardadas.', rej: '{n} operación(es) guardadas no se pueden usar ahora (fecha, cantidad o serie no válidas). No se han borrado: van en la copia JSON.', retrying: 'Reintentando…', del: 'Borrar', empty: 'Aún no hay operaciones. Añade la primera arriba, importa un fichero o carga un ejemplo.', ex: 'Cargar un ejemplo inventado', exN: 'Ejemplo inventado', 
      exp: 'Descargar copia (JSON)', csv: 'Descargar CSV', imp: 'Importar copia o CSV', print: 'Imprimir', clr: 'Borrar todo', clrQ: '¿Borrar todas las operaciones de este navegador? No se puede deshacer.', 
      mem: 'Este navegador no deja guardar datos: lo que añadas se pierde al cerrar la pestaña. Descarga la copia para no perderlo.', imported: '{n} operaciones importadas, {b} filas descartadas.', load: 'Cargando…', fail: 'No se pudo cargar la lista de precios de mercado.',
      higher: 'por encima del mercado', lower: 'por debajo del mercado', same: 'igual que el mercado', bT: 'Cómo leerlo', 
      b: ['Compras: pagar menos que el mercado es mejor. Ventas: cobrar más que el mercado es mejor. La palabra «por encima» o «por debajo» va siempre escrita; el color solo ayuda.', 'El precio de mercado es una referencia regional de una fuente oficial, no el precio exacto de tu producto, calidad o entrega. Léelo como orientación.', 'Mensual: el mismo mes. Trimestral: el mismo trimestre. Semanal: la última cotización de los 14 días anteriores. Diaria: la de los 7 días anteriores. Si no hay, no se compara y no se estima.', 'Los totales solo suman operaciones en la misma moneda y unidad. Todo se guarda en este navegador: si lo borras o cambias de dispositivo, descarga antes la copia.'],
      fin: 'Información de fuentes oficiales, no asesoramiento financiero.', cmpL: 'Comparar facturas en bloque', repL: 'Informe de negociación', M: { us: 'EE. UU.', eu: 'UE', uk: 'Reino Unido', ca: 'Canadá' } },
    en: { h1: 'My trades', sub: 'Save your purchases and sales in this browser and compare them with several market prices at once. Nothing is uploaded to any server.',
      add: 'Add a trade', d: 'Date', s: 'Reference market price', k: 'Type', buy: 'Purchase', sell: 'Sale', q: 'Quantity', p: 'Your price', n: 'Note (optional)', addB: 'Save', bad: 'Check the date (YYYY-MM-DD or DD/MM/YYYY), quantity and price.',
      sumT: 'Summary by market price', sc: ['Market', 'Type', 'Quantity', 'Your average price', 'Market average', 'Difference', 'Total'], lnT: 'Your trades', lc: ['Date', 'Type', 'Market', 'Quantity', 'Your price', 'Market that day', 'Difference', 'Note', ''],
      nomk: 'no market data for that date', nof: 'market data could not be loaded', retry: 'Retry', cov: 'The summary uses {a} of {b} trades. {c} are left out of the totals because they have no market data; they are still saved.', rej: '{n} saved trade(s) cannot be used right now (invalid date, quantity or series). They have not been deleted: they are kept in the JSON backup.', retrying: 'Retrying…', del: 'Delete', empty: 'No trades yet. Add the first one above, import a file or load an example.', ex: 'Load a made-up example', exN: 'Made-up example',
      exp: 'Download backup (JSON)', csv: 'Download CSV', imp: 'Import backup or CSV', print: 'Print', clr: 'Delete all', clrQ: 'Delete all trades in this browser? This cannot be undone.',
      mem: 'This browser does not allow saving data: what you add is lost when the tab closes. Download the backup to keep it.', imported: '{n} trades imported, {b} rows discarded.', load: 'Loading…', fail: 'Could not load the market price list.',
      higher: 'above market', lower: 'below market', same: 'same as market', bT: 'How to read it',
      b: ['Purchases: paying less than the market is better. Sales: getting more than the market is better. The words “above” or “below” are always written; colour only helps.', 'The market price is a regional reference from an official source, not the exact price of your product, quality or delivery. Read it as guidance.', 'Monthly: the same month. Quarterly: the same quarter. Weekly: the latest quote in the previous 14 days. Daily: in the previous 7 days. If there is none, it is not compared and nothing is estimated.', 'Totals only add trades in the same currency and unit. Everything is saved in this browser: if you clear it or switch device, download the backup first.'],
      fin: 'Information from official sources, not financial advice.', cmpL: 'Compare invoices in bulk', repL: 'Negotiation report', M: { us: 'US', eu: 'EU', uk: 'UK', ca: 'Canada' } },
    fr: { h1: 'Mes achats', sub: 'Enregistrez vos achats et ventes dans ce navigateur et comparez-les à plusieurs prix de marché à la fois. Rien n’est envoyé à un serveur.',
      add: 'Ajouter une opération', d: 'Date', s: 'Prix de marché de référence', k: 'Type', buy: 'Achat', sell: 'Vente', q: 'Quantité', p: 'Votre prix', n: 'Note (facultatif)', addB: 'Enregistrer', bad: 'Vérifiez la date (AAAA-MM-JJ ou JJ/MM/AAAA), la quantité et le prix.',
      sumT: 'Résumé par prix de marché', sc: ['Marché', 'Type', 'Quantité', 'Votre prix moyen', 'Marché moyen', 'Écart', 'Total'], lnT: 'Vos opérations', lc: ['Date', 'Type', 'Marché', 'Quantité', 'Votre prix', 'Marché ce jour-là', 'Écart', 'Note', ''],
      nomk: 'pas de donnée de marché pour cette date', nof: 'la donnée de marché n’a pas pu être chargée', retry: 'Réessayer', cov: 'Le résumé utilise {a} opérations sur {b}. {c} restent hors des totaux faute de donnée de marché ; elles sont toujours enregistrées.', rej: '{n} opération(s) enregistrée(s) ne peuvent pas être utilisées pour l’instant (date, quantité ou série non valides). Elles n’ont pas été supprimées : elles figurent dans la copie JSON.', retrying: 'Nouvel essai…', del: 'Supprimer', empty: 'Aucune opération pour l’instant. Ajoutez la première ci-dessus, importez un fichier ou chargez un exemple.', ex: 'Charger un exemple fictif', exN: 'Exemple fictif',
      exp: 'Télécharger la copie (JSON)', csv: 'Télécharger le CSV', imp: 'Importer une copie ou un CSV', print: 'Imprimer', clr: 'Tout supprimer', clrQ: 'Supprimer toutes les opérations de ce navigateur ? Action irréversible.',
      mem: 'Ce navigateur ne permet pas d’enregistrer : ce que vous ajoutez se perd à la fermeture de l’onglet. Téléchargez la copie pour le conserver.', imported: '{n} opérations importées, {b} lignes écartées.', load: 'Chargement…', fail: 'Impossible de charger la liste des prix de marché.',
      higher: 'au-dessus du marché', lower: 'au-dessous du marché', same: 'égal au marché', bT: 'Comment le lire',
      b: ['Achats : payer moins que le marché est mieux. Ventes : recevoir plus que le marché est mieux. Les mots « au-dessus » ou « au-dessous » sont toujours écrits ; la couleur ne fait qu’aider.', 'Le prix de marché est une référence régionale d’une source officielle, pas le prix exact de votre produit, qualité ou livraison. À lire comme une indication.', 'Mensuel : le même mois. Trimestriel : le même trimestre. Hebdomadaire : la dernière cotation des 14 jours précédents. Quotidien : celle des 7 jours précédents. Sans donnée, pas de comparaison et rien n’est estimé.', 'Les totaux n’additionnent que les opérations dans la même monnaie et unité. Tout est enregistré dans ce navigateur : si vous l’effacez ou changez d’appareil, téléchargez d’abord la copie.'],
      fin: 'Information issue de sources officielles, pas un conseil financier.', cmpL: 'Comparer des factures en lot', repL: 'Rapport de négociation', M: { us: 'É.-U.', eu: 'UE', uk: 'Royaume-Uni', ca: 'Canada' } },
    it: { h1: 'I miei acquisti', sub: 'Salva acquisti e vendite in questo browser e confrontali con più prezzi di mercato insieme. Nulla viene caricato su un server.',
      add: 'Aggiungi un’operazione', d: 'Data', s: 'Prezzo di mercato di riferimento', k: 'Tipo', buy: 'Acquisto', sell: 'Vendita', q: 'Quantità', p: 'Il tuo prezzo', n: 'Nota (facoltativa)', addB: 'Salva', bad: 'Controlla la data (AAAA-MM-GG o GG/MM/AAAA), la quantità e il prezzo.',
      sumT: 'Riepilogo per prezzo di mercato', sc: ['Mercato', 'Tipo', 'Quantità', 'Tuo prezzo medio', 'Mercato medio', 'Differenza', 'Totale'], lnT: 'Le tue operazioni', lc: ['Data', 'Tipo', 'Mercato', 'Quantità', 'Tuo prezzo', 'Mercato quel giorno', 'Differenza', 'Nota', ''],
      nomk: 'nessun dato di mercato per quella data', nof: 'impossibile caricare il dato di mercato', retry: 'Riprova', cov: 'Il riepilogo usa {a} operazioni su {b}. {c} restano fuori dai totali perché senza dato di mercato; sono comunque salvate.', rej: '{n} operazione/i salvata/e non si possono usare ora (data, quantità o serie non valide). Non sono state eliminate: restano nella copia JSON.', retrying: 'Nuovo tentativo…', del: 'Elimina', empty: 'Ancora nessuna operazione. Aggiungi la prima qui sopra, importa un file o carica un esempio.', ex: 'Carica un esempio inventato', exN: 'Esempio inventato',
      exp: 'Scarica copia (JSON)', csv: 'Scarica CSV', imp: 'Importa copia o CSV', print: 'Stampa', clr: 'Elimina tutto', clrQ: 'Eliminare tutte le operazioni di questo browser? Non si può annullare.',
      mem: 'Questo browser non permette di salvare dati: ciò che aggiungi si perde alla chiusura della scheda. Scarica la copia per conservarlo.', imported: '{n} operazioni importate, {b} righe scartate.', load: 'Caricamento…', fail: 'Impossibile caricare l’elenco dei prezzi di mercato.',
      higher: 'sopra il mercato', lower: 'sotto il mercato', same: 'pari al mercato', bT: 'Come leggerlo',
      b: ['Acquisti: pagare meno del mercato è meglio. Vendite: incassare più del mercato è meglio. Le parole «sopra» o «sotto» sono sempre scritte; il colore aiuta soltanto.', 'Il prezzo di mercato è un riferimento regionale di una fonte ufficiale, non il prezzo esatto del tuo prodotto, qualità o consegna. Leggilo come orientamento.', 'Mensile: lo stesso mese. Trimestrale: lo stesso trimestre. Settimanale: l’ultima quotazione dei 14 giorni precedenti. Giornaliero: dei 7 giorni precedenti. Se manca, non si confronta e nulla viene stimato.', 'I totali sommano solo operazioni nella stessa valuta e unità. Tutto è salvato in questo browser: se lo cancelli o cambi dispositivo, scarica prima la copia.'],
      fin: 'Informazioni da fonti ufficiali, non consulenza finanziaria.', cmpL: 'Confronta fatture in blocco', repL: 'Rapporto di negoziazione', M: { us: 'USA', eu: 'UE', uk: 'Regno Unito', ca: 'Canada' } }
  };
  var IDX = null, FAILED = false, SER = {}, PENDING = {}, ITEMS = [], REJ = [], MEMONLY = false, MSG = '', DRAFT = { d: '', s: '', k: 'buy', q: '', p: '', n: '' };
  function lang() { return S.getLang ? S.getLang() : 'es'; }
  function t() { return T[lang()] || T.es; }
  function esc(x) { return String(x == null ? '' : x).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function nf(n, d) { try { return Number(n).toLocaleString(lang(), { maximumFractionDigits: d == null ? 2 : d }); } catch (e) { return String(n); } }
  function nm(o, k) { return (o && (o[lang()] || o.es)) || k || ''; }
  function sgn(n, d) { return (n > 0 ? '+' : '') + nf(n, d); }
  function sinfo(id) { return IDX && IDX.series.filter(function (x) { return x.id === id; })[0]; }
  function label(s) { var w = t(); return nm(s.name, s.product) + ' — ' + (nm(s.place) || w.M[s.region] || s.region); }
  /* ---- almacenamiento ---- */
  function save() { try { localStorage.setItem(KEY, JSON.stringify({ version: 1, items: ITEMS, rejected: REJ })); MEMONLY = false; } catch (e) { MEMONLY = true; } }
  function load() { try { var r = localStorage.getItem(KEY); if (r) { var o = JSON.parse(r); if (o && o.items) { var cl = clean(o.items); var re = clean(o.rejected || []); ITEMS = cl.ok.concat(re.ok); REJ = re.rej.concat(cl.rej).slice(-200); } }   /* lo que no valida no se borra: se guarda aparte y se reintenta en cada carga */ } catch (e) { MEMONLY = true; } }
  function clean(arr) {
    var ok = [], bad = 0, amb = '', rej = []; (arr || []).forEach(function (x) {
      if (x) { if (typeof x.q !== 'number' && DL.amb(x.q)) amb = amb || x.q; else if (typeof x.p !== 'number' && DL.amb(x.p)) amb = amb || x.p; }
      var d = x && DL.parseDate(x.d), q = x && (typeof x.q === 'number' ? x.q : DL.num(x.q)), p = x && (typeof x.p === 'number' ? x.p : DL.num(x.p));
      if (!d || !isFinite(q) || q <= 0 || !isFinite(p) || p < 0 || !/^[a-z]{2}\/[a-z0-9_-]+$/.test(x.s || '') || (IDX && !sinfo(x.s))) { bad++; if (x) rej.push(x); return; }
      ok.push({ i: x.i || (Date.now().toString(36) + Math.random().toString(36).slice(2, 6)), d: d, s: x.s, q: q, p: p, k: x.k === 'sell' ? 'sell' : 'buy', n: String(x.n || '').slice(0, 80) });
    }); return { ok: ok, bad: bad, amb: amb, rej: rej };
  }
  function need() {
    var ids = {}; ITEMS.forEach(function (x) { ids[x.s] = 1; }); CAMP.forEach(function (c) { ids[c.s] = 1; });
    Object.keys(ids).forEach(function (id) { if (SER[id] || PENDING[id]) return; PENDING[id] = 1;
      fetch(S.sitePath('data/api/v1/series/' + id + '.json')).then(function (r) { return r.ok ? r.json() : Promise.reject(); }).then(function (d) { SER[id] = d; }).catch(function () { SER[id] = { failed: true, points: [] }; }).then(function () { delete PENDING[id]; render(); }); });
  }
  function ready() { return Object.keys(PENDING).length === 0; }
  /* ---- calculo ---- */
  function calc(x) { var s = SER[x.s], pt = s && !s.failed ? DL.lookup(s, x.d) : null; return pt ? { mkt: pt[1], md: pt[0], diff: x.p - pt[1], tot: x.q * (x.p - pt[1]) } : null; }
  function groups() {
    var g = {}; ITEMS.forEach(function (x) { var c = calc(x); if (!c) return; var k = x.s + '|' + x.k, o = g[k] || (g[k] = { s: x.s, k: x.k, q: 0, P: 0, M: 0, n: 0 }); o.q += x.q; o.P += x.q * x.p; o.M += x.q * c.mkt; o.n++; });
    return Object.keys(g).sort().map(function (k) { return g[k]; });
  }
  function verdict(w, kind, diff) { if (Math.abs(diff) < 1e-9) return w.same; return diff > 0 ? w.higher : w.lower; }
  function good(kind, diff) { return kind === 'buy' ? diff < 0 : diff > 0; }
  function colr(kind, diff) { return Math.abs(diff) < 1e-9 ? '' : 'color:' + (good(kind, diff) ? '#17703f' : '#9a3b1a') + ';'; }
  function th(c) { return '<th style="padding:6px;text-align:left;font-size:12px;color:var(--text-muted);font-weight:600">' + esc(c) + '</th>'; }
  function td(x, st) { return '<td style="padding:6px;border-top:1px solid var(--border);' + (st || '') + '">' + x + '</td>'; }
  function UL(u) { return S.unitLabel ? S.unitLabel(u, lang()) : u; }
  function unitOf(s) { return s ? s.currency + '/' + UL(s.unit) : ''; }
  var CT = {
    es: { tg: 'Tu objetivo', h: 'Mi campaña de venta', one: 'Cuánto llevas vendido, a qué precio medio frente al mercado y cuánto te queda.', prod: 'Producto (precio de mercado)', from: 'Inicio de campaña', to: 'Fin de campaña', qty: 'Cantidad total a vender', target: 'Precio objetivo (opcional)', save: 'Guardar campaña', upd: 'Guardar cambios', cancel: 'Cancelar', add: 'Nueva campaña', bad: 'Revisa las fechas y la cantidad total.',
      sold: 'Vendido', left: 'Te queda', avg: 'Tu precio medio', sameD: 'Mercado en tus días de venta', season: 'Media del mercado en la campaña', last: 'Último precio de mercado', value: 'Lo que queda, a ese precio', n: '{n} datos hasta {d}', none: 'Aún sin ventas en esta campaña.', noD: 'sin dato', hit: 'El mercado ha llegado a tu objetivo de {t}.', gap: 'Faltan {x} para tu objetivo de {t}.', addS: 'Añadir venta', edit: 'Editar', del: 'Borrar campaña', delQ: '¿Borrar esta campaña? Tus ventas se conservan.', alert: 'Aviso creado en «Mi seguimiento». Se comprueba cuando abres la web.', link: 'Ver mis avisos', ch: 'Mercado, tu precio medio y tu objetivo', mkt: 'Mercado', note: 'Cuenta las ventas de este producto que anotes en «Añadir una operación» con fecha dentro de la campaña. El precio de mercado es una referencia oficial, no el que te van a pagar, y no es una previsión.' },
    en: { tg: 'Your target', h: 'My selling campaign', one: 'How much you have sold, at what average price against the market and how much is left.', prod: 'Product (market price)', from: 'Campaign start', to: 'Campaign end', qty: 'Total quantity to sell', target: 'Target price (optional)', save: 'Save campaign', upd: 'Save changes', cancel: 'Cancel', add: 'New campaign', bad: 'Check the dates and the total quantity.',
      sold: 'Sold', left: 'Left to sell', avg: 'Your average price', sameD: 'Market on your selling days', season: 'Market average in the campaign', last: 'Latest market price', value: 'What is left, at that price', n: '{n} data points to {d}', none: 'No sales in this campaign yet.', noD: 'no data', hit: 'The market has reached your target of {t}.', gap: '{x} to go to your target of {t}.', addS: 'Add sale', edit: 'Edit', del: 'Delete campaign', delQ: 'Delete this campaign? Your sales are kept.', alert: 'Alert created in “My tracking”. It is checked when you open the site.', link: 'See my alerts', ch: 'Market, your average price and your target', mkt: 'Market', note: 'It counts the sales of this product that you record under “Add a trade” with a date inside the campaign. The market price is an official reference, not what you will be paid, and not a forecast.' },
    fr: { tg: 'Votre objectif', h: 'Ma campagne de vente', one: 'Combien vous avez vendu, à quel prix moyen face au marché et combien il reste.', prod: 'Produit (prix de marché)', from: 'Début de campagne', to: 'Fin de campagne', qty: 'Quantité totale à vendre', target: 'Prix objectif (facultatif)', save: 'Enregistrer la campagne', upd: 'Enregistrer', cancel: 'Annuler', add: 'Nouvelle campagne', bad: 'Vérifiez les dates et la quantité totale.',
      sold: 'Vendu', left: 'Reste à vendre', avg: 'Votre prix moyen', sameD: 'Marché les jours de vos ventes', season: 'Moyenne du marché sur la campagne', last: 'Dernier prix de marché', value: 'Le reste, à ce prix', n: '{n} données jusqu’au {d}', none: 'Pas encore de vente dans cette campagne.', noD: 'pas de donnée', hit: 'Le marché a atteint votre objectif de {t}.', gap: 'Il manque {x} pour votre objectif de {t}.', addS: 'Ajouter une vente', edit: 'Modifier', del: 'Supprimer la campagne', delQ: 'Supprimer cette campagne ? Vos ventes sont conservées.', alert: 'Alerte créée dans « Mon suivi ». Elle est vérifiée à l’ouverture du site.', link: 'Voir mes alertes', ch: 'Marché, votre prix moyen et votre objectif', mkt: 'Marché', note: 'Compte les ventes de ce produit notées dans « Ajouter une opération » avec une date dans la campagne. Le prix de marché est une référence officielle, pas ce que vous serez payé, ni une prévision.' },
    it: { tg: 'Il tuo obiettivo', h: 'La mia campagna di vendita', one: 'Quanto hai venduto, a che prezzo medio rispetto al mercato e quanto ti resta.', prod: 'Prodotto (prezzo di mercato)', from: 'Inizio campagna', to: 'Fine campagna', qty: 'Quantità totale da vendere', target: 'Prezzo obiettivo (facoltativo)', save: 'Salva campagna', upd: 'Salva modifiche', cancel: 'Annulla', add: 'Nuova campagna', bad: 'Controlla le date e la quantità totale.',
      sold: 'Venduto', left: 'Da vendere', avg: 'Il tuo prezzo medio', sameD: 'Mercato nei giorni delle tue vendite', season: 'Media del mercato nella campagna', last: 'Ultimo prezzo di mercato', value: 'Il resto, a quel prezzo', n: '{n} dati fino al {d}', none: 'Ancora nessuna vendita in questa campagna.', noD: 'nessun dato', hit: 'Il mercato ha raggiunto il tuo obiettivo di {t}.', gap: 'Mancano {x} al tuo obiettivo di {t}.', addS: 'Aggiungi vendita', edit: 'Modifica', del: 'Elimina campagna', delQ: 'Eliminare questa campagna? Le vendite restano.', alert: 'Avviso creato in «Il mio monitoraggio». Si controlla quando apri il sito.', link: 'Vedi i miei avvisi', ch: 'Mercato, il tuo prezzo medio e il tuo obiettivo', mkt: 'Mercato', note: 'Conta le vendite di questo prodotto annotate in «Aggiungi un’operazione» con data nella campagna. Il prezzo di mercato è un riferimento ufficiale, non quanto ti pagheranno, e non è una previsione.' }
  };
  var CKEY = 'dehesaCampanas', CAMP = [], EDIT = null, FORM = false, COPEN = null, CMSG = '', CDRAFT = null;
  function ct() { return CT[lang()] || CT.es; }
  function saveC() { try { localStorage.setItem(CKEY, JSON.stringify({ version: 1, items: CAMP })); } catch (e) { MEMONLY = true; } }
  function cleanC(arr) {
    return (arr || []).map(function (x) {
      var from = x && DL.parseDate(x.from), to = x && DL.parseDate(x.to), qty = x && (typeof x.qty === 'number' ? x.qty : DL.num(x.qty)), tg = x && x.target !== '' && x.target != null ? (typeof x.target === 'number' ? x.target : DL.num(x.target)) : null;
      if (!from || !to || from > to || !isFinite(qty) || qty <= 0 || !sinfo(x.s)) return null;
      return { i: x.i || (Date.now().toString(36) + Math.random().toString(36).slice(2, 6)), s: x.s, from: from, to: to, qty: qty, target: tg !== null && isFinite(tg) && tg > 0 ? tg : null };
    }).filter(Boolean);
  }
  function loadC() { try { var r = localStorage.getItem(CKEY); if (r) CAMP = cleanC(JSON.parse(r).items); } catch (e) { } }
  /* campaña por defecto: la que empezo el 1 de julio mas reciente */
  function defRange() { var n = new Date(), y = n.getFullYear() - (n.getMonth() < 6 ? 1 : 0); return { from: y + '-07-01', to: (y + 1) + '-06-30' }; }
  /* el precio objetivo crea la misma regla de aviso que «Mi seguimiento» (serie de producto producto/mercado) */
  function watchId(c) { var p = c.s.split('/'); return p[1] + '/' + p[0]; }
  function dropRule(c) { var W = window.DIWatch; if (!W || !W.delRule || !c || c.target === null) return; var rs = W.rules('P', watchId(c)), i; for (i = rs.length - 1; i >= 0; i--) if (rs[i].t === 'cross' && rs[i].d === 'above' && rs[i].v === c.target) W.delRule('P', watchId(c), i); }
  function addRule(c) { var W = window.DIWatch; if (!W || !W.addRule || c.target === null) return false; dropRule(c); W.addRule('P', watchId(c), { t: 'cross', v: c.target, d: 'above' }); return true; }
  function inWindow(c, pt) { var d = pt[0]; if (/^\d{4}-\d{2}$/.test(d)) return d >= c.from.slice(0, 7) && d <= c.to.slice(0, 7); return d >= c.from && d <= c.to; }
  function campStats(c) {
    var sales = ITEMS.filter(function (x) { return x.k === 'sell' && x.s === c.s && x.d >= c.from && x.d <= c.to; });
    var o = { n: sales.length, sold: 0, val: 0, mq: 0, mv: 0 }; sales.forEach(function (x) { o.sold += x.q; o.val += x.q * x.p; var k = calc(x); if (k) { o.mq += x.q; o.mv += x.q * k.mkt; } });
    o.avg = o.sold ? o.val / o.sold : null; o.same = o.mq ? o.mv / o.mq : null;
    var s = SER[c.s]; o.win = s && !s.failed ? s.points.filter(function (p) { return inWindow(c, p); }) : []; o.season = o.win.length ? o.win.reduce(function (a, p) { return a + p[1]; }, 0) / o.win.length : null;
    o.last = s && !s.failed && s.points.length ? s.points[s.points.length - 1] : null; return o;
  }
  function campHtml() {
    var c0 = ct(), w = t(), open = COPEN === null ? CAMP.length > 0 : COPEN, inp = 'padding:7px;width:100%';
    var lab = function (k, x) { return '<label style="display:grid;gap:4px;font-size:12.5px">' + esc(k) + x + '</label>'; };
    var h = '<details class="di-card" id="mc-camp" style="padding:12px 14px;margin-bottom:14px"' + (open ? ' open' : '') + '><summary style="cursor:pointer"><b style="font-size:16px">' + esc(c0.h) + '</b><div class="di-movers-hint" style="margin:4px 0 0">' + esc(c0.one) + '</div></summary>';
    if (CMSG) h += '<p class="di-movers-hint" id="mc-cmsg" role="status">' + esc(CMSG) + ' <a href="mi-seguimiento.html">' + esc(c0.link) + '</a></p>';
    CAMP.forEach(function (c) {
      var inf = sinfo(c.s), o = campStats(c), u = unitOf(inf), q = UL(inf.unit), pct = o.sold / c.qty * 100, left = Math.max(0, c.qty - o.sold);
      var money = function (v) { return v === null ? esc(c0.noD) : nf(v) + ' ' + esc(u); };
      var vs = function (ref) { if (o.avg === null || ref === null) return ''; var d = o.avg - ref; return '<div style="font-size:12px;' + colr('sell', d) + '">' + sgn(d) + ' (' + esc(verdict(w, 'sell', d)) + ')</div>'; };
      var kp = function (a, b, extra) { return '<div style="padding:8px 10px;border:1px solid var(--border);border-radius:8px"><div style="font-size:12px;color:var(--text-muted)">' + esc(a) + '</div><div style="font-size:18px;font-weight:700">' + b + '</div>' + (extra || '') + '</div>'; };
      var sub = function (x) { return '<div style="font-size:12px;color:var(--text-muted)">' + esc(x) + '</div>'; };
      h += '<div class="mc-c" style="border-top:1px solid var(--border);margin-top:12px;padding-top:12px"><h3 style="margin:0 0 2px;font-size:15px">' + esc(label(inf)) + '</h3><div class="di-movers-hint" style="margin:0 0 8px">' + esc(c.from) + ' → ' + esc(c.to) + '</div>' +
        '<div role="progressbar" aria-label="' + esc(c0.sold) + '" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + Math.min(100, Math.round(pct)) + '" style="height:10px;border-radius:6px;background:var(--border);overflow:hidden"><div style="height:100%;width:' + Math.min(100, pct).toFixed(1) + '%;background:var(--accent,#2f6b3f)"></div></div>' +
        '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px;margin-top:8px">' + kp(c0.sold, nf(o.sold) + ' ' + esc(q), sub(nf(pct, 1) + ' % · ' + nf(c.qty) + ' ' + q)) + kp(c0.left, nf(left) + ' ' + esc(q)) +
        kp(c0.avg, o.avg === null ? '—' : money(o.avg)) + kp(c0.sameD, o.same === null ? '—' : money(o.same), vs(o.same)) +
        kp(c0.season, money(o.season), vs(o.season) + (o.win.length ? sub(c0.n.replace('{n}', o.win.length).replace('{d}', o.win[o.win.length - 1][0])) : '')) +
        kp(c0.last, o.last ? money(o.last[1]) : esc(c0.noD), o.last ? sub(o.last[0]) : '') + (o.last && left ? kp(c0.value, nf(left * o.last[1], 0) + ' ' + esc(inf.currency)) : '') + '</div>';
      if (!o.n) h += '<p class="di-emp-p">' + esc(c0.none) + '</p>';
      if (c.target !== null && o.last) h += '<p class="mc-target" style="margin:8px 0;font-weight:600">' + esc((o.last[1] >= c.target ? c0.hit : c0.gap.replace('{x}', nf(c.target - o.last[1]) + ' ' + u)).replace('{t}', nf(c.target) + ' ' + u)) + '</p>';
      if (window.DehesaChart && o.win.length > 1) {
        var pts = o.win.map(function (p) { return { x: DL.pointT(p[0]), y: p[1] }; }), flat = function (v) { return [{ x: pts[0].x, y: v }, { x: pts[pts.length - 1].x, y: v }]; }, ser = [{ name: c0.mkt, color: '#2f6b3f', pts: pts }];
        if (o.avg !== null) ser.push({ name: c0.avg, color: '#b7791f', pts: flat(o.avg) });
        if (c.target !== null) ser.push({ name: c0.tg, color: '#9a3b1a', dash: true, pts: flat(c.target) });
        h += '<h4 style="margin:10px 0 4px;font-size:13px">' + esc(label(inf) + ': ' + c0.ch) + '</h4>' + window.DehesaChart.render({ series: ser, xMode: 'time', yTitle: u, legend: true, trend: false, aria: c0.ch + ' · ' + label(inf) });
        h += '<div class="di-movers-hint">' + esc((lang() === 'en' ? 'Source: ' : lang() === 'fr' ? 'Source : ' : lang() === 'it' ? 'Fonte: ' : 'Fuente: ') + (inf.sourceName || '') + (inf.license ? ' · ' + inf.license : '')) + '</div>';
      }
      h += '<p class="no-print" style="display:flex;flex-wrap:wrap;gap:8px;margin:10px 0 0"><button class="di-btn-gold-solid" data-csale="' + esc(c.i) + '">' + esc(c0.addS) + '</button><button class="di-btn-sec" data-cedit="' + esc(c.i) + '">' + esc(c0.edit) + '</button><button class="di-btn-sec" data-cdel="' + esc(c.i) + '">' + esc(c0.del) + '</button></p></div>';
    });
    if (FORM || !CAMP.length) {
      var d = CDRAFT || (EDIT && { s: EDIT.s, from: EDIT.from, to: EDIT.to, qty: EDIT.qty, target: EDIT.target === null ? '' : EDIT.target }) || { s: sinfo('eu/trigo') ? 'eu/trigo' : IDX.series[0].id, from: defRange().from, to: defRange().to, qty: '', target: '' }, si = sinfo(d.s);
      h += '<form id="mc-cform" class="no-print" style="display:grid;gap:10px;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));align-items:end;margin-top:12px">' +
        lab(c0.prod, '<select id="mc-cs" style="' + inp + '">' + IDX.series.slice().sort(function (a, b) { return label(a).localeCompare(label(b), lang()); }).map(function (x) { return '<option value="' + esc(x.id) + '"' + (x.id === d.s ? ' selected' : '') + '>' + esc(label(x)) + '</option>'; }).join('') + '</select>') +
        lab(c0.from, '<input id="mc-cfrom" required value="' + esc(d.from) + '" style="' + inp + '">') + lab(c0.to, '<input id="mc-cto" required value="' + esc(d.to) + '" style="' + inp + '">') +
        lab(c0.qty + (si ? ' (' + UL(si.unit) + ')' : ''), '<input id="mc-cq" required inputmode="decimal" value="' + esc(d.qty) + '" style="' + inp + '">') + lab(c0.target + (si ? ' (' + unitOf(si) + ')' : ''), '<input id="mc-ct" inputmode="decimal" value="' + esc(d.target) + '" style="' + inp + '">') +
        '<div style="display:flex;gap:8px;flex-wrap:wrap"><button class="di-btn-gold-solid" type="submit">' + esc(EDIT ? c0.upd : c0.save) + '</button>' + (CAMP.length ? '<button class="di-btn-sec" type="button" id="mc-ccancel">' + esc(c0.cancel) + '</button>' : '') + '</div></form>';
    } else h += '<p class="no-print" style="margin:12px 0 0"><button class="di-btn-sec" id="mc-cadd">' + esc(c0.add) + '</button></p>';
    return h + '<p class="di-movers-hint">' + esc(c0.note) + '</p></details>';
  }
  function bindCamp() {
    var $ = function (i) { return document.getElementById(i); }, c0 = ct(), det = $('mc-camp'), f = $('mc-cform');
    if (!det) return;
    det.addEventListener('toggle', function () { COPEN = det.open; });
    function keep() { CDRAFT = { s: $('mc-cs').value, from: $('mc-cfrom').value, to: $('mc-cto').value, qty: $('mc-cq').value, target: $('mc-ct').value }; }
    function find(id) { return CAMP.filter(function (x) { return x.i === id; })[0]; }
    function each(a, fn) { Array.prototype.forEach.call(det.querySelectorAll('[' + a + ']'), function (b) { b.onclick = function () { var c = find(b.getAttribute(a)); if (c) fn(c); }; }); }
    if (f) {
      $('mc-cs').onchange = function () { keep(); CDRAFT.target = ''; COPEN = true; render(); };
      f.onsubmit = function (e) {
        e.preventDefault(); keep(); COPEN = true;
        var amb = DL.ambMsg(CDRAFT.qty, lang()) || DL.ambMsg(CDRAFT.target, lang()), r = cleanC([{ i: EDIT ? EDIT.i : null, s: CDRAFT.s, from: CDRAFT.from, to: CDRAFT.to, qty: CDRAFT.qty, target: CDRAFT.target }])[0];
        if (amb || !r || (CDRAFT.target && r.target === null)) { CMSG = ''; MSG = amb || c0.bad; render(); return; }
        if (EDIT) { dropRule(EDIT); CAMP = CAMP.map(function (x) { return x.i === EDIT.i ? r : x; }); } else CAMP.push(r);
        CMSG = addRule(r) ? c0.alert : ''; MSG = ''; saveC(); EDIT = null; FORM = false; CDRAFT = null; render();
      };
    }
    if ($('mc-cadd')) $('mc-cadd').onclick = function () { FORM = true; EDIT = null; CDRAFT = null; COPEN = true; render(); };
    if ($('mc-ccancel')) $('mc-ccancel').onclick = function () { FORM = false; EDIT = null; CDRAFT = null; MSG = ''; render(); };
    each('data-cedit', function (c) { EDIT = c; FORM = true; CDRAFT = null; COPEN = true; CMSG = ''; render(); });
    each('data-cdel', function (c) { if (!window.confirm(c0.delQ)) return; dropRule(c); CAMP = CAMP.filter(function (x) { return x.i !== c.i; }); CMSG = ''; saveC(); render(); });
    each('data-csale', function (c) { DRAFT.s = c.s; DRAFT.k = 'sell'; COPEN = true; render(); var d = document.getElementById('mc-d'); if (d) { d.scrollIntoView({ block: 'center' }); d.focus(); } });
  }
  function render() {
    var w = t(), root = document.getElementById('mc-body'); if (!root) return;
    document.getElementById('mc-h1').textContent = w.h1; document.getElementById('mc-sub').textContent = w.sub; document.title = w.h1 + ' | Dehesa Index';
    if (FAILED) { root.innerHTML = '<p>' + esc(w.fail) + '</p>'; return; }
    if (!IDX) { root.innerHTML = '<p class="di-movers-hint">' + esc(w.load) + '</p>'; return; }
    var sorted = IDX.series.slice().sort(function (a, b) { return label(a).localeCompare(label(b), lang()); }), sid = DRAFT.s || (sinfo('eu/trigo') ? 'eu/trigo' : sorted[0].id), si = sinfo(sid);
    var opts = sorted.map(function (x) { return '<option value="' + esc(x.id) + '"' + (x.id === sid ? ' selected' : '') + '>' + esc(label(x)) + '</option>'; }).join('');
    var inp = 'padding:7px;width:100%', lab = function (k, c) { return '<label style="display:grid;gap:4px;font-size:12.5px">' + esc(k) + c + '</label>'; };
    var h = '';
    if (MEMONLY) h += '<p class="di-movers-hint" style="color:#8f5f12">' + esc(w.mem) + '</p>';
    if (MSG) h += '<p class="di-movers-hint" id="mc-msg">' + esc(MSG) + '</p>';
    need();
    h += campHtml();
    h += '<form id="mc-form" class="di-card no-print" style="padding:14px;display:grid;gap:12px;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));align-items:end"><h2 style="grid-column:1/-1;margin:0;font-size:16px">' + esc(w.add) + '</h2>' +
      lab(w.d, '<input id="mc-d" required placeholder="2026-10-19" value="' + esc(DRAFT.d) + '" style="' + inp + '">') + lab(w.s, '<select id="mc-s" style="' + inp + '">' + opts + '</select>') +
      lab(w.k, '<select id="mc-k" style="' + inp + '"><option value="buy"' + (DRAFT.k === 'buy' ? ' selected' : '') + '>' + esc(w.buy) + '</option><option value="sell"' + (DRAFT.k === 'sell' ? ' selected' : '') + '>' + esc(w.sell) + '</option></select>') +
      lab(w.q + (si ? ' (' + UL(si.unit) + ')' : ''), '<input id="mc-q" required inputmode="decimal" value="' + esc(DRAFT.q) + '" style="' + inp + '">') + lab(w.p + (si ? ' (' + unitOf(si) + ')' : ''), '<input id="mc-p" required inputmode="decimal" value="' + esc(DRAFT.p) + '" style="' + inp + '">') +
      lab(w.n, '<input id="mc-n" maxlength="80" value="' + esc(DRAFT.n) + '" style="' + inp + '">') + '<div><button class="di-btn-gold-solid" type="submit">' + esc(w.addB) + '</button></div></form>';
    if (!ITEMS.length) h += '<p class="di-emp-p" style="margin-top:16px">' + esc(w.empty) + '</p><p class="no-print"><button class="di-btn-sec" id="mc-ex">' + esc(w.ex) + '</button> <label class="di-btn-sec" style="cursor:pointer">' + esc(w.imp) + '<input type="file" id="mc-f" accept=".json,.csv,.txt" style="display:none"></label></p>';
    else {
      need();
      if (!ready()) h += '<p class="di-movers-hint">' + esc(w.load) + '</p>';
      var G = groups(), used = 0, failN = 0;
      if (ready()) { ITEMS.forEach(function (x) { if (calc(x)) used++; else if (SER[x.s] && SER[x.s].failed) failN++; }); }
      if (ready() && used < ITEMS.length) h += '<p class="di-movers-hint" id="mc-cov" style="color:#8f5f12">' + esc(w.cov.replace('{a}', used).replace('{b}', ITEMS.length).replace('{c}', ITEMS.length - used)) + (failN ? ' <button class="di-btn-sec no-print" id="mc-retry">' + esc(w.retry) + '</button>' : '') + '</p>';
      if (REJ.length) h += '<p class="di-movers-hint" id="mc-rej" style="color:#8f5f12">' + esc(w.rej.replace('{n}', REJ.length)) + '</p>';
      if (G.length) h += '<h2 style="margin:22px 0 6px;font-size:18px">' + esc(w.sumT) + '</h2><div class="di-card" style="padding:4px 14px;overflow-x:auto"><table data-no-rows style="border-collapse:collapse;width:100%;font-size:13px"><thead><tr>' + w.sc.map(th).join('') + '</tr></thead><tbody>' +
        G.map(function (g) { var s = SER[g.s], inf = sinfo(g.s), paid = g.P / g.q, mk = g.M / g.q, d = paid - mk, tot = g.P - g.M;
          return '<tr>' + td('<b>' + esc(label(inf)) + '</b>') + td(esc(g.k === 'buy' ? w.buy : w.sell)) + td(nf(g.q) + ' ' + esc(UL(inf.unit))) + td(nf(paid) + ' ' + esc(unitOf(inf))) + td(nf(mk) + ' ' + esc(unitOf(inf))) +
            td('<span style="' + colr(g.k, d) + '">' + sgn(d) + ' (' + esc(verdict(w, g.k, d)) + ')</span>') + td('<b style="' + colr(g.k, tot) + '">' + sgn(tot, 0) + ' ' + esc(inf.currency) + '</b>') + '</tr>'; }).join('') + '</tbody></table></div>';
      h += '<h2 style="margin:22px 0 6px;font-size:18px">' + esc(w.lnT) + '</h2><div class="di-card" style="padding:4px 14px;overflow-x:auto"><table data-no-rows style="border-collapse:collapse;width:100%;font-size:13px"><thead><tr>' + w.lc.map(th).join('') + '</tr></thead><tbody>' +
        ITEMS.slice().sort(function (a, b) { return a.d < b.d ? 1 : a.d > b.d ? -1 : 0; }).map(function (x) { var inf = sinfo(x.s), c = ready() ? calc(x) : null, u = unitOf(inf);
          return '<tr>' + td(esc(x.d)) + td(esc(x.k === 'buy' ? w.buy : w.sell)) + td(esc(label(inf))) + td(nf(x.q) + ' ' + esc(UL(inf.unit))) + td(nf(x.p) + ' ' + esc(u)) +
            td(c ? nf(c.mkt) + ' ' + esc(u) + ' <span style="color:var(--text-muted);font-size:11px">(' + esc(c.md) + ')</span>' : '<span style="color:var(--text-muted)">' + esc(ready() ? (SER[x.s] && SER[x.s].failed ? w.nof : w.nomk) : '…') + '</span>') +
            td(c ? '<span style="' + colr(x.k, c.diff) + '">' + sgn(c.diff) + ' (' + esc(verdict(w, x.k, c.diff)) + ')</span>' : '') + td(esc(x.n)) + td('<button class="di-btn-sec no-print" data-del="' + esc(x.i) + '">' + esc(w.del) + '</button>') + '</tr>'; }).join('') + '</tbody></table></div>';
      h += '<p class="no-print" style="display:flex;flex-wrap:wrap;gap:8px;margin-top:12px"><button class="di-btn-sec" id="mc-exp">' + esc(w.exp) + '</button><button class="di-btn-sec" id="mc-csv">' + esc(w.csv) + '</button><label class="di-btn-sec" style="cursor:pointer">' + esc(w.imp) + '<input type="file" id="mc-f" accept=".json,.csv,.txt" style="display:none"></label><button class="di-btn-sec" id="mc-print">' + esc(w.print) + '</button><button class="di-btn-sec" id="mc-clr">' + esc(w.clr) + '</button></p>';
    }
    h += '<h2 style="margin:26px 0 6px;font-size:16px">' + esc(w.bT) + '</h2><ul class="di-emp-p" style="padding-left:18px">' + w.b.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' +
      '<p class="di-movers-hint">' + esc(w.fin) + '</p><p class="no-print"><a class="di-btn-sec" href="comparador-facturas.html">' + esc(w.cmpL) + '</a> <a class="di-btn-sec" href="informe-negociacion.html">' + esc(w.repL) + '</a></p>';
    root.innerHTML = h; bind(w); bindCamp();
  }
  function download(name, text, type) { try { var b = new Blob([text], { type: type }), a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name; document.body.appendChild(a); a.click(); document.body.removeChild(a); setTimeout(function () { URL.revokeObjectURL(a.href); }, 500); } catch (e) { } }
  function csvOut() {
    var rows = [['date', 'series', 'quantity', 'your_price', 'type', 'note', 'market_price', 'market_date', 'difference']];   /* mismo orden de columnas que acepta el importador */
    ITEMS.forEach(function (x) { var c = calc(x); rows.push([x.d, x.s, x.q, x.p, x.k, '"' + (/^[=+\-@]/.test(x.n) ? "'" : '') + x.n.replace(/"/g, '""') + '"', c ? c.mkt : '', c ? c.md : '', c ? Math.round(c.diff * 100) / 100 : '']);   /* una nota que empieza por = + - @ no se evalua como formula en Excel */ });
    return rows.map(function (r) { return r.join(';'); }).join('\n');
  }
  function fromText(text) {
    var o = null; try { o = JSON.parse(text); } catch (e) { }
    if (o && (o.items || o.length)) return clean(o.items || o);
    var arr = []; text.split(/\r?\n/).forEach(function (ln, i) { ln = ln.trim(); if (!ln) return; var p = ln.indexOf('\t') > -1 ? ln.split('\t') : ln.split(';'); if (p.length < 4) return; if (i === 0 && !DL.parseDate(p[0])) return;
      var k = /^(sell|venta|vente|vendita|v)$/i.test((p[4] || '').trim()) ? 'sell' : 'buy'; arr.push({ d: p[0], s: p[1].trim(), q: p[2], p: p[3], k: k, n: String(p[5] || '').replace(/^"(.*)"$/, '$1').replace(/""/g, '"') }); });
    var r = clean(arr); r.bad += 0; return r;
  }
  function bind(w) {
    var $ = function (i) { return document.getElementById(i); }, form = $('mc-form');
    function keep() { DRAFT = { d: $('mc-d').value, s: $('mc-s').value, k: $('mc-k').value, q: $('mc-q').value, p: $('mc-p').value, n: $('mc-n').value }; }
    $('mc-s').onchange = function () { keep(); render(); };
    form.onsubmit = function (e) { e.preventDefault(); keep(); var r = clean([DRAFT]); if (!r.ok.length) { MSG = DL.ambMsg(DRAFT.q, lang()) || DL.ambMsg(DRAFT.p, lang()) || w.bad; render(); return; } ITEMS = ITEMS.concat(r.ok); save(); DRAFT.d = ''; DRAFT.q = ''; DRAFT.p = ''; DRAFT.n = ''; MSG = ''; render(); };
    Array.prototype.forEach.call(document.querySelectorAll('[data-del]'), function (b) { b.onclick = function () { var id = b.getAttribute('data-del'); ITEMS = ITEMS.filter(function (x) { return x.i !== id; }); save(); MSG = ''; render(); }; });
    if ($('mc-exp')) $('mc-exp').onclick = function () { download('mis-compras-dehesa-index.json', JSON.stringify({ version: 1, items: ITEMS, rejected: REJ, campaigns: CAMP }, null, 1), 'application/json'); };
    if ($('mc-csv')) $('mc-csv').onclick = function () { download('mis-compras-dehesa-index.csv', csvOut(), 'text/csv'); };
    if ($('mc-retry')) $('mc-retry').onclick = function () { Object.keys(SER).forEach(function (id) { if (SER[id] && SER[id].failed) delete SER[id]; }); this.disabled = true; this.textContent = w.retrying; need(); };
    if ($('mc-print')) $('mc-print').onclick = function () { window.print(); };
    if ($('mc-clr')) $('mc-clr').onclick = function () { if (window.confirm(w.clrQ)) { ITEMS = []; REJ = []; save(); MSG = ''; render(); } };
    if ($('mc-ex')) $('mc-ex').onclick = function () {
      var id = sinfo('eu/trigo') ? 'eu/trigo' : IDX.series[0].id; fetch(S.sitePath('data/api/v1/series/' + id + '.json')).then(function (r) { return r.json(); }).then(function (d) { SER[id] = d; var pts = d.points.slice(-60).filter(function (p, k) { return k % 12 === 0; }).slice(-3), arr = [];
        pts.forEach(function (p, k) { var dt = /^\d{4}-\d{2}-\d{2}$/.test(p[0]) ? p[0] : p[0].slice(0, 7) + '-15'; if (/Q/.test(dt)) return; arr.push({ d: dt, s: id, q: 100 * (k + 1), p: Math.round(p[1] * (k % 2 ? 0.97 : 1.04) * 100) / 100, k: k % 2 ? 'sell' : 'buy', n: w.exN }); });
        ITEMS = ITEMS.concat(clean(arr).ok); save(); render(); }).catch(function () { });
    };
    if ($('mc-f')) $('mc-f').onchange = function (e) { var f = e.target.files && e.target.files[0]; if (!f || !window.FileReader) return; var fr = new FileReader(); fr.onload = function () { var text = String(fr.result), r = fromText(text), key = function (x) { return [x.d, x.s, x.q, x.p, x.k, x.n].join('|'); }, have = {}; ITEMS.forEach(function (x) { have[key(x)] = 1; }); r.ok = r.ok.filter(function (x) { if (have[key(x)]) { r.bad++; return false; } have[key(x)] = 1; return true; });   /* sin duplicados: reimportar la misma copia no multiplica las operaciones */
      try { var extra = cleanC(JSON.parse(text).campaigns); extra.forEach(function (c) { if (!CAMP.some(function (x) { return x.i === c.i; })) CAMP.push(c); }); saveC(); } catch (x) { }
      ITEMS = ITEMS.concat(r.ok); save(); MSG = w.imported.replace('{n}', r.ok.length).replace('{b}', r.bad) + (r.amb ? ' ' + DL.ambMsg(r.amb, lang()) : ''); render(); }; fr.readAsText(f); };
  }
  S.init('data');
  S.onLangChange = render;
  window.DehesaMisCompras = { _state: function () { return { items: ITEMS.slice() }; } };
  render();
  fetch(S.sitePath('data/api/v1/index.json'), { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : Promise.reject(); }).then(function (d) { IDX = d; load(); loadC(); render(); }).catch(function () { FAILED = true; render(); });
})();
