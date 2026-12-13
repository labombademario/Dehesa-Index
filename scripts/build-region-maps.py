#!/usr/bin/env python3
"""Genera vendor/ca-provinces.js: contornos de las provincias y territorios de Canada (Natural Earth 1:50m, dominio publico) en proyeccion Albers equivalente, lista para SVG.
Mismo formato que vendor/us-states.js: window.DEHESA_CA_PROVINCES = {viewBox, states:[{id, name, d}]}. Uso: python3 scripts/build-region-maps.py"""
import importlib.util, json
from pathlib import Path
from shapely.geometry import shape, MultiPolygon, Polygon
from shapely.ops import transform
ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location("d", ROOT / "scripts" / "update-canada-drought.py"); D = importlib.util.module_from_spec(spec); spec.loader.exec_module(D)
W = 975.0
# Punto representativo (lon/lat) de cada region para la prevision del tiempo (scripts/update-weather-forecast.py): el centroide del poligono mayor
# si cae dentro de el; si no (region con forma de media luna), un punto interior cualquiera. Se escribe en scripts/ref/forecast-points.json.
POINTS = {}
def rep_point(g):
    polys = list(g.geoms) if isinstance(g, MultiPolygon) else [g]
    big = max(polys, key=lambda q: q.area); c = big.centroid
    if not big.contains(c): c = big.representative_point()
    return [round(c.y, 2), round(c.x, 2)]
fc = json.loads((ROOT / "scripts" / "ref" / "ne-provinces-ca.json").read_text(encoding="utf-8"))
geo = {}
for f in fc["features"]:
    n = f["properties"]["name"]
    if n in D.CODES:
        geo[D.CODES[n]] = (n, transform(D.tr_ll, shape(f["geometry"])).simplify(2500, preserve_topology=True))
        POINTS.setdefault("CA", {})[D.CODES[n]] = {"name": n, "latlon": rep_point(shape(f["geometry"]).buffer(0))}
minx = min(g.bounds[0] for _, g in geo.values()); maxx = max(g.bounds[2] for _, g in geo.values()); miny = min(g.bounds[1] for _, g in geo.values()); maxy = max(g.bounds[3] for _, g in geo.values())
k = W / (maxx - minx); H = round((maxy - miny) * k, 1)
def path(g):
    polys = list(g.geoms) if isinstance(g, MultiPolygon) else [g]; out = []
    for p in polys:
        if p.area * k * k < 4: continue  # islas de menos de ~4 px2
        for ring in [p.exterior] + list(p.interiors):
            pts = ["%.1f %.1f" % ((x - minx) * k, (maxy - y) * k) for x, y in ring.coords]
            out.append("M" + "L".join(pts) + "Z")
    return "".join(out)
items = [{"id": c, "name": n, "d": path(g)} for c, (n, g) in sorted(geo.items())]
js = "/* Contornos de las provincias y territorios de Canada (proyeccion Albers equivalente) a partir de Natural Earth 1:50m (dominio publico). Generado por scripts/build-region-maps.py. */\nwindow.DEHESA_CA_PROVINCES = " + json.dumps({"viewBox": "0 0 %d %s" % (W, H), "states": items}, ensure_ascii=False, separators=(",", ":")) + ";\n"
(ROOT / "vendor" / "ca-provinces.js").write_text(js, encoding="utf-8"); print("vendor/ca-provinces.js", len(js), "bytes", len(items), "provincias, viewBox", "0 0 %d %s" % (W, H))

# ---------- Paises europeos: regiones a partir de Natural Earth 1:10m (admin-1, dominio publico), proyeccion plana con cos(lat) ----------
import math
from shapely.ops import unary_union
from shapely.affinity import translate
adm = json.loads((ROOT / "scripts" / "ref" / "ne-admin1-4c.json").read_text(encoding="utf-8")); adm.update(json.loads((ROOT / "scripts" / "ref" / "ne-admin1-au.json").read_text(encoding="utf-8"))); adm.update(json.loads((ROOT / "scripts" / "ref" / "ne-admin1-nlat.json").read_text(encoding="utf-8"))); adm.update(json.loads((ROOT / "scripts" / "ref" / "ne-admin1-bedkpt.json").read_text(encoding="utf-8"))); adm.update(json.loads((ROOT / "scripts" / "ref" / "ne-admin1-pl.json").read_text(encoding="utf-8")))
def europe_map(cc, feats, codes, key, var, label, tol, canarias=False, W2=900.0, shifts=None):
    byreg = {}
    for f in feats:
        r = f["properties"][key]
        if r in codes: byreg.setdefault(r, []).append(shape(f["geometry"]))
    assert len(byreg) == len(codes), (cc, sorted(set(codes) - set(byreg)))
    lat = sum((g.bounds[1] + g.bounds[3]) / 2 for gs in byreg.values() for g in gs) / sum(len(gs) for gs in byreg.values())
    c = math.cos(math.radians(lat)); out = {}
    for r, gs in byreg.items():
        g = unary_union([x.buffer(0.004, join_style=2) for x in gs]).buffer(-0.004, join_style=2)  # cierra las rendijas entre unidades vecinas antes de disolver
        if cc not in ("ESP", "CL"): POINTS.setdefault(cc, {})[codes[r]] = {"name": r, "latlon": rep_point(g)}
        if shifts and r in shifts: g = translate(g, xoff=shifts[r][0], yoff=shifts[r][1])  # islas lejanas acercadas al continente (solo para que quepan en el mapa)
        if canarias and r in ("Canary Is.", "Las Palmas", "Santa Cruz de Tenerife"): g = translate(g, xoff=9.0, yoff=6.0)
        g = transform(lambda x, y, z=None: ([v * c for v in x], list(y)) if hasattr(x, "__iter__") else (x * c, y), g)
        out[codes[r]] = (r, g.simplify(tol * c, preserve_topology=True))
    mnx = min(g.bounds[0] for _, g in out.values()); mxx = max(g.bounds[2] for _, g in out.values()); mny = min(g.bounds[1] for _, g in out.values()); mxy = max(g.bounds[3] for _, g in out.values())
    k2 = W2 / (mxx - mnx); H2 = round((mxy - mny) * k2, 1)
    def p2(g):
        polys = list(g.geoms) if isinstance(g, MultiPolygon) else [g]; o = []
        for p in polys:
            if p.area * k2 * k2 < 3: continue
            for ring in [p.exterior] + list(p.interiors): o.append("M" + "L".join("%.1f %.1f" % ((x - mnx) * k2, (mxy - y) * k2) for x, y in ring.coords) + "Z")
        if not o:  # region minuscula (p. ej. ACT): se conserva su poligono mayor para que siga siendo clicable
            big = max(polys, key=lambda q: q.area); o.append("M" + "L".join("%.1f %.1f" % ((x - mnx) * k2, (mxy - y) * k2) for x, y in big.exterior.coords) + "Z")
        return "".join(o)
    items = [{"id": i, "name": n, "d": p2(g)} for i, (n, g) in sorted(out.items())]
    js = "/* Contornos de " + label + " a partir de Natural Earth 1:10m (dominio publico); unidades administrativas disueltas por region. Generado por scripts/build-region-maps.py. */\nwindow." + var + " = " + json.dumps({"viewBox": "0 0 %d %s" % (W2, H2), "states": items}, ensure_ascii=False, separators=(",", ":")) + ";\n"
    fn = {"ES": "es-ccaa", "FR": "fr-regions", "IT": "it-regions", "DE": "de-laender", "AU": "au-states", "NL": "nl-provinces", "AT": "at-laender", "ESP": "es-provinces", "BE": "be-provinces", "DK": "dk-regions", "PL": "pl-voivodeships", "PT": "pt-regions", "CH": "ch-regions", "IE": "ie-regions", "EL": "el-regions", "FI": "fi-regions", "BG": "bg-regions", "HR": "hr-regions", "LT": "lt-regions", "SK": "sk-regions", "CZ": "cz-regions", "HU": "hu-regions", "RO": "ro-regions", "SE": "se-regions", "SI": "si-regions", "UK": "uk-regions", "AR": "ar-provinces", "CL": "cl-regions"}[cc]
    (ROOT / "vendor" / (fn + ".js")).write_text(js, encoding="utf-8"); print("vendor/%s.js" % fn, len(js), "bytes", len(items), "regiones, viewBox", "0 0 %d %s" % (W2, H2))
ES_CODES = {"Andalucía": "AN", "Aragón": "AR", "Asturias": "AS", "Canary Is.": "CN", "Cantabria": "CB", "Castilla y León": "CL", "Castilla-La Mancha": "CM", "Cataluña": "CT", "Extremadura": "EX", "Foral de Navarra": "NC", "Galicia": "GA", "Islas Baleares": "IB", "La Rioja": "RI", "Madrid": "MD", "Murcia": "MC", "País Vasco": "PV", "Valenciana": "VC"}
FR_CODES = {"Auvergne-Rhône-Alpes": "ARA", "Bourgogne-Franche-Comté": "BFC", "Bretagne": "BRE", "Centre-Val de Loire": "CVL", "Corse": "COR", "Grand Est": "GES", "Hauts-de-France": "HDF", "Normandie": "NOR", "Nouvelle-Aquitaine": "NAQ", "Occitanie": "OCC", "Pays de la Loire": "PDL", "Provence-Alpes-Côte-d'Azur": "PAC", "Île-de-France": "IDF"}
IT_CODES = {"Abruzzo": "ABR", "Apulia": "PUG", "Basilicata": "BAS", "Calabria": "CAL", "Campania": "CAM", "Emilia-Romagna": "EMR", "Friuli-Venezia Giulia": "FVG", "Lazio": "LAZ", "Liguria": "LIG", "Lombardia": "LOM", "Marche": "MAR", "Molise": "MOL", "Piemonte": "PIE", "Sardegna": "SAR", "Sicily": "SIC", "Toscana": "TOS", "Trentino-Alto Adige": "TAA", "Umbria": "UMB", "Valle d'Aosta": "VDA", "Veneto": "VEN"}
DE_CODES = {"Baden-Württemberg": "BW", "Bayern": "BY", "Berlin": "BE", "Brandenburg": "BB", "Bremen": "HB", "Hamburg": "HH", "Hessen": "HE", "Mecklenburg-Vorpommern": "MV", "Niedersachsen": "NI", "Nordrhein-Westfalen": "NW", "Rheinland-Pfalz": "RP", "Saarland": "SL", "Sachsen": "SN", "Sachsen-Anhalt": "ST", "Schleswig-Holstein": "SH", "Thüringen": "TH"}
europe_map("ES", adm["ESP"], ES_CODES, "region", "DEHESA_ES_CCAA", "las comunidades autonomas de Espana (Canarias en recuadro)", 0.012, canarias=True)
ESP_CODES = {"Álava": "01", "Albacete": "02", "Alicante": "03", "Almería": "04", "Ávila": "05", "Badajoz": "06", "Baleares": "07", "Barcelona": "08", "Burgos": "09", "Cáceres": "10", "Cádiz": "11", "Castellón": "12", "Ciudad Real": "13", "Córdoba": "14", "La Coruña": "15", "Cuenca": "16", "Gerona": "17", "Granada": "18", "Guadalajara": "19", "Gipuzkoa": "20", "Huelva": "21", "Huesca": "22", "Jaén": "23", "León": "24", "Lérida": "25", "La Rioja": "26", "Lugo": "27", "Madrid": "28", "Málaga": "29", "Murcia": "30", "Navarra": "31", "Orense": "32", "Asturias": "33", "Palencia": "34", "Las Palmas": "35", "Pontevedra": "36", "Salamanca": "37", "Santa Cruz de Tenerife": "38", "Cantabria": "39", "Segovia": "40", "Sevilla": "41", "Soria": "42", "Tarragona": "43", "Teruel": "44", "Toledo": "45", "Valencia": "46", "Valladolid": "47", "Bizkaia": "48", "Zamora": "49", "Zaragoza": "50", "Ceuta": "51", "Melilla": "52"}
europe_map("ESP", adm["ESP"], ESP_CODES, "name", "DEHESA_ES_PROVINCES", "las provincias de Espana (Canarias en recuadro)", 0.012, canarias=True)
europe_map("FR", [f for f in adm["FRA"]], FR_CODES, "region", "DEHESA_FR_REGIONS", "las regiones de Francia metropolitana (sin ultramar)", 0.012)
europe_map("IT", adm["ITA"], IT_CODES, "region", "DEHESA_IT_REGIONS", "las regiones de Italia", 0.012)
europe_map("DE", adm["DEU"], DE_CODES, "name", "DEHESA_DE_LAENDER", "los Lander de Alemania", 0.01)
AU_CODES = {"New South Wales": "NSW", "Victoria": "VIC", "Queensland": "QLD", "South Australia": "SA", "Western Australia": "WA", "Tasmania": "TAS", "Northern Territory": "NT", "Australian Capital Territory": "ACT"}
europe_map("AU", adm["AUS"], AU_CODES, "name", "DEHESA_AU_STATES", "los estados y territorios de Australia", 0.03)
NL_CODES = {"Groningen": "GR", "Friesland": "FR", "Drenthe": "DR", "Overijssel": "OV", "Gelderland": "GE", "Flevoland": "FL", "Utrecht": "UT", "Noord-Holland": "NH", "Zuid-Holland": "ZH", "Zeeland": "ZE", "Noord-Brabant": "NB", "Limburg": "LI"}
AT_CODES = {"Burgenland": "B", "Niederösterreich": "NO", "Wien": "W", "Kärnten": "K", "Steiermark": "ST", "Oberösterreich": "OO", "Salzburg": "S", "Tirol": "T", "Vorarlberg": "V"}
europe_map("NL", adm["NLD"], NL_CODES, "name", "DEHESA_NL_PROVINCES", "las provincias de los Paises Bajos (sin el Caribe neerlandes)", 0.004)
europe_map("AT", adm["AUT"], AT_CODES, "name", "DEHESA_AT_LAENDER", "los Lander de Austria", 0.006)
# Belgica (11 provincias = NUTS 2) y Dinamarca (5 regiones = NUTS 2). Portugal no: los distritos de Natural Earth no coinciden con sus NUTS 2 (Aveiro, Santarem, Lisboa y Setubal se reparten entre regiones).
BE_CODES = {"Brussels": "BRU", "Antwerp": "VAN", "Limburg": "VLI", "East Flanders": "VOV", "Flemish Brabant": "VBR", "West Flanders": "VWV", "Walloon Brabant": "WBR", "Hainaut": "WHT", "Liege": "WLG", "Luxembourg": "WLX", "Namur": "WNA"}
DK_CODES = {"Hovedstaden": "HOV", "Sjaælland": "SJA", "Syddanmark": "SYD", "Midtjylland": "MID", "Nordjylland": "NJY"}
europe_map("BE", adm["BEL"], BE_CODES, "name", "DEHESA_BE_PROVINCES", "las provincias de Belgica y la Region de Bruselas-Capital", 0.003)
europe_map("DK", adm["DNK"], DK_CODES, "name", "DEHESA_DK_REGIONS", "las regiones de Dinamarca (sin Groenlandia ni las Feroe)", 0.006)
PL_CODES = {"Lower Silesian": "DS", "Kuyavian-Pomeranian": "KP", "Lublin": "LU", "Lubusz": "LB", "Łódź": "LD", "Lesser Poland": "MA", "Masovian": "MZ", "Opole": "OP", "Subcarpathian": "PK", "Podlachian": "PD", "Pomeranian": "PM", "Silesian": "SL", "Świętokrzyskie": "SK", "Warmian-Masurian": "WN", "Greater Poland": "WP", "West Pomeranian": "ZP"}
europe_map("PL", adm["POL"], PL_CODES, "name", "DEHESA_PL_VOIVODESHIPS", "las 16 voivodias de Polonia", 0.006)

# ---------- Portugal, Suiza e Irlanda: regiones NUTS 2 de Eurostat (GISCO, scripts/ref/nuts2-eu.geojson), las mismas en que Eurostat publica los datos ----------
_n2 = json.loads((ROOT / "scripts" / "ref" / "nuts2-eu.geojson").read_text(encoding="utf-8"))
def _nuts(cc):
    return [{"properties": {"name": f["properties"]["id"]}, "geometry": f["geometry"]} for f in _n2["features"] if f["properties"]["cc"] == cc]
europe_map("PT", _nuts("PT"), {"PT11": "NOR", "PT15": "ALG", "PT16": "CEN", "PT17": "LIS", "PT18": "ALE", "PT20": "AZO", "PT30": "MAD"}, "name", "DEHESA_PT_REGIONS", "las 7 regiones NUTS 2 de Portugal (Azores y Madeira acercadas al continente para que quepan)", 0.006, shifts={"PT20": (14.0, -4.0), "PT30": (5.0, -3.0)})
europe_map("CH", _nuts("CH"), {"CH01": "LEM", "CH02": "MIT", "CH03": "NWS", "CH04": "ZUR", "CH05": "OST", "CH06": "ZEN", "CH07": "TIC"}, "name", "DEHESA_CH_REGIONS", "las 7 grandes regiones (NUTS 2) de Suiza", 0.004)
europe_map("IE", _nuts("IE"), {"IE04": "NW", "IE05": "SO", "IE06": "EM"}, "name", "DEHESA_IE_REGIONS", "las 3 regiones NUTS 2 de Irlanda", 0.004)
europe_map("EL", _nuts("EL"), {"EL30": "ATT", "EL41": "NAE", "EL42": "SAE", "EL43": "KRI", "EL51": "EMT", "EL52": "KMA", "EL53": "DMA", "EL54": "IPE", "EL61": "THS", "EL62": "ION", "EL63": "WGR", "EL64": "CGR", "EL65": "PEL"}, "name", "DEHESA_EL_REGIONS", "las 13 regiones NUTS 2 de Grecia", 0.006)

# Finlandia, Bulgaria, Croacia, Lituania y Eslovaquia: regiones NUTS 2 (el identificador es el codigo NUTS). Reino Unido: las 12 regiones NUTS 1, uniendo sus NUTS 2.
def _ident(cc): return {f["properties"]["name"]: f["properties"]["name"] for f in _nuts(cc)}
europe_map("FI", _nuts("FI"), _ident("FI"), "name", "DEHESA_FI_REGIONS", "las 5 regiones NUTS 2 de Finlandia", 0.012)
europe_map("BG", _nuts("BG"), _ident("BG"), "name", "DEHESA_BG_REGIONS", "las 6 regiones NUTS 2 de Bulgaria", 0.006)
europe_map("HR", _nuts("HR"), _ident("HR"), "name", "DEHESA_HR_REGIONS", "las 4 regiones NUTS 2 de Croacia", 0.004)
europe_map("LT", _nuts("LT"), _ident("LT"), "name", "DEHESA_LT_REGIONS", "las 2 regiones NUTS 2 de Lituania", 0.005)
europe_map("SK", _nuts("SK"), _ident("SK"), "name", "DEHESA_SK_REGIONS", "las 4 regiones NUTS 2 de Eslovaquia", 0.004)
europe_map("CZ", _nuts("CZ"), _ident("CZ"), "name", "DEHESA_CZ_REGIONS", "las 8 regiones NUTS 2 de Chequia", 0.004)
europe_map("HU", _nuts("HU"), _ident("HU"), "name", "DEHESA_HU_REGIONS", "las 8 regiones NUTS 2 de Hungria", 0.004)
europe_map("RO", _nuts("RO"), _ident("RO"), "name", "DEHESA_RO_REGIONS", "las 8 regiones NUTS 2 de Rumania", 0.005)
europe_map("SE", _nuts("SE"), _ident("SE"), "name", "DEHESA_SE_REGIONS", "las 8 regiones NUTS 2 de Suecia", 0.01)
europe_map("SI", _nuts("SI"), _ident("SI"), "name", "DEHESA_SI_REGIONS", "las 2 regiones NUTS 2 de Eslovenia", 0.003)
_uk = [{"properties": {"name": f["properties"]["name"][:3]}, "geometry": f["geometry"]} for f in _nuts("UK")]
europe_map("UK", _uk, {k: k for k in ("UKC", "UKD", "UKE", "UKF", "UKG", "UKH", "UKI", "UKJ", "UKK", "UKL", "UKM", "UKN")}, "name", "DEHESA_UK_REGIONS", "las 12 regiones NUTS 1 del Reino Unido", 0.008)

# Argentina: 24 provincias (Natural Earth 1:10m admin-1, dominio publico; scripts/ref/ne-admin1-arcl.json), id = letra ISO 3166-2:AR
_ar = [{"properties": {"name": f["properties"]["iso"].split("-")[1]}, "geometry": f["geometry"]} for f in json.loads((ROOT / "scripts" / "ref" / "ne-admin1-arcl.json").read_text(encoding="utf-8"))["ARG"]]
europe_map("AR", _ar, {f["properties"]["name"]: f["properties"]["name"] for f in _ar}, "name", "DEHESA_AR_PROVINCES", "las 24 provincias de Argentina (incluida la Ciudad de Buenos Aires)", 0.02)

# Chile: 16 regiones (Natural Earth 1:10m admin-1, dominio publico; scripts/ref/ne-admin1-arcl.json), id = sufijo ISO 3166-2:CL. Solo contornos y nombres: sin series regionales publicadas en Dehesa Index
def _cl_cont(g):
    # solo Chile continental: se omiten Isla de Pascua y Juan Fernandez (lejos de la costa, harian el mapa ilegible)
    polys = g["coordinates"] if g["type"] == "MultiPolygon" else [g["coordinates"]]
    keep = [pl for pl in polys if min(x for x, y in pl[0]) > -76.5]
    return {"type": "MultiPolygon", "coordinates": keep}
_cl = [{"properties": {"name": f["properties"]["iso"].split("-")[1]}, "geometry": _cl_cont(f["geometry"])} for f in json.loads((ROOT / "scripts" / "ref" / "ne-admin1-arcl.json").read_text(encoding="utf-8"))["CHL"]]
europe_map("CL", _cl, {f["properties"]["name"]: f["properties"]["name"] for f in _cl}, "name", "DEHESA_CL_REGIONS", "las 16 regiones de Chile (continental)", 0.04)

# ---------- Puntos de prevision: EE. UU. (Natural Earth 1:50m admin-1, dominio publico; scripts/ref/ne-admin1-us.json) y Uruguay (scripts/ref/ne-admin1-uy.json) ----------
for f in json.loads((ROOT / "scripts" / "ref" / "ne-admin1-us.json").read_text(encoding="utf-8"))["USA"]:
    POINTS.setdefault("US", {})[f["properties"]["postal"]] = {"name": f["properties"]["name"], "latlon": rep_point(shape(f["geometry"]).buffer(0))}
for f in json.loads((ROOT / "scripts" / "ref" / "ne-admin1-uy.json").read_text(encoding="utf-8"))["URY"]:
    POINTS.setdefault("UY", {})[f["properties"]["iso_3166_2"].split("-")[1]] = {"name": f["properties"]["name"], "latlon": rep_point(shape(f["geometry"]).buffer(0))}
(ROOT / "scripts" / "ref" / "forecast-points.json").write_text(json.dumps({"note": "Punto representativo (lat, lon) de cada region de region.html para la prevision del tiempo. Generado por scripts/build-region-maps.py; no editar a mano.", "points": {k: dict(sorted(v.items())) for k, v in sorted(POINTS.items())}}, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
print("scripts/ref/forecast-points.json", sum(len(v) for v in POINTS.values()), "puntos en", len(POINTS), "paises")
