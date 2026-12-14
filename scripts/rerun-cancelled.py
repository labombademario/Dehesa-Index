#!/usr/bin/env python3
"""Vigilante de ejecuciones canceladas o fallidas.
(1) Cancelada en cola: se relanza (workflow_dispatch). (2) Fallida en una ejecucion PROGRAMADA, primer intento y hace menos de RETRY_H horas:
se reintenta una sola vez (rerun-failed-jobs). Casi todos los fallos reales son cortes momentaneos del proveedor; un segundo fallo se queda en rojo. GitHub cancela una ejecucion EN COLA cuando entra otra del mismo grupo de concurrencia (solo cabe una en espera);
esa ejecucion nunca llega a arrancar y el dato se queda sin actualizar. Este script detecta, para cada workflow de datos, que su ULTIMA ejecucion
termino cancelada SIN haber ejecutado ni un job (cancelacion por cola, no un fallo ni una cancelacion a mitad) y la vuelve a lanzar.
Salvaguardas: maximo MAX_PER_RUN relanzamientos por pasada, maximo MAX_PER_DAY por workflow y dia, y nada si ya hay una ejecucion suya en curso.
Uso: GH_TOKEN=... python3 scripts/rerun-cancelled.py [--dry-run]   (repo por GITHUB_REPOSITORY)"""
import time, datetime, json, os, subprocess, sys
MAX_PER_RUN, MAX_PER_DAY, WINDOW_H, RETRY_H, STATUS_STALE_H, FIRST_GRACE_H = 4, 3, 30, 6, 6, 2
def parse(ts): return datetime.datetime.strptime(ts, "%Y-%m-%dT%H:%M:%SZ").replace(tzinfo=datetime.timezone.utc)
def decide(runs, jobs_of, now):
    """runs: ejecuciones (dict de la API). jobs_of(run_id) -> n.º de jobs. Devuelve [(accion, path, run_id)] con accion 'dispatch' o 'retry'."""
    by = {}
    for r in runs:
        if not str(r.get("path", "")).split("/")[-1].startswith("update-"): continue
        by.setdefault(r["path"], []).append(r)
    out = []
    for path, rs in sorted(by.items()):
        rs.sort(key=lambda r: r["created_at"], reverse=True)
        if any(r["status"] != "completed" for r in rs): continue                    # ya hay una en curso o en cola
        last = rs[0]; age = now - parse(last["created_at"])
        if last["conclusion"] == "failure":
            if last.get("event") == "schedule" and int(last.get("run_attempt", 1)) == 1 and age <= datetime.timedelta(hours=RETRY_H): out.append(("retry", path, last["id"]))
            continue
        if last["conclusion"] != "cancelled": continue
        if age > datetime.timedelta(hours=WINDOW_H): continue                       # demasiado vieja: la proxima programada la cubre
        if jobs_of(last["id"]) != 0: continue                                       # llego a ejecutar algo: no es cancelacion de cola
        since = now - datetime.timedelta(hours=24)
        if sum(1 for r in rs if r["event"] == "workflow_dispatch" and parse(r["created_at"]) > since and r["actor"]["login"].endswith("[bot]")) >= MAX_PER_DAY: continue
        out.append(("dispatch", path, last["id"]))
    return out[:MAX_PER_RUN]
def _field(f, lo, hi):
    out = set()
    for part in f.split(","):
        step = 1
        if "/" in part: part, st = part.split("/"); step = int(st)
        if part == "*": a, b = lo, hi
        elif "-" in part: a, b = map(int, part.split("-"))
        else: a = int(part); b = hi if step > 1 else a
        out.update(range(a, b + 1, step))
    return out
def next_cron(cron, after):
    """Primera hora (UTC, sin zona) en que toca el cron despues de «after». Mismo calculo que next_run() de build-pipeline-status.py."""
    try: mi, ho, dom, mo, dow = cron.split()
    except ValueError: return None
    M, H, D, MO = _field(mi, 0, 59), _field(ho, 0, 23), _field(dom, 1, 31), _field(mo, 1, 12)
    W = {x % 7 for x in _field(dow, 0, 7)}
    t = after.replace(second=0, microsecond=0) + datetime.timedelta(minutes=1)
    for _ in range(60 * 24 * 400):
        wd = (t.weekday() + 1) % 7
        day_ok = (t.day in D and wd in W) if (dom == "*" or dow == "*") else (t.day in D or wd in W)
        if t.month in MO and day_ok and t.hour in H and t.minute in M: return t
        t += datetime.timedelta(minutes=1)
    return None
def first_cron_missed(crons, created, now):
    """created: cuando GitHub registro el workflow. True si su PRIMER cron desde entonces ya paso hace mas de FIRST_GRACE_H horas
    (GitHub se lo salto: un «not_run» de ciclo largo, semanal o mensual, se quedaria asi hasta el ciclo siguiente)."""
    if not created or not crons: return False
    utc = datetime.timezone.utc
    c = created.astimezone(utc).replace(tzinfo=None)
    firsts = [x for x in (next_cron(cr, c) for cr in crons) if x]
    return bool(firsts) and min(firsts).replace(tzinfo=utc) <= now - datetime.timedelta(hours=FIRST_GRACE_H)
def decide_late(doc, runs, now, created=None):
    """Crons que GitHub se salta: la ejecucion programada simplemente no existe, asi que no hay nada que relanzar ni cancelado que detectar.
    Con el estado publicado (data/pipeline-status.json) se lanza a mano lo que esta «late» y no tiene ninguna ejecucion reciente ni en curso.
    No toca lo que esta en pausa por fuente caida (sourceUnavailable) ni lo que no tiene cron. Maximo MAX_PER_DAY lanzamientos manuales por workflow y dia.
    Lo «not_run» (nunca ejecutado) se lanza si su ciclo es de un dia o menos, o si su primer cron desde el alta del workflow (created) ya paso.
    Si el propio estado tiene mas de STATUS_STALE_H horas, o su workflow (update-pipeline-status.yml, que tambien reconstruye los derivados) esta «late» o
    no corre desde hace mas de STATUS_STALE_H horas, lo lanza."""
    out = []; STATUS = "update-pipeline-status.yml"
    by = {}
    for r in runs: by.setdefault(str(r.get("path", "")).split("/")[-1], []).append(r)
    def blocked(wf, min_age_h):
        rs = by.get(wf, [])
        if any(r["status"] != "completed" for r in rs): return True                 # en cola o en curso
        if any(now - parse(r["created_at"]) < datetime.timedelta(hours=min_age_h) for r in rs): return True
        since = now - datetime.timedelta(hours=24)
        return sum(1 for r in rs if r["event"] == "workflow_dispatch" and parse(r["created_at"]) > since and r["actor"]["login"].endswith("[bot]")) >= MAX_PER_DAY
    try: gen = parse(doc["generatedAt"])
    except Exception: gen = None
    # OJO: refresh-observatory.yml rehace pipeline-status.json tras cada publicacion de datos, asi que generatedAt casi nunca envejece aunque
    # update-pipeline-status.yml (el UNICO que reconstruye los derivados: catalogo, vistas, relaciones, brief...) lleve horas sin correr.
    # Por eso tambien cuenta su propia entrada: «late» o ultima ejecucion de hace mas de STATUS_STALE_H horas -> los derivados estan viejos.
    ent = next((it for it in doc.get("pipelines", []) if it.get("workflow") == STATUS), None)
    try: last_status = parse((ent or {}).get("last", {}).get("startedAt", ""))
    except Exception: last_status = None
    stale = (gen is not None and now - gen > datetime.timedelta(hours=STATUS_STALE_H)) or (ent is not None and ent.get("status") == "late") \
        or (last_status is not None and now - last_status > datetime.timedelta(hours=STATUS_STALE_H))
    if stale and not blocked(STATUS, 2): out.append(("dispatch", ".github/workflows/" + STATUS, 0))
    for it in doc.get("pipelines", []):
        wf = it.get("workflow", "")
        # «not_run»: un workflow nuevo cuyo primer cron GitHub se salto se queda asi para siempre (nunca pasa a «late»). Si su ciclo es de un dia
        # o menos, ya le toco correr al menos una vez: se lanza igual que lo atrasado. Los de ciclo largo (semanal, mensual) se lanzan cuando su
        # primer cron desde que GitHub registro el workflow (created: {workflow: fecha}) paso hace mas de FIRST_GRACE_H horas sin ejecutarse.
        first = it.get("status") == "not_run" and ((it.get("expectedEveryHours") or 999) <= 24
                                                   or first_cron_missed(it.get("crons"), (created or {}).get(wf), now))
        if (it.get("status") != "late" and not first) or not wf.startswith("update-") or wf == STATUS: continue
        if not it.get("crons") or it.get("sourceUnavailable"): continue
        if blocked(wf, 2): continue
        out.append(("dispatch", ".github/workflows/" + wf, 0))
    return out
def gh(*a):
    # la API de GitHub devuelve a ratos una respuesta vacia o 5xx: hasta 3 intentos con espera antes de dar el error.
    # Las acciones (POST: lanzar con /dispatches, relanzar con /rerun-failed-jobs) responden 204/201 SIN cuerpo cuando salen bien:
    # ahi un codigo 0 es exito y NO se reintenta (antes se repetian y cada workflow se lanzaba 3 veces). Solo las lecturas exigen cuerpo.
    post = "-X" in a and a[a.index("-X") + 1].upper() == "POST"
    for i in range(3):
        r = subprocess.run(["gh", "api", *a], capture_output=True, text=True)
        if r.returncode == 0 and (post or r.stdout.strip()): break
        if post and r.returncode != 0 and "HTTP 4" in (r.stderr or ""): break   # 4xx (p. ej. ya esta en marcha): reintentar no lo arregla
        if i < 2: time.sleep(5 * (i + 1))
    ok = r.returncode == 0 and (post or r.stdout.strip())
    return 0 if ok else (r.returncode or 1), r.stdout, r.stderr
def main():
    repo = os.environ["GITHUB_REPOSITORY"]; dry = "--dry-run" in sys.argv
    runs = []
    for page in (1, 2, 3, 4, 5):
        rc, out, err = gh("repos/%s/actions/runs?per_page=100&page=%d" % (repo, page))
        if rc: print("::error::no se pudo listar ejecuciones:", err[:200]); sys.exit(1)
        runs += json.loads(out)["workflow_runs"]
    def jobs_of(i):
        rc, out, err = gh("repos/%s/actions/runs/%d/jobs" % (repo, i))
        return json.loads(out).get("total_count", 1) if rc == 0 else 1             # ante la duda, no relanzar
    now = datetime.datetime.now(datetime.timezone.utc)
    todo = decide(runs, jobs_of, now)
    try: doc = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "data", "pipeline-status.json")))
    except Exception as e: doc = {}; print("::warning::sin pipeline-status.json:", e)
    created = {}
    for it in doc.get("pipelines", []):                                             # fecha de alta de los «not_run» (para saber si su primer cron ya paso)
        if it.get("status") != "not_run" or not it.get("crons"): continue
        rc, out, err = gh("repos/%s/actions/workflows/%s" % (repo, it.get("workflow", "")))
        try: created[it["workflow"]] = datetime.datetime.fromisoformat(json.loads(out)["created_at"].replace("Z", "+00:00"))
        except Exception: pass                                                      # ante la duda, no se lanza
    seen = {p for _, p, _ in todo}
    todo += [t for t in decide_late(doc, runs, now, created) if t[1] not in seen]
    todo = todo[:MAX_PER_RUN]
    print("acciones:", [(a, p.split("/")[-1]) for a, p, _ in todo] or "nada")
    bad = 0
    for a, p, rid in todo:
        if dry: continue
        if a == "dispatch": rc, out, err = gh("-X", "POST", "repos/%s/actions/workflows/%s/dispatches" % (repo, p.split("/")[-1]), "-f", "ref=main")
        else: rc, out, err = gh("-X", "POST", "repos/%s/actions/runs/%d/rerun-failed-jobs" % (repo, rid))
        print(("%s OK " % a if rc == 0 else "FALLO %s " % a) + p.split("/")[-1], err[:150]); bad += rc != 0
    sys.exit(1 if bad else 0)
if __name__ == "__main__": main()
