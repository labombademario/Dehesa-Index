// Respuestas del buscador (fase 1): cada pregunta de scripts/answers-cases.json debe producir la intención esperada y,
// cuando hay cifra, esa cifra debe ser EXACTAMENTE la del fichero de datos (nada inventado, nada convertido).
import fs from 'fs'; import path from 'path'; import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..'), D = p => path.join(ROOT, 'data', p);
globalThis.window = undefined;
globalThis.document = undefined;
require(path.join(ROOT, 'js/search.js'));
const DIIdentity = require(path.join(ROOT, 'js/instrument-identity.js')); globalThis.DIIdentity = DIIdentity;
globalThis.DIUsdaCal = require(path.join(ROOT, 'js/usda-calendar.js'));
const DICite = require(path.join(ROOT, 'js/cite.js')); globalThis.DICite = DICite; DICite.use(JSON.parse(fs.readFileSync(D('license-registry.json'), 'utf8')));
const A = require(path.join(ROOT, 'js/answers.js'));
const idx = JSON.parse(fs.readFileSync(D('search-index.json'), 'utf8')).entries;
const products = A.productsFrom(idx);
const env = { today: '2026-10-01', products, tokScore: globalThis.DehesaSearch._tokScore, href: u => u,
  town: id => Promise.resolve({ id, days: [0, 1, 2, 3, 4, 5].map(i => ['2026-10-0' + (i + 1), 25, 12, i, '']) }),
  provider: { json: p => new Promise((res, rej) => { try { res(JSON.parse(fs.readFileSync(D(p), 'utf8'))); } catch (e) { rej(e); } }) } };
const cases = ['answers-cases.json', 'answers-cases-extra.json', 'answers-cases-more.json', 'answers-cases-data.json'].flatMap(f => JSON.parse(fs.readFileSync(path.join(ROOT, 'scripts', f), 'utf8')));   // extra: ~600 consultas generadas por plantillas (precio, variación, región, estado, comercio, balance, calendario, negativas)
const latest = r => JSON.parse(fs.readFileSync(D('prices/latest/' + r + '.json'), 'utf8')).observations;
// Parte 2 (js/answers-more.js): cada cifra de «raw» se vuelve a calcular aquí leyendo el fichero original, sin usar el código de la web
const J = p => JSON.parse(fs.readFileSync(D(p), 'utf8')), lastNN = a => { for (let i = a.length - 1; i >= 0; i--) if (a[i] != null) return i; return -1; };
const PV = {}; for (const [k, p] of Object.entries(J('spain-crops/crops-cereales.json').provinces)) PV[k] = p;
const CC = { PV: '01 20 48', CM: '02 13 16 19 45', VC: '03 12 46', AN: '04 11 14 18 21 23 29 41', IB: '07', CL: '05 09 24 34 37 40 42 47 49', EX: '06 10', CT: '08 17 25 43', GA: '15 27 32 36', AR: '22 44 50', RI: '26', MD: '28', MC: '30', NC: '31', AS: '33', CN: '35 38', CB: '39' };
const SL = { EX: 'extremadura', AR: 'aragon', GA: 'galicia', CL: 'cyl', CT: 'cataluna', AN: 'andalucia', AS: 'asturias', CB: 'cantabria', NC: 'navarra', PV: 'paisvasco', CM: 'clm' };
const provs = p => !p ? ['ES'] : CC[p] ? CC[p].split(' ') : [p], cu = p => CC[p] ? p : Object.keys(CC).find(k => CC[k].split(' ').includes(p)), add = a => a.reduce((x, y) => x + y, 0), near = (a, b) => Math.abs(a - b) <= 1e-6 * Math.max(1, Math.abs(b));
// Parte 4 (js/answers-data.js): igual que la parte 2, cada cifra se recalcula desde el fichero original
const HT = x => { const p = String(x.period), M = { JAN: 1, FEB: 2, MAR: 3, APR: 4, MAY: 5, JUN: 6, JUL: 7, AUG: 8, SEP: 9, OCT: 10, NOV: 11, DEC: 12 }; let m; return new Date(Date.UTC(x.year, M[p] ? M[p] - 1 : (m = /^(\d{1,2})(?:-(\d{1,2}))?$/.exec(p)) ? +m[1] - 1 : 0, m && m[2] ? +m[2] : 1)).toISOString().slice(0, 10); };
function dataCheck(c, a) {
  const e = c.expect, k = a.intent.data, out = [], raw = (a.cards[0] || {}).raw || [], eq = (n, got, want) => { if (typeof want !== 'number' || !near(got, want)) out.push(n + ': ' + got + ' != ' + want); };
  if (e.data === 'follow') { const t = A.render(a, c.lang, String); e.has.forEach(h => { if (!t.includes(h)) out.push('seguimiento sin «' + h + '»'); }); if (!a.intent.follow) out.push('no dice cómo lo ha entendido'); return out; }
  if (k !== e.data) out.push('tipo ' + k + ' != ' + e.data);
  if (e.noCards) { if (a.cards.length) out.push('no debía haber tarjetas'); if (!a.notes.length) out.push('sin explicación'); return out; }
  // Noticias por tema: sin tarjetas solo vale si news.json de verdad no tiene titulares del tema (se comprueba aquí aparte)
  const newsNorm = t => ' ' + String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ') + ' ';
  const DISK = [['lengua azul', 'bluetongue', 'fievre catarrhale', 'lingua blu', 'blue tongue'], ['peste porcina', 'swine fever', 'peste porcine', 'peste suina'], ['gripe aviar', 'influenza aviar', 'bird flu', 'avian influenza', 'grippe aviaire', 'aviaria']];
  const topicW = k === 'topicnews' ? newsNorm(String(a.heading || '').split(' · ')[1] || '') : '', topicK = DISK.find(g => g.some(w => newsNorm(w) === topicW));
  const noNews = k === 'topicnews' && !!topicK && a.notes.length && !J('news.json').items.some(x => topicK.some(w => newsNorm(Object.values(x.headline).join(' ')).includes(newsNorm(w))));
  if (!a.cards.length && !noNews) out.push('sin tarjetas');
  for (const x of a.cards) { if (!x.dateTxt) out.push('tarjeta sin fecha'); if (!x.source) out.push('tarjeta sin fuente'); if (!x.raw) out.push('tarjeta sin cifras comprobables'); }
  if (k === 'eucmp') { const all = fs.readdirSync(D('eu')).filter(f => f.endsWith('.json')).flatMap(f => J('eu/' + f).series || []); if (a.cards.length && !all.some(s => a.cards.every(x => x.raw.every(r => { const v = s.regions.filter(g => g.c === r.k && g.last).map(g => g.last[1]); return v.some(y => near(r.v, y)) || (v.length > 1 && r.v >= Math.min(...v) && r.v <= Math.max(...v)); })))) out.push('las cifras no salen de una sola serie'); }
  if (k === 'cal') { const d = J('es-crop-calendar.json'); a.cards.forEach(x => x.raw.forEach(r => { const [id, code, kk, m] = r.k.split('|'), c = d.crops.find(y => y.id === id); eq(r.k, r.v, c && c.places[code][kk][m]); })); }
  if (k === 'adis') { const d = J('eu-outbreaks.json'); a.cards.forEach(x => x.raw.forEach(r => { const [id, cc] = r.k.split('|'), y = d.diseases.find(z => z.id === id); eq(r.k, r.v, y && y.c[cc] && y.c[cc][0]); if (e.cc && cc !== e.cc) out.push('otro país ' + cc); })); }
  const places = e.places || [], head = (sp, pl, j) => { const d = J('spain-livestock/livestock-' + sp + '.json'); return add(provs(pl).map(x => d.v[x]['01'][j ?? d.periods.length - 1])); };
  if (k === 'macro') { const s = J('eu-regions-macro.json').regions[e.cc][e.r][e.want]; eq(e.want, raw[0].v, s.at(-1)[1]); }
  if (k === 'forecast' && e.town) { if (!a.heading.includes(e.town)) out.push('pueblo: ' + a.heading); eq('lluvia', raw[0].v, e.weekend ? 5 : 10); }
  else if (k === 'forecast') { const d = J('weather-forecast.json'), pt = e.prov ? d.provinces.ES[e.prov] : d.points[e.cc][e.r]; eq('lluvia', raw[0].v, pt.days.filter(x => x[0] >= env.today).slice(0, 5).reduce((s, x) => s + x[3], 0)); }
  if (k === 'damplace') a.cards.forEach(x => { const [b] = x.raw[0].k.split('|'), y = J('spain-reservoirs.json').series[b]; eq(x.raw[0].k, x.raw[0].v, y.stored.at(-1)); });
  if (k === 'coplace') { const d = J('companies/ES-' + (e.cc || 'AR') + '.json'); a.cards.forEach(x => { const t = x.raw[0].k, n = d.rows.filter(r => r[3].includes(t) && (!e.prov || r[2] === e.prov)).length; if (e.prov !== null) eq('empresas ' + t, x.raw[0].v, n); }); }
  if (k === 'cork') { const d = J('es-cork.json'), y = d.years[Object.keys(d.years).sort().at(-1)], z = J('es-cork-anuario2021.json').series.filter(x => x.production && x.value).at(-1); a.cards.forEach(x => eq(x.raw[0].k, x.raw[0].v, x.raw[0].k === 'price' ? z.value * 1000 / z.production : /Extremadura/.test(a.heading) ? y.ccaa.EX : y.total)); }
  if (k === 'mapaprice' || k === 'twocrops') a.cards.forEach(x => { const t = J('spain-stats.json').countries.ES.series.find(z => z.id === x.raw[0].k); eq(t.id, x.raw[0].v, new Map(t.points).get(x.period)); });
  if (k === 'renta') { const d = J('spain-income/cea.json'), rx = /RENTA AGRARIA/; if (e.col) { const t = d.regional[Object.keys(d.regional).sort().at(-1)]; eq('renta', raw[0].v, t.items.find(z => rx.test(z.label)).v[t.regions.indexOf(e.col)]); } else eq('renta', raw[0].v, d.national.find(z => rx.test(z.label)).v.at(-1)); }
  if (k === 'seguroes') eq('polizas', raw[0].v, J('enesa-contratacion.json').annual.filter(x => !x.provisional).at(-1).polizas);
  if (k === 'ham') eq('0203', raw[0].v, J('eu-trade-products.json').reporters.ES['0203'].exp.world.at(-1));
  if (k === 'focos' && !e.noCards) eq('focos', raw[0].v, J('spain-health/focos.json').focos.filter(f => f.kind === e.disease && (!e.ccaa || f.ccaa === e.ccaa)).length);
  if (k === 'topicnews') { const ids = new Set(J('news.json').items.map(x => x.id)); a.cards.forEach(x => { if (!ids.has(x.raw[0].k)) out.push('noticia que no está'); }); }
  if (k === 'giplace') { const d = J('gi/ES.json'); eq('denominaciones', raw[0].v, ['wine', 'cheese', 'food', 'spirit'].reduce((s, g) => s + d[g].filter(x => (x.r || []).includes(e.ccaa)).length, 0)); }
  if (k === 'diesel') eq('gasóleo', raw[0].v, J('diesel-eu-countries.json').countries[e.cc].price);
  if (k === 'cmplive') raw.forEach(r => eq(r.k, r.v, head(e.sp, r.k)));
  if (k === 'cmpmilk') raw.forEach(r => { const s = J('spain-milk/infolac.json').ccaa[SL[r.k]].production; eq(r.k, r.v, s[lastNN(s)]); });
  const psd = slug => J('supply-demand.json').commodities.find(x => x.id === slug);
  if (k === 'cmpprod') { const d = psd(e.product), n = { CA: 'Canada', AU: 'Australia' }; raw.forEach(r => eq(r.k, r.v, d.countries[n[r.k]].years[d.latestMarketYear].production)); }
  if (k === 'evoprod') { const d = psd(e.product); raw.forEach(r => eq(r.k, r.v, d.countries[e.cc].years[r.k].production)); }
  if (k === 'evolive') { const d = J('spain-livestock/livestock-' + e.sp + '.json'); raw.forEach(r => eq(r.k, r.v, head(e.sp, places[0], d.periods.indexOf(r.k)))); }
  if (k === 'evoprice') a.cards.forEach(x => x.raw.forEach(r => { const [reg, date] = r.k.split('|'), h = J('prices/history/' + reg + '/' + e.product + '.json').history.find(y => HT(y) === date); eq(r.k, r.v, h && h.value); }));
  if (k === 'calc') a.cards.forEach(x => x.raw.forEach(r => { const o = latest(r.k).filter(y => y.product === e.product), u = { t: 1000, tonelada: 1000, ton_corta: 907.18474, cwt: 45.359237, '100kg': 100, kg: 1, bushel: 27.2155 }; if (!o.some(y => near(r.v, y.value * e.kg / u[y.unit]))) out.push('cálculo ' + r.k); }));
  if (k === 'bushel') eq('kg', raw[0].v, e.kg);
  if (k === 'gi') eq('registro', raw[0].v, J('gi/' + e.cc + '.json')[e.cat].length);
  if (k === 'giname') eq('año', raw[0].v, J('gi/ES.json').cheese.find(x => x.n[0] === 'Torta del Casar').y);
  if (k === 'pac') { const d = J('app/v1/pac.json').pac, i = d.years.indexOf('2026'); eq('directos', raw[0].v, d.direct.find(x => x[0] === e.cc)[1][i]); eq('rural', raw[1].v, d.rural.find(x => x[0] === e.cc)[1][i]); }
  if (k === 'dam') { const s = J('spain-reservoirs.json').series[e.basin]; eq('embalsada', raw[0].v, s.stored.at(-1)); eq('capacidad', raw[1].v, s.capacity.at(-1)); }
  if (k === 'cond') { const d = J('crop-progress.json').crops.find(x => x.id === e.crop); if (e.st) { const r = d.states[e.st].at(-1); eq('buena', raw[0].v, r.g + r.e); } else { const r = d.seasons[Object.keys(d.seasons).sort().at(-1)].condition.at(-1); eq('buena', raw[0].v, r[4] + r[5]); } }
  const ser = (file, cc, id) => J(file).countries[cc].series.find(x => x.id === id);
  if (k === 'fish') a.cards.forEach(x => eq(x.raw[0].k, x.raw[0].v, ser('eurostat-fish-stats.json', e.cc, x.raw[0].k).latest));
  if (k === 'honey') { if (e.price) a.cards.forEach(x => eq(x.raw[0].k, x.raw[0].v, J('miel-es.json').series[x.raw[0].k].points.at(-1)[1])); else { const p = J('miel-ue.json').countries[e.cc].prod; eq('miel', raw[0].v, p[Object.keys(p).sort().at(-1)]); } }
  if (k === 'org' || k === 'farms' || k === 'age') { const f = J('eurostat-structure-stats.json').countries[e.cc] ? 'eurostat-structure-stats.json' : 'eurostat-structure2-stats.json'; raw.forEach(r => eq(r.k, r.v, ser(f, e.cc, r.k).latest)); }
  if (k === 'trade') a.cards.forEach(x => eq(x.raw[0].k, x.raw[0].v, ser('eu-trade-stats.json', e.cc, x.raw[0].k).latest));
  if (k === 'tradep') { if (e.cc === 'EU') { const d = psd('soja'), y = d.countries['European Union'].years[d.latestMarketYear]; eq('exp', raw[0].v, y.exports); eq('imp', raw[1].v, y.imports); } else { const x = J('views/trade-products/' + e.cc + '.json').reporters[e.cc][e.code]; eq('exp', raw[0].v, x.exp.world.at(-1)); eq('imp', raw[1].v, x.imp.world.at(-1)); } }
  if (k === 'share') { const d = psd(e.product); eq('ue', raw[0].v, d.countries['European Union'].years[d.latestMarketYear].production); eq('mundo', raw[1].v, d.world[d.latestMarketYear].production); }
  if (k === 'place') { const files = ['cereales', 'olivar', 'vinedo', 'frutales', 'industriales', 'leguminosas', 'tuberculos', 'citricos', 'otros_lenosos', 'hortalizas'].map(g => J('spain-crops/crops-' + g + '.json')); raw.forEach(r => { const q = files.map(f => f.campaigns[Object.keys(f.campaigns).sort().at(-1)].crops.find(y => y.c === r.k)).find(Boolean); eq(r.k, r.v, add(provs(places[0]).map(x => (q.v[x] || [])[0] || 0))); }); if (a.cards[1]) a.cards[1].raw.forEach(r => eq(r.k, r.v, head(r.k, places[0]))); }
  if (k === 'stcrops') raw.forEach(r => eq(r.k, r.v, J('nass-crops.json').series[r.k + ' - ACRES HARVESTED'].s[e.st].at(-1)[1]));
  if (k === 'whatx') { const d = J('views/trade-products/' + e.cc + '.json'), x = d.reporters[e.cc]; raw.forEach(r => eq(r.k, r.v, x[r.k].exp.world.at(-1))); }
  if (k === 'wine') { const d = J('wine-prices.json'); a.cards.forEach(x => eq(x.raw[0].k, x.raw[0].v, e.cc === 'ES' ? d.es.weeks.at(-1)[x.raw[0].k] : d.fr.series[x.raw[0].k + '.aop'].at(-1)[1])); }
  if (k === 'temp') { const d = J('eu-climate.json'); eq('temperatura', raw[0].v, d.countries[e.cc].t[d.months.indexOf(raw[0].k)]); }
  if (k === 'news') { const ids = new Set(J('news.json').items.map(x => x.id)); a.cards.forEach(x => { if (!ids.has(x.raw[0].k)) out.push('noticia que no está'); }); }
  if (k === 'pacdates') { const d = J('cap/index.json').watch.deadlines; a.cards.forEach(x => { if (!d.some(y => y.cc === e.cc && y.id === x.raw[0].k && y.date === x.period)) out.push('fecha que no está'); }); }
  return out;
}
function moreCheck(c, a) {
  const k = a.intent.more, p = a.intent.place, raw = (a.cards[0] || {}).raw || [], out = [], eq = (n, got, want) => { if (typeof want !== 'number' || !near(got, want)) out.push(n + ': ' + got + ' != ' + want); };
  if (a.cards.length && k !== 'stat' && k !== 'natprice' && k !== 'wprice' && a.cards.some(x => !x.raw && k !== 'pacdate')) out.push('tarjeta sin cifras comprobables');
  for (const x of a.cards) { if (!x.dateTxt && !x.date) out.push('tarjeta sin fecha'); if (!x.source && !x.src) out.push('tarjeta sin fuente'); if (!x.sid) out.push('tarjeta sin cita'); }
  if (k === 'rain') { const u = CC[p] ? J('region-grid-climate/ES.json').units.find(x => x.mapId === p) : J('es-climate-provinces.json').provinces.find(x => x.id === p), m = u.months[u.months.length - 1]; eq('lluvia', raw[0].v, m.precipMm); eq('temperatura', raw[1].v, m.tempC); }
  if (k === 'land') { const d = J('spain-land/land.json'), rent = /arrend|alquiler|rent/i.test(c.q); raw.forEach(r => { const s = rent ? d.rent.ccaa[cu(p)][r.k] : CC[p] ? d.price.ccaa[p][r.k] : [d.price.prov.values[p][r.k]]; eq('tierra ' + r.k, r.v, s[lastNN(s)]); }); }
  if (k === 'landrank') { const d = J('spain-land/land.json').price.ccaa, l = Object.keys(d).filter(x => x !== 'ES').map(x => [x, d[x].PT[d[x].PT.length - 1]]).sort((x, y) => y[1] - x[1]); raw.forEach((r, i) => { if (r.k !== l[i][0]) out.push('orden ' + r.k); eq(r.k, r.v, l[i][1]); }); }
  if (k === 'live') { const sp = { ovejas: 'ovino', sheep: 'ovino', moutons: 'ovino', pecore: 'ovino', vacas: 'bovino' }[Object.keys({ ovejas: 1, sheep: 1, moutons: 1, pecore: 1, vacas: 1 }).find(w => c.q.includes(w))], d = J('spain-livestock/livestock-' + sp + '.json'), j = d.periods.length - 1; eq('censo', raw[0].v, add(provs(p).map(x => d.v[x][/lecheras/.test(c.q) ? '11' : '01'][j]))); }
  if (k === 'liverank') { const s = /ibéricos/.test(c.q) ? ['porcino', '27'] : /cabras/.test(c.q) ? ['caprino', '01'] : ['bovino', '01'], d = J('spain-livestock/livestock-' + s[0] + '.json'), j = d.periods.length - 1, prov = /provincia/.test(c.q), l = (prov ? Object.keys(PV) : Object.keys(CC)).map(x => [x, add((prov ? [x] : provs(x)).map(y => (d.v[y] && d.v[y][s[1]] || [])[j] || 0))]).sort((x, y) => y[1] - x[1]); raw.forEach((r, i) => { if (r.k !== l[i][0]) out.push('orden ' + r.k + ' != ' + l[i][0]); eq(r.k, r.v, l[i][1]); }); }
  if (k === 'slau') { const d = J('spain-slaughter/slaughter.json'), y = /20\d\d/.exec(c.q), h = p ? d.ccaa[SL[cu(p)]][raw[0].k].heads : d.national[raw[0].k].heads; eq('sacrificio', raw[0].v, y ? add(h.filter((v, i) => d.periods[i].startsWith(y[0]) && v != null)) : h[lastNN(h)]); }
  if (k === 'milk') { const s = J('spain-milk/infolac.json').ccaa[SL[cu(p)]].production; eq('leche', raw[0].v, s[lastNN(s)]); }
  if (k === 'crop' || k === 'croprank') { const d = ['cereales', 'vinedo', 'olivar', 'frutales'].map(g => J('spain-crops/crops-' + g + '.json')), look = code => { for (const f of d) { const q = f.campaigns[Object.keys(f.campaigns).sort().pop()].crops.find(x => x.c === code); if (q) return q; } }, i = /superficie/.test(c.q) ? 0 : 4;
    if (k === 'crop') eq('cultivo', raw[0].v, add(provs(p).map(x => (look(raw[0].k).v[x] || [])[i] || 0)));
    else { const q = look(/cerezas/.test(c.q) ? 'NC2420' : 'OL1000'), prov = /provincia/.test(c.q), l = (prov ? Object.keys(PV) : Object.keys(CC)).map(x => [x, add((prov ? [x] : provs(x)).map(y => (q.v[y] || [])[i] || 0))]).sort((x, y) => y[1] - x[1]); raw.forEach((r, n) => { if (r.k !== l[n][0]) out.push('orden ' + r.k); eq(r.k, r.v, l[n][1]); }); } }
  if (k === 'oil') { const s = J('eu/aceite.json').series.find(x => x.id === 'extra-virgin-olive-oil-up-to-0-8'); a.cards.forEach(x => eq('aceite', x.raw[0].v, s.regions.find(r => r.c === 'ES' && r.m === x.raw[0].k).last[1])); }
  if (k === 'lonja') { const M = Object.values(J('views/lonjas.json').countries.ES).flat(); a.cards.forEach(x => { if (!M.some(m => m.m + '|' + m.var === x.raw[0].k && m.p[m.p.length - 1][1] === x.raw[0].v && m.p[m.p.length - 1][0] === x.period)) out.push('lonja ' + x.raw[0].k); if (x.raw[0].k.split('|')[0] !== PV[p]) out.push('otra provincia: ' + x.raw[0].k); }); }
  if (k === 'jcyl') { const s = J('es-jcyl-prices.json').products.find(x => x.name === (/jam/.test(c.q) ? 'CERDO CEBO IBÉRICO' : 'LECHE DE VACA')).series[raw[0].k]; eq('jcyl', raw[0].v, s[s.length - 1][1]); }
  if (k === 'pmn') { const s = J('spain-prices/pmn.json').series.find(x => x.id === raw[0].k).v; eq('pmn', raw[0].v, s[lastNN(s)]); }
  if (k === 'usland') { const d = J('us-states/IA.json').series; raw.forEach(r => { const q = d[r.k].points; eq(r.k, r.v, q[q.length - 1][1]); }); }
  if (k === 'world') { const id = { trigo: 'trigo', cerdo: 'cerdo' }[a.intent.product], d = J(id ? 'supply-demand.json' : 'world-production.json').commodities.find(x => x.id === (id || a.intent.product)), at = /produc/.test(c.q) ? 'production' : 'exports', y = d.latestMarketYear, l = Object.keys(d.countries).map(x => [x, (d.countries[x].years[y] || {})[at] || 0]).sort((x, z) => z[1] - x[1]); raw.forEach((r, i) => { if (r.k !== l[i][0]) out.push('orden ' + r.k); eq(r.k, r.v, l[i][1]); }); }
  if (k === 'stat') { const y = (/20\d\d/.exec(c.q) || [])[0]; a.cards.forEach(x => { const h = J('prices/history/' + x.region + '/' + x.product + '.json').history.filter(z => z.value && (!y || String(z.year) === y)).map(z => z.value), t = a.intent.stat; eq('stat ' + x.region, x.value, t === 'max' ? Math.max(...h) : t === 'min' ? Math.min(...h) : add(h) / h.length); }); }
  // regiones de otros países y comercio: «src» y «trade» del caso dicen de qué fichero y clave sale; aquí se lee ese fichero y se compara
  const e = c.expect, z = s => s && s.length ? s[s.length - 1] : null;
  if (e.cc && a.intent.cc !== e.cc) out.push('país ' + a.intent.cc + ' != ' + e.cc);
  if (e.src) { const [t, g, code] = e.src.split(':'), rest = e.src.slice(t.length + 1); let V = {};   // región -> [periodo, valor]
    if (t === 'eu') { const R0 = J('eu-regions-' + e.cc.toLowerCase() + '.json').regions; for (const r in R0) { const x = (R0[r][g] || {})[code], s = g === 'crops' ? x && x.prod : x; if (z(s)) V[r] = z(s); } }
    if (t === 'us' || t === 'usc') { const s = J(t === 'us' ? 'nass-livestock.json' : 'nass-crops.json').series[rest].s; for (const r in s) if (r !== 'OT' && z(s[r])) V[r] = z(s[r]); }
    if (t === 'ca') { const P = J('canada-provinces.json').provinces; for (const r in P) if (r !== 'CA' && P[r].crops && P[r].crops[rest]) V[r] = z(P[r].crops[rest].prod); }
    if (t === 'ar') { const P = J('ar-provinces.json'); for (const r in P.provinces) { const x = P.provinces[r][rest] && P.provinces[r][rest][P.lastCampaign]; if (x) V[r] = [P.lastCampaign, x[2]]; } }
    if (t === 'land') { const d = J('italy-land/land.json'); for (const r in d.regions) V[r] = [d.years[d.years.length - 1], d.regions[r][d.years.length - 1]]; }
    if (t === 'rain') { const m = z(J(rest).units.find(u => (u.mapId || u.region) === p).months); eq('lluvia', raw[0].v, m.precipMm); eq('temperatura', raw[1].v, m.tempC); }
    else if (p) eq('dato de ' + p, raw[0].v, V[p] && V[p][1]);
    else { const per = a.cards[0].period, l = Object.entries(V).filter(([, v]) => v && String(v[0]) === per).sort((x, y) => y[1][1] - x[1][1]); if (l.length < 2) out.push('sin regiones'); raw.forEach((r, i) => { if (!l[i] || r.k !== l[i][0]) out.push('orden ' + r.k); else eq(r.k, r.v, l[i][1][1]); }); } }
  if (e.trade) { const q = e.trade, d = J('views/trade-products/' + q.s + '.json'), x = d.reporters[q.s][q.key][q.dir], i = d.years.length - 1, norm = v => v === 'GB' ? 'UK' : v === 'GR' ? 'EL' : v, l = x.partners.filter(y => y.v[i] != null).sort((y, w) => w.v[i] - y.v[i]);
    if (a.intent.cc !== q.s && !/Brasil a España/.test(c.q)) out.push('país ' + a.intent.cc);
    if (q.partner) { const y = l.find(w => norm(w.c) === q.partner); if (!y || raw.length !== 1) out.push('no da el destino'); else eq('comercio', raw[0].v, y.v[i]); } else raw.forEach((r, n) => { if (r.k !== q.key + '|' + l[n].c) out.push('orden ' + r.k); eq(r.k, r.v, l[n].v[i]); });
    if (q.total) eq('total', a.cards[0].total, x.world[i]);
    if (e.absent && !a.notes.some(n => /no está entre/.test(n))) out.push('no avisa de que falta el destino'); }
  if (k === 'pacdate') { const D2 = J('cap/index.json').watch.deadlines.filter(x => x.cc === 'ES'); if (D2.find(x => x.id === 'advance').date.slice(5) !== '10-16' || D2.find(x => x.id === 'balance').date.slice(5) !== '12-01' || a.cards.length !== 2) out.push('fechas de la PAC'); }
  return out;
}
// erratas: se corrige la palabra y la respuesta dice cómo se ha entendido
const TYPOS = [['presio de la zebada', 'precio de la cebada'], ['precio del trgo', 'precio del trigo'], ['donde pagan mas la lche', 'donde pagan mas la leche'], ['tienpo en caceres', 'tiempo en caceres']];
const calToday = JSON.parse(fs.readFileSync(D('usda-calendar.json'), 'utf8')).generatedAt.slice(0, 10);
let fail = 0;
const bad = (c, m) => { fail++; console.log('FALLA', JSON.stringify(c.q), '(' + c.lang + '):', m); };
for (const c of cases) {
  env.today = c.expect && c.expect.calendarCheck ? calToday : '2026-10-01';   // el calendario oficial solo guarda los últimos 75 días: se pregunta con la fecha del propio fichero
  env.prev = c.prev ? { query: c.prev } : null;   // seguimiento («¿y el año pasado?»): la pregunta anterior
  const a = await A.answer(c.q, c.lang, env);
  if (c.expect === null) { if (a) bad(c, 'no debía responder y devolvió ' + a.intent.kind); continue; }
  if (!a) { bad(c, 'no respondió (esperaba ' + c.expect.kind + ')'); continue; }
  const e = c.expect, i = a.intent;
  if (e.data) { dataCheck(c, a).forEach(m => bad(c, m)); if (!A.render(a, c.lang, String)) bad(c, 'no se pinta'); continue; }
  if (e.more) { if (i.more !== e.more) { bad(c, 'tipo ' + (i.more || i.kind) + ' != ' + e.more); continue; } if (e.place && i.place !== e.place) bad(c, 'lugar ' + i.place + ' != ' + e.place); if (!e.noCards && !a.cards.length) bad(c, 'sin tarjetas'); moreCheck(c, a).forEach(m => bad(c, m)); if (e.top && a.cards[0].raw[0].k !== e.top) bad(c, 'primero ' + a.cards[0].raw[0].k); if (e.noCards && a.cards.length) bad(c, 'no debía haber tarjetas'); if (!A.render(a, c.lang, String)) bad(c, 'no se pinta'); continue; }
  if (e.yearsAgo) { for (const k of a.cards) { const h = J('prices/history/' + k.region + '/' + k.product + '.json').history, l = h[h.length - 1]; if (!h.some(x => x.value === k.value && l.year - x.year === e.yearsAgo)) bad(c, 'la cifra no es de hace ' + e.yearsAgo + ' años'); } if (!a.cards.length) bad(c, 'sin tarjetas'); }
  if (e.kind && i.kind !== e.kind) bad(c, 'kind ' + i.kind + ' != ' + e.kind);
  if (e.product && i.product !== e.product) bad(c, 'producto ' + i.product + ' != ' + e.product);
  if (e.regions && JSON.stringify(i.regions.slice().sort()) !== JSON.stringify(e.regions.slice().sort())) bad(c, 'regiones ' + i.regions + ' != ' + e.regions);
  if (e.state && i.states[0] !== e.state) bad(c, 'estado ' + i.states + ' != ' + e.state);
  if (e.cardRegions) { const got = a.cards.map(x => x.region).sort(); if (JSON.stringify(got) !== JSON.stringify(e.cardRegions.slice().sort())) bad(c, 'tarjetas de ' + got + ' != ' + e.cardRegions); }
  if (e.noCards && a.cards.length) bad(c, 'no debía haber tarjetas');
  if (e.topic && i.topic !== e.topic) bad(c, 'tema ' + i.topic + ' != ' + e.topic);
  if (e.link && !(a.link && a.link.href === e.link)) bad(c, 'enlace ' + (a.link && a.link.href) + ' != ' + e.link);
  if (e.whenCheck || e.yearAgo) { // fecha pedida: cada cifra es un punto del histórico publicado (nunca interpolado) del mes pedido, o la del año anterior (±21 días) al último dato
    if (!a.when) bad(c, 'no es una respuesta con fecha');
    if (!a.cards.length) bad(c, 'sin tarjetas');
    for (const k of a.cards) {
      const h = JSON.parse(fs.readFileSync(D('prices/history/' + k.region + '/' + k.product + '.json'), 'utf8')).history;
      const dt = x => { const p = String(x.period), M = { JAN: 1, FEB: 2, MAR: 3, APR: 4, MAY: 5, JUN: 6, JUL: 7, AUG: 8, SEP: 9, OCT: 10, NOV: 11, DEC: 12 }; if (M[p]) return Date.UTC(x.year, M[p] - 1, 1); const m = /^(\d{1,2})(?:-(\d{1,2}))?$/.exec(p); return m ? Date.UTC(x.year, +m[1] - 1, m[2] ? +m[2] : 1) : null; };
      const pts = h.map(x => ({ t: dt(x), v: x.value, y: x.year })).filter(x => x.t != null);
      let want;
      if (e.yearAgo) { const last = pts[pts.length - 1], tg = last.t - 365 * 86400000; want = pts.filter(x => Math.abs(x.t - tg) <= 21 * 86400000).sort((p, q) => Math.abs(p.t - tg) - Math.abs(q.t - tg))[0]; }
      else want = pts.filter(x => new Date(x.t).getUTCFullYear() === e.whenCheck.year && (!e.whenCheck.month || new Date(x.t).getUTCMonth() + 1 === e.whenCheck.month)).pop();
      if (!want) bad(c, 'el histórico no tiene ese dato y la respuesta lo dio'); else if (want.v !== k.value) bad(c, 'cifra ' + k.value + ' distinta del histórico ' + want.v);
      if (!k.dateTxt) bad(c, 'tarjeta sin fecha');
    }
  }
  if (e.mustMatchData && a.cards.length) { // cada cifra mostrada es la observación original
    for (const k of a.cards) { const o = latest(k.region).find(x => x.id === k.id); if (!o || o.value !== k.value || o.observationDate !== k.date) bad(c, 'cifra distinta de la del dato ' + k.id); }
  }
  if (e.fvCheck) { // fruta y hortaliza: cada cifra mostrada es la del fichero de datos (europea, MAPA, anual o Reino Unido) y lleva fecha
    const FV = JSON.parse(fs.readFileSync(D('fv-products.json'), 'utf8')).products.find(x => x.id === i.product), UKV = JSON.parse(fs.readFileSync(D('views/fv-uk.json'), 'utf8')).items;
    if (!a.cards.length) bad(c, 'esperaba tarjetas con datos');
    for (const k of a.cards) {
      let v, d;
      if (k.kind === 'eu') { const x = FV.eu.latest[k.cc === 'GR' ? 'EL' : k.cc]; v = x && x.v; d = x && x.d; }
      else if (k.kind === 'perc') { v = FV.perc.v; d = FV.perc.m; }
      else if (k.kind === 'ann') { const x = FV.annual.find(y => y.cc === k.cc && String(y.pts[y.pts.length - 1][0]) === k.d); v = x && x.pts[x.pts.length - 1][1]; d = x && String(x.pts[x.pts.length - 1][0]); }
      else if (k.kind === 'uk') { const x = FV.uk.map(y => UKV.find(z => z.id === y.id)).find(z => z && z.d === k.d && z.v === k.value); v = x && x.v; d = x && x.d; }
      if (v === undefined || v !== k.value || d !== k.d) bad(c, 'cifra o fecha distinta de la del dato (' + k.kind + ' ' + k.cc + ')');
    }
  }
  if (e.nCards !== undefined && a.cards.length !== e.nCards) bad(c, 'tarjetas ' + a.cards.length + ' != ' + e.nCards);
  if (e.tradeCheck) { // cada cifra de comercio es la última observación del catálogo del país
    for (const k of a.cards) { const cat = JSON.parse(fs.readFileSync(D('catalog/' + k.cc + '.json'), 'utf8')).series.find(x => x.id === k.id); if (!cat || cat.latest !== k.value || cat.latestPeriod !== k.date) bad(c, 'cifra de comercio distinta del dato ' + k.id); }
  }
  if (e.calendarCheck) { // cada fecha mostrada es la del fichero oficial (la primera >= hoy)
    const doc = JSON.parse(fs.readFileSync(D('usda-calendar.json'), 'utf8'));
    for (const id of Object.keys(e.calendarCheck)) {
      const first = doc.releases.filter(r => r.id === id && r.date >= calToday)[0];
      const got = (a.releases || []).find(r => r.id === id);
      if (!first) bad(c, 'el fichero no trae próxima fecha de ' + id);
      else if (!got || got.date !== first.date) bad(c, 'respuesta sin la fecha oficial de ' + id);
    }
  }
  if (e.scopes && JSON.stringify((i.scopes || []).slice().sort()) !== JSON.stringify(e.scopes.slice().sort())) bad(c, 'ambitos ' + i.scopes + ' != ' + e.scopes);
  if (e.crop && i.crop !== e.crop) bad(c, 'cultivo ' + i.crop + ' != ' + e.crop);
  if (e.lands && JSON.stringify(i.lands) !== JSON.stringify(e.lands)) bad(c, 'estados ' + i.lands + ' != ' + e.lands);
  if (e.supplyCheck) { // cada cifra del balance USDA es la del fichero (y la campania anterior tambien)
    const sd = JSON.parse(fs.readFileSync(D('supply-demand.json'), 'utf8'));
    if (!a.cards.length) bad(c, 'sin tarjetas');
    for (const k of a.cards) { const com = sd.commodities.find(x => x.id === k.com); if (!com) { bad(c, 'materia ' + k.com); continue; }
      const KEY = { eu: 'European Union', us: 'United States', ca: 'Canada', CN: 'China', BR: 'Brazil', AR: 'Argentina', IN: 'India', UA: 'Ukraine', RU: 'Russia', MX: 'Mexico' };
      const rec = y => k.scope === 'world' ? com.world[y] : (com.countries[KEY[k.scope]] || { years: {} }).years[y];
      if (k.marketYear !== com.latestMarketYear) bad(c, 'campania ' + k.marketYear + ' != ' + com.latestMarketYear);
      for (const r of k.raw) { const cur = rec(k.marketYear), prev = rec(k.marketYear - 1); if (!cur || cur[r.k] !== r.v) bad(c, 'cifra ' + r.k + ' distinta del dato'); if (r.prev !== null && (!prev || prev[r.k] !== r.prev)) bad(c, 'campania anterior ' + r.k + ' distinta del dato'); }
      if (k.period !== com.publishedMonth) bad(c, 'periodo de la cita ' + k.period + ' != ' + com.publishedMonth); }
  }
  if (e.deProdCheck) {
    const ga = JSON.parse(fs.readFileSync(D('germany-agri.json'), 'utf8')), get = (arr, y) => { const f = (arr || []).find(p => p[0] === y); return f ? f[1] : null; };
    if (!a.cards.length) bad(c, 'sin tarjetas');
    for (const k of a.cards) for (const r of k.raw) {
      if (k.scope === 'top') { const lk = r.k.split(':')[1]; if (get(ga.production.land[k.crop][lk].prod, k.year) !== r.v) bad(c, 'top ' + lk + ' distinto del dato'); continue; }
      const src = k.scope === 'DE' ? ga.production.nat[k.crop] : ga.production.land[k.crop][k.scope];
      if (get(src[r.k], k.year) !== r.v) bad(c, r.k + ' de ' + k.scope + ' ' + k.year + ' distinto del dato');
    }
  }
  if (e.deLandCheck) {
    const ga = JSON.parse(fs.readFileSync(D('germany-agri.json'), 'utf8'));
    if (!a.cards.length) bad(c, 'sin tarjetas');
    for (const k of a.cards) { const r = k.raw[0], K = k.kindK, lk = k.scope === 'DE' ? null : k.scope;
      const arr = r.k === 'price' ? (lk ? ga.landPrice.land[lk][K].p : ga.landPrice.nat[K].p) : (lk ? ga.rent.land[lk][K] : ga.rent.nat[K]);
      const last = arr[arr.length - 1]; if (last[0] !== r.y || last[1] !== r.v) bad(c, r.k + ' distinto del ultimo dato publicado'); }
  }
  if (e.moversCheck) {
    const names = new Set(products.map(p => p.slug)), all = []; for (const rg of ['eu', 'us', 'ca', 'uk']) for (const o of latest(rg)) if (typeof o.changePct === 'number' && Math.abs(o.changePct) > 0.0001 && names.has(o.product)) all.push(o);
    const regs = i.regions && i.regions.length ? i.regions : ['eu', 'us', 'ca', 'uk'], pool = all.filter(o => regs.includes(o.region));
    for (const k of a.cards) { const r = k.raw[0], o = pool.find(x => x.id === r.id); if (!o || o.changePct !== r.v) bad(c, 'variacion de ' + r.id + ' distinta del dato'); }
    for (const side of ['up', 'down']) { const L = a.cards.filter(k => k.side === side); if (!L.length) continue;
      const want = pool.filter(o => side === 'up' ? o.changePct > 0 : o.changePct < 0).sort((x, y) => side === 'up' ? y.changePct - x.changePct : x.changePct - y.changePct).slice(0, L.length);
      if (JSON.stringify(L.map(k => k.raw[0].id)) !== JSON.stringify(want.map(o => o.id))) bad(c, 'el orden/seleccion de ' + side + ' no es el de los datos'); }
  }
  if (e.compareCheck) {
    if (!a.cards.length || a.cards.length % 2) bad(c, 'tarjetas de comparacion impares: ' + a.cards.length);
    for (const k of a.cards) { const o = latest(k.region).find(x => x.id === k.id); if (!o || o.value !== k.value) bad(c, 'cifra distinta del dato ' + k.id); }
    const prods = new Set(a.cards.map(k => k.product)); if (prods.size !== 2) bad(c, 'debian ser 2 productos y son ' + prods.size);
  }
  if (e.hasLink && !a.link) bad(c, 'sin enlace');
  const html = A.render(a, c.lang, s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;'));
  if (!html || /undefined|NaN|\[object/.test(html)) bad(c, 'HTML con undefined/NaN');
  // cada cifra mostrada lleva su cita (fuente registrada + periodo del propio dato)
  for (const k of a.cards || []) {
    if (!k.sid) { bad(c, 'tarjeta sin fuente (sid)'); continue; }
    if (!DICite.entry(k.sid)) bad(c, 'fuente ' + k.sid + ' no esta en el registro de licencias');
    else if (!html.includes('data-src="' + k.sid + '"')) bad(c, 'cita de ' + k.sid + ' ausente en el HTML');
    const per = k.period || k.date || k.year; if (per && !html.includes(DICite.per(String(per)).replace(/&/g, '&amp;'))) bad(c, 'cita sin el periodo ' + per);
  }
  for (const k of a.cites || []) if (!html.includes('data-src="' + k.sid + '"')) bad(c, 'cita ' + k.sid + ' ausente');
}
for (const [q, want] of TYPOS) { env.today = '2026-10-01'; env.prev = null; const a = await A.answer(q, 'es', env); if (!a) bad({ q, lang: 'es' }, 'errata sin respuesta'); else if (!(a.notes || []).some(n => n.includes('«' + want + '»'))) bad({ q, lang: 'es' }, 'no dice que ha entendido «' + want + '»'); }
// Inglés, francés e italiano: la frase entera se reconoce y la respuesta es la del mismo tema (por su título)
const langCases = JSON.parse(fs.readFileSync(path.join(ROOT, 'scripts', 'answers-cases-lang.json'), 'utf8'));
for (const c of langCases) {
  const a = await A.answer(c.q, c.lang, env);
  const got = a && a.cards && a.cards.length ? a.heading : null;
  if (c.head === null ? got !== null : got !== c.head) { fail++; console.log(`FALLA "${c.q}" (${c.lang}): «${got}» en vez de «${c.head}»`); }
}

console.log(cases.length + TYPOS.length + langCases.length + ' preguntas, ' + fail + ' fallos');
process.exit(fail ? 1 : 0);
