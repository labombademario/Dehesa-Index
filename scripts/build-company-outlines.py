#!/usr/bin/env python3
"""Contornos de region para el mapa de empresas -> data/companies/shape/<PAIS>-<REGION>.json

Geometria: Natural Earth (dominio publico) para EE. UU. y NUTS 3 de Eurostat (scripts/ref/nuts3-*.json) para Espana, Francia, Italia y Reino Unido;
cada region es la union de sus unidades, simplificada (tolerancia en grados) para que cada fichero pese pocos kB. Formato:
  {"c": coseno de la latitud media, "b": [lon_min, lat_min, lon_max, lat_max], "r": [[lon1, lat1, lon2, lat2, ...], ...]}   (un anillo por entrada)
El mapa del navegador proyecta con x = lon * c, y = -lat; los puntos de las empresas usan la misma proyeccion.
Alaska: las islas al este de 180 pasan a longitud negativa (lon - 360) para que el contorno no se parta; el navegador hace lo mismo con los puntos.
Uso: python3 scripts/build-company-outlines.py"""
import json, math
from pathlib import Path
from shapely.geometry import shape, MultiPolygon
from shapely.ops import unary_union
ROOT = Path(__file__).resolve().parents[1]; REF = ROOT / "scripts" / "ref"; OUT = ROOT / "data" / "companies" / "shape"
FR1 = {"FR1": "IDF", "FRB": "CVL", "FRC": "BFC", "FRD": "NOR", "FRE": "HDF", "FRF": "GES", "FRG": "PDL", "FRH": "BRE", "FRI": "NAQ", "FRJ": "OCC", "FRK": "ARA", "FRL": "PAC", "FRM": "COR"}
IT2 = {"ITC1": "PIE", "ITC2": "VDA", "ITC3": "LIG", "ITC4": "LOM", "ITH1": "TAA", "ITH2": "TAA", "ITH3": "VEN", "ITH4": "FVG", "ITH5": "EMR", "ITI1": "TOS", "ITI2": "UMB",
       "ITI3": "MAR", "ITI4": "LAZ", "ITF1": "ABR", "ITF2": "MOL", "ITF3": "CAM", "ITF4": "PUG", "ITF5": "BAS", "ITF6": "CAL", "ITG1": "SIC", "ITG2": "SAR"}
ES2 = {"ES11": "GA", "ES12": "AS", "ES13": "CB", "ES21": "PV", "ES22": "NC", "ES23": "RI", "ES24": "AR", "ES30": "MD", "ES41": "CL", "ES42": "CM", "ES43": "EX", "ES51": "CT", "ES52": "VC", "ES53": "IB", "ES61": "AN", "ES62": "MC", "ES70": "CN"}
TOL = {"US": 0.04, "ES": 0.012, "FR": 0.012, "IT": 0.012, "UK": 0.012, "PL": 0.012, "IE": 0.012, "AT": 0.012, "HR": 0.012, "FI": 0.012}
PL2 = {"PL51": "DS", "PL61": "KP", "PL43": "LB", "PL71": "LD", "PL81": "LU", "PL21": "MA", "PL91": "MZ", "PL92": "MZ", "PL52": "OP", "PL82": "PK", "PL84": "PD", "PL63": "PM", "PL72": "SK", "PL22": "SL", "PL62": "WN", "PL41": "WP", "PL42": "ZP"}
IE2 = {"IE04": "NW", "IE05": "SO", "IE06": "EM"}
FI2 = {"FI19": "FI19", "FI1B": "FI1B", "FI1C": "FI1C", "FI1D": "FI1D", "FI20": "FI20"}
HR2 = {"HR02": "HR02", "HR03": "HR03", "HR05": "HR05", "HR06": "HR06"}
AT2 = {"AT11": "B", "AT12": "NO", "AT13": "W", "AT21": "K", "AT22": "ST", "AT31": "OO", "AT32": "S", "AT33": "T", "AT34": "V"}
UKR = {"UKC", "UKD", "UKE", "UKF", "UKG", "UKH", "UKI", "UKJ", "UKK", "UKL"}

def rings(g, tol, flip_am=False):
    g = g.buffer(0).simplify(tol, preserve_topology=True)
    polys = list(g.geoms) if isinstance(g, MultiPolygon) else [g]
    out = []
    for p in polys:
        if p.is_empty or p.area < tol * tol * 6: continue
        flat = []
        for x, y in p.exterior.coords:
            if flip_am and x > 0: x -= 360.0
            flat += [round(x, 2), round(y, 2)]
        out.append(flat)
    if not out:                                   # region diminuta: se conserva su poligono mayor
        p = max(polys, key=lambda q: q.area); flat = []
        for x, y in p.exterior.coords: flat += [round(x - 360.0 if flip_am and x > 0 else x, 2), round(y, 2)]
        out.append(flat)
    return out

def write(cc, rid, geoms, tol, flip_am=False):
    g = unary_union(geoms)
    if flip_am:
        from shapely.affinity import translate
        parts = list(g.geoms) if isinstance(g, MultiPolygon) else [g]
        g = unary_union([translate(p, xoff=-360.0) if p.bounds[0] > 0 else p for p in parts])
    rs = rings(g, tol)
    xs = [v for r in rs for v in r[0::2]]; ys = [v for r in rs for v in r[1::2]]
    lat0 = (min(ys) + max(ys)) / 2
    doc = {"c": round(math.cos(math.radians(lat0)), 4), "b": [min(xs), min(ys), max(xs), max(ys)], "r": rs}
    (OUT / ("%s-%s.json" % (cc, rid))).write_text(json.dumps(doc, separators=(",", ":")), encoding="utf-8")
    return sum(len(r) // 2 for r in rs)

def nuts(cc, f, key):
    by = {}
    for ft in json.loads((REF / f).read_text(encoding="utf-8"))["features"]:
        rid = key(ft["properties"]["id"])
        if rid: by.setdefault(rid, []).append(shape(ft["geometry"]).buffer(0))
    return by

def main():
    OUT.mkdir(parents=True, exist_ok=True); n = 0; pts = 0
    for cc, by in (("ES", nuts("ES", "nuts3-es.json", lambda i: ES2.get(i[:4]))), ("FR", nuts("FR", "nuts3-fr.json", lambda i: FR1.get(i[:3]))), ("IT", nuts("IT", "nuts3-it.json", lambda i: IT2.get(i[:4]))), ("PL", nuts("PL", "nuts3-pl.json", lambda i: PL2.get(i[:4]))), ("IE", nuts("IE", "nuts3-ie.json", lambda i: IE2.get(i[:4]))), ("AT", nuts("AT", "nuts3-at.json", lambda i: AT2.get(i[:4]))), ("HR", nuts("HR", "nuts3-hr.json", lambda i: HR2.get(i[:4]))), ("FI", nuts("FI", "nuts3-fi.json", lambda i: FI2.get(i[:4]))), ("UK", nuts("UK", "nuts3-uk.json", lambda i: i[:3] if i[:3] in UKR else None))):
        for rid, gs in sorted(by.items()): pts += write(cc, rid, gs, TOL[cc]); n += 1
    us = json.loads((REF / "ne-admin1-us.json").read_text(encoding="utf-8"))["USA"]
    for ft in us:
        rid = ft["properties"]["postal"]
        if len(rid) == 2: pts += write("US", rid, [shape(ft["geometry"]).buffer(0)], TOL["US"], flip_am=(rid == "AK")); n += 1
    print("data/companies/shape: %d contornos, %d puntos" % (n, pts))
if __name__ == "__main__": main()
