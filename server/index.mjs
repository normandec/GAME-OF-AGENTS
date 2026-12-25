// Standalone authoritative server for GAME OF AGENTS.
//
// Runs a persistent simulation loop (unlike a request driven edge function) and
// pushes state to browsers over Server-Sent Events. Serves the static client so the
// whole game can run from one process.
//
//   node server/index.mjs --port 8080 --data ./server/data
//
// Environment: PORT, DATA_DIR, PUBLIC_URL.

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { MatchService, MemoryStore } from '../shared/match-service.js';
import { CommandError } from '../shared/sim.js';
import { serializeMatch, deserializeMatch } from '../shared/serialize.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

function arg(name, fallback) {
  const index = process.argv.indexOf(`--${name}`);
  if (index !== -1 && process.argv[index + 1]) return process.argv[index + 1];
  return fallback;
}

const PORT = Number(arg('port', process.env.PORT || 8080));
const DATA_DIR = path.resolve(ROOT, arg('data', process.env.DATA_DIR || 'server/data'));
const TICK_MS = 200;

fs.mkdirSync(DATA_DIR, { recursive: true });

/** Disk backed store: one JSON document per match. */
class FileStore {
  constructor(dir) { this.dir = dir; }

  file(id) { return path.join(this.dir, `${id.replace(/[^a-zA-Z0-9_-]/g, '')}.json`); }

  async read(id) {
    try {
      return JSON.parse(fs.readFileSync(this.file(id), 'utf8'));
    } catch {
      return null;
    }
  }

  async write(id, data) {
    const target = this.file(id);
    const tmp = `${target}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(data));
    fs.renameSync(tmp, target);
    return true;
  }

  async currentId() {
    let latest = null;
    for (const name of fs.readdirSync(this.dir)) {
      if (!name.endsWith('.json')) continue;
      try {
        const data = JSON.parse(fs.readFileSync(path.join(this.dir, name), 'utf8'));
        if (!latest || (data.createdAt || 0) > (latest.createdAt || 0)) latest = { id: data.id, createdAt: data.createdAt };
      } catch { /* ignore broken files */ }
    }
    return latest ? latest.id : null;
  }

  async list(limit = 20) {
    const rows = [];
    for (const name of fs.readdirSync(this.dir)) {
      if (!name.endsWith('.json')) continue;
      try {
        const data = JSON.parse(fs.readFileSync(path.join(this.dir, name), 'utf8'));
        rows.push({
          id: data.id, status: data.status, winner: data.winner, createdAt: data.createdAt,
          startedAt: data.startedAt, seed: data.seed, players: data.players,
        });
      } catch { /* ignore broken files */ }
    }
    return rows.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0)).slice(0, limit);
  }
}

const store = new FileStore(DATA_DIR);
const service = new MatchService(store);

// Load previously stored matches into the cache so restarts keep the world alive.
async function warmCache() {
  for (const row of await store.list(200)) {
    try {
      const data = await store.read(row.id);
      if (data) service.cache.set(row.id, deserializeMatch(data));
    } catch { /* ignore broken files */ }
  }
}

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.wasm': 'application/wasm',
  '.md': 'text/markdown; charset=utf-8',
};

function serveStatic(req, res) {
  const url = new URL(req.url, 'http://localhost');
  let rel = decodeURIComponent(url.pathname);
  if (rel === '/' || rel === '') rel = '/index.html';
  const target = path.join(ROOT, rel);
  if (!target.startsWith(ROOT)) { res.writeHead(403).end('forbidden'); return; }
  fs.readFile(target, (error, data) => {
    if (error) {
      // Single page application fallback.
      fs.readFile(path.join(ROOT, 'index.html'), (err2, html) => {
        if (err2) { res.writeHead(404).end('not found'); return; }
        res.writeHead(200, { 'Content-Type': MIME['.html'] }).end(html);
      });
      return;
    }
    const type = MIME[path.extname(target)] || 'application/octet-stream';
    res.writeHead(200, { 'Content-Type': type, 'Cache-Control': 'no-cache' }).end(data);
  });
}

function json(res, status, payload) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(payload));
}

async function readBody(req) {
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  if (!chunks.length) return {};
  try { return JSON.parse(Buffer.concat(chunks).toString('utf8')); } catch { return {}; }
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  if (url.pathname === '/api' && req.method === 'POST') {
    try {
      const body = await readBody(req);
      const result = await service.handle(body.op, body);
      json(res, 200, result);
    } catch (error) {
      const code = error instanceof CommandError ? error.code : 'SERVER_ERROR';
      json(res, 400, { ok: false, code, error: error instanceof Error ? error.message : 'Napaka.' });
    }
    return;
  }
  if (url.pathname === '/api/stream') {
    const matchId = url.searchParams.get('match');
    const perspective = url.searchParams.get('perspective');
    res.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'Access-Control-Allow-Origin': '*',
    });
    const send = async () => {
      try {
        const match = await service.load(matchId);
        if (!match) { res.write(`data: ${JSON.stringify({ ok: false, error: 'Tekma ne obstaja.' })}\n\n`); return; }
        match.tickTo(Date.now());
        const payload = { ok: true, state: match.observe(perspective === 'blue' || perspective === 'red' ? perspective : null) };
        res.write(`data: ${JSON.stringify(payload)}\n\n`);
      } catch (error) {
        res.write(`data: ${JSON.stringify({ ok: false, error: String(error && error.message) })}\n\n`);
      }
    };
    await send();
    const timer = setInterval(send, 500);
    req.on('close', () => clearInterval(timer));
    return;
  }
  serveStatic(req, res);
});

// Persistent simulation loop - the world keeps running even without spectators.
const MAX_CACHED_MATCHES = 40;
let lastPersist = 0;
// The signature of every match tells whether something changed since the
// last write: a finished match does not have to be saved again and again.
const signatures = new Map();

/** Removes the oldest finished matches when the memory grows too much. */
function pruneCache() {
  if (service.cache.size <= MAX_CACHED_MATCHES) return;
  const old = [...service.cache.values()]
    .filter((match) => match.status === 'finished' || match.status === 'cancelled')
    .sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
  while (service.cache.size > MAX_CACHED_MATCHES && old.length) {
    const match = old.shift();
    service.cache.delete(match.id);
    signatures.delete(match.id);
  }
}

setInterval(async () => {
  const now = Date.now();
  for (const match of service.cache.values()) {
    if (match.status === 'waiting' || match.status === 'finished') continue;
    try {
      match.tickTo(now);
    } catch (error) {
      console.error('tick failed', match.id, error);
    }
  }
  if (now - lastPersist > 4000) {
    lastPersist = now;
    for (const match of service.cache.values()) {
      const signature = `${match.status}:${match.changeSeq}:${match.eventSeq}:${match.tickCount}`;
      if (signatures.get(match.id) === signature) continue;
      signatures.set(match.id, signature);
      try { await store.write(match.id, serializeMatch(match)); } catch (error) { console.error('persist failed', error); }
    }
    pruneCache();
  }
}, TICK_MS);

await warmCache();

server.listen(PORT, '0.0.0.0', () => {
  console.log(`GAME OF AGENTS server listening on http://0.0.0.0:${PORT}`);
  console.log(`Data directory: ${DATA_DIR}`);
});

export { service, server };
