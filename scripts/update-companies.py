#!/usr/bin/env python3
"""Directorio de empresas del sector por region -> data/companies/<PAIS>-<REGION>.json + data/companies/index.json
Mataderos, lacteas y fabricas de pienso que salen de REGISTROS OFICIALES (no se rastrea ninguna web comercial):
  US  FSIS Meat, Poultry and Egg Product Inspection Directory (USDA, dominio publico): establecimientos con sacrificio, por estado.
      El servidor del USDA bloquea a veces las descargas desde centros de datos: no se disfraza la peticion; si falla se conservan los datos anteriores
      (--us-csv <fichero> carga un CSV descargado a mano).
  ES  RGSEAA (AESAN): mataderos por especie y lacteas; SILUM (MAPA): fabricas de piensos compuestos. Reutilizables citando la fuente (aviso legal de AESAN).
  FR  Listes officielles des etablissements agrees CE (DGAL, agriculture.gouv.fr): abattoirs (ongules, volailles/lagomorphes) y laiteries.
Privacidad: no se guarda telefono ni correo. En Espana solo se muestran personas juridicas (sociedades, cooperativas, entes publicos): los autonomos y las comunidades de bienes
solo se cuentan. En Francia no se muestran las razones sociales que son un titulo civil + nombre (M., Mme...).
Cada pais falla cerrado: si la descarga falla o trae mucho menos que la vez anterior, no se toca lo que ya hay de ese pais.
Uso: python3 scripts/update-companies.py [--only US,ES,FR] [--out dir] [--us-csv fichero] [--es-max-pages N]"""
import csv, datetime, html, http.cookiejar, io, json, re, sys, time, unicodedata, urllib.error, urllib.parse, urllib.request
from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]
UA = "Dehesa-Index-data-bot/1.0 (+https://dehesaindex.com)"
PAUSE = 0.35
KEEP_RATIO = 0.6          # un pais que baja de este porcentaje de lo anterior no se acepta
MIN = {"US": 1000, "ES": 500, "FR": 600}          # minimo de mataderos para aceptar un pais
TYPES = ("m", "l", "p")   # m mataderos, l lacteas, p piensos

def nrm(s): return re.sub(r"[^a-z0-9 ]+", " ", unicodedata.normalize("NFKD", s or "").encode("ascii", "ignore").decode().lower()).strip()
def clean(s): return re.sub(r"\s+", " ", html.unescape(s or "")).strip()
SMALL = {"de", "del", "la", "las", "los", "el", "y", "e", "en", "sur", "sous", "du", "des", "et", "le", "les", "aux", "di", "da", "lo", "a", "al", "l", "d"}
def title(s):
    """MAYUSCULAS -> Capitalizacion legible (conserva siglas de forma societaria: S.L., S.A., GAEC...; partículas como «de», «sur» en minúscula salvo la primera palabra)."""
    s = clean(s)
    if not s or s != s.upper(): return s
    out = []
    for n, w in enumerate(s.split(" ")):
        if re.fullmatch(r"(S\.?\s?[LACP]\.?(U\.?)?|S\.?COOP\.?\w*|SAT|SCA|SAS|SASU|SARL|EURL|GAEC|EARL|SCEA|SICA|SCOP|CUMA|SA|SL|SLU|SAU|UTE|CB|C\.B\.|II|III|IV|XI|DOP|IGP|DYS|CRY|FMS|LLC|INC|LP|CO|USA|[A-Z]{1,2}\.)", w): out.append(w)
        elif "-" in w or "'" in w or "/" in w:
            parts = re.split(r"([-'/])", w); t = []
            for k, x in enumerate(parts):
                low = x.lower()
                t.append(low if (x and (k > 0 or n > 0) and low in SMALL and x.isalpha()) else x[:1] + x[1:].lower())
            out.append("".join(t))
        elif n > 0 and w.lower() in SMALL and w.lower() not in ("sur", "sous"): out.append(w.lower())
        else: out.append(w[:1] + w[1:].lower())
    return " ".join(out)

def opener():
    cj = http.cookiejar.CookieJar()
    o = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(cj)); o.addheaders = [("User-Agent", UA)]
    return o
def fetch(o, url, data=None, tries=3, t=90, enc="utf-8"):
    last = None
    for i in range(tries):
        try:
            with o.open(url, data=urllib.parse.urlencode(data).encode() if data is not None else None, timeout=t) as r: return r.read().decode(enc, "replace")
        except urllib.error.HTTPError as e:
            if e.code in (401, 403, 404): raise RuntimeError("%s -> HTTP %d" % (url[-80:], e.code))
            last = e; time.sleep(3 * (i + 1))
        except Exception as e: last = e; time.sleep(3 * (i + 1))
    raise RuntimeError("%s -> %s" % (url[-80:], last))

# ---------------------------------------------------------------- EE. UU.
US_URL = "https://www.fsis.usda.gov/sites/default/files/media_file/documents/MPI_Directory_by_Establishment_Number.csv"
US_PAGE = "https://www.fsis.usda.gov/inspection/establishments/meat-poultry-and-egg-product-inspection-directory"
US_STATES = set("AK AL AR AZ CA CO CT DC DE FL GA HI IA ID IL IN KS KY LA MA MD ME MI MN MO MS MT NC ND NE NH NJ NM NV NY OH OK OR PA RI SC SD TN TX UT VA VT WA WI WV WY".split())
def us(csv_path):
    txt = Path(csv_path).read_text(encoding="utf-8-sig", errors="replace") if csv_path else fetch(opener(), US_URL)
    rows = list(csv.DictReader(io.StringIO(txt)))
    if not rows or "activities" not in rows[0] or "establishment_number" not in rows[0]: raise ValueError("FSIS: columnas inesperadas")
    out = {}
    for r in rows:
        acts = r.get("activities", "")
        if "Slaughter" not in acts or r.get("state") not in US_STATES: continue
        poultry = "Poultry Slaughter" in acts; meat = "Meat Slaughter" in acts or "Voluntary Slaughter" in acts
        det = "MA" if poultry and meat else "A" if poultry else "M"          # M carne roja, A aves
        size = {"Large": "L", "Small": "S", "Very Small": "V"}.get(r.get("size", ""), "")
        name = clean(r.get("dbas") and r["establishment_name"] or r["establishment_name"])
        out.setdefault(r["state"], []).append({"t": "m", "n": title(name), "c": title(r.get("city", "")), "p": 0, "d": det, "i": clean(r["establishment_number"]), "s": size})
    return {"regions": out, "hidden": {}, "provs": {}, "asOf": datetime.date.today().isoformat()}

# ---------------------------------------------------------------- ESPANA
ES_FORM = "https://rgsa-web-aesan.mscbs.es/rgsa/formulario_principal_js.jsp"
ES_POST = "https://rgsa-web-aesan.mscbs.es/rgsa/procesaBusquedaServlet"
ES_PAGE = "https://rgsa-web-aesan.mscbs.es/rgsa/%s"
SILUM = "https://servicio.mapama.gob.es/silumpublico/establecimientossrv"
ES_MAT = [("60", "B"), ("61", "P"), ("62", "O"), ("63", "C"), ("09b", "A"), ("12", "L"), ("64", "E"), ("83", "x")]     # clave 10, categoria 6 (actividades especificas)
ES_LAC = [("15", "1", a) for a in ("31c", "30c", "08e", "09d", "14d", "15c", "13d", "06d", "05c", "10d", "11d", "12c", "34e")]
ES_REGION = {"andalucia": "AN", "aragon": "AR", "asturias": "AS", "cantabria": "CB", "castilla y leon": "CL", "castilla la mancha": "CM", "canarias": "CN", "cataluna": "CT",
             "extremadura": "EX", "galicia": "GA", "balears": "IB", "baleares": "IB", "murcia": "MC", "madrid": "MD", "navarra": "NC", "pais vasco": "PV", "euskadi": "PV", "rioja": "RI", "valenciana": "VC"}
ES_PROV_POSTAL = {1: ("PV", "Álava"), 2: ("CM", "Albacete"), 3: ("VC", "Alicante"), 4: ("AN", "Almería"), 5: ("CL", "Ávila"), 6: ("EX", "Badajoz"), 7: ("IB", "Illes Balears"), 8: ("CT", "Barcelona"),
    9: ("CL", "Burgos"), 10: ("EX", "Cáceres"), 11: ("AN", "Cádiz"), 12: ("VC", "Castellón"), 13: ("CM", "Ciudad Real"), 14: ("AN", "Córdoba"), 15: ("GA", "A Coruña"), 16: ("CM", "Cuenca"),
    17: ("CT", "Girona"), 18: ("AN", "Granada"), 19: ("CM", "Guadalajara"), 20: ("PV", "Gipuzkoa"), 21: ("AN", "Huelva"), 22: ("AR", "Huesca"), 23: ("AN", "Jaén"), 24: ("CL", "León"),
    25: ("CT", "Lleida"), 26: ("RI", "La Rioja"), 27: ("GA", "Lugo"), 28: ("MD", "Madrid"), 29: ("AN", "Málaga"), 30: ("MC", "Murcia"), 31: ("NC", "Navarra"), 32: ("GA", "Ourense"),
    33: ("AS", "Asturias"), 34: ("CL", "Palencia"), 35: ("CN", "Las Palmas"), 36: ("GA", "Pontevedra"), 37: ("CL", "Salamanca"), 38: ("CN", "Santa Cruz de Tenerife"), 39: ("CB", "Cantabria"),
    40: ("CL", "Segovia"), 41: ("AN", "Sevilla"), 42: ("CL", "Soria"), 43: ("CT", "Tarragona"), 44: ("AR", "Teruel"), 45: ("CM", "Toledo"), 46: ("VC", "Valencia"), 47: ("CL", "Valladolid"),
    48: ("PV", "Bizkaia"), 49: ("CL", "Zamora"), 50: ("AR", "Zaragoza")}
ES_PROV_BY_NAME = {nrm(v[1]): (v[0], v[1]) for v in ES_PROV_POSTAL.values()}
ES_PROV_BY_NAME.update({"alava": ("PV", "Álava"), "araba": ("PV", "Álava"), "balears illes": ("IB", "Illes Balears"), "baleares": ("IB", "Illes Balears"), "coruna a": ("GA", "A Coruña"), "la coruna": ("GA", "A Coruña"),
    "palmas las": ("CN", "Las Palmas"), "rioja la": ("RI", "La Rioja"), "guipuzcoa": ("PV", "Gipuzkoa"), "vizcaya": ("PV", "Bizkaia"), "gerona": ("CT", "Girona"), "lerida": ("CT", "Lleida"),
    "orense": ("GA", "Ourense"), "castellon": ("VC", "Castellón"), "alacant": ("VC", "Alicante"), "valencia valencia": ("VC", "Valencia"), "asturias": ("AS", "Asturias"), "cantabria": ("CB", "Cantabria"),
    "navarra": ("NC", "Navarra"), "murcia": ("MC", "Murcia"), "madrid": ("MD", "Madrid"), "tenerife": ("CN", "Santa Cruz de Tenerife"), "santa cruz de tenerife": ("CN", "Santa Cruz de Tenerife")})
LEGAL = set("sl slu sa sau sll slp scp sc sat scl scoop scoopand coop cooperativa cooperativas cooperativo sociedad sociedades ayuntamiento ayuntament diputacion mancomunidad consorcio consejeria junta fundacion asociacion union agrupacion cia cooperativismo ute aie".split())
LEGAL_PREFIX = ("scoop", "coop", "cooperativ", "socied", "ayunt", "agrup", "mancomun")
def es_entity(name):
    """True si el nombre parece una persona juridica (sociedad, cooperativa, ente publico); los autonomos y las comunidades de bienes (C.B.) no."""
    n = nrm(re.sub(r"\([^)]*\)", " ", name).replace(".", ""))     # lo que va entre parentesis ("(coop. de Orozko)") no cuenta como forma societaria
    toks = n.split()
    return any(t in LEGAL or t.startswith(LEGAL_PREFIX) for t in toks)
def es_region(ccaa, prov):
    k = nrm(ccaa)
    for key, rid in ES_REGION.items():
        if key in k: return rid
    p = ES_PROV_BY_NAME.get(nrm(prov)); return p[0] if p else None
def es_cells(h):
    rows = []
    for tr in re.findall(r"<tr[^>]*>(.*?)</tr>", h, re.S):
        c = [clean(re.sub(r"<[^>]+>", " ", x)) for x in re.findall(r"<td[^>]*>(.*?)</td>", tr, re.S)]
        if len(c) >= 6 and re.match(r"^\d{2}\.\d{4,6}/\w+", c[0]): rows.append(c[:6])
    return rows
def es_search(o, clave, cat, act, maxp):
    h = fetch(o, ES_POST, {"tipo_buscador": "principal", "pagina": "1", "clave": clave, "categoria": cat, "actividad": act, "comunidad": "", "provincia": "", "razon_social": "", "localidad": "", "numero1": "", "numero2": "", "numero3": ""}, enc="latin-1")
    m = re.search(r"(\d+) resultados", h); tot = int(m.group(1)) if m else 0
    mp = re.search(r"&nbsp;&nbsp;1 de (\d+)&nbsp;&nbsp;", h); pages = int(mp.group(1)) if mp else 1
    out = es_cells(h)
    for p in range(2, min(pages, maxp) + 1):
        time.sleep(PAUSE)
        h = fetch(o, ES_PAGE % ("procesaBusquedaServlet?pagina=%d&boton_paginacion=3&tipo_buscador=principal" % p), enc="latin-1"); out += es_cells(h)
    if tot and len(out) < tot * 0.98 and pages <= maxp: raise ValueError("RGSEAA %s/%s/%s: %d de %d filas" % (clave, cat, act, len(out), tot))
    return out
def silum_rows(h):
    out = []
    i = h.find("Establecimientos de alta")
    body = h[i:] if i >= 0 else h
    for tr in re.findall(r"<tr[^>]*>(.*?)</tr>", body, re.S):
        c = [clean(re.sub(r"<[^>]+>", " ", x)) for x in re.findall(r"<td[^>]*>(.*?)</td>", tr, re.S)]
        if len(c) >= 6 and re.match(r"^ESP\d{8,}", c[3]): out.append(c)
    return out
def es(maxp):
    o = opener(); fetch(o, ES_FORM, enc="latin-1")
    seen = {}; hidden = {}
    def add(t, rid, prov, name, town, det, ident):
        if not rid: return
        key = (t, ident)
        if key in seen:
            if seen[key] and det and det not in seen[key]["d"]: seen[key]["d"] += det
            return
        if not es_entity(name): hidden[(rid, t)] = hidden.get((rid, t), 0) + 1; seen[key] = None; return
        seen[key] = {"t": t, "n": title(name), "c": title(town), "p": prov, "d": det, "i": ident, "r": rid}
    for act, sp in ES_MAT:
        for c in es_search(o, "10", "6", act, maxp):
            prov = ES_PROV_BY_NAME.get(nrm(c[4])); rid = es_region(c[5], c[4])
            add("m", rid, (prov[1] if prov else title(c[4])), c[1], c[3], "" if sp == "x" else sp, c[0])
        time.sleep(PAUSE)
    for clave, cat, act in ES_LAC:
        for c in es_search(o, clave, cat, act, maxp):
            prov = ES_PROV_BY_NAME.get(nrm(c[4])); rid = es_region(c[5], c[4])
            add("l", rid, (prov[1] if prov else title(c[4])), c[1], c[3], "Q" if act in ("10d", "11d", "12c", "34e") else "L", c[0])
        time.sleep(PAUSE)
    # piensos: SILUM, POST sin estado, 10 filas por pagina
    o2 = opener(); fetch(o2, SILUM)
    for act in ("7", "9", "10"):
        pg = 1; pages = 1
        while pg <= min(pages, maxp):
            h = fetch(o2, SILUM, {"version": "", "comboBsqEstado": "", "comboIdioma": "ES", "comboBsqCCAA": "-1", "comboBsqProvincia": "-1", "comboBsqMunicipio": "-1", "txtEstablecimiento": "", "txtEmpresa": "",
                                  "comboAutoconsumo": "0", "comboBsqEstadoActividad": "-1", "comboBsqActividades": act, "comboPaginacion": str(pg), "btnbuscar": "Buscar"})
            m = re.search(r"Establecimientos de alta: (\d+) - Página (\d+) de (\d+)", clean(re.sub(r"<[^>]+>", " ", h)))
            if m: pages = int(m.group(3))
            for c in silum_rows(h):
                mp = re.search(r"\b(\d{5})\s+[A-ZÁÉÍÓÚÑ ]+$", c[1])
                pr = mp and ES_PROV_POSTAL.get(int(mp.group(1)[:2]))
                if pr: add("p", pr[0], pr[1], c[0], "", "", c[3])      # el municipio viene pegado a la calle: se muestra solo la provincia
            pg += 1; time.sleep(PAUSE)
    regions = {}; hid = {}
    for v in seen.values():
        if v: regions.setdefault(v.pop("r"), []).append(v)
    for (rid, t), n in hidden.items(): hid.setdefault(rid, {})[t] = n
    return {"regions": regions, "hidden": hid, "provs": {}, "asOf": datetime.date.today().isoformat()}

# ---------------------------------------------------------------- FRANCIA
FR_BASE = "https://fichiers-publics.agriculture.gouv.fr/dgal/ListesOfficielles/"
FR_PAGE = "https://agriculture.gouv.fr/liste-des-etablissements-agrees-ce-conformement-au-reglement-ce-ndeg8532004-lists-ue-approved"
FR_DEP = {"ARA": "01 03 07 15 26 38 42 43 63 69 73 74", "BFC": "21 25 39 58 70 71 89 90", "BRE": "22 29 35 56", "CVL": "18 28 36 37 41 45", "COR": "2A 2B", "GES": "08 10 51 52 54 55 57 67 68 88",
          "HDF": "02 59 60 62 80", "IDF": "75 77 78 91 92 93 94 95", "NOR": "14 27 50 61 76", "NAQ": "16 17 19 23 24 33 40 47 64 79 86 87", "OCC": "09 11 12 30 31 32 34 46 48 65 66 81 82", "PAC": "04 05 06 13 83 84",
          "PDL": "44 49 53 72 85"}
FR_REG = {d: r for r, ds in FR_DEP.items() for d in ds.split()}
FR_NAMES = dict(zip("01 02 03 04 05 06 07 08 09 10 11 12 13 14 15 16 17 18 19 21 22 23 24 25 26 27 28 29 2A 2B 30 31 32 33 34 35 36 37 38 39 40 41 42 43 44 45 46 47 48 49 50 51 52 53 54 55 56 57 58 59 60 61 62 63 64 65 66 67 68 69 70 71 72 73 74 75 76 77 78 79 80 81 82 83 84 85 86 87 88 89 90 91 92 93 94 95".split(),
    ["Ain", "Aisne", "Allier", "Alpes-de-Haute-Provence", "Hautes-Alpes", "Alpes-Maritimes", "Ardèche", "Ardennes", "Ariège", "Aube", "Aude", "Aveyron", "Bouches-du-Rhône", "Calvados", "Cantal", "Charente", "Charente-Maritime", "Cher", "Corrèze",
     "Côte-d'Or", "Côtes-d'Armor", "Creuse", "Dordogne", "Doubs", "Drôme", "Eure", "Eure-et-Loir", "Finistère", "Corse-du-Sud", "Haute-Corse", "Gard", "Haute-Garonne", "Gers", "Gironde", "Hérault", "Ille-et-Vilaine", "Indre", "Indre-et-Loire", "Isère", "Jura",
     "Landes", "Loir-et-Cher", "Loire", "Haute-Loire", "Loire-Atlantique", "Loiret", "Lot", "Lot-et-Garonne", "Lozère", "Maine-et-Loire", "Manche", "Marne", "Haute-Marne", "Mayenne", "Meurthe-et-Moselle", "Meuse", "Morbihan", "Moselle", "Nièvre", "Nord", "Oise",
     "Orne", "Pas-de-Calais", "Puy-de-Dôme", "Pyrénées-Atlantiques", "Hautes-Pyrénées", "Pyrénées-Orientales", "Bas-Rhin", "Haut-Rhin", "Rhône", "Haute-Saône", "Saône-et-Loire", "Sarthe", "Savoie", "Haute-Savoie", "Paris", "Seine-Maritime", "Seine-et-Marne",
     "Yvelines", "Deux-Sèvres", "Somme", "Tarn", "Tarn-et-Garonne", "Var", "Vaucluse", "Vendée", "Vienne", "Haute-Vienne", "Vosges", "Yonne", "Territoire de Belfort", "Essonne", "Hauts-de-Seine", "Seine-Saint-Denis", "Val-de-Marne", "Val-d'Oise"]))
FR_CIVIL = re.compile(r"^(M\.?|MME\.?|MR\.?|MLLE\.?|MONSIEUR|MADAME|MADEMOISELLE|EI|E\.I\.)\s", re.I)
def fr_csv(o, f):
    txt = fetch(o, FR_BASE + f + ".txt")
    r = list(csv.reader(io.StringIO(txt)))
    if not r or len(r[0]) < 9 or "agr" not in nrm(r[0][1]): raise ValueError("DGAL %s: columnas inesperadas" % f)
    return r[1:]
def fr():
    o = opener(); seen = {}; hidden = {}
    def add(t, dep, c):
        rid = FR_REG.get(dep)
        if not rid: return                                  # ultramar y otros: fuera de las 13 regiones
        ident = c[1]
        if (t, ident) in seen: return
        name = clean(c[3])
        if FR_CIVIL.match(name): hidden[(rid, t)] = hidden.get((rid, t), 0) + 1; seen[(t, ident)] = None; return
        seen[(t, ident)] = {"t": t, "n": title(name), "c": title(c[6]), "p": FR_NAMES.get(dep, dep), "d": "", "i": ident, "s": re.sub(r"\D", "", c[2])[:14], "r": rid}
    for f in ("SSA1_VIAN_ONG_DOM", "SSA1_VIAN_COL_LAGO"):
        for c in fr_csv(o, f):
            if "SH" in c[7].split(";"): add("m", c[0], c)
        time.sleep(PAUSE)
    for c in fr_csv(o, "SSA1_LAIT"): add("l", c[0], c)
    regions = {}; hid = {}
    for v in seen.values():
        if v: regions.setdefault(v.pop("r"), []).append(v)
    for (rid, t), n in hidden.items(): hid.setdefault(rid, {})[t] = n
    return {"regions": regions, "hidden": hid, "provs": {}, "asOf": datetime.date.today().isoformat()}

# ---------------------------------------------------------------- salida
SRC = {"US": {"id": "usda_fsis_mpi", "url": US_PAGE, "name": "USDA FSIS, Meat, Poultry and Egg Product Inspection Directory"},
       "ES": {"id": "aesan_rgseaa", "url": ES_FORM, "name": "AESAN, Registro General Sanitario de Empresas Alimentarias (RGSEAA); MAPA, SILUM (alimentación animal)", "url2": SILUM},
       "FR": {"id": "dgal_agrements", "url": FR_PAGE, "name": "Ministère de l'Agriculture (DGAL), listes des établissements agréés CE"}}
def pack(cc, res, now):
    files = {}; idx = {}
    for rid, rows in res["regions"].items():
        provs = sorted({r["p"] for r in rows if r["p"] != 0}); pi = {p: i + 1 for i, p in enumerate(provs)}
        rows.sort(key=lambda r: (r["t"], nrm(r["n"]), r["i"]))
        arr = []
        for r in rows:
            a = [r["n"], r["c"], pi.get(r["p"], 0), r["t"], r["d"], r["i"]]
            if r.get("s"): a.append(r["s"])
            arr.append(a)
        cnt = {t: sum(1 for r in rows if r["t"] == t) for t in TYPES}
        hid = res["hidden"].get(rid, {})
        files[rid] = {"schemaVersion": 1, "country": cc, "region": rid, "updatedAt": now, "asOf": res["asOf"], "source": SRC[cc]["id"], "provinces": provs, "counts": cnt,
                      "hidden": {t: hid[t] for t in TYPES if hid.get(t)}, "rows": arr}
        idx[rid] = {"counts": cnt, "hidden": sum(hid.values())}
    return files, idx
def main():
    a = sys.argv[1:]
    def opt(k, d=None): return a[a.index(k) + 1] if k in a else d
    only = (opt("--only") or "US,ES,FR").split(","); out = Path(opt("--out") or ROOT / "data" / "companies"); out.mkdir(parents=True, exist_ok=True)
    now = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    try: index = json.loads((out / "index.json").read_text())
    except Exception: index = {}
    index.setdefault("countries", {}); ok = 0
    for cc in only:
        try:
            if cc == "ES" and opt("--es-raw"): res = json.loads(Path(opt("--es-raw")).read_text())     # descarga guardada antes (solo para pruebas locales)
            else: res = {"US": lambda: us(opt("--us-csv")), "ES": lambda: es(int(opt("--es-max-pages", "400"))), "FR": fr}[cc]()
            if opt("--save-raw"): Path(opt("--save-raw") + "." + cc).write_text(json.dumps(res, ensure_ascii=False))
            files, idx = pack(cc, res, now)
            tot = sum(f["counts"]["m"] for f in files.values())
            # el control de "descarga a medias" cuenta tambien los ocultos por privacidad: ocultar autonomos no es una descarga incompleta
            found = tot + sum(h.get("m", 0) for h in res["hidden"].values())
            prev = index["countries"].get(cc, {}).get("found") or index["countries"].get(cc, {}).get("slaughter") or 0
            if found < MIN[cc]: raise ValueError("%s: solo %d mataderos encontrados (minimo %d)" % (cc, found, MIN[cc]))
            if prev and found < prev * KEEP_RATIO: raise ValueError("%s: %d mataderos frente a %d de antes" % (cc, found, prev))
            for old in out.glob(cc + "-*.json"): old.unlink()
            for rid, f in files.items(): (out / ("%s-%s.json" % (cc, rid))).write_text(json.dumps(f, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
            index["countries"][cc] = {"updatedAt": now, "asOf": res["asOf"], "source": SRC[cc]["id"], "slaughter": tot, "found": found, "dairies": sum(f["counts"]["l"] for f in files.values()), "feedMills": sum(f["counts"]["p"] for f in files.values()), "regions": idx}
            print("%s: %d regiones, mataderos %d, lacteas %d, piensos %d, ocultos %d" % (cc, len(files), tot, index["countries"][cc]["dairies"], index["countries"][cc]["feedMills"], sum(v["hidden"] for v in idx.values()))); ok += 1
        except Exception as e:
            print("AVISO %s: %s (se conservan los datos anteriores)" % (cc, e))
            index["countries"].setdefault(cc, {})["lastError"] = {"at": now, "msg": str(e)[:200]}
    index.update({"schemaVersion": 1, "generatedAt": now, "sources": SRC})
    (out / "index.json").write_text(json.dumps(index, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    return 0 if ok or not only else 1
if __name__ == "__main__": sys.exit(main())
