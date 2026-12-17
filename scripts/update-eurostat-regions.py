#!/usr/bin/env python3
"""Datos agrarios por region (Espana, Francia, Italia, Alemania, Paises Bajos, Austria, Belgica, Dinamarca y Polonia) desde Eurostat, para las paginas de region.
Salida: data/eu-regions-es.json, -fr.json, -it.json, -de.json, -nl.json, -at.json, -be.json, -dk.json, -pl.json, -pt.json, -ie.json, -ch.json (una region por comunidad, region, provincia o Land).
Datasets (todos por region NUTS, reutilizacion con cita de la fuente):
  aact_eaa01_r  cuentas economicas de la agricultura (millones EUR, precios corrientes)
  apro_cpshr    cultivos: superficie y produccion
  apro_mt_ls_r  efectivos ganaderos (miles de cabezas)
  agr_r_milkpr  leche de vaca en granja (miles de t)
  ef_m_farmleg  estructura de las explotaciones (censo agrario 2010-2023): explotaciones, SAU, UGM, UTA, produccion estandar
  ef_m_farmang  jefes de explotacion por edad y sexo (explotaciones), NUTS 2
Una region se calcula asi: si Eurostat publica el codigo NUTS de la region, se usa tal cual; si no, se suman sus NUTS 2 y solo cuando estan todos (nunca se rellena un hueco).
Uso: python3 scripts/update-eurostat-regions.py [--outdir data]"""
import datetime, json, sys, urllib.parse, urllib.request
from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]
API = "https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/"
Y0 = 2000
# region -> (NUTS de la propia region o None, [NUTS 2 hijos])
ES = {"GA": ("ES11", ["ES11"]), "AS": ("ES12", ["ES12"]), "CB": ("ES13", ["ES13"]), "PV": ("ES21", ["ES21"]), "NC": ("ES22", ["ES22"]), "RI": ("ES23", ["ES23"]), "AR": ("ES24", ["ES24"]), "MD": ("ES30", ["ES30"]), "CL": ("ES41", ["ES41"]), "CM": ("ES42", ["ES42"]), "EX": ("ES43", ["ES43"]), "CT": ("ES51", ["ES51"]), "VC": ("ES52", ["ES52"]), "IB": ("ES53", ["ES53"]), "AN": ("ES61", ["ES61"]), "MC": ("ES62", ["ES62"]), "CN": ("ES70", ["ES70"])}
FR = {"IDF": ("FR1", ["FR10"]), "CVL": ("FRB", ["FRB0"]), "BFC": ("FRC", ["FRC1", "FRC2"]), "NOR": ("FRD", ["FRD1", "FRD2"]), "HDF": ("FRE", ["FRE1", "FRE2"]), "GES": ("FRF", ["FRF1", "FRF2", "FRF3"]), "PDL": ("FRG", ["FRG0"]), "BRE": ("FRH", ["FRH0"]), "NAQ": ("FRI", ["FRI1", "FRI2", "FRI3"]), "OCC": ("FRJ", ["FRJ1", "FRJ2"]), "ARA": ("FRK", ["FRK1", "FRK2"]), "PAC": ("FRL", ["FRL0"]), "COR": ("FRM", ["FRM0"])}
IT = {"PIE": ("ITC1", ["ITC1"]), "VDA": ("ITC2", ["ITC2"]), "LIG": ("ITC3", ["ITC3"]), "LOM": ("ITC4", ["ITC4"]), "ABR": ("ITF1", ["ITF1"]), "MOL": ("ITF2", ["ITF2"]), "CAM": ("ITF3", ["ITF3"]), "PUG": ("ITF4", ["ITF4"]), "BAS": ("ITF5", ["ITF5"]), "CAL": ("ITF6", ["ITF6"]), "SIC": ("ITG1", ["ITG1"]), "SAR": ("ITG2", ["ITG2"]), "TAA": (None, ["ITH1", "ITH2"]), "VEN": ("ITH3", ["ITH3"]), "FVG": ("ITH4", ["ITH4"]), "EMR": ("ITH5", ["ITH5"]), "TOS": ("ITI1", ["ITI1"]), "UMB": ("ITI2", ["ITI2"]), "MAR": ("ITI3", ["ITI3"]), "LAZ": ("ITI4", ["ITI4"])}
DE = {"BW": ("DE1", ["DE11", "DE12", "DE13", "DE14"]), "BY": ("DE2", ["DE21", "DE22", "DE23", "DE24", "DE25", "DE26", "DE27"]), "BE": ("DE3", ["DE30"]), "BB": ("DE4", ["DE40"]), "HB": ("DE5", ["DE50"]), "HH": ("DE6", ["DE60"]), "HE": ("DE7", ["DE71", "DE72", "DE73"]), "MV": ("DE8", ["DE80"]), "NI": ("DE9", ["DE91", "DE92", "DE93", "DE94"]), "NW": ("DEA", ["DEA1", "DEA2", "DEA3", "DEA4", "DEA5"]), "RP": ("DEB", ["DEB1", "DEB2", "DEB3"]), "SL": ("DEC", ["DEC0"]), "SN": ("DED", ["DED2", "DED4", "DED5"]), "ST": ("DEE", ["DEE0"]), "SH": ("DEF", ["DEF0"]), "TH": ("DEG", ["DEG0"])}
NL = {"GR": ("NL11", ["NL11"]), "FR": ("NL12", ["NL12"]), "DR": ("NL13", ["NL13"]), "OV": ("NL21", ["NL21"]), "GE": ("NL22", ["NL22"]), "FL": ("NL23", ["NL23"]), "UT": ("NL31", ["NL31"]), "NH": ("NL32", ["NL32"]), "ZH": ("NL33", ["NL33"]), "ZE": ("NL34", ["NL34"]), "NB": ("NL41", ["NL41"]), "LI": ("NL42", ["NL42"])}
AT = {"B": ("AT11", ["AT11"]), "NO": ("AT12", ["AT12"]), "W": ("AT13", ["AT13"]), "K": ("AT21", ["AT21"]), "ST": ("AT22", ["AT22"]), "OO": ("AT31", ["AT31"]), "S": ("AT32", ["AT32"]), "T": ("AT33", ["AT33"]), "V": ("AT34", ["AT34"])}
# Belgica: 11 provincias (NUTS 2; Bruselas-Capital es una region propia). Dinamarca: 5 regiones (NUTS 2).
BE = {"BRU": ("BE10", ["BE10"]), "VAN": ("BE21", ["BE21"]), "VLI": ("BE22", ["BE22"]), "VOV": ("BE23", ["BE23"]), "VBR": ("BE24", ["BE24"]), "VWV": ("BE25", ["BE25"]),
      "WBR": ("BE31", ["BE31"]), "WHT": ("BE32", ["BE32"]), "WLG": ("BE33", ["BE33"]), "WLX": ("BE34", ["BE34"]), "WNA": ("BE35", ["BE35"])}
DK = {"HOV": ("DK01", ["DK01"]), "SJA": ("DK02", ["DK02"]), "SYD": ("DK03", ["DK03"]), "MID": ("DK04", ["DK04"]), "NJY": ("DK05", ["DK05"])}
# Polonia: 16 voivodias. Mazowieckie = PL9 (NUTS 1), que Eurostat parte en dos NUTS 2 (PL91 Warszawski stoleczny y PL92 Mazowiecki regionalny): se usa PL9 o, si falta, la suma de ambos.
PL = {"MA": ("PL21", ["PL21"]), "SL": ("PL22", ["PL22"]), "WP": ("PL41", ["PL41"]), "ZP": ("PL42", ["PL42"]), "LB": ("PL43", ["PL43"]), "DS": ("PL51", ["PL51"]), "OP": ("PL52", ["PL52"]), "KP": ("PL61", ["PL61"]),
      "WN": ("PL62", ["PL62"]), "PM": ("PL63", ["PL63"]), "LD": ("PL71", ["PL71"]), "SK": ("PL72", ["PL72"]), "LU": ("PL81", ["PL81"]), "PK": ("PL82", ["PL82"]), "PD": ("PL84", ["PL84"]), "MZ": ("PL9", ["PL91", "PL92"])}
# Portugal (7 regiones NUTS 2, Azores y Madeira incluidas), Irlanda (3 regiones NUTS 2: la division NUTS 2021) y Suiza (7 grandes regiones, NUTS 2).
# Irlanda y Suiza: Eurostat no publica todos los cuadros por region para ellas; se escribe lo que haya y lo que falte queda como hueco (nunca se rellena).
PT = {"NOR": ("PT11", ["PT11"]), "ALG": ("PT15", ["PT15"]), "CEN": ("PT16", ["PT16"]), "LIS": ("PT17", ["PT17"]), "ALE": ("PT18", ["PT18"]), "AZO": ("PT20", ["PT20"]), "MAD": ("PT30", ["PT30"])}
IE = {"NW": ("IE04", ["IE04"]), "SO": ("IE05", ["IE05"]), "EM": ("IE06", ["IE06"])}
CH = {"LEM": ("CH01", ["CH01"]), "MIT": ("CH02", ["CH02"]), "NWS": ("CH03", ["CH03"]), "ZUR": ("CH04", ["CH04"]), "OST": ("CH05", ["CH05"]), "ZEN": ("CH06", ["CH06"]), "TIC": ("CH07", ["CH07"])}
EL = {"ATT": ("EL30", ["EL30"]), "NAE": ("EL41", ["EL41"]), "SAE": ("EL42", ["EL42"]), "KRI": ("EL43", ["EL43"]), "EMT": ("EL51", ["EL51"]), "KMA": ("EL52", ["EL52"]), "DMA": ("EL53", ["EL53"]), "IPE": ("EL54", ["EL54"]), "THS": ("EL61", ["EL61"]), "ION": ("EL62", ["EL62"]), "WGR": ("EL63", ["EL63"]), "CGR": ("EL64", ["EL64"]), "PEL": ("EL65", ["EL65"])}
# Finlandia (5), Bulgaria (6), Croacia (4), Lituania (2) y Eslovaquia (4): regiones NUTS 2 (division 2021); el identificador es el propio codigo NUTS.
FI = {k: (k, [k]) for k in ("FI19", "FI1B", "FI1C", "FI1D", "FI20")}
BG = {k: (k, [k]) for k in ("BG31", "BG32", "BG33", "BG34", "BG41", "BG42")}
HR = {k: (k, [k]) for k in ("HR02", "HR03", "HR05", "HR06")}
LT = {k: (k, [k]) for k in ("LT01", "LT02")}
SK = {k: (k, [k]) for k in ("SK01", "SK02", "SK03", "SK04")}
# Chequia (8), Hungria (8), Rumania (8), Suecia (8) y Eslovenia (2): regiones NUTS 2 (division 2021). Estonia y Letonia son una sola region NUTS 2: no tienen mapa.
CZ = {k: (k, [k]) for k in ("CZ01", "CZ02", "CZ03", "CZ04", "CZ05", "CZ06", "CZ07", "CZ08")}
HU = {k: (k, [k]) for k in ("HU11", "HU12", "HU21", "HU22", "HU23", "HU31", "HU32", "HU33")}
RO = {k: (k, [k]) for k in ("RO11", "RO12", "RO21", "RO22", "RO31", "RO32", "RO41", "RO42")}
SE = {k: (k, [k]) for k in ("SE11", "SE12", "SE21", "SE22", "SE23", "SE31", "SE32", "SE33")}
SI = {k: (k, [k]) for k in ("SI03", "SI04")}
# Reino Unido: las 12 regiones NUTS 1 (9 de Inglaterra, Gales, Escocia, Irlanda del Norte). Eurostat dejo de recibir datos del Reino Unido tras el Brexit:
# lo que hay llega como mucho a 2019-2020 y la pagina lo dice; no se rellena nada.
UK = {k: (k, [k]) for k in ("UKC", "UKD", "UKE", "UKF", "UKG", "UKH", "UKI", "UKJ", "UKK", "UKL", "UKM", "UKN")}   # solo el codigo NUTS 1 (con sus NUTS 2 la consulta excede el limite de la API)
MIN_OK = {"ie": 0.0, "ch": 0.0, "uk": 0.0, "lt": 0.0, "fi": 0.0, "hr": 0.0, "bg": 0.0, "sk": 0.0, "cz": 0.0, "hu": 0.0, "ro": 0.0, "se": 0.0, "si": 0.0}  # fraccion minima de regiones con datos completos; en el resto 0,9
# Puntos de la fuente descartados por error evidente. Gelderland y Flevoland (NL) tienen la produccion de patata de 2022 intercambiada en Eurostat
# (807 y 255 mil t frente a ~260 y ~790 en los demas anios; la suma de ambas es normal): rendimiento de 128 y 14 t/ha. Se descarta la produccion de ese anio, no se corrige.
EXCLUDE = {("NL", "GE", "R1000", 2022), ("NL", "FL", "R1000", 2022)}
COUNTRIES = {"es": ES, "fr": FR, "it": IT, "de": DE, "nl": NL, "at": AT, "be": BE, "dk": DK, "pl": PL, "pt": PT, "ie": IE, "ch": CH, "el": EL, "fi": FI, "bg": BG, "hr": HR, "lt": LT, "sk": SK, "cz": CZ, "hu": HU, "ro": RO, "se": SE, "si": SI, "uk": UK}
EAA = ["AM180000", "AM160000", "AM100000", "AM110000", "AM120000", "AM010000", "AM020000", "AM030000", "AM040000", "AM050000", "AM060000", "AM064000", "AM065000", "AM070000", "AM080000", "AM111000", "AM112000", "AM114000", "AM115000", "AM121000", "AM122000",
       "AM200000", "AM206000", "AM203000", "AM202000", "AM260000", "AM280000", "AM310000", "AM320000", "AM330000", "AM370000"]
CROPS = ["UAA", "ARA", "J0000", "C0000", "C1110", "C1120", "C1200", "C1300", "C1400", "C1500", "R1000", "R2000", "I1110", "I1120", "I1130", "P0000", "G3000", "F0000", "T0000", "W1000", "O1000"]
STRUC = ["AR_THS_HA", "MAR_THS_HA", "HPRD_HUMD_EU_THS_T"]
ANIMALS = ["A2000", "A2300F", "A2300G", "A3100", "A4100", "A4200"]
MGR_AGES = ["TOTAL", "Y_LT25", "Y25-34", "Y35-39", "Y40-44", "Y35-44", "Y45-54", "Y55-64", "Y_GE65"]   # Eurostat parte 35-44 en 35-39 y 40-44 desde 2016
FARMTYPES = ["TOTAL", "FT1", "FT2", "FT3", "FT4", "FT5", "FT6", "FT7", "FT8", "FT9"]
LOG = []
def log(*a):
    s = " ".join(str(x) for x in a); LOG.append(s); print(s, flush=True)
def fetch(ds, **flt):
    pairs = [("lang", "EN"), ("format", "JSON")]
    for k, v in flt.items():
        for x in (v if isinstance(v, (list, tuple)) else [v]): pairs.append((k, x))
    url = API + ds + "?" + urllib.parse.urlencode(pairs)
    last = None
    for i in range(3):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "DehesaIndex"}), timeout=180) as r: return json.load(r)
        except urllib.error.HTTPError as e:
            if e.code == 404: return None  # seleccion sin datos
            last = e
        except Exception as e: last = e
    raise RuntimeError("%s: %s" % (ds, last))
def cells(j):
    """(dict dimension->codigo, valor) de una respuesta JSON-stat."""
    if not j or not j.get("value"): return
    ids, size = j["id"], j["size"]; cat = {}
    for d in ids:
        c = j["dimension"][d]["category"]["index"]
        cat[d] = [k for k, _ in sorted(c.items(), key=lambda kv: kv[1])] if isinstance(c, dict) else list(c)
    for key, v in j["value"].items():
        i = int(key); co = {}
        for d, s in zip(reversed(ids), reversed(size)): co[d] = cat[d][i % s]; i //= s
        if v is not None: yield co, float(v)
def collect(j, keyf):
    """{(clave, geo): {anio: valor}}"""
    out = {}
    for co, v in cells(j):
        try: y = int(co["time"])
        except Exception: continue
        out.setdefault((keyf(co), co["geo"]), {})[y] = v
    return out
def region_series(table, key, spec, ymin=Y0):
    """Serie de una region: NUTS propio si existe; si no, suma de los NUTS 2 solo cuando estan todos ese anio."""
    own, kids = spec; s = table.get((key, own)) if own else None
    res = {}
    if s:
        for y, v in s.items():
            if y >= ymin: res[y] = v
    ch = [table.get((key, k)) for k in kids]
    if all(ch):
        for y in set.intersection(*[set(c) for c in ch]):
            if y >= ymin and y not in res: res[y] = sum(c[y] for c in ch)
    return [[y, round(res[y], 3)] for y in sorted(res)]
def geos(reg):
    g = set()
    for own, kids in reg.values():
        if own: g.add(own)
        g.update(kids)
    return sorted(g)
EAA_UPDATED = {}
def build(cc, reg):
    G = geos(reg); out = {r: {"nuts": ([s[0]] if s[0] else []) + s[1]} for r, s in reg.items()}
    j = fetch("aact_eaa01_r", am_item=EAA, indic_agr="PRD_BP", unit="MIO_EUR", geo=G); t = collect(j, lambda c: c["am_item"])
    if isinstance(j, dict) and j.get("updated"): EAA_UPDATED[cc] = j["updated"]   # edicion de Eurostat de las cuentas regionales (el contrato la compara con la del total nacional)
    for r, s in reg.items():
        if cc == "bg": break   # Bulgaria: las cuentas regionales en «EUR» de Eurostat doblan el total nacional (cifras en leva, 1,956 por euro): no se publican
        for it in EAA:
            p = region_series(t, it, s)
            if p: out[r].setdefault("eaa", {})[it] = p
    # indices de volumen y de precio nominal frente al ano anterior (aact_eaa05_r, n-1 = 100). Un indice no se suma: solo la region con codigo propio o con un unico NUTS 2
    try:
        j = fetch("aact_eaa05_r", am_item=["AM180000", "AM100000", "AM130000"], p_adj=["VOL", "NP"], indic_agr="PRD_BP", unit="I_N_1", geo=G); t = collect(j, lambda c: (c["am_item"], c["p_adj"]))
        for r, s in reg.items():
            if cc == "bg": break
            code = s[0] or (s[1][0] if len(s[1]) == 1 else None)
            if not code: continue
            for it in ("AM180000", "AM100000", "AM130000"):
                for pa in ("VOL", "NP"):
                    ser = t.get(((it, pa), code))
                    if ser: out[r].setdefault("eaaIdx", {})[it + "_" + pa] = [[y, round(v, 2)] for y, v in sorted(ser.items()) if y >= Y0]
    except Exception as e: log(cc, "aact_eaa05_r", repr(e)[:200])
    j = fetch("apro_cpshr", crops=CROPS, strucpro=STRUC, geo=G); t = collect(j, lambda c: (c["crops"], c["strucpro"]))
    for r, s in reg.items():
        for cr in CROPS:
            a = region_series(t, (cr, "AR_THS_HA"), s) or region_series(t, (cr, "MAR_THS_HA"), s); pr = region_series(t, (cr, "HPRD_HUMD_EU_THS_T"), s)
            if pr and (cc.upper(), r, cr) in {x[:3] for x in EXCLUDE}:
                n0 = len(pr); pr = [q for q in pr if (cc.upper(), r, cr, q[0]) not in EXCLUDE]
                if len(pr) != n0: log(cc, r, cr, "produccion descartada por error evidente de la fuente")
            if a or pr: out[r].setdefault("crops", {})[cr] = {k: v for k, v in (("area", a), ("prod", pr)) if v}
    j = fetch("apro_mt_ls_r", animals=ANIMALS, unit="THS_HD", geo=G); t = collect(j, lambda c: c["animals"])
    for r, s in reg.items():
        for an in ANIMALS:
            p = region_series(t, an, s)
            if p: out[r].setdefault("animals", {})[an] = p
    j = fetch("agr_r_milkpr", milkitem="PRO", dairyprod="D1110A", geo=G); t = collect(j, lambda c: "milk")
    for r, s in reg.items():
        p = region_series(t, "milk", s)
        if p: out[r]["milk"] = p
    # estructura: solo hay NUTS 2 (se suman los hijos)
    kids = sorted({k for s in reg.values() for k in s[1]})
    j = fetch("ef_m_farmleg", statinfo="TOTAL", leg_form="TOTAL", so_eur="TOTAL", uaarea="TOTAL", farmtype=FARMTYPES, unit=["HLD", "HA", "EUR", "LSU", "AWU"], geo=kids)
    t = collect(j, lambda c: (c["farmtype"], c["unit"]))
    for r, s in reg.items():
        farms = {}
        for ft in FARMTYPES:
            for un in ("HLD", "HA", "EUR", "LSU", "AWU"):
                p = region_series(t, (ft, un), (None, s[1]), ymin=2000)
                for y, v in p: farms.setdefault(ft, {}).setdefault(str(y), {})[un] = v
        if farms.get("TOTAL"): out[r]["farms"] = farms
    # edad y sexo de los jefes de explotacion (ef_m_farmang, NUTS 2; explotaciones). Se suman los NUTS 2 de la region solo si estan todos (region_series)
    try:
        j = fetch("ef_m_farmang", statinfo="TOTAL", sex=["T", "F"], age=MGR_AGES, so_eur="TOTAL", uaarea="TOTAL", unit="HLD", geo=kids)
        t = collect(j, lambda c: (c["sex"], c["age"]))
        for r, s in reg.items():
            mg = {}
            for sx, ages in (("T", MGR_AGES), ("F", ["TOTAL"])):
                for ag in ages:
                    for y, v in region_series(t, (sx, ag), (None, s[1]), ymin=2000): mg.setdefault(str(y), {})[ag if sx == "T" else "F"] = v
            mg = {y: v for y, v in mg.items() if v.get("TOTAL")}
            if mg: out[r]["managers"] = mg
    except Exception as e: log(cc, "ef_m_farmang", repr(e)[:200])
    for r in out:
        log(cc, r, {k: (len(v) if hasattr(v, "__len__") else 1) for k, v in out[r].items() if k != "nuts"})
    return out
def main():
    args = sys.argv[1:]; outdir = ROOT / "data"
    if "--outdir" in args: outdir = Path(args[args.index("--outdir") + 1])
    rc = 0
    only = args[args.index("--only") + 1].split(",") if "--only" in args else None
    for cc, reg in COUNTRIES.items():
        if only and cc not in only: continue
        try:
            out = build(cc, reg)
            ok = sum(1 for v in out.values() if v.get("eaa") and v.get("crops") and v.get("animals"))
            if not any(v.get("eaa") or v.get("crops") or v.get("animals") or v.get("milk") or v.get("farms") for v in out.values()): print("SIN DATOS", cc, "(Eurostat no publica nada por region para este pais; no se escribe fichero)"); LOG.append("sin datos " + cc); continue
            if ok < len(reg) * MIN_OK.get(cc, 0.9): raise ValueError("%s: solo %d de %d regiones con datos completos" % (cc.upper(), ok, len(reg)))
        except Exception as e:
            print("FALLO", cc, repr(e)); rc = 1; continue
        doc = {"schemaVersion": 1, "generatedAt": datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"), "country": cc.upper(),
               "source": {"name": "Eurostat (aact_eaa01_r, aact_eaa05_r, apro_cpshr, apro_mt_ls_r, agr_r_milkpr, ef_m_farmleg, ef_m_farmang)", "url": "https://ec.europa.eu/eurostat/", "license": "Eurostat reuse policy (Commission Decision 2011/833/EU)"},
               "units": {"eaa": "EUR million, current prices", "eaaIdx": "index, previous year = 100 (VOL volume, NP nominal price)", "area": "thousand ha", "prod": "thousand t", "animals": "thousand head", "milk": "thousand t", "HLD": "holdings", "HA": "ha", "EUR": "EUR standard output", "LSU": "livestock units", "AWU": "annual work units", "managers": "holdings by age band of the manager (TOTAL, Y_*) and holdings managed by women (F)"},
               "regions": out}
        if EAA_UPDATED.get(cc): doc["eurostatUpdated"] = {"eaa01_r": EAA_UPDATED[cc]}
        p = outdir / ("eu-regions-%s.json" % cc)
        p.write_text(json.dumps(doc, ensure_ascii=False, separators=(",", ":")), encoding="utf-8"); log("escrito", p.name, p.stat().st_size // 1024, "KB")
    (outdir / "eu-regions-log.txt").write_text("\n".join(LOG[-200:]) + "\n", encoding="utf-8")
    if not only and "--outdir" not in args:   # comparacion de regiones entre paises (index.json derivado de los ficheros recien escritos)
        import importlib.util
        sp = importlib.util.spec_from_file_location("regions_eaa_compare", Path(__file__).resolve().parent / "build-regions-eaa-compare.py"); mod = importlib.util.module_from_spec(sp); sp.loader.exec_module(mod)
        rc = mod.main() or rc
    return rc
if __name__ == "__main__": sys.exit(main())
