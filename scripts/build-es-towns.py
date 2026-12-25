#!/usr/bin/env python3
"""Pueblos de España -> data/es-towns.json (para la previsión del tiempo por pueblo: buscador y worker/index.js).

Fuente: GeoNames, volcado de España (https://download.geonames.org/export/dump/ES.zip), CC BY 4.0.
Entran las cabeceras de municipio (PPLC, PPLA, PPLA2, PPLA3) y las demás localidades (PPL) con 100 habitantes o más.
Fila: [id de GeoNames, nombre, codigo INE de provincia, lat, lon, altitud en m, habitantes segun GeoNames].
Uso: python3 scripts/build-es-towns.py [ES.zip ya descargado]"""
import io, json, sys, urllib.request, zipfile
from pathlib import Path
OUT = Path(__file__).resolve().parents[1] / "data" / "es-towns.json"
URL = "https://download.geonames.org/export/dump/ES.zip"
UA = "DehesaIndex/1.0 (+https://dehesaindex.com)"
# codigo de provincia de GeoNames (admin2) -> codigo INE
PROV = dict(zip("VI AB A AL AV BA PM B BU CC CA CS CR CO C CU GI GR GU SS H HU J LE L LO LU M MA MU NA OR O P GC PO SA TF S SG SE SO T TE TO V VA BI ZA Z CE ME".split(),
                ["%02d" % i for i in range(1, 53)]))


def build(text):
    rows = []
    for line in text.splitlines():
        x = line.split("\t")
        if x[6] != "P" or x[11] not in PROV: continue
        pop = int(x[14] or 0)
        if not (x[7] in ("PPLC", "PPLA", "PPLA2", "PPLA3") or (x[7] == "PPL" and pop >= 100)): continue
        alt = x[15] or x[16]
        rows.append([int(x[0]), x[1], PROV[x[11]], round(float(x[4]), 4), round(float(x[5]), 4), int(alt) if alt and int(alt) > -100 else None, pop])
    rows.sort(key=lambda r: (-r[6], r[1], r[0]))
    return rows


def main():
    if len(sys.argv) > 1: blob = Path(sys.argv[1]).read_bytes()
    else: blob = urllib.request.urlopen(urllib.request.Request(URL, headers={"User-Agent": UA}), timeout=90).read()
    rows = build(zipfile.ZipFile(io.BytesIO(blob)).read("ES.txt").decode("utf-8"))
    if len(rows) < 7000: sys.exit("solo %d localidades: no se escribe" % len(rows))
    doc = {"schemaVersion": 1, "source": "geonames", "attribution": "GeoNames, geonames.org, CC BY 4.0", "url": URL,
           "columns": ["id", "name", "prov", "lat", "lon", "alt", "pop"], "towns": rows}
    OUT.write_text(json.dumps(doc, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
    print(len(rows), "localidades", OUT.stat().st_size, "bytes")


if __name__ == "__main__": main()
