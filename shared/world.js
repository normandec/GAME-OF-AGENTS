// Deterministic world generation for the Hellenic theatre.
// The server and the browser both call generateWorld(seed) and therefore see the
// exact same terrain, resource nodes and settlements.

import { LANDMASS } from './landmass.js';
import { makeNoise2D, makeRng, clamp, smoothstep, lerp } from './rng.js';
import { WORLD, SETTLEMENTS, NODE_TYPES } from './constants.js';

const LON0 = 18.85;
const LON1 = 29.7;
const LAT0 = 34.55;
const LAT1 = 41.85;

export const BIOME = {
  SEA: 0,
  SHALLOW: 1,
  BEACH: 2,
  GRASS: 3,
  MEADOW: 4,
  FOREST: 5,
  HILLS: 6,
  ROCK: 7,
  HIGH: 8,
  MARSH: 9,
};

export const BIOME_NAME = {
  0: 'Morje', 1: 'Plitvina', 2: 'Plaža', 3: 'Trava', 4: 'LIVada',
  5: 'Gozd', 6: 'Kras', 7: 'Kamenje', 8: 'Vrhovi', 9: 'Močvirje',
};

function pointInRing(x, y, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const xi = ring[i][0];
    const yi = ring[i][1];
    const xj = ring[j][0];
    const yj = ring[j][1];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

function pointInLandmass(lon, lat) {
  for (let p = 0; p < LANDMASS.length; p++) {
    const ring = LANDMASS[p];
    let minX = Infinity; let maxX = -Infinity; let minY = Infinity; let maxY = -Infinity;
    for (const [x, y] of ring) {
      if (x < minX) minX = x; if (x > maxX) maxX = x;
      if (y < minY) minY = y; if (y > maxY) maxY = y;
    }
    if (lon < minX || lon > maxX || lat < minY || lat > maxY) continue;
    if (pointInRing(lon, lat, ring)) return true;
  }
  return false;
}

export function cellToLonLat(x, y) {
  return {
    lon: LON0 + ((x + 0.5) / WORLD.width) * (LON1 - LON0),
    lat: LAT1 - ((y + 0.5) / WORLD.height) * (LAT1 - LAT0),
  };
}

export function lonLatToCell(lon, lat) {
  return {
    x: Math.round(((lon - LON0) / (LON1 - LON0)) * WORLD.width - 0.5),
    y: Math.round(((LAT1 - lat) / (LAT1 - LAT0)) * WORLD.height - 0.5),
  };
}

/**
 * Chamfer distance transform: the distance from every cell to the nearest
 * cell whose land flag equals `fromLand`. Used to build a coastal falloff on
 * both sides of the shoreline.
 */
function distanceFrom(land, w, h, fromLand) {
  const n = w * h;
  const dist = new Float32Array(n).fill(Infinity);
  for (let i = 0; i < n; i++) if ((land[i] === 1) === fromLand) dist[i] = 0;
  const diag = Math.SQRT2;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      let d = dist[i];
      if (x > 0) d = Math.min(d, dist[i - 1] + 1);
      if (y > 0) d = Math.min(d, dist[i - w] + 1);
      if (x > 0 && y > 0) d = Math.min(d, dist[i - w - 1] + diag);
      if (x < w - 1 && y > 0) d = Math.min(d, dist[i - w + 1] + diag);
      dist[i] = d;
    }
  }
  for (let y = h - 1; y >= 0; y--) {
    for (let x = w - 1; x >= 0; x--) {
      const i = y * w + x;
      let d = dist[i];
      if (x < w - 1) d = Math.min(d, dist[i + 1] + 1);
      if (y < h - 1) d = Math.min(d, dist[i + w] + 1);
      if (x < w - 1 && y < h - 1) d = Math.min(d, dist[i + w + 1] + diag);
      if (x > 0 && y < h - 1) d = Math.min(d, dist[i + w - 1] + diag);
      dist[i] = d;
    }
  }
  return dist;
}

/** Build the heightmap, biome map, rivers, resource nodes and settlements. */
export function generateWorld(seed) {
  const w = WORLD.width;
  const h = WORLD.height;
  const rng = makeRng(seed);
  const noise = makeNoise2D(seed);
  const heights = new Int16Array(w * h);
  const biome = new Uint8Array(w * h);
  const land = new Uint8Array(w * h);

  // Raw elevation field. The shoreline is not known yet, so the land keeps its
  // natural relief and the coast is shaped in the next step.
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const { lon, lat } = cellToLonLat(x, y);
      const isLand = pointInLandmass(lon, lat);
      land[y * w + x] = isLand ? 1 : 0;
      const nx = x * 0.055;
      const ny = y * 0.055;
      if (isLand) {
        const ridge = noise.ridge(nx * 0.62 + 11.3, ny * 0.62 - 4.7, 4);
        const rolling = noise.fbm(nx * 1.6, ny * 1.6, 4);
        const massif = smoothstep(0.42, 0.86, noise.fbm(nx * 0.55 + 31, ny * 0.55 + 17, 3) * 0.5 + 0.5);
        let height = 6 + rolling * 12 + ridge * ridge * 96 * (0.35 + massif * 0.9);
        if (height < 2.5) height = 2.5;
        heights[y * w + x] = height;
      } else {
        const d = noise.fbm(nx * 0.8 - 9, ny * 0.8 + 21, 3);
        heights[y * w + x] = -2 - (d * 0.5 + 0.5) * 46;
      }
    }
  }

  // Distance to the shoreline on both sides of the coast.
  const distToWater = distanceFrom(land, w, h, false);
  const distToLand = distanceFrom(land, w, h, true);

  // Shape the coast: land climbs from a beach to its full relief inland and
  // the sea deepens gradually into a shelf. Without this the shoreline is a
  // cliff, which blocks the coastal roads and the disembark beaches.
  // The coast: the ground rises out of the water over the first few cells
  // and reaches its natural relief further inland. A hard cap would flatten
  // the hills into mesas, so the relief is blended in instead.
  const COAST_BLEND = 8;
  for (let i = 0; i < w * h; i++) {
    if (land[i]) {
      const fade = smoothstep(0, 1, Math.min(1, distToWater[i] / COAST_BLEND));
      heights[i] = 2 + (heights[i] - 2) * fade;
    } else {
      const fade = smoothstep(0, 1, Math.min(1, distToLand[i] / 26));
      heights[i] = -(2 + 30 * fade);
    }
  }

  // Smooth the land so that coastlines and slopes read naturally. Only land
  // cells take part: averaging the seabed into the coast would push the
  // shoreline below sea level and turn every coastal plain into a lagoon.
  for (let pass = 0; pass < 5; pass++) {
    const copy = heights.slice();
    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        const i = y * w + x;
        if (!land[i]) continue;
        let sum = 0;
        let count = 0;
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            const n = (y + dy) * w + (x + dx);
            if (!land[n]) continue;
            sum += copy[n];
            count++;
          }
        }
        if (!count) continue;
        heights[i] = Math.max(1, sum / count);
      }
    }
  }

  // Rivers: walk downhill from a highland spring until the sea and carve a channel.
  const rivers = [];
  const riverCount = 7;
  for (let r = 0; r < riverCount; r++) {
    let best = null;
    for (let attempt = 0; attempt < 900; attempt++) {
      const x = rng.int(2, w - 3);
      const y = rng.int(2, h - 3);
      const i = y * w + x;
      if (!land[i] || heights[i] < 34) continue;
      if (rivers.some((rv) => Math.hypot(rv[0] - x, rv[1] - y) < 14)) continue;
      best = { x, y, i };
      break;
    }
    if (!best) continue;
    const path = [];
    let cx = best.x;
    let cy = best.y;
    let guard = 0;
    while (guard++ < 400) {
      path.push([cx, cy]);
      let lowest = -Infinity;
      let next = null;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          if (!dx && !dy) continue;
          const nx = cx + dx;
          const ny = cy + dy;
          if (nx < 1 || ny < 1 || nx >= w - 1 || ny >= h - 1) continue;
          const ni = ny * w + nx;
          if (!land[ni]) { next = null; }
          if (!next || heights[ni] < lowest) { lowest = heights[ni]; next = [nx, ny]; }
        }
      }
      if (!next) break;
      const ni = next[1] * w + next[0];
      if (!land[ni]) break;
      cx = next[0];
      cy = next[1];
      if (heights[ni] <= 3) break;
    }
    if (path.length > 10) {
      rivers.push(path);
      for (const [px, py] of path) {
        const pi = py * w + px;
        heights[pi] = Math.max(1, Math.round(heights[pi] * 0.55));
      }
    }
  }

  // Biome classification from height, slope and a moisture field.
  const moisture = makeNoise2D(seed + 977);
  const distToWaterBiome = distanceFrom(land, w, h, false);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const height = heights[i];
      if (!land[i]) {
        const depth = -height;
        biome[i] = depth <= 4 ? BIOME.SHALLOW : BIOME.SEA;
        continue;
      }
      // Slope is measured on the ground surface so that the shoreline does
      // not read as a cliff.
      const hx = Math.max(0, heights[i + (x < w - 1 ? 1 : 0)]) - Math.max(0, heights[i - (x > 0 ? 1 : 0)]);
      const hy = Math.max(0, heights[i + (y < h - 1 ? w : 0)]) - Math.max(0, heights[i - (y > 0 ? w : 0)]);
      const slope = Math.hypot(hx, hy) / (2 * WORLD.cell);
      const wet = moisture.fbm(x * 0.08, y * 0.08, 3) * 0.5 + 0.5;
      // The beach is the strip right at the waterline, not every low cell.
      if (distToWaterBiome[i] <= 1 && height <= 7) biome[i] = BIOME.BEACH;
      else if (height > 42) biome[i] = BIOME.HIGH;
      else if (height > 32) biome[i] = BIOME.ROCK;
      else if (slope > 0.62) biome[i] = BIOME.ROCK;
      else if (height > 20) biome[i] = BIOME.HILLS;
      else if (wet > 0.62 && height < 12) biome[i] = BIOME.MARSH;
      else if (wet > 0.55) biome[i] = BIOME.FOREST;
      else if (wet > 0.4) biome[i] = BIOME.MEADOW;
      else biome[i] = BIOME.GRASS;
    }
  }

  // Resource nodes: real, finite, walk-to-and-harvest sources.
  const nodes = [];
  const nodeRng = makeRng(seed + 31337);
  const treeChance = 0.5;
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      const b = biome[i];
      const r = nodeRng();
      let type = null;
      if (b === BIOME.FOREST && r < treeChance) type = 'tree';
      else if (b === BIOME.MEADOW && r < 0.16) type = 'grass';
      else if ((b === BIOME.GRASS || b === BIOME.BEACH) && r < 0.05) type = 'olive';
      else if (b === BIOME.HILLS && r < 0.1) type = 'stone_node';
      else if ((b === BIOME.ROCK || b === BIOME.HIGH) && r < 0.13) type = nodeRng() < 0.4 ? 'gold_node' : 'iron_node';
      if (!type) continue;
      const def = NODE_TYPES[type];
      nodes.push({
        id: `nd${nodes.length}`,
        type,
        x: x + 0.5 + (nodeRng() - 0.5) * 0.6,
        y: y + 0.5 + (nodeRng() - 0.5) * 0.6,
        cellX: x,
        cellY: y,
        amount: def.amount,
        maxAmount: def.amount,
        rate: def.rate,
        resource: def.resource,
      });
    }
  }
  // Fishing grounds in shallow water close to land.
  for (let y = 2; y < h - 2; y++) {
    for (let x = 2; x < w - 2; x++) {
      const i = y * w + x;
      if (biome[i] !== BIOME.SHALLOW) continue;
      if (nodeRng() > 0.035) continue;
      let nearLand = false;
      for (let dy = -2; dy <= 2 && !nearLand; dy++) {
        for (let dx = -2; dx <= 2; dx++) {
          if (land[(y + dy) * w + x + dx]) { nearLand = true; break; }
        }
      }
      if (!nearLand) continue;
      const def = NODE_TYPES.fish;
      nodes.push({
        id: `nd${nodes.length}`,
        type: 'fish',
        x: x + 0.5,
        y: y + 0.5,
        cellX: x,
        cellY: y,
        amount: def.amount,
        maxAmount: def.amount,
        rate: def.rate,
        resource: 'food',
      });
    }
  }

  // Settlements snapped onto land next to the real geographic position.
  const settlements = [];
  for (const s of SETTLEMENTS) {
    const cell = lonLatToCell(s.lon, s.lat);
    let best = null;
    let bestScore = Infinity;
    for (let dy = -6; dy <= 6; dy++) {
      for (let dx = -6; dx <= 6; dx++) {
        const x = cell.x + dx;
        const y = cell.y + dy;
        if (x < 1 || y < 1 || x >= w - 1 || y >= h - 1) continue;
        const i = y * w + x;
        if (!land[i]) continue;
        const score = Math.hypot(dx, dy) - heights[i] * 0.01;
        if (score < bestScore) { bestScore = score; best = { x, y }; }
      }
    }
    if (!best) continue;
    settlements.push({
      id: s.id,
      name: s.name,
      local: s.local,
      cellX: best.x,
      cellY: best.y,
      x: best.x + 0.5,
      y: best.y + 0.5,
      capital: s.capital || null,
      tier: s.tier,
      coast: s.coast,
      owner: s.capital || null,
      hp: 1,
      maxHp: 1,
      buildRadius: 7,
      captureProgress: 0,
    });
  }

  return {
    seed,
    width: w,
    height: h,
    cell: WORLD.cell,
    heights,
    biome,
    land,
    rivers,
    nodes,
    settlements,
    depth: (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? -60 : heights[y * w + x]),
    isLand: (x, y) => x >= 0 && y >= 0 && x < w && y < h && land[y * w + x] === 1,
    isWater: (x, y) => x >= 0 && y >= 0 && x < w && y < h && land[y * w + x] === 0,
  };
}

/** Height above sea level in world units (metres). */
export function heightAt(world, x, y) {
  const gx = Math.floor(x);
  const gy = Math.floor(y);
  if (gx < 0 || gy < 0 || gx >= world.width || gy >= world.height) return -40;
  const fx = x - gx;
  const fy = y - gy;
  const h00 = world.heights[gy * world.width + gx];
  const h10 = world.heights[gy * world.width + Math.min(gx + 1, world.width - 1)];
  const h01 = world.heights[Math.min(gy + 1, world.height - 1) * world.width + gx];
  const h11 = world.heights[Math.min(gy + 1, world.height - 1) * world.width + Math.min(gx + 1, world.width - 1)];
  return lerp(lerp(h00, h10, fx), lerp(h01, h11, fx), fy);
}

export function biomeAt(world, x, y) {
  const gx = Math.floor(x);
  const gy = Math.floor(y);
  if (gx < 0 || gy < 0 || gx >= world.width || gy >= world.height) return BIOME.SEA;
  return world.biome[gy * world.width + gx];
}

/** Slope in rise/run, used for movement cost and build validation. */
export function slopeAt(world, x, y) {
  const e = 1;
  const hx = heightAt(world, x + e, y) - heightAt(world, x - e, y);
  const hy = heightAt(world, x, y + e) - heightAt(world, x, y - e);
  return Math.hypot(hx, hy) / (2 * e * WORLD.cell);
}

export function describeNode(type) {
  return NODE_TYPES[type] ? NODE_TYPES[type].label : type;
}
