#!/usr/bin/env python3
"""Presentacion del mercado de la miel de la Comision Europea (PDF, CC BY 4.0) -> data/miel-ue.json
La Comision publica el PDF cuando quiere (unas dos veces al año) y la direccion no cambia de forma fija, asi que no hay descarga automatica:
se lee el PDF a markdown (por ejemplo con Firecrawl o pdftotext) y este script convierte las tablas en JSON, sin tocar ninguna cifra.
Uso: python3 scripts/extract-miel-ue.py <presentacion.md> [--out data/miel-ue.json] [--date AAAA-MM-DD]"""
import datetime, json, re, sys
from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]
URL = "https://agriculture.ec.europa.eu/document/download/c04a9774-5ba3-41f5-b256-08396b2888ec_en?filename=market-presentation-honey_spring2024_en.pdf"
FIX = {"GR": "EL"}
def num(x):
    x = re.sub(r"\\(?:downarrow|uparrow)|[+%]", "", x).replace("\u00a0", " ").strip()
    x = re.sub(r"\s+(?=\d{3}\b)", "", x)
    try: return float(x)
    except ValueError: return None
def table(md, heading):
    i = md.find(heading)
    if i < 0: raise SystemExit("falta la seccion: " + heading)
    seg = md[i:]; j = seg.find("\n### ", 5); seg = seg[: j if j > 0 else len(seg)]
    return seg, [[c.strip() for c in l.strip().strip("|").split("|")] for l in seg.splitlines() if l.startswith("|") and not re.match(r"^\|\s*-", l)]
def by_country(md, heading, cols):
    seg, rows = table(md, heading); out = {}
    for r in rows[1:]:
        c = FIX.get(r[0], r[0])
        if re.fullmatch(r"[A-Z]{2}", c) and len(r) > len(cols): out[c] = {cols[k]: num(r[k + 1]) for k in range(len(cols))}
    return seg, out
def main():
    md = Path(sys.argv[1]).read_text(encoding="utf-8"); outp = Path(sys.argv[sys.argv.index("--out") + 1]) if "--out" in sys.argv else ROOT / "data" / "miel-ue.json"
    day = sys.argv[sys.argv.index("--date") + 1] if "--date" in sys.argv else datetime.date.today().isoformat()
    s1, prod = by_country(md, "### EU Honey Production", ["2023", "2024"])
    _, hives = by_country(md, "### Number (in thousand) and share of beehives per MS", ["2022", "2023", "x", "2024"])
    _, yld = by_country(md, "### Estimated yield per beehive", ["2023", "2024"])
    s4, farm = by_country(md, "### Honey price at production site", ["2022", "2024"])
    s5, whole = by_country(md, "### Honey price at wholesalers", ["2022", "2024"])
    cc = {}
    for c in set(prod) | set(hives) | set(farm) | set(whole) | set(yld):
        if c == "EU": continue
        e = {}
        if c in prod: e["prod"] = {"2023": prod[c]["2023"], "2024": prod[c]["2024"]}
        if c in hives: e["hives"] = {"2022": hives[c]["2022"], "2023": hives[c]["2023"]}
        if c in yld: e["yield"] = {"2023": yld[c]["2023"], "2024": yld[c]["2024"]}
        if c in farm: e["farm"] = {"2022": farm[c]["2022"], "2024": farm[c]["2024"]}
        if c in whole: e["wholesale"] = {"2022": whole[c]["2022"], "2024": whole[c]["2024"]}
        cc[c] = e
    eu = {"yield": yld.get("EU"), "farm": farm.get("EU"), "wholesale": whole.get("EU")}
    m = re.search(r"EU Production : (\d+) Thousand Tons in 2023 and (\d+) Thousand Tons in 2024", s1); eu["prod"] = {"2023": float(m.group(1)), "2024": float(m.group(2))} if m else None
    s7, tons = table(md, "### EU Imports of Honey by Origin (in Tons)\n"); s8, uv = table(md, "### EU Average Unit Value of Imported Honey")
    origins = {}
    for r in tons[2:]:
        if r[0] and r[0] not in ("Extra-EU", "% Change") and len(r) >= 8: origins[r[0]] = {"t2022": num(r[1]), "t2023": num(r[3]), "t2024": num(r[5]), "t2025": num(r[7])}
        if r[0] == "Extra-EU": extra = {"t2022": num(r[1]), "t2023": num(r[3]), "t2024": num(r[5]), "t2025": num(r[7])}
    for r in uv[1:]:
        if r[0] in origins and len(r) >= 7: origins[r[0]].update({"v2022": num(r[3]), "v2023": num(r[4]), "v2024": num(r[5]), "v2025": num(r[6])})
        if r[0] == "Extra EU": extra.update({"v2022": num(r[3]), "v2023": num(r[4]), "v2024": num(r[5]), "v2025": num(r[6])})
    notes = {"prod": re.search(r"(DK[^\n]*?instead\.)", s1).group(1), "farm": re.search(r"(DK[^\n]*?instead\.[^\n]*)", s4).group(1), "wholesale": re.search(r"(DK[^\n]*?instead\.[^\n]*)", s5).group(1)}
    doc = {"schemaVersion": 1, "retrieved": day, "source": {"name": "European Commission, DG AGRI, Honey market presentation", "url": URL, "page": "https://agriculture.ec.europa.eu/farming/animal-products/honey_en",
           "license": "CC BY 4.0", "published": "2026-01-29"}, "units": {"prod": "thousand t", "hives": "thousand", "yield": "kg/hive", "farm": "EUR/kg", "wholesale": "EUR/kg", "importsT": "t", "importsV": "EUR/kg"},
           "notes": notes, "eu": eu, "countries": dict(sorted(cc.items())), "imports": {"period": {"t2025": "Jan-Sep 2025", "v2025": "Jan-Sep 2025"}, "origins": origins, "extraEU": extra}}
    outp.write_text(json.dumps(doc, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8"); print("escrito", outp, len(cc), "paises", len(origins), "origenes")
main()
