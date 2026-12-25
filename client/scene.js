// Three.js renderer for GAME OF AGENTS: terrain, water, vegetation, buildings,
// people, ships, projectiles, camera director and selection.

import * as THREE from 'three';
import { BIOME } from '../shared/world.js';
import { BUILDING_MODELS, UNIT_MODELS, SHIP_MODELS, buildModelLibrary, makeArrow, makeStone, makeTree, makeOlive, makeRock, makeBush, makeGoldNode, makeIronNode, makeGrassTuft, makeConstructionSite, makeCity } from './models.js';

const CELL = 10;
// The world map is 200 x 150 cells. Cell heights are exaggerated so that
// mountains read clearly from the spectator camera without swallowing the map.
const HEIGHT_SCALE = 0.85;

// Collapses an instance to nothing, used when a resource node is depleted.
const HIDDEN_MATRIX = new THREE.Matrix4().makeScale(0, 0, 0);

// The lowest a coastal terrain vertex may sit, so land never drowns.
const SHORE_MIN_HEIGHT = 0.8;

const BIOME_COLOR = {
  [BIOME.SEA]: new THREE.Color(0x1b3b47),
  [BIOME.SHALLOW]: new THREE.Color(0x2f7f8c),
  [BIOME.BEACH]: new THREE.Color(0xd9c69a),
  [BIOME.GRASS]: new THREE.Color(0x6f9448),
  [BIOME.MEADOW]: new THREE.Color(0x87a955),
  [BIOME.FOREST]: new THREE.Color(0x466534),
  [BIOME.HILLS]: new THREE.Color(0x7d7d51),
  [BIOME.ROCK]: new THREE.Color(0x6b6053),
  [BIOME.HIGH]: new THREE.Color(0x8c8579),
  [BIOME.MARSH]: new THREE.Color(0x5e6d41),
};

// Shared wave helpers. The height and its analytic derivatives give a
// smooth surface and a smooth normal at any zoom level.
const WAVE_COMMON = `
uniform float uTime;
float waveHeight(vec2 p) {
  float w1 = sin(p.x * 0.045 + uTime * 0.9) * 0.42;
  float w2 = sin(p.y * 0.061 - uTime * 0.72) * 0.34;
  float w3 = sin((p.x + p.y) * 0.021 + uTime * 0.41) * 0.5;
  return w1 + w2 + w3;
}
vec3 waveNormal(vec2 p) {
  float dx = cos(p.x * 0.045 + uTime * 0.9) * 0.045 * 0.42
           + cos((p.x + p.y) * 0.021 + uTime * 0.41) * 0.021 * 0.5;
  float dz = cos(p.y * 0.061 - uTime * 0.72) * 0.061 * 0.34 * -1.0
           + cos((p.x + p.y) * 0.021 + uTime * 0.41) * 0.021 * 0.5;
  return normalize(vec3(-dx, 1.0, -dz));
}
`;

// The sea depth is sampled from a texture in the fragment stage. Sampling it
// per vertex produced a checkerboard, because neighbouring water vertices
// sit on cells of very different depth.
const WATER_VERTEX = `
${WAVE_COMMON}
uniform vec2 uMapOffset;
uniform vec2 uMapSize;
varying vec3 vWorld;
varying vec2 vMapUv;
void main() {
  vec3 pos = position;
  pos.y += waveHeight(pos.xz);
  vec4 world = modelMatrix * vec4(pos, 1.0);
  vWorld = world.xyz;
  vMapUv = (world.xz + uMapOffset) / uMapSize;
  gl_Position = projectionMatrix * viewMatrix * world;
}`;

const WATER_FRAGMENT = `
${WAVE_COMMON}
uniform vec3 uShallow;
uniform vec3 uDeep;
uniform vec3 uSun;
uniform sampler2D uDepthMap;
uniform float uMaxDepth;
uniform float uCheap;
varying vec3 vWorld;
varying vec2 vMapUv;
void main() {
  float vDepth = texture2D(uDepthMap, vMapUv).r * uMaxDepth;
  float d = clamp(vDepth / uMaxDepth, 0.0, 1.0);
  vec3 color = mix(uShallow, uDeep, smoothstep(0.05, 0.95, d));
  float foam = smoothstep(3.2, 0.2, vDepth) * (0.55 + 0.45 * sin(vWorld.x * 0.045 + vWorld.z * 0.038 + uTime * 1.1));
  color = mix(color, vec3(0.94, 0.97, 0.97), clamp(foam, 0.0, 0.8));
  // A slow swell, not a high frequency ripple: the product of two fast
  // sines painted a visible crosshatch over the whole ocean.
  float swell = sin(vWorld.x * 0.021 + vWorld.z * 0.017 + uTime * 0.5);
  color += vec3(0.035, 0.06, 0.07) * swell * (1.0 - d);
  // The sea covers a large part of the screen, so the reflection is the
  // first thing that goes on the lowest quality tier.
  if (uCheap > 0.5) {
    gl_FragColor = vec4(color, 1.0);
    return;
  }
  // The wave normal is derived per fragment. Interpolating it per vertex
  // produced a visible checkerboard across the whole sea.
  vec3 n = waveNormal(vWorld.xz);
  vec3 viewDir = normalize(cameraPosition - vWorld);
  vec3 halfDir = normalize(viewDir + normalize(uSun));
  float spec = pow(max(dot(n, halfDir), 0.0), 48.0);
  color += vec3(1.0, 0.96, 0.82) * spec * 0.55;
  gl_FragColor = vec4(color, 1.0);
}`;

/**
 * Detects a software rasteriser (SwiftShader, llvmpipe, Mesa softpipe).
 * Multisampling is very expensive there: without it the scene renders about
 * half again as fast, and the picture stays sharp enough at that size.
 */
function isSoftwareRenderer() {
  try {
    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2') || probe.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const name = String(ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER));
    const software = /swiftshader|llvmpipe|softpipe|software|microsoft basic/i.test(name);
    const lose = gl.getExtension('WEBGL_lose_context');
    if (lose) lose.loseContext();
    return software;
  } catch {
    return true;
  }
}

export class GameScene {
  constructor(canvas) {
    this.canvas = canvas;
    this.clock = new THREE.Clock();
    this.entities = new Map();
    this.buildings = new Map();
    this.unitInstances = new Map();
    this.projectileMesh = null;
    this.selectedId = null;
    this.selectionRing = null;
    this.directorEnabled = true;
    this.directorFocus = null;
    this.quality = 'medium';
    this.terrainStep = 1;
    this.onQualityChange = null;
    this.paused = false;
    this.pickables = [];
    this.buildModelLibraryCalled = false;
    this.init();
  }

  init() {
    buildModelLibrary();
    this.buildModelLibraryCalled = true;
    // Multisampling is switched off on a software rasteriser: it costs
    // about a third of the frame time there and buys almost nothing at
    // the low pixel ratio that tier uses anyway.
    const renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: !isSoftwareRenderer(),
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.92;
    this.renderer = renderer;

    this.scene = new THREE.Scene();
    // The orthographic camera orbits at a fixed radius of ~1400 units, so the
    // fog has to start beyond that or it washes the entire map to grey.
    this.scene.fog = new THREE.Fog(0x9fc0cc, 1900, 4600);

    this.camera = new THREE.OrthographicCamera(-500, 500, 320, -320, 1, 9000);
    this.camera.position.set(0, 600, 700);
    this.camera.lookAt(0, 0, 0);
    this.view = { zoom: 1, target: new THREE.Vector3(0, 0, 0), yaw: Math.PI * 0.25, pitch: 0.72, shake: 0 };
    this.frameTime = 0.016;
    this.qualityTimer = 0;
    this.qualityLocked = false;
    this.autoQuality = false;

    const hemi = new THREE.HemisphereLight(0xbcd7e6, 0x5c5340, 0.5);
    this.scene.add(hemi);
    this.hemi = hemi;

    this.sun = new THREE.DirectionalLight(0xffe6bd, 1.5);
    this.sun.position.set(420, 620, 260);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    this.sun.shadow.camera.near = 10;
    this.sun.shadow.camera.far = 2200;
    // The shadow frustum follows the camera target, so a small map stays sharp.
    this.shadowSpan = 260;
    this.sun.shadow.camera.left = -this.shadowSpan;
    this.sun.shadow.camera.right = this.shadowSpan;
    this.sun.shadow.camera.top = this.shadowSpan;
    this.sun.shadow.camera.bottom = -this.shadowSpan;
    this.sun.shadow.bias = -0.0012;
    this.sun.shadow.normalBias = 0.6;
    this.scene.add(this.sun);
    this.scene.add(this.sun.target);

    this.fill = new THREE.DirectionalLight(0x9fc4d8, 0.22);
    this.fill.position.set(-380, 260, -320);
    this.scene.add(this.fill);

    this.sky = this.makeSky();
    // The sky sphere follows the camera, so it would otherwise be sorted as
    // the closest object and shade every pixel before the world covers it.
    // Drawing it last lets the depth test reject everything the world hides.
    this.sky.renderOrder = 20;
    this.scene.add(this.sky);

    this.terrainGroup = new THREE.Group();
    this.scene.add(this.terrainGroup);
    this.entityGroup = new THREE.Group();
    this.scene.add(this.entityGroup);
    this.settlementGroup = new THREE.Group();
    this.scene.add(this.settlementGroup);
    this.settlements = new Map();
    this.vegetationGroup = new THREE.Group();
    this.scene.add(this.vegetationGroup);

    // Lambert keeps the painted look of the models and costs a fraction of
    // a physical material per fragment, which matters a lot on phones and
    // on software rasterisers.
    this.material = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: false });
    // A building that took damage looks burnt: the colour of the material
    // multiplies the colours of the model.
    this.damageMaterial = new THREE.MeshLambertMaterial({ vertexColors: true, color: 0xb2765f });
    // The grain is drawn per fragment and is the most expensive part of the
    // terrain shader. One shared uniform lets the quality governor turn it
    // down (or off) without recompiling the shader.
    this.detailUniform = { value: 0.11 };
    this.addSurfaceDetail(this.material);
    this.addSurfaceDetail(this.damageMaterial);
    this.buildMaterial = new THREE.MeshLambertMaterial({ vertexColors: true });
    this.waterMaterial = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uShallow: { value: new THREE.Color(0x53c2c4) },
        uDeep: { value: new THREE.Color(0x1d5c7e) },
        uSun: { value: new THREE.Vector3(0.4, 0.7, 0.35) },
        uDepthMap: { value: null },
        uMaxDepth: { value: 32 },
        uMapOffset: { value: new THREE.Vector2(0, 0) },
        uMapSize: { value: new THREE.Vector2(1, 1) },
        uCheap: { value: 0 },
      },
      vertexShader: WATER_VERTEX,
      fragmentShader: WATER_FRAGMENT,
      // The sea is opaque: a translucent surface let the faceted seabed
      // show through as a checkerboard across the whole ocean.
      transparent: false,
    });

    this.setupSkyline();
    this.onResize();
    window.addEventListener('resize', () => this.onResize());
    // A canvas that is not on the screen needs no frames. That keeps the
    // CPU free when the scene is folded away or the tab is in the back.
    if (typeof IntersectionObserver !== 'undefined') {
      const observer = new IntersectionObserver((entries) => {
        for (const entry of entries) this.paused = !entry.isIntersecting;
      });
      observer.observe(this.canvas);
    }
  }

  /**
   * Adds a fine procedural grain to a material. The terrain uses vertex
   * colours only, so a close camera would otherwise show smooth gradients
   * instead of ground. The grain is computed per fragment and costs nothing
   * in geometry.
   */
  addSurfaceDetail(material) {
    material.onBeforeCompile = (shader) => {
      shader.uniforms.uDetail = this.detailUniform;
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vDetailPos;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\n  vDetailPos = (modelMatrix * vec4(transformed, 1.0)).xyz;');
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', `#include <common>
varying vec3 vDetailPos;
uniform float uDetail;
float detailHash(vec3 p) {
  p = fract(p * 0.3183099 + vec3(0.71, 0.113, 0.419));
  p *= 17.0;
  return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
}
float detailNoise(vec3 p) {
  vec3 i = floor(p);
  vec3 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(mix(detailHash(i), detailHash(i + vec3(1,0,0)), f.x),
        mix(detailHash(i + vec3(0,1,0)), detailHash(i + vec3(1,1,0)), f.x), f.y),
    mix(mix(detailHash(i + vec3(0,0,1)), detailHash(i + vec3(1,0,1)), f.x),
        mix(detailHash(i + vec3(0,1,1)), detailHash(i + vec3(1,1,1)), f.x), f.y), f.z);
}`)
        .replace('#include <color_fragment>', `#include <color_fragment>
  if (uDetail > 0.0) {
    float grain = detailNoise(vDetailPos * 2.6);
    diffuseColor.rgb *= 1.0 + (grain - 0.5) * 2.0 * uDetail;
  }`);
    };
    material.customProgramCacheKey = () => 'detail';
  }

  makeSky() {
    const geometry = new THREE.SphereGeometry(3600, 24, 16);
    const material = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        uTop: { value: new THREE.Color(0x2f6ea8) },
        uBottom: { value: new THREE.Color(0xd9c9a8) },
        uSunColor: { value: new THREE.Color(0xffd9a0) },
        uSunDir: { value: new THREE.Vector3(0.4, 0.5, 0.3) },
      },
      vertexShader: `varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
      fragmentShader: `
        uniform vec3 uTop; uniform vec3 uBottom; uniform vec3 uSunColor; uniform vec3 uSunDir;
        varying vec3 vDir;
        void main(){
          float h = clamp(vDir.y * 0.5 + 0.5, 0.0, 1.0);
          vec3 color = mix(uBottom, uTop, pow(h, 0.75));
          float sun = pow(max(dot(normalize(vDir), normalize(uSunDir)), 0.0), 48.0);
          color += uSunColor * sun * 0.7;
          gl_FragColor = vec4(color, 1.0);
        }`,
    });
    return new THREE.Mesh(geometry, material);
  }

  setupSkyline() {
    this.selectionRing = new THREE.Mesh(
      new THREE.RingGeometry(1.4, 1.8, 24),
      new THREE.MeshBasicMaterial({ color: 0xffd873, transparent: true, opacity: 0.85, side: THREE.DoubleSide }),
    );
    this.selectionRing.rotation.x = -Math.PI / 2;
    this.selectionRing.visible = false;
    this.scene.add(this.selectionRing);
  }

  onResize() {
    const width = this.canvas.clientWidth || this.canvas.width;
    const height = this.canvas.clientHeight || this.canvas.height;
    this.renderer.setSize(width, height, false);
    const aspect = width / Math.max(1, height);
    const halfH = 420 / this.view.zoom;
    this.camera.left = -halfH * aspect;
    this.camera.right = halfH * aspect;
    this.camera.top = halfH;
    this.camera.bottom = -halfH;
    this.camera.updateProjectionMatrix();
  }

  setQuality(level) {
    this.quality = level;
    const pixelRatio = level === 'low' ? 0.55 : level === 'medium' ? 0.85 : level === 'high' ? 1.25 : Math.min(window.devicePixelRatio || 1, 2);
    this.renderer.setPixelRatio(pixelRatio);
    // The procedural grain costs a lot per fragment. On the lowest tier it
    // is switched off, on the middle one it is only half as strong.
    if (this.detailUniform) {
      this.detailUniform.value = level === 'low' ? 0 : level === 'medium' ? 0.06 : 0.11;
    }
    // The reflection on the sea is the other expensive fragment shader.
    if (this.waterMaterial) {
      this.waterMaterial.uniforms.uCheap.value = level === 'low' ? 1 : 0;
    }
    this.renderer.shadowMap.enabled = level !== 'low';
    const shadowSize = level === 'low' ? 1024 : level === 'medium' ? 1024 : level === 'high' ? 2048 : 4096;
    this.sun.shadow.mapSize.set(shadowSize, shadowSize);
    this.shadowSpan = level === 'low' ? 180 : level === 'medium' ? 220 : level === 'high' ? 280 : 360;
    // On the lowest tier the terrain is drawn on a coarser grid. That keeps
    // the triangle count - and with it the frame time - in check.
    const step = level === 'low' ? 2 : 1;
    if (step !== this.terrainStep && this.world) {
      this.terrainStep = step;
      this.terrainGroup.clear();
      this.vegetationGroup.clear();
      this.buildTerrain(this.world);
      this.buildWater(this.world);
      this.buildVegetation(this.world);
    }
    this.sun.shadow.camera.left = -this.shadowSpan;
    this.sun.shadow.camera.right = this.shadowSpan;
    this.sun.shadow.camera.top = this.shadowSpan;
    this.sun.shadow.camera.bottom = -this.shadowSpan;
    this.sun.shadow.camera.updateProjectionMatrix();
    if (this.renderer.shadowMap.enabled && this.sun.shadow.map) {
      this.sun.shadow.map.dispose();
      this.sun.shadow.map = null;
    }
    this.onResize();
    if (this.onQualityChange) this.onQualityChange(level);
  }

  /**
   * Watch the frame time and step the quality down when the device cannot
   * keep up. Keeps the spectator view fluid on weak GPUs and phones.
   */
  adaptQuality(dt) {
    // An explicit choice by the player wins over the automatic governor.
    if (this.qualityLocked) return false;
    this.frameTime = this.frameTime * 0.9 + dt * 0.1;
    this.qualityTimer = (this.qualityTimer || 0) + dt;
    const order = ['low', 'medium', 'high', 'ultra'];
    const index = order.indexOf(this.quality);
    // One very slow frame is reason enough to drop a tier at once; waiting
    // for the average would keep the picture stuttering for seconds.
    if (dt > 0.2 && index > 0) {
      this.setQuality(order[index - 1]);
      this.autoQuality = true;
      this.qualityTimer = 0;
      return true;
    }
    if (this.qualityTimer < 1.5) return false;
    this.qualityTimer = 0;
    if (this.frameTime > 0.05 && index > 0) {
      this.setQuality(order[index - 1]);
      this.autoQuality = true;
      return true;
    }
    if (this.frameTime < 0.018 && index < order.length - 1 && !this.qualityLocked) {
      this.setQuality(order[index + 1]);
      this.autoQuality = true;
      return true;
    }
    return false;
  }

  // ------------------------------------------------------------------- world

  setWorld(world) {
    this.world = world;
    this.terrainGroup.clear();
    this.vegetationGroup.clear();
    this.buildTerrain(world);
    this.buildWater(world);
    this.buildVegetation(world);
    // Frame the camera on the first capital.
    const capital = world.settlements.find((s) => s.capital === 'blue') || world.settlements[0];
    if (capital) {
      this.view.target.set(
        capital.x * CELL - (world.width * CELL) / 2,
        0,
        capital.y * CELL - (world.height * CELL) / 2,
      );
    }
  }

  /**
   * The height of the rendered terrain surface at a cell position.
   *
   * The terrain mesh places one vertex on every cell border and averages the
   * four cells that meet there, so the visible surface is smoother than the
   * raw cell heights. Everything that has to sit on the ground - trees,
   * settlements, units - uses this helper so nothing floats or sinks.
   */
  surfaceHeight(world, x, y) {
    const w = world.width;
    const h = world.height;
    const step = this.terrainStep || 1;
    const fx = Math.min(w / step, Math.max(0, x / step));
    const fy = Math.min(h / step, Math.max(0, y / step));
    const ix = Math.floor(fx);
    const iy = Math.floor(fy);
    const tx = fx - ix;
    const ty = fy - iy;
    const top = this.vertexHeight(world, ix, iy, step) * (1 - tx) + this.vertexHeight(world, ix + 1, iy, step) * tx;
    const bottom = this.vertexHeight(world, ix, iy + 1, step) * (1 - tx) + this.vertexHeight(world, ix + 1, iy + 1, step) * tx;
    return (top * (1 - ty) + bottom * ty) * HEIGHT_SCALE;
  }

  /**
   * The height of one terrain vertex. The vertex sits on the border between
   * four cells, so the four heights are averaged into a continuous surface.
   * A vertex that touches land is never pushed below the waterline, which
   * keeps narrow isthmuses above the sea instead of drowning them.
   */
  vertexHeight(world, vx, vy, step = 1) {
    const w = world.width;
    const h = world.height;
    let sum = 0;
    let count = 0;
    let touchesLand = false;
    for (let y = vy - step; y <= vy; y++) {
      for (let x = vx - step; x <= vx; x++) {
        const cx = Math.min(w - 1, Math.max(0, x));
        const cy = Math.min(h - 1, Math.max(0, y));
        const index = cy * w + cx;
        sum += world.heights[index];
        count++;
        if (world.land[index]) touchesLand = true;
      }
    }
    const average = sum / count;
    return touchesLand ? Math.max(average, SHORE_MIN_HEIGHT) : average;
  }

  buildTerrain(world) {
    const w = world.width;
    const h = world.height;
    // The mesh repeats every `terrainStep` cells. A coarse grid keeps the
    // triangle count low on weak devices; the surface height helper above
    // uses the same grid, so everything that stands on the ground still
    // lines up with what is drawn.
    const step = this.terrainStep || 1;
    const cols = Math.floor(w / step);
    const rows = Math.floor(h / step);
    const geometry = new THREE.PlaneGeometry(w * CELL, h * CELL, cols, rows);
    geometry.rotateX(-Math.PI / 2);
    const position = geometry.attributes.position;
    const colors = new Float32Array(position.count * 3);
    const halfW = (w * CELL) / 2;
    const halfH = (h * CELL) / 2;
    const color = new THREE.Color();
    const stride = cols + 1;
    for (let iy = 0; iy <= rows; iy++) {
      for (let ix = 0; ix <= cols; ix++) {
        const vertex = iy * stride + ix;
        const cellX = ix * step;
        const cellY = iy * step;
        // Vertex (ix, iy) sits on the border between cells, so average the
        // four surrounding cells for a continuous surface.
        const cx0 = Math.min(w - 1, Math.max(0, cellX - 1));
        const cx1 = Math.min(w - 1, Math.max(0, cellX));
        const cy0 = Math.min(h - 1, Math.max(0, cellY - 1));
        const cy1 = Math.min(h - 1, Math.max(0, cellY));
        const height = this.vertexHeight(world, cellX, cellY, step);
        position.setY(vertex, height * HEIGHT_SCALE);
        position.setX(vertex, cellX * CELL - halfW);
        position.setZ(vertex, cellY * CELL - halfH);
        // A vertex that touches land belongs to the land, even when the
        // cell just north-east of it happens to be sea. Otherwise the
        // shoreline would be ringed with the dark deep-sea colour.
        let biome = world.biome[cy1 * w + cx1];
        if (!world.land[cy1 * w + cx1]) {
          const candidates = [cy1 * w + cx0, cy0 * w + cx1, cy0 * w + cx0];
          const landCell = candidates.find((idx) => world.land[idx]);
          if (landCell !== undefined) biome = world.biome[landCell];
        }
        void cx0; void cy0;
        color.copy(BIOME_COLOR[biome] || BIOME_COLOR[BIOME.GRASS]);
        // Height and slope variation keeps the surface from looking flat.
        const variation = ((Math.sin(ix * 12.9898 + iy * 78.233) * 43758.5453) % 1 + 1) % 1;
        color.multiplyScalar(0.9 + variation * 0.18);
        if (height > 28) color.lerp(new THREE.Color(0x9c9384), Math.min(0.5, (height - 28) / 40));
        colors[vertex * 3] = color.r;
        colors[vertex * 3 + 1] = color.g;
        colors[vertex * 3 + 2] = color.b;
      }
    }
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    position.needsUpdate = true;
    geometry.computeVertexNormals();
    const mesh = new THREE.Mesh(geometry, this.material);
    mesh.receiveShadow = true;
    mesh.castShadow = false;
    this.terrainGroup.add(mesh);
  }

  buildWater(world) {
    const w = world.width;
    const h = world.height;
    // The ocean reaches well past the map so the edge of the world never
    // shows as a hard edge against the sky.
    const geometry = new THREE.PlaneGeometry(w * CELL * 3, h * CELL * 3, 48, 36);
    geometry.rotateX(-Math.PI / 2);

    // A depth texture gives a smooth sea floor gradient instead of the
    // per-vertex staircase that produced a checkerboard.
    const data = new Uint8Array(w * h);
    let maxDepth = 1;
    for (let i = 0; i < w * h; i++) {
      const depth = world.heights[i] < 0 ? -world.heights[i] : 0;
      if (depth > maxDepth) maxDepth = depth;
      data[i] = Math.min(255, Math.round((depth / 32) * 255));
    }
    const texture = new THREE.DataTexture(data, w, h, THREE.RedFormat, THREE.UnsignedByteType);
    texture.minFilter = THREE.LinearFilter;
    texture.magFilter = THREE.LinearFilter;
    texture.wrapS = THREE.ClampToEdgeWrapping;
    texture.wrapT = THREE.ClampToEdgeWrapping;
    texture.needsUpdate = true;

    const halfW = (w * CELL) / 2;
    const halfH = (h * CELL) / 2;
    this.waterMaterial.uniforms.uDepthMap.value = texture;
    this.waterMaterial.uniforms.uMaxDepth.value = maxDepth;
    this.waterMaterial.uniforms.uMapOffset.value.set(halfW, halfH);
    this.waterMaterial.uniforms.uMapSize.value.set(w * CELL, h * CELL);
    // Outside the map the depth texture clamps to its edge, which reads as
    // open ocean thanks to the deep-water colour.
    texture.wrapS = THREE.ClampToEdgeWrapping;
    texture.wrapT = THREE.ClampToEdgeWrapping;

    const mesh = new THREE.Mesh(geometry, this.waterMaterial);
    mesh.position.y = 0.0;
    mesh.renderOrder = 1;
    this.terrainGroup.add(mesh);
  }

  /**
   * The biome that colours a terrain vertex. A vertex that touches land
   * belongs to the land, even when the cell just north-east of it happens
   * to be sea, otherwise the shoreline would be ringed with deep-sea colour.
   */
  biomeAt(world, cellX, cellY) {
    const w = world.width;
    const h = world.height;
    const cx0 = Math.min(w - 1, Math.max(0, cellX - 1));
    const cx1 = Math.min(w - 1, Math.max(0, cellX));
    const cy0 = Math.min(h - 1, Math.max(0, cellY - 1));
    const cy1 = Math.min(h - 1, Math.max(0, cellY));
    const order = [cy1 * w + cx1, cy1 * w + cx0, cy0 * w + cx1, cy0 * w + cx0];
    for (const index of order) {
      if (world.land[index]) return world.biome[index];
    }
    return world.biome[order[0]];
  }

  buildVegetation(world) {
    const buckets = new Map();
    const nodeIndex = new Map();
    for (const node of world.nodes) {
      let bucket = buckets.get(node.type);
      if (!bucket) { bucket = []; buckets.set(node.type, bucket); }
      bucket.push(node);
    }
    const geometryFor = {
      tree: makeTree, olive: makeOlive, stone_node: makeRock, gold_node: makeGoldNode,
      iron_node: makeIronNode, fish: makeBush, grass: makeGrassTuft, field: makeGrassTuft,
    };
    for (const [type, list] of buckets) {
      if (!list.length) continue;
      const factory = geometryFor[type];
      if (!factory) continue;
      const variants = type === 'tree' ? 3 : 1;
      for (let variant = 0; variant < variants; variant++) {
        const subset = list.filter((_, index) => index % variants === variant);
        if (!subset.length) continue;
        const geometry = factory(variant);
        const mesh = new THREE.InstancedMesh(geometry, this.material, subset.length);
        mesh.castShadow = type !== 'grass' && type !== 'fish';
        mesh.receiveShadow = true;
        const matrix = new THREE.Matrix4();
        const quaternion = new THREE.Quaternion();
        const scale = new THREE.Vector3();
        subset.forEach((node, index) => {
          const s = 0.8 + ((index * 37) % 40) / 100;
          scale.set(s, s * (0.85 + ((index * 17) % 30) / 100), s);
          quaternion.setFromAxisAngle(new THREE.Vector3(0, 1, 0), (index * 1.7) % Math.PI * 2);
          // Vegetation stands on the rendered ground, not on the raw cell.
          const groundY = this.surfaceHeight(world, node.x, node.y);
          const vpos = new THREE.Vector3(node.x * CELL - (world.width * CELL) / 2, groundY, node.y * CELL - (world.height * CELL) / 2);
          matrix.compose(vpos, quaternion, scale);
          mesh.setMatrixAt(index, matrix);
          nodeIndex.set(node.id, { mesh, index, type, matrix: matrix.clone(), hidden: false });
        });
        mesh.instanceMatrix.needsUpdate = true;
        this.vegetationGroup.add(mesh);
      }
    }
    this.nodeIndex = nodeIndex;
  }

  // ---------------------------------------------------------------- entities

  /**
   * The settlements of the match. They are part of the shared state rather
   * than the entity list, so the scene keeps them in a dedicated group.
   */
  syncSettlements(settlements) {
    const seen = new Set();
    for (const settlement of settlements) {
      seen.add(settlement.id);
      const key = `${settlement.capital ? 'cap' : 'city'}:${settlement.owner || 'none'}`;
      let record = this.settlements.get(settlement.id);
      if (record && record.key !== key) {
        this.settlementGroup.remove(record.object);
        this.settlements.delete(settlement.id);
        record = null;
      }
      if (!record) {
        const geometry = makeCity(!!settlement.capital, settlement.owner);
        const mesh = new THREE.Mesh(geometry, this.material);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        this.settlementGroup.add(mesh);
        record = { object: mesh, key };
        this.settlements.set(settlement.id, record);
      }
      const cx = Math.min(this.world.width - 1, Math.max(0, Math.floor(settlement.x)));
      const cy = Math.min(this.world.height - 1, Math.max(0, Math.floor(settlement.y)));
      const groundY = this.surfaceHeight(this.world, settlement.x, settlement.y);
      record.object.position.set(
        settlement.x * CELL - (this.world.width * CELL) / 2,
        groundY,
        settlement.y * CELL - (this.world.height * CELL) / 2,
      );
      record.object.rotation.y = (cx * 7 + cy * 13) % 8 * 0.39;
    }
    for (const [id, record] of [...this.settlements]) {
      if (seen.has(id)) continue;
      this.settlementGroup.remove(record.object);
      this.settlements.delete(id);
    }
  }

  syncEntities(entities) {
    const seen = new Set();
    for (const entity of entities) {
      seen.add(entity.id);
      if (entity.kind === 'node') { this.handleNode(entity); continue; }
      if (entity.kind === 'building') { this.handleBuilding(entity); continue; }
      if (entity.kind === 'projectile') { this.handleProjectile(entity); continue; }
      if (entity.kind === 'unit' || entity.kind === 'ship' || entity.kind === 'worker') this.handleUnit(entity);
    }
    for (const [id, record] of [...this.entities]) {
      if (seen.has(id)) continue;
      if (record.isInstanced) continue; // instances are updated in place
      this.entityGroup.remove(record.object);
      this.entities.delete(id);
    }
  }

  handleNode(entity) {
    // The record of a node is kept, but the state is read again on every
    // update: a tree that was seen before has to disappear when it runs dry.
    const index = this.nodeIndex?.get(entity.id);
    if (index && index.mesh) {
      // A node only reaches the shared state once it is being worked on.
      // When it runs dry the tree, rock or bush disappears from the world;
      // while it is still being harvested it stays in place.
      const depleted = entity.depleted
        || (entity.amount !== undefined && entity.maxAmount !== undefined && entity.amount <= 0);
      if (depleted && !index.hidden) {
        index.mesh.setMatrixAt(index.index, HIDDEN_MATRIX);
        index.mesh.instanceMatrix.needsUpdate = true;
        index.hidden = true;
      } else if (!depleted && index.hidden) {
        index.mesh.setMatrixAt(index.index, index.matrix);
        index.mesh.instanceMatrix.needsUpdate = true;
        index.hidden = false;
      }
    }
    if (!this.entities.has(entity.id)) this.entities.set(entity.id, { isInstanced: true, kind: 'node' });
  }

  handleBuilding(entity) {
    const existing = this.buildings.get(entity.id);
    const finished = entity.finished;
    const key = `${entity.type}:${entity.owner}:${finished}`;
    const damaged = finished && entity.maxHp !== undefined && entity.hp < entity.maxHp;
    if (existing && existing.key === key) {
      existing.object.position.y = entity.z * HEIGHT_SCALE;
      existing.object.rotation.y = (entity.id.charCodeAt(2) % 4) * Math.PI * 0.5;
      if (existing.damaged !== damaged) {
        existing.object.material = damaged ? this.damageMaterial : this.material;
        existing.damaged = damaged;
      }
      return;
    }
    if (existing) {
      this.entityGroup.remove(existing.object);
      this.buildings.delete(entity.id);
    }
    const geometry = finished
      ? BUILDING_MODELS[entity.type]?.[entity.owner === 'red' ? 'red' : 'blue']
      : makeConstructionSite(entity.type, entity.owner, entity.progress || 0.2);
    if (!geometry) return;
    const mesh = new THREE.Mesh(geometry, finished ? this.material : this.buildMaterial);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.position.set(entity.x * CELL - (this.world.width * CELL) / 2, entity.z * HEIGHT_SCALE, entity.y * CELL - (this.world.height * CELL) / 2);
    this.entityGroup.add(mesh);
    this.buildings.set(entity.id, { object: mesh, key, damaged });
    if (damaged) mesh.material = this.damageMaterial;
  }

  handleProjectile(entity) {
    let record = this.entities.get(entity.id);
    if (!record) {
      const geometry = entity.type === 'stone' ? makeStone() : makeArrow();
      const mesh = new THREE.Mesh(geometry, this.material);
      mesh.castShadow = false;
      this.entityGroup.add(mesh);
      record = { object: mesh, isInstanced: false };
      this.entities.set(entity.id, record);
    }
    const shotY = entity.kind === 'ship'
      ? 1.4
      : this.surfaceHeight(this.world, entity.x, entity.y) + 1.4;
    record.object.position.set(entity.x * CELL - (this.world.width * CELL) / 2, shotY, entity.y * CELL - (this.world.height * CELL) / 2);
    const target = this.entities.get(entity.targetId);
    if (target && target.object) {
      record.object.lookAt(target.object.position);
    }
  }

  handleUnit(entity) {
    const side = entity.owner === 'red' ? 'red' : 'blue';
    const library = entity.kind === 'ship' ? SHIP_MODELS[entity.type] : UNIT_MODELS[entity.type];
    if (!library) return;
    const key = `${entity.kind}:${entity.type}:${side}`;
    let bucket = this.unitInstances.get(key);
    if (!bucket) {
      const template = library[side];
      const mesh = new THREE.InstancedMesh(template, this.material, 256);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.count = 0;
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      this.entityGroup.add(mesh);
      bucket = { mesh, members: new Map() };
      this.unitInstances.set(key, bucket);
    }
    if (!bucket.members.has(entity.id)) {
      bucket.members.set(entity.id, { entity, index: bucket.mesh.count });
      bucket.mesh.count = Math.min(256, bucket.mesh.count + 1);
    }
    bucket.members.get(entity.id).entity = entity;
  }

  updateInstances(time) {
    const matrix = new THREE.Matrix4();
    const quaternion = new THREE.Quaternion();
    const position = new THREE.Vector3();
    const scale = new THREE.Vector3(1, 1, 1);
    const halfW = (this.world.width * CELL) / 2;
    const halfH = (this.world.height * CELL) / 2;
    for (const bucket of this.unitInstances.values()) {
      let index = 0;
      for (const [id, member] of bucket.members) {
        const e = member.entity;
        if (!e) continue;
        if (index >= bucket.mesh.count) break;
        const moving = e.state === 'moving' || e.state === 'sailing' || e.state === 'delivering' || e.state === 'boarding';
        const working = e.state === 'gathering' || e.state === 'building' || e.state === 'attacking';
        const bob = moving ? Math.abs(Math.sin(time * 6 + index)) * 0.18 : working ? Math.abs(Math.sin(time * 4.5 + index)) * 0.1 : Math.sin(time * 1.4 + index) * 0.04;
        const sway = moving ? Math.sin(time * 6 + index) * 0.06 : 0;
        // Ships float on the waterline, land units stand on the rendered
        // ground so they never sink into the terrain or hover above it.
        const groundY = e.kind === 'ship'
          ? 0
          : this.surfaceHeight(this.world, e.x, e.y);
        position.set(e.x * CELL - halfW, groundY + bob, e.y * CELL - halfH);
        quaternion.setFromEuler(new THREE.Euler(0, -(e.facing || 0), sway));
        matrix.compose(position, quaternion, scale);
        bucket.mesh.setMatrixAt(index, matrix);
        member.index = index;
        index++;
      }
      bucket.mesh.count = index;
      bucket.mesh.instanceMatrix.needsUpdate = true;
    }
  }

  // ------------------------------------------------------------------ camera

  focusOn(x, y, distance = 260) {
    this.view.target.set(x * CELL - (this.world.width * CELL) / 2, 0, y * CELL - (this.world.height * CELL) / 2);
    this.view.zoom = Math.max(0.45, Math.min(8, 900 / distance));
    this.directorFocus = null;
    this.onResize();
  }

  updateCamera(dt) {
    const v = this.view;
    const radius = 1400;
    const x = v.target.x + Math.sin(v.yaw) * Math.cos(v.pitch) * radius;
    const z = v.target.z + Math.cos(v.yaw) * Math.cos(v.pitch) * radius;
    const y = Math.sin(v.pitch) * radius;
    this.camera.position.set(x, y, z);
    this.camera.lookAt(v.target.x, v.target.y, v.target.z);
  }

  pan(dx, dz) {
    const v = this.view;
    const forward = new THREE.Vector3(-Math.sin(v.yaw), 0, -Math.cos(v.yaw));
    const right = new THREE.Vector3(Math.cos(v.yaw), 0, -Math.sin(v.yaw));
    v.target.addScaledVector(right, dx);
    v.target.addScaledVector(forward, dz);
    this.clampTarget();
  }

  zoomBy(delta) {
    this.view.zoom = Math.max(0.35, Math.min(8, this.view.zoom * (1 + delta)));
    this.onResize();
  }

  rotateBy(delta) {
    this.view.yaw += delta;
  }

  clampTarget() {
    const halfW = (this.world.width * CELL) / 2;
    const halfH = (this.world.height * CELL) / 2;
    this.view.target.x = Math.max(-halfW, Math.min(halfW, this.view.target.x));
    this.view.target.z = Math.max(-halfH, Math.min(halfH, this.view.target.z));
  }

  // -------------------------------------------------------------- selection

  pick(clientX, clientY) {
    if (!this.world) return null;
    const rect = this.canvas.getBoundingClientRect();
    const pointer = new THREE.Vector2(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1,
    );
    const raycaster = new THREE.Raycaster();
    raycaster.setFromCamera(pointer, this.camera);
    const halfW = (this.world.width * CELL) / 2;
    const halfH = (this.world.height * CELL) / 2;
    // Test against entity positions using a distance threshold in screen space.
    let best = null;
    let bestDistance = Infinity;
    const origin = raycaster.ray.origin;
    const direction = raycaster.ray.direction;
    for (const entity of this.entities.values()) {
      if (entity.isInstanced || !entity.object) continue;
      const point = entity.object.position;
      const t = (point.x - origin.x) * direction.x + (point.y - origin.y) * direction.y + (point.z - origin.z) * direction.z;
      if (t < 0) continue;
      const closest = origin.clone().add(direction.clone().multiplyScalar(t));
      const distance = closest.distanceTo(point);
      const threshold = entity.kind === 'building' ? 4.5 : 2.2;
      if (distance < threshold && t < bestDistance) {
        bestDistance = t;
        best = entity;
      }
    }
    // Fall back to terrain picking so spectators can inspect the ground.
    const hits = raycaster.intersectObjects(this.terrainGroup.children, false);
    let ground = null;
    if (hits.length) ground = hits[0].point;
    return { entity: best, ground };
  }

  select(id) {
    this.selectedId = id;
    if (!id) { this.selectionRing.visible = false; return; }
    const entity = this.entities.get(id);
    if (!entity || !entity.object) { this.selectionRing.visible = false; return; }
    this.selectionRing.position.copy(entity.object.position);
    this.selectionRing.position.y += 0.2;
    this.selectionRing.scale.setScalar(entity.kind === 'building' ? 4 : 2);
    this.selectionRing.visible = true;
  }

  // ------------------------------------------------------------------ render

  /**
   * A full day passes in 15 simulated minutes. The match opens in the late
   * morning so the first battle is always fought in clear daylight.
   */
  updateDayCycle(simTime) {
    const dayLength = 900;
    const phase = ((simTime / dayLength) % 1 + 1) % 1;
    // Start at mid-morning and sweep a full circle over the day.
    const angle = phase * Math.PI * 2 + Math.PI * 0.35;
    const elevation = Math.sin(angle);
    const light = Math.max(0.28, elevation);
    this.sunElevation = Math.max(0.22, elevation);
    this.sunAzimuth = Math.cos(angle);
    this.sun.intensity = 0.85 + light * 0.75;
    this.sun.color.setHSL(0.09, 0.22 + (1 - light) * 0.28, 0.6 + light * 0.14);
    this.hemi.intensity = 0.34 + light * 0.3;
    this.hemi.color.setHSL(0.56, 0.28 + light * 0.12, 0.55 + light * 0.12);
    this.scene.fog.color.setHSL(0.55, 0.26, 0.38 + light * 0.22);
    this.sky.material.uniforms.uTop.value.setHSL(0.58, 0.45, 0.24 + light * 0.28);
    this.sky.material.uniforms.uBottom.value.setHSL(0.09, 0.35, 0.42 + light * 0.22);
    const sunDir = new THREE.Vector3(this.sunAzimuth * 0.8, this.sunElevation, 0.45).normalize();
    this.sky.material.uniforms.uSunDir.value.copy(sunDir);
    this.waterMaterial.uniforms.uSun.value.copy(sunDir);
  }

  render(simTime) {
    // The animation step is clamped so a slow frame does not teleport the
    // units, but the quality governor needs the real frame time to notice
    // that the device cannot keep up.
    const frameDelta = this.clock.getDelta();
    const dt = Math.min(0.05, frameDelta);
    this.adaptQuality(frameDelta);
    this.updateDayCycle(simTime);
    this.waterMaterial.uniforms.uTime.value = this.clock.elapsedTime;
    this.sky.position.copy(this.camera.position);
    this.updateInstances(this.clock.elapsedTime);
    this.sun.target.position.copy(this.view.target);
    this.sun.target.updateMatrixWorld();
    // Keep the sun above the camera target and follow the day cycle.
    this.sun.position.set(
      this.view.target.x + (this.sunAzimuth || 1) * 620,
      180 + (this.sunElevation || 0.8) * 700,
      this.view.target.z + 320,
    );
    this.sun.shadow.camera.updateProjectionMatrix();
    this.updateCamera(dt);
    if (this.selectionRing.visible) {
      this.selectionRing.rotation.z += dt * 0.6;
      this.selectionRing.position.y += Math.sin(this.clock.elapsedTime * 2) * 0.02;
    }
    this.renderer.render(this.scene, this.camera);
  }
}
