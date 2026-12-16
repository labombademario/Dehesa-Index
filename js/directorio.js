/* Dehesa Index — Directorio del sector: quién compra y quién vende. ES5.
   Datos: data/companies/index.json (recuentos y fuente por país); las empresas se descargan bajo demanda: los ficheros de región del país elegido (data/companies/XX-RR.json) o, al escribir sin país, data/companies/search.json.
   Solo sociedades de registros oficiales; nada de contactos ni de personas físicas (esas se cuentan en la ficha de la región pero no se muestran).
   Cada empresa enlaza a la ficha de su región (mapa, número de registro y fuente). */
(function () {
  'use strict';
  var T = {
    es: { choose: 'Elige un país', pick: 'Elige un país para ver sus empresas, o escribe un nombre o municipio para buscar en todos los países.', loading: 'Cargando…', title: 'Directorio del sector: quién compra y quién vende', sub: 'Mataderos, lácteas y fábricas de pienso de registros oficiales de 10 países. Sin contactos personales y con la fuente de cada país.',
      m: 'Mataderos', l: 'Lácteas', p: 'Fábricas de pienso',
      mRole: 'Compran ganado: vacuno, porcino, ovino, aves…', lRole: 'Compran la leche de las explotaciones y la transforman', pRole: 'Compran cereal y soja y venden pienso a las explotaciones',
      country: 'País', allC: 'Todos los países', region: 'Región', allR: 'Todas las regiones', search: 'Buscar por nombre o municipio', ph: 'Ej.: cooperativa, Girona…',
      found: '{n} empresas', foundOne: '1 empresa', none: 'Ninguna empresa con esos filtros.', more: 'Mostrar {n} más', view: 'Ver en su región', showing: 'Mostrando {a} de {b}.',
      table: 'Resumen por país', cc: 'País', asof: 'Datos de', src: 'Fuente',
      priv: 'Solo se muestran sociedades (empresas con personalidad jurídica). Los autónomos y las personas físicas se cuentan en la ficha de cada región pero no se publican, y no se muestran teléfonos, correos ni direcciones.',
      cover: '«–» = ese país no publica ese dato en su registro. Cobertura: cada país publica su registro de forma distinta. En unos aparecen todos los establecimientos con autorización sanitaria y en otros solo una parte (por ejemplo, en EE. UU. los mataderos con inspección federal). Mira la nota de cada país en su ficha.',
      attrib: 'Atribución: cada lista procede de un registro oficial; los datos se actualizan dos veces al mes. Los registros públicos se reutilizan citando la fuente.',
      notFound: '¿Falta o sobra una empresa? Escríbenos desde la página de contacto con el nombre y el país y lo revisamos.', contact: 'Contacto', meth: 'Metodología', lead: 'Quién compra', kinds: 'Tipo de empresa', clear: 'Quitar filtros', loadErr: 'No se pudo cargar el directorio.' },
    en: { choose: 'Choose a country', pick: 'Choose a country to see its companies, or type a name or town to search all countries.', loading: 'Loading…', title: 'Sector directory: who buys and who sells', sub: 'Slaughterhouses, dairies and feed mills from official registers in 10 countries. No personal contacts, and each country’s source shown.',
      m: 'Slaughterhouses', l: 'Dairies', p: 'Feed mills',
      mRole: 'They buy livestock: cattle, pigs, sheep, poultry…', lRole: 'They buy milk from farms and process it', pRole: 'They buy grain and soy and sell feed to farms',
      country: 'Country', allC: 'All countries', region: 'Region', allR: 'All regions', search: 'Search by name or town', ph: 'E.g. cooperative, Girona…',
      found: '{n} companies', foundOne: '1 company', none: 'No company matches these filters.', more: 'Show {n} more', view: 'View in its region', showing: 'Showing {a} of {b}.',
      table: 'Summary by country', cc: 'Country', asof: 'Data as of', src: 'Source',
      priv: 'Only companies (legal entities) are shown. Sole traders and individuals are counted in each region’s page but not published, and no phone numbers, emails or addresses are shown.',
      cover: '“–” = that country does not publish this in its register. Coverage: each country publishes its register differently. Some list every establishment with sanitary approval and others only part of them (for example, in the US only slaughterhouses under federal inspection). See each country’s note on its page.',
      attrib: 'Attribution: each list comes from an official register; data is refreshed twice a month. Public registers are reused citing the source.',
      notFound: 'Is a company missing or wrong? Write to us from the contact page with its name and country and we will check it.', contact: 'Contact', meth: 'Methodology', lead: 'Who buys', kinds: 'Type of company', clear: 'Clear filters', loadErr: 'The directory could not be loaded.' },
    fr: { choose: 'Choisir un pays', pick: 'Choisissez un pays pour voir ses entreprises, ou saisissez un nom ou une commune pour chercher dans tous les pays.', loading: 'Chargement…', title: 'Annuaire du secteur : qui achète et qui vend', sub: 'Abattoirs, laiteries et usines d’aliments issus de registres officiels de 10 pays. Sans contacts personnels, avec la source de chaque pays.',
      m: 'Abattoirs', l: 'Laiteries', p: 'Usines d’aliments du bétail',
      mRole: 'Ils achètent des animaux : bovins, porcins, ovins, volailles…', lRole: 'Ils achètent le lait des exploitations et le transforment', pRole: 'Ils achètent des céréales et du soja et vendent de l’aliment aux exploitations',
      country: 'Pays', allC: 'Tous les pays', region: 'Région', allR: 'Toutes les régions', search: 'Rechercher par nom ou commune', ph: 'Ex. : coopérative, Girona…',
      found: '{n} entreprises', foundOne: '1 entreprise', none: 'Aucune entreprise avec ces filtres.', more: 'Afficher {n} de plus', view: 'Voir dans sa région', showing: '{a} affichées sur {b}.',
      table: 'Résumé par pays', cc: 'Pays', asof: 'Données au', src: 'Source',
      priv: 'Seules les sociétés (personnes morales) sont affichées. Les entrepreneurs individuels et les personnes physiques sont comptés dans la fiche de chaque région mais non publiés, et aucun téléphone, e-mail ni adresse n’est affiché.',
      cover: '« – » = ce pays ne publie pas cette donnée dans son registre. Couverture : chaque pays publie son registre à sa façon. Certains listent tous les établissements agréés, d’autres une partie seulement (par exemple, aux États-Unis, seuls les abattoirs sous inspection fédérale). Voir la note de chaque pays sur sa fiche.',
      attrib: 'Attribution : chaque liste provient d’un registre officiel ; les données sont actualisées deux fois par mois. Les registres publics sont réutilisés en citant la source.',
      notFound: 'Une entreprise manque ou est erronée ? Écrivez-nous depuis la page de contact avec son nom et son pays et nous vérifierons.', contact: 'Contact', meth: 'Méthodologie', lead: 'Qui achète', kinds: 'Type d’entreprise', clear: 'Effacer les filtres', loadErr: 'Impossible de charger l’annuaire.' },
    it: { choose: 'Scegli un paese', pick: 'Scegli un paese per vedere le sue imprese, oppure scrivi un nome o un comune per cercare in tutti i paesi.', loading: 'Caricamento…', title: 'Elenco del settore: chi compra e chi vende', sub: 'Macelli, caseifici e mangimifici da registri ufficiali di 10 paesi. Senza contatti personali e con la fonte di ogni paese.',
      m: 'Macelli', l: 'Caseifici', p: 'Mangimifici',
      mRole: 'Comprano animali: bovini, suini, ovini, avicoli…', lRole: 'Comprano il latte dalle aziende e lo trasformano', pRole: 'Comprano cereali e soia e vendono mangimi alle aziende',
      country: 'Paese', allC: 'Tutti i paesi', region: 'Regione', allR: 'Tutte le regioni', search: 'Cerca per nome o comune', ph: 'Es.: cooperativa, Girona…',
      found: '{n} imprese', foundOne: '1 impresa', none: 'Nessuna impresa con questi filtri.', more: 'Mostra altre {n}', view: 'Vedi nella sua regione', showing: 'Mostrate {a} su {b}.',
      table: 'Riepilogo per paese', cc: 'Paese', asof: 'Dati al', src: 'Fonte',
      priv: 'Si mostrano solo le società (persone giuridiche). Le ditte individuali e le persone fisiche sono conteggiate nella scheda di ogni regione ma non pubblicate, e non si mostrano telefoni, e-mail né indirizzi.',
      cover: '«–» = il paese non pubblica questo dato nel suo registro. Copertura: ogni paese pubblica il proprio registro a modo suo. Alcuni elencano tutti gli stabilimenti riconosciuti, altri solo una parte (per esempio, negli USA solo i macelli sotto ispezione federale). Vedi la nota di ogni paese nella sua scheda.',
      attrib: 'Attribuzione: ogni elenco proviene da un registro ufficiale; i dati sono aggiornati due volte al mese. I registri pubblici sono riutilizzati citando la fonte.',
      notFound: 'Manca o è sbagliata un’impresa? Scrivici dalla pagina contatti con nome e paese e la verifichiamo.', contact: 'Contatto', meth: 'Metodologia', lead: 'Chi compra', kinds: 'Tipo di impresa', clear: 'Azzera i filtri', loadErr: 'Impossibile caricare l’elenco.' }
  };
  var PAGE = 60, ST = { k: { m: true, l: true, p: true }, c: '', r: '', q: '', n: PAGE }, IX = null, ROWS = null, LOADED = {}, RC = {}, ALL = null, BUSY = 0, SEQ = 0, ALLC = false;
  function lang() { return window.DehesaShared && window.DehesaShared.getLang ? window.DehesaShared.getLang() : 'es'; }
  function tt() { return T[lang()] || T.es; }
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function fmt(s, o) { return String(s).replace(/\{(\w+)\}/g, function (m, k) { return o[k] !== undefined ? o[k] : m; }); }
  function nf(v) { try { return v.toLocaleString(lang()); } catch (e) { return String(v); } }
  function norm(s) { return String(s || '').toLowerCase().normalize ? String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '') : String(s || '').toLowerCase(); }
  function iso(c) { return c === 'EL' ? 'GR' : c === 'UK' ? 'GB' : c; }
  function cname(c) { try { return new Intl.DisplayNames([lang()], { type: 'region' }).of(iso(c)) || c; } catch (e) { return c; } }
  function rname(c, r) { var N = window.DehesaRegionNames && window.DehesaRegionNames[c], v = N && N[r]; if (!v) return r; var a = v.split('|'); return a[{ en: 0, es: 1, fr: 2, it: 3 }[lang()]] || a[0]; }
  var ORDER = ['US', 'ES', 'FR', 'IT', 'UK', 'PL', 'IE', 'AT', 'HR', 'FI'];
  function mkRow(e) { return { n: e[0], t: e[1], c: e[2], r: e[3], k: e[4], p: e[5], s: norm(e[0] + ' ' + e[1] + ' ' + e[5]) }; }
  // Datos bajo demanda: un pais = los ficheros de sus regiones (los mismos de region.html); sin pais, solo al escribir, el indice global.
  function regionsOf(c) { var x = IX && IX.countries[c]; return x && x.regions ? Object.keys(x.regions) : []; }
  function getJson(u) { return fetch(u).then(function (r) { if (!r.ok) throw Error(u); return r.json(); }); }
  function loadRegion(c, r) {
    var key = c + '-' + r; if (LOADED[key]) return LOADED[key];
    return LOADED[key] = getJson('data/companies/' + key + '.json').then(function (d) {
      return RC[key] = (d.rows || []).map(function (x) { return mkRow([x[0], x[1], d.country, d.region, x[3], x[2] ? d.provinces[x[2] - 1] : '']); });
    }).catch(function (e) { delete LOADED[key]; throw e; });
  }
  function loadAll() { return ALL ? Promise.resolve(ALL) : getJson('data/companies/search.json').then(function (d) { return (ALL = d.e.map(mkRow)); }); }
  function keys() { return ST.c ? (ST.r ? [ST.r] : regionsOf(ST.c)).map(function (r) { return ST.c + '-' + r; }) : []; }
  function cached() {   // filas ya descargadas para el filtro actual: undefined si falta algo, null si no hace falta nada
    if (ST.c) { var out = [], ks = keys(); for (var i = 0; i < ks.length; i++) { if (!RC[ks[i]]) return undefined; out = out.concat(RC[ks[i]]); } return out; }
    if (ALLC || norm(ST.q).trim()) return ALL || undefined;
    return null;
  }
  function need() {
    if (ST.c) return Promise.all(keys().map(function (k) { return loadRegion(k.slice(0, k.indexOf('-')), k.slice(k.indexOf('-') + 1)); })).then(function (a) { return [].concat.apply([], a); });
    return ALLC || norm(ST.q).trim() ? loadAll() : Promise.resolve(null);
  }
  function filtered() {
    var q = norm(ST.q).trim(), qs = q ? q.split(/\s+/) : [];
    return (ROWS || []).filter(function (e) {
      if (!ST.k[e.k]) return false; if (ST.c && e.c !== ST.c) return false; if (ST.r && e.r !== ST.r) return false;
      for (var i = 0; i < qs.length; i++) if (e.s.indexOf(qs[i]) < 0) return false;
      return true;
    });
  }
  function dash(v) { return v ? nf(v) : '–'; }
  function tiles(t) {
    var tot = { m: 0, l: 0, p: 0 }, cs = ST.c ? [ST.c] : ORDER;
    cs.forEach(function (c) { var x = IX.countries[c]; if (!x) return; tot.m += x.slaughter || 0; tot.l += x.dairies || 0; tot.p += x.feedMills || 0; });
    return '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:10px;margin:0 0 14px">' + ['m', 'l', 'p'].map(function (k) {
      return '<button type="button" class="di-card" data-k="' + k + '" aria-pressed="' + !!ST.k[k] + '" style="text-align:left;cursor:pointer;padding:12px 14px;' + (ST.k[k] ? 'border-color:var(--gold,#b08a1f);' : 'opacity:.55;') + '"><div style="font-size:12.5px;color:var(--text-faint)">' + esc(t[k]) + '</div><div style="font-size:26px;font-weight:700">' + nf(tot[k]) + '</div><div style="font-size:12.5px">' + esc(t[k + 'Role']) + '</div></button>';
    }).join('') + '</div>';
  }
  function summary(t) {
    var h = '<div class="di-card" style="padding:12px 14px;margin:14px 0"><div style="font-weight:600;margin:0 0 6px">' + esc(t.table) + '</div><div style="overflow:auto"><table class="di-table" style="width:100%;font-size:13px;border-collapse:collapse"><thead><tr><th style="text-align:left">' + esc(t.cc) + '</th><th style="text-align:right">' + esc(t.m) + '</th><th style="text-align:right">' + esc(t.l) + '</th><th style="text-align:right">' + esc(t.p) + '</th><th style="text-align:left">' + esc(t.asof) + '</th><th style="text-align:left">' + esc(t.src) + '</th></tr></thead><tbody>';
    ORDER.forEach(function (c) {
      var x = IX.countries[c]; if (!x) return; var s = IX.sources && IX.sources[c];
      h += '<tr><td><a href="#" data-cc="' + c + '">' + esc(cname(c)) + '</a></td><td style="text-align:right">' + dash(x.slaughter) + '</td><td style="text-align:right">' + dash(x.dairies) + '</td><td style="text-align:right">' + dash(x.feedMills) + '</td><td style="white-space:nowrap">' + esc(String(x.asOf || '').slice(0, 10)) + '</td><td>' + (s && s.url ? '<a href="' + esc(s.url) + '" rel="noopener" target="_blank">' + esc(s.name) + '</a>' : esc(s ? s.name : '')) + '</td></tr>';
    });
    return h + '</tbody></table></div></div>';
  }
  function controls(t) {
    var h = '<div class="di-card" style="padding:12px 14px;margin:0 0 12px"><div style="display:flex;gap:12px;flex-wrap:wrap;align-items:end">';
    h += '<label style="font-size:13px">' + esc(t.country) + '<br><select class="di-compare-select" id="dr-c"><option value=""' + (!ST.c && !ALLC ? ' selected' : '') + '>' + esc(t.choose) + '</option><option value="*"' + (ALLC ? ' selected' : '') + '>' + esc(t.allC) + '</option>' + ORDER.map(function (c) { return '<option value="' + c + '"' + (c === ST.c ? ' selected' : '') + '>' + esc(cname(c)) + '</option>'; }).join('') + '</select></label>';
    if (ST.c) {
      var rs = {}; regionsOf(ST.c).forEach(function (r) { rs[r] = 1; });
      h += '<label style="font-size:13px">' + esc(t.region) + '<br><select class="di-compare-select" id="dr-r"><option value="">' + esc(t.allR) + '</option>' + Object.keys(rs).sort(function (a, b) { return rname(ST.c, a).localeCompare(rname(ST.c, b), lang()); }).map(function (r) { return '<option value="' + esc(r) + '"' + (r === ST.r ? ' selected' : '') + '>' + esc(rname(ST.c, r)) + '</option>'; }).join('') + '</select></label>';
    }
    h += '<label style="font-size:13px;flex:1;min-width:200px">' + esc(t.search) + '<br><input type="search" class="di-compare-select" id="dr-q" style="width:100%" value="' + esc(ST.q) + '" placeholder="' + esc(t.ph) + '"></label>';
    if (ST.c || ST.r || ST.q || ALLC) h += '<button type="button" class="di-compare-select" id="dr-x" style="cursor:pointer">' + esc(t.clear) + '</button>';
    return h + '</div></div>';
  }
  function list(t) {
    if (ROWS === null) return '<p class="di-movers-hint" id="dr-count" aria-live="polite">' + esc(BUSY ? t.loading : t.pick) + '</p>';
    var all = filtered(), shown = all.slice(0, ST.n), KL = { m: t.m, l: t.l, p: t.p };
    all.sort(function (a, b) { return a.n.localeCompare(b.n, lang()); });
    shown = all.slice(0, ST.n);
    var h = '<div style="display:flex;justify-content:space-between;align-items:baseline;margin:6px 0"><strong id="dr-count" aria-live="polite">' + esc(all.length === 1 ? t.foundOne : fmt(t.found, { n: nf(all.length) })) + '</strong></div>';
    if (!all.length) return h + '<p class="di-movers-hint">' + esc(t.none) + '</p>';
    h += '<ul style="list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:8px">';
    shown.forEach(function (e) {
      h += '<li class="di-card" style="padding:9px 12px"><div style="font-weight:600;font-size:14px">' + esc(e.n) + '</div><div style="font-size:12.5px;color:var(--text-faint)">' + esc(KL[e.k]) + ' · ' + esc(e.t) + (e.p && e.p !== e.t ? ' (' + esc(e.p) + ')' : '') + ' · ' + esc(cname(e.c)) + ', ' + esc(rname(e.c, e.r)) + '</div><a style="font-size:12.5px" href="region.html?c=' + esc(e.c) + '&amp;r=' + esc(e.r) + '&amp;co=' + encodeURIComponent(e.n) + '">' + esc(t.view) + ' →</a></li>';
    });
    h += '</ul>';
    if (all.length > shown.length) h += '<p style="margin:12px 0"><button type="button" class="di-compare-select" id="dr-more" style="cursor:pointer">' + esc(fmt(t.more, { n: Math.min(PAGE, all.length - shown.length) })) + '</button> <span class="di-movers-hint">' + esc(fmt(t.showing, { a: nf(shown.length), b: nf(all.length) })) + '</span></p>';
    return h;
  }
  function draw() {
    var root = document.getElementById('dr-body'), t = tt(); if (!root || !IX) return;
    var h1 = document.getElementById('dr-h1'), sb = document.getElementById('dr-sub'); if (h1) h1.textContent = t.title; if (sb) sb.textContent = t.sub; document.title = t.title + ' | Dehesa Index';
    var focus = document.activeElement && document.activeElement.id === 'dr-q', pos = focus ? document.activeElement.selectionStart : 0;
    root.innerHTML = tiles(t) + controls(t) + '<div id="dr-list">' + list(t) + '</div>' + summary(t)
      + '<p class="di-movers-hint">' + esc(t.priv) + '</p><p class="di-movers-hint">' + esc(t.cover) + '</p><p class="di-movers-hint">' + esc(t.attrib) + '</p><p class="di-movers-hint">' + esc(t.notFound) + ' <a href="contacto.html" style="color:inherit">' + esc(t.contact) + '</a> · <a href="metodologia.html" style="color:inherit">' + esc(t.meth) + '</a></p>'
      + citesHtml();
    bind(root); if (focus) { var q = root.querySelector('#dr-q'); if (q) { q.focus(); try { q.setSelectionRange(pos, pos); } catch (e) { } } }
    try { var u = new URLSearchParams(); if (ST.c) u.set('c', ST.c); else if (ALLC) u.set('all', '1'); if (ST.r) u.set('r', ST.r); if (ST.q) u.set('q', ST.q); var ks = ['m', 'l', 'p'].filter(function (k) { return ST.k[k]; }); if (ks.length < 3) u.set('k', ks.join('')); history.replaceState(null, '', u.toString() ? '?' + u.toString() : location.pathname); } catch (e) { }
  }
  function render() {
    if (!IX) return;
    var c = cached(), tok = ++SEQ;
    if (c !== undefined) { ROWS = c; BUSY = 0; draw(); return; }
    ROWS = null; BUSY = 1; draw();
    need().then(function (rows) { if (tok !== SEQ) return; ROWS = rows; BUSY = 0; draw(); })
      .catch(function () { if (tok !== SEQ) return; var r = document.getElementById('dr-body'); if (r) r.innerHTML = '<p class="di-movers-hint">' + tt().loadErr + '</p>'; });
  }
  function citesHtml() {
    var Q = window.DICite, h = ''; if (!Q) return '';
    try { (ST.c ? [ST.c] : ORDER).forEach(function (c) { var x = IX.countries[c], s = IX.sources && IX.sources[c]; if (x && s && s.id) h += Q.html(s.id, { period: String(x.asOf || '').slice(0, 10) }); }); } catch (e) { return ''; }
    return h ? '<div class="ds-cites">' + h + '</div>' : '';
  }
  function bind(root) {
    var q = function (s) { return root.querySelector(s); }, each = function (s, f) { Array.prototype.forEach.call(root.querySelectorAll(s), f); };
    each('[data-k]', function (b) { b.onclick = function () { var k = b.getAttribute('data-k'); ST.k[k] = !ST.k[k]; if (!ST.k.m && !ST.k.l && !ST.k.p) ST.k[k] = true; ST.n = PAGE; render(); }; });
    each('[data-cc]', function (a) { a.onclick = function (e) { e.preventDefault(); ST.c = a.getAttribute('data-cc'); ALLC = false; ST.r = ''; ST.n = PAGE; render(); try { window.scrollTo(0, 0); } catch (x) { } }; });
    var c = q('#dr-c'); if (c) c.onchange = function (e) { ALLC = e.target.value === '*'; ST.c = ALLC ? '' : e.target.value; ST.r = ''; ST.n = PAGE; render(); };
    var r = q('#dr-r'); if (r) r.onchange = function (e) { ST.r = e.target.value; ST.n = PAGE; render(); };
    var s = q('#dr-q'); if (s) { var tm; s.oninput = function (e) { ST.q = e.target.value; ST.n = PAGE; clearTimeout(tm); tm = setTimeout(render, 160); }; }
    var x = q('#dr-x'); if (x) x.onclick = function () { ST.c = ''; ALLC = false; ST.r = ''; ST.q = ''; ST.n = PAGE; render(); };
    var m = q('#dr-more'); if (m) m.onclick = function () { ST.n += PAGE; render(); };
  }
  var API = { _T: T };
  if (typeof module !== 'undefined' && module.exports) { module.exports = API; return; }
  window.DehesaDirectory = API;
  window.DehesaShared.init('informacion');
  var prev = window.DehesaShared.onLangChange;
  window.DehesaShared.onLangChange = function () { if (prev) prev.apply(this, arguments); render(); };
  var qs = new URLSearchParams(location.search);
  if (/^[A-Z]{2}$/.test(qs.get('c') || '')) ST.c = qs.get('c'); if (/^[A-Z0-9]{1,4}$/.test(qs.get('r') || '')) ST.r = qs.get('r'); if (qs.get('q')) ST.q = qs.get('q').slice(0, 60); ALLC = !ST.c && qs.get('all') === '1';
  if (/^[mlp]{1,3}$/.test(qs.get('k') || '')) { ST.k = { m: false, l: false, p: false }; qs.get('k').split('').forEach(function (k) { ST.k[k] = true; }); }
  function script(src) { return new Promise(function (res) { var s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = res; document.head.appendChild(s); }); }
  Promise.all([
    fetch('data/companies/index.json').then(function (r) { return r.json(); }),
    window.DehesaRegionNames ? 0 : script('js/region-names.js'),
    (window.DICite && window.DICite.load ? window.DICite.load().catch(function () { return 0; }) : 0)
  ]).then(function (a) {
    IX = a[0];
    if (ST.c && !IX.countries[ST.c]) ST.c = '';
    render();
  }).catch(function () { var r = document.getElementById('dr-body'); if (r) r.innerHTML = '<p class="di-movers-hint">' + tt().loadErr + '</p>'; });
})();
