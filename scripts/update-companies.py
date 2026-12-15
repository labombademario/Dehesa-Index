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
import ssl, csv, tempfile, datetime, html, http.cookiejar, io, json, re, sys, time, unicodedata, urllib.error, urllib.parse, urllib.request
from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]
UA = "Dehesa-Index-data-bot/1.0 (+https://dehesaindex.com)"
PAUSE = 0.35
KEEP_RATIO = 0.6          # un pais que baja de este porcentaje de lo anterior no se acepta
MIN = {"US": 1000, "ES": 500, "FR": 600, "UK": 150, "IT": 600, "PL": 400, "IE": 30, "AT": 1000, "HR": 80, "FI": 50}          # minimo de mataderos para aceptar un pais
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
                t.append(low if (x and (k > 0 or n > 0) and low in SMALL and x.isalpha()) or (k > 0 and parts[k - 1] == "'" and low in ("s", "t", "re", "ll", "ve")) else x[:1] + x[1:].lower())
            out.append("".join(t))
        elif n > 0 and w.lower() in SMALL and w.lower() not in ("sur", "sous"): out.append(w.lower())
        else: out.append(w[:1] + w[1:].lower())
    return " ".join(out)

def opener():
    cj = http.cookiejar.CookieJar()
    o = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(cj)); o.addheaders = [("User-Agent", UA)]
    return o
def fetch_bytes(o, url, data=None, tries=3, t=90):
    last = None
    for i in range(tries):
        try:
            with o.open(url, data=urllib.parse.urlencode(data).encode() if data is not None else None, timeout=t) as r: return r.read()
        except urllib.error.HTTPError as e:
            if e.code in (401, 403, 404): raise RuntimeError("%s -> HTTP %d" % (url[-80:], e.code))
            last = e; time.sleep(3 * (i + 1))
        except Exception as e:
            if "HANDSHAKE_FAILURE" in str(e) and not getattr(o, "_legacy", False):
                # el servidor del Ministero della Salute solo acepta cifrados antiguos (sin secreto perfecto); se permite solo para ese caso y SIN desactivar la verificacion del certificado
                ctx = ssl.create_default_context(); ctx.set_ciphers("DEFAULT:@SECLEVEL=0")
                o2 = urllib.request.build_opener(urllib.request.HTTPSHandler(context=ctx), urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar())); o2.addheaders = [("User-Agent", UA)]; o2._legacy = True
                try:
                    with o2.open(url, timeout=t) as r: return r.read()
                except Exception as e2: last = e2
            else: last = e
            time.sleep(3 * (i + 1))
    raise RuntimeError("%s -> %s" % (url[-80:], last))
def fetch(o, url, data=None, tries=3, t=90, enc="utf-8"): return fetch_bytes(o, url, data, tries, t).decode(enc, "replace")

# ---------------------------------------------------------------- EE. UU.
US_URL = "https://www.fsis.usda.gov/sites/default/files/media_file/documents/MPI_Directory_by_Establishment_Number.csv"
US_PAGE = "https://www.fsis.usda.gov/inspection/establishments/meat-poultry-and-egg-product-inspection-directory"
US_STATES = set("AK AL AR AZ CA CO CT DC DE FL GA HI IA ID IL IN KS KY LA MA MD ME MI MN MO MS MT NC ND NE NH NJ NM NV NY OH OK OR PA RI SC SD TN TX UT VA VT WA WI WV WY".split())
def us_fsis(csv_path):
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
    return out
US_MIN_SUB = {"l": 300, "p": 300}     # minimo de lacteas (IMS) y molinos medicados (FDA) para aceptar la descarga; si no, se conservan las filas anteriores
def us_prev(prev_dir, t):
    """Filas de un tipo (l/p) de los ficheros anteriores, para no perderlas si la FDA falla un dia."""
    out = {}
    for f in Path(prev_dir).glob("US-*.json"):
        try: d = json.loads(f.read_text(encoding="utf-8"))
        except Exception: continue
        for r in d.get("rows", []):
            if r[3] == t: out.setdefault(d["region"], []).append({"t": t, "n": r[0], "c": r[1], "p": 0, "d": r[4], "i": r[5]})
    return out
def us(csv_path, ims_pdf=None, feed_pdf=None, prev_dir=None, sub=True):
    out = us_fsis(csv_path); notes = {}
    if sub:
        for t, fn in (("l", lambda: us_dairies(ims_pdf)), ("p", lambda: us_feed(feed_pdf))):
            try:
                res = fn(); lab = None
                if t == "l": lab, res = res
                if len(res) < US_MIN_SUB[t]: raise ValueError("solo %d filas (minimo %d)" % (len(res), US_MIN_SUB[t]))
                for r in res: out.setdefault(r.pop("r"), []).append(r)
                if lab: notes["imsList"] = lab
            except Exception as e:
                print("AVISO US %s: %s (se conservan las filas anteriores)" % ("lacteas" if t == "l" else "piensos", e)); notes["carry_" + t] = str(e)[:160]
                if prev_dir:
                    for rid, rows in us_prev(prev_dir, t).items(): out.setdefault(rid, []).extend(rows)
    try:
        gz = geo_us()
        try: gz2 = geo_gn_places("US")
        except Exception as e: gz2 = {}; print("AVISO US GeoNames: %s" % e)
        keys = {}
        for (st, k) in list(gz) + list(gz2): keys.setdefault(st, set()).add(k)
        for rid, rows in out.items():
            for r in rows: put_geo(r, us_place(gz, gz2, keys, rid, r["c"]), "US")
    except Exception as e: print("AVISO US coordenadas: %s (el mapa quedara sin puntos)" % e)
    return {"regions": out, "hidden": {}, "provs": {}, "asOf": datetime.date.today().isoformat(), "notes": notes}

# ---- EE. UU.: lacteas (FDA, lista IMS en PDF) y molinos de piensos medicados (FDA CVM, PDF por estado)
IMS_ARCHIVE = "https://www.fda.gov/food/interstate-milk-shippers-list/interstate-milk-shippers-ims-list-printing-archive"
FEED_PDF = "https://animaldrugsatfda.fda.gov/adafda/app/search/public/medicatedFeedPdfByStateName/MedicatedFeedByStateName"
def pdf_text(path):
    import subprocess
    r = subprocess.run(["pdftotext", "-layout", str(path), "-"], capture_output=True, text=True, timeout=300)
    if r.returncode != 0 or not r.stdout.strip(): raise ValueError("pdftotext fallo: %s" % r.stderr[:100])
    return r.stdout
def ims_url(html):
    """Primer enlace del archivo de la FDA cuyo titulo es una lista trimestral «Interstate Milk Shippers (IMS) List - <mes> <ano>» (el mas reciente va arriba)."""
    for href, ttl in re.findall(r'<a href="(/media/\d+/download[^"]*)"[^>]*title="([^"]*)"', html):
        if re.search(r"Interstate Milk Shippers.*List.*(January|April|July|October)\s+20\d\d", ttl, re.I) and "Report" not in ttl: return "https://www.fda.gov" + href.replace("&amp;", "&"), clean(ttl)
    raise ValueError("FDA IMS: no encuentro la lista trimestral en el archivo")
IMS_STATE = re.compile(r"^([A-Z][A-Z .]+?) \(STATECODE\s+(\d+)\)")
IMS_ROW = re.compile(r"^ (\S.*?)\s{2,}(\w[\w-]*)\s{2,}(\d+(?:-\d+)?(?:, ?\d+(?:-\d+)?)*)\s{2,}\d+")
def ims_rows(txt, now_year=None):
    """[(estado_seccion, nombre, ciudad, estado_ciudad, plant, codigos)] — solo envasadoras/transformadoras: se descartan las granjas, camiones y grupos de tanques (solo leche cruda, codigo 1)."""
    out = []; sec = None; lines = txt.splitlines(); i = 0
    while i < len(lines):
        ln = lines[i]
        if "LOCATED OUTSIDE THE UNITED STATES" in ln: break          # desde aqui la lista trae plantas de otros paises
        m = IMS_STATE.match(ln.strip())
        if m: sec = m.group(1).strip(); i += 1; continue
        r = IMS_ROW.match(ln)
        if r and sec and i + 1 < len(lines):
            name, plant, codes = clean(r.group(1)), r.group(2), r.group(3)
            city = clean(lines[i + 1]); i += 2
            cs = [c.strip().split("-")[0] for c in codes.split(",")]
            if all(c == "1" for c in cs): continue
            if re.search(r"\((BTU|TR|STA|RS)\)|\b(HAULING|TRANSPORT|TRUCKING)\b", name, re.I): continue
            st = None; mc = re.search(r"^(.*),\s*([A-Z]{2})$", city)
            if mc: city, st = mc.group(1), mc.group(2)
            out.append((sec, name, city, st, plant, codes)); continue
        i += 1
    return out
STATE_NAMES = {"ALABAMA": "AL", "ALASKA": "AK", "ARIZONA": "AZ", "ARKANSAS": "AR", "CALIFORNIA": "CA", "COLORADO": "CO", "CONNECTICUT": "CT", "DELAWARE": "DE", "DISTRICT OF COLUMBIA": "DC", "FLORIDA": "FL", "GEORGIA": "GA", "HAWAII": "HI", "IDAHO": "ID", "ILLINOIS": "IL", "INDIANA": "IN", "IOWA": "IA", "KANSAS": "KS", "KENTUCKY": "KY", "LOUISIANA": "LA", "MAINE": "ME", "MARYLAND": "MD", "MASSACHUSETTS": "MA", "MICHIGAN": "MI", "MINNESOTA": "MN", "MISSISSIPPI": "MS", "MISSOURI": "MO", "MONTANA": "MT", "NEBRASKA": "NE", "NEVADA": "NV", "NEW HAMPSHIRE": "NH", "NEW JERSEY": "NJ", "NEW MEXICO": "NM", "NEW YORK": "NY", "NORTH CAROLINA": "NC", "NORTH DAKOTA": "ND", "OHIO": "OH", "OKLAHOMA": "OK", "OREGON": "OR", "PENNSYLVANIA": "PA", "RHODE ISLAND": "RI", "SOUTH CAROLINA": "SC", "SOUTH DAKOTA": "SD", "TENNESSEE": "TN", "TEXAS": "TX", "UTAH": "UT", "VERMONT": "VT", "VIRGINIA": "VA", "WASHINGTON": "WA", "WEST VIRGINIA": "WV", "WISCONSIN": "WI", "WYOMING": "WY"}
IMS_ABBR = {"Dy": "Dairy", "Dys": "Dairies", "Cry": "Creamery", "Fm": "Farm", "Fms": "Farms", "Fty": "Factory", "Assn": "Association", "Prods": "Products", "Mfg": "Manufacturing", "CRY": "Creamery", "FMS": "Farms", "DYS": "Dairies", "FTY": "Factory"}
def ims_name(n):
    n = clean(re.sub(r"\((BTU|TR|PLT|PLANT)[^)]*\)", " ", n))
    t = title(n.upper()) if n.upper() == n or True else n
    return " ".join(IMS_ABBR.get(w, w) for w in t.split(" "))
def us_dairies(pdf_path=None):
    o = opener(); label = None
    if not pdf_path:
        url, label = ims_url(fetch(o, IMS_ARCHIVE)); tmp = Path(tempfile.mkdtemp()) / "ims.pdf"; tmp.write_bytes(fetch_bytes(o, url)); pdf_path = tmp
    out = {}
    for sec, name, city, st, plant, codes in ims_rows(pdf_text(pdf_path)):
        rid = st if st in US_STATES else STATE_NAMES.get(sec)
        if rid not in US_STATES: continue
        out.setdefault((rid, plant), {"t": "l", "n": ims_name(name), "c": title(city), "p": 0, "d": "", "i": ("%s-%s" % (STATE_NAMES.get(sec, "")[:2] or sec[:2], plant)), "r": rid})
    return label, list(out.values())
def us_feed(pdf_path=None):
    """Molinos con licencia de piensos medicados (FDA CVM). El PDF parte las filas largas en varias lineas: las columnas se leen por posicion (la cabecera se repite en cada pagina) y las continuaciones se pegan a la fila anterior."""
    o = opener()
    if pdf_path: txt = pdf_text(pdf_path)
    else:
        tmp = Path(tempfile.mkdtemp()) / "feed.pdf"; tmp.write_bytes(fetch_bytes(o, FEED_PDF)); txt = pdf_text(tmp)
    cols = None; recs = []
    for ln in txt.splitlines():
        if ln.startswith("Site Name"):
            try: cols = (ln.index("License No."), ln.index("Address"), ln.index("City"), ln.index("State"), ln.index("Zip Code"))
            except ValueError: cols = None
            continue
        if not cols or not ln.strip() or ln.startswith("Listing of") or re.match(r"\s*(Current as of|Page\s+\d)", ln): continue
        c_lic, c_addr, c_city, c_st, c_zip = cols
        lic = re.search(r"\b(50[01]-\d{3})\b", ln[max(c_lic - 3, 0):c_addr])
        if lic and ln[:c_lic].strip():
            recs.append({"name": ln[:c_lic].strip(), "lic": lic.group(1), "city": ln[c_city:c_st].strip(), "st": ln[c_st:c_zip].strip()})
        elif recs:
            recs[-1]["name"] = (recs[-1]["name"] + " " + ln[:c_lic].strip()).strip()
            recs[-1]["city"] = (recs[-1]["city"] + " " + ln[c_city:c_st].strip()).strip()
            if not recs[-1]["st"]: recs[-1]["st"] = ln[c_st:c_zip].strip()
    out = {}
    for r in recs:
        if r["st"] not in US_STATES: continue
        out[r["lic"]] = {"t": "p", "n": title(clean(r["name"])), "c": title(clean(r["city"])), "p": 0, "d": "M", "i": r["lic"], "r": r["st"]}
    return list(out.values())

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
ES_PROV_NUM = {nrm(v[1]): k for k, v in ES_PROV_POSTAL.items()}
ES_PROV_NUM.update({"baleares": 7, "islas baleares": 7, "illes balears": 7, "principado de asturias": 33, "araba": 1, "alava": 1, "araba alava": 1, "vizcaya": 48, "guipuzcoa": 20, "gerona": 17, "lerida": 25, "orense": 32, "coruna": 15, "la coruna": 15, "a coruna": 15, "castello": 12, "alacant": 3,
                    "rioja": 26, "nafarroa": 31, "comunidad foral de navarra": 31, "valencia valencia": 46, "palmas": 35, "las palmas": 35, "tenerife": 38})
def es_prov_num(name):
    """Numero de provincia (= prefijo del codigo postal) a partir del nombre tal como lo escriben RGSEAA o GeoNames («Palmas, Las», «Coruña, A», «Araba/Álava»...)."""
    n = clean(name); cands = [n]
    m = re.match(r"^(.*),\s*(las|los|la|el|a|o)$", n, re.I)
    if m: cands.append(m.group(2) + " " + m.group(1))
    cands += [x for x in re.split(r"[/]", n) if x.strip()]
    for c in cands:
        k = nrm(c)
        if k in ES_PROV_NUM: return ES_PROV_NUM[k]
    return None
ES_PROV_NUM["palma de mallorca"] = 7                    # RGSEAA escribe asi la provincia de Baleares en algunas fichas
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
    seen = {}; hidden = {}; cps = {}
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
            pn = es_prov_num(c[4]); prov = (ES_PROV_POSTAL[pn][0], ES_PROV_POSTAL[pn][1]) if pn else ES_PROV_BY_NAME.get(nrm(c[4])); rid = es_region(c[5], c[4])
            add("m", rid, (prov[1] if prov else title(c[4])), c[1], c[3], "" if sp == "x" else sp, c[0])
        time.sleep(PAUSE)
    for clave, cat, act in ES_LAC:
        for c in es_search(o, clave, cat, act, maxp):
            pn = es_prov_num(c[4]); prov = (ES_PROV_POSTAL[pn][0], ES_PROV_POSTAL[pn][1]) if pn else ES_PROV_BY_NAME.get(nrm(c[4])); rid = es_region(c[5], c[4])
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
                if pr: add("p", pr[0], pr[1], c[0], "", "", c[3]); cps[("p", c[3])] = mp.group(1)      # el municipio viene pegado a la calle: se muestra solo la provincia (y el CP sirve para ubicarla)
            pg += 1; time.sleep(PAUSE)
    try:
        gn = geo_gn("ES")
        for (t, ident), v in seen.items():
            if not v: continue
            ll = gn[0].get(cps.get((t, ident), "")) if t == "p" else es_place(gn, v["p"], v["c"])
            put_geo(v, ll, "ES")
    except Exception as e: print("AVISO ES coordenadas: %s (el mapa quedara sin puntos)" % e)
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
FR_FIRST = set('adrien agnes ahmed alain alexandre alexis ali alice amandine amelie andre angelique anne annie anthony antoine antonio arnaud audrey aurelie aurelien baptiste bastien beatrice benoit bernadette bernard bertrand brigitte bruno camille carine carlos carole caroline catherine cecile cedric celine chantal christelle christian christine christophe claire claude clement colette coralie corentin corinne cyril cyrille damien daniel danielle dany david davy delphine denis didier dimitri dominique eddy edouard eliane elisabeth elodie emanuel emilie emmanuel emmanuelle eric estelle etienne evelyne fabien fabienne fabrice fanny fernand fernande flavie florence florent francisco franck francois francoise frank françoise frederic gabriel gael gaetan genevieve gerald gerard germain ghislaine gilbert gilles gisele gregory guillaume gustave guy gwenael gwenaelle hassan helene henri herve hugues huguette hélène ingrid isabel isabelle ivan jacqueline jacques javier jean jeanne jeremy jerome jessica jocelyne joel johan jonathan jordan jose joseph josiane juan jules julie julien justine karine kevin kilian kristel laetitia laure laurence laurent lea leo lina lionel loic louis lucas lucette lucie lucien ludivine ludovic luis lydie madeleine mael magali magalie manon manuel marc marcel marguerite marie marine marion marius marlene martin martine maryse mathias mathieu mathilde mathis maud maurice max maxence maxime melanie michel michele micheline mickael miguel mireille mohamed monique morgane muriel myriam nadia nadine nathalie nelly nelson nicolas nicole noe noel noemie norbert oceane odette odile olga olivier ophelie pablo paola pascal pascale patrice patricia patrick paul paulette pauline pedro peggy philippe pierre pierrick quentin rachel raphael raymond regis remi rene renee robert rodolphe roger roland rolande romain ronan rose ruddy rudi sabine sabrina sacha samuel sandra sandrine sarah sebastien serge severine simone solange sonia sophie steeve stephane stephanie sully suzanne sylvain sylvestre sylviane sylvie tanguy teddy tessa therese thibault thibaut thierry thomas timothee tiphaine tom tony tristan ulysse ursula valentin valentine valerie vanessa veronique victor vincent virginie wilfrid william xavier yann yannick yoann yohann youssef yves yvette yvon yvonne zoe'.split())
FR_BIZ = re.compile(r"\b(sarl|sas|sasu|sa|eurl|scea|gaec|earl|sci|snc|scop|sca|sica|gie|scl|scic|societe|ste|cooperative|coop|union|groupement|gfa|ets|etablissements?|entreprise|cie|compagnie|groupe|laiterie|laiteries|fromagerie|fromageries|abattoirs?|boucherie|charcuterie|salaisons?|ferme|domaine|maison|exploitation|elevages?|chevrerie|bergerie|fils|freres|et|cuma|cooperatives?)\b")
def fr_person(name):
    """Persona fisica: nombre de 2 o 3 palabras sin forma societaria ni termino empresarial cuyo nombre de pila (primera o ultima palabra) es un nombre comun.
    Es una heuristica prudente: ante la duda se oculta, porque lo que se cuenta como oculto sigue estando en la lista oficial."""
    n = nrm(name)
    if "&" in name or FR_BIZ.search(n) or re.match(r"^(les|le|la|l|du|de|des|d|au|aux|chez)\b", n.strip()): return False
    w = [x for x in re.split(r"[\s'-]+", n) if x]
    if not 2 <= len(w) <= 4: return False
    return w[-1] in FR_FIRST or w[0] in FR_FIRST or (len(w) > 2 and w[-2] in FR_FIRST and w[-1] in FR_FIRST)
FR_FARM = re.compile(r"\b(gaec|earl|scea|gfa|ferme|fermier|fermiere|exploitation|elevage|chevrerie|bergerie|cuma)\b")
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
        if FR_CIVIL.match(name) or fr_person(name): hidden[(rid, t)] = hidden.get((rid, t), 0) + 1; seen[(t, ident)] = None; return
        seen[(t, ident)] = {"t": t, "n": title(name), "c": title(c[6]), "p": FR_NAMES.get(dep, dep), "d": "F" if t == "l" and FR_FARM.search(nrm(name)) else "", "i": ident, "s": re.sub(r"\D", "", c[2])[:14], "r": rid, "cp": re.sub(r"\D", "", c[5]), "dep": dep}
    for f in ("SSA1_VIAN_ONG_DOM", "SSA1_VIAN_COL_LAGO"):
        for c in fr_csv(o, f):
            if "SH" in c[7].split(";"): add("m", c[0], c)
        time.sleep(PAUSE)
    for c in fr_csv(o, "SSA1_LAIT"): add("l", c[0], c)
    # fabricas de pienso agrupadas (Reg. 183/2005): CSV distinto (9 columnas; nombre en la 3.a, SIRET en la 4.a, direccion en varias lineas en la 5.a)
    ftxt = fetch(o, FR_BASE + "SPA2_AGRRG183_VAL.txt"); frows = list(csv.reader(io.StringIO(ftxt)))
    if not frows or len(frows[0]) < 9 or "agr" not in nrm(frows[0][0]): raise ValueError("DGAL SPA2_AGRRG183_VAL: columnas inesperadas")
    nfeed = 0
    for c in frows[1:]:
        if len(c) < 6 or not c[5].startswith("Fabrication"): continue
        lines = [x.strip() for x in c[4].split("\n") if x.strip()]; cp = next((x for x in lines if re.fullmatch(r"\d{5}", x)), "")
        if not cp: continue
        dep = cp[:3] if cp[:2] == "97" else ("2A" if cp[:3] in ("200", "201") else "2B" if cp[:2] == "20" else cp[:2]); rid = FR_REG.get(dep)
        num = re.sub(r"^α\s*", "", c[0]).strip() or re.sub(r"\D", "", c[3])
        if not rid or not num or ("p", num) in seen: continue
        name = clean(c[2]); nfeed += 1
        if FR_CIVIL.match(name) or fr_person(name): hidden[(rid, "p")] = hidden.get((rid, "p"), 0) + 1; seen[("p", num)] = None; continue
        town = lines[lines.index(cp) + 1] if lines.index(cp) + 1 < len(lines) else ""
        seen[("p", num)] = {"t": "p", "n": title(name), "c": title(town), "p": FR_NAMES.get(dep, dep), "d": "", "i": num, "s": re.sub(r"\D", "", c[3])[:14], "r": rid, "cp": cp, "dep": dep}
    if nfeed < 150: raise ValueError("DGAL piensos: solo %d filas" % nfeed)
    try:
        gn = geo_gn("FR")
        for v in seen.values():
            if v: put_geo(v, gn[0].get(v["cp"]) or gn[1].get((v["dep"], gkey(v["c"]))), "FR")
    except Exception as e: print("AVISO FR coordenadas: %s (el mapa quedara sin puntos)" % e)
    for v in seen.values():
        if v: v.pop("cp", None); v.pop("dep", None)
    regions = {}; hid = {}
    for v in seen.values():
        if v: regions.setdefault(v.pop("r"), []).append(v)
    for (rid, t), n in hidden.items(): hid.setdefault(rid, {})[t] = n
    return {"regions": regions, "hidden": hid, "provs": {}, "asOf": datetime.date.today().isoformat()}

# ---------------------------------------------------------------- REINO UNIDO (Inglaterra y Gales: FSA, Open Government Licence v3.0)
UK_PAGE = "https://data.food.gov.uk/catalog/datasets/1e61736a-2a1a-4c6a-b8b1-e45912ebc8e3"
UK_LEGAL = set("ltd limited llp plc lp cic inc corporation co-operative cooperative society council group holdings partnership".split())
UK_BIZ = set(("farm farms foods food meat meats butcher butchers butchery dairy dairies creamery cheese cheeses abattoir abattoirs slaughterhouse slaughter poultry catering produce products processing processors packers "
              "packing brothers bros sons son & company cold store stores supplies wholesale kitchen kitchens bakery chilled fresh market markets game venison lamb beef pork bacon sausage sausages "
              "organic dairy-free milk yoghurt ice cream international uk british england scottish welsh services trading enterprises industries").split())
def uk_entity(name):
    """True si el nombre parece el de una empresa y no el de una persona fisica: forma societaria o palabra de negocio, y sin «t/a» (a nombre de...). Lo dudoso se oculta."""
    n = " " + nrm(name.replace("&", " and ").replace("/", " ")) + " "
    if re.search(r"\bt a\b|\btrading as\b", n): return False
    toks = n.split()
    return any(t in UK_LEGAL or t in UK_BIZ for t in toks)
def uk():
    o = opener(); page = fetch(o, UK_PAGE)
    urls = re.findall(r'https://fsaopendata\.blob\.core\.windows\.net/opendatacatalog/[^"\s]+?\.csv', page)
    if not urls: raise ValueError("FSA: no encuentro el CSV de establecimientos aprobados")
    rows = None; used = None
    for u in urls[:4]:                          # el mas reciente primero; si su formato no es el esperado se prueba el anterior
        try:
            txt = fetch(o, u).lstrip("\ufeff"); i = txt.find("AppNo,")
            if i < 0: continue
            rr = list(csv.DictReader(io.StringIO(txt[i:])))         # algun fichero trae antes una linea de comas vacia
            if rr and "TradingName" in rr[0] and "Slaughterhouse" in rr[0] and len(rr) > 3000: rows, used = rr, u; break
        except Exception: continue
    if not rows: raise ValueError("FSA: columnas inesperadas")
    urls = [used]
    ref = json.loads((ROOT / "scripts" / "ref" / "uk-outcodes.json").read_text(encoding="utf-8"))["codes"]
    seen = {}; hidden = {}
    for r in rows:
        if r.get("Country") not in ("England", "Wales"): continue
        slaughter = r.get("Slaughterhouse", "").strip().lower() == "yes"
        dairy = bool(r.get("Part_A__Section_IX__Raw_milk_and_dairy_products", "").strip())
        if not (slaughter or dairy): continue
        m = re.match(r"^([A-Z]{1,2}\d[A-Z\d]?)\s*\d[A-Z]{2}$", clean(r.get("Postcode", "")).upper())
        info = ref.get(m.group(1)) if m else None
        if not info or info[0] not in ("UKC", "UKD", "UKE", "UKF", "UKG", "UKH", "UKI", "UKJ", "UKK", "UKL"): continue
        rid, county, lat, lon = info
        det = ""
        if slaughter:
            if r.get("Part_A__Section_I__Meat_of_domestic_ungulates", "").find("SH") >= 0 or r.get("Part_A__Section_III__Meat_of_farmed_game", "").find("SH") >= 0: det += "M"
            if r.get("Part_A__Section_II__Meat_from_poultry_and_lagomorphs", "").find("SH") >= 0: det += "A"
        for t in (("m",) if slaughter else ()) + (("l",) if dairy else ()):
            key = (t, clean(r["AppNo"]))
            if key in seen: continue
            name = clean(r["TradingName"])
            if not uk_entity(name): hidden[(rid, t)] = hidden.get((rid, t), 0) + 1; seen[key] = None; continue
            row = {"t": t, "n": title(name) if name == name.upper() else name, "c": title(r.get("Town", "")), "p": county, "d": det if t == "m" else "", "i": clean(r["AppNo"]), "r": rid}
            put_geo(row, (lat, lon), "GB"); seen[key] = row
    regions = {}; hid = {}
    for v in seen.values():
        if v: regions.setdefault(v.pop("r"), []).append(v)
    for (rid, t), n in hidden.items(): hid.setdefault(rid, {})[t] = n
    return {"regions": regions, "hidden": hid, "provs": {}, "asOf": datetime.date.today().isoformat(), "notes": {"file": urls[0].rsplit("/", 1)[-1]}}

# ---------------------------------------------------------------- ITALIA (Ministero della Salute, IODL 2.0)
IT_PAGE = "https://www.dati.salute.gov.it/it/dataset/stabilimenti-italiani-gli-alimenti-di-origine-animale/"
IT_PD = "https://www.dati.salute.gov.it/page-data/it/dataset/stabilimenti-italiani-gli-alimenti-di-origine-animale/page-data.json"
IT_REG = {"PIEMONTE": "PIE", "VALLE D'AOSTA": "VDA", "LIGURIA": "LIG", "LOMBARDIA": "LOM", "PROV. AUTON. BOLZANO": "TAA", "PROV. AUTON. TRENTO": "TAA", "VENETO": "VEN", "FRIULI VENEZIA GIULIA": "FVG", "EMILIA ROMAGNA": "EMR", "TOSCANA": "TOS", "UMBRIA": "UMB", "MARCHE": "MAR", "LAZIO": "LAZ", "ABRUZZO": "ABR", "MOLISE": "MOL", "CAMPANIA": "CAM", "PUGLIA": "PUG", "BASILICATA": "BAS", "CALABRIA": "CAL", "SICILIA": "SIC", "SARDEGNA": "SAR"}
IT_BIZ = re.compile(r"\b(srl|s r l|spa|s p a|snc|s n c|sas|s a s|ss|s s|scarl|s c a r l|scpa|soc|societa|cooperativa|coop|consorzio|f lli|fratelli|az agr|azienda|agricola|caseificio|latteria|macello|mattatoio|salumificio|prosciuttificio|industria|centro|gruppo|ditta|stabilimento|e figli|figli)\b", re.I)
IT_ALIAS = {"roma capitale": "roma", "reggio nell emilia": "reggio emilia", "reggio emilia": "reggio nell emilia", "corigliano rossano": "rossano", "lonato del garda": "lonato", "jesolo": "san michele al tagliamento", "ville d anaunia": "nanno", "borgo d anaunia": "castelfondo"}
def it_entity(name, cf):
    """Mostrar solo empresas: el codigo fiscal de 16 caracteres es el de una persona fisica (ditta individuale) y no se muestra. Sin codigo, se exige un termino empresarial en el nombre."""
    cf = (cf or "").strip()
    if len(cf) == 16: return False
    if re.fullmatch(r"\d{11}", cf): return True
    return bool(IT_BIZ.search(nrm(name)))
def it_fix(s):
    try: return s.encode("latin-1").decode("utf-8") if ("\u00c3" in s or "\u00c2" in s) else s       # el fichero trae algun nombre con la codificacion UTF-8 duplicada
    except Exception: return s
def it():
    o = opener(); page = json.loads(fetch(o, IT_PD)); node = page["result"]["data"]["allNodeDataset"]["nodes"][0]
    f = (node["relationships"].get("field_listafile") or [{}])[0].get("url", "")
    if not f.endswith(".csv"): raise ValueError("Salute: no encuentro el CSV de estabilimientos")
    txt = fetch(o, "https://www.dati.salute.gov.it" + f, t=240).lstrip("\ufeff")
    rows = list(csv.DictReader(io.StringIO(txt), delimiter=";"))
    if not rows or "codice_impianto_attivita" not in rows[0] or len(rows) < 20000: raise ValueError("Salute: columnas inesperadas")
    gt = zipped_text(fetch_bytes(o, GN_ZIP % "IT"), "IT.txt"); geo = {}; keys = {}; pname = {}
    for ln in gt.splitlines():
        c = ln.split("\t")
        if len(c) < 11: continue
        try: ll = (float(c[9]), float(c[10]))
        except ValueError: continue
        k = (c[6], gkey(c[2]))
        if k not in geo: geo[k] = ll; keys.setdefault(c[6], []).append(k[1])
        pname.setdefault(c[6], clean(c[5]))
    if len(geo) < 10000: raise ValueError("GeoNames IT: %d lugares" % len(geo))
    uniq = {}
    for (sg, nm), ll in geo.items(): uniq.setdefault(nm, []).append(ll)
    import difflib
    seen = {}; hidden = {}
    for r in rows:
        if r.get("stato_attivita") != "AUTORIZZATA": continue
        rid = IT_REG.get(clean(r.get("regione", "")).upper())
        if not rid: continue
        cls = r.get("classificazione_stabilimento", "")
        types = (["m"] if r.get("codice_impianto_attivita") == "SH" else []) + (["l"] if cls.startswith("9 ") else [])
        if not types: continue
        ident = clean(r.get("num_identificativo_produzione_commercializzazione", "")).replace("UE IT ", "")
        for t in types:
            key = (t, ident)
            if key in seen: continue
            name = it_fix(clean(r.get("ragione_sociale", ""))).strip(" \"'`")
            if not it_entity(name, r.get("cod_fiscale")): hidden.setdefault((rid, t), 0); hidden[(rid, t)] += 1; seen[key] = None; continue
            det = ""
            if t == "m":
                pr = r.get("prodotti_abilitati", "")
                if re.search(r"\bB=", pr): det += "B"
                if re.search(r"\bP=", pr): det += "P"
                if re.search(r"\bO=", pr): det += "O"
                if re.search(r"\bC=", pr): det += "C"
                if re.search(r"\bS=", pr): det += "E"
                if re.search(r"\bA=", pr): det += "A"
            town = it_fix(clean(r.get("comune", ""))); sig = clean(r.get("provincia", ""))
            row = {"t": t, "n": title(name) if name == name.upper() else name, "c": title(town), "p": pname.get(sig, sig), "d": det, "i": ident, "r": rid}
            k = (sig, gkey(town)); ll = geo.get(k)
            if not ll: ll = geo.get((sig, IT_ALIAS.get(k[1], k[1])))
            if not ll and k[1] in uniq and len(uniq[k[1]]) == 1: ll = uniq[k[1]][0]                  # nombre unico en toda Italia (p. ej. provincia nueva «Sud Sardegna» que GeoNames no conoce)
            if not ll:
                h = difflib.get_close_matches(k[1], keys.get(sig, []), n=1, cutoff=0.85)
                if h: ll = geo.get((sig, h[0]))
            put_geo(row, ll, "IT"); seen[key] = row
    regions = {}; hid = {}
    for v in seen.values():
        if v: regions.setdefault(v.pop("r"), []).append(v)
    for (rid, t), n in hidden.items(): hid.setdefault(rid, {})[t] = n
    return {"regions": regions, "hidden": hid, "provs": {}, "asOf": datetime.date.today().isoformat(), "notes": {"file": f.rsplit("/", 1)[-1]}}

# ---------------------------------------------------------------- POLONIA (GIW, Lista de establecimientos aprobados Reg. 853/2004)
PL_BASE = "https://zywnosc.wetgiw.gov.pl/spi/zatw/index.php?kodwoj=&kodpow=&szukanaNazwa=&szukanaMiejsc=&szukanyWni=&onpage=20&sekcja=%d&poprzedniaSekcja=%d&wyzn=0&gatunek=&kategoria=&lng=0&pagenbr=%d"
PL_PAGE = "https://www.wetgiw.gov.pl/handel-eksport-import/listy-zakladow"
PL_VOIV = {"02": "DS", "04": "KP", "06": "LU", "08": "LB", "10": "LD", "12": "MA", "14": "MZ", "16": "OP", "18": "PK", "20": "PD", "22": "PM", "24": "SL", "26": "SK", "28": "WN", "30": "WP", "32": "ZP"}
PL_LEGAL = re.compile(r"(?<![a-z])(sp ?z ?o ?o|spolka|sp ?[jkpc]|s ?a|s ?c|spoldzielnia|spoldz|sm|osm|zm|grupa|holding|gmbh|ltd|bv|srl|sas|kombinat|polska|poland)(?![a-z])", re.I)
def pl_entity(name):
    """Solo personas juridicas o sociedades (el nombre trae la forma: sp. z o.o., S.A., sp. j., spoldzielnia...); lo demas puede ser un autonomo (nombre y apellido) y solo se cuenta."""
    return bool(PL_LEGAL.search(re.sub(r"\s+", " ", nrm(name.replace("ł", "l").replace("Ł", "L")))))
def pl_name(name):
    """El registro mete a veces la direccion dentro del nombre: se corta en «ul.», en el codigo postal o en la coma que precede a una direccion con numero."""
    n = re.split(r"\s+(?i:ul|al|pl|os)\.?\s*[A-ZŁŚŻŹĆŃÓa-ząćęłńóśźż]|\s\d{2}\s?-\s?\d{3}\b", name)[0].strip(" ,;-")
    if "," in n:
        pre, post = n.split(",", 1)
        if re.search(r"\d", post) and pl_entity(pre): n = pre.strip()
    return n.strip(" ,;-") or name
def pl_rows(o, sec):
    out = []; page = 1; pages = 1
    while page <= pages:
        t = fetch(o, PL_BASE % (sec, sec, page), t=60)
        if page == 1:
            m = re.search(r"(\d+)/(\d+)", re.sub(r"<[^>]+>", " ", t[t.find("ilosc:"):][:400]))
            pages = int(m.group(2)) if m else 1
        for r in re.findall(r"<tr[^>]*>(.*?)</tr>", t, re.S):
            c = [re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", "", x))).strip() for x in re.findall(r"<td[^>]*>(.*?)</td>", r, re.S)]
            if len(c) >= 6 and re.fullmatch(r"\d{8}", c[1]): out.append(c)
        page += 1; time.sleep(0.4)
    return out
def pl():
    o = opener(); seen = {}; hidden = {}
    gn = geo_gn("PL")
    for sec in (2, 3, 4, 10):
        rows = pl_rows(o, sec)
        if len(rows) < {2: 300, 10: 100}.get(sec, 1): raise ValueError("GIW: seccion %d con solo %d filas" % (sec, len(rows)))
        for c in rows:
            wni, name, addr, kat, sp = c[1], pl_name(clean(c[2])), clean(c[3]), c[4], c[5]
            t = "l" if sec == 10 else ("m" if kat == "SH" else None)
            rid = PL_VOIV.get(wni[:2])
            if not t or not rid: continue
            key = (t, wni)
            if key in seen: continue
            if not pl_entity(name): hidden.setdefault((rid, t), 0); hidden[(rid, t)] += 1; seen[key] = None; continue
            m = re.match(r"^(\d\d-\d{3})\s+(.*)$", addr); cp = m.group(1) if m else ""; rest = m.group(2) if m else addr
            town = re.split(r"\s+(ul\.|al\.|pl\.|os\.)|\s\d", rest)[0].strip() if rest else ""
            det = "".join(sorted({{"S": "E"}.get(x, x) for x in sp if x in "BCOPSA"})) if t == "m" else ""
            row = {"t": t, "n": name if name != name.upper() else title(name), "c": title(town) if town == town.upper() else town, "p": "", "d": det, "i": wni, "r": rid}
            ll = gn[0].get(cp) or gn[0].get(cp.replace("-", ""))
            put_geo(row, ll, "PL"); seen[key] = row
    regions = {}; hid = {}
    for v in seen.values():
        if v: regions.setdefault(v.pop("r"), []).append(v)
    for (rid, t), n in hidden.items(): hid.setdefault(rid, {})[t] = n
    return {"regions": regions, "hidden": hid, "provs": {}, "asOf": datetime.date.today().isoformat(), "notes": {}}

# ---------------------------------------------------------------- IRLANDA (DAFM: Excel de establecimientos aprobados)
IE_PAGE = "https://www.gov.ie/en/department-of-agriculture-food-and-the-marine/publications/dafm-approved-establishments/"
# NUTS 2: Northern and Western (NW), Southern (SO), Eastern and Midland (EM)
IE_REG = {}
for _r, _cs in (("NW", "Cavan Donegal Leitrim Monaghan Sligo Galway Mayo Roscommon"), ("SO", "Clare Limerick Tipperary Carlow Kilkenny Waterford Wexford Cork Kerry"), ("EM", "Dublin Kildare Meath Wicklow Louth Laois Longford Offaly Westmeath")):
    for _c in _cs.split(): IE_REG[_c.lower()] = _r
IE_ADM2 = {"01": "carlow", "02": "cavan", "03": "clare", "04": "cork", "32": "cork", "06": "donegal", "10": "galway", "36": "galway", "11": "kerry", "12": "kildare", "13": "kilkenny", "14": "leitrim", "15": "laois", "18": "longford", "19": "louth", "20": "mayo",
           "21": "meath", "22": "monaghan", "23": "offaly", "24": "roscommon", "25": "sligo", "26": "tipperary", "29": "westmeath", "30": "wexford", "31": "wicklow", "33": "dublin", "34": "dublin", "35": "dublin", "39": "dublin", "42": "limerick", "44": "waterford"}
IE_PINNED = ["https://assets.gov.ie/static/documents/09fe3ad4/AllApprovedPlants_2026_1.xlsx", "https://assets.gov.ie/static/documents/09fe3ad4/AllApprovedPlants_2026_Formerly_LA_Plants_1.xlsx",
             "https://assets.gov.ie/static/documents/09fe3ad4/1._Milk_Dairy_Establishments_Registered_and_or_Approved_3rd_December_2026.xlsx"]       # enlaces de la pagina del DAFM a 14-12-2026
IE_LEGAL = (UK_LEGAL - {"partnership", "lp"}) | set("dac uc unlimited teo teoranta clg ulc".split())
def xlsx_rows(data):
    """Lee la primera hoja de un .xlsx solo con la libreria estandar (zip + xml): lista de filas, cada una lista de textos (o None)."""
    import zipfile, io, xml.etree.ElementTree as ET
    z = zipfile.ZipFile(io.BytesIO(data)); ns = {"m": "http://schemas.openxmlformats.org/spreadsheetml/2006/main"}
    ss = []
    if "xl/sharedStrings.xml" in z.namelist():
        for si in ET.fromstring(z.read("xl/sharedStrings.xml")).findall("m:si", ns): ss.append("".join(t.text or "" for t in si.iter("{%s}t" % ns["m"])))
    sheet = sorted(n for n in z.namelist() if re.match(r"xl/worksheets/sheet\d+\.xml$", n))[0]
    out = []
    for row in ET.fromstring(z.read(sheet)).iter("{%s}row" % ns["m"]):
        r = {}
        for c in row.findall("m:c", ns):
            col = re.match(r"[A-Z]+", c.get("r")).group(0); idx = 0
            for ch in col: idx = idx * 26 + ord(ch) - 64
            v = c.find("m:v", ns); t = c.get("t")
            if t == "s" and v is not None: val = ss[int(v.text)]
            elif t == "inlineStr": val = "".join(x.text or "" for x in c.iter("{%s}t" % ns["m"]))
            else: val = v.text if v is not None else None
            r[idx - 1] = val
        out.append([r.get(i) for i in range(max(r) + 1)] if r else [])
    return out
def ie_entity(name):
    n = nrm(re.split(r"\bt\s*/\s*a\b|\btrading as\b", name, flags=re.I)[0].replace("&", " and ").replace("/", " ")); toks = n.split()
    return any(t in IE_LEGAL or (t in UK_BIZ and t not in ("farm", "farms", "produce")) for t in toks)
def geo_ie_places():
    """GeoNames (CC BY 4.0), volcado de Irlanda: (condado, lugar) -> coordenadas y lugar -> lista de coordenadas."""
    txt = zipped_text(fetch_bytes(opener(), "https://download.geonames.org/export/dump/IE.zip"), "IE.txt"); by = {}; byname = {}
    for ln in txt.splitlines():
        c = ln.split("\t")
        if len(c) < 15 or c[6] != "P": continue
        try: ll = (float(c[4]), float(c[5]))
        except ValueError: continue
        for nm in (c[1], c[2]):
            k = gkey(nm)
            by.setdefault((IE_ADM2.get(c[11], ""), k), ll); byname.setdefault(k, []).append(ll)
    if len(by) < 5000: raise ValueError("GeoNames IE: %d lugares" % len(by))
    return by, byname
def ie():
    o = opener()
    try: urls = re.findall(r'https://assets\.gov\.ie/[^"\s<>]+?\.xlsx', fetch(o, IE_PAGE))
    except RuntimeError: urls = []                  # gov.ie bloquea a los robots (403): no se esquiva; se usan los enlaces fijados a mano, que el servidor de ficheros si sirve
    if not urls: urls = list(IE_PINNED)
    meat = [u for u in urls if "AllApprovedPlants" in u]; dairy = [u for u in urls if "Dairy" in u or "Milk" in u]
    if not meat or not dairy: raise ValueError("DAFM: no encuentro los Excel de carne y de lacteas en la pagina")
    by, byname = geo_ie_places(); seen = {}
    rk = {}
    for ln in zipped_text(fetch_bytes(o, GN_ZIP % "IE"), "IE.txt").splitlines():
        c = ln.split("\t")
        if len(c) >= 11:
            try: rk.setdefault(c[1].replace(" ", "").upper(), (float(c[9]), float(c[10])))
            except ValueError: pass
    hidden = {}; asof = datetime.date.today().isoformat()
    def add(t, num, name, town, county, det, alts=(), eir=""):
        cty = clean(county).lower().replace("co.", "").replace("county", "").strip(); rid = IE_REG.get(cty)
        if not rid: return
        key = (t, num)
        if key in seen: return
        if not ie_entity(name): hidden[(rid, t)] = hidden.get((rid, t), 0) + 1; seen[key] = None; return
        nm = clean(name); nm = nm if nm != nm.upper() else title(nm)
        ll = None
        for tw in (town,) + tuple(alts):
            ll = by.get((cty, gkey(tw)))
            if not ll and len(set(byname.get(gkey(tw), []))) == 1: ll = byname[gkey(tw)][0]
            if ll: break
        if not ll and eir: ll = rk.get(eir)
        row = {"t": t, "n": nm, "c": clean(town), "p": "", "d": det, "i": num, "r": rid}; put_geo(row, ll, "IE"); seen[key] = row
    n_m = 0
    for u in meat:
        rows = xlsx_rows(fetch_bytes(o, u)); hdr = next((i for i, r in enumerate(rows) if r and r[0] and "IE No" in str(r[0])), None)
        if hdr is None: raise ValueError("DAFM: formato inesperado en " + u[-40:])
        for r in rows[hdr + 1:]:
            if len(r) < 6 or not r[1] or not r[3]: continue
            sl = clean(r[5]).upper()
            if sl in ("", "N/A"): continue
            num = re.sub(r"\.0$", "", clean(r[0])); det = "".join(sorted({"S": "E"}.get(x, x) for x in re.findall(r"\b(B|O|P|A|C|S)\b", sl)))
            add("m", num, r[1], r[2] or "", r[3], det); n_m += 1
    if n_m < 30: raise ValueError("DAFM: solo %d filas de mataderos" % n_m)
    for u in dairy[:1]:
        rows = xlsx_rows(fetch_bytes(o, u)); hdr = next((i for i, r in enumerate(rows) if r and r[0] and "APP/REG" in str(r[0])), None)
        md = re.search(r"Updated\s+(\d\d)\.(\d\d)\.(\d\d)", " ".join(str(x) for r in rows[:4] for x in r if x))
        if md: asof = "20%s-%s-%s" % (md.group(3), md.group(2), md.group(1))
        if hdr is None: raise ValueError("DAFM: formato inesperado en " + u[-40:])
        for r in rows[hdr + 1:]:
            if len(r) < 8 or not r[0] or not r[1] or str(r[4] or "").strip() != "PP": continue
            ty = clean(r[7]).upper()
            if ty in ("MILK PURCHASER (NON PROCESSING)", "TRADER", "COLD STORE"): continue
            lines = [x.strip() for x in str(r[3] or "").split("\n") if x.strip()]
            cty = next((re.sub(r"^(co\.?|county)\s*", "", x, flags=re.I) for x in lines if re.match(r"^(co\.?|county)\s", x, re.I)), "")
            if not cty:
                for x in lines:
                    if x.lower() in IE_REG: cty = x; break
            ci = next((i for i, x in enumerate(lines) if re.match(r"^(co\.?|county)\s", x, re.I) or x.lower() in IE_REG), len(lines))
            pre = [x.strip(" ,") for x in lines[:ci] if not re.match(r"^[A-Z]\d{2}\s?[A-Z0-9]{4}$|^D6W", x.strip())]
            em = re.search(r"\b([ACDEFHKNPRTVWXY]\d{2}|D6W)\s?([0-9ACDEFHKNPRTVWXY]{4})\b", " ".join(lines).upper())
            town = pre[-1] if pre else (lines[0] if lines else "")
            add("l", clean(r[0]), r[1], town, cty, "", alts=tuple(reversed(pre[:-1])), eir=em.group(1) if em else "")
    regions = {}; hid = {}
    for v in seen.values():
        if v: regions.setdefault(v.pop("r"), []).append(v)
    for (rid, t), n in hidden.items(): hid.setdefault(rid, {})[t] = n
    return {"regions": regions, "hidden": hid, "provs": {}, "asOf": asof, "notes": {}}

# ---------------------------------------------------------------- AUSTRIA (VIS, Statistik Austria por encargo del Ministerio de Asuntos Sociales; listas en PDF actualizadas a diario)
AT_PAGE = "https://vis.statistik.at/zugelassene-betriebe/zugelassene-betriebe"
AT_PDF = "https://vis.statistik.at/fileadmin/ovis/pdf/%s.pdf"
AT_REG = {"burgenland": "B", "niederosterreich": "NO", "wien": "W", "karnten": "K", "steiermark": "ST", "oberosterreich": "OO", "salzburg": "S", "tirol": "T", "vorarlberg": "V"}
AT_LEGAL = set("gmbh gesmbh mbh og oeg kg keg ag se egen genossenschaft verein stiftung gesellschaft ug ltd srl spa sas sa bv nv kft doo sro gemeinde marktgemeinde bundeslehranstalt fachschule schule".split())
def at_entity(name):
    """Solo sociedades y entidades (GmbH, OG, KG, AG, eGen, asociaciones...); personas fisicas y e.U. (empresa individual) no se muestran, solo se cuentan."""
    s = clean(name).lower().replace("ö", "o").replace("ä", "a").replace("ü", "u")
    if re.search(r"(?<![a-z])e\.\s?u\b", s) or re.search(r"\bein?zelunternehm", s): return False
    if re.search(r"ges\.?\s?m\.?\s?b\.?\s?h|&\s?co\b|registrierte genossenschaft", s): return True
    return any(t in AT_LEGAL for t in re.findall(r"[a-z]+", s))
def at_bbox_rows(path):
    """pdftotext -bbox: las columnas del PDF van centradas, asi que se reconstruyen por posicion. Devuelve (n.o de aprobacion, nombre, direccion, categorias)."""
    import subprocess
    r = subprocess.run(["pdftotext", "-bbox", str(path), "-"], capture_output=True, text=True, timeout=300)
    if r.returncode != 0 or "<page" not in r.stdout: raise ValueError("pdftotext -bbox fallo: %s" % r.stderr[:100])
    out = []; hdr = None
    for pg in r.stdout.split("<page ")[1:]:
        ws = [(float(a), float(b), float(c), float(d), html.unescape(w)) for a, b, c, d, w in re.findall(r'<word xMin="([\d.]+)" yMin="([\d.]+)" xMax="([\d.]+)" yMax="([\d.]+)">([^<]*)</word>', pg)]
        def cen(label):
            c = [(w[0] + w[2]) / 2 for w in ws if w[4] == label and w[1] < 130]; return c[-1] if c else None
        cn, ca, cp, cc, cv, cact, cas = cen("Name"), cen("Adress"), cen("Products"), cen("Category"), cen("VIS"), cen("Activities"), cen("Associated")
        if cn and ca and cp and cc and cv and cact: hdr = (cn, ca, cp, cact, cc, cas or cc + 57, cv)
        if not hdr: continue
        cn, ca, cp, cact, cc, cas, cv = hdr
        bn = ((cv + cn) / 2, (cn + ca) / 2); ba = ((cn + ca) / 2, (ca + cp) / 2); bc = ((cact + cc) / 2, (cc + cas) / 2)
        body = [w for w in ws if w[1] > 105]; starts = sorted(w[1] for w in body if w[4] == "AT" and w[0] < 60)
        for i, y0 in enumerate(starts):
            y1 = starts[i + 1] if i + 1 < len(starts) else 1e9
            rw = [w for w in body if y0 - 1 <= w[1] < y1 - 1]
            num = " ".join(w[4] for w in sorted((w for w in rw if w[1] < y0 + 3 and w[0] < 115), key=lambda w: w[0]))
            def col(lo, hi):
                sel = [w for w in rw if lo <= (w[0] + w[2]) / 2 < hi]; sel.sort(key=lambda w: (round(w[1]), w[0])); return " ".join(w[4] for w in sel)
            out.append((num, col(*bn), col(*ba), col(*bc)))
    return out
def at():
    o = opener(); tmp = Path(tempfile.mkdtemp(prefix="at-"))
    zip_ = zipped_text(fetch_bytes(o, GN_ZIP % "AT"), "AT.txt"); pc = {}
    for ln in zip_.splitlines():
        c = ln.split("\t")
        if len(c) < 11: continue
        try: pc.setdefault(c[1], []).append((AT_REG.get(gkey(c[3]).replace(" ", "")), float(c[9]), float(c[10]), gkey(c[2])))
        except ValueError: pass
    if len(pc) < 1000: raise ValueError("GeoNames AT: %d codigos postales" % len(pc))
    seen = {}; hidden = {}; n_m = 0
    for code, t, cat in (("I21", "m", "SH"), ("II22", "m", "SH"), ("IX29", "l", "PP")):
        f = tmp / (code + ".pdf"); f.write_bytes(fetch_bytes(o, AT_PDF % code)); rows = at_bbox_rows(f)
        if len(rows) < 80: raise ValueError("VIS %s: solo %d filas" % (code, len(rows)))
        for num, name, addr, cats in rows:
            if not re.search(r"\b%s\b" % cat, cats): continue
            m = re.findall(r"\b([1-9]\d{3})\s+(\S.*)$", addr)
            if not m: continue
            zc, town = m[-1]; opts = pc.get(zc)
            if not opts: continue
            tk = gkey(town); best = next((x for x in opts if x[3] == tk), None) or opts[0]; rid = best[0]
            if not rid: continue
            key = (t, num)
            if key in seen: continue
            if t == "m": n_m += 1
            if not at_entity(name): hidden[(rid, t)] = hidden.get((rid, t), 0) + 1; seen[key] = None; continue
            nm = clean(name); nm = nm if nm != nm.upper() else title(nm)
            row = {"t": t, "n": nm, "c": clean(town), "p": "", "d": "", "i": num.replace("AT ", "").replace(" EU", "").replace(" ", ""), "r": rid}; put_geo(row, (best[1], best[2]), "AT"); seen[key] = row
    if n_m < 500: raise ValueError("VIS: solo %d mataderos" % n_m)
    regions = {}; hid = {}
    for v in seen.values():
        if v: regions.setdefault(v.pop("r"), []).append(v)
    for (rid, t), n in hidden.items(): hid.setdefault(rid, {})[t] = n
    return {"regions": regions, "hidden": hid, "provs": {}, "asOf": datetime.date.today().isoformat(), "notes": {}}

# ---------------------------------------------------------------- CROACIA (Ministerio de Agricultura, registro de objetos aprobados; un .xls por seccion)
HR_PAGE = "https://veterinarstvo.mps.hr/hr/naslovna/hrana-zivotinjskog-podrijetla-food-of-animal-origin/upisnici-objekata-u-poslovanju-s-hranom-zivotinjskog-podrijetla-svi-objekti-establishments-deal/upisnik-odobrenih-objekata-u-poslovanju-s-hranom-zivotinjskog-podrijetla/"
HR_REG = {"bjelovarsko": "HR02", "virovitičko": "HR02", "virovitisko": "HR02", "požeško": "HR02", "pozesko": "HR02", "brodsko": "HR02", "osječko": "HR02", "osjecko": "HR02", "vukovarsko": "HR02", "karlovačka": "HR02", "karlovacka": "HR02", "sisačko": "HR02", "sisacko": "HR02",
          "primorsko": "HR03", "ličko": "HR03", "licko": "HR03", "zadarska": "HR03", "šibensko": "HR03", "sibensko": "HR03", "splitsko": "HR03", "istarska": "HR03", "dubrovačko": "HR03", "dubrovacko": "HR03",
          "grad": "HR05", "međimurska": "HR06", "medimurska": "HR06", "varaždinska": "HR06", "varazdinska": "HR06", "koprivničko": "HR06", "koprivnicko": "HR06", "krapinsko": "HR06", "zagrebačka": "HR06", "zagrebacka": "HR06"}
HR_LEGAL = re.compile(r"(?<![a-zčćžšđ])(d\.\s?o\.\s?o\.?|j\.\s?d\.\s?o\.\s?o\.?|d\.\s?d\.?|k\.\s?d\.?|zadruga|ustanova|udruga|d\.\s?n\.?)(?![a-zčćžšđ])", re.I)
HR_PERSON = re.compile(r"(?<![a-zčćžšđ])(opg|obrt|vl\.|vlasnik|j\.t\.d|obrta|obrtnik)(?![a-zčćžšđ])", re.I)
def hr_entity(name):
    """Solo sociedades (d.o.o., d.d., j.d.o.o., cooperativas...); obrt, OPG y 'vl. <persona>' son autonomos o explotaciones familiares: se cuentan, no se muestran."""
    s = clean(name)
    return bool(HR_LEGAL.search(s)) and not HR_PERSON.search(s)
def hr():
    import xlrd
    o = opener(); page = fetch_bytes(o, HR_PAGE).decode("utf-8", "replace"); pick = {}
    for m in re.finditer(r'href="(/media/[a-z0-9]+/(\d{2})-(\d{2})-(\d{4})-sekcija-(i|ii|ix)\.xls)"', page):
        d = m.group(4) + m.group(3) + m.group(2)
        if m.group(5) not in pick or d > pick[m.group(5)][0]: pick[m.group(5)] = (d, m.group(1))
    if set(pick) != {"i", "ii", "ix"}: raise ValueError("HR: faltan enlaces de seccion: %s" % sorted(pick))
    zip_ = zipped_text(fetch_bytes(o, GN_ZIP % "HR"), "HR.txt"); pc = {}; pn = {}
    for ln in zip_.splitlines():
        c = ln.split("\t")
        if len(c) >= 11:
            try: pc.setdefault(c[1], (float(c[9]), float(c[10]))); pn.setdefault(gkey(c[2]), (float(c[9]), float(c[10])))
            except ValueError: pass
    if len(pc) < 200: raise ValueError("GeoNames HR: %d codigos postales" % len(pc))
    seen = {}; hidden = {}; n_m = 0
    for sec, t, cats in (("i", "m", "SH"), ("ii", "m", "SH"), ("ix", "l", "PP")):
        wb = xlrd.open_workbook(file_contents=fetch_bytes(o, "https://veterinarstvo.mps.hr" + pick[sec][1])); sh = wb.sheet_by_index(0); n = 0
        for r in range(5, sh.nrows):
            v = [clean(str(sh.cell_value(r, c))) for c in range(min(sh.ncols, 10))]
            if len(v) < 9 or not v[1]: continue
            if not re.search(r"(?<![A-Z])%s(?![A-Z])" % cats, v[8]): continue
            num = re.sub(r"\.0$", "", v[1]); key = (t, num)
            if key in seen: continue
            rid = HR_REG.get(re.split(r"[\s-]", v[5].lower())[0].strip()) if v[5] else None
            m = re.match(r"(.*?),?\s*(\d{5})$", v[4]); town = clean(m.group(1)) if m else clean(v[4]); zc = m.group(2) if m else ""
            if not rid: continue
            n += 1
            if t == "m": n_m += 1
            if not hr_entity(v[2]): hidden[(rid, t)] = hidden.get((rid, t), 0) + 1; seen[key] = None; continue
            nm = v[2] if v[2] != v[2].upper() else title(v[2])
            row = {"t": t, "n": nm, "c": town, "p": "", "d": "", "i": num, "r": rid}; put_geo(row, pn.get(gkey(town)) or pc.get(zc), "HR"); seen[key] = row
        if n < 20: raise ValueError("HR seccion %s: solo %d filas" % (sec, n))
    if n_m < 80: raise ValueError("HR: solo %d mataderos" % n_m)
    regions = {}; hid = {}
    for v in seen.values():
        if v: regions.setdefault(v.pop("r"), []).append(v)
    for (rid, t), n in hidden.items(): hid.setdefault(rid, {})[t] = n
    asof = max(x[0] for x in pick.values()); asof = "%s-%s-%s" % (asof[:4], asof[4:6], asof[6:])
    return {"regions": regions, "hidden": hid, "provs": {}, "asOf": asof, "notes": {}}

# ---------------------------------------------------------------- FINLANDIA (Ruokavirasto: listas de establecimientos aprobados en Excel)
FI_PAGE = "https://www.ruokavirasto.fi/en/foodstuffs/food-sector/setting-up-a-food-business/make-an-announcement-of-a-food-business-or-apply-for-an-approval/approved-establishments/"
FI_BASE = "https://www.ruokavirasto.fi/globalassets/yritykset/elintarvikeala/toiminnan-aloittaminen/elintarvikehuoneistot/"
FI_REG = {"Uusimaa": "FI1B", "Southwest Finland": "FI1C", "Kanta-Häme": "FI1C", "Päijänne Tavastia": "FI1C", "Kymenlaakso": "FI1C", "South Karelia": "FI1C",
          "Satakunta": "FI19", "Pirkanmaa": "FI19", "Central Finland Region": "FI19", "South Ostrobothnia Region": "FI19", "Ostrobothnia Region": "FI19", "Central Ostrobothnia Region": "FI19",
          "Southern Savonia": "FI1D", "Northern Savo": "FI1D", "North Karelia": "FI1D", "Kainuu": "FI1D", "North Ostrobothnia Region": "FI1D", "Lapland": "FI1D"}
FI_LEGAL = set("oy oyj ab abp osk osuuskunta ltd gmbh as aps ry säätiö kommandiittiyhtiö".split()) - {"kommandiittiyhtiö"}
def fi_entity(name):
    """Solo sociedades (Oy, Oyj, Ab, cooperativas, asociaciones...); Tmi (toiminimi, empresario individual), Ky (sociedad en comandita) y nombres de persona se cuentan, no se muestran."""
    s = clean(name).lower()
    if re.search(r"(?<![a-zåäö])(tmi|toiminimi|ky|kb|firma)(?![a-zåäö])", s): return False
    return any(t in FI_LEGAL for t in re.findall(r"[a-zåäö]+", s))
def fi():
    import xlrd, openpyxl
    o = opener(); zip_ = zipped_text(fetch_bytes(o, GN_ZIP % "FI"), "FI.txt"); pc = {}
    for ln in zip_.splitlines():
        c = ln.split("\t")
        if len(c) >= 11:
            try: pc.setdefault(c[1], (FI_REG.get(c[3]), float(c[9]), float(c[10])))
            except ValueError: pass
    if len(pc) < 1500: raise ValueError("GeoNames FI: %d codigos postales" % len(pc))
    def rid_of(zc):
        zc = re.sub(r"\.0$", "", clean(str(zc or ""))).zfill(5); h = pc.get(zc)
        if zc.startswith("22") and len(zc) == 5 and "22000" <= zc <= "22999": return "FI20", (h[1:] if h else None)
        return (h[0], h[1:]) if h and h[0] else (None, None)
    seen = {}; hidden = {}; n_m = 0; dates = []
    meat = xlrd.open_workbook(file_contents=fetch_bytes(o, FI_BASE + "liha-alan_laitokset.xls")); sh = meat.sheet_by_name("Laitoslista")
    try:
        sc = meat.sheet_by_index(2); dates.append(xlrd.xldate_as_datetime(float(sc.cell_value(1, 2)), meat.datemode).date().isoformat())
    except Exception: pass
    for r in range(3, sh.nrows):
        v = [sh.cell_value(r, c) for c in range(min(sh.ncols, 28))]
        if not clean(str(v[1])) or not clean(str(v[0])): continue
        if not any(clean(str(x)).lower() == "x" for x in v[5:14]): continue
        num = re.sub(r"\.0$", "", clean(str(v[0]))); key = ("m", num)
        rid, ll = rid_of(v[26])
        if not rid or key in seen: continue
        n_m += 1; name = clean(str(v[1]))
        if not fi_entity(name): hidden[(rid, "m")] = hidden.get((rid, "m"), 0) + 1; seen[key] = None; continue
        row = {"t": "m", "n": name, "c": clean(str(v[27])) or clean(str(v[2])), "p": "", "d": "", "i": num, "r": rid}; put_geo(row, ll, "FI"); seen[key] = row
    wb = openpyxl.load_workbook(io.BytesIO(fetch_bytes(o, FI_BASE + "maitoalanlaitokset.xlsx")), read_only=True, data_only=True); n_l = 0
    try:
        for rr in wb["Etusivu "].iter_rows(values_only=True):
            for x in rr:
                if isinstance(x, datetime.datetime): dates.append(x.date().isoformat())
    except KeyError: pass
    for i, rr in enumerate(wb["Laitoslista"].iter_rows(min_row=5, values_only=True)):
        if not rr or rr[0] is None or rr[1] is None: continue
        num = re.sub(r"\.0$", "", clean(str(rr[0]))); key = ("l", num); name = clean(str(rr[1]))
        if key in seen or not re.match(r"^\d+$", num): continue
        rid, ll = rid_of(rr[9])
        if not rid: continue
        n_l += 1
        if not fi_entity(name): hidden[(rid, "l")] = hidden.get((rid, "l"), 0) + 1; seen[key] = None; continue
        row = {"t": "l", "n": name, "c": clean(str(rr[10] or "")), "p": "", "d": "", "i": num, "r": rid}; put_geo(row, ll, "FI"); seen[key] = row
    if n_m < 30 or n_l < 50: raise ValueError("FI: solo %d mataderos y %d lacteas" % (n_m, n_l))
    regions = {}; hid = {}
    for v in seen.values():
        if v: regions.setdefault(v.pop("r"), []).append(v)
    for (rid, t), n in hidden.items(): hid.setdefault(rid, {})[t] = n
    return {"regions": regions, "hidden": hid, "provs": {}, "asOf": max(dates) if dates else datetime.date.today().isoformat(), "notes": {}}

# ---------------------------------------------------------------- COORDENADAS (posicion aproximada: centro del municipio o del codigo postal)
CENSUS_GAZ = "https://www2.census.gov/geo/docs/maps-data/data/gazetteer/%d_Gazetteer/%d_Gaz_place_national.zip"
GN_ZIP = "https://download.geonames.org/export/zip/%s.zip"
BBOX = {"US": (17.5, 72.0, -180.0, -64.5), "ES": (27.0, 44.2, -19.0, 5.0), "FR": (41.0, 51.5, -5.6, 10.0), "IT": (35.3, 47.2, 6.4, 19.0), "GB": (49.8, 61.0, -8.8, 2.0), "PL": (48.9, 55.0, 14.0, 24.3), "IE": (51.3, 55.5, -10.8, -5.9), "AT": (46.3, 49.1, 9.5, 17.2), "HR": (42.3, 46.6, 13.4, 19.5), "FI": (59.7, 70.2, 19.0, 31.7)}
def in_bbox(cc, lat, lon): b = BBOX[cc]; return b[0] <= lat <= b[1] and (b[2] <= lon <= b[3] or (cc == "US" and lon >= 172.0))
def gkey(s):
    k = nrm(s)
    for a, b in ((" st ", " saint "), (" ste ", " sainte "), (" mt ", " mount "), (" ft ", " fort ")): k = (" " + k + " ").replace(a, b).strip()
    return re.sub(r"^(st|ste|mt|ft) ", lambda m: {"st": "saint", "ste": "sainte", "mt": "mount", "ft": "fort"}[m.group(1)] + " ", k)
def zipped_text(data, name_suffix):
    import zipfile
    z = zipfile.ZipFile(io.BytesIO(data)); n = next((x for x in z.namelist() if x.endswith(name_suffix)), None)
    if not n: raise ValueError("zip sin %s" % name_suffix)
    return z.read(n).decode("utf-8", "replace")
US_LSAD = {"city", "town", "village", "cdp", "borough", "municipality", "township", "plantation", "comunidad", "zona urbana", "urbana", "metropolitan government", "unified government", "consolidated government", "city and borough", "balance"}
def geo_us():
    o = opener(); data = None
    for y in (datetime.date.today().year, datetime.date.today().year - 1, datetime.date.today().year - 2):
        try: data = fetch_bytes(o, CENSUS_GAZ % (y, y)); break
        except Exception: continue
    if not data: raise ValueError("Censo: no encuentro el gazetteer de lugares")
    g = {}; lines = zipped_text(data, ".txt").splitlines()
    sep = "|" if "|" in lines[0] else "\t"; hdr = [h.strip() for h in lines[0].split(sep)]      # el Censo ha cambiado de separador y de columnas entre anos: se lee por nombre
    try: iu, inm, ila, ilo = hdr.index("USPS"), hdr.index("NAME"), hdr.index("INTPTLAT"), hdr.index("INTPTLONG")
    except ValueError: raise ValueError("Censo: columnas inesperadas %r" % hdr[:6])
    for ln in lines[1:]:
        c = ln.split(sep)
        if len(c) <= max(iu, inm, ila, ilo): continue
        try: lat, lon = float(c[ila]), float(c[ilo])
        except ValueError: continue
        words = c[inm].split()
        if len(words) > 1 and words[-1].lower() in US_LSAD: words.pop()                  # solo una palabra de tipo: "Salt Lake City city" -> "Salt Lake City"
        g.setdefault((c[iu].strip(), gkey(" ".join(words))), (lat, lon))
        while len(words) > 1 and words[-1].lower() in US_LSAD: words.pop()
        g.setdefault((c[iu].strip(), gkey(" ".join(words))), (lat, lon))
    if len(g) < 10000: raise ValueError("Censo: gazetteer demasiado pequeno (%d)" % len(g))
    return g
US_BORO = {"brooklyn": "new york", "bronx": "new york", "queens": "new york", "staten island": "new york", "manhattan": "new york", "flushing": "new york", "jamaica": "new york"}
def geo_gn_places(cc):
    """GeoNames: (estado/provincia, lugar) -> coordenadas; incluye localidades sin personalidad municipal que no estan en el Censo."""
    txt = zipped_text(fetch_bytes(opener(), GN_ZIP % cc), cc + ".txt"); g = {}
    for ln in txt.splitlines():
        c = ln.split("\t")
        if len(c) < 11: continue
        try: g.setdefault((c[4], gkey(c[2])), (float(c[9]), float(c[10])))
        except ValueError: continue
    return g
def us_place(gz, gz2, keys, st, city):
    """Busca el lugar con variantes (sufijo de estado, Twp, punto, barrios de Nueva York) y, si no, el mas parecido del MISMO estado (corte alto)."""
    import difflib
    base = gkey(city); cands = [base]
    cands.append(re.sub(r"\s+%s$" % st.lower(), "", base))
    cands.append(re.sub(r"\b(twp|township|town of|city of|village of)\b", " ", base).strip())
    cands.append(re.sub(r"\s+(city|town|village)$", "", base))
    if base in US_BORO: cands.append(US_BORO[base])
    cands.append(base.replace(" and ", " & ")); cands.append(re.sub(r"[^a-z ]", "", base))
    for k in cands:
        k = re.sub(r"\s+", " ", k).strip()
        for g in (gz, gz2):
            if (st, k) in g: return g[(st, k)]
    h = difflib.get_close_matches(cands[1] or base, sorted(keys.get(st, ())), n=1, cutoff=0.9)
    if h: return gz.get((st, h[0])) or gz2.get((st, h[0]))
    return None
def geo_gn(cc):
    """GeoNames (CC BY 4.0): codigos postales -> lugar y coordenadas. Devuelve (por_cp, por_lugar[(provincia o departamento, lugar)], claves por provincia para coincidencia aproximada)."""
    txt = zipped_text(fetch_bytes(opener(), GN_ZIP % cc), cc + ".txt")
    by_cp, by_place, keys = {}, {}, {}
    for ln in txt.splitlines():
        c = ln.split("\t")
        if len(c) < 11: continue
        try: lat, lon = float(c[9]), float(c[10])
        except ValueError: continue
        cp = c[1].replace(" ", ""); by_cp.setdefault(cp, (lat, lon))
        pk = cp[:2] if cc == "ES" else c[6]                                       # ES: provincia = prefijo del CP; FR: codigo de departamento
        names = [c[2], re.sub(r"\s*\([^)]*\)", "", c[2])] + ([c[7]] if cc == "ES" else [])          # ES: tambien el municipio (columna 8: «Guitiriz» para «Guitiriz (Casco Urbano)»)
        for part in [x for n in names for x in [n] + n.split("/") if x.strip()]:        # «Alicante/Alacant»: se indexan los dos nombres
            k = gkey(part)
            if (pk, k) not in by_place: by_place[(pk, k)] = (lat, lon); keys.setdefault(pk, []).append(k)
    if len(by_cp) < 5000: raise ValueError("GeoNames %s: %d codigos postales" % (cc, len(by_cp)))
    return by_cp, by_place, keys
ART = r"(el|la|los|las|l[´'’]|a|o|as|os|els|les|sa|es)"
def es_place(gn, prov_name, town):
    by_cp, by_place, keys = gn; pn = es_prov_num(prov_name)
    if pn is None: return None
    pk = "%02d" % pn; base = clean(town); cands = [base] + [x.strip() for x in re.split(r"[/]", base) if x.strip()]
    m = re.match(r"^(.*?)\s*\(" + ART + r"\)$", base, re.I) or re.match(r"^(.*),\s*" + ART + "$", base, re.I)
    if m:
        art = m.group(2).replace("´", "'").replace("’", "'"); cands.insert(0, art + ("" if art.endswith("'") else " ") + m.group(1))
    for cnd in cands:
        k = gkey(cnd)
        if (pk, k) in by_place: return by_place[(pk, k)]
    import difflib
    for cnd in cands:
        hit = difflib.get_close_matches(gkey(cnd), keys.get(pk, []), n=1, cutoff=0.88)
        if hit: return by_place[(pk, hit[0])]
    return None
def put_geo(row, ll, cc):
    if ll and in_bbox(cc, ll[0], ll[1]): row["g"] = [round(ll[0], 2), round(ll[1], 2)]

# ---------------------------------------------------------------- salida
SRC = {"US": {"id": "usda_fsis_mpi", "url": US_PAGE, "name": "USDA FSIS, Meat, Poultry and Egg Product Inspection Directory"},
       "ES": {"id": "aesan_rgseaa", "url": ES_FORM, "name": "AESAN, Registro General Sanitario de Empresas Alimentarias (RGSEAA); MAPA, SILUM (alimentación animal)", "url2": SILUM},
       "FR": {"id": "dgal_agrements", "url": FR_PAGE, "name": "Ministère de l'Agriculture (DGAL), listes des établissements agréés CE"},
       "PL": {"id": "giw_zaklady_zatwierdzone", "url": PL_PAGE, "name": "Główny Inspektorat Weterynarii, Wykaz zakładów zatwierdzonych (Reg. 853/2004)"},
       "IE": {"id": "dafm_approved_establishments", "url": IE_PAGE, "name": "Department of Agriculture, Food and the Marine (DAFM), Approved Establishments"},
       "AT": {"id": "vis_zugelassene_betriebe", "url": AT_PAGE, "name": "Sozialministerium / Statistik Austria, VIS: zugelassene Betriebe (Sektionen I, II und IX)"},
       "HR": {"id": "mps_upisnik_odobrenih_objekata", "url": HR_PAGE, "name": "Ministarstvo poljoprivrede, Uprava za veterinarstvo i sigurnost hrane: Upisnik odobrenih objekata u poslovanju s hranom životinjskog podrijetla"},
       "FI": {"id": "ruokavirasto_hyvaksytyt_laitokset", "url": FI_PAGE, "name": "Ruokavirasto (Finnish Food Authority), Approved establishments: meat and milk"},
       "IT": {"id": "salute_stabilimenti_poa", "url": IT_PAGE, "name": "Ministero della Salute, Stabilimenti italiani per gli alimenti di origine animale (IODL 2.0)"},
       "UK": {"id": "fsa_approved_establishments", "url": UK_PAGE, "name": "Food Standards Agency, Approved Establishments (England and Wales)"}}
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
        geo = {r["t"] + r["i"]: r["g"] for r in rows if r.get("g")}
        hid = res["hidden"].get(rid, {})
        files[rid] = {"schemaVersion": 1, "country": cc, "region": rid, "updatedAt": now, "asOf": res["asOf"], "source": SRC[cc]["id"], "provinces": provs, "counts": cnt,
                      "hidden": {t: hid[t] for t in TYPES if hid.get(t)}, "rows": arr}
        if geo: files[rid]["geo"] = geo; files[rid]["geoMissing"] = len(rows) - len(geo)
        idx[rid] = {"counts": cnt, "hidden": sum(hid.values())}
    return files, idx
def add_changes(out, cc, files, now):
    """Altas y bajas: compara cada region con su fichero anterior y acumula los cambios (12 meses, max. 300) en files[rid]["changes"] = [fecha, a|b, tipo, nombre, localidad, n.o registro].
    Si cambian mas del 30 % de las filas (cambio de formato de la fuente, no de empresas) no se anota nada: esa ejecucion solo renueva la referencia."""
    day = now[:10]; limit = (datetime.datetime.strptime(day, "%Y-%m-%d") - datetime.timedelta(days=366)).strftime("%Y-%m-%d")
    for rid, f in files.items():
        try: old = json.loads((out / ("%s-%s.json" % (cc, rid))).read_text(encoding="utf-8"))
        except Exception: continue
        hist = [c for c in old.get("changes", []) if c[0] >= limit]
        o = {(r[3], r[5]): r for r in old.get("rows", [])}; n = {(r[3], r[5]): r for r in f["rows"]}
        add = [k for k in n if k not in o]; rem = [k for k in o if k not in n]
        if o and (len(add) + len(rem)) <= 0.3 * max(len(o), len(n)):
            for k in add: hist.append([day, "a", k[0], n[k][0], n[k][1], k[1]])
            for k in rem: hist.append([day, "b", k[0], o[k][0], o[k][1], k[1]])
        hist.sort(key=lambda c: c[0], reverse=True)
        if hist: f["changes"] = hist[:300]
def write_search(out, now):
    """data/companies/search.json: indice de nombres para el buscador global (se descarga solo cuando alguien escribe). Fila: [nombre, municipio, pais, region, tipo, provincia]."""
    rows = []
    for f in sorted(out.glob("[A-Z][A-Z]-*.json")):
        try: d = json.loads(f.read_text(encoding="utf-8"))
        except Exception: continue
        for r in d.get("rows", []): rows.append([r[0], r[1], d["country"], d["region"], r[3], d["provinces"][r[2] - 1] if r[2] else ""])
    if rows: (out / "search.json").write_text(json.dumps({"schemaVersion": 1, "generatedAt": now, "e": rows}, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
def main():
    a = sys.argv[1:]
    def opt(k, d=None): return a[a.index(k) + 1] if k in a else d
    only = (opt("--only") or "US,ES,FR,UK,IT,PL,IE,AT,HR,FI").split(","); out = Path(opt("--out") or ROOT / "data" / "companies"); out.mkdir(parents=True, exist_ok=True)
    now = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    try: index = json.loads((out / "index.json").read_text())
    except Exception: index = {}
    index.setdefault("countries", {}); ok = 0
    for cc in only:
        try:
            if cc == "ES" and opt("--es-raw"): res = json.loads(Path(opt("--es-raw")).read_text())     # descarga guardada antes (solo para pruebas locales)
            if cc == "ES" and opt("--es-raw"):
                gn = geo_gn("ES")                                            # vuelve a buscar solo las posiciones que faltan
                for rows in res["regions"].values():
                    for r in rows:
                        if "g" not in r and r["t"] != "p": put_geo(r, es_place(gn, r["p"], r["c"]), "ES")
            else: res = {"US": lambda: us(opt("--us-csv"), opt("--us-ims"), opt("--us-feed"), out), "ES": lambda: es(int(opt("--es-max-pages", "400"))), "FR": fr, "UK": uk, "IT": it, "PL": pl, "IE": ie, "AT": at, "HR": hr, "FI": fi}[cc]()
            if opt("--save-raw"): Path(opt("--save-raw") + "." + cc).write_text(json.dumps(res, ensure_ascii=False))
            files, idx = pack(cc, res, now)
            tot = sum(f["counts"]["m"] for f in files.values())
            # el control de "descarga a medias" cuenta tambien los ocultos por privacidad: ocultar autonomos no es una descarga incompleta
            found = tot + sum(h.get("m", 0) for h in res["hidden"].values())
            prev = index["countries"].get(cc, {}).get("found") or index["countries"].get(cc, {}).get("slaughter") or 0
            if found < MIN[cc]: raise ValueError("%s: solo %d mataderos encontrados (minimo %d)" % (cc, found, MIN[cc]))
            if prev and found < prev * KEEP_RATIO: raise ValueError("%s: %d mataderos frente a %d de antes" % (cc, found, prev))
            add_changes(out, cc, files, now)
            for old in out.glob(cc + "-*.json"): old.unlink()
            for rid, f in files.items(): (out / ("%s-%s.json" % (cc, rid))).write_text(json.dumps(f, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
            index["countries"][cc] = {"updatedAt": now, "asOf": res["asOf"], "source": SRC[cc]["id"], "slaughter": tot, "found": found, "dairies": sum(f["counts"]["l"] for f in files.values()), "feedMills": sum(f["counts"]["p"] for f in files.values()), "regions": idx}
            print("%s: %d regiones, mataderos %d, lacteas %d, piensos %d, ocultos %d" % (cc, len(files), tot, index["countries"][cc]["dairies"], index["countries"][cc]["feedMills"], sum(v["hidden"] for v in idx.values()))); ok += 1
        except Exception as e:
            print("AVISO %s: %s (se conservan los datos anteriores)" % (cc, e))
            prev_err = index["countries"].get(cc, {}).get("lastError") or {}
            index["countries"].setdefault(cc, {})["lastError"] = {"at": now, "msg": str(e)[:200], "count": int(prev_err.get("count", 1 if prev_err else 0)) + 1}      # fallos seguidos: se reinicia solo al volver a publicar el pais
            if index["countries"][cc]["lastError"]["count"] >= 2: print("::error title=Directorio de empresas %s::%d ejecuciones seguidas sin poder actualizar (%s)" % (cc, index["countries"][cc]["lastError"]["count"], str(e)[:120]))
    index.update({"schemaVersion": 1, "generatedAt": now, "sources": SRC})
    write_search(out, now)
    (out / "index.json").write_text(json.dumps(index, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    if any((v.get("lastError") or {}).get("count", 0) >= 2 for v in index["countries"].values()): return 1          # dos fallos seguidos: la ejecucion queda en rojo (los datos buenos se publican igualmente)
    return 0 if ok or not only else 1
if __name__ == "__main__": sys.exit(main())
