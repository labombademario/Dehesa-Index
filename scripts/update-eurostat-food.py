#!/usr/bin/env python3
"""Eurostat: industria alimentaria, composicion de la leche, plaguicidas, cuentas agrarias en indices y ganaderia ecologica.
Salidas:
  data/eurostat-food-stats.json   series por pais (24 paises + UE) para los perfiles de pais, el buscador y las paginas SEO:
      precios de productor de la industria alimentaria, mercado interior (sts_inppd_m, indice 2021=100, sin desestacionalizar)  -> grupo 'prices'
      produccion de la industria alimentaria (sts_inpr_m, indice 2021=100, corregido de calendario)                            -> grupo 'production'
      grasa y proteina de la leche entregada a la industria (apro_mk_fatprot)                                                  -> grupo 'milk'
      ventas de plaguicidas por tipo (aei_fm_salpest09) e indicador de riesgo armonizado HRI1 (aei_hri)                        -> grupo 'environment'
      cuentas economicas de la agricultura: indices de volumen y de precio nominal, 2020=100 (aact_eaa05)      -> grupo 'income'
      ganaderia ecologica: aves (apro_mt_lsavorg), leche en granja (apro_mk_farmorg), leche entregada y productos (apro_mk_poborg),
      huevos (apro_ec_eggorg)                                                                                                    -> grupo 'organic'
  data/food-industry/index.json y data/food-industry/<GEO>.json   datos compactos de la pagina industria-alimentaria.html
      (los mismos indices de precio y produccion, mas paises: Turquia, Ucrania, Noruega, Suiza, Serbia, Macedonia del Norte...)
  data/milk-composition.json      ultimo contenido de grasa y proteina por pais (calculadora de lacteos)
Licencia: politica de reutilizacion de Eurostat (Decision 2011/833/UE), fuente 'eurostat' del registro. Nada se estima: cifras y unidades tal como las publica Eurostat.
Falla cerrado: si faltan paises, no se reescribe nada y se conserva lo anterior.
Uso: update-eurostat-food.py [XX ...]"""
import datetime, importlib.util, json, os, sys
from pathlib import Path
HERE = Path(__file__).resolve().parent; ROOT = HERE.parent
sys.path.insert(0, str(HERE))
_spec = importlib.util.spec_from_file_location('eurostat_more', HERE / 'update-eurostat-more.py'); M = importlib.util.module_from_spec(_spec); _spec.loader.exec_module(M)
E = M.E
from lib_breaks import clean as _clean_breaks
C = dict(M.C)
SRC = {'name': 'Eurostat (food industry short-term statistics, milk composition, pesticides, economic accounts for agriculture indices, organic livestock)', 'url': 'https://ec.europa.eu/eurostat/', 'license': 'Eurostat reuse policy (Decision 2011/833/EU); cite source'}
# NACE Rev. 2. Perfiles de pais: grupos de 3 cifras y algunos de 4. Pagina: todos.
NACE_COUNTRY = ['C10', 'C101', 'C102', 'C103', 'C104', 'C105', 'C106', 'C107', 'C108', 'C109', 'C1091', 'C11', 'C2015']
NACE_PAGE = ['C10', 'C101', 'C1011', 'C1013', 'C102', 'C103', 'C104', 'C1041', 'C105', 'C1051', 'C106', 'C1061', 'C107', 'C108', 'C1081', 'C1082', 'C1083', 'C109', 'C1091', 'C11', 'C1102', 'C1105', 'C2015']
# Solo paises con pagina de pais en el sitio (los de C) y Suiza, que la tiene; mas el agregado UE. Sin Turquia, Ucrania, Noruega, Balcanes ni Moldavia (decision 18-dic).
PAGE_GEOS = [g for g in C if g != 'EU'] + ['EU27_2020', 'CH']
PPI = dict(indic_bt='PRC_PRR_DOM', s_adj='NSA', unit='I21')
PRD = dict(indic_bt='PRD', s_adj='CA', unit='I21')

def food_prices():
    r, l = M.safe('sts_inppd_m', 'nace_r2', NACE_COUNTRY, sinceTimePeriod='2010-01', **PPI)
    return M.gen(r, l, 'ppi', 'prices', 'Food industry producer prices, domestic market', 'Eurostat sts_inppd_m', maxn=20)
def food_production():
    r, l = M.safe('sts_inpr_m', 'nace_r2', NACE_COUNTRY, sinceTimePeriod='2010-01', **PRD)
    return M.gen(r, l, 'inpr', 'production', 'Food industry production volume', 'Eurostat sts_inpr_m', maxn=20)
def milk_composition():
    r, l = M.es('apro_mk_fatprot', sinceTimePeriod='2000')
    return M.gen(r, l, 'fatprot', 'milk', "Cows' milk delivered to dairies", 'Eurostat apro_mk_fatprot', maxn=4)
def pesticides():
    n = 0
    r, l = M.es('aei_fm_salpest09', pesticid=['TOTAL', 'F', 'H', 'I', 'M', 'PGR', 'ZR'], unit='KG', sinceTimePeriod='2011')
    n += M.gen(r, l, 'salpest', 'environment', 'Pesticide sales', 'Eurostat aei_fm_salpest09', maxn=8)
    r, l = M.es('aei_hri', subst_cat=['HRI1', 'GRP1', 'GRP2', 'GRP3', 'GRP4'], sinceTimePeriod='2011')
    n += M.gen(r, l, 'hri', 'environment', 'Pesticides, harmonised risk indicator 1', 'Eurostat aei_hri', maxn=6)
    return n
EAA_ITEMS = ['AM180000', 'AM100000', 'AM130000', 'AM010000', 'AM040000', 'AM060000', 'AM070000', 'AM080000', 'AM200000', 'AM260000']
def eaa_indices():
    r, l = M.es('aact_eaa05', am_item=EAA_ITEMS, p_adj=['VOL', 'NP'], indic_agr='PRD_BP', unit='I20', sinceTimePeriod='2000')
    return M.gen(r, l, 'eaa05', 'income', 'Economic accounts for agriculture, index', 'Eurostat aact_eaa05', maxn=24)
def organic_livestock():
    n = 0
    r, l = M.es('apro_mt_lsavorg', sinceTimePeriod='2010'); n += M.gen(r, l, 'lsavorg', 'organic', 'Organic poultry, average population', 'Eurostat apro_mt_lsavorg', maxn=4)
    r, l = M.es('apro_mk_farmorg', milkitem='PRD_ORG', dairyprod=['D1100A', 'D1110A', 'D1120A', 'D1130A'], sinceTimePeriod='2010'); n += M.gen(r, l, 'farmorg', 'organic', 'Organic milk on farms', 'Eurostat apro_mk_farmorg', maxn=10)
    r, l = M.es('apro_mk_poborg', milkitem='PRD_ORG', dairyprod=['D1110D', 'D2100', 'D4100', 'D6100', 'D7100'], sinceTimePeriod='2010'); n += M.gen(r, l, 'poborg', 'organic', 'Organic milk delivered to dairies and organic dairy products', 'Eurostat apro_mk_poborg', maxn=12)
    r, l = M.es('apro_ec_eggorg', sinceTimePeriod='2010'); n += M.gen(r, l, 'eggorg', 'organic', 'Organic eggs for consumption', 'Eurostat apro_ec_eggorg', maxn=4)
    return n
FNS = [('precios industria alimentaria', food_prices), ('produccion industria alimentaria', food_production), ('composicion de la leche', milk_composition),
       ('plaguicidas', pesticides), ('cuentas agrarias en indices', eaa_indices), ('ganaderia ecologica', organic_livestock)]

def one(cc):
    E.CFG = {'geo': M.GEO.get(cc, cc), 'pfx': cc.lower()}; E.OUT.clear(); E.LOG.clear()
    for name, fn in FNS: M.run(name, fn)
    E.log(cc, 'series', len(E.OUT))
    return cc, sorted(E.OUT.values(), key=lambda s: s['id']), list(E.LOG)

def page_data():
    """Datos compactos de la pagina: por geo y NACE, puntos mensuales desde 2015 de precio (ppi) y produccion (prd)."""
    out = {}; labels = {}; upd = {}
    for key, ds, flt in (('ppi', 'sts_inppd_m', PPI), ('prd', 'sts_inpr_m', PRD)):
        for n in NACE_PAGE:
            try: recs, labs = M.es(ds, nogeo=True, geo=PAGE_GEOS, nace_r2=n, sinceTimePeriod='2015-01', **flt)
            except Exception as e: E.log('  sin datos', ds, n, repr(e)[-60:]); continue
            labels.update(labs.get('nace_r2', {})); geolab = labs.get('geo', {})
            for rec, v in recs:
                if v is None: continue
                out.setdefault(rec['geo'], {}).setdefault(n, {}).setdefault(key, []).append([rec['time'], v])
                labels['geo:' + rec['geo']] = geolab.get(rec['geo'], rec['geo'])
    for g in out:
        for n in out[g]:
            for k in out[g][n]: out[g][n][k].sort()
    return out, labels

# Pares precio en finca (indice de precio nominal de la produccion agraria, aact_eaa05) <-> precio de fabrica (sts_inppd_m).
# Solo se emparejan productos de la misma cadena; el resto de sectores no tiene pareja fiable y no se inventa.
FARM_ITEMS = {'AM110000': 'Animals', 'AM121000': 'Milk', 'AM010000': 'Cereals', 'AM024000': 'Sugar beet', 'AM070000': 'Wine', 'AM180000': 'Output of the agricultural industry'}
FARM_PAIRS = {'C101': 'AM110000', 'C1011': 'AM110000', 'C105': 'AM121000', 'C106': 'AM010000', 'C109': 'AM010000', 'C1081': 'AM024000', 'C1102': 'AM070000', 'C10': 'AM180000'}
def farm_page_data():
    """Indices anuales de precio en finca (2020=100) por geo y producto, para la vista de margenes de la pagina."""
    out = {}
    try: recs, labs = M.es('aact_eaa05', nogeo=True, geo=PAGE_GEOS, am_item=list(FARM_ITEMS), p_adj='NP', indic_agr='PRD_BP', unit='I20', sinceTimePeriod='2012')
    except Exception as e: E.log('  sin indices de precio en finca', repr(e)[-80:]); return out
    for rec, v in recs:
        if v is None or int(rec['time']) >= datetime.datetime.now(datetime.timezone.utc).year: continue  # Eurostat publica previsiones del ano en curso: no son datos observados
        out.setdefault(rec['geo'], {}).setdefault(rec['am_item'], []).append([rec['time'], v])
    for g in out:
        for k in out[g]: out[g][k].sort()
    return out

def write_json(path, doc):
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_suffix('.tmp'); tmp.write_text(json.dumps(doc, ensure_ascii=False, separators=(',', ':')), encoding='utf-8'); tmp.replace(path)

def yoy(pts):
    if not pts: return None
    p, v = pts[-1]; y = '%04d-%s' % (int(p[:4]) - 1, p[5:])
    for q, w in reversed(pts):
        if q == y: return round((v / w - 1) * 100, 2) if w else None
        if q < y: return None
    return None

if __name__ == '__main__':
    import multiprocessing
    only = [a for a in sys.argv[1:] if a in C]
    todo = only or list(C)
    now = datetime.datetime.now(datetime.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')
    with multiprocessing.Pool(5) as pool: res = pool.map(one, todo, chunksize=1)
    countries = {}
    for cc, ser, lg in res:
        E.LOG.extend(lg)
        if len(ser) >= 3: countries[cc] = {'name': C[cc], 'extend': True, 'source': dict(SRC), 'series': ser}
        else: E.log('sin datos suficientes', cc)
    if not only and len(countries) < 18: sys.exit('FALLO: pocos paises con datos (%d); se conserva lo anterior' % len(countries))
    E.CFG = {'geo': 'EU27_2020', 'pfx': 'eu'}
    page, labels = page_data()
    farm = farm_page_data()
    withc10 = [g for g in page if page[g].get('C10', {}).get('ppi')]
    if not only and len(withc10) < 15: sys.exit('FALLO: pocos paises con precios de la industria alimentaria (%d); se conserva lo anterior' % len(withc10))
    # ficheros
    open(ROOT / 'data/eurostat-food-log.txt', 'w').write('\n'.join(E.LOG) + '\n')
    if not only:
        write_json(ROOT / 'data/eurostat-food-stats.json', _clean_breaks({'schemaVersion': 1, 'generatedAt': now, 'countries': countries, 'log': E.LOG[-30:]}))
        idx = {'schemaVersion': 1, 'generatedAt': now, 'source': {'name': 'Eurostat, short-term business statistics (sts_inppd_m, sts_inpr_m)', 'url': 'https://ec.europa.eu/eurostat/web/short-term-business-statistics', 'license': 'Eurostat reuse policy (Decision 2011/833/EU); cite source'},
               'units': {'ppi': 'Index, 2021=100 (producer prices, domestic market, not seasonally adjusted)', 'prd': 'Index, 2021=100 (production volume, calendar adjusted)'},
               'farmItems': FARM_ITEMS, 'farmPairs': FARM_PAIRS, 'farmUnit': 'Index, 2020=100 (nominal price of agricultural output, annual, observed years only)', 'nace': NACE_PAGE, 'naceLabels': {n: labels.get(n, n) for n in NACE_PAGE}, 'geos': {}, 'latest': {}}
        for g in sorted(page):
            idx['geos'][g] = labels.get('geo:' + g, g)
            row = {}
            for n, s in page[g].items():
                ppi, prd = s.get('ppi'), s.get('prd')
                row[n] = {k: v for k, v in (('pp', ppi[-1][0] if ppi else None), ('pv', ppi[-1][1] if ppi else None), ('py', yoy(ppi)),
                                              ('qp', prd[-1][0] if prd else None), ('qv', prd[-1][1] if prd else None), ('qy', yoy(prd))) if v is not None}
            idx['latest'][g] = row
            write_json(ROOT / 'data/food-industry' / (g + '.json'), {'schemaVersion': 1, 'generatedAt': now, 'geo': g, 'series': page[g], 'farm': farm.get(g, {})})
        write_json(ROOT / 'data/food-industry/index.json', idx)
        mc = {'schemaVersion': 1, 'generatedAt': now, 'source': {'name': 'Eurostat apro_mk_fatprot', 'url': 'https://ec.europa.eu/eurostat/databrowser/view/apro_mk_fatprot/default/table', 'license': 'Eurostat reuse policy (Decision 2011/833/EU); cite source'},
              'note': "Fat and protein content (% of product weight) of raw cows' milk delivered to dairies, latest year published by Eurostat.", 'countries': {}}
        for cc, c in countries.items():
            for s in c['series']:
                if 'fatprot' not in s['id']: continue
                k = 'fat' if '-fat-' in s['id'] or s['id'].endswith('-fat') or 'pc_fat' in s['id'] else 'protein'
                mc['countries'].setdefault(cc, {})[k] = [s['latestPeriod'], s['latest']]
        write_json(ROOT / 'data/milk-composition.json', mc)
    print('paises', len(countries), 'series', sum(len(v['series']) for v in countries.values()), '| pagina: geos', len(page), 'con C10', len(withc10))
