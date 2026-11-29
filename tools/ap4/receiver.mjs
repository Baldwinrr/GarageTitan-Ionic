import { createServer } from 'node:http';
import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { pathToFileURL } from 'node:url';
import { labHeader, labPort, parseRegistration } from '../../src/app/ap4/protocol.ts';

const origins = new Set(['http://127.0.0.1:4314', 'http://localhost:4314']);
const json = (res, status, data) => {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(data));
};
const escapeHtml = (value) => String(value).replace(/[&<>"']/g, item => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[item]));

async function readRegistration(req) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > 4096) return null;
    chunks.push(chunk);
  }
  return parseRegistration(JSON.parse(Buffer.concat(chunks).toString('utf8')));
}

export function createLabReceiver(filename) {
  if (filename !== ':memory:') mkdirSync(dirname(filename), { recursive: true, mode: 0o700 });
  const db = new DatabaseSync(filename);
  db.exec(`PRAGMA journal_mode = WAL; PRAGMA synchronous = FULL; PRAGMA foreign_keys = ON;
    CREATE TABLE IF NOT EXISTS vehicles (id TEXT PRIMARY KEY, payload TEXT NOT NULL, received_at TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS services (id TEXT PRIMARY KEY, vehicle_id TEXT NOT NULL REFERENCES vehicles(id), payload TEXT NOT NULL, received_at TEXT NOT NULL);`);
  const tables = { vehicle: 'vehicles', service: 'services' };
  const list = () => Object.fromEntries(Object.values(tables).map(table => [table,
    db.prepare(`SELECT payload, received_at FROM ${table} ORDER BY received_at, id`).all()
      .map(row => ({ ...JSON.parse(row.payload), receivedAt: row.received_at }))]));

  function save(entry, res) {
    const table = tables[entry.kind];
    const payload = JSON.stringify(entry);
    const prior = db.prepare(`SELECT payload, received_at FROM ${table} WHERE id = ?`).get(entry.id);
    if (prior) {
      if (prior.payload !== payload) return json(res, 409, { error: 'El identificador ya corresponde a otra alta.' });
      return json(res, 200, { id: entry.id, kind: entry.kind, receivedAt: prior.received_at });
    }
    if (entry.kind === 'service' && !db.prepare('SELECT 1 FROM vehicles WHERE id = ?').get(entry.vehicleId)) {
      return json(res, 409, { error: 'Debe registrarse primero el vehículo.' });
    }
    const receivedAt = new Date().toISOString();
    if (entry.kind === 'vehicle') db.prepare('INSERT INTO vehicles VALUES (?, ?, ?)').run(entry.id, payload, receivedAt);
    else db.prepare('INSERT INTO services VALUES (?, ?, ?, ?)').run(entry.id, entry.vehicleId, payload, receivedAt);
    // SQLite confirma la escritura antes de que la app pueda recibir este acuse.
    json(res, 201, { id: entry.id, kind: entry.kind, receivedAt });
  }

  const server = createServer(async (req, res) => {
    if (req.headers.origin && !origins.has(req.headers.origin)) return json(res, 403, { error: 'Origen no permitido.' });
    if (req.headers.origin) {
      res.setHeader('Access-Control-Allow-Origin', req.headers.origin);
      res.setHeader('Vary', 'Origin');
    }
    if (req.method === 'OPTIONS') {
      res.writeHead(204, { 'Access-Control-Allow-Methods': 'GET, POST', 'Access-Control-Allow-Headers': `Content-Type, ${labHeader}` });
      return res.end();
    }
    try {
      if (req.method === 'GET' && req.url === '/') {
        const { vehicles, services } = list();
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store',
          'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'" });
        return res.end(`<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
          <title>GarageTitan · Receptor AP4</title><style>body{font:1rem system-ui;margin:auto;max-width:48rem;padding:1.5rem;color:#173c35;background:#f3f6f2} section{background:white;border-radius:1rem;padding:1rem;margin-block:1rem}li{margin:.55rem 0}</style>
          <main><h1>Receptor GarageTitan AP4</h1><p>Altas ficticias persistidas en SQLite. Actualiza la página para ver los últimos envíos.</p>
          <section><h2>Vehículos (${vehicles.length})</h2><ul>${vehicles.map(item => `<li>${escapeHtml(item.name)} · ${item.km} km</li>`).join('')}</ul></section>
          <section><h2>Mantenimientos (${services.length})</h2><ul>${services.map(item => `<li>${escapeHtml(item.title)} · ${escapeHtml(item.date)} · ${escapeHtml(vehicles.find(row => row.id === item.vehicleId)?.name)}</li>`).join('')}</ul></section></main></html>`);
      }
      if (req.headers[labHeader] !== '1') return json(res, 403, { error: 'Solicitud de laboratorio requerida.' });
      if (req.method === 'GET' && req.url === '/health') return json(res, 200, { ready: true });
      if (req.method === 'GET' && req.url === '/registrations') return json(res, 200, list());
      if (req.method === 'POST' && req.url === '/registrations') {
        let entry;
        try { entry = await readRegistration(req); }
        catch { return json(res, 422, { error: 'Alta inválida.' }); }
        if (!entry) return json(res, 413, { error: 'Alta demasiado grande.' });
        return save(entry, res);
      }
      return json(res, 404, { error: 'Ruta no encontrada.' });
    } catch {
      return json(res, 503, { error: 'No se pudo persistir el alta.' });
    }
  });
  server.requestTimeout = 5000;
  server.on('close', () => db.close());
  return server;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const database = resolve(process.argv[2] ?? '.cache/ap4/recepciones.sqlite');
  const receiver = createLabReceiver(database);
  receiver.listen(labPort, '127.0.0.1', () => console.log(`GarageTitan AP4 · http://127.0.0.1:${labPort} · SQLite ${database}`));
  for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, () => receiver.close());
}
