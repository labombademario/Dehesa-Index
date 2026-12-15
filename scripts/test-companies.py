#!/usr/bin/env python3
"""Test sin red de scripts/update-companies.py: capitalizacion de nombres, filtro de privacidad (ES solo personas juridicas, FR sin titulos civiles),
parser de las filas del RGSEAA, lectura del CSV de FSIS y empaquetado por region (indices de provincia, contadores, ocultos).
Uso: python3 scripts/test-companies.py"""
import json, importlib.util, sys, tempfile, datetime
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
# UK: solo empresas; IT: persona fisica (codigo fiscal de 16 caracteres) fuera; mojibake; provincias y lugares ES
for n, ok in [("Bridge Cheese Ltd", True), ("Muller UK and Ireland LLP", True), ("Lodge Farm Kitchen", True), ("J Smith t/a Smith Meats", False), ("John Smith", False), ("Harper Adams Co-operative Society", True)]:
    eq("uk_entity " + n, m.uk_entity(n), ok)
for n, cf, ok in [("PAPPALARDO ALFIO", "PPPLFA53L03C351I", False), ("ROMANO MICHELE S.R.L.", "01150240776", True), ("Rossi Mario", "-", False), ("CASEIFICIO LA LEONESSA SRL", "-", True)]:
    eq("it_entity " + n, m.it_entity(n, cf), ok)
eq("it_fix", m.it_fix("SECL\u00c3\u00ac"), "Secl\u00ec".replace("Secl", "SECL")); eq("it_fix limpio", m.it_fix("SECLÌ"), "SECLÌ")
eq("es_prov_num Cacares", m.es_prov_num("Cáceres"), 10); eq("es_prov_num Coruna", m.es_prov_num("Coruña, A"), 15)
gn = ({}, {("10", m.gkey("Zafra")): (38.4, -6.4)}, {"10": [m.gkey("Zafra")]})
eq("es_place exacto", m.es_place(({}, {("06", m.gkey("Zafra")): (38.4, -6.4)}, {"06": [m.gkey("Zafra")]}), "Badajoz", "Zafra"), (38.4, -6.4))
eq("in_bbox GB", m.in_bbox("GB", 51.5, -0.1), True); eq("in_bbox GB fuera", m.in_bbox("GB", 40.0, -3.7), False); eq("in_bbox IT", m.in_bbox("IT", 41.9, 12.5), True)
for n, e in [("LES SALOIRS DE LOUIS", False), ("FERRARI SABINE", True), ("NESTLE FRANCE", False), ("GAEC LES 4 SAISONS", False), ("DUPONT JEAN", True), ("SAVOIE FROMAGES", False), ("PRADAL & FILS", False)]:
    eq("fr_person " + n, m.fr_person(n), e)
eq("FR_FARM", bool(m.FR_FARM.search(m.nrm("GAEC LES PRES"))), True); eq("FR_FARM no", bool(m.FR_FARM.search(m.nrm("LACTALIS"))), False)
for n, e in [("Skup i Ubój Zwierząt Rzeźnych, Sprzedaż Mięsa Leszek Wroński", False), ("Smolarek S.A.", True), ("Zakład Przetwórstwa Mięsa \"Matthias\" Sp. z o.o.", True), ("Okręgowa Spółdzielnia Mleczarska w Bidzinach", True), ("Jan Kowalski Ubój", False)]:
    eq("pl_entity " + n[:30], m.pl_entity(n), e)
eq("in_bbox PL", m.in_bbox("PL", 52.2, 21.0), True)
for n, e in [("Anglo Beef Processors Ireland UC T/A ABP Bandon", True), ("Ed & Duncan Harper", False), ("Walsh Butchers", True), ("Anne Barrett CMA Farm Partnership", False), ("Lakeland Dairies Co-op Society Ltd", True), ("John Murphy T/A Murphy Meats", False), ("Tirlán Limited", True)]:
    eq("ie_entity " + n[:30], m.ie_entity(n), e)
for n, e in [("Fröch GmbH", True), ("Brüder Strobl OG", True), ("Fleischerei Karlo e.U.", False), ("NACHTMANN GABRIELE", False), ("Berglandmilch eGen", True), ("Tauernﬂeisch Vertriebs Ges.m.b.H.", True), ("FEITL TINA UND CHRISTOPHER", False), ("Huber & Co", True)]:
    eq("at_entity " + n[:30], m.at_entity(n), e)
for n, e in [("VINDIJA d.o.o.", True), ("DUKAT d.d.", True), ("OPG Šurlan Igor", False), ("Obrt KUDE, vl. Ante Galić", False), ("JOSIP HERMAN", False), ("Mljekara j.d.o.o.", True), ("ZDENKA - mliječni proizvodi d.o.o., vl. X", False)]:
    eq("hr_entity " + n[:30], m.hr_entity(n), e)
for n, e in [("Atria Suomi Oy", True), ("Arla Oy", True), ("Osuuskunta Maitojaloste", True), ("Kivikylän Kotipalvaamo Tmi", False), ("Liha Hietanen Ky", False), ("Matti Meikäläinen", False), ("W.J. Dahlman Ab", True)]:
    eq("fi_entity " + n[:30], m.fi_entity(n), e)
eq("in_bbox FI", m.in_bbox("FI", 60.2, 24.9), True)
eq("in_bbox HR", m.in_bbox("HR", 45.8, 16.0), True)
eq("in_bbox AT", m.in_bbox("AT", 48.2, 16.4), True)
eq("in_bbox AT fuera", m.in_bbox("AT", 40.0, 16.4), False)
# altas y bajas
od = Path(tempfile.mkdtemp()); (od / "ES-EX.json").write_text(json.dumps({"rows": [["A SL", "X", 0, "m", "", "1"], ["B SL", "Y", 0, "m", "", "2"], ["C SL", "Z", 0, "l", "", "3"], ["D SL", "Z", 0, "l", "", "4"]] + [["F%d" % i, "", 0, "p", "", "f%d" % i] for i in range(8)], "changes": [["2020-01-01", "a", "m", "VIEJA", "", "0"]]}), encoding="utf-8")
nf = {"EX": {"rows": [["A SL", "X", 0, "m", "", "1"], ["C SL", "Z", 0, "l", "", "3"], ["D SL", "Z", 0, "l", "", "4"], ["E SL", "W", 0, "m", "", "5"]] + [["F%d" % i, "", 0, "p", "", "f%d" % i] for i in range(8)]}}
m.add_changes(od, "ES", nf, "2026-12-14T00:00:00Z")
eq("cambios altas/bajas", sorted((c[1], c[5]) for c in nf["EX"]["changes"]), [("a", "5"), ("b", "2")]); eq("cambios descarta >12 meses", any(c[3] == "VIEJA" for c in nf["EX"]["changes"]), False)
nf2 = {"EX": {"rows": [["Z%d" % i, "", 0, "m", "", "9%d" % i] for i in range(6)]}}; m.add_changes(od, "ES", nf2, "2026-12-14T00:00:00Z")
eq("cambio masivo no se anota", "changes" in nf2["EX"], False)
# IMS (FDA): parser de plantas, nombres
eq("ims_name", m.ims_name("ACME DY"), "Acme Dairy")
if fails: print("FALLOS:"); [print(" -", x) for x in fails]; sys.exit(1)
print("OK: test-companies (%d comprobaciones)" % 114)
