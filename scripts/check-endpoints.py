#!/usr/bin/env python3
"""Vigilancia semanal de las direcciones de datos que descargan los scripts (fuentes oficiales).

Complementa a check-source-links.mjs (que mira paginas web y licencias): aqui se prueba la direccion EXACTA de los ficheros y APIs
que usan scripts/update-*.py|mjs, para enterarnos de que una fuente la ha movido (404/410) antes de que falle la ejecucion programada.
Solo se consideran fuentes oficiales que no suelen bloquear a programas; un 403/429/5xx o un tiempo agotado NO es «movida» y no avisa.
Una direccion se da por perdida tras 2 comprobaciones semanales seguidas con 404/410. Escribe data/endpoint-watch.json.
"""
import concurrent.futures as cf, datetime, json, re, sys, time, urllib.error, urllib.request
from pathlib import Path
from urllib.parse import urlsplit
ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "data" / "endpoint-watch.json"
HOSTS = ("abs.gov.au", "europa.eu", "istat.it", "usda.gov", "ec.europa.eu")   # Eurostat, Comision, ABS, ISTAT, USDA
UA = "DehesaIndex/1.0 (+https://dehesaindex.com)"
RUNS_TO_ALERT = 2
URL_RE = re.compile(r"https?://[^\s\"'`\\)<>\],;]+")

def urls_in_scripts():
    found = {}
    for p in sorted((ROOT / "scripts").glob("update-*.py")) + sorted((ROOT / "scripts").glob("update-*.mjs")):
        for m in URL_RE.finditer(p.read_text(encoding="utf-8", errors="ignore")):
            u = m.group(0).rstrip(".")
            cut = re.search(r"[%{$]", u)
            if cut:   # direccion con huecos: solo vale si el hueco cae en la consulta (despues de «?»)
                head = u[:cut.start()]
                if "?" not in head: continue
                u = head.rstrip("&?=")
                if "?" not in u: continue
            host = urlsplit(u).hostname or ""
            if not any(host == h or host.endswith("." + h) for h in HOSTS): continue
            sp = urlsplit(u); last = sp.path.rstrip("/").rsplit("/", 1)[-1]
            if re.search(r"(MM|YY|DD)", last): continue   # plantillas como cofdMMYY.txt
            if not (sp.query or re.search(r"\.(xlsx?|csv|json|zip|xml|txt|pdf|gz|tsv)$", last, re.I)): continue   # solo ficheros concretos o llamadas con parametros: las bases de API y las paginas web dan 404 sin ser un fallo
            found.setdefault(u, set()).add(p.name)
    return found

def probe(u):
    for method in ("HEAD", "GET"):
        try:
            req = urllib.request.Request(u, method=method, headers={"User-Agent": UA, "Accept": "*/*"})
            with urllib.request.urlopen(req, timeout=25) as r:
                if method == "GET": r.read(512)
                return r.status
        except urllib.error.HTTPError as e:
            if method == "HEAD" and e.code in (400, 403, 405, 501): continue   # HEAD no permitido: se prueba con GET
            return e.code
        except Exception:
            if method == "HEAD": continue
            return 0
    return 0

def main():
    today = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%d")
    prev = {}
    try: prev = {x["url"]: x for x in json.loads(OUT.read_text())["urls"]}
    except Exception: pass
    found = urls_in_scripts(); print("direcciones a comprobar:", len(found), flush=True)
    res = {}
    by_host = {}
    for u in found: by_host.setdefault(urlsplit(u).hostname, []).append(u)
    def run_host(us):
        out = {}
        for u in us: out[u] = probe(u); time.sleep(0.4)
        return out
    with cf.ThreadPoolExecutor(max_workers=6) as ex:
        for d in ex.map(run_host, by_host.values()): res.update(d)
    urls, items = [], []
    summ = {"ok": 0, "missing": 0, "blocked": 0, "error": 0}
    for u, st in sorted(res.items()):
        if st in (404, 410):
            n = prev.get(u, {}).get("missingRuns", 0) + 1 if prev.get(u, {}).get("checkedAt") != today else prev[u]["missingRuns"]
            summ["missing"] += 1
            urls.append({"url": u, "status": st, "missingRuns": n, "checkedAt": today, "scripts": sorted(found[u])})
            if n >= RUNS_TO_ALERT:
                items.append({"kind": "moved", "id": sorted(found[u])[0], "text": "%s: la direccion %s ya no existe (%d) en %d comprobaciones seguidas; la usa %s" % (sorted(found[u])[0], u[:140], st, n, ", ".join(sorted(found[u])[:3]))})
        elif st in (401, 403, 429): summ["blocked"] += 1
        elif st == 0 or st >= 500: summ["error"] += 1
        else: summ["ok"] += 1
    doc = {"schemaVersion": 1, "checkedAt": today, "checked": len(res), "total": len(res), "summary": summ, "items": items, "urls": urls,
           "note": "Direcciones literales de scripts/update-*.py|mjs en fuentes oficiales (ABS, Eurostat, Comision Europea, ISTAT, USDA). Solo 404/410 cuentan como movida; 401/403/429, errores 5xx y tiempos agotados se ignoran. Aviso tras %d comprobaciones semanales seguidas." % RUNS_TO_ALERT}
    OUT.write_text(json.dumps(doc, ensure_ascii=False, indent=1) + "\n")
    print("resumen:", summ, "| avisos:", len(items))
    for x in urls: print("  404:", x["url"][:120], x["scripts"][:2])
main()
