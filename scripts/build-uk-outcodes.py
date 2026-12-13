#!/usr/bin/env python3
"""Tabla de codigos postales del Reino Unido -> region de region.html, condado y posicion aproximada -> scripts/ref/uk-outcodes.json

La usa scripts/update-companies.py para ubicar los establecimientos de la FSA (que solo traen codigo postal) sin depender de shapely en la tarea mensual.
Fuentes: GeoNames, codigos postales del Reino Unido (CC BY 4.0, https://download.geonames.org/export/zip/GB.zip) para posicion y condado, y las unidades NUTS 3 de Eurostat
(scripts/ref/nuts3-uk.json) para decidir la region (NUTS 1 = ids de vendor/uk-regions.js). Posicion = media de los lugares del distrito postal, redondeada a 2 decimales.
Uso: python3 scripts/build-uk-outcodes.py   (necesita red y shapely)"""
import collections, io, json, urllib.request, zipfile
from pathlib import Path
from shapely.geometry import Point, shape
from shapely.strtree import STRtree
ROOT = Path(__file__).resolve().parents[1]

def main():
    req = urllib.request.Request("https://download.geonames.org/export/zip/GB.zip", headers={"User-Agent": "Dehesa-Index-data-bot/1.0 (+https://dehesaindex.com)"})
    z = zipfile.ZipFile(io.BytesIO(urllib.request.urlopen(req, timeout=120).read())); txt = z.read("GB.txt").decode("utf-8")
    by = collections.defaultdict(list)
    for ln in txt.splitlines():
        c = ln.split("\t")
        if len(c) < 11: continue
        try: by[c[1].replace(" ", "")].append((float(c[9]), float(c[10]), c[5] or c[3]))
        except ValueError: continue
    feats = json.loads((ROOT / "scripts" / "ref" / "nuts3-uk.json").read_text(encoding="utf-8"))["features"]
    geoms = [shape(f["geometry"]).buffer(0) for f in feats]; ids = [f["properties"]["id"][:3] for f in feats]; tree = STRtree(geoms)
    out = {}; lost = 0
    for oc, rows in sorted(by.items()):
        lat = sum(r[0] for r in rows) / len(rows); lon = sum(r[1] for r in rows) / len(rows); pt = Point(lon, lat)
        hit = [i for i in tree.query(pt) if geoms[i].contains(pt)]
        if not hit:                                    # en la costa: la unidad mas cercana si esta a menos de ~5 km
            j = tree.nearest(pt)
            if geoms[j].distance(pt) > 0.05: lost += 1; continue
            hit = [j]
        county = collections.Counter(r[2] for r in rows).most_common(1)[0][0]
        out[oc] = [ids[hit[0]], county, round(lat, 2), round(lon, 2)]
    doc = {"note": "Codigo postal (distrito) -> [region NUTS 1 de region.html, condado, lat, lon]. Generado por scripts/build-uk-outcodes.py con GeoNames (CC BY 4.0) y NUTS 3 de Eurostat; no editar a mano.", "codes": out}
    (ROOT / "scripts" / "ref" / "uk-outcodes.json").write_text(json.dumps(doc, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print("uk-outcodes.json: %d distritos postales (%d sin region)" % (len(out), lost))
if __name__ == "__main__": main()
