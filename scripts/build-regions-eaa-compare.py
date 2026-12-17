#!/usr/bin/env python3
"""Comparacion de regiones entre paises: cambio anual del volumen y del precio de la produccion agraria (Eurostat aact_eaa05_r).
Lee data/eu-regions-??.json (campo eaaIdx, indice ano anterior = 100) y escribe data/eu-regions-eaa-compare.json con una fila por region
y UN SOLO ano de referencia (el ultimo con dato en casi todas las regiones), para que el orden compare lo mismo con lo mismo.
Fila: [pais, region, vol_total, precio_total, vol_agricola, precio_agricola, vol_ganadero, precio_ganadero] (indices, ano anterior = 100)."""
import json, glob, datetime, sys
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent
ITEMS = ['AM180000', 'AM100000', 'AM130000']   # produccion total, produccion vegetal, produccion animal (bienes)

def build(root=ROOT):
    data = {}
    for f in sorted(glob.glob(str(root / 'data' / 'eu-regions-??.json'))):
        cc = Path(f).stem[-2:].upper()
        try: d = json.load(open(f))
        except Exception: continue
        for rid, r in (d.get('regions') or {}).items():
            e = r.get('eaaIdx') or {}
            if e.get('AM180000_VOL') and e.get('AM180000_NP'): data[(cc, rid)] = e
    if not data: return None
    cnt = {}
    for e in data.values():
        ys = {y for y, _ in e['AM180000_VOL']} & {y for y, _ in e['AM180000_NP']}
        for y in ys: cnt[y] = cnt.get(y, 0) + 1
    mx = max(cnt.values()); ref = max(y for y, n in cnt.items() if n >= 0.9 * mx)
    rows = []
    for (cc, rid), e in sorted(data.items()):
        row = [cc, rid]
        for it in ITEMS:
            for k in ('VOL', 'NP'):
                v = dict(e.get(it + '_' + k, [])).get(ref); row.append(round(v, 2) if v is not None else None)
        if row[2] is not None and row[3] is not None: rows.append(row)
    return {'schemaVersion': 1, 'generatedAt': datetime.datetime.now(datetime.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ'),
            'source': {'name': 'Eurostat, regional economic accounts for agriculture (aact_eaa05_r)', 'url': 'https://ec.europa.eu/eurostat/web/agriculture/data/database', 'license': 'Eurostat reuse policy (Decision 2011/833/EU); cite source'},
            'year': ref, 'unit': 'index, previous year = 100', 'cols': ['country', 'region', 'total_vol', 'total_price', 'crop_vol', 'crop_price', 'animal_vol', 'animal_price'],
            'note': 'One reference year for all regions. Regions without data for that year are left out; Austria, Belgium, Bulgaria, Portugal and the UK have no regional index in Eurostat.', 'rows': rows}

def main():
    doc = build()
    if not doc or len(doc['rows']) < 100: print('FALLO: pocas regiones (%s); se conserva lo anterior' % (len(doc['rows']) if doc else 0)); return 1
    p = ROOT / 'data' / 'eu-regions-eaa-compare.json'
    p.write_text(json.dumps(doc, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
    print('regiones', len(doc['rows']), 'ano', doc['year'], p.stat().st_size, 'bytes'); return 0
if __name__ == '__main__': sys.exit(main())
