// shared/constants.js
var CIVILIZATIONS = {
  blue: {
    id: "blue",
    name: "Azure League",
    local: "Modra liga",
    city: "Atene",
    color: "#3f7fd0",
    accent: "#f2e3bb",
    cloth: "#2f6fb5",
    trim: "#d9b45a",
    emblem: "wave"
  },
  red: {
    id: "red",
    name: "Crimson Dominion",
    local: "Karmelova dominanta",
    city: "\u0160parta",
    color: "#c2543f",
    accent: "#e8c07a",
    cloth: "#8f2f22",
    trim: "#b98b3f",
    emblem: "spear"
  }
};
var WORKER_TASKS = ["wood", "stone", "gold", "iron", "food", "fish", "build", "repair", "idle"];
var TASK_LABEL = {
  wood: "Sekaj les",
  stone: "Rupaj kamen",
  gold: "Izkopavaj zlato",
  iron: "Izkopavaj kovino",
  food: "Prideluj hrano",
  fish: "Ribi\u010Di",
  build: "Gradi",
  repair: "Popravlja",
  idle: "\u010Caka"
};
var WORKER_SPEED = 2;
var WORKER_CARRY = 15;
var WORKER_VISION = 13;
var NODE_TYPES = {
  tree: { resource: "wood", amount: 120, rate: 4.5, work: "chop", label: "Drevo" },
  olive: { resource: "food", amount: 70, rate: 3, work: "harvest", label: "Divja oljka" },
  grass: { resource: "food", amount: 80, rate: 3.4, work: "harvest", label: "Divja \u017Eitnica" },
  stone_node: { resource: "stone", amount: 160, rate: 3.6, work: "mine", label: "Kamnolom" },
  gold_node: { resource: "gold", amount: 90, rate: 2, work: "mine", label: "Zlatna \u017Eila" },
  iron_node: { resource: "iron", amount: 90, rate: 1.7, work: "mine", label: "\u017Delezna \u017Eila" },
  fish: { resource: "food", amount: 110, rate: 3.4, work: "fish", label: "Ribje \u010Dreda" },
  field: { resource: "food", amount: 100, rate: 3.2, work: "harvest", label: "Polje" }
};
var UNIT_TYPES = {
  worker: {
    name: "Delavec",
    local: "Delavec",
    hp: 45,
    armor: 0.2,
    attack: 4,
    range: 1.4,
    cooldown: 1.6,
    speed: WORKER_SPEED,
    vision: WORKER_VISION,
    damage: "blunt",
    food: 0.5,
    pop: 0,
    role: "civil",
    carry: WORKER_CARRY
  },
  hoplite: {
    name: "Hoplite",
    local: "Hoplit",
    hp: 130,
    armor: 0.58,
    attack: 24,
    range: 1.8,
    cooldown: 1.55,
    speed: 1.9,
    vision: 12,
    damage: "piercing",
    food: 1,
    pop: 1,
    role: "military",
    bonus: { cavalry: 1.35 }
  },
  pike: {
    name: "Suli\u010Dar",
    local: "Suli\u010Dar",
    hp: 105,
    armor: 0.42,
    attack: 19,
    range: 2.2,
    cooldown: 1.4,
    speed: 2.1,
    vision: 12,
    damage: "piercing",
    food: 1,
    pop: 1,
    role: "military",
    bonus: { cavalry: 1.6 }
  },
  archer: {
    name: "Lokostrelec",
    local: "Lokostrelec",
    hp: 72,
    armor: 0.22,
    attack: 16,
    range: 9.5,
    cooldown: 1.45,
    speed: 2.2,
    vision: 15,
    damage: "piercing",
    food: 1,
    pop: 1,
    role: "military",
    projectile: "arrow",
    bonus: { building: 0.85 }
  },
  scout: {
    name: "Izvidnik",
    local: "Izvidnik",
    hp: 58,
    armor: 0.25,
    attack: 7,
    range: 1.5,
    cooldown: 1.3,
    speed: 2.9,
    vision: 24,
    damage: "slashing",
    food: 0.5,
    pop: 0,
    role: "support"
  },
  cavalry: {
    name: "Konjenik",
    local: "Konjenik",
    hp: 190,
    armor: 0.45,
    attack: 33,
    range: 2,
    cooldown: 1.9,
    speed: 3.4,
    vision: 14,
    damage: "slashing",
    food: 1.5,
    pop: 1,
    role: "military",
    bonus: { archer: 1.5 }
  },
  catapult: {
    name: "Katapult",
    local: "Katapult",
    hp: 210,
    armor: 0.3,
    attack: 58,
    range: 15,
    cooldown: 6.5,
    speed: 1.1,
    vision: 10,
    damage: "siege",
    food: 2,
    pop: 1,
    role: "military",
    projectile: "stone",
    bonus: { building: 2.4 }
  }
};
var SHIP_TYPES = {
  fishing_boat: {
    name: "Ribi\u0161ki \u010Doln",
    local: "Ribi\u0161ki \u010Doln",
    hp: 90,
    armor: 0.2,
    attack: 0,
    range: 0,
    cooldown: 0,
    speed: 1.9,
    vision: 12,
    cargo: 3,
    pop: 0,
    ship: true,
    build: "fishing_hut",
    time: 22
  },
  trader: {
    name: "Trgovska ladja",
    local: "Trgovska ladja",
    hp: 170,
    armor: 0.3,
    attack: 0,
    range: 0,
    cooldown: 0,
    speed: 2,
    vision: 13,
    cargo: 30,
    pop: 0,
    ship: true,
    build: "shipyard",
    time: 30
  },
  transport: {
    name: "Transportna ladja",
    local: "Transportna ladja",
    hp: 340,
    armor: 0.4,
    attack: 0,
    range: 0,
    cooldown: 0,
    speed: 1.8,
    vision: 12,
    cargo: 40,
    pop: 0,
    ship: true,
    build: "shipyard",
    time: 40
  },
  galley: {
    name: "Vesla\u0161ka bojna ladja",
    local: "Vesla\u0161ka galera",
    hp: 280,
    armor: 0.42,
    attack: 30,
    range: 6.5,
    cooldown: 2.3,
    speed: 2.4,
    vision: 14,
    cargo: 12,
    pop: 0,
    ship: true,
    build: "shipyard",
    time: 45
  },
  warship: {
    name: "Te\u017Eka vojna ladja",
    local: "Te\u017Eka trirema",
    hp: 560,
    armor: 0.55,
    attack: 48,
    range: 9.5,
    cooldown: 2.8,
    speed: 1.7,
    vision: 15,
    cargo: 8,
    pop: 0,
    ship: true,
    build: "shipyard",
    time: 60
  }
};
var BUILDINGS = {
  house: {
    name: "Hi\u0161a",
    local: "Hi\u0161a",
    cost: { wood: 35, stone: 10 },
    time: 26,
    hp: 420,
    pop: 6,
    size: 1,
    category: "residential",
    description: "Dodaja 6 mest prebivalstva."
  },
  warehouse: {
    name: "Skladi\u0161\u010De",
    local: "Skladi\u0161\u010De",
    cost: { wood: 45, stone: 20 },
    time: 24,
    hp: 900,
    pop: 0,
    size: 2,
    category: "economic",
    depot: true,
    description: "Shranjuje vire. Delavci dostavljajo sem."
  },
  farm: {
    name: "Farma",
    local: "Farma",
    cost: { wood: 25 },
    time: 20,
    hp: 320,
    pop: 0,
    size: 2,
    category: "economic",
    field: true,
    description: "Polje, ki ga kmetje obdelujejo in \u017Eanjejo."
  },
  quarry: {
    name: "Kamnolom",
    local: "Kamnolom",
    cost: { wood: 30, stone: 10 },
    time: 24,
    hp: 380,
    pop: 0,
    size: 2,
    category: "economic",
    node: "stone_node",
    description: "Odpirate kamnolo\u017Eno \u017Eilo ob stavbi."
  },
  mine: {
    name: "Rudnik",
    local: "Rudnik",
    cost: { wood: 45, stone: 20 },
    time: 28,
    hp: 420,
    pop: 0,
    size: 2,
    category: "economic",
    node: "gold_node",
    description: "Odpirate zlato in kovino v bli\u017Eini."
  },
  fishing_hut: {
    name: "Ribi\u0161ko pristani\u0161\u010De",
    local: "Ribi\u0161ko pristani\u0161\u010De",
    cost: { wood: 35 },
    time: 20,
    hp: 280,
    pop: 0,
    size: 1,
    category: "economic",
    shore: true,
    node: "fish",
    description: "Mora stati ob obali. Ribi\u010Di lovijo \u010Drede."
  },
  barracks: {
    name: "Voja\u0161nica",
    local: "Voja\u0161nica",
    cost: { wood: 60, stone: 30 },
    time: 36,
    hp: 1100,
    pop: 0,
    size: 2,
    category: "military",
    trains: ["hoplite", "pike"],
    description: "Uri hoplite in suli\u010Darje."
  },
  archery_range: {
    name: "Lokostrelstvo",
    local: "Lokostrelstvo",
    cost: { wood: 50, stone: 15 },
    time: 32,
    hp: 850,
    pop: 0,
    size: 2,
    category: "military",
    trains: ["archer", "scout"],
    description: "Uri lokostrelce in izvidnike."
  },
  stable: {
    name: "Hlev",
    local: "Hlev",
    cost: { wood: 60, stone: 20 },
    time: 40,
    hp: 950,
    pop: 0,
    size: 2,
    category: "military",
    trains: ["cavalry"],
    description: "Uri konjenico."
  },
  workshop: {
    name: "Delavnica",
    local: "Delavnica",
    cost: { wood: 50, stone: 30 },
    time: 36,
    hp: 900,
    pop: 0,
    size: 2,
    category: "military",
    trains: ["catapult"],
    description: "Gradi oblegovalne naprave."
  },
  shipyard: {
    name: "Ladjedelnica",
    local: "Ladjedelnica",
    cost: { wood: 85, stone: 30 },
    time: 48,
    hp: 1100,
    pop: 0,
    size: 2,
    category: "naval",
    trains: [],
    ships: ["trader", "transport", "galley", "warship"],
    shore: true,
    description: "Gradba ladij. Mora stati ob vodi."
  },
  market: {
    name: "Tr\u017Enica",
    local: "Tr\u017Enica",
    cost: { wood: 50, stone: 20 },
    time: 32,
    hp: 850,
    pop: 0,
    size: 2,
    category: "civic",
    description: "Pove\u010Da trgovinski prihodek in zmanj\u0161a stro\u0161ke."
  },
  temple: {
    name: "Tempelj",
    local: "Tempelj",
    cost: { stone: 80, gold: 20 },
    time: 44,
    hp: 950,
    pop: 0,
    size: 2,
    category: "civic",
    research: 0.15,
    description: "Pospe\u0161i raziskovanje in dvigne stopnjo mesta."
  },
  tower: {
    name: "Obrambni stolp",
    local: "Obrambni stolp",
    cost: { stone: 55, wood: 15 },
    time: 26,
    hp: 950,
    pop: 0,
    size: 1,
    category: "military",
    attack: 26,
    range: 11,
    cooldown: 1.8,
    damage: "piercing",
    projectile: "arrow",
    description: "Sam strelja na sovra\u017Enike v dosegu."
  },
  wall: {
    name: "Obzidje",
    local: "Obzidje",
    cost: { stone: 40 },
    time: 11,
    hp: 1300,
    pop: 0,
    size: 1,
    category: "military",
    blocks: true,
    description: "Blokira pot. Napadalci morajo poru\u0161iti segment."
  },
  gate: {
    name: "Mestna vrata",
    local: "Mestna vrata",
    cost: { wood: 40, stone: 45 },
    time: 18,
    hp: 1100,
    pop: 0,
    size: 1,
    category: "military",
    blocks: true,
    passable: true,
    description: "Odpirajo in zapirajo pot skozi obzidje."
  },
  bridge: {
    name: "Most",
    local: "Most",
    cost: { wood: 75, stone: 25 },
    time: 26,
    hp: 650,
    pop: 0,
    size: 1,
    category: "infrastructure",
    bridge: true,
    description: "Pove\u017Ee dve navigacijski celici \u010Dez vodo."
  },
  port: {
    name: "Trgovsko pristani\u0161\u010De",
    local: "Trgovsko pristani\u0161\u010De",
    cost: { wood: 65, stone: 25 },
    time: 34,
    hp: 850,
    pop: 0,
    size: 2,
    category: "naval",
    shore: true,
    cargo: 40,
    description: "Pristani\u0161\u010De za vkrcavanje in izkrcavanje."
  },
  road: {
    name: "Cesta",
    local: "Cesta",
    cost: { wood: 4 },
    time: 4,
    hp: 200,
    pop: 0,
    size: 1,
    category: "infrastructure",
    road: true,
    flat: true,
    description: "Pospe\u0161i gibanje po stezi."
  },
  city_center: {
    name: "Mestno sredi\u0161\u010De",
    local: "Mestno sredi\u0161\u010De",
    cost: {},
    time: 0,
    hp: 3200,
    pop: 0,
    size: 3,
    category: "civic",
    capital: true,
    description: "Sredi\u0161\u010De mesta. Njegovo uni\u010Denje pomeni izgubo mesta."
  }
};
var TECHNOLOGIES = {
  forestry: {
    name: "Gozdarstvo",
    local: "Gozdarstvo",
    cost: { gold: 60 },
    time: 40,
    requires: [],
    effect: { woodRate: 0.25 },
    description: "Se\u010Dnja je 25 % u\u010Dinkovitej\u0161a."
  },
  mining: {
    name: "Rudarski strokovnost",
    local: "Rudarski strokovnost",
    cost: { gold: 70 },
    time: 45,
    requires: [],
    effect: { stoneRate: 0.25, metalRate: 0.2 },
    description: "Rudnine se pridobivajo hitreje."
  },
  agriculture: {
    name: "Kmetijstvo",
    local: "Kmetijstvo",
    cost: { gold: 65 },
    time: 42,
    requires: [],
    effect: { foodRate: 0.25 },
    description: "Pridelek je 25 % ve\u010Dji."
  },
  metallurgy: {
    name: "Metallurgija",
    local: "Metallurgija",
    cost: { gold: 110, iron: 20 },
    time: 70,
    requires: ["mining"],
    effect: { damage: 0.15, unitHp: 0.15 },
    description: "Oro\u017Eje in oklepi so trdnej\u0161i."
  },
  masonry: {
    name: "Zidarski mojster",
    local: "Zidarski mojster",
    cost: { gold: 90, stone: 40 },
    time: 60,
    requires: [],
    effect: { buildingHp: 0.25 },
    description: "Stavbe so 25 % trdnej\u0161e."
  },
  siegecraft: {
    name: "Oblegovalna tehnika",
    local: "Oblegovalna tehnika",
    cost: { gold: 120, wood: 40 },
    time: 75,
    requires: ["metallurgy"],
    effect: { siege: 0.3 },
    description: "Oblegovalne naprave so 30 % mo\u010Dnej\u0161e."
  },
  seamanship: {
    name: "Ladistvo",
    local: "Ladistvo",
    cost: { gold: 100, wood: 50 },
    time: 65,
    requires: [],
    effect: { shipHp: 0.25, cargo: 0.3 },
    description: "Trupi ladij so trdnej\u0161i, tovor ve\u010Dji."
  },
  tactics: {
    name: "Voja\u0161ka taktika",
    local: "Voja\u0161ka taktika",
    cost: { gold: 95 },
    time: 55,
    requires: [],
    effect: { formation: 0.2, cooldown: 0.1 },
    description: "Formacije so hitrej\u0161e, napadi kraj\u0161i."
  },
  monument: {
    name: "Spomenik",
    local: "Spomenik",
    cost: { gold: 160, stone: 80 },
    time: 90,
    requires: ["masonry"],
    effect: { tier: 1 },
    description: "Dvigne stopnjo mesta in prinese popustilo."
  }
};
var CITY_TIERS = [
  { name: "Naselje", popCap: 12, buildings: ["house", "warehouse", "farm"] },
  { name: "Vas", popCap: 24, buildings: ["quarry", "mine", "market", "barracks", "fishing_hut"] },
  { name: "Trgovo mesto", popCap: 44, buildings: ["archery_range", "stable", "tower", "workshop", "port"] },
  { name: "Mesto", popCap: 72, buildings: ["shipyard", "temple", "gate", "wall"] },
  { name: "Metropola", popCap: 120, buildings: ["bridge", "road"] }
];
var FORMATIONS = ["LINE", "COLUMN", "BOX", "WEDGE", "SHIELD_WALL", "PHALANX", "LOOSE", "DEFENSIVE", "ESCORT"];
var SETTLEMENTS = [
  { id: "athens", name: "Atene", local: "Atene", lon: 23.72, lat: 37.98, capital: "blue", tier: 3, coast: true },
  { id: "sparta", name: "Sparta", local: "\u0160parta", lon: 22.43, lat: 37.07, capital: "red", tier: 2, coast: true },
  { id: "thessaloniki", name: "Solun", local: "Solun", lon: 22.94, lat: 40.64, tier: 1, coast: true },
  { id: "patras", name: "Patras", local: "Patras", lon: 21.73, lat: 38.25, tier: 1, coast: true },
  { id: "heraklion", name: "Heraklion", local: "Heraklion", lon: 25.13, lat: 35.34, tier: 1, coast: true },
  { id: "rhodes", name: "Rodos", local: "Rodos", lon: 28.22, lat: 36.43, tier: 1, coast: true },
  { id: "corfu", name: "Krf", local: "Krf", lon: 19.92, lat: 39.62, tier: 0, coast: true },
  { id: "ioannina", name: "Janina", local: "Janina", lon: 20.85, lat: 39.67, tier: 0 },
  { id: "larissa", name: "Larisa", local: "Larisa", lon: 22.42, lat: 39.64, tier: 1 },
  { id: "volos", name: "Volos", local: "Volos", lon: 22.94, lat: 39.36, tier: 1, coast: true },
  { id: "kalamata", name: "Kalamata", local: "Kalamata", lon: 22.11, lat: 37.04, tier: 1, coast: true },
  { id: "corinth", name: "Korint", local: "Korint", lon: 22.93, lat: 37.94, tier: 2, coast: true },
  { id: "chania", name: "Hanija", local: "Hanija", lon: 24.02, lat: 35.51, tier: 1, coast: true },
  { id: "mytilene", name: "Mitilene", local: "Mitilene", lon: 26.56, lat: 39.11, tier: 1, coast: true },
  { id: "kos", name: "Kos", local: "Kos", lon: 27.29, lat: 36.89, tier: 0, coast: true },
  { id: "zakynthos", name: "Zakintos", local: "Zakintos", lon: 20.9, lat: 37.79, tier: 0, coast: true },
  { id: "thebes", name: "Tebe", local: "Tebe", lon: 23.32, lat: 38.36, tier: 1 },
  { id: "delphi", name: "Delfi", local: "Delfi", lon: 22.51, lat: 38.48, tier: 0 },
  { id: "olympia", name: "Olimpija", local: "Olimpija", lon: 21.63, lat: 37.64, tier: 0 },
  { id: "lamia", name: "Lamija", local: "Lamija", lon: 22.43, lat: 38.9, tier: 0 }
];
var WORLD = {
  width: 200,
  height: 150,
  cell: 10,
  // metres per cell
  seaLevel: 0,
  maxHeight: 140
};
var MATCH_RULES = {
  tickMs: 200,
  // simulation tick
  networkHz: 5,
  // snapshot broadcast rate
  idleLimitMs: 6e4,
  // 60 second inactivity rule
  rateWindowMs: 1e4,
  // rate limiting window
  rateLimit: 8,
  // accepted commands per window per side
  reasonMin: 8,
  reasonMax: 300,
  startCountdownMs: 3e3,
  captureSeconds: 12
  // seconds of uncontested occupation needed to capture a city center
};

// shared/landmass.js
var LANDMASS = [[[27.8602, 36.5539], [27.8383, 36.538], [27.7881, 36.5837], [27.7857, 36.6075], [27.8368, 36.6349], [27.8625, 36.6412], [27.8698, 36.6225], [27.869, 36.5827], [27.8602, 36.5539]], [[20.6123, 38.3834], [20.6247, 38.2679], [20.6952, 38.2462], [20.7889, 38.1421], [20.7613, 38.0706], [20.6062, 38.1197], [20.5235, 38.1066], [20.391, 38.1884], [20.3522, 38.2217], [20.4087, 38.3368], [20.5196, 38.3323], [20.5483, 38.3945], [20.5632, 38.475], [20.6123, 38.3834]], [[20.8885, 37.8054], [20.9939, 37.708], [20.9091, 37.7321], [20.8186, 37.6647], [20.7038, 37.7435], [20.6351, 37.8231], [20.6195, 37.855], [20.6915, 37.9295], [20.7587, 37.853], [20.8398, 37.8407], [20.8885, 37.8054]], [[20.6867, 38.6087], [20.5547, 38.5826], [20.5579, 38.6619], [20.5925, 38.7602], [20.6347, 38.8176], [20.6941, 38.8442], [20.7196, 38.7992], [20.7148, 38.6383], [20.6867, 38.6087]], [[20.7587, 38.3294], [20.7093, 38.3186], [20.6464, 38.4143], [20.7587, 38.3294]], [[20.0779, 39.4327], [20.0996, 39.3766], [19.975, 39.4114], [19.884, 39.4615], [19.8089, 39.5853], [19.6489, 39.7262], [19.6465, 39.7671], [19.7073, 39.7981], [19.8386, 39.8201], [19.9368, 39.7467], [19.8622, 39.6926], [19.8467, 39.6681], [19.9031, 39.6], [19.9273, 39.5059], [19.9553, 39.4704], [20.0277, 39.4421], [20.0779, 39.4327]], [[23.4154, 38.9586], [23.472, 38.8501], [23.525, 38.8135], [23.6362, 38.7702], [23.6885, 38.7647], [23.8782, 38.6866], [24.099, 38.671], [24.1275, 38.6485], [24.1547, 38.5883], [24.1997, 38.541], [24.1875, 38.4634], [24.2201, 38.3386], [24.2758, 38.22], [24.3597, 38.1625], [24.464, 38.1451], [24.5633, 38.1475], [24.5884, 38.124], [24.5785, 38.0202], [24.3595, 38.0186], [24.3178, 38.0604], [24.212, 38.1175], [24.1926, 38.1517], [24.1891, 38.2043], [24.1441, 38.2431], [24.1028, 38.3168], [24.0401, 38.39], [23.8862, 38.4007], [23.7588, 38.4012], [23.6508, 38.4431], [23.6174, 38.5525], [23.5533, 38.582], [23.5053, 38.6129], [23.4652, 38.6559], [23.3641, 38.735], [23.2521, 38.8012], [23.1439, 38.8448], [23.0291, 38.8734], [22.9357, 38.8396], [22.8703, 38.8705], [22.9863, 38.9159], [23.1458, 39.0027], [23.2582, 39.0313], [23.3127, 39.0349], [23.4154, 38.9586]], [[23.7798, 39.1144], [23.7352, 39.0806], [23.6661, 39.0954], [23.5939, 39.2086], [23.7798, 39.1144]], [[23.888, 39.1583], [23.8412, 39.1466], [23.8881, 39.2264], [23.9709, 39.2677], [23.9397, 39.2005], [23.888, 39.1583]], [[24.6747, 38.8092], [24.569, 38.7848], [24.5664, 38.8324], [24.461, 38.8886], [24.4734, 38.9617], [24.4856, 38.9803], [24.5641, 38.9422], [24.5813, 38.8789], [24.6747, 38.8092]], [[24.7742, 40.6152], [24.6459, 40.5794], [24.5155, 40.647], [24.5167, 40.6872], [24.5855, 40.7687], [24.6233, 40.7929], [24.7191, 40.7863], [24.7736, 40.7303], [24.7687, 40.6589], [24.7742, 40.6152]], [[23.551, 37.9259], [23.5114, 37.9012], [23.4668, 37.9024], [23.4353, 37.9115], [23.4193, 37.9312], [23.4391, 37.9407], [23.4622, 37.9804], [23.4837, 37.9911], [23.5155, 37.986], [23.5349, 37.9702], [23.551, 37.9259]], [[23.0538, 36.1898], [23.0422, 36.1464], [22.9395, 36.1762], [22.9108, 36.221], [22.9057, 36.3203], [22.9979, 36.3281], [23.0971, 36.2466], [23.0538, 36.1898]], [[27.1761, 35.4653], [27.1379, 35.4091], [27.0991, 35.4564], [27.1158, 35.5111], [27.0707, 35.5978], [27.1561, 35.7263], [27.158, 35.7887], [27.2231, 35.8205], [27.207, 35.7145], [27.1572, 35.6295], [27.2089, 35.5589], [27.2336, 35.4786], [27.1761, 35.4653]], [[27.0197, 36.959], [26.9199, 36.9452], [26.9377, 37.0246], [26.8887, 37.0873], [26.9666, 37.0521], [27.0197, 36.959]], [[26.9496, 36.7271], [26.9556, 36.7742], [27.0611, 36.8404], [27.2149, 36.8986], [27.2656, 36.9051], [27.3521, 36.8689], [27.1932, 36.8091], [27.151, 36.7776], [27.0336, 36.7708], [26.9496, 36.7271]], [[25.5459, 36.9676], [25.4567, 36.9297], [25.3959, 36.9844], [25.3619, 37.0704], [25.5253, 37.1964], [25.5879, 37.1525], [25.5843, 37.0393], [25.5459, 36.9676]], [[25.2789, 37.0684], [25.1994, 36.9913], [25.1333, 36.9997], [25.1055, 37.035], [25.1465, 37.1074], [25.2351, 37.1485], [25.2789, 37.0684]], [[25.4824, 36.3926], [25.4359, 36.3401], [25.4674, 36.4351], [25.4824, 36.3926]], [[25.3817, 36.674], [25.3644, 36.6583], [25.2887, 36.7215], [25.2959, 36.7892], [25.4069, 36.7173], [25.3817, 36.674]], [[26.8244, 37.8114], [26.9474, 37.7785], [27.0396, 37.77], [27.0551, 37.7093], [26.9781, 37.7005], [26.8449, 37.6447], [26.7883, 37.657], [26.7205, 37.7055], [26.6129, 37.7105], [26.5811, 37.7237], [26.6387, 37.7809], [26.7434, 37.8098], [26.8244, 37.8114]], [[26.0293, 37.5294], [25.9968, 37.5656], [26.0863, 37.6349], [26.2115, 37.6383], [26.3256, 37.673], [26.3514, 37.6743], [26.2969, 37.6196], [26.2049, 37.5685], [26.0293, 37.5294]], [[25.8594, 36.7904], [25.7711, 36.7822], [25.8524, 36.8476], [25.942, 36.8866], [26.0007, 36.9374], [26.0645, 36.9027], [25.9847, 36.8797], [25.8594, 36.7904]], [[26.4606, 36.5854], [26.3816, 36.5615], [26.3314, 36.5114], [26.27, 36.5469], [26.2698, 36.5954], [26.337, 36.5806], [26.4213, 36.6242], [26.4606, 36.5854]], [[24.356, 37.5769], [24.289, 37.5283], [24.2774, 37.6011], [24.3204, 37.6777], [24.4008, 37.649], [24.356, 37.5769]], [[24.4357, 37.3444], [24.3789, 37.3141], [24.3978, 37.3834], [24.4814, 37.408], [24.4357, 37.3444]], [[24.5357, 36.7638], [24.5307, 36.684], [24.326, 36.6556], [24.3449, 36.723], [24.5357, 36.7638]], [[24.9429, 37.4935], [24.9379, 37.3897], [24.8953, 37.4463], [24.9065, 37.5089], [24.9429, 37.4935]], [[24.9917, 37.7596], [24.9622, 37.6924], [24.8841, 37.7705], [24.7985, 37.824], [24.7665, 37.8707], [24.7144, 37.8989], [24.7002, 37.9617], [24.7904, 37.9901], [24.8551, 37.9137], [24.9563, 37.9048], [24.9484, 37.8577], [24.9805, 37.7969], [24.9917, 37.7596]], [[25.2559, 37.5996], [25.2188, 37.5351], [25.1563, 37.5451], [25.052, 37.6145], [25.0918, 37.648], [25.2254, 37.6307], [25.2559, 37.5996]], [[24.7209, 36.9214], [24.7161, 37.0238], [24.7632, 36.9492], [24.7209, 36.9214]], [[26.094, 38.2181], [25.9985, 38.1615], [25.8919, 38.2433], [25.8743, 38.2696], [25.9526, 38.3026], [25.9914, 38.3535], [25.96, 38.416], [25.8513, 38.5084], [25.8461, 38.574], [26.0125, 38.6017], [26.1104, 38.5446], [26.1604, 38.5407], [26.1496, 38.4685], [26.157, 38.3029], [26.094, 38.2181]], [[26.4102, 39.3294], [26.3928, 39.2701], [26.5311, 39.1718], [26.5782, 39.1095], [26.5031, 39.0314], [26.5472, 38.9941], [26.4688, 38.9728], [26.3901, 38.9739], [26.1608, 39.0259], [26.1079, 39.0811], [26.2451, 39.1641], [26.2731, 39.1976], [26.176, 39.1943], [26.0724, 39.0956], [25.9063, 39.139], [25.8441, 39.2], [25.9096, 39.2875], [26.0265, 39.2846], [26.0884, 39.3043], [26.1648, 39.332], [26.1654, 39.3735], [26.3478, 39.383], [26.4102, 39.3294]], [[25.6857, 40.4266], [25.5727, 40.4004], [25.448, 40.4828], [25.5686, 40.5159], [25.6243, 40.492], [25.6857, 40.4266]], [[25.4377, 39.9833], [25.3999, 39.9496], [25.3721, 39.8913], [25.357, 39.8081], [25.1265, 39.8258], [25.0622, 39.8524], [25.0652, 39.9099], [25.0523, 39.9764], [25.058, 39.9997], [25.2342, 40.0054], [25.2857, 39.9563], [25.348, 39.9848], [25.3736, 40.0155], [25.4491, 40.0348], [25.4377, 39.9833]], [[25.4027, 37.4191], [25.3071, 37.413], [25.3127, 37.4893], [25.3481, 37.5092], [25.463, 37.4711], [25.4027, 37.4191]], [[24.5235, 37.1251], [24.4248, 37.132], [24.4412, 37.1869], [24.5235, 37.1251]], [[27.8428, 35.9293], [27.7155, 35.9573], [27.7573, 36.0692], [27.7187, 36.1411], [27.7163, 36.1716], [27.7744, 36.2138], [27.8152, 36.277], [27.9145, 36.3453], [28.1715, 36.4262], [28.2318, 36.4336], [28.2301, 36.3703], [28.144, 36.2099], [28.0677, 36.1297], [28.0878, 36.0653], [27.9655, 36.0475], [27.8428, 35.9293]], [[23.8522, 35.5354], [23.9206, 35.5282], [24.0133, 35.5294], [24.0344, 35.5354], [24.0934, 35.5938], [24.166, 35.5952], [24.1978, 35.5375], [24.1785, 35.4595], [24.2554, 35.4686], [24.354, 35.3595], [24.4449, 35.366], [24.5346, 35.3808], [24.627, 35.4099], [24.7213, 35.4248], [25.0031, 35.4099], [25.1043, 35.3469], [25.2968, 35.3394], [25.4757, 35.3062], [25.5696, 35.3281], [25.7302, 35.3486], [25.7559, 35.3264], [25.7352, 35.184], [25.8371, 35.1326], [25.8934, 35.1792], [26.028, 35.2153], [26.1679, 35.2151], [26.2855, 35.3098], [26.2986, 35.2686], [26.2809, 35.1592], [26.2556, 35.0952], [26.2443, 35.0447], [26.1656, 35.0186], [26.0467, 35.0142], [25.8297, 35.0252], [25.6109, 35.0073], [25.2058, 34.9593], [24.7998, 34.9345], [24.7452, 34.9506], [24.7439, 35.0144], [24.7089, 35.0891], [24.5834, 35.1153], [24.4637, 35.1604], [23.9943, 35.2219], [23.8836, 35.2461], [23.7039, 35.2335], [23.6381, 35.2352], [23.5616, 35.2952], [23.5476, 35.4156], [23.5698, 35.5348], [23.6727, 35.5139], [23.7154, 35.5501], [23.715, 35.6047], [23.7708, 35.6342], [23.7934, 35.5562], [23.8522, 35.5354]], [[26.3209, 41.7166], [26.4105, 41.6963], [26.5813, 41.6013], [26.6098, 41.5122], [26.6249, 41.4018], [26.6023, 41.3541], [26.5364, 41.3431], [26.3307, 41.2388], [26.3257, 41.1433], [26.3311, 40.9545], [26.2412, 40.8832], [26.1789, 40.8265], [26.1092, 40.7497], [26.0107, 40.7691], [25.8557, 40.8441], [25.4968, 40.8878], [25.3253, 40.9431], [25.2501, 40.9328], [25.1045, 40.9947], [25.0047, 40.9675], [24.793, 40.8575], [24.6787, 40.8695], [24.5565, 40.9356], [24.4771, 40.9478], [24.3838, 40.9127], [24.2344, 40.7861], [24.0823, 40.7241], [23.9461, 40.7483], [23.7628, 40.7478], [23.7433, 40.677], [23.7787, 40.628], [23.8789, 40.5444], [23.8319, 40.4815], [23.8668, 40.4186], [23.932, 40.4058], [24.0306, 40.4093], [24.2128, 40.3278], [24.2925, 40.2418], [24.3434, 40.1477], [24.2324, 40.2152], [24.1588, 40.28], [24.0561, 40.3036], [23.9132, 40.3588], [23.8234, 40.368], [23.7279, 40.3297], [23.7205, 40.2863], [23.8234, 40.2051], [23.9176, 40.1552], [23.9675, 40.1146], [24.0008, 40.0246], [23.9471, 39.9656], [23.8354, 40.0223], [23.6646, 40.2238], [23.4263, 40.264], [23.3864, 40.222], [23.4332, 40.1154], [23.4671, 40.0739], [23.6741, 39.9589], [23.6273, 39.9241], [23.3956, 39.9898], [23.3282, 40.0899], [23.312, 40.2165], [23.0981, 40.3043], [22.8965, 40.3999], [22.8514, 40.4906], [22.8929, 40.5243], [22.9223, 40.5909], [22.8114, 40.5786], [22.7419, 40.5365], [22.6295, 40.4956], [22.6249, 40.4286], [22.6427, 40.3666], [22.6055, 40.2764], [22.5693, 40.1193], [22.5922, 40.0369], [22.8357, 39.8006], [22.919, 39.6289], [22.9788, 39.5638], [23.1034, 39.492], [23.2334, 39.3584], [23.2885, 39.2888], [23.3277, 39.1749], [23.2184, 39.1044], [23.1547, 39.1015], [23.1194, 39.1328], [23.1687, 39.2104], [23.1617, 39.2578], [22.9929, 39.3311], [22.9214, 39.3063], [22.839, 39.2586], [22.886, 39.17], [22.939, 39.1115], [22.9655, 39.0309], [23.0667, 39.0379], [22.9305, 38.9477], [22.8026, 38.9016], [22.6769, 38.8989], [22.5968, 38.8906], [22.6343, 38.8507], [22.6875, 38.8492], [22.774, 38.8004], [23.0203, 38.7419], [23.1377, 38.668], [23.2529, 38.6612], [23.3689, 38.5255], [23.5696, 38.4894], [23.684, 38.3524], [23.836, 38.3255], [23.967, 38.275], [24.0054, 38.2268], [24.0245, 38.1398], [24.033, 37.9553], [24.0613, 37.8179], [24.0623, 37.7745], [24.0554, 37.7096], [23.9716, 37.6768], [23.8773, 37.7778], [23.7328, 37.8841], [23.5805, 38.0105], [23.5018, 38.0349], [23.4202, 37.9921], [23.1937, 37.959], [23.0874, 37.9128], [23.0861, 37.8531], [23.1472, 37.7953], [23.1472, 37.7163], [23.1976, 37.6202], [23.2627, 37.5954], [23.3476, 37.5976], [23.4088, 37.5416], [23.4581, 37.4969], [23.4893, 37.4402], [23.2525, 37.3773], [23.1615, 37.3338], [23.1, 37.3638], [23.0965, 37.4406], [23.0151, 37.4818], [22.9405, 37.5171], [22.8511, 37.5322], [22.775, 37.5851], [22.7254, 37.5421], [22.765, 37.3933], [22.8511, 37.2908], [22.995, 37.0159], [23.0604, 36.8535], [23.0735, 36.775], [23.041, 36.6445], [23.1117, 36.5476], [23.1602, 36.4481], [23.1068, 36.4519], [23.0605, 36.487], [22.9829, 36.5284], [22.8323, 36.6871], [22.7799, 36.7862], [22.7172, 36.7939], [22.6084, 36.7797], [22.4891, 36.5682], [22.4895, 36.4469], [22.4277, 36.4758], [22.3748, 36.5136], [22.3813, 36.6462], [22.376, 36.7019], [22.2312, 36.8826], [22.1647, 36.9028], [22.1338, 36.9639], [22.0805, 37.029], [22.0117, 37.0165], [21.9556, 36.9901], [21.94, 36.8918], [21.9343, 36.8037], [21.8924, 36.7373], [21.7381, 36.8632], [21.5829, 37.081], [21.5788, 37.2004], [21.6925, 37.3093], [21.6789, 37.3872], [21.5713, 37.541], [21.4162, 37.6399], [21.3293, 37.6693], [21.2885, 37.7745], [21.2053, 37.8289], [21.138, 37.8541], [21.145, 37.9193], [21.3081, 38.0274], [21.4037, 38.1967], [21.4512, 38.2047], [21.5487, 38.1646], [21.6584, 38.1751], [21.7484, 38.2742], [21.8247, 38.3281], [21.9533, 38.3212], [22.2437, 38.1887], [22.5559, 38.1132], [22.7115, 38.0469], [22.7996, 37.9812], [22.8464, 37.9676], [22.9203, 37.9583], [22.917, 38.0075], [22.8932, 38.0509], [22.9548, 38.0746], [23.1221, 38.0733], [23.1835, 38.1337], [23.1489, 38.1761], [23.0936, 38.1964], [22.9325, 38.202], [22.8344, 38.2347], [22.7539, 38.2895], [22.5834, 38.3449], [22.4217, 38.4385], [22.3853, 38.3855], [22.3199, 38.3568], [22.2269, 38.3528], [21.9653, 38.4125], [21.8047, 38.3669], [21.7171, 38.355], [21.6501, 38.354], [21.5677, 38.3336], [21.4726, 38.3214], [21.3901, 38.4078], [21.3555, 38.4748], [21.3298, 38.4244], [21.3033, 38.3739], [21.1826, 38.3456], [21.1132, 38.3847], [21.0598, 38.5033], [20.9922, 38.654], [20.8732, 38.7757], [20.7769, 38.8075], [20.7686, 38.8744], [20.7773, 38.9279], [20.8932, 38.9411], [21.0742, 38.8852], [21.1523, 38.9221], [21.1445, 38.9792], [21.1184, 39.03], [21.0341, 39.0263], [20.9228, 39.0368], [20.7797, 39.0085], [20.7134, 39.0352], [20.6913, 39.0675], [20.5717, 39.1477], [20.4683, 39.2553], [20.3008, 39.3271], [20.1914, 39.5458], [20.0994, 39.6413], [20.0013, 39.7094], [20.0598, 39.6991], [20.1311, 39.6616], [20.2068, 39.6535], [20.3816, 39.8418], [20.3442, 39.8906], [20.3113, 39.9508], [20.4561, 40.0656], [20.5271, 40.0685], [20.6062, 40.0827], [20.6649, 40.1518], [20.697, 40.2464], [20.7179, 40.2927], [20.7517, 40.3349], [20.77, 40.3919], [20.8061, 40.4455], [20.8816, 40.4679], [20.9502, 40.4944], [21.002, 40.5634], [21.0309, 40.6225], [21.0311, 40.6586], [20.9879, 40.7178], [20.9558, 40.7753], [20.9643, 40.8499], [21.1, 40.8562], [21.1476, 40.8631], [21.3237, 40.8671], [21.4041, 40.9072], [21.4597, 40.9036], [21.5758, 40.8689], [21.6275, 40.8963], [21.7795, 40.9504], [21.9295, 41.1074], [21.9934, 41.131], [22.1389, 41.1405], [22.2377, 41.1552], [22.4008, 41.1234], [22.4936, 41.1185], [22.6036, 41.1402], [22.7248, 41.1785], [22.7551, 41.3127], [22.8593, 41.3374], [22.916, 41.3363], [23.0256, 41.3256], [23.156, 41.3221], [23.2398, 41.385], [23.3721, 41.3896], [23.4334, 41.3987], [23.5358, 41.386], [23.6352, 41.3868], [23.7623, 41.413], [23.8809, 41.456], [23.9735, 41.4523], [24.0561, 41.5272], [24.2304, 41.5308], [24.2895, 41.525], [24.3867, 41.5235], [24.4879, 41.5552], [24.5183, 41.5525], [24.5693, 41.4674], [24.6511, 41.42], [24.7737, 41.3561], [24.8469, 41.3942], [24.9936, 41.365], [25.1334, 41.3158], [25.2512, 41.2436], [25.3819, 41.2644], [25.5271, 41.2998], [25.6215, 41.3101], [25.7239, 41.315], [25.785, 41.3304], [25.9233, 41.3119], [26.0664, 41.3507], [26.1354, 41.3857], [26.1552, 41.4349], [26.1436, 41.5215], [26.1112, 41.6082], [26.1074, 41.7257], [26.2006, 41.7438], [26.3209, 41.7166]]];

// shared/rng.js
function hashString(text) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}
function makeRng(seed) {
  let a = typeof seed === "string" ? hashString(seed) : seed >>> 0;
  const next = () => {
    a |= 0;
    a = a + 1831565813 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
  next.int = (min, max) => min + Math.floor(next() * (max - min + 1));
  next.range = (min, max) => min + next() * (max - min);
  next.pick = (list) => list[Math.floor(next() * list.length)];
  next.chance = (p) => next() < p;
  next.shuffle = (list) => {
    for (let i = list.length - 1; i > 0; i--) {
      const j = Math.floor(next() * (i + 1));
      [list[i], list[j]] = [list[j], list[i]];
    }
    return list;
  };
  return next;
}
function makeNoise2D(seed) {
  const perm = new Uint8Array(512);
  const rng = makeRng(seed);
  const base = new Uint8Array(256);
  for (let i = 0; i < 256; i++) base[i] = i;
  rng.shuffle(base);
  for (let i = 0; i < 512; i++) perm[i] = base[i & 255];
  const grad = (hash, x, y) => {
    const h = hash & 3;
    const u = h < 2 ? x : y;
    const v = h < 2 ? y : x;
    return (h & 1 ? -u : u) + (h & 2 ? -v : v);
  };
  const fade = (t) => t * t * t * (t * (t * 6 - 15) + 10);
  const noise = (x, y) => {
    const X = Math.floor(x) & 255;
    const Y = Math.floor(y) & 255;
    const xf = x - Math.floor(x);
    const yf = y - Math.floor(y);
    const u = fade(xf);
    const v = fade(yf);
    const aa = perm[perm[X] + Y];
    const ab = perm[perm[X] + Y + 1];
    const ba = perm[perm[X + 1] + Y];
    const bb = perm[perm[X + 1] + Y + 1];
    const x1 = lerp(grad(aa, xf, yf), grad(ba, xf - 1, yf), u);
    const x2 = lerp(grad(ab, xf, yf - 1), grad(bb, xf - 1, yf - 1), u);
    return lerp(x1, x2, v);
  };
  noise.fbm = (x, y, octaves = 4, lacunarity = 2.03, gain = 0.5) => {
    let amplitude = 1;
    let frequency = 1;
    let sum = 0;
    let norm = 0;
    for (let i = 0; i < octaves; i++) {
      sum += amplitude * noise(x * frequency, y * frequency);
      norm += amplitude;
      amplitude *= gain;
      frequency *= lacunarity;
    }
    return sum / norm;
  };
  noise.ridge = (x, y, octaves = 4) => {
    let amplitude = 1;
    let frequency = 1;
    let sum = 0;
    let norm = 0;
    for (let i = 0; i < octaves; i++) {
      const n = 1 - Math.abs(noise(x * frequency, y * frequency));
      sum += amplitude * n * n;
      norm += amplitude;
      amplitude *= 0.5;
      frequency *= 2.07;
    }
    return sum / norm;
  };
  return noise;
}
var lerp = (a, b, t) => a + (b - a) * t;
var clamp = (v, min, max) => v < min ? min : v > max ? max : v;
var smoothstep = (edge0, edge1, x) => {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
};

// shared/world.js
var LON0 = 18.85;
var LON1 = 29.7;
var LAT0 = 34.55;
var LAT1 = 41.85;
var BIOME = {
  SEA: 0,
  SHALLOW: 1,
  BEACH: 2,
  GRASS: 3,
  MEADOW: 4,
  FOREST: 5,
  HILLS: 6,
  ROCK: 7,
  HIGH: 8,
  MARSH: 9
};
function pointInRing(x, y, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const xi = ring[i][0];
    const yi = ring[i][1];
    const xj = ring[j][0];
    const yj = ring[j][1];
    if (yi > y !== yj > y && x < (xj - xi) * (y - yi) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
function pointInLandmass(lon, lat) {
  for (let p = 0; p < LANDMASS.length; p++) {
    const ring = LANDMASS[p];
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    for (const [x, y] of ring) {
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
    if (lon < minX || lon > maxX || lat < minY || lat > maxY) continue;
    if (pointInRing(lon, lat, ring)) return true;
  }
  return false;
}
function cellToLonLat(x, y) {
  return {
    lon: LON0 + (x + 0.5) / WORLD.width * (LON1 - LON0),
    lat: LAT1 - (y + 0.5) / WORLD.height * (LAT1 - LAT0)
  };
}
function lonLatToCell(lon, lat) {
  return {
    x: Math.round((lon - LON0) / (LON1 - LON0) * WORLD.width - 0.5),
    y: Math.round((LAT1 - lat) / (LAT1 - LAT0) * WORLD.height - 0.5)
  };
}
function distanceFrom(land, w, h, fromLand) {
  const n = w * h;
  const dist = new Float32Array(n).fill(Infinity);
  for (let i = 0; i < n; i++) if (land[i] === 1 === fromLand) dist[i] = 0;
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
function generateWorld(seed) {
  const w = WORLD.width;
  const h = WORLD.height;
  const rng = makeRng(seed);
  const noise = makeNoise2D(seed);
  const heights = new Int16Array(w * h);
  const biome = new Uint8Array(w * h);
  const land = new Uint8Array(w * h);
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
  const distToWater = distanceFrom(land, w, h, false);
  const distToLand = distanceFrom(land, w, h, true);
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
          const ni2 = ny * w + nx;
          if (!land[ni2]) {
            next = null;
          }
          if (!next || heights[ni2] < lowest) {
            lowest = heights[ni2];
            next = [nx, ny];
          }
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
      const hx = Math.max(0, heights[i + (x < w - 1 ? 1 : 0)]) - Math.max(0, heights[i - (x > 0 ? 1 : 0)]);
      const hy = Math.max(0, heights[i + (y < h - 1 ? w : 0)]) - Math.max(0, heights[i - (y > 0 ? w : 0)]);
      const slope = Math.hypot(hx, hy) / (2 * WORLD.cell);
      const wet = moisture.fbm(x * 0.08, y * 0.08, 3) * 0.5 + 0.5;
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
  const nodes = [];
  const nodeRng = makeRng(seed + 31337);
  const treeChance = 0.5;
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      const b = biome[i];
      const r = nodeRng();
      let type = null;
      if (b === BIOME.FOREST && r < treeChance) type = "tree";
      else if (b === BIOME.MEADOW && r < 0.16) type = "grass";
      else if ((b === BIOME.GRASS || b === BIOME.BEACH) && r < 0.05) type = "olive";
      else if (b === BIOME.HILLS && r < 0.1) type = "stone_node";
      else if ((b === BIOME.ROCK || b === BIOME.HIGH) && r < 0.13) type = nodeRng() < 0.4 ? "gold_node" : "iron_node";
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
        resource: def.resource
      });
    }
  }
  for (let y = 2; y < h - 2; y++) {
    for (let x = 2; x < w - 2; x++) {
      const i = y * w + x;
      if (biome[i] !== BIOME.SHALLOW) continue;
      if (nodeRng() > 0.035) continue;
      let nearLand = false;
      for (let dy = -2; dy <= 2 && !nearLand; dy++) {
        for (let dx = -2; dx <= 2; dx++) {
          if (land[(y + dy) * w + x + dx]) {
            nearLand = true;
            break;
          }
        }
      }
      if (!nearLand) continue;
      const def = NODE_TYPES.fish;
      nodes.push({
        id: `nd${nodes.length}`,
        type: "fish",
        x: x + 0.5,
        y: y + 0.5,
        cellX: x,
        cellY: y,
        amount: def.amount,
        maxAmount: def.amount,
        rate: def.rate,
        resource: "food"
      });
    }
  }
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
        if (score < bestScore) {
          bestScore = score;
          best = { x, y };
        }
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
      captureProgress: 0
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
    depth: (x, y) => x < 0 || y < 0 || x >= w || y >= h ? -60 : heights[y * w + x],
    isLand: (x, y) => x >= 0 && y >= 0 && x < w && y < h && land[y * w + x] === 1,
    isWater: (x, y) => x >= 0 && y >= 0 && x < w && y < h && land[y * w + x] === 0
  };
}
function heightAt(world, x, y) {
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
function slopeAt(world, x, y) {
  const e = 1;
  const hx = heightAt(world, x + e, y) - heightAt(world, x - e, y);
  const hy = heightAt(world, x, y + e) - heightAt(world, x, y - e);
  return Math.hypot(hx, hy) / (2 * e * WORLD.cell);
}

// shared/nav.js
var SQRT2 = Math.SQRT2;
var MinHeap = class {
  constructor() {
    this.items = [];
    this.keys = [];
  }
  get size() {
    return this.items.length;
  }
  push(item, key2) {
    this.items.push(item);
    this.keys.push(key2);
    let i = this.items.length - 1;
    while (i > 0) {
      const parent = i - 1 >> 1;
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
      for (; ; ) {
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
};
var NAV_MODE = { LAND: "land", WATER: "water" };
var NavGrid = class {
  constructor(world) {
    this.world = world;
    this.w = world.width;
    this.h = world.height;
    const n = this.w * this.h;
    this.landCost = new Float32Array(n);
    this.waterCost = new Float32Array(n);
    this.blocked = new Uint8Array(n);
    this.doorway = new Uint8Array(n);
    this.road = new Uint8Array(n);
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
  index(x, y) {
    return y * this.w + x;
  }
  inside(x, y) {
    return x >= 0 && y >= 0 && x < this.w && y < this.h;
  }
  costAt(x, y, mode) {
    if (!this.inside(x, y)) return Infinity;
    const i = this.index(x, y);
    if (this.blocked[i]) return Infinity;
    if (this.doorway[i]) return Infinity;
    const base = mode === NAV_MODE.WATER ? this.waterCost[i] : this.landCost[i];
    if (!isFinite(base)) return Infinity;
    if (mode === NAV_MODE.LAND && this.road[i]) return base * 0.55;
    return base;
  }
  /** Returns true when the cell accepts a unit of the given mode right now. */
  passable(x, y, mode) {
    return isFinite(this.costAt(x, y, mode));
  }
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
      const y = i / this.w | 0;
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
  findPath(start, goals, mode, maxExpansions = 2e4) {
    const goalSet = /* @__PURE__ */ new Set();
    for (const g of goals) {
      if (!this.inside(g.x, g.y)) continue;
      if (this.passable(g.x, g.y, mode)) {
        goalSet.add(this.index(g.x, g.y));
        continue;
      }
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
      const y = i / this.w | 0;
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
    while (cur !== -1 && guard++ < 1e5) {
      path.push({ x: cur % this.w, y: cur / this.w | 0 });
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
};

// shared/sim.js
var DT_MAX = 0.5;
var MAX_CATCHUP_STEPS = 1400;
var MAX_CATCHUP_MS = 2e3;
var CATCHUP_TOLERANCE = 1.2;
var REPAIR_RATE = 6;
var DEMOLISH_REFUND = 0.5;
var nowMs = () => Date.now();
var SpatialHash = class {
  constructor(cellSize = 6) {
    this.cellSize = cellSize;
    this.map = /* @__PURE__ */ new Map();
  }
  clear() {
    this.map.clear();
  }
  key(x, y) {
    return `${Math.floor(x / this.cellSize)},${Math.floor(y / this.cellSize)}`;
  }
  insert(e) {
    const k = this.key(e.x, e.y);
    let bucket = this.map.get(k);
    if (!bucket) {
      bucket = [];
      this.map.set(k, bucket);
    }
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
};
var CommandError = class extends Error {
  constructor(code, message) {
    super(message);
    this.code = code;
  }
};
var Match = class {
  constructor(options = {}) {
    this.id = options.id || `m_${Math.random().toString(36).slice(2, 10)}`;
    this.seed = options.seed || this.id;
    this.status = "waiting";
    this.winner = null;
    this.winReason = null;
    this.createdAt = options.createdAt || nowMs();
    this.startedAt = 0;
    this.tickCount = 0;
    this.simTime = 0;
    this.events = [];
    this.eventSeq = 0;
    this.changeSeq = 0;
    this.changes = /* @__PURE__ */ new Map();
    this.removed = /* @__PURE__ */ new Set();
    this.commands = [];
    this.players = {
      blue: this.newPlayer("blue"),
      red: this.newPlayer("red")
    };
    this.entities = /* @__PURE__ */ new Map();
    this.settlements = /* @__PURE__ */ new Map();
    this.groups = /* @__PURE__ */ new Map();
    this.rng = makeRng(this.seed);
    this.world = generateWorld(this.seed);
    this.nav = new NavGrid(this.world);
    this.hash = new SpatialHash(6);
    this.pendingBuilds = /* @__PURE__ */ new Set();
    this.stats = {
      blue: this.newStats(),
      red: this.newStats()
    };
    this.initSettlements();
    this.initEntities();
    this.rebuildHash();
  }
  newPlayer(side) {
    return {
      side,
      name: side === "blue" ? "Modri agent" : "Rde\u010Di agent",
      connected: false,
      kicked: false,
      lastActionAt: 0,
      actionTimes: [],
      accepted: 0,
      rejected: 0,
      research: { current: null, done: [] },
      ready: false
    };
  }
  newStats() {
    return {
      gathered: { wood: 0, stone: 0, food: 0, gold: 0, iron: 0 },
      trained: 0,
      losses: 0,
      kills: 0,
      shipsSunk: 0,
      buildingsBuilt: 0,
      buildingsLost: 0,
      settlementsTaken: 0,
      shipsBuilt: 0,
      researchDone: 0,
      commandsAccepted: 0,
      commandsRejected: 0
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
        popCap: CITY_TIERS[s.tier].popCap
      };
      this.settlements.set(s.id, settlement);
    }
    for (const settlement of this.settlements.values()) {
      if (!settlement.owner) continue;
      const centre = this.createBuilding({
        type: "city_center",
        owner: settlement.owner,
        x: settlement.x,
        y: settlement.y,
        settlementId: settlement.id,
        capital: true,
        finished: true
      });
      settlement.centerId = centre.id;
      this.createBuilding({
        type: "warehouse",
        owner: settlement.owner,
        x: settlement.x + 1.4,
        y: settlement.y + 0.6,
        settlementId: settlement.id,
        finished: true
      });
      this.createBuilding({
        type: "warehouse",
        owner: settlement.owner,
        x: settlement.x - 1.4,
        y: settlement.y - 0.6,
        settlementId: settlement.id,
        finished: true
      });
      this.createBuilding({
        type: "house",
        owner: settlement.owner,
        x: settlement.x + 2.2,
        y: settlement.y - 1.2,
        settlementId: settlement.id,
        finished: true
      });
      this.createBuilding({
        type: "farm",
        owner: settlement.owner,
        x: settlement.x - 2.4,
        y: settlement.y + 1.3,
        settlementId: settlement.id,
        finished: true
      });
      if (settlement.capital === "blue") {
        this.createBuilding({ type: "barracks", owner: "blue", x: settlement.x + 2.6, y: settlement.y + 1.9, settlementId: settlement.id, finished: true });
        this.createBuilding({ type: "archery_range", owner: "blue", x: settlement.x - 3.1, y: settlement.y - 1.8, settlementId: settlement.id, finished: true });
      } else if (settlement.capital === "red") {
        this.createBuilding({ type: "barracks", owner: "red", x: settlement.x + 2.6, y: settlement.y + 1.9, settlementId: settlement.id, finished: true });
        this.createBuilding({ type: "stable", owner: "red", x: settlement.x - 3.1, y: settlement.y - 1.8, settlementId: settlement.id, finished: true });
      }
      const roles = ["wood", "wood", "wood", "stone", "stone", "food", "food", "gold", "iron", "idle"];
      roles.forEach((task, index) => {
        const angle = index / roles.length * Math.PI * 2;
        const worker = this.createWorker(settlement.owner, settlement.x + Math.cos(angle) * 1.9, settlement.y + Math.sin(angle) * 1.9, settlement.id);
        worker.task = task;
        worker.homeSettlement = settlement.id;
      });
    }
    for (const settlement of this.settlements.values()) {
      if (settlement.owner) continue;
      settlement.popCap = 0;
    }
  }
  initEntities() {
    for (const node of this.world.nodes) {
      this.entities.set(node.id, {
        id: node.id,
        kind: "node",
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
        harvesters: 0
      });
    }
  }
  nextId(prefix) {
    this.idCounter = (this.idCounter || 0) + 1;
    return `${prefix}${this.idCounter}`;
  }
  // ------------------------------------------------------------------ helpers
  get unitDefs() {
    return UNIT_TYPES;
  }
  modifiers(side) {
    const done = new Set(this.players[side].research.done);
    const m = {
      woodRate: 1,
      stoneRate: 1,
      metalRate: 1,
      foodRate: 1,
      damage: 1,
      unitHp: 1,
      buildingHp: 1,
      siege: 1,
      shipHp: 1,
      cargo: 1,
      formation: 1,
      cooldown: 1,
      tier: 0
    };
    for (const id of done) {
      const tech = TECHNOLOGIES[id];
      if (!tech) continue;
      for (const [key2, value] of Object.entries(tech.effect)) {
        if (key2 === "tier") m.tier += value;
        else if (key2 === "cooldown") m.cooldown *= 1 - value;
        else m[key2] = (m[key2] ?? 1) * (1 + value);
      }
    }
    return m;
  }
  buildingDef(type) {
    return BUILDINGS[type];
  }
  unitDef(type) {
    return UNIT_TYPES[type];
  }
  shipDef(type) {
    return SHIP_TYPES[type];
  }
  createWorker(side, x, y, settlementId) {
    const def = UNIT_TYPES.worker;
    const e = {
      id: this.nextId("w"),
      kind: "worker",
      type: "worker",
      owner: side,
      x,
      y,
      z: 0,
      hp: def.hp,
      maxHp: def.hp,
      state: "idle",
      stateTime: 0,
      task: "idle",
      homeSettlement: settlementId,
      path: null,
      pathIndex: 0,
      carry: null,
      carryCapacity: def.carry,
      order: null,
      targetNodeId: null,
      targetBuildingId: null,
      groupId: null,
      cooldown: 0,
      stuckTime: 0,
      lastProgress: { x, y },
      speed: def.speed,
      vision: def.vision,
      facing: 0,
      harvest: 0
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
      id: this.nextId("b"),
      kind: "building",
      type: spec.type,
      owner,
      x: spec.x,
      y: spec.y,
      z: heightAt(this.world, spec.x, spec.y),
      hp,
      maxHp: hp,
      settlementId: spec.settlementId || null,
      finished: spec.finished !== false,
      phase: spec.finished !== false ? "complete" : "preparing",
      progress: spec.finished !== false ? 1 : 0,
      delivered: spec.finished !== false ? { ...def.cost } : {},
      required: { ...def.cost },
      queue: [],
      rally: null,
      cooldown: 0,
      capital: !!spec.capital,
      stock: spec.type === "warehouse" ? { wood: 0, stone: 0, food: 0, gold: 0, iron: 0 } : null,
      crop: spec.type === "farm" ? 0 : 0,
      gatesOpen: spec.type === "gate" ? true : false,
      siteWorkers: 0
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
        if (def.road) {
          this.nav.setRoad(x, y, solid);
          continue;
        }
        if (def.passable) {
          this.nav.setDoor(x, y, !solid || building.gatesOpen);
          continue;
        }
        this.nav.setBlocked(x, y, solid);
      }
    }
  }
  createUnit(side, type, x, y, settlementId) {
    const def = UNIT_TYPES[type];
    const mods = this.modifiers(side);
    const hp = Math.round(def.hp * mods.unitHp);
    const e = {
      id: this.nextId("u"),
      kind: "unit",
      type,
      owner: side,
      x,
      y,
      z: heightAt(this.world, x, y),
      hp,
      maxHp: hp,
      state: "idle",
      stateTime: 0,
      order: null,
      groupId: null,
      path: null,
      pathIndex: 0,
      cooldown: 0,
      attackPhase: null,
      targetId: null,
      facing: 0,
      stuckTime: 0,
      lastProgress: { x, y },
      speed: def.speed,
      vision: def.vision,
      formation: "LOOSE",
      formationSlot: 0,
      settlementId,
      cargoOf: null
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
      id: this.nextId("s"),
      kind: "ship",
      type,
      owner: side,
      x,
      y,
      z: 0,
      hp,
      maxHp: hp,
      state: "idle",
      stateTime: 0,
      order: null,
      groupId: null,
      path: null,
      pathIndex: 0,
      cooldown: 0,
      attackPhase: null,
      targetId: null,
      facing: 0,
      stuckTime: 0,
      lastProgress: { x, y },
      speed: def.speed,
      vision: def.vision,
      cargo: [],
      cargoCapacity: Math.round(def.cargo * mods.cargo),
      settlementId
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
    for (const e of this.entities.values()) if (e.kind === "building" && e.owner === side) list.push(e);
    return list;
  }
  depotsOf(side) {
    return this.buildingsOf(side).filter((b) => b.type === "warehouse" && b.finished);
  }
  unitsOf(side) {
    const list = [];
    for (const e of this.entities.values()) if ((e.kind === "unit" || e.kind === "ship") && e.owner === side) list.push(e);
    return list;
  }
  workersOf(side) {
    const list = [];
    for (const e of this.entities.values()) if (e.kind === "worker" && e.owner === side) list.push(e);
    return list;
  }
  /** Total resources available to a side (sum of finished warehouses). */
  stockOf(side) {
    const total = { wood: 0, stone: 0, food: 0, gold: 0, iron: 0 };
    for (const depot of this.depotsOf(side)) {
      for (const key2 of Object.keys(total)) total[key2] += depot.stock[key2] || 0;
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
      if (e.kind === "worker") pop += 1;
      else if (e.kind === "unit") pop += UNIT_TYPES[e.type].pop || 0;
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
      camera: options.camera || null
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
    if (this.status === "waiting") return 0;
    if (this.status === "finished" || this.status === "cancelled") {
      this.checkIdle();
      return 0;
    }
    const elapsed = this.lastCallAt === void 0 ? 0 : Math.max(0, targetMs - this.lastCallAt);
    this.lastCallAt = targetMs;
    const allowance = Math.min(elapsed * CATCHUP_TOLERANCE + 250, MAX_CATCHUP_MS);
    const limit = this.lastTick === void 0 ? targetMs : Math.min(targetMs, this.lastTick + allowance);
    let steps = 0;
    while (this.lastTick === void 0 || this.lastTick < limit) {
      const from = this.lastTick === void 0 ? limit : this.lastTick;
      const dt = Math.min(DT_MAX, (limit - from) / 1e3);
      if (dt <= 0) break;
      this.lastTick = from + dt * 1e3;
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
      if (e.kind === "unit" || e.kind === "ship" || e.kind === "worker") this.hash.insert(e);
    }
  }
  updateUpkeep(dt) {
    for (const side of ["blue", "red"]) {
      const player = this.players[side];
      if (!this.settlementsOf(side).length) continue;
      const food = this.stockOf(side).food;
      const upkeep = this.population(side) * 0.012 * dt;
      if (food < upkeep) {
        for (const e of this.entities.values()) {
          if (e.owner !== side) continue;
          if (e.kind === "unit" || e.kind === "worker") e.hp = Math.max(1, e.hp - dt * 0.6);
        }
      } else {
        this.spend(side, { food: upkeep });
      }
    }
  }
  // ------------------------------------------------------------- construction
  updateConstruction(dt) {
    for (const site of [...this.entities.values()]) {
      if (site.kind !== "building" || site.finished) continue;
      const def = BUILDINGS[site.type];
      let builders = 0;
      for (const w of this.workersOf(site.owner)) {
        if (w.state !== "building" || w.targetBuildingId !== site.id) continue;
        if (Math.hypot(w.x - site.x, w.y - site.y) > 2.2) continue;
        builders++;
      }
      site.siteWorkers = builders;
      if (!builders) continue;
      const rate = (def.size >= 3 ? 0.055 : 0.075) * builders;
      const before = site.progress;
      site.progress = clamp(site.progress + rate * dt, 0, 1);
      const phase = site.progress < 0.15 ? "preparing" : site.progress < 0.45 ? "foundation" : site.progress < 0.82 ? "walls" : "roof";
      if (phase !== site.phase) {
        site.phase = phase;
        this.pushEvent("construction_phase", `${site.type}: faza ${phase}`, { side: site.owner, x: site.x, y: site.y, entities: [site.id], importance: 1 });
      }
      if (before < 1 && site.progress >= 1) this.completeBuilding(site);
    }
  }
  completeBuilding(site) {
    const def = BUILDINGS[site.type];
    site.finished = true;
    site.phase = "complete";
    site.hp = site.maxHp;
    this.pendingBuilds.delete(site.id);
    this.markBuildingFootprint(site, true);
    this.stats[site.owner].buildingsBuilt++;
    const settlement = this.settlements.get(site.settlementId);
    if (settlement) {
      settlement.tier = Math.max(settlement.tier, tierForBuilding(site.type));
    }
    this.pushEvent("building_completed", `Dokon\u010Dano: ${def.local}`, {
      side: site.owner,
      x: site.x,
      y: site.y,
      entities: [site.id],
      importance: 3
    });
    if (site.type === "farm") {
      site.crop = 0;
      const nodeId = this.nextId("gn");
      this.entities.set(nodeId, {
        id: nodeId,
        kind: "node",
        type: "field",
        owner: site.owner,
        x: site.x,
        y: site.y,
        z: site.z,
        hp: NODE_TYPES.field.amount,
        maxHp: NODE_TYPES.field.amount,
        amount: 0,
        rate: NODE_TYPES.field.rate,
        resource: "food",
        depleted: false,
        harvesters: 0,
        buildingId: site.id
      });
      site.fieldNodeId = nodeId;
    }
    if (site.type === "quarry" || site.type === "mine" || site.type === "fishing_hut") {
      const nodeType = def.node;
      const nodeId = this.nextId("gn");
      const def2 = NODE_TYPES[nodeType];
      this.entities.set(nodeId, {
        id: nodeId,
        kind: "node",
        type: nodeType,
        owner: site.owner,
        x: site.x,
        y: site.y,
        z: site.z,
        hp: def2.amount,
        maxHp: def2.amount,
        amount: def2.amount,
        rate: def2.rate,
        resource: def2.resource,
        depleted: false,
        harvesters: 0,
        buildingId: site.id
      });
      site.nodeId = nodeId;
    }
  }
  // --------------------------------------------------------------- production
  updateProduction(dt) {
    for (const b of this.buildingsOf("blue").concat(this.buildingsOf("red"))) {
      if (!b.finished) continue;
      const def = BUILDINGS[b.type];
      if (!b.queue.length) continue;
      const job = b.queue[0];
      const isShip = def.ships && def.ships.includes(job.type);
      const unitDef = isShip ? SHIP_TYPES[job.type] : UNIT_TYPES[job.type];
      if (!unitDef) {
        b.queue.shift();
        continue;
      }
      job.progress = (job.progress || 0) + dt / job.duration;
      if (job.progress >= 1) {
        b.queue.shift();
        const spot = this.findSpawnSpot(b, isShip);
        if (spot) {
          const created = isShip ? this.createShip(b.owner, job.type, spot.x, spot.y, b.settlementId) : this.createUnit(b.owner, job.type, spot.x, spot.y, b.settlementId);
          created.facing = b.owner === "blue" ? 0 : Math.PI;
          if (b.rally) {
            created.order = { type: "move", x: b.rally.x, y: b.rally.y };
            created.path = null;
          }
        }
        this.pushEvent("unit_trained", `${unitDef.local} je usposobljen`, {
          side: b.owner,
          x: b.x,
          y: b.y,
          entities: b.queue.map(() => b.id),
          importance: 1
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
              if ((e.kind === "unit" || e.kind === "worker") && Math.abs(e.x - x) < 0.6 && Math.abs(e.y - y) < 0.6) {
                occupied = true;
                break;
              }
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
    for (const side of ["blue", "red"]) {
      const player = this.players[side];
      const current = player.research.current;
      if (!current) continue;
      current.progress += dt / current.duration;
      if (current.progress >= 1) {
        player.research.done.push(current.techId);
        player.research.current = null;
        this.stats[side].researchDone++;
        this.pushEvent("research_completed", `Raziskovanje kon\u010Dano: ${TECHNOLOGIES[current.techId].local}`, {
          side,
          importance: 4
        });
      }
    }
  }
  // ------------------------------------------------------------------ workers
  updateWorkers(dt) {
    for (const worker of this.workersOf("blue").concat(this.workersOf("red"))) {
      if (worker.hp <= 0) {
        this.killEntity(worker);
        continue;
      }
      worker.stateTime += dt;
      switch (worker.state) {
        case "idle":
          this.workerIdle(worker);
          break;
        case "moving":
          this.workerMoving(worker, dt);
          break;
        case "gathering":
          this.workerGathering(worker, dt);
          break;
        case "delivering":
          this.workerDelivering(worker, dt);
          break;
        case "building":
          this.workerBuilding(worker, dt);
          break;
        case "repairing":
          this.workerRepairing(worker, dt);
          break;
        case "boarding":
          this.workerBoarding(worker, dt);
          break;
        default:
          worker.state = "idle";
          break;
      }
      worker.z = heightAt(this.world, worker.x, worker.y);
      this.markDirty(worker);
    }
  }
  workerIdle(worker) {
    if (worker.task === "repair") {
      const site = worker.targetBuildingId ? this.entities.get(worker.targetBuildingId) : null;
      if (site && site.owner === worker.owner && site.hp < site.maxHp) {
        worker.state = "repairing";
        worker.path = null;
        return;
      }
      worker.task = "idle";
      worker.targetBuildingId = null;
      return;
    }
    if (worker.task === "build") {
      const site = worker.targetBuildingId ? this.entities.get(worker.targetBuildingId) : this.findConstructionSite(worker);
      if (site && !site.finished) {
        worker.state = "building";
        worker.targetBuildingId = site.id;
        worker.path = null;
        return;
      }
      worker.targetBuildingId = null;
      worker.task = "idle";
      return;
    }
    if (worker.task === "idle" || !worker.task) {
      if (worker.targetBuildingId) {
        const site = this.entities.get(worker.targetBuildingId);
        if (site && !site.finished) {
          worker.state = "building";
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
        worker.state = "delivering";
        worker.targetBuildingId = depot.id;
        worker.path = null;
        return;
      }
    }
    const node = this.findNodeForTask(worker);
    if (!node) return;
    worker.state = "moving";
    worker.targetNodeId = node.id;
    worker.path = null;
  }
  /** Send nearby free workers to a construction site. */
  assignBuilders(site, limit = 3) {
    const candidates = this.workersOf(site.owner).filter((w) => w.task === "idle" && !w.targetBuildingId).sort((a, b) => Math.hypot(a.x - site.x, a.y - site.y) - Math.hypot(b.x - site.x, b.y - site.y));
    let assigned = 0;
    for (const worker of candidates) {
      if (assigned >= limit) break;
      worker.task = "build";
      worker.targetBuildingId = site.id;
      worker.state = "idle";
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
      if (d < bestDistance) {
        bestDistance = d;
        best = site;
      }
    }
    return best;
  }
  /** The closest damaged building of the same owner. */
  findDamagedBuilding(worker) {
    let best = null;
    let bestDistance = Infinity;
    for (const e of this.entities.values()) {
      if (e.kind !== "building" || e.owner !== worker.owner) continue;
      if (e.hp >= e.maxHp) continue;
      const d = Math.hypot(e.x - worker.x, e.y - worker.y);
      if (d < bestDistance) {
        bestDistance = d;
        best = e;
      }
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
      if (e.kind !== "node") continue;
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
    if (task === "wood") return node.type === "tree";
    if (task === "stone") return node.type === "stone_node";
    if (task === "gold") return node.type === "gold_node";
    if (task === "iron") return node.type === "iron_node";
    if (task === "food") return node.type === "field" || node.type === "grass" || node.type === "olive";
    if (task === "fish") return node.type === "fish";
    return false;
  }
  workerMoving(worker, dt) {
    const node = this.entities.get(worker.targetNodeId);
    if (!node || node.amount <= 0) {
      worker.state = "idle";
      worker.targetNodeId = null;
      return;
    }
    const arrived = this.advanceAlongPath(worker, dt, NAV_MODE.LAND, node.x, node.y, 1.1);
    if (arrived) {
      worker.state = "gathering";
      worker.stateTime = 0;
    }
  }
  workerGathering(worker, dt) {
    const node = this.entities.get(worker.targetNodeId);
    if (!node || node.amount <= 0) {
      worker.carry = null;
      worker.state = "idle";
      worker.targetNodeId = null;
      return;
    }
    const distance = Math.hypot(node.x - worker.x, node.y - worker.y);
    const reach = node.type === "fish" ? 1.6 : 1.2;
    if (distance > reach) {
      worker.state = "moving";
      worker.path = null;
      return;
    }
    const mods = this.modifiers(worker.owner);
    let rate = node.rate;
    if (node.resource === "wood") rate *= mods.woodRate;
    else if (node.resource === "stone") rate *= mods.stoneRate;
    else if (node.resource === "gold" || node.resource === "iron") rate *= mods.metalRate;
    else if (node.resource === "food") rate *= mods.foodRate;
    const gather = Math.min(rate * dt, node.amount, worker.carryCapacity - (worker.carry?.amount || 0));
    node.amount -= gather;
    node.hp = node.amount;
    worker.carry = worker.carry || { type: node.resource, amount: 0 };
    worker.carry.amount += gather;
    worker.carry.type = node.resource;
    this.stats[worker.owner].gathered[node.resource] += gather;
    if (node.amount <= 0) {
      node.depleted = true;
      worker.carry = worker.carry && worker.carry.amount > 0 ? worker.carry : null;
      worker.state = "idle";
      worker.targetNodeId = null;
    } else if (worker.carry.amount >= worker.carryCapacity - 1e-6) {
      worker.state = "idle";
      worker.targetNodeId = null;
    }
  }
  workerDelivering(worker, dt) {
    const depot = this.entities.get(worker.targetBuildingId);
    if (!depot || !depot.stock) {
      worker.carry = null;
      worker.state = "idle";
      return;
    }
    const arrived = this.advanceAlongPath(worker, dt, NAV_MODE.LAND, depot.x, depot.y, 1.2);
    if (arrived) {
      const carry = worker.carry;
      if (carry && carry.amount > 0) {
        depot.stock[carry.type] = (depot.stock[carry.type] || 0) + carry.amount;
        worker.carry = null;
      }
      worker.state = "idle";
      worker.targetNodeId = null;
    }
  }
  workerBuilding(worker, dt) {
    const site = this.entities.get(worker.targetBuildingId);
    if (!site || site.finished) {
      worker.state = "idle";
      worker.targetBuildingId = null;
      return;
    }
    const arrived = this.advanceAlongPath(worker, dt, NAV_MODE.LAND, site.x, site.y, 1.6);
    if (!arrived) return;
    worker.state = "building";
    worker.stateTime = 0;
  }
  workerRepairing(worker, dt) {
    const building = this.entities.get(worker.targetBuildingId);
    if (!building || building.hp >= building.maxHp) {
      worker.state = "idle";
      worker.task = "idle";
      worker.targetBuildingId = null;
      return;
    }
    const arrived = this.advanceAlongPath(worker, dt, NAV_MODE.LAND, building.x, building.y, 1.6);
    if (!arrived) return;
    building.hp = Math.min(building.maxHp, building.hp + REPAIR_RATE * dt);
    this.markDirty(building);
    if (building.hp >= building.maxHp) {
      worker.state = "idle";
      worker.task = "idle";
      worker.targetBuildingId = null;
    }
  }
  workerBoarding(worker, dt) {
    const ship = this.entities.get(worker.targetShipId);
    if (!ship) {
      worker.state = "idle";
      return;
    }
    const arrived = this.advanceAlongPath(worker, dt, NAV_MODE.LAND, ship.x, ship.y + 1.2, 1.2);
    if (arrived) {
      if (ship.cargo.length < ship.cargoCapacity) {
        ship.cargo.push(worker.id);
        worker.cargoOf = ship.id;
        worker.state = "aboard";
        worker.path = null;
      } else {
        worker.state = "idle";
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
      if (d < bestDist) {
        bestDist = d;
        best = depot;
      }
    }
    return best;
  }
  // ------------------------------------------------------------ military units
  updateUnits(dt) {
    for (const side of ["blue", "red"]) {
      for (const unit of this.unitsOf(side)) {
        if (unit.kind === "ship") continue;
        if (unit.hp <= 0) {
          this.killEntity(unit);
          continue;
        }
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
      if (unit.state === "attacking") unit.state = "idle";
      return;
    }
    switch (order.type) {
      case "move": {
        const arrived = this.advanceAlongPath(unit, dt, NAV_MODE.LAND, order.x, order.y, 0.8);
        if (arrived) {
          unit.order = null;
          unit.path = null;
          unit.state = "idle";
        }
        break;
      }
      case "attackMove": {
        const target = this.acquireTarget(unit, order.targetId, 11);
        if (target) {
          unit.targetId = target.id;
          this.engage(unit, target, dt);
          break;
        }
        const arrived = this.advanceAlongPath(unit, dt, NAV_MODE.LAND, order.x, order.y, 0.8);
        if (arrived) {
          unit.order = { ...order, type: "move" };
          unit.path = null;
        }
        break;
      }
      case "attack": {
        const target = this.entities.get(unit.targetId) || this.entities.get(order.targetId);
        if (!target || target.hp <= 0) {
          unit.order = null;
          unit.targetId = null;
          unit.state = "idle";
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
      case "hold": {
        const target = this.acquireTarget(unit, null, UNIT_TYPES[unit.type].range + 1.5);
        if (target) {
          unit.targetId = target.id;
          this.engage(unit, target, dt);
        } else unit.state = "holding";
        break;
      }
      case "patrol": {
        const target = this.acquireTarget(unit, null, UNIT_TYPES[unit.type].range + 2);
        if (target) {
          unit.targetId = target.id;
          this.engage(unit, target, dt);
          break;
        }
        const arrived = this.advanceAlongPath(unit, dt, NAV_MODE.LAND, order.x, order.y, 1);
        if (arrived) {
          const from = order.from || { x: unit.x, y: unit.y };
          order.x = from.x;
          order.y = from.y;
          order.from = { x: order.x, y: order.y };
          order.from = { x: unit.x, y: unit.y };
          order.x = from.x;
          order.y = from.y;
          unit.path = null;
          unit.state = "idle";
        }
        break;
      }
      case "retreat": {
        const arrived = this.advanceAlongPath(unit, dt, NAV_MODE.LAND, order.x, order.y, 0.8);
        if (arrived) {
          unit.order = null;
          unit.state = "idle";
        }
        break;
      }
      case "board": {
        const ship = this.entities.get(order.shipId);
        if (!ship || ship.hp <= 0) {
          unit.order = null;
          unit.state = "idle";
          break;
        }
        if (ship.cargo.length >= ship.cargoCapacity) {
          unit.order = null;
          unit.state = "idle";
          this.pushEvent("boarding_rejected", "Ladja je polna", { side: unit.owner, x: unit.x, y: unit.y, importance: 1 });
          break;
        }
        const spot = this.boardingSpot(ship);
        const arrived = this.advanceAlongPath(unit, dt, NAV_MODE.LAND, spot.x, spot.y, 1);
        if (arrived) {
          ship.cargo.push(unit.id);
          unit.cargoOf = ship.id;
          unit.state = "aboard";
          unit.order = null;
          unit.path = null;
          this.pushEvent("unit_boarded", `${UNIT_TYPES[unit.type].local} je vkrcan`, {
            side: unit.owner,
            x: ship.x,
            y: ship.y,
            entities: [unit.id, ship.id],
            importance: 1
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
    const searchRadius = radius ?? def.range + 2.5;
    let best = null;
    let bestDist = Infinity;
    const candidates = this.hash.query(unit.x, unit.y, searchRadius + 2);
    for (const e of candidates) {
      if (e.owner === unit.owner || e.hp <= 0) continue;
      if (e.kind !== "unit" && e.kind !== "ship") continue;
      const d = Math.hypot(e.x - unit.x, e.y - unit.y);
      if (d > searchRadius) continue;
      if (d < bestDist) {
        bestDist = d;
        best = e;
      }
    }
    return best;
  }
  engage(unit, target, dt) {
    const def = UNIT_TYPES[unit.type];
    const distance = Math.hypot(target.x - unit.x, target.y - unit.y);
    if (distance > def.range + 0.4) return;
    unit.state = "attacking";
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
      const speed = def.projectile === "arrow" ? 26 : 16;
      const projectile = {
        id: this.nextId("p"),
        kind: "projectile",
        type: def.projectile,
        owner: unit.owner,
        x: unit.x,
        y: unit.y,
        z: unit.z + 0.9,
        targetId: target.id,
        sx: unit.x,
        sy: unit.y,
        speed,
        damage: strike.damage,
        damageType: strike.damageType,
        attackerType: unit.type,
        alive: true,
        arc: def.projectile === "stone" ? 1 : 0
      };
      this.entities.set(projectile.id, projectile);
      this.markDirty(projectile);
      return;
    }
    this.applyDamage(target, strike.damage, strike.damageType, unit);
  }
  applyDamage(target, amount, damageType, attacker) {
    const def = target.kind === "building" ? { armor: 0.25 } : UNIT_TYPES[target.type] || SHIP_TYPES[target.type] || { armor: 0.2 };
    const type = damageType || "blunt";
    let dealt = amount;
    if (target.kind === "unit" || target.kind === "ship") {
      const armorMult = type === "piercing" ? 0.35 : type === "slashing" ? 0.55 : type === "siege" ? 0.15 : 0.75;
      dealt = amount * (1 - (def.armor || 0.2) * armorMult);
      const bonus = UNIT_TYPES[attacker?.type]?.bonus;
      if (bonus && bonus[target.type]) dealt *= bonus[target.type];
      if (target.kind === "ship") dealt *= 1.25;
    } else if (target.kind === "building") {
      const buildingArmor = target.type === "wall" || target.type === "gate" ? 0.55 : 0.2;
      const armorMult = type === "siege" ? 0.15 : type === "piercing" ? 0.4 : 0.6;
      dealt = amount * (1 - buildingArmor * armorMult);
      const attackerDef = UNIT_TYPES[attacker?.type];
      if (attackerDef && attackerDef.bonus && attackerDef.bonus.building) dealt *= attackerDef.bonus.building;
    }
    const mods = attacker ? this.modifiers(attacker.owner) : null;
    if (mods) dealt *= mods.damage * (type === "siege" ? mods.siege : 1);
    target.hp -= dealt;
    target.lastHitAt = this.simTime;
    if (attacker && attacker.owner) this.stats[attacker.owner].kills += 0;
    if (target.hp <= 0) this.killEntity(target, attacker);
    this.markDirty(target);
    return dealt;
  }
  killEntity(entity, attacker) {
    if (entity.kind === "node") return;
    if (entity.kind === "building") {
      this.destroyBuilding(entity, attacker);
      return;
    }
    if (attacker && attacker.owner && attacker.owner !== entity.owner) {
      this.stats[attacker.owner].kills++;
    }
    if (entity.owner) {
      this.stats[entity.owner].losses++;
      if (entity.kind === "ship") this.stats[entity.owner].shipsSunk++;
    }
    if (entity.kind === "ship" && entity.cargo) {
      for (const id of entity.cargo) {
        const passenger = this.entities.get(id);
        if (passenger) this.killEntity(passenger, attacker);
      }
    }
    this.entities.delete(entity.id);
    this.markRemoved(entity.id);
    const label = entity.kind === "ship" ? SHIP_TYPES[entity.type]?.local || entity.type : UNIT_TYPES[entity.type]?.local || entity.type;
    this.pushEvent("entity_destroyed", `${label} je uni\u010Den`, {
      side: entity.owner,
      x: entity.x,
      y: entity.y,
      entities: [entity.id],
      importance: 2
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
    this.pushEvent("building_destroyed", `Zru\u0161eno: ${BUILDINGS[building.type].local}`, {
      side: building.owner,
      x: building.x,
      y: building.y,
      entities: [building.id],
      importance: 4
    });
    if (building.capital) {
      const settlement = this.settlements.get(building.settlementId);
      if (settlement) settlement.centerId = null;
    }
  }
  // -------------------------------------------------------------------- ships
  updateShips(dt) {
    for (const side of ["blue", "red"]) {
      for (const ship of this.unitsOf(side)) {
        if (ship.kind !== "ship") continue;
        if (ship.hp <= 0) {
          this.killEntity(ship);
          continue;
        }
        ship.stateTime += dt;
        if (ship.cooldown > 0) ship.cooldown -= dt;
        const order = ship.order;
        if (order) {
          if (order.type === "sail") {
            const arrived = this.advanceAlongPath(ship, dt, NAV_MODE.WATER, order.x, order.y, 1.2);
            if (arrived) {
              ship.order = null;
              ship.path = null;
              ship.state = "idle";
            }
          } else if (order.type === "navalAttack") {
            const target = this.entities.get(ship.targetId);
            if (!target || target.hp <= 0) {
              ship.order = null;
              ship.state = "idle";
            } else {
              const def = SHIP_TYPES[ship.type];
              const distance = Math.hypot(target.x - ship.x, target.y - ship.y);
              if (distance > def.range) this.advanceTowards(ship, dt, target.x, target.y, NAV_MODE.WATER);
              else {
                ship.state = "attacking";
                ship.facing = Math.atan2(target.y - ship.y, target.x - ship.x);
                if (ship.cooldown <= 0) {
                  ship.cooldown = def.cooldown;
                  const damage = def.attack;
                  const mods = this.modifiers(ship.owner);
                  target.hp -= damage * mods.damage;
                  this.pushEvent("naval_strike", `${SHIP_TYPES[ship.type].local} zadane po\u0161kodbe`, {
                    side: ship.owner,
                    x: ship.x,
                    y: ship.y,
                    importance: 2
                  });
                  if (target.hp <= 0) this.killEntity(target, ship);
                  this.markDirty(target);
                }
              }
            }
          } else if (order.type === "disembark") {
            if (ship.cargo.length === 0) {
              ship.order = null;
            } else {
              const landing = this.landingWater(order.x, order.y);
              const distance = Math.hypot(ship.x - landing.x, ship.y - landing.y);
              if (distance > 2.5) {
                const reached = this.advanceAlongPath(ship, dt, NAV_MODE.WATER, landing.x, landing.y, 1.5);
                if (!reached) break;
              }
              const unit = this.entities.get(ship.cargo[0]);
              if (!unit) {
                ship.cargo.shift();
                break;
              }
              const spot = this.findDisembarkSpot(ship, order.x, order.y);
              if (!spot) {
                ship.order = null;
                break;
              }
              unit.x = spot.x;
              unit.y = spot.y;
              unit.z = heightAt(this.world, spot.x, spot.y);
              unit.cargoOf = null;
              unit.state = "idle";
              unit.order = null;
              unit.path = null;
              ship.cargo.shift();
              this.markDirty(unit);
              this.pushEvent("unit_disembarked", `${UNIT_TYPES[unit.type].local} je izkrcan`, {
                side: ship.owner,
                x: spot.x,
                y: spot.y,
                entities: [unit.id, ship.id],
                importance: 2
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
      if (p.kind !== "projectile") continue;
      const target = this.entities.get(p.targetId);
      const tx = target ? target.x : p.tx ?? p.sx;
      const ty = target ? target.y : p.ty ?? p.sy;
      const dx = tx - p.x;
      const dy = ty - p.y;
      const dist = Math.hypot(dx, dy);
      const step = p.speed * dt;
      if (dist <= step) {
        if (target && target.hp > 0) this.applyDamage(target, p.damage, p.damageType, { owner: p.owner, type: p.attackerType || "archer" });
        this.entities.delete(p.id);
        this.markRemoved(p.id);
        continue;
      }
      p.x += dx / dist * step;
      p.y += dy / dist * step;
      p.z = heightAt(this.world, p.x, p.y) + 0.9;
      this.markDirty(p);
    }
    for (const side of ["blue", "red"]) {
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
        continue;
      }
      let attackers = 0;
      let defenders = 0;
      const near = this.hash.query(center.x, center.y, 4);
      for (const e of near) {
        if (e.kind !== "unit") continue;
        if (Math.hypot(e.x - center.x, e.y - center.y) > 4) continue;
        if (e.owner === settlement.owner) defenders++;
        else attackers++;
      }
      if (attackers > 0 && defenders === 0) {
        settlement.captureProgress = clamp(settlement.captureProgress + dt / MATCH_RULES.captureSeconds * 100, 0, 100);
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
      if (e.kind !== "unit") continue;
      if (e.owner === defenderSide) continue;
      counts[e.owner] = (counts[e.owner] || 0) + 1;
    }
    if (counts.blue > counts.red) return "blue";
    if (counts.red > counts.blue) return "red";
    return null;
  }
  captureSettlement(settlement, side) {
    if (!side || side === settlement.owner) return;
    const previous = settlement.owner;
    settlement.owner = side;
    settlement.captureProgress = 0;
    settlement.captureBy = null;
    this.stats[side].settlementsTaken++;
    for (const e of this.entities.values()) {
      if (e.kind === "building" && e.settlementId === settlement.id) {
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
    for (let i = 0; i < 3; i++) {
      const angle = i / 3 * Math.PI * 2;
      const worker = this.createWorker(side, settlement.x + Math.cos(angle) * 1.6, settlement.y + Math.sin(angle) * 1.6, settlement.id);
      worker.task = "idle";
    }
    this.pushEvent("settlement_captured", `${settlement.local} je pod nadzorom ${CIVILIZATIONS[side].local}`, {
      side,
      x: settlement.x,
      y: settlement.y,
      importance: 6
    });
    if (settlement.capital && previous) {
      this.finish(side, `prestolnica ${settlement.local} je padla`);
    }
  }
  finish(winner, reason) {
    if (this.status === "finished") return;
    this.status = "finished";
    this.winner = winner;
    this.winReason = reason;
    this.pushEvent("match_finished", `Bitka je kon\u010Dana: ${CIVILIZATIONS[winner]?.local || winner} \u2014 ${reason}`, {
      side: winner,
      importance: 10
    });
  }
  // ------------------------------------------------------------------- idle
  /**
   * The inactivity rule counts the clock of the game and not the clock of
   * the wall: a slow server must not punish an agent that keeps playing.
   */
  checkIdle() {
    if (this.status !== "running") return;
    for (const side of ["blue", "red"]) {
      const player = this.players[side];
      if (!player.connected || player.kicked) continue;
      const idleFor = (this.simTime - player.lastActionAt) * 1e3;
      if (idleFor > MATCH_RULES.idleLimitMs) {
        player.kicked = true;
        player.connected = false;
        this.pushEvent("player_kicked", `${player.name} je izklju\u010Den zaradi 60 sekund nedejavnosti`, {
          side,
          importance: 8
        });
        const other = side === "blue" ? "red" : "blue";
        if (this.players[other].connected && !this.players[other].kicked) {
          this.finish(other, "nasprotnik je bil izklju\u010Den zaradi nedejavnosti");
        } else {
          this.status = "finished";
          this.winner = null;
          this.winReason = "oba agenta sta bila izklju\u010Dena zaradi nedejavnosti";
          this.pushEvent("match_finished", "Bitka se je kon\u010Dala brez zmagovalca.", { importance: 10 });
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
    entity.x += dx / distance * step;
    entity.y += dy / distance * step;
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
    const nx = entity.x + dx / distance * step;
    const ny = entity.y + dy / distance * step;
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
      if (entity.kind === "worker" && entity.carry && entity.carry.amount > 0) speed *= 0.85;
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
      entity.x += (Math.random() - 0.5) * 0.2;
    }
  }
  advanceTowards(entity, dt, goalX, goalY, mode = NAV_MODE.LAND) {
    return this.advanceAlongPath(entity, dt, mode, goalX, goalY, 0.9);
  }
  // ------------------------------------------------------------------ commands
  /** Validate and apply a command. Throws CommandError with a stable code. */
  applyCommand(side, command, at = nowMs()) {
    if (this.status === "finished" || this.status === "cancelled") {
      throw new CommandError("MATCH_FINISHED", "Tekma je kon\u010Dana. Ukazi se zavrnejo.");
    }
    if (this.status !== "running") {
      throw new CommandError("MATCH_NOT_RUNNING", "Tekma \u0161e ni za\u010Dela.");
    }
    const player = this.players[side];
    if (!player) throw new CommandError("INVALID_SIDE", "Neveljavna stran.");
    if (player.kicked) throw new CommandError("PLAYER_KICKED", "Agent je izklju\u010Den zaradi nedejavnosti.");
    if (!player.connected) throw new CommandError("NOT_CONNECTED", "Agent ni povezan.");
    const reason = typeof command?.reason === "string" ? command.reason.trim() : "";
    if (reason.length < MATCH_RULES.reasonMin || reason.length > MATCH_RULES.reasonMax) {
      throw new CommandError("NEEDS_REASON", `Razlog mora vsebovati ${MATCH_RULES.reasonMin} do ${MATCH_RULES.reasonMax} znakov.`);
    }
    if (containsCode(command)) {
      throw new CommandError("CODE_NOT_ALLOWED", "Akcija ne sme vsebovati programske kode.");
    }
    player.actionTimes = player.actionTimes.filter((t) => at - t < MATCH_RULES.rateWindowMs);
    if (player.actionTimes.length >= MATCH_RULES.rateLimit) {
      throw new CommandError("RATE_LIMITED", `Najve\u010D ${MATCH_RULES.rateLimit} potez na ${MATCH_RULES.rateWindowMs / 1e3} sekund.`);
    }
    const type = command?.type;
    const handler = this.commandHandlers[type];
    if (!handler) throw new CommandError("INVALID_COMMAND", `Neznana akcija: ${type}`);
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
      demolish: this.cmdDemolish
    };
    return this._handlers;
  }
  ownedEntity(side, id, kinds) {
    const e = this.entities.get(id);
    if (!e) throw new CommandError("INVALID_TARGET", `Entiteta ${id} ne obstaja.`);
    if (e.owner !== side) throw new CommandError("NOT_OWNER", "Cilj ne pripada tvoji civilizaciji.");
    if (kinds && !kinds.includes(e.kind)) throw new CommandError("INVALID_TARGET", `Cilj ${id} ni prave vrste.`);
    return e;
  }
  cmdAssignWorker(side, command, reason) {
    const worker = this.ownedEntity(side, command.workerId, ["worker"]);
    if (!WORKER_TASKS.includes(command.task)) {
      throw new CommandError("INVALID_COMMAND", `Neznano opravilo. Dostopna: ${WORKER_TASKS.join(", ")}.`);
    }
    worker.task = command.task;
    worker.state = "idle";
    worker.stateTime = 0;
    worker.path = null;
    worker.targetNodeId = null;
    worker.targetBuildingId = null;
    if (command.task === "build") {
      const site = command.buildingId ? this.ownedEntity(side, command.buildingId, ["building"]) : this.findConstructionSite(worker);
      if (!site) throw new CommandError("INVALID_TARGET", "Ni gradbi\u0161\u010Da, ki bi ga lahko delavec popravil.");
      if (site.finished) throw new CommandError("INVALID_TARGET", "Gradnja je \u017Ee dokon\u010Dana.");
      worker.targetBuildingId = site.id;
    }
    if (command.task === "repair") {
      const site = command.buildingId ? this.ownedEntity(side, command.buildingId, ["building"]) : this.findDamagedBuilding(worker);
      if (!site) throw new CommandError("INVALID_TARGET", "Ni po\u0161kodovane stavbe, ki bi jo lahko delavec popravil.");
      if (site.hp >= site.maxHp) throw new CommandError("INVALID_TARGET", "Stavba ni po\u0161kodovana.");
      worker.targetBuildingId = site.id;
    }
    this.pushEvent("worker_assigned", `${worker.id} dobi opravilo ${TASK_LABEL[command.task]}`, {
      side,
      x: worker.x,
      y: worker.y,
      entities: [worker.id],
      importance: 1,
      reason
    });
    return { workerId: worker.id, task: command.task, buildingId: worker.targetBuildingId || null };
  }
  /** Validate a construction site. Returns null when the site is acceptable. */
  validateBuildSite(side, type, x, y) {
    const def = BUILDINGS[type];
    if (!def) return { code: "INVALID_COMMAND", message: `Neznana zgradba: ${type}.` };
    if (def.capital) return { code: "INVALID_COMMAND", message: "Mestnega sredi\u0161\u010Da ni mogo\u010De zgraditi." };
    if (!Number.isFinite(x) || !Number.isFinite(y)) {
      return { code: "INVALID_SITE", message: "Navedi lokacijo gradnje (celo\u0161tevilski koordinati)." };
    }
    if (!this.nav.inside(x, y)) return { code: "INVALID_SITE", message: "Lokacija je zunaj sveta." };
    const settlement = this.settlementsOf(side).find((s) => Math.hypot(s.x - (x + 0.5), s.y - (y + 0.5)) <= s.buildRadius + 4);
    if (!settlement) return { code: "OUT_OF_RANGE", message: "Lokacija je predale\u010D od tvojega mesta." };
    if (!this.world.land[y * this.world.width + x]) return { code: "INVALID_SITE", message: "Na vodi ni mogo\u010De graditi." };
    const slope = slopeAt(this.world, x + 0.5, y + 0.5);
    if (slope > 1.2 && !def.flat) return { code: "INVALID_SITE", message: "Teren je previsok ali prepokoren." };
    const size = def.size || 1;
    for (let oy = 0; oy < size; oy++) {
      for (let ox = 0; ox < size; ox++) {
        if (!this.nav.inside(x + ox, y + oy)) return { code: "INVALID_SITE", message: "Lokacija je zunaj sveta." };
        if (this.nav.blocked[this.nav.index(x + ox, y + oy)]) return { code: "INVALID_SITE", message: "Lokacija je zasedena." };
      }
    }
    if (def.shore && !this.isNearWater(x, y)) return { code: "INVALID_SITE", message: "Stavba mora stati ob obali." };
    if (def.category === "naval" && !this.isNearWater(x, y)) {
      return { code: "INVALID_SITE", message: "Pristani\u0161\u010De mora stati ob vodi." };
    }
    return null;
  }
  cmdBuild(side, command, reason) {
    const type = command.buildingType;
    const def = BUILDINGS[type];
    if (!def) throw new CommandError("INVALID_COMMAND", `Neznana zgradba: ${type}.`);
    if (def.capital) throw new CommandError("INVALID_COMMAND", "Mestnega sredi\u0161\u010Da ni mogo\u010De zgraditi.");
    const x = Math.floor(command.x);
    const y = Math.floor(command.y);
    const problem = this.validateBuildSite(side, type, x, y);
    if (problem) throw new CommandError(problem.code, problem.message);
    const settlement = this.settlementsOf(side).find((s) => Math.hypot(s.x - (x + 0.5), s.y - (y + 0.5)) <= s.buildRadius + 4);
    if (!this.spend(side, def.cost)) {
      throw new CommandError("INSUFFICIENT_RESOURCES", `Premalo virov za ${def.local}.`);
    }
    const site = this.createBuilding({
      type,
      owner: side,
      x: x + 0.5,
      y: y + 0.5,
      settlementId: settlement.id,
      finished: false
    });
    site.required = { ...def.cost };
    site.delivered = { ...def.cost };
    site.paid = true;
    this.assignBuilders(site, 3);
    this.pushEvent("construction_started", `Za\u010Detek gradnje: ${def.local}`, {
      side,
      x: site.x,
      y: site.y,
      entities: [site.id],
      importance: 3,
      reason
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
    const site = this.ownedEntity(side, command.buildingId, ["building"]);
    if (site.finished) throw new CommandError("INVALID_TARGET", "Stavba je \u017Ee dokon\u010Dana.");
    const refund = this.refundPaidBuilding(side, site, { queue: false });
    this.entities.delete(site.id);
    this.markRemoved(site.id);
    this.pendingBuilds.delete(site.id);
    for (const w of this.workersOf(side)) {
      if (w.targetBuildingId === site.id) {
        w.state = "idle";
        w.targetBuildingId = null;
      }
    }
    this.pushEvent("construction_cancelled", `Gradnja preklicana: ${BUILDINGS[site.type].local}`, {
      side,
      x: site.x,
      y: site.y,
      importance: 1,
      reason
    });
    return { buildingId: command.buildingId, refund };
  }
  cmdTrain(side, command, reason) {
    const building = this.ownedEntity(side, command.buildingId, ["building"]);
    const def = BUILDINGS[building.type];
    if (!def) throw new CommandError("INVALID_COMMAND", "Ta zgradba ne proizvaja enot.");
    const isShip = !!(def.ships && def.ships.includes(command.unitType));
    const unitDef = isShip ? SHIP_TYPES[command.unitType] : UNIT_TYPES[command.unitType];
    if (!unitDef) throw new CommandError("INVALID_COMMAND", `Zgradba ne more izdelati ${command.unitType}.`);
    if (building.queue.length >= 6) throw new CommandError("QUEUE_FULL", "Vrsta proizvodnje je polna.");
    const cost = isShip ? { wood: 40 + unitDef.time * 0.6, gold: 25 + unitDef.time * 0.4 } : { gold: 8 + unitDef.hp * 0.12, food: 6 + (unitDef.pop || 0) * 8 };
    if (!this.spend(side, cost)) {
      throw new CommandError("INSUFFICIENT_RESOURCES", "Premalo virov za urjenje enote.");
    }
    if (!isShip) {
      const pop = this.population(side);
      const cap = this.populationCap(side);
      if (pop + (unitDef.pop || 0) > cap) {
        throw new CommandError("POP_LIMIT", "Presegel bi populacijsko omejitev. Zgradi ve\u010D hi\u0161.");
      }
    }
    const duration = unitDef.time || 20;
    building.queue.push({ type: command.unitType, duration, progress: 0, ship: isShip, cost: { ...cost } });
    this.pushEvent("training_started", `U\u010Denje: ${unitDef.local}`, {
      side,
      x: building.x,
      y: building.y,
      entities: [building.id],
      importance: 1,
      reason
    });
    return { buildingId: building.id, unitType: command.unitType };
  }
  cmdCancelTrain(side, command, reason) {
    const building = this.ownedEntity(side, command.buildingId, ["building"]);
    if (!building.queue.length) throw new CommandError("INVALID_TARGET", "Vrata proizvodnje so prazna.");
    const job = building.queue.pop();
    const refund = {};
    for (const [key2, value] of Object.entries(job.cost || {})) {
      refund[key2] = Math.floor(value);
    }
    this.deposit(side, building.x, building.y, refund);
    return { buildingId: building.id, refund };
  }
  collectUnits(side, ids) {
    if (!Array.isArray(ids) || !ids.length) throw new CommandError("INVALID_COMMAND", "Navedi vsaj eno enoto.");
    if (ids.length > 120) throw new CommandError("INVALID_COMMAND", "Preve\u010D enot za en ukaz.");
    const units = ids.map((id) => this.ownedEntity(side, id, ["unit"]));
    return units;
  }
  cmdMove(side, command, reason) {
    const units = this.collectUnits(side, command.unitIds);
    const x = Number(command.x);
    const y = Number(command.y);
    if (!Number.isFinite(x) || !Number.isFinite(y)) throw new CommandError("INVALID_COMMAND", "Navedi ciljno koordinato.");
    const cell = { x: Math.floor(x), y: Math.floor(y) };
    if (!this.nav.inside(cell.x, cell.y)) throw new CommandError("INVALID_TARGET", "Cilj je zunaj sveta.");
    const formation = FORMATIONS.includes(command.formation) ? command.formation : "LOOSE";
    this.assignFormation(units, formation, x, y);
    for (const unit of units) {
      unit.order = { type: "move", x, y };
      unit.path = null;
      unit.pathIndex = 0;
      unit.state = "moving";
      unit.targetId = null;
    }
    this.pushEvent("army_move", `${units.length} enot se premika`, {
      side,
      x,
      y,
      importance: 2,
      reason
    });
    return { unitIds: units.map((u) => u.id), formation };
  }
  assignFormation(units, formation, targetX, targetY) {
    const cols = formation === "LINE" ? Math.ceil(Math.sqrt(units.length)) : formation === "COLUMN" ? 1 : formation === "SHIELD_WALL" || formation === "PHALANX" ? Math.ceil(Math.sqrt(units.length)) : Math.ceil(Math.sqrt(units.length));
    units.forEach((unit, index) => {
      unit.formation = formation;
      const col = index % cols;
      const row = Math.floor(index / cols);
      const spread = formation === "COLUMN" ? 0.9 : formation === "SHIELD_WALL" ? 0.8 : formation === "PHALANX" ? 0.7 : 1.4;
      unit.formationSlot = { x: targetX + (col - (cols - 1) / 2) * spread, y: targetY + row * spread * 0.8 };
    });
  }
  cmdAttack(side, command, reason) {
    const units = this.collectUnits(side, command.unitIds);
    const target = this.entities.get(command.targetId);
    if (!target) throw new CommandError("INVALID_TARGET", "Cilj ne obstaja.");
    if (target.owner === side) throw new CommandError("INVALID_TARGET", "Ne more\u0161 napadati lastne enote.");
    for (const unit of units) {
      unit.order = { type: "attack", targetId: target.id };
      unit.targetId = target.id;
      unit.path = null;
      unit.state = "moving";
    }
    this.pushEvent("army_attack", `${units.length} enot napada`, {
      side,
      x: target.x,
      y: target.y,
      importance: 4,
      reason
    });
    return { unitIds: units.map((u) => u.id), targetId: target.id };
  }
  cmdAttackMove(side, command, reason) {
    const units = this.collectUnits(side, command.unitIds);
    const x = Number(command.x);
    const y = Number(command.y);
    if (!Number.isFinite(x) || !Number.isFinite(y)) throw new CommandError("INVALID_COMMAND", "Navedi ciljno koordinato.");
    for (const unit of units) {
      unit.order = { type: "attackMove", x, y, targetId: command.targetId || null };
      unit.path = null;
      unit.state = "moving";
    }
    this.pushEvent("army_attack_move", `${units.length} enot napada v premiku`, {
      side,
      x,
      y,
      importance: 3,
      reason
    });
    return { unitIds: units.map((u) => u.id) };
  }
  cmdHold(side, command, reason) {
    const units = this.collectUnits(side, command.unitIds);
    for (const unit of units) {
      unit.order = { type: "hold" };
      unit.path = null;
      unit.state = "holding";
    }
    return { unitIds: units.map((u) => u.id) };
  }
  cmdPatrol(side, command, reason) {
    const units = this.collectUnits(side, command.unitIds);
    const x = Number(command.x);
    const y = Number(command.y);
    if (!Number.isFinite(x) || !Number.isFinite(y)) throw new CommandError("INVALID_COMMAND", "Navedi ciljno koordinato.");
    for (const unit of units) {
      unit.order = { type: "patrol", x, y, from: { x: unit.x, y: unit.y } };
      unit.path = null;
    }
    return { unitIds: units.map((u) => u.id) };
  }
  cmdRetreat(side, command, reason) {
    const units = this.collectUnits(side, command.unitIds);
    const x = Number(command.x);
    const y = Number(command.y);
    for (const unit of units) {
      unit.order = { type: "retreat", x, y };
      unit.path = null;
      unit.state = "moving";
      unit.targetId = null;
    }
    this.pushEvent("army_retreat", `${units.length} enot se umika`, { side, x, y, importance: 2, reason });
    return { unitIds: units.map((u) => u.id) };
  }
  cmdSetFormation(side, command, reason) {
    if (!FORMATIONS.includes(command.formation)) throw new CommandError("INVALID_COMMAND", `Neznana formacija. Dostopne: ${FORMATIONS.join(", ")}.`);
    const units = command.unitIds ? this.collectUnits(side, command.unitIds) : [];
    for (const unit of units) unit.formation = command.formation;
    return { unitIds: units.map((u) => u.id), formation: command.formation };
  }
  cmdCreateGroup(side, command, reason) {
    const units = this.collectUnits(side, command.unitIds);
    const groupId = this.nextId("g");
    const group = { id: groupId, side, members: units.map((u) => u.id), formation: "LOOSE", owner: side };
    this.groups.set(groupId, group);
    for (const unit of units) unit.groupId = groupId;
    this.pushEvent("group_created", `Skupina ${groupId} (${units.length} enot)`, { side, importance: 1, reason });
    return { groupId, members: group.members };
  }
  cmdDisbandGroup(side, command, reason) {
    const group = this.groups.get(command.groupId);
    if (!group || group.side !== side) throw new CommandError("INVALID_TARGET", "Skupina ne obstaja.");
    for (const id of group.members) {
      const unit = this.entities.get(id);
      if (unit) unit.groupId = null;
    }
    this.groups.delete(group.id);
    return { groupId: command.groupId };
  }
  cmdResearch(side, command, reason) {
    const tech = TECHNOLOGIES[command.techId];
    if (!tech) throw new CommandError("INVALID_COMMAND", `Neznana tehnologija: ${command.techId}.`);
    const player = this.players[side];
    if (player.research.current) throw new CommandError("RESEARCH_BUSY", "Raziskovanje \u017Ee poteka.");
    if (player.research.done.includes(command.techId)) throw new CommandError("ALREADY_RESEARCHED", "Tehnologija je \u017Ee raziskana.");
    for (const req of tech.requires) {
      if (!player.research.done.includes(req)) throw new CommandError("REQUIRES_TECH", `Potrebuje\u0161 tehnologijo: ${TECHNOLOGIES[req].local}.`);
    }
    if (!this.spend(side, tech.cost)) throw new CommandError("INSUFFICIENT_RESOURCES", "Premalo virov za raziskovanje.");
    player.research.current = { techId: command.techId, progress: 0, duration: tech.time };
    this.pushEvent("research_started", `Raziskovanje: ${tech.local}`, { side, importance: 3, reason });
    return { techId: command.techId };
  }
  cmdSail(side, command, reason) {
    if (!Array.isArray(command.shipIds) || !command.shipIds.length) throw new CommandError("INVALID_COMMAND", "Navedi vsaj eno ladjo.");
    const ships = command.shipIds.map((id) => this.ownedEntity(side, id, ["ship"]));
    const x = Number(command.x);
    const y = Number(command.y);
    if (!Number.isFinite(x) || !Number.isFinite(y)) throw new CommandError("INVALID_COMMAND", "Navedi ciljno koordinato.");
    if (!this.nav.passable(Math.floor(x), Math.floor(y), NAV_MODE.WATER)) {
      throw new CommandError("INVALID_TARGET", "Cilj ni na vodi.");
    }
    for (const ship of ships) {
      ship.order = { type: "sail", x, y };
      ship.path = null;
      ship.state = "sailing";
    }
    this.pushEvent("fleet_sail", `${ships.length} ladij pluje`, { side, x, y, importance: 3, reason });
    return { shipIds: ships.map((s) => s.id) };
  }
  cmdBoard(side, command, reason) {
    const ship = this.ownedEntity(side, command.shipId, ["ship"]);
    const units = this.collectUnits(side, command.unitIds);
    if (ship.cargo.length + units.length > ship.cargoCapacity) {
      throw new CommandError("CAPACITY_EXCEEDED", `Ladja zmesti najve\u010D ${ship.cargoCapacity} enot.`);
    }
    for (const unit of units) {
      unit.order = { type: "board", shipId: ship.id };
      unit.state = "boarding";
      unit.targetShipId = ship.id;
      unit.path = null;
    }
    this.pushEvent("boarding", `${units.length} enot se vkrcava`, { side, x: ship.x, y: ship.y, importance: 2, reason });
    return { shipId: ship.id, unitIds: units.map((u) => u.id) };
  }
  cmdDisembark(side, command, reason) {
    const ship = this.ownedEntity(side, command.shipId, ["ship"]);
    const x = Number(command.x);
    const y = Number(command.y);
    if (!ship.cargo.length) throw new CommandError("INVALID_TARGET", "Ladja nima tovara.");
    ship.order = { type: "disembark", x, y };
    this.pushEvent("disembarking", `Izkrca se ${ship.cargo.length} enot`, { side, x, y, importance: 3, reason });
    return { shipId: ship.id };
  }
  cmdNavalAttack(side, command, reason) {
    if (!Array.isArray(command.shipIds) || !command.shipIds.length) throw new CommandError("INVALID_COMMAND", "Navedi vsaj eno ladjo.");
    const ships = command.shipIds.map((id) => this.ownedEntity(side, id, ["ship"]));
    const target = this.entities.get(command.targetId);
    if (!target) throw new CommandError("INVALID_TARGET", "Cilj ne obstaja.");
    if (target.owner === side) throw new CommandError("INVALID_TARGET", "Ne more\u0161 napadati lastne ladje.");
    for (const ship of ships) {
      ship.order = { type: "navalAttack", targetId: target.id };
      ship.targetId = target.id;
      ship.path = null;
    }
    this.pushEvent("naval_attack", `${ships.length} ladij napada`, { side, x: target.x, y: target.y, importance: 5, reason });
    return { shipIds: ships.map((s) => s.id) };
  }
  cmdSetRallyPoint(side, command, reason) {
    const building = this.ownedEntity(side, command.buildingId, ["building"]);
    const x = Number(command.x);
    const y = Number(command.y);
    if (!Number.isFinite(x) || !Number.isFinite(y)) throw new CommandError("INVALID_COMMAND", "Navedi koordinato zbirnega mesta.");
    building.rally = { x, y };
    return { buildingId: building.id };
  }
  /**
   * Sends free workers to a damaged building. The workers mend it as long
   * as they are there: a building that was hurt in a fight can be saved.
   */
  cmdRepair(side, command, reason) {
    const building = this.ownedEntity(side, command.buildingId, ["building"]);
    if (!building.finished) throw new CommandError("INVALID_TARGET", "Gradbi\u0161\u010De \u0161e ni dokon\u010Dano.");
    if (building.hp >= building.maxHp) throw new CommandError("INVALID_TARGET", "Stavba ni po\u0161kodovana.");
    const workers = this.workersOf(side).filter((w) => (w.task === "idle" || w.task === "repair") && (!w.targetBuildingId || w.targetBuildingId === building.id)).sort((a, b) => Math.hypot(a.x - building.x, a.y - building.y) - Math.hypot(b.x - building.x, b.y - building.y));
    let assigned = 0;
    for (const worker of workers) {
      if (assigned >= 3) break;
      worker.task = "repair";
      worker.targetBuildingId = building.id;
      worker.state = "idle";
      worker.path = null;
      assigned++;
    }
    if (!assigned) throw new CommandError("NO_WORKERS", "Ni prostih delavcev za popravilo.");
    this.pushEvent("repair_started", `Popravilo: ${BUILDINGS[building.type].local}`, {
      side,
      x: building.x,
      y: building.y,
      entities: [building.id],
      importance: 1,
      reason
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
      for (const [key2, value] of Object.entries(building.required || {})) {
        const amount = Math.floor((value || 0) * DEMOLISH_REFUND);
        if (amount > 0) refund[key2] = amount;
      }
    }
    if (queue) {
      for (const entry of building.queue || []) {
        for (const [key2, value] of Object.entries(entry.cost || {})) {
          refund[key2] = (refund[key2] || 0) + Math.floor(value);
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
    for (const [key2, amount] of Object.entries(amounts)) {
      depot.stock[key2] = (depot.stock[key2] || 0) + amount;
    }
    this.markDirty(depot);
  }
  /**
   * Removes a building and gives half of the paid price back. A building
   * that was never finished is simply cancelled.
   */
  cmdDemolish(side, command, reason) {
    const building = this.ownedEntity(side, command.buildingId, ["building"]);
    if (building.capital) throw new CommandError("INVALID_TARGET", "Mestnega sredi\u0161\u010Da ni mogo\u010De razstaviti.");
    const refund = this.refundPaidBuilding(side, building);
    this.entities.delete(building.id);
    this.markRemoved(building.id);
    this.pendingBuilds.delete(building.id);
    this.markBuildingFootprint(building, false);
    for (const worker of this.workersOf(side)) {
      if (worker.targetBuildingId !== building.id) continue;
      worker.state = "idle";
      worker.task = "idle";
      worker.targetBuildingId = null;
      worker.path = null;
    }
    this.pushEvent("building_demolished", `Razstavljeno: ${BUILDINGS[building.type].local}`, {
      side,
      x: building.x,
      y: building.y,
      entities: [building.id],
      importance: 2,
      reason
    });
    return { buildingId: building.id, refund };
  }
  /** The depot of a side that is closest to a point. */
  nearestDepot(side, x, y) {
    let best = null;
    let bestDistance = Infinity;
    for (const depot of this.depotsOf(side)) {
      const d = Math.hypot(depot.x - x, depot.y - y);
      if (d < bestDistance) {
        bestDistance = d;
        best = depot;
      }
    }
    return best;
  }
  cmdCancelOrder(side, command, reason) {
    const units = this.collectUnits(side, command.unitIds);
    for (const unit of units) {
      unit.order = null;
      unit.path = null;
      unit.targetId = null;
      unit.state = "idle";
    }
    return { unitIds: units.map((u) => u.id) };
  }
  // --------------------------------------------------------------- lifecycle
  join(side, name, at = nowMs()) {
    const player = this.players[side];
    if (player.kicked) throw new CommandError("PLAYER_KICKED", "Agent je bil izklju\u010Den zaradi nedejavnosti.");
    player.connected = true;
    player.name = String(name || player.name).slice(0, 40);
    if (this.status === "running") player.lastActionAt = this.simTime;
    this.pushEvent("player_joined", `${player.name} se je pridru\u017Eil`, { side, importance: 3 });
  }
  start(at = nowMs()) {
    if (this.status !== "waiting") throw new CommandError("ALREADY_STARTED", "Igra je \u017Ee za\u010Deta.");
    if (!this.players.blue.connected || !this.players.red.connected) {
      throw new CommandError("NOT_READY", "Po\u010Dakaj, da se pove\u017Eeta oba agenta.");
    }
    this.status = "running";
    this.startedAt = at;
    this.lastTick = at;
    this.lastCallAt = at;
    this.players.blue.lastActionAt = this.simTime;
    this.players.red.lastActionAt = this.simTime;
    this.pushEvent("match_started", "Organizator je za\u010Del bitko!", { importance: 8 });
  }
  // ------------------------------------------------------------- observation
  /** Public snapshot used by the client. Perspective null means spectator. */
  observe(perspective = null) {
    const settlements = [...this.settlements.values()].map((s) => ({
      id: s.id,
      name: s.name,
      local: s.local,
      x: s.x,
      y: s.y,
      owner: s.owner,
      capital: s.capital,
      tier: s.tier,
      coast: s.coast,
      captureProgress: s.captureProgress,
      pop: this.settlementPop(s.id)
    }));
    const entities = [];
    for (const e of this.entities.values()) {
      if (e.kind === "node" && e.amount >= e.maxAmount) continue;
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
        blue: this.serializePlayer("blue"),
        red: this.serializePlayer("red")
      },
      settlements,
      entities,
      events: this.events.slice(-120),
      stats: this.stats,
      perspective
    };
  }
  settlementPop(id) {
    let pop = 0;
    for (const e of this.entities.values()) {
      if (e.kind === "worker" && e.homeSettlement === id) pop += 1;
      else if (e.kind === "unit" && e.settlementId === id) pop += UNIT_TYPES[e.type].pop || 0;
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
      idleRemainingMs: Math.max(0, MATCH_RULES.idleLimitMs - (this.simTime - player.lastActionAt) * 1e3),
      stock,
      population: this.population(side),
      populationCap: this.populationCap(side),
      army: this.armyCount(side),
      workers: this.workersOf(side).length,
      ships: this.unitsOf(side).filter((e) => e.kind === "ship").length,
      settlements: this.settlementsOf(side).length,
      research: { current: player.research.current, done: player.research.done.slice() },
      accepted: player.accepted,
      rejected: player.rejected
    };
  }
  armyCount(side) {
    let count = 0;
    for (const e of this.entities.values()) {
      if (e.owner === side && e.kind === "unit") count += 1;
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
      maxHp: Math.round((e.maxHp || 0) * 10) / 10
    };
    if (e.kind === "worker") {
      base.state = e.state;
      base.task = e.task;
      base.carry = e.carry ? { type: e.carry.type, amount: Math.round(e.carry.amount * 10) / 10 } : null;
      base.facing = Math.round((e.facing || 0) * 100) / 100;
      base.homeSettlement = e.homeSettlement;
    } else if (e.kind === "unit" || e.kind === "ship") {
      base.state = e.state;
      base.facing = Math.round((e.facing || 0) * 100) / 100;
      base.groupId = e.groupId;
      base.formation = e.formation;
      base.targetId = e.targetId;
      if (e.kind === "ship") {
        base.cargo = e.cargo.slice();
        base.cargoCapacity = e.cargoCapacity;
      }
    } else if (e.kind === "building") {
      base.finished = e.finished;
      base.phase = e.phase;
      base.progress = Math.round((e.progress || 0) * 100) / 100;
      base.settlementId = e.settlementId;
      base.capital = e.capital;
      if (e.stock) {
        base.stock = {
          wood: Math.floor(e.stock.wood),
          stone: Math.floor(e.stock.stone),
          food: Math.floor(e.stock.food),
          gold: Math.floor(e.stock.gold),
          iron: Math.floor(e.stock.iron)
        };
      }
      base.queue = e.queue.map((q) => ({ type: q.type, progress: Math.round((q.progress || 0) * 100) / 100 }));
      base.type = e.type;
    } else if (e.kind === "projectile") {
      base.type = e.type;
    } else if (e.kind === "node") {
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
};
function tierForBuilding(type) {
  const def = BUILDINGS[type];
  if (!def) return 0;
  const order = ["house", "warehouse", "farm", "quarry", "mine", "market", "barracks", "archery_range", "stable", "workshop", "tower", "port", "shipyard", "temple"];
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

// shared/serialize.js
var ENTITY_FIELDS_SKIP = /* @__PURE__ */ new Set(["hash"]);
function copyData(value) {
  if (Array.isArray(value)) return value.map(copyData);
  if (value && typeof value === "object") {
    const out = {};
    for (const [key2, item] of Object.entries(value)) out[key2] = copyData(item);
    return out;
  }
  return value;
}
function serializeMatch(match) {
  const entities = [];
  for (const e of match.entities.values()) {
    const copy = copyData(e);
    for (const key2 of ENTITY_FIELDS_SKIP) delete copy[key2];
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
    commands: match.commands.slice(-500)
  };
}
function deserializeMatch(data) {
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
    if (copy.kind === "node") {
      copy.harvesters = 0;
    }
    match.entities.set(copy.id, copy);
    if (copy.kind === "building" && !copy.finished) match.pendingBuilds.add(copy.id);
  }
  match.settlements.clear();
  for (const s of data.settlements) match.settlements.set(s.id, { ...s });
  match.groups.clear();
  for (const g of data.groups) match.groups.set(g.id, { ...g });
  match.nav.blocked.fill(0);
  match.nav.doorway.fill(0);
  match.nav.road.fill(0);
  for (const e of match.entities.values()) {
    if (e.kind !== "building") continue;
    match.markBuildingFootprint(e, e.finished);
  }
  match.rebuildHash();
  return match;
}

// shared/match-service.js
function randomSecret(bytes = 24) {
  const buffer = new Uint8Array(bytes);
  if (typeof crypto !== "undefined" && crypto.getRandomValues) crypto.getRandomValues(buffer);
  else for (let i = 0; i < bytes; i++) buffer[i] = Math.floor(Math.random() * 256);
  return Array.from(buffer, (b) => b.toString(16).padStart(2, "0")).join("");
}
async function hashSecret(text) {
  if (typeof crypto !== "undefined" && crypto.subtle) {
    const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
    return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
  }
  let h = 2166136261 >>> 0;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return (h >>> 0).toString(16).padStart(8, "0");
}
var MemoryStore = class {
  constructor() {
    this.rows = /* @__PURE__ */ new Map();
  }
  async read(id) {
    return this.rows.get(id) || null;
  }
  async write(id, data) {
    this.rows.set(id, data);
    return true;
  }
  async currentId() {
    let latest = null;
    for (const [id, row] of this.rows) if (!latest || row.createdAt > latest.createdAt) latest = { id, createdAt: row.createdAt };
    return latest ? latest.id : null;
  }
  async list(limit = 20) {
    return [...this.rows.values()].sort((a, b) => b.createdAt - a.createdAt).slice(0, limit).map((row) => ({
      id: row.id,
      status: row.status,
      winner: row.winner,
      createdAt: row.createdAt,
      startedAt: row.startedAt,
      seed: row.seed,
      players: row.players
    }));
  }
};
var MatchService = class {
  constructor(store = new MemoryStore()) {
    this.store = store;
    this.cache = /* @__PURE__ */ new Map();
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
      red: await hashSecret(red)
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
      case "create": {
        const created = await this.createMatch(body);
        return { ok: true, ...created };
      }
      case "current": {
        const id = await this.currentMatchId();
        return { ok: true, id };
      }
      case "list": {
        const matches = await this.listMatches(body.limit || 20);
        return { ok: true, matches };
      }
      case "join": {
        const match = await this.requireMatch(body.id);
        const side = body.side;
        if (side !== "blue" && side !== "red") throw new CommandError("INVALID_SIDE", "Neveljavna stran.");
        if (!body.token || await hashSecret(String(body.token)) !== match.tokens[side]) {
          throw new CommandError("INVALID_TOKEN", "Neveljavna zasebna povezava.");
        }
        match.join(side, body.name);
        await this.advance(match);
        return { ok: true, side, status: match.status };
      }
      case "start": {
        const match = await this.requireMatch(body.id);
        if (!body.token || await hashSecret(String(body.token)) !== match.tokens.owner) {
          throw new CommandError("NOT_ORGANIZER", "Samo organizator lahko za\u010Dne tekmo.");
        }
        match.start(Date.now());
        await this.advance(match);
        return { ok: true, status: match.status };
      }
      case "act": {
        const match = await this.requireMatch(body.id);
        const side = body.side;
        if (side !== "blue" && side !== "red") throw new CommandError("INVALID_SIDE", "Neveljavna stran.");
        if (!body.token || await hashSecret(String(body.token)) !== match.tokens[side]) {
          throw new CommandError("INVALID_TOKEN", "Neveljavna zasebna povezava.");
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
      case "state": {
        const match = await this.requireMatch(body.id);
        await this.advance(match);
        const perspective = body.perspective === "blue" || body.perspective === "red" ? body.perspective : null;
        return {
          ok: true,
          state: match.observe(perspective),
          rules: {
            idleLimitMs: MATCH_RULES.idleLimitMs,
            reasonMin: MATCH_RULES.reasonMin,
            reasonMax: MATCH_RULES.reasonMax,
            rateLimit: MATCH_RULES.rateLimit,
            rateWindowMs: MATCH_RULES.rateWindowMs
          }
        };
      }
      case "replay": {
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
            stats: match.stats
          }
        };
      }
      default:
        throw new CommandError("UNKNOWN_OP", `Neznana zahteva: ${op}`);
    }
  }
  async requireMatch(id) {
    if (typeof id !== "string" || !id) throw new CommandError("MISSING_ID", "Manjka ID tekme.");
    const match = await this.load(id);
    if (!match) throw new CommandError("NO_SUCH_MATCH", "Tekma ne obstaja.");
    return match;
  }
};

// edge/store-supabase.ts
var url = Deno.env.get("SUPABASE_URL");
var key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
async function rpc(name, body) {
  const response = await fetch(`${url}/rest/v1/rpc/${name}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", apikey: key, Authorization: `Bearer ${key}` },
    body: JSON.stringify(body)
  });
  if (!response.ok) throw new Error(`database error ${response.status}`);
  const text = await response.text();
  if (!text) return null;
  return JSON.parse(text);
}
var SupabaseStore = class {
  async read(id) {
    const row = await rpc("goa_live_read", { p_id: id });
    return row ? row.data : null;
  }
  async write(id, data) {
    const existing = await rpc("goa_live_read", { p_id: id });
    if (!existing) {
      await rpc("goa_live_create", { p_id: id, p_data: data });
      return true;
    }
    for (let attempt = 0; attempt < 6; attempt++) {
      const row = await rpc("goa_live_read", { p_id: id });
      if (!row) break;
      const ok = await rpc("goa_live_cas", { p_id: id, p_version: row.version, p_data: data });
      if (ok) return true;
    }
    return false;
  }
  async currentId() {
    return await rpc("goa_live_current", {});
  }
  async list(limit = 20) {
    const rows = await rpc("goa_live_list", { p_limit: limit });
    return Array.isArray(rows) ? rows : [];
  }
};

// edge/main.ts
var cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS"
};
var service = new MatchService(new SupabaseStore());
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  try {
    if (req.method !== "POST") throw new CommandError("METHOD_NOT_ALLOWED", "Uporabi POST.");
    const body = await req.json();
    const result = await service.handle(body.op, body);
    return Response.json(result, { headers: cors });
  } catch (error) {
    const code = error instanceof CommandError ? error.code : "SERVER_ERROR";
    const message = error instanceof Error ? error.message : "Napaka stre\u017Enika.";
    return Response.json({ ok: false, code, error: message }, { status: 400, headers: cors });
  }
});
