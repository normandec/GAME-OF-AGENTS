// Navigation: a cost grid derived from the terrain plus dynamic obstacles
// (buildings, walls, gates). Provides A* for single movers and Dijkstra flow
// fields for army moves.

import { heightAt, slopeAt } from './world.js';

const SQRT2 = Math.SQRT2;

class MinHeap {
  constructor() { this.items = []; this.keys = []; }
  get size() { return this.items.length; }
  push(item, key) {
    this.items.push(item);
    this.keys.push(key);
    let i = this.items.length - 1;
    while (i > 0) {
      const parent = (i - 1) >> 1;
      if (this.keys[parent] <= this.keys[i]) break;
      [this.items[parent], this.items[i]] = [this.items[i], this.items[parent]];
      [this.keys[parent], this.keys[i]] = [this.keys[i], this.keys[parent]];
      i = parent;
    }
  }
  pop() {
    const top = this.items[0];
    const lastItem = this.items.pop();
    const lastKey = this.keys.pop();
    if (this.items.length) {
      this.items[0] = lastItem;
      this.keys[0] = lastKey;
      let i = 0;
      for (;;) {
        const l = i * 2 + 1;
        const r = l + 1;
        let smallest = i;
        if (l < this.items.length && this.keys[l] < this.keys[smallest]) smallest = l;
        if (r < this.items.length && this.keys[r] < this.keys[smallest]) smallest = r;
        if (smallest === i) break;
        [this.items[smallest], this.items[i]] = [this.items[i], this.items[smallest]];
        [this.keys[smallest], this.keys[i]] = [this.keys[i], this.keys[smallest]];
        i = smallest;
      }
    }
    return top;
  }
}

export const NAV_MODE = { LAND: 'land', WATER: 'water' };

export class NavGrid {
  constructor(world) {
    this.world = world;
    this.w = world.width;
    this.h = world.height;
    const n = this.w * this.h;
    this.landCost = new Float32Array(n);
    this.waterCost = new Float32Array(n);
    this.blocked = new Uint8Array(n);      // dynamic obstacles (buildings, walls)
    this.doorway = new Uint8Array(n);      // gates: passable only when open
    this.road = new Uint8Array(n);         // roads speed movement up
    this.rebuildTerrain();
  }

  rebuildTerrain() {
    const { world, w, h } = this;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = y * w + x;
        if (world.land[i]) {
          const slope = slopeAt(world, x + 0.5, y + 0.5);
          this.landCost[i] = slope > 1.35 ? Infinity : 1 + slope * 2.6;
        } else {
          this.landCost[i] = Infinity;
          const depth = -heightAt(world, x + 0.5, y + 0.5);
          this.waterCost[i] = depth < 1.6 ? Infinity : 1.5 + Math.max(0, 6 - depth) * 0.35;
        }
      }
    }
  }

  index(x, y) { return y * this.w + x; }
  inside(x, y) { return x >= 0 && y >= 0 && x < this.w && y < this.h; }

  costAt(x, y, mode) {
    if (!this.inside(x, y)) return Infinity;
    const i = this.index(x, y);
    if (this.blocked[i]) return Infinity;
    if (this.doorway[i]) return Infinity; // closed gate
    const base = mode === NAV_MODE.WATER ? this.waterCost[i] : this.landCost[i];
    if (!isFinite(base)) return Infinity;
    if (mode === NAV_MODE.LAND && this.road[i]) return base * 0.55;
    return base;
  }

  /** Returns true when the cell accepts a unit of the given mode right now. */
  passable(x, y, mode) { return isFinite(this.costAt(x, y, mode)); }

  setBlocked(x, y, value) {
    if (!this.inside(x, y)) return;
    this.blocked[this.index(x, y)] = value ? 1 : 0;
  }

  setDoor(x, y, open) {
    if (!this.inside(x, y)) return;
    this.doorway[this.index(x, y)] = open ? 0 : 1;
  }

  setRoad(x, y, value) {
    if (!this.inside(x, y)) return;
    this.road[this.index(x, y)] = value ? 1 : 0;
  }

  /** Dijkstra flow field from a set of goal cells. Returns a direction table. */
  flowField(goals, mode) {
    const n = this.w * this.h;
    const dist = new Float32Array(n).fill(Infinity);
    const next = new Int32Array(n).fill(-1);
    const heap = new MinHeap();
    for (const goal of goals) {
      if (!this.inside(goal.x, goal.y)) continue;
      const gi = this.index(goal.x, goal.y);
      if (!isFinite(this.costAt(goal.x, goal.y, mode))) continue;
      dist[gi] = 0;
      heap.push(gi, 0);
    }
    const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
    while (heap.size) {
      const i = heap.pop();
      const d = dist[i];
      const x = i % this.w;
      const y = (i / this.w) | 0;
      for (const [dx, dy] of dirs) {
        const nx = x + dx;
        const ny = y + dy;
        if (!this.inside(nx, ny)) continue;
        const stepCost = this.costAt(nx, ny, mode);
        if (!isFinite(stepCost)) continue;
        if (dx !== 0 && dy !== 0) {
          // no corner cutting through blocked diagonals
          if (!this.passable(x + dx, y, mode) && !this.passable(x, y + dy, mode)) continue;
        }
        const moveCost = (dx !== 0 && dy !== 0 ? SQRT2 : 1) * stepCost;
        const nd = d + moveCost;
        const ni = this.index(nx, ny);
        if (nd < dist[ni] - 1e-4) {
          dist[ni] = nd;
          next[ni] = i;
          heap.push(ni, nd);
        }
      }
    }
    return { dist, next };
  }

  /** A* between two cells. Returns an array of cell indices or null when unreachable. */
  findPath(start, goals, mode, maxExpansions = 20000) {
    const goalSet = new Set();
    for (const g of goals) {
      if (!this.inside(g.x, g.y)) continue;
      if (this.passable(g.x, g.y, mode)) { goalSet.add(this.index(g.x, g.y)); continue; }
      const relaxed = this.nearestPassable(g.x, g.y, mode, 8);
      if (relaxed) goalSet.add(this.index(relaxed.x, relaxed.y));
    }
    if (!goalSet.size) return null;
    if (!this.passable(start.x, start.y, mode)) {
      const relaxedStart = this.nearestPassable(start.x, start.y, mode, 8);
      if (!relaxedStart) return null;
      start = relaxedStart;
    }
    const n = this.w * this.h;
    const gScore = new Float32Array(n).fill(Infinity);
    const cameFrom = new Int32Array(n).fill(-1);
    const closed = new Uint8Array(n);
    const heap = new MinHeap();
    const si = this.index(start.x, start.y);
    gScore[si] = 0;
    heap.push(si, this.heuristic(start, goals));
    let expansions = 0;
    const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
    while (heap.size) {
      const i = heap.pop();
      if (closed[i]) continue;
      closed[i] = 1;
      if (goalSet.has(i)) return this.reconstruct(cameFrom, i);
      if (++expansions > maxExpansions) break;
      const x = i % this.w;
      const y = (i / this.w) | 0;
      for (const [dx, dy] of dirs) {
        const nx = x + dx;
        const ny = y + dy;
        if (!this.inside(nx, ny)) continue;
        const stepCost = this.costAt(nx, ny, mode);
        if (!isFinite(stepCost)) continue;
        if (dx !== 0 && dy !== 0) {
          if (!this.passable(x + dx, y, mode) && !this.passable(x, y + dy, mode)) continue;
        }
        const moveCost = (dx !== 0 && dy !== 0 ? SQRT2 : 1) * stepCost;
        const ni = this.index(nx, ny);
        const tentative = gScore[i] + moveCost;
        if (tentative < gScore[ni] - 1e-4) {
          gScore[ni] = tentative;
          cameFrom[ni] = i;
          heap.push(ni, tentative + this.heuristic({ x: nx, y: ny }, goals));
        }
      }
    }
    return null;
  }

  heuristic(from, goals) {
    let best = Infinity;
    for (const g of goals) {
      const dx = Math.abs(from.x - g.x);
      const dy = Math.abs(from.y - g.y);
      const d = Math.max(dx, dy) + (SQRT2 - 1) * Math.min(dx, dy);
      if (d < best) best = d;
    }
    return best;
  }

  reconstruct(cameFrom, index) {
    const path = [];
    let cur = index;
    let guard = 0;
    while (cur !== -1 && guard++ < 100000) {
      path.push({ x: cur % this.w, y: (cur / this.w) | 0 });
      cur = cameFrom[cur];
    }
    path.reverse();
    path.shift();
    return path;
  }

  /** Nearest passable cell to a target (used when a building blocks the goal). */
  nearestPassable(x, y, mode, radius = 6) {
    if (this.passable(x, y, mode)) return { x, y };
    for (let r = 1; r <= radius; r++) {
      for (let dy = -r; dy <= r; dy++) {
        for (let dx = -r; dx <= r; dx++) {
          if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
          const nx = x + dx;
          const ny = y + dy;
          if (this.passable(nx, ny, mode)) return { x: nx, y: ny };
        }
      }
    }
    return null;
  }
}
