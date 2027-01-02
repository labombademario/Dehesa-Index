#!/usr/bin/env python3
"""Comisión Europea (DG AGRI), perspectiva a corto plazo: carne, leche y oleaginosas -> data/eu-short-term-outlook.json.
No hay fichero de descarga para estas cifras: se leen de las frases de la página oficial, con patrones estrictos.
Regla (falla cerrado): si no se leen las cuatro producciones principales no se toca el fichero. En una edición nueva, una cifra secundaria
que no se pueda leer se omite (dato ausente) y la ejecución queda en rojo; en la misma edición se conserva el fichero anterior.
Uso: python3 scripts/update-eu-outlook.py [página.html]"""
import datetime as dt, html, json, re, sys, time, urllib.request
from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "data" / "eu-short-term-outlook.json"
URL = "https://agriculture.ec.europa.eu/data-and-analysis/markets/outlook/short-term_en"
UA = {"User-Agent": "Mozilla/5.0 (compatible; Dehesa-Index-data-bot/1.0; +https://dehesaindex.com)"}
SEASONS = ["winter", "spring", "summer", "autumn"]
CORE = [("vacuno", "prod"), ("cerdo", "prod"), ("pollo", "prod"), ("leche", "milk_supply")]
UP, DOWN = r"(?:increas|ris|grow)", r"(?:declin|fall|decreas|drop)"

def download():
    last = None
    for i in range(3):
        try:
            return urllib.request.urlopen(urllib.request.Request(URL, headers=UA), timeout=60).read().decode("utf-8")
        except Exception as e:
            last = e; print("intento %d: %r" % (i + 1, e), flush=True); time.sleep(10 * (i + 1))
    raise SystemExit("no se pudo descargar la perspectiva de la Comisión: %r" % last)

def paragraphs(page):
    t = re.sub(r"(?s)<(script|style)\b.*?</\1>", " ", page)
    t = re.sub(r"</(p|li|h[1-6])>|<br ?/?>", "\n", t)
    t = html.unescape(re.sub(r"<[^>]+>", " ", t)).replace("\u2212", "-")
    return [p for p in (re.sub(r"\s+", " ", x).strip() for x in t.split("\n")) if p]

def sentences(p):
    return re.split(r"(?<=\.) (?=[A-Z])", p)

def change(sentence, subject):
    """'Exports ... fall by 2%' -> -2.0. El sentido lo da el verbo que va entre el sujeto y la cifra."""
    m = re.search(subject + r"[^.;()%]{0,60}?\b(?:(" + UP + r")|(" + DOWN + r"))[a-z]*[^.;()%0-9]{0,30}?\bby (\d+(?:\.\d+)?)%", sentence)
    return None if not m else float(m.group(3)) * (1 if m.group(1) else -1)

def first(paras, fn):
    for p in paras:
        for s in sentences(p):
            v = fn(s)
            if v is not None: return v
    return None

def signed(pattern, paras, group=1):
    def f(s):
        m = re.search(pattern, s)
        return float(m.group(group)) if m else None
    return first(paras, f)

def parse(page):
    P = paragraphs(page); all_ = "\n".join(P)
    ed = re.search(r"\b(Spring|Summer|Autumn|Winter) (20\d\d) edition", all_)
    yr = re.search(r"updated for (20\d\d) with data on the meat", all_)
    mk = re.search(r"market year (20\d\d)/(20)?(\d\d) with data on the cereals", all_)
    if not (ed and yr and mk): raise SystemExit("no se reconoce la edición, el año o la campaña en la página")
    year, season = yr.group(1), "%s/%s" % (mk.group(1), mk.group(3))
    prev = "%d/%02d" % (int(mk.group(1)) - 1, int(mk.group(3)) - 1)
    # solo los párrafos de la edición vigente: lo de después son ediciones anteriores
    start = next(i for i, p in enumerate(P) if ed.group(0) in p)
    end = next((i for i in range(start + 1, len(P)) if re.fullmatch(r"(Spring|Summer|Autumn|Winter) 20\d\d edition|Previous reports", P[i])), len(P))
    P = P[start:end]
    meat = lambda key: [p for p in P if re.search(key, p)][:1]
    beef, pig, poultry = meat(r"\bBeef production\b"), meat(r"\bpigmeat production\b"), meat(r"\bpoultry sector\b")
    got = {}
    def put(pid, m, v, u="pct", p="year"):
        if v is not None and (abs(v) <= 60 if u == "pct" else 0 < v < 100):
            got.setdefault(pid, []).append({"m": m, "v": int(v) if v == int(v) else v, "u": u, "p": p})
    put("vacuno", "prod", first(beef, lambda s: change(s, r"\bBeef production")))
    put("vacuno", "exp", first(beef, lambda s: change(s, r"^Exports")))
    put("vacuno", "imp", first(beef, lambda s: change(s, r"^Imports")))
    put("cerdo", "prod", first(pig, lambda s: change(s, r"\bpigmeat production")))
    put("cerdo", "exp", first(pig, lambda s: change(s, r"\btotal exports")))
    put("pollo", "prod", first(poultry, lambda s: change(s, r"^Production")))
    put("pollo", "imp", first(poultry, lambda s: change(s, r"^Imports")))
    put("pollo", "exp", first(poultry, lambda s: change(s, r"^Exports")))
    milk = [p for p in P if re.search(r"\bmilk supply\b", p)][:1]
    put("leche", "milk_supply", signed(r"year-on-year (?:increase|decrease|decline) in %s \(([+-]\d+(?:\.\d+)?)%%" % year, milk))
    put("leche", "cheese_exp", first(P, lambda s: change(s, r"^Cheese exports")))
    put("leche", "butter_prod", signed(r"butter and skimmed milk powder \(SMP\) production \(([+-]\d+(?:\.\d+)?)% for both", P))
    put("leche", "butter_exp", signed(r"exports of butter and SMP [^(]{0,60}\(([+-]\d+(?:\.\d+)?)% and ([+-]\d+(?:\.\d+)?)%\)", P))
    put("leche", "smp_prod", signed(r"butter and skimmed milk powder \(SMP\) production \(([+-]\d+(?:\.\d+)?)% for both", P))
    put("leche", "smp_exp", signed(r"exports of butter and SMP [^(]{0,60}\(([+-]\d+(?:\.\d+)?)% and ([+-]\d+(?:\.\d+)?)%\)", P, 2))
    put("leche", "wmp_prod", signed(r"\(WMP\) production [^(%]{0,60}\(([+-]\d+(?:\.\d+)?)%\)", P))
    put("soja", "prod", signed(r"^Soybean production .*?\bat (\d+(?:\.\d+)?) million t", P), "Mt", "season")
    def rape(s):
        m = re.search(r"^Rapeseed production .*?(\d+(?:\.\d+)?)% (above|below) " + prev, s)
        return None if not m else float(m.group(1)) * (1 if m.group(2) == "above" else -1)
    put("colza", "prod", first(P, rape), "pct", "season")
    return {"edition": "%s-%s" % (ed.group(2), ed.group(1).lower()), "year": year, "season": season, "products": got}

def rank(edition):
    y, s = edition.split("-"); return int(y), SEASONS.index(s)

def keys(products):
    return {(p, r["m"]) for p, rows in products.items() for r in rows}

def main(argv):
    page = Path(argv[1]).read_text(encoding="utf-8") if len(argv) > 1 else download()
    new = parse(page); old = json.loads(OUT.read_text(encoding="utf-8"))
    missing = [k for k in CORE if k not in keys(new["products"])]
    if missing: raise SystemExit("edición %s: no se leen las cifras principales %s; se conserva el fichero anterior" % (new["edition"], missing))
    if rank(new["edition"]) < rank(old["edition"]): raise SystemExit("la página muestra una edición anterior (%s) a la guardada (%s)" % (new["edition"], old["edition"]))
    lost = sorted(keys(old["products"]) - keys(new["products"]))
    if lost and new["edition"] == old["edition"]: raise SystemExit("misma edición pero ya no se leen %s; se conserva el fichero anterior" % lost)
    if all(old.get(k) == v for k, v in new.items()):
        print("sin cambios: edición %s, %d cifras" % (old["edition"], len(keys(old["products"])))); return 0
    doc = {**old, **new, "generatedAt": dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")}
    OUT.write_text(json.dumps(doc, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print("edición %s: %d cifras" % (new["edition"], len(keys(new["products"]))))
    if lost: print("cifras de la edición anterior que ahora no se leen (revisar la redacción de la página): %s" % lost); return 1
    return 0

if __name__ == "__main__":
    sys.exit(main(sys.argv))
