#!/usr/bin/env node
// Vigilancia de las fuentes en uso (data/license-registry.json, used: true): una vez por semana abre la web de cada fuente y su
// pagina de licencia o condiciones y anota en data/source-watch.json:
//   - enlaces rotos: 404/410 o dominio que ya no existe en dos pasadas seguidas, o cualquier fallo durante 4 pasadas seguidas
//     en un enlace que antes funcionaba (muchos organismos bloquean a los servidores de GitHub: eso no cuenta como roto);
//   - cambios en el texto de la pagina de licencia: huella MinHash del texto (sin cifras ni espacios); si se parece menos del 85 %
//     a la de referencia, se anota el cambio y la nueva huella pasa a ser la referencia. Se avisa durante 30 dias.
// Solo informa: no cambia licencias ni datos. El vigilante (monitor-web.yml) lee el fichero y abre o cierra el aviso «fuentes-revisar».
// Uso: node scripts/check-source-links.mjs [--limit N] [--only id1,id2]
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const OUT = path.join(ROOT, 'data', 'source-watch.json');
const args = process.argv.slice(2);
const LIMIT = args.includes('--limit') ? +args[args.indexOf('--limit') + 1] : Infinity;
const ONLY = args.includes('--only') ? new Set(args[args.indexOf('--only') + 1].split(',')) : null;
const NOW = new Date(); const TODAY = NOW.toISOString().slice(0, 10);
const K = 64, SIM_MIN = 0.85, NOTICE_DAYS = 30, HARD_RUNS = 2, SOFT_RUNS = 4, CONC = 8;

const reg = JSON.parse(readFileSync(path.join(ROOT, 'data', 'license-registry.json'), 'utf8')).sources;
const prev = existsSync(OUT) ? JSON.parse(readFileSync(OUT, 'utf8')) : { links: {} };
const links = prev.links || {};

// Enlaces a vigilar: web de la fuente y pagina de licencia (si son distintas). Clave = id de la fuente + papel.
const todo = [];
for (const [id, s] of Object.entries(reg)) {
  if (!s.used || (ONLY && !ONLY.has(id))) continue;
  if (s.url) todo.push({ key: id + '#web', id, role: 'web', url: s.url, name: s.short || s.name });
  if (s.licenseUrl && s.licenseUrl !== s.url) todo.push({ key: id + '#licencia', id, role: 'licencia', url: s.licenseUrl, name: s.short || s.name });
}
const batch = todo.slice(0, LIMIT);

function textOf(html) {
  return html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<noscript[\s\S]*?<\/noscript>/gi, ' ').replace(/<[^>]+>/g, ' ')
    .replace(/&[a-z#0-9]+;/gi, ' ').toLowerCase().replace(/\d+/g, ' ').replace(/\s+/g, ' ').trim();
}
const seeds = Array.from({ length: K }, (_, i) => i * 2654435761 >>> 0);
function minhash(text) {
  const w = text.split(' ').filter(x => x.length > 1);
  const sig = new Array(K).fill(0xffffffff);
  for (let i = 0; i + 2 < w.length; i++) {
    const h = createHash('md5').update(w[i] + ' ' + w[i + 1] + ' ' + w[i + 2]).digest();
    const base = h.readUInt32LE(0), b2 = h.readUInt32LE(4);
    for (let k = 0; k < K; k++) { const v = (base ^ Math.imul(seeds[k], b2 | 1)) >>> 0; if (v < sig[k]) sig[k] = v; }
  }
  return w.length < 30 ? null : sig.map(x => x.toString(36)).join('.');
}
const sim = (a, b) => { const A = a.split('.'), B = b.split('.'); let s = 0; for (let i = 0; i < K; i++) if (A[i] === B[i]) s++; return s / K; };

async function probe(u) {
  try {
    const r = await fetch(u, { redirect: 'follow', signal: AbortSignal.timeout(30000),
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; DehesaIndexBot/1.0; +https://dehesaindex.com/informacion)', Accept: 'text/html,application/xhtml+xml,*/*;q=0.8', 'Accept-Language': 'en,es;q=0.8' } });
    const type = r.headers.get('content-type') || '';
    const body = /html|text|xml/.test(type) ? (await r.text()).slice(0, 2e6) : '';
    if (!/html|text|xml/.test(type)) { try { await r.body?.cancel(); } catch (e) { } }
    return { status: r.status, finalUrl: r.url, text: body ? textOf(body) : '' };
  } catch (e) {
    const c = String(e.cause && (e.cause.code || e.cause.message) || e.name || e.message);
    return { status: 0, error: /ENOTFOUND|EAI_AGAIN|ENODATA/.test(c) ? 'DNS: ' + c : c.slice(0, 80) };
  }
}

let i = 0;
async function worker() {
  while (i < batch.length) {
    const t = batch[i++]; const p = await probe(t.url);
    const L = links[t.key] || { id: t.id, role: t.role };
    Object.assign(L, { id: t.id, role: t.role, name: t.name, url: t.url, checkedAt: TODAY, status: p.status || null, error: p.error || null });
    const ok = p.status >= 200 && p.status < 400;
    const hard = p.status === 404 || p.status === 410 || /^DNS/.test(p.error || '');
    if (ok) { L.lastOk = TODAY; L.fails = 0; L.hardFails = 0; if (p.finalUrl && p.finalUrl !== t.url) L.redirectsTo = p.finalUrl; else delete L.redirectsTo; }
    else { L.fails = (L.fails || 0) + 1; L.hardFails = hard ? (L.hardFails || 0) + 1 : 0; }
    if (ok && t.role === 'licencia' && p.text) {
      const sig = minhash(p.text);
      if (sig) {
        if (!L.signature) { L.signature = sig; L.baselineAt = TODAY; }
        else { const s = sim(L.signature, sig); L.similarity = Math.round(s * 100) / 100; if (s < SIM_MIN) { L.changedAt = TODAY; L.changeSimilarity = L.similarity; L.signature = sig; L.baselineAt = TODAY; } }
      }
    }
    links[t.key] = L;
  }
}
await Promise.all(Array.from({ length: CONC }, worker));

// Avisos
const daysSince = d => d ? Math.round((NOW - Date.parse(d)) / 864e5) : Infinity;
const items = [];
for (const L of Object.values(links)) {
  if (!reg[L.id] || !reg[L.id].used) continue;   // fuente ya no usada: no se avisa
  const what = L.role === 'licencia' ? 'la pagina de licencia' : 'la web';
  if (L.hardFails >= HARD_RUNS) items.push({ kind: 'broken', id: L.id, text: `${L.name}: ${what} (${L.url}) ya no existe (${L.status || L.error}) en ${L.hardFails} comprobaciones seguidas` });
  else if (L.lastOk && L.fails >= SOFT_RUNS) items.push({ kind: 'broken', id: L.id, text: `${L.name}: ${what} (${L.url}) no responde desde el ${L.lastOk} (${L.status || L.error})` });
  if (L.changedAt && daysSince(L.changedAt) <= NOTICE_DAYS) items.push({ kind: 'license-changed', id: L.id, text: `${L.name}: el texto de ${what} (${L.url}) cambio el ${L.changedAt} (parecido ${Math.round((L.changeSimilarity || 0) * 100)} % con el anterior). Revisar si cambian las condiciones de uso` });
}
const out = { schemaVersion: 1, checkedAt: TODAY, checked: batch.length, total: todo.length,
  summary: { ok: Object.values(links).filter(L => L.checkedAt === TODAY && L.status >= 200 && L.status < 400).length, failing: Object.values(links).filter(L => L.checkedAt === TODAY && !(L.status >= 200 && L.status < 400)).length },
  items, links,
  note: 'Solo informa. Comprobado desde los servidores de GitHub: algunos organismos los bloquean (403, tiempo agotado) y eso no se cuenta como enlace roto salvo que antes funcionara y falle 4 semanas seguidas.' };
writeFileSync(OUT, JSON.stringify(out, null, 1) + '\n');
console.log(`Fuentes: ${batch.length} enlaces comprobados, ${out.summary.ok} responden, ${out.summary.failing} no; ${items.length} aviso(s)`);
for (const it of items) console.log('- ' + it.text);
