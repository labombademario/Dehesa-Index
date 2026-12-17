#!/usr/bin/env python3
"""Reproducibilidad: reconstruye una serie tal y como Dehesa Index la publicaba en una fecha (el historial de git es el archivo de versiones).
Uso:  python3 scripts/reconstruct-indicator.py ES/es-perc-aceite 2026-07-15 [--file data/spain-stats.json] [--diff]
  - Busca el ultimo commit que toco el fichero con fecha <= la indicada, lee la serie de esa version y la imprime (periodo, valor).
  - --diff compara con la version actual: periodos que han cambiado (revisiones), que han aparecido despues, y que no existian.
Si no se da --file, busca la serie en todos los ficheros de estadisticas por pais. Salida JSON en stdout (con --json) o texto."""
import datetime, json, subprocess, sys
from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]
FILES = ["country-stats", "spain-stats", "france-stats", "france-crops-stats", "france-extras-stats", "france-campaign-stats", "france-rnm-stats", "france-dairy-stats", "france-saa-stats", "germany-stats", "belgium-stats", "austria-stats", "uk-stats", "portugal-stats", "portugal-eurostat-stats", "italy-eurostat-stats", "eurostat-structure-stats", "eurostat-structure2-stats", "eurostat-food-stats", "ie-cso-stats", "hu-ksh-stats", "eurostat-fish-stats", "eurostat-more-stats", "us-noaa-fish-stats", "france-organic-stats", "eurostat-depth-stats", "uk-trade-stats", "chile-stats", "argentina-stats", "uruguay-stats", "poland-eurostat-stats", "eurostat-eu-stats", "eurostat-euw-stats", "eurostat-eu2-stats", "eurostat-eu3-stats", "us-ers-stats", "us-fmmo-stats", "us-ers-livestock-stats", "ca-statcan-more-stats", "ca-alberta-inputs-stats", "ca-aafc-slaughter-stats", "ca-boc-bcpi-stats", "us-nass-cdl-stats", "us-ers-productivity-stats", "us-ers-food-stats", "us-ers-fertilizer-stats", "us-ers-bioenergy-stats", "us-nass-processing-stats", "eu-organic-stats", "eu-production-stats", "eu-food-monitor-stats", "france-insee-stats", "eu-stocks-stats", "spain-siega-stats", "spain-hicp-stats", "spain-ine-stats", "spain-catalonia-stats", "italy-istat-more-stats", "france-hicp-stats", "spain-oilseeds-stats", "us-ttb-stats", "abares-stats", "switzerland-foag-stats", "switzerland-bfs-stats", "sweden-sjv-stats", "finland-luke-stats", "sweden-scb-stats", "finland-statfin-stats", "finland-fmi-stats", "australia-prices-stats", "australia-labour-stats", "baltics-national-stats", "czechia-csu-stats", "austria-balances-stats", "austria-ama-stats", "sk-statdata-stats", "germany-extra-stats", "germany-more-stats", "greece-more-stats", "us-weekly-stats", "switzerland-meteo-stats", "poland-stats", "eu-gapfill-stats", "us-nass-extra-stats", "us-trade-partners-stats", "cl-trade-partners-stats", "eu-extra-trade-stats", "us-climate-stats", "us-kcfed-stats", "us-snotel-stats", "us-fed-stats", "uk-fuel-stats", "uk-fv-stats", "uk-ni-market-stats", "uk-scotland-stats", "canada-stats", "us-stats", "australia-trade-stats", "eu-trade-stats", "interest-rates-stats"]
def git(*a): return subprocess.run(["git"] + list(a), cwd=ROOT, capture_output=True, text=True)
def find_series(doc, cc, sid):
    c = doc.get("countries", {}).get(cc)
    if not c: return None
    for s in c["series"]:
        if s["id"] == sid: return s
def main():
    a = [x for x in sys.argv[1:] if not x.startswith("--")]; flags = [x for x in sys.argv[1:] if x.startswith("--")]
    if len(a) < 2: print(__doc__); sys.exit(2)
    key, asof = a[0], a[1]; cc, sid = key.split("/", 1); datetime.date.fromisoformat(asof)
    files = ["data/%s.json" % f for f in FILES]
    if "--file" in sys.argv: files = [sys.argv[sys.argv.index("--file") + 1]]
    for f in files:
        try: cur = json.loads((ROOT / f).read_text())
        except Exception: continue
        now = find_series(cur, cc, sid)
        if not now: continue
        r = git("log", "-1", "--format=%H %cI", "--until=%sT23:59:59Z" % asof, "--", f)
        if not r.stdout.strip(): print("No hay version de %s anterior a %s (el archivo es mas reciente)." % (f, asof)); sys.exit(1)
        h, when = r.stdout.split()
        old = json.loads(git("show", "%s:%s" % (h, f)).stdout); s = find_series(old, cc, sid)
        if not s: print("La serie no existia en la version de %s (%s)." % (when, h[:8])); sys.exit(1)
        out = {"series": key, "asOf": asof, "versionCommit": h, "versionDate": when, "file": f, "label": s["label"], "unit": s["unit"], "latestPeriod": s["latestPeriod"], "points": s["points"]}
        if "--diff" in flags:
            o = dict((p[0], p[1]) for p in s["points"]); n = dict((p[0], p[1]) for p in now["points"])
            out["revised"] = [[k, o[k], n[k]] for k in o if k in n and o[k] is not None and n[k] is not None and abs(o[k] - n[k]) > 1e-9 * max(1, abs(o[k]))]
            out["addedSince"] = [k for k in n if k not in o]; out["removedSince"] = [k for k in o if k not in n]
        if "--json" in flags: print(json.dumps(out, ensure_ascii=False))
        else:
            print("%s (%s)  version del %s, commit %s" % (key, s["label"], when, h[:8]))
            for p in s["points"][-12:]: print("  %s  %s" % (p[0], p[1]))
            if "--diff" in flags: print("  revisados:", out["revised"][:10], "| nuevos desde entonces:", len(out["addedSince"]), "| retirados:", len(out["removedSince"]))
        return
    print("Serie no encontrada:", key); sys.exit(1)
main()
