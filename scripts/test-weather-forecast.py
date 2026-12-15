#!/usr/bin/env python3
"""Test sin red de scripts/update-weather-forecast.py: dias locales (pasos horarios y bloques de 6 h), primer dia parcial, avisos de helada,
calor fuerte y lluvia intensa con sus umbrales, y fallo cerrado (si fallan mas del 10 % de los puntos no se toca el fichero).
Uso: python3 scripts/test-weather-forecast.py"""
import datetime, importlib.util, json, subprocess, sys, tempfile
from pathlib import Path
from zoneinfo import ZoneInfo
ROOT = Path(__file__).resolve().parents[1]
sp = importlib.util.spec_from_file_location("m", ROOT / "scripts" / "update-weather-forecast.py"); m = importlib.util.module_from_spec(sp); sp.loader.exec_module(m)
UTC = datetime.timezone.utc
bad = 0
def check(name, ok, got=""):
    global bad
    bad += not ok; print(("OK   " if ok else "FALLO"), name, got if not ok else "")

def doc(now, temp=lambda t: 10.0, rain=lambda t: 0.0, hours=60, days=10):
    """Respuesta sintetica como la de Locationforecast «complete»: pasos horarios las primeras `hours` horas y despues bloques de 6 h."""
    ts, t = [], now.replace(minute=0, second=0)
    end = now + datetime.timedelta(days=days)
    while t < end:
        d = {"instant": {"details": {"air_temperature": temp(t)}}}
        if t < now + datetime.timedelta(hours=hours):
            d["next_1_hours"] = {"details": {"precipitation_amount": rain(t)}}
            d["next_6_hours"] = {"details": {"precipitation_amount": 99.0, "air_temperature_max": 99.0, "air_temperature_min": -99.0}}  # no debe usarse mientras haya pasos horarios
            step = 1
        else:
            if t.hour % 6: t += datetime.timedelta(hours=1); continue
            vals = [temp(t + datetime.timedelta(hours=h)) for h in range(6)]
            d["next_6_hours"] = {"details": {"precipitation_amount": sum(rain(t + datetime.timedelta(hours=h)) for h in range(6)), "air_temperature_max": max(vals), "air_temperature_min": min(vals)}}
            step = 6
        ts.append({"time": t.strftime("%Y-%m-%dT%H:%M:%SZ"), "data": d}); t += datetime.timedelta(hours=step)
    return {"geometry": {"coordinates": [0, 0, 123]}, "properties": {"meta": {"updated_at": now.strftime("%Y-%m-%dT%H:%M:%SZ")}, "timeseries": ts}}

tz = ZoneInfo("Europe/Madrid")
now = datetime.datetime(2026, 12, 13, 7, 0, tzinfo=UTC)   # 08:00 en Madrid

# 1. dias locales: temperatura que sube 1 grado por hora local del dia (0..23) -> max 23, min 0 en dias completos
f = lambda t: float(t.astimezone(tz).hour)
r = m.daily(doc(now, temp=f), tz, now)
check("primer dia parcial desde las 8 h", r[0][0] == "2026-12-13" and len(r[0]) == 6 and r[0][5] == 8, r[:1])
check("primer dia parcial: minima de las horas que quedan", r[0][2] == 8.0, r[0])
check("7 dias completos detras", len(r) == 8 and all(len(x) == 5 for x in r[1:]), [x[0] for x in r])
check("dias completos (horarios): max 23 y min 0", r[1][1] == 23.0 and r[1][2] == 0.0, r[1])
check("dias completos (bloques de 6 h): max 23 y min 0", r[5][1] == 23.0 and r[5][2] == 0.0, r[5])
check("dias consecutivos", all((datetime.date.fromisoformat(r[i][0]) - datetime.date.fromisoformat(r[i - 1][0])).days == 1 for i in range(1, len(r))))

# 1b. huso de media hora justo tras la medianoche local (Adelaida, 13:40 UTC = 00:10 del dia siguiente): el paso de las 13:00 UTC
# cae en el dia local anterior y no debe salir como un dia de una sola hora delante del dia parcial
tz_ad = ZoneInfo("Australia/Adelaide"); now_ad = datetime.datetime(2026, 12, 15, 13, 40, tzinfo=UTC)
r = m.daily(doc(now_ad), tz_ad, now_ad)
check("Adelaida 00:10: el primer dia es el 16 y es el parcial", r[0][0] == "2026-12-16" and len(r[0]) == 6 and all(len(x) == 5 for x in r[1:]), [x[0] for x in r])

# 2. lluvia: 1 mm cada hora -> 24 mm el dia completo, sin contar dos veces el bloque de 6 h mientras hay pasos horarios
r = m.daily(doc(now, rain=lambda t: 1.0), tz, now)
check("lluvia de un dia completo = 24 mm (horario)", r[1][3] == 24.0, r[1])
check("lluvia de un dia completo = 24 mm (bloques)", r[5][3] == 24.0, r[5])
check("aviso de lluvia intensa con 24 mm", "R" in r[1][4], r[1])

# 3. avisos con umbrales: helada <= 0, calor > 35, lluvia >= 20
check("helada justo en 0", m.flags(5, 0.0, 0) == "F")
check("sin helada a 0,1", m.flags(5, 0.1, 0) == "")
check("35 justos no es calor fuerte", m.flags(35.0, 20, 0) == "")
check("35,1 es calor fuerte", m.flags(35.1, 20, 0) == "H")
check("20 mm es lluvia intensa", m.flags(10, 5, 20.0) == "R")
check("19,9 mm no", m.flags(10, 5, 19.9) == "")
check("varios avisos a la vez", m.flags(36, -1, 30) == "FHR")
r = m.daily(doc(now, temp=lambda t: 35.04), tz, now)
check("el aviso se calcula con la cifra redondeada (35,04 -> 35,0: sin aviso)", r[1][1] == 35.0 and r[1][4] == "", r[1])

# 4. prevision corta: solo dias cubiertos enteros
r = m.daily(doc(now, days=4), tz, now)
check("prevision de 4 dias: no se inventan dias", len(r) <= 4 and r[-1][0] <= "2026-12-16", [x[0] for x in r])

# 4b. departamentos de Francia y provincias de Italia
regs = json.loads((ROOT / "scripts" / "ref" / "forecast-points.json").read_text(encoding="utf-8"))["points"]
fr, it = dict(m.sub_points("FR")), dict(m.sub_points("IT"))
check("96 departamentos de Francia metropolitana", len(fr) == 96, len(fr))
check("107 provincias de Italia", len(it) == 107, len(it))
check("toda region padre existe en region.html", all(p["parent"] in regs["FR"] for p in fr.values()) and all(p["parent"] in regs["IT"] for p in it.values()))
check("las 13 regiones francesas tienen departamentos", {p["parent"] for p in fr.values()} == set(regs["FR"]), set(regs["FR"]) - {p["parent"] for p in fr.values()})
check("Trentino-Alto Adige con Bolzano y Trento", sorted(k for k, p in it.items() if p["parent"] == "TAA") == ["ITH10", "ITH20"])
check("alta montaña sustituida por la capital (Hautes-Alpes -> Gap, Bolzano)", fr["FRL02"].get("place") == "Gap" and it["ITH10"].get("place") == "Bolzano")
check("punto interior sin capital donde no hace falta (Gironde)", "place" not in fr["FRI12"], fr["FRI12"])

# 5. fallo cerrado y punto suelto con la prevision anterior
with tempfile.TemporaryDirectory() as tmp:
    tmp = Path(tmp); loc = tmp / "loc"; loc.mkdir(); out = tmp / "wf.json"
    pts = json.loads((ROOT / "scripts" / "ref" / "forecast-points.json").read_text(encoding="utf-8"))["points"]
    ids = sorted(pts["ES"])
    for rid in ids: (loc / ("ES-%s.json" % rid)).write_text(json.dumps(doc(now)), encoding="utf-8")
    provs = [pid for pid, _ in m.es_provinces()]
    for pid in provs: (loc / ("ES-P%s.json" % pid)).write_text(json.dumps(doc(now)), encoding="utf-8")
    run = lambda: subprocess.run([sys.executable, str(ROOT / "scripts" / "update-weather-forecast.py"), "--only", "ES", "--local", str(loc), "--now", "2026-12-13T07:00:00Z", "--out", str(out)], capture_output=True, text=True)
    p = run(); d = json.loads(out.read_text(encoding="utf-8")) if out.exists() else {}
    check("pasada completa de España", p.returncode == 0 and len(d.get("points", {}).get("ES", {})) == len(ids), p.stdout[-300:] + p.stderr[-300:])
    check("altitud del punto", d["points"]["ES"][ids[0]]["alt"] == 123)
    pv = d.get("provinces", {}).get("ES", {})
    check("50 provincias con su comunidad y su capital", len(pv) == 50 and pv["04"]["parent"] == "AN" and pv["04"]["name"] == "Almería" and pv["04"]["place"] == "Almería", len(pv))
    check("todas las comunidades de las provincias existen en region.html", {v["parent"] for v in pv.values()} <= set(ids), {v["parent"] for v in pv.values()} - set(ids))
    check("Canarias en hora de Canarias", pv["35"]["tz"] == "Atlantic/Canary" and pv["38"]["tz"] == "Atlantic/Canary", (pv["35"]["tz"], pv["38"]["tz"]))
    (loc / ("ES-%s.json" % ids[0])).write_text("{}", encoding="utf-8")
    p = run(); d2 = json.loads(out.read_text(encoding="utf-8"))
    o = d2["points"]["ES"].get(ids[0], {})
    check("un punto que falla conserva la prevision anterior marcada", p.returncode == 0 and o.get("stale") is True and o.get("days"), p.stdout[-300:])
    before = out.read_text(encoding="utf-8")
    for rid in ids[:4]: (loc / ("ES-%s.json" % rid)).write_text("{}", encoding="utf-8")
    for pid in provs[:4]: (loc / ("ES-P%s.json" % pid)).write_text("{}", encoding="utf-8")   # 8 de 67 puntos (> 10 %)
    p = run()
    check("mas del 10 %% de fallos: salida en rojo y fichero intacto", p.returncode != 0 and out.read_text(encoding="utf-8") == before, p.stdout[-300:])
sys.exit(1 if bad else 0)
