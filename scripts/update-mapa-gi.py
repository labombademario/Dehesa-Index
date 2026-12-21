#!/usr/bin/env python3
"""Cifras anuales por denominacion de Espana (MAPA, Subdireccion de Calidad Diferenciada): explotaciones, industrias, produccion y valor.
Fuente: Excel "Productos agroalimentarios con DOP/IGP/ETG" de https://www.mapa.gob.es/es/alimentacion/temas/calidad-diferenciada/estadisticas
Hojas leidas: ACEITES, QUESOS, MIELES, ARROZ (columnas fijas, comprobadas por su encabezado; si el encabezado cambia, esa hoja se salta y se conserva lo anterior).
Se cruza por nombre con data/gi/ES.json. Salida: data/gi/ES-mapa.json. Nada se estima; solo se copian las cifras que publica el MAPA.
Uso: python3 scripts/update-mapa-gi.py [--xlsx fichero_local]"""
import json, re, sys, unicodedata, urllib.request, datetime, io
from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]
PAGE = 'https://www.mapa.gob.es/es/alimentacion/temas/calidad-diferenciada/estadisticas'
UA = {'User-Agent': 'DehesaIndex/1.0 (+https://dehesaindex.com)'}
# hoja -> (clave, [(columna, clave de cifra, texto que debe contener su encabezado)])
SHEETS = {
    'ACEITES': ('oil', [(2, 'ha', 'superficie inscrita'), (3, 'farmers', 'agricultores'), (4, 'mills', 'almazaras'), (5, 'packers', 'envasadoras'),
                        (7, 'prot_t', 'protegido'), (11, 'sold_kg', 'total'), (14, 'value_m', 'millones')]),
    'QUESOS': ('cheese', [(2, 'farms', 'explotaciones'), (3, 'dairies', 'queser'), (13, 'prot_kg', 'queso protegido')]),
    'MIELES': ('honey', [(2, 'hives', 'colmenas'), (3, 'producers', 'productores'), (4, 'packers', 'envasadores'), (7, 'prot_kg', 'protegida')]),
    'ARROZ': ('rice', [(2, 'ha', 'superficie'), (3, 'farmers', 'agricultores'), (4, 'mills', 'industrias'), (8, 'prot_t', 'protegido')]),
}
def norm(t):
    t = unicodedata.normalize('NFD', str(t).lower()); t = ''.join(c for c in t if not unicodedata.combining(c))
    t = re.sub(r'\(\d+\)|\*', ' ', t); t = re.sub(r'^(dop|igp|etg)\s+', '', t.strip())
    return re.sub(r'[^a-z0-9]+', ' ', t).strip()
def find_xlsx():
    h = urllib.request.urlopen(urllib.request.Request(PAGE, headers=UA), timeout=120).read().decode('utf-8', 'replace')
    m = re.findall(r'href="([^"]*ESTADISTICAS_AGROALIMENTARIOS_[^"]*\.xlsx)"', h)
    if not m: raise RuntimeError('MAPA: no aparece el Excel de estadisticas en la pagina')
    u = m[0]; return u if u.startswith('http') else 'https://www.mapa.gob.es' + u
def log(*a): print(*a, flush=True)
def main(args):
    import openpyxl
    if '--xlsx' in args: data = open(args[args.index('--xlsx') + 1], 'rb').read(); url = None
    else: url = find_xlsx(); data = urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=300).read()
    wb = openpyxl.load_workbook(io.BytesIO(data), read_only=True, data_only=True)
    year = None
    for r in wb['RESUMEN'].iter_rows(min_row=2, max_row=40, values_only=True):
        if isinstance(r[9], (int, float)): year = int(r[9]); break
    if not year: log('ERROR: sin ano en RESUMEN'); return 1
    es = json.loads((ROOT / 'data' / 'gi' / 'ES.json').read_text(encoding='utf-8'))
    byname = {}
    for k in ('wine', 'cheese', 'food', 'spirit'):
        for e in es[k]:
            for n in e['n']:
                for part in re.split(r'\s*/\s*', n): byname.setdefault(norm(part), set()).add(e['f'])
    items, miss, skipped = {}, [], []
    for sh, (kind, cols) in SHEETS.items():
        rows = list(wb[sh].iter_rows(values_only=True))
        hdr = [' '.join(' '.join(str(rows[i][c] or '') for i in range(2, 8) if i < len(rows)).lower().split()) for c in range(0, 16)]
        if any(txt not in hdr[c] for c, _, txt in cols): skipped.append(sh); log('AVISO', sh, 'encabezado distinto; hoja omitida'); continue
        for r in rows[5:]:
            nm = r[1]
            if nm is None: continue
            s = str(nm).strip()
            if s.upper().startswith('TOTAL'): break
            if not re.match(r'^(DOP|IGP|ETG)\b', s): continue
            from collections import Counter
            cnt = Counter(i for part in re.split(r'\s*/\s*', s) for i in byname.get(norm(part), ()))
            top = [i for i, n in cnt.items() if n == max(cnt.values())] if cnt else []
            if len(top) != 1: miss.append(s); continue
            ids = set(top)
            vals = {}
            for c, key, _ in cols:
                v = r[c] if c < len(r) else None
                if isinstance(v, (int, float)) and v >= 0: vals[key] = round(float(v), 3) if key == 'value_m' else (int(v) if float(v).is_integer() else round(float(v), 2))
            if vals: items[next(iter(ids))] = {'k': kind, **vals}
    log('MAPA', year, 'denominaciones con cifras', len(items), '| sin cruce', len(miss), miss[:12], '| hojas omitidas', skipped)
    out = ROOT / 'data' / 'gi' / 'ES-mapa.json'
    if len(items) < 40:
        log('ERROR: muy pocas denominaciones (' + str(len(items)) + '); se conserva lo anterior'); return 1
    now = datetime.datetime.now(datetime.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')
    doc = {'schemaVersion': 1, 'generatedAt': now, 'year': year,
           'source': {'name': 'MAPA, Subdirección General de Calidad Diferenciada y Producción Ecológica: estadísticas de DOP, IGP y ETG', 'url': PAGE, 'file': url},
           'items': dict(sorted(items.items()))}
    out.write_text(json.dumps(doc, ensure_ascii=False, separators=(',', ':')), encoding='utf-8'); log('escrito', out.stat().st_size, 'bytes'); return 0
if __name__ == '__main__': sys.exit(main(sys.argv[1:]))
