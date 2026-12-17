// Pruebas del análisis técnico (js/analisis.js) y del directorio (js/directorio.js): funciones puras y textos en los 4 idiomas.
import fs from 'fs'; import path from 'path'; import { createRequire } from 'module';
const require = createRequire(import.meta.url), ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const A = require(path.join(ROOT, 'js/analisis.js')), D = require(path.join(ROOT, 'js/directorio.js')), H = require(path.join(ROOT, 'js/hojas.js'));
let fail = 0, n = 0;
const eq = (name, got, want) => { n++; if (JSON.stringify(got) !== JSON.stringify(want)) { fail++; console.log('FALLA', name, JSON.stringify(got), '!=', JSON.stringify(want)); } };
// media móvil: solo con meses seguidos
eq('sma huecos', A.sma([['2020-01', 1], ['2020-02', 2], ['2020-03', 3], ['2020-05', 5], ['2020-06', 6]], 3), [null, null, 2, null, null]);
eq('sma seguida', A.sma([['2020-11', 3], ['2020-12', 6], ['2021-01', 9]], 3), [null, null, 6]);
// variación interanual y mensual
eq('yoy', A.changeYoy([['2020-01', 100], ['2021-01', 110], ['2021-02', 50]]).map(x => [x[0], Math.round(x[1])]), [['2021-01', 10]]);
eq('mom salta huecos', A.changeMom([['2020-01', 100], ['2020-02', 110], ['2020-04', 1]]).map(x => [x[0], Math.round(x[1])]), [['2020-02', 10]]);
eq('spread', A.spreadOf([['2020-01', 5], ['2020-02', 7]], [['2020-02', 2]]), [['2020-02', 5]]);
// estacionalidad: solo cuentan los años completos anteriores al último
const pts = []; for (const y of [2018, 2019, 2020]) for (let m = 1; m <= 12; m++) pts.push([y + '-' + String(m).padStart(2, '0'), y === 2018 ? 100 : y === 2019 ? 200 : 999]);
const S = A.seasonal(pts); eq('años completos', S.full, ['2018', '2019']); eq('media enero', S.avg[0], 150);
eq('sin años', A.seasonal([['2020-01', 1]]).avg, null);
// los 4 idiomas tienen exactamente las mismas claves
for (const [nm, mod] of [['analisis', A], ['directorio', D], ['hojas', H]]) { const T = mod._T, base = Object.keys(T.es).sort(); for (const l of ['en', 'fr', 'it']) eq(nm + ' claves ' + l, Object.keys(T[l]).sort(), base); for (const l of Object.keys(T)) for (const k of base) { n++; const v = T[l][k]; if (v === '' || v == null || (Array.isArray(v) && !v.length)) { fail++; console.log('FALLA vacío', nm, l, k); } } }
eq('12 meses', ['es', 'en', 'fr', 'it'].map(l => A._T[l].months.length), [12, 12, 12, 12]);
// las páginas existen y cargan su script
for (const [f, j] of [['analisis', 'analisis'], ['directorio', 'directorio'], ['hojas-de-calculo', 'hojas'], ['lacteos', 'lacteos'], ['miel', 'miel'], ['industria-alimentaria', 'industria-alimentaria']]) { const h = fs.readFileSync(path.join(ROOT, f + '.html'), 'utf8'); n++; if (!h.includes('js/' + j + '.js?v=') || !h.includes('canonical" href="https://dehesaindex.com/' + f + '"')) { fail++; console.log('FALLA página', f); } }
console.log(n + ' comprobaciones, ' + fail + ' fallos'); process.exit(fail ? 1 : 0);

