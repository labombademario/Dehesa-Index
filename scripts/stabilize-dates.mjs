#!/usr/bin/env node
/* Fechas estables en las paginas generadas. Se ejecuta al final de build-seo-pages.mjs (tras los generadores, los enlaces cruzados
   y la puerta de calidad) y antes de sitemap-lastmod.mjs.
   Cada pagina generada lleva la fecha del dia en que se construyo («Pagina generada el ...», «Data updated ...», dateModified).
   Si una pagina solo se diferencia de la version ya publicada en main en esa fecha, se devuelve a la version publicada: su
   contenido no ha cambiado y no tiene sentido reescribirla. Antes cada reconstruccion reescribia ~2.900 paginas por la fecha y
   eso era una parte grande del crecimiento del repositorio. Las paginas con datos nuevos se escriben como siempre, con la fecha de hoy.
   Uso: node scripts/stabilize-dates.mjs [rutas...]   (por defecto, las carpetas de paginas generadas) */
import fs from 'node:fs';
import { execFileSync, spawnSync } from 'node:child_process';

const TODAY = new Date().toISOString().slice(0, 10);
const DIRS = process.argv.slice(2).length ? process.argv.slice(2) : ['datos', 'precios', 'regiones', 'denominaciones', 'en', 'fr', 'it', 'blog', 'index.html'];
const git = (...a) => execFileSync('git', a, { maxBuffer: 1 << 28 }).toString();

let changed;
try { changed = git('diff', '--name-only', 'HEAD', '--', ...DIRS.filter(d => fs.existsSync(d))).split('\n').filter(f => f.endsWith('.html')); }
catch (e) { console.log('stabilize-dates: sin git, no se toca nada'); process.exit(0); }

let restored = 0;
const candidates = changed.filter(f => { try { return fs.readFileSync(f, 'utf8').includes(TODAY); } catch (e) { return false; } });
if (candidates.length) {
  // contenido publicado de todas de una vez (git cat-file --batch)
  const r = spawnSync('git', ['cat-file', '--batch'], { input: candidates.map(f => 'HEAD:' + f).join('\n') + '\n', maxBuffer: 1 << 30 });
  const buf = r.stdout; let pos = 0; const old = new Map();
  for (const f of candidates) {
    const nl = buf.indexOf(10, pos); const head = buf.slice(pos, nl).toString(); pos = nl + 1;
    if (/ missing$/.test(head)) continue;
    const size = +head.split(' ')[2]; old.set(f, buf.slice(pos, pos + size).toString()); pos += size + 1;
  }
  for (const f of candidates) {
    const o = old.get(f); if (o === undefined) continue;
    const n = fs.readFileSync(f, 'utf8');
    const dates = new Set(o.match(/\d{4}-\d{2}-\d{2}/g) || []); dates.delete(TODAY);
    for (const d of dates) if (n.split(TODAY).join(d) === o) { fs.writeFileSync(f, o); restored++; break; }
  }
}
console.log(`fechas estables: ${changed.length} paginas cambiadas, ${restored} solo por la fecha (se dejan como estaban), ${changed.length - restored} con cambios reales`);
