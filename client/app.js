// Client application: networking, HUD, organiser, agent console and input.

import { GameScene } from './scene.js';
import { generateWorld } from '../shared/world.js';
import { BUILDINGS, UNIT_TYPES, SHIP_TYPES, TECHNOLOGIES, WORKER_TASKS, TASK_LABEL, RESOURCE_LABEL, FORMATIONS } from '../shared/constants.js';

const params = new URLSearchParams(location.search);
const hashParams = new URLSearchParams(location.hash.replace(/^#/, ''));

const DEFAULT_EDGE = 'https://wrfniglebquubhnhqrtn.supabase.co/functions/v1/game-of-agents-arena-v4';
const isLocal = ['localhost', '127.0.0.1', '0.0.0.0'].includes(location.hostname) || location.protocol === 'http:';
const API_BASE = params.get('api') || (isLocal ? `${location.origin}/api` : DEFAULT_EDGE);

const $ = (id) => document.getElementById(id);
const state = {
  matchId: params.get('match'),
  side: null,
  token: null,
  role: 'spectator',
  data: null,
  world: null,
  scene: null,
  entitiesById: new Map(),
  lastEventId: null,
  directorOn: true,
  quality: 'high',
  sound: false,
  busy: false,
};

let toastTimer = null;
function toast(message, kind = '') {
  const el = $('toast');
  el.textContent = message;
  el.className = `toast ${kind}`;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.add('hidden'), 4200);
}

function setConnection(text, cls) {
  const el = $('connection');
  el.textContent = text;
  el.className = `conn ${cls || ''}`;
}

// --------------------------------------------------------------------- setup

const canvas = $('scene');
state.scene = new GameScene(canvas);
state.scene.setQuality(state.quality);
// The automatic governor may step the quality down; the interface has to
// show the tier that is really in use.
state.scene.onQualityChange = (level) => {
  state.quality = level;
  showQuality();
};
// Exposed for automated performance measurement.
window.__goaScene = state.scene;
window.__goaState = state;

// A small, documented handle for agents that are allowed to make single
// calls. Every call is still checked by the server; the browser never
// decides the outcome of a move.
window.GAME = {
  getState: () => state.data,
  refresh: async () => {
    await refresh();
    return state.data;
  },
  act: async (action) => {
    try {
      const result = await api('act', { id: state.matchId, side: state.side, token: state.token, action });
      return { ok: true, ...result };
    } catch (error) {
      return { ok: false, code: error.code || 'ERROR', error: error.message };
    }
  },
};

/** Writes the current graphics tier into the tool button. */
function showQuality() {
  const button = $('btnQuality');
  if (!button) return;
  button.title = `Grafična kakovost: ${state.quality}`;
  button.dataset.quality = state.quality;
}

async function api(op, body = {}) {
  const response = await fetch(API_BASE, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ op, ...body }),
  });
  const data = await response.json().catch(() => ({ ok: false, error: 'Neveljavni odgovor strežnika.' }));
  if (!response.ok || data.ok === false) {
    const error = new Error(data.error || 'Napaka strežnika.');
    error.code = data.code;
    throw error;
  }
  return data;
}

function readRole() {
  const side = hashParams.get('side');
  const token = hashParams.get('token');
  if (side && token && state.matchId) {
    state.side = side;
    state.token = token;
    state.role = 'player';
    sessionStorage.setItem(`goa_agent_${state.matchId}`, JSON.stringify({ side, token }));
    history.replaceState(null, '', `${location.pathname}?match=${encodeURIComponent(state.matchId)}`);
    return;
  }
  if (state.matchId) {
    try {
      const stored = JSON.parse(sessionStorage.getItem(`goa_agent_${state.matchId}`) || 'null');
      if (stored) { state.side = stored.side; state.token = stored.token; state.role = 'player'; }
    } catch { /* ignore */ }
  }
  try {
    const access = JSON.parse(localStorage.getItem('goa_host') || 'null');
    if (access && access.id === state.matchId && access.owner) {
      state.role = 'organizer';
      state.host = access;
    }
  } catch { /* ignore */ }
}

function setupInput() {
  const viewport = $('viewport');
  let dragging = false;
  let last = { x: 0, y: 0 };
  let moved = 0;

  canvas.addEventListener('pointerdown', (event) => {
    if (event.button === 2) return;
    dragging = true; moved = 0;
    last = { x: event.clientX, y: event.clientY };
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointermove', (event) => {
    if (!dragging) return;
    const dx = event.clientX - last.x;
    const dy = event.clientY - last.y;
    moved += Math.abs(dx) + Math.abs(dy);
    const scale = 1.6 / state.scene.view.zoom;
    state.scene.pan(-dx * scale, -dy * scale);
    last = { x: event.clientX, y: event.clientY };
  });
  canvas.addEventListener('pointerup', (event) => {
    dragging = false;
    if (moved < 6) {
      const pick = state.scene.pick(event.clientX, event.clientY);
      if (pick && pick.entity) {
        showInspector(pick.entity.entityId || pick.entity.id);
      } else if (pick && pick.ground) {
        state.scene.select(null);
        $('inspector').classList.add('hidden');
        showGround(pick.ground);
      }
    }
  });
  canvas.addEventListener('wheel', (event) => {
    event.preventDefault();
    state.scene.zoomBy(event.deltaY < 0 ? 0.14 : -0.14);
  }, { passive: false });
  canvas.addEventListener('contextmenu', (event) => {
    event.preventDefault();
    state.scene.rotateBy(event.deltaX > 0 ? 0.12 : -0.12);
  });
  window.addEventListener('keydown', (event) => {
    const step = 60 / state.scene.view.zoom;
    if (event.key === 'ArrowLeft' || event.key === 'a') state.scene.pan(step, 0);
    else if (event.key === 'ArrowRight' || event.key === 'd') state.scene.pan(-step, 0);
    else if (event.key === 'ArrowUp' || event.key === 'w') state.scene.pan(0, step);
    else if (event.key === 'ArrowDown' || event.key === 's') state.scene.pan(0, -step);
    else if (event.key === 'q') state.scene.rotateBy(0.18);
    else if (event.key === 'e') state.scene.rotateBy(-0.18);
    else if (event.key === '+' || event.key === '=') state.scene.zoomBy(0.2);
    else if (event.key === '-') state.scene.zoomBy(-0.2);
  });

  $('btnOverview').onclick = () => { state.scene.focusOn(state.world.width / 2, state.world.height / 2, 2000); $('sceneFocus').textContent = 'Celoten svet Grčije'; };
  $('btnZoomIn').onclick = () => state.scene.zoomBy(0.25);
  $('btnZoomOut').onclick = () => state.scene.zoomBy(-0.25);
  $('btnDirector').onclick = () => {
    state.directorOn = !state.directorOn;
    $('btnDirector').classList.toggle('active', state.directorOn);
    toast(state.directorOn ? 'Samodejna kamera vklopljena.' : 'Samodejna kamera izklopljena.');
  };
  $('btnDirector').classList.add('active');
  $('btnQuality').onclick = () => {
    const order = ['low', 'medium', 'high', 'ultra'];
    state.quality = order[(order.indexOf(state.quality) + 1) % order.length];
    state.scene.qualityLocked = true; // an explicit choice wins over the automatic one
    state.scene.setQuality(state.quality);
    showQuality();
    toast(`Grafična kakovost: ${state.quality}`);
  };
  $('btnSound').onclick = () => {
    state.sound = !state.sound;
    $('btnSound').textContent = state.sound ? '🔊' : '🔇';
    toast(state.sound ? 'Zvok vklopljen.' : 'Zvok izklopljen.');
  };
  $('btnHelp').onclick = () => showPanel('helpPanel');
  $('toggleHud').onclick = () => {
    // On a narrow screen the rails are overlays that slide over the map,
    // on a wide screen they simply fold away.
    if (window.matchMedia('(max-width: 820px)').matches) {
      const open = $('railLeft').classList.toggle('mobile-open');
      $('railRight').classList.toggle('mobile-open', open);
      $('bottomBar').classList.toggle('hidden', open);
    } else {
      document.body.classList.toggle('hud-hidden');
      const hidden = document.body.classList.contains('hud-hidden');
      $('railLeft').classList.toggle('hidden', hidden);
      $('railRight').classList.toggle('hidden', hidden);
      $('bottomBar').classList.toggle('hidden', hidden);
    }
    state.scene.onResize();
  };
  document.querySelectorAll('[data-close]').forEach((button) => {
    button.onclick = () => $(button.dataset.close).classList.add('hidden');
  });
  showQuality();
  $('menuHelp').onclick = () => showPanel('helpPanel');
  $('menuOrganizer').onclick = () => showPanel('organizerPanel');
  $('menuWatch').onclick = async () => {
    $('menu').classList.add('hidden');
    if (!state.matchId) await findCurrentMatch();
  };
  $('menuSkip').onclick = () => $('menu').classList.add('hidden');
  $('btnCreate').onclick = createMatch;
  $('btnStart').onclick = startMatch;
  $('btnAct').onclick = submitAction;
  $('actType').onchange = updateActionItems;
}

// ------------------------------------------------------------------ networking

async function findCurrentMatch() {
  try {
    const data = await api('current');
    if (data.id) {
      state.matchId = data.id;
      history.replaceState(null, '', `${location.pathname}?match=${encodeURIComponent(data.id)}`);
      await refresh();
      return true;
    }
  } catch (error) {
    setConnection('NI POVEZAVE', 'error');
  }
  $('menuStatus').textContent = 'Ni aktivne tekme. Organizator ustvari novo.';
  return false;
}

async function refresh() {
  if (state.busy || !state.matchId) return;
  state.busy = true;
  try {
    const data = await api('state', { id: state.matchId });
    applyState(data.state);
    setConnection('POVEZANO V ŽIVO', 'live');
  } catch (error) {
    setConnection('NAPAKA POVEZAVE', 'error');
    if (error.code === 'NO_SUCH_MATCH') {
      $('menuStatus').textContent = 'Tekma ne obstaja več.';
      $('menu').classList.remove('hidden');
    }
  } finally {
    state.busy = false;
  }
}

function applyState(data) {
  const first = !state.data;
  state.data = data;
  if (!state.world && data.seed) {
    state.world = generateWorld(data.seed);
    state.scene.setWorld(state.world);
    drawMinimapBase();
    // Diagnostic handle: the world is derived from the seed, so tests and
    // the console can inspect it without another round trip.
    window.__goaWorld = state.world;
  }
  state.entitiesById.clear();
  for (const entity of data.entities) state.entitiesById.set(entity.id, entity);
  state.scene.syncEntities(data.entities);
  state.scene.syncSettlements(data.settlements || []);
  renderHud(data);
  renderEvents(data);
  if (state.directorOn) runDirector(data);
}

function runDirector(data) {
  const important = [...data.events].reverse().find((event) => event.importance >= 5 && event.x !== null);
  if (!important) return;
  const age = (Date.now() - important.at) / 1000;
  if (age > 12) return;
  state.scene.focusOn(important.x, important.y, 320);
  $('sceneFocus').textContent = important.text;
}

// ----------------------------------------------------------------------- HUD

const RES_KEYS = ['wood', 'stone', 'food', 'gold', 'iron'];

function renderHud(data) {
  const blue = data.players.blue;
  const red = data.players.red;
  $('clock').textContent = formatTime(data.startedAt ? (Date.now() - data.startedAt) / 1000 : 0);
  $('civBlue').querySelector('.civ-name').textContent = blue.name.toUpperCase();
  $('civRed').querySelector('.civ-name').textContent = red.name.toUpperCase();
  $('blueMeta').textContent = `POP ${blue.population}/${blue.populationCap} · VOJAŠKA ${blue.army} · ${blue.settlements} NASELIJ`;
  $('redMeta').textContent = `POP ${red.population}/${red.populationCap} · VOJAŠKA ${red.army} · ${red.settlements} NASELIJ`;

  fillResources($('blueRes'), blue.stock);
  fillResources($('redRes'), red.stock);
  $('bluePop').textContent = `${blue.population} / ${blue.populationCap}`;
  $('redPop').textContent = `${red.population} / ${red.populationCap}`;
  $('blueArmy').textContent = blue.army;
  $('redArmy').textContent = red.army;
  $('blueWorkers').textContent = blue.workers;
  $('redWorkers').textContent = red.workers;
  $('blueSettlements').textContent = blue.settlements;
  $('redSettlements').textContent = red.settlements;
  $('blueResearch').textContent = blue.research.current
    ? `${TECHNOLOGIES[blue.research.current.techId]?.local || blue.research.current.techId} ${Math.round(blue.research.current.progress * 100)}%`
    : (blue.research.done.length ? `${blue.research.done.length} zaključenih` : '—');
  $('redResearch').textContent = red.research.current
    ? `${TECHNOLOGIES[red.research.current.techId]?.local || red.research.current.techId} ${Math.round(red.research.current.progress * 100)}%`
    : (red.research.done.length ? `${red.research.done.length} zaključenih` : '—');
  $('blueIdle').textContent = idleText(blue);
  $('redIdle').textContent = idleText(red);

  $('chipMatch').textContent = `ARENA ${String(data.matchId).slice(0, 8).toUpperCase()}`;
  $('chipStatus').textContent = statusText(data);
  $('chipEntities').textContent = `${data.entities.length} ENOT`;
  $('blueCopyLink') && ($('blueCopyLink').hidden = true);

  const banner = $('matchBanner');
  if (data.status === 'finished') {
    banner.classList.remove('hidden');
    banner.textContent = data.winner
      ? `ZMAGOVALEC: ${data.players[data.winner].name.toUpperCase()} — ${data.winReason || ''}`
      : 'TEKMA SE JE KONČALA BREZ ZMAGOVALCA';
  } else if (data.status === 'waiting') {
    banner.classList.remove('hidden');
    banner.textContent = 'ČAKAMO NA ORGANIZATORJA, DA ZAČNE BITKO';
  } else {
    banner.classList.add('hidden');
  }

  showSummary(data);

  if (state.role === 'player') {
    const me = state.side === 'blue' ? blue : red;
    $('agentMeta').innerHTML = `Povezan kot <b>${me.name}</b> (${state.side === 'blue' ? 'Azure League' : 'Crimson Dominion'}). `
      + `Preostali čas do izključitve: <b>${Math.max(0, Math.round((me.idleRemainingMs || 0) / 1000))} s</b>. `
      + `Delavci: ${workerIds().join(', ') || '—'}. Enote: ${unitIds().join(', ') || '—'}. Stavbe: ${buildingIds().join(', ') || '—'}. `
      + `Poškodovane: ${damagedBuildingIds().join(', ') || '—'}. Gradbišča: ${constructionSiteIds().join(', ') || '—'}. `
      + `Proizvodnja: ${productionLines().join('; ') || '—'}.`;
  }
  if (state.role === 'organizer') {
    $('btnStart').disabled = !(data.status === 'waiting' && blue.connected && red.connected);
    $('organizerStatus').textContent = data.status === 'waiting'
      ? (blue.connected && red.connected ? 'Oba agenta sta povezana. Lahko začneš tekmo.' : 'Čakamo, da se oba agenta povežeta.')
      : `Tekma je v teku (${statusText(data)}).`;
    $('btnStart').textContent = data.status === 'waiting' ? '▶ Začni tekmo' : 'Bitka je v teku';
  }
}

/**
 * The summary of a finished match: what each side gathered, trained and
 * lost. It appears when the battle is over.
 */
function showSummary(data) {
  const panel = $('summaryPanel');
  const list = $('summaryList');
  if (!panel || !list) return;
  if (data.status !== 'finished' || !data.stats) {
    panel.classList.add('hidden');
    return;
  }
  const rows = [];
  for (const side of ['blue', 'red']) {
    const stats = data.stats[side] || {};
    const name = data.players?.[side]?.name || (side === 'blue' ? 'Azure League' : 'Crimson Dominion');
    const gathered = Object.values(stats.gathered || {}).reduce((sum, value) => sum + (value || 0), 0);
    rows.push({ name, stats, gathered });
  }
  const labels = {
    gathered: 'Zbrani viri',
    trained: 'Urijene enote',
    kills: 'Ubite enote',
    losses: 'Izgubljene enote',
    buildingsBuilt: 'Zgrajene stavbe',
    buildingsLost: 'Izgubljene stavbe',
    settlementsTaken: 'Zasedena mesta',
    shipsBuilt: 'Zgrajene ladje',
    shipsSunk: 'Potopljene ladje',
    researchDone: 'Raziskovanja',
    commandsAccepted: 'Sprejete poteze',
    commandsRejected: 'Zavrnjene poteze',
  };
  list.replaceChildren(...rows.flatMap((row) => {
    const title = document.createElement('h4');
    title.textContent = row.name;
    const entries = Object.entries(labels).map(([key, label]) => {
      const value = key === 'gathered' ? Math.round(row.gathered) : (row.stats[key] ?? 0);
      const line = document.createElement('div');
      line.className = 'stat-row';
      const name = document.createElement('span');
      name.textContent = label;
      const number = document.createElement('b');
      number.textContent = String(value);
      line.append(name, number);
      return line;
    });
    return [title, ...entries];
  }));
  panel.classList.remove('hidden');
}

function idleText(player) {
  if (player.kicked) return 'IZKLJUČEN zaradi 60 s nedejavnosti';
  if (!player.connected) return 'NI POVEZAN';
  const remaining = Math.round((player.idleRemainingMs || 0) / 1000);
  return remaining < 20 ? `POZOR: ${remaining} s do izključitve` : '';
}

function statusText(data) {
  if (data.status === 'waiting') return 'ČAKA NA ZAČETEK';
  if (data.status === 'running') return 'BITKA POTEKA';
  if (data.status === 'finished') return 'BITKA JE KONČANA';
  return String(data.status).toUpperCase();
}

function fillResources(container, stock) {
  container.replaceChildren(...RES_KEYS.map((key) => {
    const row = document.createElement('div');
    row.className = `res ${key}`;
    const label = document.createElement('span');
    label.textContent = RESOURCE_LABEL[key];
    const value = document.createElement('b');
    value.textContent = Math.floor(stock[key] || 0);
    row.append(label, value);
    return row;
  }));
}

function formatTime(seconds) {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function renderEvents(data) {
  const list = $('eventList');
  const items = [...data.events].reverse().slice(0, 60);
  list.replaceChildren(...items.map((event) => {
    const p = document.createElement('p');
    if (event.importance >= 5) p.classList.add('high');
    if (event.side) p.classList.add(`side-${event.side}`);
    const time = document.createElement('time');
    time.textContent = new Date(event.at).toLocaleTimeString('sl-SI');
    p.append(time, document.createTextNode(event.text));
    if (event.reason) {
      const reason = document.createElement('em');
      reason.style.display = 'block';
      reason.style.opacity = '0.72';
      reason.style.fontSize = '11px';
      reason.textContent = `» ${event.reason}`;
      p.append(reason);
    }
    p.onclick = () => {
      if (event.x !== null && event.x !== undefined) {
        state.scene.focusOn(event.x, event.y, 320);
        $('sceneFocus').textContent = event.text;
      }
    };
    return p;
  }));
  if (!items.length) list.innerHTML = '<p class="empty">Dogodki tekme se bodo prikazali tukaj.</p>';
}

// ----------------------------------------------------------------- inspector

function showInspector(entityId) {
  const entity = state.entitiesById.get(entityId);
  if (!entity) return;
  state.scene.select(entityId);
  const panel = $('inspector');
  panel.classList.remove('hidden');
  const rows = [];
  const push = (label, value) => rows.push(`<div class="row"><span>${label}</span><b>${value}</b></div>`);
  const title = entity.kind === 'building'
    ? (BUILDINGS[entity.type]?.local || entity.type)
    : entity.kind === 'worker'
      ? `Delavec ${entity.id}`
      : entity.kind === 'ship'
        ? (SHIP_TYPES[entity.type]?.local || entity.type)
        : (UNIT_TYPES[entity.type]?.local || entity.type);
  push('Civilizacija', entity.owner === 'blue' ? 'Azure League' : entity.owner === 'red' ? 'Crimson Dominion' : 'nevtralno');
  push('Stanje', entity.kind === 'worker' ? (TASK_LABEL[entity.task] || entity.state) : (entity.state || '—'));
  if (entity.kind === 'worker') {
    push('Nosi', entity.carry ? `${entity.carry.amount} ${RESOURCE_LABEL[entity.carry.type]}` : '—');
    push('Domače mesto', entity.homeSettlement || '—');
  }
  if (entity.kind === 'building') {
    push('Faza', entity.finished ? 'Dokončano' : entity.phase);
    if (!entity.finished) push('Napredek', `${Math.round((entity.progress || 0) * 100)} %`);
    if (entity.queue?.length) push('V vrsti', entity.queue.map((q) => q.type).join(', '));
    if (entity.stock) {
      for (const key of RES_KEYS) push(RESOURCE_LABEL[key], Math.floor(entity.stock[key] || 0));
    }
  }
  if (entity.kind === 'ship') push('Tovor', `${(entity.cargo || []).length} / ${entity.cargoCapacity}`);
  const percent = entity.maxHp ? Math.max(0, Math.min(100, (entity.hp / entity.maxHp) * 100)) : 0;
  panel.innerHTML = `<h4>${title}</h4>
    <div class="bar"><i style="width:${percent}%"></i></div>
    <div class="row"><span>Življenje</span><b>${Math.round(entity.hp)} / ${Math.round(entity.maxHp)}</b></div>
    ${rows.join('')}
    <div class="row"><span>Položaj</span><b>${entity.x.toFixed(0)}, ${entity.y.toFixed(0)}</b></div>`;
}

function showGround(point) {
  const panel = $('inspector');
  panel.classList.remove('hidden');
  const cellX = Math.floor(point.x / 10 + state.world.width / 2);
  const cellY = Math.floor(point.z / 10 + state.world.height / 2);
  const height = state.world.heights[cellY * state.world.width + cellX] || 0;
  panel.innerHTML = `<h4>Teren</h4>
    <div class="row"><span>Celica</span><b>${cellX}, ${cellY}</b></div>
    <div class="row"><span>Nadmorska višina</span><b>${height.toFixed(1)} m</b></div>
    <div class="row"><span>Biom</span><b>${biomeName(state.world.biome[cellY * state.world.width + cellX])}</b></div>`;
}

function biomeName(biome) {
  return ['Morje', 'Plitvina', 'Plaža', 'Trava', 'LIVada', 'Gozd', 'Kras', 'Kamenje', 'Vrhovi', 'Močvirje'][biome] || '—';
}

// ------------------------------------------------------------------ minimap

let minimapBase = null;
function drawMinimapBase() {
  const canvas = $('minimap');
  const ctx = canvas.getContext('2d');
  const world = state.world;
  const off = document.createElement('canvas');
  off.width = canvas.width;
  off.height = canvas.height;
  const octx = off.getContext('2d');
  const image = octx.createImageData(canvas.width, canvas.height);
  for (let y = 0; y < canvas.height; y++) {
    for (let x = 0; x < canvas.width; x++) {
      const wx = Math.floor((x / canvas.width) * world.width);
      const wy = Math.floor((y / canvas.height) * world.height);
      const index = wy * world.width + wx;
      const height = world.heights[index];
      let r; let g; let b;
      if (height < 0) {
        const depth = Math.min(1, -height / 30);
        r = 30 + depth * 10; g = 70 + depth * 25; b = 95 + depth * 45;
      } else {
        const v = Math.min(1, height / 90);
        r = 116 - v * 34; g = 138 - v * 40; b = 84 - v * 26;
      }
      const offset = (y * canvas.width + x) * 4;
      image.data[offset] = r; image.data[offset + 1] = g; image.data[offset + 2] = b; image.data[offset + 3] = 255;
    }
  }
  octx.putImageData(image, 0, 0);
  minimapBase = off;
}

function drawMinimap() {
  if (!minimapBase || !state.data) return;
  const canvas = $('minimap');
  const ctx = canvas.getContext('2d');
  ctx.drawImage(minimapBase, 0, 0);
  const world = state.world;
  const sx = canvas.width / world.width;
  const sy = canvas.height / world.height;
  for (const entity of state.data.entities) {
    if (entity.kind === 'node') continue;
    let color = '#cfd8dc';
    if (entity.owner === 'blue') color = '#6fb0ff';
    else if (entity.owner === 'red') color = '#ff8b73';
    else if (entity.kind === 'building') color = '#d8c79b';
    ctx.fillStyle = color;
    const size = entity.kind === 'building' ? 2.6 : 1.5;
    ctx.fillRect(entity.x * sx - size / 2, entity.y * sy - size / 2, size, size);
  }
  for (const settlement of state.data.settlements) {
    ctx.beginPath();
    ctx.arc(settlement.x * sx, settlement.y * sy, settlement.capital ? 4 : 2.6, 0, Math.PI * 2);
    ctx.fillStyle = settlement.owner === 'blue' ? '#4d8bd6' : settlement.owner === 'red' ? '#c9583f' : '#8a806d';
    ctx.fill();
    ctx.strokeStyle = '#f6e7bf';
    ctx.lineWidth = 1;
    ctx.stroke();
  }
}

// --------------------------------------------------------------- organiser

function showPanel(id) {
  // The title menu sits on top of every sheet, so it has to step aside.
  $('menu').classList.add('hidden');
  $(id).classList.remove('hidden');
}

async function createMatch() {
  const status = $('organizerStatus');
  status.className = 'status';
  status.textContent = 'Ustvarjam tekmo …';
  try {
    const data = await api('create');
    state.matchId = data.id;
    state.role = 'organizer';
    state.host = { id: data.id, owner: data.owner, blue: data.blue, red: data.red };
    localStorage.setItem('goa_host', JSON.stringify(state.host));
    history.replaceState(null, '', `${location.pathname}?match=${encodeURIComponent(data.id)}`);
    renderInvites();
    status.className = 'status ok';
    status.textContent = 'Tekma je ustvarjena. Pošlji povezavi agentoma.';
    await refresh();
  } catch (error) {
    status.className = 'status err';
    status.textContent = error.message;
  }
}

function renderInvites() {
  const box = $('invites');
  if (!state.host) { box.replaceChildren(); return; }
  const base = `${location.origin}${location.pathname}`;
  const entries = [
    ['Agent I · Azure League', `${base}?match=${state.host.id}#side=blue&token=${state.host.blue}`],
    ['Agent II · Crimson Dominion', `${base}?match=${state.host.id}#side=red&token=${state.host.red}`],
    ['Gledalci (javna povezava)', `${base}?match=${state.host.id}`],
  ];
  box.replaceChildren(...entries.map(([label, url]) => {
    const row = document.createElement('div');
    row.className = 'invite';
    const title = document.createElement('b');
    title.textContent = label;
    const code = document.createElement('code');
    code.textContent = url;
    const copy = document.createElement('button');
    copy.className = 'btn ghost small';
    copy.textContent = 'Kopiraj povezavo';
    copy.onclick = async () => {
      try {
        await navigator.clipboard.writeText(url);
        toast('Povezava kopirana.');
      } catch {
        toast('Kopiranje ni uspelo — označi besedilo ročno.');
      }
    };
    row.append(title, code, copy);
    return row;
  }));
}

async function startMatch() {
  if (!state.host) return;
  try {
    await api('start', { id: state.matchId, token: state.host.owner });
    toast('Bitka se je začela!');
    await refresh();
  } catch (error) {
    toast(error.message);
  }
}

// ------------------------------------------------------------ agent console

// What the agent has to type for each action. A wrong field is the most
// common reason for a rejected order.
const ACTION_HINTS = {
  assign_worker: 'ID delavca, npr. w3',
  build: 'ne potrebuje ID (x in y sta v spodnji vrstici)',
  train: 'ID stavbe, npr. b12',
  repair: 'ID stavbe, npr. b12',
  demolish: 'ID stavbe, npr. b12',
  cancel_build: 'ID gradbišča, npr. b12',
  cancel_train: 'ID stavbe, npr. b12',
  move: 'ID enot, npr. u12, u13',
  attack_move: 'ID enot, npr. u12, u13',
  retreat: 'ID enot, npr. u12, u13',
  attack: 'ID enot, npr. u12, u13',
  hold: 'ID enot, npr. u12, u13',
  patrol: 'ID enot, npr. u12, u13',
  cancel_order: 'ID enot, npr. u12, u13',
  set_formation: 'ID enot, npr. u12, u13',
  create_group: 'ID enot, npr. u12, u13',
  disband_group: 'ID skupine, npr. g1',
  research: 'ne potrebuje ID',
  sail: 'ID ladij, npr. s41',
  board: 'ID ladje in enot, npr. s41, u12',
  disembark: 'ID ladje, npr. s41',
  naval_attack: 'ID ladij, npr. s41',
  set_rally_point: 'ID stavbe, npr. b12',
};

function updateActionItems() {
  const type = $('actType').value;
  const select = $('actItem');
  const options = [];
  if (type === 'assign_worker') options.push(...WORKER_TASKS.map((t) => [t, TASK_LABEL[t]]));
  else if (type === 'build') options.push(...Object.entries(BUILDINGS).filter(([, def]) => !def.capital).map(([k, def]) => [k, def.local]));
  else if (type === 'train') {
    // The barracks trains soldiers, the shipyard builds ships; both appear
    // in the same list and the server rejects the impossible combinations.
    options.push(...Object.entries(UNIT_TYPES).filter(([, def]) => def.role !== 'civil').map(([k, def]) => [k, def.local]));
    options.push(...Object.entries(SHIP_TYPES).map(([k, def]) => [k, def.local]));
  }
  else if (type === 'research') options.push(...Object.entries(TECHNOLOGIES).map(([k, def]) => [k, def.local]));
  else if (type === 'set_formation') options.push(...FORMATIONS.map((f) => [f, f]));
  else if (type === 'naval_attack' || type === 'sail' || type === 'board' || type === 'disembark') {
    options.push(...Object.entries(SHIP_TYPES).map(([k, def]) => [k, def.local]));
  }
  select.replaceChildren(...options.map(([value, label]) => {
    const option = document.createElement('option');
    option.value = value;
    option.textContent = label;
    return option;
  }));
  const subject = $('actSubject');
  if (subject) subject.placeholder = ACTION_HINTS[type] || 'npr. w3, u12, u13 (ločeno z vejico)';
  const target = $('actTarget');
  if (target) target.placeholder = type === 'disband_group' ? 'ID skupine, npr. g1' : 'ID stavbe, enote ali koordinata X,Y';
}

function workerIds() {
  if (!state.data) return [];
  return state.data.entities.filter((e) => e.kind === 'worker' && e.owner === state.side).map((e) => e.id);
}
function unitIds() {
  if (!state.data) return [];
  return state.data.entities.filter((e) => e.kind === 'unit' && e.owner === state.side).map((e) => e.id);
}
function buildingIds() {
  if (!state.data) return [];
  return state.data.entities.filter((e) => e.kind === 'building' && e.owner === state.side).map((e) => e.id);
}
/** Buildings that took damage and can still be mended. */
function damagedBuildingIds() {
  if (!state.data) return [];
  return state.data.entities
    .filter((e) => e.kind === 'building' && e.owner === state.side && e.finished
      && e.maxHp !== undefined && e.hp < e.maxHp)
    .map((e) => e.id);
}
/** Construction sites that are not finished yet. */
function constructionSiteIds() {
  if (!state.data) return [];
  return state.data.entities
    .filter((e) => e.kind === 'building' && e.owner === state.side && !e.finished)
    .map((e) => e.id);
}

/**
 * What is being produced right now: "b12 vojašnica → hoplite 62 %".
 * The agent sees from this when the unit leaves the building.
 */
function productionLines() {
  if (!state.data) return [];
  const lines = [];
  for (const e of state.data.entities) {
    if (e.kind !== 'building' || e.owner !== state.side) continue;
    if (!e.queue || !e.queue.length) continue;
    const label = BUILDINGS[e.type]?.local || e.type;
    for (const job of e.queue) {
      const name = UNIT_TYPES[job.type]?.local || SHIP_TYPES[job.type]?.local || job.type;
      const percent = Math.min(100, Math.round((job.progress || 0) * 100));
      lines.push(`${e.id} ${label} → ${name} ${percent} %`);
    }
  }
  return lines;
}

function submitAction() {
  const result = $('actResult');
  const type = $('actType').value;
  const subject = $('actSubject').value.trim();
  const target = $('actTarget').value.trim();
  const item = $('actItem').value;
  const reason = $('actReason').value.trim();
  const x = Number($('actX').value);
  const y = Number($('actY').value);
  const action = { type, reason };

  const ids = subject ? subject.split(/[,\s]+/).filter(Boolean) : [];
  if (type === 'assign_worker') {
    action.workerId = ids[0];
    action.task = item;
    // The repair task may name the building; without it the server takes the
    // closest damaged one.
    if (item === 'repair' && target) action.buildingId = target;
  }
  else if (type === 'build') { action.buildingType = item; action.x = x; action.y = y; }
  else if (type === 'train') { action.buildingId = ids[0]; action.unitType = item; }
  else if (type === 'move' || type === 'attack_move' || type === 'retreat') { action.unitIds = ids; action.x = x; action.y = y; }
  else if (type === 'attack') { action.unitIds = ids; action.targetId = target; }
  else if (type === 'hold' || type === 'cancel_order') action.unitIds = ids;
  else if (type === 'patrol') { action.unitIds = ids; action.x = x; action.y = y; }
  else if (type === 'research') action.techId = item;
  else if (type === 'sail') { action.shipIds = ids; action.x = x; action.y = y; }
  else if (type === 'board') { action.shipId = ids[0]; action.unitIds = ids.slice(1); }
  else if (type === 'disembark') { action.shipId = ids[0]; action.x = x; action.y = y; }
  else if (type === 'naval_attack') { action.shipIds = ids; action.targetId = target; }
  else if (type === 'set_formation') { action.unitIds = ids; action.formation = item; }
  else if (type === 'create_group') action.unitIds = ids;
  else if (type === 'disband_group') action.groupId = target;
  else if (type === 'set_rally_point') { action.buildingId = ids[0]; action.x = x; action.y = y; }
  else if (type === 'cancel_build' || type === 'cancel_train' || type === 'repair' || type === 'demolish') {
    action.buildingId = ids[0];
  }

  if (!reason) {
    result.className = 'status err';
    result.textContent = 'Vsaka poteza potrebuje razlog.';
    return;
  }
  api('act', { id: state.matchId, side: state.side, token: state.token, action })
    .then(() => {
      result.className = 'status ok';
      result.textContent = 'Poteza sprejeta.';
      logAgent(`✓ ${type}`, 'ok');
      $('actReason').value = '';
      refresh();
    })
    .catch((error) => {
      result.className = 'status err';
      result.textContent = error.message;
      logAgent(`✕ ${type}: ${error.message}`, 'err');
    });
}

function logAgent(text, kind) {
  const log = $('agentLog');
  const row = document.createElement('div');
  if (kind === 'err') row.className = 'err';
  row.textContent = `${new Date().toLocaleTimeString('sl-SI')} ${text}`;
  log.prepend(row);
  while (log.childElementCount > 40) log.lastElementChild.remove();
}

// ------------------------------------------------------------------ runtime

async function start() {
  readRole();
  setupInput();
  updateActionItems();

  if (!state.matchId) {
    await findCurrentMatch();
  } else {
    await refresh();
  }
  if (state.role === 'player') {
    $('agentTitle').textContent = `Poveljništvo · ${state.side === 'blue' ? 'Azure League' : 'Crimson Dominion'}`;
    showPanel('agentPanel');
    try {
      await api('join', { id: state.matchId, side: state.side, token: state.token, name: state.side === 'blue' ? 'Agent Atene' : 'Agent Šparte' });
    } catch (error) {
      toast(error.message);
    }
  }
  if (state.role === 'organizer') {
    renderInvites();
    showPanel('organizerPanel');
  }
  // A direct invitation link skips the title menu entirely.
  if (state.matchId && (state.role === 'player' || state.role === 'organizer')) {
    $('menu').classList.add('hidden');
  }
  $('boot').classList.add('hide');
  setTimeout(() => $('boot').remove(), 700);

  setInterval(refresh, 900);
  setInterval(drawMinimap, 900);
}

function loop() {
  // A hidden scene (folded away, background tab) costs no frames.
  if (state.scene && state.data && !state.scene.paused) {
    state.scene.render(state.data.simTime || 0);
  }
  requestAnimationFrame(loop);
}

loop();
start();
