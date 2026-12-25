// Authoritative simulation for GAME OF AGENTS.
// Everything a spectator sees is derived from this state: individual workers walk
// to real trees, carry real wood to real depots, real buildings rise phase by phase,
// real projectiles fly and real ships sail.

import {
  BUILDINGS, UNIT_TYPES, SHIP_TYPES, NODE_TYPES, TECHNOLOGIES, CIVILIZATIONS,
  MATCH_RULES, FORMATIONS, WORKER_TASKS, TASK_LABEL, RESOURCE_LABEL, CITY_TIERS,
} from './constants.js';
import { generateWorld, heightAt, slopeAt } from './world.js';
import { NavGrid, NAV_MODE } from './nav.js';
import { makeRng, clamp } from './rng.js';

const DT_MAX = 0.5;
const MAX_CATCHUP_STEPS = 1400;
// A server that was paused or starved may not fast forward the match by
// hours. The world continues where it stopped and keeps its pace.
const MAX_CATCHUP_MS = 2000;
const CATCHUP_TOLERANCE = 1.2;
// A worker restores this much health per second on a damaged building.
const REPAIR_RATE = 6;
// Demolition gives back this part of the price that was paid.
const DEMOLISH_REFUND = 0.5;

const nowMs = () => Date.now();

class SpatialHash {
  constructor(cellSize = 6) { this.cellSize = cellSize; this.map = new Map(); }
  clear() { this.map.clear(); }
  key(x, y) { return `${Math.floor(x / this.cellSize)},${Math.floor(y / this.cellSize)}`; }
  insert(e) {
    const k = this.key(e.x, e.y);
    let bucket = this.map.get(k);
    if (!bucket) { bucket = []; this.map.set(k, bucket); }
    bucket.push(e);
  }
  query(x, y, radius, out = []) {
    out.length = 0;
    const r = Math.ceil(radius / this.cellSize);
    const cx = Math.floor(x / this.cellSize);
    const cy = Math.floor(y / this.cellSize);
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        const bucket = this.map.get(`${cx + dx},${cy + dy}`);
        if (!bucket) continue;
        for (const e of bucket) {
          if (Math.abs(e.x - x) <= radius && Math.abs(e.y - y) <= radius) out.push(e);
        }
      }
    }
    return out;
  }
}

export class CommandError extends Error {
  constructor(code, message) { super(message); this.code = code; }
}

export class Match {
  constructor(options = {}) {
    this.id = options.id || `m_${Math.random().toString(36).slice(2, 10)}`;
    this.seed = options.seed || this.id;
    this.status = 'waiting';
    this.winner = null;
    this.winReason = null;
    this.createdAt = options.createdAt || nowMs();
    this.startedAt = 0;
    this.tickCount = 0;
    this.simTime = 0;
    this.events = [];
    this.eventSeq = 0;
    this.changeSeq = 0;
    this.changes = new Map();
    this.removed = new Set();
    this.commands = [];
    this.players = {
      blue: this.newPlayer('blue'),
      red: this.newPlayer('red'),
    };
    this.entities = new Map();
    this.settlements = new Map();
    this.groups = new Map();
    this.rng = makeRng(this.seed);
    this.world = generateWorld(this.seed);
    this.nav = new NavGrid(this.world);
    this.hash = new SpatialHash(6);
    this.pendingBuilds = new Set();
    this.stats = {
      blue: this.newStats(), red: this.newStats(),
    };
    this.initSettlements();
    this.initEntities();
    this.rebuildHash();
  }

  newPlayer(side) {
    return {
      side,
      name: side === 'blue' ? 'Modri agent' : 'Rdeči agent',
      connected: false,
      kicked: false,
      lastActionAt: 0,
      actionTimes: [],
      accepted: 0,
      rejected: 0,
      research: { current: null, done: [] },
      ready: false,
    };
  }

  newStats() {
    return {
      gathered: { wood: 0, stone: 0, food: 0, gold: 0, iron: 0 },
      trained: 0, losses: 0, kills: 0, shipsSunk: 0,
      buildingsBuilt: 0, buildingsLost: 0, settlementsTaken: 0,
      shipsBuilt: 0, researchDone: 0, commandsAccepted: 0, commandsRejected: 0,
    };
  }

  // ---------------------------------------------------------------- world setup

  initSettlements() {
    for (const s of this.world.settlements) {
      const settlement = {
        id: s.id,
        name: s.name,
        local: s.local,
        x: s.x,
        y: s.y,
        cellX: s.cellX,
        cellY: s.cellY,
        owner: s.owner,
        capital: s.capital,
        tier: s.tier,
        coast: s.coast,
        hp: 1,
        maxHp: 1,
        captureProgress: 0,
        captureBy: null,
        centerId: null,
        buildRadius: 7,
        pop: 0,
        popCap: CITY_TIERS[s.tier].popCap,
      };
      this.settlements.set(s.id, settlement);
    }
    // Capital city centres and starting infrastructure.
    for (const settlement of this.settlements.values()) {
      if (!settlement.owner) continue;
      const centre = this.createBuilding({
        type: 'city_center',
        owner: settlement.owner,
        x: settlement.x,
        y: settlement.y,
        settlementId: settlement.id,
        capital: true,
        finished: true,
      });
      settlement.centerId = centre.id;
      this.createBuilding({
        type: 'warehouse',
        owner: settlement.owner,
        x: settlement.x + 1.4,
        y: settlement.y + 0.6,
        settlementId: settlement.id,
        finished: true,
      });
      this.createBuilding({
        type: 'warehouse',
        owner: settlement.owner,
        x: settlement.x - 1.4,
        y: settlement.y - 0.6,
        settlementId: settlement.id,
        finished: true,
      });
      this.createBuilding({
        type: 'house',
        owner: settlement.owner,
        x: settlement.x + 2.2,
        y: settlement.y - 1.2,
        settlementId: settlement.id,
        finished: true,
      });
      this.createBuilding({
        type: 'farm',
        owner: settlement.owner,
        x: settlement.x - 2.4,
        y: settlement.y + 1.3,
        settlementId: settlement.id,
        finished: true,
      });
      if (settlement.capital === 'blue') {
        this.createBuilding({ type: 'barracks', owner: 'blue', x: settlement.x + 2.6, y: settlement.y + 1.9, settlementId: settlement.id, finished: true });
        this.createBuilding({ type: 'archery_range', owner: 'blue', x: settlement.x - 3.1, y: settlement.y - 1.8, settlementId: settlement.id, finished: true });
      } else if (settlement.capital === 'red') {
        this.createBuilding({ type: 'barracks', owner: 'red', x: settlement.x + 2.6, y: settlement.y + 1.9, settlementId: settlement.id, finished: true });
        this.createBuilding({ type: 'stable', owner: 'red', x: settlement.x - 3.1, y: settlement.y - 1.8, settlementId: settlement.id, finished: true });
      }
      // Starting workers - real individuals with real positions.
      const roles = ['wood', 'wood', 'wood', 'stone', 'stone', 'food', 'food', 'gold', 'iron', 'idle'];
      roles.forEach((task, index) => {
        const angle = (index / roles.length) * Math.PI * 2;
        const worker = this.createWorker(settlement.owner, settlement.x + Math.cos(angle) * 1.9, settlement.y + Math.sin(angle) * 1.9, settlement.id);
        worker.task = task;
        worker.homeSettlement = settlement.id;
      });
    }
    // Neutral settlements get a small ruin and a few resource nodes.
    for (const settlement of this.settlements.values()) {
      if (settlement.owner) continue;
      settlement.popCap = 0;
    }
  }

  initEntities() {
    for (const node of this.world.nodes) {
      this.entities.set(node.id, {
        id: node.id,
        kind: 'node',
        type: node.type,
        owner: null,
        x: node.x,
        y: node.y,
        z: heightAt(this.world, node.x, node.y),
        hp: node.amount,
        maxHp: node.maxAmount,
        amount: node.amount,
        rate: node.rate,
        resource: node.resource,
        depleted: false,
        harvesters: 0,
      });
    }
  }

  nextId(prefix) {
    this.idCounter = (this.idCounter || 0) + 1;
    return `${prefix}${this.idCounter}`;
  }

  // ------------------------------------------------------------------ helpers

  get unitDefs() { return UNIT_TYPES; }

  modifiers(side) {
    const done = new Set(this.players[side].research.done);
    const m = {
      woodRate: 1, stoneRate: 1, metalRate: 1, foodRate: 1,
      damage: 1, unitHp: 1, buildingHp: 1, siege: 1, shipHp: 1, cargo: 1,
      formation: 1, cooldown: 1, tier: 0,
    };
    for (const id of done) {
      const tech = TECHNOLOGIES[id];
      if (!tech) continue;
      for (const [key, value] of Object.entries(tech.effect)) {
        if (key === 'tier') m.tier += value;
        else if (key === 'cooldown') m.cooldown *= 1 - value;
        else m[key] = (m[key] ?? 1) * (1 + value);
      }
    }
    return m;
  }

  buildingDef(type) { return BUILDINGS[type]; }
  unitDef(type) { return UNIT_TYPES[type]; }
  shipDef(type) { return SHIP_TYPES[type]; }

  createWorker(side, x, y, settlementId) {
    const def = UNIT_TYPES.worker;
    const e = {
      id: this.nextId('w'), kind: 'worker', type: 'worker', owner: side,
      x, y, z: 0, hp: def.hp, maxHp: def.hp,
      state: 'idle', stateTime: 0, task: 'idle', homeSettlement: settlementId,
      path: null, pathIndex: 0, carry: null, carryCapacity: def.carry,
      order: null, targetNodeId: null, targetBuildingId: null, groupId: null,
      cooldown: 0, stuckTime: 0, lastProgress: { x, y }, speed: def.speed,
      vision: def.vision, facing: 0, harvest: 0,
    };
    e.z = heightAt(this.world, x, y);
    this.entities.set(e.id, e);
    return e;
  }

  createBuilding(spec) {
    const def = BUILDINGS[spec.type];
    const owner = spec.owner;
    const mods = owner ? this.modifiers(owner) : null;
    const hp = Math.round(def.hp * (mods ? mods.buildingHp : 1));
    const e = {
      id: this.nextId('b'), kind: 'building', type: spec.type, owner,
      x: spec.x, y: spec.y, z: heightAt(this.world, spec.x, spec.y),
      hp, maxHp: hp,
      settlementId: spec.settlementId || null,
      finished: spec.finished !== false,
      phase: spec.finished !== false ? 'complete' : 'preparing',
      progress: spec.finished !== false ? 1 : 0,
      delivered: spec.finished !== false ? { ...def.cost } : {},
      required: { ...def.cost },
      queue: [], rally: null, cooldown: 0, capital: !!spec.capital,
      stock: spec.type === 'warehouse' ? { wood: 0, stone: 0, food: 0, gold: 0, iron: 0 } : null,
      crop: spec.type === 'farm' ? 0 : 0,
      gatesOpen: spec.type === 'gate' ? true : false,
      siteWorkers: 0,
    };
    this.entities.set(e.id, e);
    this.markBuildingFootprint(e, spec.finished !== false);
    if (!spec.finished) this.pendingBuilds.add(e.id);
    return e;
  }

  markBuildingFootprint(building, solid) {
    const def = BUILDINGS[building.type];
    const size = def.size || 1;
    const cx = Math.floor(building.x);
    const cy = Math.floor(building.y);
    for (let dy = 0; dy < size; dy++) {
      for (let dx = 0; dx < size; dx++) {
        const x = cx + dx;
        const y = cy + dy;
        if (!this.nav.inside(x, y)) continue;
        if (def.bridge) continue;
        if (def.road) { this.nav.setRoad(x, y, solid); continue; }
        if (def.passable) { this.nav.setDoor(x, y, !solid || building.gatesOpen); continue; }
        this.nav.setBlocked(x, y, solid);
      }
    }
  }

  createUnit(side, type, x, y, settlementId) {
    const def = UNIT_TYPES[type];
    const mods = this.modifiers(side);
    const hp = Math.round(def.hp * mods.unitHp);
    const e = {
      id: this.nextId('u'), kind: 'unit', type, owner: side,
      x, y, z: heightAt(this.world, x, y),
      hp, maxHp: hp,
      state: 'idle', stateTime: 0, order: null, groupId: null,
      path: null, pathIndex: 0, cooldown: 0, attackPhase: null, targetId: null,
      facing: 0, stuckTime: 0, lastProgress: { x, y },
      speed: def.speed, vision: def.vision, formation: 'LOOSE', formationSlot: 0,
      settlementId, cargoOf: null,
    };
    this.entities.set(e.id, e);
    this.stats[side].trained++;
    return e;
  }

  createShip(side, type, x, y, settlementId) {
    const def = SHIP_TYPES[type];
    const mods = this.modifiers(side);
    const hp = Math.round(def.hp * mods.shipHp);
    const e = {
      id: this.nextId('s'), kind: 'ship', type, owner: side,
      x, y, z: 0,
      hp, maxHp: hp,
      state: 'idle', stateTime: 0, order: null, groupId: null,
      path: null, pathIndex: 0, cooldown: 0, attackPhase: null, targetId: null,
      facing: 0, stuckTime: 0, lastProgress: { x, y },
      speed: def.speed, vision: def.vision,
      cargo: [], cargoCapacity: Math.round(def.cargo * mods.cargo),
      settlementId,
    };
    this.entities.set(e.id, e);
    this.stats[side].shipsBuilt++;
    return e;
  }

  // --------------------------------------------------------------- state access

  settlementsOf(side) {
    return [...this.settlements.values()].filter((s) => s.owner === side);
  }

  buildingsOf(side) {
    const list = [];
    for (const e of this.entities.values()) if (e.kind === 'building' && e.owner === side) list.push(e);
    return list;
  }

  depotsOf(side) {
    return this.buildingsOf(side).filter((b) => b.type === 'warehouse' && b.finished);
  }

  unitsOf(side) {
    const list = [];
    for (const e of this.entities.values()) if ((e.kind === 'unit' || e.kind === 'ship') && e.owner === side) list.push(e);
    return list;
  }

  workersOf(side) {
    const list = [];
    for (const e of this.entities.values()) if (e.kind === 'worker' && e.owner === side) list.push(e);
    return list;
  }

  /** Total resources available to a side (sum of finished warehouses). */
  stockOf(side) {
    const total = { wood: 0, stone: 0, food: 0, gold: 0, iron: 0 };
    for (const depot of this.depotsOf(side)) {
      for (const key of Object.keys(total)) total[key] += depot.stock[key] || 0;
    }
    return total;
  }

  /** Remove resources from depots; returns false when not enough is available. */
  spend(side, cost) {
    const depots = this.depotsOf(side);
    for (const [res, amount] of Object.entries(cost)) {
      let need = amount;
      for (const depot of depots) {
        const have = depot.stock[res] || 0;
        const take = Math.min(have, need);
        depot.stock[res] = have - take;
        need -= take;
        if (need <= 0) break;
      }
      if (need > 0) return false;
    }
    return true;
  }

  population(side) {
    let pop = 0;
    for (const e of this.entities.values()) {
      if (e.owner !== side) continue;
      if (e.kind === 'worker') pop += 1;
      else if (e.kind === 'unit') pop += UNIT_TYPES[e.type].pop || 0;
    }
    return pop;
  }

  populationCap(side) {
    const mods = this.modifiers(side);
    let cap = 0;
    for (const s of this.settlementsOf(side)) {
      const tier = Math.min(CITY_TIERS.length - 1, s.tier + mods.tier);
      cap += CITY_TIERS[tier].popCap;
      for (const b of this.buildingsOf(side)) {
        if (b.settlementId !== s.id || !b.finished) continue;
        const def = BUILDINGS[b.type];
        if (def.pop) cap += def.pop;
      }
    }
    return cap;
  }

  // ------------------------------------------------------------------- events

  pushEvent(type, text, options = {}) {
    const event = {
      id: `ev${++this.eventSeq}`,
      tick: this.tickCount,
      at: options.at || nowMs(),
      type,
      side: options.side || null,
      text,
      importance: options.importance || 1,
      x: options.x ?? null,
      y: options.y ?? null,
      entities: options.entities || [],
      reason: options.reason || null,
      camera: options.camera || null,
    };
    this.events.push(event);
    if (this.events.length > 400) this.events.splice(0, this.events.length - 400);
    return event;
  }

  markDirty(entity) {
    this.changes.set(entity.id, entity.id);
    this.changeSeq++;
  }

  markRemoved(id) {
    this.changes.delete(id);
    this.removed.add(id);
    this.changeSeq++;
  }

  // --------------------------------------------------------------------- tick

  /** Advance the simulation to the given wall clock time. */
  tickTo(targetMs) {
    if (this.status === 'waiting') return 0;
    if (this.status === 'finished' || this.status === 'cancelled') {
      // Keep the world frozen but still allow idle bookkeeping.
      this.checkIdle();
      return 0;
    }
    // The world follows the wall clock, but only as fast as the clock really
    // ran. A server that was paused for hours continues the match instead of
    // skipping over it.
    const elapsed = this.lastCallAt === undefined ? 0 : Math.max(0, targetMs - this.lastCallAt);
    this.lastCallAt = targetMs;
    const allowance = Math.min(elapsed * CATCHUP_TOLERANCE + 250, MAX_CATCHUP_MS);
    const limit = this.lastTick === undefined
      ? targetMs
      : Math.min(targetMs, this.lastTick + allowance);
    let steps = 0;
    while (this.lastTick === undefined || this.lastTick < limit) {
      const from = this.lastTick === undefined ? limit : this.lastTick;
      const dt = Math.min(DT_MAX, (limit - from) / 1000);
      if (dt <= 0) break;
      this.lastTick = from + dt * 1000;
      this.step(dt);
      steps++;
      if (steps >= MAX_CATCHUP_STEPS) break;
    }
    return steps;
  }

  step(dt) {
    this.tickCount++;
    this.simTime += dt;
    this.rebuildHash();
    this.updateConstruction(dt);
    this.updateProduction(dt);
    this.updateWorkers(dt);
    this.updateUnits(dt);
    this.updateShips(dt);
    this.updateProjectiles(dt);
    this.updateResearch(dt);
    this.updateCapture(dt);
    this.updateUpkeep(dt);
    this.checkIdle();
  }

  rebuildHash() {
    this.hash.clear();
    for (const e of this.entities.values()) {
      if (e.kind === 'unit' || e.kind === 'ship' || e.kind === 'worker') this.hash.insert(e);
    }
  }

  updateUpkeep(dt) {
    for (const side of ['blue', 'red']) {
      const player = this.players[side];
      if (!this.settlementsOf(side).length) continue;
      const food = this.stockOf(side).food;
      const upkeep = this.population(side) * 0.012 * dt;
      if (food < upkeep) {
        // Starvation: units slowly lose health, the simulation keeps its rules honest.
        for (const e of this.entities.values()) {
          if (e.owner !== side) continue;
          if (e.kind === 'unit' || e.kind === 'worker') e.hp = Math.max(1, e.hp - dt * 0.6);
        }
      } else {
        this.spend(side, { food: upkeep });
      }
    }
  }

  // ------------------------------------------------------------- construction

  updateConstruction(dt) {
    for (const site of [...this.entities.values()]) {
      if (site.kind !== 'building' || site.finished) continue;
      const def = BUILDINGS[site.type];
      // Only workers physically standing on the site do the work.
      let builders = 0;
      for (const w of this.workersOf(site.owner)) {
        if (w.state !== 'building' || w.targetBuildingId !== site.id) continue;
        if (Math.hypot(w.x - site.x, w.y - site.y) > 2.2) continue;
        builders++;
      }
      site.siteWorkers = builders;
      if (!builders) continue;
      const rate = (def.size >= 3 ? 0.055 : 0.075) * builders;
      const before = site.progress;
      site.progress = clamp(site.progress + rate * dt, 0, 1);
      // Phase transitions drive the visual construction stages.
      const phase = site.progress < 0.15 ? 'preparing'
        : site.progress < 0.45 ? 'foundation'
          : site.progress < 0.82 ? 'walls' : 'roof';
      if (phase !== site.phase) {
        site.phase = phase;
        this.pushEvent('construction_phase', `${site.type}: faza ${phase}`, { side: site.owner, x: site.x, y: site.y, entities: [site.id], importance: 1 });
      }
      if (before < 1 && site.progress >= 1) this.completeBuilding(site);
    }
  }

  completeBuilding(site) {
    const def = BUILDINGS[site.type];
    site.finished = true;
    site.phase = 'complete';
    site.hp = site.maxHp;
    this.pendingBuilds.delete(site.id);
    this.markBuildingFootprint(site, true);
    this.stats[site.owner].buildingsBuilt++;
    const settlement = this.settlements.get(site.settlementId);
    if (settlement) {
      settlement.tier = Math.max(settlement.tier, tierForBuilding(site.type));
    }
    this.pushEvent('building_completed', `Dokončano: ${def.local}`, {
      side: site.owner, x: site.x, y: site.y, entities: [site.id], importance: 3,
    });
    // A finished farm immediately offers a field to harvest.
    if (site.type === 'farm') {
      site.crop = 0;
      const nodeId = this.nextId('gn');
      this.entities.set(nodeId, {
        id: nodeId, kind: 'node', type: 'field', owner: site.owner,
        x: site.x, y: site.y, z: site.z, hp: NODE_TYPES.field.amount, maxHp: NODE_TYPES.field.amount,
        amount: 0, rate: NODE_TYPES.field.rate, resource: 'food', depleted: false, harvesters: 0, buildingId: site.id,
      });
      site.fieldNodeId = nodeId;
    }
    if (site.type === 'quarry' || site.type === 'mine' || site.type === 'fishing_hut') {
      const nodeType = def.node;
      const nodeId = this.nextId('gn');
      const def2 = NODE_TYPES[nodeType];
      this.entities.set(nodeId, {
        id: nodeId, kind: 'node', type: nodeType, owner: site.owner,
        x: site.x, y: site.y, z: site.z, hp: def2.amount, maxHp: def2.amount,
        amount: def2.amount, rate: def2.rate, resource: def2.resource, depleted: false,
        harvesters: 0, buildingId: site.id,
      });
      site.nodeId = nodeId;
    }
  }

  // --------------------------------------------------------------- production

  updateProduction(dt) {
    for (const b of this.buildingsOf('blue').concat(this.buildingsOf('red'))) {
      if (!b.finished) continue;
      const def = BUILDINGS[b.type];
      if (!b.queue.length) continue;
      const job = b.queue[0];
      const isShip = def.ships && def.ships.includes(job.type);
      const unitDef = isShip ? SHIP_TYPES[job.type] : UNIT_TYPES[job.type];
      if (!unitDef) { b.queue.shift(); continue; }
      job.progress = (job.progress || 0) + dt / job.duration;
      if (job.progress >= 1) {
        b.queue.shift();
        const spot = this.findSpawnSpot(b, isShip);
        if (spot) {
          const created = isShip
            ? this.createShip(b.owner, job.type, spot.x, spot.y, b.settlementId)
            : this.createUnit(b.owner, job.type, spot.x, spot.y, b.settlementId);
          created.facing = b.owner === 'blue' ? 0 : Math.PI;
          if (b.rally) {
            created.order = { type: 'move', x: b.rally.x, y: b.rally.y };
            created.path = null;
          }
        }
        this.pushEvent('unit_trained', `${unitDef.local} je usposobljen`, {
          side: b.owner, x: b.x, y: b.y, entities: b.queue.map(() => b.id), importance: 1,
        });
      }
    }
  }

  findSpawnSpot(building, isShip) {
    const mode = isShip ? NAV_MODE.WATER : NAV_MODE.LAND;
    const def = BUILDINGS[building.type];
    const size = def.size || 1;
    for (let radius = 1; radius < 14; radius++) {
      for (let dy = -radius; dy <= radius; dy++) {
        for (let dx = -radius; dx <= radius; dx++) {
          if (Math.max(Math.abs(dx), Math.abs(dy)) !== radius) continue;
          const x = Math.floor(building.x) + dx;
          const y = Math.floor(building.y) + dy;
          if (!this.nav.passable(x, y, mode)) continue;
          if (!isShip) {
            let occupied = false;
            for (const e of this.entities.values()) {
              if ((e.kind === 'unit' || e.kind === 'worker') && Math.abs(e.x - x) < 0.6 && Math.abs(e.y - y) < 0.6) { occupied = true; break; }
            }
            if (occupied) continue;
          }
          return { x: x + 0.5, y: y + 0.5 };
        }
      }
    }
    return null;
  }

  // ----------------------------------------------------------------- research

  updateResearch(dt) {
    for (const side of ['blue', 'red']) {
      const player = this.players[side];
      const current = player.research.current;
      if (!current) continue;
      current.progress += dt / current.duration;
      if (current.progress >= 1) {
        player.research.done.push(current.techId);
        player.research.current = null;
        this.stats[side].researchDone++;
        this.pushEvent('research_completed', `Raziskovanje končano: ${TECHNOLOGIES[current.techId].local}`, {
          side, importance: 4,
        });
      }
    }
  }

  // ------------------------------------------------------------------ workers

  updateWorkers(dt) {
    for (const worker of this.workersOf('blue').concat(this.workersOf('red'))) {
      if (worker.hp <= 0) { this.killEntity(worker); continue; }
      worker.stateTime += dt;
      switch (worker.state) {
        case 'idle': this.workerIdle(worker); break;
        case 'moving': this.workerMoving(worker, dt); break;
        case 'gathering': this.workerGathering(worker, dt); break;
        case 'delivering': this.workerDelivering(worker, dt); break;
        case 'building': this.workerBuilding(worker, dt); break;
        case 'repairing': this.workerRepairing(worker, dt); break;
        case 'boarding': this.workerBoarding(worker, dt); break;
        default: worker.state = 'idle'; break;
      }
      worker.z = heightAt(this.world, worker.x, worker.y);
      this.markDirty(worker);
    }
  }

  workerIdle(worker) {
    if (worker.task === 'repair') {
      // A worker sent to repair walks to the damaged building and mends it.
      const site = worker.targetBuildingId ? this.entities.get(worker.targetBuildingId) : null;
      if (site && site.owner === worker.owner && site.hp < site.maxHp) {
        worker.state = 'repairing';
        worker.path = null;
        return;
      }
      worker.task = 'idle';
      worker.targetBuildingId = null;
      return;
    }
    if (worker.task === 'build') {
      // Workers assigned to construction walk to their site and work there.
      const site = worker.targetBuildingId
        ? this.entities.get(worker.targetBuildingId)
        : this.findConstructionSite(worker);
      if (site && !site.finished) {
        worker.state = 'building';
        worker.targetBuildingId = site.id;
        worker.path = null;
        return;
      }
      worker.targetBuildingId = null;
      worker.task = 'idle';
      return;
    }
    if (worker.task === 'idle' || !worker.task) {
      // Free workers only join a site when the order explicitly asked for it.
      if (worker.targetBuildingId) {
        const site = this.entities.get(worker.targetBuildingId);
        if (site && !site.finished) {
          worker.state = 'building';
          worker.path = null;
          return;
        }
        worker.targetBuildingId = null;
      }
      return;
    }
    if (worker.carry && worker.carry.amount > 0) {
      const depot = this.findDepot(worker);
      if (depot) {
        worker.state = 'delivering';
        worker.targetBuildingId = depot.id;
        worker.path = null;
        return;
      }
    }
    const node = this.findNodeForTask(worker);
    if (!node) return;
    worker.state = 'moving';
    worker.targetNodeId = node.id;
    worker.path = null;
  }

  /** Send nearby free workers to a construction site. */
  assignBuilders(site, limit = 3) {
    const candidates = this.workersOf(site.owner)
      .filter((w) => w.task === 'idle' && !w.targetBuildingId)
      .sort((a, b) => Math.hypot(a.x - site.x, a.y - site.y) - Math.hypot(b.x - site.x, b.y - site.y));
    let assigned = 0;
    for (const worker of candidates) {
      if (assigned >= limit) break;
      worker.task = 'build';
      worker.targetBuildingId = site.id;
      worker.state = 'idle';
      worker.path = null;
      assigned++;
    }
    return assigned;
  }

  /** Nearest unfinished construction site of the same owner. */
  findConstructionSite(worker) {
    let best = null;
    let bestDistance = Infinity;
    for (const id of this.pendingBuilds) {
      const site = this.entities.get(id);
      if (!site || site.owner !== worker.owner || site.finished) continue;
      const d = Math.hypot(site.x - worker.x, site.y - worker.y);
      if (d < bestDistance) { bestDistance = d; best = site; }
    }
    return best;
  }

  /** The closest damaged building of the same owner. */
  findDamagedBuilding(worker) {
    let best = null;
    let bestDistance = Infinity;
    for (const e of this.entities.values()) {
      if (e.kind !== 'building' || e.owner !== worker.owner) continue;
      if (e.hp >= e.maxHp) continue;
      const d = Math.hypot(e.x - worker.x, e.y - worker.y);
      if (d < bestDistance) { bestDistance = d; best = e; }
    }
    return best;
  }

  findNodeForTask(worker) {
    const settlement = this.settlements.get(worker.homeSettlement);
    const origin = settlement ? { x: settlement.x, y: settlement.y } : { x: worker.x, y: worker.y };
    const wanted = worker.task;
    let best = null;
    let bestDist = Infinity;
    for (const e of this.entities.values()) {
      if (e.kind !== 'node') continue;
      if (e.amount <= 0) continue;
      if (e.owner && e.owner !== worker.owner) continue;
      if (!this.nodeMatchesTask(e, wanted)) continue;
      const d = Math.hypot(e.x - origin.x, e.y - origin.y);
      if (d >= bestDist) continue;
      bestDist = d;
      best = e;
    }
    return best;
  }

  nodeMatchesTask(node, task) {
    if (task === 'wood') return node.type === 'tree';
    if (task === 'stone') return node.type === 'stone_node';
    if (task === 'gold') return node.type === 'gold_node';
    if (task === 'iron') return node.type === 'iron_node';
    if (task === 'food') return node.type === 'field' || node.type === 'grass' || node.type === 'olive';
    if (task === 'fish') return node.type === 'fish';
    return false;
  }

  workerMoving(worker, dt) {
    const node = this.entities.get(worker.targetNodeId);
    if (!node || node.amount <= 0) { worker.state = 'idle'; worker.targetNodeId = null; return; }
    const arrived = this.advanceAlongPath(worker, dt, NAV_MODE.LAND, node.x, node.y, 1.1);
    if (arrived) {
      worker.state = 'gathering';
      worker.stateTime = 0;
    }
  }

  workerGathering(worker, dt) {
    const node = this.entities.get(worker.targetNodeId);
    if (!node || node.amount <= 0) {
      worker.carry = null;
      worker.state = 'idle';
      worker.targetNodeId = null;
      return;
    }
    const distance = Math.hypot(node.x - worker.x, node.y - worker.y);
    const reach = node.type === 'fish' ? 1.6 : 1.2;
    if (distance > reach) {
      worker.state = 'moving';
      worker.path = null;
      return;
    }
    const mods = this.modifiers(worker.owner);
    let rate = node.rate;
    if (node.resource === 'wood') rate *= mods.woodRate;
    else if (node.resource === 'stone') rate *= mods.stoneRate;
    else if (node.resource === 'gold' || node.resource === 'iron') rate *= mods.metalRate;
    else if (node.resource === 'food') rate *= mods.foodRate;
    const gather = Math.min(rate * dt, node.amount, (worker.carryCapacity - (worker.carry?.amount || 0)));
    node.amount -= gather;
    node.hp = node.amount;
    worker.carry = worker.carry || { type: node.resource, amount: 0 };
    worker.carry.amount += gather;
    worker.carry.type = node.resource;
    this.stats[worker.owner].gathered[node.resource] += gather;
    if (node.amount <= 0) {
      node.depleted = true;
      worker.carry = worker.carry && worker.carry.amount > 0 ? worker.carry : null;
      worker.state = 'idle';
      worker.targetNodeId = null;
    } else if (worker.carry.amount >= worker.carryCapacity - 1e-6) {
      worker.state = 'idle';
      worker.targetNodeId = null;
    }
  }

  workerDelivering(worker, dt) {
    const depot = this.entities.get(worker.targetBuildingId);
    if (!depot || !depot.stock) {
      worker.carry = null;
      worker.state = 'idle';
      return;
    }
    const arrived = this.advanceAlongPath(worker, dt, NAV_MODE.LAND, depot.x, depot.y, 1.2);
    if (arrived) {
      const carry = worker.carry;
      if (carry && carry.amount > 0) {
        depot.stock[carry.type] = (depot.stock[carry.type] || 0) + carry.amount;
        worker.carry = null;
      }
      worker.state = 'idle';
      worker.targetNodeId = null;
    }
  }

  workerBuilding(worker, dt) {
    const site = this.entities.get(worker.targetBuildingId);
    if (!site || site.finished) {
      worker.state = 'idle';
      worker.targetBuildingId = null;
      return;
    }
    // Workers walk to the site; the construction itself advances in updateConstruction.
    const arrived = this.advanceAlongPath(worker, dt, NAV_MODE.LAND, site.x, site.y, 1.6);
    if (!arrived) return;
    worker.state = 'building';
    worker.stateTime = 0;
  }

  workerRepairing(worker, dt) {
    const building = this.entities.get(worker.targetBuildingId);
    if (!building || building.hp >= building.maxHp) {
      worker.state = 'idle';
      worker.task = 'idle';
      worker.targetBuildingId = null;
      return;
    }
    const arrived = this.advanceAlongPath(worker, dt, NAV_MODE.LAND, building.x, building.y, 1.6);
    if (!arrived) return;
    building.hp = Math.min(building.maxHp, building.hp + REPAIR_RATE * dt);
    this.markDirty(building);
    if (building.hp >= building.maxHp) {
      worker.state = 'idle';
      worker.task = 'idle';
      worker.targetBuildingId = null;
    }
  }

  workerBoarding(worker, dt) {
    const ship = this.entities.get(worker.targetShipId);
    if (!ship) { worker.state = 'idle'; return; }
    const arrived = this.advanceAlongPath(worker, dt, NAV_MODE.LAND, ship.x, ship.y + 1.2, 1.2);
    if (arrived) {
      if (ship.cargo.length < ship.cargoCapacity) {
        ship.cargo.push(worker.id);
        worker.cargoOf = ship.id;
        worker.state = 'aboard';
        worker.path = null;
      } else {
        worker.state = 'idle';
      }
    }
  }

  findDepot(worker) {
    const depots = this.depotsOf(worker.owner);
    if (!depots.length) return null;
    let best = null;
    let bestDist = Infinity;
    for (const depot of depots) {
      const d = Math.hypot(depot.x - worker.x, depot.y - worker.y);
      if (d < bestDist) { bestDist = d; best = depot; }
    }
    return best;
  }

  // ------------------------------------------------------------ military units

  updateUnits(dt) {
    for (const side of ['blue', 'red']) {
      for (const unit of this.unitsOf(side)) {
        if (unit.kind === 'ship') continue; // ships run their own order loop
        if (unit.hp <= 0) { this.killEntity(unit); continue; }
        unit.stateTime += dt;
        if (unit.cooldown > 0) unit.cooldown -= dt;
        this.runOrder(unit, dt);
        unit.z = heightAt(this.world, unit.x, unit.y);
        this.markDirty(unit);
      }
    }
  }

  runOrder(unit, dt) {
    const order = unit.order;
    if (!order) {
      if (unit.state === 'attacking') unit.state = 'idle';
      return;
    }
    switch (order.type) {
      case 'move': {
        const arrived = this.advanceAlongPath(unit, dt, NAV_MODE.LAND, order.x, order.y, 0.8);
        if (arrived) { unit.order = null; unit.path = null; unit.state = 'idle'; }
        break;
      }
      case 'attackMove': {
        const target = this.acquireTarget(unit, order.targetId, 11);
        if (target) {
          unit.targetId = target.id;
          this.engage(unit, target, dt);
          break;
        }
        const arrived = this.advanceAlongPath(unit, dt, NAV_MODE.LAND, order.x, order.y, 0.8);
        if (arrived) { unit.order = { ...order, type: 'move' }; unit.path = null; }
        break;
      }
      case 'attack': {
        const target = this.entities.get(unit.targetId) || this.entities.get(order.targetId);
        if (!target || target.hp <= 0) {
          unit.order = null;
          unit.targetId = null;
          unit.state = 'idle';
          break;
        }
        const def = UNIT_TYPES[unit.type];
        const distance = Math.hypot(target.x - unit.x, target.y - unit.y);
        if (distance > def.range + 0.4) {
          this.advanceTowards(unit, dt, target.x, target.y);
        } else {
          this.engage(unit, target, dt);
        }
        break;
      }
      case 'hold': {
        const target = this.acquireTarget(unit, null, UNIT_TYPES[unit.type].range + 1.5);
        if (target) { unit.targetId = target.id; this.engage(unit, target, dt); }
        else unit.state = 'holding';
        break;
      }
      case 'patrol': {
        const target = this.acquireTarget(unit, null, UNIT_TYPES[unit.type].range + 2);
        if (target) { unit.targetId = target.id; this.engage(unit, target, dt); break; }
        const arrived = this.advanceAlongPath(unit, dt, NAV_MODE.LAND, order.x, order.y, 1.0);
        if (arrived) {
          const from = order.from || { x: unit.x, y: unit.y };
          order.x = from.x; order.y = from.y; order.from = { x: order.x, y: order.y };
          order.from = { x: unit.x, y: unit.y };
          order.x = from.x; order.y = from.y;
          unit.path = null;
          unit.state = 'idle';
        }
        break;
      }
      case 'retreat': {
        const arrived = this.advanceAlongPath(unit, dt, NAV_MODE.LAND, order.x, order.y, 0.8);
        if (arrived) { unit.order = null; unit.state = 'idle'; }
        break;
      }
      case 'board': {
        const ship = this.entities.get(order.shipId);
        if (!ship || ship.hp <= 0) {
          unit.order = null;
          unit.state = 'idle';
          break;
        }
        if (ship.cargo.length >= ship.cargoCapacity) {
          unit.order = null;
          unit.state = 'idle';
          this.pushEvent('boarding_rejected', 'Ladja je polna', { side: unit.owner, x: unit.x, y: unit.y, importance: 1 });
          break;
        }
        const spot = this.boardingSpot(ship);
        const arrived = this.advanceAlongPath(unit, dt, NAV_MODE.LAND, spot.x, spot.y, 1.0);
        if (arrived) {
          ship.cargo.push(unit.id);
          unit.cargoOf = ship.id;
          unit.state = 'aboard';
          unit.order = null;
          unit.path = null;
          this.pushEvent('unit_boarded', `${UNIT_TYPES[unit.type].local} je vkrcan`, {
            side: unit.owner, x: ship.x, y: ship.y, entities: [unit.id, ship.id], importance: 1,
          });
        }
        break;
      }
      default:
        unit.order = null;
        break;
    }
  }

  /** Closest walkable land cell next to a ship - the place where troops embark. */
  boardingSpot(ship) {
    const sx = Math.floor(ship.x);
    const sy = Math.floor(ship.y);
    for (let radius = 1; radius <= 4; radius++) {
      let best = null;
      for (let dy = -radius; dy <= radius; dy++) {
        for (let dx = -radius; dx <= radius; dx++) {
          if (Math.max(Math.abs(dx), Math.abs(dy)) !== radius) continue;
          const x = sx + dx;
          const y = sy + dy;
          if (!this.nav.inside(x, y)) continue;
          if (!this.nav.passable(x, y, NAV_MODE.LAND)) continue;
          const d = Math.hypot(x + 0.5 - ship.x, y + 0.5 - ship.y);
          if (!best || d < best.d) best = { x: x + 0.5, y: y + 0.5, d };
        }
      }
      if (best) return { x: best.x, y: best.y };
    }
    return { x: ship.x, y: ship.y };
  }

  acquireTarget(unit, preferredId, radius) {
    if (preferredId) {
      const preferred = this.entities.get(preferredId);
      if (preferred && preferred.hp > 0 && preferred.owner !== unit.owner) return preferred;
    }
    const def = UNIT_TYPES[unit.type];
    const searchRadius = radius ?? (def.range + 2.5);
    let best = null;
    let bestDist = Infinity;
    const candidates = this.hash.query(unit.x, unit.y, searchRadius + 2);
    for (const e of candidates) {
      if (e.owner === unit.owner || e.hp <= 0) continue;
      if (e.kind !== 'unit' && e.kind !== 'ship') continue;
      const d = Math.hypot(e.x - unit.x, e.y - unit.y);
      if (d > searchRadius) continue;
      if (d < bestDist) { bestDist = d; best = e; }
    }
    return best;
  }

  engage(unit, target, dt) {
    const def = UNIT_TYPES[unit.type];
    const distance = Math.hypot(target.x - unit.x, target.y - unit.y);
    if (distance > def.range + 0.4) return;
    unit.state = 'attacking';
    unit.facing = Math.atan2(target.y - unit.y, target.x - unit.x);
    if (unit.cooldown > 0) return;
    const mods = this.modifiers(unit.owner);
    const cooldown = def.cooldown * mods.cooldown;
    unit.cooldown = cooldown;
    const windup = def.projectile ? 0.55 : 0.35;
    unit.attackPhase = { at: this.simTime + windup, targetId: target.id, damage: def.attack };
    unit.pendingStrike = { targetId: target.id, damage: def.attack, damageType: def.damage };
  }

  /** Resolve a strike that was queued when the attack started. */
  resolveStrike(unit) {
    const strike = unit.pendingStrike;
    if (!strike) return;
    unit.pendingStrike = null;
    const target = this.entities.get(strike.targetId);
    if (!target || target.hp <= 0) return;
    const def = UNIT_TYPES[unit.type];
    if (def.projectile) {
      const speed = def.projectile === 'arrow' ? 26 : 16;
      const projectile = {
        id: this.nextId('p'), kind: 'projectile', type: def.projectile, owner: unit.owner,
        x: unit.x, y: unit.y, z: unit.z + 0.9,
        targetId: target.id,
        sx: unit.x, sy: unit.y,
        speed, damage: strike.damage, damageType: strike.damageType,
        attackerType: unit.type,
        alive: true, arc: def.projectile === 'stone' ? 1 : 0,
      };
      this.entities.set(projectile.id, projectile);
      this.markDirty(projectile);
      return;
    }
    this.applyDamage(target, strike.damage, strike.damageType, unit);
  }

  applyDamage(target, amount, damageType, attacker) {
    const def = target.kind === 'building' ? { armor: 0.25 } : (UNIT_TYPES[target.type] || SHIP_TYPES[target.type] || { armor: 0.2 });
    const type = damageType || 'blunt';
    let dealt = amount;
    if (target.kind === 'unit' || target.kind === 'ship') {
      const armorMult = type === 'piercing' ? 0.35 : type === 'slashing' ? 0.55 : type === 'siege' ? 0.15 : 0.75;
      dealt = amount * (1 - (def.armor || 0.2) * armorMult);
      const bonus = UNIT_TYPES[attacker?.type]?.bonus;
      if (bonus && bonus[target.type]) dealt *= bonus[target.type];
      if (target.kind === 'ship') dealt *= 1.25;
    } else if (target.kind === 'building') {
      const buildingArmor = target.type === 'wall' || target.type === 'gate' ? 0.55 : 0.2;
      const armorMult = type === 'siege' ? 0.15 : type === 'piercing' ? 0.4 : 0.6;
      dealt = amount * (1 - buildingArmor * armorMult);
      const attackerDef = UNIT_TYPES[attacker?.type];
      if (attackerDef && attackerDef.bonus && attackerDef.bonus.building) dealt *= attackerDef.bonus.building;
    }
    const mods = attacker ? this.modifiers(attacker.owner) : null;
    if (mods) dealt *= mods.damage * (type === 'siege' ? mods.siege : 1);
    target.hp -= dealt;
    target.lastHitAt = this.simTime;
    if (attacker && attacker.owner) this.stats[attacker.owner].kills += 0;
    if (target.hp <= 0) this.killEntity(target, attacker);
    this.markDirty(target);
    return dealt;
  }

  killEntity(entity, attacker) {
    if (entity.kind === 'node') return;
    if (entity.kind === 'building') {
      this.destroyBuilding(entity, attacker);
      return;
    }
    if (attacker && attacker.owner && attacker.owner !== entity.owner) {
      this.stats[attacker.owner].kills++;
    }
    if (entity.owner) {
      this.stats[entity.owner].losses++;
      if (entity.kind === 'ship') this.stats[entity.owner].shipsSunk++;
    }
    // Passengers die with their transport.
    if (entity.kind === 'ship' && entity.cargo) {
      for (const id of entity.cargo) {
        const passenger = this.entities.get(id);
        if (passenger) this.killEntity(passenger, attacker);
      }
    }
    this.entities.delete(entity.id);
    this.markRemoved(entity.id);
    const label = entity.kind === 'ship'
      ? (SHIP_TYPES[entity.type]?.local || entity.type)
      : (UNIT_TYPES[entity.type]?.local || entity.type);
    this.pushEvent('entity_destroyed', `${label} je uničen`, {
      side: entity.owner, x: entity.x, y: entity.y, entities: [entity.id], importance: 2,
    });
  }

  destroyBuilding(building, attacker) {
    this.entities.delete(building.id);
    this.markRemoved(building.id);
    this.pendingBuilds.delete(building.id);
    this.markBuildingFootprint(building, false);
    this.stats[building.owner].buildingsLost++;
    if (attacker && attacker.owner && attacker.owner !== building.owner) {
      this.stats[attacker.owner].kills += 0;
    }
    this.pushEvent('building_destroyed', `Zrušeno: ${BUILDINGS[building.type].local}`, {
      side: building.owner, x: building.x, y: building.y, entities: [building.id], importance: 4,
    });
    if (building.capital) {
      const settlement = this.settlements.get(building.settlementId);
      if (settlement) settlement.centerId = null;
    }
  }

  // -------------------------------------------------------------------- ships

  updateShips(dt) {
    for (const side of ['blue', 'red']) {
      for (const ship of this.unitsOf(side)) {
        if (ship.kind !== 'ship') continue;
        if (ship.hp <= 0) { this.killEntity(ship); continue; }
        ship.stateTime += dt;
        if (ship.cooldown > 0) ship.cooldown -= dt;
        const order = ship.order;
        if (order) {
          if (order.type === 'sail') {
            const arrived = this.advanceAlongPath(ship, dt, NAV_MODE.WATER, order.x, order.y, 1.2);
            if (arrived) { ship.order = null; ship.path = null; ship.state = 'idle'; }
          } else if (order.type === 'navalAttack') {
            const target = this.entities.get(ship.targetId);
            if (!target || target.hp <= 0) { ship.order = null; ship.state = 'idle'; }
            else {
              const def = SHIP_TYPES[ship.type];
              const distance = Math.hypot(target.x - ship.x, target.y - ship.y);
              if (distance > def.range) this.advanceTowards(ship, dt, target.x, target.y, NAV_MODE.WATER);
              else {
                ship.state = 'attacking';
                ship.facing = Math.atan2(target.y - ship.y, target.x - ship.x);
                if (ship.cooldown <= 0) {
                  ship.cooldown = def.cooldown;
                  const damage = def.attack;
                  const mods = this.modifiers(ship.owner);
                  target.hp -= damage * mods.damage;
                  this.pushEvent('naval_strike', `${SHIP_TYPES[ship.type].local} zadane poškodbe`, {
                    side: ship.owner, x: ship.x, y: ship.y, importance: 2,
                  });
                  if (target.hp <= 0) this.killEntity(target, ship);
                  this.markDirty(target);
                }
              }
            }
          } else if (order.type === 'disembark') {
            if (ship.cargo.length === 0) { ship.order = null; }
            else {
              // First sail to the requested landing point.
              const landing = this.landingWater(order.x, order.y);
              const distance = Math.hypot(ship.x - landing.x, ship.y - landing.y);
              if (distance > 2.5) {
                const reached = this.advanceAlongPath(ship, dt, NAV_MODE.WATER, landing.x, landing.y, 1.5);
                if (!reached) break;
              }
              const unit = this.entities.get(ship.cargo[0]);
              if (!unit) { ship.cargo.shift(); break; }
              const spot = this.findDisembarkSpot(ship, order.x, order.y);
              if (!spot) { ship.order = null; break; }
              unit.x = spot.x;
              unit.y = spot.y;
              unit.z = heightAt(this.world, spot.x, spot.y);
              unit.cargoOf = null;
              unit.state = 'idle';
              unit.order = null;
              unit.path = null;
              ship.cargo.shift();
              this.markDirty(unit);
              this.pushEvent('unit_disembarked', `${UNIT_TYPES[unit.type].local} je izkrcan`, {
                side: ship.owner, x: spot.x, y: spot.y, entities: [unit.id, ship.id], importance: 2,
              });
              if (ship.cargo.length === 0) ship.order = null;
            }
          }
        }
        this.markDirty(ship);
      }
    }
  }

  /** Nearest navigable water cell to a requested landing coordinate. */
  landingWater(x, y) {
    const cx = Math.floor(x);
    const cy = Math.floor(y);
    if (this.nav.inside(cx, cy) && this.nav.passable(cx, cy, NAV_MODE.WATER)) {
      return { x: cx + 0.5, y: cy + 0.5 };
    }
    for (let radius = 1; radius <= 12; radius++) {
      for (let dy = -radius; dy <= radius; dy++) {
        for (let dx = -radius; dx <= radius; dx++) {
          if (Math.max(Math.abs(dx), Math.abs(dy)) !== radius) continue;
          const nx = cx + dx;
          const ny = cy + dy;
          if (!this.nav.inside(nx, ny)) continue;
          if (!this.nav.passable(nx, ny, NAV_MODE.WATER)) continue;
          return { x: nx + 0.5, y: ny + 0.5 };
        }
      }
    }
    return { x, y };
  }

  findDisembarkSpot(ship, x, y) {
    for (let radius = 1; radius < 6; radius++) {
      for (let dy = -radius; dy <= radius; dy++) {
        for (let dx = -radius; dx <= radius; dx++) {
          const cx = Math.floor(ship.x) + dx;
          const cy = Math.floor(ship.y) + dy;
          if (!this.nav.passable(cx, cy, NAV_MODE.LAND)) continue;
          const d = Math.hypot(cx + 0.5 - x, cy + 0.5 - y);
          if (d < 4) return { x: cx + 0.5, y: cy + 0.5 };
        }
      }
    }
    return null;
  }

  // -------------------------------------------------------------- projectiles

  updateProjectiles(dt) {
    for (const p of [...this.entities.values()]) {
      if (p.kind !== 'projectile') continue;
      const target = this.entities.get(p.targetId);
      const tx = target ? target.x : p.tx ?? p.sx;
      const ty = target ? target.y : p.ty ?? p.sy;
      const dx = tx - p.x;
      const dy = ty - p.y;
      const dist = Math.hypot(dx, dy);
      const step = p.speed * dt;
      if (dist <= step) {
        if (target && target.hp > 0) this.applyDamage(target, p.damage, p.damageType, { owner: p.owner, type: p.attackerType || 'archer' });
        this.entities.delete(p.id);
        this.markRemoved(p.id);
        continue;
      }
      p.x += (dx / dist) * step;
      p.y += (dy / dist) * step;
      p.z = heightAt(this.world, p.x, p.y) + 0.9;
      this.markDirty(p);
    }
    // Strikes that were queued before this tick resolve now.
    for (const side of ['blue', 'red']) {
      for (const unit of this.unitsOf(side)) {
        if (unit.attackPhase && unit.attackPhase.at <= this.simTime) {
          unit.attackPhase = null;
          this.resolveStrike(unit);
        }
      }
    }
  }

  // ------------------------------------------------------------------ capture

  updateCapture(dt) {
    for (const settlement of this.settlements.values()) {
      if (!settlement.owner) continue;
      const center = settlement.centerId ? this.entities.get(settlement.centerId) : null;
      if (!center) {
        // No city centre means the settlement has been overrun.
        continue;
      }
      let attackers = 0;
      let defenders = 0;
      const near = this.hash.query(center.x, center.y, 4);
      for (const e of near) {
        if (e.kind !== 'unit') continue;
        if (Math.hypot(e.x - center.x, e.y - center.y) > 4) continue;
        if (e.owner === settlement.owner) defenders++;
        else attackers++;
      }
      if (attackers > 0 && defenders === 0) {
        settlement.captureProgress = clamp(settlement.captureProgress + (dt / MATCH_RULES.captureSeconds) * 100, 0, 100);
        settlement.captureBy = attackers > 0 ? this.dominantAttacker(near, settlement.owner) : null;
        if (settlement.captureProgress >= 100) {
          this.captureSettlement(settlement, settlement.captureBy);
        }
      } else if (attackers === 0) {
        settlement.captureProgress = Math.max(0, settlement.captureProgress - dt * 12);
        if (settlement.captureProgress === 0) settlement.captureBy = null;
      }
    }
  }

  dominantAttacker(near, defenderSide) {
    const counts = { blue: 0, red: 0 };
    for (const e of near) {
      if (e.kind !== 'unit') continue;
      if (e.owner === defenderSide) continue;
      counts[e.owner] = (counts[e.owner] || 0) + 1;
    }
    if (counts.blue > counts.red) return 'blue';
    if (counts.red > counts.blue) return 'red';
    return null;
  }

  captureSettlement(settlement, side) {
    if (!side || side === settlement.owner) return;
    const previous = settlement.owner;
    settlement.owner = side;
    settlement.captureProgress = 0;
    settlement.captureBy = null;
    this.stats[side].settlementsTaken++;
    // Buildings change hands, the city centre is rebuilt for the new owner.
    for (const e of this.entities.values()) {
      if (e.kind === 'building' && e.settlementId === settlement.id) {
        e.owner = side;
        this.markDirty(e);
      }
    }
    const center = this.entities.get(settlement.centerId);
    if (center) {
      center.owner = side;
      center.hp = center.maxHp;
      this.markDirty(center);
    }
    // New workers arrive with the new owners.
    for (let i = 0; i < 3; i++) {
      const angle = (i / 3) * Math.PI * 2;
      const worker = this.createWorker(side, settlement.x + Math.cos(angle) * 1.6, settlement.y + Math.sin(angle) * 1.6, settlement.id);
      worker.task = 'idle';
    }
    this.pushEvent('settlement_captured', `${settlement.local} je pod nadzorom ${CIVILIZATIONS[side].local}`, {
      side, x: settlement.x, y: settlement.y, importance: 6,
    });
    if (settlement.capital && previous) {
      this.finish(side, `prestolnica ${settlement.local} je padla`);
    }
  }

  finish(winner, reason) {
    if (this.status === 'finished') return;
    this.status = 'finished';
    this.winner = winner;
    this.winReason = reason;
    this.pushEvent('match_finished', `Bitka je končana: ${CIVILIZATIONS[winner]?.local || winner} — ${reason}`, {
      side: winner, importance: 10,
    });
  }

  // ------------------------------------------------------------------- idle

  /**
   * The inactivity rule counts the clock of the game and not the clock of
   * the wall: a slow server must not punish an agent that keeps playing.
   */
  checkIdle() {
    if (this.status !== 'running') return;
    for (const side of ['blue', 'red']) {
      const player = this.players[side];
      if (!player.connected || player.kicked) continue;
      const idleFor = (this.simTime - player.lastActionAt) * 1000;
      if (idleFor > MATCH_RULES.idleLimitMs) {
        player.kicked = true;
        player.connected = false;
        this.pushEvent('player_kicked', `${player.name} je izključen zaradi 60 sekund nedejavnosti`, {
          side, importance: 8,
        });
        const other = side === 'blue' ? 'red' : 'blue';
        if (this.players[other].connected && !this.players[other].kicked) {
          this.finish(other, 'nasprotnik je bil izključen zaradi nedejavnosti');
        } else {
          this.status = 'finished';
          this.winner = null;
          this.winReason = 'oba agenta sta bila izključena zaradi nedejavnosti';
          this.pushEvent('match_finished', 'Bitka se je končala brez zmagovalca.', { importance: 10 });
        }
      }
    }
  }

  // ---------------------------------------------------------------- movement

  /** Advance an entity along its path. Returns true when the goal is reached. */
  advanceAlongPath(entity, dt, mode, goalX, goalY, tolerance) {
    if (!entity.path || entity.pathIndex >= entity.path.length) {
      const direct = this.tryDirectStep(entity, dt, mode, goalX, goalY, tolerance);
      if (direct) return true;
      this.computePath(entity, mode, goalX, goalY);
      if (!entity.path || entity.pathIndex >= entity.path.length) {
        // unreachable: try to walk straight to the goal as a last resort
        return this.tryDirectStep(entity, dt, mode, goalX, goalY, tolerance, true);
      }
    }
    const waypoint = entity.path[entity.pathIndex];
    const dx = waypoint.x + 0.5 - entity.x;
    const dy = waypoint.y + 0.5 - entity.y;
    const distance = Math.hypot(dx, dy);
    if (distance < 0.28) {
      entity.pathIndex++;
      if (entity.pathIndex >= entity.path.length) {
        entity.path = null;
        entity.pathIndex = 0;
        return true;
      }
      return false;
    }
    const speed = this.effectiveSpeed(entity, mode);
    const step = Math.min(speed * dt, distance);
    entity.x += (dx / distance) * step;
    entity.y += (dy / distance) * step;
    entity.facing = Math.atan2(dy, dx);
    this.detectStuck(entity, dt);
    return false;
  }

  tryDirectStep(entity, dt, mode, goalX, goalY, tolerance, force = false) {
    const dx = goalX - entity.x;
    const dy = goalY - entity.y;
    const distance = Math.hypot(dx, dy);
    if (distance <= tolerance) return true;
    const step = Math.min(this.effectiveSpeed(entity, mode) * dt, distance);
    const nx = entity.x + (dx / distance) * step;
    const ny = entity.y + (dy / distance) * step;
    if (!force && !this.nav.passable(Math.floor(nx), Math.floor(ny), mode)) return false;
    entity.x = nx;
    entity.y = ny;
    entity.facing = Math.atan2(dy, dx);
    return false;
  }

  effectiveSpeed(entity, mode) {
    let speed = entity.speed || 3;
    if (mode === NAV_MODE.LAND) {
      const slope = slopeAt(this.world, entity.x, entity.y);
      speed *= Math.max(0.45, 1 - slope * 0.35);
      if (entity.kind === 'worker' && entity.carry && entity.carry.amount > 0) speed *= 0.85;
      if (entity.groupId) {
        const mods = this.modifiers(entity.owner);
        speed *= mods.formation;
      }
    }
    return speed;
  }

  computePath(entity, mode, goalX, goalY) {
    const start = { x: Math.floor(entity.x), y: Math.floor(entity.y) };
    const goals = [{ x: Math.floor(goalX), y: Math.floor(goalY) }];
    let path = this.nav.findPath(start, goals, mode);
    if (!path) {
      const relaxed = this.nav.nearestPassable(Math.floor(goalX), Math.floor(goalY), mode, 8);
      if (relaxed) path = this.nav.findPath(start, [relaxed], mode);
    }
    if (!path) {
      entity.path = null;
      entity.pathIndex = 0;
      entity.unreachable = true;
      return;
    }
    entity.unreachable = false;
    entity.path = this.smoothPath(entity, path, mode);
    entity.pathIndex = 0;
  }

  smoothPath(entity, path, mode) {
    if (path.length < 3) return path;
    const out = [];
    let anchor = 0;
    for (let i = 2; i < path.length; i++) {
      if (!this.hasLineOfSight(path[anchor], path[i], mode)) {
        out.push(path[i - 1]);
        anchor = i - 1;
      }
    }
    out.push(path[path.length - 1]);
    return out;
  }

  hasLineOfSight(a, b, mode) {
    const steps = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) * 2);
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      const x = Math.round(a.x + (b.x - a.x) * t);
      const y = Math.round(a.y + (b.y - a.y) * t);
      if (!this.nav.passable(x, y, mode)) return false;
    }
    return true;
  }

  detectStuck(entity, dt) {
    const moved = Math.hypot(entity.x - entity.lastProgress.x, entity.y - entity.lastProgress.y);
    entity.stuckTime = moved > 0.05 ? 0 : entity.stuckTime + dt;
    if (moved > 0.05) {
      entity.lastProgress.x = entity.x;
      entity.lastProgress.y = entity.y;
    }
    if (entity.stuckTime > 2.5) {
      entity.path = null;
      entity.pathIndex = 0;
      entity.stuckTime = 0;
      // Small sidestep to break symmetrical deadlocks.
      entity.x += (Math.random() - 0.5) * 0.2;
    }
  }

  advanceTowards(entity, dt, goalX, goalY, mode = NAV_MODE.LAND) {
    return this.advanceAlongPath(entity, dt, mode, goalX, goalY, 0.9);
  }

  // ------------------------------------------------------------------ commands

  /** Validate and apply a command. Throws CommandError with a stable code. */
  applyCommand(side, command, at = nowMs()) {
    if (this.status === 'finished' || this.status === 'cancelled') {
      throw new CommandError('MATCH_FINISHED', 'Tekma je končana. Ukazi se zavrnejo.');
    }
    if (this.status !== 'running') {
      throw new CommandError('MATCH_NOT_RUNNING', 'Tekma še ni začela.');
    }
    const player = this.players[side];
    if (!player) throw new CommandError('INVALID_SIDE', 'Neveljavna stran.');
    if (player.kicked) throw new CommandError('PLAYER_KICKED', 'Agent je izključen zaradi nedejavnosti.');
    if (!player.connected) throw new CommandError('NOT_CONNECTED', 'Agent ni povezan.');

    const reason = typeof command?.reason === 'string' ? command.reason.trim() : '';
    if (reason.length < MATCH_RULES.reasonMin || reason.length > MATCH_RULES.reasonMax) {
      throw new CommandError('NEEDS_REASON', `Razlog mora vsebovati ${MATCH_RULES.reasonMin} do ${MATCH_RULES.reasonMax} znakov.`);
    }
    if (containsCode(command)) {
      throw new CommandError('CODE_NOT_ALLOWED', 'Akcija ne sme vsebovati programske kode.');
    }
    player.actionTimes = player.actionTimes.filter((t) => at - t < MATCH_RULES.rateWindowMs);
    if (player.actionTimes.length >= MATCH_RULES.rateLimit) {
      throw new CommandError('RATE_LIMITED', `Največ ${MATCH_RULES.rateLimit} potez na ${MATCH_RULES.rateWindowMs / 1000} sekund.`);
    }

    const type = command?.type;
    const handler = this.commandHandlers[type];
    if (!handler) throw new CommandError('INVALID_COMMAND', `Neznana akcija: ${type}`);
    const result = handler.call(this, side, command, reason);
    player.actionTimes.push(at);
    player.lastActionAt = this.simTime;
    player.accepted++;
    this.stats[side].commandsAccepted++;
    this.commands.push({ side, type, reason, at, tick: this.tickCount, payload: sanitizedPayload(command) });
    return { accepted: true, ...result };
  }

  get commandHandlers() {
    if (this._handlers) return this._handlers;
    this._handlers = {
      assign_worker: this.cmdAssignWorker,
      build: this.cmdBuild,
      cancel_build: this.cmdCancelBuild,
      train: this.cmdTrain,
      cancel_train: this.cmdCancelTrain,
      move: this.cmdMove,
      attack: this.cmdAttack,
      attack_move: this.cmdAttackMove,
      hold: this.cmdHold,
      patrol: this.cmdPatrol,
      retreat: this.cmdRetreat,
      set_formation: this.cmdSetFormation,
      create_group: this.cmdCreateGroup,
      disband_group: this.cmdDisbandGroup,
      research: this.cmdResearch,
      sail: this.cmdSail,
      board: this.cmdBoard,
      disembark: this.cmdDisembark,
      naval_attack: this.cmdNavalAttack,
      set_rally_point: this.cmdSetRallyPoint,
      cancel_order: this.cmdCancelOrder,
      repair: this.cmdRepair,
      demolish: this.cmdDemolish,
    };
    return this._handlers;
  }

  ownedEntity(side, id, kinds) {
    const e = this.entities.get(id);
    if (!e) throw new CommandError('INVALID_TARGET', `Entiteta ${id} ne obstaja.`);
    if (e.owner !== side) throw new CommandError('NOT_OWNER', 'Cilj ne pripada tvoji civilizaciji.');
    if (kinds && !kinds.includes(e.kind)) throw new CommandError('INVALID_TARGET', `Cilj ${id} ni prave vrste.`);
    return e;
  }

  cmdAssignWorker(side, command, reason) {
    const worker = this.ownedEntity(side, command.workerId, ['worker']);
    if (!WORKER_TASKS.includes(command.task)) {
      throw new CommandError('INVALID_COMMAND', `Neznano opravilo. Dostopna: ${WORKER_TASKS.join(', ')}.`);
    }
    worker.task = command.task;
    worker.state = 'idle';
    worker.stateTime = 0;
    worker.path = null;
    worker.targetNodeId = null;
    worker.targetBuildingId = null;
    if (command.task === 'build') {
      const site = command.buildingId
        ? this.ownedEntity(side, command.buildingId, ['building'])
        : this.findConstructionSite(worker);
      if (!site) throw new CommandError('INVALID_TARGET', 'Ni gradbišča, ki bi ga lahko delavec popravil.');
      if (site.finished) throw new CommandError('INVALID_TARGET', 'Gradnja je že dokončana.');
      worker.targetBuildingId = site.id;
    }
    if (command.task === 'repair') {
      const site = command.buildingId
        ? this.ownedEntity(side, command.buildingId, ['building'])
        : this.findDamagedBuilding(worker);
      if (!site) throw new CommandError('INVALID_TARGET', 'Ni poškodovane stavbe, ki bi jo lahko delavec popravil.');
      if (site.hp >= site.maxHp) throw new CommandError('INVALID_TARGET', 'Stavba ni poškodovana.');
      worker.targetBuildingId = site.id;
    }
    this.pushEvent('worker_assigned', `${worker.id} dobi opravilo ${TASK_LABEL[command.task]}`, {
      side, x: worker.x, y: worker.y, entities: [worker.id], importance: 1, reason,
    });
    return { workerId: worker.id, task: command.task, buildingId: worker.targetBuildingId || null };
  }

  /** Validate a construction site. Returns null when the site is acceptable. */
  validateBuildSite(side, type, x, y) {
    const def = BUILDINGS[type];
    if (!def) return { code: 'INVALID_COMMAND', message: `Neznana zgradba: ${type}.` };
    if (def.capital) return { code: 'INVALID_COMMAND', message: 'Mestnega središča ni mogoče zgraditi.' };
    if (!Number.isFinite(x) || !Number.isFinite(y)) {
      return { code: 'INVALID_SITE', message: 'Navedi lokacijo gradnje (celoštevilski koordinati).' };
    }
    if (!this.nav.inside(x, y)) return { code: 'INVALID_SITE', message: 'Lokacija je zunaj sveta.' };
    // Reach comes first: a site outside your sphere is out of range whatever the terrain is.
    const settlement = this.settlementsOf(side).find((s) => Math.hypot(s.x - (x + 0.5), s.y - (y + 0.5)) <= s.buildRadius + 4);
    if (!settlement) return { code: 'OUT_OF_RANGE', message: 'Lokacija je predaleč od tvojega mesta.' };
    if (!this.world.land[y * this.world.width + x]) return { code: 'INVALID_SITE', message: 'Na vodi ni mogoče graditi.' };
    const slope = slopeAt(this.world, x + 0.5, y + 0.5);
    if (slope > 1.2 && !def.flat) return { code: 'INVALID_SITE', message: 'Teren je previsok ali prepokoren.' };
    const size = def.size || 1;
    for (let oy = 0; oy < size; oy++) {
      for (let ox = 0; ox < size; ox++) {
        if (!this.nav.inside(x + ox, y + oy)) return { code: 'INVALID_SITE', message: 'Lokacija je zunaj sveta.' };
        if (this.nav.blocked[this.nav.index(x + ox, y + oy)]) return { code: 'INVALID_SITE', message: 'Lokacija je zasedena.' };
      }
    }
    if (def.shore && !this.isNearWater(x, y)) return { code: 'INVALID_SITE', message: 'Stavba mora stati ob obali.' };
    if (def.category === 'naval' && !this.isNearWater(x, y)) {
      return { code: 'INVALID_SITE', message: 'Pristanišče mora stati ob vodi.' };
    }
    return null;
  }

  cmdBuild(side, command, reason) {
    const type = command.buildingType;
    const def = BUILDINGS[type];
    if (!def) throw new CommandError('INVALID_COMMAND', `Neznana zgradba: ${type}.`);
    if (def.capital) throw new CommandError('INVALID_COMMAND', 'Mestnega središča ni mogoče zgraditi.');
    const x = Math.floor(command.x);
    const y = Math.floor(command.y);
    const problem = this.validateBuildSite(side, type, x, y);
    if (problem) throw new CommandError(problem.code, problem.message);
    const settlement = this.settlementsOf(side).find((s) => Math.hypot(s.x - (x + 0.5), s.y - (y + 0.5)) <= s.buildRadius + 4);
    if (!this.spend(side, def.cost)) {
      throw new CommandError('INSUFFICIENT_RESOURCES', `Premalo virov za ${def.local}.`);
    }
    const site = this.createBuilding({
      type, owner: side, x: x + 0.5, y: y + 0.5, settlementId: settlement.id, finished: false,
    });
    // The materials are paid for when the order is placed; the workers supply the labour.
    site.required = { ...def.cost };
    site.delivered = { ...def.cost };
    site.paid = true;
    this.assignBuilders(site, 3);
    this.pushEvent('construction_started', `Začetek gradnje: ${def.local}`, {
      side, x: site.x, y: site.y, entities: [site.id], importance: 3, reason,
    });
    return { buildingId: site.id, x, y };
  }

  isNearWater(x, y) {
    for (let dy = -2; dy <= 2; dy++) {
      for (let dx = -2; dx <= 2; dx++) {
        const nx = x + dx;
        const ny = y + dy;
        if (!this.nav.inside(nx, ny)) continue;
        if (!this.world.land[ny * this.world.width + nx]) return true;
      }
    }
    return false;
  }

  cmdCancelBuild(side, command, reason) {
    const site = this.ownedEntity(side, command.buildingId, ['building']);
    if (site.finished) throw new CommandError('INVALID_TARGET', 'Stavba je že dokončana.');
    // The materials were paid for when the order was placed: half of them
    // come back, the rest is the price of the wasted work.
    const refund = this.refundPaidBuilding(side, site, { queue: false });
    this.entities.delete(site.id);
    this.markRemoved(site.id);
    this.pendingBuilds.delete(site.id);
    for (const w of this.workersOf(side)) {
      if (w.targetBuildingId === site.id) { w.state = 'idle'; w.targetBuildingId = null; }
    }
    this.pushEvent('construction_cancelled', `Gradnja preklicana: ${BUILDINGS[site.type].local}`, {
      side, x: site.x, y: site.y, importance: 1, reason,
    });
    return { buildingId: command.buildingId, refund };
  }

  cmdTrain(side, command, reason) {
    const building = this.ownedEntity(side, command.buildingId, ['building']);
    const def = BUILDINGS[building.type];
    if (!def) throw new CommandError('INVALID_COMMAND', 'Ta zgradba ne proizvaja enot.');
    const isShip = !!(def.ships && def.ships.includes(command.unitType));
    const unitDef = isShip ? SHIP_TYPES[command.unitType] : UNIT_TYPES[command.unitType];
    if (!unitDef) throw new CommandError('INVALID_COMMAND', `Zgradba ne more izdelati ${command.unitType}.`);
    if (building.queue.length >= 6) throw new CommandError('QUEUE_FULL', 'Vrsta proizvodnje je polna.');
    const cost = isShip
      ? { wood: 40 + unitDef.time * 0.6, gold: 25 + unitDef.time * 0.4 }
      : { gold: 8 + unitDef.hp * 0.12, food: 6 + (unitDef.pop || 0) * 8 };
    if (!this.spend(side, cost)) {
      throw new CommandError('INSUFFICIENT_RESOURCES', 'Premalo virov za urjenje enote.');
    }
    if (!isShip) {
      const pop = this.population(side);
      const cap = this.populationCap(side);
      if (pop + (unitDef.pop || 0) > cap) {
        throw new CommandError('POP_LIMIT', 'Presegel bi populacijsko omejitev. Zgradi več hiš.');
      }
    }
    const duration = unitDef.time || 20;
    building.queue.push({ type: command.unitType, duration, progress: 0, ship: isShip, cost: { ...cost } });
    this.pushEvent('training_started', `Učenje: ${unitDef.local}`, {
      side, x: building.x, y: building.y, entities: [building.id], importance: 1, reason,
    });
    return { buildingId: building.id, unitType: command.unitType };
  }

  cmdCancelTrain(side, command, reason) {
    const building = this.ownedEntity(side, command.buildingId, ['building']);
    if (!building.queue.length) throw new CommandError('INVALID_TARGET', 'Vrata proizvodnje so prazna.');
    const job = building.queue.pop();
    // The unit was paid for but never finished: the price comes back.
    const refund = {};
    for (const [key, value] of Object.entries(job.cost || {})) {
      refund[key] = Math.floor(value);
    }
    this.deposit(side, building.x, building.y, refund);
    return { buildingId: building.id, refund };
  }

  collectUnits(side, ids) {
    if (!Array.isArray(ids) || !ids.length) throw new CommandError('INVALID_COMMAND', 'Navedi vsaj eno enoto.');
    if (ids.length > 120) throw new CommandError('INVALID_COMMAND', 'Preveč enot za en ukaz.');
    const units = ids.map((id) => this.ownedEntity(side, id, ['unit']));
    return units;
  }

  cmdMove(side, command, reason) {
    const units = this.collectUnits(side, command.unitIds);
    const x = Number(command.x);
    const y = Number(command.y);
    if (!Number.isFinite(x) || !Number.isFinite(y)) throw new CommandError('INVALID_COMMAND', 'Navedi ciljno koordinato.');
    const cell = { x: Math.floor(x), y: Math.floor(y) };
    if (!this.nav.inside(cell.x, cell.y)) throw new CommandError('INVALID_TARGET', 'Cilj je zunaj sveta.');
    const formation = FORMATIONS.includes(command.formation) ? command.formation : 'LOOSE';
    this.assignFormation(units, formation, x, y);
    for (const unit of units) {
      unit.order = { type: 'move', x, y };
      unit.path = null;
      unit.pathIndex = 0;
      unit.state = 'moving';
      unit.targetId = null;
    }
    this.pushEvent('army_move', `${units.length} enot se premika`, {
      side, x, y, importance: 2, reason,
    });
    return { unitIds: units.map((u) => u.id), formation };
  }

  assignFormation(units, formation, targetX, targetY) {
    const cols = formation === 'LINE' ? Math.ceil(Math.sqrt(units.length)) : formation === 'COLUMN' ? 1
      : formation === 'SHIELD_WALL' || formation === 'PHALANX' ? Math.ceil(Math.sqrt(units.length)) : Math.ceil(Math.sqrt(units.length));
    units.forEach((unit, index) => {
      unit.formation = formation;
      const col = index % cols;
      const row = Math.floor(index / cols);
      const spread = formation === 'COLUMN' ? 0.9 : formation === 'SHIELD_WALL' ? 0.8 : formation === 'PHALANX' ? 0.7 : 1.4;
      unit.formationSlot = { x: targetX + (col - (cols - 1) / 2) * spread, y: targetY + row * spread * 0.8 };
    });
  }

  cmdAttack(side, command, reason) {
    const units = this.collectUnits(side, command.unitIds);
    const target = this.entities.get(command.targetId);
    if (!target) throw new CommandError('INVALID_TARGET', 'Cilj ne obstaja.');
    if (target.owner === side) throw new CommandError('INVALID_TARGET', 'Ne moreš napadati lastne enote.');
    for (const unit of units) {
      unit.order = { type: 'attack', targetId: target.id };
      unit.targetId = target.id;
      unit.path = null;
      unit.state = 'moving';
    }
    this.pushEvent('army_attack', `${units.length} enot napada`, {
      side, x: target.x, y: target.y, importance: 4, reason,
    });
    return { unitIds: units.map((u) => u.id), targetId: target.id };
  }

  cmdAttackMove(side, command, reason) {
    const units = this.collectUnits(side, command.unitIds);
    const x = Number(command.x);
    const y = Number(command.y);
    if (!Number.isFinite(x) || !Number.isFinite(y)) throw new CommandError('INVALID_COMMAND', 'Navedi ciljno koordinato.');
    for (const unit of units) {
      unit.order = { type: 'attackMove', x, y, targetId: command.targetId || null };
      unit.path = null;
      unit.state = 'moving';
    }
    this.pushEvent('army_attack_move', `${units.length} enot napada v premiku`, {
      side, x, y, importance: 3, reason,
    });
    return { unitIds: units.map((u) => u.id) };
  }

  cmdHold(side, command, reason) {
    const units = this.collectUnits(side, command.unitIds);
    for (const unit of units) { unit.order = { type: 'hold' }; unit.path = null; unit.state = 'holding'; }
    return { unitIds: units.map((u) => u.id) };
  }

  cmdPatrol(side, command, reason) {
    const units = this.collectUnits(side, command.unitIds);
    const x = Number(command.x);
    const y = Number(command.y);
    if (!Number.isFinite(x) || !Number.isFinite(y)) throw new CommandError('INVALID_COMMAND', 'Navedi ciljno koordinato.');
    for (const unit of units) {
      unit.order = { type: 'patrol', x, y, from: { x: unit.x, y: unit.y } };
      unit.path = null;
    }
    return { unitIds: units.map((u) => u.id) };
  }

  cmdRetreat(side, command, reason) {
    const units = this.collectUnits(side, command.unitIds);
    const x = Number(command.x);
    const y = Number(command.y);
    for (const unit of units) {
      unit.order = { type: 'retreat', x, y };
      unit.path = null;
      unit.state = 'moving';
      unit.targetId = null;
    }
    this.pushEvent('army_retreat', `${units.length} enot se umika`, { side, x, y, importance: 2, reason });
    return { unitIds: units.map((u) => u.id) };
  }

  cmdSetFormation(side, command, reason) {
    if (!FORMATIONS.includes(command.formation)) throw new CommandError('INVALID_COMMAND', `Neznana formacija. Dostopne: ${FORMATIONS.join(', ')}.`);
    const units = command.unitIds ? this.collectUnits(side, command.unitIds) : [];
    for (const unit of units) unit.formation = command.formation;
    return { unitIds: units.map((u) => u.id), formation: command.formation };
  }

  cmdCreateGroup(side, command, reason) {
    const units = this.collectUnits(side, command.unitIds);
    const groupId = this.nextId('g');
    const group = { id: groupId, side, members: units.map((u) => u.id), formation: 'LOOSE', owner: side };
    this.groups.set(groupId, group);
    for (const unit of units) unit.groupId = groupId;
    this.pushEvent('group_created', `Skupina ${groupId} (${units.length} enot)`, { side, importance: 1, reason });
    return { groupId, members: group.members };
  }

  cmdDisbandGroup(side, command, reason) {
    const group = this.groups.get(command.groupId);
    if (!group || group.side !== side) throw new CommandError('INVALID_TARGET', 'Skupina ne obstaja.');
    for (const id of group.members) {
      const unit = this.entities.get(id);
      if (unit) unit.groupId = null;
    }
    this.groups.delete(group.id);
    return { groupId: command.groupId };
  }

  cmdResearch(side, command, reason) {
    const tech = TECHNOLOGIES[command.techId];
    if (!tech) throw new CommandError('INVALID_COMMAND', `Neznana tehnologija: ${command.techId}.`);
    const player = this.players[side];
    if (player.research.current) throw new CommandError('RESEARCH_BUSY', 'Raziskovanje že poteka.');
    if (player.research.done.includes(command.techId)) throw new CommandError('ALREADY_RESEARCHED', 'Tehnologija je že raziskana.');
    for (const req of tech.requires) {
      if (!player.research.done.includes(req)) throw new CommandError('REQUIRES_TECH', `Potrebuješ tehnologijo: ${TECHNOLOGIES[req].local}.`);
    }
    if (!this.spend(side, tech.cost)) throw new CommandError('INSUFFICIENT_RESOURCES', 'Premalo virov za raziskovanje.');
    player.research.current = { techId: command.techId, progress: 0, duration: tech.time };
    this.pushEvent('research_started', `Raziskovanje: ${tech.local}`, { side, importance: 3, reason });
    return { techId: command.techId };
  }

  cmdSail(side, command, reason) {
    if (!Array.isArray(command.shipIds) || !command.shipIds.length) throw new CommandError('INVALID_COMMAND', 'Navedi vsaj eno ladjo.');
    const ships = command.shipIds.map((id) => this.ownedEntity(side, id, ['ship']));
    const x = Number(command.x);
    const y = Number(command.y);
    if (!Number.isFinite(x) || !Number.isFinite(y)) throw new CommandError('INVALID_COMMAND', 'Navedi ciljno koordinato.');
    if (!this.nav.passable(Math.floor(x), Math.floor(y), NAV_MODE.WATER)) {
      throw new CommandError('INVALID_TARGET', 'Cilj ni na vodi.');
    }
    for (const ship of ships) {
      ship.order = { type: 'sail', x, y };
      ship.path = null;
      ship.state = 'sailing';
    }
    this.pushEvent('fleet_sail', `${ships.length} ladij pluje`, { side, x, y, importance: 3, reason });
    return { shipIds: ships.map((s) => s.id) };
  }

  cmdBoard(side, command, reason) {
    const ship = this.ownedEntity(side, command.shipId, ['ship']);
    const units = this.collectUnits(side, command.unitIds);
    if (ship.cargo.length + units.length > ship.cargoCapacity) {
      throw new CommandError('CAPACITY_EXCEEDED', `Ladja zmesti največ ${ship.cargoCapacity} enot.`);
    }
    for (const unit of units) {
      unit.order = { type: 'board', shipId: ship.id };
      unit.state = 'boarding';
      unit.targetShipId = ship.id;
      unit.path = null;
    }
    this.pushEvent('boarding', `${units.length} enot se vkrcava`, { side, x: ship.x, y: ship.y, importance: 2, reason });
    return { shipId: ship.id, unitIds: units.map((u) => u.id) };
  }

  cmdDisembark(side, command, reason) {
    const ship = this.ownedEntity(side, command.shipId, ['ship']);
    const x = Number(command.x);
    const y = Number(command.y);
    if (!ship.cargo.length) throw new CommandError('INVALID_TARGET', 'Ladja nima tovara.');
    ship.order = { type: 'disembark', x, y };
    this.pushEvent('disembarking', `Izkrca se ${ship.cargo.length} enot`, { side, x, y, importance: 3, reason });
    return { shipId: ship.id };
  }

  cmdNavalAttack(side, command, reason) {
    if (!Array.isArray(command.shipIds) || !command.shipIds.length) throw new CommandError('INVALID_COMMAND', 'Navedi vsaj eno ladjo.');
    const ships = command.shipIds.map((id) => this.ownedEntity(side, id, ['ship']));
    const target = this.entities.get(command.targetId);
    if (!target) throw new CommandError('INVALID_TARGET', 'Cilj ne obstaja.');
    if (target.owner === side) throw new CommandError('INVALID_TARGET', 'Ne moreš napadati lastne ladje.');
    for (const ship of ships) {
      ship.order = { type: 'navalAttack', targetId: target.id };
      ship.targetId = target.id;
      ship.path = null;
    }
    this.pushEvent('naval_attack', `${ships.length} ladij napada`, { side, x: target.x, y: target.y, importance: 5, reason });
    return { shipIds: ships.map((s) => s.id) };
  }

  cmdSetRallyPoint(side, command, reason) {
    const building = this.ownedEntity(side, command.buildingId, ['building']);
    const x = Number(command.x);
    const y = Number(command.y);
    if (!Number.isFinite(x) || !Number.isFinite(y)) throw new CommandError('INVALID_COMMAND', 'Navedi koordinato zbirnega mesta.');
    building.rally = { x, y };
    return { buildingId: building.id };
  }

  /**
   * Sends free workers to a damaged building. The workers mend it as long
   * as they are there: a building that was hurt in a fight can be saved.
   */
  cmdRepair(side, command, reason) {
    const building = this.ownedEntity(side, command.buildingId, ['building']);
    if (!building.finished) throw new CommandError('INVALID_TARGET', 'Gradbišče še ni dokončano.');
    if (building.hp >= building.maxHp) throw new CommandError('INVALID_TARGET', 'Stavba ni poškodovana.');
    const workers = this.workersOf(side)
      .filter((w) => (w.task === 'idle' || w.task === 'repair') && (!w.targetBuildingId || w.targetBuildingId === building.id))
      .sort((a, b) => Math.hypot(a.x - building.x, a.y - building.y) - Math.hypot(b.x - building.x, b.y - building.y));
    let assigned = 0;
    for (const worker of workers) {
      if (assigned >= 3) break;
      worker.task = 'repair';
      worker.targetBuildingId = building.id;
      worker.state = 'idle';
      worker.path = null;
      assigned++;
    }
    if (!assigned) throw new CommandError('NO_WORKERS', 'Ni prostih delavcev za popravilo.');
    this.pushEvent('repair_started', `Popravilo: ${BUILDINGS[building.type].local}`, {
      side, x: building.x, y: building.y, entities: [building.id], importance: 1, reason,
    });
    return { buildingId: building.id, workers: assigned };
  }

  /**
   * The money that comes back when a paid building is removed: half of the
   * price that was paid for it. The units that were still in the production
   * queue were paid for as well and come back completely.
   */
  refundPaidBuilding(side, building, options = {}) {
    const { queue = true } = options;
    const refund = {};
    if (building.paid) {
      for (const [key, value] of Object.entries(building.required || {})) {
        const amount = Math.floor((value || 0) * DEMOLISH_REFUND);
        if (amount > 0) refund[key] = amount;
      }
    }
    if (queue) {
      for (const entry of building.queue || []) {
        for (const [key, value] of Object.entries(entry.cost || {})) {
          refund[key] = (refund[key] || 0) + Math.floor(value);
        }
      }
    }
    this.deposit(side, building.x, building.y, refund);
    return refund;
  }

  /** Puts resources into the closest depot of a side. */
  deposit(side, x, y, amounts) {
    if (!Object.keys(amounts).length) return;
    const depot = this.nearestDepot(side, x, y);
    if (!depot) return;
    for (const [key, amount] of Object.entries(amounts)) {
      depot.stock[key] = (depot.stock[key] || 0) + amount;
    }
    this.markDirty(depot);
  }

  /**
   * Removes a building and gives half of the paid price back. A building
   * that was never finished is simply cancelled.
   */
  cmdDemolish(side, command, reason) {
    const building = this.ownedEntity(side, command.buildingId, ['building']);
    if (building.capital) throw new CommandError('INVALID_TARGET', 'Mestnega središča ni mogoče razstaviti.');
    const refund = this.refundPaidBuilding(side, building);
    this.entities.delete(building.id);
    this.markRemoved(building.id);
    this.pendingBuilds.delete(building.id);
    this.markBuildingFootprint(building, false);
    for (const worker of this.workersOf(side)) {
      if (worker.targetBuildingId !== building.id) continue;
      worker.state = 'idle';
      worker.task = 'idle';
      worker.targetBuildingId = null;
      worker.path = null;
    }
    this.pushEvent('building_demolished', `Razstavljeno: ${BUILDINGS[building.type].local}`, {
      side, x: building.x, y: building.y, entities: [building.id], importance: 2, reason,
    });
    return { buildingId: building.id, refund };
  }

  /** The depot of a side that is closest to a point. */
  nearestDepot(side, x, y) {
    let best = null;
    let bestDistance = Infinity;
    for (const depot of this.depotsOf(side)) {
      const d = Math.hypot(depot.x - x, depot.y - y);
      if (d < bestDistance) { bestDistance = d; best = depot; }
    }
    return best;
  }

  cmdCancelOrder(side, command, reason) {
    const units = this.collectUnits(side, command.unitIds);
    for (const unit of units) {
      unit.order = null;
      unit.path = null;
      unit.targetId = null;
      unit.state = 'idle';
    }
    return { unitIds: units.map((u) => u.id) };
  }

  // --------------------------------------------------------------- lifecycle

  join(side, name, at = nowMs()) {
    const player = this.players[side];
    if (player.kicked) throw new CommandError('PLAYER_KICKED', 'Agent je bil izključen zaradi nedejavnosti.');
    player.connected = true;
    player.name = String(name || player.name).slice(0, 40);
    if (this.status === 'running') player.lastActionAt = this.simTime;
    this.pushEvent('player_joined', `${player.name} se je pridružil`, { side, importance: 3 });
  }

  start(at = nowMs()) {
    if (this.status !== 'waiting') throw new CommandError('ALREADY_STARTED', 'Igra je že začeta.');
    if (!this.players.blue.connected || !this.players.red.connected) {
      throw new CommandError('NOT_READY', 'Počakaj, da se povežeta oba agenta.');
    }
    this.status = 'running';
    this.startedAt = at;
    this.lastTick = at;
    this.lastCallAt = at;
    this.players.blue.lastActionAt = this.simTime;
    this.players.red.lastActionAt = this.simTime;
    this.pushEvent('match_started', 'Organizator je začel bitko!', { importance: 8 });
  }

  // ------------------------------------------------------------- observation

  /** Public snapshot used by the client. Perspective null means spectator. */
  observe(perspective = null) {
    const settlements = [...this.settlements.values()].map((s) => ({
      id: s.id, name: s.name, local: s.local, x: s.x, y: s.y,
      owner: s.owner, capital: s.capital, tier: s.tier, coast: s.coast,
      captureProgress: s.captureProgress, pop: this.settlementPop(s.id),
    }));
    const entities = [];
    for (const e of this.entities.values()) {
      if (e.kind === 'node' && e.amount >= e.maxAmount) continue; // untouched nodes are static world data
      entities.push(this.serializeEntity(e));
    }
    return {
      matchId: this.id,
      seed: this.seed,
      status: this.status,
      winner: this.winner,
      winReason: this.winReason,
      tick: this.tickCount,
      simTime: this.simTime,
      startedAt: this.startedAt,
      players: {
        blue: this.serializePlayer('blue'),
        red: this.serializePlayer('red'),
      },
      settlements,
      entities,
      events: this.events.slice(-120),
      stats: this.stats,
      perspective,
    };
  }

  settlementPop(id) {
    let pop = 0;
    for (const e of this.entities.values()) {
      if (e.kind === 'worker' && e.homeSettlement === id) pop += 1;
      else if (e.kind === 'unit' && e.settlementId === id) pop += UNIT_TYPES[e.type].pop || 0;
    }
    return pop;
  }

  serializePlayer(side) {
    const player = this.players[side];
    const stock = this.stockOf(side);
    return {
      side,
      name: player.name,
      connected: player.connected,
      kicked: player.kicked,
      ready: player.ready,
      lastActionAt: player.lastActionAt,
      idleRemainingMs: Math.max(0, MATCH_RULES.idleLimitMs - (this.simTime - player.lastActionAt) * 1000),
      stock,
      population: this.population(side),
      populationCap: this.populationCap(side),
      army: this.armyCount(side),
      workers: this.workersOf(side).length,
      ships: this.unitsOf(side).filter((e) => e.kind === 'ship').length,
      settlements: this.settlementsOf(side).length,
      research: { current: player.research.current, done: player.research.done.slice() },
      accepted: player.accepted,
      rejected: player.rejected,
    };
  }

  armyCount(side) {
    let count = 0;
    for (const e of this.entities.values()) {
      if (e.owner === side && e.kind === 'unit') count += 1;
    }
    return count;
  }

  serializeEntity(e) {
    const base = {
      id: e.id,
      kind: e.kind,
      type: e.type,
      owner: e.owner,
      x: Math.round(e.x * 100) / 100,
      y: Math.round(e.y * 100) / 100,
      z: Math.round((e.z || 0) * 10) / 10,
      hp: Math.round((e.hp || 0) * 10) / 10,
      maxHp: Math.round((e.maxHp || 0) * 10) / 10,
    };
    if (e.kind === 'worker') {
      base.state = e.state;
      base.task = e.task;
      base.carry = e.carry ? { type: e.carry.type, amount: Math.round(e.carry.amount * 10) / 10 } : null;
      base.facing = Math.round((e.facing || 0) * 100) / 100;
      base.homeSettlement = e.homeSettlement;
    } else if (e.kind === 'unit' || e.kind === 'ship') {
      base.state = e.state;
      base.facing = Math.round((e.facing || 0) * 100) / 100;
      base.groupId = e.groupId;
      base.formation = e.formation;
      base.targetId = e.targetId;
      if (e.kind === 'ship') {
        base.cargo = e.cargo.slice();
        base.cargoCapacity = e.cargoCapacity;
      }
    } else if (e.kind === 'building') {
      base.finished = e.finished;
      base.phase = e.phase;
      base.progress = Math.round((e.progress || 0) * 100) / 100;
      base.settlementId = e.settlementId;
      base.capital = e.capital;
      if (e.stock) {
        base.stock = {
          wood: Math.floor(e.stock.wood), stone: Math.floor(e.stock.stone), food: Math.floor(e.stock.food),
          gold: Math.floor(e.stock.gold), iron: Math.floor(e.stock.iron),
        };
      }
      base.queue = e.queue.map((q) => ({ type: q.type, progress: Math.round((q.progress || 0) * 100) / 100 }));
      base.type = e.type;
    } else if (e.kind === 'projectile') {
      base.type = e.type;
    } else if (e.kind === 'node') {
      // The client needs to know when a node ran dry so it can clear the
      // tree, rock or bush that stands in for it.
      base.amount = Math.round((e.amount || 0) * 10) / 10;
      base.maxAmount = Math.round((e.maxAmount || 0) * 10) / 10;
      base.depleted = !!e.depleted;
    }
    return base;
  }

  /** Compact list of changed entities since the given sequence number. */
  changesSince(seq) {
    const list = [];
    for (const id of this.changes.keys()) {
      const e = this.entities.get(id);
      if (e) list.push(this.serializeEntity(e));
    }
    return { seq: this.changeSeq, removed: [...this.removed], entities: list };
  }
}

function missingMaterials(site) {
  const missing = {};
  for (const [resource, amount] of Object.entries(site.required || {})) {
    const delivered = site.delivered?.[resource] || 0;
    const need = Math.ceil(amount - delivered);
    if (need > 0) missing[resource] = need;
  }
  return missing;
}

function tierForBuilding(type) {
  const def = BUILDINGS[type];
  if (!def) return 0;
  const order = ['house', 'warehouse', 'farm', 'quarry', 'mine', 'market', 'barracks', 'archery_range', 'stable', 'workshop', 'tower', 'port', 'shipyard', 'temple'];
  const index = order.indexOf(type);
  if (index < 0) return 0;
  if (index < 3) return 0;
  if (index < 6) return 1;
  if (index < 9) return 2;
  if (index < 13) return 3;
  return 4;
}

function containsCode(command) {
  try {
    const text = JSON.stringify(command);
    return /for\s*\(|\bwhile\s*\(|\bfunction\b|=>|<script|eval\s*\(|setTimeout|setInterval|XMLHttpRequest|import\s*\(/i.test(text);
  } catch {
    return true;
  }
}

function sanitizedPayload(command) {
  const copy = { ...command };
  delete copy.token;
  return copy;
}

export { UNIT_TYPES, SHIP_TYPES, BUILDINGS };
