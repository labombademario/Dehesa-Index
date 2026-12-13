/* Dehesa Index — «Empresas del sector» en la ficha de región (region.html). ES5, sin librerías.
   Lee data/companies/<PAIS>-<REGION>.json (scripts/update-companies.py): mataderos, lácteas y fábricas de pienso que salen de registros oficiales
   (EE. UU.: USDA FSIS; España: AESAN RGSEAA y MAPA SILUM; Francia: DGAL). No es un directorio comercial: no hay teléfonos ni correos, no hay fichas de pago ni destacados,
   y de los autónomos solo se cuenta cuántos hay. Si el fichero no existe o tiene más de 180 días, no se pinta nada.
   region.js llama a window.DehesaRegionCompanies(H) y recibe { T: título por idioma, mod: función del bloque }. */
(function (global) {
  'use strict';
  var MAX_AGE_D = 180, PAGE = 10, uid = 0, inst = {};
  var T = {
    es: { t: 'Empresas del sector', sub: 'Mataderos, lácteas y fábricas de pienso de la región, de los registros oficiales.', all: 'Todas', m: 'Mataderos', l: 'Lácteas', p: 'Piensos', prov: 'Provincia', dep: 'Departamento', allProv: 'Toda la región', search: 'Buscar por nombre o municipio', more: 'Ver {n} más', none: 'Ninguna empresa con esos filtros.',
      count: '{n} empresas', hid: 'Hay además {n} establecimientos de autónomos o comunidades de bienes que no mostramos aquí; están en el registro oficial.', hidFr: 'Hay además {n} establecimientos a nombre de una persona que no mostramos aquí; están en la lista oficial.',
      sp: { B: 'bovino', P: 'porcino', O: 'ovino', C: 'caprino', A: 'aves', L: 'conejos', E: 'equino', M: 'carne roja' }, lk: { L: 'leche', Q: 'queso' }, kind: { m: 'Matadero', l: 'Láctea', p: 'Fábrica de pienso' }, size: { L: 'grande', S: 'pequeña', V: 'muy pequeña' }, sizeW: 'Tamaño',
      id: { US: 'N.º de establecimiento', ES: 'N.º de registro', FR: 'N.º de agrément' }, siret: 'Ficha de la empresa (SIRET)', upd: 'Datos descargados del registro el {d}.',
      note: { US: 'Solo plantas con sacrificio y inspección federal (USDA FSIS); las de inspección solo estatal no aparecen.', ES: 'Mataderos y lácteas con registro sanitario (AESAN, RGSEAA) y fábricas de piensos compuestos (MAPA, SILUM). Una planta puede figurar en varias especies. De cada empresa se enseña el nombre y el municipio; para más datos, búscala en el registro con su número.', FR: 'Abattoirs et laiteries avec agrément sanitaire CE (listes officielles de la DGAL). La lista de laiteries incluye también transformateurs fermiers.' }, reg: { US: 'Directorio del USDA (FSIS)', ES: 'Registro RGSEAA (AESAN)', FR: 'Listes officielles de la DGAL' } },
    en: { t: 'Companies in the sector', sub: 'Slaughterhouses, dairies and feed mills in the region, from official registers.', all: 'All', m: 'Slaughterhouses', l: 'Dairies', p: 'Feed mills', prov: 'Province', dep: 'Department', allProv: 'Whole region', search: 'Search by name or town', more: 'Show {n} more', none: 'No company matches these filters.',
      count: '{n} companies', hid: 'There are also {n} sole-trader or joint-ownership establishments that we do not show here; they are in the official register.', hidFr: 'There are also {n} establishments registered to a private person that we do not show here; they are in the official list.',
      sp: { B: 'cattle', P: 'pigs', O: 'sheep', C: 'goats', A: 'poultry', L: 'rabbits', E: 'horses', M: 'red meat' }, lk: { L: 'milk', Q: 'cheese' }, kind: { m: 'Slaughterhouse', l: 'Dairy', p: 'Feed mill' }, size: { L: 'large', S: 'small', V: 'very small' }, sizeW: 'Size',
      id: { US: 'Establishment no.', ES: 'Register no.', FR: 'Approval no.' }, siret: 'Company page (SIRET)', upd: 'Data downloaded from the register on {d}.',
      note: { US: 'Only plants that slaughter under federal inspection (USDA FSIS); plants under state-only inspection are not listed.', ES: 'Slaughterhouses and dairies in the sanitary register (AESAN, RGSEAA) and compound feed mills (MAPA, SILUM). One plant can appear under several species. We show each company’s name and town; for more details, look it up in the register by its number.', FR: 'Slaughterhouses and dairies with EC sanitary approval (official DGAL lists). The dairy list also includes on-farm processors.' }, reg: { US: 'USDA (FSIS) directory', ES: 'RGSEAA register (AESAN)', FR: 'Official DGAL lists' } },
    fr: { t: 'Entreprises du secteur', sub: 'Abattoirs, laiteries et usines d’aliments pour animaux de la région, d’après les registres officiels.', all: 'Toutes', m: 'Abattoirs', l: 'Laiteries', p: 'Aliments du bétail', prov: 'Province', dep: 'Département', allProv: 'Toute la région', search: 'Chercher par nom ou commune', more: 'Voir {n} de plus', none: 'Aucune entreprise avec ces filtres.',
      count: '{n} entreprises', hid: 'Il y a aussi {n} établissements d’entrepreneurs individuels ou d’indivisions que nous n’affichons pas ici ; ils figurent au registre officiel.', hidFr: 'Il y a aussi {n} établissements au nom d’une personne que nous n’affichons pas ici ; ils figurent dans la liste officielle.',
      sp: { B: 'bovins', P: 'porcins', O: 'ovins', C: 'caprins', A: 'volailles', L: 'lapins', E: 'équidés', M: 'viande rouge' }, lk: { L: 'lait', Q: 'fromage' }, kind: { m: 'Abattoir', l: 'Laiterie', p: 'Usine d’aliments' }, size: { L: 'grande', S: 'petite', V: 'très petite' }, sizeW: 'Taille',
      id: { US: 'N° d’établissement', ES: 'N° de registre', FR: 'N° d’agrément' }, siret: 'Fiche de l’entreprise (SIRET)', upd: 'Données téléchargées du registre le {d}.',
      note: { US: 'Seulement les abattoirs sous inspection fédérale (USDA FSIS) ; ceux sous inspection d’État seule ne figurent pas.', ES: 'Abattoirs et laiteries du registre sanitaire (AESAN, RGSEAA) et usines d’aliments composés (MAPA, SILUM). Un abattoir peut figurer pour plusieurs espèces. Nous montrons le nom et la commune ; pour plus de détails, cherchez l’entreprise dans le registre avec son numéro.', FR: 'Abattoirs et laiteries avec agrément sanitaire CE (listes officielles de la DGAL). La liste des laiteries inclut aussi des transformateurs fermiers.' }, reg: { US: 'Annuaire de l’USDA (FSIS)', ES: 'Registre RGSEAA (AESAN)', FR: 'Listes officielles de la DGAL' } },
    it: { t: 'Aziende del settore', sub: 'Macelli, caseifici e mangimifici della regione, dai registri ufficiali.', all: 'Tutte', m: 'Macelli', l: 'Caseifici', p: 'Mangimifici', prov: 'Provincia', dep: 'Dipartimento', allProv: 'Tutta la regione', search: 'Cerca per nome o comune', more: 'Mostra altre {n}', none: 'Nessuna azienda con questi filtri.',
      count: '{n} aziende', hid: 'Ci sono inoltre {n} stabilimenti di ditte individuali o comunioni che non mostriamo qui; sono nel registro ufficiale.', hidFr: 'Ci sono inoltre {n} stabilimenti intestati a una persona che non mostriamo qui; sono nell’elenco ufficiale.',
      sp: { B: 'bovini', P: 'suini', O: 'ovini', C: 'caprini', A: 'avicoli', L: 'conigli', E: 'equini', M: 'carne rossa' }, lk: { L: 'latte', Q: 'formaggio' }, kind: { m: 'Macello', l: 'Caseificio', p: 'Mangimificio' }, size: { L: 'grande', S: 'piccolo', V: 'molto piccolo' }, sizeW: 'Dimensione',
      id: { US: 'N. stabilimento', ES: 'N. registro', FR: 'N. riconoscimento' }, siret: 'Scheda dell’azienda (SIRET)', upd: 'Dati scaricati dal registro il {d}.',
      note: { US: 'Solo macelli sotto ispezione federale (USDA FSIS); quelli con sola ispezione statale non compaiono.', ES: 'Macelli e caseifici del registro sanitario (AESAN, RGSEAA) e mangimifici di mangimi composti (MAPA, SILUM). Un macello può comparire per più specie. Mostriamo nome e comune; per altri dati, cercala nel registro con il suo numero.', FR: 'Macelli e caseifici con riconoscimento sanitario CE (elenchi ufficiali della DGAL). L’elenco dei caseifici include anche trasformatori aziendali.' }, reg: { US: 'Elenco dell’USDA (FSIS)', ES: 'Registro RGSEAA (AESAN)', FR: 'Elenchi ufficiali della DGAL' } }
  };
  var LINK = { US: ['https://www.fsis.usda.gov/inspection/establishments/meat-poultry-and-egg-product-inspection-directory'], ES: ['https://rgsa-web-aesan.mscbs.es/rgsa/formulario_principal_js.jsp', 'https://servicio.mapama.gob.es/silumpublico/establecimientossrv'], FR: ['https://agriculture.gouv.fr/liste-des-etablissements-agrees-ce-conformement-au-reglement-ce-ndeg8532004-lists-ue-approved'] };
  var CITE = { US: ['usda_fsis_mpi'], ES: ['aesan_rgseaa', 'mapa_es'], FR: ['dgal_agrements'] };
  var BTN = 'font:inherit;font-size:13px;border:1px solid var(--border);border-radius:14px;padding:3px 10px;margin:0 4px 4px 0;cursor:pointer;';

  global.DehesaRegionCompanies = function (H) {
    function t() { return T[H.lang()] || T.es; }
    function fill(s, o) { return s.replace(/\{(\w+)\}/g, function (m, k) { return o[k] != null ? o[k] : m; }); }
    function norm(s) { s = String(s || '').toLowerCase(); try { s = s.normalize('NFD').replace(/[̀-ͯ]/g, ''); } catch (e) { } return s; }
    function detail(c, r) {
      var s = t(), k = r[3], d = r[4] || '', out = s.kind[k], i, parts = [];
      if (k === 'm' && d) { for (i = 0; i < d.length; i++) if (s.sp[d.charAt(i)] && (c !== 'US' || d.length === 1 || 'MA'.indexOf(d.charAt(i)) >= 0)) parts.push(s.sp[d.charAt(i)]); if (c === 'US' && d === 'MA') parts = [s.sp.M, s.sp.A]; }
      if (k === 'l' && d) for (i = 0; i < d.length; i++) if (s.lk[d.charAt(i)]) parts.push(s.lk[d.charAt(i)]);
      return out + (parts.length ? ' (' + parts.join(', ') + ')' : '');
    }
    function row(c, st, r) {
      var s = t(), prov = r[2] ? st.d.provinces[r[2] - 1] : '', where = [r[1], prov && prov !== r[1] ? '(' + prov + ')' : ''].filter(Boolean).join(' ');
      var meta = [H.esc(detail(c, r)), where ? H.esc(where) : ''].filter(Boolean).join(' · ');
      var ext = '<span style="color:var(--text-faint)">' + H.esc(s.id[c] + ': ' + r[5]) + (r[6] && c === 'US' ? ' · ' + H.esc(s.sizeW + ': ' + (s.size[r[6]] || r[6])) : '') + '</span>';
      if (c === 'FR' && r[6] && /^\d{14}$/.test(r[6])) ext += ' · <a href="https://annuaire-entreprises.data.gouv.fr/etablissement/' + r[6] + '" rel="noopener">' + H.esc(s.siret) + '</a>';
      return '<li style="padding:8px 0;border-top:1px solid var(--border);list-style:none"><div style="font-weight:700;font-size:14.5px">' + H.esc(r[0]) + '</div><div style="font-size:13px;margin-top:1px">' + meta + '</div><div style="font-size:12px;margin-top:1px">' + ext + '</div></li>';
    }
    function view(id) {
      var st = inst[id]; if (!st) return;
      var s = t(), c = st.c, q = norm(st.q), rows = st.d.rows.filter(function (r) {
        if (st.type !== 'all' && r[3] !== st.type) return false;
        if (st.prov && r[2] !== st.prov) return false;
        return !q || norm(r[0] + ' ' + r[1]).indexOf(q) >= 0;
      });
      var shown = rows.slice(0, st.limit), left = rows.length - shown.length;
      var html = '<p style="margin:0 0 4px;font-size:13px;color:var(--text-faint)" aria-live="polite">' + H.esc(fill(s.count, { n: H.nf(rows.length, 0) })) + '</p>' +
        (shown.length ? '<ul style="margin:0;padding:0">' + shown.map(function (r) { return row(c, st, r); }).join('') + '</ul>' : '<p class="di-movers-hint">' + H.esc(s.none) + '</p>') +
        (left > 0 ? '<button type="button" data-co-more="' + id + '" style="' + BTN + 'margin-top:8px">' + H.esc(fill(s.more, { n: H.nf(Math.min(left, 30), 0) })) + '</button>' : '');
      var box = document.getElementById('co-list-' + id); if (box) box.innerHTML = html;
      var bs = document.querySelectorAll('[data-co-type="' + id + '"]'), i;
      for (i = 0; i < bs.length; i++) { var on = bs[i].getAttribute('data-co-v') === st.type; bs[i].setAttribute('aria-pressed', on ? 'true' : 'false'); bs[i].style.background = on ? 'var(--accent,#2f6b3a)' : 'transparent'; bs[i].style.color = on ? '#fff' : 'inherit'; }
    }
    var wired = false;
    function wire() {
      if (wired || !document.addEventListener) return; wired = true;
      document.addEventListener('click', function (e) {
        var b = e.target; while (b && b !== document && !(b.getAttribute && (b.getAttribute('data-co-type') || b.getAttribute('data-co-more')))) b = b.parentNode;
        if (!b || b === document) return;
        var id = b.getAttribute('data-co-type') || b.getAttribute('data-co-more'), st = inst[id]; if (!st) return;
        if (b.getAttribute('data-co-type')) { st.type = b.getAttribute('data-co-v'); st.limit = PAGE; } else st.limit += 30;
        view(id);
      });
      document.addEventListener('input', function (e) { var id = e.target && e.target.getAttribute && e.target.getAttribute('data-co-q'); if (id && inst[id]) { inst[id].q = e.target.value; inst[id].limit = PAGE; view(id); } });
      document.addEventListener('change', function (e) { var id = e.target && e.target.getAttribute && e.target.getAttribute('data-co-prov'); if (id && inst[id]) { inst[id].prov = +e.target.value; inst[id].limit = PAGE; view(id); } });
    }
    function mod(x) {
      return H.get('data/companies/' + x.c + '-' + x.r + '.json').then(function (d) {
        if (!d || !d.rows || !d.rows.length || !CITE[x.c]) return null;
        var age = (Date.now() - Date.parse(d.updatedAt)) / 86400000; if (!(age >= -1 && age <= MAX_AGE_D)) return null;
        wire();
        var s = t(), id = 'c' + (++uid), c = x.c, cnt = d.counts || {}, kinds = ['m', 'l', 'p'].filter(function (k) { return cnt[k] > 0; });
        inst[id] = { d: d, c: c, type: 'all', prov: 0, q: '', limit: PAGE };
        var tabs = '<button type="button" data-co-type="' + id + '" data-co-v="all" aria-pressed="true" style="' + BTN + '">' + H.esc(s.all) + ' ' + H.nf(d.rows.length, 0) + '</button>' +
          kinds.map(function (k) { return '<button type="button" data-co-type="' + id + '" data-co-v="' + k + '" aria-pressed="false" style="' + BTN + '">' + H.esc(s[k]) + ' ' + H.nf(cnt[k], 0) + '</button>'; }).join('');
        if (kinds.length < 2) tabs = '';
        var sel = d.provinces && d.provinces.length > 1 ? '<label style="font-size:13px;margin-right:10px">' + H.esc(c === 'FR' ? s.dep : s.prov) + ' <select data-co-prov="' + id + '" style="font:inherit;font-size:13px;margin-left:4px;max-width:60vw"><option value="0">' + H.esc(s.allProv) + '</option>' +
          d.provinces.map(function (p, i) { return '<option value="' + (i + 1) + '">' + H.esc(p) + '</option>'; }).join('') + '</select></label>' : '';
        var search = d.rows.length > 12 ? '<input type="search" data-co-q="' + id + '" placeholder="' + H.esc(s.search) + '" aria-label="' + H.esc(s.search) + '" style="font:inherit;font-size:13px;padding:4px 8px;border:1px solid var(--border);border-radius:6px;min-width:0;width:min(260px,100%);margin-bottom:6px">' : '';
        var hid = 0; Object.keys(d.hidden || {}).forEach(function (k) { hid += d.hidden[k]; });
        var run = ''; try { run = new Date(d.asOf).toLocaleDateString(H.lang(), { day: 'numeric', month: 'long', year: 'numeric' }); } catch (e) { run = d.asOf; }
        var links = LINK[c].map(function (u, i) { return '<a href="' + u + '" rel="noopener">' + H.esc(i === 0 ? s.reg[c] : 'SILUM (MAPA)') + '</a>'; }).join(' · ');
        var body = '<div>' + tabs + '</div><div style="margin:2px 0 4px">' + sel + search + '</div><div id="co-list-' + id + '"></div>' +
          (hid ? '<p class="di-movers-hint" style="margin:10px 0 0;font-size:12px">' + H.esc(fill(c === 'ES' ? s.hid : s.hidFr, { n: H.nf(hid, 0) })) + '</p>' : '') +
          '<p class="di-movers-hint" style="margin:8px 0 0;font-size:12px">' + H.esc(s.note[c] + ' ' + fill(s.upd, { d: run })) + ' ' + links + '</p>';
        var html = H.card(s.t, s.sub, body, CITE[c].map(function (k) { return H.cite(k); }).join(''));
        // se pinta la lista cuando el bloque ya está en la página
        var tries = 0; (function paint() { if (document.getElementById('co-list-' + id)) view(id); else if (tries++ < 40) setTimeout(paint, 100); })();
        return html;
      });
    }
    return { T: { es: T.es.t, en: T.en.t, fr: T.fr.t, it: T.it.t }, mod: mod };
  };
})(window);
