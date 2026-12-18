#!/usr/bin/env node
// Contrato de data/app/v1 (lo que lee la app movil). Si un pipeline cambia un campo, esto falla antes de romper la app publicada.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIR = path.join(ROOT, 'data', 'app', 'v1');
const LANGS = ['es', 'en', 'fr', 'it'];
const reg = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'license-registry.json'), 'utf8')).sources;
let fails = 0, checks = 0;
const ok = (c, m) => { checks++; if (!c) { fails++; console.log('FALLA', m); } };
const load = f => JSON.parse(fs.readFileSync(path.join(DIR, f), 'utf8'));
const four = (o, m) => ok(o && LANGS.every(l => typeof o[l] === 'string' && o[l].trim()), m + ': faltan idiomas');
const iso = s => typeof s === 'string' && /^\d{4}-\d{2}(-\d{2})?$/.test(s);
const today = new Date().toISOString().slice(0, 10);

const man = load('manifest.json');
ok(man.schemaVersion === 1, 'manifest: schemaVersion');
for (const f of ['prices.json', 'today.json', 'news.json', 'countries.json', 'sections.json']) {
  ok(man.files[f] && man.files[f].hash, 'manifest: falta ' + f);
  const d = load(f); ok(d.hash === man.files[f].hash, f + ': hash distinto del manifiesto');
}
const P = load('prices.json').prices;
ok(P.length >= 20, 'prices: menos de 20 precios');
const ids = new Set();
for (const p of P) {
  ok(!ids.has(p.id), 'prices: id repetido ' + p.id); ids.add(p.id);
  four(p.name, p.id + '.name'); four(p.place, p.id + '.place'); four(p.unit, p.id + '.unit');
  ok(typeof p.value === 'number' && isFinite(p.value), p.id + ': valor no numerico');
  ok(iso(p.date) && p.date.slice(0, 10) <= today, p.id + ': fecha invalida o futura ' + p.date);
  ok(reg[p.sourceId] && reg[p.sourceId].status === 'VERIFIED', p.id + ': fuente sin licencia verificada ' + p.sourceId);
  ok(typeof p.sourceName === 'string' && p.sourceName.length > 1, p.id + ': sin nombre de fuente');
  ok(Array.isArray(p.points) && p.points.every(x => iso(x[0]) && typeof x[1] === 'number'), p.id + ': puntos mal formados');
  ok(p.points.every((x, i, a) => i === 0 || a[i - 1][0] < x[0]), p.id + ': puntos desordenados');
  if (p.yearAgo) ok(iso(p.yearAgo.date) && typeof p.yearAgo.value === 'number', p.id + ': yearAgo mal formado');
}
// Historico completo (data/app/v1/history/<id>.json): ordenado, sin fechas repetidas y consistente con el precio
for (const p of P) {
  const f = path.join(DIR, 'history', p.id.replace(/[^A-Za-z0-9_.-]/g, '_') + '.json');
  if (!fs.existsSync(f)) continue;
  const h = JSON.parse(fs.readFileSync(f, 'utf8'));
  ok(h.id === p.id, 'history ' + p.id + ': id');
  ok(h.points.length >= p.points.length, 'history ' + p.id + ': menos puntos que el grafico corto');
  ok(h.points.every((x, i, a) => iso(x[0]) && typeof x[1] === 'number' && (i === 0 || a[i - 1][0] < x[0])), 'history ' + p.id + ': puntos mal formados o desordenados');
  ok(p.points.length === 0 || h.points.at(-1)[0] === p.points.at(-1)[0], 'history ' + p.id + ': el ultimo punto no coincide');
}
const T = load('today.json');
ok(!T.index || typeof T.index.value === 'number', 'today: indice');
ok(Array.isArray(T.calendar) && T.calendar.every(e => /Z$/.test(e.at) && e.name), 'today: calendario sin hora UTC');
(T.newDatasets || []).forEach(d => { if (d.nameT) four(d.nameT, 'today.newDatasets ' + d.file); });
const N = load('news.json').news;
ok(N.every(n => n.title && /^https?:\/\//.test(n.url) && n.source), 'news: titular, medio o enlace');
ok(N.every(n => !('x' in n) && !('text' in n)), 'news: no se publica el texto de las noticias');
const C = load('countries.json').countries;
ok(C.length >= 10, 'countries: menos de 10');
C.forEach(c => { four(c.name, 'country ' + c.code); ok(c.coveragePct === null || (c.coveragePct >= 0 && c.coveragePct <= 100), 'country ' + c.code + ': cobertura'); });
const S = load('sections.json').sections;
ok(S.length >= 15, 'sections: menos de 15');
S.forEach(s => { four(s.name, 'section ' + s.id); ok(/^https:\/\/dehesaindex\.com\//.test(s.url), 'section ' + s.id + ': url');
  if (s.figure) { four(s.figure.label, 'section ' + s.id + '.label'); ok(s.figure.sourceId === 'dehesa' || (reg[s.figure.sourceId] && reg[s.figure.sourceId].status === 'VERIFIED'), 'section ' + s.id + ': fuente ' + s.figure.sourceId); } });
// Fichas de pais (data/app/v1/country/<CC>.json): se bajan una a una al abrir el pais, no cuentan en el tope de arriba
const PC = man.countries || {}; const LT = { n: 0, ok: 0 };
ok(Object.keys(PC).length >= 10, 'country profiles: menos de 10');
for (const [cc, m] of Object.entries(PC)) {
  const d = load('country/' + cc + '.json');
  ok(d.hash === m.hash && d.country === cc, 'country ' + cc + ': hash o codigo distinto del manifiesto');
  ok(C.some(c => c.code === cc), 'country ' + cc + ': no esta en countries.json');
  ok(m.bytes < 176 * 1024, 'country ' + cc + ': ficha de mas de 176 KB (' + m.bytes + ')');
  ok(Array.isArray(d.groups) && d.groups.length > 0, 'country ' + cc + ': sin grupos');
  const sid = new Set();
  for (const g of d.groups) {
    four(g.title, 'country ' + cc + ' grupo ' + g.id);
    ok(g.series.length > 0 && g.series.length <= 8, 'country ' + cc + ' ' + g.id + ': numero de series');
    for (const sr of g.series) {
      ok(!sid.has(sr.id), 'country ' + cc + ': serie repetida ' + sr.id); sid.add(sr.id);
      ok(sr.label && sr.unit && typeof sr.latest === 'number' && isFinite(sr.latest), 'country ' + cc + ' ' + sr.id + ': etiqueta, unidad o valor');
      if (sr.labelT) four(sr.labelT, 'country ' + cc + ' ' + sr.id + '.labelT'); LT.n++; if (sr.labelT) LT.ok++;
      ok(typeof sr.period === 'string' && /^\d{4}/.test(sr.period), 'country ' + cc + ' ' + sr.id + ': periodo');
      ok(reg[sr.sourceId] && reg[sr.sourceId].status === 'VERIFIED', 'country ' + cc + ' ' + sr.id + ': fuente ' + sr.sourceId);
      ok(Array.isArray(sr.points) && sr.points.every(x => typeof x[0] === 'string' && typeof x[1] === 'number'), 'country ' + cc + ' ' + sr.id + ': puntos');
    }
  }
}
ok(LT.n === 0 || LT.ok / LT.n >= 0.9, 'country profiles: solo ' + LT.ok + '/' + LT.n + ' etiquetas traducidas (falta anadir a data/app/labels-i18n.json)');
// Mapas de pais (data/app/v1/map/<CC>.json)
const MP = man.maps || {};
ok(Object.keys(MP).length >= 10, 'maps: menos de 10 paises');
for (const [cc, m] of Object.entries(MP)) {
  const d = load('map/' + cc + '.json');
  ok(d.hash === m.hash && d.country === cc, 'map ' + cc + ': hash o codigo');
  ok(/^0 0 [\d.]+ [\d.]+$/.test(d.viewBox), 'map ' + cc + ': viewBox');
  ok(d.regions.length >= (cc === 'LT' || cc === 'SI' ? 2 : 3), 'map ' + cc + ': pocas regiones');   // Lituania: 2 regiones NUTS 2
  const ids = new Set(d.regions.map(r => r.id)); ok(ids.size === d.regions.length, 'map ' + cc + ': ids repetidos');
  d.regions.forEach(r => { four(r.name, 'map ' + cc + ' ' + r.id); ok(/^M[\d. -]+/.test(r.d) && r.d.length > 20, 'map ' + cc + ' ' + r.id + ': contorno'); });
  ok(d.metrics.length > 0, 'map ' + cc + ': sin metricas');
  d.metrics.forEach(mt => { four(mt.label, 'map ' + cc + ' ' + mt.id); ok(['green', 'warm'].includes(mt.ramp), 'map ' + cc + ' ' + mt.id + ': paleta');
    ok(Object.keys(mt.vals).length > 0 && Object.keys(mt.vals).every(k => ids.has(k) && typeof mt.vals[k] === 'number'), 'map ' + cc + ' ' + mt.id + ': valores o claves de region'); });
}
// Datos por region (data/app/v1/region/<CC>.json)
for (const [cc, m] of Object.entries(man.regionData || {})) {
  const d = load('region/' + cc + '.json'), mp = load('map/' + cc + '.json'), ids = new Set(mp.regions.map(r => r.id));
  ok(d.hash === m.hash && d.country === cc, 'region ' + cc + ': hash o codigo');
  ok(m.bytes < 250 * 1024, 'region ' + cc + ': fichero de mas de 250 KB (' + m.bytes + ')');
  ok(Object.keys(d.regions).length >= (cc === 'LT' || cc === 'SI' ? 2 : 3) && Object.keys(d.regions).every(k => ids.has(k)), 'region ' + cc + ': claves que no son regiones del mapa');
  for (const [rid, r] of Object.entries(d.regions)) {
    for (const x of [...r.eaa, ...r.crops, ...r.animals]) four(d.labels[x.k], 'region ' + cc + ' ' + rid + ' ' + x.k);
    for (const x of r.eaa) ok(typeof x.value === 'number' && /^\d{4}$/.test(x.period), 'region ' + cc + ' ' + rid + ' ' + x.k + ': valor o periodo');
    if (rid === 'BRU') ok(!r.eaa.some(x => x.k === 'AM180000'), 'region BE BRU: produccion 0 debe quedar como sin dato');
  }
}
// PAC: asignaciones por pais (ceilings, no pagos)
if (man.files['pac.json']) {
  const k = load('pac.json').pac;
  ok(reg[k.sourceId] && reg[k.sourceId].status === 'VERIFIED', 'pac: fuente');
  ok(/^https:\/\//.test(k.url) && k.years.length >= 3, 'pac: url o anos');
  for (const set of [k.direct, k.rural]) { ok(set.length >= 20, 'pac: pocos paises'); set.forEach(([cc, v]) => ok(/^[A-Z]{2}$/.test(cc) && v.length === k.years.length && v.every(x => typeof x === 'number' && x > 0), 'pac ' + cc + ': valores')); }
}
// Indice de busqueda de series
if (man.search) {
  const d = load('search.json'); ok(d.hash === man.search.hash && d.rows.length === man.search.rows && d.rows.length > 5000, 'search: hash o filas');
  // 16-oct-2026: 4 -> 5 MB. search.json solo lo bajan versiones antiguas de la app; la actual baja search-<idioma>.json (~2,7 MB). Crecio por las 3.500 series nuevas de Eurostat (RO, SI y 18 paises con tierra y estructura).
  // 18-oct-2026: 5 -> 6 MB. Crecio por las series de los 7 bloques nuevos de Eurostat (despiece, vivos, aves, ecologico, produccion por pais, arroz/azucar/aceite y precios mensuales); las versiones por idioma siguen por debajo de 3,5 MB.
  ok(man.search.bytes < 7 * 1024 * 1024, 'search: fichero demasiado grande (' + man.search.bytes + ')');
  // 22-oct-2026: 3,5 -> 4,5 MB. Crecio por las series de Francia (SAA departamental y regional, RICA, comercio exterior y boletin de coyuntura: unas 4.500 series). Cada idioma baja solo el suyo.
  // 18-dic-2026: 4,5 -> 5 MB. Crecio por las series nuevas de Eurostat (industria alimentaria, leche ecologica, plaguicidas e indices de las cuentas) y el indice por region.
  for (const lg of Object.keys(man.searchL || {})) ok(man.searchL[lg].bytes < 5 * 1024 * 1024, 'search-' + lg + ': fichero demasiado grande (' + man.searchL[lg].bytes + ')');
  const cats = new Set(C.map(c => c.code)); const seen = new Set();
  d.rows.forEach(r => { ok(r.length === 5 && cats.has(r[0]) && r[1] && r[2], 'search: fila mal formada'); const k = r[0] + '/' + r[1]; ok(!seen.has(k), 'search: repetida ' + k); seen.add(k); });
}
// Resumen diario y semanal
if (man.files['summary.json']) {
  const k = load('summary.json').summary;
  if (k.daily) { ok(k.daily.movers.every(m => typeof m.changePct === 'number' && typeof m.value === 'number' && m.label), 'summary: movers'); ok(k.daily.revisions.every(r => typeof r.old === 'number' && typeof r.new === 'number'), 'summary: revisiones'); }
  if (k.weekly) { ok(/^\d{4}-W\d{2}$/.test(k.weekly.week) && k.weekly.items > 0, 'summary: semana'); ok(k.weekly.top.every(x => /^https?:\/\//.test(x.url) && x.h && x.source), 'summary: titulares'); ok(k.weekly.top.every(x => !('text' in x)), 'summary: sin texto'); }
}
// Bloques de las secciones y del entorno: todo texto que la app pinta (label, title, note, sub) lleva cuatro cadenas, nunca objetos anidados.
// Un objeto dentro de <Text> cierra la app: pasó con los destinos de «Exportaciones (EE. UU.)» (label {es:{es:…}}).
{
  const bad = [];
  const T = (v, p) => { if (v == null) return; if (typeof v === 'string') return; if (typeof v !== 'object' || !LANGS.every(l => typeof v[l] === 'string')) bad.push(p); };
  const walk = (o, p) => {
    if (Array.isArray(o)) { o.forEach((x, i) => walk(x, p + '[' + i + ']')); return; }
    if (!o || typeof o !== 'object') return;
    for (const k of Object.keys(o)) { if (['label', 'title', 'note', 'd'].includes(k) && o[k] && typeof o[k] === 'object' && !Array.isArray(o[k])) T(o[k], p + '/' + k); else walk(o[k], p + '/' + k); }
  };
  for (const dir of ['sec', 'env']) {
    const dp = path.join(DIR, dir); if (!fs.existsSync(dp)) continue;
    for (const f of fs.readdirSync(dp).filter(x => x.endsWith('.json'))) { const j = JSON.parse(fs.readFileSync(path.join(dp, f), 'utf8')); walk(j.blocks ?? j, f); }
  }
  ok(!bad.length, 'bloques: textos anidados o sin los cuatro idiomas en ' + bad.slice(0, 3).join(', ') + ' (' + bad.length + ')');
}
const bytes = Object.values(man.files).reduce((a, f) => a + f.bytes, 0);
ok(bytes < 400 * 1024, 'app views: mas de 400 KB (' + bytes + ')');
console.log(`app views: ${checks} comprobaciones, ${fails} fallos`);
process.exit(fails ? 1 : 0);
