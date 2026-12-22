// Si alguna consulta a NASS falla, lo que no ha llegado se conserva de la descarga anterior. Las cifras nuevas mandan siempre.
export function keepPrevious(out, prev) {
  const merge = (now, before) => [...new Map([...(before || []), ...(now || [])])].sort((a, b) => String(a[0]).localeCompare(String(b[0])));
  let kept = 0;
  const count = s => s ? s.n.length + Object.values(s.s).reduce((t, p) => t + p.length, 0) : 0;
  for (const [k, old] of Object.entries((prev && prev.series) || {})) {
    const cur = out.series[k] || { u: old.u, n: [], s: {} }, had = count(out.series[k]);
    const s = {};
    for (const st of new Set([...Object.keys(old.s || {}), ...Object.keys(cur.s)])) s[st] = merge(cur.s[st], old.s[st]);
    out.series[k] = { u: cur.u, n: merge(cur.n, old.n), s };
    kept += count(out.series[k]) - had;
  }
  out.series = Object.fromEntries(Object.keys(out.series).sort().map(k => [k, out.series[k]]));
  return kept;
}
