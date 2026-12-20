#!/usr/bin/env python3
"""Pruebas sin red de tres lectores que fallaban en silencio (ejecucion en verde y dato parado), 20-dic-2026:
 - sequia de Portugal: el fichero de formas trae tambien Azores y Madeira, que el EDO no cubre; deben quedar las 23 regiones del continente.
 - sequia y escasez del MITECO: cabecera «SEPT», fila global de la demarcacion fuera y nombres conservados por codigo.
 - vino del TTB (EE. UU.): enlace al CSV con y sin comillas en el href."""
import importlib.util, json, sys
from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]; fails = []
def mod(n):
    sp = importlib.util.spec_from_file_location(n.replace("-", "_"), ROOT / "scripts" / (n + ".py")); m = importlib.util.module_from_spec(sp); sp.loader.exec_module(m); return m
def check(c, m):
    if not c: fails.append(m); print("FALLO:", m)
# Portugal
PT = mod("update-pt-drought")
ids = [f["properties"]["id"] for f in json.loads((ROOT / "scripts/ref/nuts3-pt.json").read_text(encoding="utf-8"))["features"]]
pub = json.loads((ROOT / "data/pt-drought.json").read_text(encoding="utf-8"))["counties"]
check(sorted(i for i in ids if i not in PT.FUERA) == sorted(pub) and len(pub) == 23, "Portugal: las formas usadas son las 23 regiones publicadas")
# MITECO
U = mod("update-es-drought-ute")
TXT = """Situación de Sequía y Escasez a 31/10/2026

   Demarcación Hidrográfica del Segura
Mapas de Sequía y Escasez a 31/10/2026:
Indicadores de sequía prolongada. Evolución mensual:
 COD         UTS        AGO     SEPT    OCT

 ES070_01   Principal      0.583   0.589   0.216
ES070_00   Global          0.809   0.645   0.561
Indicadores y escenarios de escasez. Evolución mensual:
 COD         UTE        AGO     SEP    OCT

 ES070_01   Cortado 0.19     0.583   0.589
"""
ref, d = U.parse(TXT); s = d.get("Segura", {"uts": [], "ute": []})
check(ref.isoformat() == "2026-10-31" and [(r["code"], r["value"], r["months"]) for r in s["uts"]] == [("ES070_01", 0.216, ["AGO", "SEP", "OCT"])], "MITECO: cabecera SEPT y fila global fuera: %s" % s["uts"])
U.keep_names(d, {"demarcations": {"Segura": {"uts": [{"code": "ES070_01", "name": "Sistema Principal"}], "ute": []}}})
check(s["uts"][0]["name"] == "Sistema Principal" and s["ute"][0]["name"] == "Cortado", "MITECO: nombre publicado por codigo, sin cifras pegadas: %s / %s" % (s["uts"][0]["name"], s["ute"][0]["name"]))
# TTB
E = mod("update-us-ers"); CSV = "Year,Statistical_Group,Statistical_Category,Statistical_Detail,Value,Stat_Redaction\n" + "".join("%d,1-Production,1-Production,0-Category Total,%d,FALSE\n" % (y, 800000000 + y) for y in range(2012, 2026))
for href in ('href="/system/files/2024-08/Wine_yearly_data_csv.csv"', 'href=/system/files/2024-08/Wine_yearly_data_csv.csv'):
    pedidos = []
    E.get = lambda u, *a, **k: (pedidos.append(u), CSV if u.endswith(".csv") else "<a %s>CSV</a>" % href)[1]
    o = []; E.wine(o); check(len(o) == 1 and pedidos[-1] == "https://www.ttb.gov/system/files/2024-08/Wine_yearly_data_csv.csv", "TTB: %s -> %d series, %s" % (href, len(o), pedidos[-1:]))
print("Lectores parados: %d fallos" % len(fails)); sys.exit(1 if fails else 0)
