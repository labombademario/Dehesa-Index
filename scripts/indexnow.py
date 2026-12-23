#!/usr/bin/env python3
"""Avisa por IndexNow (Bing, Yandex, Seznam; Google no participa) de las paginas cuyo contenido cambio en los ultimos N dias,
segun sitemap-lastmod.json. La clave es publica por diseno: es el fichero <clave>.txt de la raiz. Uso: python3 scripts/indexnow.py [dias] [--dry-run]"""
import datetime, glob, json, os, re, sys, urllib.error, urllib.request
HOST = 'dehesaindex.com'
UA = 'DehesaIndex/1.0 (+https://dehesaindex.com)'
keys = [f[:-4] for f in glob.glob('*.txt') if re.fullmatch(r'[0-9a-f]{32}\.txt', f)]
if len(keys) != 1: sys.exit('ERROR: hace falta un unico fichero <clave>.txt en la raiz')
args = [a for a in sys.argv[1:] if a != '--dry-run']
days = int(args[0]) if args else 1
since = (datetime.date.today() - datetime.timedelta(days=days)).isoformat()
live = set(re.findall(r'<loc>([^<]+)</loc>', open('sitemap.xml', encoding='utf-8').read()))
mod = json.load(open('sitemap-lastmod.json', encoding='utf-8'))
urls = sorted(u for u, v in mod.items() if v[1] >= since and u in live)
print(len(urls), 'URL cambiadas desde', since)
if '--dry-run' in sys.argv or not urls: sys.exit(0)
for i in range(0, len(urls), 10000):   # limite del protocolo por envio
    body = json.dumps({'host': HOST, 'key': keys[0], 'keyLocation': 'https://%s/%s.txt' % (HOST, keys[0]), 'urlList': urls[i:i + 10000]}).encode()
    req = urllib.request.Request('https://api.indexnow.org/indexnow', data=body, headers={'Content-Type': 'application/json; charset=utf-8', 'User-Agent': UA})
    try:
        with urllib.request.urlopen(req, timeout=60) as r: print('IndexNow respondio', r.status)
    except urllib.error.HTTPError as e:   # el motivo del rechazo viene en el cuerpo
        sys.exit('ERROR: IndexNow respondio %s: %s' % (e.code, e.read().decode('utf-8', 'replace')[:500]))
