#!/usr/bin/env node
// Vigilante de la web publicada (dehesaindex.com). Comprueba lo que ve un visitante, no lo que hay en el repositorio:
//   1. Que la portada y paginas clave responden 200 y son nuestra web; que una direccion inexistente da nuestra 404.
//   2. Que los datos servidos no van atrasados: data/pipeline-status.json publicado frente al del repositorio (y su edad absoluta).
//   3. Que el codigo servido es el de main (sello ?v= de js/shared.js en index.html).
//   4. Limites de despliegue de Cloudflare (scripts/check-deploy-limits.mjs).
// Uso: node scripts/check-live.mjs [--json] [--base https://dehesaindex.com] [--no-repo]
// Sale 1 si hay algun problema (la web caida o atrasada); los avisos no fallan.
import { readFileSync, existsSync } from 'node:fs';
import { execSync } from 'node:child_process';
import path from 'node:path';

const args = process.argv.slice(2);
const BASE = (args.includes('--base') ? args[args.indexOf('--base') + 1] : 'https://dehesaindex.com').replace(/\/$/, '');
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const USE_REPO = !args.includes('--no-repo') && existsSync(path.join(ROOT, 'data', 'pipeline-status.json'));
const H = 3600e3;
const LIMITS = { dataLagH: 6, dataAgeH: 24, codeGraceMin: 90 };
const problems = [], warnings = [], info = {};

async function get(p, tries = 3) {
  let last;
  for (let i = 0; i < tries; i++) {
    try {
      const r = await fetch(BASE + p + (p.includes('?') ? '&' : '?') + 'vigilante=' + Date.now(), { redirect: 'follow', headers: { 'User-Agent': 'dehesa-vigilante', 'Cache-Control': 'no-cache' }, signal: AbortSignal.timeout(30000) });
      return { status: r.status, text: await r.text() };
    } catch (e) { last = e; await new Promise(r => setTimeout(r, 5000 * (i + 1))); }
  }
  return { status: 0, text: '', error: String(last && last.message || last) };
}
const hours = ms => Math.round(ms / H * 10) / 10;

// 1. Paginas
for (const p of ['/', '/precios', '/secciones']) {
  const r = await get(p);
  if (r.status !== 200) problems.push(`${BASE}${p} responde ${r.status || 'sin respuesta (' + r.error + ')'}`);
  else if (!/Dehesa Index/.test(r.text)) problems.push(`${BASE}${p} responde 200 pero no parece nuestra pagina`);
}
const nf = await get('/vigilante-pagina-que-no-existe');
if (nf.status !== 404) warnings.push(`una direccion inexistente responde ${nf.status} en vez de 404`);
else if (!/e4-h1/.test(nf.text)) warnings.push('una direccion inexistente da 404 pero no nuestra pagina 404');

// 2. Datos servidos
const live = await get('/data/pipeline-status.json');
let liveAt = null;
try { liveAt = Date.parse(JSON.parse(live.text).generatedAt); } catch (e) { problems.push(`no se puede leer ${BASE}/data/pipeline-status.json (HTTP ${live.status})`); }
if (liveAt) {
  info.liveDataAt = new Date(liveAt).toISOString();
  const age = Date.now() - liveAt;
  if (age > LIMITS.dataAgeH * H) problems.push(`los datos servidos tienen ${hours(age)} h (estado de pipelines generado el ${info.liveDataAt}); limite ${LIMITS.dataAgeH} h`);
  if (USE_REPO) {
    const repoAt = Date.parse(JSON.parse(readFileSync(path.join(ROOT, 'data', 'pipeline-status.json'), 'utf8')).generatedAt);
    info.repoDataAt = new Date(repoAt).toISOString();
    const lag = repoAt - liveAt;
    info.dataLagH = hours(lag);
    if (lag > LIMITS.dataLagH * H) problems.push(`la web va ${hours(lag)} h por detras del repositorio: hay datos publicados en main sin desplegar (servido ${info.liveDataAt}, main ${info.repoDataAt})`);
  }
}

// 3. Codigo servido
if (USE_REPO) {
  const stamp = t => (t.match(/js\/shared\.js\?v=([\w.-]+)/) || [])[1] || null;
  const home = await get('/index.html');
  const liveStamp = stamp(home.text), repoStamp = stamp(readFileSync(path.join(ROOT, 'index.html'), 'utf8'));
  info.liveStamp = liveStamp; info.repoStamp = repoStamp;
  if (liveStamp && repoStamp && liveStamp !== repoStamp) {
    let sinceMin = 0;
    // fecha del ultimo cambio de index.html en main: por la API publica (en CI el clon es superficial y git log no la sabe)
    try { const c = await (await fetch(`https://api.github.com/repos/${process.env.GITHUB_REPOSITORY || 'labombademario/Dehesa-Index'}/commits?path=index.html&per_page=1`, { headers: { 'User-Agent': 'dehesa-vigilante', Accept: 'application/vnd.github+json' }, signal: AbortSignal.timeout(20000) })).json(); sinceMin = (Date.now() - Date.parse(c[0].commit.committer.date)) / 60e3; }
    catch (e) { try { sinceMin = (Date.now() - Date.parse(execSync('git log -1 --format=%cI -- index.html', { cwd: ROOT }).toString().trim())) / 60e3; } catch (e2) { } }
    info.codeLagMin = Math.round(sinceMin);
    if (sinceMin > LIMITS.codeGraceMin) problems.push(`el codigo servido no es el de main (sello ${liveStamp} frente a ${repoStamp}, cambiado hace ${Math.round(sinceMin)} min): el ultimo despliegue no llego`);
  }
  // 4. Limites de Cloudflare
  try {
    const L = JSON.parse(execSync('node scripts/check-deploy-limits.mjs --json || true', { cwd: ROOT, maxBuffer: 64 << 20 }).toString());
    info.deployFiles = L.files; info.largestFile = L.largest[0];
    problems.push(...L.fails); warnings.push(...L.warns);
  } catch (e) { warnings.push('no se pudo comprobar los limites de despliegue: ' + e.message); }
}

const out = { checkedAt: new Date().toISOString(), base: BASE, ok: problems.length === 0, problems, warnings, info };
if (args.includes('--json')) console.log(JSON.stringify(out, null, 1));
else {
  console.log(out.ok ? `Web OK (${BASE})` : `Web con ${problems.length} problema(s) (${BASE})`);
  for (const p of problems) console.log('PROBLEMA ' + p);
  for (const w of warnings) console.log('AVISO ' + w);
  console.log(JSON.stringify(info));
}
process.exit(out.ok ? 0 : 1);
