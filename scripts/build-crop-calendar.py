#!/usr/bin/env python3
"""Calendario de siembra y recolección del MAPA (2014-2016) -> data/es-crop-calendar.json.

El MAPA lo rehace cada varios años, así que no hay tarea programada: se descargan los Excel por grupo de
https://www.mapa.gob.es/es/estadistica/temas/estadisticas-agrarias/agricultura/calendarios-siembras-recoleccion
a una carpeta y se ejecuta:  python3 scripts/build-crop-calendar.py <carpeta>
Cada mes es el porcentaje de la superficie sembrada (o en flor) y de la producción recogida. No se rellena nada.
"""
import glob, json, os, re, sys, unicodedata
import openpyxl

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PLACES = {
    'A CORUÑA': '15', 'LUGO': '27', 'OURENSE': '32', 'PONTEVEDRA': '36', 'GALICIA': 'GA', 'PRINCIPADO DE ASTURIAS': 'AS',
    'CANTABRIA': 'CB', 'ÁLAVA': '01', 'GUIPÚZCOA': '20', 'VIZCAYA': '48', 'PAÍS VASCO': 'PV', 'COMUNIDAD FORAL DE NAVARRA': 'NC',
    'LA RIOJA': 'RI', 'HUESCA': '22', 'TERUEL': '44', 'ZARAGOZA': '50', 'ARAGÓN': 'AR', 'BARCELONA': '08', 'GIRONA': '17',
    'LLEIDA': '25', 'TARRAGONA': '43', 'CATALUÑA': 'CT', 'ILLES BALEARES': 'IB', 'ÁVILA': '05', 'BURGOS': '09', 'LEÓN': '24',
    'PALENCIA': '34', 'SALAMANCA': '37', 'SEGOVIA': '40', 'SORIA': '42', 'VALLADOLID': '47', 'ZAMORA': '49', 'CASTILLA Y LEÓN': 'CL',
    'COMUNIDAD DE MADRID': 'MD', 'ALBACETE': '02', 'CIUDAD REAL': '13', 'CUENCA': '16', 'GUADALAJARA': '19', 'TOLEDO': '45',
    'CASTILLA - LA MANCHA': 'CM', 'ALICANTE': '03', 'CASTELLÓN': '12', 'VALENCIA': '46', 'COMUNITAT VALENCIANA': 'VC',
    'REGIÓN DE MURCIA': 'MC', 'BADAJOZ': '06', 'CÁCERES': '10', 'EXTREMADURA': 'EX', 'ALMERÍA': '04', 'CÁDIZ': '11',
    'CÓRDOBA': '14', 'GRANADA': '18', 'HUELVA': '21', 'JAÉN': '23', 'MÁLAGA': '29', 'SEVILLA': '41', 'ANDALUCÍA': 'AN',
    'LAS PALMAS': '35', 'SANTA CRUZ DE TENERIFE': '38', 'CANARIAS': 'CN', 'TOTAL NACIONAL': 'ES'}


def slug(s):
    s = unicodedata.normalize('NFKD', s).encode('ascii', 'ignore').decode().lower()
    return re.sub(r'[^a-z0-9]+', '-', s).strip('-')


def months(row, label):
    out = {}
    for i, v in enumerate(row[2:14]):
        if v in (None, '', 0):
            continue
        if not isinstance(v, (int, float)) or v < 0 or v > 100:
            raise ValueError('porcentaje raro en %s: %r' % (label, v))
        out[str(i + 1)] = round(v, 1) if v % 1 else int(v)
    return out


def main(folder):
    crops = {}
    for path in sorted(glob.glob(os.path.join(folder, '*.xlsx'))):
        wb = openpyxl.load_workbook(path, data_only=True)
        group = str(wb['índice']['A5'].value).strip()
        for sheet in wb.sheetnames[1:]:
            rows = list(wb[sheet].iter_rows(values_only=True))
            name = str(rows[2][0]).strip()
            if str(rows[4][2]).strip()[:3] != 'Ene':
                raise ValueError('cabecera inesperada en ' + name)
            places, code = {}, None
            for row in rows[5:]:
                a = row[0]
                if not isinstance(a, str):
                    continue
                if a.startswith(' '):
                    code = PLACES[a.strip()]
                    continue
                if code is None or a[:1] not in 'AB':
                    continue
                key = 'h' if a.startswith('B') else ('f' if 'Floraci' in a else 's')
                m = months(row, name + ' ' + code)
                if not m:
                    continue
                p = places.setdefault(code, {})
                p[key] = m
                total = row[1]
                if isinstance(total, (int, float)) and total > 0 and key != 'h':
                    p['a'] = [round(total), 'a' if '(a)' in a else 'ha']
                if isinstance(total, (int, float)) and total > 0 and key == 'h':
                    p['t'] = round(total)
            # solo sitios donde el cultivo existe (con superficie o producción)
            places = {c: p for c, p in places.items() if 'a' in p or 't' in p}
            if places:
                crops[slug(name)] = {'id': slug(name), 'name': name, 'group': group, 'places': places}
    if len(crops) < 100:
        raise SystemExit('solo %d cultivos: faltan ficheros' % len(crops))
    doc = {'source': 'mapa_es', 'title': 'Calendarios de siembra, recolección y comercialización 2014-2016',
           'url': 'https://www.mapa.gob.es/es/estadistica/temas/estadisticas-agrarias/agricultura/calendarios-siembras-recoleccion',
           'campaign': '2014-2016', 'extracted': '2026-12-25',
           'note': 'Porcentaje por mes: s = siembra, f = floración (frutales), h = recolección. a = superficie, t = toneladas.',
           'crops': [crops[k] for k in sorted(crops)]}
    out = os.path.join(ROOT, 'data', 'es-crop-calendar.json')
    with open(out, 'w', encoding='utf-8') as f:
        json.dump(doc, f, ensure_ascii=False, separators=(',', ':'))
        f.write('\n')
    print(len(crops), 'cultivos,', os.path.getsize(out), 'bytes')


if __name__ == '__main__':
    main(sys.argv[1])
