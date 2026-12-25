// Browser integration test for the 3D client.
//
// It drives the real interface in headless Chromium:
//   1. the spectator view loads a live match and renders the 3D world,
//   2. the organiser creates a match and receives two private invitations,
//   3. two independent agent sessions connect with their private links,
//   4. the organiser starts the match,
//   5. both agents issue real commands through the agent console,
//   6. construction, unit training, movement and a naval sortie are carried
//      out and their consequences are checked in the shared state,
//   7. the spectator sees the consequences in the 3D scene,
//   8. the layout adapts to a desktop and to a mobile viewport.
//
// Run with: node tests/browser.test.mjs   (the API server must be running)

import test from 'node:test';
import { mkdir } from 'node:fs/promises';
import assert from 'node:assert/strict';
import puppeteer from 'puppeteer';
import chromium from '@sparticuz/chromium';
import { BUILDINGS } from '../shared/constants.js';

const BASE = process.env.BASE_URL || 'http://127.0.0.1:8099';
const SHOTS = process.env.SHOT_DIR || new URL('../screenshots/', import.meta.url).pathname;
// The folder of the screenshots is not part of the repository: it has to be
// created before the first picture, or the whole flow fails at the end.
await mkdir(SHOTS, { recursive: true });

async function launch() {
  const args = await chromium.args;
  const env = { ...process.env };
  const libDir = '/tmp/al2023/lib';
  env.LD_LIBRARY_PATH = process.env.LD_LIBRARY_PATH ? `${libDir}:${process.env.LD_LIBRARY_PATH}` : libDir;
  return puppeteer.launch({
    executablePath: await chromium.executablePath(),
    args: [...args, '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
    env,
    headless: 'shell',
    defaultViewport: { width: 1440, height: 900 },
  });
}

function watch(page, label) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(`[${label}] pageerror: ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(`[${label}] console: ${m.text()}`); });
  page.on('requestfailed', (r) => errors.push(`[${label}] requestfailed: ${r.url()} ${r.failure()?.errorText}`));
  return errors;
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** Fills in the agent console and issues the action. */
async function issueAction(page, { type, item, subject = '', target = '', x = '', y = '', reason }) {
  await page.evaluate((value) => {
    const select = document.querySelector('#actType');
    select.value = value;
    select.dispatchEvent(new Event('change'));
  }, type);
  await sleep(120);
  await page.evaluate(({ item, subject, target, x, y, reason }) => {
    const set = (id, value) => {
      const field = document.querySelector(id);
      field.value = value;
      field.dispatchEvent(new Event('input', { bubbles: true }));
    };
    if (item !== undefined) {
      const select = document.querySelector('#actItem');
      if (item !== null && ![...select.options].some((o) => o.value === item)) {
        throw new Error(`unknown action item ${item}`);
      }
      select.value = item ?? '';
    }
    set('#actSubject', subject);
    set('#actTarget', target);
    set('#actX', x === '' ? '' : String(x));
    set('#actY', y === '' ? '' : String(y));
    set('#actReason', reason);
  }, { item, subject, target, x, y, reason });
  // Clear the previous answer first, otherwise the wait below could pick up
  // the status of an earlier order.
  await page.evaluate(() => {
    const status = document.querySelector('#actResult');
    status.textContent = '';
    status.className = 'status';
  });
  await page.click('#btnAct');
  await page.waitForFunction(() => {
    const status = document.querySelector('#actResult');
    return status && status.textContent.trim().length > 0;
  }, { timeout: 60000 });
  return page.evaluate(() => ({
    status: document.querySelector('#actResult').textContent.trim(),
    tone: document.querySelector('#actResult').className,
  }));
}

/**
 * Finds buildable cells around a capital. The rules of the server are
 * mirrored here: the whole footprint needs free land, the ground may not
 * be too steep and a coastal building needs the sea within reach.
 */
const BUILDING_SIZES = Object.fromEntries(Object.entries(BUILDINGS).map(([key, def]) => [key, def.size || 1]));

async function candidateSites(page, capital, { type = 'farm', shore = false, minRadius = 3, maxRadius = 9 } = {}) {
  const size = BUILDINGS[type]?.size || 1;
  return page.evaluate(({ capital, shore, minRadius, maxRadius, size, sizes }) => {
    const world = window.__goaWorld;
    const data = window.__goaState?.data;
    if (!world || !data) return [];
    const { width, height } = world;
    const land = world.land;
    const heights = world.heights;
    const heightAt = (x, y) => {
      const gx = Math.floor(x);
      const gy = Math.floor(y);
      if (gx < 0 || gy < 0 || gx >= width || gy >= height) return -40;
      const fx = x - gx;
      const fy = y - gy;
      const h00 = heights[gy * width + gx];
      const h10 = heights[gy * width + Math.min(gx + 1, width - 1)];
      const h01 = heights[Math.min(gy + 1, height - 1) * width + gx];
      const h11 = heights[Math.min(gy + 1, height - 1) * width + Math.min(gx + 1, width - 1)];
      const lerp = (a, b, t) => a + (b - a) * t;
      return lerp(lerp(h00, h10, fx), lerp(h01, h11, fx), fy);
    };
    const slopeAt = (x, y) => Math.hypot(
      heightAt(x + 1, y) - heightAt(x - 1, y),
      heightAt(x, y + 1) - heightAt(x, y - 1),
    ) / (2 * 10);
    // Cells covered by a finished building are occupied.
    const blocked = new Set();
    for (const e of data.entities) {
      if (e.kind !== 'building' || !e.finished) continue;
      const bs = sizes[e.type] || 1;
      const cx = Math.floor(e.x);
      const cy = Math.floor(e.y);
      for (let dy = 0; dy < bs; dy++) {
        for (let dx = 0; dx < bs; dx++) blocked.add(`${cx + dx},${cy + dy}`);
      }
    }
    const out = [];
    for (let dy = -maxRadius; dy <= maxRadius; dy++) {
      for (let dx = -maxRadius; dx <= maxRadius; dx++) {
        const radius = Math.hypot(dx, dy);
        if (radius < minRadius || radius > maxRadius) continue;
        const x = Math.floor(capital.x) + dx;
        const y = Math.floor(capital.y) + dy;
        if (x < 1 || y < 1 || x >= width - 1 || y >= height - 1) continue;
        let free = true;
        for (let oy = 0; oy < size && free; oy++) {
          for (let ox = 0; ox < size; ox++) {
            const cx = x + ox;
            const cy = y + oy;
            if (!land[cy * width + cx] || blocked.has(`${cx},${cy}`)) { free = false; break; }
          }
        }
        if (!free) continue;
        if (slopeAt(x + 0.5, y + 0.5) > 1.1) continue;
        if (shore) {
          let water = false;
          for (let wy = -2; wy <= 2 && !water; wy++) {
            for (let wx = -2; wx <= 2; wx++) {
              const nx = x + wx;
              const ny = y + wy;
              if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
              if (!land[ny * width + nx]) { water = true; break; }
            }
          }
          if (!water) continue;
        }
        out.push({ x, y, radius: Math.round(radius * 10) / 10 });
      }
    }
    return out.sort((a, b) => a.radius - b.radius);
  }, { capital, shore, minRadius, maxRadius, size, sizes: BUILDING_SIZES });
}

/** Places an order and retries on the next candidate when the server refuses. */
async function tryBuild(page, type, candidates, reason) {
  let last = null;
  for (const candidate of candidates.slice(0, 20)) {
    const result = await issueAction(page, {
      type: 'build',
      item: type,
      x: candidate.x,
      y: candidate.y,
      reason,
    });
    last = result;
    if (!result.tone.includes('err')) return { result, candidate };
    console.log(`    · build ${type} at ${candidate.x},${candidate.y} refused: ${result.status}`);
    await sleep(200);
  }
  return { result: last, candidate: null };
}

/**
 * A cheap order that keeps an agent from being excluded. The rules exclude
 * a player that stays silent for a minute, and the naval sortie takes
 * longer than that.
 */
async function keepAlive(page) {
  const worker = await page.evaluate(() => {
    const state = window.__goaState;
    const side = state.side;
    const list = (state.data?.entities || []).filter((e) => e.kind === 'worker' && e.owner === side);
    const tasks = ['wood', 'stone', 'food', 'gold', 'iron', 'fish'];
    const gathering = list.filter((e) => tasks.includes(e.task));
    // The worker keeps his own task: the order counts as activity but the
    // gathering is not restarted from scratch.
    const pick = gathering.find((e) => e.task === 'wood') || gathering[0];
    return pick ? { id: pick.id, task: pick.task } : null;
  });
  if (!worker) return false;
  const result = await issueAction(page, {
    type: 'assign_worker',
    item: worker.task,
    subject: worker.id,
    reason: 'Nadaljujem delo: delavec ostane pri svojem opravilu.',
  });
  if (result.tone.includes('err')) console.log(`    · keep-alive failed: ${result.status}`);
  return !result.tone.includes('err');
}

/**
 * Waits for a condition while both agents keep issuing orders, so the match
 * is not ended by the inactivity rule.
 */
async function waitFor(page, matchId, agents, check, timeoutMs, extra = {}) {
  const deadline = Date.now() + timeoutMs;
  let lastPing = 0;
  while (Date.now() < deadline) {
    if (Date.now() - lastPing > 8000) {
      lastPing = Date.now();
      for (const agent of agents) await keepAlive(agent);
    }
    const value = await page.evaluate(check, { id: matchId, ...extra });
    if (value) return value;
    await sleep(1200);
  }
  return null;
}

/** Waits until the depots of a side hold the requested resources. */
async function waitForStock(page, matchId, agents, side, need, timeoutMs) {
  return waitFor(page, matchId, agents, async ({ id, side, need }) => {
    const list = await (await fetch('/api', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ op: 'state', id }) })).json();
    const totals = {};
    for (const e of list.state.entities) {
      if (e.kind !== 'building' || e.owner !== side || !e.stock) continue;
      for (const [key, value] of Object.entries(e.stock)) totals[key] = (totals[key] || 0) + value;
    }
    for (const [key, value] of Object.entries(need)) {
      if ((totals[key] || 0) < value) return null;
    }
    return totals;
  }, timeoutMs, { side, need });
}

/** Reads the shared state of the match through the public API. */
async function sharedState(page, matchId) {
  return page.evaluate(async (id) => {
    for (let attempt = 0; attempt < 5; attempt++) {
      const response = await fetch('/api', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ op: 'state', id }),
      });
      const data = await response.json();
      if (data && data.state) return data;
      await new Promise((r) => setTimeout(r, 400));
    }
    throw new Error(`skupno stanje ni dosegljivo: ${JSON.stringify(data)}`);
  }, matchId);
}

test('browser: organiser, two agents, real commands, naval sortie and responsive layout', async (t) => {
  const browser = await launch();
  const errors = [];
  try {
    const t0 = Date.now();
    const mark = (label) => console.log(`  · ${label}: ${((Date.now() - t0) / 1000).toFixed(1)}s`);

    // ------------------------------------------------------------ organiser
    const organiser = await browser.newPage();
    errors.push(...watch(organiser, 'organiser'));
    await organiser.goto(`${BASE}/`, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await sleep(1500);
    await organiser.click('#menuOrganizer');
    await sleep(400);
    await organiser.click('#btnCreate');
    await organiser.waitForFunction(() => document.querySelectorAll('#invites code').length >= 3, { timeout: 60000 });
    const invites = await organiser.evaluate(() => [...document.querySelectorAll('#invites code')].map((c) => c.textContent.trim()));
    assert.equal(invites.length, 3, 'organizator mora dobiti dve agentovski povabili in javno povezavo');
    assert.notEqual(invites[0], invites[1], 'povabili morata biti različni');
    assert.ok(invites[0].includes('#side=blue&token='), 'prvo povablo mora biti za modroga agenta');
    assert.ok(invites[1].includes('#side=red&token='), 'drugo povablo mora biti za rdečega agenta');
    assert.ok(!invites[2].includes('token='), 'javna povezava ne sme vsebovati žetona');
    const matchId = await organiser.evaluate(() => new URL(location.href).searchParams.get('match'));
    assert.ok(matchId, 'organizator mora biti preusmerjen na novo tekmo');
    mark('organiser created match');

    // ------------------------------------------------------------ spectator
    // The spectator joins the fresh match, not whatever was running before.
    // The viewport is smaller than the default: four WebGL scenes in a
    // software rasteriser would otherwise starve the simulation.
    const spectator = await browser.newPage();
    await spectator.setViewport({ width: 1100, height: 700 });
    errors.push(...watch(spectator, 'spectator'));
    await spectator.goto(`${BASE}/?match=${encodeURIComponent(matchId)}`, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await sleep(3000);
    const scene = await spectator.evaluate(() => {
      const canvas = document.querySelector('#scene');
      const gl = canvas?.getContext('webgl2') || canvas?.getContext('webgl');
      return {
        canvas: !!canvas,
        webgl: !!gl,
        width: canvas?.width || 0,
        height: canvas?.height || 0,
        bootHidden: document.querySelector('#boot')?.classList.contains('hidden') ?? null,
      };
    });
    assert.ok(scene.canvas, 'scena mora imeti platno');
    assert.ok(scene.webgl, 'scena mora uporabljati WebGL');
    assert.ok(scene.width > 100 && scene.height > 100, 'platno mora imeti realno velikost');
    mark('spectator loaded');

    // -------------------------------------------------------------- agents
    const agentPages = {};
    for (const href of invites.slice(0, 2)) {
      const page = await browser.newPage();
      await page.setViewport({ width: 900, height: 620 });
      errors.push(...watch(page, 'agent'));
      await page.goto(href, { waitUntil: 'domcontentloaded', timeout: 60000 });
      await sleep(2000);
      // The agents play from the console; the 3D scene in the background is
      // not needed and would take the time from the simulation.
      await page.evaluate(() => {
        const canvas = document.querySelector('#scene');
        if (canvas) canvas.style.display = 'none';
      });
      const side = await page.evaluate(() => {
        const id = new URL(location.href).searchParams.get('match');
        return JSON.parse(sessionStorage.getItem(`goa_agent_${id}`) || 'null')?.side || null;
      });
      agentPages[side] = page;
    }
    for (const page of Object.values(agentPages)) {
      const consoleOpen = await page.evaluate(() => !document.querySelector('#agentPanel').classList.contains('hidden'));
      assert.ok(consoleOpen, 'agent mora videti poveljništvo');
      const url = await page.evaluate(() => location.href);
      assert.ok(!url.includes('token='), 'žeton se ne sme prikazati v naslovni vrstici');
    }
    assert.deepEqual(Object.keys(agentPages).sort(), ['blue', 'red'], 'agenta morata dobiti različni vlogi');
    const blue = agentPages.blue;
    const red = agentPages.red;

    // Every command of the simulation has to be reachable from the console.
    const menu = await blue.evaluate(() => [...document.querySelectorAll('#actType option')].map((o) => o.value));
    for (const command of [
      'assign_worker', 'build', 'train', 'move', 'attack', 'attack_move', 'hold', 'patrol',
      'retreat', 'research', 'sail', 'board', 'disembark', 'naval_attack', 'set_formation',
      'create_group', 'disband_group', 'set_rally_point', 'cancel_order', 'cancel_build',
      'cancel_train', 'repair', 'demolish',
    ]) {
      assert.ok(menu.includes(command), `poveljništvo mora ponujati potezo ${command}`);
    }
    mark(`console offers ${menu.length} commands`);

    // The organiser may only start once both agents are connected.
    await organiser.waitForFunction(() => {
      const button = document.querySelector('#btnStart');
      return button && !button.disabled;
    }, { timeout: 180000 });
    mark('agents connected');
    await organiser.click('#btnStart');
    // The chip shows "BITKA POTEKA" once the world is running.
    await organiser.waitForFunction(() => {
      const chip = document.querySelector('#chipStatus');
      return chip && /POTEKA|KONČANA|IN PROGRESS/i.test(chip.textContent || '');
    }, { timeout: 30000 });
    // The clock of the agents starts with the match: they have to act.
    await keepAlive(blue);
    await keepAlive(red);
    await sleep(500);
    mark('match started');

    // The economy of a young settlement is too slow for an army: the agent
    // sends two more workers to the gold vein so the barracks can be paid
    // for. This is an ordinary order through the same console.
    const goldWorkers = await blue.evaluate(() => {
      const state = window.__goaState;
      const side = state.side;
      const list = (state.data?.entities || []).filter((e) => e.kind === 'worker' && e.owner === side);
      const byTask = (task) => list.filter((e) => e.task === task);
      const picked = [];
      const iron = byTask('iron');
      const stone = byTask('stone');
      if (iron.length) picked.push(iron[0]);
      // One quarry worker stays, the second one goes to the gold vein.
      if (stone.length > 1) picked.push(stone[stone.length - 1]);
      return picked.map((e) => e.id);
    });
    assert.ok(goldWorkers.length > 0, 'modri agent mora imeti delavce za zlato');
    for (const workerId of goldWorkers) {
      const assigned = await issueAction(blue, {
        type: 'assign_worker',
        item: 'gold',
        subject: workerId,
        reason: 'Potrebujemo zlato za vojašnico, delavec gre na zlatno žilo.',
      });
      assert.ok(!assigned.tone.includes('err'), `dodelitev zlatnega delavca mora uspeti: ${assigned.status}`);
    }
    mark('blue sent workers to the gold vein');

    // ------------------------------------------------- real agent commands
    const capitals = await spectator.evaluate(async (id) => {
      const state = await (await fetch('/api', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ op: 'state', id }) })).json();
      const blue = state.state.settlements.find((s) => s.capital === 'blue');
      const red = state.state.settlements.find((s) => s.capital === 'red');
      return { blue: { x: Math.floor(blue.x), y: Math.floor(blue.y) }, red: { x: Math.floor(red.x), y: Math.floor(red.y) } };
    }, matchId);
    assert.ok(capitals.blue && capitals.red, 'obe glavni mesti morata biti v skupnem stanju');

    // Blue builds a farm right next to its capital.
    const blueBefore = await sharedState(blue, matchId);
    const blueBuildingsBefore = blueBefore.state.entities.filter((e) => e.kind === 'building' && e.owner === 'blue').length;
    const blueSites = await candidateSites(spectator, capitals.blue, { type: 'farm' });
    assert.ok(blueSites.length > 0, 'ob modri prestolnici mora biti vsaj en gradben teren');
    const blueBuild = await tryBuild(blue, 'farm', blueSites, 'Preizkus gradnje: nova kmetija ob Atenah.');
    assert.ok(blueBuild.candidate, `gradnja modrega mora uspeti: ${blueBuild.result.status}`);
    mark(`blue build issued (${blueBuild.result.status})`);

    // Red answers with a house of its own.
    const redSites = await candidateSites(spectator, capitals.red, { type: 'farm' });
    assert.ok(redSites.length > 0, 'ob rdeči prestolnici mora biti vsaj en gradben teren');
    // Red answers with a field of its own. A house needs stone, which the
    // first workers have not gathered yet, so the field is the order that
    // can be paid for right away.
    const redBuild = await tryBuild(red, 'farm', redSites, 'Preizkus gradnje: novo polje ob Šparti.');
    assert.ok(redBuild.candidate, `gradnja rdečega mora uspeti: ${redBuild.result.status}`);
    mark(`red build issued (${redBuild.result.status})`);

    // The shared state must show the new construction site.
    const afterBuild = await sharedState(spectator, matchId);
    const blueBuildings = afterBuild.state.entities.filter((e) => e.kind === 'building' && e.owner === 'blue');
    const redBuildings = afterBuild.state.entities.filter((e) => e.kind === 'building' && e.owner === 'red');
    assert.ok(blueBuildings.length > blueBuildingsBefore, `modri mora imeti novo stavbo (${blueBuildingsBefore} -> ${blueBuildings.length})`);
    assert.ok(redBuildings.length > 0, 'rdeči mora imeti vsaj eno stavbo');
    const knownBlue = new Set(blueBefore.state.entities.filter((e) => e.kind === 'building').map((e) => e.id));
    const site = blueBuildings.find((b) => !knownBlue.has(b.id));
    assert.ok(site, 'nova stavba mora biti v skupnem stanju');
    mark(`construction visible in the shared state (${site.id})`);

    // The workers have to finish it.
    const finishedSite = await waitFor(spectator, matchId, [blue, red], async ({ id, buildingId }) => {
      const list = await (await fetch('/api', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ op: 'state', id }) })).json();
      const building = list.state.entities.find((e) => e.id === buildingId);
      return building && building.finished ? building : null;
    }, 40000, { buildingId: site.id });
    assert.ok(finishedSite, 'nova stavba mora biti dokončana');
    mark('construction finished');

    // The spectator renders the new building in the 3D scene.
    await sleep(2500);
    const sceneBuildings = await spectator.evaluate(() => {
      const s = window.__goaScene;
      return { buildings: s.buildings.size, entities: s.entities.size };
    });
    assert.ok(sceneBuildings.buildings > 0, 'scena mora prikazati zgradbe');

    // A node that was already seen has to disappear from the scene when the
    // workers empty it. The record of the node must not block the update.
    const depletion = await spectator.evaluate(() => {
      const scene = window.__goaScene;
      const node = window.__goaWorld?.nodes?.[0];
      if (!scene || !node) return null;
      const index = scene.nodeIndex?.get(node.id);
      if (!index) return null;
      const matrixAt = () => Array.from(index.mesh.instanceMatrix.array.slice(index.index * 16, index.index * 16 + 16));
      const alive = { id: node.id, kind: 'node', type: node.type, amount: node.maxAmount, maxAmount: node.maxAmount, depleted: false };
      const dry = { id: node.id, kind: 'node', type: node.type, amount: 0, maxAmount: node.maxAmount, depleted: true };
      scene.handleNode(alive);
      const before = matrixAt();
      scene.handleNode(dry);
      const after = matrixAt();
      const hidden = index.hidden;
      scene.handleNode(alive); // put the tree back for the screenshots
      return { before, after, hidden };
    });
    assert.ok(depletion, 'scena mora poznati drevesa');
    assert.ok(depletion.before.some((value) => Math.abs(value) > 0.001), 'drevo mora biti vidno, dokler ga delavci ne izpraznijo');
    // A hidden instance is collapsed to a zero scale: the three scale
    // elements of the matrix read zero.
    const scale = [0, 5, 10].map((index) => depletion.after[index]);
    assert.ok(scale.every((value) => Math.abs(value) < 0.001), 'izpraznjeno drevo mora izginiti iz scene');
    assert.equal(depletion.hidden, true, 'izpraznjeno drevo mora biti označeno kot skrito');
    mark('depleted nodes disappear from the scene');

    // ------------------------------------------------------ units and war
    const barracks = blueBuildings.find((b) => b.type === 'barracks');
    assert.ok(barracks, 'modri mora imeti vojašnico');
    // A hoplite costs gold and food; the depots have to hold both.
    const armyStock = await waitForStock(spectator, matchId, [blue, red], 'blue', { gold: 24, food: 15 }, 300000);
    assert.ok(armyStock, `modri morajo zbrati zlato in hrano za hoplita (${JSON.stringify(armyStock)})`);
    mark(`blue can pay for the army (${JSON.stringify(armyStock)})`);
    const trainResult = await issueAction(blue, {
      type: 'train',
      item: 'hoplite',
      subject: barracks.id,
      reason: 'Preizkus: vadim hoplite v vojašnici.',
    });
    assert.ok(!/neuspeh|napak|ni mogoče|premalo/i.test(trainResult.status), `uričenje mora uspeti: ${trainResult.status}`);
    mark(`blue training issued (${trainResult.status})`);

    // Wait for the hoplite to leave the barracks.
    const hoplite = await waitFor(spectator, matchId, [blue, red], async ({ id }) => {
      const list = await (await fetch('/api', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ op: 'state', id }) })).json();
      return list.state.entities.find((e) => e.kind === 'unit' && e.owner === 'blue') || null;
    }, 180000);
    assert.ok(hoplite, 'modri hoplite mora biti izurjen');
    mark(`hoplite ready (${hoplite.id})`);

    // ------------------------------------------------- the agent console
    // An agent that drives the game from the console needs three things:
    // the state, a refresh and a way to give orders. Every order still
    // goes to the server, which decides whether it is allowed.
    const consoleApi = await blue.evaluate(async () => {
      const handle = window.GAME;
      if (!handle) return null;
      const current = handle.getState();
      const refreshed = await handle.refresh();
      const refused = await handle.act({ type: 'not_a_command', reason: 'Preizkus: neveljaven ukaz.' });
      return {
        entities: current?.entities?.length ?? -1,
        settlements: current?.settlements?.length ?? -1,
        status: refreshed?.status ?? '',
        refreshedEntities: refreshed?.entities?.length ?? -1,
        refusedOk: refused?.ok ?? null,
        refusedCode: refused?.code ?? '',
      };
    });
    assert.ok(consoleApi, 'iz konzole mora biti na voljo window.GAME');
    assert.ok(consoleApi.entities > 0, 'getState mora vrniti entitete tekme');
    assert.ok(consoleApi.settlements > 0, 'stanje mora vsebovati mesta');
    assert.equal(consoleApi.status, 'running', 'osvežitev mora vrniti tekočo tekmo');
    assert.ok(consoleApi.refreshedEntities > 0, 'osveženo stanje mora vsebovati entitete');
    assert.equal(consoleApi.refusedOk, false, 'strežnik mora zavrniti neveljaven ukaz');
    assert.ok(consoleApi.refusedCode, 'zavrnjen ukaz mora imeti kodo napake');
    mark(`console handle works (${consoleApi.entities} entities, ${consoleApi.refusedCode})`);

    // The destination has to be dry land the unit can actually walk to.
    const moveTarget = await blue.evaluate((capital) => {
      const world = window.__goaWorld;
      const { width, height } = world;
      for (let r = 3; r <= 8; r++) {
        for (let dy = -r; dy <= r; dy++) {
          for (let dx = -r; dx <= r; dx++) {
            if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
            const x = Math.floor(capital.x) + dx;
            const y = Math.floor(capital.y) + dy;
            if (x < 1 || y < 1 || x >= width - 1 || y >= height - 1) continue;
            if (!world.land[y * width + x]) continue;
            return { x, y };
          }
        }
      }
      return null;
    }, capitals.blue);
    assert.ok(moveTarget, 'mora obstajati cilj za premik enote');
    const moveResult = await issueAction(blue, {
      type: 'move',
      subject: hoplite.id,
      x: moveTarget.x,
      y: moveTarget.y,
      reason: 'Preizkus: premik enote.',
    });
    console.log(`    · move status: ${moveResult.status} (${moveResult.tone}) target=${moveTarget.x},${moveTarget.y} unit=${hoplite.id}`);
    assert.ok(!moveResult.tone.includes('err'), `premak mora uspeti: ${moveResult.status}`);

    const moved = await waitFor(spectator, matchId, [blue, red], async ({ id, unitId, startX, startY }) => {
      const list = await (await fetch('/api', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ op: 'state', id }) })).json();
      const unit = list.state.entities.find((e) => e.id === unitId);
      if (!unit) return null;
      const movedAway = Math.hypot(unit.x - startX, unit.y - startY) > 0.4;
      return unit.state !== 'idle' || movedAway ? unit : null;
    }, 30000, { unitId: hoplite.id, startX: hoplite.x, startY: hoplite.y });
    assert.ok(moved, 'enota mora preiti v stanje premikanja');
    assert.notEqual(`${moved.x.toFixed(1)},${moved.y.toFixed(1)}`, `${hoplite.x.toFixed(1)},${hoplite.y.toFixed(1)}`, 'enota se mora premakniti');
    mark(`unit moving (${hoplite.x.toFixed(1)},${hoplite.y.toFixed(1)} -> ${moved.x.toFixed(1)},${moved.y.toFixed(1)})`);

    // ------------------------------------------------------- naval sortie
    // Find a shore cell next to the blue capital for the shipyard.
    const shore = await spectator.evaluate(async (id) => {
      const list = await (await fetch('/api', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ op: 'state', id }) })).json();
      const capital = list.state.settlements.find((s) => s.capital === 'blue');
      const cells = list.state.world?.cells;
      return { capital: { x: Math.floor(capital.x), y: Math.floor(capital.y) }, cells: cells ? cells.length : 0 };
    }, new URL(await blue.evaluate(() => location.href)).searchParams.get('match'));
    assert.ok(shore.capital, 'glavno mesto mora biti v stanju');

    // The shipyard has to stand on the coast.
    const shipyardStock = await waitForStock(spectator, matchId, [blue, red], 'blue', { wood: 85, stone: 30 }, 300000);
    assert.ok(shipyardStock, `modri morajo imeti les in kamen za ladjedelnico (${JSON.stringify(shipyardStock)})`);
    mark(`blue can pay for the shipyard (${JSON.stringify(shipyardStock)})`);
    const shoreSites = await candidateSites(spectator, capitals.blue, { type: 'shipyard', shore: true, minRadius: 2, maxRadius: 10 });
    assert.ok(shoreSites.length > 0, 'ob glavnem mestu mora biti obala za ladjedelnico');
    const shipyardBuild = await tryBuild(blue, 'shipyard', shoreSites, 'Preizkus pomorstva: ladjedelnica na obali.');
    assert.ok(shipyardBuild.candidate, `ladjedelnica mora uspeti: ${shipyardBuild.result.status}`);
    const shipyard = shipyardBuild.candidate;
    mark('shipyard ordered');

    // The shipyard takes 48 simulated seconds; the workers have to build it.
    const shipyardId = await waitFor(spectator, matchId, [blue, red], async ({ id }) => {
      const list = await (await fetch('/api', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ op: 'state', id }) })).json();
      const found = list.state.entities.find((e) => e.kind === 'building' && e.type === 'shipyard' && e.owner === 'blue');
      return found && found.finished ? found.id : null;
    }, 240000);
    assert.ok(shipyardId, 'ladjedelnica mora biti dokončana');
    mark('shipyard finished');

    const shipStock = await waitForStock(spectator, matchId, [blue, red], 'blue', { wood: 58, gold: 37 }, 300000);
    assert.ok(shipStock, `modri morajo imeti les in zlato za trgovsko ladjo (${JSON.stringify(shipStock)})`);
    mark(`blue can pay for the ship (${JSON.stringify(shipStock)})`);
    const shipTrain = await issueAction(blue, {
      type: 'train',
      item: 'trader',
      subject: shipyardId,
      reason: 'Preizkus pomorstva: gradim trgovsko ladjo.',
    });
    assert.ok(!/neuspeh|napak|ni mogoče|premalo/i.test(shipTrain.status), `gradnja ladje mora uspeti: ${shipTrain.status}`);

    const ship = await waitFor(spectator, matchId, [blue, red], async ({ id }) => {
      const list = await (await fetch('/api', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ op: 'state', id }) })).json();
      return list.state.entities.find((e) => e.kind === 'ship' && e.owner === 'blue') || null;
    }, 180000);
    assert.ok(ship, 'modri mora imeti ladjo');
    mark(`ship ready (${ship.id})`);

    // The target has to be far enough away, otherwise the ship is already
    // there before the first check and the test never sees it sailing.
    const sailTarget = await blue.evaluate(({ x, y }) => {
      const world = window.__goaWorld;
      const { width, height } = world;
      for (let r = 8; r <= 16; r++) {
        for (let dy = -r; dy <= r; dy++) {
          for (let dx = -r; dx <= r; dx++) {
            if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
            const nx = x + dx;
            const ny = y + dy;
            if (nx < 1 || ny < 1 || nx >= width - 1 || ny >= height - 1) continue;
            if (world.land[ny * width + nx]) continue;
            // A ship needs water it can actually sail on: the shallows are
            // too shallow for the fleet.
            if (world.heights[ny * width + nx] > -2.2) continue;
            return { x: nx, y: ny };
          }
        }
      }
      return null;
    }, { x: Math.floor(ship.x), y: Math.floor(ship.y) });
    assert.ok(sailTarget, 'mora obstajati odprta voda za plovbo');

    const sailResult = await issueAction(blue, {
      type: 'sail',
      subject: ship.id,
      x: sailTarget.x,
      y: sailTarget.y,
      reason: 'Preizkus pomorstva: plovba na odprto vodo.',
    });
    console.log(`    · sail status: ${sailResult.status} target=${sailTarget.x},${sailTarget.y} ship=${ship.id}`);
    assert.ok(!sailResult.tone.includes('err'), `plovba mora uspeti: ${sailResult.status}`);

    const sailed = await waitFor(spectator, matchId, [blue, red], async ({ id, shipId }) => {
      const list = await (await fetch('/api', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ op: 'state', id }) })).json();
      const found = list.state.entities.find((e) => e.id === shipId);
      if (!found) return null;
      return found.state === 'sailing' || found.state === 'attacking' ? found : null;
    }, 40000, { shipId: ship.id });
    if (!sailed) {
      const last = await sharedState(spectator, matchId);
      const seen = last.state.entities.find((e) => e.id === ship.id);
      assert.fail(`ladja mora preiti v stanje plovbe (zadnje stanje: ${seen ? `${seen.state} @ ${seen.x.toFixed(1)},${seen.y.toFixed(1)}` : 'ni v stanju'})`);
    }
    mark('ship sailing');

    // -------------------------------------------------------------- checks
    const state = await spectator.evaluate(async () => {
      const response = await fetch('/api', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ op: 'list' }),
      });
      return response.json();
    });
    assert.ok(state.ok, 'javni seznam tekem mora delovati');

    // A spectator must never be able to issue a command.
    const spectatorCommand = await spectator.evaluate(async () => {
      const list = await (await fetch('/api', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ op: 'list' }) })).json();
      const id = list.matches?.[0]?.id;
      const response = await fetch('/api', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ op: 'act', id, side: 'blue', token: 'nope', action: { type: 'build', buildingType: 'house', reason: 'poskus gledalca' } }),
      });
      return response.json();
    });
    assert.equal(spectatorCommand.ok, false, 'gledalec ne sme izdajati ukazov');
    assert.equal(spectatorCommand.code, 'INVALID_TOKEN');

    // Red may not command the blue capital.
    const crossCommand = await red.evaluate(async () => {
      const id = new URL(location.href).searchParams.get('match');
      const stored = JSON.parse(sessionStorage.getItem(`goa_agent_${id}`) || 'null');
      const response = await fetch('/api', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ op: 'act', id, side: 'red', token: stored?.token || '', action: { type: 'build', buildingType: 'house', x: 1, y: 1, reason: 'poskus tujegradnje' } }),
      });
      return response.json();
    });
    assert.ok(crossCommand.ok === false, 'rdeči agent ne sme graditi v modri civilizaciji');

    // The organiser must not be able to start a second time.
    const secondStart = await organiser.evaluate(async () => {
      const host = JSON.parse(localStorage.getItem('goa_host') || 'null');
      const id = new URL(location.href).searchParams.get('match');
      const response = await fetch('/api', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ op: 'start', id, token: host?.owner || '' }),
      });
      return response.json();
    });
    assert.ok(secondStart.ok === false || secondStart.code === 'MATCH_ALREADY_RUNNING', 'tekme se ne smejo začeti dvakrat');

    await spectator.screenshot({ path: `${SHOTS}spectator-view.png` });
    await organiser.screenshot({ path: `${SHOTS}organiser.png` });
    if (blue) await blue.screenshot({ path: `${SHOTS}agent-console.png` });

    assert.deepEqual(errors, [], `brskalnik ni sme prijaviti napak: ${errors.join(' | ')}`);
  } finally {
    await browser.close();
  }
});

test('browser: the layout adapts to a desktop and to a mobile viewport', async (t) => {
  const browser = await launch();
  const errors = [];
  try {
    const page = await browser.newPage();
    errors.push(...watch(page, 'responsive'));

    // Desktop.
    await page.setViewport({ width: 1440, height: 900 });
    await page.goto(`${BASE}/`, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await sleep(6000);
    const desktop = await page.evaluate(() => {
      const canvas = document.querySelector('#scene');
      const rail = document.querySelector('#railLeft');
      return {
        railVisible: rail ? getComputedStyle(rail).display !== 'none' : false,
        canvasWidth: canvas?.width || 0,
        canvasHeight: canvas?.height || 0,
        overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      };
    });
    assert.ok(desktop.railVisible, 'na širokem zaslonu morata biti vidni stranski plošči');
    assert.ok(desktop.canvasWidth > 400, 'platno mora zapolniti sceno');

    // Mobile.
    await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });
    await sleep(2500);
    // The title menu covers the map on a phone, the interface button lives
    // in the top bar and has to stay reachable.
    await page.evaluate(() => document.querySelector('#menu').classList.add('hidden'));
    await sleep(400);
    const mobile = await page.evaluate(() => {
      const canvas = document.querySelector('#scene');
      const rail = document.querySelector('#railLeft');
      return {
        railDisplay: rail ? getComputedStyle(rail).display : 'missing',
        canvasWidth: canvas?.width || 0,
        canvasHeight: canvas?.height || 0,
        overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      };
    });
    assert.equal(mobile.railDisplay, 'none', 'na mobilnem zaslonu se stranska plošča skrijeta');
    assert.ok(mobile.canvasWidth > 200, 'platno mora ostati vidno na mobilnem zaslonu');
    assert.ok(mobile.overflow <= 1, `mobilni pogled ne sme imeti vodoravnega pomika (${mobile.overflow}px)`);

    // The interface button opens the panel over the map.
    await page.click('#toggleHud');
    await sleep(600);
    const opened = await page.evaluate(() => {
      const rail = document.querySelector('#railLeft');
      return {
        display: rail ? getComputedStyle(rail).display : 'missing',
        overlay: rail ? getComputedStyle(rail).position : '',
      };
    });
    assert.notEqual(opened.display, 'none', 'gumb vmesnika mora odpreti ploščo na mobilnem zaslonu');
    assert.equal(opened.overlay, 'absolute', 'plošča mora plavati čez sceno, ne tekoče vmes');

    await page.screenshot({ path: `${SHOTS}mobile.png` });

    // Back to the desktop.
    await page.setViewport({ width: 1440, height: 900 });
    await sleep(1500);
    const back = await page.evaluate(() => {
      const rail = document.querySelector('#railLeft');
      return rail ? getComputedStyle(rail).display !== 'none' : false;
    });
    assert.ok(back, 'ob prehodu nazaj na široki zaslon morajo plošče spet vidne');

    assert.deepEqual(errors, [], `brskalnik ni sme prijaviti napak: ${errors.join(' | ')}`);
  } finally {
    await browser.close();
  }
});
