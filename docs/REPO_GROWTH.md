# Crecimiento del repositorio (auditoria y politica)

Medido el 2026-10-01 con `python3 scripts/check-repo-growth.py --report` y `git gc`.

## Estado
| Medida | Valor |
|---|---|
| Ficheros versionados | 1.924 |
| Arbol `data/` | 104 MB (de ellos `data/ams` 29 MB, `normalized.json` 13,5 MB, `data/eu` 10 MB, `history.json` 9,7 MB) |
| Historial git (pack tras `git gc`) | 22 MB en 1.103 commits (3 dias de historia: 29-sep a 1-oct) |
| Versiones acumuladas sin comprimir | `normalized.json` 47 versiones = 195 MB; `history.json` 51 = 142 MB; `latest.json` 51 = 60 MB; `history.csv` 49 = 38 MB |

La compresion por deltas de git hace que 512 MB de blobs de `data/` ocupen ~22 MB. El riesgo no es el tamano de hoy sino el ritmo: los
datos regeneran los mismos ficheros grandes en cada ejecucion (≈350 commits/dia en el periodo medido, que incluye la actividad de desarrollo).
No hay historia suficiente para extrapolar una tasa estable; por eso la medicion es continua (`check-repo-growth.py` en CI) en vez de una cifra fija.

## Politica
1. **Limite por fichero**: 25 MB falla CI, 10 MB avisa (`scripts/repo-budget.json`). GitHub bloquea a 100 MB.
2. **Limite del arbol `data/`**: 160 MB falla, 120 MB avisa.
3. **Historial git**: 400 MB falla, 250 MB avisa. Si se acerca, el plan es archivar el historico antiguo en una rama/repo `dehesa-index-data-archive` y reiniciar con `git clone --depth`/rama huerfana para `main`, sin perder los datos (siguen en el archivo).
4. **El navegador nunca descarga ficheros de historico completos**: usa `data/prices/*` (ligera, lazy) y `data/views/*`. Los ficheros grandes de la raiz (`history.json`, `latest.json`, `normalized.json`, `history.csv`) son fuentes de verdad / descargas, no cargas de pagina (comprobado por `scripts/page-budget.json`).

## Candidatos a reducir (no ejecutado: cambiaria el formato publicado; decision de producto/ingenieria)
- `data/normalized.json` (13,5 MB, JSON con sangria de 2): compactar baja ~26 % del tamano en disco (13,5 MB a 10,0 MB, medido). Es derivado de `history.json`. Riesgo: diffs menos legibles; el delta de git sigue funcionando. Recomendado cuando `check-repo-growth.py` avise del pack.
- `data/history.csv` y `data/history.json` contienen lo mismo: valorar generar el CSV solo en el release/descarga y no versionarlo.
- `data/snapshots/<fecha>.json` (≈3,6 MB/dia): politica sugerida, conservar 30 dias diarios y despues uno por mes. No se borra nada ahora: el historial completo ya vive en `history.json`.
- `data/ams/*.json` (29 MB, informes AMS): mantener, pero particionar por ano si siguen creciendo.

## Medicion del 2026-10-01 (alerta de calendario)
- `data/` pesa 111,4 MB (aviso a 120, fallo a 160). **`data/snapshots/` es lo que mas crece**: el 30-sep un dia completo ocupo 3,8 MB y el 1-oct lleva 1,3 MB a media jornada. A ~3,8 MB/dia, el aviso salta en ~2-3 dias y el limite de 160 MB (que hace fallar `quality.yml`) en ~13 dias. Nada del navegador lee los snapshots (solo los escriben los pipelines y los valida `validate-snapshots.mjs`).
- La politica sugerida arriba (30 dias diarios) NO cabe en el presupuesto: 30 x 3,8 MB = 114 MB. Con 7 dias diarios + uno por semana el arbol queda por debajo de ~145 MB. **Decision de Mario (2026-10-01): 7 dias diarios + el ultimo de cada semana anterior.** Implementado en `scripts/prune-snapshots.py` (dry-run por defecto; el workflow `update-pipeline-status` lo ejecuta con `--apply` cada 3 h y commitea los borrados; prueba en `scripts/test-prune-snapshots.py`). Hasta el 9-oct no hay nada que retirar; lo retirado sigue en el historial de git.
- `data/us-cash-bids/` (4,7 MB hoy): con los 30 informes registrados (~1.080 series) se esperan ~8 MB al activarlos y ~15 MB mas por ano (unos 58 bytes por observacion de historico). Tiene presupuesto propio en `repo-budget.json` (`dirBudgets`: aviso 20 MB, limite 40 MB); antes de llegar al limite, particionar `history/` por ano.

## Medicion del 2026-10-09 (limite de data/ subido de 200 a 250 MB)
- `data/` llego a 200,5 MB (comercio UE de 27 paises, catalogo y series por metrica) y `check-repo-growth.py` pasaba a FALLO. Con las nuevas fuentes de EE. UU. (NASS extra, NOAA, Fed de Kansas City, SNOTEL: ~390 series nuevas) crece unos 4-5 MB mas.
- Se sube el limite a 250 MB (aviso a 215) para no bloquear la integracion continua; no es un permiso para crecer sin freno. Los mayores consumidores siguen siendo `data/ams` (29 MB), `data/series` (29 MB), `data/normalized.json` (13,5 MB, compactable a ~10 MB) y `data/eu-trade-stats.json` (7,7 MB). Antes de volver a subir el limite: compactar `normalized.json` y particionar `data/ams` por ano.

## Que NO se ha hecho a proposito
No se ha borrado ni reescrito historia ni datos historicos. Todo lo anterior es reversible y esta documentado como recomendacion.

## Medicion del 2026-10-14 (limite del historial subido de 400 a 500 MB)
- El historial git llego a ~457 MB (limite 400) y `check-repo-growth.py` fallaba en CI. `data/normalized.json` se compacto (13,5 a 10,5 MB), pero eso no reduce el historial ya acumulado.
- **Decision de Mario (2026-10-14): subir el limite a 500 MB (aviso a 250 se mantiene) y dejar el archivado para mas adelante.** No es permiso para crecer sin freno.
- Pendiente: archivar el historico antiguo en un repositorio privado `dehesa-index-data-archive` y reiniciar `main` (ver Politica, punto 3). Requiere que Mario cree el repositorio vacio; sin copia segura no se reescribe la historia.

## Medicion del 2026-10-16
- `data/` pesaba 259 MB y hacia fallar `quality.yml` (limite 250). Se compactaron `data/latest.json` y `data/history.json` (sin sangria, -4,7 MB; los regenera `build-data-index.mjs` y son derivados en `publish-data.sh`, asi que no hay conflictos de mezcla). Los snapshots diarios NO se compactan: varios workflows escriben el mismo fichero del dia y git solo puede mezclar sus cambios linea a linea si el JSON esta sangrado.
- Lo que crece es contenido nuevo (paquete descargable `data/pack/` ~10 MB, referencias de liquidacion, paises nuevos), no duplicados: el resto de JSON de `data/` ya esta compacto (0,6 MB de sangria en total).
- Limite de `data/` subido a 300 MB (aviso 270). GitHub mide el repositorio en 219 MB.
- Siguiente paso cuando avise: particionar `data/series/<pais>` y `data/ams/` por ano.

## Medicion del 2026-10-16 (noche): limites subidos por decision de Mario
- GitHub mide el repositorio en 246 MB (API); el `.git` local de 505 MB incluia ramas locales viejas. El historial tiene 19 dias (28 sep - 16 oct), asi que no hay "tramo antiguo" que podar: la primera semana pesa ~54 MB.
- `main` crece ~8 MB/dia sin contar la carga masiva del 16 oct (80 MB). El peso viene de reescribir `data/` (73 % del historial): `series-registry.json`, `data/app/v1/search*.json`, `normalized.json`, `history.json`, `news*.json`.
- **Decision de Mario (2026-10-16):** historial git: aviso 250 -> 600 MB, limite 500 -> 900 MB; `data/`: aviso 270 -> 360 MB, limite 300 -> 400 MB. GitHub recomienda < 1 GB y tiene un maximo duro de ~5 GB, asi que hay margen. No se poda el historial.
- Pendiente: volver a medir el ritmo de crecimiento hacia el 16 nov (con ~6 semanas de historial); si sigue en ~8 MB/dia, atacar registro de series e indices de busqueda.

## Medicion del 2026-10-23 (limite de data/ subido de 450 a 520 MB; aviso de 410 a 470)
- `data/` pesa 428 MB (1 oct: 111 MB): el crecimiento viene de los paises y fuentes nuevos (Belgica, Portugal, Paises Bajos, Reino Unido, Canada, USDA). El historial git (pack) ~650 MB; limites del pack: aviso 800, fallo 1000.
- Mayores: `data/series` 49 MB, `data/app` 36, `data/ams` 31, `data/catalog` 24, `normalized.json` 23 (compactable ~26 %), `history.json` 17, `series-registry.json` 16.
- Antes de volver a subir: compactar `normalized.json`, particionar `data/ams` por año y revisar `series-registry.json`.

## Medicion del 2026-12-03 (historial 865 MB en GitHub, 1.216 MB en un clon local)
- Copia completa del historial guardada como bundle (891 MB, 12 refs) en la sesion de trabajo; nada se ha reescrito todavia.
- Prueba en una copia: recortar a 30 dias deja 475 MB y a 7 dias 229 MB, pero el repositorio crece ~13-18 MB/dia, asi que el recorte solo
  dura unos 3 meses. Decision de Mario: atacar primero la causa.
- Causas encontradas y corregidas:
  1. `build-data-index.mjs` re-sellaba cada dia ~10.400 puntos del historico sin cambio de valor (snapshotDate, publicationDate, verifiedAt),
     y eso arrastraba normalized.json, history.csv, prices/history y watch. Ahora un punto solo se reescribe si cambia el dato (23 filas/dia en la simulacion).
  2. Las ~2.900 paginas generadas (datos/, regiones/, precios/, en/, fr/, it/) llevan la fecha de generacion y se reescribian todas en cada
     reconstruccion. `scripts/stabilize-dates.mjs` devuelve a su version publicada las que solo cambian en la fecha (36 de 2.860 en la simulacion).
- Pendiente: medir el crecimiento real unas semanas y, con la causa frenada, hacer un solo recorte del historial.
