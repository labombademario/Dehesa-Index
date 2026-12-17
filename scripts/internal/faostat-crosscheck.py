#!/usr/bin/env python3
"""USO INTERNO. Contrasta nuestras estadisticas anuales por pais con FAOSTAT (Production_Crops_Livestock, bulk oficial).
No escribe nada en data/ ni se publica: solo saca un informe de discrepancias. Las condiciones de la FAO (CC BY 4.0 + clausula de no promocion
comercial) no permiten usar sus cifras en el sitio; aqui solo se comparan. Uso:
  python3 scripts/internal/faostat-crosscheck.py --faostat RUTA/Production_Crops_Livestock_E_All_Data_(Normalized).csv [--out /tmp/fao/report]"""
import csv, glob, json, re, statistics, sys, argparse
from pathlib import Path
ROOT = Path(__file__).resolve().parents[2]
ap = argparse.ArgumentParser(); ap.add_argument("--faostat", required=True); ap.add_argument("--out", default="/tmp/fao/report"); a = ap.parse_args()
OUT = Path(a.out); OUT.mkdir(parents=True, exist_ok=True)
# (clave, codigo FAO item) y elementos: prod 5510 (t), area 5312 (ha), head 5111 (An)
FAO_ITEMS = {"wheat": 15, "rice": 27, "barley": 44, "maize": 56, "rye": 71, "oats": 75, "potatoes": 116, "sugarbeet": 157, "soya": 236, "olives": 260,
             "sunflower": 267, "rapeseed": 270, "tomatoes": 388, "apples": 515, "pears": 521, "grapes": 560, "cattle": 866, "cattle_meat": 867, "cow_milk": 882, "sheep": 976,
             "sheep_meat": 977, "goats": 1016, "pigs": 1034, "pig_meat": 1035, "chicken_meat": 1058, "eggs": 1062, "honey": 1182}
ELEM = {5510: "prod", 5312: "area", 5111: "head"}
CODE2ITEM = {v: k for k, v in FAO_ITEMS.items()}
AREAS = {"AT": "Austria", "BE": "Belgium", "BG": "Bulgaria", "HR": "Croatia", "CY": "Cyprus", "CZ": "Czechia", "DK": "Denmark", "EE": "Estonia", "FI": "Finland", "FR": "France",
         "DE": "Germany", "EL": "Greece", "GR": "Greece", "HU": "Hungary", "IE": "Ireland", "IT": "Italy", "LV": "Latvia", "LT": "Lithuania", "LU": "Luxembourg", "MT": "Malta",
         "NL": "Netherlands (Kingdom of the)", "PL": "Poland", "PT": "Portugal", "RO": "Romania", "SK": "Slovakia", "SI": "Slovenia", "ES": "Spain", "SE": "Sweden",
         "UK": "United Kingdom of Great Britain and Northern Ireland", "GB": "United Kingdom of Great Britain and Northern Ireland", "US": "United States of America", "CA": "Canada", "AU": "Australia",
         "AR": "Argentina", "CL": "Chile", "UY": "Uruguay", "CH": "Switzerland", "NO": "Norway", "MX": "Mexico", "BR": "Brazil", "NZ": "New Zealand", "TR": "Türkiye", "UA": "Ukraine"}
# 1) subconjunto FAO
cache = OUT / "fao-subset.json"
if cache.exists(): FAO = json.load(open(cache))
else:
    FAO = {}
    with open(a.faostat, encoding="latin-1") as fh:
        r = csv.reader(fh); next(r)
        for row in r:
            try: ic = int(row[3]); ec = int(row[6])
            except ValueError: continue
            if ic not in CODE2ITEM or ec not in ELEM or row[11] == "": continue
            if ec == 5111 and ic not in (866, 976, 1016, 1034): continue
            if ec == 5312 and ic >= 800: continue
            if ec == 5510 and ic in (866, 976, 1016, 1034): continue
            unit = row[10]; v = float(row[11]); v *= 1000 if unit.startswith("1000") else 1
            FAO.setdefault("%s|%s|%s" % (row[2], CODE2ITEM[ic], ELEM[ec]), {})[row[9]] = [v, row[12]]
    json.dump(FAO, open(cache, "w"))
# 2) reglas para nuestras series (etiquetas en ingles y algunas en español)
BAD = re.compile(r"raisins|class i|births|delivered to dairies|drom|guadeloupe|martinique|mayotte|guyane|r[ée]union|hauts de france|nouvelle aquitaine|east midlands|eastern|north east|north west|south east|south west|west midlands|yorkshire|corse|bretagne|normandie|occitanie|grand est|hauts-de-france|île-de-france|ile-de-france|centre-val|bourgogne|auvergne|pays de la loire|nouvelle-aquitaine|provence|wales|scotland|england|northern ireland|starch|ware potatoes|durum|soft wheat|common wheat|grapes for wine|fruits, berries|rape, turnip rape, sunflower|rape and turnip rape, sunflower|cereals|oilseeds|total|indica|japonica|long grain|medium grain|round grain|husked|milled|organic|export|import|stock|value|price|region|variet|seed\b(?!.*sunflower)|per head|feed|consumption|balance|slaughter weight|yield|share|index|per cent|%|organico|ecol|zone|farm|holding|irrigat|under glass|greenhouse|protected|nurser|processing|ending|beginning|wine:|vineyard|spring|winter|seedling|silage|forage|green|fodder|mixture|maslin|temporary|permanent|dessert|table|cold|frozen|fresh weight of|dry weight", re.I)
CROPS = [("wheat", r"^(wheat and spelt|wheat|winter wheat and spelt)\b|: wheat\b|wheat, "), ("barley", r"^barley\b|: barley\b|barley,"), ("maize", r"^grain maize|maize \(grain|: grain maize|: maize\b|^maize\b|corn for grain|maiz grano|maíz grano"),
         ("rye", r"^rye\b|: rye\b"), ("oats", r"^oats\b|: oats\b"), ("rice", r"^rice\b|: rice\b|paddy"), ("rapeseed", r"\brape\b|rapeseed|canola|colza"), ("sunflower", r"sunflower"), ("soya", r"soya|soy bean|soybean"),
         ("potatoes", r"potato"), ("sugarbeet", r"sugar beet|sugarbeet"), ("olives", r"^olives|: olives|olive production"), ("grapes", r"grapes for wine|^grapes\b"), ("apples", r"^apples?\b|apple production|: apples"),
         ("pears", r"^pears?\b|pear production|: pears"), ("tomatoes", r"^tomato|: tomato"), ("honey", r"honey")]
LIVE = [("cow_milk", r"cows' milk|cow milk|raw cow|milk, cow|cattle milk"), ("eggs", r"^(consumption )?eggs|hen eggs|egg production"), ("pig_meat", r"pig meat|pork production|pigmeat"), ("cattle_meat", r"beef and veal|cattle meat|bovine meat"),
        ("chicken_meat", r"poultry meat|chicken meat"), ("sheep_meat", r"sheep meat|lamb and mutton"),
        ("cattle", r"^live bovine animals$|^cattle\b.*(head|stock)|livestock: cattle"), ("pigs", r"^live swine, domestic species$|livestock: pigs|total pigs"), ("sheep", r"^sheep$|^live sheep$"), ("goats", r"^goats$|^live goats$")]
def measure(l, u):
    if re.search(r"area|superficie|ha\b", l) and u in ("ha", "1000 ha"): return "area"
    if re.search(r"production|produc|harvest|output|crop", l) and u in ("t", "1000 t", "kt", "Mt", "tonnes", "1,000 t"): return "prod"
    if u in ("head", "1,000 head", "1000 head", "thousand head", "heads"): return "head"
    return None
FACT = {"t": 1, "1000 t": 1e3, "kt": 1e3, "1,000 t": 1e3, "tonnes": 1, "Mt": 1e6, "ha": 1, "1000 ha": 1e3, "head": 1, "heads": 1, "1,000 head": 1e3, "1000 head": 1e3, "thousand head": 1e3}
rows = []; unmatched = 0; seen = set()
for f in sorted(glob.glob(str(ROOT / "data" / "*-stats.json"))):
    try: d = json.load(open(f))
    except Exception: continue
    cs = d.get("countries") if isinstance(d, dict) else None
    if not isinstance(cs, dict): continue
    for cc, v in cs.items():
        if cc not in AREAS or not isinstance(v, dict): continue
        for s in v.get("series", []) or []:
            if s.get("frequency") != "annual" or s["id"] in seen: continue
            lab = (s.get("label") or "").strip(); l = lab.lower(); u = s.get("unit")
            if u not in FACT or BAD.search(l): continue
            if Path(f).name in ("france-saa-stats.json", "uk-stats.json") and not re.search(r"france|united kingdom", l): continue
            m = measure(l, u)
            if not m: continue
            crop = None
            for k, rx in (CROPS if m != "head" else []) + LIVE + (CROPS if False else []):
                if re.search(rx, l): crop = k; break
            if m == "head" and crop not in ("cattle", "pigs", "sheep", "goats"): continue
            if crop in ("cattle", "pigs", "sheep", "goats") and m != "head": continue
            if m == "area" and crop in ("honey", "cow_milk", "eggs", "pig_meat", "cattle_meat", "chicken_meat", "sheep_meat"): continue
            if not crop: continue
            key = "%s|%s|%s" % (AREAS[cc], crop, m)
            if key not in FAO: continue
            seen.add(s["id"])
            pts = {str(p[0])[:4]: p[1] for p in s["points"] if p[1] is not None and re.match(r"^\d{4}$", str(p[0])[:4])}
            rows.append({"file": Path(f).name, "cc": cc, "id": s["id"], "label": lab[:100], "crop": crop, "m": m, "f": FACT[u], "pts": pts, "fao": FAO[key]})
# 3) comparacion: ultimos 5 años comunes
res = []
for r in rows:
    com = sorted(set(r["pts"]) & set(r["fao"]))[-5:]
    if not com: res.append(dict(r, status="sin años comunes", ratios=[])); continue
    rat = []
    for y in com:
        fv = r["fao"][y][0]
        if fv: rat.append((y, r["pts"][y] * r["f"] / fv, r["fao"][y][1]))
    res.append(dict(r, status="ok", ratios=rat))
def med(r): return statistics.median([x[1] for x in r["ratios"]]) if r["ratios"] else None
for r in res: r["med"] = med(r)
def cls(r):
    if r["med"] is None: return "sin datos"
    d = abs(r["med"] - 1)
    return "coincide (<=2%)" if d <= .02 else "cerca (2-10%)" if d <= .10 else "difiere (10-30%)" if d <= .30 else "muy distinto (>30%)"
import collections
C = collections.Counter(cls(r) for r in res)
with open(OUT / "discrepancias.csv", "w", newline="") as fh:
    w = csv.writer(fh); w.writerow(["fichero", "pais", "id", "etiqueta", "producto", "medida", "clase", "mediana nuestro/FAO", "detalle años (año:ratio:flag FAO)"])
    for r in sorted(res, key=lambda r: -abs((r["med"] or 1) - 1)):
        w.writerow([r["file"], r["cc"], r["id"], r["label"], r["crop"], r["m"], cls(r), "" if r["med"] is None else round(r["med"], 4), "; ".join("%s:%.3f:%s" % (y, x, fl) for y, x, fl in r["ratios"])])
json.dump({"total": len(res), "clases": C, "series_nuestras_distintas": len(seen)}, open(OUT / "resumen.json", "w"), ensure_ascii=False, indent=1)
print(len(res), "series comparadas", dict(C))
