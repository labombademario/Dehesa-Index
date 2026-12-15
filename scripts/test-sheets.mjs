// Prueba de sheets/dehesa.gs (Google Apps Script) con la caché y la descarga simuladas sobre data/api/v1.
import fs from 'fs'; import path from 'path'; import vm from 'vm';
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..'); let fetches = 0, fail = 0, n = 0; const store = {};
const ctx = { console, CacheService: { getScriptCache: () => ({ get: k => store[k] || null, putAll: o => Object.assign(store, o) }) },
  UrlFetchApp: { fetch: u => { fetches++; const p = path.join(ROOT, 'data/api/v1', u.split('/v1/')[1]); return fs.existsSync(p) ? { getResponseCode: () => 200, getContentText: () => fs.readFileSync(p, 'utf8') } : { getResponseCode: () => 404, getContentText: () => '' }; } } };
vm.createContext(ctx); vm.runInContext(fs.readFileSync(path.join(ROOT, 'sheets/dehesa.gs'), 'utf8'), ctx);
const L = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/api/v1/latest.json'))).series, X = L.find(x => x.id === 'us/maiz');
const eq = (name, got, want) => { n++; if (JSON.stringify(got) !== JSON.stringify(want)) { fail++; console.log('FALLA', name, JSON.stringify(got), '!=', JSON.stringify(want)); } };
eq('valor', ctx.DEHESA('maiz', 'us'), X.value); eq('fecha con alias', ctx.DEHESA('Maíz', 'EEUU', 'fecha'), X.date); eq('unidad', ctx.DEHESA('maiz', 'us', 'unit'), X.unit);
eq('una sola descarga de latest.json', fetches, 1); eq('cambio', ctx.DEHESA('maiz', 'estados unidos', 'cambio'), X.changePct); eq('atribución', ctx.DEHESA('maiz', 'us', 'atribucion'), X.attribution);
for (const s of L) { const [r, p] = s.id.split('/'); if (ctx.DEHESA(p, r) !== s.value) { fail++; console.log('FALLA', s.id); } n++; }
for (const [a, b] of [['noexiste', 'us'], ['maiz', 'marte']]) { n++; try { ctx.DEHESA(a, b); fail++; console.log('FALLA sin error', a, b); } catch (e) { } }
const h = ctx.DEHESA_HISTORIAL('trigo', 'eu', 3); eq('historial n', h.length, 3); eq('historial par', h[0].length, 2);
// latest.csv coincide con latest.json
const rows = fs.readFileSync(path.join(ROOT, 'data/api/v1/latest.csv'), 'utf8').trim().split('\n'); eq('csv filas', rows.length - 1, L.length);
console.log(n + ' comprobaciones, ' + fail + ' fallos'); process.exit(fail ? 1 : 0);
