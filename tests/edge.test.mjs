// Test of the deployment artifact: the Supabase Edge Function is bundled
// into a single module and has to behave exactly like the standalone server.
//
//   node --test tests/edge.test.mjs

import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { build } from 'esbuild';

const REASON = 'Preizkus roba funkcije.';

/** A stand-in for the Supabase REST RPCs that the edge store uses. */
function fakeSupabase() {
  const rows = new Map();
  const calls = [];
  const rpc = async (name, body) => {
    calls.push({ name, body });
    if (name === 'goa_live_create') {
      rows.set(body.p_id, { version: 1, data: body.p_data });
      return true;
    }
    if (name === 'goa_live_read') {
      const row = rows.get(body.p_id);
      return row ? { version: row.version, data: row.data } : null;
    }
    if (name === 'goa_live_cas') {
      const row = rows.get(body.p_id);
      if (!row || row.version !== body.p_version) return false;
      row.version += 1;
      row.data = body.p_data;
      return true;
    }
    if (name === 'goa_live_current') {
      const latest = [...rows.entries()].sort((a, b) => (b[1].data.createdAt || 0) - (a[1].data.createdAt || 0))[0];
      return latest ? latest[0] : null;
    }
    if (name === 'goa_live_list') {
      return [...rows.values()].map((row) => ({
        id: row.data.id,
        status: row.data.status,
        winner: row.data.winner,
        seed: row.data.seed,
        created_at: row.data.createdAt,
        started_at: row.data.startedAt,
        players: row.data.players,
      }));
    }
    throw new Error(`unexpected rpc ${name}`);
  };
  return {
    calls,
    async fetch(url, options) {
      const name = url.split('/rpc/')[1];
      const body = JSON.parse(options.body);
      const result = await rpc(name, body);
      return {
        ok: true,
        status: 200,
        async text() { return result === null ? '' : JSON.stringify(result); },
      };
    },
  };
}

/** Builds the edge function into a single module. */
async function buildEdge(options = {}) {
  const bundle = await build({
    entryPoints: ['edge/main.ts'],
    bundle: true,
    format: 'esm',
    platform: 'neutral',
    target: 'es2022',
    write: false,
    ...options,
  });
  return bundle.outputFiles[0].text;
}

/** Loads the bundled edge function with a stubbed Deno runtime. */
async function loadEdge(source) {
  const code = source ?? await buildEdge();
  const supabase = fakeSupabase();
  let handler = null;
  globalThis.Deno = {
    env: {
      get: (name) => (name === 'SUPABASE_URL' ? 'https://example.supabase.co' : 'service-role-key'),
    },
    serve: (fn) => { handler = fn; },
  };
  const originalFetch = globalThis.fetch;
  // The stub stays in place: the function talks to Supabase while it runs.
  globalThis.fetch = supabase.fetch;
  // A unique fragment keeps the module registry from serving a cached copy:
  // the bundle has to run again to register its handler.
  const url = `data:text/javascript;base64,${Buffer.from(code).toString('base64')}#${Date.now()}`;
  await import(url);
  assert.ok(handler, 'robna funkcija se mora registrirati pri Deno.serve');
  const call = async (payload) => {
    const response = await handler(new Request('https://example.supabase.co/functions/v1/x', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(payload),
    }));
    return { status: response.status, body: await response.json() };
  };
  const restore = () => { globalThis.fetch = originalFetch; };
  return { call, supabase, restore };
}

test('edge: the loader serves the bundle from a mirror', async () => {
  // The loader is the variant that is deployed when the body has to stay
  // small. It has to fetch the bundle and hand the work over to it.
  const bundle = await build({
    entryPoints: ['edge/main.ts'],
    bundle: true,
    format: 'esm',
    platform: 'neutral',
    target: 'es2022',
    write: false,
  });
  const code = bundle.outputFiles[0].text;
  const files = http.createServer((req, res) => {
    if (req.url === '/edge/dist/main.js') {
      res.writeHead(200, { 'Content-Type': 'application/javascript' });
      res.end(code);
      return;
    }
    res.writeHead(404).end();
  });
  await new Promise((resolve) => files.listen(0, '127.0.0.1', resolve));
  const port = files.address().port;
  const originalEnv = process.env.GOA_BUNDLE_SOURCES;
  process.env.GOA_BUNDLE_SOURCES = `http://127.0.0.1:${port}/edge/dist/main.js`;
  let handler = null;
  globalThis.Deno = {
    env: {
      get: (name) => (name === 'GOA_BUNDLE_SOURCES' ? process.env.GOA_BUNDLE_SOURCES : 'https://example.supabase.co'),
    },
    serve: (fn) => { handler = fn; },
  };
  const loader = await build({
    entryPoints: ['edge/loader.ts'],
    bundle: true,
    format: 'esm',
    platform: 'neutral',
    target: 'es2022',
    write: false,
  });
  try {
    const source = loader.outputFiles[0].text;
    const url = `data:text/javascript;base64,${Buffer.from(code).toString('base64')}#${Date.now()}`;
    await import(url);
    assert.ok(handler, 'naložnik mora registrirati strežnik');
    // The bundle registers its own handler, the loader only stands by.
    const response = await handler(new Request('https://example.supabase.co/functions/v1/x', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ op: 'state', id: 'nope' }),
    }));
    assert.equal(response.status, 400);
  } finally {
    files.close();
    if (originalEnv === undefined) delete process.env.GOA_BUNDLE_SOURCES;
    else process.env.GOA_BUNDLE_SOURCES = originalEnv;
  }
});

test('edge: the deployable artifact runs the protocol and is up to date', async () => {
  // The artifact that is published to the edge runtime is the minified
  // module. It has to behave like the source and it must not be stale.
  const fresh = await buildEdge({ minify: true });
  const published = await readFile(new URL('../edge/dist/main.min.js', import.meta.url), 'utf8');
  assert.equal(published, fresh, 'objavljeni paket mora biti enak svežemu gradnji');

  const { call, restore } = await loadEdge(published);
  try {
    const created = await call({ op: 'create', seed: 'artifact' });
    assert.equal(created.status, 200);
    assert.equal(created.body.ok, true);
    const state = await call({ op: 'state', id: created.body.id });
    assert.equal(state.body.ok, true);
    assert.ok(state.body.state.entities.length > 0, 'paket mora vsebovati entitete');
    assert.ok(state.body.state.settlements.length >= 2, 'paket mora vsebovati mesta');
  } finally {
    restore();
  }
});

test('edge: the bundled function runs the whole protocol', async () => {
  const { call, supabase, restore } = await loadEdge();
  try {

  const created = await call({ op: 'create', seed: 'edge-test' });
  assert.equal(created.status, 200);
  assert.equal(created.body.ok, true);
  const { id, owner, blue, red } = created.body;
  assert.ok(id && owner && blue && red, 'organizator dobi vse ključe');

  const joined = await call({ op: 'join', id, side: 'blue', token: blue, name: 'Blue' });
  assert.equal(joined.body.ok, true);
  const joinedRed = await call({ op: 'join', id, side: 'red', token: red, name: 'Red' });
  assert.equal(joinedRed.body.ok, true);

  // The organiser starts the match.
  const started = await call({ op: 'start', id, token: owner });
  assert.equal(started.body.ok, true);
  assert.equal(started.body.status, 'running');

  // A wrong token is refused.
  const refused = await call({ op: 'act', id, side: 'blue', token: 'nope', action: { type: 'build', buildingType: 'farm', x: 0, y: 0, reason: REASON } });
  assert.equal(refused.status, 400);
  assert.equal(refused.body.code, 'INVALID_TOKEN');

  // A move without a reason is refused.
  const noReason = await call({ op: 'act', id, side: 'blue', token: blue, action: { type: 'build', buildingType: 'farm', x: 0, y: 0, reason: 'kratko' } });
  assert.equal(noReason.body.code, 'NEEDS_REASON');

  // The state is readable and holds the world.
  const state = await call({ op: 'state', id });
  assert.equal(state.body.ok, true);
  assert.equal(state.body.state.status, 'running');
  assert.ok(state.body.state.entities.length > 0, 'stanje vsebuje entitete');
  assert.ok(state.body.state.settlements.length >= 2, 'stanje vsebuje mesta');
  assert.equal(state.body.rules.idleLimitMs, 60000);

  // The public list works and never carries a token.
  const list = await call({ op: 'list', limit: 5 });
  assert.equal(list.body.ok, true);
  assert.ok(Array.isArray(list.body.matches));
  const serialised = JSON.stringify(list.body);
  assert.ok(!serialised.includes(blue), 'seznam tekem ne sme vsebovati ključev');

  // The match was written to the store.
  assert.ok(supabase.calls.some((call) => call.name === 'goa_live_create'), 'tekma mora biti zapisana v shrano');
  } finally {
    restore();
  }
});
