#!/usr/bin/env node
// Mantenimiento de la automatizacion: avisa antes de que GitHub retire algo de lo que usan los ~360 workflows.
//   - Acciones (uses: owner/repo@vN): si hay una version mayor nueva (GitHub retira las viejas con el tiempo).
//   - Imagen del runner (runs-on: ubuntu-XX.04), Node (node-version) y Python (python-version): fin de soporte segun endoflife.date.
//   - wrangler (npx wrangler@N en el despliegue): si hay una version mayor nueva.
// Solo informa: escribe data/actions-watch.json, que lee el vigilante (monitor-web.yml) para abrir o cerrar el aviso «mantenimiento».
// Los workflows update-*.yml se generan desde scripts/gen-workflows.py: un cambio de version se hace ahi y se regenera.
// Uso: node scripts/check-actions-updates.mjs [--stdout]
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const OUT = path.join(ROOT, 'data', 'actions-watch.json');
const SOON_DAYS = 120;

const srcFiles = [];
const wdir = path.join(ROOT, '.github', 'workflows');
for (const f of readdirSync(wdir)) if (/\.ya?ml$/.test(f)) srcFiles.push(path.join(wdir, f));
const adir = path.join(ROOT, '.github', 'actions');
if (existsSync(adir)) for (const d of readdirSync(adir)) { const f = path.join(adir, d, 'action.yml'); if (existsSync(f)) srcFiles.push(f); }
srcFiles.push(path.join(ROOT, 'scripts', 'gen-workflows.py'));

const uses = new Map(), runners = new Map(), nodes = new Map(), pys = new Map(), npx = new Map();
const bump = (m, k) => m.set(k, (m.get(k) || 0) + 1);
for (const f of srcFiles) {
  const t = readFileSync(f, 'utf8');
  for (const m of t.matchAll(/uses:\s*([A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+)(?:\/[A-Za-z0-9_./-]+)?@(v?\d+)[\w.]*/g)) bump(uses, m[1] + '@' + m[2]);
  for (const m of t.matchAll(/runs-on:\s*(ubuntu-(\d+\.\d+))/g)) bump(runners, m[2]);
  for (const m of t.matchAll(/node-version:\s*['"]?(\d+)/g)) bump(nodes, m[1]);
  for (const m of t.matchAll(/python-version:\s*['"]?(\d+\.\d+)/g)) bump(pys, m[1]);
  for (const m of t.matchAll(/npx\s+(?:--yes\s+)?([a-z0-9-]+)@(\d+)/g)) bump(npx, m[1] + '@' + m[2]);
}

async function getJSON(url, gh) {
  const h = { 'User-Agent': 'dehesa-mantenimiento', Accept: gh ? 'application/vnd.github+json' : 'application/json' };
  const r = await fetch(url, { headers: h, signal: AbortSignal.timeout(30000) });
  if (!r.ok) throw new Error('HTTP ' + r.status + ' ' + url);
  return r.json();
}
const major = s => parseInt(String(s).replace(/^v/, ''), 10);
const today = new Date(); const iso = d => d.toISOString().slice(0, 10);
const items = [], errors = [];

// La version mayor publicada se lee de las etiquetas flotantes vN del repositorio de la accion (git ls-remote: sin API ni token)
function latestMajorTag(repo) {
  const out = execSync(`git ls-remote --tags https://github.com/${repo}.git`, { timeout: 60000 }).toString();
  const majors = [...out.matchAll(/refs\/tags\/v(\d+)$/gm)].map(m => +m[1]);
  if (!majors.length) throw new Error('sin etiquetas vN');
  return Math.max(...majors);
}
for (const [k, n] of uses) {
  const [repo, ver] = k.split('@');
  try {
    const latest = latestMajorTag(repo);
    if (latest > major(ver)) items.push({ kind: 'action', name: repo, current: ver, latest: 'v' + latest, uses: n, severity: 'update',
      text: `${repo}: se usa ${ver} en ${n} sitio(s) y ya existe v${latest} (cambiarlo en scripts/gen-workflows.py y en los workflows escritos a mano, y regenerar)` });
  } catch (e) { errors.push(`${repo}: ${e.message.split('\n')[0]}`); }
}
async function eol(product, cycleOf, used, label) {
  let rows; try { rows = await getJSON(`https://endoflife.date/api/${product}.json`); } catch (e) { errors.push(`${product}: ${e.message}`); return; }
  for (const [v, n] of used) {
    const row = rows.find(r => cycleOf(r.cycle) === v);
    if (!row) { errors.push(`${label} ${v}: no aparece en endoflife.date`); continue; }
    const end = typeof row.eol === 'string' ? row.eol : (typeof row.support === 'string' ? row.support : null);
    if (!end) continue;
    const days = Math.round((Date.parse(end) - today) / 864e5);
    if (days < 0) items.push({ kind: label, name: label, current: v, eol: end, uses: n, severity: 'eol', text: `${label} ${v} (${n} sitio(s)) esta fuera de soporte desde ${end}` });
    else if (days <= SOON_DAYS) items.push({ kind: label, name: label, current: v, eol: end, uses: n, severity: 'eol-soon', text: `${label} ${v} (${n} sitio(s)) deja de tener soporte el ${end} (en ${days} dias)` });
  }
}
await eol('nodejs', c => String(c), nodes, 'Node');
await eol('python', c => String(c), pys, 'Python');
await eol('ubuntu', c => String(c), runners, 'Ubuntu (runner)');
for (const [k, n] of npx) {
  const [pkg, ver] = k.split('@');
  try { const j = await getJSON(`https://registry.npmjs.org/${pkg}/latest`); if (major(j.version) > major(ver)) items.push({ kind: 'npm', name: pkg, current: ver, latest: j.version, uses: n, severity: 'update', text: `${pkg}: se usa la version ${ver} y ya existe la ${major(j.version)} (${j.version})` }); }
  catch (e) { errors.push(`${pkg}: ${e.message}`); }
}

const out = { schemaVersion: 1, checkedAt: iso(today),
  used: { actions: Object.fromEntries(uses), runners: Object.fromEntries(runners), node: Object.fromEntries(nodes), python: Object.fromEntries(pys), npx: Object.fromEntries(npx) },
  items, errors,
  note: 'Solo informa. Versiones mayores nuevas y fin de soporte (endoflife.date) de lo que usan los workflows. Lo lee monitor-web.yml para el aviso «mantenimiento».' };
if (process.argv.includes('--stdout')) console.log(JSON.stringify(out, null, 1));
else { writeFileSync(OUT, JSON.stringify(out, null, 1) + '\n'); console.log(`Mantenimiento: ${items.length} punto(s), ${errors.length} consulta(s) fallida(s)`); for (const i of items) console.log('- ' + i.text); for (const e of errors) console.log('  (no comprobado) ' + e); }
// Una consulta fallida no es un fallo del workflow; solo sale 1 si no se pudo comprobar nada.
process.exit(!items.length && errors.length >= uses.size + 3 ? 1 : 0);
