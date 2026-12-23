#!/usr/bin/env python3
"""Ficha «Urea» de EE. UU. del panel de precios: precio minorista de ILLINOIS (no es la media nacional).
Lee data/ams/3195.json (USDA AMS, Illinois Production Cost Report, quincenal, ya descargado por update-ams.mjs); NO baja nada.
Escribe la constante y la ficha de js/data.js y una observacion region 'us' en el snapshot de hoy; despues corre el motor de precios.
No inventa nada: si falta la serie, es corta, vieja o el precio sale de rango, termina con error sin tocar ningun archivo."""
import datetime, json, re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DATA_JS = ROOT / "js" / "data.js"; SNAP = ROOT / "data" / "snapshots"; SRC = ROOT / "data" / "ams" / "3195.json"
MARKET = "USDA AMS (urea 46-0-0, Illinois, distribuidor)"
METHOD = ("USDA AMS Market News, Illinois Production Cost Report (informe 3195, quincenal): precio medio de la urea 46-0-0 declarado por distribuidores de Illinois, FOB. "
          "Es el precio de Illinois, no la media de EE. UU. El informe solo indica «dolares por tonelada»; se trata como tonelada corta (2.000 lb), la habitual en EE. UU. "
          "La fecha de observacion y de publicacion es la del informe.")

def fail(msg): print("Urea EE. UU. (Illinois): " + msg, file=sys.stderr); sys.exit(1)

def series():
    doc = json.loads(SRC.read_text("utf-8"))
    hit = [s for s in doc["series"] if s["v"][:2] == ["Fertilizer", "Urea (46-0-0)"] and s.get("u") == "Dollars Per Ton"]
    if len(hit) != 1: fail("se esperaba una sola serie de urea y hay %d" % len(hit))
    pts = [(x[0], x[1]) for x in hit[0]["p"] if x[1] is not None]
    if len(pts) < 12: fail("serie demasiado corta (%d)" % len(pts))
    if any(not 150 < v < 1800 for _, v in pts): fail("precio fuera de rango")
    if (datetime.date.today() - datetime.date.fromisoformat(pts[-1][0])).days > 45: fail("el ultimo informe (%s) tiene mas de 45 dias" % pts[-1][0])
    return pts

def sub(pattern, repl, text, what):
    new, n = re.subn(pattern, repl, text, count=1)
    if n != 1: fail("no se reconoce " + what + " en js/data.js")
    return new

def main():
    pts = series(); date, value = pts[-1]
    change = round((value / pts[-2][1] - 1) * 100, 4)
    now = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    old = DATA_JS.read_text("utf-8")
    data = sub(r"(\{ nameKey: 'urea',[^\n]*\n\s*us: \{)[^\n]*\},", lambda m: m.group(1) + " price: %g, changePct: %g, history: %s, currency: 'USD', kgPerUnit: 907.185 }," % (value, change, json.dumps([v for _, v in pts[-12:]], separators=(",", ":"))), old, "el precio us de urea")
    data = sub(r"(\{ nameKey: 'urea',[\s\S]*?quoteTypes: \{ us: \{ type: )'[^']*', market: '[^']*'", lambda m: m.group(1) + "'referencia', market: '" + MARKET + "'", data, "quoteTypes.us de urea")
    def ficha(m):
        # verifiedAt solo cambia cuando llega un informe nuevo
        prev = re.search(r"observationDate: '%s'[\s\S]*?verifiedAt: '([^']+)'" % date, m.group(0))
        return ("'fertilizantes-urea-us': {\n      sourceId: 'usda_ams_mars', frequency: 'weekly',\n      methodology: '%s',\n      comparability: 'directional', observationDate: '%s', publicationDate: '%s',\n      status: 'verified', verifiedAt: '%s'\n    }," % (METHOD, date, date, prev.group(1) if prev else now))
    data = sub(r"'fertilizantes-urea-us': \{[\s\S]*?\n    \},", ficha, data, "la ficha fertilizantes-urea-us")
    verified = re.search(r"'fertilizantes-urea-us': \{[\s\S]*?verifiedAt: '([^']+)'", data).group(1)
    obs = {"id": "di_fertilizantes_urea_us", "product": "urea", "region": "us", "sourceId": "usda_ams_mars", "observationDate": date, "publicationDate": date,
           "status": "verified", "verifiedAt": verified, "comparability": "directional", "methodology": METHOD, "value": value, "currency": "USD", "unit": "ton_corta",
           "frequency": "weekly", "changePct": change, "history": [{"period": d[5:], "year": int(d[:4]), "value": v} for d, v in pts[-104:]]}
    DATA_JS.write_text(data, "utf-8")
    SNAP.mkdir(parents=True, exist_ok=True)
    f = SNAP / (datetime.datetime.now(datetime.timezone.utc).date().isoformat() + ".json")
    doc = json.loads(f.read_text("utf-8")) if f.exists() else {}
    doc["schemaVersion"] = "1.0"; doc["generatedAt"] = now
    doc["observations"] = [o for o in doc.get("observations", []) if not (o.get("product") == "urea" and o.get("region") == "us")] + [obs]
    f.write_text(json.dumps(doc, indent=2) + "\n", "utf-8")
    print("Urea Illinois: %s = %g USD/t corta (%+g %%)" % (date, value, change))

if __name__ == "__main__": main()
