#!/usr/bin/env python3
"""Focos de enfermedades animales por país (Comisión Europea, ADIS) -> data/eu-outbreaks.json.

Lee la tabla resumen (número de focos y fecha del último, por enfermedad y país) del informe público del año en curso.
Los focos los notifica cada país. Si algo no cuadra, no se escribe nada y se conserva el fichero anterior.
Uso: python3 scripts/update-adis-outbreaks.py [informe.pdf]
"""
import datetime, io, json, os, re, sys, unicodedata, urllib.request
import pdfplumber

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
URL = 'https://webgate.ec.europa.eu/tracesnt/adis/public/notification/outbreaks-current-year-report'
PAGE = 'https://webgate.ec.europa.eu/tracesnt/adis/public/notification'
UA = 'DehesaIndex/1.0 (+https://dehesaindex.com)'
OUT = os.path.join(ROOT, 'data', 'eu-outbreaks.json')
TITLE = 'Total of outbreaks by disease'


def iso(d):
    return datetime.datetime.strptime(d, '%d/%m/%Y' if len(d) == 10 else '%d/%m/%y').date().isoformat()


def slug(s):
    s = unicodedata.normalize('NFKD', s).encode('ascii', 'ignore').decode().lower()
    return re.sub(r'[^a-z0-9]+', '-', s).strip('-')


def parse(blob):
    diseases, countries, period = [], None, None
    with pdfplumber.open(io.BytesIO(blob)) as pdf:
        for page in pdf.pages:
            text = page.extract_text() or ''
            if not text.startswith(TITLE):
                break
            m = re.search(r'Reporting period: (\d\d/\d\d/\d{4}) - (\d\d/\d\d/\d{4})', text)
            if not m:
                raise ValueError('sin periodo')
            period = (iso(m.group(1)), iso(m.group(2)))
            for table in page.extract_tables():
                head = table[0]
                if not str(head[0]).startswith('Disease'):
                    raise ValueError('cabecera inesperada: %r' % head[0])
                cc = head[1:]
                if countries is None:
                    countries = cc
                elif cc != countries:
                    raise ValueError('las páginas no traen los mismos países')
                for row in table[1:]:
                    name = ' '.join(row[0].split())
                    cells = {}
                    for code, cell in zip(cc, row[1:]):
                        cell = (cell or '').strip()
                        if cell == '/':
                            continue
                        n = re.match(r'^(\d+)\s+(\d\d/\d\d/\d\d)$', cell)
                        if not n:
                            raise ValueError('celda rara en %s %s: %r' % (name, code, cell))
                        cells[code] = [int(n.group(1)), iso(n.group(2))]
                    diseases.append({'id': slug(name), 'name': name, 'c': cells})
    if not period or not countries or len(countries) < 30 or len(diseases) < 15:
        raise ValueError('informe incompleto: %s países, %d enfermedades' % (len(countries or []), len(diseases)))
    if 'ES' not in countries or 'FR' not in countries:
        raise ValueError('faltan países esperados')
    return period, countries, diseases


def main():
    if len(sys.argv) > 1:
        blob = open(sys.argv[1], 'rb').read()
    else:
        with urllib.request.urlopen(urllib.request.Request(URL, headers={'User-Agent': UA}), timeout=120) as r:
            blob = r.read()
    period, countries, diseases = parse(blob)
    if os.path.exists(OUT):
        old = json.load(open(OUT, encoding='utf-8'))
        if period[1] < old['to']:
            raise SystemExit('el informe (%s) es anterior al publicado (%s)' % (period[1], old['to']))
        if (old['to'], old['diseases']) == (period[1], diseases):
            print('sin cambios')
            return
    doc = {'schemaVersion': 1, 'generatedAt': datetime.datetime.now(datetime.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ'),
           'source': 'eu_adis', 'attribution': 'Comisión Europea, ADIS', 'url': PAGE, 'from': period[0], 'to': period[1],
           'countries': countries, 'diseases': diseases}
    with open(OUT, 'w', encoding='utf-8') as f:
        json.dump(doc, f, ensure_ascii=False, separators=(',', ':'))
        f.write('\n')
    print(period, len(countries), 'países', len(diseases), 'enfermedades', os.path.getsize(OUT), 'bytes')


if __name__ == '__main__':
    main()
