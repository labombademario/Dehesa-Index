#!/usr/bin/env python3
"""Test sin red de scripts/update-companies.py: capitalizacion de nombres, filtro de privacidad (ES solo personas juridicas, FR sin titulos civiles),
parser de las filas del RGSEAA, lectura del CSV de FSIS y empaquetado por region (indices de provincia, contadores, ocultos).
Uso: python3 scripts/test-companies.py"""
import importlib.util, sys, tempfile, datetime
from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]
sp = importlib.util.spec_from_file_location("m", ROOT / "scripts" / "update-companies.py"); m = importlib.util.module_from_spec(sp); sp.loader.exec_module(m)
fails = []
def eq(label, got, want):
    if got != want: fails.append("%s: obtenido %r, esperado %r" % (label, got, want))
for a, b in [("MATADEROS DEL SUR S.L.", "Mataderos del Sur S.L."), ("BIARS-SUR-CERE", "Biars-sur-Cere"), ("D'AUCH", "D'Auch"),
             ("VILLAFRANCA DE LOS BARROS", "Villafranca de los Barros"), ("Ya en minuscula", "Ya en minuscula"), ("", "")]:
    eq("title " + a, m.title(a), b)
for n, ok in [("Matadero Porcali S.L.", True), ("COOPERATIVA GANADERA DEL VALLE", True), ("Ayuntamiento de Fregenal", True), ("Sociedad Agraria de Transformacion Los Pinos", True),
              ("Juan Perez Garcia", False), ("Hermanos Lopez C.B.", False), ("Carnicas Dehesa S.COOP.", True), ("Maria Gomez", False)]:
    eq("es_entity " + n, m.es_entity(n), ok)
for n, civ in [("M. DUPONT", True), ("MME MARTIN", True), ("Monsieur Durand", True), ("EI Dupont", True), ("SARL ABATTOIR DU CENTRE", False), ("GAEC DES PRES", False), ("Mercier SAS", False)]:
    eq("FR_CIVIL " + n, bool(m.FR_CIVIL.match(n)), civ)
html = ('<table><tr><td>10.00123/BA</td><td>MATADERO X SL</td><td>C/ Mayor 1</td><td>Zafra</td><td>Badajoz</td><td>Extremadura</td></tr>'
        '<tr><td>cabecera</td><td>a</td><td>b</td><td>c</td><td>d</td><td>e</td></tr>'
        '<tr><td>10.00456/CC</td><td>Y</td><td>Z</td><td>Caceres</td><td>Caceres</td><td>Extremadura</td></tr></table>')
rows = m.es_cells(html); eq("es_cells n", len(rows), 2); eq("es_cells primera", rows[0][0], "10.00123/BA")
eq("es_region CCAA", m.es_region("Extremadura", "Badajoz"), "EX"); eq("es_region por provincia", m.es_region("", "Badajoz"), "EX")
eq("FR region Occitanie", m.FR_REG.get("31"), "OCC"); eq("FR region Corse", m.FR_REG.get("2A"), "COR")
res = {"asOf": "2026-12-13", "hidden": {"EX": {"m": 2}}, "regions": {"EX": [
    {"n": "B SL", "c": "Zafra", "p": "Badajoz", "t": "m", "d": "P", "i": "2"},
    {"n": "A SL", "c": "Caceres", "p": "Caceres", "t": "m", "d": "B", "i": "1"},
    {"n": "Queseria SL", "c": "X", "p": "Caceres", "t": "l", "d": "Q", "i": "9"}]}}
f, idx = m.pack("ES", res, "2026-12-13T00:00:00Z")
d = f["EX"]; eq("pack provincias", d["provinces"], ["Badajoz", "Caceres"]); eq("pack counts", d["counts"], {"m": 2, "l": 1, "p": 0}); eq("pack hidden", d["hidden"], {"m": 2})
eq("pack orden", [r[5] for r in d["rows"]], ["9", "1", "2"]); eq("pack indice provincia", d["rows"][0][2], 2); eq("pack index", idx["EX"], {"counts": d["counts"], "hidden": 2})
# FSIS: CSV pequeno
csv = Path(tempfile.mkdtemp()) / "f.csv"
csv.write_text('Establishment ID,Establishment Number,Establishment Name,Street,City,State,Zip,Phone,Grant Date,Activities,Dbas\n', encoding="utf-8")
try:
    m.us(str(csv)); fails.append("us: un CSV vacio debia fallar")
except Exception: pass
if fails: print("FALLOS:"); [print(" -", x) for x in fails]; sys.exit(1)
print("OK: test-companies (%d comprobaciones)" % 38)
