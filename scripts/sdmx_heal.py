#!/usr/bin/env python3
"""Auto-recuperacion ante cambios de version en APIs SDMX (ABS, ISTAT). Solo se usa DESPUES de un 404: nunca cambia una peticion que funciona.
- ABS: la version va en la direccion (ABS,FLUJO,1.0.0). Sin version el ABS sirve la vigente, asi que se quita y se reintenta.
- ISTAT: la version va en el identificador (..._DF_X_2). Se pide el listado de flujos y se prueba el mismo identificador con el sufijo mas alto
  (y despues el resto de sufijos del mismo nombre, de mayor a menor).
Siempre se avisa en el registro del script (AVISO ...) para que se vea que la fuente cambio; los controles de cada script validan los datos nuevos
y, si no cuadran, no se escribe nada. Funciones puras de direccion + una consulta de red acotada; sin dependencias externas."""
import re, urllib.error, urllib.request
UA = "DehesaIndex/1.0 (+https://dehesaindex.com)"
ABS_RE = re.compile(r"(/rest/data/ABS,[A-Za-z0-9_]+),\d+(?:\.\d+)*")
ISTAT_RE = re.compile(r"(/SDMXWS/rest/data/IT1,)([A-Za-z0-9_]*?DF_[A-Za-z0-9_]*?)_(\d+)(?=[,/?])")

def abs_unversioned(url):
    """Misma direccion sin la version del flujo (el ABS responde con la vigente). None si la direccion no lleva version."""
    n = ABS_RE.sub(r"\1", url, count=1)
    return n if n != url else None

_ISTAT_FLOWS = {}
def istat_flow_ids():
    """Identificadores de flujo del ISTAT (IT1), cacheados. Vacio si no se puede consultar."""
    if "ids" in _ISTAT_FLOWS: return _ISTAT_FLOWS["ids"]
    ids = []
    try:
        rq = urllib.request.Request("https://esploradati.istat.it/SDMXWS/rest/dataflow/IT1?detail=allstubs", headers={"User-Agent": UA})
        ids = re.findall(r'<structure:Dataflow id="([^"]+)"', urllib.request.urlopen(rq, timeout=90).read().decode("utf-8", "replace"))
    except Exception:
        ids = []
    _ISTAT_FLOWS["ids"] = ids
    return ids

def istat_candidates(url):
    """Direcciones alternativas (otros sufijos del mismo flujo, de mayor a menor), sin repetir la actual."""
    m = ISTAT_RE.search(url)
    if not m: return []
    base, cur = m.group(2), m.group(3)
    suf = sorted({int(x[len(base) + 1:]) for x in istat_flow_ids() if x.startswith(base + "_") and x[len(base) + 1:].isdigit()}, reverse=True)
    return [ISTAT_RE.sub(lambda mm: "%s%s_%d" % (mm.group(1), base, s), url, count=1) for s in suf if str(s) != cur]

def alternatives(url):
    """Todas las direcciones a probar tras un 404, mejores primero."""
    out = []
    a = abs_unversioned(url)
    if a: out.append(a)
    out += istat_candidates(url)
    return out

def open_healing(request_factory, url, log=print, **kw):
    """urlopen con auto-recuperacion: prueba la direccion tal cual; solo si da 404 prueba las alternativas y lo anota con AVISO.
    request_factory(url) -> urllib.request.Request. Devuelve la respuesta abierta o relanza el 404 original."""
    try:
        return urllib.request.urlopen(request_factory(url), **kw)
    except urllib.error.HTTPError as e:
        if e.code != 404: raise
        first = e
    for alt in alternatives(url):
        try:
            r = urllib.request.urlopen(request_factory(alt), **kw)
            log("AVISO: la fuente ya no sirve %s (404); se usa %s. Hay que actualizar el script." % (url.split("?")[0][-90:], alt.split("?")[0][-90:]))
            return r
        except urllib.error.HTTPError as e:
            if e.code != 404: raise
    raise first
