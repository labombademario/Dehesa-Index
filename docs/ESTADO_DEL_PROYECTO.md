# Estado del proyecto (al 2-ene-2027)

Resumen técnico para retomar el trabajo. Este repositorio es público: aquí no van datos personales, cuentas, claves ni planes comerciales.

## Qué es
dehesaindex.com: precios y estadísticas agrarias de Europa, EE. UU. y otros países. Sitio estático (ES5, sin build), datos en `data/` actualizados por GitHub Actions, en es/en/fr/it. App iOS/Android en `dehesa-index-app` (Expo).

## Reglas
Las de `CLAUDE.md` y `CONTRIBUTING.md`. Además: no añadir países sin página ni más páginas en masa por ahora (desde el 22-dic).

## Hecho recientemente

- 2-ene-2027: todas las descargas se identifican (`scripts/lib/ua.mjs`). La EIA respondía 403 a peticiones sin User-Agent; con él y `EIA_API_KEY` vuelven gasóleo, gas y petróleo.
- 2-ene-2027: el vigilante reintenta un fallo programado lanzando el workflow sobre main, no repitiendo el commit antiguo (`rerun-failed-jobs` creaba fallos falsos).
- 2-ene-2027: Valonia (SPW) envía su certificado sin el intermedio; se añade el de GlobalSign en `scripts/trust-globalsign-r46.sh`, con la verificación TLS activa.
- 2-ene-2027: las series antiguas ya no desaparecen al cambiar de año. El corte de antigüedad queda fijo en 2026 (`scripts/lib_age.py`), se recuperaron 411 series del 31-dic y la ficha de país marca los datos antiguos.
- Buscador (2-ene-2027): preguntas sobre el ibérico en los 4 idiomas (denominaciones y sus consejos reguladores, censo de cerdas y de cebo, peso sobre el porcino, evolución y recorrido del precio, y aviso claro de lo que no se publica). En la web y en la app (la app sin probar en un dispositivo).
- 26-dic: fichas de precio fr/it de cereales y colza con «à la tonne» / «al quintale» en titulo y descripcion (conversion junto al dato original); licencia en los conjuntos de datos de /precios y de Eurostat (Search Console).

- 26-dic: revisados los 404 de Search Console (338): 154 ya redirigen y 183 son rutas antiguas ya corregidas (se dejan en 404). Anadido `/comercio` -> `/comercio-pais` (301).
- App (26-dic): las mismas vistas de precio y el calendario de España en las fichas (commit 8844a86 del repo de la app). Sin probar en un dispositivo.
- Fichas de producto y hortalizas (26-dic): barra de dónde está el precio en hasta 5 años y minigráfica de 12 meses (`js/price-view.js`), y vista simple de siembra y cosecha encima del detalle del calendario. La barra no va en la lista de precios (obligaría a bajar todos los históricos).
- Páginas de región: resumen, cuatro cifras y peso del campo en Europa (22 y 25-dic).
- Fichas de datos flojas y denominaciones sin grupo de productores: `noindex` y fuera del sitemap (22-dic).
- Buscador: lugares y cifras, más tipos de pregunta, seguimiento de conversación, erratas, comparar países, cuentas del agricultor, calendario de siembra, focos de enfermedades (ADIS) y tiempo por pueblo (24 y 25-dic).
- Buscador en inglés, francés e italiano: `js/answers-lang.js` (26-dic).
- Buscador: preguntas libres en inglés y datos de país desde Eurostat y `country-macro.json` (PIB, paro, inflación, deuda, peso del campo, sequía), cultivos por provincia y más productos: `js/answers-eu.js` (26-dic). Banco de prueba en inglés de 15.192 preguntas generadas: 8.141 con datos (antes 7.007 en la misma batería, antes de este cambio). Pruebas fijas: `scripts/answers-cases*.json`.
- App: buscador al día con la web (26-dic). Sin probar en un dispositivo.
- Fichas de producto (26-dic): comercio exterior por país en euros y toneladas (`js/trade-block.js`), producción por país de la UE, calendario de España y denominaciones plegados (`js/product-extra.js`). Solo web. Comercio por fruta solo en la UE (Comext); EE. UU., Reino Unido y Chile solo en materias primas.
- Ficha de aceite (26-dic): solo denominaciones de aceite de oliva, por país y comunidad, más aceitunas de mesa. El código de aduana de eAmbrosia no sirve para separarlo (solo 34 llevan 1509): se excluye por nombre.

## Pendiente
- Nueva compilación de la app (Xcode y TestFlight) y prueba en iPhone.
- App: `npx expo lint` no tiene configuración en el repo; al generarla salen más de 1.400 avisos sin revisar.
- Fallo conocido: «precio del cerdo en Francia» y después «¿y hace un año?» responde con carne picada de vacuno.
- Sin respuesta todavía en el buscador: inflación de alimentos por país, ranking de patata en la UE, gasóleo más barato de Europa; la carne de ave mensual solo llega a dic-2023.
- Cattle on Feed, rendimientos por condado y calendario oficial: faltan las direcciones de NASS y WASDE.

## Propuesto, sin aprobar
- Consumo por persona y límites de pesticidas: solo miradas las licencias (26-dic).
- Atajos de Siri en la app (`expo-app-intents`; requiere actualizar de Expo 57 a 58). En Gemini, AppFunctions sigue en vista previa (consultado el 26-dic).
