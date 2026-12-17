#!/usr/bin/env python3
"""Miel: extrae de los ficheros de estadisticas por pais lo que usa la pagina de miel -> data/miel-otros.json (pequeño, para no cargar ficheros de MB en el navegador).
No calcula nada salvo cambios de unidad (millones de libras -> miles de toneladas, kg -> miles de toneladas, t -> miles de toneladas, EUR/100 kg -> EUR/kg).
Uso: python3 scripts/build-miel-otros.py [--out data/miel-otros.json]"""
import datetime, json, sys
from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]
LB = 0.45359237
SRC = [  # (clave, fichero, id de serie, factor, unidad destino, etiqueta de fuente)
    ("US", "production", "us-nass-extra-stats.json", "us-nass-x-honey-production-million-lb", LB, "kt", "USDA NASS (Honey)"),
    ("US", "price", "us-nass-extra-stats.json", "us-nass-x-honey-price-received-usd-lb", 1, "USD/lb", "USDA NASS (Honey)"),
    ("US", "price_light", "us-nass-extra-stats.json", "us-nass-x-honey-extra-light-amber-price-received-usd-lb", 1, "USD/lb", "USDA NASS (Honey)"),
    ("US", "value", "us-nass-extra-stats.json", "us-nass-x-honey-production-value-million-usd", 1, "million USD", "USDA NASS (Honey)"),
    ("US", "yield", "us-nass-extra-stats.json", "us-nass-x-honey-yield-lb-colony", LB, "kg/colony", "USDA NASS (Honey)"),
    ("CA", "production", "canada-stats.json", "ca-honey-prod", 1, "kt", "Statistics Canada, tabla 32-10-0353"),
    ("CA", "colonies", "canada-stats.json", "ca-honey-colonies", 1, "thousand", "Statistics Canada, tabla 32-10-0353"),
    ("CA", "value", "canada-stats.json", "ca-honey-value", 1, "million CAD", "Statistics Canada, tabla 32-10-0353"),
    ("CA", "imports", "canada-stats.json", "ca-food-honey-imp", 1, "kt", "Statistics Canada, balance alimentario"),
    ("CA", "exports", "canada-stats.json", "ca-food-honey-exp", 1, "kt", "Statistics Canada, balance alimentario"),
    ("HU", "production", "hu-ksh-stats.json", "hu-ksh-0034-honey-production", 0.001, "kt", "KSH (STADAT)"),
    ("HU", "price", "hu-ksh-stats.json", "hu-ksh-a0026-honey", 1, "HUF/kg", "KSH (STADAT), precio de mercado anual"),
    ("HU", "price_buy", "hu-ksh-stats.json", "hu-ksh-a0022-honey", 1, "HUF/kg", "KSH (STADAT), precio de compra anual"),
    ("FR", "production", "france-saa-stats.json", "fr-saa-nat-mie01-recolte", 1e-6, "kt", "Agreste, SAA"),
    ("FR", "hives", "france-saa-stats.json", "fr-saa-nat-mie01-ruche", 0.001, "thousand", "Agreste, SAA"),
    ("FR", "yield", "france-saa-stats.json", "fr-saa-nat-mie01-prod-moy", 1, "kg/hive", "Agreste, SAA"),
    ("PL", "farmprice", "poland-eurostat-stats.json", "pl-es-ani-12920000", 0.01, "EUR/kg", "Eurostat, precio al productor"),
    ("PT", "farmprice", "portugal-eurostat-stats.json", "pt-es-ani-12920000", 0.01, "EUR/kg", "Eurostat, precio al productor"),
    ("AT", "farmprice", "austria-stats.json", "at-ani-12920000", 0.01, "EUR/kg", "Eurostat, precio al productor"),
]
def find(o, sid):
    if isinstance(o, dict):
        if o.get("id") == sid and "points" in o: return o
        for v in o.values():
            r = find(v, sid)
            if r: return r
    elif isinstance(o, list):
        for v in o:
            r = find(v, sid)
            if r: return r
def main():
    outp = Path(sys.argv[sys.argv.index("--out") + 1]) if "--out" in sys.argv else ROOT / "data" / "miel-otros.json"
    cache, out, miss = {}, {}, []
    for ctry, key, f, sid, k, unit, src in SRC:
        if f not in cache: cache[f] = json.loads((ROOT / "data" / f).read_text(encoding="utf-8"))
        s = find(cache[f], sid)
        if not s: miss.append(sid); continue
        pts = [[str(p[0]), round(p[1] * k, 4)] for p in s["points"] if p[1] is not None and str(p[0])[:4].isdigit() and int(str(p[0])[:4]) >= 1990]
        out.setdefault(ctry, {})[key] = {"unit": unit, "source": src, "id": sid, "frequency": s.get("frequency"), "points": pts}
    if miss: print("series que faltan:", miss); return 1
    doc = {"schemaVersion": 1, "generatedAt": datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"), "countries": out}
    old = json.loads(outp.read_text()) if outp.exists() else None
    if old and {k: v for k, v in old.items() if k != "generatedAt"} == {k: v for k, v in doc.items() if k != "generatedAt"}: print("sin cambios"); return 0
    outp.write_text(json.dumps(doc, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8"); print("escrito", outp, outp.stat().st_size, "bytes"); return 0
sys.exit(main())
