#!/usr/bin/env python3
"""Canadian Grain Commission, Grain Statistics Weekly -> data/canada-grain.json.
CSV abiertos (Open Government Licence - Canada), uno por campana (1 ago - 31 jul):
https://www.canada.ca/content/dam/cgc-ccg/documents/statistiques-statistics/grain-statistics-weekly/<AAAA-AAAA>/grain-stats-weekly-<AAAA-AAAA>.csv
(campanas anteriores: grain-statistics-weekly-..., y la direccion antigua de grainscanada.gc.ca como reserva).
Por semana (termina en domingo) y grano, en miles de toneladas:
  exports    exportaciones por terminales portuarias (hoja "Terminal Exports", periodo "Current Week"); NO incluye lo que sale por carretera o ferrocarril directo a EE. UU.
  cumExports lo mismo acumulado en la campana (periodo "Crop Year"), tal como lo publica la CGC (sirve para contrastar la suma de semanas)
  deliveries entregas de productores a elevadores primarios (hoja "Primary", metrica "Deliveries")
  stocks     existencias comerciales: elevadores primarios y de proceso, terminales y puertos (hoja "Summary", metrica "Stocks")
Si una fila trae "All grades combined" se usa esa; si no, se suman los grados (asi no se cuenta dos veces).
Se guardan las 6 ultimas campanas (da para el filtro de 5 anos de la web). Solo cifras publicadas; si la descarga o el formato fallan, el fichero anterior se conserva.
Uso: python3 scripts/update-canada-grain.py [--fixture AAAA-AA=ruta.csv[.gz] ...] [--out ruta]"""
import csv, datetime, gzip, io, json, sys, time, urllib.request
from collections import defaultdict
from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "data" / "canada-grain.json"
# Desde la campana 2026-27 la CGC publica en canada.ca; la direccion antigua de grainscanada.gc.ca dejo de avanzar el 4-oct-2026.
NEW = "https://www.canada.ca/content/dam/cgc-ccg/documents/statistiques-statistics/grain-statistics-weekly/%s/%s-%s.csv"
OLD = "https://www.grainscanada.gc.ca/en/grain-research/statistics/grain-statistics-weekly/%s/gsw-shg-en.csv"
PAGE = "https://www.canada.ca/en/grain-commission/services/statistics/grain-statistics-weekly.html"
MAX_AGE_DAYS = 35  # la CGC publica cada semana: mas retraso es una fuente parada o una direccion muerta
def urls(fy):
    """Direcciones de una campana '2026-27', por orden: canada.ca (dos nombres de fichero) y la antigua."""
    long = fy[:4] + "-" + str(int(fy[:4]) + 1)
    return [NEW % (long, n, long) for n in ("grain-stats-weekly", "grain-statistics-weekly")] + [OLD % fy]
def stale(last, today=None):
    return ((today or datetime.date.today()) - datetime.date.fromisoformat(last)).days > MAX_AGE_DAYS
H = {"User-Agent": "Dehesa-Index-data-bot/1.0 (+https://dehesaindex.com)"}
# grano de la CGC -> (id, nombre en ingles)
GRAINS = {"Wheat": ("wheat", "Wheat (excluding durum)"), "Amber Durum": ("durum", "Amber durum"), "Barley": ("barley", "Barley"), "Canola": ("canola", "Canola"),
          "Oats": ("oats", "Oats"), "Peas": ("peas", "Peas"), "Lentils": ("lentils", "Lentils"), "Flaxseed": ("flaxseed", "Flaxseed"), "Soybeans": ("soybeans", "Soybeans"),
          "Corn": ("corn", "Corn"), "Rye": ("rye", "Rye"), "Chick Peas": ("chickpeas", "Chickpeas")}
PROVINCES = {"Manitoba", "Saskatchewan", "Alberta", "British Columbia"}
KEEP_YEARS = 6
def iso(s):
    d, m, y = s.split("/"); return datetime.date(int(y), int(m), int(d)).isoformat()
def cands(s):
    """Fechas posibles de 'dd/mm/aaaa'. La CGC escribe alguna semana en formato mm/dd (p. ej. '07/06/2025' para el 6 de julio), asi que si dia y mes caben como ambos se devuelven las dos lecturas."""
    a, b, y = [int(x) for x in s.split("/")]; out = []
    for d, m in ((a, b), (b, a)):
        try:
            c = datetime.date(y, m, d)
            if c not in out: out.append(c)
        except ValueError: pass
    return out
def week_dates(rows):
    """{(campana, n.º de semana): fecha ISO}. La semana manda sobre el texto de la fecha: para cada campana se encadenan las semanas de 7 en 7 dias y,
    cuando la fecha escrita es ambigua (dd/mm o mm/dd), se elige la lectura que encaja con la semana anterior. Si ninguna encaja a menos de 4 dias, falla."""
    by = defaultdict(lambda: defaultdict(int))
    for r in rows: by[(r["Crop Year"], int(r["Grain Week"]))][r["Week Ending Date"]] += 1
    out = {}; prev = {}
    for key in sorted(by, key=lambda k: (k[0], k[1])):
        cy, n = key; texts = by[key]
        opts = []
        for t, c in texts.items():
            for d in cands(t): opts.append((d, c))
        if n == 1 or cy not in prev:
            # primera semana de la campana: la lectura dd/mm mas frecuente (la campana empieza en agosto)
            opts = [(d, c) for d, c in opts if d.month in (7, 8)] or opts
            d = max(opts, key=lambda x: x[1])[0]
        else:
            exp = prev[cy][0] + datetime.timedelta(days=7 * (n - prev[cy][1]))
            d, dist = min(((d, abs((d - exp).days)) for d, _ in opts), key=lambda x: x[1])
            if dist > 4: raise ValueError("%s semana %d: las fechas %s no encajan tras %s" % (cy, n, list(texts), prev[cy]))
        out[key] = d.isoformat(); prev[cy] = (d, n)
    return out
def num(s):
    """Cifras de la CGC: '12.3', '1,234.5' (miles) y '(1.1)' = negativo (ajuste contable, p. ej. existencias)."""
    s = s.strip().replace(",", "")
    return -float(s[1:-1]) if s.startswith("(") and s.endswith(")") else float(s)
NEED = {"Crop Year", "Grain Week", "Week Ending Date", "worksheet", "metric", "period", "grain", "grade", "Region", "Ktonnes"}
def crop_years(today=None):
    t = today or datetime.date.today(); start = t.year if t.month >= 8 else t.year - 1
    return ["%d-%02d" % (y, (y + 1) % 100) for y in range(start, start - KEEP_YEARS, -1)]
def total(rows, worksheet, metric, period, regions=None, wd=None, skip=()):
    """Suma por (grano, fecha) de todas las regiones; por region usa 'All grades combined' si existe, si no suma los grados."""
    cell = defaultdict(lambda: {"all": None, "sum": 0.0})
    for r in rows:
        if r["worksheet"] != worksheet or r["metric"] not in ((metric,) if isinstance(metric, str) else metric) or r["period"] != period or r["grain"] not in GRAINS: continue
        if (r["Ktonnes"] or "").strip() in ("", ".", "-", "..", "x", "X", "NA"): continue
        if regions and r["Region"] not in regions: continue
        if r["Region"] in skip: continue
        k = (r["grain"], wd[(r["Crop Year"], int(r["Grain Week"]))], r["Region"]); v = num(r["Ktonnes"])
        if r["grade"] == "All grades combined": cell[k]["all"] = (cell[k]["all"] or 0.0) + v
        else: cell[k]["sum"] += v
    out = defaultdict(float)
    for (g, d, _), c in cell.items(): out[(g, d)] += c["all"] if c["all"] is not None else c["sum"]
    return out
def build(files):
    """files = {'2026-27': filas del CSV (lista de dict), ...}. Devuelve (semanas, granos)."""
    rows = [r for fy in sorted(files) for r in files[fy]]
    wd = week_dates([r for r in rows if r["worksheet"] in ("Terminal Exports", "Primary", "Summary")])
    ex = total(rows, "Terminal Exports", "Exports", "Current Week", None, wd); cum = total(rows, "Terminal Exports", "Exports", "Crop Year", None, wd)
    dl = total(rows, "Primary", "Deliveries", "Current Week", PROVINCES, wd); st = total(rows, "Summary", ("Stocks", "Commercial Stocks"), "Current Week", None, wd, skip=("Lake Vessels",))  # las campanas antiguas llaman "Commercial Stocks" a lo mismo; "Lake Vessels" (buques en los lagos) no existe en las actuales
    weeks = sorted({d for (_, d) in list(ex) + list(dl) + list(st)})
    if len(weeks) < 4: raise ValueError("menos de 4 semanas")
    grains = []
    for name, (gid, label) in GRAINS.items():
        cols = {}
        for key, src in (("exports", ex), ("cumExports", cum), ("deliveries", dl), ("stocks", st)):
            cols[key] = [round(src[(name, w)], 1) if (name, w) in src else None for w in weeks]
        if not any(v is not None for v in cols["exports"] + cols["deliveries"] + cols["stocks"]): continue
        grains.append(dict(id=gid, name=label, **cols))
    if not grains: raise ValueError("sin granos")
    return weeks, grains
def get(url):
    req = urllib.request.Request(url, headers=H)
    with urllib.request.urlopen(req, timeout=60) as r: return r.read().decode("utf-8", "replace")
def fetch(fy):
    """Filas de la campana desde la primera direccion que responda con las columnas esperadas."""
    errs = []
    for url in urls(fy):
        for i in range(2):
            try:
                rows = rows_of(get(url)); print("campana", fy, len(rows), "filas de", url); return rows
            except urllib.error.HTTPError as e: errs.append("%s: %s" % (url, e.code)); break
            except Exception as e: errs.append("%s: %r" % (url, e)); time.sleep(5)
    raise RuntimeError("; ".join(errs))
def rows_of(text):
    rd = csv.DictReader(io.StringIO(text))
    # Las campanas antiguas (hasta 2023-24 al menos) traen las cabeceras en snake_case (grain_week, crop_year...): se pasan a las actuales.
    ALIAS = {"ktonnes": "Ktonnes", "grain_week": "Grain Week", "crop_year": "Crop Year", "week_ending_date": "Week Ending Date", "region": "Region"}
    names = [ALIAS.get(n, n) for n in (rd.fieldnames or [])]
    if not NEED <= set(names): raise ValueError("columnas inesperadas: %s" % (rd.fieldnames,))
    rd.fieldnames = names
    return list(rd)
def main():
    args = sys.argv[1:]; outp = OUT; fx = {}
    if "--out" in args: i = args.index("--out"); outp = Path(args[i + 1]); del args[i:i + 2]
    while "--fixture" in args:
        i = args.index("--fixture"); k, p = args[i + 1].split("=", 1); del args[i:i + 2]
        raw = Path(p).read_bytes(); fx[k] = (gzip.decompress(raw) if p.endswith(".gz") else raw).decode("utf-8")
    try:
        files = {}
        if fx: files = {k: rows_of(v) for k, v in fx.items()}
        else:
            for fy in crop_years():
                try: files[fy] = fetch(fy)
                except Exception as e: print("AVISO sin campana", fy, e)
        weeks, grains = build(files)
        if not fx and stale(weeks[-1]): raise ValueError("la ultima semana es %s: la fuente esta parada o ha cambiado de direccion" % weeks[-1])
    except Exception as e: print("FALLO:", e); return 1
    doc = {"schemaVersion": 1, "generatedAt": datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
           "source": {"name": "Canadian Grain Commission, Grain Statistics Weekly", "url": PAGE, "license": "Open Government Licence - Canada"},
           "unit": "thousand tonnes", "asOf": weeks[-1], "weeks": weeks, "grains": grains,
           "note": "Exports are shipments through licensed port terminals (not direct rail or truck shipments to the United States). Stocks are commercial stocks in primary, process and terminal elevators. The CGC revises recent weeks."}
    outp.write_text(json.dumps(doc, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print("escrito", outp.name, len(weeks), "semanas,", len(grains), "granos, ultima", weeks[-1]); return 0
if __name__ == "__main__": sys.exit(main())
