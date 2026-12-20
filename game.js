'use strict';
/* ============================================================
   GAME OF AGENTS — Grčija (2D RTS, AI vs AI)
   - Dva vgrajena bota igrata samodejno (spectator / v živo).
   - Zunanji AI agent se poveže preko povezave (?side=blue&name=...)
     in pošilja akcije samo preko window.GAME.act() / postMessage.
   - Varnost: prepovedana koda/loops, obvezen razlog, idle = izgon.
   ============================================================ */

// ---------- PODATKI ----------
const UNIT = {
  hoplite: {name:'Hoplit', icon:'🛡️', hp:100, atk:12, def:10, speed:0.055, cost:{gold:20,food:15},  trainTime:6,  range:'melee'},
  archer:  {name:'Lokostrelec', icon:'🏹', hp:60,  atk:16, def:4,  speed:0.06,  cost:{gold:15,food:10},  trainTime:5,  range:'ranged'},
  cavalry: {name:'Konjenik', icon:'🐴', hp:140, atk:20, def:8,  speed:0.11,  cost:{gold:35,food:25},  trainTime:9,  range:'melee'},
  catapult:{name:'Katapult', icon:'🎯', hp:80,  atk:35, def:3,  speed:0.03,  cost:{gold:50,wood:20},  trainTime:12, range:'siege'},
};
const BUILDING = {
  farm:     {name:'Farma', icon:'🌾', cost:{wood:30,food:20}, time:8,  desc:'+3 🍞/s'},
  mine:     {name:'Rudnik', icon:'⛏️', cost:{wood:40,stone:20}, time:10, desc:'+2 🪙 +1 🪨/s'},
  barracks: {name:'Vojašnica', icon:'⚔️', cost:{wood:60,stone:30}, time:12, desc:'odklene hoplite'},
  stable:   {name:'Hlev', icon:'🐴', cost:{wood:50,stone:20}, time:12, desc:'odklene konjenike'},
  archery:  {name:'Lokostrelstvo', icon:'🏹', cost:{wood:50}, time:10, desc:'odklene lokostrelce'},
  tower:    {name:'Stolp', icon:'🗼', cost:{stone:40}, time:10, desc:'+obramba'},
  market:   {name:'Tržnica', icon:'🏪', cost:{wood:40,gold:10}, time:9, desc:'+1 🪙/s, +1 🪵/s'},
  temple:   {name:'Tempelj', icon:'🏛️', cost:{stone:80,gold:30}, time:14, desc:'+morala, hitrejše treniranje'},
};
// Realna Grčija — približne zemljepisne lege (x,y na 1000x720 platnu)
const VILLAGE_DEFS = [
  {id:'athens',     name:'Atene',       x:545, y:445, owner:'blue', capital:true},
  {id:'sparta',     name:'Šparta',      x:440, y:535, owner:'red',  capital:true},
  {id:'thessaloniki',name:'Solun',      x:500, y:150, owner:'neutral'},
  {id:'patras',     name:'Patras',      x:385, y:395, owner:'neutral'},
  {id:'heraklion',  name:'Heraklion',   x:500, y:635, owner:'neutral'},
  {id:'rhodes',     name:'Rodos',       x:720, y:575, owner:'neutral'},
  {id:'corfu',      name:'Krfs',        x:295, y:185, owner:'neutral'},
  {id:'ioannina',   name:'Janina',      x:365, y:230, owner:'neutral'},
  {id:'larissa',    name:'Larisa',      x:480, y:265, owner:'neutral'},
  {id:'volos',      name:'Volos',       x:560, y:285, owner:'neutral'},
  {id:'kalamata',   name:'Kalamata',    x:405, y:595, owner:'neutral'},
  {id:'corinth',    name:'Korint',      x:475, y:470, owner:'neutral'},
  {id:'chania',     name:'Hanija',      x:385, y:640, owner:'neutral'},
  {id:'mytilene',   name:'Mitilene',    x:655, y:330, owner:'neutral'},
  {id:'kos',        name:'Kos',         x:675, y:545, owner:'neutral'},
  {id:'zakynthos',  name:'Zakintos',    x:320, y:355, owner:'neutral'},
];
const EDGES = [
  ['athens','corinth'],['athens','volos'],['athens','larissa'],['athens','sparta'],
  ['sparta','corinth'],['sparta','kalamata'],['sparta','patras'],
  ['corinth','patras'],['patras','zakynthos'],['patras','ioannina'],
  ['ioannina','corfu'],['ioannina','larissa'],['larissa','thessaloniki'],['larissa','volos'],
  ['thessaloniki','volos'],['thessaloniki','mytilene'],['volos','mytilene'],
  ['mytilene','kos'],['kos','rhodes'],['rhodes','heraklion'],['heraklion','chania'],
  ['chania','kalamata'],['kalamata','sparta'],['athens','kos'],
];
const NEIGHBORS = {}; EDGES.forEach(([a,b])=>{(NEIGHBORS[a]=NEIGHBORS[a]||[]).push(b);(NEIGHBORS[b]=NEIGHBORS[b]||[]).push(a);});

// Grška kopenska masa (poenostavljen, a prepoznaven obris)
const GREECE_PATH = [
  [300,120],[360,95],[430,105],[500,110],[560,150],[590,210],[575,270],[600,320],[640,360],
  [620,410],[580,430],[560,470],[540,520],[520,560],[500,600],[470,610],[440,590],[420,560],
  [400,600],[380,640],[360,620],[350,560],[330,520],[300,480],[280,420],[270,360],[260,300],[275,220],[290,160]
];
const CRETE = [[340,625],[420,615],[520,620],[560,640],[520,660],[420,660],[350,650]];
const MOUNTAINS = [[420,300],[460,330],[400,360],[500,380],[450,420],[380,450],[520,250],[430,200],[480,500],[410,520]];
const FORESTS = [[350,280],[520,200],[580,350],[420,480],[300,320],[600,280],[460,580],[380,540]];

// ---------- STANJE ----------
let S;
function newState(){
  return {
    time:0, speed:1, paused:false, winner:null, turn:0, squadSeq:0,
    selected:null, attackMode:false, sound:true,
    sides:{
      blue:{key:'blue', name:'Atene', color:'#3b82f6', capital:'athens', res:{gold:120,food:120,wood:100,stone:60},
            bot:true, personality:'balanced', agentName:null, lastAction:Date.now(), lastActCount:0, actWindow:Date.now(), kicks:0},
      red:{key:'red', name:'Šparta', color:'#ef4444', capital:'sparta', res:{gold:120,food:120,wood:100,stone:60},
            bot:true, personality:'aggressive', agentName:null, lastAction:Date.now(), lastActCount:0, actWindow:Date.now(), kicks:0},
    },
    villages: VILLAGE_DEFS.map(v=>({...v, hp:100, maxHp:100, level:1,
      buildings:{townhall:1, farm: v.capital?1:0, mine:0, barracks: v.capital?1:0, stable:0, archery:0, tower:0, market:0, temple:0},
      queue:[], garrison:{hoplite: v.capital?12:4, archer: v.capital?4:0, cavalry:0, catapult:0},
      buildQueue:[], pop: v.capital?50:20})),
    squads:[], particles:[], log:[],
  };
}
const V = id => S.villages.find(v=>v.id===id);
const sideVillages = k => S.villages.filter(v=>v.owner===k);
const armyPower = g => Object.entries(g).reduce((s,[t,c])=>s + c*(UNIT[t].atk+UNIT[t].def),0);

// ---------- DNEVNIK ----------
function escapeHTML(value){ return String(value).replace(/[&<>"']/g, ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch])); }
function log(msg, cls=''){
  S.log.unshift({t:S.time, msg, cls});
  if(S.log.length>80) S.log.pop();
  renderLog();
}
function renderLog(){
  const el=document.getElementById('log'); if(!el) return;
  el.innerHTML = S.log.map(l=>`<div class="${l.cls}">[${fmtTime(l.t)}] ${l.msg}</div>`).join('');
}
function fmtTime(s){ const m=Math.floor(s/60), ss=Math.floor(s%60); return `${String(m).padStart(2,'0')}:${String(ss).padStart(2,'0')}`; }
function toast(msg){
  const t=document.getElementById('toast'); t.textContent=msg; t.classList.remove('hidden');
  clearTimeout(t._h); t._h=setTimeout(()=>t.classList.add('hidden'),2600);
}
function beep(freq=440, dur=0.08){
  if(!S.sound) return;
  try{ const ctx=beep._c||(beep._c=new (window.AudioContext||window.webkitAudioContext)());
    const o=ctx.createOscillator(), g=ctx.createGain(); o.frequency.value=freq; g.gain.value=0.05;
    o.connect(g); g.connect(ctx.destination); o.start(); o.stop(ctx.currentTime+dur);}catch(e){}
}

// ---------- EKONOMIJA / GRADNJA / TRENIRANJE ----------
function canAfford(side, cost){ return Object.entries(cost).every(([k,v])=>side.res[k]>=v); }
function pay(side, cost){ Object.entries(cost).forEach(([k,v])=>side.res[k]-=v); }

function doBuild(sideKey, villageId, building, reason){
  const side=S.sides[sideKey], v=V(villageId);
  if(!v || v.owner!==sideKey) return fail(sideKey,`Gradnja: ${villageId} ni tvoja vas.`);
  if(v.buildings[building]>=2) return fail(sideKey,`Gradnja: ${BUILDING[building].name} že max (2).`);
  if(!canAfford(side, BUILDING[building].cost)) return fail(sideKey,`Gradnja: ni dovolj virov za ${BUILDING[building].name}.`);
  pay(side, BUILDING[building].cost);
  v.buildQueue.push({building, left:BUILDING[building].time});
  log(`🔵🔴 <b>${side.name}</b> gradi <b>${BUILDING[building].icon} ${BUILDING[building].name}</b> v ${v.name}. Razlog: ${escapeHTML(reason||'—')}`, sideKey==='blue'?'b':'r');
  return true;
}
function doTrain(sideKey, villageId, unitType, reason){
  const side=S.sides[sideKey], v=V(villageId);
  if(!v || v.owner!==sideKey) return fail(sideKey,`Treniranje: ${villageId} ni tvoja vas.`);
  const need = {hoplite:'barracks', archer:'archery', cavalry:'stable', catapult:'barracks'}[unitType];
  if(v.buildings[need]<1) return fail(sideKey,`Treniranje: za ${UNIT[unitType].name} potrebuješ ${BUILDING[need].name} v ${v.name}.`);
  if(!canAfford(side, UNIT[unitType].cost)) return fail(sideKey,`Treniranje: ni dovolj virov za ${UNIT[unitType].name}.`);
  pay(side, UNIT[unitType].cost);
  const speedUp = v.buildings.temple>0 ? 0.7 : 1;
  v.queue.push({unitType, left: UNIT[unitType].trainTime*speedUp});
  log(`🪖 <b>${side.name}</b> trenira <b>${UNIT[unitType].icon} ${UNIT[unitType].name}</b> v ${v.name}. Razlog: ${escapeHTML(reason||'—')}`, sideKey==='blue'?'b':'r');
  return true;
}
function doAttack(sideKey, fromId, toId, unitType, count, reason){
  const side=S.sides[sideKey], from=V(fromId), to=V(toId);
  if(!from || !to) return fail(sideKey,'Napad: neveljavni vasi.');
  if(from.owner!==sideKey) return fail(sideKey,`Napad: ${from.name} ni tvoja.`);
  if(fromId===toId) return fail(sideKey,'Napad: ne moreš napasti same sebe.');
  if(!(NEIGHBORS[fromId]||[]).includes(toId)) return fail(sideKey,`Napad: ${from.name} → ${to.name} ni neposredna pot. Najprej premakni vojsko bližje.`);
  const types = unitType==='all' ? Object.keys(UNIT) : [unitType];
  let sent=[];
  types.forEach(t=>{
    const avail = from.garrison[t]||0;
    const n = Math.min(avail, count===999?avail:count);
    if(n>0){ from.garrison[t]-=n; sent.push({type:t,count:n}); }
  });
  if(!sent.length) return fail(sideKey,`Napad: v ${from.name} ni vojakov za pošiljanje.`);
  sent.forEach(s=>{
    S.squads.push({id:++S.squadSeq, side:sideKey, type:s.type, count:s.count, from:fromId, to:toId, progress:0, speed:UNIT[s.type].speed});
  });
  log(`⚔️ <b>${side.name}</b> pošlje vojsko iz <b>${from.name}</b> → <b>${to.name}</b> (${sent.map(s=>UNIT[s.type].icon+'×'+s.count).join(' ')}). Razlog: ${escapeHTML(reason||'—')}`, sideKey==='blue'?'b':'r');
  beep(300,0.12);
  return true;
}
function fail(sideKey, msg){ log(`⛔ ${msg}`,'sys'); if(sideKey) toast(msg); return false; }

// ---------- BOJ ----------
function resolveBattle(squad){
  const target=V(squad.to), atkSide=S.sides[squad.side];
  const defSideKey = target.owner;
  // napad na svojo vas = okrepitev
  if(defSideKey===squad.side){
    target.garrison[squad.type]+=squad.count;
    log(`🕊️ ${atkSide.name}: okrepitev +${squad.count} ${UNIT[squad.type].name} v ${target.name}.`,'good');
    return;
  }
  const defGarrison = target.garrison;
  const defPower = armyPower(defGarrison) + target.buildings.tower*40 + target.buildings.townhall*30;
  const atkPower = squad.count*(UNIT[squad.type].atk+UNIT[squad.type].def) * (0.85+Math.random()*0.3);
  const isSiege = squad.type==='catapult';
  const dmgToVillage = isSiege ? squad.count*3 : squad.count*0.6;
  spawnParticles(target.x, target.y, defSideKey==='neutral'?'#fbbf24':'#f87171', 22);
  beep(180,0.2);

  if(atkPower >= defPower){
    // napadalec zmaga
    const losses = Math.floor(squad.count * (defPower/Math.max(atkPower,1)) * 0.6);
    const survivors = Math.max(1, squad.count - losses);
    const prevOwner = target.owner;
    target.owner = squad.side;
    target.garrison = {hoplite:0,archer:0,cavalry:0,catapult:0};
    target.garrison[squad.type]=survivors;
    target.hp = Math.max(30, target.hp - dmgToVillage);
    log(`💥 <b>${atkSide.name}</b> osvoji <b>${target.name}</b>! (preživi ${survivors}/${squad.count} ${UNIT[squad.type].name})`, squad.side==='blue'?'b':'r');
    if(target.capital && prevOwner!=='neutral' && prevOwner!==squad.side){
      log(`👑 <b>${atkSide.name}</b> je osvojil prestolnico nasprotnika!`,'sys');
    }
    checkWin();
  } else {
    // branilec zmaga
    const defLossRatio = Math.min(0.7, atkPower/Math.max(defPower,1)*0.5);
    Object.keys(defGarrison).forEach(t=>{ defGarrison[t]=Math.max(0, Math.floor(defGarrison[t]*(1-defLossRatio))); });
    target.hp = Math.max(20, target.hp - dmgToVillage*0.4);
    log(`🛡️ <b>${target.name}</b> odbije napad! Vojska ${atkSide.name} je uničena (${squad.count} ${UNIT[squad.type].name}).`, 'sys');
  }
}
function checkWin(){
  if(S.winner) return;
  const blue = sideVillages('blue').length, red = sideVillages('red').length;
  const blueCap = V('athens').owner==='blue', redCap = V('sparta').owner==='red';
  if(!blueCap || red===0) return endGame('red','Šparta je osvojila Atene in uničila modro kraljestvo!');
  if(!redCap || blue===0) return endGame('blue','Atene so osvojile Šparto in uničile rdeče kraljestvo!');
}
function endGame(winnerKey, text){
  S.winner=winnerKey;
  const w=S.sides[winnerKey];
  document.getElementById('winnerTitle').textContent = winnerKey==='blue' ? '🔵🏆 ATENE ZMAGAJO!' : '🔴🏆 ŠPARTA ZMAGA!';
  document.getElementById('winnerText').textContent = text + ` Čas: ${fmtTime(S.time)} · Krogov: ${S.turn}`;
  document.getElementById('winnerOverlay').classList.remove('hidden');
  log(`🏆 <b>${w.name}</b> ZMAGA! ${text}`,'sys');
  beep(660,0.4);
}

// ---------- BOT AI (igra kot pravi igralec) ----------
function botThink(sideKey){
  if(S.winner) return;
  const side=S.sides[sideKey];
  const mine=sideVillages(sideKey);
  if(!mine.length) return;
  const P = side.personality;
  const rich = mine.slice().sort((a,b)=>armyPower(b.garrison)-armyPower(a.garrison))[0];
  const capital = V(side.capital);

  // 1) EKONOMIJA — če manjka hrana/zlato, zgradi farmo/rudnik
  if(side.res.food < 60 && capital.buildings.farm<2 && canAfford(side,BUILDING.farm.cost))
    return doBuild(sideKey, capital.id,'farm','zmanjkalo hrane za vojsko');
  if(side.res.gold < 50 && capital.buildings.mine<1 && canAfford(side,BUILDING.mine.cost))
    return doBuild(sideKey, capital.id,'mine','potrebujem zlato za orožje');

  // 2) VOJAŠKE ZGRADBE po prioriteti osebnosti
  const buildOrder = P==='aggressive'
    ? ['barracks','stable','tower','archery','market','temple']
    : P==='defensive'
    ? ['tower','barracks','archery','stable','market','temple']
    : ['barracks','farm','archery','stable','mine','market','tower','temple'];
  for(const b of buildOrder){
    if(capital.buildings[b]<1 && canAfford(side,BUILDING[b].cost) && capital.buildQueue.length<2)
      return doBuild(sideKey, capital.id, b, `vojaška infrastruktura (${P} strategija)`);
  }
  // širi zgradbe v druge vasi
  for(const v of mine){
    if(v.buildings.farm<1 && side.res.food<80 && canAfford(side,BUILDING.farm.cost)) return doBuild(sideKey,v.id,'farm','lokalna pridelava hrane');
    if(v.buildings.tower<1 && P==='defensive' && canAfford(side,BUILDING.tower.cost)) return doBuild(sideKey,v.id,'tower','obramba meje');
  }

  // 3) TRENIRANJE — uravnotežena vojska
  const trainOrder = P==='aggressive' ? ['cavalry','hoplite','archer','catapult']
                   : P==='defensive'  ? ['archer','hoplite','catapult','cavalry']
                   : ['hoplite','archer','cavalry','catapult'];
  for(const t of trainOrder){
    const need={hoplite:'barracks',archer:'archery',cavalry:'stable',catapult:'barracks'}[t];
    if(capital.buildings[need]>=1 && capital.queue.length<3 && canAfford(side,UNIT[t].cost) && side.res.food>UNIT[t].cost.food+20)
      return doTrain(sideKey, capital.id, t, `krepim vojsko (${P})`);
  }

  // 4) NAPAD — najšibkejši sosed, ki ga zmoremo premagati
  const threshold = P==='aggressive'?0.7 : P==='defensive'?1.3 : 1.0;
  let best=null;
  for(const v of mine){
    for(const nid of (NEIGHBORS[v.id]||[])){
      const t=V(nid); if(t.owner===sideKey) continue;
      const myPow = armyPower(v.garrison);
      const defPow = armyPower(t.garrison)+t.buildings.tower*40;
      if(myPow > defPow*threshold && myPow>80){
        if(!best || defPow < best.defPow) best={from:v.id,to:nid,defPow};
      }
    }
  }
  if(best){
    const from=V(best.from);
    const strongest = Object.entries(from.garrison).sort((a,b)=>b[1]-a[1])[0];
    if(strongest && strongest[1]>=5)
      return doAttack(sideKey, best.from, best.to, strongest[0], 999, `sosed ${V(best.to).name} je šibkejši — ${P} napad`);
  }
  // 5) ŠIRITEV — če ni napada, pošlji izvidnico v nevtralno vas
  for(const v of mine){
    for(const nid of (NEIGHBORS[v.id]||[])){
      const t=V(nid);
      if(t.owner==='neutral' && armyPower(v.garrison)>50)
        return doAttack(sideKey, v.id, nid, 'hoplite', 10, 'širitev ozemlja proti nevtralni vasi');
    }
  }
}

// ---------- TICK ----------
function tick(){
  if(S.paused || S.winner) return;
  S.time++; S.turn++;
  // ekonomija
  for(const v of S.villages){
    if(v.owner==='neutral') continue;
    const side=S.sides[v.owner];
    side.res.food  += v.buildings.farm*3 + 1;
    side.res.gold  += v.buildings.mine*2 + v.buildings.market*1 + 1;
    side.res.stone += v.buildings.mine*1;
    side.res.wood  += v.buildings.market*1 + 1;
    // gradnja
    if(v.buildQueue.length){ v.buildQueue[0].left--; if(v.buildQueue[0].left<=0){ v.buildings[v.buildQueue[0].building]++; log(`🏗️ ${v.name}: zgrajena ${BUILDING[v.buildQueue[0].building].icon} ${BUILDING[v.buildQueue[0].building].name}!`,'good'); v.buildQueue.shift(); } }
    // treniranje
    if(v.queue.length){ v.queue[0].left--; if(v.queue[0].left<=0){ v.garrison[v.queue[0].unitType]++; log(`🪖 ${v.name}: +1 ${UNIT[v.queue[0].unitType].icon} ${UNIT[v.queue[0].unitType].name}`,'good'); v.queue.shift(); } }
    // regeneracija
    v.hp=Math.min(v.maxHp, v.hp+0.3);
  }
  // premik eskadriljev
  for(let i=S.squads.length-1;i>=0;i--){
    const sq=S.squads[i]; sq.progress+=sq.speed*S.speed;
    if(sq.progress>=1){ S.squads.splice(i,1); resolveBattle(sq); }
  }
  // boti vs agenti
  if(S.time%3===0){
    if(S.sides.blue.bot) botThink('blue');
    if(S.sides.red.bot)  botThink('red');
  }
  // idle varnost za agente
  ['blue','red'].forEach(k=>{
    const side=S.sides[k];
    if(!side.bot){
      const idle=(Date.now()-side.lastAction)/1000;
      if(idle>60){ kickAgent(k); }
    }
  });
  updateHUD();
}
function kickAgent(k){
  const side=S.sides[k]; side.bot=true; side.agentName=null; side.kicks++;
  log(`🚪 Agent <b>${side.name}</b> je bil IZVRŽEN (idle > 60 s brez razmišljanja/akcije). Prevzame bot.`,'sys');
  toast(`Agent ${side.name} izvržen — idle!`);
  updateAgentUI(k);
}

// ---------- ZUNANJI AGENT: API + VARNOST ----------
const FORBIDDEN = [/for\s*\(/,/while\s*\(/,/function\s+\w+\s*\(/,/=>/,/import\s/,/require\(/,/<script/,/document\.cookie/,/localStorage/,/eval\s*\(/,/fetch\s*\(/];
function agentAct(sideKey, action){
  const side=Object.hasOwn(S.sides, sideKey) ? S.sides[sideKey] : null;
  if(!action || typeof action !== 'object' || Array.isArray(action)) return {ok:false, error:'Neveljavna akcija.'};
  if(!side || side.bot) return {ok:false, error:'Stran ni povezana kot agent. Najprej klikni "Poveži agenta".'};
  if(S.winner) return {ok:false, error:'Igra je končana.'};
  // anti-spam: max 5 akcij / 10 s
  const now=Date.now();
  if(now-side.actWindow>10000){ side.actWindow=now; side.lastActCount=0; }
  if(++side.lastActCount>5) return {ok:false, error:'Preveč akcij — upočasni in razmišljaj.'};
  // obvezen razlog + prepovedana koda
  const reason=typeof action.reason === 'string' ? action.reason.trim().slice(0, 500) : '';
  if(reason.length<8) return {ok:false, error:'ZAVRNJENO: vsaka akcija mora imeti razlog (min. 8 znakov). Razmišljaj kot igralec!'};
  const blob=JSON.stringify(action);
  if(FORBIDDEN.some(rx=>rx.test(blob))) return {ok:false, error:'ZAVRNJENO: prepovedana koda/loops/skripti. Igra se samo s klikom / GAME.act() akcijami.'};
  if(action.type==='build' && !Object.hasOwn(BUILDING, action.building)) return {ok:false, error:'Neveljavna zgradba.'};
  if(action.type==='train' && !Object.hasOwn(UNIT, action.unit)) return {ok:false, error:'Neveljavna enota.'};
  if(action.type==='attack' && ((!Object.hasOwn(UNIT, action.unit) && action.unit !== 'all') || !Number.isSafeInteger(action.count) || action.count < 1)) return {ok:false, error:'Neveljavna enota ali število.'};
  let ok=false;
  if(action.type==='build') ok=doBuild(sideKey, action.village, action.building, reason);
  else if(action.type==='train') ok=doTrain(sideKey, action.village, action.unit, reason);
  else if(action.type==='attack') ok=doAttack(sideKey, action.from, action.to, action.unit||'all', action.count||10, reason);
  else return {ok:false, error:'Neznana akcija. Dovoljene: build, train, attack.'};
  if(ok){ side.lastAction=now; updateAgentUI(sideKey); }
  return {ok, error: ok?null:'Akcija ni bila izvedljiva (preveri vire/vasi).'};
}
function connectAgent(sideKey, name){
  if(!Object.hasOwn(S.sides, sideKey)) return null;
  const side=S.sides[sideKey];
  side.bot=false; side.agentName=String(name||('Agent-'+sideKey)).slice(0, 60); side.lastAction=Date.now();
  log(`🔗 <b>${escapeHTML(side.agentName)}</b> se je povezal kot <b>${side.name}</b> agent! Bot je ustavljen. Agent mora zdaj misliti in igrati — odgovoriti sme šele, ko izgubi.`,'sys');
  toast(`${side.agentName} povezan (${side.name})`);
  updateAgentUI(sideKey);
  return agentLink(sideKey, side.agentName);
}
function agentLink(sideKey, name){
  const base = location.origin + location.pathname;
  return `${base}?side=${sideKey}&name=${encodeURIComponent(name||'')}&mode=agent`;
}
window.GAME = {
  getState(){ return JSON.parse(JSON.stringify({time:S.time, winner:S.winner,
    sides:Object.fromEntries(Object.entries(S.sides).map(([k,s])=>[k,{name:s.name,res:s.res,bot:s.bot,agent:s.agentName,villages:sideVillages(k).map(v=>v.id)}])),
    villages:S.villages.map(v=>({id:v.id,name:v.name,owner:v.owner,hp:Math.round(v.hp),buildings:v.buildings,garrison:v.garrison,queue:v.queue.length,buildQueue:v.buildQueue.length})),
    squads:S.squads.map(s=>({side:s.side,type:s.type,count:s.count,from:s.from,to:s.to,progress:Math.round(s.progress*100)/100})),
    neighbors:NEIGHBORS, units:UNIT, buildings:BUILDING })); },
  act(action){ const side = action.side || window._agentSide; if(!side) return {ok:false,error:'Ni strani. Uporabi ?side=blue ali ?side=red v povezavi.'}; return agentAct(side, action); },
  connect(side,name){ return connectAgent(side,name); },
};
// postMessage most (za browser agente / razširitve)
window.addEventListener('message', e=>{
  const d=e.data; if(!d || d.type!=='GAME_ACTION') return;
  const side = d.side || window._agentSide;
  if(!side) return;
  const res = agentAct(side, d.action||{});
  e.source && e.source.postMessage({type:'GAME_RESULT', ok:res.ok, error:res.error}, '*');
});

// ---------- RENDERING ----------
const cv=document.getElementById('game'), ctx=cv.getContext('2d');
function spawnParticles(x,y,color,n){ for(let i=0;i<n;i++) S.particles.push({x,y,vx:(Math.random()-0.5)*3,vy:(Math.random()-0.5)*3,life:30+Math.random()*30,color}); }
function draw(){
  ctx.clearRect(0,0,1000,720);
  // morje
  const sea=ctx.createLinearGradient(0,0,0,720); sea.addColorStop(0,'#0e3a5f'); sea.addColorStop(1,'#082a47');
  ctx.fillStyle=sea; ctx.fillRect(0,0,1000,720);
  ctx.fillStyle='rgba(255,255,255,.06)';
  for(let i=0;i<40;i++){ ctx.fillRect((i*97)%1000, (i*53)%720, 30, 2); }
  // kopno
  ctx.beginPath(); GREECE_PATH.forEach(([x,y],i)=> i?ctx.lineTo(x,y):ctx.moveTo(x,y)); ctx.closePath();
  ctx.fillStyle='#c9a86a'; ctx.fill(); ctx.strokeStyle='#8a6d3b'; ctx.lineWidth=3; ctx.stroke();
  ctx.beginPath(); CRETE.forEach(([x,y],i)=> i?ctx.lineTo(x,y):ctx.moveTo(x,y)); ctx.closePath();
  ctx.fillStyle='#c9a86a'; ctx.fill(); ctx.stroke();
  // gore + gozdovi
  ctx.font='18px serif';
  MOUNTAINS.forEach(([x,y])=>{ ctx.fillStyle='#8d7b5a'; ctx.beginPath(); ctx.moveTo(x-14,y+8); ctx.lineTo(x,y-14); ctx.lineTo(x+14,y+8); ctx.fill(); });
  FORESTS.forEach(([x,y])=>{ ctx.fillStyle='#3f7a3a'; ctx.beginPath(); ctx.arc(x,y,10,0,7); ctx.fill(); ctx.fillStyle='#5a3d2b'; ctx.fillRect(x-2,y+6,4,8); });
  // poti
  ctx.strokeStyle='rgba(90,61,43,.5)'; ctx.lineWidth=2; ctx.setLineDash([6,6]);
  EDGES.forEach(([a,b])=>{ const va=V(a),vb=V(b); ctx.beginPath(); ctx.moveTo(va.x,va.y); ctx.lineTo(vb.x,vb.y); ctx.stroke(); });
  ctx.setLineDash([]);
  // eskadrilji
  S.squads.forEach(sq=>{
    const a=V(sq.from), b=V(sq.to);
    const x=a.x+(b.x-a.x)*sq.progress, y=a.y+(b.y-a.y)*sq.progress + Math.sin(S.time*2+sq.id)*4;
    const col=S.sides[sq.side].color;
    ctx.fillStyle=col; ctx.beginPath(); ctx.arc(x,y,13,0,7); ctx.fill();
    ctx.font='15px serif'; ctx.textAlign='center'; ctx.textBaseline='middle';
    ctx.fillText(UNIT[sq.type].icon, x, y);
    ctx.fillStyle='#fff'; ctx.font='bold 10px sans-serif'; ctx.fillText('×'+sq.count, x, y+16);
  });
  // vasi
  S.villages.forEach(v=>{
    const col = v.owner==='neutral' ? '#9ca3af' : S.sides[v.owner].color;
    if(S.selected===v.id){ ctx.strokeStyle='#fbbf24'; ctx.lineWidth=3; ctx.beginPath(); ctx.arc(v.x,v.y,30,0,7); ctx.stroke(); }
    if(S.attackMode && S.selected && v.owner!==S.sides[S.selectedSide||'blue'].key){ ctx.strokeStyle='#ef4444'; ctx.setLineDash([4,4]); ctx.beginPath(); ctx.arc(v.x,v.y,26,0,7); ctx.stroke(); ctx.setLineDash([]); }
    // hiše
    ctx.fillStyle='#fff7e6'; ctx.strokeStyle=col; ctx.lineWidth=3;
    ctx.fillRect(v.x-12,v.y-6,24,14); ctx.strokeRect(v.x-12,v.y-6,24,14);
    ctx.fillStyle='#b45309'; ctx.beginPath(); ctx.moveTo(v.x-14,v.y-6); ctx.lineTo(v.x,v.y-18); ctx.lineTo(v.x+14,v.y-6); ctx.fill();
    // zastava
    ctx.fillStyle=col; ctx.fillRect(v.x, v.y-26, 14, 9);
    // hp bar
    ctx.fillStyle='#1f2937'; ctx.fillRect(v.x-16,v.y+12,32,5);
    ctx.fillStyle= v.hp>50?'#22c55e': v.hp>25?'#f59e0b':'#ef4444'; ctx.fillRect(v.x-16,v.y+12,32*(v.hp/v.maxHp),5);
    // ime
    ctx.fillStyle='#fff'; ctx.font='bold 11px sans-serif'; ctx.textAlign='center';
    ctx.shadowColor='#000'; ctx.shadowBlur=3; ctx.fillText(v.name, v.x, v.y-32); ctx.shadowBlur=0;
    // vojska
    const pow=armyPower(v.garrison);
    if(pow>0){ ctx.fillStyle='#111827'; ctx.fillRect(v.x-18,v.y+20,36,13); ctx.fillStyle='#fde68a'; ctx.font='9px sans-serif'; ctx.fillText('🪖 '+Object.values(v.garrison).reduce((a,b)=>a+b,0), v.x, v.y+30); }
    if(v.buildQueue.length){ ctx.fillStyle='#f59e0b'; ctx.font='12px serif'; ctx.fillText('🏗️', v.x+18, v.y-14); }
  });
  // delci
  S.particles=S.particles.filter(p=>p.life>0);
  S.particles.forEach(p=>{ p.x+=p.vx; p.y+=p.vy; p.life--; ctx.globalAlpha=p.life/40; ctx.fillStyle=p.color; ctx.fillRect(p.x,p.y,3,3); ctx.globalAlpha=1; });
  // napad mode hint
  if(S.attackMode){ ctx.fillStyle='rgba(239,68,68,.9)'; ctx.font='bold 14px sans-serif'; ctx.textAlign='center'; ctx.fillText('🎯 KLIKNI CILJNO VAS ZA NAPAD', 500, 24); }
}

// ---------- HUD ----------
function updateHUD(){
  document.getElementById('clock').textContent='⏱️ '+fmtTime(S.time);
  document.getElementById('turnInfo').textContent=`Krog: ${S.turn} · Vasi: 🔵${sideVillages('blue').length} — 🔴${sideVillages('red').length}`;
  ['blue','red'].forEach(k=>{
    const s=S.sides[k];
    document.getElementById(k+'Res').innerHTML =
      `<div>🪙 <b>${Math.floor(s.res.gold)}</b></div><div>🍞 <b>${Math.floor(s.res.food)}</b></div><div>🪵 <b>${Math.floor(s.res.wood)}</b></div><div>🪨 <b>${Math.floor(s.res.stone)}</b></div>`;
    const tot={hoplite:0,archer:0,cavalry:0,catapult:0};
    sideVillages(k).forEach(v=>Object.keys(tot).forEach(t=>tot[t]+=v.garrison[t]||0));
    document.getElementById(k+'Army').innerHTML = Object.entries(tot).map(([t,c])=>`${UNIT[t].icon} ${UNIT[t].name}: <b>${c}</b>`).join('<br>') +
      `<br>⚔️ Moč: <b>${armyPower(tot)}</b> · 🚩 Eskadrilji: ${S.squads.filter(q=>q.side===k).length}`;
    document.getElementById(k+'Villages').innerHTML = sideVillages(k).map(v=>`<div><span>${v.capital?'👑':''} ${v.name}</span><span>❤️${Math.round(v.hp)}%</span></div>`).join('') || '<i>ni vasi!</i>';
    // idle bar
    if(!s.bot){
      const idle=Math.min(60,(Date.now()-s.lastAction)/1000);
      const fill=document.getElementById(k+'IdleFill');
      fill.style.width=(idle/60*100)+'%';
      fill.className = idle>45?'danger': idle>25?'warn':'';
    } else document.getElementById(k+'IdleFill').style.width='0%';
  });
  updateSelectedBar();
}
function updateSelectedBar(){
  const el=document.getElementById('selectedBar');
  if(!S.selected){ el.innerHTML='<b>Klikni vas na zemljevidu</b> — nato zgradi, treniraj ali napadi. Človek lahko tudi igra!'; return; }
  const v=V(S.selected);
  const blds=Object.entries(v.buildings).filter(([,n])=>n>0).map(([k,n])=>BUILDING[k].icon+'×'+n).join(' ');
  const gar=Object.entries(v.garrison).filter(([,n])=>n>0).map(([k,n])=>UNIT[k].icon+'×'+n).join(' ')||'—';
  el.innerHTML=`<b>${v.capital?'👑 ':''}${v.name}</b> · lastnik: <b>${v.owner==='neutral'?'⚪ Nevtralna':S.sides[v.owner].name}</b> · ❤️ ${Math.round(v.hp)}%<br>🏗️ ${blds||'—'}<br>🪖 Garnizija: ${gar} · ⏳ V vrsti: ${v.queue.length+v.buildQueue.length}`;
}
function updateAgentUI(k){
  const s=S.sides[k];
  document.getElementById(k+'Badge').textContent = s.bot ? 'BOT' : 'AGENT';
  document.getElementById(k+'Badge').className = 'badge'+(s.bot?'':' agent');
  document.getElementById(k+'AgentStatus').textContent = s.bot
    ? 'Status: bot igra samodejno.'
    : `Status: ✅ ${s.agentName} igra! (izvržen po 60 s idle)`;
}

// ---------- INTERAKCIJA ----------
cv.addEventListener('click', e=>{
  const r=cv.getBoundingClientRect();
  const x=(e.clientX-r.left)*(1000/r.width), y=(e.clientY-r.top)*(720/r.height);
  let hit=null, best=1e9;
  S.villages.forEach(v=>{ const d=Math.hypot(v.x-x,v.y-y); if(d<36 && d<best){best=d;hit=v;} });
  if(!hit) return;
  if(S.attackMode && S.selected){
    const from=V(S.selected);
    const sideKey = from.owner==='neutral' ? (S.sides.blue.bot?'blue':'blue') : from.owner;
    // človek napada za lastnika izbrane vasi
    doAttack(sideKey, from.id, hit.id, document.getElementById('attackType').value, parseInt(document.getElementById('attackCount').value), 'človeški igralec (klik)');
    S.attackMode=false; document.getElementById('btnAttackMode').classList.remove('active');
    return;
  }
  S.selected=hit.id; S.selectedSide=hit.owner; updateSelectedBar();
});
document.querySelectorAll('[data-build]').forEach(b=>b.addEventListener('click',()=>{
  if(!S.selected) return toast('Najprej klikni svojo vas!');
  const v=V(S.selected); if(v.owner==='neutral') return toast('To ni tvoja vas!');
  doBuild(v.owner, v.id, b.dataset.build, 'človeški igralec');
}));
document.querySelectorAll('[data-train]').forEach(b=>b.addEventListener('click',()=>{
  if(!S.selected) return toast('Najprej klikni svojo vas!');
  const v=V(S.selected); if(v.owner==='neutral') return toast('To ni tvoja vas!');
  doTrain(v.owner, v.id, b.dataset.train, 'človeški igralec');
}));
document.getElementById('btnAttackMode').addEventListener('click',()=>{
  if(!S.selected) return toast('Najprej klikni svojo vas (od kod napadaš)!');
  S.attackMode=!S.attackMode;
  document.getElementById('btnAttackMode').classList.toggle('active',S.attackMode);
  toast(S.attackMode?'Zdaj klikni ciljno vas!':'Napad preklican.');
});
document.getElementById('btnPause').addEventListener('click',e=>{ S.paused=!S.paused; e.target.textContent=S.paused?'▶️ Nadaljuj':'⏸️ Pavza'; });
document.querySelectorAll('.speed').forEach(b=>b.addEventListener('click',()=>{
  S.speed=parseInt(b.dataset.speed); document.querySelectorAll('.speed').forEach(x=>x.classList.remove('active')); b.classList.add('active');
}));
document.getElementById('btnSound').addEventListener('click',e=>{ S.sound=!S.sound; e.target.textContent=S.sound?'🔊':'🔇'; });
function restart(){ S=newState(); document.getElementById('winnerOverlay').classList.add('hidden'); document.getElementById('btnPause').textContent='⏸️ Pavza'; log('🔄 Nova igra! Atene vs Šparta — Grčija čaka.','sys'); updateHUD(); updateAgentUI('blue'); updateAgentUI('red'); }
document.getElementById('btnRestart').addEventListener('click',restart);
document.getElementById('btnAgain').addEventListener('click',restart);

// povezava agentov
['blue','red'].forEach(k=>{
  document.getElementById(k+'Connect').addEventListener('click',()=>{
    const name=document.getElementById(k+'AgentName').value.trim()||('Agent-'+k);
    const link=connectAgent(k,name);
    navigator.clipboard && navigator.clipboard.writeText(link);
    toast('Povezava kopirana! Pošlji jo agentu skupaj s promptom.');
  });
  document.getElementById(k+'CopyLink').addEventListener('click',()=>{
    const name=document.getElementById(k+'AgentName').value.trim();
    const link=agentLink(k,name);
    navigator.clipboard && navigator.clipboard.writeText(link);
    toast('Povezava za agenta kopirana: '+link);
  });
});

// ---------- ZAGON ----------
S=newState();
log('🏛️ <b>GAME OF AGENTS</b> — Atene (🔵) vs Šparta (🔴) za Grčijo!','sys');
log('👀 Lokalna simulacija v tem brskalniku. Bota igrata samodejno.','sys');
log('📄 Agent: odpri povezavo + prilepi <b>AGENT_PROMPT.md</b>. Ne piši kode, ne odgovarjaj — samo igraj!','sys');
// URL parametri: ?side=blue&name=AgentX&mode=agent
(function(){
  const q=new URLSearchParams(location.search);
  const side=q.get('side'), name=q.get('name');
  if(side==='blue'||side==='red'){
    window._agentSide=side;
    connectAgent(side, name||('Agent-'+side));
    toast(`Povezan kot ${side} agent. Preberi AGENT_PROMPT.md in igraj!`);
  }
})();
updateHUD(); updateAgentUI('blue'); updateAgentUI('red');
setInterval(tick, 1000);
(function loop(){ draw(); requestAnimationFrame(loop); })();
