#!/usr/bin/env python3
"""Test sin red de la decision del vigilante de cancelaciones."""
import datetime, importlib.util
from pathlib import Path
sp = importlib.util.spec_from_file_location("rc", Path(__file__).resolve().parent / "rerun-cancelled.py"); rc = importlib.util.module_from_spec(sp); sp.loader.exec_module(rc)
NOW = datetime.datetime(2026, 10, 9, 23, 0, tzinfo=datetime.timezone.utc)
def run(i, wf, created, status="completed", concl="cancelled", event="schedule", actor="github-actions[bot]", attempt=1):
    return {"id": i, "run_attempt": attempt, "path": ".github/workflows/%s" % wf, "created_at": created, "status": status, "conclusion": concl, "event": event, "actor": {"login": actor}}
J = {1: 0, 2: 0, 3: 2, 4: 0, 5: 0, 6: 0, 7: 0, 8: 0, 9: 0, 10: 0}
jobs = lambda i: J[i]
cases = [
    ("cancelada de cola, reciente -> relanzar", [run(1, "update-a.yml", "2026-10-09T21:57:49Z")], [("dispatch", "update-a.yml")]),
    ("fallo programado reciente, 1er intento -> reintentar", [run(20, "update-r.yml", "2026-10-09T21:00:00Z", concl="failure")], [("retry", "update-r.yml")]),
    ("fallo ya reintentado -> no", [run(21, "update-r2.yml", "2026-10-09T21:00:00Z", concl="failure", attempt=2)], []),
    ("fallo manual -> no", [run(22, "update-r3.yml", "2026-10-09T21:00:00Z", concl="failure", event="workflow_dispatch")], []),
    ("fallo viejo -> no", [run(23, "update-r4.yml", "2026-10-09T10:00:00Z", concl="failure")], []),
    ("cancelada pero llego a tener jobs -> no", [run(3, "update-b.yml", "2026-10-09T21:57:49Z")], []),
    ("ultima ejecucion ya fue bien -> no", [run(5, "update-c.yml", "2026-10-09T22:30:00Z", concl="success"), run(4, "update-c.yml", "2026-10-09T21:57:49Z")], []),
    ("hay otra en cola/curso -> no", [run(6, "update-d.yml", "2026-10-09T22:30:00Z", status="queued", concl=None), run(7, "update-d.yml", "2026-10-09T21:57:49Z")], []),
    ("demasiado vieja -> no", [run(8, "update-e.yml", "2026-10-07T21:57:49Z")], []),
    ("workflow que no es de datos -> no", [run(9, "quality.yml", "2026-10-09T21:57:49Z")], []),
    ("ya relanzada 3 veces hoy -> no", [run(10, "update-f.yml", "2026-10-09T22:50:00Z")] + [run(100 + k, "update-f.yml", "2026-10-09T1%d:00:00Z" % k, concl="failure", event="workflow_dispatch") for k in range(3)], []),
]
for k in range(100, 103): J[k] = 1
bad = 0
for name, runs, want in cases:
    got = [(a, p.split("/")[-1]) for a, p, _ in rc.decide(runs, jobs, NOW)]
    ok = got == want; bad += not ok; print(("OK   " if ok else "FALLO"), name, got)
many = [run(200 + k, "update-m%d.yml" % k, "2026-10-09T22:00:00Z") for k in range(9)]
for k in range(9): J[200 + k] = 0
n = len(rc.decide(many, jobs, NOW)); ok = n == rc.MAX_PER_RUN; bad += not ok; print(("OK   " if ok else "FALLO"), "tope por pasada", n)

# crons que GitHub se salta: decide_late lanza lo «late» sin ejecucion reciente
def L(wf, status="late", crons=("17 */3 * * *",), **k): d = {"workflow": wf, "status": status, "crons": list(crons)}; d.update(k); return d
DOC = lambda gen, items: {"generatedAt": gen, "pipelines": items}
FRESH = "2026-10-09T21:00:00Z"
AT = lambda ts: datetime.datetime.strptime(ts, "%Y-%m-%dT%H:%M:%SZ").replace(tzinfo=datetime.timezone.utc)
late_cases = [
    ("late sin ejecucion reciente -> lanzar", DOC(FRESH, [L("update-news.yml")]), [run(300, "update-news.yml", "2026-10-09T10:00:00Z", concl="success")], ["update-news.yml"]),
    ("late pero ejecutada hace menos de 2 h -> no", DOC(FRESH, [L("update-news.yml")]), [run(301, "update-news.yml", "2026-10-09T21:30:00Z", concl="success")], []),
    ("late y en curso -> no", DOC(FRESH, [L("update-news.yml")]), [run(302, "update-news.yml", "2026-10-09T10:00:00Z", status="in_progress", concl=None)], []),
    ("ok -> no", DOC(FRESH, [L("update-news.yml", status="ok")]), [], []),
    ("fuente caida (pausa) -> no", DOC(FRESH, [L("update-x.yml", sourceUnavailable={"since": "x"})]), [], []),
    ("sin cron -> no", DOC(FRESH, [L("update-y.yml", crons=())]), [], []),
    ("no es workflow update- -> no", DOC(FRESH, [L("quality.yml")]), [], []),
    ("ya lanzada 3 veces hoy -> no", DOC(FRESH, [L("update-news.yml")]), [run(310 + k, "update-news.yml", "2026-10-09T1%d:00:00Z" % k, concl="success", event="workflow_dispatch") for k in range(3)], []),
    ("nuevo sin ejecutar con ciclo de 6 h -> lanzar", DOC(FRESH, [L("update-weather-forecast.yml", status="not_run", expectedEveryHours=6.0)]), [], ["update-weather-forecast.yml"]),
    ("nuevo sin ejecutar mensual -> esperar a su cron", DOC(FRESH, [L("update-z.yml", status="not_run", expectedEveryHours=720.0)]), [], []),
    ("mensual dado de alta antes de su primer cron, que ya paso y GitHub se salto -> lanzar", DOC(FRESH, [L("update-companies.yml", status="not_run", crons=("17 3 9 * *",), expectedEveryHours=720.0)]), [], ["update-companies.yml"], {"update-companies.yml": AT("2026-10-08T20:00:00Z")}),
    ("mensual dado de alta despues de su cron del mes -> esperar", DOC(FRESH, [L("update-companies.yml", status="not_run", crons=("17 3 9 * *",), expectedEveryHours=720.0)]), [], [], {"update-companies.yml": AT("2026-10-09T05:00:00Z")}),
    ("semanal cuyo primer cron paso hace menos de 2 h -> esperar", DOC(FRESH, [L("update-w.yml", status="not_run", crons=("30 21 * * 5",), expectedEveryHours=168.0)]), [], [], {"update-w.yml": AT("2026-10-08T00:00:00Z")}),
    ("semanal cuyo primer cron paso hace 3 h -> lanzar", DOC(FRESH, [L("update-w.yml", status="not_run", crons=("0 20 * * 5",), expectedEveryHours=168.0)]), [], ["update-w.yml"], {"update-w.yml": AT("2026-10-08T00:00:00Z")}),
    ("mensual sin fecha de alta conocida -> esperar", DOC(FRESH, [L("update-companies.yml", status="not_run", crons=("17 3 9 * *",), expectedEveryHours=720.0)]), [], [], {}),
    ("mensual con primer cron perdido pero fuente caida -> no", DOC(FRESH, [L("update-companies.yml", status="not_run", crons=("17 3 9 * *",), expectedEveryHours=720.0, sourceUnavailable={"since": "x"})]), [], [], {"update-companies.yml": AT("2026-10-08T20:00:00Z")}),
    ("estado con mas de 6 h -> lanzar el del estado", DOC("2026-10-09T10:00:00Z", []), [], ["update-pipeline-status.yml"]),
    ("estado reciente -> no", DOC(FRESH, []), [], []),
    ("estado reciente (observatorio) pero derivados «late» -> lanzar el del estado", DOC(FRESH, [L("update-pipeline-status.yml", last={"startedAt": "2026-10-09T20:00:00Z"})]), [], ["update-pipeline-status.yml"]),
    ("estado reciente pero derivados sin correr desde hace 15 h -> lanzar el del estado", DOC(FRESH, [L("update-pipeline-status.yml", status="ok", last={"startedAt": "2026-10-09T08:00:00Z"})]), [], ["update-pipeline-status.yml"]),
    ("derivados al dia -> no", DOC(FRESH, [L("update-pipeline-status.yml", status="ok", last={"startedAt": "2026-10-09T20:00:00Z"})]), [], []),
    ("derivados viejos pero lanzados hace menos de 2 h -> no", DOC(FRESH, [L("update-pipeline-status.yml", last={"startedAt": "2026-10-09T08:00:00Z"})]), [run(320, "update-pipeline-status.yml", "2026-10-09T22:00:00Z", concl="cancelled", event="workflow_dispatch")], []),
]
for name, doc, runs, want, *cr in late_cases:
    got = [p.split("/")[-1] for _, p, _ in rc.decide_late(doc, runs, NOW, *cr)]
    ok = got == want; bad += not ok; print(("OK   " if ok else "FALLO"), "late:", name, got)

# gh(): un POST que sale bien responde sin cuerpo (204/201) y se hace UNA sola vez; una lectura vacia se reintenta y acaba en error
import types as _t
def _gh_case(mod, args, outs):
    calls = []
    def fake_run(cmd, capture_output=True, text=True):
        rc_, out = outs[min(len(calls), len(outs) - 1)]; calls.append(cmd); return _t.SimpleNamespace(returncode=rc_, stdout=out, stderr="" if rc_ == 0 else "gh: Not Found (HTTP 404)")
    old_run, old_sleep = mod.subprocess.run, mod.time.sleep
    mod.subprocess.run, mod.time.sleep = fake_run, (lambda s: None)
    try: r = mod.gh(*args)
    finally: mod.subprocess.run, mod.time.sleep = old_run, old_sleep
    return r[0], len(calls)
for _name, _args, _outs, _want in [
    ("POST dispatches 204 vacio = exito, 1 llamada", ("-X", "POST", "repos/o/r/actions/workflows/w.yml/dispatches", "-f", "ref=main"), [(0, "")], (0, 1)),
    ("POST con 404 = fallo sin reintentar", ("-X", "POST", "repos/o/r/actions/runs/1/rerun-failed-jobs"), [(1, "")], (1, 1)),
    ("GET vacio = 3 intentos y fallo", ("repos/o/r/actions/runs",), [(0, "")], (1, 3)),
    ("GET con cuerpo = exito", ("repos/o/r/actions/runs",), [(0, "{}")], (0, 1))]:
    _got = _gh_case(rc, _args, _outs); _ok = _got == _want; bad += not _ok; print(("OK   " if _ok else "FALLO"), "gh():", _name, _got)
# main(): el reintento de un fallo lanza el workflow sobre main (no repite la ejecucion antigua)
import json as _j, os as _o
_ts = (datetime.datetime.now(datetime.timezone.utc) - datetime.timedelta(hours=1)).strftime("%Y-%m-%dT%H:%M:%SZ")
_posts = []
def _fake_gh(*a):
    if "POST" in a: _posts.append(a); return 0, "", ""
    if "actions/runs?" in a[0]: return 0, _j.dumps({"workflow_runs": [run(400, "update-zz-retry.yml", _ts, concl="failure")] if a[0].endswith("page=1") else []}), ""
    return 1, "", ""
_old = rc.gh; rc.gh = _fake_gh; _o.environ["GITHUB_REPOSITORY"] = "o/r"
try: rc.main()
except SystemExit: pass
finally: rc.gh = _old
_mine = [a for a in _posts if "update-zz-retry.yml" in a[2]]
ok = _mine == [("-X", "POST", "repos/o/r/actions/workflows/update-zz-retry.yml/dispatches", "-f", "ref=main")] and not any("rerun" in a[2] for a in _posts)
bad += not ok; print(("OK   " if ok else "FALLO"), "main(): reintento = dispatch sobre main", _mine)
raise SystemExit(1 if bad else 0)
