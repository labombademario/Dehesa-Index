// Disparador externo de los vigilantes de Dehesa Index.
// GitHub se salta crons; Cloudflare no. Cada hora lanza a mano (workflow_dispatch) el watchdog, que ya sabe qué hace falta
// (cancelados en cola, fallos puntuales y workflows de datos «late»). Solo lanza; no lee ni escribe nada más.
// Secretos (wrangler secret put): GITHUB_TOKEN = token de acceso fino con permiso «Actions: lectura y escritura» solo en este repositorio.
const REPO = 'labombademario/Dehesa-Index';
const WORKFLOWS = ['watchdog-cancelled-runs.yml'];
async function dispatch(env, wf) {
  const r = await fetch('https://api.github.com/repos/' + REPO + '/actions/workflows/' + wf + '/dispatches', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + env.GITHUB_TOKEN, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', 'User-Agent': 'dehesa-index-cron-trigger' },
    body: JSON.stringify({ ref: 'main' }),
  });
  if (r.status !== 204) throw new Error(wf + ' -> HTTP ' + r.status + ' ' + (await r.text()).slice(0, 200));
  return wf + ' lanzado';
}
export default {
  async scheduled(_event, env, ctx) {
    ctx.waitUntil((async () => {
      for (const wf of WORKFLOWS) console.log(await dispatch(env, wf));
    })());
  },
  async fetch() { return new Response('dehesa-index-cron-trigger: solo corre por calendario\n', { status: 404 }); },
};
