/* Worker de dehesaindex.com. La web sigue siendo estática (assets); este código solo atiende /api/* (wrangler.jsonc, run_worker_first).
   GET /api/tiempo?id=<id de GeoNames de data/es-towns.json> -> previsión a 7 días de ese pueblo.
   Fuente: MET Norway, Locationforecast 2.0 «complete» (CC BY 4.0). Condiciones de la API: User-Agent con contacto, coordenadas con 4
   decimales como máximo y no repetir una petición antes de que caduque (Expires): por eso se guarda en la caché de Cloudflare.
   Solo se aceptan pueblos de nuestra lista, para que esto no sea un intermediario abierto. No se registra nada de quien pregunta.
   El resumen por días es el mismo que el de scripts/update-weather-forecast.py (scripts/test-worker-tiempo.mjs los compara). */
const UA = 'dehesaindex.com/1.0 (+https://dehesaindex.com; dehesaindex@gmail.com)';
const API = 'https://api.met.no/weatherapi/locationforecast/2.0/complete';
const DAYS = 7, KEEP = 12 * 3600, STALE_MAX = 30 * 3600e3, MIN_TTL = 1800e3;
let towns = null;

const round1 = (x) => Math.round(x * 10) / 10;
export function daily(doc, tz, now) {
  const H = 3600e3, ts = doc.properties.timeseries.slice().sort((a, b) => (a.time < b.time ? -1 : 1)), ivs = [];
  let covered = null;
  for (const t of ts) {
    const t0 = Date.parse(t.time), d = t.data;
    if (t0 + H <= now) continue;
    const inst = d.instant && d.instant.details ? d.instant.details.air_temperature : undefined;
    if (covered !== null && t0 < covered) { if (inst != null) ivs.push([t0, t0, inst, inst, 0]); continue; }
    const n1 = d.next_1_hours, n6 = d.next_6_hours;
    if (n1 && n1.details && n1.details.precipitation_amount != null) { ivs.push([t0, t0 + H, inst, inst, n1.details.precipitation_amount]); covered = t0 + H; }
    else if (n6 && n6.details && n6.details.precipitation_amount != null) {
      const det = n6.details; let hi = det.air_temperature_max != null ? det.air_temperature_max : inst, lo = det.air_temperature_min != null ? det.air_temperature_min : inst;
      if (inst != null) { hi = hi == null ? inst : Math.max(hi, inst); lo = lo == null ? inst : Math.min(lo, inst); }
      ivs.push([t0, t0 + 6 * H, hi, lo, det.precipitation_amount]); covered = t0 + 6 * H;
    } else break;
  }
  if (!ivs.length) return [];
  const fmt = new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
  const local = (ms) => { const p = {}; for (const x of fmt.formatToParts(ms)) p[x.type] = x.value; return { d: p.year + '-' + p.month + '-' + p.day, h: +p.hour, m: +p.minute }; };
  const end = Math.max(...ivs.map((v) => v[1])), start = local(Math.max(ivs[0][0], now)), days = new Map();
  for (const [a, , hi, lo, rain] of ivs) {
    const k = local(a).d; let r = days.get(k); if (!r) days.set(k, r = [null, null, 0]);
    if (hi != null) r[0] = r[0] === null ? hi : Math.max(r[0], hi);
    if (lo != null) r[1] = r[1] === null ? lo : Math.min(r[1], lo);
    r[2] += rain || 0;
  }
  const out = [], keys = [...days.keys()].sort();
  for (const k of keys) {
    if (k < start.d) continue;
    const next = new Date(Date.parse(k + 'T00:00:00Z') + 24 * H).toISOString().slice(0, 10);
    if (local(end + H).d < next) break;   // día sin cubrir entero (se admite 1 h por bloques que cruzan la medianoche)
    let [hi, lo, rain] = days.get(k); if (hi === null || lo === null) continue;
    hi = round1(hi); lo = round1(lo); rain = round1(rain);
    const row = [k, hi, lo, rain, (lo <= 0 ? 'F' : '') + (hi > 35 ? 'H' : '') + (rain >= 20 ? 'R' : '')];
    if (k === start.d && (start.h || start.m)) row.push(start.h);
    out.push(row);
    if (out.length >= DAYS + (out[0].length === 6 ? 1 : 0)) break;
  }
  return out;
}

function json(body, status, maxAge) {
  return new Response(JSON.stringify(body), { status: status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': maxAge ? 'public, max-age=' + maxAge : 'no-store', 'X-Content-Type-Options': 'nosniff' } });
}

async function townById(env, url, id) {
  if (!towns) {
    const r = await env.ASSETS.fetch(new URL('/data/es-towns.json', url));
    if (!r.ok) throw new Error('es-towns ' + r.status);
    towns = new Map((await r.json()).towns.map((t) => [t[0], t]));
  }
  return towns.get(id);
}

export async function tiempo(request, env, ctx, now) {
  const url = new URL(request.url), raw = url.searchParams.get('id') || '';
  if (!/^\d{1,10}$/.test(raw)) return json({ error: 'id' }, 400);
  const t = await townById(env, url, +raw);
  if (!t) return json({ error: 'unknown' }, 404, 3600);
  const [id, name, prov, lat, lon, alt] = t, cache = caches.default, key = new Request(url.origin + '/api/tiempo?id=' + id);
  const hit = await cache.match(key), old = hit ? await hit.json() : null;
  if (old && now < old.expires) return reply(old, now);
  const headers = { 'User-Agent': UA };
  if (old && old.lastModified) headers['If-Modified-Since'] = old.lastModified;
  let out = null;
  try {
    const r = await fetch(API + '?lat=' + lat.toFixed(4) + '&lon=' + lon.toFixed(4) + (alt != null ? '&altitude=' + alt : ''), { headers: headers, signal: AbortSignal.timeout(8000) });
    const expires = Math.max(Date.parse(r.headers.get('Expires') || '') || 0, now + MIN_TTL);
    if (r.status === 304 && old) out = Object.assign({}, old, { expires: expires, checked: now });
    else if (r.ok) {
      const doc = await r.json(), tz = prov === '35' || prov === '38' ? 'Atlantic/Canary' : 'Europe/Madrid';
      if (!daily(doc, tz, now).length) throw new Error('sin dias');
      // se guarda el dato de origen ya recortado, para que «hoy» se calcule en cada respuesta
      const slim = { properties: { timeseries: doc.properties.timeseries } };
      out = { id: id, name: name, prov: prov, tz: tz, updatedAt: doc.properties.meta.updated_at, lastModified: r.headers.get('Last-Modified'), expires: expires, checked: now, doc: slim };
    } else throw new Error('met ' + r.status);
  } catch (e) {
    console.log('tiempo', id, String(e));
    if (old && now - old.checked < STALE_MAX) return reply(old, now);
    return json({ error: 'upstream' }, 502);
  }
  ctx.waitUntil(cache.put(key, json(out, 200, KEEP)));
  return reply(out, now);
}

function reply(c, now) {
  const days = daily(c.doc, c.tz, now);
  if (!days.length) return json({ error: 'upstream' }, 502);
  return json({ id: c.id, name: c.name, prov: c.prov, updatedAt: c.updatedAt, source: 'MET Norway', license: 'CC BY 4.0', days: days }, 200, 900);
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.pathname !== '/api/tiempo') return env.ASSETS.fetch(request);
    if (request.method !== 'GET') return json({ error: 'method' }, 405);
    try { return await tiempo(request, env, ctx, Date.now()); }
    catch (e) { console.log('tiempo', String(e)); return json({ error: 'internal' }, 500); }
  }
};
