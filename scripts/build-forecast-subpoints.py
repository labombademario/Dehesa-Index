#!/usr/bin/env python3
"""Puntos de prevision de la segunda capa (departamentos de Francia y provincias de Italia) -> scripts/ref/forecast-subpoints.json

Geometria NUTS 3 de Eurostat (scripts/ref/nuts3-fr.json y nuts3-it.json; NUTS 3 = departamento en Francia y provincia en Italia).
Punto = centroide del poligono mayor si cae dentro; si no, un punto interior. La region padre sale del codigo NUTS (NUTS 1 en Francia,
NUTS 2 en Italia) y es el id que usa region.html. Se excluye la Francia de ultramar (FRY), que no tiene ficha.
Los puntos que caen en alta montaña se sustituyen por la capital en scripts/ref/forecast-points-override.json (seccion «sub»).
Uso: python3 scripts/build-forecast-subpoints.py"""
import json
from pathlib import Path
from shapely.geometry import shape, MultiPolygon
ROOT = Path(__file__).resolve().parents[1]
FR1 = {"FR1": "IDF", "FRB": "CVL", "FRC": "BFC", "FRD": "NOR", "FRE": "HDF", "FRF": "GES", "FRG": "PDL", "FRH": "BRE", "FRI": "NAQ", "FRJ": "OCC", "FRK": "ARA", "FRL": "PAC", "FRM": "COR"}
IT2 = {"ITC1": "PIE", "ITC2": "VDA", "ITC3": "LIG", "ITC4": "LOM", "ITH1": "TAA", "ITH2": "TAA", "ITH3": "VEN", "ITH4": "FVG", "ITH5": "EMR", "ITI1": "TOS", "ITI2": "UMB",
       "ITI3": "MAR", "ITI4": "LAZ", "ITF1": "ABR", "ITF2": "MOL", "ITF3": "CAM", "ITF4": "PUG", "ITF5": "BAS", "ITF6": "CAL", "ITG1": "SIC", "ITG2": "SAR"}

def rep_point(g):
    polys = list(g.geoms) if isinstance(g, MultiPolygon) else [g]
    big = max(polys, key=lambda q: q.area); c = big.centroid
    if not big.contains(c): c = big.representative_point()
    return [round(c.y, 2), round(c.x, 2)]

def main():
    regions = json.loads((ROOT / "scripts" / "ref" / "forecast-points.json").read_text(encoding="utf-8"))["points"]
    out = {}
    for cc, f, parent_of in (("FR", "nuts3-fr.json", lambda i: FR1.get(i[:3])), ("IT", "nuts3-it.json", lambda i: IT2.get(i[:4]))):
        for ft in json.loads((ROOT / "scripts" / "ref" / f).read_text(encoding="utf-8"))["features"]:
            i, name = ft["properties"]["id"], ft["properties"]["name"]
            if len(i) != 5: continue
            parent = parent_of(i)
            if parent is None:
                if cc == "FR" and i.startswith("FRY"): continue
                raise KeyError("%s sin region padre" % i)
            if parent not in regions[cc]: raise KeyError("%s: region %s no esta en forecast-points.json" % (i, parent))
            out.setdefault(cc, {})[i] = {"name": name, "parent": parent, "latlon": rep_point(shape(ft["geometry"]).buffer(0))}
    doc = {"note": "Punto de prevision de cada departamento de Francia y provincia de Italia (NUTS 3, Eurostat), con su region de region.html. Generado por scripts/build-forecast-subpoints.py; no editar a mano.",
           "points": {cc: dict(sorted(v.items())) for cc, v in sorted(out.items())}}
    (ROOT / "scripts" / "ref" / "forecast-subpoints.json").write_text(json.dumps(doc, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print("forecast-subpoints.json:", {cc: len(v) for cc, v in out.items()})

if __name__ == "__main__":
    main()
