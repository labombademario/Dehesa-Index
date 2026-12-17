#!/usr/bin/env python3
"""Miel de España: precios mensuales del MAPA -> data/miel-es.json
Dos fuentes oficiales del Ministerio de Agricultura, Pesca y Alimentación (MAPA):
  1) Informe anual "Precios sector miel. Campaña AAAA-AAAA" (PDF, campaña de abril a marzo). Trae 12 meses de multifloral y mielada
     (a granel y envasada) y de azahar, eucalipto y romero. Aparece meses después de cerrar la campaña. Se lee con pdftotext.
  2) Informe semanal de coyuntura (xlsx): trae el último precio mensual de la miel multifloral (a granel y envasada), con unos 4 meses de retraso.
     Sirve para cubrir los meses que el informe anual todavía no recoge.
Reglas: los valores del informe anual mandan sobre los semanales para el mismo mes; no se inventa ni se interpola nada; si una cifra no se lee
con seguridad (errata en el PDF) el mes queda vacío y se anota en "gaps". Si algo falla se conserva el fichero anterior.
Petición honesta (User-Agent propio), sin saltarse ningún bloqueo.
Uso: python3 scripts/update-miel-mapa.py [--full] [--out data/miel-es.json]
  --full: vuelve a leer todos los informes anuales y todos los boletines semanales de 2025 y 2026 (arranque o reparación)."""
import datetime, html, io, json, re, subprocess, sys, tempfile, urllib.request
from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]
UA = "Dehesa-Index-data-bot/1.0 (+https://dehesaindex.com)"
BASE = "https://www.mapa.gob.es"
PAGE = BASE + "/es/estadistica/temas/estadisticas-agrarias/economia/precios-coyunturales-productos-ganaderos/miel"
WEEKLY = BASE + "/es/estadistica/temas/publicaciones/informe-semanal-coyuntura/%d"
LABELS = {
    "multifloral_granel": "Miel multifloral a granel", "mielada_granel": "Miel de mielada a granel",
    "multifloral_envasada": "Miel multifloral envasada", "mielada_envasada": "Miel de mielada envasada",
    "azahar_granel": "Miel de azahar a granel", "eucalipto_granel": "Miel de eucalipto a granel", "romero_granel": "Miel de romero a granel",
    "azahar_envasada": "Miel de azahar envasada", "eucalipto_envasada": "Miel de eucalipto envasada", "romero_envasada": "Miel de romero envasada"}
ROWS = [("multifloral_granel", r"Miel\s+Multifloral\s+a\s+Granel"), ("mielada_granel", r"Miel\s+Mielada\s+a\s+Granel"),
        ("multifloral_envasada", r"Miel\s+Multifloral\s+Envasada"), ("mielada_envasada", r"Miel\s+Mielada\s+Envasada"),
        ("azahar_granel", r"Miel\s+Azahar\s+a\s+Granel"), ("eucalipto_granel", r"Miel\s+Eucalipto\s+a\s+Granel"), ("romero_granel", r"Miel\s+Romero\s+a\s+Granel"),
        ("azahar_envasada", r"Miel\s+Azahar\s+Envasada"), ("eucalipto_envasada", r"Miel\s+Eucalipto\s+Envasada"), ("romero_envasada", r"Miel\s+Romero\s+Envasada")]
MESES = {"enero": 1, "febrero": 2, "marzo": 3, "abril": 4, "mayo": 5, "junio": 6, "julio": 7, "agosto": 8, "septiembre": 9, "octubre": 10, "noviembre": 11, "diciembre": 12}
NUM = re.compile(r"\d+,\d+")
WLAB = {"Miel multifloral a granel": "multifloral_granel", "Miel multifloral envasada": "multifloral_envasada"}

def get(url, binary=False):
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=60) as r: b = r.read()
    return b if binary else b.decode("utf-8", "replace")

def annual_links():
    """[(campaña 'AAAA-AA', url)] de la página de la miel del MAPA."""
    h = get(PAGE); out = []
    for m in re.finditer(r'<a [^>]*href="([^"]+\.pdf)"[^>]*>\s*([^<]*?Campa[^<]*?)\s*<', h):
        c = re.search(r"(\d{4})\s*[-/]\s*(\d{4})", html.unescape(m.group(2)))
        if c: out.append(("%s-%s" % (c.group(1), c.group(2)[2:]), BASE + m.group(1) if m.group(1).startswith("/") else m.group(1)))
    return out

def parse_annual(text, start_year):
    """Devuelve ({serie: {AAAA-MM: valor}}, [huecos]). Cada fila tiene 12 valores de abril a marzo; un valor ilegible deja el mes vacío."""
    out, gaps = {}, []
    lines = text.splitlines()
    for key, pat in ROWS:
        got = None
        for ln in lines:
            m = re.match(r"\s*" + pat + r"\s+(.*)$", ln)
            if not m: continue
            toks = m.group(1).split()[:12]
            if len(toks) < 12 or sum(1 for t in toks if re.fullmatch(r"\d+,\d+", t)) < 11: continue   # no es la fila mensual
            got = [float(t.replace(",", ".")) if re.fullmatch(r"\d+,\d+", t) else None for t in toks]
        if got:
            out[key] = {}
            for i, v in enumerate(got):
                mo = (3 + i) % 12 + 1; yr = start_year + (1 if mo < 4 else 0); k = "%04d-%02d" % (yr, mo)
                if v is None: gaps.append({"series": key, "month": k, "reason": "cifra ilegible en el PDF original"})
                else: out[key][k] = v
    return out, gaps

def pdf_text(url):
    with tempfile.TemporaryDirectory() as d:
        p = Path(d) / "a.pdf"; p.write_bytes(get(url, True))
        return subprocess.run(["pdftotext", "-layout", str(p), "-"], capture_output=True, text=True, check=True).stdout

def weekly_links(year):
    h = get(WEEKLY % year)
    xs = re.findall(r'href="([^"]+\.xlsx)"', h)
    return [BASE + x if x.startswith("/") else x for x in xs]          # de la más reciente a la más antigua

def parse_weekly(data):
    import openpyxl
    wb = openpyxl.load_workbook(io.BytesIO(data), read_only=True, data_only=True); out = {}
    for ws in wb:
        for r in ws.iter_rows(values_only=True):
            txt = " ".join(str(c) for c in r if c is not None)
            for lab, key in WLAB.items():
                if lab in txt and "€/100 kg" in txt:
                    m = re.search(r"([A-Za-zá-ú]+)\s+(\d{4})\D+?([\d\.]+,\d+)\s*€/100 kg", txt.split("€/100 kg", 1)[1])
                    if m and m.group(1).lower() in MESES:
                        out[key] = ("%04d-%02d" % (int(m.group(2)), MESES[m.group(1).lower()]), round(float(m.group(3).replace(".", "").replace(",", ".")) / 100, 2))
    return out

def main():
    full = "--full" in sys.argv
    outp = Path(sys.argv[sys.argv.index("--out") + 1]) if "--out" in sys.argv else ROOT / "data" / "miel-es.json"
    old = json.loads(outp.read_text()) if outp.exists() else {}
    ann = {k: {p[0]: p[1] for p in v["points"] if p[2] == "a"} for k, v in old.get("series", {}).items()} if old else {}
    wk = {k: {p[0]: p[1] for p in v["points"] if p[2] == "w"} for k, v in old.get("series", {}).items()} if old else {}
    done = set(old.get("campaigns", [])) if not full else set(); gaps = [g for g in old.get("gaps", [])] if not full else []
    new = 0
    try:
        for camp, url in sorted(annual_links()):
            if camp in done: continue
            vals, g = parse_annual(pdf_text(url), int(camp[:4]))
            if len(vals.get("multifloral_granel", {})) < 12: print("informe", camp, "no legible, se ignora"); continue
            for k, d in vals.items(): ann.setdefault(k, {}).update(d)
            gaps += g
            done.add(camp); new += 1; print("informe anual", camp, "ok")
    except Exception as e: print("informes anuales:", e)
    try:
        urls = []
        for y in ([datetime.date.today().year - 1, datetime.date.today().year] if full else [datetime.date.today().year]):
            urls += (weekly_links(y) if full else weekly_links(y)[:4])
        for u in urls:
            try: vals = parse_weekly(get(u, True))
            except Exception as e: print("boletín", u[-40:], "no leído:", e); continue
            for key, (mes, v) in vals.items():
                if wk.setdefault(key, {}).get(mes) != v: wk[key][mes] = v; new += 1
    except Exception as e: print("boletines semanales:", e)
    series = {}
    for key, _ in ROWS:
        pts = {m: [v, "a"] for m, v in ann.get(key, {}).items()}
        for m, v in wk.get(key, {}).items(): pts.setdefault(m, [v, "w"])
        if pts: series[key] = {"label": LABELS[key], "points": [[m, pts[m][0], pts[m][1]] for m in sorted(pts)]}
    if len(series.get("multifloral_granel", {}).get("points", [])) < 120 or len(series) < 8:
        print("datos insuficientes; se conserva el fichero anterior"); return 1
    ends = {k: v["points"][-1][0] for k, v in series.items()}
    doc = {"schemaVersion": 1, "generatedAt": datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"), "unit": "EUR/kg",
           "source": {"name": "Ministerio de Agricultura, Pesca y Alimentación (MAPA)", "url": PAGE, "weeklyUrl": WEEKLY % datetime.date.today().year},
           "note": "'a' = informe anual de campaña; 'w' = informe semanal de coyuntura (EUR/100 kg convertido a EUR/kg).", "campaigns": sorted(done), "lastMonth": ends, "gaps": gaps, "series": series}
    s = json.dumps(doc, ensure_ascii=False, separators=(",", ":"))
    if old and json.dumps({k: v for k, v in old.items() if k != "generatedAt"}, ensure_ascii=False, separators=(",", ":")) == json.dumps({k: v for k, v in doc.items() if k != "generatedAt"}, ensure_ascii=False, separators=(",", ":")):
        print("sin cambios"); return 0
    outp.write_text(s + "\n", encoding="utf-8"); print("escrito", outp, "nuevos:", new, "ultimo mes:", max(ends.values())); return 0

if __name__ == "__main__": sys.exit(main())
