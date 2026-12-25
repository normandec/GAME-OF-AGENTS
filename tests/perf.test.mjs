// Performance measurement for the authoritative simulation and the 3D client.
//
//   node tests/perf.test.mjs
//
// Reports simulation ticks per second for a full match, network snapshot
// size/latency of the live API and the rendered frame rate in headless
// Chromium (software rasteriser, so the number is a floor, not a target).

import test from 'node:test';
import assert from 'node:assert/strict';
import { Match } from '../shared/sim.js';
import { serializeMatch } from '../shared/serialize.js';
import { MatchService, MemoryStore } from '../shared/match-service.js';

const BASE = process.env.BASE_URL || 'http://127.0.0.1:8099';

function newMatch() {
  const match = new Match({ id: 'perf', seed: 'hellas-perf' });
  match.join('blue', 'Blue');
  match.join('red', 'Red');
  match.start(Date.now());
  return match;
}

test('performance: the simulation keeps up with the tick rate', () => {
  const match = newMatch();
  const dt = 0.2;
  const steps = 1500; // 300 simulated seconds
  const started = process.hrtime.bigint();
  for (let i = 0; i < steps; i++) match.step(dt);
  const elapsed = Number(process.hrtime.bigint() - started) / 1e6;
  const simSeconds = steps * dt;
  const ticksPerSecond = steps / (elapsed / 1000);
  const realTimeFactor = simSeconds / (elapsed / 1000);
  const entities = match.entities.size;

  console.log(`  · entitete: ${entities}`);
  console.log(`  · koraki: ${steps} v ${elapsed.toFixed(0)} ms`);
  console.log(`  · korakov na sekundo: ${ticksPerSecond.toFixed(0)} (zahteva 5/s)`);
  console.log(`  · faktor realnega časa: ${realTimeFactor.toFixed(1)}x`);
  console.log(`  · poraba spomina: ${(process.memoryUsage().heapUsed / 1048576).toFixed(1)} MB`);

  assert.ok(ticksPerSecond >= 5, `simulacija mora vzdrževati vsaj 5 korakov na sekundo (dobljenih ${ticksPerSecond.toFixed(0)})`);
  assert.ok(realTimeFactor >= 1, 'simulacija mora teči vsaj v realnem času');
});

test('performance: the snapshot stays small enough for the network', async () => {
  const match = newMatch();
  for (let i = 0; i < 600; i++) match.step(0.2);
  const payload = JSON.stringify(match.observe(null));
  const bytes = Buffer.byteLength(payload);
  console.log(`  · velikost posnetka: ${(bytes / 1024).toFixed(1)} KB (${match.entities.size} entitet)`);
  assert.ok(bytes < 900 * 1024, 'posnetek mora ostati pod 900 KB');
});

test('performance: the live API answers within the network budget', async () => {
  const service = new MatchService(new MemoryStore());
  const { id } = await service.handle('create', {});
  await service.handle('join', { id, side: 'blue', token: 'x' }).catch(() => {});
  const started = process.hrtime.bigint();
  for (let i = 0; i < 30; i++) {
    const response = await fetch(`${BASE}/api`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ op: 'state', id }),
    });
    await response.json();
  }
  const elapsed = Number(process.hrtime.bigint() - started) / 1e6;
  const perCall = elapsed / 30;
  console.log(`  · odgovor API: ${perCall.toFixed(1)} ms (30 klicev v ${elapsed.toFixed(0)} ms)`);
  assert.ok(perCall < 250, `API se mora odzivati v manj kot 250 ms (dobljeno ${perCall.toFixed(0)} ms)`);
});

test('performance: the browser renders the world', async (t) => {
  let chromium;
  let puppeteer;
  try {
    chromium = (await import('@sparticuz/chromium')).default;
    puppeteer = (await import('puppeteer')).default;
  } catch {
    t.skip('brskalnik ni na voljo');
    return;
  }
  const env = { ...process.env };
  env.LD_LIBRARY_PATH = process.env.LD_LIBRARY_PATH ? `/tmp/al2023/lib:${process.env.LD_LIBRARY_PATH}` : '/tmp/al2023/lib';
  const browser = await puppeteer.launch({
    executablePath: await chromium.executablePath(),
    args: [...(await chromium.args), '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
    env,
    headless: 'shell',
    defaultViewport: { width: 1280, height: 720 },
  });
  try {
    const page = await browser.newPage();
    await page.goto(`${BASE}/`, { waitUntil: 'domcontentloaded', timeout: 60000 });
    // The first seconds are dominated by shader compilation and by the
    // world being built, not by drawing. The benchmark therefore waits for
    // the client to settle before it measures the steady state.
    await new Promise((r) => setTimeout(r, 12000));
    const measurement = await page.evaluate(() => new Promise((resolve) => {
      const buckets = [];
      let frames = 0;
      let last = performance.now();
      const start = last;
      const tick = () => {
        frames++;
        const now = performance.now();
        if (now - last >= 1000) {
          buckets.push((frames * 1000) / (now - last));
          frames = 0;
          last = now;
        }
        if (now - start < 6000) requestAnimationFrame(tick);
        else {
          buckets.sort((a, b) => a - b);
          resolve({
            median: buckets[Math.floor(buckets.length / 2)],
            worst: buckets[0],
            best: buckets[buckets.length - 1],
          });
        }
      };
      requestAnimationFrame(tick);
    }));
    const info = await page.evaluate(() => ({
      renderer: (() => {
        const gl = document.querySelector('#scene')?.getContext('webgl2');
        const ext = gl?.getExtension('WEBGL_debug_renderer_info');
        return ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : 'n/a';
      })(),
      entities: document.querySelector('#chipEntities')?.textContent,
      quality: window.__goaScene?.quality,
      triangles: window.__goaScene?.renderer.info.render.triangles,
      calls: window.__goaScene?.renderer.info.render.calls,
    }));
    const fps = measurement.median;
    console.log(`  · FPS (SwiftShader programska rasterizacija): ${fps.toFixed(1)} (najslabše ${measurement.worst.toFixed(1)}, najboljše ${measurement.best.toFixed(1)})`);
    console.log(`  · renderer: ${info.renderer}`);
    console.log(`  · kakovost: ${info.quality}, trikotnikov: ${info.triangles}, klicev: ${info.calls}`);
    console.log(`  · HUD entitete: ${info.entities}`);
    assert.ok(fps > 6, `scena mora izrisati vsaj 6 FPS tudi v programski rasterizaciji (dobljeno ${fps.toFixed(1)})`);
  } finally {
    await browser.close();
  }
});
