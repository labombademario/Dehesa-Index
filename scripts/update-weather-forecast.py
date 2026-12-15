#!/usr/bin/env python3
"""Prevision del tiempo a 7 dias por region (fichas de region.html) -> data/weather-forecast.json

Fuente: MET Norway (Instituto Meteorologico de Noruega), API Locationforecast 2.0 «complete» (https://api.met.no/weatherapi/locationforecast/2.0/),
datos con licencia CC BY 4.0 (uso comercial permitido citando la fuente). Condiciones de la API (https://api.met.no/doc/TermsOfService):
identificarse con un User-Agent con contacto, no pasar de 20 peticiones por segundo, coordenadas con 4 decimales como maximo y
no pedir lo mismo antes de que caduque (cabecera Expires). Aqui: una pasada cada 6 h, una peticion cada ~0,3 s y coordenadas con 2 decimales.
No se guarda la respuesta cruda (unos 60 KB por punto): solo el resumen diario.

Un punto por region: scripts/ref/forecast-points.json (punto representativo dentro de la region, generado por scripts/build-region-maps.py).
Por cada dia local (zona horaria de la region): maxima y minima (°C) y lluvia total (mm). Se usan los pasos horarios mientras la fuente los
da (unos 2,5 dias) y despues los bloques de 6 h con su maxima y minima. Un bloque que cruza la medianoche se cuenta en el dia en que empieza.
El primer dia es «hoy desde la hora de la prevision» (parcial, se marca); despues, solo dias completos, hasta 7.
Avisos (umbrales propios de Dehesa Index, NO son avisos oficiales): helada si la minima es <= 0 °C, calor fuerte si la maxima pasa de 35 °C,
lluvia intensa si el dia suma 20 mm o mas.
Fallo cerrado: si fallan mas del 10 % de los puntos no se escribe nada (se conserva el fichero anterior). Si falla un punto suelto se conserva
su prevision anterior quitando los dias ya pasados (y se marca), o se omite si no la habia.
En España, ademas, un punto por provincia (su capital, el mismo de la pagina de clima) dentro de la ficha de cada comunidad;
en Francia uno por departamento y en Italia uno por provincia (scripts/ref/forecast-subpoints.json).
Uso: python3 scripts/update-weather-forecast.py [--only ES,US] [--out FICHERO] [--local carpeta con <CC>-<ID>.json] [--now 2026-12-13T08:00:00Z]"""
import argparse, datetime, json, sys, time, urllib.error, urllib.request
from pathlib import Path
from zoneinfo import ZoneInfo
ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "data" / "weather-forecast.json"
POINTS = ROOT / "scripts" / "ref" / "forecast-points.json"
OVERRIDE = ROOT / "scripts" / "ref" / "forecast-points-override.json"   # localidad agricola en vez del punto geometrico (alta montaña, desierto, norte)
API = "https://api.met.no/weatherapi/locationforecast/2.0/complete?lat=%.2f&lon=%.2f"
UA = "dehesaindex.com/1.0 (+https://dehesaindex.com; dehesaindex@gmail.com)"
FROST_C, HEAT_C, RAIN_MM = 0.0, 35.0, 20.0
DAYS = 7
MAX_FAIL = 0.10
UTC = datetime.timezone.utc
TZ = {"FR": "Europe/Paris", "IT": "Europe/Rome", "DE": "Europe/Berlin", "BE": "Europe/Brussels", "PL": "Europe/Warsaw", "PT": "Europe/Lisbon", "CH": "Europe/Zurich",
      "IE": "Europe/Dublin", "EL": "Europe/Athens", "FI": "Europe/Helsinki", "BG": "Europe/Sofia", "HR": "Europe/Zagreb", "LT": "Europe/Vilnius", "SK": "Europe/Bratislava",
      "CZ": "Europe/Prague", "HU": "Europe/Budapest", "RO": "Europe/Bucharest", "SE": "Europe/Stockholm", "SI": "Europe/Ljubljana", "UK": "Europe/London",
      "UY": "America/Montevideo", "AR": "America/Argentina/Buenos_Aires", "DK": "Europe/Copenhagen", "NL": "Europe/Amsterdam", "AT": "Europe/Vienna", "ES": "Europe/Madrid"}
# zona horaria principal de cada estado o provincia (en los que tienen dos, la de la mayor parte del territorio)
TZ_REGION = {
    "ES": {"CN": "Atlantic/Canary"}, "PT": {"AZO": "Atlantic/Azores", "MAD": "Atlantic/Madeira"},
    "US": dict([(s, "America/New_York") for s in "CT DE DC FL GA IN KY ME MD MA MI NH NJ NY NC OH PA RI SC VT VA WV".split()] +
               [(s, "America/Chicago") for s in "AL AR IL IA KS LA MN MS MO NE ND OK SD TN TX WI".split()] +
               [(s, "America/Denver") for s in "CO MT NM UT WY".split()] + [("ID", "America/Boise"), ("AZ", "America/Phoenix")] +
               [(s, "America/Los_Angeles") for s in "CA NV OR WA".split()] + [("AK", "America/Anchorage"), ("HI", "Pacific/Honolulu")]),
    "CA": {"AB": "America/Edmonton", "BC": "America/Vancouver", "MB": "America/Winnipeg", "NB": "America/Moncton", "NL": "America/St_Johns", "NS": "America/Halifax",
           "NT": "America/Yellowknife", "NU": "America/Rankin_Inlet", "ON": "America/Toronto", "PE": "America/Halifax", "QC": "America/Toronto", "SK": "America/Regina", "YT": "America/Whitehorse"},
    "AU": {"NSW": "Australia/Sydney", "VIC": "Australia/Melbourne", "QLD": "Australia/Brisbane", "SA": "Australia/Adelaide", "WA": "Australia/Perth", "TAS": "Australia/Hobart",
           "NT": "Australia/Darwin", "ACT": "Australia/Sydney"},
}
LOG = []
def log(*a):
    s = " ".join(str(x) for x in a); LOG.append(s); print(s)

def tz_of(cc, rid):
    z = TZ_REGION.get(cc, {}).get(rid) or TZ.get(cc)
    if not z: raise KeyError("sin zona horaria para %s-%s" % (cc, rid))
    return ZoneInfo(z)

def ptime(s): return datetime.datetime.strptime(s, "%Y-%m-%dT%H:%M:%SZ").replace(tzinfo=UTC)

def flags(tmax, tmin, rain):
    f = ""
    if tmin is not None and tmin <= FROST_C: f += "F"
    if tmax is not None and tmax > HEAT_C: f += "H"
    if rain is not None and rain >= RAIN_MM: f += "R"
    return f

def daily(doc, tz, now):
    """timeseries de MET Norway -> [[fecha, max, min, lluvia, avisos, hora_inicio_si_parcial]] en hora local. Solo dias con cobertura completa,
    salvo el primero (hoy desde la primera hora), que se marca con la hora local en que empieza."""
    ts = sorted(doc["properties"]["timeseries"], key=lambda t: t["time"])
    ivs = []  # (inicio, fin, max, min, lluvia) sin solaparse en la lluvia
    covered = None
    for t in ts:
        t0 = ptime(t["time"]); d = t["data"]
        if t0 + datetime.timedelta(hours=1) <= now: continue
        inst = d.get("instant", {}).get("details", {}).get("air_temperature")
        if covered is not None and t0 < covered:
            if inst is not None: ivs.append((t0, t0, inst, inst, 0.0))  # temperatura del instante dentro de un tramo ya contado (solo la lluvia se omite)
            continue
        n1, n6 = d.get("next_1_hours"), d.get("next_6_hours")
        if n1 and "precipitation_amount" in n1.get("details", {}):
            ivs.append((t0, t0 + datetime.timedelta(hours=1), inst, inst, n1["details"]["precipitation_amount"])); covered = t0 + datetime.timedelta(hours=1)
        elif n6 and "precipitation_amount" in n6.get("details", {}):
            det = n6["details"]
            hi = det.get("air_temperature_max", inst); lo = det.get("air_temperature_min", inst)
            if inst is not None: hi = inst if hi is None else max(hi, inst); lo = inst if lo is None else min(lo, inst)
            ivs.append((t0, t0 + datetime.timedelta(hours=6), hi, lo, det["precipitation_amount"])); covered = t0 + datetime.timedelta(hours=6)
        else:
            break  # fin de la prevision util
    if not ivs: return []
    end = max(b for _, b, _, _, _ in ivs)
    start_local = max(ivs[0][0], now).astimezone(tz)
    days = {}
    for a, b, hi, lo, rain in ivs:
        k = a.astimezone(tz).date()
        r = days.setdefault(k, [None, None, 0.0])
        if hi is not None: r[0] = hi if r[0] is None else max(r[0], hi)
        if lo is not None: r[1] = lo if r[1] is None else min(r[1], lo)
        r[2] += rain or 0.0
    out = []
    first = start_local.date()
    for k in sorted(days):
        if k < first: continue  # el paso de la hora en curso puede caer en el dia local anterior (husos de media hora, p. ej. Adelaida justo tras medianoche): no es un dia
        day_end =datetime.datetime.combine(k + datetime.timedelta(days=1), datetime.time(0), tz)
        if end < day_end.astimezone(UTC) - datetime.timedelta(hours=1): break  # dia sin cubrir entero (se admite 1 h por bloques que cruzan la medianoche)
        hi, lo, rain = days[k]
        if hi is None or lo is None: continue
        hi, lo, rain = round(hi, 1), round(lo, 1), round(rain, 1)  # los avisos se calculan con las cifras publicadas
        row = [k.isoformat(), hi, lo, rain, flags(hi, lo, rain)]
        if k == first and (start_local.hour or start_local.minute): row.append(start_local.hour)
        out.append(row)
        if len(out) >= DAYS + (1 if len(out[0]) == 6 else 0): break
    return out

def fetch(lat, lon):
    req = urllib.request.Request(API % (lat, lon), headers={"User-Agent": UA, "Accept-Encoding": "identity"})
    for i in range(3):
        try:
            with urllib.request.urlopen(req, timeout=40) as r:
                if r.status == 203: log("aviso: la API marca esta version como obsoleta (203)")
                return json.loads(r.read().decode("utf-8"))
        except urllib.error.HTTPError as e:
            if e.code in (429, 500, 502, 503, 504) and i < 2: time.sleep(10 * (i + 1)); continue
            raise
        except (urllib.error.URLError, TimeoutError):
            if i < 2: time.sleep(5 * (i + 1)); continue
            raise

# Provincias de España (segunda capa dentro de la ficha de cada comunidad): mismo punto que la pagina de clima (capital de provincia,
# data/es-climate-provinces.json). Codigo INE de provincia -> comunidad de region.html y nombre de la provincia.
ES_PROV = {"01": ("PV", "Álava"), "02": ("CM", "Albacete"), "03": ("VC", "Alicante"), "04": ("AN", "Almería"), "05": ("CL", "Ávila"), "06": ("EX", "Badajoz"),
    "07": ("IB", "Illes Balears"), "08": ("CT", "Barcelona"), "09": ("CL", "Burgos"), "10": ("EX", "Cáceres"), "11": ("AN", "Cádiz"), "12": ("VC", "Castellón"),
    "13": ("CM", "Ciudad Real"), "14": ("AN", "Córdoba"), "15": ("GA", "A Coruña"), "16": ("CM", "Cuenca"), "17": ("CT", "Girona"), "18": ("AN", "Granada"),
    "19": ("CM", "Guadalajara"), "20": ("PV", "Gipuzkoa"), "21": ("AN", "Huelva"), "22": ("AR", "Huesca"), "23": ("AN", "Jaén"), "24": ("CL", "León"),
    "25": ("CT", "Lleida"), "26": ("RI", "La Rioja"), "27": ("GA", "Lugo"), "28": ("MD", "Madrid"), "29": ("AN", "Málaga"), "30": ("MC", "Murcia"),
    "31": ("NC", "Navarra"), "32": ("GA", "Ourense"), "33": ("AS", "Asturias"), "34": ("CL", "Palencia"), "35": ("CN", "Las Palmas"), "36": ("GA", "Pontevedra"),
    "37": ("CL", "Salamanca"), "38": ("CN", "Santa Cruz de Tenerife"), "39": ("CB", "Cantabria"), "40": ("CL", "Segovia"), "41": ("AN", "Sevilla"), "42": ("CL", "Soria"),
    "43": ("CT", "Tarragona"), "44": ("AR", "Teruel"), "45": ("CM", "Toledo"), "46": ("VC", "Valencia"), "47": ("CL", "Valladolid"), "48": ("PV", "Bizkaia"),
    "49": ("CL", "Zamora"), "50": ("AR", "Zaragoza")}
ES_PROV_POINTS = ROOT / "data" / "es-climate-provinces.json"

def es_provinces():
    """[(id, punto)] de las 50 provincias con su capital como punto de prevision."""
    out = []
    for p in json.loads(ES_PROV_POINTS.read_text(encoding="utf-8"))["provinces"]:
        if p["id"] not in ES_PROV: raise KeyError("provincia sin comunidad: %s" % p["id"])
        parent, name = ES_PROV[p["id"]]
        out.append((p["id"], {"latlon": [round(p["lat"], 2), round(p["lon"], 2)], "place": p["city"], "name": name, "parent": parent}))
    if len(out) != 50: raise ValueError("se esperaban 50 provincias y hay %d" % len(out))
    return out

SUBPOINTS = ROOT / "scripts" / "ref" / "forecast-subpoints.json"   # departamentos de Francia y provincias de Italia (NUTS 3)

def sub_points(cc):
    """[(id, punto)] de los departamentos (FR) o provincias (IT): punto interior NUTS 3, o la capital si caia en alta montaña (override «sub»)."""
    pts = json.loads(SUBPOINTS.read_text(encoding="utf-8"))["points"][cc]
    ov = json.loads(OVERRIDE.read_text(encoding="utf-8")).get("sub", {}).get(cc, {})
    out = []
    for i, p in sorted(pts.items()):
        q = {"latlon": p["latlon"], "name": p["name"], "parent": p["parent"]}
        if i in ov: q.update(latlon=ov[i]["latlon"], place=ov[i]["place"])
        out.append((i, q))
    return out

def main():
    ap = argparse.ArgumentParser(); ap.add_argument("--only"); ap.add_argument("--out", default=str(OUT)); ap.add_argument("--local"); ap.add_argument("--now")
    a = ap.parse_args()
    now = ptime(a.now) if a.now else datetime.datetime.now(UTC).replace(microsecond=0)
    pts = json.loads(POINTS.read_text(encoding="utf-8"))["points"]
    for cc, v in json.loads(OVERRIDE.read_text(encoding="utf-8"))["points"].items():
        for rid, o in v.items(): pts[cc][rid] = dict(pts[cc][rid], latlon=o["latlon"], place=o["place"])
    only = set(a.only.split(",")) if a.only else None
    out_path = Path(a.out)
    try: prev_doc = json.loads(out_path.read_text(encoding="utf-8"))
    except (OSError, ValueError): prev_doc = {}
    # trabajos: (capa, pais, id, punto). Capa «points» = region de region.html; «provinces» = provincia de España dentro de su comunidad.
    jobs = [("points", cc, rid, p) for cc in sorted(pts) if not only or cc in only for rid, p in sorted(pts[cc].items())]
    if not only or "ES" in only: jobs += [("provinces", "ES", pid, p) for pid, p in es_provinces()]
    for cc in ("FR", "IT"):
        if not only or cc in only: jobs += [("provinces", cc, pid, p) for pid, p in sub_points(cc)]
    res, total, failed, kept = {"points": {}, "provinces": {}}, 0, 0, 0
    for layer, cc, rid, p in jobs:
        total += 1; lat, lon = p["latlon"]; tz = tz_of(cc, p.get("parent") or rid) if layer == "provinces" else tz_of(cc, rid)
        old = (prev_doc.get(layer) or {}).get(cc, {}).get(rid)
        try:
            if a.local:
                f = Path(a.local) / ("%s-%s.json" % (cc, rid if layer == "points" else "P" + rid))
                doc = json.loads(f.read_text(encoding="utf-8"))
            else:
                doc = fetch(lat, lon); time.sleep(0.3)
            days = daily(doc, tz, now)
            if len([d for d in days if len(d) == 5]) < 5: raise ValueError("solo %d dias completos" % len(days))
            r = {"lat": lat, "lon": lon, "tz": str(tz), "place": p.get("place"), "alt": (doc.get("geometry", {}).get("coordinates") or [None, None, None])[2], "updatedAt": doc["properties"]["meta"]["updated_at"], "days": days}
            if layer == "provinces": r = {"name": p["name"], "parent": p["parent"], **r}
            if layer == "provinces" and cc != "ES": r["capital"] = bool(p.get("place"))  # False: punto interior del departamento o provincia
            res[layer].setdefault(cc, {})[rid] = r
        except Exception as e:
            failed += 1; log("FALLO %s %s-%s: %s" % (layer, cc, rid, str(e)[:160]))
            if old and old.get("days"):
                today = now.astimezone(tz).date().isoformat()
                days = [d[:5] for d in old["days"] if d[0] > today]
                if days:
                    kept += 1; o = dict(old); o["days"] = days; o["stale"] = True; res[layer].setdefault(cc, {})[rid] = o
    if not total: log("sin puntos"); sys.exit(1)
    if failed > MAX_FAIL * total:
        log("fallaron %d de %d puntos (> %d %%): no se escribe nada" % (failed, total, MAX_FAIL * 100)); sys.exit(1)
    if only:  # ejecucion parcial: se conservan los demas paises tal cual
        for layer in res:
            for cc, v in (prev_doc.get(layer) or {}).items():
                if cc not in res[layer] and cc not in only: res[layer][cc] = v
    doc = {"schemaVersion": 1, "generatedAt": now.strftime("%Y-%m-%dT%H:%M:%SZ"),
           "source": {"id": "met_norway", "name": "MET Norway (Norwegian Meteorological Institute), Locationforecast 2.0", "url": "https://api.met.no/weatherapi/locationforecast/2.0/documentation",
                      "license": "CC BY 4.0", "licenseUrl": "https://api.met.no/doc/License"},
           "thresholds": {"frostC": FROST_C, "heatC": HEAT_C, "rainMm": RAIN_MM},
           "methodology": "Un punto representativo por region (no una media de toda la region); en España un punto por provincia (su capital) y en Francia e Italia uno por departamento o provincia (punto interior NUTS 3, o la capital si cae en alta montaña). Maxima, minima y lluvia por dia en hora local; el primer dia es parcial (desde la hora indicada). Avisos con umbrales propios de Dehesa Index, no son avisos oficiales.",
           "points": {cc: dict(sorted(v.items())) for cc, v in sorted(res["points"].items())},
           "provinces": {cc: dict(sorted(v.items())) for cc, v in sorted(res["provinces"].items())},
           "log": LOG[-50:]}
    out_path.write_text(json.dumps(doc, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
    n = sum(len(v) for v in doc["points"].values()); m = sum(len(v) for v in doc["provinces"].values())
    log("weather-forecast.json: %d regiones y %d provincias/departamentos (%d fallos, %d con la prevision anterior)" % (n, m, failed, kept))

if __name__ == "__main__":
    main()
