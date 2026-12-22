#!/usr/bin/env node
/* Paginas estaticas e indexables de denominaciones de origen (vinos, quesos, otros alimentos y bebidas espirituosas) en es, en, fr e it:
   - un indice por idioma con buscador (js/gi-search.js) y la lista de paises,
   - una pagina por pais con todas sus denominaciones,
   - una pagina por denominacion, solo en los idiomas de GI_DETAIL_LANGS (por defecto es,en: el limite de Cloudflare es de 20.000 ficheros por despliegue).
   URLs: es /denominaciones/<pais>/[<denominacion>/] · en /en/designations/<country>/ · fr /fr/appellations/<pays>/ · it /it/denominazioni/<paese>/ (hreflang reciproco + x-default).
   Todo sale de data/gi/<CC>.json (registro eAmbrosia de la Comision Europea, CC BY 4.0): nombre, DOP/IGP, fecha de registro, expediente, modificaciones y enlaces
   al texto legal y al pliego. Los nombres de pais, de data/app/v1/countries.json. Nada se estima. Escribe tambien data/gi/search.json (indice del buscador) y
   reescribe el bloque marcado gi-pages de sitemap.xml. Se ejecuta desde scripts/build-seo-pages.mjs (antes de seo-gate.mjs). Uso: node scripts/build-gi-pages.mjs */
import fs from 'node:fs';
import vm from 'node:vm';
import { createHash } from 'node:crypto';
import { seoTitle, seoDesc, socialMeta } from './lib_seo.mjs';
const read = f => fs.readFileSync(f, 'utf8'), SITE = 'https://dehesaindex.com';
const hashOf = f => { try { return createHash('sha256').update(read(f)).digest('hex').slice(0, 8); } catch (e) { return 'x'; } };
const BOOT_V = hashOf('js/boot.js'), SHARED_V = hashOf('js/shared.js'), SEARCH_V = hashOf('js/gi-search.js');
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const slugify = s => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
const LG = ['es', 'en', 'fr', 'it'], LOC = { es: 'es-ES', en: 'en-GB', fr: 'fr-FR', it: 'it-IT' };
const DETAIL = (process.env.GI_DETAIL_LANGS || 'es,en').split(',').map(s => s.trim()).filter(l => LG.includes(l));
const ROOT = { es: 'denominaciones', en: 'en/designations', fr: 'fr/appellations', it: 'it/denominazioni' };
const KINDS = ['wine', 'cheese', 'food', 'spirit'];
const CATK = ['meat', 'meatprod', 'fish', 'dairy', 'animal', 'honey', 'fruitveg', 'cereal', 'oil', 'bakery', 'beverage', 'spice', 'other'];
const TY = ['PDO', 'PGI', 'GI'];
const TYPE = { PDO: { es: 'DOP', en: 'PDO', fr: 'AOP', it: 'DOP' }, PGI: { es: 'IGP', en: 'PGI', fr: 'IGP', it: 'IGP' }, GI: { es: 'IG', en: 'GI', fr: 'IG', it: 'IG' } };
const MIN_TOTAL = 5;   // paises con menos denominaciones no tienen pagina propia (siguen en la ficha interactiva)
const CN = {};
for (const c of JSON.parse(read('data/app/v1/countries.json')).countries) CN[c.code] = c.name;
const EXTRA = { CY: { es: 'Chipre', en: 'Cyprus', fr: 'Chypre', it: 'Cipro' }, LU: { es: 'Luxemburgo', en: 'Luxembourg', fr: 'Luxembourg', it: 'Lussemburgo' }, MT: { es: 'Malta', en: 'Malta', fr: 'Malte', it: 'Malta' } };
for (const [c, n] of Object.entries(EXTRA)) CN[c] = CN[c] || n;
const nf = (n, lg) => n.toLocaleString(LOC[lg]);
const ONE = { es: { wine: 'vino', cheese: 'queso', food: 'otro alimento', spirit: 'bebida espirituosa' }, en: { wine: 'wine', cheese: 'cheese', food: 'other food', spirit: 'spirit drink' }, fr: { wine: 'vin', cheese: 'fromage', food: 'autre aliment', spirit: 'spiritueux' }, it: { wine: 'vino', cheese: 'formaggio', food: 'altro alimento', spirit: 'bevanda spiritosa' } };
const P1 = { es: [['vinos', 'vino'], ['quesos', 'queso']], en: [['wines', 'wine'], ['cheeses', 'cheese']], fr: [['vins', 'vin'], ['fromages', 'fromage']], it: [['vini', 'vino'], ['formaggi', 'formaggio']] };
const fix1 = (s, lg) => P1[lg].reduce((a, [pl, si]) => a.replace(new RegExp('(^|[^\\d.,])1 ' + pl + '(?![\\p{L}])', 'u'), '$11 ' + si), s);
const dfmt = (iso, lg) => { const d = new Date(iso + 'T00:00:00Z'); return isNaN(d) ? iso : d.toLocaleDateString(LOC[lg], { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }); };

/* ---------- textos ---------- */
// plural (etiquetas de lista), singular (frase y titulo)
const PROD = {
  es: { kinds: { wine: 'Vinos', cheese: 'Quesos', food: 'Otros alimentos', spirit: 'Bebidas espirituosas' },
    cats: ['Carne fresca', 'Productos cárnicos', 'Pescados y mariscos', 'Leche, mantequilla y otros lácteos', 'Huevos y otros productos animales', 'Miel', 'Frutas y hortalizas', 'Cereales y arroz', 'Aceites y grasas', 'Panadería, dulces y chocolate', 'Bebidas', 'Especias, café y té', 'Otros (sal, lúpulo, flores, lana…)'],
    sing: { wine: 'vino', cheese: 'queso', spirit: 'bebida espirituosa', meat: 'carne fresca', meatprod: 'producto cárnico', fish: 'pescado y marisco', dairy: 'producto lácteo', animal: 'producto de origen animal', honey: 'miel', fruitveg: 'fruta y hortaliza', cereal: 'cereal', oil: 'aceite y grasa', bakery: 'producto de panadería y dulces', beverage: 'bebida', spice: 'especia, café o té', other: 'producto agrícola' } },
  en: { kinds: { wine: 'Wines', cheese: 'Cheeses', food: 'Other foods', spirit: 'Spirit drinks' },
    cats: ['Fresh meat', 'Meat products', 'Fish and seafood', 'Milk, butter and other dairy', 'Eggs and other animal products', 'Honey', 'Fruit and vegetables', 'Cereals and rice', 'Oils and fats', 'Bakery, sweets and chocolate', 'Beverages', 'Spices, coffee and tea', 'Other (salt, hops, flowers, wool…)'],
    sing: { wine: 'wine', cheese: 'cheese', spirit: 'spirit drink', meat: 'fresh meat', meatprod: 'meat product', fish: 'fish and seafood', dairy: 'dairy product', animal: 'animal product', honey: 'honey', fruitveg: 'fruit and vegetables', cereal: 'cereal', oil: 'oil and fat', bakery: 'bakery and sweets', beverage: 'beverage', spice: 'spice, coffee or tea', other: 'agricultural product' } },
  fr: { kinds: { wine: 'Vins', cheese: 'Fromages', food: 'Autres aliments', spirit: 'Spiritueux' },
    cats: ['Viandes fraîches', 'Produits de charcuterie', 'Poissons et fruits de mer', 'Lait, beurre et autres produits laitiers', 'Œufs et autres produits animaux', 'Miel', 'Fruits et légumes', 'Céréales et riz', 'Huiles et graisses', 'Boulangerie, confiserie et chocolat', 'Boissons', 'Épices, café et thé', 'Autres (sel, houblon, fleurs, laine…)'],
    sing: { wine: 'vin', cheese: 'fromage', spirit: 'spiritueux', meat: 'viande fraîche', meatprod: 'produit de charcuterie', fish: 'poisson et fruits de mer', dairy: 'produit laitier', animal: 'produit d’origine animale', honey: 'miel', fruitveg: 'fruits et légumes', cereal: 'céréale', oil: 'huile et graisse', bakery: 'produit de boulangerie et confiserie', beverage: 'boisson', spice: 'épice, café ou thé', other: 'produit agricole' } },
  it: { kinds: { wine: 'Vini', cheese: 'Formaggi', food: 'Altri alimenti', spirit: 'Bevande spiritose' },
    cats: ['Carni fresche', 'Prodotti a base di carne', 'Pesci e frutti di mare', 'Latte, burro e altri latticini', 'Uova e altri prodotti animali', 'Miele', 'Frutta e ortaggi', 'Cereali e riso', 'Oli e grassi', 'Panetteria, dolci e cioccolato', 'Bevande', 'Spezie, caffè e tè', 'Altri (sale, luppolo, fiori, lana…)'],
    sing: { wine: 'vino', cheese: 'formaggio', spirit: 'bevanda spiritosa', meat: 'carne fresca', meatprod: 'prodotto a base di carne', fish: 'pesce e frutti di mare', dairy: 'prodotto lattiero-caseario', animal: 'prodotto di origine animale', honey: 'miele', fruitveg: 'frutta e ortaggi', cereal: 'cereale', oil: 'olio e grasso', bakery: 'prodotto da forno e dolci', beverage: 'bevanda', spice: 'spezie, caffè o tè', other: 'prodotto agricolo' } }
};
for (const l of LG) PROD[l].cat = Object.fromEntries(CATK.map((k, i) => [k, PROD[l].cats[i]]));
const TLONG = {
  es: { PDO: 'denominación de origen protegida', PGI: 'indicación geográfica protegida', GI: 'indicación geográfica' },
  en: { PDO: 'protected designation of origin', PGI: 'protected geographical indication', GI: 'geographical indication' },
  fr: { PDO: 'appellation d’origine protégée', PGI: 'indication géographique protégée', GI: 'indication géographique' },
  it: { PDO: 'denominazione di origine protetta', PGI: 'indicazione geografica protetta', GI: 'indicazione geografica' }
};
const T = {
  es: {
    th: ['Denominación', 'Tipo', 'Protegida desde', 'Texto legal'], thS: ['Denominación', 'Tipo', 'Protegida desde'], legal: 'Texto legal', hubSee: 'Denominaciones de origen por país',
    title: c => 'Denominaciones de origen de ' + c + ': vinos, quesos y más', h1: c => 'Denominaciones de origen de ' + c,
    parts: { wine: (n, p, g) => nf(n, 'es') + ' vinos (' + p + ' DOP y ' + g + ' IGP)', cheese: (n, p, g) => nf(n, 'es') + ' quesos (' + p + ' DOP y ' + g + ' IGP)', food: n => nf(n, 'es') + (n === 1 ? ' otro alimento' : ' otros alimentos'), spirit: n => nf(n, 'es') + (n === 1 ? ' bebida espirituosa' : ' bebidas espirituosas') }, and: ' y ',
    lead: (c, n, list) => c + ' tiene ' + nf(n, 'es') + ' denominaciones de origen protegidas en la UE: ' + list + '. Esta página las lista con su tipo, el año de protección y la ficha de cada una, con su texto legal en el registro eAmbrosia de la Comisión Europea.',
    head: 'En pocas palabras',
    first: (y, nm, k) => 'La más antigua de la lista es «' + nm + '» (protegida desde ' + y + ')' + (k > 1 ? '; ' + nf(k, 'es') + ' denominaciones comparten ese año' : '') + '.',
    recent: (k, y) => nf(k, 'es') + ' denominaciones se protegieron desde ' + y + '.',
    zones: z => 'Para ' + nf(z, 'es') + ' de ellas la ficha interactiva del país dibuja la zona de producción en un mapa; las zonas de las IGP y de algunas DOP van a nivel de unidades administrativas y pueden ser mayores que la real.',
    pdoPgi: 'DOP: vínculo más estrecho con la zona (queso: todo el proceso; vino: toda la uva). IGP: vínculo más flexible (queso: al menos una fase; vino: al menos el 85 % de la uva).',
    open: 'Ver el mapa de cada zona', src: 'Fuente', lic: 'Licencia', fuente: 'Comisión Europea, eAmbrosia (registro de indicaciones geográficas de la UE)', licT: 'CC BY 4.0, © Unión Europea', upd: 'Datos del registro a', note: 'Solo lo que publica el registro; no se añade nada.', metodo: 'metodologia.html', methodology: 'Metodología',
    others: 'Denominaciones de origen en otros países', hubTitle: 'Denominaciones de origen por país: buscador', hubH1: 'Denominaciones de origen por país',
    hubLead: (n, t) => 'Busca entre ' + nf(t, 'es') + ' vinos, quesos, alimentos y bebidas espirituosas con nombre protegido en la UE (DOP e IGP) en ' + n + ' países: elige un país o escribe el nombre, y entra en la ficha de cada denominación.',
    ctry: 'País', count: (c) => KINDS.filter(k => c[k].length).map(k => nf(c[k].length, 'es') + ' ' + (c[k].length === 1 ? ONE.es[k] : PROD.es.kinds[k].toLowerCase())).join(' · '),
    s: { h: 'Buscar una denominación', ph: 'Escribe un nombre: Rioja, Roquefort, jamón…', all: 'Todos los países', allp: 'Todos los productos', allt: 'Todas', res: '{n} resultados', one: '1 resultado', none: 'No hay ninguna denominación con ese nombre. Prueba con menos letras o quita algún filtro.', hint: 'Escribe un nombre o elige un país para ver sus denominaciones.', more: 'Ver más', loading: 'Cargando…', err: 'No se pudo cargar el buscador. Usa la lista de países de abajo.', page: 'Ver la página de', since: 'desde', food: 'Alimentos', noscript: 'El buscador necesita JavaScript. Mientras tanto, elige un país de la lista de abajo.' },
    pickC: 'Elige un país', home: 'Dehesa Index',
    d: {
      grp: 'Grupo reconocido',
      type: 'Tipo', cat: 'Categoría de producto', country: 'País', reg: 'Registrada en la UE', file: 'Expediente', am: 'Modificaciones aprobadas', amLast: 'la última, el', legalT: 'Texto legal', docT: 'Pliego o documento único', docL: 'Ver el documento (registro de la UE)', map: 'Zona de producción', mapL: 'Ver el mapa de la zona', sheet: 'Ficha de la denominación', sheetCap: 'Datos del registro de indicaciones geográficas de la UE',
      lead: (n, tl, ab, c, cat, date) => '«' + n + '» es una ' + tl + ' (' + ab + ') de ' + c + ', en la categoría «' + cat + '». Está registrada en la Unión Europea desde el ' + date + '.',
      mean: 'Qué significa', PDO: 'Una DOP indica que el producto se produce, se transforma y se elabora en la zona delimitada, y que su calidad o sus características se deben esencialmente a ese origen geográfico.', PGI: 'Una IGP indica que al menos una de las fases de producción, transformación o elaboración tiene lugar en la zona delimitada y que el producto tiene una reputación o característica ligada a ella.', GI: 'Una IG indica que la calidad, la reputación u otra característica del producto se atribuye esencialmente a su origen geográfico.',
      about: 'Los datos de esta ficha vienen del registro de indicaciones geográficas de la UE (eAmbrosia). Dehesa Index los reproduce tal cual y no estima nada: para cualquier trámite oficial, consulta el texto legal y el pliego enlazados en la tabla.',
      wineP: ' En los vinos DOP, toda la uva procede de la zona.', wineG: ' En los vinos IGP, al menos el 85 % de la uva procede de la zona.',
      same: (c, cat) => 'Otras denominaciones de ' + c + ' en la categoría «' + cat + '»', moreC: n => 'Ver las ' + nf(n, 'es') + ' denominaciones de', hub: 'Buscar en todas las denominaciones',
      title: (n, ab, p, c) => n + ' (' + ab + '): ' + p + ' de ' + c
    }
  },
  en: {
    th: ['Designation', 'Type', 'Protected since', 'Legal text'], thS: ['Designation', 'Type', 'Protected since'], legal: 'Legal text', hubSee: 'Designations of origin by country',
    title: c => 'Designations of origin in ' + c + ': wines, cheeses and more', h1: c => 'Designations of origin in ' + c,
    parts: { wine: (n, p, g) => nf(n, 'en') + ' wines (' + p + ' PDO and ' + g + ' PGI)', cheese: (n, p, g) => nf(n, 'en') + ' cheeses (' + p + ' PDO and ' + g + ' PGI)', food: n => nf(n, 'en') + (n === 1 ? ' other food' : ' other foods'), spirit: n => nf(n, 'en') + (n === 1 ? ' spirit drink' : ' spirit drinks') }, and: ' and ',
    lead: (c, n, list) => c + ' has ' + nf(n, 'en') + ' designations of origin protected in the EU: ' + list + '. This page lists them with their type, the year of protection and a page for each, with its legal text in the European Commission’s eAmbrosia register.',
    head: 'In brief',
    first: (y, nm, k) => 'The oldest on the list is “' + nm + '” (protected since ' + y + ')' + (k > 1 ? '; ' + nf(k, 'en') + ' designations share that year' : '') + '.',
    recent: (k, y) => nf(k, 'en') + ' designations have been protected since ' + y + '.',
    zones: z => 'For ' + nf(z, 'en') + ' of them the country’s interactive profile draws the production area on a map; PGI areas and some PDO areas are at the level of administrative units and may be larger than the real area.',
    pdoPgi: 'PDO: closest link to the area (cheese: the whole process; wine: all the grapes). PGI: looser link (cheese: at least one stage; wine: at least 85% of the grapes).',
    open: 'See the map of each area', src: 'Source', lic: 'Licence', fuente: 'European Commission, eAmbrosia (EU geographical indications register)', licT: 'CC BY 4.0, © European Union', upd: 'Register data as of', note: 'Only what the register publishes; nothing is added.', metodo: 'metodologia.html', methodology: 'Methodology',
    others: 'Designations of origin in other countries', hubTitle: 'Designations of origin by country: search', hubH1: 'Designations of origin by country',
    hubLead: (n, t) => 'Search ' + nf(t, 'en') + ' wines, cheeses, foods and spirit drinks with a name protected in the EU (PDO and PGI) across ' + n + ' countries: pick a country or type a name, then open the page of each designation.',
    ctry: 'Country', count: (c) => KINDS.filter(k => c[k].length).map(k => nf(c[k].length, 'en') + ' ' + (c[k].length === 1 ? ONE.en[k] : PROD.en.kinds[k].toLowerCase())).join(' · '),
    s: { h: 'Find a designation', ph: 'Type a name: Rioja, Roquefort, ham…', all: 'All countries', allp: 'All products', allt: 'All', res: '{n} results', one: '1 result', none: 'No designation has that name. Try fewer letters or remove a filter.', hint: 'Type a name or pick a country to see its designations.', more: 'Show more', loading: 'Loading…', err: 'The search could not be loaded. Use the list of countries below.', page: 'Open the page for', since: 'since', food: 'Foods', noscript: 'The search needs JavaScript. Meanwhile, pick a country from the list below.' },
    pickC: 'Pick a country', home: 'Dehesa Index',
    d: {
      grp: 'Recognised producer group',
      type: 'Type', cat: 'Product category', country: 'Country', reg: 'Registered in the EU', file: 'File number', am: 'Approved amendments', amLast: 'the latest on', legalT: 'Legal text', docT: 'Product specification or single document', docL: 'Open the document (EU register)', map: 'Production area', mapL: 'See the area on the map',
      sheet: 'Designation file', sheetCap: 'Data from the EU geographical indications register',
      lead: (n, tl, ab, c, cat, date) => '“' + n + '” is a ' + tl + ' (' + ab + ') from ' + c + ' in the category “' + cat + '”. It has been registered in the European Union since ' + date + '.',
      mean: 'What it means', PDO: 'A PDO means that the product is produced, processed and prepared in the defined area, and that its quality or characteristics are essentially due to that geographical origin.', PGI: 'A PGI means that at least one of the stages of production, processing or preparation takes place in the defined area and that the product has a reputation or characteristic linked to it.', GI: 'A GI means that the quality, reputation or other characteristic of the product is essentially attributable to its geographical origin.',
      about: 'The data on this page come from the EU register of geographical indications (eAmbrosia). Dehesa Index reproduces them as they are and estimates nothing: for any official procedure, check the legal text and the product specification linked in the table.',
      wineP: ' For PDO wines, all the grapes come from the area.', wineG: ' For PGI wines, at least 85% of the grapes come from the area.',
      same: (c, cat) => 'Other designations from ' + c + ' in the category “' + cat + '”', moreC: n => 'See all ' + nf(n, 'en') + ' designations in', hub: 'Search all designations',
      title: (n, ab, p, c) => n + ' (' + ab + '): ' + p + ' from ' + c
    }
  },
  fr: {
    th: ['Appellation', 'Type', 'Protégée depuis', 'Texte légal'], thS: ['Appellation', 'Type', 'Protégée depuis'], legal: 'Texte légal', hubSee: 'Appellations d’origine par pays',
    title: c => 'Appellations d’origine : ' + c + ', vins, fromages et plus', h1: c => 'Appellations d’origine : ' + c,
    parts: { wine: (n, p, g) => nf(n, 'fr') + ' vins (' + p + ' AOP et ' + g + ' IGP)', cheese: (n, p, g) => nf(n, 'fr') + ' fromages (' + p + ' AOP et ' + g + ' IGP)', food: n => nf(n, 'fr') + (n === 1 ? ' autre aliment' : ' autres aliments'), spirit: n => nf(n, 'fr') + ' spiritueux' }, and: ' et ',
    lead: (c, n, list) => c + ' compte ' + nf(n, 'fr') + ' appellations d’origine protégées dans l’UE : ' + list + '. Cette page les liste avec leur type, l’année de protection et une fiche pour chacune, avec son texte légal dans le registre eAmbrosia de la Commission européenne.',
    head: 'En bref',
    first: (y, nm, k) => 'La plus ancienne de la liste est « ' + nm + ' » (protégée depuis ' + y + ')' + (k > 1 ? ' ; ' + nf(k, 'fr') + ' appellations partagent cette année' : '') + '.',
    recent: (k, y) => nf(k, 'fr') + ' appellations sont protégées depuis ' + y + '.',
    zones: z => 'Pour ' + nf(z, 'fr') + ' d’entre elles, la fiche interactive du pays dessine l’aire de production sur une carte ; les aires des IGP et de certaines AOP sont à l’échelle d’unités administratives et peuvent être plus grandes que l’aire réelle.',
    pdoPgi: 'AOP : lien le plus étroit avec la zone (fromage : tout le processus ; vin : tout le raisin). IGP : lien plus souple (fromage : au moins une étape ; vin : au moins 85 % du raisin).',
    open: 'Voir la carte de chaque aire', src: 'Source', lic: 'Licence', fuente: 'Commission européenne, eAmbrosia (registre des indications géographiques de l’UE)', licT: 'CC BY 4.0, © Union européenne', upd: 'Données du registre au', note: 'Uniquement ce que publie le registre ; rien n’est ajouté.', metodo: 'metodologia.html', methodology: 'Méthodologie',
    others: 'Appellations d’origine dans d’autres pays', hubTitle: 'Appellations d’origine par pays : recherche', hubH1: 'Appellations d’origine par pays',
    hubLead: (n, t) => 'Cherchez parmi ' + nf(t, 'fr') + ' vins, fromages, aliments et spiritueux au nom protégé dans l’UE (AOP et IGP) dans ' + n + ' pays : choisissez un pays ou tapez un nom, puis ouvrez la fiche de chaque appellation.',
    ctry: 'Pays', count: (c) => KINDS.filter(k => c[k].length).map(k => nf(c[k].length, 'fr') + ' ' + (c[k].length === 1 ? ONE.fr[k] : PROD.fr.kinds[k].toLowerCase())).join(' · '),
    s: { h: 'Chercher une appellation', ph: 'Tapez un nom : Roquefort, Rioja, jambon…', all: 'Tous les pays', allp: 'Tous les produits', allt: 'Toutes', res: '{n} résultats', one: '1 résultat', none: 'Aucune appellation ne porte ce nom. Essayez avec moins de lettres ou retirez un filtre.', hint: 'Tapez un nom ou choisissez un pays pour voir ses appellations.', more: 'Voir plus', loading: 'Chargement…', err: 'La recherche n’a pas pu être chargée. Utilisez la liste des pays ci-dessous.', page: 'Ouvrir la page de', since: 'depuis', food: 'Aliments', noscript: 'La recherche nécessite JavaScript. En attendant, choisissez un pays dans la liste ci-dessous.' },
    pickC: 'Choisissez un pays', home: 'Dehesa Index',
    d: {
      grp: 'Groupement reconnu',
      type: 'Type', cat: 'Catégorie de produit', country: 'Pays', reg: 'Enregistrée dans l’UE', file: 'Numéro de dossier', am: 'Modifications approuvées', amLast: 'la dernière le', legalT: 'Texte légal', docT: 'Cahier des charges ou document unique', docL: 'Ouvrir le document (registre de l’UE)', map: 'Aire de production', mapL: 'Voir l’aire sur la carte', sheet: 'Fiche de l’appellation', sheetCap: 'Données du registre des indications géographiques de l’UE',
      lead: (n, tl, ab, c, cat, date) => '« ' + n + ' » est une ' + tl + ' (' + ab + ') enregistrée dans l’Union européenne depuis le ' + date + '. Pays : ' + c + '. Catégorie : « ' + cat + ' ».',
      mean: 'Ce que cela signifie', PDO: 'Une AOP signifie que le produit est produit, transformé et élaboré dans l’aire délimitée, et que sa qualité ou ses caractéristiques sont dues essentiellement à cette origine géographique.', PGI: 'Une IGP signifie qu’au moins une des étapes de production, de transformation ou d’élaboration a lieu dans l’aire délimitée et que le produit a une réputation ou une caractéristique qui lui est liée.', GI: 'Une IG signifie que la qualité, la réputation ou une autre caractéristique du produit est attribuable essentiellement à son origine géographique.',
      about: 'Les données de cette fiche proviennent du registre des indications géographiques de l’UE (eAmbrosia). Dehesa Index les reproduit telles quelles et n’estime rien : pour toute démarche officielle, consultez le texte légal et le cahier des charges liés dans le tableau.',
      wineP: ' Pour les vins AOP, tout le raisin provient de l’aire.', wineG: ' Pour les vins IGP, au moins 85 % du raisin provient de l’aire.',
      same: (c, cat) => 'Autres appellations (' + c + ') dans la catégorie « ' + cat + ' »', moreC: n => 'Voir les ' + nf(n, 'fr') + ' appellations :', hub: 'Chercher parmi toutes les appellations',
      title: (n, ab, p, c) => n + ' (' + ab + ') : ' + p + ' — ' + c
    }
  },
  it: {
    th: ['Denominazione', 'Tipo', 'Protetta dal', 'Testo legale'], thS: ['Denominazione', 'Tipo', 'Protetta dal'], legal: 'Testo legale', hubSee: 'Denominazioni di origine per paese',
    title: c => 'Denominazioni di origine: ' + c + ', vini, formaggi e altro', h1: c => 'Denominazioni di origine: ' + c,
    parts: { wine: (n, p, g) => nf(n, 'it') + ' vini (' + p + ' DOP e ' + g + ' IGP)', cheese: (n, p, g) => nf(n, 'it') + ' formaggi (' + p + ' DOP e ' + g + ' IGP)', food: n => nf(n, 'it') + (n === 1 ? ' altro alimento' : ' altri alimenti'), spirit: n => nf(n, 'it') + (n === 1 ? ' bevanda spiritosa' : ' bevande spiritose') }, and: ' e ',
    lead: (c, n, list) => c + ' ha ' + nf(n, 'it') + ' denominazioni di origine protette nell’UE: ' + list + '. Questa pagina le elenca con il tipo, l’anno di protezione e una scheda per ciascuna, con il testo legale nel registro eAmbrosia della Commissione europea.',
    head: 'In breve',
    first: (y, nm, k) => 'La più antica dell’elenco è «' + nm + '» (protetta dal ' + y + ')' + (k > 1 ? '; ' + nf(k, 'it') + ' denominazioni condividono quell’anno' : '') + '.',
    recent: (k, y) => nf(k, 'it') + ' denominazioni sono protette dal ' + y + ' in poi.',
    zones: z => 'Per ' + nf(z, 'it') + ' di esse la scheda interattiva del paese disegna la zona di produzione su una mappa; le zone delle IGP e di alcune DOP sono a livello di unità amministrative e possono essere più grandi di quella reale.',
    pdoPgi: 'DOP: legame più stretto con la zona (formaggio: tutto il processo; vino: tutta l’uva). IGP: legame più flessibile (formaggio: almeno una fase; vino: almeno l’85% dell’uva).',
    open: 'Vedi la mappa di ogni zona', src: 'Fonte', lic: 'Licenza', fuente: 'Commissione europea, eAmbrosia (registro delle indicazioni geografiche dell’UE)', licT: 'CC BY 4.0, © Unione europea', upd: 'Dati del registro al', note: 'Solo ciò che pubblica il registro; non si aggiunge nulla.', metodo: 'metodologia.html', methodology: 'Metodologia',
    others: 'Denominazioni di origine in altri paesi', hubTitle: 'Denominazioni di origine per paese: ricerca', hubH1: 'Denominazioni di origine per paese',
    hubLead: (n, t) => 'Cerca tra ' + nf(t, 'it') + ' vini, formaggi, alimenti e bevande spiritose con nome protetto nell’UE (DOP e IGP) in ' + n + ' paesi: scegli un paese o scrivi un nome, poi apri la scheda di ogni denominazione.',
    ctry: 'Paese', count: (c) => KINDS.filter(k => c[k].length).map(k => nf(c[k].length, 'it') + ' ' + (c[k].length === 1 ? ONE.it[k] : PROD.it.kinds[k].toLowerCase())).join(' · '),
    s: { h: 'Cerca una denominazione', ph: 'Scrivi un nome: Chianti, Parmigiano, prosciutto…', all: 'Tutti i paesi', allp: 'Tutti i prodotti', allt: 'Tutte', res: '{n} risultati', one: '1 risultato', none: 'Nessuna denominazione ha questo nome. Prova con meno lettere o togli un filtro.', hint: 'Scrivi un nome o scegli un paese per vedere le sue denominazioni.', more: 'Mostra altre', loading: 'Caricamento…', err: 'Non è stato possibile caricare la ricerca. Usa l’elenco dei paesi qui sotto.', page: 'Apri la pagina di', since: 'dal', food: 'Alimenti', noscript: 'La ricerca richiede JavaScript. Nel frattempo, scegli un paese dall’elenco qui sotto.' },
    pickC: 'Scegli un paese', home: 'Dehesa Index',
    d: {
      grp: 'Gruppo riconosciuto',
      type: 'Tipo', cat: 'Categoria di prodotto', country: 'Paese', reg: 'Registrata nell’UE', file: 'Numero di fascicolo', am: 'Modifiche approvate', amLast: 'l’ultima il', legalT: 'Testo legale', docT: 'Disciplinare o documento unico', docL: 'Apri il documento (registro UE)', map: 'Zona di produzione', mapL: 'Vedi la zona sulla mappa', sheet: 'Scheda della denominazione', sheetCap: 'Dati del registro delle indicazioni geografiche dell’UE',
      lead: (n, tl, ab, c, cat, date) => '«' + n + '» è una ' + tl + ' (' + ab + ') registrata nell’Unione europea dal ' + date + '. Paese: ' + c + '. Categoria: «' + cat + '».',
      mean: 'Che cosa significa', PDO: 'Una DOP indica che il prodotto è ottenuto, trasformato ed elaborato nella zona delimitata e che la sua qualità o le sue caratteristiche sono dovute essenzialmente a quell’origine geografica.', PGI: 'Una IGP indica che almeno una delle fasi di produzione, trasformazione o elaborazione avviene nella zona delimitata e che il prodotto ha una reputazione o una caratteristica legata a essa.', GI: 'Una IG indica che la qualità, la reputazione o un’altra caratteristica del prodotto è attribuibile essenzialmente alla sua origine geografica.',
      about: 'I dati di questa scheda provengono dal registro delle indicazioni geografiche dell’UE (eAmbrosia). Dehesa Index li riporta così come sono e non stima nulla: per qualsiasi pratica ufficiale, consulta il testo legale e il disciplinare collegati nella tabella.',
      wineP: ' Per i vini DOP, tutta l’uva proviene dalla zona.', wineG: ' Per i vini IGP, almeno l’85% dell’uva proviene dalla zona.',
      same: (c, cat) => 'Altre denominazioni (' + c + ') nella categoria «' + cat + '»', moreC: n => 'Vedi le ' + nf(n, 'it') + ' denominazioni:', hub: 'Cerca tra tutte le denominazioni',
      title: (n, ab, p, c) => n + ' (' + ab + '): ' + p + ' — ' + c
    }
  }
};

/* ---------- datos ---------- */
const index = JSON.parse(read('data/gi/index.json'));
const countries = [];
for (const cc of Object.keys(index.countries)) {
  if (!CN[cc]) continue;
  let d; try { d = JSON.parse(read('data/gi/' + cc + '.json')); } catch (e) { continue; }
  let geo = {}; try { geo = JSON.parse(read('data/gi/' + cc + '-geo.json')).areas || {}; } catch (e) { /* sin zonas */ }
  const by = {}; let total = 0;
  for (const k of KINDS) { by[k] = (d[k] || []).filter(g => g.s && g.id); total += by[k].length; }
  if (total < MIN_TOTAL) continue;
  const all = KINDS.flatMap(k => by[k].map(g => Object.assign(g, { kind: k, p: k === 'food' ? (g.k || 'other') : k })));
  countries.push({ cc, ...by, all, zones: all.filter(g => g.f && geo[g.f]).length, geo, gen: String(d.generatedAt || '').slice(0, 10), slug: Object.fromEntries(LG.map(l => [l, slugify(CN[cc][l])])) });
}
countries.sort((a, b) => b.all.length - a.all.length || a.cc.localeCompare(b.cc));
const genAll = countries.reduce((m, c) => c.gen > m ? c.gen : m, '');

const urlC = (lg, c) => SITE + '/' + ROOT[lg] + '/' + (c ? c.slug[lg] + '/' : '');
const urlD = (lg, c, g) => urlC(lg, c) + g.s + '/';
const upOf = (lg, depth) => '../'.repeat((lg === 'es' ? 1 : 2) + depth);
const alts = fn => LG.slice().sort().map(l => '<link rel="alternate" hreflang="' + l + '" href="' + fn(l) + '">').join('\n') + '\n<link rel="alternate" hreflang="x-default" href="' + fn('en') + '">';
const altsD = (c, g) => DETAIL.slice().sort().map(l => '<link rel="alternate" hreflang="' + l + '" href="' + urlD(l, c, g) + '">').join('\n') + '\n<link rel="alternate" hreflang="x-default" href="' + urlD(DETAIL.includes('en') ? 'en' : DETAIL[0], c, g) + '">';
const head = (lg, title, desc, url, al, ld, up, extra) => `<!doctype html>
<html lang="${lg}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1"><meta name="referrer" content="strict-origin-when-cross-origin">
<title>${esc(title)}</title>
<meta name="description" content="${esc(seoDesc(desc))}">
<link rel="canonical" href="${url}">
${al}
<meta property="og:type" content="website"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(seoDesc(desc))}"><meta property="og:url" content="${url}"><meta property="og:site_name" content="Dehesa Index">${socialMeta(lg)}
<link rel="icon" href="${up}assets/favicon-32.png" sizes="32x32"><link rel="apple-touch-icon" href="${up}assets/icon-192.png">
<link rel="stylesheet" href="${up}css/fonts.css">
<link rel="stylesheet" href="${up}css/style.css">
<script type="application/ld+json">${JSON.stringify(ld)}</script>
</head>
<body>
<div id="di-nav-root"></div>
<main class="di-page">
  <article class="di-main di-content-narrow">
`;
const foot = (lg, up, extra) => `  </article>
</main>
<div id="di-footer-root"></div>
<script src="${up}js/boot.js?v=${BOOT_V}" data-lang="${lg}"></script>
<script src="${up}js/shared.js?v=${SHARED_V}"></script>
${extra || ''}<script src="${up}js/boot.js?v=${BOOT_V}" data-init="informacion"></script>
</body>
</html>
`;
const crumbs = items => ({ '@type': 'BreadcrumbList', itemListElement: items.map((x, i) => ({ '@type': 'ListItem', position: i + 1, name: x[0], item: x[1] })) });
const nm = g => (g.n || []).join(' / ');
const cnt = (list, ty) => list.filter(g => g.t === ty).length;
const sortL = (a, lg) => a.slice().sort((x, y) => nm(x).localeCompare(nm(y), LOC[lg]));

// ---- Precio de referencia en la ficha (solo cuando el dato es del mismo pais y producto; nunca se presenta como precio de la denominacion) ----
const readJ = f => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { return null; } };
const WINE = readJ('data/wine-prices.json'), PEU = readJ('data/prices/latest/eu.json');
const obsOf = id => ((PEU && PEU.observations) || []).find(o => o.product === id && typeof o.value === 'number');
const n2 = (n, lg) => n.toLocaleString(LOC[lg], { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const monthL = (ym, lg) => { const m = /^(\d{4})-(\d{2})/.exec(ym || ''); return m ? new Date(Date.UTC(+m[1], +m[2] - 1, 1)).toLocaleDateString(LOC[lg], { month: 'long', year: 'numeric', timeZone: 'UTC' }) : ym; };
const PR = {
  es: { h: 'Precio de referencia', cap: 'Precios de mercado del producto, no de esta denominación', white: 'Vino blanco a granel', red: 'Vino tinto a granel', wk: 'media nacional, semana ', mo: 'media nacional, ', rawMilk: 'Leche cruda de vaca pagada al productor (materia prima)', oil: 'Aceite de oliva virgen extra, media nacional', wineEs: 'El boletín del MAPA no detalla la denominación: es el precio medio nacional del vino a granel, no el de esta denominación.', wineFr: 'FranceAgriMer publica el precio medio por tipo de vino (con AOP o con IGP), no por denominación, y con varios meses de retraso.', oilN: 'Precio semanal medio nacional en España; no distingue denominación.', milkN: 'Es el precio de la materia prima, no el del queso. Precio mensual medio en España.', src: 'Fuente', more: 'Ver el histórico y la comparación', ud: '€/hl', u100: '€/100 kg', aop: 'con AOP', igp: 'con IGP' },
  en: { h: 'Reference price', cap: 'Market prices for the product, not for this designation', white: 'White wine, bulk', red: 'Red wine, bulk', wk: 'national average, week ', mo: 'national average, ', rawMilk: 'Raw cow’s milk paid to producers (raw material)', oil: 'Extra virgin olive oil, national average', wineEs: 'The MAPA bulletin does not break prices down by designation: this is the national average bulk wine price, not the price of this designation.', wineFr: 'FranceAgriMer publishes the average price by wine type (with PDO or with PGI), not by designation, and several months late.', oilN: 'Weekly national average price in Spain; it does not distinguish designations.', milkN: 'This is the price of the raw material, not of the cheese. Monthly average price in Spain.', src: 'Source', more: 'See history and comparison', ud: '€/hl', u100: '€/100 kg', aop: 'with PDO', igp: 'with PGI' }
};
PR.fr = PR.en; PR.it = PR.en;
const PRICEP = { oil: { es: 'precios/oliva/', en: 'en/prices/olive-oil/', fr: 'fr/prix/huile-olive/', it: 'it/prezzi/olio-oliva/' }, milk: { es: 'precios/leche/', en: 'en/prices/milk/', fr: 'fr/prix/lait/', it: 'it/prezzi/latte/' } };
function priceBlock(g, c, lg, rootUp) {
  const L = PR[lg]; const rows = []; let note = '', srcName = '', link = '';
  const row = (label, scope, val) => rows.push('<tr><th scope="row" style="text-align:left;padding:8px 6px;font-weight:600;width:42%">' + esc(label) + '<br><span style="font-weight:400;font-size:12px;color:var(--muted,#5b6b60)">' + esc(scope) + '</span></th><td style="padding:8px 6px">' + esc(val) + '</td></tr>');
  if (g.kind === 'wine' && c.cc === 'ES' && WINE && WINE.es && WINE.es.weeks && WINE.es.weeks.length) {
    const w = WINE.es.weeks[WINE.es.weeks.length - 1];
    if (typeof w.white === 'number') row(L.white, L.wk + w.week, n2(w.white, lg) + ' ' + L.ud);
    if (typeof w.red === 'number') row(L.red, L.wk + w.week, n2(w.red, lg) + ' ' + L.ud);
    note = L.wineEs; srcName = WINE.es.source && WINE.es.source.name; link = rootUp + 'precios.html?tab=vino';
  } else if (g.kind === 'wine' && c.cc === 'FR' && WINE && WINE.fr && WINE.fr.series) {
    const sfx = g.t === 'PDO' ? 'aop' : 'igp', S = WINE.fr.series;
    for (const col of ['white', 'red']) { const a = S[col + '.' + sfx]; const last = a && a[a.length - 1]; if (last) row(L[col], L.mo + monthL(last[0], lg) + ' · ' + L[sfx], n2(last[1], lg) + ' ' + L.ud); }
    note = L.wineFr; srcName = WINE.fr.source && WINE.fr.source.name; link = rootUp + 'precios.html?tab=vino';
  } else if (g.kind === 'food' && g.p === 'oil' && c.cc === 'ES') {
    const o = obsOf('oliva'); if (o) { row(L.oil, dfmt(o.observationDate, lg), n2(o.value, lg) + ' ' + L.u100); note = L.oilN; srcName = 'Comisión Europea, Agri-food Data Portal'; link = rootUp + PRICEP.oil[lg]; }
  } else if (g.kind === 'cheese' && c.cc === 'ES') {
    const o = obsOf('leche'); if (o) { row(L.rawMilk, monthL(o.observationDate, lg), n2(o.value, lg) + ' ' + L.u100); note = L.milkN; srcName = 'Comisión Europea, Milk Market Observatory'; link = rootUp + PRICEP.milk[lg]; }
  }
  if (!rows.length) return '';
  return '    <h2 style="font-size:17px;margin:18px 0 6px">' + esc(L.h) + '</h2>\n    <div class="di-card" style="padding:6px 16px;overflow-x:auto;margin-bottom:8px"><table style="border-collapse:collapse;width:100%;min-width:320px;font-size:14px"><caption style="text-align:left;font-size:12px;padding:8px 6px;color:var(--muted,#5b6b60)">' + esc(L.cap) + '</caption><tbody>' + rows.join('') + '</tbody></table></div>\n    <p class="di-movers-hint">' + esc(note) + (srcName ? ' ' + esc(L.src) + ': ' + esc(srcName) + '.' : '') + ' <a href="' + esc(link) + '">' + esc(L.more) + '</a></p>\n';
}
const safeUrl = u => u && /^https:\/\//.test(u) ? u : null;
const docUrl = g => g.dc ? 'https://webgate.ec.europa.eu/eambrosia-api/api/v1/attachments/' + g.dc : null;

/* ---------- pagina de pais ---------- */
const rowsOf = (lg, c, t, list, hasDetail) => list.map(g => {
  const link = safeUrl(g.u);
  const name = hasDetail ? '<a href="' + g.s + '/">' + esc(nm(g)) + '</a>' : esc(nm(g));
  return '<tr id="' + esc(g.s) + '"><th scope="row" style="text-align:left;padding:8px 6px;font-weight:600">' + name + '</th><td style="padding:8px 6px">' + esc((TYPE[g.t] || TYPE.GI)[lg]) + '</td><td style="text-align:right;padding:8px 6px">' + (g.y || '–') + '</td>' +
    (hasDetail ? '' : '<td style="padding:8px 6px">' + (link ? '<a href="' + esc(link) + '" rel="noopener">' + esc(t.legal) + '</a>' : '–') + '</td>') + '</tr>';
}).join('');
const tableOf = (lg, t, c, list, hasDetail) => '<div class="di-card" style="padding:6px 16px;overflow-x:auto;margin-bottom:12px"><table style="border-collapse:collapse;width:100%;min-width:420px;font-size:14px"><thead><tr>' +
  (hasDetail ? t.thS : t.th).map((h, i) => '<th scope="col" style="text-align:' + (i === 2 ? 'right' : 'left') + ';padding:8px 6px;font-size:11px">' + esc(h) + '</th>').join('') + '</tr></thead><tbody>' + rowsOf(lg, c, t, sortL(list, lg), hasDetail) + '</tbody></table></div>';

/* ---------- pagina de denominacion ---------- */
/* Region de la denominacion (ES/FR/IT): enlace a la pagina de region y a otras denominaciones de la misma region. Solo si la region consta en los datos y su pagina existe. */
const REGN = (() => { try { const w = {}; vm.runInNewContext(fs.readFileSync('js/region-names.js', 'utf8'), { window: w }); return w.DehesaRegionNames || {}; } catch (e) { return {}; } })();
const REGROOT = { es: 'regiones', en: 'en/regions', fr: 'fr/regions', it: 'it/regioni' }, LIDX = { en: 0, es: 1, fr: 2, it: 3 };
const slugR = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/ß/g, 'ss').replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const RT = { es: { h: 'Región', pre: 'Zona de producción en', other: 'Otras denominaciones de', prof: 'Perfil agrario de' }, en: { h: 'Region', pre: 'Production area in', other: 'Other designations in', prof: 'Farm profile of' }, fr: { h: 'Région', pre: 'Zone de production en', other: 'Autres appellations en', prof: 'Profil agricole de' }, it: { h: 'Regione', pre: 'Zona di produzione in', other: 'Altre denominazioni in', prof: 'Profilo agricolo di' } };
function regionBlock(g, c, lg, up) {
  if (!Array.isArray(g.r) || !g.r.length || !REGN[c.cc]) return '';
  const t = RT[lg]; let h = '';
  for (const r of g.r.slice(0, 3)) {
    const raw = REGN[c.cc][r]; if (!raw) continue; const a = raw.split('|'), rn = a[LIDX[lg]] || a[0], slug = slugR(rn);
    const csr = { ES: ['spain', 'espana', 'espagne', 'spagna'], FR: ['france', 'francia', 'france', 'francia'], IT: ['italy', 'italia', 'italie', 'italia'] }[c.cc]; if (!csr) continue;
    const dir = REGROOT[lg] + '/' + csr[LIDX[lg]] + '/' + slug + '/'; if (!fs.existsSync(dir + 'index.html')) continue;
    const others = sortL(c.all.filter(x => x !== g && x.t === g.t && Array.isArray(x.r) && x.r.includes(r)), lg).slice(0, 8);
    h += '    <h2 style="font-size:17px;margin:18px 0 6px">' + esc(t.h) + ': ' + esc(rn) + '</h2>\n    <p><a href="' + up + dir + '">' + esc(t.prof + ' ' + rn) + '</a>' + (others.length ? ' · ' + esc(t.other + ' ' + rn) + ': ' + others.map(x => '<a href="../' + x.s + '/">' + esc(nm(x)) + '</a>').join(' · ') : '') + '</p>\n';
  }
  return h;
}
/* ---- Descarga abierta en CSV (data/gi/csv/<PAIS>.csv y all.csv): lista de denominaciones del registro eAmbrosia (CC BY 4.0), con su fuente ---- */
const CSVT = { es: { a: 'Descargar la lista en CSV', n: 'Datos abiertos: CC BY 4.0, © Unión Europea (eAmbrosia). Cita: Dehesa Index con la fuente original.' }, en: { a: 'Download the list as CSV', n: 'Open data: CC BY 4.0, © European Union (eAmbrosia). Please cite Dehesa Index with the original source.' }, fr: { a: 'Télécharger la liste en CSV', n: 'Données ouvertes : CC BY 4.0, © Union européenne (eAmbrosia). Merci de citer Dehesa Index et la source d’origine.' }, it: { a: 'Scarica l’elenco in CSV', n: 'Dati aperti: CC BY 4.0, © Unione europea (eAmbrosia). Citare Dehesa Index e la fonte originale.' } };
const csvLink = (lg, up, cc) => '    <p class="di-movers-hint"><a href="' + up + 'data/gi/csv/' + cc + '.csv" download>' + esc(CSVT[lg].a) + ' (' + cc + ')</a> · ' + esc(CSVT[lg].n) + '</p>\n';
/* Cifras anuales del MAPA por denominacion (solo Espana: aceites, quesos, mieles, arroces). Se copian tal cual; nada se estima. */
const MAPA = readJ('data/gi/ES-mapa.json');
const MP = {
  es: { h: 'Cifras del sector (MAPA)', cap: y => 'Año ' + y + '. Datos que publica el Ministerio de Agricultura, Pesca y Alimentación para esta denominación.', src: 'Fuente', u: { ha: 'ha', t: 't', kg: 'kg', m: 'M€' },
    L: { ha: 'Superficie inscrita', farmers: 'Agricultores inscritos', mills: 'Almazaras o industrias inscritas', packers: 'Envasadoras o comercializadoras', prot_t: 'Producto protegido', sold_kg: 'Comercializado en total', value_m: 'Valor económico', farms: 'Explotaciones ganaderas inscritas', dairies: 'Queserías', prot_kg: 'Producto protegido', hives: 'Colmenas inscritas', producers: 'Productores inscritos' } },
  en: { h: 'Sector figures (MAPA)', cap: y => 'Year ' + y + '. Figures published by Spain’s Ministry of Agriculture, Fisheries and Food for this designation.', src: 'Source', u: { ha: 'ha', t: 't', kg: 'kg', m: 'M EUR' },
    L: { ha: 'Registered area', farmers: 'Registered farmers', mills: 'Registered mills or processors', packers: 'Packers and marketers', prot_t: 'Protected product', sold_kg: 'Total marketed', value_m: 'Economic value', farms: 'Registered livestock farms', dairies: 'Dairies', prot_kg: 'Protected product', hives: 'Registered hives', producers: 'Registered producers' } }
};
const MU = { ha: 'ha', prot_t: 't', sold_kg: 'kg', value_m: 'm', prot_kg: 'kg' };
function mapaBlock(g, c, lg, up) {
  if (c.cc !== 'ES' || !MAPA || !MAPA.items || !MAPA.items[g.f]) return '';
  const t = MP[lg] || MP.en, it = MAPA.items[g.f], order = ['ha', 'hives', 'farmers', 'producers', 'farms', 'mills', 'dairies', 'packers', 'prot_t', 'prot_kg', 'sold_kg', 'value_m'];
  const rows = order.filter(k => it[k] != null).map(k => '<tr><th scope="row" style="text-align:left;padding:8px 6px;font-weight:600">' + esc(t.L[k]) + '</th><td style="padding:8px 6px;text-align:right">' + esc(nf(it[k], lg === 'es' ? 'es' : 'en') + (MU[k] ? ' ' + t.u[MU[k]] : '')) + '</td></tr>');
  if (rows.length < 2) return '';
  return '    <h2 style="font-size:17px;margin:18px 0 6px">' + esc(t.h) + '</h2>\n    <div class="di-card" style="padding:6px 16px;overflow-x:auto;margin-bottom:12px"><table style="border-collapse:collapse;width:100%;min-width:320px;font-size:14px"><caption style="text-align:left;font-size:12px;padding:8px 6px;color:var(--muted,#5b6b60)">' + esc(t.cap(MAPA.year)) + '</caption><tbody>' + rows.join('') + '</tbody></table></div>\n    <p class="di-movers-hint">' + esc(t.src) + ': <a href="' + esc(MAPA.source.url) + '" rel="noopener">' + esc(MAPA.source.name) + '</a></p>\n';
}
function baseTitle(lg, c, g) {
  const t = T[lg], dt = t.d, P = PROD[lg], cname = CN[c.cc][lg], ab = (TYPE[g.t] || TYPE.GI)[lg], sing = P.sing[g.p] || P.sing[g.kind] || '', name = nm(g);
  let title = seoTitle(dt.title(name, ab, sing, cname));
  if (title.length > 65) title = seoTitle(dt.title(name, ab, sing, cname).split(/ [:—-] /)[0].replace(/ \(([A-Z]{2,4})\)$/, '') + ' (' + ab + ')');
  if (title.length > 65) { const n1 = (g.n[0] || name); title = seoTitle(n1.length > 58 ? n1.slice(0, 57).replace(/\s+\S*$/, '') + '… (' + ab + ')' : n1 + ' (' + ab + ')'); }
  return title;
}
const DUP = new Map(), DUPC = new Map();   // cuantas fichas comparten titulo (en total y dentro del mismo pais)
function detailPage(lg, c, g) {
  const t = T[lg], dt = t.d, P = PROD[lg], cname = CN[c.cc][lg], url = urlD(lg, c, g), up = upOf(lg, 2);
  const ab = (TYPE[g.t] || TYPE.GI)[lg], tl = TLONG[lg][g.t] || TLONG[lg].GI;
  const catLabel = g.kind === 'food' ? P.cat[g.p] : P.kinds[g.kind];
  const sing = P.sing[g.p] || P.sing[g.kind] || '';
  const name = nm(g);
  const date = g.d ? dfmt(g.d, lg) : (g.y ? String(g.y) : '');
  const lead = dt.lead(name, tl, ab, cname, catLabel, date || '–');
  const meaning = dt[g.t] + (g.kind === 'wine' && g.t === 'PDO' ? dt.wineP : g.kind === 'wine' && g.t === 'PGI' ? dt.wineG : '');
  let title = baseTitle(lg, c, g);
  const rows = [];
  const R = (k, v) => v ? rows.push('<tr><th scope="row" style="text-align:left;padding:8px 6px;font-weight:600;width:42%">' + esc(k) + '</th><td style="padding:8px 6px">' + v + '</td></tr>') : 0;
  R(dt.type, esc(ab + ' · ' + tl));
  R(dt.cat, esc(catLabel));
  R(dt.country, '<a href="../">' + esc(cname) + '</a>');
  R(dt.reg, esc(date));
  R(dt.file, g.f ? esc(g.f) : '');
  if (g.am) R(dt.am, esc(String(g.am)) + (g.m ? ' (' + esc(dt.amLast + ' ' + dfmt(g.m, lg)) + ')' : ''));
  if (g.g && g.g.n) R(dt.grp, '<strong>' + esc(g.g.n) + '</strong>' + (g.g.a ? '<br>' + esc(g.g.a) : '') + (g.g.u ? '<br><a href="https://' + esc(g.g.u) + '" rel="noopener">' + esc(g.g.u.replace(/^www\./, '').split('/')[0]) + '</a>' : ''));
  if (safeUrl(g.u)) R(dt.legalT, '<a href="' + esc(g.u) + '" rel="noopener">' + esc(t.legal) + '</a>');
  if (docUrl(g)) R(dt.docT, '<a href="' + esc(docUrl(g)) + '" rel="noopener">' + esc(dt.docL) + '</a>');
  if (g.f && c.geo[g.f]) R(dt.map, '<a href="' + up + 'paises.html?c=' + c.cc + '">' + esc(dt.mapL) + '</a>');
  // hermanas: misma categoria en el mismo pais; ventana alfabetica alrededor de esta (estable, sin azar)
  let pool = c.all.filter(x => x.p === g.p);
  if (pool.length < 4) pool = c.all.filter(x => x.kind === g.kind);
  if (pool.length < 4) pool = c.all;
  pool = sortL(pool, lg);
  const i = pool.indexOf(g), sib = [];
  for (let k = 1; sib.length < Math.min(10, pool.length - 1) && k <= pool.length; k++) {
    const a = pool[(i + k) % pool.length], b = pool[(i - k + pool.length * 2) % pool.length];
    if (a !== g && !sib.includes(a)) sib.push(a);
    if (sib.length < 10 && b !== g && !sib.includes(b)) sib.push(b);
  }
  const sibs = sortL(sib, lg);
  // nombres repetidos (el mismo en varios paises, o dos registros en el mismo pais): titulo y descripcion propios, para que no compitan entre si
  const dupKey = lg + '|' + title;
  let desc = lead;
  if ((DUP.get(dupKey) || 0) > 1) {
    const all = (DUPC.get(lg + '|' + title + '|' + c.cc) || 0) > 1, extra = all && g.f ? g.f : cname;
    const tail = ' (' + ab + ', ' + extra + ')', max = 65 - tail.length;
    const base = name.length > max ? name.slice(0, max - 1).replace(/\s+\S*$/, '') + '…' : name;
    title = seoTitle(base + tail);
    if (all && g.f) desc = g.f + ' · ' + lead;
  }
  const ld = { '@context': 'https://schema.org', '@graph': [
    { '@type': 'WebPage', name: title.replace(/ \| Dehesa Index$/, ''), description: seoDesc(desc), url, inLanguage: lg, dateModified: c.gen || genAll, isAccessibleForFree: true, license: 'https://creativecommons.org/licenses/by/4.0/', isBasedOn: 'https://ec.europa.eu/agriculture/eambrosia/geographical-indications-register/', about: { '@type': 'Thing', name, description: tl + ' (' + ab + ') · ' + catLabel + ' · ' + cname }, publisher: { '@type': 'Organization', name: 'Dehesa Index', url: SITE } },
    crumbs([[t.home, SITE + '/'], [t.hubSee, urlC(lg)], [cname, urlC(lg, c)], [name, url]])] };
  let h = head(lg, title, desc, url, altsD(c, g), ld, up);
  h += '    <div class="di-page-head"><h1>' + esc(name) + ' <span class="di-gi-tag di-gi-' + esc(g.t) + '" style="font-size:13px;vertical-align:middle">' + esc(ab) + '</span></h1><p>' + esc(lead) + '</p></div>\n';
  h += '    <h2 style="font-size:17px;margin:18px 0 6px">' + esc(dt.sheet) + '</h2>\n    <div class="di-card" style="padding:6px 16px;overflow-x:auto;margin-bottom:12px"><table style="border-collapse:collapse;width:100%;min-width:320px;font-size:14px"><caption style="text-align:left;font-size:12px;padding:8px 6px;color:var(--muted,#5b6b60)">' + esc(dt.sheetCap) + '</caption><tbody>' + rows.join('') + '</tbody></table></div>\n';
  h += priceBlock(g, c, lg, up);
  h += mapaBlock(g, c, lg, up);
  h += '    <h2 style="font-size:17px;margin:18px 0 6px">' + esc(dt.mean) + '</h2>\n    <p>' + esc(meaning) + '</p>\n    <p class="di-movers-hint">' + esc(dt.about) + '</p>\n';
  if (sibs.length) h += '    <h2 style="font-size:17px;margin:18px 0 6px">' + esc(dt.same(cname, catLabel)) + '</h2>\n    <p>' + sibs.map(x => '<a href="../' + x.s + '/">' + esc(nm(x)) + '</a>').join(' · ') + '</p>\n';
  h += regionBlock(g, c, lg, up);
  h += '    <p style="margin:16px 0"><a class="di-btn-gold-solid" href="../">' + esc(dt.moreC(c.all.length) + ' ' + cname) + ' →</a> <a href="../../" style="margin-left:12px">' + esc(dt.hub) + '</a></p>\n';
  h += '    <p class="di-movers-hint">' + esc(t.src) + ': <a href="https://ec.europa.eu/agriculture/eambrosia/geographical-indications-register/" rel="noopener">' + esc(t.fuente) + '</a> · ' + esc(t.lic) + ': ' + esc(t.licT) + ' · ' + esc(t.upd) + ' ' + (c.gen || genAll) + '. ' + esc(t.note) + ' <a href="' + up + t.metodo + '">' + esc(t.methodology) + '</a></p>\n';
  h += foot(lg, up);
  return h;
}

/* ---------- salida ---------- */
const out = [], urls = [];
// ---- Novedades del registro: ultimas registradas, ultimas modificadas y solicitudes en tramite (solo lo que publica eAmbrosia) ----
const NEWS = { es: 'novedades', en: 'news', fr: 'nouveautes', it: 'novita' };
const NW = {
  es: { title: 'Novedades del registro de denominaciones de origen', h1: 'Novedades del registro de denominaciones de origen', lead: (r, m, p) => 'Las últimas denominaciones de origen e indicaciones geográficas registradas en la Unión Europea, las modificaciones aprobadas más recientes y las ' + p + ' solicitudes que siguen en trámite. Se actualiza cada semana con el registro oficial eAmbrosia; Dehesa Index no añade nada.',
    reg: 'Últimas denominaciones registradas', mod: 'Últimas modificaciones aprobadas', pen: 'Solicitudes en trámite', penNote: 'Todavía no están protegidas: son solicitudes presentadas o publicadas para oposiciones. Solo se muestran países con página en Dehesa Index.', th: ['Denominación', 'País', 'Tipo', 'Registrada'], thM: ['Denominación', 'País', 'Última modificación', 'Aprobadas'], thP: ['Denominación', 'País', 'Tipo', 'Estado', 'Fecha'], APPLIED: 'Solicitada', PUBLISHED: 'Publicada para oposiciones', home: 'Dehesa Index', hubS: 'Buscar en todas las denominaciones', src: 'Fuente', fuente: 'Comisión Europea, eAmbrosia (registro de indicaciones geográficas de la UE)', lic: 'Licencia', licT: 'CC BY 4.0, © Unión Europea', upd: 'Datos del registro a ', more: 'más en el listado completo', shown: n => 'Se muestran las ' + n + ' más recientes.' },
  en: { title: 'Designations of origin register: latest changes', h1: 'Designations of origin register: latest changes', lead: (r, m, p) => 'The latest designations of origin and geographical indications registered in the European Union, the most recent approved amendments and the ' + p + ' applications still pending. Updated every week from the official eAmbrosia register; Dehesa Index adds nothing.',
    reg: 'Latest registered designations', mod: 'Latest approved amendments', pen: 'Applications in progress', penNote: 'These are not protected yet: they are applications filed or published for opposition. Only countries with a page on Dehesa Index are shown.', th: ['Designation', 'Country', 'Type', 'Registered'], thM: ['Designation', 'Country', 'Latest amendment', 'Approved'], thP: ['Designation', 'Country', 'Type', 'Status', 'Date'], APPLIED: 'Applied', PUBLISHED: 'Published for opposition', home: 'Dehesa Index', hubS: 'Search all designations', src: 'Source', fuente: 'European Commission, eAmbrosia (EU geographical indications register)', lic: 'Licence', licT: 'CC BY 4.0, © European Union', upd: 'Register data as of ', more: 'more in the full list', shown: n => 'The ' + n + ' most recent are shown.' },
  fr: { title: 'Registre des appellations d’origine : dernières nouveautés', h1: 'Registre des appellations d’origine : dernières nouveautés', lead: (r, m, p) => 'Les dernières appellations d’origine et indications géographiques enregistrées dans l’Union européenne, les modifications approuvées les plus récentes et les ' + p + ' demandes encore en cours. Mis à jour chaque semaine à partir du registre officiel eAmbrosia ; Dehesa Index n’ajoute rien.',
    reg: 'Dernières appellations enregistrées', mod: 'Dernières modifications approuvées', pen: 'Demandes en cours', penNote: 'Elles ne sont pas encore protégées : ce sont des demandes déposées ou publiées pour opposition. Seuls les pays ayant une page sur Dehesa Index sont affichés.', th: ['Appellation', 'Pays', 'Type', 'Enregistrée'], thM: ['Appellation', 'Pays', 'Dernière modification', 'Approuvées'], thP: ['Appellation', 'Pays', 'Type', 'Statut', 'Date'], APPLIED: 'Demandée', PUBLISHED: 'Publiée pour opposition', home: 'Dehesa Index', hubS: 'Rechercher dans toutes les appellations', src: 'Source', fuente: 'Commission européenne, eAmbrosia (registre des indications géographiques de l’UE)', lic: 'Licence', licT: 'CC BY 4.0, © Union européenne', upd: 'Données du registre au ', more: 'plus dans la liste complète', shown: n => 'Les ' + n + ' plus récentes sont affichées.' },
  it: { title: 'Registro delle denominazioni di origine: ultime novità', h1: 'Registro delle denominazioni di origine: ultime novità', lead: (r, m, p) => 'Le ultime denominazioni di origine e indicazioni geografiche registrate nell’Unione europea, le modifiche approvate più recenti e le ' + p + ' domande ancora in corso. Aggiornato ogni settimana dal registro ufficiale eAmbrosia; Dehesa Index non aggiunge nulla.',
    reg: 'Ultime denominazioni registrate', mod: 'Ultime modifiche approvate', pen: 'Domande in corso', penNote: 'Non sono ancora protette: sono domande presentate o pubblicate per opposizione. Sono mostrati solo i paesi con una pagina su Dehesa Index.', th: ['Denominazione', 'Paese', 'Tipo', 'Registrata'], thM: ['Denominazione', 'Paese', 'Ultima modifica', 'Approvate'], thP: ['Denominazione', 'Paese', 'Tipo', 'Stato', 'Data'], APPLIED: 'Presentata', PUBLISHED: 'Pubblicata per opposizione', home: 'Dehesa Index', hubS: 'Cerca in tutte le denominazioni', src: 'Fonte', fuente: 'Commissione europea, eAmbrosia (registro delle indicazioni geografiche dell’UE)', lic: 'Licenza', licT: 'CC BY 4.0, © Unione europea', upd: 'Dati del registro al ', more: 'altro nell’elenco completo', shown: n => 'Sono mostrate le ' + n + ' più recenti.' }
};
const PEND = (readJ('data/gi/pending.json') || {}).items || [];
const N_SHOW = 30, N_PEND = 60;
function newsPage(lg) {
  const t = NW[lg], T0 = T[lg], hasDetail = DETAIL.includes(lg), up = upOf(lg, 1), url = urlC(lg) + NEWS[lg] + '/';
  const all = countries.flatMap(c => c.all.map(g => ({ c, g })));
  const cl = c => '<a href="../' + c.slug[lg] + '/">' + esc(CN[c.cc][lg]) + '</a>';
  const nameCell = ({ c, g }) => hasDetail ? '<a href="../' + c.slug[lg] + '/' + g.s + '/">' + esc(nm(g)) + '</a>' : '<a href="../' + c.slug[lg] + '/#' + g.s + '">' + esc(nm(g)) + '</a>';
  const tbl = (head, rows) => '<div class="di-card" style="padding:6px 16px;overflow-x:auto;margin-bottom:12px"><table style="border-collapse:collapse;width:100%;min-width:320px;font-size:14px"><thead><tr>' + head.map(h => '<th scope="col" style="text-align:left;padding:8px 6px">' + esc(h) + '</th>').join('') + '</tr></thead><tbody>' + rows.map(r => '<tr>' + r.map(x => '<td style="padding:8px 6px">' + x + '</td>').join('') + '</tr>').join('') + '</tbody></table></div>';
  const byDate = key => all.filter(x => x.g[key]).sort((a, b) => b.g[key].localeCompare(a.g[key]) || nm(a.g).localeCompare(nm(b.g))).slice(0, N_SHOW);
  const regRows = byDate('d').map(x => [nameCell(x), cl(x.c), esc(TYPE[x.g.t][lg]), esc(dfmt(x.g.d, lg))]);
  const modRows = byDate('m').map(x => [nameCell(x), cl(x.c), esc(dfmt(x.g.m, lg)), esc(String(x.g.am || ''))]);
  const penAll = PEND.filter(x => countries.some(c => c.cc === x.c));
  const penRows = penAll.slice(0, N_PEND).map(x => { const c = countries.find(c => c.cc === x.c); return [esc(x.n.join(' / ')), cl(c), esc(TYPE[x.t][lg]), esc(t[x.st]), esc(dfmt(x.p || x.a || '', lg))]; });
  const desc = t.lead(0, 0, nf(penAll.length, lg));
  const ld = { '@context': 'https://schema.org', '@graph': [{ '@type': 'CollectionPage', name: t.h1, description: desc, url, inLanguage: lg, dateModified: genAll, isBasedOn: 'https://ec.europa.eu/agriculture/eambrosia/geographical-indications-register/', license: 'https://creativecommons.org/licenses/by/4.0/' }, crumbs([[t.home, SITE + '/'], [T0.hubSee, urlC(lg)], [t.h1, url]])] };
  let h = head(lg, seoTitle(t.title), desc, url, alts(l2 => urlC(l2) + NEWS[l2] + '/'), ld, up);
  h += '    <div class="di-page-head"><h1>' + esc(t.h1) + '</h1><p>' + esc(desc) + '</p></div>\n';
  h += '    <h2 style="font-size:17px;margin:18px 0 6px">' + esc(t.reg) + '</h2>\n    <p class="di-movers-hint">' + esc(t.shown(N_SHOW)) + '</p>\n    ' + tbl(t.th, regRows) + '\n';
  h += '    <h2 style="font-size:17px;margin:18px 0 6px">' + esc(t.mod) + '</h2>\n    <p class="di-movers-hint">' + esc(t.shown(N_SHOW)) + '</p>\n    ' + tbl(t.thM, modRows) + '\n';
  if (penRows.length) h += '    <h2 style="font-size:17px;margin:18px 0 6px">' + esc(t.pen) + ' (' + nf(penAll.length, lg) + ')</h2>\n    <p class="di-movers-hint">' + esc(t.penNote) + (penAll.length > N_PEND ? ' ' + esc(t.shown(N_PEND)) : '') + '</p>\n    ' + tbl(t.thP, penRows) + '\n';
  h += '    <p style="margin:16px 0"><a class="di-btn-gold-solid" href="../">' + esc(t.hubS) + ' →</a></p>\n';
  h += '    <p class="di-movers-hint">' + esc(t.src) + ': <a href="https://ec.europa.eu/agriculture/eambrosia/geographical-indications-register/" rel="noopener">' + esc(t.fuente) + '</a> · ' + esc(t.lic) + ': ' + esc(t.licT) + ' · ' + esc(t.upd + genAll) + '.</p>\n';
  h += foot(lg, up);
  out.push([url.replace(SITE + '/', ''), h]); urls.push(url);
}

const searchItems = [];
const csList = countries.map(c => c.cc);
for (const c of countries) for (const g of c.all) searchItems.push([g.n[0], (g.tr && g.tr[0]) || '', csList.indexOf(c.cc), g.p, Math.max(0, TY.indexOf(g.t)), g.y || 0, g.s]);
searchItems.sort((a, b) => a[0].localeCompare(b[0], 'en'));
for (const lg of DETAIL) for (const c of countries) for (const g of c.all) { const k = lg + '|' + baseTitle(lg, c, g); DUP.set(k, (DUP.get(k) || 0) + 1); DUPC.set(k + '|' + c.cc, (DUPC.get(k + '|' + c.cc) || 0) + 1); }
for (const lg of LG) {
  const t = T[lg], hasDetail = DETAIL.includes(lg), P = PROD[lg];
  for (const c of countries) {
    const cname = CN[c.cc][lg], url = urlC(lg, c), up = upOf(lg, 1), n = c.all.length;
    const list = fix1(KINDS.filter(k => c[k].length).map(k => t.parts[k](c[k].length, cnt(c[k], 'PDO'), cnt(c[k], 'PGI'))).reduce((s, x, i, a) => s + (i === 0 ? '' : i === a.length - 1 ? t.and : ', ') + x, ''), lg);
    const desc = t.lead(cname, n, list);
    const title = seoTitle(t.title(cname));
    const ld = { '@context': 'https://schema.org', '@graph': [
      { '@type': 'Dataset', name: t.h1(cname), description: desc, url, inLanguage: lg, isAccessibleForFree: true, license: 'https://creativecommons.org/licenses/by/4.0/', dateModified: c.gen || genAll, creator: { '@type': 'Organization', name: 'Dehesa Index', url: SITE }, isBasedOn: 'https://ec.europa.eu/agriculture/eambrosia/geographical-indications-register/', spatialCoverage: { '@type': 'Place', name: cname } },
      crumbs([[t.home, SITE + '/'], [t.hubSee, urlC(lg)], [cname, url]])] };
    let h = head(lg, title, desc, url, alts(l2 => urlC(l2, c)), ld, up);
    h += '    <div class="di-page-head"><h1>' + esc(t.h1(cname)) + '</h1><p>' + esc(desc) + '</p></div>\n';
    const ys = c.all.filter(g => g.y).map(g => g.y), B = [];
    if (ys.length >= 3) {
      const y0 = Math.min(...ys), first = c.all.filter(g => g.y === y0);
      B.push(t.first(y0, nm(sortL(first, lg)[0]), first.length));
      const r = ys.filter(y => y >= 2010).length; if (r >= 2) B.push(t.recent(r, 2010));
    }
    if (c.zones >= 3) B.push(t.zones(c.zones));
    if (B.length >= 2) h += '    <h2 style="font-size:17px;margin:18px 0 6px">' + esc(t.head) + '</h2>\n    <p>' + B.map(esc).join(' ') + '</p>\n';
    h += '    <p class="di-movers-hint" style="margin:-4px 0 8px">' + esc(t.pdoPgi) + '</p>\n';
    for (const k of KINDS) {
      if (!c[k].length) continue;
      h += '    <h2 id="k-' + k + '" style="font-size:17px;margin:18px 0 6px">' + esc(P.kinds[k]) + ' (' + nf(c[k].length, lg) + ')</h2>\n';
      if (k !== 'food') { h += '    ' + tableOf(lg, t, c, c[k], hasDetail) + '\n'; continue; }
      for (const ck of CATK) {
        const sub = c.food.filter(g => (g.k || 'other') === ck); if (!sub.length) continue;
        h += '    <h3 id="c-' + ck + '" style="font-size:15px;margin:14px 0 6px">' + esc(P.cat[ck]) + ' (' + nf(sub.length, lg) + ')</h3>\n    ' + tableOf(lg, t, c, sub, hasDetail) + '\n';
      }
    }
    h += '    <p style="margin:16px 0"><a class="di-btn-gold-solid" href="' + up + 'paises.html?c=' + c.cc + '">' + esc(t.open + ' · ' + cname) + ' →</a></p>\n';
    h += '    <p class="di-movers-hint">' + esc(t.src) + ': <a href="https://ec.europa.eu/agriculture/eambrosia/geographical-indications-register/" rel="noopener">' + esc(t.fuente) + '</a> · ' + esc(t.lic) + ': ' + esc(t.licT) + ' · ' + esc(t.upd) + ' ' + (c.gen || genAll) + '. ' + esc(t.note) + ' <a href="' + up + t.metodo + '">' + esc(t.methodology) + '</a></p>\n';
    h += '    <h2 style="font-size:17px;margin-top:22px">' + esc(t.others) + '</h2>\n    <p>' + countries.filter(x => x !== c).map(x => '<a href="../' + x.slug[lg] + '/">' + esc(CN[x.cc][lg]) + '</a>').join(' · ') + ' · <a href="../">' + esc(t.hubSee) + '</a></p>\n';
    h += csvLink(lg, up, c.cc);
    h += foot(lg, up);
    out.push([url.replace(SITE + '/', ''), h]); urls.push(url);
    if (hasDetail) for (const g of c.all) { out.push([urlD(lg, c, g).replace(SITE + '/', ''), detailPage(lg, c, g)]); urls.push(urlD(lg, c, g)); }
  }
  // indice del idioma, con buscador
  const url = urlC(lg), up = upOf(lg, 0), total = countries.reduce((s, c) => s + c.all.length, 0), desc = t.hubLead(countries.length, total), title = seoTitle(t.hubTitle), s = t.s;
  const cfg = { up, root: ROOT[lg], detail: hasDetail, lg, loc: LOC[lg], T: s, ty: { PDO: TYPE.PDO[lg], PGI: TYPE.PGI[lg], GI: TYPE.GI[lg] },
    cs: countries.map(c => [c.cc, CN[c.cc][lg], c.slug[lg]]), kinds: P.kinds, cats: P.cat, catk: CATK, tyList: TY };
  const ld = { '@context': 'https://schema.org', '@graph': [{ '@type': 'CollectionPage', name: t.hubH1, description: desc, url, inLanguage: lg, hasPart: countries.map(c => ({ '@type': 'WebPage', name: t.h1(CN[c.cc][lg]), url: urlC(lg, c) })) }, crumbs([[t.home, SITE + '/'], [t.hubH1, url]])] };
  let h = head(lg, title, desc, url, alts(l2 => urlC(l2)), ld, up);
  h += '    <div class="di-page-head"><h1>' + esc(t.hubH1) + '</h1><p>' + esc(desc) + '</p></div>\n';
  h += '    <section class="di-card" id="gi-search" style="padding:14px 18px;margin:12px 0 18px"><h2 style="font-size:17px;margin:0 0 10px">' + esc(s.h) + '</h2>\n' +
    '      <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center"><input type="search" id="gi-q" class="di-gi-q" style="margin-left:0;flex:1 1 240px;min-width:0" placeholder="' + esc(s.ph) + '" aria-label="' + esc(s.h) + '" autocomplete="off">' +
    '<select id="gi-c" class="di-compare-select" aria-label="' + esc(t.ctry) + '" style="max-width:200px"><option value="">' + esc(s.all) + '</option>' + countries.map(c => '<option value="' + c.cc + '">' + esc(CN[c.cc][lg] + ' (' + nf(c.all.length, lg) + ')') + '</option>').join('') + '</select>' +
    '<select id="gi-p" class="di-compare-select" aria-label="' + esc(s.allp) + '" style="max-width:240px"><option value="">' + esc(s.allp) + '</option><option value="wine">' + esc(P.kinds.wine) + '</option><option value="cheese">' + esc(P.kinds.cheese) + '</option><option value="spirit">' + esc(P.kinds.spirit) + '</option><option value="food">' + esc(s.food) + '</option>' + CATK.map(k => '<option value="' + k + '">· ' + esc(P.cat[k]) + '</option>').join('') + '</select></div>\n' +
    '      <div id="gi-t" class="di-gi-filters" style="margin:8px 0 0"></div>\n      <p class="di-movers-hint" id="gi-n" role="status" aria-live="polite" style="margin:10px 0 6px">' + esc(s.hint) + '</p>\n      <ul class="di-gi-list" id="gi-res" style="columns:1"></ul>\n      <button type="button" class="di-gi-more" id="gi-more" hidden>' + esc(s.more) + '</button>\n' +
    '      <noscript><p class="di-movers-hint">' + esc(s.noscript) + '</p></noscript>\n    </section>\n';
  h += '    <p style="margin:0 0 14px"><a href="' + NEWS[lg] + '/">' + esc(NW[lg].h1) + ' →</a></p>\n';
  h += '    <h2 style="font-size:17px;margin:18px 0 6px">' + esc(t.pickC) + '</h2>\n    <ul>\n' + countries.map(c => '      <li><a href="' + c.slug[lg] + '/">' + esc(CN[c.cc][lg]) + '</a> — ' + esc(t.count(c)) + '</li>').join('\n') + '\n    </ul>\n';
  h += '    <p class="di-movers-hint">' + esc(t.src) + ': <a href="https://ec.europa.eu/agriculture/eambrosia/geographical-indications-register/" rel="noopener">' + esc(t.fuente) + '</a> · ' + esc(t.lic) + ': ' + esc(t.licT) + ' · <a href="' + up + t.metodo + '">' + esc(t.methodology) + '</a></p>\n';
  h += '    <script type="application/json" id="gi-cfg">' + JSON.stringify(cfg).replace(/</g, '\\u003c') + '</script>\n';
  h += csvLink(lg, up, 'all').replace(' (all)', '');
  h += foot(lg, up, '<script src="' + up + 'js/gi-search.js?v=' + SEARCH_V + '" defer></script>\n');
  out.push([url.replace(SITE + '/', ''), h]); urls.push(url);
}

for (const lg of LG) newsPage(lg);
for (const lg of LG) fs.rmSync(ROOT[lg], { recursive: true, force: true });
for (const [p, h] of out) { fs.mkdirSync(p, { recursive: true }); fs.writeFileSync(p + 'index.html', h); }
fs.writeFileSync('data/gi/pages.json', JSON.stringify({ schemaVersion: 1, detail: DETAIL, c: Object.fromEntries(countries.map(c => [c.cc, Object.fromEntries(LG.map(l => [l, ROOT[l] + '/' + c.slug[l] + '/']))])) }));
{
  const q = v => { v = String(v == null ? '' : v); return /[",\n;]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
  const HDR = ['country', 'category', 'name', 'type', 'registered', 'last_amendment', 'region_codes', 'producer_group', 'producer_group_web', 'eambrosia_file_no', 'page_url', 'source'];
  const KN = { wine: 'wine', cheese: 'cheese', food: 'food', spirit: 'spirit drink' };
  fs.mkdirSync('data/gi/csv', { recursive: true });
  const rowsOf = c => ['wine', 'cheese', 'food', 'spirit'].flatMap(k => (c[k] || []).map(g => [c.cc, KN[k], nm(g), g.t, g.d || (g.y ? String(g.y) : ''), g.m || '', (g.r || []).join(' '), g.g ? g.g.n : '', g.g && g.g.u ? 'https://' + g.g.u : '', g.f || '', urlD('en', c, g), 'European Commission, eAmbrosia (CC BY 4.0)']));
  const all = [];
  for (const c of countries) { const r = rowsOf(c); all.push(...r); fs.writeFileSync('data/gi/csv/' + c.cc + '.csv', '\ufeff' + [HDR, ...r].map(x => x.map(q).join(',')).join('\n') + '\n'); }
  fs.writeFileSync('data/gi/csv/all.csv', '\ufeff' + [HDR, ...all].map(x => x.map(q).join(',')).join('\n') + '\n');
}
fs.writeFileSync('data/gi/search.json', JSON.stringify({ schemaVersion: 1, generatedAt: new Date().toISOString().replace(/\.\d+Z$/, 'Z'), cs: csList, ty: TY, items: searchItems }));
let sm = read('sitemap.xml'); const A = '  <!-- gi-pages:start -->', Z = '  <!-- gi-pages:end -->';
const block = A + '\n' + urls.sort().map(u => '  <url><loc>' + u + '</loc></url>').join('\n') + '\n' + Z;
if (sm.includes(A)) sm = sm.replace(new RegExp(A + '[\\s\\S]*?' + Z), block); else sm = sm.replace('</urlset>', block + '\n</urlset>');
fs.writeFileSync('sitemap.xml', sm);
console.log('paginas de denominaciones', urls.length, '(' + countries.length + ' paises x 4 idiomas + 4 indices + ' + countries.reduce((s, c) => s + c.all.length, 0) + ' fichas x ' + DETAIL.length + ' idiomas [' + DETAIL.join(',') + '])');
