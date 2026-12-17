/* Dehesa Index — Lácteos: precios de referencia, leche equivalente y valor de los componentes. ES5.
   Datos: data/api/v1/latest.json (último dato por serie), data/api/v1/series/<region>/<producto>.json (historial) y data/views/compare/leche.json (leche cruda por país).
   Todo el cálculo se hace en el navegador con fórmulas visibles y supuestos editables. No hay precios de queso europeo en las fuentes: solo cheddar de bloque de EE. UU.
   Las funciones puras (milkForButter, milkForSmp, milkForCheese, componentValue, kgPerLb) se exportan para las pruebas. */
(function () {
  'use strict';
  var DENS = 1.03, LB = 0.45359237;
  function num(v, d) { v = +v; return isFinite(v) ? v : d; }
  function milkForButter(kg, o) { o = o || {}; var bf = num(o.butterFat, 0.82), mf = num(o.milkFat, 0.037), r = num(o.recovery, 0.99); if (!(mf > 0) || !(r > 0)) return null; return kg * bf / (mf * r); }
  function milkForSmp(kg, o) { o = o || {}; var ss = num(o.smpSolids, 0.95), sn = num(o.snf, 0.087), r = num(o.recovery, 0.99); if (!(sn > 0) || !(r > 0)) return null; return kg * ss / (sn * r); }
  function milkForCheese(kg, yieldKgMilkPerKg) { yieldKgMilkPerKg = +yieldKgMilkPerKg; return yieldKgMilkPerKg > 0 ? kg * yieldKgMilkPerKg : null; }
  function litres(kgMilk) { return kgMilk == null ? null : kgMilk / DENS; }
  /* Valor bruto de los componentes de 100 kg de leche vendidos como mantequilla y leche desnatada en polvo.
     Precios en EUR/100 kg; coste de transformación en EUR/100 kg de leche; devuelve también la diferencia con el precio de la leche cruda. */
  function componentValue(o) {
    var fat = num(o.milkFat, 0.037), snf = num(o.snf, 0.087), r = num(o.recovery, 0.99), bf = num(o.butterFat, 0.82), ss = num(o.smpSolids, 0.95), cost = num(o.cost, 0);
    var butterKg = 100 * fat * r / bf, smpKg = 100 * snf * r / ss;
    var bv = butterKg * o.butter / 100, sv = smpKg * o.smp / 100, gross = bv + sv, net = gross - cost;
    return { butterKg: butterKg, smpKg: smpKg, butterValue: bv, smpValue: sv, gross: gross, net: net, milk: o.milk, diff: o.milk == null ? null : net - o.milk };
  }
  function kgPerLb(v) { return v / LB; }
  var API = { milkForButter: milkForButter, milkForSmp: milkForSmp, milkForCheese: milkForCheese, litres: litres, componentValue: componentValue, kgPerLb: kgPerLb, DENS: DENS };
  if (typeof module !== 'undefined' && module.exports) { module.exports = API; return; }

  var T = {
    es: { title: 'Lácteos: precios de referencia y calculadora de leche equivalente', sub: 'Mantequilla, leche desnatada en polvo, suero y queso cheddar con su fuente, y dos calculadoras con los supuestos a la vista.',
      pT: 'Precios de referencia', pNote: 'Último dato publicado por cada fuente. Las cifras europeas son el agregado de la UE de la Comisión Europea; las de EE. UU., las ventas semanales del USDA. Las monedas no se convierten.',
      cols: ['Producto', 'Mercado', 'Precio', 'Unidad', 'Cambio', 'Fecha'], perKg: 'por kg', chT: 'Evolución en la UE (últimos 3 años)', chBut: 'Mantequilla', chSmp: 'Leche desnatada en polvo', chY: 'EUR/100 kg',
      noCheese: 'No hay serie de precios de queso europeo en nuestras fuentes (la Comisión no publica el precio semanal por tipo de queso en el portal que usamos). Por eso solo aparece el cheddar de bloque de EE. UU. No inventamos un precio del queso europeo.',
      names: { 'eu/mantequilla': 'Mantequilla', 'eu/leche_polvo': 'Leche desnatada en polvo', 'eu/leche': 'Leche cruda (España)', 'us/cheddar': 'Queso cheddar de bloque (40 lb)', 'us/mantequilla': 'Mantequilla', 'us/leche_polvo': 'Leche desnatada en polvo', 'us/suero': 'Suero en polvo', 'us/leche': 'Leche cruda' },
      mk: { eu: 'UE', us: 'EE. UU.' }, wk: 'semanal', mo: 'mensual',
      cT: 'Calculadora de leche equivalente', cS: 'Cuánta leche cruda hace falta para fabricar una cantidad de producto.', prod: 'Producto', qty: 'Cantidad (kg)', butter: 'Mantequilla', smp: 'Leche desnatada en polvo', cheese: 'Queso (rendimiento propio)',
      yld: 'Rendimiento: kg de leche por kg de queso', yldHint: 'Depende del tipo de queso y de la leche. Escribe el de tu fábrica; no ponemos uno por defecto.', asm: 'Supuestos (puedes cambiarlos)', fat: 'Grasa de la leche (%)', snf: 'Extracto seco magro de la leche (%)', rec: 'Aprovechamiento (%)', bfat: 'Grasa de la mantequilla (%)', ssol: 'Sólidos de la leche en polvo (%)',
      resKg: 'Leche cruda necesaria', resL: 'Litros (densidad 1,03 kg/l)', resNeed: 'Escribe el rendimiento para calcular el queso.', fm: 'Fórmula',
      fB: 'kg de leche = kg de mantequilla × grasa de la mantequilla ÷ (grasa de la leche × aprovechamiento)', fS: 'kg de leche = kg de polvo × sólidos del polvo ÷ (extracto seco magro de la leche × aprovechamiento)', fC: 'kg de leche = kg de queso × rendimiento',
      vT: 'Valor de los componentes de la leche', vS: 'Cuánto valdrían 100 kg de leche si se vendieran como mantequilla y leche desnatada en polvo, frente al precio de la leche cruda.', ctry: 'País (leche cruda)', cost: 'Coste de transformación (EUR por 100 kg de leche)', costHint: 'Por defecto 0: el resultado es un valor bruto. Pon tu coste para ver un margen aproximado.',
      rb: 'Mantequilla UE', rs: 'Leche desnatada en polvo UE', rm: 'Leche cruda', bK: 'kg de mantequilla por 100 kg de leche', sK: 'kg de polvo por 100 kg de leche', gv: 'Valor bruto de los componentes', nv: 'Valor tras el coste', df: 'Diferencia con la leche cruda', unitE: 'EUR/100 kg de leche',
      vNote: 'Es un cálculo ilustrativo, no un precio ni una previsión: ignora el suero, la nata, los plazos de venta y los precios reales de cada contrato. Las fechas de cada dato son distintas (la leche es mensual; la mantequilla y el polvo, semanales).',
      fatSrc: 'Grasa y proteína de la leche', fatManual: 'Valores manuales', fatNote: 'Leche de vaca entregada a la industria en {c} ({y}): {f} % de grasa y {p} % de proteína (Eurostat, apro_mk_fatprot). Al elegir un país se cambia la grasa del supuesto; la proteína es solo de referencia (el extracto seco magro incluye además lactosa y minerales). Puedes seguir editándolos.', src: 'Fuente', loading: 'Cargando…', err: 'No se han podido cargar los datos. Inténtalo de nuevo más tarde.', date: 'fecha' },
    en: { title: 'Dairy: reference prices and milk-equivalent calculator', sub: 'Butter, skim milk powder, whey and cheddar cheese with their source, and two calculators with the assumptions in plain view.',
      pT: 'Reference prices', pNote: 'Latest data point published by each source. European figures are the EU aggregate from the European Commission; US figures are weekly USDA sales. Currencies are not converted.',
      cols: ['Product', 'Market', 'Price', 'Unit', 'Change', 'Date'], perKg: 'per kg', chT: 'EU trend (last 3 years)', chBut: 'Butter', chSmp: 'Skim milk powder', chY: 'EUR/100 kg',
      noCheese: 'Our sources have no European cheese price series (the portal we use does not publish weekly prices by cheese type). That is why only US block cheddar appears. We do not make up a European cheese price.',
      names: { 'eu/mantequilla': 'Butter', 'eu/leche_polvo': 'Skim milk powder', 'eu/leche': 'Raw milk (Spain)', 'us/cheddar': 'Block cheddar cheese (40 lb)', 'us/mantequilla': 'Butter', 'us/leche_polvo': 'Skim milk powder', 'us/suero': 'Dry whey', 'us/leche': 'Raw milk' },
      mk: { eu: 'EU', us: 'US' }, wk: 'weekly', mo: 'monthly',
      cT: 'Milk-equivalent calculator', cS: 'How much raw milk is needed to make a given quantity of product.', prod: 'Product', qty: 'Quantity (kg)', butter: 'Butter', smp: 'Skim milk powder', cheese: 'Cheese (your own yield)',
      yld: 'Yield: kg of milk per kg of cheese', yldHint: 'It depends on the cheese type and the milk. Enter your plant’s figure; we set no default.', asm: 'Assumptions (you can change them)', fat: 'Milk fat (%)', snf: 'Milk solids-not-fat (%)', rec: 'Recovery (%)', bfat: 'Butter fat (%)', ssol: 'Powder solids (%)',
      resKg: 'Raw milk needed', resL: 'Litres (density 1.03 kg/l)', resNeed: 'Enter the yield to calculate cheese.', fm: 'Formula',
      fB: 'kg of milk = kg of butter × butter fat ÷ (milk fat × recovery)', fS: 'kg of milk = kg of powder × powder solids ÷ (milk solids-not-fat × recovery)', fC: 'kg of milk = kg of cheese × yield',
      vT: 'Value of milk components', vS: 'What 100 kg of milk would be worth if sold as butter and skim milk powder, against the raw milk price.', ctry: 'Country (raw milk)', cost: 'Processing cost (EUR per 100 kg of milk)', costHint: 'Default 0: the result is a gross value. Enter your cost to see an approximate margin.',
      rb: 'EU butter', rs: 'EU skim milk powder', rm: 'Raw milk', bK: 'kg of butter per 100 kg of milk', sK: 'kg of powder per 100 kg of milk', gv: 'Gross value of components', nv: 'Value after cost', df: 'Difference with raw milk', unitE: 'EUR/100 kg of milk',
      vNote: 'This is an illustration, not a price or a forecast: it ignores whey, cream, sale timing and the real price of each contract. The data points have different dates (milk is monthly; butter and powder are weekly).',
      fatSrc: 'Milk fat and protein', fatManual: 'Manual values', fatNote: 'Cows’ milk delivered to dairies in {c} ({y}): {f} % fat and {p} % protein (Eurostat, apro_mk_fatprot). Choosing a country changes the fat assumption; protein is shown for reference only (solids-not-fat also include lactose and minerals). You can still edit them.', src: 'Source', loading: 'Loading…', err: 'The data could not be loaded. Try again later.', date: 'date' },
    fr: { title: 'Produits laitiers : prix de référence et calculateur d’équivalent lait', sub: 'Beurre, poudre de lait écrémé, lactosérum et cheddar avec leur source, et deux calculateurs aux hypothèses visibles.',
      pT: 'Prix de référence', pNote: 'Dernière donnée publiée par chaque source. Les chiffres européens sont l’agrégat UE de la Commission européenne ; ceux des États-Unis, les ventes hebdomadaires de l’USDA. Les devises ne sont pas converties.',
      cols: ['Produit', 'Marché', 'Prix', 'Unité', 'Variation', 'Date'], perKg: 'par kg', chT: 'Évolution dans l’UE (3 dernières années)', chBut: 'Beurre', chSmp: 'Poudre de lait écrémé', chY: 'EUR/100 kg',
      noCheese: 'Nos sources n’ont pas de série de prix du fromage européen (le portail que nous utilisons ne publie pas de prix hebdomadaire par type de fromage). C’est pourquoi seul le cheddar américain apparaît. Nous n’inventons pas de prix du fromage européen.',
      names: { 'eu/mantequilla': 'Beurre', 'eu/leche_polvo': 'Poudre de lait écrémé', 'eu/leche': 'Lait cru (Espagne)', 'us/cheddar': 'Cheddar en bloc (40 lb)', 'us/mantequilla': 'Beurre', 'us/leche_polvo': 'Poudre de lait écrémé', 'us/suero': 'Lactosérum en poudre', 'us/leche': 'Lait cru' },
      mk: { eu: 'UE', us: 'États-Unis' }, wk: 'hebdomadaire', mo: 'mensuel',
      cT: 'Calculateur d’équivalent lait', cS: 'Quelle quantité de lait cru faut-il pour fabriquer une quantité de produit.', prod: 'Produit', qty: 'Quantité (kg)', butter: 'Beurre', smp: 'Poudre de lait écrémé', cheese: 'Fromage (votre rendement)',
      yld: 'Rendement : kg de lait par kg de fromage', yldHint: 'Il dépend du type de fromage et du lait. Saisissez celui de votre site ; nous n’en fixons pas par défaut.', asm: 'Hypothèses (modifiables)', fat: 'Matière grasse du lait (%)', snf: 'Extrait sec dégraissé du lait (%)', rec: 'Rendement d’extraction (%)', bfat: 'Matière grasse du beurre (%)', ssol: 'Matière sèche de la poudre (%)',
      resKg: 'Lait cru nécessaire', resL: 'Litres (densité 1,03 kg/l)', resNeed: 'Saisissez le rendement pour calculer le fromage.', fm: 'Formule',
      fB: 'kg de lait = kg de beurre × matière grasse du beurre ÷ (matière grasse du lait × rendement d’extraction)', fS: 'kg de lait = kg de poudre × matière sèche de la poudre ÷ (extrait sec dégraissé du lait × rendement d’extraction)', fC: 'kg de lait = kg de fromage × rendement',
      vT: 'Valeur des composants du lait', vS: 'Ce que vaudraient 100 kg de lait vendus sous forme de beurre et de poudre de lait écrémé, face au prix du lait cru.', ctry: 'Pays (lait cru)', cost: 'Coût de transformation (EUR pour 100 kg de lait)', costHint: 'Par défaut 0 : le résultat est une valeur brute. Saisissez votre coût pour voir une marge approximative.',
      rb: 'Beurre UE', rs: 'Poudre de lait écrémé UE', rm: 'Lait cru', bK: 'kg de beurre pour 100 kg de lait', sK: 'kg de poudre pour 100 kg de lait', gv: 'Valeur brute des composants', nv: 'Valeur après coût', df: 'Écart avec le lait cru', unitE: 'EUR/100 kg de lait',
      vNote: 'C’est une illustration, pas un prix ni une prévision : elle ignore le lactosérum, la crème, le calendrier des ventes et le prix réel de chaque contrat. Les dates des données diffèrent (lait mensuel ; beurre et poudre hebdomadaires).',
      fatSrc: 'Matière grasse et protéines du lait', fatManual: 'Valeurs manuelles', fatNote: 'Lait de vache livré à l’industrie en {c} ({y}) : {f} % de matière grasse et {p} % de protéines (Eurostat, apro_mk_fatprot). Choisir un pays modifie l’hypothèse de matière grasse ; les protéines sont données à titre indicatif (l’extrait sec dégraissé comprend aussi le lactose et les minéraux). Vous pouvez toujours les modifier.', src: 'Source', loading: 'Chargement…', err: 'Impossible de charger les données. Réessayez plus tard.', date: 'date' },
    it: { title: 'Lattiero-caseari: prezzi di riferimento e calcolatore di latte equivalente', sub: 'Burro, latte scremato in polvere, siero e cheddar con la loro fonte, e due calcolatori con le ipotesi in vista.',
      pT: 'Prezzi di riferimento', pNote: 'Ultimo dato pubblicato da ciascuna fonte. Le cifre europee sono l’aggregato UE della Commissione europea; quelle degli USA, le vendite settimanali dell’USDA. Le valute non vengono convertite.',
      cols: ['Prodotto', 'Mercato', 'Prezzo', 'Unità', 'Variazione', 'Data'], perKg: 'al kg', chT: 'Andamento nell’UE (ultimi 3 anni)', chBut: 'Burro', chSmp: 'Latte scremato in polvere', chY: 'EUR/100 kg',
      noCheese: 'Le nostre fonti non hanno una serie di prezzi del formaggio europeo (il portale che usiamo non pubblica prezzi settimanali per tipo di formaggio). Per questo compare solo il cheddar statunitense. Non inventiamo un prezzo del formaggio europeo.',
      names: { 'eu/mantequilla': 'Burro', 'eu/leche_polvo': 'Latte scremato in polvere', 'eu/leche': 'Latte crudo (Spagna)', 'us/cheddar': 'Cheddar in blocco (40 lb)', 'us/mantequilla': 'Burro', 'us/leche_polvo': 'Latte scremato in polvere', 'us/suero': 'Siero in polvere', 'us/leche': 'Latte crudo' },
      mk: { eu: 'UE', us: 'USA' }, wk: 'settimanale', mo: 'mensile',
      cT: 'Calcolatore di latte equivalente', cS: 'Quanto latte crudo serve per produrre una quantità di prodotto.', prod: 'Prodotto', qty: 'Quantità (kg)', butter: 'Burro', smp: 'Latte scremato in polvere', cheese: 'Formaggio (tua resa)',
      yld: 'Resa: kg di latte per kg di formaggio', yldHint: 'Dipende dal tipo di formaggio e dal latte. Inserisci quella del tuo caseificio; non ne impostiamo una predefinita.', asm: 'Ipotesi (modificabili)', fat: 'Grasso del latte (%)', snf: 'Residuo secco magro del latte (%)', rec: 'Recupero (%)', bfat: 'Grasso del burro (%)', ssol: 'Solidi della polvere (%)',
      resKg: 'Latte crudo necessario', resL: 'Litri (densità 1,03 kg/l)', resNeed: 'Inserisci la resa per calcolare il formaggio.', fm: 'Formula',
      fB: 'kg di latte = kg di burro × grasso del burro ÷ (grasso del latte × recupero)', fS: 'kg di latte = kg di polvere × solidi della polvere ÷ (residuo secco magro del latte × recupero)', fC: 'kg di latte = kg di formaggio × resa',
      vT: 'Valore dei componenti del latte', vS: 'Quanto varrebbero 100 kg di latte venduti come burro e latte scremato in polvere, rispetto al prezzo del latte crudo.', ctry: 'Paese (latte crudo)', cost: 'Costo di trasformazione (EUR per 100 kg di latte)', costHint: 'Predefinito 0: il risultato è un valore lordo. Inserisci il tuo costo per vedere un margine approssimativo.',
      rb: 'Burro UE', rs: 'Latte scremato in polvere UE', rm: 'Latte crudo', bK: 'kg di burro per 100 kg di latte', sK: 'kg di polvere per 100 kg di latte', gv: 'Valore lordo dei componenti', nv: 'Valore dopo il costo', df: 'Differenza con il latte crudo', unitE: 'EUR/100 kg di latte',
      vNote: 'È un’illustrazione, non un prezzo né una previsione: ignora siero, panna, tempi di vendita e prezzo reale di ogni contratto. Le date dei dati sono diverse (latte mensile; burro e polvere settimanali).',
      fatSrc: 'Grasso e proteine del latte', fatManual: 'Valori manuali', fatNote: 'Latte vaccino consegnato all’industria in {c} ({y}): {f} % di grasso e {p} % di proteine (Eurostat, apro_mk_fatprot). Scegliendo un paese cambia l’ipotesi di grasso; le proteine sono solo indicative (il residuo secco magro comprende anche lattosio e minerali). Puoi comunque modificarle.', src: 'Fonte', loading: 'Caricamento…', err: 'Impossibile caricare i dati. Riprova più tardi.', date: 'data' }
  };
  var IDS = ['eu/mantequilla', 'eu/leche_polvo', 'eu/leche', 'us/cheddar', 'us/mantequilla', 'us/leche_polvo', 'us/suero', 'us/leche'];
  var ST = { prod: 'butter', qty: 1000, yld: '', fat: 3.7, snf: 8.7, rec: 99, bfat: 82, ssol: 95, cc: 'ES', cost: 0, fcc: '' }, LAT = null, SER = {}, MILK = null, MCOMP = null;
  function lang() { return window.DehesaShared && window.DehesaShared.getLang ? window.DehesaShared.getLang() : 'es'; }
  function tt() { return T[lang()] || T.es; }
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function nf(v, d) { if (typeof v !== 'number' || !isFinite(v)) return '–'; var dd = d != null ? d : (Math.abs(v) >= 1000 ? 0 : 2); try { return v.toLocaleString(lang(), { minimumFractionDigits: dd, maximumFractionDigits: dd }); } catch (e) { return v.toFixed(dd); } }
  function pc(v) { return typeof v === 'number' ? (v > 0 ? '+' : '') + nf(v, 2) + ' %' : '–'; }
  function cur(c) { return c === 'EUR' ? 'EUR' : c; }
  function fx(r) { return r.value * 1; }
  function byId(id) { for (var i = 0; i < LAT.length; i++) if (LAT[i].id === id) return LAT[i]; return null; }
  function priceTable(t) {
    var h = '<div style="overflow:auto"><table class="di-table" style="font-size:13px;border-collapse:collapse;width:100%"><thead><tr>', i, r, id, perKg;
    for (i = 0; i < t.cols.length; i++) h += '<th style="text-align:' + (i === 2 || i === 4 ? 'right' : 'left') + ';padding:4px 10px 4px 0">' + esc(t.cols[i]) + '</th>';
    h += '</tr></thead><tbody>';
    for (i = 0; i < IDS.length; i++) {
      id = IDS[i]; r = byId(id); if (!r) continue;
      perKg = r.unit === '100kg' ? nf(r.value / 100, 2) + ' ' + cur(r.currency) + '/kg' : r.unit === 'lb' ? nf(r.value / LB, 2) + ' ' + cur(r.currency) + '/kg' : '';
      h += '<tr><td style="padding:4px 10px 4px 0">' + esc(t.names[id]) + '</td><td style="padding:4px 10px 4px 0">' + esc(t.mk[id.split('/')[0]]) + '</td><td style="text-align:right;padding:4px 10px 4px 0"><strong>' + nf(r.value, r.value < 10 ? 3 : 2) + '</strong></td><td style="padding:4px 10px 4px 0">' + esc(cur(r.currency) + '/' + r.unit.replace('100kg', '100 kg') + (perKg ? ' (' + perKg + ')' : '')) + '</td><td style="text-align:right;padding:4px 10px 4px 0">' + esc(pc(r.changePct)) + '</td><td style="padding:4px 0">' + esc(r.date) + ' · ' + esc(r.frequency === 'weekly' ? t.wk : t.mo) + '</td></tr>';
    }
    return h + '</tbody></table></div>';
  }
  function srcLine(t) {
    var seen = {}, h = '', i, r;
    for (i = 0; i < IDS.length; i++) { r = byId(IDS[i]); if (r && !seen[r.sourceName]) { seen[r.sourceName] = 1; h += '<li>' + esc(r.sourceName) + (r.attribution ? ' — ' + esc(r.attribution) : '') + '</li>'; } }
    return '<p class="di-movers-hint" style="margin:8px 0 2px"><strong>' + esc(t.src) + ':</strong></p><ul class="di-movers-hint" style="margin:0 0 0 18px;padding:0">' + h + '</ul>';
  }
  function chart(t) {
    var b = SER['eu/mantequilla'], s = SER['eu/leche_polvo'];
    if (!b || !s || !window.DehesaChart) return '';
    function pts(d) { return d.points.slice(-156).map(function (q) { var p = q[0].split('-'); return { x: Date.UTC(+p[0], +p[1] - 1, +p[2]), y: q[1], l: q[0] }; }); }
    return '<h3 style="font-size:15px;margin:14px 0 6px">' + esc(t.chT) + '</h3>' + DehesaChart.render({ series: [{ name: t.chBut, color: '#c0662d', pts: pts(b) }, { name: t.chSmp, color: '#3b6fa8', pts: pts(s) }], xMode: 'time', yTitle: t.chY, legend: true, aria: t.chT });
  }
  function inp(id, label, val, step, hint) {
    return '<label style="display:flex;flex-direction:column;font-size:12.5px;gap:3px;min-width:150px">' + esc(label) + '<input id="' + id + '" type="number" inputmode="decimal" step="' + step + '" value="' + esc(val) + '" style="padding:6px 8px;border:1px solid var(--border,#d6d0c0);border-radius:6px;font:inherit;background:var(--surface,#fff);color:inherit">' + (hint ? '<span class="di-movers-hint" style="margin:0">' + esc(hint) + '</span>' : '') + '</label>';
  }
  function calc(t) {
    var o = { milkFat: ST.fat / 100, snf: ST.snf / 100, recovery: ST.rec / 100, butterFat: ST.bfat / 100, smpSolids: ST.ssol / 100 }, kg = num(ST.qty, 0), m, f;
    if (ST.prod === 'butter') { m = milkForButter(kg, o); f = t.fB; } else if (ST.prod === 'smp') { m = milkForSmp(kg, o); f = t.fS; } else { m = milkForCheese(kg, ST.yld); f = t.fC; }
    var h = '<div class="di-card" style="padding:14px 16px;margin-bottom:14px"><h2 style="font-size:18px;margin:0 0 4px">' + esc(t.cT) + '</h2><p class="di-movers-hint" style="margin:0 0 10px">' + esc(t.cS) + '</p>';
    h += '<div style="display:flex;gap:12px;flex-wrap:wrap;align-items:flex-end"><label style="display:flex;flex-direction:column;font-size:12.5px;gap:3px">' + esc(t.prod) + '<select id="lc-prod" class="di-compare-select"><option value="butter"' + (ST.prod === 'butter' ? ' selected' : '') + '>' + esc(t.butter) + '</option><option value="smp"' + (ST.prod === 'smp' ? ' selected' : '') + '>' + esc(t.smp) + '</option><option value="cheese"' + (ST.prod === 'cheese' ? ' selected' : '') + '>' + esc(t.cheese) + '</option></select></label>' + inp('lc-qty', t.qty, ST.qty, 'any');
    if (ST.prod === 'cheese') h += inp('lc-yld', t.yld, ST.yld, 'any', t.yldHint);
    h += '</div><div aria-live="polite" style="margin:12px 0 4px;font-size:15px">';
    if (m == null) h += '<span class="di-movers-hint">' + esc(t.resNeed) + '</span>';
    else h += esc(t.resKg) + ': <strong>' + nf(m, 0) + ' kg</strong> · ' + esc(t.resL) + ': <strong>' + nf(litres(m), 0) + ' l</strong>';
    h += '</div><p class="di-movers-hint" style="margin:2px 0 8px"><strong>' + esc(t.fm) + ':</strong> ' + esc(f) + '</p>';
    h += '<details' + (ST.fcc ? ' open' : '') + '><summary style="cursor:pointer;font-size:13px">' + esc(t.asm) + '</summary>' + fatPick(t) + '<div style="display:flex;gap:12px;flex-wrap:wrap;margin-top:8px">' + inp('lc-fat', t.fat, ST.fat, '0.01') + inp('lc-snf', t.snf, ST.snf, '0.01') + inp('lc-rec', t.rec, ST.rec, '0.1') + inp('lc-bfat', t.bfat, ST.bfat, '0.1') + inp('lc-ssol', t.ssol, ST.ssol, '0.1') + '</div></details></div>';
    return h;
  }
  /* grasa y proteína reales de la leche por país (Eurostat apro_mk_fatprot): elegir un país cambia solo la grasa del supuesto; la proteína se muestra como referencia (no es el extracto seco magro) */
  function fatPick(t) {
    if (!MCOMP || !MCOMP.countries) return '';
    var cs = Object.keys(MCOMP.countries).filter(function (c) { var m = MCOMP.countries[c]; return m.fat && m.protein; }).sort(function (a, b) { return cname(a) < cname(b) ? -1 : 1; }), o = '<option value="">' + esc(t.fatManual) + '</option>', i, m;
    for (i = 0; i < cs.length; i++) o += '<option value="' + esc(cs[i]) + '"' + (cs[i] === ST.fcc ? ' selected' : '') + '>' + esc(cname(cs[i])) + '</option>';
    var h = '<label style="display:flex;flex-direction:column;font-size:12.5px;gap:3px;margin-top:8px;max-width:320px">' + esc(t.fatSrc) + '<select id="lc-fcc" class="di-compare-select">' + o + '</select></label>';
    m = ST.fcc && MCOMP.countries[ST.fcc];
    if (m) h += '<p class="di-movers-hint" style="margin:6px 0 0">' + esc(t.fatNote.replace('{c}', cname(ST.fcc)).replace('{y}', m.fat[0]).replace('{f}', nf(m.fat[1], 2)).replace('{p}', nf(m.protein[1], 2))) + '</p>';
    return h;
  }
  function value(t) {
    var b = byId('eu/mantequilla'), s = byId('eu/leche_polvo'), cs = [], i, row = null, mk = null, h, cv, sel = '';
    if (!b || !s || !MILK) return '';
    for (i = 0; i < MILK.series.length; i++) { var q = MILK.series[i]; if (q.cur === 'EUR' && q.latest && /^20(2[5-9]|[3-9])/.test(q.latest[0]) && !q.m) cs.push(q); }
    for (i = 0; i < cs.length; i++) if (cs[i].c === ST.cc) row = cs[i];
    if (!row && cs.length) { row = cs[0]; ST.cc = row.c; }
    mk = row ? row.latest[1] : null;
    cv = componentValue({ butter: b.value, smp: s.value, milk: mk, milkFat: ST.fat / 100, snf: ST.snf / 100, recovery: ST.rec / 100, butterFat: ST.bfat / 100, smpSolids: ST.ssol / 100, cost: ST.cost });
    for (i = 0; i < cs.length; i++) sel += '<option value="' + esc(cs[i].c) + '"' + (cs[i].c === ST.cc ? ' selected' : '') + '>' + esc(cname(cs[i].c)) + '</option>';
    h = '<div class="di-card" style="padding:14px 16px;margin-bottom:14px"><h2 style="font-size:18px;margin:0 0 4px">' + esc(t.vT) + '</h2><p class="di-movers-hint" style="margin:0 0 10px">' + esc(t.vS) + '</p>';
    h += '<div style="display:flex;gap:12px;flex-wrap:wrap;align-items:flex-end"><label style="display:flex;flex-direction:column;font-size:12.5px;gap:3px">' + esc(t.ctry) + '<select id="lc-cc" class="di-compare-select">' + sel + '</select></label>' + inp('lc-cost', t.cost, ST.cost, '0.1', t.costHint) + '</div>';
    h += '<div style="overflow:auto;margin-top:10px"><table class="di-table" style="font-size:13px;border-collapse:collapse"><tbody>';
    function r2(a, v, u) { return '<tr><td style="padding:3px 14px 3px 0">' + esc(a) + '</td><td style="text-align:right;padding:3px 10px 3px 0"><strong>' + v + '</strong></td><td style="padding:3px 0">' + esc(u) + '</td></tr>'; }
    h += r2(t.rb, nf(b.value, 2), 'EUR/100 kg · ' + b.date) + r2(t.rs, nf(s.value, 2), 'EUR/100 kg · ' + s.date) + r2(t.rm, mk == null ? '–' : nf(mk, 2), 'EUR/100 kg · ' + (row ? row.latest[0] : ''));
    h += r2(t.bK, nf(cv.butterKg, 2), 'kg') + r2(t.sK, nf(cv.smpKg, 2), 'kg') + r2(t.gv, nf(cv.gross, 2), t.unitE) + r2(t.nv, nf(cv.net, 2), t.unitE) + r2(t.df, cv.diff == null ? '–' : (cv.diff > 0 ? '+' : '') + nf(cv.diff, 2), t.unitE);
    h += '</tbody></table></div><p class="di-movers-hint" style="margin:8px 0 0">' + esc(t.vNote) + '</p></div>';
    return h;
  }
  function cname(c) { var ag = window.DIAgg && window.DIAgg.label && window.DIAgg.label(c, lang()); if (ag) return ag; try { return new Intl.DisplayNames([lang()], { type: 'region' }).of(c === 'EL' ? 'GR' : c === 'UK' ? 'GB' : c) || c; } catch (e) { return c; } }
  function render() {
    var root = document.getElementById('lc-body'), t = tt(); if (!root) return;
    var h1 = document.getElementById('lc-h1'), sb = document.getElementById('lc-sub'); if (h1) h1.textContent = t.title; if (sb) sb.textContent = t.sub; document.title = t.title + ' | Dehesa Index';
    if (!LAT) { root.innerHTML = '<p class="di-movers-hint">' + esc(t.loading) + '</p>'; return; }
    var h = '<div class="di-card" style="padding:14px 16px;margin-bottom:14px"><h2 style="font-size:18px;margin:0 0 4px">' + esc(t.pT) + '</h2><p class="di-movers-hint" style="margin:0 0 8px">' + esc(t.pNote) + '</p>' + priceTable(t) + chart(t) + '<p class="di-movers-hint" style="margin:8px 0 0">' + esc(t.noCheese) + '</p>' + srcLine(t) + '</div>';
    root.innerHTML = h + calc(t) + value(t);
    bind(root);
  }
  function bind(root) {
    function on(id, fn) { var e = root.querySelector('#' + id); if (e) e.onchange = e.oninput = function () { fn(e.value); keep(id); }; }
    function keep(id) { render(); var e = document.getElementById(id); if (e && e.tagName === 'INPUT') { e.focus(); try { var l = e.value.length; e.setSelectionRange(l, l); } catch (x) { } } }
    on('lc-prod', function (v) { ST.prod = v; }); on('lc-qty', function (v) { ST.qty = v; }); on('lc-yld', function (v) { ST.yld = v; });
    on('lc-fat', function (v) { ST.fat = num(v, 3.7); }); on('lc-snf', function (v) { ST.snf = num(v, 8.7); }); on('lc-rec', function (v) { ST.rec = num(v, 99); });
    on('lc-bfat', function (v) { ST.bfat = num(v, 82); }); on('lc-ssol', function (v) { ST.ssol = num(v, 95); }); on('lc-cc', function (v) { ST.cc = v; }); on('lc-fcc', function (v) { ST.fcc = v; var m = v && MCOMP && MCOMP.countries[v]; if (m) { ST.fat = m.fat[1]; } }); on('lc-cost', function (v) { ST.cost = num(v, 0); });
  }
  window.DehesaLacteos = API;
  window.DehesaShared.init('informacion');
  var prev = window.DehesaShared.onLangChange;
  window.DehesaShared.onLangChange = function () { if (prev) prev.apply(this, arguments); render(); };
  render();
  function j(u) { return fetch(u).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }); }
  Promise.all([j('data/api/v1/latest.json'), j('data/api/v1/series/eu/mantequilla.json'), j('data/api/v1/series/eu/leche_polvo.json'), j('data/views/compare/leche.json')]).then(function (a) {
    j('data/milk-composition.json').then(function (m) { MCOMP = m; render(); }).catch(function () {});
    LAT = a[0].series; SER['eu/mantequilla'] = a[1]; SER['eu/leche_polvo'] = a[2]; MILK = a[3]; render();
  }).catch(function () { var r = document.getElementById('lc-body'); if (r) r.innerHTML = '<p class="di-movers-hint">' + esc(tt().err) + '</p>'; });
})();
