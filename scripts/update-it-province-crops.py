#!/usr/bin/env python3
"""Italia por provincia, ano a ano: superficie, produccion y rendimiento de los cultivos principales (ISTAT, estadistica anual de cultivos).
Fuente: ISTAT, servicio SDMX https://esploradati.istat.it/SDMXWS/rest/, flujo IT1,101_1015_DF_DCSP_COLTIVAZIONI_2 ("Areas and production - overall data - provinces").
Licencia: CC BY 4.0 (ISTAT, fuente istat). Tipos de dato: ART superficie total (ha), PA_EXT superficie en produccion (ha), HP_Q_EXT produccion recolectada (quintales; 1 q = 100 kg).
Una sola consulta con todas las provincias: ISTAT limita las peticiones (unas 5 por minuto), asi que se pide todo junto y se reintenta con pausas.
Salida: data/it-province-crops/<REGION>.json (regiones y provincias como en data/it-province, que es la lista de referencia) + index.json.
Controles (si fallan no se escribe nada): 100+ provincias con produccion, sin negativos, y la suma de las provincias no pasa del total nacional publicado por ISTAT (mas un 3 %) en el ultimo ano.
Solo anos ya cerrados (hasta el ano anterior al actual): el ano en curso son intenciones y estimaciones, no datos. Un valor ausente queda como hueco (null): nunca se rellena.
Uso: update-it-province-crops.py [--out DIRECTORIO] [--raw ARCHIVO.csv]"""
import csv, datetime, io, json, sys, time, urllib.request, urllib.error
sys.path.insert(0, str(__import__('pathlib').Path(__file__).resolve().parent)); import sdmx_heal
from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]
B = "https://esploradati.istat.it/SDMXWS/rest/data/IT1,101_1015_DF_DCSP_COLTIVAZIONI_2/"
UA = {"User-Agent": "Mozilla/5.0 (compatible; DehesaIndex/1.0; +https://dehesaindex.com)", "Accept": "application/vnd.sdmx.data+csv;version=1.0.0"}
CROPS = ["COMMEAT", "WHEATD", "BARLEY", "MAIZE", "OATS", "RICE", "SORGH", "SUNFLO", "SOYA", "RAPE", "BEETS", "POTA", "OFTP", "OLIVO", "WINEES", "TABLEGRAPES", "APPLE", "PEACH", "PEAR"]
Y0 = 2006
LOG = []
def log(*a):
    s = " ".join(str(x) for x in a); LOG.append(s); print(s, flush=True)
def fetch(y1):
    key = "A..ART%2BPA_EXT%2BHP_Q_EXT." + "%2B".join(CROPS) + ".ALL"
    u = B + key + "?startPeriod=%d&endPeriod=%d&detail=dataonly" % (Y0, y1)
    last = None
    for i in range(5):
        try:
            with sdmx_heal.open_healing(lambda x: urllib.request.Request(x, headers=UA), u, log=log, timeout=170) as r: return r.read().decode("utf-8")
        except Exception as e: last = e; log("reintento", i + 1, repr(e)[:100]); time.sleep(30 * (i + 1))
    raise RuntimeError("ISTAT no responde: %r" % (last,))
def provinces(root):
    """provincia (codigo ISTAT) -> (region, nombre), de data/it-province (la lista de referencia del sitio)."""
    out = {}
    for f in sorted((root / "data" / "it-province").glob("*.json")):
        if f.name == "index.json": continue
        d = json.loads(f.read_text(encoding="utf-8"))
        for pid, p in d["provinces"].items(): out[pid] = (d["region"], p["n"])
    return out
def build(text, prov, y1, now):
    ys = list(range(Y0, y1 + 1)); ix = {y: i for i, y in enumerate(ys)}
    P, NAT = {}, {}
    for r in csv.DictReader(io.StringIO(text)):
        v = r["OBS_VALUE"]; y = int(r["TIME_PERIOD"])
        if v == "" or y not in ix: continue
        v = float(v); a, t, c = r["REF_AREA"], r["DATA_TYPE"], r["TYPE_OF_CROP"]
        if v < 0: raise ValueError("valor negativo %s %s %s %s" % (a, t, c, y))
        if a == "IT": NAT[(t, c, y)] = v
        if a in prov:
            k = {"ART": "a", "PA_EXT": "pa", "HP_Q_EXT": "p"}.get(t)
            if k: P.setdefault(a, {}).setdefault(c, {}).setdefault(k, [None] * len(ys))[ix[y]] = round(v / 10, 1) if k == "p" else round(v, 1)   # produccion en toneladas
    with_prod = [a for a in P if any(d.get("p") and any(x is not None for x in d["p"]) for d in P[a].values())]
    if len(with_prod) < 100: raise ValueError("solo %d provincias con produccion (se esperaban 100+)" % len(with_prod))
    over = []
    for c in CROPS:
        s = sum((P[a][c]["p"][-1] or 0) for a in P if c in P[a] and "p" in P[a][c]); n = NAT.get(("HP_Q_EXT", c, ys[-1]))
        if n and s > n / 10 * 1.03 + 1: over.append((c, round(s), round(n / 10)))
    if over: raise ValueError("la suma de provincias supera el total nacional: %s" % over)
    regs = {}
    for a, cr in P.items():
        reg, name = prov[a]
        regs.setdefault(reg, {})[a] = {"n": name, "c": {c: {k: v for k, v in d.items() if any(x is not None for x in v)} for c, d in cr.items() if any(any(x is not None for x in v) for v in d.values())}}
    return ys, regs, len(with_prod)
def main():
    out = ROOT / "data" / "it-province-crops"; args = sys.argv[1:]
    if "--out" in args: out = Path(args[args.index("--out") + 1])
    y1 = datetime.datetime.now(datetime.timezone.utc).year - 1
    now = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    try:
        text = Path(args[args.index("--raw") + 1]).read_text(encoding="utf-8") if "--raw" in args else fetch(y1)
        ys, regs, n = build(text, provinces(ROOT), y1, now)
    except Exception as e:
        log("FALLO:", repr(e)[:300]); (ROOT / "data" / "it-province-crops-log.txt").write_text("\n".join(LOG) + "\n"); return 1
    src = {"id": "istat", "name": "ISTAT, Coltivazioni: superfici e produzioni, dati provinciali (IstatData)", "url": "https://esploradati.istat.it/databrowser/#/it/dw/categories/IT1,Z0810AGR,1.0/DCSP_COLTIVAZIONI", "license": "CC BY 4.0 (ISTAT)"}
    out.mkdir(parents=True, exist_ok=True); tot = 0
    for reg, provs in sorted(regs.items()):
        p = out / (reg + ".json"); p.write_text(json.dumps({"schemaVersion": 1, "generatedAt": now, "source": src, "region": reg, "years": [ys[0], ys[-1]], "units": {"a": "ha total area", "pa": "ha area in production", "p": "tonnes harvested (ISTAT quintals / 10)"}, "provinces": provs}, ensure_ascii=False, separators=(",", ":")), encoding="utf-8"); tot += p.stat().st_size
    (out / "index.json").write_text(json.dumps({"schemaVersion": 1, "generatedAt": now, "source": src, "years": [ys[0], ys[-1]], "crops": CROPS, "regions": sorted(regs)}, separators=(",", ":")), encoding="utf-8")
    log("OK: %d provincias en %d regiones, %d cultivos, anos %d-%d, %d KB" % (n, len(regs), len(CROPS), ys[0], ys[-1], tot // 1024))
    (ROOT / "data" / "it-province-crops-log.txt").write_text("\n".join(LOG) + "\n"); return 0
if __name__ == "__main__": sys.exit(main())
