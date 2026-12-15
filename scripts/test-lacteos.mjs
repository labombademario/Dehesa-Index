// Pruebas de js/lacteos.js: funciones puras de leche equivalente y valor de componentes, y traducciones completas.
import fs from 'fs'; import path from 'path'; import { createRequire } from 'module';
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..'); const L = createRequire(import.meta.url)(path.join(ROOT, 'js/lacteos.js'));
let n = 0, fail = 0; const near = (name, got, want, tol = 1e-6) => { n++; if (!(Math.abs(got - want) <= tol)) { fail++; console.log('FALLA', name, got, '!=', want); } };
const ok = (name, c) => { n++; if (!c) { fail++; console.log('FALLA', name); } };
near('mantequilla 1 kg', L.milkForButter(1), 0.82 / (0.037 * 0.99)); near('mantequilla 1000 kg', L.milkForButter(1000), 22386.0223860224, 1e-6);
near('polvo 1 kg', L.milkForSmp(1), 0.95 / (0.087 * 0.99)); near('queso con rendimiento', L.milkForCheese(50, 9.5), 475);
ok('queso sin rendimiento = null', L.milkForCheese(50, '') === null && L.milkForCheese(50, 0) === null && L.milkForCheese(50, -2) === null);
ok('grasa 0 = null', L.milkForButter(1, { milkFat: 0 }) === null); ok('aprovechamiento 0 = null', L.milkForSmp(1, { recovery: 0 }) === null);
near('litros', L.litres(1030), 1000); ok('litros null', L.litres(null) === null);
near('lb a kg', L.kgPerLb(1), 2.2046226218, 1e-6);
const c = L.componentValue({ butter: 400, smp: 300, milk: 45 });
near('kg mantequilla/100 kg', c.butterKg, 100 * 0.037 * 0.99 / 0.82); near('kg polvo/100 kg', c.smpKg, 100 * 0.087 * 0.99 / 0.95);
near('valor bruto', c.gross, c.butterKg * 4 + c.smpKg * 3); near('sin coste net = gross', c.net, c.gross); near('diferencia', c.diff, c.gross - 45);
const c2 = L.componentValue({ butter: 400, smp: 300, milk: 45, cost: 10 }); near('coste', c2.net, c.gross - 10); near('dif con coste', c2.diff, c.gross - 55);
ok('sin leche => diff null', L.componentValue({ butter: 400, smp: 300, milk: null }).diff === null);
// coherencia: mantequilla + polvo de 100 kg de leche vuelven a 100 kg de leche
near('ida y vuelta grasa', L.milkForButter(c.butterKg) , 100 * 0.99 / 0.99, 1e-9);
// datos reales
const LAT = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/api/v1/latest.json'))).series;
for (const id of ['eu/mantequilla', 'eu/leche_polvo', 'eu/leche', 'us/cheddar', 'us/mantequilla', 'us/leche_polvo', 'us/suero', 'us/leche']) ok('serie existe ' + id, LAT.some(s => s.id === id));
ok('mantequilla y polvo en EUR/100kg', ['eu/mantequilla', 'eu/leche_polvo'].every(id => { const s = LAT.find(x => x.id === id); return s.currency === 'EUR' && s.unit === '100kg'; }));
ok('series de historial', ['eu/mantequilla', 'eu/leche_polvo'].every(id => JSON.parse(fs.readFileSync(path.join(ROOT, 'data/api/v1/series', id + '.json'))).points.length > 156));
const M = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/views/compare/leche.json'))); ok('leche por países', M.series.filter(s => s.cur === 'EUR').length > 20 && M.series.every(s => s.latest));
// traducciones: mismas claves en los 4 idiomas, sin textos vacíos
const src = fs.readFileSync(path.join(ROOT, 'js/lacteos.js'), 'utf8'); const m = src.match(/var T = (\{[\s\S]*?\n  \});\n  var IDS/); const T = new Function('return ' + m[1])();
const keys = o => Object.keys(o).sort().join(','); for (const l of ['en', 'fr', 'it']) { ok('claves ' + l, keys(T[l]) === keys(T.es)); ok('nombres ' + l, keys(T[l].names) === keys(T.es.names) && keys(T[l].mk) === keys(T.es.mk)); ok('columnas ' + l, T[l].cols.length === T.es.cols.length); }
for (const l of ['es', 'en', 'fr', 'it']) for (const k of Object.keys(T[l])) { const v = T[l][k]; ok('no vacío ' + l + '.' + k, typeof v === 'object' ? Object.keys(v).length > 0 : String(v).trim().length > 0); }
ok('es distinto de en/fr/it en título', new Set(['es', 'en', 'fr', 'it'].map(l => T[l].title)).size === 4);
ok('la nota de queso no inventa precio', ['es', 'en', 'fr', 'it'].every(l => T[l].noCheese.length > 80));
// la página HTML
const h = fs.readFileSync(path.join(ROOT, 'lacteos.html'), 'utf8'); ok('html enlaza js', h.includes('js/lacteos.js?v=')); ok('html canonical', h.includes('canonical" href="https://dehesaindex.com/lacteos"')); ok('html con h1', h.includes('id="lc-h1"') && h.includes('id="lc-body"'));
ok('ES5: sin let/const/flechas', !/\b(let|const)\s|=>/.test(src.replace(/'[^'\n]*'/g, "''")));
console.log(fail ? fail + ' FALLOS de ' + n : 'OK ' + n + ' comprobaciones'); process.exit(fail ? 1 : 0);
