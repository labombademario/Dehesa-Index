/* Dehesa Index — «Empresas del sector» en la ficha de región (region.html). ES5, sin librerías.
   Lee data/companies/<PAIS>-<REGION>.json (scripts/update-companies.py): mataderos, lácteas y fábricas de pienso que salen de registros oficiales
   (EE. UU.: USDA FSIS; España: AESAN RGSEAA y MAPA SILUM; Francia: DGAL). No es un directorio comercial: no hay teléfonos ni correos, no hay fichas de pago ni destacados,
   y de los autónomos solo se cuenta cuántos hay. Si el fichero no existe o tiene más de 180 días, no se pinta nada.
   region.js llama a window.DehesaRegionCompanies(H) y recibe { T: título por idioma, mod: función del bloque }. */
(function (global) {
  'use strict';
  var MAX_AGE_D = 180, PAGE = 10, uid = 0, inst = {};
  var CH = {
    es: { t: 'Altas y bajas recientes', a: 'Alta', b: 'Baja', n: 'Diferencias entre descargas sucesivas del registro oficial (últimos 12 meses). Una baja puede ser un cierre, un cambio de número o una corrección del registro.' },
    en: { t: 'Recent additions and removals', a: 'Added', b: 'Removed', n: 'Differences between successive downloads of the official register (last 12 months). A removal may be a closure, a change of number or a correction in the register.' },
    fr: { t: 'Entrées et sorties récentes', a: 'Entrée', b: 'Sortie', n: 'Différences entre téléchargements successifs du registre officiel (12 derniers mois). Une sortie peut être une fermeture, un changement de numéro ou une correction du registre.' },
    it: { t: 'Ingressi e uscite recenti', a: 'Ingresso', b: 'Uscita', n: 'Differenze tra scaricamenti successivi del registro ufficiale (ultimi 12 mesi). Un’uscita può essere una chiusura, un cambio di numero o una correzione del registro.' }
  };
  var T = {
    es: { farmHide: 'Ocultar queserías de explotación (GAEC, EARL, granjas…)', farmTag: 'Explotación', cty: 'Condado', fdaFeed: 'Molinos medicados (FDA)', idL: 'N.º de planta (IMS)', idP: 'N.º de licencia (FDA)', vList: 'Lista', vMap: 'Mapa', mapNote: 'Posición aproximada: centro del municipio o del código postal; los puntos de un mismo municipio se separan un poco para poder verlos. No es la dirección de la planta.', noPos: '{n} empresas sin posición en el mapa (no hemos localizado su municipio); siguen en la lista.', mapHint: 'Toca un punto para ver la empresa.', mapLbl: 'Mapa de empresas de la región', t: 'Empresas del sector', sub: 'Mataderos, lácteas y fábricas de pienso de la región, de los registros oficiales.', all: 'Todas', m: 'Mataderos', l: 'Lácteas', p: 'Piensos', prov: 'Provincia', dep: 'Departamento', allProv: 'Toda la región', search: 'Buscar por nombre o municipio', more: 'Ver {n} más', none: 'Ninguna empresa con esos filtros.',
      count: '{n} empresas', hid: 'Hay además {n} establecimientos de autónomos o comunidades de bienes que no mostramos aquí; están en el registro oficial.', hidFr: 'Hay además {n} establecimientos a nombre de una persona que no mostramos aquí; están en la lista oficial.',
      sp: { B: 'bovino', P: 'porcino', O: 'ovino', C: 'caprino', A: 'aves', L: 'conejos', E: 'equino', M: 'carne roja' }, lk: { L: 'leche', Q: 'queso' }, kind: { m: 'Matadero', l: 'Láctea', p: 'Fábrica de pienso' }, size: { L: 'grande', S: 'pequeña', V: 'muy pequeña' }, sizeW: 'Tamaño',
      id: { US: 'N.º de establecimiento', ES: 'N.º de registro', FR: 'N.º de agrément', UK: 'N.º de aprobación', IT: 'N.º de reconocimiento', PL: 'N.º veterinario (WNI)' }, siret: 'Ficha de la empresa (SIRET)', upd: 'Datos descargados del registro el {d}.',
      note: { US: 'Mataderos: solo plantas con inspección federal (USDA FSIS); las de inspección solo estatal no aparecen. Lácteas: plantas de leche de Grado A de la lista IMS de la FDA, que no incluye todas las queserías. Piensos: solo los molinos con licencia de piensos medicados (FDA), una parte de las fábricas del país.', ES: 'Mataderos y lácteas con registro sanitario (AESAN, RGSEAA) y fábricas de piensos compuestos (MAPA, SILUM). Una planta puede figurar en varias especies. De cada empresa se enseña el nombre y el municipio; para más datos, búscala en el registro con su número.', FR: 'Mataderos y lácteas con aprobación sanitaria CE (listas oficiales de la DGAL). La lista de lácteas incluye también transformadores de granja, que marcamos según su nombre (GAEC, EARL, ferme…); esa marca es aproximada.', UK: 'Mataderos y lácteas con aprobación sanitaria de la Food Standards Agency (Inglaterra y Gales; Escocia e Irlanda del Norte no están en esa lista). La lista de lácteas incluye todo establecimiento aprobado para productos lácteos (queserías, envasadoras, mayoristas). No hay lista pública de fábricas de pienso.', IT: 'Mataderos y lácteas con reconocimiento sanitario CE del Ministero della Salute (registro de establecimientos de origen animal, Reg. 853/2004); la lista de lácteas incluye todo establecimiento reconocido para leche y derivados, también centros de recogida. No se muestran las empresas individuales de una persona física: solo se cuentan.', PL: 'Mataderos y lácteas aprobados por la Inspección Veterinaria polaca (GIW, Reg. 853/2004). La lista de lácteas incluye puntos de recogida de leche. Solo se muestran sociedades; los empresarios individuales (nombre y apellido) se cuentan pero no se muestran.' }, reg: { US: 'Directorio del USDA (FSIS)', ES: 'Registro RGSEAA (AESAN)', FR: 'Listes officielles de la DGAL', UK: 'Establecimientos aprobados (FSA)', IT: 'Registro de establecimientos (Ministero della Salute)', PL: 'Establecimientos aprobados (GIW)' } },
    en: { farmHide: 'Hide on-farm processors (GAEC, EARL, farms…)', farmTag: 'On-farm', cty: 'County', fdaFeed: 'Medicated feed mills (FDA)', idL: 'IMS plant code', idP: 'FDA licence no.', vList: 'List', vMap: 'Map', mapNote: 'Approximate position: centre of the town or postcode; points in the same town are nudged apart so they can be seen. It is not the plant’s street address.', noPos: '{n} companies are not on the map (we could not locate their town); they remain in the list.', mapHint: 'Select a point to see the company.', mapLbl: 'Map of the region’s companies', t: 'Companies in the sector', sub: 'Slaughterhouses, dairies and feed mills in the region, from official registers.', all: 'All', m: 'Slaughterhouses', l: 'Dairies', p: 'Feed mills', prov: 'Province', dep: 'Department', allProv: 'Whole region', search: 'Search by name or town', more: 'Show {n} more', none: 'No company matches these filters.',
      count: '{n} companies', hid: 'There are also {n} sole-trader or joint-ownership establishments that we do not show here; they are in the official register.', hidFr: 'There are also {n} establishments registered to a private person that we do not show here; they are in the official list.',
      sp: { B: 'cattle', P: 'pigs', O: 'sheep', C: 'goats', A: 'poultry', L: 'rabbits', E: 'horses', M: 'red meat' }, lk: { L: 'milk', Q: 'cheese' }, kind: { m: 'Slaughterhouse', l: 'Dairy', p: 'Feed mill' }, size: { L: 'large', S: 'small', V: 'very small' }, sizeW: 'Size',
      id: { US: 'Establishment no.', ES: 'Register no.', FR: 'Approval no.', UK: 'Approval no.', IT: 'Approval no.', PL: 'Vet. approval no. (WNI)' }, siret: 'Company page (SIRET)', upd: 'Data downloaded from the register on {d}.',
      note: { US: 'Slaughterhouses: only plants under federal inspection (USDA FSIS); plants under state-only inspection are not listed. Dairies: Grade A milk plants from the FDA’s IMS list, which does not cover every cheese maker. Feed mills: only mills licensed for medicated feed (FDA), a share of the country’s feed mills.', ES: 'Slaughterhouses and dairies in the sanitary register (AESAN, RGSEAA) and compound feed mills (MAPA, SILUM). One plant can appear under several species. We show each company’s name and town; for more details, look it up in the register by its number.', FR: 'Slaughterhouses and dairies with EC sanitary approval (official DGAL lists). The dairy list also includes on-farm processors, which we tag from their name (GAEC, EARL, farm…); this tagging is approximate.', UK: 'Slaughterhouses and dairies approved by the Food Standards Agency (England and Wales; Scotland and Northern Ireland are not in that list). The dairy list includes every establishment approved for dairy products (cheese makers, packers, wholesalers). There is no public list of feed mills.', IT: 'Slaughterhouses and dairies with EC sanitary approval from the Ministero della Salute (register of animal-origin establishments, Reg. 853/2004); the dairy list covers every establishment approved for milk and dairy products, including collection centres. Businesses run by one individual are not shown, only counted.', PL: 'Slaughterhouses and dairies approved by the Polish Veterinary Inspectorate (GIW, Reg. 853/2004). The dairy list includes milk collection points. Only companies are shown; sole traders (a person’s name) are counted but not shown.' }, reg: { US: 'USDA (FSIS) directory', ES: 'RGSEAA register (AESAN)', FR: 'Official DGAL lists', UK: 'Approved establishments (FSA)', IT: 'Establishment register (Ministero della Salute)', PL: 'Approved establishments (GIW)' } },
    fr: { farmHide: 'Masquer les transformateurs fermiers (GAEC, EARL, fermes…)', farmTag: 'Fermier', cty: 'Comté', fdaFeed: 'Usines médicamenteuses (FDA)', idL: 'Code d’usine (IMS)', idP: 'N° de licence (FDA)', vList: 'Liste', vMap: 'Carte', mapNote: 'Position approximative : centre de la commune ou du code postal ; les points d’une même commune sont légèrement écartés pour rester visibles. Ce n’est pas l’adresse de l’établissement.', noPos: '{n} entreprises ne figurent pas sur la carte (commune non localisée) ; elles restent dans la liste.', mapHint: 'Touchez un point pour voir l’entreprise.', mapLbl: 'Carte des entreprises de la région', t: 'Entreprises du secteur', sub: 'Abattoirs, laiteries et usines d’aliments pour animaux de la région, d’après les registres officiels.', all: 'Toutes', m: 'Abattoirs', l: 'Laiteries', p: 'Aliments du bétail', prov: 'Province', dep: 'Département', allProv: 'Toute la région', search: 'Chercher par nom ou commune', more: 'Voir {n} de plus', none: 'Aucune entreprise avec ces filtres.',
      count: '{n} entreprises', hid: 'Il y a aussi {n} établissements d’entrepreneurs individuels ou d’indivisions que nous n’affichons pas ici ; ils figurent au registre officiel.', hidFr: 'Il y a aussi {n} établissements au nom d’une personne que nous n’affichons pas ici ; ils figurent dans la liste officielle.',
      sp: { B: 'bovins', P: 'porcins', O: 'ovins', C: 'caprins', A: 'volailles', L: 'lapins', E: 'équidés', M: 'viande rouge' }, lk: { L: 'lait', Q: 'fromage' }, kind: { m: 'Abattoir', l: 'Laiterie', p: 'Usine d’aliments' }, size: { L: 'grande', S: 'petite', V: 'très petite' }, sizeW: 'Taille',
      id: { US: 'N° d’établissement', ES: 'N° de registre', FR: 'N° d’agrément', UK: 'N° d’agrément', IT: 'N° d’agrément', PL: 'N° vétérinaire (WNI)' }, siret: 'Fiche de l’entreprise (SIRET)', upd: 'Données téléchargées du registre le {d}.',
      note: { US: 'Abattoirs : seulement ceux sous inspection fédérale (USDA FSIS) ; ceux sous inspection d’État seule ne figurent pas. Laiteries : usines de lait de catégorie A de la liste IMS de la FDA, qui ne couvre pas toutes les fromageries. Aliments du bétail : seulement les usines autorisées pour les aliments médicamenteux (FDA), une partie des usines du pays.', ES: 'Abattoirs et laiteries du registre sanitaire (AESAN, RGSEAA) et usines d’aliments composés (MAPA, SILUM). Un abattoir peut figurer pour plusieurs espèces. Nous montrons le nom et la commune ; pour plus de détails, cherchez l’entreprise dans le registre avec son numéro.', FR: 'Abattoirs et laiteries avec agrément sanitaire CE (listes officielles de la DGAL). La liste des laiteries inclut aussi des transformateurs fermiers, que nous marquons d’après leur nom (GAEC, EARL, ferme…) ; ce repérage est approximatif.', UK: 'Abattoirs et laiteries agréés par la Food Standards Agency (Angleterre et pays de Galles ; l’Écosse et l’Irlande du Nord ne figurent pas dans cette liste). La liste des laiteries inclut tout établissement agréé pour les produits laitiers (fromageries, conditionneurs, grossistes). Il n’existe pas de liste publique des usines d’aliments du bétail.', IT: 'Abattoirs et laiteries avec agrément sanitaire CE du Ministero della Salute (registre des établissements d’origine animale, règl. 853/2004) ; la liste des laiteries couvre tout établissement agréé pour le lait et les produits laitiers, y compris les centres de collecte. Les entreprises individuelles ne sont pas affichées, seulement comptées.', PL: 'Abattoirs et laiteries agréés par l’Inspection vétérinaire polonaise (GIW, règl. 853/2004). La liste des laiteries inclut des points de collecte de lait. Seules les sociétés sont affichées ; les entrepreneurs individuels (nom d’une personne) sont comptés mais pas affichés.' }, reg: { US: 'Annuaire de l’USDA (FSIS)', ES: 'Registre RGSEAA (AESAN)', FR: 'Listes officielles de la DGAL', UK: 'Établissements agréés (FSA)', IT: 'Registre des établissements (Ministero della Salute)', PL: 'Établissements agréés (GIW)' } },
    it: { farmHide: 'Nascondi i trasformatori aziendali (GAEC, EARL, aziende agricole…)', farmTag: 'Aziendale', cty: 'Contea', fdaFeed: 'Mangimifici medicati (FDA)', idL: 'Codice stabilimento (IMS)', idP: 'N. licenza (FDA)', vList: 'Elenco', vMap: 'Mappa', mapNote: 'Posizione approssimativa: centro del comune o del CAP; i punti dello stesso comune sono leggermente separati per renderli visibili. Non è l’indirizzo dello stabilimento.', noPos: '{n} aziende non sono sulla mappa (comune non localizzato); restano nell’elenco.', mapHint: 'Tocca un punto per vedere l’azienda.', mapLbl: 'Mappa delle aziende della regione', t: 'Aziende del settore', sub: 'Macelli, caseifici e mangimifici della regione, dai registri ufficiali.', all: 'Tutte', m: 'Macelli', l: 'Caseifici', p: 'Mangimifici', prov: 'Provincia', dep: 'Dipartimento', allProv: 'Tutta la regione', search: 'Cerca per nome o comune', more: 'Mostra altre {n}', none: 'Nessuna azienda con questi filtri.',
      count: '{n} aziende', hid: 'Ci sono inoltre {n} stabilimenti di ditte individuali o comunioni che non mostriamo qui; sono nel registro ufficiale.', hidFr: 'Ci sono inoltre {n} stabilimenti intestati a una persona che non mostriamo qui; sono nell’elenco ufficiale.',
      sp: { B: 'bovini', P: 'suini', O: 'ovini', C: 'caprini', A: 'avicoli', L: 'conigli', E: 'equini', M: 'carne rossa' }, lk: { L: 'latte', Q: 'formaggio' }, kind: { m: 'Macello', l: 'Caseificio', p: 'Mangimificio' }, size: { L: 'grande', S: 'piccolo', V: 'molto piccolo' }, sizeW: 'Dimensione',
      id: { US: 'N. stabilimento', ES: 'N. registro', FR: 'N. riconoscimento', UK: 'N. riconoscimento', IT: 'N. riconoscimento', PL: 'N. veterinario (WNI)' }, siret: 'Scheda dell’azienda (SIRET)', upd: 'Dati scaricati dal registro il {d}.',
      note: { US: 'Macelli: solo quelli sotto ispezione federale (USDA FSIS); quelli con sola ispezione statale non compaiono. Caseifici: stabilimenti di latte di grado A dell’elenco IMS della FDA, che non copre tutti i caseifici. Mangimifici: solo quelli con licenza per mangimi medicati (FDA), una parte dei mangimifici del paese.', ES: 'Macelli e caseifici del registro sanitario (AESAN, RGSEAA) e mangimifici di mangimi composti (MAPA, SILUM). Un macello può comparire per più specie. Mostriamo nome e comune; per altri dati, cercala nel registro con il suo numero.', FR: 'Macelli e caseifici con riconoscimento sanitario CE (elenchi ufficiali della DGAL). L’elenco dei caseifici include anche trasformatori aziendali, che segnaliamo dal nome (GAEC, EARL, ferme…); l’individuazione è approssimativa.', UK: 'Macelli e caseifici riconosciuti dalla Food Standards Agency (Inghilterra e Galles; Scozia e Irlanda del Nord non sono in questo elenco). L’elenco dei caseifici include ogni stabilimento riconosciuto per i prodotti lattiero-caseari (caseifici, confezionatori, grossisti). Non esiste un elenco pubblico dei mangimifici.', IT: 'Macelli e caseifici con riconoscimento sanitario CE del Ministero della Salute (registro degli stabilimenti di origine animale, Reg. 853/2004); l’elenco dei caseifici comprende ogni stabilimento riconosciuto per latte e derivati, anche i centri di raccolta. Le ditte individuali non sono mostrate, solo conteggiate.', PL: 'Macelli e caseifici riconosciuti dall’Ispettorato veterinario polacco (GIW, Reg. 853/2004). L’elenco dei caseifici include punti di raccolta del latte. Sono mostrate solo le società; gli imprenditori individuali (nome di una persona) sono conteggiati ma non mostrati.' }, reg: { US: 'Elenco dell’USDA (FSIS)', ES: 'Registro RGSEAA (AESAN)', FR: 'Elenchi ufficiali della DGAL', UK: 'Stabilimenti riconosciuti (FSA)', IT: 'Registro degli stabilimenti (Ministero della Salute)', PL: 'Stabilimenti riconosciuti (GIW)' } }
  };
  var LINK = { US: ['https://www.fsis.usda.gov/inspection/establishments/meat-poultry-and-egg-product-inspection-directory', 'https://www.fda.gov/food/federal-state-local-tribal-and-territorial-cooperative-human-food-programs/interstate-milk-shippers-list', 'https://animaldrugsatfda.fda.gov/adafda/app/search/public/medicatedFeedPdfByStateName/MedicatedFeedByStateName'], ES: ['https://rgsa-web-aesan.mscbs.es/rgsa/formulario_principal_js.jsp', 'https://servicio.mapama.gob.es/silumpublico/establecimientossrv'], FR: ['https://agriculture.gouv.fr/liste-des-etablissements-agrees-ce-conformement-au-reglement-ce-ndeg8532004-lists-ue-approved'], UK: ['https://data.food.gov.uk/catalog/datasets/1e61736a-2a1a-4c6a-b8b1-e45912ebc8e3'], IT: ['https://www.dati.salute.gov.it/it/dataset/stabilimenti-italiani-gli-alimenti-di-origine-animale/'], PL: ['https://www.wetgiw.gov.pl/handel-eksport-import/listy-zakladow'] };
  var CITE = { US: ['usda_fsis_mpi', 'fda_ims', 'fda_medicated_feed'], ES: ['aesan_rgseaa', 'mapa_es'], FR: ['dgal_agrements'], UK: ['fsa_approved_establishments', 'geonames_postal'], IT: ['salute_stabilimenti_poa', 'geonames_postal'], PL: ['giw_zaklady_zatwierdzone', 'geonames_postal'] };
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
      var meta = [c === 'FR' && r[3] === 'l' && r[4] === 'F' ? H.esc(s.farmTag) : '', H.esc(detail(c, r)), where ? H.esc(where) : ''].filter(Boolean).join(' · ');
      var ext = '<span style="color:var(--text-faint)">' + H.esc((c === 'US' && r[3] === 'l' ? s.idL : c === 'US' && r[3] === 'p' ? s.idP : s.id[c]) + ': ' + r[5]) + (r[6] && c === 'US' ? ' · ' + H.esc(s.sizeW + ': ' + (s.size[r[6]] || r[6])) : '') + '</span>';
      if (c === 'FR' && r[6] && /^\d{14}$/.test(r[6])) ext += ' · <a href="https://annuaire-entreprises.data.gouv.fr/etablissement/' + r[6] + '" rel="noopener">' + H.esc(s.siret) + '</a>';
      return '<li style="padding:8px 0;border-top:1px solid var(--border);list-style:none"><div style="font-weight:700;font-size:14.5px">' + H.esc(r[0]) + '</div><div style="font-size:13px;margin-top:1px">' + meta + '</div><div style="font-size:12px;margin-top:1px">' + ext + '</div></li>';
    }
    function view(id) {
      var st = inst[id]; if (!st) return;
      var s = t(), c = st.c, q = norm(st.q), rows = st.d.rows.filter(function (r) {
        if (st.type !== 'all' && r[3] !== st.type) return false;
        if (st.prov && r[2] !== st.prov) return false;
        if (st.farm && r[3] === 'l' && r[4] === 'F') return false;
        return !q || norm(r[0] + ' ' + r[1]).indexOf(q) >= 0;
      });
      var shown = rows.slice(0, st.limit), left = rows.length - shown.length;
      var vb = document.querySelectorAll('[data-co-view="' + id + '"]'), vi;
      for (vi = 0; vi < vb.length; vi++) { var von = vb[vi].getAttribute('data-co-v') === st.view; vb[vi].setAttribute('aria-pressed', von ? 'true' : 'false'); vb[vi].style.background = von ? 'var(--accent,#2f6b3a)' : 'transparent'; vb[vi].style.color = von ? '#fff' : 'inherit'; }
      var lbox = document.getElementById('co-list-' + id), mbox = document.getElementById('co-map-' + id);
      if (st.view === 'map' && mbox) { if (lbox) lbox.style.display = 'none'; mbox.style.display = 'block'; drawMap(id, rows); }
      else { if (mbox) mbox.style.display = 'none'; if (lbox) lbox.style.display = ''; }
      var html = '<p style="margin:0 0 4px;font-size:13px;color:var(--text-faint)" aria-live="polite">' + H.esc(fill(s.count, { n: H.nf(rows.length, 0) })) + '</p>' +
        (shown.length ? '<ul style="margin:0;padding:0">' + shown.map(function (r) { return row(c, st, r); }).join('') + '</ul>' : '<p class="di-movers-hint">' + H.esc(s.none) + '</p>') +
        (left > 0 ? '<button type="button" data-co-more="' + id + '" style="' + BTN + 'margin-top:8px">' + H.esc(fill(s.more, { n: H.nf(Math.min(left, 30), 0) })) + '</button>' : '');
      var box = document.getElementById('co-list-' + id); if (box) box.innerHTML = html;
      var bs = document.querySelectorAll('[data-co-type="' + id + '"]'), i;
      for (i = 0; i < bs.length; i++) { var on = bs[i].getAttribute('data-co-v') === st.type; bs[i].setAttribute('aria-pressed', on ? 'true' : 'false'); bs[i].style.background = on ? 'var(--accent,#2f6b3a)' : 'transparent'; bs[i].style.color = on ? '#fff' : 'inherit'; }
    }

    var SHAPE = {}, COL = { m: '#c0392b', l: '#2b6cb0', p: '#9a7b12' };
    function shapeOf(c, r) {
      var k = c + '-' + r; if (!SHAPE[k]) SHAPE[k] = H.get('data/companies/shape/' + k + '.json').then(function (d) { return d && d.r ? d : null; }, function () { return null; });
      return SHAPE[k];
    }
    function hash(str) { var h = 2166136261, i; for (i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0) / 4294967296; }
    function proj(c, r, ll, cs, id) {      // x = lon * cos(lat media), y = -lat; Alaska: las islas al este de 180 pasan a longitud negativa
      var lon = ll[1]; if (c === 'US' && r === 'AK' && lon > 0) lon -= 360;
      var a = hash(id) * 6.2832, d = 0.02 + hash(id + 'r') * 0.05;      // separa unos 2-7 km los puntos de un mismo municipio
      return [(lon + Math.cos(a) * d) * cs, -(ll[0] + Math.sin(a) * d * 0.8)];
    }
    function mark(t, x, y, r, extra) {
      x = +x; y = +y;
      if (t === 'l') return '<rect x="' + (x - r) + '" y="' + (y - r) + '" width="' + (2 * r) + '" height="' + (2 * r) + '" ' + extra + '/>';
      if (t === 'p') return '<polygon points="' + x + ',' + (y - r * 1.2) + ' ' + (x + r * 1.1) + ',' + (y + r * 0.85) + ' ' + (x - r * 1.1) + ',' + (y + r * 0.85) + '" ' + extra + '/>';
      return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" ' + extra + '/>';
    }
    function pick(id, i) {
      var st = inst[id]; if (!st) return; st.sel = i; var r = st.d.rows[i], box = document.getElementById('co-sel-' + id);
      if (box) box.innerHTML = r ? '<ul style="margin:0;padding:0">' + row(st.c, st, r) + '</ul>' : '';
      var pts = document.querySelectorAll('#co-map-' + id + ' [data-co-pt]'), k;
      for (k = 0; k < pts.length; k++) { var on = pts[k].getAttribute('data-co-pt') === id + ':' + i, w0 = +pts[k].getAttribute('data-co-sw'); pts[k].setAttribute('stroke-width', on ? w0 * 4 : w0); pts[k].setAttribute('stroke', on ? 'var(--text,#000)' : 'var(--bg,#fff)'); }
    }
    function drawMap(id, rows) {
      var st = inst[id], box = document.getElementById('co-map-' + id), s = t(); if (!st || !box) return;
      var geo = st.d.geo || {}, pts = [], missing = 0, idx = {};
      st.d.rows.forEach(function (r, i) { idx[r[3] + r[5]] = i; });
      shapeOf(st.c, st.r).then(function (sh) {
        if (!inst[id] || inst[id] !== st) return;
        var cs = sh ? sh.c : Math.cos(((st.d.rows.length && Object.keys(geo).length) ? 40 : 40) * Math.PI / 180);
        rows.forEach(function (r) { var g = geo[r[3] + r[5]]; if (!g) { missing++; return; } var p = proj(st.c, st.r, g, cs, r[3] + r[5]); pts.push({ x: p[0], y: p[1], t: r[3], i: idx[r[3] + r[5]] }); });
        var minx = 1e9, miny = 1e9, maxx = -1e9, maxy = -1e9, zoom = (st.prov || st.q) && pts.length;
        if (zoom) pts.forEach(function (p) { minx = Math.min(minx, p.x); maxx = Math.max(maxx, p.x); miny = Math.min(miny, p.y); maxy = Math.max(maxy, p.y); });
        else if (sh) { var b = sh.b, lo = st.c === 'US' && st.r === 'AK'; minx = b[0] * cs; maxx = b[2] * cs; miny = -b[3]; maxy = -b[1]; }
        else pts.forEach(function (p) { minx = Math.min(minx, p.x); maxx = Math.max(maxx, p.x); miny = Math.min(miny, p.y); maxy = Math.max(maxy, p.y); });
        if (!(maxx > minx)) { minx -= 0.3; maxx += 0.3; } if (!(maxy > miny)) { miny -= 0.3; maxy += 0.3; }
        var pad = Math.max(maxx - minx, maxy - miny) * 0.04 + (zoom ? 0.15 : 0), w = maxx - minx + 2 * pad, h = maxy - miny + 2 * pad, rad = Math.max(w, h) * 0.0075;
        var path = '';
        if (sh) path = '<path d="' + sh.r.map(function (ring) { var o = 'M', k; for (k = 0; k < ring.length; k += 2) o += (k ? 'L' : '') + (ring[k] * cs).toFixed(3) + ' ' + (-ring[k + 1]).toFixed(3); return o + 'Z'; }).join('') + '" fill="var(--text-faint,#667)" fill-opacity=".13" stroke="var(--text-faint,#667)" stroke-opacity=".55" stroke-width="' + (Math.max(w, h) / 600).toFixed(4) + '" stroke-linejoin="round"/>';
        var dots = pts.map(function (p) { return mark(p.t, p.x.toFixed(3), p.y.toFixed(3), rad, 'fill="' + COL[p.t] + '" fill-opacity=".85" stroke="var(--bg,#fff)" stroke-width="' + (rad / 4).toFixed(4) + '" data-co-sw="' + (rad / 4).toFixed(4) + '" data-co-pt="' + id + ':' + p.i + '" style="cursor:pointer"'); }).join('');
        var leg = ['m', 'l', 'p'].filter(function (k) { return (st.d.counts || {})[k] > 0; }).map(function (k) {
          return '<span style="display:inline-flex;align-items:center;gap:4px;margin-right:12px;font-size:12px"><svg width="12" height="12" viewBox="-6 -6 12 12" aria-hidden="true">' + mark(k, 0, 0, 4.5, 'fill="' + COL[k] + '"') + '</svg>' + H.esc(s[k]) + '</span>'; }).join('');
        box.innerHTML = '<div style="margin:2px 0 6px">' + leg + '</div>' +
          '<svg viewBox="' + (minx - pad).toFixed(3) + ' ' + (miny - pad).toFixed(3) + ' ' + w.toFixed(3) + ' ' + h.toFixed(3) + '" style="width:100%;max-height:70vh;height:auto;display:block;border:1px solid var(--border);border-radius:8px;background:var(--bg-soft,transparent)" role="img" aria-label="' + H.esc(s.mapLbl + ': ' + pts.length) + '">' + path + dots + '</svg>' +
          '<p class="di-movers-hint" style="margin:6px 0 0;font-size:12px">' + H.esc(s.mapHint + ' ' + s.mapNote) + (missing ? ' ' + H.esc(fill(s.noPos, { n: H.nf(missing, 0) })) : '') + '</p><div id="co-sel-' + id + '" style="margin-top:4px"></div>';
        if (st.sel >= 0) pick(id, st.sel);
      });
    }
    var wired = false;
    function wire() {
      if (wired || !document.addEventListener) return; wired = true;
      document.addEventListener('click', function (e) {
        var b = e.target; while (b && b !== document && !(b.getAttribute && (b.getAttribute('data-co-type') || b.getAttribute('data-co-more') || b.getAttribute('data-co-view') || b.getAttribute('data-co-pt')))) b = b.parentNode;
        if (!b || b === document) return;
        if (b.getAttribute('data-co-pt')) { var pp = b.getAttribute('data-co-pt').split(':'), ps = inst[pp[0]]; if (ps) pick(pp[0], +pp[1]); return; }
        var id = b.getAttribute('data-co-type') || b.getAttribute('data-co-more') || b.getAttribute('data-co-view'), st = inst[id]; if (!st) return;
        if (b.getAttribute('data-co-view')) st.view = b.getAttribute('data-co-v');
        else if (b.getAttribute('data-co-type')) { st.type = b.getAttribute('data-co-v'); st.limit = PAGE; } else st.limit += 30;
        st.sel = -1; view(id);
      });
      document.addEventListener('input', function (e) { var id = e.target && e.target.getAttribute && e.target.getAttribute('data-co-q'); if (id && inst[id]) { inst[id].q = e.target.value; inst[id].limit = PAGE; view(id); } });
      document.addEventListener('change', function (e) { var fid = e.target && e.target.getAttribute && e.target.getAttribute('data-co-farm'); if (fid && inst[fid]) { inst[fid].farm = !!e.target.checked; inst[fid].limit = PAGE; inst[fid].sel = -1; view(fid); return; } var id = e.target && e.target.getAttribute && e.target.getAttribute('data-co-prov'); if (id && inst[id]) { inst[id].prov = +e.target.value; inst[id].limit = PAGE; view(id); } });
    }
    function mod(x) {
      return H.get('data/companies/' + x.c + '-' + x.r + '.json').then(function (d) {
        if (!d || !d.rows || !d.rows.length || !CITE[x.c]) return null;
        var age = (Date.now() - Date.parse(d.updatedAt)) / 86400000; if (!(age >= -1 && age <= MAX_AGE_D)) return null;
        wire();
        var co = ''; try { co = (new URLSearchParams(location.search).get('co') || '').slice(0, 80); } catch (e) { }
        var s = t(), id = 'c' + (++uid), c = x.c, cnt = d.counts || {}, kinds = ['m', 'l', 'p'].filter(function (k) { return cnt[k] > 0; });
        inst[id] = { d: d, c: c, r: x.r, type: 'all', farm: false, prov: 0, q: co, view: 'list', sel: -1, limit: PAGE };
        var tabs = '<button type="button" data-co-type="' + id + '" data-co-v="all" aria-pressed="true" style="' + BTN + '">' + H.esc(s.all) + ' ' + H.nf(d.rows.length, 0) + '</button>' +
          kinds.map(function (k) { return '<button type="button" data-co-type="' + id + '" data-co-v="' + k + '" aria-pressed="false" style="' + BTN + '">' + H.esc(s[k]) + ' ' + H.nf(cnt[k], 0) + '</button>'; }).join('');
        if (kinds.length < 2) tabs = '';
        var sel = d.provinces && d.provinces.length > 1 ? '<label style="font-size:13px;margin-right:10px">' + H.esc(c === 'FR' ? s.dep : c === 'UK' ? s.cty : s.prov) + ' <select data-co-prov="' + id + '" style="font:inherit;font-size:13px;margin-left:4px;max-width:60vw"><option value="0">' + H.esc(s.allProv) + '</option>' +
          d.provinces.map(function (p, i) { return '<option value="' + (i + 1) + '">' + H.esc(p) + '</option>'; }).join('') + '</select></label>' : '';
        var search = d.rows.length > 12 ? '<input type="search" data-co-q="' + id + '" placeholder="' + H.esc(s.search) + '" aria-label="' + H.esc(s.search) + '" style="font:inherit;font-size:13px;padding:4px 8px;border:1px solid var(--border);border-radius:6px;min-width:0;width:min(260px,100%);margin-bottom:6px">' : '';
        var hasFarm = c === 'FR' && d.rows.some(function (r) { return r[3] === 'l' && r[4] === 'F'; });
        var farmBox = hasFarm ? '<label style="display:block;font-size:13px;margin:2px 0 6px"><input type="checkbox" data-co-farm="' + id + '"> ' + H.esc(s.farmHide) + '</label>' : '';
        var hid = 0; Object.keys(d.hidden || {}).forEach(function (k) { hid += d.hidden[k]; });
        var run = ''; try { run = new Date(d.asOf).toLocaleDateString(H.lang(), { day: 'numeric', month: 'long', year: 'numeric' }); } catch (e) { run = d.asOf; }
        var links = LINK[c].map(function (u, i) { return '<a href="' + u + '" rel="noopener">' + H.esc(i === 0 ? s.reg[c] : c === 'US' ? (i === 1 ? 'IMS (FDA)' : s.fdaFeed) : 'SILUM (MAPA)') + '</a>'; }).join(' · ');
        var hasGeo = d.geo && Object.keys(d.geo).length > 0;
        var tog = hasGeo ? '<div style="margin:0 0 6px">' + ['list', 'map'].map(function (v) { return '<button type="button" data-co-view="' + id + '" data-co-v="' + v + '" aria-pressed="' + (v === 'list') + '" style="' + BTN + '">' + H.esc(v === 'list' ? s.vList : s.vMap) + '</button>'; }).join('') + '</div>' : '';
        var chg = ''; if (d.changes && d.changes.length) { var ch = CH[H.lang()] || CH.es, kn = t().kind;
          chg = '<details style="margin:10px 0 0"><summary style="cursor:pointer;font-size:13px">' + H.esc(ch.t) + ' (' + d.changes.length + ')</summary><ul style="margin:6px 0 0;padding:0;list-style:none;font-size:13px">' +
            d.changes.slice(0, 40).map(function (r) { return '<li style="padding:2px 0"><b>' + H.esc(r[1] === 'a' ? ch.a : ch.b) + '</b> ' + H.esc(r[0]) + ' · ' + H.esc(r[3]) + (r[4] ? ' (' + H.esc(r[4]) + ')' : '') + ' · ' + H.esc(kn[r[2]] || '') + '</li>'; }).join('') +
            '</ul><p class="di-movers-hint" style="margin:6px 0 0;font-size:12px">' + H.esc(ch.n) + '</p></details>'; }
        var body = tog + '<div>' + tabs + '</div><div style="margin:2px 0 4px">' + sel + search.replace('<input ', '<input value="' + H.esc(co) + '" ') + '</div>' + farmBox + '<div id="co-list-' + id + '"></div><div id="co-map-' + id + '" style="display:none"></div>' +
          chg + (hid ? '<p class="di-movers-hint" style="margin:10px 0 0;font-size:12px">' + H.esc(fill(c === 'ES' ? s.hid : s.hidFr, { n: H.nf(hid, 0) })) + '</p>' : '') +
          '<p class="di-movers-hint" style="margin:8px 0 0;font-size:12px">' + H.esc(s.note[c] + ' ' + fill(s.upd, { d: run })) + ' ' + links + '</p>';
        var html = H.card(s.t, s.sub, body, CITE[c].map(function (k) { return H.cite(k); }).join(''));
        // se pinta la lista cuando el bloque ya está en la página
        var tries = 0; (function paint() { if (document.getElementById('co-list-' + id)) { view(id); if (co) { var el = document.getElementById('co-list-' + id); if (el && el.scrollIntoView) el.scrollIntoView({ block: 'center' }); } } else if (tries++ < 40) setTimeout(paint, 100); })();
        return html;
      });
    }
    return { T: { es: T.es.t, en: T.en.t, fr: T.fr.t, it: T.it.t }, mod: mod };
  };
})(window);
