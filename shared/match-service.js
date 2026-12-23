// Server side orchestration: token handling, match lifecycle, persistence and the
// public operation protocol used by both the Supabase Edge Function and the
// standalone Node server.

import { Match, CommandError } from './sim.js';
import { serializeMatch, deserializeMatch } from './serialize.js';
import { MATCH_RULES } from './constants.js';

export const ROLES = { ORGANIZER: 'organizer', PLAYER: 'player', SPECTATOR: 'spectator' };

export function randomSecret(bytes = 24) {
  const buffer = new Uint8Array(bytes);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) crypto.getRandomValues(buffer);
  else for (let i = 0; i < bytes; i++) buffer[i] = Math.floor(Math.random() * 256);
  return Array.from(buffer, (b) => b.toString(16).padStart(2, '0')).join('');
}

export async function hashSecret(text) {
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
    return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
  }
  let h = 2166136261 >>> 0;
  for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
  return (h >>> 0).toString(16).padStart(8, '0');
}

/** In-memory + pluggable persistence layer. */
export class MemoryStore {
  constructor() { this.rows = new Map(); }
  async read(id) { return this.rows.get(id) || null; }
  async write(id, data) { this.rows.set(id, data); return true; }
  async currentId() {
    let latest = null;
    for (const [id, row] of this.rows) if (!latest || row.createdAt > latest.createdAt) latest = { id, createdAt: row.createdAt };
    return latest ? latest.id : null;
  }
  async list(limit = 20) {
    return [...this.rows.values()]
      .sort((a, b) => b.createdAt - a.createdAt)
      .slice(0, limit)
      .map((row) => ({
        id: row.id, status: row.status, winner: row.winner, createdAt: row.createdAt,
        startedAt: row.startedAt, seed: row.seed, players: row.players,
      }));
  }
}

export class MatchService {
  constructor(store = new MemoryStore()) {
    this.store = store;
    this.cache = new Map();
  }

  async load(id) {
    if (this.cache.has(id)) return this.cache.get(id);
    const row = await this.store.read(id);
    if (!row) return null;
    const match = deserializeMatch(row);
    this.cache.set(id, match);
    return match;
  }

  async persist(match) {
    await this.store.write(match.id, serializeMatch(match));
  }

  /** Advance a match to the current wall clock and store the new state. */
  async advance(match) {
    match.tickTo(Date.now());
    await this.persist(match);
    return match;
  }

  async createMatch(options = {}) {
    const id = options.id || `m_${randomSecret(10)}`;
    const owner = randomSecret();
    const blue = randomSecret();
    const red = randomSecret();
    const match = new Match({ id, seed: options.seed || randomSecret(8), createdAt: Date.now() });
    match.tokens = {
      owner: await hashSecret(owner),
      blue: await hashSecret(blue),
      red: await hashSecret(red),
    };
    this.cache.set(id, match);
    await this.persist(match);
    return { id, owner, blue, red, seed: match.seed };
  }

  async currentMatchId() {
    return this.store.currentId();
  }

  async listMatches(limit = 20) {
    return this.store.list(limit);
  }

  /** Handle one protocol operation. Returns a JSON-serialisable response. */
  async handle(op, body = {}) {
    switch (op) {
      case 'create': {
        const created = await this.createMatch(body);
        return { ok: true, ...created };
      }
      case 'current': {
        const id = await this.currentMatchId();
        return { ok: true, id };
      }
      case 'list': {
        const matches = await this.listMatches(body.limit || 20);
        return { ok: true, matches };
      }
      case 'join': {
        const match = await this.requireMatch(body.id);
        const side = body.side;
        if (side !== 'blue' && side !== 'red') throw new CommandError('INVALID_SIDE', 'Neveljavna stran.');
        if (!body.token || (await hashSecret(String(body.token))) !== match.tokens[side]) {
          throw new CommandError('INVALID_TOKEN', 'Neveljavna zasebna povezava.');
        }
        match.join(side, body.name);
        await this.advance(match);
        return { ok: true, side, status: match.status };
      }
      case 'start': {
        const match = await this.requireMatch(body.id);
        if (!body.token || (await hashSecret(String(body.token))) !== match.tokens.owner) {
          throw new CommandError('NOT_ORGANIZER', 'Samo organizator lahko začne tekmo.');
        }
        match.start(Date.now());
        await this.advance(match);
        return { ok: true, status: match.status };
      }
      case 'act': {
        const match = await this.requireMatch(body.id);
        const side = body.side;
        if (side !== 'blue' && side !== 'red') throw new CommandError('INVALID_SIDE', 'Neveljavna stran.');
        if (!body.token || (await hashSecret(String(body.token))) !== match.tokens[side]) {
          throw new CommandError('INVALID_TOKEN', 'Neveljavna zasebna povezava.');
        }
        await this.advance(match);
        try {
          const result = match.applyCommand(side, body.action, Date.now());
          await this.persist(match);
          return { ok: true, ...result, status: match.status };
        } catch (error) {
          match.players[side].rejected++;
          match.stats[side].commandsRejected++;
          await this.persist(match);
          throw error;
        }
      }
      case 'state': {
        const match = await this.requireMatch(body.id);
        await this.advance(match);
        const perspective = body.perspective === 'blue' || body.perspective === 'red' ? body.perspective : null;
        return {
          ok: true,
          state: match.observe(perspective),
          rules: {
            idleLimitMs: MATCH_RULES.idleLimitMs,
            reasonMin: MATCH_RULES.reasonMin,
            reasonMax: MATCH_RULES.reasonMax,
            rateLimit: MATCH_RULES.rateLimit,
            rateWindowMs: MATCH_RULES.rateWindowMs,
          },
        };
      }
      case 'replay': {
        const match = await this.requireMatch(body.id);
        return {
          ok: true,
          replay: {
            id: match.id,
            seed: match.seed,
            status: match.status,
            winner: match.winner,
            winReason: match.winReason,
            startedAt: match.startedAt,
            tickCount: match.tickCount,
            simTime: match.simTime,
            events: match.events.slice(-300),
            commands: match.commands,
            stats: match.stats,
          },
        };
      }
      default:
        throw new CommandError('UNKNOWN_OP', `Neznana zahteva: ${op}`);
    }
  }

  async requireMatch(id) {
    if (typeof id !== 'string' || !id) throw new CommandError('MISSING_ID', 'Manjka ID tekme.');
    const match = await this.load(id);
    if (!match) throw new CommandError('NO_SUCH_MATCH', 'Tekma ne obstaja.');
    return match;
  }
}
