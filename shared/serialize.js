// Serialisation of a match so it can be persisted in Supabase (or on disk) and
// restored without losing simulation state. The navigation grid is rebuilt from
// the deterministic terrain plus the building footprints.

import { Match } from './sim.js';

const ENTITY_FIELDS_SKIP = new Set(['hash']);

/**
 * Deep copy of the plain data of an entity. The simulation mutates nested
 * structures (the queue of a building, the stock of a depot, the path of a
 * worker), so the saved copy must not share them with the running match.
 */
function copyData(value) {
  if (Array.isArray(value)) return value.map(copyData);
  if (value && typeof value === 'object') {
    const out = {};
    for (const [key, item] of Object.entries(value)) out[key] = copyData(item);
    return out;
  }
  return value;
}

export function serializeMatch(match) {
  const entities = [];
  for (const e of match.entities.values()) {
    const copy = copyData(e);
    for (const key of ENTITY_FIELDS_SKIP) delete copy[key];
    entities.push(copy);
  }
  return {
    version: 3,
    id: match.id,
    seed: match.seed,
    status: match.status,
    winner: match.winner,
    winReason: match.winReason,
    createdAt: match.createdAt,
    startedAt: match.startedAt,
    lastTick: match.lastTick || 0,
    lastCallAt: match.lastCallAt || 0,
    tickCount: match.tickCount,
    simTime: match.simTime,
    eventSeq: match.eventSeq,
    changeSeq: match.changeSeq,
    idCounter: match.idCounter || 0,
    entities,
    settlements: [...match.settlements.values()],
    groups: [...match.groups.values()],
    players: match.players,
    tokens: match.tokens || null,
    stats: match.stats,
    events: match.events.slice(-200),
    commands: match.commands.slice(-500),
  };
}

export function deserializeMatch(data) {
  const match = new Match({ id: data.id, seed: data.seed, createdAt: data.createdAt });
  match.status = data.status;
  match.winner = data.winner;
  match.winReason = data.winReason;
  match.startedAt = data.startedAt;
  match.lastTick = data.lastTick;
  match.lastCallAt = data.lastCallAt || data.lastTick || 0;
  match.tickCount = data.tickCount || 0;
  match.simTime = data.simTime || 0;
  match.eventSeq = data.eventSeq || 0;
  match.changeSeq = data.changeSeq || 0;
  match.idCounter = data.idCounter || 0;
  match.players = data.players;
  match.tokens = data.tokens || null;
  match.stats = data.stats;
  match.events = data.events || [];
  match.commands = data.commands || [];

  match.entities.clear();
  for (const e of data.entities) {
    const copy = copyData(e);
    if (copy.kind === 'node') {
      copy.harvesters = 0;
    }
    match.entities.set(copy.id, copy);
    // The set of open construction sites is rebuilt: without it the workers
    // would not find a building site after a reload of the server.
    if (copy.kind === 'building' && !copy.finished) match.pendingBuilds.add(copy.id);
  }
  match.settlements.clear();
  for (const s of data.settlements) match.settlements.set(s.id, { ...s });
  match.groups.clear();
  for (const g of data.groups) match.groups.set(g.id, { ...g });

  // Rebuild the dynamic part of the navigation grid.
  match.nav.blocked.fill(0);
  match.nav.doorway.fill(0);
  match.nav.road.fill(0);
  for (const e of match.entities.values()) {
    if (e.kind !== 'building') continue;
    match.markBuildingFootprint(e, e.finished);
  }
  match.rebuildHash();
  return match;
}
