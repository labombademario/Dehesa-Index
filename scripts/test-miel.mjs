// Pruebas de js/miel.js: funciones puras, coherencia de los tres ficheros de datos y traducciones completas.
import fs from 'fs'; import path from 'path'; import { createRequire } from 'module';
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..'); const M = createRequire(import.meta.url)(path.join(ROOT, 'js/miel.js'));
let n = 0, fail = 0; const near = (name, got, want, tol = 1e-6) => { n++; if (!(Math.abs(got - want) <= tol)) { fail++; console.log('FALLA', name, got, '!=', want); } };
const ok = (name, c) => { n++; if (!c) { fail++; console.log('FALLA', name); } };
ok('backMonth 1', M.backMonth('2026-03', 1) === '2026-02'); ok('backMonth cruza año', M.backMonth('2026-01', 1) === '2025-12'); ok('backMonth 12', M.backMonth('2026-07', 12) === '2025-07'); ok('backMonth 14', M.backMonth('2026-01', 14) === '2024-11');
const pts = [['2025-06', 3.0], ['2025-07', 3.3], ['2026-06', 3.6], ['2026-07', 3.9]];
near('pct', M.pct(110, 100), 10); ok('pct sin base', M.pct(1, 0) === null && M.pct(null, 1) === null);
const c = M.changes(pts); ok('último mes', c.month === '2026-07' && c.value === 3.9); near('mensual', c.mom, (3.9 / 3.6 - 1) * 100); near('anual', c.yoy, (3.9 / 3.3 - 1) * 100);
const hole = M.changes([['2026-05', 3], ['2026-07', 3.3]]); ok('si falta el mes anterior no se inventa', hole.mom === null && hole.yoy === null);
ok('changes vacío', M.changes([]) === null);
near('lastTwo', M.lastTwo([[2023, 10], [2024, 12]]).change, 20); ok('lastTwo corto', M.lastTwo([[2024, 1]]) === null);
const rows = [{ c: 'A', prod: 5 }, { c: 'B', prod: null }, { c: 'C', prod: 9 }];
ok('orden desc', M.sortRows(rows, 'prod', -1).map(r => r.c).join('') === 'CAB'); ok('orden asc con nulos al final', M.sortRows(rows, 'prod', 1).map(r => r.c).join('') === 'ACB');
ok('fill', M.fill('a {x} b {y}', { x: 1 }) === 'a 1 b {y}');
// datos
const ES = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/miel-es.json'))), UE = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/miel-ue.json'))), OT = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/miel-otros.json')));
ok('10 series de España', Object.keys(ES.series).length === 10);
for (const [k, s] of Object.entries(ES.series)) { ok('puntos ordenados ' + k, s.points.every((p, i) => i === 0 || p[0] > s.points[i - 1][0])); ok('rango de precio ' + k, s.points.every(p => p[1] > 1 && p[1] < 15)); ok('lastMonth ' + k, ES.lastMonth[k] === s.points[s.points.length - 1][0]); }
ok('multifloral llega a 2026', ES.lastMonth.multifloral_granel >= '2026-01'); ok('envasada > granel el mismo mes', (() => { const g = ES.series.multifloral_granel.points, e = ES.series.multifloral_envasada.points; return g.every(p => { const v = M.valueAt(e, p[0]); return v === null || v > p[1]; }); })());
ok('hueco registrado', ES.gaps.some(g => g.series === 'romero_granel' && g.month === '2022-01') && M.valueAt(ES.series.romero_granel.points, '2022-01') === null);
ok('UE: 27 países', Object.keys(UE.countries).length === 27); ok('España en la UE', !!UE.countries.ES && UE.countries.ES.prod['2024'] > 20); ok('UE agregada', UE.eu.prod['2024'] > 200 && UE.eu.farm['2024'] > 3);
ok('importaciones con China', UE.imports.origins.China.t2024 > 30000); ok('suma de orígenes ≈ total', Object.values(UE.imports.origins).reduce((a, o) => a + o.t2024, 0) > UE.imports.extraEU.t2024 * 0.95 && Object.values(UE.imports.origins).reduce((a, o) => a + o.t2024, 0) < UE.imports.extraEU.t2024 * 1.05);
ok('filas UE', M.euRows(UE).length === 27);
for (const [c2, k] of [['US', 'production'], ['CA', 'production'], ['HU', 'production'], ['FR', 'production'], ['PL', 'farmprice'], ['PT', 'farmprice'], ['AT', 'farmprice']]) ok('otros ' + c2 + '/' + k, OT.countries[c2] && OT.countries[c2][k] && OT.countries[c2][k].points.length > 5);
ok('producción EE. UU. en kt (<200)', OT.countries.US.production.points.every(p => p[1] > 20 && p[1] < 200));
// traducciones
const src = fs.readFileSync(path.join(ROOT, 'js/miel.js'), 'utf8'); const m = src.match(/var T = (\{[\s\S]*?\n  \});\n  var ST/); const T = new Function('return ' + m[1])();
const keys = o => Object.keys(o).sort().join(',');
for (const l of ['en', 'fr', 'it']) { ok('claves ' + l, keys(T[l]) === keys(T.es)); for (const k of ['views', 'types', 'ueFl', 'origins', 'otInd', 'units']) ok(k + ' ' + l, keys(T[l][k]) === keys(T.es[k])); for (const k of ['esCols', 'ueCols', 'impCols', 'otCols']) ok(k + ' ' + l, T[l][k].length === T.es[k].length); }
for (const l of ['es', 'en', 'fr', 'it']) { for (const k of Object.keys(T[l])) { const v = T[l][k]; ok('no vacío ' + l + '.' + k, typeof v === 'object' ? Object.keys(v).length > 0 : String(v).trim().length > 0); } for (const k of ['fresh', 'spread', 'gap']) ok('marcadores ' + l + '.' + k, k === 'spread' ? /\{v\}/.test(T[l][k]) && /\{m\}/.test(T[l][k]) : k === 'fresh' ? /\{a\}/.test(T[l][k]) && /\{b\}/.test(T[l][k]) && /\{c\}/.test(T[l][k]) : /\{g\}/.test(T[l][k])); }
ok('títulos distintos', new Set(['es', 'en', 'fr', 'it'].map(l => T[l].title)).size === 4);
for (const k of Object.keys(ES.series)) ok('nombre de serie ' + k, !!T.es.types[k]);
const h = fs.readFileSync(path.join(ROOT, 'miel.html'), 'utf8'); ok('html enlaza js', h.includes('js/miel.js?v=')); ok('html canonical', h.includes('canonical" href="https://dehesaindex.com/miel"')); ok('html con h1', h.includes('id="ml-h1"') && h.includes('id="ml-body"'));
ok('ES5: sin let/const/flechas', !/\b(let|const)\s|=>/.test(src.replace(/'[^'\n]*'/g, "''")));
console.log(fail ? fail + ' FALLOS de ' + n : 'OK ' + n + ' comprobaciones'); process.exit(fail ? 1 : 0);
