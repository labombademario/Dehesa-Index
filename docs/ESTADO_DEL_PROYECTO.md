# Estado del proyecto (al 2-ene-2027)

Resumen técnico para retomar el trabajo. Este repositorio es público: aquí no van datos personales, cuentas, claves ni planes comerciales.

## Qué es
dehesaindex.com: precios y estadísticas agrarias de Europa, EE. UU. y otros países. Sitio estático (ES5, sin build), datos en `data/` actualizados por GitHub Actions, en es/en/fr/it. App iOS/Android en `dehesa-index-app` (Expo).

## Reglas
Las de `CLAUDE.md` y `CONTRIBUTING.md`. Además: no añadir países sin página ni más páginas en masa por ahora (desde el 22-dic).

## Hecho recientemente

- **Previsiones oficiales en la ficha de producto** (`js/producto-previsiones.js`, bloque plegado de `producto.html`, 2-ene-2027): balance de cereales de la Comision Europea, WASDE, PSD (mundo y UE) y proyeccion a diez anos del USDA ERS, cada uno con su organismo y fecha; no calcula nada. Carne, leche y oleaginosas a corto plazo: `data/eu-short-term-outlook.json`, **automatico** (`scripts/update-eu-outlook.py`, miercoles; lee las frases de la pagina oficial, que cambian de redaccion: si sale en rojo, ajustar los patrones). Probado con la edicion de otono 2026; la siguiente es la primera prueba real. Faltan las proyecciones de medio plazo de la UE (DataM caido hasta el 3-ene; tarea del 4-ene). App: bloque igual en la ficha de precio (repo de la app, subido; lee los mismos JSON de la web).
- **Mi campaña de venta** (en `mis-compras`, 2-ene-2027): vendido, pendiente, precio medio frente al mercado y precio objetivo que crea un aviso de «Mi seguimiento». Todo en el navegador (`localStorage` `dehesaCampanas`). App: bloque igual en la ficha de precio (repo de la app, subido; lee los mismos JSON de la web).
- **Descargar imagen** en los graficos (`js/chart-export.js`, lo carga `shared.js`): PNG con titulo, leyenda, fuente visible junto al grafico y direccion de la pagina.
- **Compartir receta con un enlace** en `modelo-costes` (la receta va en el fragmento `#r=`, no llega al servidor; no pisa la receta propia salvo «Guardar como la mia»).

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

- 2-ene-2027: corregida la comprobación de calidad en rojo por la anomalía de aves de Chequia; relanzadas Fed, pesca de NOAA y estado de pipelines.

## Fuentes que fallan (estado del 2-ene-2027, 13:12 UTC: 19 en error y 2 atrasadas)
El estado vivo está en `data/pipeline-status.json`. Causas según lo revisado ese día:
- Nuestra, ya arreglada: empleo agrario de Australia (cambio de versión en ABS); se comprueba en su ejecución del 15-ene.
- Cierre anunciado hasta el 4-ene: ABS (macro por estados y estadísticas de país, que además depende de Dinamarca) y FranceAgriMer (precios, Céré'Obs, patata, vino a granel; salvo la patata, fallaban desde noviembre).
- Fuente caída o en mantenimiento: MAPA (precios y RECAN), GUS de Polonia (general y powiats), Argentina (datos.gob.ar, 502).
- Sin respuesta a GitHub, sin saber si es bloqueo: StatBank de Dinamarca, precios ZSRIR de Polonia, STATdata de Eslovaquia, madera UE (servidor sueco).
- Error en el dato de origen: leche cruda de España (MAPA repite una cifra de nov-2025); se espera.
- 403: aranceles USITC y directorio de empresas (FSIS de EE. UU. e Irlanda; Polonia no responde). No se intenta saltar el bloqueo.
- Sin revisar: las dos atrasadas (ARC/PLC y tipos de préstamo FSA).

## Pendiente
- Comprobar en su próxima ejecución programada las descargas con clave del USDA (NASS, AMS, MARS, exportaciones, GATS) tras añadir el User-Agent: solo se probaron sin clave.
- Revisar desde el 4-ene que vuelven ABS y FranceAgriMer.
- Nueva compilación de la app (Xcode y TestFlight) y prueba en iPhone.
- App: `npx expo lint` no tiene configuración en el repo; al generarla salen más de 1.400 avisos sin revisar.
- Fallo conocido: «precio del cerdo en Francia» y después «¿y hace un año?» responde con carne picada de vacuno.
- Sin respuesta todavía en el buscador: inflación de alimentos por país, ranking de patata en la UE, gasóleo más barato de Europa; la carne de ave mensual solo llega a dic-2023.
- Cattle on Feed, rendimientos por condado y calendario oficial: faltan las direcciones de NASS y WASDE.

## A tener en cuenta
- Los workflows que comparten grupo de concurrencia (p. ej. los de energía) se cancelan entre sí si se lanzan a la vez: lanzarlos de uno en uno.
- Tras entrar datos nuevos, `relationships.json` puede quedar unos minutos por detrás del histórico y dejar en rojo la validación hasta que se rehacen los derivados.

## Propuesto, sin aprobar
- Correos para pedir acceso a las fuentes con 403 (USITC, FSIS, directorio de empresas).
- Aviso de «fuente caída» visible en la web.
- Consumo por persona y límites de pesticidas: solo miradas las licencias (26-dic).
- Atajos de Siri en la app (`expo-app-intents`; requiere actualizar de Expo 57 a 58). En Gemini, AppFunctions sigue en vista previa (consultado el 26-dic).
