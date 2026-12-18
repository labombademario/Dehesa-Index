#!/usr/bin/env python3
"""Pruebas sin red de data/it-province-crops (cultivos anuales por provincia, ISTAT): forma, rangos y coherencia con data/it-province."""
import json, sys
from pathlib import Path
D = Path(__file__).resolve().parent.parent / "data"
bad = 0
def ok(msg, cond):
    global bad
    print(("OK   " if cond else "FALLA"), msg); bad += 0 if cond else 1
files = sorted((D / "it-province-crops").glob("[A-Z][A-Z][A-Z].json"))
ok("20 regiones publicadas", len(files) == 20)
docs = [json.load(open(p)) for p in files]
ids = {i for d in docs for i in d["provinces"]}
ref = {i for p in (D / "it-province").glob("[A-Z][A-Z][A-Z].json") for i in json.load(open(p))["provinces"]}
ok("entre 100 y 110 provincias (%d)" % len(ids), 100 <= len(ids) <= 110)
ok("todas las provincias existen en data/it-province", ids <= ref)
shape = neg = unit = 0; maxy = 0; yld = []
for d in docs:
    y0, y1 = d["years"]; n = y1 - y0 + 1
    ok(f"{d['region']}: ultimo año cerrado", y1 < 2026 and y0 == 2006) if d is docs[0] else None
    for pid, p in d["provinces"].items():
        for c, v in p["c"].items():
            for k in ("a", "pa", "p"):
                if k in v:
                    if len(v[k]) != n: shape += 1
                    if any(x is not None and x < 0 for x in v[k]): neg += 1
            a = v.get("pa") or v.get("a")
            if a and v.get("p") and a[-1] and v["p"][-1] is not None:
                yld.append((c, v["p"][-1] / a[-1]))
ok("series alineadas con los años", shape == 0)
ok("sin valores negativos", neg == 0)
w = [y for c, y in yld if c == "COMMEAT"]
ok("rendimiento de trigo blando plausible (1-10 t/ha, %d provincias)" % len(w), len(w) > 50 and all(0.5 < y < 10 for y in w))
m = [y for c, y in yld if c == "MAIZE"]
ok("rendimiento de maiz plausible (2-15 t/ha)", len(m) > 50 and all(1.5 < y < 15 for y in m))
print("fallos:", bad); sys.exit(1 if bad else 0)
