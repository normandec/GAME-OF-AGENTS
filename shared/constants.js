// Static game data: resources, units, buildings, technologies and their balance numbers.
// Every number here is read by the simulation; the client renders the same definitions.

export const RESOURCE_TYPES = ['wood', 'stone', 'food', 'gold', 'iron'];
export const RESOURCE_LABEL = { wood: 'Les', stone: 'Kamen', food: 'Hrana', gold: 'Zlato', iron: 'Kovina' };

export const CIVILIZATIONS = {
  blue: {
    id: 'blue',
    name: 'Azure League',
    local: 'Modra liga',
    city: 'Atene',
    color: '#3f7fd0',
    accent: '#f2e3bb',
    cloth: '#2f6fb5',
    trim: '#d9b45a',
    emblem: 'wave',
  },
  red: {
    id: 'red',
    name: 'Crimson Dominion',
    local: 'Karmelova dominanta',
    city: 'Šparta',
    color: '#c2543f',
    accent: '#e8c07a',
    cloth: '#8f2f22',
    trim: '#b98b3f',
    emblem: 'spear',
  },
};

/** Damage types and how armour mitigates them. */
export const DAMAGE_TYPES = {
  piercing: { label: 'Prebojna', armor: 0.35 },
  slashing: { label: 'Rezilna', armor: 0.55 },
  blunt: { label: 'Udarna', armor: 0.75 },
  siege: { label: 'Oblegovalna', armor: 0.15 },
};

export const WORKER_TASKS = ['wood', 'stone', 'gold', 'iron', 'food', 'fish', 'build', 'repair', 'idle'];

export const TASK_LABEL = {
  wood: 'Sekaj les',
  stone: 'Rupaj kamen',
  gold: 'Izkopavaj zlato',
  iron: 'Izkopavaj kovino',
  food: 'Prideluj hrano',
  fish: 'Ribiči',
  build: 'Gradi',
  repair: 'Popravlja',
  idle: 'Čaka',
};

export const WORKER_SPEED = 2.0;
export const WORKER_CARRY = 15;
export const WORKER_VISION = 13;

/** Resource node definitions - the physical sources in the world. */
export const NODE_TYPES = {
  tree: { resource: 'wood', amount: 120, rate: 4.5, work: 'chop', label: 'Drevo' },
  olive: { resource: 'food', amount: 70, rate: 3.0, work: 'harvest', label: 'Divja oljka' },
  grass: { resource: 'food', amount: 80, rate: 3.4, work: 'harvest', label: 'Divja žitnica' },
  stone_node: { resource: 'stone', amount: 160, rate: 3.6, work: 'mine', label: 'Kamnolom' },
  gold_node: { resource: 'gold', amount: 90, rate: 2.0, work: 'mine', label: 'Zlatna žila' },
  iron_node: { resource: 'iron', amount: 90, rate: 1.7, work: 'mine', label: 'Železna žila' },
  fish: { resource: 'food', amount: 110, rate: 3.4, work: 'fish', label: 'Ribje čreda' },
  field: { resource: 'food', amount: 100, rate: 3.2, work: 'harvest', label: 'Polje' },
};

/** Military and support units. */
export const UNIT_TYPES = {
  worker: {
    name: 'Delavec', local: 'Delavec', hp: 45, armor: 0.2, attack: 4, range: 1.4, cooldown: 1.6,
    speed: WORKER_SPEED, vision: WORKER_VISION, damage: 'blunt', food: 0.5, pop: 0, role: 'civil',
    carry: WORKER_CARRY,
  },
  hoplite: {
    name: 'Hoplite', local: 'Hoplit', hp: 130, armor: 0.58, attack: 24, range: 1.8, cooldown: 1.55,
    speed: 1.9, vision: 12, damage: 'piercing', food: 1, pop: 1, role: 'military',
    bonus: { cavalry: 1.35 },
  },
  pike: {
    name: 'Suličar', local: 'Suličar', hp: 105, armor: 0.42, attack: 19, range: 2.2, cooldown: 1.4,
    speed: 2.1, vision: 12, damage: 'piercing', food: 1, pop: 1, role: 'military',
    bonus: { cavalry: 1.6 },
  },
  archer: {
    name: 'Lokostrelec', local: 'Lokostrelec', hp: 72, armor: 0.22, attack: 16, range: 9.5, cooldown: 1.45,
    speed: 2.2, vision: 15, damage: 'piercing', food: 1, pop: 1, role: 'military', projectile: 'arrow',
    bonus: { building: 0.85 },
  },
  scout: {
    name: 'Izvidnik', local: 'Izvidnik', hp: 58, armor: 0.25, attack: 7, range: 1.5, cooldown: 1.3,
    speed: 2.9, vision: 24, damage: 'slashing', food: 0.5, pop: 0, role: 'support',
  },
  cavalry: {
    name: 'Konjenik', local: 'Konjenik', hp: 190, armor: 0.45, attack: 33, range: 2.0, cooldown: 1.9,
    speed: 3.4, vision: 14, damage: 'slashing', food: 1.5, pop: 1, role: 'military',
    bonus: { archer: 1.5 },
  },
  catapult: {
    name: 'Katapult', local: 'Katapult', hp: 210, armor: 0.3, attack: 58, range: 15, cooldown: 6.5,
    speed: 1.1, vision: 10, damage: 'siege', food: 2, pop: 1, role: 'military', projectile: 'stone',
    bonus: { building: 2.4 },
  },
};

/** Ships sail on water and never walk on land. */
export const SHIP_TYPES = {
  fishing_boat: {
    name: 'Ribiški čoln', local: 'Ribiški čoln', hp: 90, armor: 0.2, attack: 0, range: 0, cooldown: 0,
    speed: 1.9, vision: 12, cargo: 3, pop: 0, ship: true, build: 'fishing_hut', time: 22,
  },
  trader: {
    name: 'Trgovska ladja', local: 'Trgovska ladja', hp: 170, armor: 0.3, attack: 0, range: 0, cooldown: 0,
    speed: 2.0, vision: 13, cargo: 30, pop: 0, ship: true, build: 'shipyard', time: 30,
  },
  transport: {
    name: 'Transportna ladja', local: 'Transportna ladja', hp: 340, armor: 0.4, attack: 0, range: 0, cooldown: 0,
    speed: 1.8, vision: 12, cargo: 40, pop: 0, ship: true, build: 'shipyard', time: 40,
  },
  galley: {
    name: 'Veslaška bojna ladja', local: 'Veslaška galera', hp: 280, armor: 0.42, attack: 30, range: 6.5, cooldown: 2.3,
    speed: 2.4, vision: 14, cargo: 12, pop: 0, ship: true, build: 'shipyard', time: 45,
  },
  warship: {
    name: 'Težka vojna ladja', local: 'Težka trirema', hp: 560, armor: 0.55, attack: 48, range: 9.5, cooldown: 2.8,
    speed: 1.7, vision: 15, cargo: 8, pop: 0, ship: true, build: 'shipyard', time: 60,
  },
};

export const BUILDINGS = {
  house: {
    name: 'Hiša', local: 'Hiša', cost: { wood: 35, stone: 10 }, time: 26, hp: 420, pop: 6,
    size: 1, category: 'residential', description: 'Dodaja 6 mest prebivalstva.',
  },
  warehouse: {
    name: 'Skladišče', local: 'Skladišče', cost: { wood: 45, stone: 20 }, time: 24, hp: 900, pop: 0,
    size: 2, category: 'economic', depot: true, description: 'Shranjuje vire. Delavci dostavljajo sem.',
  },
  farm: {
    name: 'Farma', local: 'Farma', cost: { wood: 25 }, time: 20, hp: 320, pop: 0,
    size: 2, category: 'economic', field: true, description: 'Polje, ki ga kmetje obdelujejo in žanjejo.',
  },
  quarry: {
    name: 'Kamnolom', local: 'Kamnolom', cost: { wood: 30, stone: 10 }, time: 24, hp: 380, pop: 0,
    size: 2, category: 'economic', node: 'stone_node', description: 'Odpirate kamnoložno žilo ob stavbi.',
  },
  mine: {
    name: 'Rudnik', local: 'Rudnik', cost: { wood: 45, stone: 20 }, time: 28, hp: 420, pop: 0,
    size: 2, category: 'economic', node: 'gold_node', description: 'Odpirate zlato in kovino v bližini.',
  },
  fishing_hut: {
    name: 'Ribiško pristanišče', local: 'Ribiško pristanišče', cost: { wood: 35 }, time: 20, hp: 280, pop: 0,
    size: 1, category: 'economic', shore: true, node: 'fish', description: 'Mora stati ob obali. Ribiči lovijo črede.',
  },
  barracks: {
    name: 'Vojašnica', local: 'Vojašnica', cost: { wood: 60, stone: 30 }, time: 36, hp: 1100, pop: 0,
    size: 2, category: 'military', trains: ['hoplite', 'pike'], description: 'Uri hoplite in suličarje.',
  },
  archery_range: {
    name: 'Lokostrelstvo', local: 'Lokostrelstvo', cost: { wood: 50, stone: 15 }, time: 32, hp: 850, pop: 0,
    size: 2, category: 'military', trains: ['archer', 'scout'], description: 'Uri lokostrelce in izvidnike.',
  },
  stable: {
    name: 'Hlev', local: 'Hlev', cost: { wood: 60, stone: 20 }, time: 40, hp: 950, pop: 0,
    size: 2, category: 'military', trains: ['cavalry'], description: 'Uri konjenico.',
  },
  workshop: {
    name: 'Delavnica', local: 'Delavnica', cost: { wood: 50, stone: 30 }, time: 36, hp: 900, pop: 0,
    size: 2, category: 'military', trains: ['catapult'], description: 'Gradi oblegovalne naprave.',
  },
  shipyard: {
    name: 'Ladjedelnica', local: 'Ladjedelnica', cost: { wood: 85, stone: 30 }, time: 48, hp: 1100, pop: 0,
    size: 2, category: 'naval', trains: [], ships: ['trader', 'transport', 'galley', 'warship'],
    shore: true, description: 'Gradba ladij. Mora stati ob vodi.',
  },
  market: {
    name: 'Tržnica', local: 'Tržnica', cost: { wood: 50, stone: 20 }, time: 32, hp: 850, pop: 0,
    size: 2, category: 'civic', description: 'Poveča trgovinski prihodek in zmanjša stroške.',
  },
  temple: {
    name: 'Tempelj', local: 'Tempelj', cost: { stone: 80, gold: 20 }, time: 44, hp: 950, pop: 0,
    size: 2, category: 'civic', research: 0.15, description: 'Pospeši raziskovanje in dvigne stopnjo mesta.',
  },
  tower: {
    name: 'Obrambni stolp', local: 'Obrambni stolp', cost: { stone: 55, wood: 15 }, time: 26, hp: 950, pop: 0,
    size: 1, category: 'military', attack: 26, range: 11, cooldown: 1.8, damage: 'piercing',
    projectile: 'arrow', description: 'Sam strelja na sovražnike v dosegu.',
  },
  wall: {
    name: 'Obzidje', local: 'Obzidje', cost: { stone: 40 }, time: 11, hp: 1300, pop: 0,
    size: 1, category: 'military', blocks: true, description: 'Blokira pot. Napadalci morajo porušiti segment.',
  },
  gate: {
    name: 'Mestna vrata', local: 'Mestna vrata', cost: { wood: 40, stone: 45 }, time: 18, hp: 1100, pop: 0,
    size: 1, category: 'military', blocks: true, passable: true, description: 'Odpirajo in zapirajo pot skozi obzidje.',
  },
  bridge: {
    name: 'Most', local: 'Most', cost: { wood: 75, stone: 25 }, time: 26, hp: 650, pop: 0,
    size: 1, category: 'infrastructure', bridge: true, description: 'Poveže dve navigacijski celici čez vodo.',
  },
  port: {
    name: 'Trgovsko pristanišče', local: 'Trgovsko pristanišče', cost: { wood: 65, stone: 25 }, time: 34, hp: 850, pop: 0,
    size: 2, category: 'naval', shore: true, cargo: 40, description: 'Pristanišče za vkrcavanje in izkrcavanje.',
  },
  road: {
    name: 'Cesta', local: 'Cesta', cost: { wood: 4 }, time: 4, hp: 200, pop: 0,
    size: 1, category: 'infrastructure', road: true, flat: true, description: 'Pospeši gibanje po stezi.',
  },
  city_center: {
    name: 'Mestno središče', local: 'Mestno središče', cost: {}, time: 0, hp: 3200, pop: 0,
    size: 3, category: 'civic', capital: true, description: 'Središče mesta. Njegovo uničenje pomeni izgubo mesta.',
  },
};

export const TECHNOLOGIES = {
  forestry: {
    name: 'Gozdarstvo', local: 'Gozdarstvo', cost: { gold: 60 }, time: 40, requires: [],
    effect: { woodRate: 0.25 }, description: 'Sečnja je 25 % učinkovitejša.',
  },
  mining: {
    name: 'Rudarski strokovnost', local: 'Rudarski strokovnost', cost: { gold: 70 }, time: 45, requires: [],
    effect: { stoneRate: 0.25, metalRate: 0.2 }, description: 'Rudnine se pridobivajo hitreje.',
  },
  agriculture: {
    name: 'Kmetijstvo', local: 'Kmetijstvo', cost: { gold: 65 }, time: 42, requires: [],
    effect: { foodRate: 0.25 }, description: 'Pridelek je 25 % večji.',
  },
  metallurgy: {
    name: 'Metallurgija', local: 'Metallurgija', cost: { gold: 110, iron: 20 }, time: 70, requires: ['mining'],
    effect: { damage: 0.15, unitHp: 0.15 }, description: 'Orožje in oklepi so trdnejši.',
  },
  masonry: {
    name: 'Zidarski mojster', local: 'Zidarski mojster', cost: { gold: 90, stone: 40 }, time: 60, requires: [],
    effect: { buildingHp: 0.25 }, description: 'Stavbe so 25 % trdnejše.',
  },
  siegecraft: {
    name: 'Oblegovalna tehnika', local: 'Oblegovalna tehnika', cost: { gold: 120, wood: 40 }, time: 75, requires: ['metallurgy'],
    effect: { siege: 0.3 }, description: 'Oblegovalne naprave so 30 % močnejše.',
  },
  seamanship: {
    name: 'Ladistvo', local: 'Ladistvo', cost: { gold: 100, wood: 50 }, time: 65, requires: [],
    effect: { shipHp: 0.25, cargo: 0.3 }, description: 'Trupi ladij so trdnejši, tovor večji.',
  },
  tactics: {
    name: 'Vojaška taktika', local: 'Vojaška taktika', cost: { gold: 95 }, time: 55, requires: [],
    effect: { formation: 0.2, cooldown: 0.1 }, description: 'Formacije so hitrejše, napadi krajši.',
  },
  monument: {
    name: 'Spomenik', local: 'Spomenik', cost: { gold: 160, stone: 80 }, time: 90, requires: ['masonry'],
    effect: { tier: 1 }, description: 'Dvigne stopnjo mesta in prinese popustilo.',
  },
};

export const CITY_TIERS = [
  { name: 'Naselje', popCap: 12, buildings: ['house', 'warehouse', 'farm'] },
  { name: 'Vas', popCap: 24, buildings: ['quarry', 'mine', 'market', 'barracks', 'fishing_hut'] },
  { name: 'Trgovo mesto', popCap: 44, buildings: ['archery_range', 'stable', 'tower', 'workshop', 'port'] },
  { name: 'Mesto', popCap: 72, buildings: ['shipyard', 'temple', 'gate', 'wall'] },
  { name: 'Metropola', popCap: 120, buildings: ['bridge', 'road'] },
];

export const FORMATIONS = ['LINE', 'COLUMN', 'BOX', 'WEDGE', 'SHIELD_WALL', 'PHALANX', 'LOOSE', 'DEFENSIVE', 'ESCORT'];

/** Strategic settlements placed on the real geography of Greece. */
export const SETTLEMENTS = [
  { id: 'athens', name: 'Atene', local: 'Atene', lon: 23.72, lat: 37.98, capital: 'blue', tier: 3, coast: true },
  { id: 'sparta', name: 'Sparta', local: 'Šparta', lon: 22.43, lat: 37.07, capital: 'red', tier: 2, coast: true },
  { id: 'thessaloniki', name: 'Solun', local: 'Solun', lon: 22.94, lat: 40.64, tier: 1, coast: true },
  { id: 'patras', name: 'Patras', local: 'Patras', lon: 21.73, lat: 38.25, tier: 1, coast: true },
  { id: 'heraklion', name: 'Heraklion', local: 'Heraklion', lon: 25.13, lat: 35.34, tier: 1, coast: true },
  { id: 'rhodes', name: 'Rodos', local: 'Rodos', lon: 28.22, lat: 36.43, tier: 1, coast: true },
  { id: 'corfu', name: 'Krf', local: 'Krf', lon: 19.92, lat: 39.62, tier: 0, coast: true },
  { id: 'ioannina', name: 'Janina', local: 'Janina', lon: 20.85, lat: 39.67, tier: 0 },
  { id: 'larissa', name: 'Larisa', local: 'Larisa', lon: 22.42, lat: 39.64, tier: 1 },
  { id: 'volos', name: 'Volos', local: 'Volos', lon: 22.94, lat: 39.36, tier: 1, coast: true },
  { id: 'kalamata', name: 'Kalamata', local: 'Kalamata', lon: 22.11, lat: 37.04, tier: 1, coast: true },
  { id: 'corinth', name: 'Korint', local: 'Korint', lon: 22.93, lat: 37.94, tier: 2, coast: true },
  { id: 'chania', name: 'Hanija', local: 'Hanija', lon: 24.02, lat: 35.51, tier: 1, coast: true },
  { id: 'mytilene', name: 'Mitilene', local: 'Mitilene', lon: 26.56, lat: 39.11, tier: 1, coast: true },
  { id: 'kos', name: 'Kos', local: 'Kos', lon: 27.29, lat: 36.89, tier: 0, coast: true },
  { id: 'zakynthos', name: 'Zakintos', local: 'Zakintos', lon: 20.90, lat: 37.79, tier: 0, coast: true },
  { id: 'thebes', name: 'Tebe', local: 'Tebe', lon: 23.32, lat: 38.36, tier: 1 },
  { id: 'delphi', name: 'Delfi', local: 'Delfi', lon: 22.51, lat: 38.48, tier: 0 },
  { id: 'olympia', name: 'Olimpija', local: 'Olimpija', lon: 21.63, lat: 37.64, tier: 0 },
  { id: 'lamia', name: 'Lamija', local: 'Lamija', lon: 22.43, lat: 38.90, tier: 0 },
];

export const WORLD = {
  width: 200,
  height: 150,
  cell: 10, // metres per cell
  seaLevel: 0,
  maxHeight: 140,
};

export const MATCH_RULES = {
  tickMs: 200,           // simulation tick
  networkHz: 5,          // snapshot broadcast rate
  idleLimitMs: 60000,    // 60 second inactivity rule
  rateWindowMs: 10000,   // rate limiting window
  rateLimit: 8,          // accepted commands per window per side
  reasonMin: 8,
  reasonMax: 300,
  startCountdownMs: 3000,
  captureSeconds: 12,    // seconds of uncontested occupation needed to capture a city center
};
