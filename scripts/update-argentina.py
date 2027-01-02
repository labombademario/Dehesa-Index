#!/usr/bin/env python3
"""Argentina (datos abiertos del Estado: Secretaria de Agricultura, Ganaderia y Pesca y Subsecretaria de Programacion Macroeconomica, https://datos.gob.ar; licencia Creative Commons Attribution 4.0:
el campo license_id de cada conjunto en la API CKAN del portal es CC-BY-4.0, leido el 6 oct 2026) -> data/argentina-stats.json (countries.AR) y data/argentina-log.txt.
Todos los conjuntos se descubren en tiempo de ejecucion con la API CKAN (package_show) y se descargan como CSV. Conjuntos usados:
  trigo, maiz, soja, cebada, avena, centeno, arroz (...-siembra-cosecha-produccion-rendimiento): series anuales oficiales de superficie, produccion y rendimiento
  lino, poroto, mijo, yerba mate, te (series anuales), faena-pecuaria (SSPM, mensual) e indicadores-de-evolucion-del-sector-agropecuario (algodon, alpiste, cartamo, cebadas)
  estimaciones-agricolas: suma de las estimaciones departamentales de colza, girasol, sorgo y mani (la serie no se publica ya agregada)
  precios-fob-oficiales (USD/t, diarios -> media mensual), indice-novillo-sio-carnes-insc, indicadores-economicos-para-ganaderia-bovina, mercado-liniers-sa-resumen-precios...
  indicadores-mensuales-sector-bovino, faena-aviar, produccion-de-carne-aviar, produccion-nacional-lactea-por-mes-y-por-anio,   exportaciones-fob-por-rubro (INDEC, Intercambio Comercial Argentino, millones de USD)
  INDEC SIPM (series_sipm_dic2015.xls): indices de precios al productor (IPP) y mayoristas (IPIM) por grupo de productos; Secretaria de Energia (Res. 1104/04): gasoil al canal agro;
  Direccion Nacional de Lecheria (magyp.gob.ar, CC BY 4.0 via Terminos de argentina.gob.ar): elaboracion, existencias y exportaciones de productos lacteos.
Sin estimaciones: una serie con menos de 3 puntos o sin dato en los ultimos 3 anos se descarta y se anota en el log; los valores vacios no se rellenan."""
import csv, datetime, io, json, re, sys, time, urllib.error, urllib.request
from collections import defaultdict
import os as _age_os, sys as _age_sys
_age_sys.path.insert(0, _age_os.path.dirname(_age_os.path.abspath(__file__)))
from lib_age import ref_year
CKAN = 'https://datos.gob.ar/api/3/action/package_show?id='
UA = {'User-Agent': 'DehesaIndex/1.0 (+https://dehesaindex.com)', 'Accept': '*/*'}
LOG = []
OUT = {}
NOW = datetime.date.today()
def log(*a):
    s = ' '.join(str(x) for x in a); LOG.append(s); print(s, flush=True)
def fetch(u, t=300):
    last = None
    for i in range(4):
        try:
            with urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=t) as r: return r.read()
        except Exception as e: last = e; time.sleep(8 * (i + 1))
    raise RuntimeError('%s -> %s' % (u[:120], last))
def dec(b):
    try: return b.decode('utf-8-sig')
    except UnicodeDecodeError: return b.decode('cp1252')
# El portal renombro los conjuntos (nov 2026: prefijo del organismo, p. ej. «agroindustria-trigo---...»); los nombres viejos dan 404.
# Se conservan los nombres de siempre en el codigo y se traducen aqui al nombre actual del portal (mismo conjunto, misma licencia y mismos recursos).
RENAMED = {
 'trigo-siembra-cosecha-produccion-rendimiento': 'agroindustria-trigo---siembra-cosecha-produccion-rendimiento',
 'maiz-siembra-cosecha-rendimiento-produccion': 'agroindustria-maiz---siembra-cosecha-produccion-rendimiento',
 'soja-siembra-cosecha-produccion-rendimiento': 'agroindustria-soja---siembra-cosecha-produccion-rendimiento',
 'cebada-siembra-cosecha-produccion-rendimiento': 'agroindustria-cebada---siembra-cosecha-produccion-rendimiento',
 'avena-siembra-cosecha-produccion-rendimiento': 'agroindustria-avena---siembra-cosecha-produccion-rendimiento',
 'centeno-siembra-cosecha-produccion-rendimiento': 'agroindustria-centeno---siembra-cosecha-produccion-rendimiento',
 'arroz-siembra-cosecha-produccion-rendimiento': 'agroindustria-arroz---siembra-cosecha-produccion-rendimiento',
 'lino-siembra-cosecha-produccion-rendimiento': 'agroindustria-lino---siembra-cosecha-produccion-rendimiento',
 'poroto-siembra-cosecha-produccion-rendimiento': 'agroindustria-poroto---siembra-cosecha-produccion-rendimiento',
 'mijo-siembra-cosecha-produccion-rendimiento': 'agroindustria-mijo---siembra-cosecha-produccion-rendimiento',
 'yerba-mate-siembra-cosecha-produccion-rendimiento': 'agroindustria-yerba-mate---siembra-cosecha-produccion-rendimiento',
 'te-siembra-cosecha-produccion-rendimiento': 'agroindustria-te---siembra-cosecha-produccion-rendimiento',
 'estimaciones-agricolas': 'agroindustria-agricultura---estimaciones-agricolas',
 'precios-fob-oficiales': 'sspm-precios-fob-oficiales',
 'indice-novillo-sio-carnes-insc': 'agroindustria-sio-carnes---indice-novillo-insc',
 'indicadores-economicos-para-ganaderia-bovina': 'agroindustria-ganaderia---indicadores-economicos-bovinos',
 'mercado-liniers-sa-resumen-precios-cantidad-peso-promedio': 'agroindustria-ganaderia---mercado-liniers-precios-cantidad-peso-promedio',
 'indicadores-mensuales-sector-bovino': 'agroindustria-ganaderia---indicadores-bovinos-mensuales',
 'faena-aviar': 'agroindustria-aves---faena-aviar',
 'produccion-de-carne-aviar': 'agroindustria-aves---produccion-carne-aviar',
 'produccion-nacional-lactea-por-mes-y-por-anio': 'agroindustria-lacteos---produccion-nacional-leche-por-mes-por-ano',
 'exportaciones-fob-por-rubro': 'sspm-exportaciones-fob-por-rubro',
 'faena-pecuaria': 'sspm-faena-pecuaria',
 'indicadores-de-evolucion-del-sector-agropecuario': 'sspm-indicadores-evolucion-sector-agropecuario',
 'indice-de-precios-al-consumidor-nacional-ipc-base-diciembre-2016': 'sspm-indice-precios-al-consumidor-nacional-ipc-base-diciembre-2016',
 'indice-de-precios-al-consumidor-gba-ipc-gba-base-diciembre-2016': 'sspm-indice-precios-al-consumidor-gba-ipc-gba-base-diciembre-2016',
 'precios-mayoristas-resolucion-1104-04': 'energia-precios-mayoristas---resolucion-110404',
}
def show(pid, t=90):
    """package_show de un nombre; None si el portal responde 404 (un nombre que no existe no se reintenta)."""
    last = None
    for i in range(4):
        try:
            with urllib.request.urlopen(urllib.request.Request(CKAN + pid, headers=UA), timeout=t) as r: return json.loads(r.read())['result']
        except urllib.error.HTTPError as e:
            if e.code == 404: return None
            last = e
        except Exception as e: last = e
        time.sleep(8 * (i + 1))
    raise RuntimeError('%s -> %s' % ((CKAN + pid)[:120], last))
def package(name):
    # El portal ha alternado entre los nombres de siempre y los prefijados (nov 2026): se prueba el
    # nombre actual conocido y, si da 404, el otro. Es el mismo conjunto; la licencia se comprueba igual.
    d = None
    for pid in dict.fromkeys((RENAMED.get(name, name), name)):
        d = show(pid)
        if d is not None: break
    if d is None: raise RuntimeError('%s: conjunto no encontrado en datos.gob.ar (404 con nombre nuevo y viejo)' % name)
    if str(d.get('license_id')).upper() not in ('CC-BY-4.0', 'CREATIVE COMMONS ATTRIBUTION 4.0'): raise RuntimeError('licencia inesperada en %s: %r' % (name, d.get('license_id')))
    return d
def csv_url(pkg, pick):
    """URL del primer recurso CSV cuyo nombre o URL cumple pick(nombre, url)."""
    for r in pkg['resources']:
        if (r.get('format') or '').upper() == 'CSV' and pick(r.get('name') or '', r.get('url') or ''): return r['url']
    raise RuntimeError('sin recurso CSV adecuado en ' + pkg.get('name', '?'))
def table(url, delim=','):
    rd = csv.reader(io.StringIO(dec(fetch(url))), delimiter=delim)
    head = [h.strip() for h in next(rd)]
    return head, [r for r in rd if r]
def num(s):
    s = (s or '').strip().replace(' ', '')
    if s in ('', '-', 'NA', 'NaN'): return None
    try: return float(s)
    except ValueError:
        try: return float(s.replace(',', '.'))
        except ValueError: return None
def mk(id_, group, label, unit, freq, pts, sg, note=None):
    pts = sorted(p for p in pts if p[1] is not None)
    if len(pts) < 3: log('descartada', id_, len(pts), 'puntos'); return
    if int(pts[-1][0][:4]) < ref_year() - 3: log('descartada', id_, 'ultimo', pts[-1][0]); return
    last, prev = pts[-1], pts[-2]
    s = dict(id=id_, group=group, label=label, unit=unit, frequency=freq, latestPeriod=last[0], latest=last[1],
             changePct=round((last[1] / prev[1] - 1) * 100, 2) if prev[1] else None, points=[[p, v] for p, v in pts], sourceGroup=sg)
    if note: s['note'] = note
    OUT[id_] = s
def monthly_mean(pairs):
    acc = defaultdict(lambda: [0.0, 0])
    for per, v in pairs:
        if v is None: continue
        a = acc[per]; a[0] += v; a[1] += 1
    return [(k, round(s / n, 3)) for k, (s, n) in sorted(acc.items())]
def col(head, rx):
    for i, h in enumerate(head):
        if re.search(rx, h, re.I): return i
    raise KeyError(rx)
# ---------------- cultivos: series anuales oficiales ----------------
CROPS = (('trigo-siembra-cosecha-produccion-rendimiento', 'wheat', 'Wheat'), ('maiz-siembra-cosecha-rendimiento-produccion', 'maize', 'Maize'), ('soja-siembra-cosecha-produccion-rendimiento', 'soy', 'Soybeans'),
         ('cebada-siembra-cosecha-produccion-rendimiento', 'barley', 'Barley'), ('avena-siembra-cosecha-produccion-rendimiento', 'oats', 'Oats'), ('centeno-siembra-cosecha-produccion-rendimiento', 'rye', 'Rye'),
         ('arroz-siembra-cosecha-produccion-rendimiento', 'rice', 'Rice'))
def crops():
    for name, key, en in CROPS:
        try:
            pkg = package(name)
            head, rows = table(csv_url(pkg, lambda n, u: u.endswith('-anual.csv')))
            ip, ih, isw, iy = col(head, r'^produccion_'), col(head, r'^superficie_cosechada'), col(head, r'^superficie_sembrada'), col(head, r'^rendimiento')
            def pts(i): return [(r[0][:4], num(r[i])) for r in rows if len(r) > i and r[0][:4].isdigit()]
            sg = 'SAGyP serie historica ' + key
            mk('ar-sagyp-%s-production' % key, 'crops', '%s: production, Argentina (SAGyP)' % en, 't', 'annual', pts(ip), sg)
            mk('ar-sagyp-%s-area-harvested' % key, 'crops', '%s: harvested area, Argentina (SAGyP)' % en, 'ha', 'annual', pts(ih), sg)
            mk('ar-sagyp-%s-area-sown' % key, 'crops', '%s: sown area, Argentina (SAGyP)' % en, 'ha', 'annual', pts(isw), sg)
            mk('ar-sagyp-%s-yield' % key, 'crops', '%s: yield, Argentina (SAGyP)' % en, 'kg/ha', 'annual', pts(iy), sg)
            log(key, 'ok')
        except Exception as e: log('ERROR', key, repr(e)[:200])
    try:  # estimaciones departamentales -> suma nacional
        pkg = package('estimaciones-agricolas')
        head, rows = table(csv_url(pkg, lambda n, u: 'estimaciones-agricolas' in u))
        ic, ia, ip, ih = col(head, r'^cultivo'), col(head, r'^anio'), col(head, r'^produccion'), col(head, r'^superficie_cosechada')
        want = {'colza': ('rapeseed', 'Rapeseed'), 'girasol': ('sunflower', 'Sunflower seed'), 'sorgo': ('sorghum', 'Sorghum'), 'maní': ('peanut', 'Peanuts (in shell)')}
        prod = defaultdict(lambda: defaultdict(float)); area = defaultdict(lambda: defaultdict(float))
        for r in rows:
            c = r[ic].strip().lower()
            if c in want and r[ia].isdigit():
                v = num(r[ip]); a = num(r[ih])
                if v is not None: prod[c][r[ia]] += v
                if a is not None: area[c][r[ia]] += a
        for c, (key, en) in want.items():
            nt = 'Suma de las estimaciones departamentales de SAGyP (estimaciones-agricolas); el campo es la campana indicada por su ano de inicio.'
            mk('ar-sagyp-%s-production' % key, 'crops', '%s: production, Argentina, sum of departmental estimates (SAGyP)' % en, 't', 'annual', [(y, round(v, 1)) for y, v in prod[c].items()], 'SAGyP estimaciones agricolas', nt)
            mk('ar-sagyp-%s-area-harvested' % key, 'crops', '%s: harvested area, Argentina, sum of departmental estimates (SAGyP)' % en, 'ha', 'annual', [(y, round(v, 1)) for y, v in area[c].items()], 'SAGyP estimaciones agricolas', nt)
        log('estimaciones ok')
    except Exception as e: log('ERROR estimaciones', repr(e)[:200])

# ---------------- precios FOB oficiales ----------------
FOB = (('soy', 'Soybeans', r'^habas_soja_demas_granel'), ('maize', 'Maize', r'^maiz_demas_grano_granel'), ('wheat', 'Wheat', r'^trigo_granel'), ('barley', 'Barley', r'^cebada_cervecera_granel_hasta'),
       ('rice', 'Rice (polished/glazed, up to 10% broken)', r'^arroz_pulido_glasaseado_cont_gra'), ('sorghum', 'Sorghum', r'^sorgo_granifero_demas_granel_hasta'), ('soy-meal', 'Soybean meal', r'^tortas_expellers_pellets_harina_soja_pellets_harina_extr'),
       ('soy-oil', 'Soybean oil (bulk)', r'^aceite_soja_granel'), ('sunflower-oil', 'Sunflower oil (bulk)', r'^aceite_girasol_granel'))
def fob():
    try:
        pkg = package('precios-fob-oficiales'); head, rows = table(csv_url(pkg, lambda n, u: 'valores-diarios' in u))
        try: log('fob: ficha modificada %s; ultimo dia con fila %s; filas %d' % (pkg.get('metadata_modified') if isinstance(pkg, dict) else '?', max((r[0][:10] for r in rows if r and r[0][:4].isdigit()), default='-'), len(rows)))
        except Exception as e: log('fob: sin diagnostico (%s)' % str(e)[:80])
        for key, en, rx in FOB:
            try: i = col(head, rx)
            except KeyError: log('sin columna FOB', key); continue
            pairs = [(r[0][:7], num(r[i]) if len(r) > i and (num(r[i]) or 0) > 0 else None) for r in rows if r[0][:4].isdigit()]
            mk('ar-fob-%s' % key, 'prices', '%s: official FOB price, Argentina (SSPM/Ministerio de Economia)' % en, 'USD/t', 'monthly', monthly_mean(pairs), 'Precios FOB oficiales',
               'Media simple mensual de los valores diarios publicados (USD por tonelada).')
        log('fob ok')
    except Exception as e: log('ERROR fob', repr(e)[:200])
# ---------------- ganaderia, aves y leche ----------------
def livestock():
    try:  # INSC
        pkg = package('indice-novillo-sio-carnes-insc'); head, rows = table(csv_url(pkg, lambda n, u: 'indice-novillo' in u))
        i, d = col(head, r'INSC'), col(head, r'^fecha')
        mk('ar-insc-steer', 'prices_lv', 'Steer index INSC (SIO Carnes), zones 1-6: weighted price, live weight', 'ARS/kg live weight', 'monthly',
           monthly_mean([(r[d][:7], num(r[i])) for r in rows if len(r) > i and r[d][:4].isdigit()]), 'SIO Carnes INSC', 'Media simple mensual del precio medio ponderado diario de las liquidaciones de novillo (kg vivo), segun la fuente.')
        log('insc ok')
    except Exception as e: log('ERROR insc', repr(e)[:200])
    try:  # indicadores economicos
        pkg = package('indicadores-economicos-para-ganaderia-bovina'); head, rows = table(csv_url(pkg, lambda n, u: 'indicadores-economicos' in u))
        for key, en, rx, unit in (('steer', 'Steer price', r'^novillo\(\$/kg\)', 'ARS/kg'), ('calf', 'Calf (ternero) price', r'^ternero\(\$/kg\)', 'ARS/kg'), ('maize', 'Maize price (feed grain cost)', r'^maiz\(\$/ton\)', 'ARS/t'),
                                  ('cull-cow', 'Canning cow (vaca conserva) price', r'^vaca_conserva', 'ARS/head')):
            i = col(head, rx)
            mk('ar-sagyp-cattle-%s' % key, 'prices_lv' if key != 'maize' else 'prices', '%s, Argentina (SAGyP, bovine economic indicators)' % en, unit, 'monthly', [(r[0][:7], num(r[i])) for r in rows if len(r) > i and r[0][:4].isdigit()], 'SAGyP indicadores economicos bovinos')
        log('indicadores ok')
    except Exception as e: log('ERROR indicadores', repr(e)[:200])
    try:  # Liniers
        pkg = package('mercado-liniers-sa-resumen-precios-cantidad-peso-promedio'); head, rows = table(csv_url(pkg, lambda n, u: 'liniers' in u))
        iy, im = col(head, r'^a.o$'), col(head, r'^mes$')
        def ser(i): return [('%04d-%02d' % (int(r[iy]), int(r[im])), num(r[i])) for r in rows if len(r) > i and r[iy].isdigit()]
        for key, en, rx in (('steer', 'Steers', r'^Precio - Novillos'), ('cow', 'Cows', r'^Precio - Vacas'), ('calf', 'Calves', r'^Precio - Terneros')):
            mk('ar-liniers-%s-price' % key, 'prices_lv', '%s: monthly average price, Mercado de Liniers (live weight)' % en, 'ARS/kg live weight', 'monthly', ser(col(head, rx)), 'Mercado de Liniers')
        mk('ar-liniers-heads', 'livestock', 'Cattle: total head marketed, Mercado de Liniers', 'head', 'monthly', ser(col(head, r'^Cabezas Totales')), 'Mercado de Liniers')
        log('liniers ok')
    except Exception as e: log('ERROR liniers', repr(e)[:200])
    try:  # indicadores bovinos
        pkg = package('indicadores-mensuales-sector-bovino'); head, rows = table(csv_url(pkg, lambda n, u: 'indicadores-ganaderos-mensuales' in u))
        iy, im = col(head, r'^a.o$'), col(head, r'^mes$')
        def ser(i): return [('%04d-%02d' % (int(r[iy]), int(r[im])), num(r[i])) for r in rows if len(r) > i and r[iy].isdigit()]
        mk('ar-sagyp-cattle-slaughter', 'livestock', 'Cattle: slaughter, total head, Argentina (SAGyP)', 'head', 'monthly', ser(col(head, r'^Faena: Total en cabezas')), 'SAGyP indicadores bovinos')
        mk('ar-sagyp-beef-production', 'livestock', 'Beef: production, carcass weight, Argentina (SAGyP)', 'kt', 'monthly', ser(col(head, r'^Producci.n: En miles de toneladas')), 'SAGyP indicadores bovinos')
        mk('ar-sagyp-beef-consumption', 'livestock', 'Beef: apparent domestic consumption, carcass weight, Argentina (SAGyP)', 'kt', 'monthly', ser(col(head, r'^Consumo Interno: Aparente')), 'SAGyP indicadores bovinos')
        mk('ar-sagyp-beef-exports', 'trade', 'Beef: exports, carcass-weight equivalent, Argentina (SAGyP)', 't', 'monthly', ser(col(head, r'^Exportaciones: En toneladas')), 'SAGyP indicadores bovinos')
        log('bovinos ok')
    except Exception as e: log('ERROR bovinos', repr(e)[:200])
    for name, key, label, unit, rx, pick in (('faena-aviar', 'poultry-slaughter', 'Poultry: slaughter, Argentina (SENASA via SAGyP)', 'thousand head', r'faena', 'faena_aviar'),
                                             ('produccion-de-carne-aviar', 'poultry-meat', 'Poultry meat: production, Argentina (SAGyP)', 'kt', r'produccion', 'produccion_carne_aviar'),
                                             ('produccion-nacional-lactea-por-mes-y-por-anio', 'milk', 'Milk: production, Argentina (SAGyP)', 'million litres', r'produccion', 'produccion_leche_mes')):
        try:
            pkg = package(name); head, rows = table(csv_url(pkg, lambda n, u: pick in u)); i = col(head, rx)
            mk('ar-sagyp-%s' % key, 'livestock' if key != 'milk' else 'milk', label, unit, 'monthly', [(r[0][:7], num(r[i])) for r in rows if len(r) > i and r[0][:4].isdigit()], 'SAGyP ' + key)
            log(key, 'ok')
        except Exception as e: log('ERROR', key, repr(e)[:200])
# ---------------- comercio exterior por rubro ----------------
RUBROS = (('cereals', 'Cereals', r'^ica_exportaciones_cereales'), ('oilseeds', 'Oilseeds', r'^ica_exportaciones_semillas_frutos_oleaginosos'), ('fresh-fruit', 'Fresh fruit', r'^ica_exportaciones_frutas_frescas'),
          ('fresh-vegetables', 'Fresh vegetables and pulses', r'^ica_exportaciones_hortalizas'), ('meat', 'Meat', r'^ica_carnes'), ('dairy-eggs', 'Dairy products and eggs', r'^ica_productos_lacteos_huevos'),
          ('milling', 'Milling products', r'^ica_productos_molineria'), ('fats-oils', 'Fats and oils', r'^ica_grasas_aceites'), ('sugar', 'Sugar and confectionery', r'^ica_azucar'),
          ('beverages', 'Beverages, alcoholic liquids and vinegar', r'^ica_bebidas'))
def trade():
    try:
        pkg = package('exportaciones-fob-por-rubro'); head, rows = table(csv_url(pkg, lambda n, u: 'exportaciones-mensual' in u))
        for key, en, rx in RUBROS:
            i = col(head, rx)
            mk('ar-indec-exports-%s' % key, 'trade', '%s: Argentina exports, FOB value (INDEC, Intercambio Comercial Argentino)' % en, 'USD million', 'monthly', [(r[0][:7], round(num(r[i]), 3) if num(r[i]) is not None else None) for r in rows if len(r) > i and r[0][:4].isdigit()],
               'INDEC ICA exportaciones por rubro')
        log('comercio ok')
    except Exception as e: log('ERROR comercio', repr(e)[:200])
# ---------------- ampliacion: cultivos menores, faena por especie y campanas (8 oct) ----------------
MINOR = (('lino-siembra-cosecha-produccion-rendimiento', 'flax', 'Flax (linseed)', 'lino-serie'), ('poroto-siembra-cosecha-produccion-rendimiento', 'bean', 'Dry beans', 'poroto-'), ('mijo-siembra-cosecha-produccion-rendimiento', 'millet', 'Millet', 'mijo-serie'),
         ('yerba-mate-siembra-cosecha-produccion-rendimiento', 'mate', 'Yerba mate', 'yerba-mate-'), ('te-siembra-cosecha-produccion-rendimiento', 'tea', 'Tea', 'te-1970'))
def minor_crops():
    for name, key, en, pick in MINOR:
        try:
            pkg = package(name)
            head, rows = table(csv_url(pkg, lambda n, u: pick in u.split('/')[-1] and u.endswith('-anual.csv')))
            ip, ih, isw, iy = col(head, r'^produccion_'), col(head, r'^superficie_cosechada'), col(head, r'^superficie_sembrada'), col(head, r'^rendimiento')
            def pts(i): return [(r[0][:4], num(r[i])) for r in rows if len(r) > i and r[0][:4].isdigit()]
            sg = 'SAGyP serie historica ' + key
            mk('ar-sagyp-%s-production' % key, 'crops', '%s: production, Argentina (SAGyP)' % en, 't', 'annual', pts(ip), sg)
            mk('ar-sagyp-%s-area-harvested' % key, 'crops', '%s: harvested area, Argentina (SAGyP)' % en, 'ha', 'annual', pts(ih), sg)
            mk('ar-sagyp-%s-area-sown' % key, 'crops', '%s: sown area, Argentina (SAGyP)' % en, 'ha', 'annual', pts(isw), sg)
            mk('ar-sagyp-%s-yield' % key, 'crops', '%s: yield, Argentina (SAGyP)' % en, 'kg/ha', 'annual', pts(iy), sg)
            log(key, 'ok')
        except Exception as e: log('ERROR', key, repr(e)[:200])
SLAUGHTER = (('vacunos_cabezas', 'cattle-head', 'Cattle: slaughter, head', 'head'), ('vacunos_toneladas', 'cattle-t', 'Cattle: slaughter, carcass weight', 't'), ('ovinos_cabezas', 'sheep-head', 'Sheep: slaughter, head', 'head'),
             ('porcinos_cabezas', 'pigs-head', 'Pigs: slaughter, head', 'head'), ('porcinos_toneladas', 'pigs-t', 'Pigs: slaughter, carcass weight', 't'), ('aves_cabezas', 'poultry-head', 'Poultry: slaughter, head', 'thousand head'), ('aves_toneladas', 'poultry-t', 'Poultry: slaughter, carcass weight', 't'))
def slaughter():
    try:
        pkg = package('faena-pecuaria'); head, rows = table(csv_url(pkg, lambda n, u: 'valores-mensuales' in u))
        for rx, key, en, unit in SLAUGHTER:
            i = col(head, '^' + rx + '$')
            mk('ar-sspm-slaughter-%s' % key, 'livestock', '%s, Argentina (SSPM, Faena pecuaria)' % en, unit, 'monthly', [(r[0][:7], num(r[i])) for r in rows if len(r) > i and r[0][:4].isdigit()], 'SSPM faena pecuaria mensual',
               'Serie mensual de la Subsecretaria de Programacion Macroeconomica; las aves en cabezas segun la unidad publicada por la fuente.')
        log('faena ok')
    except Exception as e: log('ERROR faena', repr(e)[:200])
CAMP = (('algodon', 'cotton', 'Cotton'), ('alpiste', 'canary-seed', 'Canary seed'), ('cartamo', 'safflower', 'Safflower'), ('cebada_cervecera', 'barley-malting', 'Malting barley'), ('cebada_forrajera', 'barley-feed', 'Feed barley'))
def campaigns():
    try:
        pkg = package('indicadores-de-evolucion-del-sector-agropecuario')
        ha_head, ha = table(csv_url(pkg, lambda n, u: '34.1' in u)); t_head, tt = table(csv_url(pkg, lambda n, u: '34.2' in u))
        for rx, key, en in CAMP:
            nt = 'Valores por campana de la SSPM (indice_tiempo = ano de inicio de la campana segun la fuente).'
            try: i = col(ha_head, '^' + rx + r's?_hectareas$'); mk('ar-sspm-%s-area' % key, 'crops', '%s: area, Argentina by crop year (SSPM)' % en, 'ha', 'annual', [(r[0][:4], num(r[i])) for r in ha if len(r) > i and r[0][:4].isdigit()], 'SSPM evolucion del sector agropecuario', nt)
            except KeyError: log('sin superficie', key)
            try: i = col(t_head, '^' + rx + r's?_tonelad'); mk('ar-sspm-%s-production' % key, 'crops', '%s: production, Argentina by crop year (SSPM)' % en, 't', 'annual', [(r[0][:4], num(r[i])) for r in tt if len(r) > i and r[0][:4].isdigit()], 'SSPM evolucion del sector agropecuario', nt)
            except KeyError: log('sin produccion', key)
        log('campanas ok')
    except Exception as e: log('ERROR campanas', repr(e)[:200])
# ───────── Precios medios minoristas del INDEC (IPC-GBA y regiones): unica fuente de precios viva (los conjuntos de precios del ministerio estan parados desde 2017-2019) ─────────
# Son precios al consumidor (promedio de relevamiento del INDEC), no precios al productor ni mayoristas: el rotulo lo dice.
RET_REG = {'gba': 'Greater Buenos Aires', 'pampeana': 'Pampeana region', 'nea': 'Northeast (NEA)', 'noa': 'Northwest (NOA)', 'cuyo': 'Cuyo', 'patagonia': 'Patagonia'}
RET_REG_ITEMS = {  # columna del CSV de precios regionales -> (nombre, unidad indicada en el propio nombre de la columna)
    'pan_frances_kg': ('French bread', 'ARS/kg'), 'harina_de_trigo_comun_000_kg': ('Wheat flour 000', 'ARS/kg'), 'arroz_blanco_simple_kg': ('White rice', 'ARS/kg'),
    'fideos_secos_tipo_guisero_500_gr': ('Dry pasta (500 g pack)', 'ARS/500 g'), 'carne_picada_comun_kg': ('Ground beef', 'ARS/kg'), 'pollo_entero_kg': ('Whole chicken', 'ARS/kg'),
    'aceite_de_girasol_1_litro_medio': ('Sunflower oil', 'ARS/litre'), 'leche_fresca_entera_sachet_litro': ('Whole milk (sachet)', 'ARS/litre'), 'huevos_de_gallina_docena': ('Hen eggs', 'ARS/dozen'),
    'papa_kg': ('Potato', 'ARS/kg'), 'azucar_kg': ('Sugar', 'ARS/kg')}
RET_GBA_ONLY = {  # item del CSV de precios del GBA que no esta en el regional; el INDEC no indica la unidad en el nombre de la columna
    'asado': 'Beef, asado cut', 'paleta': 'Beef, paleta cut', 'cuadril': 'Beef, cuadril cut', 'nalga': 'Beef, nalga cut', 'leche_polvo_entera': 'Whole milk powder', 'queso_cremoso': 'Cremoso cheese',
    'queso_pate_grass': 'Pate-grass cheese', 'queso_sardo': 'Sardo cheese', 'manteca': 'Butter', 'yogur_firme': 'Firm yoghurt', 'manzana_deliciosa': 'Apple (Red Delicious)', 'limon': 'Lemon', 'naranja': 'Orange',
    'banana': 'Banana', 'batata': 'Sweet potato', 'cebolla': 'Onion', 'lechuga': 'Lettuce', 'tomate_redondo': 'Tomato (round)', 'zapallo': 'Pumpkin (zapallo)', 'arvejas_secas_remojadas': 'Soaked dry peas',
    'yerba_mate': 'Yerba mate', 'vino_comun': 'Table wine', 'aceite_mezcla': 'Blended oil'}
def ipc_prices():
    n = 0
    pk = package('indice-de-precios-al-consumidor-nacional-ipc-base-diciembre-2016')
    head, rows = table(csv_url(pk, lambda nm, u: 'canasta-ipc-regiones' in u))
    for j, h in enumerate(head):
        if j == 0: continue
        reg = next((r for r in RET_REG if h.startswith(r + '_')), None)
        item = RET_REG_ITEMS.get(h[len(reg) + 1:]) if reg else None
        if not item: continue
        pts = [(r[0][:7], num(r[j])) for r in rows if len(r) > j]
        mk('ar-indec-retail-%s-%s' % (reg, re.sub(r'[^a-z0-9]+', '-', item[0].lower()).strip('-')), 'prices', '%s: retail price, %s (INDEC average price survey)' % (item[0], RET_REG[reg]), item[1], 'monthly', pts, 'INDEC precios medios minoristas'); n += 1
    pk = package('indice-de-precios-al-consumidor-gba-ipc-gba-base-diciembre-2016')
    head, rows = table(csv_url(pk, lambda nm, u: 'conjunto-alimentos-bebidas' in u and 'mensual' in u))
    for j, h in enumerate(head):
        key = re.sub(r'^ipc_2016_', '', h)
        if key not in RET_GBA_ONLY: continue
        pts = [(r[0][:7], num(r[j])) for r in rows if len(r) > j]
        mk('ar-indec-retail-gba-%s' % key.replace('_', '-'), 'prices', '%s: retail price, Greater Buenos Aires (INDEC average price survey)' % RET_GBA_ONLY[key], 'ARS (INDEC reference unit)', 'monthly', pts, 'INDEC precios medios minoristas'); n += 1
    log('precios minoristas INDEC', n)

# ---------------- INDEC SIPM: indices de precios mayoristas por grupo de productos ----------------
# Fichero oficial del INDEC (series desde dic-2015 = 100). Licencia: politica de difusion del INDEC, cap. XI (todo el material del sitio
# "posee la licencia Creative Commons (CC)": copiar, reutilizar o redistribuir en cualquier medio o formato acreditando la obra, citando la
# fuente primaria e indicando cambios; leido el 10 oct 2026). Son indices de GRUPO: el INDEC no publica la cesta por producto.
SIPM_URL = 'https://www.indec.gob.ar/ftp/cuadros/economia/series_sipm_dic2015.xls'
SIPM = (('IPP', '0111', 'cereals-oilseeds', 'cereals and oilseeds', 'idx_perc'), ('IPP', '0112', 'vegetables-pulses', 'vegetables and pulses', 'idx_perc'),
        ('IPP', '0113', 'fruit', 'fruit', 'idx_perc'), ('IPP', '0121', 'cattle-milk', 'cattle and milk', 'idx_perc'),
        ('IPP', '0122', 'pigs-farm', 'pigs and farm products', 'idx_perc'), ('IPP', 'A', 'agricultural', 'agricultural products (total)', 'idx_perc'),
        ('IPP', '1511', 'meat-products', 'meat products', 'idx_perc'), ('IPP', '152', 'dairy-products', 'dairy products', 'idx_perc'),
        ('IPP', '1542', 'sugar', 'sugar', 'idx_perc'), ('IPP', '1552', 'wine', 'wines and cider', 'idx_perc'),
        ('IPIM', '2412', 'fertilisers', 'fertilisers', 'idx_pag'), ('IPIM', '23', 'refined-petroleum', 'refined petroleum products (fuels)', 'idx_pag'),
        ('IPIM', 'E', 'electricity', 'electric energy', 'idx_pag'))
SIPM_NAME = {'IPP': ('ipp', 'Producer price index (INDEC IPP, basic prices, domestic products)'), 'IPIM': ('ipim', 'Wholesale price index (INDEC IPIM, domestic and imported products)')}
MES = {'ene': 1, 'feb': 2, 'mar': 3, 'abr': 4, 'may': 5, 'jun': 6, 'jul': 7, 'ago': 8, 'sep': 9, 'set': 9, 'oct': 10, 'nov': 11, 'dic': 12}
def sipm():
    import xlrd
    wb = xlrd.open_workbook(file_contents=fetch(SIPM_URL, 180))
    n = 0
    for sheet, code, key, en, grp in SIPM:
        sh = wb.sheet_by_name(sheet)
        hy = next(r for r in range(sh.nrows) if str(sh.cell_value(r, 0)).strip() == 'C\u00f3digo')   # fila de anos; la siguiente, meses
        per, y = {}, None
        for c in range(2, sh.ncols):
            yv = sh.cell_value(hy, c)
            my = re.match(r'^\s*((?:19|20)\d\d)(?:\.0)?\s*$', str(yv))   # el ano viene como numero o como texto ('2017')
            if my: y = int(my.group(1))
            m = MES.get(re.sub(r'[^a-z]', '', str(sh.cell_value(hy + 1, c)).lower())[:3])
            if y and m: per[c] = '%d-%02d' % (y, m)
        def cod(v): return (str(int(v)) if isinstance(v, float) and v == int(v) else str(v)).strip()
        row = next((r for r in range(hy + 2, sh.nrows) if cod(sh.cell_value(r, 0)) == code), None)
        if row is None: log('SIPM sin fila', sheet, code); continue
        desc = str(sh.cell_value(row, 1)).strip()
        pts = [(p, round(sh.cell_value(row, c), 3)) for c, p in per.items() if isinstance(sh.cell_value(row, c), float)]
        pid, pname = SIPM_NAME[sheet]
        mk('ar-indec-%s-%s' % (pid, key), grp, '%s: %s (Dec 2015 = 100)' % (pname, en), 'index (Dec 2015=100)', 'monthly', pts, 'INDEC SIPM',
           'INDEC, Sistema de Indices de Precios Mayoristas, %s, codigo %s "%s". Indice de grupo (el INDEC no publica la cesta por producto); el ultimo mes es provisional segun el INDEC.' % (sheet, code, desc)); n += 1
    log('SIPM INDEC', n)
# ---------------- Secretaria de Energia: gasoil al canal agro (Res. 1104/04) ----------------
def fuel():
    pkg = package('precios-mayoristas-resolucion-1104-04')
    head, rows = table(csv_url(pkg, lambda nm, u: 'desde-diciembre-2024' in u))
    ip, ic, iv, ipr, ipc, iper = col(head, r'^producto$'), col(head, r'^canal'), col(head, r'^volumen$'), col(head, r'^precio_sin_i'), col(head, r'^precio_con_i'), col(head, r'^periodo$')
    for pcol, key, what in ((ipr, 'excl-taxes', 'excluding taxes'), (ipc, 'incl-taxes', 'including taxes')):
        acc = defaultdict(list)
        for r in rows:
            if len(r) <= max(ip, ic, iv, pcol, iper) or r[ip].strip() != 'Gas Oil Grado 2' or r[ic].strip().lower() != 'agro': continue
            v, w = num(r[pcol]), num(r[iv])
            if v and w and v > 0 and w > 0: acc[r[iper].strip().replace('/', '-')[:7]].append((v, w))
        pts = []
        for per, xs in acc.items():
            xs.sort(); tot = sum(w for _, w in xs); c = 0
            for v, w in xs:
                c += w
                if c >= tot / 2: pts.append((per, round(v, 2))); break
        mk('ar-energia-diesel-agro-%s' % key, 'inputs', 'Diesel (gas oil grade 2): wholesale price to the agricultural channel, %s, Argentina (Secretaria de Energia, Res. 1104/04)' % what, 'ARS/l', 'monthly', pts,
           'Secretaria de Energia precios mayoristas', 'Mediana ponderada por volumen de los precios declarados por los distribuidores y comercializadores mayoristas (Res. 1104/04) para el canal "Agro"; sin estimaciones ni relleno.')
    log('gasoil agro ok')

# ---------------- Direccion Nacional de Lecheria (SAGyP): elaboracion, existencias y exportaciones por producto ----------------
# Ficheros XLSX de magyp.gob.ar/sitio/areas/ss_lecheria/estadisticas. El pie de esas paginas remite a los Terminos y condiciones de
# argentina.gob.ar, que licencian los contenidos con CC BY 4.0 "excepto cuando se declare lo contrario" (leido el 10 oct 2026); el
# pipeline comprueba en cada ejecucion que el enlace sigue ahi y, si no, no publica nada de esta fuente.
LECH = 'https://www.magyp.gob.ar/sitio/areas/ss_lecheria/estadisticas/'
def _xlsx(url):
    import openpyxl
    return list(openpyxl.load_workbook(io.BytesIO(fetch(url, 120)), read_only=True, data_only=True).worksheets[0].iter_rows(values_only=True))
def _lech_rows(rows):
    """Tablas PI006/E016: cabecera con fechas (datetime) y filas con la etiqueta en la columna B. Solo el primer bloque (detalle por producto)."""
    hdr = next(i for i, r in enumerate(rows) if sum(isinstance(x, datetime.datetime) for x in r) > 12)
    cols = {j: x.strftime('%Y-%m') for j, x in enumerate(rows[hdr]) if isinstance(x, datetime.datetime)}
    out = {}
    for r in rows[hdr + 1:]:
        if any(isinstance(x, datetime.datetime) for x in r): break   # segundo bloque (totales)
        lab = str(r[1] or '').strip() if len(r) > 1 else ''
        if lab: out[lab] = [(p, round(r[j], 3)) for j, p in cols.items() if j < len(r) and isinstance(r[j], (int, float))]
    tot = {}   # segundo bloque: totales por grupo (LECHE FLUIDA, QUESOS...)
    h2 = next((i for i in range(hdr + 1, len(rows)) if sum(isinstance(x, datetime.datetime) for x in rows[i]) > 12), None)
    if h2 is not None:
        cols2 = {j: x.strftime('%Y-%m') for j, x in enumerate(rows[h2]) if isinstance(x, datetime.datetime)}
        if set(cols2) == set(cols) and len(set(cols2.values())) < len(cols2): log('Lecheria: fecha repetida en la cabecera de totales; se usa la del detalle (mismas columnas)'); cols2 = cols
        if len(set(cols2.values())) < len(cols2): log('Lecheria: cabecera de totales con fechas repetidas; no se publican los totales'); cols2 = {}
        for r in rows[h2 + 1:]:
            lab = str(r[1] or '').strip() if len(r) > 1 else ''
            if lab: tot[lab] = [(p, round(r[j], 3)) for j, p in cols2.items() if j < len(r) and isinstance(r[j], (int, float))]
    return out, tot
LECH_PROD = (('Manteca', 'butter', 'Butter'), ('Leche en polvo entera y semidescremada', 'wmp', 'Whole and semi-skimmed milk powder'), ('Leche en polvo descremada', 'smp', 'Skimmed milk powder'),
             ('Quesos de baja humedad (pasta dura)', 'cheese-hard', 'Cheese, hard (low moisture)'), ('Quesos de mediana humedad (pasta semidura)', 'cheese-semihard', 'Cheese, semi-hard (medium moisture)'),
             ('Quesos de alta humedad (pasta blanda)', 'cheese-soft', 'Cheese, soft (high moisture)'))
LECH_TOT = (('QUESOS (toneladas)', 'cheese', 'Cheese (all types)', 't'), ('LECHE FLUIDA (miles de litros)', 'fluid-milk', 'Fluid milk products (refrigerated and shelf-stable)', 'thousand l'))
LECH_EXP = (('Manteca', 'butter', 'Butter'), ('Queso de pasta dura', 'cheese-hard', 'Cheese, hard'), ('Queso de pasta semidura', 'cheese-semihard', 'Cheese, semi-hard'),
            ('Queso de pasta blanda', 'cheese-soft', 'Cheese, soft'), ('Mozzarella', 'mozzarella', 'Mozzarella cheese'), ('Leche en polvo entera', 'wmp', 'Whole milk powder'), ('Leche en polvo descremada', 'smp', 'Skimmed milk powder'))
def lecheria():
    page = fetch(LECH + '_02_industrial/index.php', 60).decode('utf-8', 'replace')
    if 'argentina.gob.ar/terminos-y-condiciones' not in page: raise RuntimeError('la pagina de Lecheria ya no remite a los Terminos de argentina.gob.ar (licencia CC BY 4.0): no se publica')
    nt = 'Direccion Nacional de Lecheria (SAGyP), relevamiento de industrias lacteas (Res. 7/2014 y 230/2016 SAGyP); los ultimos meses pueden ser provisionales.'
    sg = 'SAGyP Lecheria'
    for f, what, wid in (('_02_industrial/_archivos/PI006.xlsx', 'production by dairy plants', 'production'), ('existencias/_archivos/E016.xlsx', 'stocks at dairy plants (end of month)', 'stocks')):
        det, tot = _lech_rows(_xlsx(LECH + f))
        grp = 'stocks' if wid == 'stocks' else 'production'
        for lab, key, en in LECH_PROD:
            if lab not in det: log('Lecheria sin fila', f, lab); continue
            mk('ar-lecheria-%s-%s' % (key, wid), grp, '%s: %s, Argentina (SAGyP Lecheria)' % (en, what), 't', 'monthly', det[lab], sg, nt)
        for lab, key, en, u in LECH_TOT:
            if lab not in tot: log('Lecheria sin total', f, lab); continue
            mk('ar-lecheria-%s-%s' % (key, wid), grp, '%s: %s, Argentina (SAGyP Lecheria)' % (en, what), u, 'monthly', tot[lab], sg, nt)
    rows = _xlsx(LECH + '_05_externo/_archivos/ME003.xlsx')
    blocks = []   # (fila de anos, fila de meses, unidad)
    for i, r in enumerate(rows):
        if len(r) > 2 and str(r[1] or '').strip() == 'Producto' and str(r[2] or '').strip().upper() == 'ENERO':
            blocks.append((i - 1, i, str(rows[i + 1][1] or '').strip().upper()))
    MESU = {'ENERO': 1, 'FEBRERO': 2, 'MARZO': 3, 'ABRIL': 4, 'MAYO': 5, 'JUNIO': 6, 'JULIO': 7, 'AGOSTO': 8, 'SEPTIEMBRE': 9, 'SETIEMBRE': 9, 'OCTUBRE': 10, 'NOVIEMBRE': 11, 'DICIEMBRE': 12}
    for yr, mr, unit in blocks:
        per, y = {}, None
        for j in range(2, len(rows[mr])):
            yv = rows[yr][j] if j < len(rows[yr]) else None
            my = re.match(r'^\s*((?:19|20)\d\d)(?:\.0)?\s*$', str(yv)) if yv is not None else None
            if my: y = int(my.group(1))
            m = MESU.get(str(rows[mr][j] or '').strip().upper())
            if y and m: per[j] = '%d-%02d' % (y, m)
        u, uk = ('t', 'tonnes') if unit.startswith('TONELADAS') else ('thousand USD', 'value') if 'US' in unit else (None, None)
        if not u: log('ME003 bloque sin unidad', unit); continue
        lab2row = {}
        for r in rows[mr + 2:]:
            lab = str(r[1] or '').strip() if len(r) > 1 else ''
            if lab == 'TOTAL': break
            if lab: lab2row[lab] = r
        for lab, key, en in LECH_EXP:
            r = lab2row.get(lab)
            if r is None: log('ME003 sin fila', lab); continue
            mk('ar-lecheria-%s-exports-%s' % (key, uk), 'trade', '%s: exports, Argentina (%s; INDEC via SAGyP Lecheria)' % (en, 'quantity' if u == 't' else 'value'), u, 'monthly',
               [(p, round(r[j], 3)) for j, p in per.items() if j < len(r) and isinstance(r[j], (int, float))], sg, 'Exportaciones por producto (fuente INDEC), elaboradas por la Direccion Nacional de Lecheria (SAGyP). Las celdas vacias del fichero no se rellenan.')
    log('lecheria ok')

def main():
    for fn in (crops, fob, livestock, trade, minor_crops, slaughter, campaigns, ipc_prices, sipm, fuel, lecheria):
        try: fn()
        except Exception as e: log('ERROR', fn.__name__, repr(e)[:200])
    log('series', len(OUT))
    if len(OUT) < 40:
        log('demasiado pocas series (%d); no se escribe nada' % len(OUT)); open('data/argentina-log.txt', 'w').write('\n'.join(LOG) + '\n'); sys.exit(1)
    src = {'name': 'Argentina, datos abiertos (Secretaria de Agricultura, Ganaderia y Pesca; Subsecretaria de Programacion Macroeconomica; INDEC)', 'url': 'https://datos.gob.ar/', 'license': 'Creative Commons Attribution 4.0 (CC BY 4.0)'}
    doc = {'schemaVersion': 1, 'generatedAt': datetime.datetime.now(datetime.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ'),
           'countries': {'AR': {'name': 'Argentina', 'source': src, 'series': sorted(OUT.values(), key=lambda s: s['id'])}}, 'log': LOG[-30:]}
    json.dump(doc, open('data/argentina-stats.json', 'w'), ensure_ascii=False, separators=(',', ':'))
    open('data/argentina-log.txt', 'w').write('\n'.join(LOG) + '\n')
main()
