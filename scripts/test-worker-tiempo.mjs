// Prueba del worker de tiempo por pueblo (worker/index.js), sin red: MET Norway y la caché se simulan.
// El resumen por días debe coincidir con el de scripts/update-weather-forecast.py.
import { execFileSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const src = fs.readFileSync(path.join(ROOT, 'worker/index.js'), 'utf8');
const W = await import('data:text/javascript;base64,' + Buffer.from(src).toString('base64'));
let fails = 0, n = 0;
const ok = (c, m) => { n++; if (!c) { fails++; console.log('FALLO', m); } };

// serie sintética: 60 pasos horarios y luego bloques de 6 h
function doc(start) {
  const ts = [], H = 3600e3; let t = Date.parse(start);
  for (let i = 0; i < 60; i++, t += H) ts.push({ time: new Date(t).toISOString().replace('.000', ''), data: { instant: { details: { air_temperature: 8 + 10 * Math.sin(i / 4) - (i > 40 ? 12 : 0) } }, next_1_hours: { details: { precipitation_amount: i % 7 === 0 ? 3.3 : 0 } } } });
  for (let i = 0; i < 36; i++, t += 6 * H) ts.push({ time: new Date(t).toISOString().replace('.000', ''), data: { instant: { details: { air_temperature: 20 + (i % 4) * 5 } }, next_6_hours: { details: { air_temperature_max: 24 + (i % 4) * 4, air_temperature_min: 14 - (i % 3), precipitation_amount: i % 5 === 0 ? 25.04 : 0.2 } } } });
  return { properties: { meta: { updated_at: start }, timeseries: ts } };
}
const PY = 'import json,sys,importlib.util,datetime;from zoneinfo import ZoneInfo\n' +
  's=importlib.util.spec_from_file_location("u",sys.argv[1]);u=importlib.util.module_from_spec(s);s.loader.exec_module(u)\n' +
  'a=json.load(sys.stdin);print(json.dumps(u.daily(a["doc"],ZoneInfo(a["tz"]),u.ptime(a["now"]))))';
for (const [start, now, tz] of [['2026-12-25T09:00:00Z', '2026-12-25T09:20:00Z', 'Europe/Madrid'], ['2026-07-10T22:00:00Z', '2026-07-10T22:00:00Z', 'Europe/Madrid'],
  ['2026-03-28T23:00:00Z', '2026-03-28T23:30:00Z', 'Atlantic/Canary'], ['2026-10-24T13:00:00Z', '2026-10-24T13:05:00Z', 'Europe/Madrid']]) {
  const d = doc(start), js = W.daily(d, tz, Date.parse(now));
  const py = JSON.parse(execFileSync('python3', ['-c', PY, path.join(ROOT, 'scripts/update-weather-forecast.py')], { input: JSON.stringify({ doc: d, tz, now }) }).toString());
  ok(js.length === py.length && js.length >= 7, 'número de días ' + start + ': ' + js.length + ' / ' + py.length);
  js.forEach((r, i) => { const p = py[i] || []; ok(r[0] === p[0] && [1, 2, 3].every((k) => Math.abs(r[k] - p[k]) <= 0.11) && r[4] === p[4] && r[5] === p[5], start + ' día ' + i + ': ' + JSON.stringify(r) + ' / ' + JSON.stringify(p)); });
}

// peticiones: lista, caché, caducidad y fallo de la fuente
const store = new Map();
globalThis.caches = { default: { match: async (k) => store.has(k.url) ? new Response(store.get(k.url)) : undefined, put: async (k, r) => { store.set(k.url, await r.text()); } } };
let calls = [], mode = 'ok';
const NOW = Date.parse('2026-12-25T09:20:00Z');
globalThis.fetch = async (u, o) => {
  calls.push({ u: String(u), h: o.headers });
  if (mode === 'down') return new Response('', { status: 503 });
  if (mode === '304') return new Response(null, { status: 304, headers: { Expires: new Date(NOW + 8 * 3600e3).toUTCString() } });
  return new Response(JSON.stringify(doc('2026-12-25T09:00:00Z')), { headers: { Expires: new Date(NOW + 1800e3).toUTCString(), 'Last-Modified': 'Fri, 25 Dec 2026 09:00:00 GMT' } });
};
const env = { ASSETS: { fetch: async () => new Response(fs.readFileSync(path.join(ROOT, 'data/es-towns.json'), 'utf8')) } };
const waits = [], ctx = { waitUntil: (p) => waits.push(p) };
const ask = async (q, at) => { const r = await W.tiempo(new Request('https://dehesaindex.com/api/tiempo' + q), env, ctx, at); await Promise.all(waits); return { s: r.status, b: await r.json() }; };

let r = await ask('?id=2513893', NOW);
ok(r.s === 200 && r.b.name === 'Miajadas' && r.b.prov === '10' && r.b.days.length >= 7, 'Miajadas');
ok(calls.length === 1 && calls[0].u.includes('lat=39.1513&lon=-5.9084&altitude=298') && /dehesaindex@gmail\.com/.test(calls[0].h['User-Agent']), 'petición a MET Norway');
await ask('?id=2513893', NOW + 60e3); ok(calls.length === 1, 'antes de caducar no se repite la petición');
mode = '304'; r = await ask('?id=2513893', NOW + 3600e3); ok(r.s === 200 && calls.length === 2 && calls[1].h['If-Modified-Since'], '304 reutiliza el dato');
mode = 'down'; r = await ask('?id=2513893', NOW + 10 * 3600e3); ok(r.s === 200, 'con la fuente caída se sirve el dato reciente');
r = await ask('?id=2513893', NOW + 45 * 3600e3); ok(r.s === 502, 'con la fuente caída no se sirve un dato de hace más de 30 h');
ok((await ask('?id=1', NOW)).s === 404, 'pueblo que no está en la lista');
ok((await ask('?id=abc', NOW)).s === 400 && (await ask('', NOW)).s === 400, 'id no válido');
ok((await W.default.fetch(new Request('https://dehesaindex.com/api/tiempo?id=1', { method: 'POST' }), env, ctx)).status === 405, 'solo GET');
console.log(n + ' comprobaciones, ' + fails + ' fallos'); process.exit(fails ? 1 : 0);
