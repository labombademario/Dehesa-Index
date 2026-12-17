#!/usr/bin/env python3
"""USO INTERNO. Contrasta precios anuales al productor (Eurostat en nuestros *-stats.json y la tabla de miel de la Comision) con FAOSTAT Prices (bulk oficial).
Solo paises del euro (FAO da el precio en moneda local = EUR). No escribe en data/ ni publica cifras de la FAO.
Uso: python3 scripts/internal/faostat-prices-check.py --faostat RUTA/Prices_E_All_Data_(Normalized).csv [--out /tmp/fao/report-precios]"""
import argparse, csv, glob, json, re, statistics
from pathlib import Path
ROOT = Path(__file__).resolve().parents[2]
ap = argparse.ArgumentParser(); ap.add_argument("--faostat", required=True); ap.add_argument("--out", default="/tmp/fao/report-precios"); a = ap.parse_args()
OUT = Path(a.out); OUT.mkdir(parents=True, exist_ok=True)
EURO = {"AT": "Austria", "BE": "Belgium", "CY": "Cyprus", "DE": "Germany", "EE": "Estonia", "ES": "Spain", "FI": "Finland", "FR": "France", "EL": "Greece", "IE": "Ireland", "IT": "Italy", "LV": "Latvia",
        "LT": "Lithuania", "LU": "Luxembourg", "MT": "Malta", "NL": "Netherlands (Kingdom of the)", "PT": "Portugal", "SK": "Slovakia", "SI": "Slovenia"}
NAME2CC = {v: k for k, v in EURO.items()}
EUR_OK = {"Estonia": 2011, "Latvia": 2014, "Lithuania": 2015}   # desde que el pais adopta el euro
FAO = {}
with open(a.faostat, encoding="latin-1") as fh:
    r = csv.reader(fh); next(r)
    for row in r:
        if row[6] != "5530" or row[10] != "7021" or row[2] not in NAME2CC or row[13] == "": continue
        if "(biological)" in row[5]: continue
        FAO.setdefault((NAME2CC[row[2]], row[5]), {})[row[9]] = (float(row[13]), row[14])
MAP = [(r"^soft wheat|^wheat", "Wheat"), (r"^barley|^feed barley", "Barley"), (r"^maize", "Maize (corn)"), (r"^rye", "Rye"), (r"^oats", "Oats"), (r"^rape", "Rape or colza seed"), (r"^sunflower", "Sunflower seed"),
       (r"^soya", "Soya beans"), (r"^main crop potatoes|^potatoes", "Potatoes"), (r"^raw cows' milk", "Raw milk of cattle"), (r"^sugar beet", "Sugar beet"), (r"^apples", "Apples"), (r"^pears", "Pears"), (r"^tomatoes", "Tomatoes")]
rows = []
for f in sorted(glob.glob(str(ROOT / "data" / "*-stats.json"))):
    try: d = json.load(open(f))
    except Exception: continue
    for cc, v in (d.get("countries") or {}).items() if isinstance(d, dict) else []:
        if cc not in EURO or not isinstance(v, dict): continue
        for s in v.get("series", []) or []:
            l = (s.get("label") or ""); ll = l.lower()
            if s.get("frequency") != "annual" or "producer price" not in ll or s.get("unit") not in ("EUR per 100 kg",) or "(biol" in ll: continue
            item = next((fi for rx, fi in MAP if re.search(rx, ll)), None)
            if not item or (cc, item) not in FAO: continue
            fa = FAO[(cc, item)]; rat = []
            for p in s["points"]:
                y = str(p[0])[:4]
                if y in fa and int(y) >= 2018 and p[1]: rat.append((y, p[1] * 10 / fa[y][0], fa[y][1]))
            rat = rat[-5:]
            if rat: rows.append({"file": Path(f).name, "cc": cc, "id": s["id"], "label": l[:80], "item": item, "r": rat, "med": statistics.median(x[1] for x in rat)})
seen = set(); uniq = []
for r in rows:
    k = (r["cc"], r["label"][:40], r["id"])
    if r["id"] in seen: continue
    seen.add(r["id"]); uniq.append(r)
def cls(m): d = abs(m - 1); return "coincide (<=2%)" if d <= .02 else "cerca (2-10%)" if d <= .10 else "difiere (10-30%)" if d <= .30 else "muy distinto (>30%)"
import collections
C = collections.Counter(cls(r["med"]) for r in uniq)
with open(OUT / "precios-discrepancias.csv", "w", newline="") as fh:
    w = csv.writer(fh); w.writerow(["fichero", "pais", "id", "etiqueta", "producto FAO", "clase", "mediana nuestro/FAO", "años (año:ratio:flag)"])
    for r in sorted(uniq, key=lambda r: -abs(r["med"] - 1)): w.writerow([r["file"], r["cc"], r["id"], r["label"], r["item"], cls(r["med"]), round(r["med"], 4), "; ".join("%s:%.3f:%s" % x for x in r["r"])])
# miel: tabla de la Comision (precio al productor 2022 y 2024, EUR/kg) y Eurostat PL/PT/AT frente a FAO "Natural honey" (EUR/t)
ue = json.load(open(ROOT / "data" / "miel-ue.json")); ot = json.load(open(ROOT / "data" / "miel-otros.json"))["countries"]
honey = []
for cc, e in ue["countries"].items():
    fa = FAO.get((cc, "Natural honey"), {})
    for y, v in (e.get("farm") or {}).items():
        if y in fa and v: honey.append((cc, "Comision precio productor", y, v, round(fa[y][0] / 1000, 2), round(v / (fa[y][0] / 1000), 2), fa[y][1]))
for cc in ("PL", "PT", "AT"):
    fa = FAO.get((cc, "Natural honey"), {})
    for y, v in ot[cc]["farmprice"]["points"]:
        y = str(y)
        if y in fa and int(y) >= 2020: honey.append((cc, "Eurostat precio productor", y, v, round(fa[y][0] / 1000, 2), round(v / (fa[y][0] / 1000), 2), fa[y][1]))
json.dump({"series_precio": len(uniq), "clases": C, "miel": honey}, open(OUT / "resumen.json", "w"), ensure_ascii=False, indent=1)
print(len(uniq), "series de precio", dict(C)); print("miel:", len(honey))
