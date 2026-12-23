// Procedural models for GAME OF AGENTS.
// Everything is generated in code: a Greek architecture kit for buildings and
// individual people, horses, siege engines and ships. No external art assets.

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const CIV = {
  blue: { cloth: 0x2f6fb5, trim: 0xd9b45a, skin: 0xc79a6b, accent: 0xf2e3bb, leather: 0x6b4b32 },
  red: { cloth: 0x8f2f22, trim: 0xb98b3f, skin: 0xb98457, accent: 0xe8c07a, leather: 0x4e3524 },
};

export function civColors(side) { return CIV[side] || CIV.blue; }

function paint(geometry, color) {
  const count = geometry.attributes.position.count;
  const array = new Float32Array(count * 3);
  const c = new THREE.Color(color);
  for (let i = 0; i < count; i++) {
    array[i * 3] = c.r; array[i * 3 + 1] = c.g; array[i * 3 + 2] = c.b;
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(array, 3));
  return geometry;
}

function box(w, h, d, color, x = 0, y = 0, z = 0, ry = 0) {
  const g = new THREE.BoxGeometry(w, h, d);
  if (ry) g.rotateY(ry);
  g.translate(x, y, z);
  return paint(g, color);
}

function cyl(rt, rb, h, color, seg = 10, x = 0, y = 0, z = 0) {
  const g = new THREE.CylinderGeometry(rt, rb, h, seg);
  g.translate(x, y, z);
  return paint(g, color);
}

function cone(r, h, color, seg = 8, x = 0, y = 0, z = 0) {
  const g = new THREE.ConeGeometry(r, h, seg);
  g.translate(x, y, z);
  return paint(g, color);
}

function sphere(r, color, seg = 8, x = 0, y = 0, z = 0, rings = null) {
  const g = new THREE.SphereGeometry(r, seg, rings ?? Math.max(4, seg >> 1));
  g.translate(x, y, z);
  return paint(g, color);
}

function merge(parts) {
  const cleaned = parts.filter(Boolean).map((g) => (g.index ? g.toNonIndexed() : g));
  const merged = mergeGeometries(cleaned, false);
  merged.computeVertexNormals();
  return merged;
}

/** Triangular pediment used by temples and civic buildings. */
function pediment(width, height, depth, color, y = 0) {
  const shape = new THREE.Shape();
  shape.moveTo(-width / 2, 0);
  shape.lineTo(width / 2, 0);
  shape.lineTo(0, height);
  shape.closePath();
  const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false });
  g.translate(0, y, -depth / 2);
  return paint(g, color);
}

// ------------------------------------------------------------------ nature

export function makeTree(variant = 0) {
  // The nature models are drawn hundreds of times, so they stay deliberately
  // simple: a trunk and one or two crowns, nothing more.
  const parts = [];
  const trunk = variant % 3 === 0 ? 0x6b4a2f : variant % 3 === 1 ? 0x5c3f28 : 0x74512f;
  parts.push(cyl(0.12, 0.2, 2.0, trunk, 5, 0, 1.0, 0));
  if (variant % 3 === 2) {
    // cypress: tall and narrow
    parts.push(cone(0.62, 3.1, 0x37532f, 6, 0, 3.0, 0));
    parts.push(cone(0.45, 2.2, 0x3f5f34, 6, 0, 4.4, 0));
  } else {
    // broadleaf: one round crown with a lighter top
    parts.push(sphere(1.05, 0x4f7038, 5, 0, 2.6, 0, 3));
    parts.push(sphere(0.62, 0x5d8240, 4, 0.32, 2.95, 0.14, 3));
  }
  return merge(parts);
}

export function makeOlive() {
  const parts = [
    cyl(0.13, 0.2, 1.6, 0x7b6a4a, 5, 0, 0.8, 0),
    sphere(0.9, 0x6f8a5a, 5, 0, 2.0, 0, 3),
  ];
  return merge(parts);
}

export function makeBush() {
  return merge([
    sphere(0.52, 0x4f6b39, 5, 0, 0.35, 0, 3),
  ]);
}

export function makeRock() {
  return merge([
    box(1.1, 0.8, 0.9, 0x8d8a82, 0, 0.4, 0, 0.4),
    box(0.7, 0.6, 0.6, 0x9b978e, 0.35, 0.75, 0.15, 1.1),
  ]);
}

export function makeGoldNode() {
  return merge([
    box(0.9, 0.5, 0.8, 0x7d6a55, 0, 0.25, 0, 0.5),
    box(0.3, 0.22, 0.26, 0xd9b45a, 0.16, 0.56, 0.1),
    box(0.22, 0.18, 0.2, 0xe6cd86, -0.2, 0.52, -0.15),
  ]);
}

export function makeIronNode() {
  return merge([
    box(0.95, 0.55, 0.85, 0x6b5c4c, 0, 0.28, 0, 0.3),
    box(0.28, 0.2, 0.24, 0x8e7b62, 0.2, 0.6, 0.05),
  ]);
}

export function makeGrassTuft() {
  const parts = [];
  for (let i = 0; i < 3; i++) {
    const g = new THREE.ConeGeometry(0.13, 0.55 + (i % 2) * 0.18, 3);
    g.rotateZ((i - 1) * 0.2);
    g.translate((i - 1) * 0.16, 0.27, (i % 2) * 0.08);
    parts.push(paint(g, i % 2 ? 0x86a24f : 0x9bb45c));
  }
  return merge(parts);
}

// --------------------------------------------------------------- buildings

const STONE = 0xe4dcc4;
const STONE_DARK = 0xc9c0a6;
const MARBLE = 0xf2ecdb;
const TERRA = 0xc96f42;
const TERRACOTTA = 0xb45c34;
const TIMBER = 0x8a6136;
const TIMBER_DARK = 0x63441f;
const PLASTER = 0xe8dcc0;

function column(height, radius, color = MARBLE) {
  return merge([
    cyl(radius * 1.25, radius * 1.35, 0.16, color, 10, 0, 0.08, 0),
    cyl(radius * 0.92, radius, height, color, 10, 0, height / 2, 0),
    cyl(radius * 1.3, radius * 1.2, 0.18, color, 10, 0, height + 0.09, 0),
  ]);
}

function pitchedRoof(w, d, h, color = TERRA) {
  const shape = new THREE.Shape();
  shape.moveTo(-w / 2, 0); shape.lineTo(w / 2, 0); shape.lineTo(0, h); shape.closePath();
  const g = new THREE.ExtrudeGeometry(shape, { depth: d, bevelEnabled: false });
  g.translate(0, 0, -d / 2);
  return paint(g, color);
}

function banner(x, y, z, color, height = 1.6) {
  return merge([
    cyl(0.035, 0.035, height, 0x5c4630, 5, x, y + height / 2, z),
    box(0.02, 0.42, 0.34, color, x + 0.18, y + height - 0.26, z),
  ]);
}

export function makeBuilding(type, side = 'blue', phase = 'complete') {
  const c = civColors(side);
  switch (type) {
    case 'house': {
      const parts = [
        box(2.4, 1.7, 2.2, PLASTER, 0, 0.85, 0),
        box(2.6, 0.18, 2.4, STONE_DARK, 0, 0.09, 0),
        pitchedRoof(2.7, 2.5, 0.95, TERRACOTTA).clone().translate(0, 1.7, 0),
        box(0.5, 0.85, 0.08, 0x4a3524, 0, 0.43, 1.12),
        box(0.34, 0.34, 0.06, 0x3d4a52, -0.75, 1.15, 1.12),
        box(0.06, 0.55, 0.06, TIMBER_DARK, 1.05, 2.0, 0.9),
      ];
      return merge(parts);
    }
    case 'warehouse': {
      const parts = [
        box(3.2, 1.5, 2.6, STONE, 0, 0.75, 0),
        box(3.4, 0.2, 2.8, STONE_DARK, 0, 0.1, 0),
        pitchedRoof(3.5, 2.9, 0.8, TERRA).clone().translate(0, 1.5, 0),
        box(0.9, 0.95, 0.1, TIMBER_DARK, 0, 0.48, 1.33),
        box(0.3, 0.3, 0.26, TIMBER, -1.0, 0.25, 1.5),
        box(0.26, 0.26, 0.26, TIMBER, -0.6, 0.23, 1.55),
      ];
      return merge(parts);
    }
    case 'barracks': {
      const parts = [
        box(3.4, 0.3, 2.8, STONE_DARK, 0, 0.15, 0),
        box(3.0, 1.6, 2.4, PLASTER, 0, 1.1, 0),
        pitchedRoof(3.3, 2.7, 0.9, TERRA).clone().translate(0, 1.9, 0),
        column(1.7, 0.17, MARBLE).clone().translate(-1.1, 0.3, 1.35),
        column(1.7, 0.17, MARBLE).clone().translate(1.1, 0.3, 1.35),
        box(0.7, 0.95, 0.12, TIMBER_DARK, 0, 0.48, 1.24),
        banner(1.35, 1.9, 1.0, c.cloth),
      ];
      return merge(parts);
    }
    case 'archery_range': {
      const parts = [
        box(3.0, 1.5, 2.4, PLASTER, 0, 0.75, 0),
        pitchedRoof(3.3, 2.7, 0.8, TERRA).clone().translate(0, 1.5, 0),
        cyl(0.06, 0.06, 1.0, TIMBER, 6, 0, 2.0, 0),
        box(0.04, 0.04, 0.9, 0x8a6a3a, 0, 2.35, 0),
        banner(-1.2, 1.5, 0.9, c.cloth, 1.2),
      ];
      return merge(parts);
    }
    case 'stable': {
      const parts = [
        box(3.4, 1.4, 2.6, TIMBER, 0, 0.7, 0),
        pitchedRoof(3.6, 2.8, 0.7, 0x9a5330).clone().translate(0, 1.4, 0),
        box(0.45, 0.7, 0.08, 0x2b1d12, -0.7, 0.35, 1.32),
        box(0.45, 0.7, 0.08, 0x2b1d12, 0.7, 0.35, 1.32),
        box(0.12, 0.9, 0.12, TIMBER_DARK, 0, 2.1, 0),
      ];
      return merge(parts);
    }
    case 'workshop': {
      const parts = [
        box(3.0, 1.5, 2.4, STONE, 0, 0.75, 0),
        box(3.2, 0.18, 2.6, STONE_DARK, 0, 0.09, 0),
        pitchedRoof(3.3, 2.7, 0.75, 0xa9552f).clone().translate(0, 1.5, 0),
        box(0.6, 0.6, 0.5, 0x3a2b1d, 1.0, 1.95, -0.4),
        cyl(0.12, 0.14, 0.9, 0x5a4a3a, 6, -0.9, 2.0, 0.3),
      ];
      return merge(parts);
    }
    case 'market': {
      const parts = [
        box(2.8, 0.25, 2.6, STONE_DARK, 0, 0.12, 0),
        column(2.0, 0.15, MARBLE).clone().translate(-1.2, 0.25, -1.0),
        column(2.0, 0.15, MARBLE).clone().translate(1.2, 0.25, -1.0),
        column(2.0, 0.15, MARBLE).clone().translate(-1.2, 0.25, 1.0),
        column(2.0, 0.15, MARBLE).clone().translate(1.2, 0.25, 1.0),
        box(3.1, 0.14, 2.9, c.cloth, 0, 2.35, 0),
        box(1.0, 0.5, 0.6, TIMBER, -0.7, 0.45, 0.6),
        box(1.0, 0.5, 0.6, TIMBER, 0.7, 0.45, -0.5),
        sphere(0.22, 0xd8a441, 6, -0.7, 0.85, 0.6),
      ];
      return merge(parts);
    }
    case 'temple': {
      const parts = [
        box(4.4, 0.3, 3.0, MARBLE, 0, 0.15, 0),
        box(4.0, 0.2, 2.6, STONE_DARK, 0, 0.4, 0),
      ];
      for (let i = 0; i < 4; i++) {
        parts.push(column(2.6, 0.19).clone().translate(-1.55 + i * 1.03, 0.5, 1.05));
        parts.push(column(2.6, 0.19).clone().translate(-1.55 + i * 1.03, 0.5, -1.05));
      }
      parts.push(box(4.4, 0.35, 2.6, MARBLE, 0, 3.25, 0));
      const p = pediment(4.4, 1.1, 2.6, MARBLE, 0);
      parts.push(p.clone().translate(0, 3.4, 0));
      parts.push(banner(2.1, 3.5, 0, c.cloth, 1.4));
      return merge(parts);
    }
    case 'tower': {
      const parts = [
        box(2.0, 0.3, 2.0, STONE_DARK, 0, 0.15, 0),
        cyl(0.85, 1.0, 4.2, STONE, 8, 0, 2.4, 0),
        cyl(1.05, 1.05, 0.3, MARBLE, 8, 0, 4.6, 0),
        box(0.5, 0.6, 0.1, 0x2f261c, 0, 2.0, 0.92),
        banner(0.9, 4.7, 0, c.cloth, 1.5),
      ];
      return merge(parts);
    }
    case 'wall': {
      return merge([
        box(2.4, 2.6, 0.9, STONE, 0, 1.3, 0),
        box(2.6, 0.25, 1.05, STONE_DARK, 0, 2.72, 0),
        box(0.3, 0.7, 1.0, STONE_DARK, -0.9, 2.9, 0),
        box(0.3, 0.7, 1.0, STONE_DARK, 0.9, 2.9, 0),
      ]);
    }
    case 'gate': {
      return merge([
        box(0.7, 3.0, 1.0, STONE, -1.1, 1.5, 0),
        box(0.7, 3.0, 1.0, STONE, 1.1, 1.5, 0),
        box(2.9, 0.5, 1.1, STONE_DARK, 0, 3.25, 0),
        box(1.4, 2.2, 0.16, TIMBER_DARK, 0, 1.1, 0),
        banner(0, 3.5, 0, c.cloth, 1.1),
      ]);
    }
    case 'bridge': {
      const parts = [
        box(3.0, 0.2, 1.5, TIMBER, 0, 0.6, 0),
        box(3.0, 0.12, 0.16, TIMBER_DARK, 0, 0.9, 0.68),
        box(3.0, 0.12, 0.16, TIMBER_DARK, 0, 0.9, -0.68),
      ];
      for (let i = -1; i <= 1; i++) parts.push(cyl(0.12, 0.12, 0.7, TIMBER_DARK, 6, i, 0.3, 0.65));
      for (let i = -1; i <= 1; i++) parts.push(cyl(0.12, 0.12, 0.7, TIMBER_DARK, 6, i, 0.3, -0.65));
      return merge(parts);
    }
    case 'port': {
      const parts = [
        box(3.2, 0.25, 2.0, TIMBER, 0, 0.5, 0),
        box(0.25, 0.6, 2.0, TIMBER_DARK, -1.5, 0.2, 0),
        box(0.25, 0.6, 2.0, TIMBER_DARK, 1.5, 0.2, 0),
        cyl(0.08, 0.08, 2.2, TIMBER, 6, -1.0, 1.6, 0.8),
        cyl(0.08, 0.08, 2.2, TIMBER, 6, 1.0, 1.6, 0.8),
        box(0.2, 0.2, 1.8, TIMBER_DARK, 0, 2.6, 0),
        box(0.7, 0.5, 0.6, TIMBER, -0.6, 0.95, 0),
      ];
      return merge(parts);
    }
    case 'shipyard': {
      const parts = [
        box(3.4, 0.25, 2.6, TIMBER, 0, 0.5, 0),
        box(3.6, 0.12, 2.8, TIMBER_DARK, 0, 0.2, 0),
        box(1.6, 1.4, 1.6, TIMBER, -0.8, 1.3, -0.4),
        pitchedRoof(1.9, 1.9, 0.6, 0x9a5330).clone().translate(-0.8, 2.0, -0.4),
        cyl(0.07, 0.07, 2.6, TIMBER, 6, 1.0, 1.9, 0.6),
        box(0.05, 0.9, 1.1, c.cloth, 1.05, 2.6, 0.6),
      ];
      return merge(parts);
    }
    case 'farm': {
      const parts = [];
      for (let i = 0; i < 3; i++) {
        parts.push(box(0.9, 0.08, 2.4, 0x8a6a44, -1.1 + i * 1.1, 0.06, 0));
      }
      return merge(parts);
    }
    case 'quarry':
    case 'mine': {
      const parts = [
        box(2.4, 0.7, 2.0, 0x8b8272, 0, 0.35, 0, 0.3),
        box(1.2, 0.5, 1.0, 0x9c9282, 0.4, 0.85, 0.1, 0.8),
      ];
      if (type === 'mine') {
        parts.push(box(1.6, 1.0, 1.4, 0x6d6354, 0, 0.5, 0));
        parts.push(box(0.9, 0.8, 0.8, 0x1b1510, 0, 0.55, 0.35));
        parts.push(cyl(0.08, 0.08, 1.2, TIMBER_DARK, 5, 0.7, 1.3, 0.2));
      }
      return merge(parts);
    }
    case 'fishing_hut': {
      return merge([
        box(1.8, 1.2, 1.6, TIMBER, 0, 0.6, 0),
        pitchedRoof(2.0, 1.8, 0.6, 0x9a5330).clone().translate(0, 1.2, 0),
        box(1.6, 0.1, 0.35, TIMBER_DARK, 0, 0.25, 1.3),
      ]);
    }
    case 'road': {
      return merge([box(2.6, 0.06, 2.6, 0xb3a48a, 0, 0.03, 0)]);
    }
    case 'city_center': {
      const parts = [
        box(6.0, 0.4, 5.0, MARBLE, 0, 0.2, 0),
        box(5.4, 0.3, 4.4, STONE_DARK, 0, 0.55, 0),
        box(4.6, 2.6, 3.6, STONE, 0, 2.0, 0),
      ];
      for (let i = 0; i < 4; i++) {
        parts.push(column(2.4, 0.22).clone().translate(-1.8 + i * 1.2, 0.7, 1.7));
        parts.push(column(2.4, 0.22).clone().translate(-1.8 + i * 1.2, 0.7, -1.7));
      }
      parts.push(box(5.0, 0.4, 4.0, MARBLE, 0, 3.5, 0));
      parts.push(pediment(5.0, 1.3, 4.0, MARBLE, 0).clone().translate(0, 3.7, 0));
      parts.push(box(1.2, 1.4, 0.2, TIMBER_DARK, 0, 1.4, 1.85));
      parts.push(banner(2.4, 3.9, 1.4, c.cloth, 2.0));
      parts.push(banner(-2.4, 3.9, 1.4, c.cloth, 2.0));
      return merge(parts);
    }
    default: {
      return merge([box(2.0, 1.6, 2.0, PLASTER, 0, 0.8, 0), pitchedRoof(2.2, 2.2, 0.7, TERRA).clone().translate(0, 1.6, 0)]);
    }
  }
}

/**
 * A polis rendered on the map: a walled acropolis with a temple, houses and
 * a banner. Capitals get the full monumental treatment.
 */
export function makeCity(isCapital = false, owner = null) {
  const parts = [];
  const accent = owner === 'red' ? 0x8f2f22 : owner === 'blue' ? 0x2f6fb5 : 0x9a8b6a;
  const scale = isCapital ? 1.45 : 1;

  // The acropolis rock the town stands on.
  parts.push(cyl(4.6 * scale, 5.4 * scale, 0.7, 0x9c9078, 14, 0, 0.35, 0));
  // Fortification wall: a ring of tangential blocks with square towers.
  const wallR = 4.2 * scale;
  const segments = 16;
  for (let i = 0; i < segments; i++) {
    const a = (i / segments) * Math.PI * 2;
    const x = Math.cos(a) * wallR;
    const z = Math.sin(a) * wallR;
    // Tangential orientation: the block runs along the ring, not across it.
    parts.push(box(1.75 * scale, 1.4 * scale, 0.8 * scale, STONE_DARK, x, 0.9 * scale, z, a + Math.PI / 2));
    if (i % 4 === 0) {
      parts.push(box(1.1 * scale, 2.1 * scale, 1.1 * scale, STONE, x, 1.2 * scale, z, a + Math.PI / 4));
      parts.push(box(1.25 * scale, 0.16 * scale, 1.25 * scale, STONE_DARK, x, 2.3 * scale, z, a + Math.PI / 4));
    }
  }
  // Main temple with columns and a pediment.
  parts.push(box(3.4 * scale, 0.35 * scale, 2.6 * scale, STONE, 0, 0.85 * scale, 0));
  for (let i = 0; i < 4; i++) {
    const t = -1.4 + i * 0.93;
    parts.push(cyl(0.2 * scale, 0.24 * scale, 2.1 * scale, MARBLE, 8, t * scale, 1.95 * scale, 1.0 * scale));
    parts.push(cyl(0.2 * scale, 0.24 * scale, 2.1 * scale, MARBLE, 8, t * scale, 1.95 * scale, -1.0 * scale));
  }
  parts.push(box(3.6 * scale, 0.34 * scale, 2.9 * scale, STONE, 0, 3.1 * scale, 0));
  const ped = pediment(3.4 * scale, 1.1 * scale, 2.6 * scale, MARBLE, 3.27 * scale);
  ped.rotateY(Math.PI / 2);
  parts.push(ped);
  // A cluster of houses inside the walls.
  const houses = isCapital ? 8 : 5;
  for (let i = 0; i < houses; i++) {
    const a = (i / houses) * Math.PI * 2 + 0.6;
    const r = 2.6 * scale;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    const h = 1.0 + (i % 3) * 0.18;
    parts.push(box(1.3 * scale, h * scale, 1.2 * scale, PLASTER, x, (0.7 + h / 2) * scale, z, a));
    const roof = pitchedRoof(1.5 * scale, 1.4 * scale, 0.5 * scale, TERRACOTTA).clone();
    roof.rotateY(a);
    roof.translate(x, (0.7 + h) * scale, z);
    parts.push(roof);
  }
  // The banner marks the owner.
  parts.push(banner(0, 0.7 * scale, 2.4 * scale, accent, 2.4 * scale));
  return merge(parts);
}

/** Visual for a building that is still under construction. */
export function makeConstructionSite(type, side = 'blue', progress = 0.5) {
  const c = civColors(side);
  const parts = [];
  const h = 0.3 + progress * 2.2;
  parts.push(box(2.4, 0.2, 2.2, 0xb5a184, 0, 0.1, 0));
  parts.push(box(2.0, h, 1.8, 0xd7c49f, 0, h / 2 + 0.2, 0));
  if (progress > 0.45) {
    parts.push(box(2.2, 0.2, 2.0, 0xc0a97f, 0, h + 0.3, 0));
  }
  for (const [sx, sz] of [[-1.1, -1.1], [1.1, -1.1], [-1.1, 1.1], [1.1, 1.1]]) {
    parts.push(cyl(0.06, 0.06, 1.6, TIMBER_DARK, 5, sx, 0.8, sz));
  }
  parts.push(box(2.2, 0.1, 0.1, TIMBER_DARK, 0, 1.5, -1.1));
  parts.push(box(0.1, 0.1, 2.2, TIMBER_DARK, -1.1, 1.5, 0));
  parts.push(banner(0, 1.6, 0, c.cloth, 1.0));
  return merge(parts);
}

// ------------------------------------------------------------------- people

function humanBase(side, scale = 1) {
  const c = civColors(side);
  const parts = [
    cyl(0.07, 0.09, 0.44, c.leather, 6, -0.07, 0.22, 0),
    cyl(0.07, 0.09, 0.44, c.leather, 6, 0.07, 0.22, 0),
    box(0.34, 0.42, 0.22, c.cloth, 0, 0.64, 0),
    cyl(0.055, 0.055, 0.34, c.skin, 6, -0.21, 0.6, 0),
    cyl(0.055, 0.055, 0.34, c.skin, 6, 0.21, 0.6, 0),
    sphere(0.13, c.skin, 7, 0, 0.95, 0),
  ];
  const g = merge(parts);
  g.scale(scale, scale, scale);
  return g;
}

export function makeWorker(side = 'blue') {
  const parts = [humanBase(side, 0.95)];
  const g = merge(parts);
  const tool = merge([
    cyl(0.03, 0.03, 0.55, TIMBER, 5, 0, 0.28, 0),
    box(0.16, 0.16, 0.05, 0x9aa0a6, 0, 0.58, 0),
  ]);
  tool.translate(0.24, 0.5, 0.12);
  return merge([g, tool]);
}

export function makeHoplite(side = 'blue') {
  const c = civColors(side);
  const parts = [humanBase(side, 1.05)];
  parts.push(sphere(0.15, 0xb08d4e, 8, 0, 1.02, 0));
  parts.push(box(0.05, 0.12, 0.22, c.trim, 0, 1.14, -0.02));
  parts.push(cyl(0.022, 0.022, 2.0, TIMBER, 5, 0.24, 0.85, -0.05));
  parts.push(cone(0.05, 0.22, 0xb9bec2, 5, 0.24, 1.95, -0.05));
  const shield = cyl(0.28, 0.28, 0.05, c.cloth, 12, -0.26, 0.66, 0.14);
  shield.rotateX(Math.PI / 2);
  parts.push(shield);
  parts.push(cyl(0.09, 0.09, 0.07, c.trim, 10, -0.26, 0.66, 0.18));
  return merge(parts);
}

export function makePike(side = 'blue') {
  const c = civColors(side);
  const parts = [humanBase(side, 1.0)];
  parts.push(sphere(0.145, 0xa8894a, 8, 0, 1.02, 0));
  parts.push(cyl(0.022, 0.022, 2.3, TIMBER, 5, 0.22, 0.95, 0));
  parts.push(cone(0.05, 0.24, 0xb9bec2, 5, 0.22, 2.2, 0));
  parts.push(box(0.28, 0.05, 0.05, c.trim, 0, 0.72, 0.1));
  return merge(parts);
}

export function makeArcher(side = 'blue') {
  const c = civColors(side);
  const parts = [humanBase(side, 0.95)];
  parts.push(sphere(0.13, 0x8d6a3f, 8, 0, 0.98, 0));
  const bow = new THREE.TorusGeometry(0.22, 0.022, 5, 12, Math.PI * 1.1);
  bow.rotateY(Math.PI / 2);
  bow.translate(0.2, 0.72, 0.05);
  parts.push(paint(bow, 0x8a6136));
  parts.push(box(0.03, 0.03, 0.4, 0xe8e0cf, 0.2, 0.72, 0.05));
  parts.push(box(0.1, 0.22, 0.14, c.leather, -0.16, 0.72, -0.12));
  return merge(parts);
}

export function makeScout(side = 'blue') {
  const parts = [humanBase(side, 0.92)];
  parts.push(sphere(0.13, 0x8d6a3f, 8, 0, 0.98, 0));
  parts.push(cyl(0.02, 0.02, 1.6, TIMBER, 5, 0.2, 0.85, 0));
  parts.push(cone(0.04, 0.18, 0xb9bec2, 5, 0.2, 1.7, 0));
  return merge(parts);
}

export function makeCavalry(side = 'blue') {
  const c = civColors(side);
  const horse = merge([
    box(0.5, 0.55, 1.3, 0x5b4433, 0, 0.78, 0),
    box(0.32, 0.42, 0.4, 0x6a5040, 0, 1.05, 0.62),
    cyl(0.07, 0.07, 0.7, 0x4a3729, 6, -0.16, 0.34, 0.45),
    cyl(0.07, 0.07, 0.7, 0x4a3729, 6, 0.16, 0.34, 0.45),
    cyl(0.07, 0.07, 0.7, 0x4a3729, 6, -0.16, 0.34, -0.45),
    cyl(0.07, 0.07, 0.7, 0x4a3729, 6, 0.16, 0.34, -0.45),
    box(0.1, 0.3, 0.12, 0x3a2b20, 0, 0.92, 0.78),
  ]);
  const rider = humanBase(side, 0.85);
  rider.translate(0, 0.95, -0.05);
  const parts = [horse, rider];
  parts.push(sphere(0.14, 0xb08d4e, 8, 0, 1.85, -0.02));
  parts.push(cyl(0.022, 0.022, 1.6, TIMBER, 5, 0.2, 1.6, 0.1));
  parts.push(cone(0.05, 0.22, 0xb9bec2, 5, 0.2, 2.45, 0.1));
  parts.push(box(0.34, 0.16, 0.42, c.cloth, 0, 1.05, -0.25));
  return merge(parts);
}

export function makeCatapult(side = 'blue') {
  const c = civColors(side);
  const parts = [
    box(1.5, 0.24, 2.0, TIMBER, 0, 0.55, 0),
    box(0.14, 0.5, 2.0, TIMBER_DARK, -0.62, 0.35, 0),
    box(0.14, 0.5, 2.0, TIMBER_DARK, 0.62, 0.35, 0),
    cyl(0.38, 0.38, 0.16, 0x6b4b2c, 10, -0.85, 0.38, 0.6),
    cyl(0.38, 0.38, 0.16, 0x6b4b2c, 10, 0.85, 0.38, 0.6),
    cyl(0.07, 0.09, 1.6, TIMBER, 6, 0, 1.0, -0.3),
  ];
  const arm = merge([
    box(0.12, 0.12, 1.8, TIMBER_DARK, 0, 0, 0.7),
    sphere(0.26, 0x8d8a82, 8, 0, 0, 1.6),
  ]);
  arm.rotateX(-0.55);
  arm.translate(0, 1.6, -0.2);
  parts.push(arm);
  parts.push(box(0.5, 0.3, 0.5, c.cloth, 0, 0.95, -0.75));
  return merge(parts);
}

// -------------------------------------------------------------------- ships

export function makeShip(type, side = 'blue') {
  const c = civColors(side);
  const parts = [];
  const hullColor = type === 'warship' ? 0x4a3a2c : 0x6b4b32;
  const length = type === 'warship' ? 3.4 : type === 'galley' ? 3.0 : type === 'transport' ? 2.8 : 2.0;
  const width = type === 'warship' ? 1.1 : type === 'fishing_boat' ? 0.6 : 0.9;
  // Hull: tapered box built from a few slices.
  parts.push(box(width, 0.42, length, hullColor, 0, 0.12, 0));
  parts.push(box(width * 0.8, 0.42, length * 0.22, hullColor, 0, 0.12, length * 0.48));
  parts.push(box(width * 0.8, 0.42, length * 0.22, hullColor, 0, 0.12, -length * 0.48));
  parts.push(box(width * 0.9, 0.08, length * 0.92, 0x8a6136, 0, 0.34, 0));
  if (type !== 'fishing_boat') {
    parts.push(cyl(0.05, 0.07, 2.4, TIMBER, 6, 0, 1.5, -0.2));
    const sail = box(width * 1.5, 1.3, 0.05, c.cloth, 0, 1.5, -0.2);
    parts.push(sail);
    parts.push(box(width * 1.5, 0.06, 0.07, c.trim, 0, 1.0, -0.2));
  } else {
    parts.push(cyl(0.04, 0.05, 1.2, TIMBER, 5, 0, 0.9, 0));
    parts.push(box(0.05, 0.6, 0.7, 0x9c9186, 0.25, 0.7, 0));
  }
  if (type === 'warship' || type === 'galley') {
    for (let i = -1; i <= 1; i++) {
      parts.push(cyl(0.035, 0.035, 1.2, TIMBER, 5, i * (width * 0.5), 0.7, 0.4));
      parts.push(box(0.05, 0.5, 0.28, c.cloth, i * (width * 0.5), 0.9, 0.4));
    }
    parts.push(box(width * 0.8, 0.5, 0.5, c.trim, 0, 0.55, -length * 0.3));
  }
  return merge(parts);
}

// ------------------------------------------------------------------ effects

export function makeArrow() {
  const g = merge([
    cyl(0.012, 0.012, 0.42, 0x8a6136, 4, 0, 0, 0),
    cone(0.03, 0.1, 0xb9bec2, 4, 0, 0.26, 0),
  ]);
  g.rotateX(Math.PI / 2);
  return g;
}

export function makeStone() {
  return sphere(0.24, 0x8d8a82, 7);
}

export function makeBannerPole(color) {
  return merge([
    cyl(0.03, 0.03, 1.5, 0x5c4630, 5, 0, 0.75, 0),
    box(0.02, 0.36, 0.3, color, 0.16, 1.25, 0),
  ]);
}

export const BUILDING_MODELS = {};
export const UNIT_MODELS = {};
export const SHIP_MODELS = {};

export function buildModelLibrary() {
  const buildingTypes = Object.keys({
    house: 1, warehouse: 1, barracks: 1, archery_range: 1, stable: 1, workshop: 1,
    market: 1, temple: 1, tower: 1, wall: 1, gate: 1, bridge: 1, port: 1,
    shipyard: 1, farm: 1, quarry: 1, mine: 1, fishing_hut: 1, road: 1, city_center: 1,
  });
  for (const type of buildingTypes) {
    BUILDING_MODELS[type] = { blue: makeBuilding(type, 'blue'), red: makeBuilding(type, 'red') };
  }
  UNIT_MODELS.worker = { blue: makeWorker('blue'), red: makeWorker('red') };
  UNIT_MODELS.hoplite = { blue: makeHoplite('blue'), red: makeHoplite('red') };
  UNIT_MODELS.pike = { blue: makePike('blue'), red: makePike('red') };
  UNIT_MODELS.archer = { blue: makeArcher('blue'), red: makeArcher('red') };
  UNIT_MODELS.scout = { blue: makeScout('blue'), red: makeScout('red') };
  UNIT_MODELS.cavalry = { blue: makeCavalry('blue'), red: makeCavalry('red') };
  UNIT_MODELS.catapult = { blue: makeCatapult('blue'), red: makeCatapult('red') };
  SHIP_MODELS.fishing_boat = { blue: makeShip('fishing_boat', 'blue'), red: makeShip('fishing_boat', 'red') };
  SHIP_MODELS.trader = { blue: makeShip('trader', 'blue'), red: makeShip('trader', 'red') };
  SHIP_MODELS.transport = { blue: makeShip('transport', 'blue'), red: makeShip('transport', 'red') };
  SHIP_MODELS.galley = { blue: makeShip('galley', 'blue'), red: makeShip('galley', 'red') };
  SHIP_MODELS.warship = { blue: makeShip('warship', 'blue'), red: makeShip('warship', 'red') };
}
