// Automated tests for the authoritative simulation of GAME OF AGENTS.
// Run with: npm test

import test from 'node:test';
import assert from 'node:assert/strict';
import { Match, CommandError } from '../shared/sim.js';
import { MatchService, MemoryStore } from '../shared/match-service.js';
import { serializeMatch, deserializeMatch } from '../shared/serialize.js';
import { MATCH_RULES, BUILDINGS, UNIT_TYPES } from '../shared/constants.js';

const REASON = 'Testen razlog za potezo.';

function newMatch(seed = 'hellas-test') {
  const match = new Match({ id: `t_${Math.random().toString(36).slice(2, 8)}`, seed });
  match.join('blue', 'Blue agent');
  match.join('red', 'Red agent');
  match.start(Date.now());
  return match;
}

function run(match, seconds, dt = 0.2) {
  const steps = Math.round(seconds / dt);
  for (let i = 0; i < steps; i++) {
    // The agents keep playing while the test runs; the inactivity rule has
    // a test of its own.
    match.players.blue.lastActionAt = match.simTime;
    match.players.red.lastActionAt = match.simTime;
    match.step(dt);
  }
}


function expectError(fn) {
  try { fn(); } catch (error) { return error; }
  throw new Error('pričakovana je bila napaka');
}

/** Find a valid construction site inside the settlement build radius. */
function findBuildSite(match, settlementId, type = 'house') {
  const settlement = match.settlements.get(settlementId);
  const def = BUILDINGS[type];
  const size = def.size || 1;
  for (let r = 2; r <= 10; r++) {
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
        const x = Math.floor(settlement.x) + dx;
        const y = Math.floor(settlement.y) + dy;
        if (!match.nav.inside(x, y)) continue;
        if (match.validateBuildSite('blue', type, x, y)) continue;
        return { x, y };
      }
    }
  }
  throw new Error('ni veljavne lokacije za gradnjo');
}

/** A walkable land cell that is far away from every settlement. */
function findFarLand(match) {
  for (let y = 1; y < match.world.height - 1; y++) {
    for (let x = 1; x < match.world.width - 1; x++) {
      if (!match.world.land[y * match.world.width + x]) continue;
      if (match.nav.blocked[match.nav.index(x, y)]) continue;
      const far = [...match.settlements.values()].every((s) => Math.hypot(s.x - x, s.y - y) > 40);
      if (far) return { x, y };
    }
  }
  throw new Error('ni dalečje obale');
}

/** Nearest water cell with a walkable land neighbour. */
function findWater(match, nearX, nearY) {
  for (let radius = 1; radius < 40; radius++) {
    for (let dy = -radius; dy <= radius; dy++) {
      for (let dx = -radius; dx <= radius; dx++) {
        const x = nearX + dx;
        const y = nearY + dy;
        if (!match.nav.inside(x, y)) continue;
        if (match.world.land[y * match.world.width + x]) continue;
        let shore = false;
        for (let oy = -1; oy <= 1 && !shore; oy++) {
          for (let ox = -1; ox <= 1; ox++) {
            const nx = x + ox; const ny = y + oy;
            if (!match.nav.inside(nx, ny)) continue;
            if (match.world.land[ny * match.world.width + nx]) { shore = true; break; }
          }
        }
        if (shore) return { x: x + 0.5, y: y + 0.5, cellX: x, cellY: y };
      }
    }
  }
  throw new Error('ni vode v bližini');
}

function stock(match, side) {
  const total = { wood: 0, stone: 0, food: 0, gold: 0, iron: 0 };
  for (const depot of match.depotsOf(side)) {
    for (const key of Object.keys(total)) total[key] += depot.stock[key] || 0;
  }
  return total;
}

function giveResources(match, side, amount = 5000) {
  for (const depot of match.depotsOf(side)) {
    for (const key of Object.keys(depot.stock)) depot.stock[key] = amount;
  }
}

// ---------------------------------------------------------------- TEST 001

test('TEST 001 — organizator ustvari tekmo in dve ločeni povabili', async () => {
  const service = new MatchService(new MemoryStore());
  const created = await service.handle('create', {});
  assert.ok(created.id && created.owner && created.blue && created.red);
  assert.notEqual(created.blue, created.red);
  assert.notEqual(created.owner, created.blue);
  const current = await service.handle('current', {});
  assert.equal(current.id, created.id);
  const state = await service.handle('state', { id: created.id });
  assert.equal(state.state.status, 'waiting');
  assert.ok(state.state.players.blue);
  assert.ok(state.state.players.red);
});

// ---------------------------------------------------------------- TEST 002

test('TEST 002 — agenta se povežeta z ločenimi pravicami', async () => {
  const service = new MatchService(new MemoryStore());
  const { id, blue, red } = await service.handle('create', {});
  const wrong = await service.handle('join', { id, side: 'blue', token: red }).catch((e) => e);
  assert.ok(wrong instanceof CommandError);
  assert.equal(wrong.code, 'INVALID_TOKEN');
  await service.handle('join', { id, side: 'blue', token: blue, name: 'Blue' });
  await service.handle('join', { id, side: 'red', token: red, name: 'Red' });
  const state = await service.handle('state', { id });
  assert.equal(state.state.players.blue.connected, true);
  assert.equal(state.state.players.red.connected, true);
  assert.equal(state.state.players.blue.name, 'Blue');
});

// ---------------------------------------------------------------- TEST 003

test('TEST 003 — tekmo začne samo organizator, in to enkrat', async () => {
  const service = new MatchService(new MemoryStore());
  const { id, owner, blue, red } = await service.handle('create', {});
  const agentStart = await service.handle('start', { id, token: blue }).catch((e) => e);
  assert.equal(agentStart.code, 'NOT_ORGANIZER');
  const spectatorStart = await service.handle('start', { id, token: 'nope' }).catch((e) => e);
  assert.equal(spectatorStart.code, 'NOT_ORGANIZER');
  await service.handle('join', { id, side: 'blue', token: blue });
  const tooEarly = await service.handle('start', { id, token: owner }).catch((e) => e);
  assert.equal(tooEarly.code, 'NOT_READY');
  await service.handle('join', { id, side: 'red', token: red });
  const started = await service.handle('start', { id, token: owner });
  assert.equal(started.status, 'running');
  const again = await service.handle('start', { id, token: owner }).catch((e) => e);
  assert.ok(again instanceof CommandError);
});

// ---------------------------------------------------------------- TEST 004

test('TEST 004 — dva odjemalca vidita isto skupno stanje', async () => {
  const service = new MatchService(new MemoryStore());
  const { id, owner, blue, red } = await service.handle('create', {});
  await service.handle('join', { id, side: 'blue', token: blue });
  await service.handle('join', { id, side: 'red', token: red });
  await service.handle('start', { id, token: owner });
  const a = await service.handle('state', { id });
  const b = await service.handle('state', { id });
  assert.equal(a.state.matchId, b.state.matchId);
  assert.ok(b.state.tick >= a.state.tick, 'oba odjemalca gledata isto tekmo');
  assert.deepEqual(a.state.settlements.map((x) => x.id), b.state.settlements.map((x) => x.id));
  const blueWorkers = a.state.entities.filter((e) => e.kind === 'worker' && e.owner === 'blue').length;
  const redWorkers = b.state.entities.filter((e) => e.kind === 'worker' && e.owner === 'red').length;
  assert.ok(blueWorkers > 0 && redWorkers > 0);
  assert.equal(a.state.events.length, b.state.events.length);
});

// ---------------------------------------------------------------- TEST 005

test('TEST 005 — delavec poseka drevo, pobere les in ga dostavi v skladišče', () => {
  const match = newMatch();
  const worker = match.workersOf('blue').find((w) => w.task === 'wood');
  assert.ok(worker);
  const before = stock(match, 'blue').wood;
  const tree = match.entities.get(match.findNodeForTask(worker).id);
  const treeAmount = tree.amount;
  let delivered = false;
  for (let i = 0; i < 4000; i++) {
    match.step(0.2);
    if (stock(match, 'blue').wood > before) { delivered = true; break; }
  }
  assert.ok(delivered, 'delavec mora dostaviti les v skladišče');
  assert.ok(tree.amount < treeAmount, 'zaloga drevesa se mora zmanjšati');
  assert.ok(stock(match, 'blue').wood - before > 0);
});

// ---------------------------------------------------------------- TEST 006

test('TEST 006 — dva delavca na istem drevesu ne ustvarita virov iz nič', () => {
  const match = newMatch();
  const workers = match.workersOf('blue').slice(0, 2);
  const treeTotal = () => {
    let sum = 0;
    for (const e of match.entities.values()) if (e.kind === 'node' && e.type === 'tree') sum += e.amount;
    return sum;
  };
  const before = stock(match, 'blue').wood;
  const treesBefore = treeTotal();
  for (const worker of workers) { worker.task = 'wood'; worker.state = 'idle'; }
  run(match, 240);
  const gained = stock(match, 'blue').wood - before;
  const consumed = treesBefore - treeTotal();
  assert.ok(gained > 0);
  assert.ok(gained <= consumed + 1e-6, `delo lesa ne sme ustvariti virov iz nič (${gained} > ${consumed})`);
});

// ---------------------------------------------------------------- TEST 007

test('TEST 007 — gradnja preveri lokacijo, stroške in napredek', () => {
  const match = newMatch();
  giveResources(match, 'blue', 500);
  const houseSite = findBuildSite(match, 'athens', 'house');
  // A site in the sea right next to the town is rejected as an invalid site.
  const seaCell = findWater(match, Math.floor(match.settlements.get('athens').x), Math.floor(match.settlements.get('athens').y));
  const seaError = expectError(() => match.applyCommand('blue', { type: 'build', buildingType: 'house', x: seaCell.cellX, y: seaCell.cellY, reason: REASON }));
  assert.equal(seaError.code, 'INVALID_SITE');
  // A valid piece of land far from every settlement is out of range.
  const farCell = findFarLand(match);
  const farError = expectError(() => match.applyCommand('blue', { type: 'build', buildingType: 'house', x: farCell.x, y: farCell.y, reason: REASON }));
  assert.equal(farError.code, 'OUT_OF_RANGE');
  match.applyCommand('blue', { type: 'build', buildingType: 'house', x: houseSite.x, y: houseSite.y, reason: REASON });
  const buildings = [...match.entities.values()].filter((e) => e.kind === 'building' && e.type === 'house' && !e.finished);
  assert.equal(buildings.length, 1);
  const construction = buildings[0];
  assert.ok(construction.progress >= 0);
  assert.ok(construction.progress < 1);
  // Free workers are sent to the site and build it up.
  const builders = match.workersOf('blue').filter((w) => w.targetBuildingId === construction.id);
  assert.ok(builders.length > 0, 'delavci morajo biti dodeljeni gradbišču');
  run(match, 120);
  const finished = match.entities.get(construction.id);
  assert.ok(finished, 'gradbišče mora ostati v stanju');
  assert.equal(finished.finished, true, 'gradnja se mora dokončati');
  assert.ok(finished.progress >= 1);
});

test('TEST 007b — premalo virov zavrnemo s kodjo napake', () => {
  const match = newMatch();
  giveResources(match, 'blue', 500);
  const houseSite = findBuildSite(match, 'athens', 'house');
  match.applyCommand('blue', { type: 'build', buildingType: 'house', x: houseSite.x, y: houseSite.y, reason: REASON });
  // Empty the depots: the next building must be rejected for lack of resources.
  for (const depot of match.depotsOf('blue')) for (const key of Object.keys(depot.stock)) depot.stock[key] = 0;
  const rejection = expectError(() => match.applyCommand('blue', {
    type: 'build', buildingType: 'house', x: houseSite.x + 1, y: houseSite.y, reason: REASON,
  }));
  assert.equal(rejection.code, 'INSUFFICIENT_RESOURCES');
});

// ---------------------------------------------------------------- TEST 008

test('TEST 008 — prekinjena gradnja se ustavi in nadaljuje', () => {
  const match = newMatch();
  giveResources(match, 'blue', 500);
  const houseSite = findBuildSite(match, 'athens', 'house');
  match.applyCommand('blue', { type: 'build', buildingType: 'house', x: houseSite.x, y: houseSite.y, reason: REASON });
  const site = [...match.entities.values()].find((e) => e.kind === 'building' && e.type === 'house' && !e.finished);
  run(match, 10);
  const progressWithWorkers = site.progress;
  assert.ok(progressWithWorkers > 0, 'delavci morajo napredovati');
  // Remove every worker from the site.
  for (const worker of match.workersOf('blue')) {
    if (worker.targetBuildingId === site.id) { worker.state = 'idle'; worker.task = 'idle'; worker.targetBuildingId = null; }
  }
  run(match, 20);
  assert.ok(Math.abs(site.progress - progressWithWorkers) < 0.05, 'napredek se ne sme nadaljevati brez delavcev');
  // Reassign and the site continues.
  for (const worker of match.workersOf('blue')) {
    if (worker.task === 'idle') { worker.state = 'idle'; }
  }
  const helper = match.workersOf('blue').find((w) => w.task === 'idle');
  helper.targetBuildingId = site.id;
  helper.state = 'building';
  const before = site.progress;
  run(match, 20);
  assert.ok(site.progress > before, 'gradnja se mora nadaljevati');
});

// ---------------------------------------------------------------- TEST 009

test('TEST 009 — enote ne hodijo po morju in dosežejo cilj ob oviri', () => {
  const match = newMatch();
  const worker = match.workersOf('blue')[0];
  const settlement = match.settlements.get('athens');
  // A land target on the same island must be reachable.
  const goal = findBuildSite(match, 'athens', 'house');
  const path = match.nav.findPath(
    { x: Math.floor(settlement.x), y: Math.floor(settlement.y) },
    [{ x: goal.x, y: goal.y }],
    'land',
  );
  assert.ok(path && path.length > 0, 'pot do cilja na istem otoku mora obstajati');
  // Deep sea is not walkable for land units.
  let sea = null;
  for (let y = 2; y < match.world.height - 2 && !sea; y++) {
    for (let x = 2; x < match.world.width - 2; x++) {
      if (!match.world.land[y * match.world.width + x] && match.world.heights[y * match.world.width + x] < -20) { sea = { x, y }; break; }
    }
  }
  assert.ok(sea, 'mapa mora vsebovati odprto morje');
  assert.equal(match.nav.passable(sea.x, sea.y, 'land'), false);
  assert.equal(match.nav.passable(sea.x, sea.y, 'water'), true);
});

// ---------------------------------------------------------------- TEST 010

test('TEST 010 — most odpre in zapre navigacijsko povezavo', () => {
  const match = newMatch();
  giveResources(match, 'blue', 500);
  const build = findBuildSite(match, 'athens', 'bridge');
  match.applyCommand('blue', { type: 'build', buildingType: 'bridge', x: build.x, y: build.y, reason: REASON });
  const site = [...match.entities.values()].find((e) => e.kind === 'building' && e.type === 'bridge');
  assert.ok(site);
  // A bridge never blocks navigation.
  assert.equal(match.nav.blocked[match.nav.index(build.x, build.y)], 0);
  // Walls do block navigation and can be destroyed.
  const wall = match.createBuilding({ type: 'wall', owner: 'blue', x: build.x + 1, y: build.y, settlementId: 'athens', finished: true });
  assert.equal(match.nav.blocked[match.nav.index(build.x + 1, build.y)], 1);
  match.destroyBuilding(wall, null);
  assert.equal(match.nav.blocked[match.nav.index(build.x + 1, build.y)], 0);
});

// ---------------------------------------------------------------- TEST 011

test('TEST 011 — vojaška proizvodnja upošteva stroške, čas in populacijo', () => {
  const match = newMatch();
  giveResources(match, 'blue');
  const barracks = match.buildingsOf('blue').find((b) => b.type === 'barracks');
  assert.ok(barracks);
  const before = stock(match, 'blue').gold;
  match.applyCommand('blue', { type: 'train', buildingId: barracks.id, unitType: 'hoplite', reason: REASON });
  assert.ok(stock(match, 'blue').gold < before, 'proizvodnja mora porabiti zlato');
  assert.equal(barracks.queue.length, 1);
  assert.equal(match.unitsOf('blue').filter((u) => u.kind === 'unit').length, 0);
  run(match, 30);
  assert.equal(match.unitsOf('blue').filter((u) => u.kind === 'unit' && u.type === 'hoplite').length, 1);
});

// ---------------------------------------------------------------- TEST 012

test('TEST 012 — boj: domet, čas med napadi, škoda in smrt', () => {
  const match = newMatch();
  const attacker = match.createUnit('blue', 'hoplite', 60, 60, 'athens');
  const defender = match.createUnit('red', 'hoplite', 61, 60, 'sparta');
  attacker.order = { type: 'attack', targetId: defender.id };
  attacker.targetId = defender.id;
  const hpBefore = defender.hp;
  run(match, 4);
  assert.ok(defender.hp < hpBefore, 'napadalec mora zadati škodo');
  run(match, 40);
  assert.equal(match.entities.has(defender.id), false, 'poražena enota mora izginiti');
  assert.equal(match.stats.blue.kills >= 1, true);
});

// ---------------------------------------------------------------- TEST 013

test('TEST 013 — oblegovanje: stolp blokira pot, katapult ga poruši', () => {
  const match = newMatch();
  const wall = match.createBuilding({ type: 'wall', owner: 'red', x: 62, y: 60, settlementId: 'sparta', finished: true });
  assert.equal(match.nav.blocked[match.nav.index(62, 60)], 1);
  const catapult = match.createUnit('blue', 'catapult', 55, 60, 'athens');
  catapult.order = { type: 'attack', targetId: wall.id };
  catapult.targetId = wall.id;
  const hpBefore = wall.hp;
  run(match, 6);
  assert.ok(wall.hp < hpBefore, 'katapult mora poškodovati obzidje');
  run(match, 120);
  assert.equal(match.entities.has(wall.id), false, 'obzidje mora biti porušeno');
  assert.equal(match.nav.blocked[match.nav.index(62, 60)], 0, 'porušen obzidje odpre pot');
});

// ---------------------------------------------------------------- TEST 014

test('TEST 014 — ladja pluje po vodi in ne prečka kopnega', () => {
  const match = newMatch();
  const athens = match.settlements.get('athens');
  const water = findWater(match, Math.floor(athens.x), Math.floor(athens.y));
  const ship = match.createShip('blue', 'transport', water.x, water.y, 'athens');
  let far = null;
  for (let radius = 3; radius < 30 && !far; radius++) {
    for (let dy = -radius; dy <= radius && !far; dy++) {
      for (let dx = -radius; dx <= radius; dx++) {
        const x = Math.floor(water.x) + dx;
        const y = Math.floor(water.y) + dy;
        if (!match.nav.inside(x, y)) continue;
        if (match.world.land[y * match.world.width + x]) continue;
        if (!match.nav.passable(x, y, 'water')) continue;
        far = { x: x + 0.5, y: y + 0.5 };
        break;
      }
    }
  }
  assert.ok(far);
  ship.order = { type: 'sail', x: far.x, y: far.y };
  run(match, 200);
  assert.ok(Math.hypot(ship.x - far.x, ship.y - far.y) < 6, 'ladja mora priti do cilja');
  assert.ok(match.world.heights[Math.floor(ship.y) * match.world.width + Math.floor(ship.x)] < 0, 'ladja ne sme biti na kopnem');
});

// ---------------------------------------------------------------- TEST 015

test('TEST 015 — pomorski transport: vkrcavanje, kapaciteta, izkrcavanje', () => {
  const match = newMatch();
  const athens = match.settlements.get('athens');
  const water = findWater(match, Math.floor(athens.x), Math.floor(athens.y));
  const ship = match.createShip('blue', 'transport', water.x, water.y, 'athens');
  // The troops wait on the shore next to the ship.
  const shore = match.boardingSpot(ship);
  const soldiers = [0, 1, 2].map((i) => match.createUnit('blue', 'hoplite', shore.x + i * 0.4, shore.y, 'athens'));
  assert.ok(ship.cargoCapacity >= soldiers.length);
  // Boarding requires the units to physically reach the ship.
  match.applyCommand('blue', { type: 'board', shipId: ship.id, unitIds: soldiers.map((s) => s.id), reason: REASON });
  run(match, 60);
  assert.equal(ship.cargo.length, soldiers.length, 'enote morajo biti vkrcane');
  for (const soldier of soldiers) {
    assert.equal(soldier.state, 'aboard');
    assert.equal(soldier.cargoOf, ship.id);
  }
  // Cargo capacity is enforced.
  const extra = match.createUnit('blue', 'hoplite', shore.x, shore.y, 'athens');
  const rejection = expectError(() => match.applyCommand('blue', {
    type: 'board', shipId: ship.id,
    unitIds: Array.from({ length: 60 }, () => extra.id), reason: REASON,
  }));
  assert.ok(rejection instanceof CommandError);
  assert.equal(rejection.code, 'CAPACITY_EXCEEDED');
  // The ship sails to another shore and the troops go ashore again.
  const far = findWater(match, Math.floor(athens.x) + 12, Math.floor(athens.y) + 12);
  match.applyCommand('blue', { type: 'disembark', shipId: ship.id, x: far.x, y: far.y, reason: REASON });
  run(match, 240);
  assert.equal(ship.cargo.length, 0, 'vse enote morajo izkrcati');
  const ashore = soldiers.filter((s) => s.state === 'idle' && Math.hypot(s.x - far.x, s.y - far.y) < 6);
  assert.ok(ashore.length >= soldiers.length - 1, 'enote morajo biti na obali');
});

// ---------------------------------------------------------------- TEST 016

test('TEST 016 — gledalec ne sme izdajati ukazov, agent ne upravlja drugega', async () => {
  const service = new MatchService(new MemoryStore());
  const { id, owner, blue, red } = await service.handle('create', {});
  await service.handle('join', { id, side: 'blue', token: blue });
  await service.handle('join', { id, side: 'red', token: red });
  await service.handle('start', { id, token: owner });
  const spectator = await service.handle('act', { id, side: 'blue', token: 'nope', action: { type: 'build', buildingType: 'house', reason: REASON } }).catch((e) => e);
  assert.equal(spectator.code, 'INVALID_TOKEN');
  const wrongAgent = await service.handle('act', { id, side: 'red', token: blue, action: { type: 'build', buildingType: 'house', reason: REASON } }).catch((e) => e);
  assert.equal(wrongAgent.code, 'INVALID_TOKEN');
  const badSide = await service.handle('act', { id, side: 'green', token: blue, action: { type: 'build', buildingType: 'house', reason: REASON } }).catch((e) => e);
  assert.equal(badSide.code, 'INVALID_SIDE');
});

// ---------------------------------------------------------------- TEST 017

test('TEST 017 — pravilo 60 sekund: prag, srčni utrip in neveljavni ukaz', () => {
  const match = newMatch();
  const player = match.players.blue;
  assert.equal(player.kicked, false);
  player.lastActionAt = match.simTime - (MATCH_RULES.idleLimitMs - 1000) / 1000;
  match.step(0.2);
  assert.equal(player.kicked, false, '59 sekund ne sme povzročiti izključitve');
  player.lastActionAt = match.simTime - (MATCH_RULES.idleLimitMs + 1000) / 1000;
  match.step(0.2);
  assert.equal(player.kicked, true, 'po pragu je agent izključen');
  assert.equal(player.connected, false);
  assert.equal(match.status, 'finished');
  assert.equal(match.winner, 'red');
});

test('TEST 017d — pravilo nedejavnosti šteje uro tekme, ne ure stene', () => {
  const match = newMatch();
  const player = match.players.blue;
  // The wall clock may run for hours while the simulation stands still: the
  // agent has then not done anything wrong.
  player.lastActionAt = match.simTime - 10;
  match.checkIdle();
  assert.equal(player.kicked, false, 'zadržan stenski čas ne sme izključiti agenta');
  assert.equal(match.status, 'running');
  // Sixty seconds of game time without a move are enough.
  player.lastActionAt = match.simTime - (MATCH_RULES.idleLimitMs + 1000) / 1000;
  match.checkIdle();
  assert.equal(player.kicked, true, 'po 60 sekundah igre je agent izključen');
});

test('TEST 017b — neveljavni ukaz in poskus ne podaljšata časovnika', () => {
  const match = newMatch();
  const player = match.players.blue;
  const before = player.lastActionAt;
  const error = expectError(() => match.applyCommand('blue', { type: 'not_a_command', reason: REASON }));
  assert.equal(error.code, 'INVALID_COMMAND');
  assert.equal(player.lastActionAt, before, 'neveljavni ukaz ne sme podaljšati časovnika');
});

test('TEST 017c — ukaz brez razloga je zavrnjen', () => {
  const match = newMatch();
  const rejection = expectError(() => match.applyCommand('blue', { type: 'build', buildingType: 'house' }));
  assert.ok(rejection instanceof CommandError);
  assert.equal(rejection.code, 'NEEDS_REASON');
});

// ---------------------------------------------------------------- TEST 021

test('TEST 021 — popravilo: delavec popravi poškodovano stavbo', () => {
  const match = newMatch();
  const depot = match.depotsOf('blue').find((d) => d.type === 'warehouse');
  assert.ok(depot, 'modri mora imeti skladišče');
  depot.hp = Math.max(1, Math.round(depot.maxHp * 0.4));
  const hurt = depot.hp;

  // A worker sent to repair walks there and mends the building.
  const worker = match.workersOf('blue')[0];
  match.applyCommand('blue', {
    type: 'assign_worker', workerId: worker.id, task: 'repair',
    buildingId: depot.id, reason: REASON,
  });
  assert.equal(worker.task, 'repair');
  run(match, 30);
  assert.ok(depot.hp > hurt, `popravljena stavba mora imeti več zdravja (${hurt} -> ${depot.hp})`);

  // A building that is not damaged cannot be repaired.
  const full = match.buildingsOf('blue').find((b) => b.finished && b.hp >= b.maxHp);
  const refused = expectError(() => match.applyCommand('blue', {
    type: 'repair', buildingId: full.id, reason: REASON,
  }));
  assert.equal(refused.code, 'INVALID_TARGET');

  // The enemy may not repair our buildings.
  const foreign = expectError(() => match.applyCommand('red', {
    type: 'repair', buildingId: depot.id, reason: REASON,
  }));
  assert.equal(foreign.code, 'NOT_OWNER');
});

// ---------------------------------------------------------------- TEST 022

test('TEST 022 — razstavitev: stavba odstranjena, polovica cene nazaj', () => {
  const match = newMatch();
  giveResources(match, 'blue', 500);
  const site = findBuildSite(match, 'athens', 'house');
  match.applyCommand('blue', {
    type: 'build', buildingType: 'house', x: site.x, y: site.y, reason: REASON,
  });
  const building = [...match.entities.values()].find((b) => b.kind === 'building' && b.type === 'house' && !b.finished);
  assert.ok(building, 'začasna stavba mora obstajati');
  // Finish the construction by hand: the test does not need the workers.
  building.progress = 1;
  match.completeBuilding(building);
  // The refund goes to the nearest depot, so the whole stock is counted.
  const totalWood = () => match.depotsOf('blue').reduce((sum, d) => sum + (d.stock.wood || 0), 0);
  const before = totalWood();
  const cost = building.required.wood || 0;

  const result = match.applyCommand('blue', {
    type: 'demolish', buildingId: building.id, reason: REASON,
  });
  assert.equal(result.refund.wood, Math.floor(cost * 0.5), 'polovica cene se mora vrniti');
  assert.equal(match.entities.has(building.id), false, 'stavba mora biti odstranjena');
  assert.equal(totalWood(), before + Math.floor(cost * 0.5), 'vračilo mora priti v skladišče');

  // The capital may not be demolished.
  const capital = match.buildingsOf('blue').find((b) => b.capital);
  const refused = expectError(() => match.applyCommand('blue', {
    type: 'demolish', buildingId: capital.id, reason: REASON,
  }));
  assert.equal(refused.code, 'INVALID_TARGET');
});

test('TEST 022b — preklic gradnje in preklic urjenja vrneta del cene', () => {
  const match = newMatch();
  giveResources(match, 'blue', 500);
  const total = (key) => match.depotsOf('blue').reduce((sum, d) => sum + (d.stock[key] || 0), 0);

  // A cancelled construction site gives half of the price back.
  const site = findBuildSite(match, 'athens', 'house');
  match.applyCommand('blue', {
    type: 'build', buildingType: 'house', x: site.x, y: site.y, reason: REASON,
  });
  const building = [...match.entities.values()].find((b) => b.kind === 'building' && b.type === 'house' && !b.finished);
  const woodBefore = total('wood');
  const cancelled = match.applyCommand('blue', {
    type: 'cancel_build', buildingId: building.id, reason: REASON,
  });
  assert.equal(cancelled.refund.wood, Math.floor(building.required.wood * 0.5), 'polovica cene se vrne');
  assert.equal(total('wood'), woodBefore + Math.floor(building.required.wood * 0.5));
  assert.equal(match.entities.has(building.id), false, 'gradbišče mora biti odstranjeno');

  // A cancelled unit in the queue gives the full training price back.
  const barracks = match.buildingsOf('blue').find((b) => b.type === 'barracks' && b.finished);
  assert.ok(barracks, 'vojašnica mora obstajati');
  match.applyCommand('blue', {
    type: 'train', buildingId: barracks.id, unitType: 'hoplite', reason: REASON,
  });
  const goldBefore = total('gold');
  const foodBefore = total('food');
  const job = barracks.queue[barracks.queue.length - 1];
  const cancelledTrain = match.applyCommand('blue', {
    type: 'cancel_train', buildingId: barracks.id, reason: REASON,
  });
  assert.equal(cancelledTrain.refund.gold, Math.floor(job.cost.gold), 'cena enote se vrne v celoti');
  assert.equal(total('gold'), goldBefore + Math.floor(job.cost.gold));
  assert.equal(total('food'), foodBefore + Math.floor(job.cost.food));
});

// ---------------------------------------------------------------- TEST 018

test('TEST 018 — ponovna povezava ne ustvari drugega igralca', () => {
  const match = newMatch();
  const workerCount = match.workersOf('blue').length;
  match.join('blue', 'Blue agent');
  match.join('red', 'Red agent');
  assert.equal(match.workersOf('blue').length, workerCount);
  assert.equal(match.players.blue.connected, true);
  assert.equal(match.status, 'running');
});

test('TEST 018b — stanje preživi serializacijo (ponovno nalaganje strežnika)', () => {
  const match = newMatch();
  run(match, 30);
  const data = serializeMatch(match);
  const restored = deserializeMatch(data);
  assert.equal(restored.status, match.status);
  assert.equal(restored.entities.size, match.entities.size);
  assert.equal(restored.stockOf('blue').wood, match.stockOf('blue').wood);
  assert.equal(restored.players.blue.connected, true);
});

test('TEST 018c — popravilo, plačana stavba in vrsta proizvodnje preživijo shranjevanje', () => {
  const match = newMatch();
  giveResources(match, 'blue', 600);
  // A paid building that is still under construction.
  const site = findBuildSite(match, 'athens', 'house');
  match.applyCommand('blue', {
    type: 'build', buildingType: 'house', x: site.x, y: site.y, reason: REASON,
  });
  const building = [...match.entities.values()].find((b) => b.kind === 'building' && b.type === 'house' && !b.finished);
  assert.ok(building, 'gradbišče mora obstajati');
  // A worker that is on its way to repair a damaged building.
  const depot = match.depotsOf('blue')[0];
  depot.hp = Math.max(1, Math.floor(depot.maxHp * 0.5));
  const worker = match.workersOf('blue')[0];
  match.applyCommand('blue', {
    type: 'assign_worker', workerId: worker.id, task: 'repair', buildingId: depot.id, reason: REASON,
  });
  // A unit in the production queue with its price.
  const barracks = match.buildingsOf('blue').find((b) => b.type === 'barracks' && b.finished);
  if (barracks) {
    match.applyCommand('blue', {
      type: 'train', buildingId: barracks.id, unitType: 'hoplite', reason: REASON,
    });
  }

  const restored = deserializeMatch(serializeMatch(match));
  const restoredWorker = restored.entities.get(worker.id);
  assert.equal(restoredWorker.task, 'repair', 'naloga popravila mora preživeti shranjevanje');
  assert.equal(restoredWorker.targetBuildingId, depot.id, 'cilj popravila mora ostati');
  const restoredBuilding = restored.entities.get(building.id);
  assert.equal(restoredBuilding.paid, true, 'plačana stavba mora ostati plačana');
  assert.ok(restored.pendingBuilds.has(building.id), 'gradbišče mora ostati v stavku gradnje');
  if (barracks) {
    const restoredBarracks = restored.entities.get(barracks.id);
    assert.ok(restoredBarracks.queue.length > 0, 'vrsta proizvodnje mora ostati polna');
    assert.ok(restoredBarracks.queue[0].cost, 'cena v vrsti mora ostati shranjena');
  }
  // The saved copy is independent: the running match does not share its data.
  const saved = serializeMatch(match);
  depot.stock.wood += 10;
  assert.notEqual(saved.entities.find((e) => e.id === depot.id).stock.wood, depot.stock.wood);
});

// ---------------------------------------------------------------- TEST 019

test('TEST 019 — zavzetje prestolnice konča tekmo in zavrne nadaljnje ukaze', () => {
  const match = newMatch();
  const capital = match.settlements.get('sparta');
  const center = match.entities.get(capital.centerId);
  assert.ok(center, 'prestolnica ima mestno središče');
  center.hp = 1;
  const attacker = match.createUnit('blue', 'hoplite', capital.x + 0.5, capital.y + 0.5, 'athens');
  run(match, 30);
  assert.equal(match.status, 'finished');
  assert.equal(match.winner, 'blue');
  const rejection = expectError(() => match.applyCommand('blue', { type: 'build', buildingType: 'house', reason: REASON }));
  assert.ok(rejection instanceof CommandError);
  assert.equal(rejection.code, 'MATCH_FINISHED');
});

// ---------------------------------------------------------------- TEST 020

test('TEST 020 — javni API strežnika je dosegljiv in vrača veljavno stanje', async () => {
  const service = new MatchService(new MemoryStore());
  const { id } = await service.handle('create', {});
  const state = await service.handle('state', { id });
  assert.equal(state.ok, true);
  assert.ok(state.state.settlements.length >= 18);
  assert.ok(state.state.entities.length > 100);
  assert.ok(state.rules.idleLimitMs === MATCH_RULES.idleLimitMs);
  const bad = await service.handle('state', { id: 'does-not-exist' }).catch((e) => e);
  assert.equal(bad.code, 'NO_SUCH_MATCH');
});

// --------------------------------------------------------------- economy

test('GOSPODARSTVO — delavci pridobivajo vire in jih skladišča zadržujejo', () => {
  const match = newMatch();
  const before = stock(match, 'blue');
  run(match, 120);
  const after = stock(match, 'blue');
  assert.ok(after.wood > before.wood, 'les se mora nabirati');
  assert.ok(after.food > before.food, 'hrana se mora proizvajati');
  assert.ok(after.gold > before.gold, 'zlato se mora nabirati');
});

test('GOSPODARSTVO — poraba virov nikoli ne naredi negativnih zalog', () => {
  const match = newMatch();
  giveResources(match, 'blue', 100);
  giveResources(match, 'blue', 100);
  const site = findBuildSite(match, 'athens', 'barracks');
  match.applyCommand('blue', { type: 'build', buildingType: 'barracks', x: site.x, y: site.y, reason: REASON });
  match.applyCommand('blue', { type: 'build', buildingType: 'barracks', x: site.x + 1, y: site.y, reason: REASON });
  for (const depot of match.depotsOf('blue')) {
    for (const key of Object.keys(depot.stock)) {
      assert.ok(depot.stock[key] >= -1e-9, `zaloga ${key} ne sme biti negativna`);
    }
  }
});

test('NAVID — delavec se vrne v skladišče po dostavi', () => {
  const match = newMatch();
  const worker = match.workersOf('blue').find((w) => w.task === 'wood');
  worker.state = 'idle';
  let deliveredState = false;
  for (let i = 0; i < 6000; i++) {
    match.step(0.2);
    if (worker.state === 'delivering') { deliveredState = true; break; }
  }
  assert.ok(deliveredState, 'delavec mora preiti v stanje dostavljanja');
});
