// Pruebas de js/industria-alimentaria.js y de los datos de la industria alimentaria (data/food-industry/, data/eurostat-food-stats.json, data/milk-composition.json).
import fs from 'fs'; import path from 'path'; import { createRequire } from 'module';
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..'); const M = createRequire(import.meta.url)(path.join(ROOT, 'js/industria-alimentaria.js'));
let n = 0, fail = 0; const ok = (name, c) => { n++; if (!c) { fail++; console.log('FALLA', name); } };
const near = (name, a, b, t = 1e-9) => ok(name + ' (' + a + ' vs ' + b + ')', a != null && Math.abs(a - b) <= t);
near('yoy', M.yoyOf([['2025-10', 100], ['2026-09', 105], ['2026-10', 110]]), 10);
ok('yoy sin mes del año anterior = null', M.yoyOf([['2025-09', 100], ['2026-10', 110]]) === null);
ok('yoy vacío', M.yoyOf([]) === null);
ok('nivel NACE', M.level('C10') === 0 && M.level('C105') === 1 && M.level('C1051') === 2);
ok('ranking', M.rankRows({ A: { C10: { py: 1 } }, B: { C10: { py: 5 } }, C: { C11: { py: 9 } } }, 'C10', 'py').map(r => r.g).join('') === 'BA');
ok('desde años', M.sinceYears([['2020-01', 1], ['2024-12', 2], ['2025-01', 3], ['2026-01', 4]], 1).length === 2);
// datos
const I = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/food-industry/index.json')));
ok('20+ países con precio del total alimentación', Object.values(I.latest).filter(r => r.C10 && r.C10.pv != null).length >= 20);
ok('UE presente', !!(I.latest.EU27_2020 && I.latest.EU27_2020.C10));
ok('cada país tiene fichero', Object.keys(I.latest).every(g => fs.existsSync(path.join(ROOT, 'data/food-industry', g + '.json'))));
const ES = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/food-industry/ES.json')));
ok('España: piensos y lácteos', ES.series.C109 && ES.series.C109.ppi && ES.series.C105 && ES.series.C105.prd);
ok('meses ordenados', Object.values(ES.series).every(s => Object.values(s).every(p => p.every((x, i) => i === 0 || x[0] > p[i - 1][0]))));
ok('índices de precio razonables (la producción de azúcar es estacional y puede ser casi cero)', Object.values(ES.series).every(s => !s.ppi || s.ppi.every(x => x[1] > 10 && x[1] < 1000)));
ok('último dato del índice = último punto', Object.entries(I.latest.ES).every(([c, r]) => r.pv == null || ES.series[c].ppi.slice(-1)[0][1] === r.pv));
const S = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/eurostat-food-stats.json')));
ok('18+ países en el fichero de perfiles', Object.keys(S.countries).length >= 18);
const grp = new Set(Object.values(S.countries).flatMap(c => c.series.map(s => s.group)));
for (const g of ['prices', 'production', 'milk', 'environment', 'income', 'organic']) ok('grupo ' + g, grp.has(g));
const MC = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/milk-composition.json')));
ok('grasa de la leche de 20+ países', Object.values(MC.countries).filter(m => m.fat && m.fat[1] > 3 && m.fat[1] < 5.5).length >= 20);
// traducciones
const src = fs.readFileSync(path.join(ROOT, 'js/industria-alimentaria.js'), 'utf8'); const m = src.match(/var T = (\{[\s\S]*?\n  \});\n  var SEASONAL/); const T = new Function('return ' + m[1])();
const keys = o => Object.keys(o).sort().join(',');
for (const l of ['en', 'fr', 'it']) { ok('claves ' + l, keys(T[l]) === keys(T.es)); ok('sectores ' + l, keys(T[l].nace) === keys(T.es.nace)); ok('columnas ' + l, T[l].cols.length === T.es.cols.length && T[l].cmpCols.length === T.es.cmpCols.length); }
for (const c of I.nace) ok('nombre del sector ' + c, !!T.es.nace[c]);
for (const l of ['es', 'en', 'fr', 'it']) for (const k of Object.keys(T[l])) { const v = T[l][k]; ok('no vacío ' + l + '.' + k, typeof v === 'object' ? Object.keys(v).length > 0 : String(v).trim().length > 0); }
const h = fs.readFileSync(path.join(ROOT, 'industria-alimentaria.html'), 'utf8'); ok('html enlaza js', h.includes('js/industria-alimentaria.js?v=')); ok('html canonical', h.includes('canonical" href="https://dehesaindex.com/industria-alimentaria"')); ok('html h1', h.includes('id="ia-h1"') && h.includes('id="ia-body"'));
ok('ES5', !/\b(let|const)\s|=>/.test(src.replace(/'[^'\n]*'/g, "''")));
console.log(fail ? fail + ' FALLOS de ' + n : 'OK ' + n + ' comprobaciones'); process.exit(fail ? 1 : 0);
