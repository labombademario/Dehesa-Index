#!/usr/bin/env python3
"""Denominaciones de origen de todo el registro (vinos, quesos, otros alimentos y bebidas espirituosas) por pais (registro eAmbrosia de la
Comision Europea) -> data/gi/<CC>.json, data/gi/index.json y data/gi/search.json
Fuente: API publica https://webgate.ec.europa.eu/eambrosia-api/api/v2/geographical-indications (paginada, sin clave). La v1 devuelve error 500
desde diciembre de 2026 y ya no se usa.
Licencia: aviso legal de los sitios de la Comision Europea, contenido de la UE bajo CC BY 4.0 salvo indicacion en contra (se cita «© Unión Europea, eAmbrosia»).
Se publican solo las indicaciones REGISTRADAS y vigentes (registration.status=REGISTERED, removedFlag=false):
  wine   = productType Wine
  cheese = productType Food con codigo de la Nomenclatura Combinada que empieza por 0406 (quesos y requesón)
  food   = el resto de productType Food, con categoria k derivada de la Nomenclatura Combinada (carne, productos cárnicos, pescado, lácteos,
           miel, frutas y hortalizas, cereales, aceites, panadería y dulces, bebidas, especias y café, otros). La categoria es de Dehesa Index; la API v2 no la trae
  spirit = productType Spirit drink
Campos: nombre(s) protegido(s), DOP/IGP, fecha y año de REGISTRO (registration.registrationDate), expediente, enlace al texto legal, documento
unico o pliego (adjunto publico de la API), numero de modificaciones aprobadas y fecha de la ultima, y slug de la pagina. NO se publican los contactos
de los consejos reguladores (emails, telefonos, direcciones) aunque la API los traiga. La API no da la region: solo el pais.
Año de proteccion: hasta el 21-dic-2026 se usaba euProtectionDate de la v1, que en 222 de 1.924 fichas era la fecha de solicitud o de publicacion
y no la de registro; ahora es siempre la fecha de registro.
Codigos de pais: los de Dehesa Index (GR -> EL, GB -> UK); los codigos que no son de dos letras (UK(NI)) no se publican.
Region (solo Francia): el INAO publica en data.gouv.fr (Licence Ouverte 2.0) las comunas de cada aire geographique de AOC/AOP y de IGP/IG.
  Comuna (codigo INSEE) -> departamento -> region (scripts/ref/fr-dep-region.json). Una denominacion lleva todas las regiones donde tiene comunas.
  Cruce por nombre normalizado: igual; o area «<nombre> ou ...»; o, si no, la union de sus subdenominaciones «<nombre> <algo>» (p. ej. Alsace).
  Lo que no cruza se queda sin region (nunca se asigna a mano). Ultramar no esta en el mapa.
Region (Italia): listados abiertos de Umbria, Puglia, Trento, Bolzano, Lombardia y Toscana (IT_SRC); cobertura parcial, el resto sin region.
Uso: python3 scripts/update-eambrosia.py [--from fichero.json] [--fr-ao fichero.csv] [--fr-ig fichero.csv] [--no-it]"""
import csv, datetime, gzip, io, json, re, sys, time, unicodedata, urllib.request
from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]
API = 'https://webgate.ec.europa.eu/eambrosia-api/api/v2/geographical-indications'
ATT = 'https://webgate.ec.europa.eu/eambrosia-api/api/v1/attachments/'
WEB = 'https://ec.europa.eu/agriculture/eambrosia/geographical-indications-register/'
CC = {'GR': 'EL', 'GB': 'UK'}
KINDS = ('wine', 'cheese', 'food', 'spirit')
LOG = []
IT_FAILED = []
def log(*a):
    s = ' '.join(str(x) for x in a); LOG.append(s); print(s, flush=True)
def get_json(url, tries=4):
    last = None
    for i in range(tries):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'DehesaIndex/1.0 (+https://dehesaindex.com)', 'Accept': 'application/json'}), timeout=300) as r:
                return json.load(r)
        except Exception as e:
            last = e; time.sleep(6 * (i + 1))
    raise RuntimeError('eAmbrosia %s: %r' % (url, last))
def load(args):
    """Lista completa (v2, paginada). --from acepta un fichero con la lista, o con la respuesta de una pagina ({content: [...]})."""
    if '--from' in args:
        p = args[args.index('--from') + 1]
        d = json.load(gzip.open(p) if p.endswith('.gz') else open(p, encoding='utf-8'))
        return d['content'] if isinstance(d, dict) else d
    # Paginas de 2000 (el maximo que sirve la API). Con paginas de 1000 la API repite una ficha en dos paginas y se
    # salta otra (21-dic-2026: Dominio de Valdepusa dos veces, falta Valtiendas). Se quitan las repeticiones
    # identicas y, si al final no estan todas las fichas que declara la fuente (totalElements), se falla cerrado.
    rows, seen, page, total = [], {}, 0, None
    while True:
        j = get_json(API + '?page=%d&size=2000&sort=giIdentifier' % page)
        if total is None: total = j.get('totalElements')
        for x in (j.get('content') or []):
            k = x.get('giIdentifier')
            if k in seen:
                if json.dumps(x, sort_keys=True) != seen[k]: raise RuntimeError('eAmbrosia: ficha %s repetida con contenido distinto' % k)
                continue
            seen[k] = json.dumps(x, sort_keys=True); rows.append(x)
        if j.get('last') or not j.get('content') or page > 20: break
        page += 1
    if isinstance(total, int) and len(rows) != total:
        raise RuntimeError('eAmbrosia: %d fichas distintas y la fuente declara %d (paginacion inestable)' % (len(rows), total))
    return rows
def cn(x): return {str(c.get('cnText') or '') for c in (x.get('cnClassification') or [])}
def legal_uri(x):
    li = x.get('legalInstrument') or {}
    if li.get('uri'): return li['uri']
    for p in ((x.get('registration') or {}).get('officialPublication') or []):
        if p.get('uri'): return p['uri']
    return None
def dmy(s):
    """dd-mm-aaaa -> aaaa-mm-dd (o None)"""
    m = re.match(r'^(\d{2})-(\d{2})-(\d{4})$', str(s or ''))
    return '%s-%s-%s' % (m.group(3), m.group(2), m.group(1)) if m else None
def cat1(c):
    d = re.sub(r'\D', '', str(c)); h, ch = d[:4], d[:2]
    if h == '0406': return 'cheese'
    if h == '0409': return 'honey'
    if h == '0210': return 'meatprod'
    if ch == '02': return 'meat'
    if ch == '16': return 'fish' if h in ('1604', '1605') else 'meatprod'
    if ch == '03': return 'fish'
    if ch == '04': return 'animal' if h in ('0407', '0408', '0410') else 'dairy'
    if ch in ('07', '08', '20'): return 'fruitveg'
    if ch in ('10', '11'): return 'cereal'
    if ch == '15': return 'oil'
    if ch in ('17', '18', '19'): return 'bakery'
    if ch == '22': return 'beverage'
    if ch in ('09', '21'): return 'spice'
    return 'other'
FOOD_PRI = ['cheese', 'honey', 'meatprod', 'meat', 'fish', 'dairy', 'animal', 'fruitveg', 'cereal', 'oil', 'bakery', 'beverage', 'spice', 'other']
def food_cat(x):
    """Categoria de un alimento por votacion de sus codigos de la Nomenclatura Combinada (empate: orden de FOOD_PRI)."""
    v = {}
    for c in (x.get('cnClassification') or []):
        k = cat1(c.get('cnText') or '')
        v[k] = v.get(k, 0) + 1
    if not v: return 'other'
    top = max(v.values())
    return [k for k in FOOD_PRI if v.get(k) == top][0]
def doc_id(x):
    """Id del adjunto publico del pliego o documento unico (primero PDF; si no, el primero)."""
    docs = ((x.get('registration') or {}).get('document') or [])
    pick = [d for d in docs if str(d.get('text') or '').lower().endswith('.pdf')] or docs
    m = re.search(r'/attachments/(\d+)$', str((pick[0] if pick else {}).get('uri') or ''))
    return int(m.group(1)) if m else None
def last_amend(x):
    """(n de modificaciones aprobadas, fecha ISO de la ultima)"""
    ok = [a for a in (x.get('amendment') or []) if str(a.get('status') or '').upper() == 'APPROVED']
    ds = sorted(d for d in (dmy(a.get('approvalDate') or a.get('publicationDate')) for a in ok) if d)
    return len(ok), (ds[-1] if ds else None)
def slugify(s):
    s = unicodedata.normalize('NFD', str(s).lower()); s = ''.join(c for c in s if not unicodedata.combining(c))
    s = s.replace('ß', 'ss').replace('ø', 'o').replace('æ', 'ae').replace('œ', 'oe').replace('ł', 'l').replace('đ', 'd').replace('ı', 'i')
    return re.sub(r'[^a-z0-9]+', '-', s).strip('-')
def assign_slugs(entries):
    """slug estable por pais: nombre protegido sin acentos; si no tiene letras latinas, su transcripcion; si no, el expediente.
    Si dos denominaciones del pais dan el mismo slug, las dos añaden el expediente."""
    base = []
    for e in entries:
        s = ''
        for n in list(e['n']) + list(e.get('tr') or []):
            s = slugify(n)
            if len(s) >= 2: break
        base.append(s if len(s) >= 2 else slugify(e.get('f') or e['id']))
    cnt = {}
    for s in base: cnt[s] = cnt.get(s, 0) + 1
    for e, s in zip(entries, base):
        e['s'] = s if cnt[s] == 1 else '%s-%s' % (s, slugify(e.get('f') or e['id']))

DG = 'https://www.data.gouv.fr/api/1/datasets/%s/'
def norm(t):
    t = unicodedata.normalize('NFD', str(t).lower()); t = ''.join(c for c in t if not unicodedata.combining(c))
    return re.sub(r'[^a-z0-9]+', ' ', t).strip()
def fetch(u, t=300):
    with urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'DehesaIndex/1.0 (+https://dehesaindex.com)'}), timeout=t) as r: return r.read()
def text(b):
    for enc in ('utf-8-sig', 'cp1252'):
        try: return b.decode(enc)
        except UnicodeDecodeError: pass
    return b.decode('latin-1')
def inao_csv(slug, local):
    if local: return text(open(local, 'rb').read())
    d = json.loads(fetch(DG % slug))
    res = [r for r in d.get('resources', []) if (r.get('format') or '').lower() == 'csv']
    if not res: raise RuntimeError('INAO %s: sin CSV' % slug)
    return text(fetch(res[0]['url']))
def fr_regions(args):
    dep = json.loads((ROOT / 'scripts' / 'ref' / 'fr-dep-region.json').read_text(encoding='utf-8'))['dep']
    aires = {}
    ao = inao_csv('aires-geographiques-des-aoc-aop', args[args.index('--fr-ao') + 1] if '--fr-ao' in args else None)
    for r in csv.DictReader(io.StringIO(ao), delimiter=';'):
        reg = dep.get(str(r.get('CI', ''))[:2])
        if reg: aires.setdefault(norm(r.get('Aire géographique', '')), set()).add(reg)
    n_ao = len(aires)
    try:
        ig = inao_csv('aire-geographique-des-igp', args[args.index('--fr-ig') + 1] if '--fr-ig' in args else None) if ('--fr-ig' in args or '--from' not in args) else ''
        for r in csv.DictReader(io.StringIO(ig), delimiter=';'):
            if str(r.get('Actual', '1')).strip() not in ('1', ''): continue
            reg = dep.get(str(r.get('CI', ''))[:2])
            if reg: aires.setdefault(norm(r.get('Aire géographique', '')), set()).add(reg)
    except Exception as e: log('INAO IGP no disponible:', repr(e)[:160])
    log('INAO areas', n_ao, 'AOC/AOP,', len(aires) - n_ao, 'IGP/IG')
    keys = sorted(aires)
    def find(names):
        out = set()
        for n in names:
            k = norm(n)
            if k in aires: out |= aires[k]; continue
            alt = [a for a in keys if a.startswith(k + ' ou ') or a.startswith(k + ' et ')]
            if alt:
                for a in alt: out |= aires[a]
                continue
            sub = [a for a in keys if a.startswith(k + ' ')]
            for a in sub: out |= aires[a]
        return sorted(out)
    return find

# Italia: no hay listado nacional abierto con region. Se usan los listados abiertos de las regiones que los publican; una denominacion
# que aparece en el listado de una region tiene zona de produccion en esa region. Las regiones sin listado quedan sin asignar.
IT_SRC = [
    ('UMB', 'csv;', 'https://dati.regione.umbria.it/dataset/aed77732-8c61-4c0c-9cde-0eecd465e211/resource/609b6986-4cf1-4833-bec2-31eefbb2bb44/download/vinidocgdocigtumbriatabellaumbria.csv', 'Vini DOCG/DOC/IGT', 'Regione Umbria (CC BY 4.0)'),
    ('UMB', 'csv;', 'https://dati.regione.umbria.it/dataset/772bd8e6-a1a2-4474-9214-4d3b49ba40eb/resource/636438e0-d59e-4374-ac4e-5f25381cebed/download/dopigpumbria.csv', 'Denominazione', 'Regione Umbria (CC BY 4.0)'),
    ('PUG', 'csv;', 'https://dati.puglia.it/ckan/dataset/44eef2dc-55f5-4b4d-92f0-bec6c59c4570/resource/90db6c2f-427e-4007-ae36-a6e916860c49/download/dataset-_2025_prodotti-vitivinicoli.csv', 'DENOMINAZIONE', 'Regione Puglia (CC BY 4.0)'),
    ('TAA', 'csv,', 'https://dati.trentino.it/dataset/22eea137-9fc3-4222-a716-bac22cc2039a/resource/fe507a10-4c49-4b18-8bf6-6705198cfd42/download/prodottiprotetti.csv', 'Nome', 'Provincia autonoma di Trento (CC0)'),
    ('TAA', 'wfs', 'https://geoservices6.civis.bz.it/geoserver/p_bz-Agriculture/ows?service=WFS&version=2.0.0&request=GetFeature&typeNames=p_bz-Agriculture:DOCAndIGTZones&outputFormat=application/json', 'NAME_IT,NAME_DE', 'Provincia autonoma di Bolzano (CC0)'),
    # Lombardia: Socrata retiro la descarga rows.csv (410, feature_deprecated); la API de recursos devuelve el mismo dataset (CC0).
    ('LOM', 'soda', 'https://www.dati.lombardia.it/resource/gp6s-ezv4.json?$limit=50000', 'denominazione', 'Regione Lombardia (CC0)'),
    ('TOS', 'dbfzip', 'https://www502.regione.toscana.it/geoscopio/download/tematici/zone_prod_vini/zone_prod_vini.zip', 'NOM_ZON,NOM_SZO', 'Regione Toscana (CC BY 4.0)'),
]
IT_PRE = re.compile(r'^(docg|doc|igt|igp|dop|stg)\s+')
def it_variants(name):
    n = IT_PRE.sub('', IT_PRE.sub('', norm(name))); out = {n}
    for sep in (' e ', ' o ', ' oder ', ' ed '):
        if sep in n:
            for q in n.split(sep):
                q = IT_PRE.sub('', q.strip())
                if len(q) > 3: out.add(q)
    return out
def dbf_rows(b, enc='utf-8'):
    import struct
    n, hl, rl = struct.unpack('<xxxxIHH', b[:12]); fields = []; i = 32
    while b[i] != 0x0D:
        fields.append((b[i:i + 11].split(b'\0')[0].decode('ascii'), b[i + 16])); i += 32
    out = []
    for r in range(n):
        o = hl + r * rl + 1; row = {}
        for nm, ln in fields: row[nm] = b[o:o + ln].decode(enc, 'replace').strip(); o += ln
        out.append(row)
    return out
def it_regions():
    import zipfile
    idx = {}; used = []
    for reg, kind, url, cols, label in IT_SRC:
        try:
            b = fetch(url); names = []
            if kind.startswith('csv'):
                for r in csv.DictReader(io.StringIO(text(b)), delimiter=kind[3]):
                    v = (r.get(cols) or '').strip()
                    if v: names.append(v)
            elif kind == 'soda':
                for r in json.loads(b):
                    v = str(r.get(cols) or '').strip()
                    if v: names.append(v)
            elif kind == 'wfs':
                for f in json.loads(b).get('features', []):
                    for c in cols.split(','): names.append(str(f['properties'].get(c) or ''))
            elif kind == 'dbfzip':
                z = zipfile.ZipFile(io.BytesIO(b))
                for nm in z.namelist():
                    if nm.lower().endswith('.dbf') and ('nom_zon' in nm.lower() or nm.lower().startswith('sz_')):
                        for r in dbf_rows(z.read(nm)):
                            for c in cols.split(','):
                                if r.get(c): names.append(r[c])
            for n in names:
                for v in it_variants(n): idx.setdefault(v, set()).add(reg)
            used.append(label); log('Italia', reg, len(names), 'nombres de', label)
        except Exception as e: IT_FAILED.append(label); log('Italia: fuente no disponible', label, repr(e)[:160])
    return idx, sorted(set(used))
def previous_regions():
    """Regiones ya publicadas por id: si una fuente de region no responde hoy, no se pierde lo que ya habia."""
    out = {}
    for f in (ROOT / 'data' / 'gi').glob('??.json'):
        try: d = json.loads(f.read_text(encoding='utf-8'))
        except Exception: continue
        for k in KINDS:
            for e in d.get(k) or []:
                if e.get('r'): out[(f.stem, e['id'])] = e['r']
    return out
def es_table():
    return json.loads((Path(__file__).resolve().parent / 'es-gi-ccaa.json').read_text(encoding='utf-8'))


def es_regions(doc):
    def key(f):
        m = re.match(r'(P[DG]O?I?-ES(?:\+FR)?)-([AN]?)0*(\d+)', str(f or ''))
        return m and m.group(1) + '-' + m.group(2) + m.group(3)
    tab = es_table()['items']
    n = 0
    for k in KINDS:
        for e in doc.get(k) or []:
            r = tab.get(key(e.get('f')))
            if r: e['r'] = r; n += 1
    return n
def group_of(x):
    """Grupo reconocido (consejo regulador o consorcio) que publica eAmbrosia: solo nombre, direccion y web de la organizacion (sin correos ni telefonos)."""
    rp = x.get('recognisedProducer')
    if isinstance(rp, list): rp = rp[0] if rp else None
    if not isinstance(rp, dict): return None
    name = re.sub(r'\s+', ' ', str(rp.get('name') or '')).strip()
    if not name: return None
    g = {'n': name}
    addr = re.sub(r'\s*\n\s*', ', ', str(rp.get('address') or '')).strip(' ,')
    if addr: g['a'] = re.sub(r'\s+', ' ', addr)
    u = rp.get('url'); u = u[0] if isinstance(u, list) and u else u
    u = re.sub(r'^https?://', '', str(u or '').strip()).rstrip('/')
    if re.match(r'^[A-Za-z0-9][A-Za-z0-9.-]*\.[A-Za-z]{2,}(/[^\s"<>]*)?$', u): g['u'] = u
    return g
def main():
    rows = load(sys.argv[1:])
    if not isinstance(rows, list) or len(rows) < 2000: log('respuesta inesperada', type(rows).__name__, len(rows) if hasattr(rows, '__len__') else ''); return 1
    prev_r = previous_regions()
    out = {}
    for x in rows:
        r = x.get('registration') or {}
        if str(r.get('status') or '').upper() != 'REGISTERED' or x.get('removedFlag'): continue
        pt = str(x.get('productType') or '').lower()
        if pt == 'wine': kind = 'wine'
        elif pt == 'spirit drink': kind = 'spirit'
        elif pt == 'food': kind = 'cheese' if any(c.startswith('0406') for c in cn(x)) else 'food'
        else: continue
        names = [n for n in (x.get('protectedNames') or []) if n]
        if not names: continue
        rd = dmy(r.get('registrationDate')); am, lm = last_amend(x)
        e = {'n': names, 't': x.get('giType'), 'y': int(rd[:4]) if rd else None, 'f': r.get('fileNumber'), 'id': x.get('giIdentifier'), 'u': legal_uri(x)}
        if rd: e['d'] = rd
        if x.get('transcriptions'): e['tr'] = [t for t in x['transcriptions'] if t]
        if kind == 'food': e['k'] = food_cat(x)
        dc = doc_id(x)
        if dc: e['dc'] = dc
        if am: e['am'] = am
        grp = group_of(x)
        if grp: e['g'] = grp
        if lm: e['m'] = lm
        for c in (x.get('countries') or []):
            c = CC.get(str(c).upper(), str(c).upper())
            if not re.match(r'^[A-Z]{2}$', c): continue
            out.setdefault(c, {k: [] for k in KINDS})[kind].append(dict(e))
    # solo los paises que el sitio ya tiene (ficheros existentes o paises de data/app/v1/countries.json): no se crean datos de paises nuevos
    keep = {f.stem for f in (ROOT / 'data' / 'gi').glob('??.json')}
    try: keep |= {c['code'] for c in json.loads((ROOT / 'data' / 'app' / 'v1' / 'countries.json').read_text(encoding='utf-8'))['countries']}
    except Exception as e: log('countries.json no disponible:', repr(e)[:120])
    dropped = sorted(c for c in out if c not in keep)
    for c in dropped: del out[c]
    if dropped: log('paises del registro sin ficha en el sitio (no se publican):', ', '.join(dropped))
    n_all = sum(len(v[k]) for v in out.values() for k in KINDS)
    if n_all < 3000: log('demasiado pocas entradas (%d); no se escribe' % n_all); return 1
    nokind = {k: sum(len(v[k]) for v in out.values()) for k in KINDS}
    log('entradas por tipo', nokind)
    if 'FR' in out:
        try:
            find = fr_regions(sys.argv[1:]); hit = miss = 0; nomatch = []
            for k in KINDS:
                for e in out['FR'][k]:
                    r = find(e['n'] + (e.get('tr') or []))
                    if r: e['r'] = r; hit += 1
                    else: miss += 1; nomatch.append(e['n'][0])
            log('Francia: region asignada a', hit, 'denominaciones; sin region', miss, '(%s)' % ', '.join(nomatch[:40]))
        except Exception as e:
            log('Francia sin regiones nuevas (INAO no disponible), se conservan las anteriores:', repr(e)[:200])
            for k in KINDS:
                for g in out['FR'][k]:
                    if ('FR', g['id']) in prev_r: g['r'] = prev_r[('FR', g['id'])]
    # Espana: comunidad autonoma segun los listados del MAPA (scripts/es-gi-ccaa.json), cruzados por numero de expediente; lo que no esta alli no se asigna
    if 'ES' in out: log('Espana: comunidad asignada a', es_regions(out['ES']), 'denominaciones')
    # Dinamarca: la zona de cada vino sale del pliego de condiciones (Fodevarestyrelsen) y se asigna a unidades NUTS 3; los quesos no tienen zona
    DK_NUTS3 = {'Bornholm': ['DK014'], 'Dons': ['DK032'], 'Fyn': ['DK031'], 'Jylland': ['DK032', 'DK041', 'DK042', 'DK050'], 'Sjælland': ['DK011', 'DK012', 'DK013', 'DK021', 'DK022']}
    for e in (out.get('DK') or {}).get('wine', []):
        if e['n'][0] in DK_NUTS3: e['r'] = DK_NUTS3[e['n'][0]]
    it_used = []
    if 'IT' in out and '--no-it' not in sys.argv:
        idx, it_used = it_regions(); hit = 0
        for k in ('wine', 'cheese'):
            for e in out['IT'][k]:
                rs = set()
                for n in e['n'] + (e.get('tr') or []):
                    for v in it_variants(n): rs |= idx.get(v, set())
                if rs: e['r'] = sorted(rs); hit += 1
                elif IT_FAILED and ('IT', e['id']) in prev_r: e['r'] = prev_r[('IT', e['id'])]; hit += 1
        log('Italia: region asignada a', hit, 'de', len(out['IT']['wine']) + len(out['IT']['cheese']), 'denominaciones' + (' (con fuentes caidas: %s)' % ', '.join(IT_FAILED) if IT_FAILED else ''))
    # solicitudes en tramite (APPLIED/PUBLISHED) de los paises del sitio: se muestran como novedades, nunca como denominaciones protegidas
    pend = []
    for x in rows:
        r = x.get('registration') or {}; st = str(r.get('status') or '').upper()
        if st not in ('APPLIED', 'PUBLISHED') or x.get('removedFlag'): continue
        pt = str(x.get('productType') or '').lower()
        kind = 'wine' if pt == 'wine' else 'spirit' if pt == 'spirit drink' else ('cheese' if any(c.startswith('0406') for c in cn(x)) else 'food') if pt == 'food' else None
        names = [n for n in (x.get('protectedNames') or []) if n]
        if not kind or not names: continue
        for c in (x.get('countries') or []):
            c = CC.get(str(c).upper(), str(c).upper())
            if c not in keep: continue
            it = {'c': c, 'k': kind, 'n': names, 't': x.get('giType'), 'st': st, 'f': r.get('fileNumber'), 'id': x.get('giIdentifier')}
            a = dmy(r.get('applicationDate')); pdt = dmy(r.get('publicationDate'))
            if a: it['a'] = a
            if pdt: it['p'] = pdt
            pend.append(it)
    pend.sort(key=lambda e: (e.get('p') or e.get('a') or '', e['id'] or ''), reverse=True)
    now = datetime.datetime.now(datetime.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')
    src = {'name': 'Comisión Europea, eAmbrosia (registro de indicaciones geográficas de la UE)', 'url': WEB, 'api': API, 'license': 'CC BY 4.0 (aviso legal de los sitios de la Comisión Europea); © Unión Europea'}
    d = ROOT / 'data' / 'gi'; d.mkdir(parents=True, exist_ok=True)
    idx = {}
    for c, v in sorted(out.items()):
        for k in KINDS: v[k].sort(key=lambda e: e['n'][0].lower())
        assign_slugs([e for k in KINDS for e in v[k]])
        doc = {'schemaVersion': 2, 'generatedAt': now, 'country': c, 'source': src}
        for k in KINDS: doc[k] = v[k]
        if c == 'IT' and it_used: doc['regionSource'] = {'name': 'Listados abiertos de las regiones: ' + ', '.join(it_used), 'url': 'https://www.dati.gov.it/', 'license': 'CC BY 4.0 / CC0 según la región', 'partial': True}
        if c == 'ES': doc['regionSource'] = es_table()['regionSource']
        if c == 'DK': doc['regionSource'] = {'name': 'Pliegos de condiciones de cada denominación (Fødevarestyrelsen): zona leída en cada pliego y asignada por Dehesa Index a las unidades NUTS 3 (Eurostat/GISCO). Los quesos (Danablu, Danbo…) no tienen zona en el pliego', 'url': 'https://foedevarestyrelsen.dk/', 'license': 'Asignación propia a partir de textos de normas públicas', 'map': 'nuts3'}
        if c == 'FR': doc['regionSource'] = {'name': 'INAO, aires géographiques des AOC/AOP et des IGP/IG (data.gouv.fr)', 'url': 'https://www.data.gouv.fr/datasets/aires-geographiques-des-aoc-aop', 'license': 'Licence Ouverte / Open Licence 2.0 (Etalab)'}
        (d / ('%s.json' % c)).write_text(json.dumps(doc, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
        idx[c] = {k: len(v[k]) for k in KINDS}
        idx[c].update({'pdo': sum(1 for k in KINDS for e in v[k] if e['t'] == 'PDO'), 'pgi': sum(1 for k in KINDS for e in v[k] if e['t'] == 'PGI')})
    (d / 'pending.json').write_text(json.dumps({'schemaVersion': 1, 'generatedAt': now, 'source': src, 'items': pend}, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
    (d / 'index.json').write_text(json.dumps({'schemaVersion': 2, 'generatedAt': now, 'source': src, 'countries': idx}, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
    log('paises', len(idx), ' '.join('%s %d' % (k, sum(v[k] for v in idx.values())) for k in KINDS))
    (ROOT / 'data' / 'gi-log.txt').write_text('\n'.join(LOG) + '\n', encoding='utf-8')
    return 0
if __name__ == '__main__': sys.exit(main())
