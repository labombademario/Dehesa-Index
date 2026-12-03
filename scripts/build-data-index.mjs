#!/usr/bin/env node
import { readFile, writeFile, readdir, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const snapshotDir = path.join(root, '..', 'data', 'snapshots');
const outDir = path.join(root, '..', 'data');
const files = (await readdir(snapshotDir).catch(() => [])).filter(f => /^\d{4}-\d{2}-\d{2}\.json$/.test(f)).sort();

const byKey = {};
const all = [];

for (const file of files) {
  const doc = JSON.parse(await readFile(path.join(snapshotDir, file), 'utf8'));
  for (const observation of (doc.observations || [])) {
    const item = { ...observation, snapshotDate: file.slice(0, 10) };
    all.push(item);
    const key = observation.product + '-' + observation.region;
    const previous = byKey[key];
    if (!previous || String(item.observationDate) >= String(previous.observationDate)) byKey[key] = item; // >=: ante empate gana el snapshot más reciente (los ficheros están ordenados por fecha)
  }
}

const latest = {
  schemaVersion: '1.0',
  generatedAt: new Date().toISOString(),
  observations: Object.values(byKey).sort((a, b) => (a.product + a.region).localeCompare(b.product + b.region))
};

const historyMap = new Map();
const seenInSnapshot = new Set();

function periodToDate(period, year) {
  const p = String(period || '').trim().toLowerCase();
  const y = String(year || '').trim();
  if (!y) return null;
  const monthNames = {
    jan:1,january:1,feb:2,february:2,mar:3,march:3,apr:4,april:4,
    may:5,jun:6,june:6,jul:7,july:7,aug:8,august:8,
    sep:9,september:9,oct:10,october:10,nov:11,november:11,dec:12,december:12
  };
  const numeric = p.match(/(?:^|\D)(\d{1,2})(?:$|\D)/);
  const quarter = p.match(/^q([1-4])$/i);
  if (quarter) return y + '-' + String(Number(quarter[1]) * 3).padStart(2, '0') + '-01';
  const month = numeric ? Number(numeric[1]) : monthNames[p];
  return month >= 1 && month <= 12 ? y + '-' + String(month).padStart(2, '0') + '-01' : y + '-01-01';
}

for (const observation of all) {
  const series = Array.isArray(observation.history) ? observation.history : [];
  for (const point of series) {
    const observationDate = periodToDate(point.period, point.year);
    const value = Number(point.value);
    if (!observationDate || !Number.isFinite(value)) continue;
    const id = (observation.id || ('di_' + observation.product + '_' + observation.region)) + ':' + observationDate;
    const previous = historyMap.get(id);
    const row = {
      id,
      product: observation.product,
      region: observation.region,
      sourceId: observation.sourceId,
      observationDate,
      snapshotDate: observation.snapshotDate,
      value,
      currency: observation.currency,
      unit: observation.unit,
      frequency: observation.frequency,
      publicationDate: observation.publicationDate || null,
      status: observation.status || 'pending',
      verifiedAt: observation.verifiedAt || null,
      comparability: observation.comparability || 'review'
    };
    // Un snapshot posterior solo sustituye al punto si cambia el dato (valor, unidad o moneda): asi una revision se recoge, pero
    // repetir el mismo valor no reescribe la fila con fechas nuevas. Antes cada ejecucion re-sellaba ~1.100 puntos sin cambios
    // (snapshotDate, publicationDate, verifiedAt) y eso, multiplicado por los derivados, era buena parte del crecimiento del repositorio.
    // snapshotDate/publicationDate/verifiedAt de un punto historico quedan como los del primer snapshot que publico ese valor.
    // Dentro de un mismo snapshot manda la primera fila de cada id (como antes): las siguientes con el mismo id no cuentan.
    const snapKey = row.snapshotDate + '|' + id;
    if (seenInSnapshot.has(snapKey)) continue;
    seenInSnapshot.add(snapKey);
    const same = previous && previous.value === row.value && previous.unit === row.unit && previous.currency === row.currency;
    if (!previous || (!same && String(row.snapshotDate) > String(previous.snapshotDate))) historyMap.set(id, row);
  }
}

const historyRows = Array.from(historyMap.values()).sort((a, b) =>
  String(a.observationDate).localeCompare(String(b.observationDate)) ||
  (a.product + a.region).localeCompare(b.product + b.region)
);

const history = {
  schemaVersion: '1.0',
  generatedAt: new Date().toISOString(),
  observations: historyRows.sort((a, b) =>
    String(a.observationDate).localeCompare(String(b.observationDate)) ||
    (a.product + a.region).localeCompare(b.product + b.region)
  )
};

const catalog = {
  schemaVersion: '1.0',
  generatedAt: new Date().toISOString(),
  observationCount: all.length,
  products: [...new Set(all.map(o => o.product))].sort(),
  regions: [...new Set(all.map(o => o.region))].sort(),
  sources: [...new Set(all.map(o => o.sourceId))].sort(),
  frequencies: [...new Set(all.map(o => o.frequency))].sort(),
  latest: latest.observations.map(o => {
    const points = historyRows.filter(h => h.product === o.product && h.region === o.region && h.sourceId === o.sourceId);
    return {
      product: o.product,
      region: o.region,
      sourceId: o.sourceId,
      observationDate: o.observationDate,
      unit: o.unit,
      currency: o.currency,
      frequency: o.frequency,
      status: o.status || 'pending',
      verifiedAt: o.verifiedAt || null,
      comparability: o.comparability || 'review',
      points: points.length,
      coverageStart: points[0]?.observationDate || null,
      coverageEnd: points[points.length - 1]?.observationDate || null
    };
  })
};

await mkdir(outDir, { recursive: true });
// latest.json e history.json sin sangria (16-oct-2026): -4,7 MB en data/; mismo contenido, cualquier lector JSON los lee igual
await writeFile(path.join(outDir, 'latest.json'), JSON.stringify(latest) + '\n');
await writeFile(path.join(outDir, 'history.json'), JSON.stringify(history) + '\n');
await writeFile(path.join(outDir, 'catalog.json'), JSON.stringify(catalog, null, 2) + '\n');
console.log('Generated latest.json, history.json and catalog.json from ' + files.length + ' snapshot(s).');
