#!/usr/bin/env node
// Convierte el resultado de scripts/check-live.mjs en avisos que llegan a Mario, sin ruido:
//   - Problemas (web caida, datos o codigo sin desplegar, limite de Cloudflare superado): issue con etiqueta «web-alerta».
//   - Avisos (por ejemplo un fichero cerca del limite de 25 MiB): issue aparte con etiqueta «web-aviso».
// Cada issue se abre una vez, menciona al titular (GitHub le avisa por correo y en la app) y solo se comenta cuando cambia
// la lista de problemas (sin contar cifras que se mueven, como las horas de retraso). Al volver a estar bien, se cierra.
// Uso: node scripts/check-live.mjs --json > live.json; node scripts/alert-web-issue.mjs live.json
// Necesita GITHUB_TOKEN con issues: write. Nunca falla el workflow por un error de red.
import { readFileSync } from 'node:fs';

const REPO = process.env.GITHUB_REPOSITORY || 'labombademario/Dehesa-Index';
const OWNER = REPO.split('/')[0];
const TOKEN = process.env.GITHUB_TOKEN || process.env.GH_TOKEN || '';
const R = JSON.parse(readFileSync(process.argv[2] || '/dev/stdin', 'utf8'));
const DRY = process.argv.includes('--dry-run') || !TOKEN;

async function api(method, p, body) {
  const r = await fetch(`https://api.github.com/repos/${REPO}/${p}`, { method, body: body ? JSON.stringify(body) : undefined,
    headers: { Authorization: 'Bearer ' + TOKEN, Accept: 'application/vnd.github+json', 'User-Agent': 'dehesa-vigilante', 'Content-Type': 'application/json' } });
  if (!r.ok) throw new Error(`${method} ${p}: HTTP ${r.status} ${(await r.text()).slice(0, 200)}`);
  return r.status === 204 ? null : r.json();
}
const sig = list => list.map(s => s.replace(/\d[\d.,:TZ-]*/g, '#')).sort().join('\n');
const SIG_RE = /<!-- firma:([\s\S]*?) -->/;

async function sync(label, items, title, intro) {
  const open = DRY ? [] : await api('GET', `issues?state=open&labels=${label}&per_page=10`);
  const cur = open[0];
  const body = `${intro}\n\n${items.map(s => '- ' + s).join('\n')}\n\nComprobado: ${R.checkedAt} en ${R.base}. Lo vigila \`scripts/check-live.mjs\` (workflow «Vigilante de la web»).\n\n@${OWNER}\n<!-- firma:${sig(items)} -->`;
  if (DRY) { console.log(`[ensayo] ${label}: ${items.length ? 'abriria o actualizaria: ' + title : 'cerraria si hubiera uno abierto'}`); return; }
  if (!items.length) {
    if (cur) { await api('POST', `issues/${cur.number}/comments`, { body: `Resuelto: la comprobacion de ${R.checkedAt} ya no lo detecta. Cierro el aviso.` }); await api('PATCH', `issues/${cur.number}`, { state: 'closed' }); console.log(`${label}: cerrado #${cur.number}`); }
    else console.log(`${label}: nada que avisar`);
    return;
  }
  if (!cur) { const n = await api('POST', 'issues', { title, body, labels: [label] }); console.log(`${label}: abierto #${n.number}`); return; }
  const before = (cur.body || '').match(SIG_RE);
  await api('PATCH', `issues/${cur.number}`, { title, body });   // editar no envia notificacion
  if (!before || before[1] !== sig(items)) { await api('POST', `issues/${cur.number}/comments`, { body: 'Ha cambiado lo que falla:\n\n' + items.map(s => '- ' + s).join('\n') }); console.log(`${label}: #${cur.number} actualizado con comentario`); }
  else console.log(`${label}: #${cur.number} sigue igual (sin comentario nuevo)`);
}

try {
  await sync('web-alerta', R.problems, `La web necesita atencion: ${R.problems.length} problema(s)`, 'El vigilante de dehesaindex.com ha encontrado algo que afecta a los visitantes:');
  await sync('web-aviso', R.warnings, `Aviso de la web: ${R.warnings.length} punto(s) a vigilar`, 'Nada esta roto todavia, pero conviene mirarlo antes de que lo este:');
  // Vigilancias semanales que escriben sus propios ficheros (update-actions-watch.yml, update-source-watch.yml)
  const watch = (f) => { try { return JSON.parse(readFileSync(f, 'utf8')); } catch (e) { return null; } };
  const A = watch('data/actions-watch.json');
  if (A) await sync('mantenimiento', A.items.map(i => i.text), `Mantenimiento de la automatizacion: ${A.items.length} punto(s)`, `Nada esta roto: son versiones nuevas o fines de soporte de lo que usan los workflows (comprobado el ${A.checkedAt}). Conviene actualizarlo antes de que GitHub retire lo viejo:`);
  const S = watch('data/source-watch.json');
  if (S) await sync('fuentes-revisar', S.items.map(i => i.text), `Fuentes a revisar: ${S.items.length} enlace(s) o licencia(s)`, `La vigilancia semanal de las fuentes (comprobado el ${S.checkedAt}) ha encontrado enlaces rotos o paginas de licencia que han cambiado. No se ha tocado nada: hay que revisarlo a mano.`);
  const E = watch('data/endpoint-watch.json');
  if (E) await sync('fuentes-datos', E.items.map(i => i.text), `Direcciones de datos movidas: ${E.items.length} fichero(s) o API(s)`, `La vigilancia semanal de las direcciones exactas de datos (comprobado el ${E.checkedAt}) ha encontrado fuentes oficiales que ya no devuelven el fichero. Conviene arreglar el script antes de que falle la ejecucion programada:`);
  // Flujos de datos que fallan 2 ejecuciones seguidas (no una suelta: un tropiezo puntual de la fuente se arregla solo). Se excluyen los pausados,
  // los cortes del proveedor (ya explicados en el estado) y la copia duplicada que lanza un bot tras una ejecucion buena.
  const P = watch('data/pipeline-status.json');
  if (P) {
    const bad = P.pipelines.filter(p => (p.consecutiveFailures || 0) >= 2 && p.status === 'error' && !p.paused && !p.sourceUnavailable && !(p.last && p.last.note === 'duplicate-after-success'));
    await sync('flujos-fallan', bad.map(p => `${p.workflow}: ${p.consecutiveFailures} fallos seguidos${p.last && p.last.reason ? ' (' + p.last.reason.slice(0, 160) + ')' : ''}${p.last && p.last.url ? ' ' + p.last.url : ''}`),
      `Flujos de datos que fallan: ${bad.length}`, `Estos flujos programados han fallado dos o mas veces seguidas (estado de ${P.generatedAt}). Un fallo suelto no avisa; dos seguidos suelen ser una fuente que cambio de direccion, de version o de formato:`);
  }
} catch (e) { console.log('::warning::No se pudo actualizar el aviso en GitHub: ' + e.message); }
