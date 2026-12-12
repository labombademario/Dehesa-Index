# Disparador externo (Cloudflare Worker)

Lanza cada hora (minuto 23) el workflow `watchdog-cancelled-runs.yml` por la API de GitHub, por si GitHub se salta su propio cron.
No es parte de la web: está en `scripts/`, que `.assetsignore` deja fuera del despliegue.

## Puesta en marcha (una vez, la hace Mario)
1. GitHub → Settings → Developer settings → Fine-grained tokens → nuevo token:
   - Repositorio: solo `labombademario/Dehesa-Index`.
   - Permisos: **Actions: Read and write** (nada más; los metadatos van por defecto).
   - Caducidad: la máxima que permita (apúntala; hay que renovarlo).
2. En una terminal, desde esta carpeta:
   ```
   npx wrangler login
   npx wrangler deploy
   npx wrangler secret put GITHUB_TOKEN     # pega el token cuando lo pida
   ```
3. Comprobar: Cloudflare → Workers → dehesa-index-cron-trigger → Logs, a los :23 debe poner «watchdog-cancelled-runs.yml lanzado». En GitHub → Actions aparece una ejecución del watchdog por `workflow_dispatch`.

## Quitar
`npx wrangler delete` y revocar el token en GitHub.
