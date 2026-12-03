#!/usr/bin/env node
// Limites de Cloudflare Workers (static assets) para lo que publica `wrangler deploy`:
//   - 25 MiB por fichero: un fichero mayor hace fallar el despliegue entero y la web deja de actualizarse.
//   - 20.000 ficheros por version (plan gratuito).
// Cuenta los ficheros versionados que se suben (git ls-files menos .assetsignore). Avisa al 90 % y falla al 100 %.
// Uso: node scripts/check-deploy-limits.mjs [--json]   (salida 1 si se supera un limite; los avisos no fallan)
import { execSync } from 'node:child_process';
import { readFileSync, statSync, existsSync } from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const MiB = 1024 * 1024;
const LIMITS = { fileBytes: 25 * MiB, files: 20000, warnRatio: 0.9 };

function globToRe(g) {
  return new RegExp('^' + g.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '[^/]*').replace(/\?/g, '[^/]') + '$');
}
// .assetsignore sigue la sintaxis de .gitignore. Aqui basta lo que usa el repo: nombres o globs sin «/» (casan con cualquier
// tramo de la ruta) y rutas con «/» (casan desde la raiz, como prefijo de carpeta).
function loadIgnore() {
  const f = path.join(ROOT, '.assetsignore');
  if (!existsSync(f)) return () => false;
  const pats = readFileSync(f, 'utf8').split('\n').map(s => s.trim()).filter(s => s && !s.startsWith('#'));
  const rules = pats.map(p => {
    const anchored = p.replace(/\/$/, '');
    if (anchored.includes('/')) { const re = globToRe(anchored.replace(/^\//, '')); return rel => { const seg = rel.split('/'); for (let i = 1; i <= seg.length; i++) if (re.test(seg.slice(0, i).join('/'))) return true; return false; }; }
    const re = globToRe(anchored);
    return rel => rel.split('/').some(s => re.test(s));
  });
  return rel => rules.some(r => r(rel));
}

const ignored = loadIgnore();
const files = execSync('git ls-files -z', { cwd: ROOT, maxBuffer: 256 * MiB }).toString().split('\0').filter(Boolean)
  .filter(f => !ignored(f)).filter(f => { try { return statSync(path.join(ROOT, f)).isFile(); } catch (e) { return false; } });
const sizes = files.map(f => [f, statSync(path.join(ROOT, f)).size]).sort((a, b) => b[1] - a[1]);

const fails = [], warns = [];
for (const [f, s] of sizes) {
  if (s > LIMITS.fileBytes) fails.push(`${f}: ${(s / MiB).toFixed(1)} MiB supera el limite de Cloudflare (25 MiB por fichero): el despliegue fallara`);
  else if (s > LIMITS.fileBytes * LIMITS.warnRatio) warns.push(`${f}: ${(s / MiB).toFixed(1)} MiB, cerca del limite de 25 MiB por fichero (quedan ${((LIMITS.fileBytes - s) / MiB).toFixed(1)} MiB)`);
}
if (files.length > LIMITS.files) fails.push(`${files.length} ficheros a publicar: supera el limite de ${LIMITS.files} del plan gratuito de Cloudflare`);
else if (files.length > LIMITS.files * LIMITS.warnRatio) warns.push(`${files.length} ficheros a publicar, cerca del limite de ${LIMITS.files}`);

const out = { checkedAt: new Date().toISOString(), files: files.length, maxFiles: LIMITS.files,
  largest: sizes.slice(0, 5).map(([f, s]) => ({ file: f, MiB: +(s / MiB).toFixed(2) })), maxFileMiB: 25, warns, fails };
if (process.argv.includes('--json')) console.log(JSON.stringify(out));
else {
  console.log(`Despliegue Cloudflare: ${files.length} ficheros (limite ${LIMITS.files}); mayor ${out.largest[0] ? out.largest[0].file + ' ' + out.largest[0].MiB + ' MiB' : '-'} (limite 25 MiB)`);
  for (const w of warns) console.log((process.env.GITHUB_ACTIONS ? '::warning::' : 'AVISO ') + w);
  for (const f of fails) console.log((process.env.GITHUB_ACTIONS ? '::error::' : 'FALLA ') + f);
}
process.exit(fails.length ? 1 : 0);
