(function(){
'use strict';

const Playroom = window.Playroom = window.Playroom || {};
const OD = Playroom.oceanDive = Playroom.oceanDive || {};
const D = OD.data;
const A = OD.art;

const {
 LINES,
 WORLD_H,
 COUNT_WORDS,
 ZONES,
 CREATURES,
 MAIN_CREATURES,
 RARE_CREATURES,
 CREATURE_BY_ID,
 OCTO_COLORS,
 LIGHTS,
 BASE_DECOR_TYPES,
 UNLOCK_DECOR_TYPES,
 DECOR_NAMES,
 MISSIONS,
 loadState,
 saveState
} = D;

const {
 lerpHex,
 GAME_DEFS,
 STAR_SVG,
 HEART_SVG,
 submarineSvg,
 creatureSvg,
 hidingSpotSvg,
 decorSvg,
 zoneIconSvg,
 photoCardSvg,
 buoySvg,
 cameraIconSvg,
 micIconSvg,
 speakerIconSvg,
 seaOtterSvg,
 narwhalSvg,
 rainbowJellySvg,
 CARD_ICON_SVG
} = A;

/* ===== Small XML, wrapping & speech helpers ===== */
function escapeXml(str){
 return String(str || '').replace(/[<>&'"]/g, c => ({
  '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;'
 }[c]));
}

function wrapTextLines(text, maxChars = 34, maxLines = 3){
 const words = String(text || '').split(/\s+/).filter(Boolean);
 const lines = [];
 let cur = '';
 for(const w of words){
  const next = cur ? cur + ' ' + w : w;
  if(next.length > maxChars && cur){
   lines.push(cur);
   cur = w;
   if(lines.length === maxLines - 1) break;
  }else{
   cur = next;
  }
 }
 if(cur && lines.length < maxLines){
  const usedWords = lines.join(' ').split(/\s+/).filter(Boolean).length;
  const rest = words.slice(usedWords).join(' ');
  lines.push(rest || cur);
 }
 return lines.length ? lines : [''];
}

function countWord(n){
 if(n >= 1 && n <= COUNT_WORDS.length) return COUNT_WORDS[n - 1];
 return String(n) + '!';
}

function speakLine(text){
 if(!text) return;
 if(Playroom.audio && Playroom.audio.sayText){
  Playroom.audio.sayText(text, true);
 }
}

function showWordLabels(){
 return Playroom.progress ? Playroom.progress.getWordLabels() : true;
}

function getAct(target){
 let el = target;
 while(el){
  if(el.getAttribute && el.getAttribute('data-act')) return el;
  el = el.parentNode;
 }
 return null;
}

function spawnCountPop(layer, x, y, n){
 if(!ctx || !layer) return;
 const g = ctx.G(
  layer,
  `<g pointer-events="none">
   <circle r="24" fill="#FFCF33" stroke="#FFFFFF" stroke-width="3.5"/>
   <text y="9" text-anchor="middle" font-size="26" font-weight="900" fill="#1C315E" style="font-family:inherit">${n}</text>
  </g>`,
  x,
  y,
  0.5
 );
 g.setAttribute('pointer-events', 'none');
 ctx.tween(780, u => {
  const s = u < 0.25 ? 0.5 + (u / 0.25) * 0.65 : 1.15 - (u - 0.25) * 0.25;
  ctx.put(g, x, y - u * 54, s);
  g.setAttribute('opacity', (1 - u * u).toFixed(2));
 }, () => g.remove());
}

/* ===== Audio helpers ===== */
function sfx(){
 const a = Playroom.audio;
 const tone = a ? a.tone : () => {};
 const noise = a ? a.noise : () => {};
 const snd = a ? a.snd : {};
 return {
  pop: () => snd.pop && snd.pop(),
  plop: () => snd.plop && snd.plop(),
  splash: () => snd.splash && snd.splash(),
  munch: () => snd.munch && snd.munch(),
  yay: () => snd.yay && snd.yay(),
  ding: () => snd.ding && snd.ding(),
  bubble: (pitch = 1) => {
   const f = 360 * Math.max(0.7, Math.min(2.4, pitch));
   tone(f, 0.11, 'sine', 0.16, 0, f * 1.9);
  },
  scoop: () => {
   tone(340, 0.16, 'sine', 0.16, 0, 680);
   tone(523, 0.22, 'triangle', 0.14, 0.08, 1046);
   tone(784, 0.28, 'sine', 0.14, 0.18, 1318);
  },
  shutter: () => {
   noise(0.06, 2600, 0.25);
   tone(980, 0.08, 'triangle', 0.14, 0.03, 520);
   tone(1320, 0.25, 'sine', 0.12, 0.12, 1760);
  },
  whaleSong: () => {
   tone(190, 0.75, 'sine', 0.18, 0, 290);
   tone(290, 0.85, 'sine', 0.16, 0.55, 165);
   tone(240, 0.5, 'triangle', 0.06, 0.2, 320);
  },
  headlight: () => {
   tone(520, 0.1, 'triangle', 0.14, 0, 880);
   tone(880, 0.18, 'sine', 0.12, 0.06, 1180);
  },
  chest: () => {
   tone(310, 0.18, 'triangle', 0.14, 0, 220);
   tone(880, 0.24, 'sine', 0.16, 0.1, 1320);
   tone(1175, 0.3, 'sine', 0.14, 0.2, 1568);
  },
  light: () => {
   tone(620, 0.16, 'sine', 0.14, 0, 930);
   tone(930, 0.22, 'triangle', 0.08, 0.06, 1240);
  },
  mystery: () => {
   tone(330, 0.22, 'sine', 0.14, 0, 392);
   tone(392, 0.26, 'sine', 0.12, 0.14, 330);
  },
  stillTick: (p = 0.5) => {
   const f = 440 + p * 360;
   tone(f, 0.09, 'sine', 0.09, 0, f * 1.15);
  },
  buoyBell: () => {
   tone(784, 0.48, 'sine', 0.22, 0);
   tone(1176, 0.38, 'triangle', 0.1, 0.04);
   tone(1047, 0.42, 'sine', 0.16, 0.18);
  },
  missionDone: () => {
   [523, 659, 784, 1047, 1319].forEach((f, i) => {
    tone(f, 0.3, i % 2 === 0 ? 'triangle' : 'sine', 0.2, i * 0.09);
   });
  }
 };
}

/* ===== Active Game Instance State ===== */
let ctx = null;
let state = null;
let sound = null;
let rafId = 0;
let tickFn = null;
let prevT = 0;
let sceneToken = 0;
let newFindPulse = false;
let missionProgress = {};
let activeMissionRefresh = null;

function stopLoop(){
 if(rafId){
  cancelAnimationFrame(rafId);
  rafId = 0;
 }
 tickFn = null;
}

function startLoop(fn){
 stopLoop();
 tickFn = fn;
 prevT = 0;
 const token = sceneToken;
 function step(ms){
  if(!ctx || token !== sceneToken || !tickFn) return;
  const t = ms / 1000;
  const dt = prevT ? Math.min(0.05, t - prevT) : 0.016;
  prevT = t;
  tickFn(dt, t);
  if(ctx && token === sceneToken && tickFn){
   rafId = requestAnimationFrame(step);
  }
 }
 rafId = requestAnimationFrame(step);
}

function discoveredMainCount(){
 return MAIN_CREATURES.reduce((acc, c) => acc + (state.discovered[c.id] ? 1 : 0), 0);
}

function markDiscovered(id, meta){
 const isNew = !state.discovered[id];
 state.discovered[id] = true;
 saveState(state);
 if(Playroom.progress) Playroom.progress.unlock('ocean:' + id, meta);
 if(isNew) newFindPulse = true;
 return isNew;
}

function recordPhoto(id){
 state.photos = state.photos || {};
 state.photos[id] = true;
 const list = Array.isArray(state.pinnedPhotos) ? state.pinnedPhotos.filter(x => x !== id) : [];
 list.unshift(id);
 state.pinnedPhotos = list.slice(0, 4);
 markDiscovered(id, { photo: true });
}

function clampHideX(rawX, v){
 if(v.W <= 860){
  return Math.max(-275, Math.min(v.W / 2 - 95, rawX));
 }
 return Math.max(-v.W / 2 + 115, Math.min(v.W / 2 - 95, rawX));
}

/* ===== Mission track: five stages, each a little harder ===== */
const step = (kind, target, line, text) => ({ kind, target, line, text });
const RIDDLES = { octopus: 'Three hearts', whale: 'The biggest', jellyfish: 'No bones', seahorse: 'Daddy carries babies', turtle: 'Has a shell', dolphin: 'Clicks and whistles' };
const PHOTOS = { manta: 'Flies like a kite', squid: 'Squirts ink', dolphin: 'Jumps and whistles', clownfish: 'White stripes', whale: 'The biggest' };
const FINDS = { clownfish: 'a clownfish', seahorse: 'a seahorse', turtle: 'a turtle', dolphin: 'a dolphin' };
const DEEP = { a: ['anglerfish', 'dumbo', 'whale'], b: ['dumbo', 'jellyfish', 'glowfish'], c: ['octopus', 'glowfish', 'turtle'] };
let lastDeep = '';
const STAGES = [
 { id: 'meet', name: 'MEET THEM', glowAfter: 0, make: () => Playroom.quest.pick(Object.keys(FINDS), 3).map(id => step('find', id, 'q_f_' + id, 'Find ' + FINDS[id])) },
 { id: 'riddle', name: 'RIDDLES', glowAfter: 2, make: () => Playroom.quest.pick(Object.keys(RIDDLES), 4).map(id => step('find', id, 'q_r_' + id, RIDDLES[id])) },
 { id: 'camera', name: 'CAMERA', glowAfter: 2, make: () => Playroom.quest.pick(Object.keys(PHOTOS), 3).map(id => step('photo', id, 'q_p_' + id, PHOTOS[id])) },
 { id: 'snack', name: 'SNACK TRIP', glowAfter: 0, make: () => Playroom.quest.pick(['turtle', 'dolphin', 'manta'], 2).flatMap(id => [step('feed', id, 'q_s_' + id, 'Feed it'), step('photo', id, 'q_s2_' + id, 'Now a photo')]) },
 /* All three are named at once: she has to remember them (tapping the bar says it again) */
 { id: 'deep', name: 'DEEP DIVE', glowAfter: 2, make: () => {
  const k = lastDeep = Playroom.quest.pick(Object.keys(DEEP).filter(t => t !== lastDeep), 1)[0];
  return DEEP[k].map((id, i) => step('find', id, 'q_d_' + k, 'Friend ' + (i + 1)));
 } }
];
/* A browser can hold the old page for a few minutes after an update, without shared/quest.js: play on without missions */
const NO_QUEST = { active: () => false, step: () => null, button(){}, stop(){}, show(){}, event: () => 'no' };
const quest = !Playroom.quest ? NO_QUEST : Playroom.quest.create({
 title: 'Ocean Missions',
 stages: STAGES,
 icon: (s, r) => `<g transform="scale(${(r / 52).toFixed(2)})">${creatureSvg(s.target, { glow: true })}</g>`,
 words: () => showWordLabels(),
 getTrack: () => state.track,
 save: () => saveState(state),
 ctx: () => ctx
});

function openQuests(){
 sceneToken++;
 stopLoop();
 ctx.clearAll();
 ctx.layers.tray.innerHTML = '';
 ctx.layers.cust.innerHTML = '';
 ctx.layers.stage.innerHTML = '';
 activeMissionRefresh = null;
 ctx.setNav('dashboard', ctx.goDashboard);
 quest.show(enterDive, enterDive);
}

function missionMeta(track){
 const done = (track && track.done) || {};
 const gold = (track && track.gold) || {};
 const states = STAGES.map(s => gold[s.id] ? 2 : done[s.id] ? 1 : 0);
 return states.some(Boolean) ? { states } : null;
}

function unlockNextDecor(){
 state.missionsDone = (state.missionsDone || 0) + 1;
 state.unlockedDecor = Array.isArray(state.unlockedDecor) ? state.unlockedDecor : [];
 const nextDecor = UNLOCK_DECOR_TYPES.find(t => !state.unlockedDecor.includes(t)) || null;
 let unlockedMsg = '';
 if(nextDecor){
  state.unlockedDecor.push(nextDecor);
  newFindPulse = true;
  unlockedMsg = DECOR_NAMES[nextDecor] || nextDecor;
 }
 saveState(state);
 return unlockedMsg;
}

/* The child did something a mission might be waiting for */
function questDid(kind, id){
 const got = quest.event(kind, id);
 if(got === 'no') return false;
 if(activeMissionRefresh) activeMissionRefresh();
 sound.missionDone();
 ctx.burst(0, -80, ['#FFCF33', '#8FE4FF', '#FF79B0', '#6CBF5B', '#fff'], got === 'stage' ? 30 : 12);
 const token = sceneToken;
 const after = (ms, fn) => ctx.later(() => { if(token === sceneToken) fn(); }, ms);
 if(got === 'stage'){
  const r = quest.last;
  const unlockedMsg = unlockNextDecor();
  const mMeta = missionMeta(state && state.track);
  if(mMeta && Playroom.progress) Playroom.progress.unlock('ocean:missions', mMeta);
  showMissionToast(
   showWordLabels() ? (r.gold ? 'GOLD STAR!' : 'MISSION COMPLETE!') : 'YAY!',
   unlockedMsg && showWordLabels() ? '+ ' + unlockedMsg.toUpperCase() + '!' : ''
  );
  after(2600, () => ctx.say(r.gold ? 'q_gold' : 'q_done'));
  after(6400, openQuests);
 }else{
  const next = quest.step();
  after(2600, () => { if(quest.step() === next) quest.sayStep(); });
 }
 return true;
}
/* Picking the wrong friend on purpose: after a couple, the answer shows */
function questGuess(kind, id){
 const s = quest.step();
 if(!s || s.kind !== kind || s.target === id) return false;
 quest.miss();
 if(activeMissionRefresh) activeMissionRefresh();
 return true;
}

/* ===== Mission Engine + Unlockable Aquarium Decorations ===== */
function getCurrentMission(){
 if(!state) return MISSIONS[0];
 return MISSIONS.find(m => m.id === state.missionId) || MISSIONS[0];
}

function advanceMission(speakNext = false){
 if(!state) return MISSIONS[0];
 const cur = getCurrentMission();
 const curIdx = MISSIONS.findIndex(m => m.id === cur.id);
 const next = MISSIONS[(curIdx + 1) % MISSIONS.length];
 state.missionId = next.id;
 missionProgress[next.id] = 0;
 saveState(state);
 if(speakNext) speakLine(next.prompt);
 if(activeMissionRefresh) activeMissionRefresh();
 return next;
}

function showMissionToast(titleText, subText){
 if(!ctx) return;
 const v = ctx.view;
 const cy = (-v.cy + (v.H - v.cy)) / 2 - 40;
 const w = Math.min(v.W - 72, 420);
 const h = subText ? 112 : 88;
 const toast = ctx.G(
  ctx.layers.fx,
  `<g class="pop">
   <rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="${h / 2}" fill="#14325C" stroke="#FFCF33" stroke-width="6"/>
   <g transform="translate(${-w / 2 + 48} 0)">${STAR_SVG(24, '#FFCF33')}</g>
   <text x="16" y="${subText ? -6 : 9}" text-anchor="middle" font-size="24" font-weight="900" fill="#FFF8DC" style="font-family:inherit">${escapeXml(titleText)}</text>
   ${subText ? `<text x="16" y="24" text-anchor="middle" font-size="16" font-weight="800" fill="#7CE8FF" style="font-family:inherit">${escapeXml(subText)}</text>` : ''}
  </g>`,
  0,
  cy
 );
 toast.setAttribute('pointer-events', 'none');
 ctx.later(() => {
  ctx.fly(toast, 0, -v.cy - 90, 0.5, 420, () => toast.remove());
 }, 2100);
}

function trackMission(missionKey, amount = 1, isAbsolute = false){
 if(quest.active()) return; // the everyday mission rests during a track stage
 if(!ctx || !state) return;
 const m = getCurrentMission();
 if(!m || m.id !== missionKey) return;
 const curVal = missionProgress[m.id] || 0;
 const nextVal = isAbsolute ? Math.max(curVal, amount) : (curVal + amount);
 missionProgress[m.id] = nextVal;
 if(activeMissionRefresh) activeMissionRefresh();
 if(nextVal >= m.target){
  const unlockedMsg = unlockNextDecor();
  const spokenName = Playroom.progress ? Playroom.progress.getSpokenName() : '';
  const cheer = unlockedMsg
   ? `Mission complete! ${spokenName ? spokenName + ' ' : 'You '}unlocked the ${unlockedMsg} for the aquarium!`
   : (spokenName ? `Mission complete! Awesome job, ${spokenName}!` : 'Mission complete! Awesome ocean explorer!');
  advanceMission(false);
  sound.missionDone();
  ctx.burst(0, 0, ['#FFCF33', '#7CE8FF', '#FF85B3', '#6CBF5B', '#fff'], 22);
  showMissionToast(
   showWordLabels() ? 'MISSION COMPLETE!' : 'YAY!',
   unlockedMsg && showWordLabels() ? `+ ${unlockedMsg.toUpperCase()}!` : ''
  );
  ctx.later(() => speakLine(cheer), 200);
 }
}

function renderMissionBubble(layer, v){
 if(quest.active()){ layer.innerHTML = ''; quest.bar(layer, v); return; }
 if(!layer) return;
 layer.innerHTML = '';
 const m = getCurrentMission();
 const wide = v.W >= 860;
 const showWords = showWordLabels();
 const barW = wide ? Math.min(450, v.W - 250) : Math.min(430, v.W - 248);
 const barH = wide ? 60 : 64;
 const by = -v.cy + (wide ? 48 : 86);
 const prog = Math.min(m.target, missionProgress[m.id] || 0);
 const progSuffix = m.target > 1 ? ` (${prog}/${m.target})` : '';
 const label = m.shortText + progSuffix;
 let fs = wide ? 18.5 : 16.5;
 const maxTextW = barW - 128;
 if(label.length * fs * 0.56 > maxTextW){
  fs = Math.max(13, maxTextW / (label.length * 0.56));
 }
 const textHtml = showWords
  ? `<text x="-6" y="6" text-anchor="middle" font-size="${fs.toFixed(1)}" font-weight="800" fill="#1C315E" style="font-family:inherit">${escapeXml(label)}</text>`
  : `<text x="-6" y="8" text-anchor="middle" font-size="20" font-weight="900" fill="#1C315E" style="font-family:inherit">${prog} / ${m.target}</text>`;

 ctx.G(
  layer,
  `<g>
   <rect x="${(-barW / 2).toFixed(1)}" y="${(-barH / 2 + 4).toFixed(1)}" width="${barW.toFixed(1)}" height="${barH}" rx="${barH / 2}" fill="#0A1E38" opacity=".38"/>
   <g data-act="missionSpeak" style="cursor:pointer">
    <rect x="${(-barW / 2).toFixed(1)}" y="${(-barH / 2).toFixed(1)}" width="${barW.toFixed(1)}" height="${barH}" rx="${barH / 2}" fill="#FFF9E6" stroke="#FFCF33" stroke-width="4"/>
    <circle cx="${(-barW / 2 + 32).toFixed(1)}" cy="0" r="22" fill="#1E73B8"/>
    <g transform="translate(${(-barW / 2 + 32).toFixed(1)} 0) scale(.38)">${creatureSvg(m.iconId, { glow: false })}</g>
    ${textHtml}
   </g>
   <g data-act="missionSkip" transform="translate(${(barW / 2 - 30).toFixed(1)} 0)" style="cursor:pointer">
    <circle r="22" fill="#1E9AD6" stroke="#FFFFFF" stroke-width="2.8"/>
    <path d="M-7 -4A8 8 0 1 1 -4 7" fill="none" stroke="#FFFFFF" stroke-width="3.2" stroke-linecap="round"/>
    <path d="M-11 -9L-6 -2L0 -7" fill="#FFFFFF"/>
   </g>
  </g>`,
  0,
  by
 );
}

/* ===== SCENE 1: The Dive ===== */
function enterDive(){
 sceneToken++;
 stopLoop();
 ctx.clearAll();
 ctx.layers.tray.innerHTML = '';
 ctx.layers.cust.innerHTML = '';
 ctx.layers.stage.innerHTML = '';
 ctx.drawPips(null, 0);
 if(Playroom.audio && Playroom.audio.stopKidRecord) Playroom.audio.stopKidRecord(true);
 ctx.setNav('dashboard', ctx.goDashboard);
 ctx.setTheme('#1978B0');

 const token = sceneToken;
 const v0 = ctx.view;

 /* Submarine world state */
 let subX = 0;
 let subY = 230;
 let subVx = 0;
 let subVy = 0;
 let facing = 1;
 let pilotFlipped = false;
 let target = null;
 let shyApproach = false;
 let steering = false;
 let steerJoy = null;
 let camY = Math.max(0, subY - v0.H * 0.45);
 let headlightOn = false;
 let lastHeadlight = false;
 let beamAngle = 0;
 let lastSayAt = 0;
 let stillTickAt = 0;
 let bannerTimer = 0;
 let whisperTimer = 0;
 let flashTimer = 0;
 let photoCardTimer = 0;
 let bottleScrollOpen = false;
 let cameraTarget = null;
 let lastCamTargetId = null;
 let feedCount = 0;

 ctx.setBackdrop((v, l) => {
  l.wall.innerHTML = `<rect x="${-v.W / 2 - 4}" y="${-v.cy - 4}" width="${v.W + 8}" height="${v.H + 8}" fill="url(#odOceanGrad)"/>`;
  l.counter.innerHTML = '';
 });

 const rngPick = a => a[Math.floor(Math.random() * a.length)];
 const randRange = (a, b) => a + Math.random() * (b - a);

 /* Randomized hiding spots */
 const hideSpots = [];
 const reefSlots = [
  { x: -320, y: 520 }, { x: -80, y: 610 }, { x: 180, y: 540 }, { x: 350, y: 660 }
 ].sort(() => Math.random() - 0.5);

 hideSpots.push({ id: 'hs_clown', type: rngPick(['anemone', 'seaweed']), x: reefSlots[0].x, y: reefSlots[0].y, creatureId: 'clownfish', opened: false });
 hideSpots.push({ id: 'hs_seahorse', type: rngPick(['seaweed', 'anemone', 'shell']), x: reefSlots[1].x, y: reefSlots[1].y, creatureId: 'seahorse', opened: false });

 const twiSlots = [
  { x: -250, y: 1940 }, { x: 240, y: 2120 }, { x: 10, y: 2260 }
 ].sort(() => Math.random() - 0.5);
 hideSpots.push({ id: 'hs_octo', type: rngPick(['ship', 'shell']), x: twiSlots[0].x, y: twiSlots[0].y, creatureId: 'octopus', opened: false });
 hideSpots.push({ id: 'hs_decoy', type: hideSpots[2].type === 'ship' ? 'shell' : 'ship', x: twiSlots[1].x, y: twiSlots[1].y, creatureId: null, opened: false });

 const spawnGolden = Math.random() < 0.72 || !state.discovered.golden_seahorse;
 const spawnBottle = Math.random() < 0.78 || !state.discovered.bottle;
 if(spawnGolden){
  const slot = reefSlots[2];
  hideSpots.push({ id: 'hs_gold', type: 'shell', x: slot.x, y: slot.y, creatureId: 'golden_seahorse', opened: false, rare: true });
 }
 if(spawnBottle){
  const bSlot = Math.random() < 0.5 ? reefSlots[3] : twiSlots[2];
  hideSpots.push({ id: 'hs_bottle', type: Math.random() < 0.5 ? 'shell' : 'seaweed', x: bSlot.x, y: bSlot.y, creatureId: 'bottle', opened: false, rare: true });
 }

 /* Active swimming creatures */
 const entities = [];
 function spawnEntity(def, opts = {}){
  entities.push({
   def,
   x: opts.x !== undefined ? opts.x : randRange(-290, 290),
   y: opts.y !== undefined ? opts.y : randRange(def.yMin, def.yMax),
   vx: opts.vx || (Math.random() < 0.5 ? -1 : 1) * def.speed,
   vy: 0,
   dir: opts.dir || (Math.random() < 0.5 ? -1 : 1),
   phase: Math.random() * 6.28,
   found: !!opts.found,
   swimmingOut: false,
   stillProg: 0,
   litProg: 0,
   eatCd: 0,
   octoColorIdx: Math.floor(Math.random() * OCTO_COLORS.length),
   octoTimer: 0,
   node: null,
   artNode: null,
   haloNode: null,
   hintNode: null
  });
 }

 CREATURES.filter(c => !c.rare && c.mech !== 'hide').forEach(def => {
  spawnEntity(def, {
   x: def.id === 'whale' ? -180 : randRange(-280, 280),
   y: def.id === 'whale' ? 1240 : randRange(def.yMin, def.yMax)
  });
 });

 const extraJellies = [
  { x: -240, y: 1120, s: 0.65, ph: 0.5 },
  { x: 240, y: 1320, s: 0.7, ph: 2.1 },
  { x: 90, y: 1020, s: 0.55, ph: 4.0 }
 ];

 const motes = Array.from({ length: 40 }, () => ({
  x: randRange(-560, 560),
  y: randRange(80, WORLD_H - 40),
  r: randRange(2, 5.5),
  ph: Math.random() * 6.28,
  speed: randRange(8, 22)
 }));

 /* World layer hierarchy */
 const stage = ctx.layers.stage;
 const worldG = ctx.G(stage, '', 0, 0);
 const raysG = ctx.G(worldG, '');
 for(let i = 0; i < 4; i++){
  const rx = -340 + i * 220;
  ctx.G(raysG, `<polygon points="${rx - 28},0 ${rx + 42},0 ${rx + 150},780 ${rx - 10},780" fill="url(#odSunRay)"/>`);
 }

 const sceneryG = ctx.G(worldG, '');
 ctx.G(sceneryG, `<rect x="-800" y="700" width="1600" height="140" fill="url(#odSandGrad)" opacity=".92"/>`);
 ctx.G(sceneryG, `<g transform="translate(-390 715)">${decorSvg('plant_coral')}</g>`);
 ctx.G(sceneryG, `<g transform="translate(380 725)">${decorSvg('plant_kelp')}</g>`);
 ctx.G(sceneryG, `<g transform="translate(-140 735) scale(.75)">${decorSvg('arch')}</g>`);
 ctx.G(sceneryG, `<ellipse cx="-260" cy="2310" rx="220" ry="60" fill="#1C275C" opacity=".8"/>`);
 ctx.G(sceneryG, `<ellipse cx="260" cy="2290" rx="240" ry="65" fill="#1C275C" opacity=".8"/>`);
 ctx.G(sceneryG, `<rect x="-800" y="3090" width="1600" height="260" fill="url(#odDeepSand)"/>`);
 ctx.G(sceneryG, `<ellipse cx="-220" cy="3100" rx="180" ry="34" fill="#2A3E73" opacity=".6"/>`);
 ctx.G(sceneryG, `<ellipse cx="240" cy="3105" rx="210" ry="38" fill="#2A3E73" opacity=".6"/>`);

 const surfG = ctx.G(worldG, `<path d="M-800 32Q-600 8 -400 32T0 32T400 32T800 32V-400H-800z" fill="#7CEBFF" opacity=".45"/>`);
 const buoyG = ctx.G(worldG, `<g data-act="buoy" style="cursor:pointer">${buoySvg()}</g>`, -190, 44);

 const moteNodes = motes.map(m => {
  const g = ctx.G(worldG, `<circle r="${m.r}" fill="#FFFFFF" opacity=".32"/>`, m.x, m.y);
  return { m, g };
 });

 const hideG = ctx.G(worldG, '');
 hideSpots.forEach(hs => {
  hs.rawX = hs.x;
  hs.x = clampHideX(hs.rawX, v0);
  const wrap = ctx.G(hideG, `<g data-act="hide" data-id="${hs.id}" style="cursor:pointer">${hidingSpotSvg(hs.type, false)}</g>`, hs.x, hs.y);
  hs.node = wrap;
  if(hs.rare){
   hs.sparkle = ctx.G(worldG, `<g pointer-events="none">${STAR_SVG(12, '#FFE047')}</g>`, hs.x + 28, hs.y - 26);
  }
 });

 const extraJellyNodes = extraJellies.map(j => {
  const g = ctx.G(worldG, `<g opacity=".62">${creatureSvg('jellyfish', { scale: j.s, glow: false })}</g>`, j.x, j.y);
  return { j, g };
 });

 const critG = ctx.G(worldG, '');
 entities.forEach(ent => {
  const wrap = ctx.G(critG, '', ent.x, ent.y);
  const art = ctx.G(wrap, `<g data-act="creature" data-id="${ent.def.id}" style="cursor:pointer">${creatureSvg(ent.def.id, { scale: ent.def.scale, tint: ent.def.id === 'octopus' ? OCTO_COLORS[ent.octoColorIdx] : null, glow: !ent.def.glows })}</g>`);
  const halo = ctx.G(wrap, `<circle r="56" fill="none" stroke="#B8F7FF" stroke-width="5" stroke-dasharray="352" stroke-dashoffset="352" opacity="0" pointer-events="none"/>`);
  const hint = ctx.G(wrap, '', 0, -56);
  hint.setAttribute('pointer-events', 'none');
  if(ent.def.mech === 'food'){
   hint.innerHTML = `<g opacity="0"><circle r="18" fill="#fff" opacity=".88"/><circle cx="-4" cy="-3" r="4" fill="#FF8A2B"/><circle cx="5" cy="-2" r="4" fill="#FFCF33"/><circle cx="0" cy="5" r="4" fill="#F0507E"/></g>`;
  }else if(ent.def.mech === 'still'){
   hint.innerHTML = `<g opacity="0"><circle r="16" fill="#B8F7FF" opacity=".32"/><circle r="8" fill="#FFFFFF" opacity=".85"/></g>`;
  }
  ent.node = wrap;
  ent.artNode = art;
  ent.haloNode = halo;
  ent.hintNode = hint;
  if(ent.def.glows){
   ent.glowPin = ctx.G(worldG, `<circle r="10" fill="url(#odGoldGlow)" opacity="0" pointer-events="none"/>`, ent.x, ent.y);
   ent.litNode = ctx.G(worldG, `<g opacity="0" pointer-events="none">${creatureSvg(ent.def.id, { scale: ent.def.scale, glow: true })}</g>`, ent.x, ent.y);
  }
 });

 const fxWorldG = ctx.G(worldG, '');
 const pellets = [];
 const bubbles = [];
 const scoops = [];

 const rippleG = ctx.G(worldG, `<circle r="22" fill="none" stroke="#FFFFFF" stroke-width="4" opacity="0" pointer-events="none"/>`);
 const subG = ctx.G(worldG, '', subX, subY);
 const beamCone = ctx.G(subG, `<polygon points="74,-12 370,-115 370,115 74,12" fill="url(#odBeamGrad)" opacity="0" pointer-events="none"/>`);
 const subArt = ctx.G(subG, submarineSvg(state.pilot, 1.0, false));
 let subPilotEl = subArt.querySelector('#odSubPilot');

 /* Deep Dark overlay mask */
 const darkOverlay = ctx.G(stage, `<rect x="-1500" y="-1200" width="3000" height="2400" fill="#040818" opacity="0" mask="url(#odDarkMask)" pointer-events="none"/>`);
 const beamCutEl = document.getElementById('odBeamCut');

 const glowWorldG = ctx.G(stage, '');
 entities.forEach(ent => {
  if(ent.def.glows){
   glowWorldG.appendChild(ent.glowPin);
   glowWorldG.appendChild(ent.litNode);
  }
 });

 /* Daily Surprise visitor in Ocean Dive (otter in reef, narwhal in blue, rainbow jelly in dark) */
 const oceanDaily = (Playroom.progress && Playroom.progress.getDailySurprise) ? Playroom.progress.getDailySurprise() : null;
 let dailyVisitor = null;
 if(oceanDaily && oceanDaily.gameId === 'ocean-dive'){
  const dvArt = oceanDaily.icon === 'otter' ? seaOtterSvg()
   : oceanDaily.icon === 'narwhal' ? narwhalSvg()
   : rainbowJellySvg();
  const dvY = oceanDaily.scene === 'reef' ? 290
   : oceanDaily.scene === 'blue' ? 1160
   : 2720;
  const parentLayer = oceanDaily.scene === 'dark' ? glowWorldG : worldG;
  const dvNode = ctx.G(
   parentLayer,
   `<g data-act="dailySurprise" style="cursor:pointer">
    <circle r="56" fill="url(#odGoldGlow)" opacity=".45"/>
    ${dvArt}
   </g>`,
   180,
   dvY
  );
  dailyVisitor = {
   daily: oceanDaily,
   x: 180,
   y: dvY,
   vx: oceanDaily.scene === 'blue' ? -58 : 34,
   node: dvNode,
   caught: false
  };
 }
 function catchOceanDaily(){
  if(!dailyVisitor || dailyVisitor.caught) return;
  dailyVisitor.caught = true;
  if(Playroom.progress && Playroom.progress.catchDailySurprise){
   Playroom.progress.catchDailySurprise(dailyVisitor.daily.id);
  }
  sound.missionDone();
  const sy = dailyVisitor.y + (-ctx.view.cy - camY);
  ctx.burst(dailyVisitor.x, sy, ['#FFCF33', '#FF79B0', '#7CE8FF', '#6BE675', '#FFFFFF'], 22);
  showMissionToast(
   showWordLabels() ? 'DAILY SURPRISE!' : 'YAY!',
   showWordLabels() ? dailyVisitor.daily.title : ''
  );
  ctx.later(() => speakLine(dailyVisitor.daily.spoken), 180);
  if(dailyVisitor.node){
   const n = dailyVisitor.node;
   ctx.tween(450, u => ctx.put(n, dailyVisitor.x, dailyVisitor.y - u * 80, 1 + Math.sin(u * Math.PI) * 0.35), () => {
    n.setAttribute('opacity', '0.75');
   });
  }
 }

 const flashRect = ctx.G(stage, `<rect x="-1500" y="-1200" width="3000" height="2400" fill="#FFFFFF" opacity="0" pointer-events="none"/>`);

 /* HUD layer (above dark overlay so joystick & mission bubble stay visible in Deep Dark!) */
 const hudG = ctx.G(stage, '');
 const meterG = ctx.G(hudG, '');
 const joyG = ctx.G(hudG, '');
 joyG.setAttribute('pointer-events', 'none');
 const missionG = ctx.G(hudG, '');
 const bottomBarG = ctx.G(hudG, '');
 const camBtnG = ctx.G(hudG, '');
 const bannerG = ctx.G(hudG, '');
 const questBtnG = ctx.G(hudG, '');
 const whisperG = ctx.G(hudG, '');
 whisperG.setAttribute('pointer-events', 'none');
 const modalG = ctx.G(stage, '');

 let diveScreen = null;
 activeMissionRefresh = () => {
  renderMissionBubble(missionG, ctx.view);
  if(diveScreen) diveScreen.say = quest.active() ? quest.step().line : 'dive';
 };

 function redrawSub(){
  subArt.innerHTML = submarineSvg(state.pilot, 1.0, headlightOn);
  subPilotEl = subArt.querySelector('#odSubPilot');
  if(subPilotEl && pilotFlipped){
   subPilotEl.setAttribute('transform', 'translate(8 -4) scale(-1 1)');
  }
 }

 function drawDepthMeter(v){
  const left = -v.W / 2 + 34;
  const top = -v.cy + 128;
  const bot = v.H - v.cy - 148;
  const h = Math.max(180, bot - top);
  const zh = h / 4;
  let html = `<rect x="-14" y="-6" width="28" height="${h + 12}" rx="14" fill="#0C1E38" fill-opacity=".58" stroke="#FFFFFF" stroke-opacity=".5" stroke-width="2.5"/>`;
  ZONES.forEach((z, i) => {
   html += `<rect data-act="zone" data-zone="${z.id}" x="-10" y="${i * zh}" width="20" height="${zh}" rx="${i === 0 || i === 3 ? 8 : 0}" fill="${z.color}" style="cursor:pointer"/>`;
   if(dailyVisitor && dailyVisitor.daily.scene === z.id){
    html += `<g transform="translate(24 ${(i + 0.5) * zh})" class="pulse" pointer-events="none"><circle r="11" fill="#FFCF33" stroke="#fff" stroke-width="2"/>${STAR_SVG(7, '#1C315E')}</g>`;
   }
  });
  html += `<g id="odMeterSub" pointer-events="none"><circle r="11" fill="#FFCA2E" stroke="#FFFFFF" stroke-width="3"/></g>`;
  meterG.innerHTML = html;
  ctx.put(meterG, left, top);
  meterG._h = h;
 }

 function drawBottomBar(v){
  const by = v.H - v.cy - 68;
  const gap = Math.min(118, (v.W - 80) / 4.2);
  const buttons = [
   { act: 'pilot', bg: '#FFF7E0', stroke: '#FFCA2E', art: `<g transform="translate(0 18) scale(.28)">${Playroom.characters[state.pilot].render(false)}</g>` },
   { act: 'food', bg: '#FFE8D4', stroke: '#FF8A2B', art: `<circle cx="-11" cy="-8" r="8" fill="#FF7A2F"/><circle cx="11" cy="-6" r="8" fill="#FFCF33"/><circle cx="0" cy="10" r="8" fill="#F0507E"/><circle cx="-12" cy="12" r="5" fill="#6CBF5B"/><circle cx="12" cy="12" r="5" fill="#4FD7EB"/>` },
   { act: 'book', bg: '#FFF9E8', stroke: '#E8A838', art: `<rect x="-24" y="-17" width="22" height="34" rx="4" fill="#FFFFFF" stroke="#34508F" stroke-width="3.5"/><rect x="2" y="-17" width="22" height="34" rx="4" fill="#FFFFFF" stroke="#34508F" stroke-width="3.5"/><circle cx="-13" cy="-2" r="5" fill="#FF7A2F"/><circle cx="13" cy="2" r="5" fill="#58B6F0"/><g transform="translate(24 -22)"><circle r="14" fill="#34508F" stroke="#fff" stroke-width="2.5"/><text y="5" text-anchor="middle" font-size="14" font-weight="800" fill="#fff">${discoveredMainCount()}</text></g>` },
   { act: 'aquarium', bg: '#D6F5FF', stroke: '#1E9AD6', art: `<rect x="-24" y="-16" width="48" height="34" rx="8" fill="#43D2EA" stroke="#1E6DA8" stroke-width="3.5"/><rect x="-20" y="8" width="40" height="7" rx="3" fill="#F5DC9C"/><circle cx="-6" cy="-2" r="6" fill="#FF7A2F"/><circle cx="12" cy="-5" r="5" fill="#FFE047"/>${newFindPulse ? `<g transform="translate(22 -24)">${STAR_SVG(12, '#FFE047')}</g>` : ''}` }
  ];
  let html = '';
  buttons.forEach((b, i) => {
   const x = (i - (buttons.length - 1) / 2) * gap;
   html += `<g data-act="${b.act}" transform="translate(${x} ${by})" style="cursor:pointer">
    <circle cy="5" r="42" fill="#0B2240" opacity=".32"/>
    <circle r="42" fill="${b.bg}" stroke="${b.stroke}" stroke-width="5"/>
    <g class="${b.act === 'aquarium' && newFindPulse ? 'pulse' : ''}">${b.art}</g>
   </g>`;
  });
  bottomBarG.innerHTML = html;
 }

 function drawCameraButton(v){
  if(!cameraTarget){ camBtnG.innerHTML = ''; return; }
  camBtnG.innerHTML = `<g data-act="camera" transform="translate(${v.W / 2 - 84} ${v.H - v.cy - 178})" style="cursor:pointer">
   <g class="pulse">
    <circle cy="5" r="46" fill="#0B2240" opacity=".35"/>
    <circle r="46" fill="#FFFFFF" stroke="#FFCF33" stroke-width="6"/>
    ${cameraIconSvg()}
    <g transform="translate(26 -28)">
     <circle r="18" fill="#1C6BA8" stroke="#FFFFFF" stroke-width="2.5"/>
     <g transform="scale(.28)">${creatureSvg(cameraTarget.def.id, { glow: !!cameraTarget.def.glows })}</g>
    </g>
   </g>
  </g>`;
 }

 function showDiscoveryBanner(id, isNew){
  bannerTimer = 2.8;
  bannerG.innerHTML = '';
  const def = CREATURE_BY_ID[id];
  const v = ctx.view;
  const by = -v.cy + (v.W >= 860 ? 114 : 156);
  if(showWordLabels() && ctx.wordBanner){
   ctx.wordBanner(bannerG, def.name.toUpperCase(), {
    x: 0,
    y: by,
    bg: def.rare ? '#5C430F' : '#14325C',
    stroke: def.rare ? '#FFD23F' : '#4FD7EB',
    textColor: '#FFF8DC',
    act: 'banner'
   });
  }else{
   bannerG.innerHTML = `<g data-act="banner" transform="translate(0 ${by})" style="cursor:pointer">
    <circle r="42" fill="#FFFFFF" stroke="${def.rare ? '#FFD23F' : '#1E9AD6'}" stroke-width="5"/>
    <g transform="scale(.64)">${creatureSvg(id, { glow: true })}</g>
    ${isNew ? `<g transform="translate(28 -28)">${STAR_SVG(14, '#FFCF33')}</g>` : ''}
   </g>`;
  }
 }

 function showWhisperCue(sx, sy){
  whisperTimer = 2.4;
  const v = ctx.view;
  const x = ctx.clamp(sx, -v.W / 2 + 125, v.W / 2 - 125);
  const y = ctx.clamp(sy - 72, -v.cy + 140, v.H - v.cy - 180);
  whisperG.innerHTML = `<g class="word-pop" transform="translate(${x.toFixed(1)} ${y.toFixed(1)})">
   <rect x="-118" y="-22" width="236" height="44" rx="22" fill="#1C2C66" fill-opacity=".92" stroke="#B8F7FF" stroke-width="3"/>
   <text y="6" text-anchor="middle" font-size="16" font-weight="800" fill="#E6FBFF" style="font-family:inherit">${showWordLabels() ? 'SHH... HOLD STILL!' : 'SHH...'}</text>
  </g>`;
 }

 function showBottleModal(){
  bottleScrollOpen = true;
  const v = ctx.view;
  modalG.innerHTML = `<g data-act="closeBottle" style="cursor:pointer">
   <rect x="${-v.W / 2 - 4}" y="${-v.cy - 4}" width="${v.W + 8}" height="${v.H + 8}" fill="#0B1933" opacity=".52"/>
   <g transform="translate(0 -12)">
    <rect x="-175" y="-128" width="350" height="256" rx="22" fill="#FFF3CF" stroke="#C99646" stroke-width="8"/>
    <rect x="-190" y="-138" width="380" height="26" rx="13" fill="#E6C785" stroke="#B58235" stroke-width="4"/>
    <rect x="-190" y="112" width="380" height="26" rx="13" fill="#E6C785" stroke="#B58235" stroke-width="4"/>
    <rect x="-136" y="-82" width="272" height="164" rx="14" fill="#7CE4FF" stroke="#3B94C2" stroke-width="4"/>
    <circle cx="88" cy="-42" r="24" fill="#FFE047"/>
    <path d="M-136 22Q-80 2 -20 22T136 22V82H-136z" fill="#1E8EB8"/>
    <g transform="translate(-48 6) scale(.62)">${creatureSvg('dolphin', { glow: false })}</g>
    <g transform="translate(46 42) scale(.55)">${HEART_SVG(1.3, '#FF5E89')}</g>
    <circle cx="144" cy="-102" r="24" fill="#3FA34D" stroke="#fff" stroke-width="4"/>
    <path d="M134 -102l7 7 14-15" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
   </g>
  </g>`;
 }

 function dropFood(wx, wy){
  feedCount = 0;
  sound.plop();
  ctx.say('food');
  const cols = ['#FF7A2F', '#FFCF33', '#F0507E', '#6CBF5B', '#58B6F0'];
  for(let i = 0; i < 6; i++){
   const px = wx + randRange(-55, 55);
   const py = wy + randRange(-15, 25);
   const g = ctx.G(fxWorldG, `<circle r="8" fill="${cols[i % cols.length]}" stroke="#FFFFFF" stroke-width="2"/>`, px, py);
   pellets.push({ x: px, y: py, vy: randRange(36, 56), age: 0, g });
  }
 }

 function spawnWorldBubble(x, y, r = 10){
  const g = ctx.G(fxWorldG, `<circle r="${r}" fill="url(#odBubbleGrad)" stroke="#FFFFFF" stroke-width="2"/>`, x, y);
  g.setAttribute('pointer-events', 'none');
  bubbles.push({ x, y, vy: randRange(-48, -82), age: 0, life: randRange(1.2, 2.4), g });
 }

 function snapPhoto(ent){
  if(!ent) return;
  const cid = ent.def.id;
  recordPhoto(cid);
  ent.found = true;
  sound.shutter();
  if(cid === 'whale') sound.whaleSong();
  flashTimer = 0.25;
  photoCardTimer = 2.6;
  modalG.innerHTML = `<g data-act="closePhoto" transform="translate(0 -12) rotate(-3)" style="cursor:pointer">${photoCardSvg(cid, 1.45, showWordLabels())}</g>`;
  ctx.burst(0, -12, ['#FFCF33', '#8FE4FF', '#FFFFFF'], 14);
  if(cid === 'whale') ctx.say('whale', true);
  else ctx.say(cid, true);
  showDiscoveryBanner(cid, false);
  drawBottomBar(ctx.view);
  trackMission('snap_2_photos', 1);
  if(!questDid('photo', cid)) questGuess('photo', cid);
  if(cid === 'whale' && !questDid('find', cid)) questGuess('find', cid);
 }

 function triggerDiscover(entOrId, sx, sy){
  const id = typeof entOrId === 'string' ? entOrId : entOrId.def.id;
  const def = CREATURE_BY_ID[id];
  const isNew = markDiscovered(id);

  if(id === 'whale'){
   const ent = typeof entOrId === 'object' ? entOrId : entities.find(e => e.def.id === 'whale');
   if(ent) snapPhoto(ent);
   return;
  }

  sound.scoop();
  if(isNew) ctx.later(() => sound.yay(), 180);
  ctx.say(id, true);
  showDiscoveryBanner(id, isNew);
  drawBottomBar(ctx.view);

  /* Mission tracking */
  questDid('find', id);
  if(def && def.mech === 'still') trackMission('shy_friend', 1, true);
  if(def && def.glows && def.zone === 'dark') trackMission('deep_glow_2', 1);

  /* Bubble scoop animation up toward aquarium button */
  const v = ctx.view;
  const screenY = sy - v.cy - camY;
  const bubbleArt = ctx.G(
   ctx.layers.fx,
   `<g><circle r="48" fill="url(#odBubbleGrad)" stroke="#FFFFFF" stroke-width="4"/><g transform="scale(.58)">${creatureSvg(id, { glow: true })}</g></g>`,
   sx,
   screenY,
   0.45
  );
  bubbleArt.setAttribute('pointer-events', 'none');
  scoops.push({
   g: bubbleArt,
   x0: sx,
   y0: screenY,
   x1: 1.5 * Math.min(118, (v.W - 80) / 4.2),
   y1: v.H - v.cy - 68,
   t: 0,
   dur: 1.25
  });
  ctx.burst(sx, screenY, ['#8FE4FF', '#FFFFFF', '#FFE047', def.color], 12);

  if(id === 'bottle'){
   ctx.later(() => showBottleModal(), 650);
  }
 }

 function openHideSpot(hs){
  if(hs.opened) return;
  hs.opened = true;
  sound.splash();
  hs.node.innerHTML = `<g data-act="hide" data-id="${hs.id}" style="cursor:pointer">${hidingSpotSvg(hs.type, true)}</g>`;
  if(hs.sparkle){ hs.sparkle.remove(); hs.sparkle = null; }
  for(let i = 0; i < 6; i++) spawnWorldBubble(hs.x + randRange(-24, 24), hs.y - 10, randRange(6, 12));

  if(hs.creatureId){
   trackMission('peek_2_hides', 1);
   const def = CREATURE_BY_ID[hs.creatureId];
   if(hs.creatureId === 'bottle'){
    triggerDiscover('bottle', hs.x, hs.y - 30);
   }else{
    spawnEntity(def, { x: hs.x, y: hs.y - 26, found: true });
    const ent = entities[entities.length - 1];
    ent.swimmingOut = true;
    ent.vx = (hs.x < 0 ? 1 : -1) * Math.max(46, def.speed);
    ent.dir = ent.vx >= 0 ? 1 : -1;
    const wrap = ctx.G(critG, '', ent.x, ent.y);
    const art = ctx.G(wrap, `<g data-act="creature" data-id="${ent.def.id}" style="cursor:pointer">${creatureSvg(ent.def.id, { scale: ent.def.scale, tint: ent.def.id === 'octopus' ? OCTO_COLORS[ent.octoColorIdx] : null, glow: true })}</g>`);
    ent.node = wrap;
    ent.artNode = art;
    triggerDiscover(ent, hs.x, hs.y - 36);
   }
  }else{
   sound.bubble(1.3);
  }
 }

 function draw(){
  const v = ctx.view;
  camY = ctx.clamp(camY, 0, Math.max(0, WORLD_H - v.H));
  hideSpots.forEach(hs => {
   if(hs.rawX === undefined) hs.rawX = hs.x;
   hs.x = clampHideX(hs.rawX, v);
   if(hs.node) ctx.put(hs.node, hs.x, hs.y);
   if(hs.sparkle) ctx.put(hs.sparkle, hs.x + 28, hs.y - 26);
  });
  drawDepthMeter(v);
  renderMissionBubble(missionG, v);
  questBtnG.innerHTML = '';
  quest.button(questBtnG, v.W / 2 - 58, -v.cy + (v.W < 860 && v.k < .7 ? 320 : Math.max(168, 96 / v.k + 46)));
  drawBottomBar(v);
  drawCameraButton(v);
 }

 draw();
 if(quest.active()) quest.sayStep();
 else ctx.say('dive');

 /* Main dive animation loop */
 startLoop((dt, t) => {
  const v = ctx.view;
  const maxCam = Math.max(0, WORLD_H - v.H);

  /* Relative joystick / press-hold steering on mobile */
  if(steering && steerJoy){
   shyApproach = false;
   if(steerJoy.active){
    const jdx = steerJoy.curX - steerJoy.x0;
    const jdy = steerJoy.curY - steerJoy.y0;
    const mag = Math.hypot(jdx, jdy);
    if(mag > 8){
     const pull = Math.min(1, mag / 85);
     const step = pull * 145;
     target = {
      x: ctx.clamp(subX + (jdx / mag) * step, -v.W / 2 + 88, v.W / 2 - 88),
      y: ctx.clamp(subY + (jdy / mag) * step, 100, WORLD_H - 110)
     };
    }else{
     target = null;
    }
   }else if(v.W <= 860 && performance.now() - steerJoy.downAt > 160){
    let wy = steerJoy.curY - (-v.cy - camY);
    if(wy > subY + 20) wy -= 115;
    const relY = (steerJoy.curY + v.cy) / v.H;
    if(relY > 0.72) wy += 120;
    else if(relY < 0.25) wy -= 120;
    target = { x: steerJoy.curX, y: ctx.clamp(wy, 100, WORLD_H - 110) };
   }
  }

  /* Smooth submarine steering (gentle slow glide if approaching shy creature) */
  if(target){
   const dx = target.x - subX;
   const dy = target.y - subY;
   const dist = Math.hypot(dx, dy);
   if(dist > 8){
    const cap = shyApproach ? 36 : 265;
    const desiredSpeed = Math.min(cap, dist * (shyApproach ? 1.5 : 3.1));
    const tx = (dx / dist) * desiredSpeed;
    const ty = (dy / dist) * desiredSpeed;
    subVx += (tx - subVx) * Math.min(1, dt * 6.5);
    subVy += (ty - subVy) * Math.min(1, dt * 6.5);
    if(Math.abs(dx) > 6) facing = dx >= 0 ? 1 : -1;
   }else{
    subVx *= Math.pow(0.08, dt);
    subVy *= Math.pow(0.08, dt);
    if(!steering){
     target = null;
     shyApproach = false;
    }
   }
  }else{
   subVx *= Math.pow(0.06, dt);
   subVy *= Math.pow(0.06, dt);
  }

  subX = ctx.clamp(subX + subVx * dt, -v.W / 2 + 88, v.W / 2 - 88);
  subY = ctx.clamp(subY + subVy * dt, 100, WORLD_H - 110);
  const subSpeed = Math.hypot(subVx, subVy);

  const desiredCam = ctx.clamp(subY - v.H * 0.44, 0, maxCam);
  camY += (desiredCam - camY) * Math.min(1, dt * 3.8);

  const worldShiftY = -v.cy - camY;
  ctx.put(worldG, 0, worldShiftY);
  ctx.put(glowWorldG, 0, worldShiftY);

  /* Depth gradient interpolation */
  const zoneFrac = ctx.clamp(camY / (WORLD_H - Math.max(100, v.H)), 0, 1);
  const zIdx = Math.min(2, Math.floor(zoneFrac * 3));
  const localT = zoneFrac * 3 - zIdx;
  const stop0 = document.getElementById('odOceanStop0');
  const stop1 = document.getElementById('odOceanStop1');
  if(stop0) stop0.setAttribute('stop-color', lerpHex(ZONES[zIdx].top, ZONES[zIdx + 1].top, localT));
  if(stop1) stop1.setAttribute('stop-color', lerpHex(ZONES[zIdx].bot, ZONES[zIdx + 1].bot, localT));

  raysG.setAttribute('opacity', Math.max(0, 1 - camY / 850).toFixed(2));
  surfG.setAttribute('transform', `translate(${Math.sin(t * 0.7) * 18} 0)`);
  ctx.put(buoyG, -190, 44 + Math.sin(t * 2.1) * 5, 1, Math.sin(t * 1.6) * 5);

  /* Headlight auto-on in Deep Dark */
  headlightOn = subY > 2180;
  if(headlightOn !== lastHeadlight){
   lastHeadlight = headlightOn;
   redrawSub();
   if(headlightOn) sound.headlight();
  }
  const darkAlpha = ctx.clamp((subY - 2160) / 380, 0, 0.88);
  darkOverlay.setAttribute('opacity', darkAlpha.toFixed(2));

  const wantAngle = facing >= 0 ? 0 : 180;
  if(subSpeed > 18){
   const rawAng = Math.atan2(subVy, subVx) * 180 / Math.PI;
   beamAngle = facing >= 0 ? ctx.clamp(rawAng, -35, 35) : ctx.clamp(rawAng > 0 ? rawAng - 180 : rawAng + 180, -35, 35);
  }else{
   beamAngle *= Math.pow(0.2, dt);
  }
  beamCone.setAttribute('opacity', headlightOn ? '0.92' : '0');
  beamCone.setAttribute('transform', `rotate(${(facing >= 0 ? beamAngle : -beamAngle).toFixed(1)} 74 -1)`);

  const subScreenX = subX;
  const subScreenY = subY + worldShiftY;
  if(beamCutEl && darkAlpha > 0.02){
   const rad = (wantAngle + beamAngle) * Math.PI / 180;
   const lx = subScreenX + Math.cos(rad) * 20;
   const ly = subScreenY + Math.sin(rad) * 20;
   const cx1 = subScreenX + Math.cos(rad) * 210;
   const cy1 = subScreenY + Math.sin(rad) * 210;
   const cx2 = subScreenX + Math.cos(rad) * 340;
   const cy2 = subScreenY + Math.sin(rad) * 340;
   beamCutEl.innerHTML =
    `<circle cx="${lx.toFixed(1)}" cy="${ly.toFixed(1)}" r="105" fill="#000000" opacity=".68"/>` +
    `<circle cx="${cx1.toFixed(1)}" cy="${cy1.toFixed(1)}" r="155" fill="#000000" opacity=".55"/>` +
    `<circle cx="${cx1.toFixed(1)}" cy="${cy1.toFixed(1)}" r="110" fill="#000000" opacity=".95"/>` +
    `<circle cx="${cx2.toFixed(1)}" cy="${cy2.toFixed(1)}" r="125" fill="#000000" opacity=".62"/>` +
    `<circle cx="${subScreenX.toFixed(1)}" cy="${subScreenY.toFixed(1)}" r="95" fill="#000000" opacity=".82"/>`;
  }

  const bob = Math.sin(t * 2.5) * 4;
  const tilt = ctx.clamp(subVy * 0.06, -16, 16) * facing;
  subG.setAttribute('transform', `translate(${subX.toFixed(1)} ${(subY + bob).toFixed(1)}) scale(${facing} 1) rotate(${tilt.toFixed(1)})`);
  pilotFlipped = facing < 0;
  if(subPilotEl){
   subPilotEl.setAttribute('transform', pilotFlipped ? 'translate(8 -4) scale(-1 1)' : 'translate(8 -4)');
  }
  if(Math.random() < (subSpeed > 30 ? 0.25 : 0.04)){
   spawnWorldBubble(subX - facing * 82, subY + randRange(-8, 12), randRange(4, 9));
  }

  const ms = document.getElementById('odMeterSub');
  if(ms && meterG._h){
   ms.setAttribute('transform', `translate(0 ${((subY / WORLD_H) * meterG._h).toFixed(1)})`);
  }

  if(target && steering){
   rippleG.setAttribute('opacity', '0.55');
   ctx.put(rippleG, target.x, target.y, 1 + 0.35 * Math.sin(t * 7));
  }else{
   rippleG.setAttribute('opacity', '0');
  }

  const inDark = camY > 1500;
  moteNodes.forEach(({ m, g }) => {
   const wy = (((m.y - t * m.speed) % WORLD_H) + WORLD_H) % WORLD_H;
   ctx.put(g, m.x + Math.sin(t + m.ph) * 14, wy);
   if(inDark){
    g.setAttribute('opacity', (0.28 + 0.45 * (0.5 + 0.5 * Math.sin(t * 3 + m.ph))).toFixed(2));
   }
  });

  extraJellyNodes.forEach(({ j, g }) => {
   ctx.put(g, j.x + Math.sin(t * 0.6 + j.ph) * 28, j.y + Math.sin(t * 1.6 + j.ph) * 16);
  });

  if(dailyVisitor && !dailyVisitor.caught){
   dailyVisitor.x += dailyVisitor.vx * dt;
   if(dailyVisitor.x < -300){ dailyVisitor.x = -300; dailyVisitor.vx = Math.abs(dailyVisitor.vx); }
   if(dailyVisitor.x > 300){ dailyVisitor.x = 300; dailyVisitor.vx = -Math.abs(dailyVisitor.vx); }
   const dy = Math.sin(t * 2.2) * 14;
   const face = dailyVisitor.daily.icon === 'narwhal' ? (dailyVisitor.vx >= 0 ? 1 : -1) : 1;
   dailyVisitor.node.setAttribute('transform', `translate(${dailyVisitor.x.toFixed(1)} ${(dailyVisitor.y + dy).toFixed(1)}) scale(${face} 1)`);
   if(Math.hypot(subX - dailyVisitor.x, subY - dailyVisitor.y) < 115){
    catchOceanDaily();
   }
  }

  hideSpots.forEach(hs => {
   if(!hs.opened && hs.creatureId){
    hs.node.setAttribute('transform', `translate(${hs.x} ${hs.y}) rotate(${(Math.sin(t * 4.2 + hs.x * 0.05) * 4).toFixed(1)})`);
    if(hs.sparkle){
     ctx.put(hs.sparkle, hs.x + 28, hs.y - 26 + Math.sin(t * 3) * 5, 0.8 + 0.25 * Math.sin(t * 5));
    }
    if(Math.hypot(subX - hs.x, subY - hs.y) < 105){
     openHideSpot(hs);
    }
   }
  });

  for(let i = pellets.length - 1; i >= 0; i--){
   const p = pellets[i];
   p.age += dt;
   p.x += Math.sin(t * 3 + i) * 12 * dt;
   p.y += p.vy * dt;
   ctx.put(p.g, p.x, p.y);
   if(p.age > 9 || p.y > WORLD_H - 40){
    p.g.remove();
    pellets.splice(i, 1);
   }
  }

  for(let i = bubbles.length - 1; i >= 0; i--){
   const b = bubbles[i];
   b.age += dt;
   b.x += Math.sin(t * 5 + i) * 18 * dt;
   b.y += b.vy * dt;
   ctx.put(b.g, b.x, b.y, 1 + b.age * 0.15);
   b.g.setAttribute('opacity', Math.max(0, 1 - b.age / b.life).toFixed(2));
   if(b.age >= b.life){
    b.g.remove();
    bubbles.splice(i, 1);
   }
  }

  for(let i = scoops.length - 1; i >= 0; i--){
   const sc = scoops[i];
   sc.t += dt;
   const u = Math.min(1, sc.t / sc.dur);
   const ease = 1 - Math.pow(1 - u, 3);
   ctx.put(
    sc.g,
    sc.x0 + (sc.x1 - sc.x0) * ease + Math.sin(u * 6.28) * 32,
    sc.y0 + (sc.y1 - sc.y0) * ease - Math.sin(u * Math.PI) * 70,
    u < 0.3 ? 0.45 + (u / 0.3) * 0.7 : 1.15 - (u - 0.3) * 0.85
   );
   if(u >= 1){
    sc.g.remove();
    scoops.splice(i, 1);
   }
  }

  /* Update creatures, discovery mechanics & universal camera target */
  let bestCam = null;
  let bestCamScore = Infinity;

  entities.forEach(ent => {
   const def = ent.def;
   const distSub = Math.hypot(ent.x - subX, ent.y - subY);
   if(ent.eatCd > 0) ent.eatCd -= dt;

   if(def.id === 'octopus'){
    ent.octoTimer += dt;
    if(ent.octoTimer > 2.2){
     ent.octoTimer = 0;
     ent.octoColorIdx = (ent.octoColorIdx + 1) % OCTO_COLORS.length;
     if(ent.artNode){
      ent.artNode.innerHTML = `<g data-act="creature" data-id="octopus" style="cursor:pointer">${creatureSvg('octopus', { scale: def.scale, tint: OCTO_COLORS[ent.octoColorIdx] })}</g>`;
     }
    }
   }

   /* Food-loving creatures eat pellets (even after discovery, for counting & feed_3 mission!) */
   if(def.mech === 'food' && pellets.length > 0 && ent.eatCd <= 0){
    let best = null, bestD = 420;
    for(const p of pellets){
     const d = Math.hypot(p.x - ent.x, p.y - ent.y);
     if(d < bestD){ bestD = d; best = p; }
    }
    if(best){
     const dx = best.x - ent.x;
     const dy = best.y - ent.y;
     const d = Math.max(1, Math.hypot(dx, dy));
     ent.vx = (dx / d) * (def.speed * 2.1);
     ent.vy = (dy / d) * (def.speed * 2.1);
     ent.dir = dx >= 0 ? 1 : -1;
     if(d < 42){
      best.g.remove();
      const idx = pellets.indexOf(best);
      if(idx >= 0) pellets.splice(idx, 1);
      ent.eatCd = 0.85;
      feedCount++;
      sound.munch();
      ctx.burst(ent.x, ent.y + worldShiftY, ['#FF5E89', '#FFCF33', '#FFFFFF'], 7);
      spawnCountPop(ctx.layers.fx, ent.x, ent.y + worldShiftY - 34, feedCount);
      trackMission('feed_3', 1);
      const hitQuest = questDid('feed', def.id) || questDid('find', def.id);
      if(feedCount <= 6 && !hitQuest) speakLine(countWord(feedCount));
      if(!ent.found){
       ent.found = true;
       triggerDiscover(ent, ent.x, ent.y);
      }else if(hitQuest){
       ctx.say('q_yes', true);
      }
     }
    }
   }else if(def.mech === 'still' && !ent.found){
    if(distSub < 250){
     if(subSpeed > 75){
      const awayX = ent.x - subX;
      ent.vx = (awayX >= 0 ? 1 : -1) * Math.max(def.speed * 1.4, 60);
      ent.stillProg = Math.max(0, ent.stillProg - dt * 0.8);
     }else if(subSpeed < 44){
      ent.stillProg = Math.min(1, ent.stillProg + dt * 0.84);
      const dx = subX - ent.x;
      const dy = subY - ent.y;
      const d = Math.max(1, Math.hypot(dx, dy));
      if(d > 90){
       ent.vx = (dx / d) * 32;
       ent.vy = (dy / d) * 28;
      }else{
       ent.vx *= 0.88;
       ent.vy *= 0.88;
      }
      if(t - stillTickAt > 0.35 && ent.stillProg > 0.1){
       stillTickAt = t;
       sound.stillTick(ent.stillProg);
      }
      if(ent.stillProg >= 1){
       ent.found = true;
       triggerDiscover(ent, ent.x, ent.y);
      }
     }
    }else{
     ent.stillProg = Math.max(0, ent.stillProg - dt * 0.5);
    }
    if(ent.haloNode){
     const c = ent.haloNode.firstChild;
     c.setAttribute('opacity', ent.stillProg > 0.05 ? '0.95' : '0');
     c.setAttribute('stroke-dashoffset', (352 * (1 - ent.stillProg)).toFixed(1));
    }
   }else if(def.mech === 'light'){
    const rad = (wantAngle + beamAngle) * Math.PI / 180;
    const dx = ent.x - subX;
    const dy = ent.y - subY;
    const dot = (dx * Math.cos(rad) + dy * Math.sin(rad)) / Math.max(1, distSub);
    const inBeam = headlightOn && distSub < 380 && dot > 0.72;
    if(inBeam){
     const prevLit = ent.litProg;
     ent.litProg = Math.min(1, ent.litProg + dt * 1.45);
     if(ent.litProg >= 1 && !ent.found){
      ent.found = true;
      triggerDiscover(ent, ent.x, ent.y);
     }else if(prevLit < 1 && ent.litProg >= 1 && ent.found){
      if(questDid('find', def.id)) ctx.say('q_yes', true);
     }
    }else{
     ent.litProg = Math.max(0, ent.litProg - dt * 0.5);
    }
    if(ent.glowPin){
     ent.glowPin.setAttribute('opacity', (darkAlpha * (0.45 + 0.55 * (0.5 + 0.5 * Math.sin(t * 4 + ent.phase)))).toFixed(2));
     ctx.put(ent.glowPin, ent.x, ent.y);
    }
    if(ent.litNode){
     ent.litNode.setAttribute('opacity', (ent.found ? 0.95 : ent.litProg).toFixed(2));
    }
   }

   /* Universal camera eligibility (whale gets priority, unlit Deep Dark hidden) */
   const canPhoto = distSub < 300 && Math.abs(ent.y - camY - v.H / 2) < v.H * 0.55 &&
    (!def.glows || def.zone !== 'dark' || ent.found || ent.litProg > 0.3);
   if(canPhoto){
    const score = def.id === 'whale' ? -1000 : distSub;
    if(score < bestCamScore){
     bestCamScore = score;
     bestCam = ent;
    }
   }

   ent.x += ent.vx * dt;
   ent.y += ent.vy * dt + Math.sin(t * 1.8 + ent.phase) * 14 * dt;
   if(ent.x < -380){ ent.x = -380; ent.vx = Math.abs(ent.vx || def.speed); ent.dir = 1; }
   if(ent.x > 380){ ent.x = 380; ent.vx = -Math.abs(ent.vx || def.speed); ent.dir = -1; }
   ent.y = ctx.clamp(ent.y, def.yMin, def.yMax);
   ent.vy *= Math.pow(0.25, dt);

   const faceX = (def.id === 'jellyfish' || def.id === 'squid' || def.id === 'dumbo' || def.id === 'octopus') ? 1 : (def.id === 'turtle' ? -ent.dir : ent.dir);
   ent.node.setAttribute('transform', `translate(${ent.x.toFixed(1)} ${ent.y.toFixed(1)}) scale(${faceX} 1)`);
   if(ent.litNode){
    ent.litNode.setAttribute('transform', `translate(${ent.x.toFixed(1)} ${ent.y.toFixed(1)}) scale(${faceX} 1)`);
   }

   if(ent.hintNode && ent.hintNode.firstChild){
    const showHint = !ent.found && distSub < 260 && (def.mech === 'food' || def.mech === 'still');
    ent.hintNode.firstChild.setAttribute('opacity', showHint ? (0.65 + 0.3 * Math.sin(t * 5)).toFixed(2) : '0');
    ent.hintNode.setAttribute('transform', `translate(0 ${(-56 + Math.sin(t * 4) * 4).toFixed(1)}) scale(${faceX} 1)`);
   }
  });

  /* Refresh camera button when target changes */
  const newCamId = bestCam ? bestCam.def.id : null;
  if(newCamId !== lastCamTargetId){
   lastCamTargetId = newCamId;
   cameraTarget = bestCam;
   drawCameraButton(v);
  }else{
   cameraTarget = bestCam;
  }

  /* Transient timers */
  if(bannerTimer > 0){
   bannerTimer -= dt;
   if(bannerTimer <= 0) bannerG.innerHTML = '';
  }
  if(whisperTimer > 0){
   whisperTimer -= dt;
   if(whisperTimer <= 0) whisperG.innerHTML = '';
  }
  if(flashTimer > 0){
   flashTimer -= dt;
   flashRect.setAttribute('opacity', Math.max(0, flashTimer * 3.2).toFixed(2));
  }else{
   flashRect.setAttribute('opacity', '0');
  }
  if(photoCardTimer > 0){
   photoCardTimer -= dt;
   if(photoCardTimer <= 0 && !bottleScrollOpen) modalG.innerHTML = '';
  }
 });

 diveScreen = {
  say: quest.active() ? quest.step().line : 'dive',
  down(p, id, t){
   const actEl = getAct(t);
   const act = actEl && actEl.getAttribute('data-act');

   if(act === 'closeBottle'){
    bottleScrollOpen = false;
    modalG.innerHTML = '';
    sound.pop();
    return;
   }
   if(act === 'closePhoto'){
    photoCardTimer = 0;
    modalG.innerHTML = '';
    sound.pop();
    return;
   }
   if(act === 'banner'){
    bannerTimer = 0;
    bannerG.innerHTML = '';
    sound.pop();
    return;
   }
   if(act === 'questOpen'){ sound.pop(); openQuests(); return; }
   if(act === 'questSpeak'){ sound.pop(); quest.sayStep(); return; }
   if(act === 'questStop'){ sound.pop(); quest.stop(); activeMissionRefresh(); return; }
   if(act === 'buoy' && quest.active()){ sound.buoyBell(); quest.sayStep(); return; }
   if(act === 'missionSpeak' || act === 'buoy'){
    if(act === 'buoy') sound.buoyBell();
    else sound.pop();
    ctx.burst(p.x, p.y, ['#8FE4FF', '#FFCF33', '#FFFFFF'], 8);
    speakLine(getCurrentMission().prompt);
    return;
   }
   if(act === 'missionSkip'){
    sound.pop();
    advanceMission(true);
    ctx.burst(p.x, p.y, ['#8FE4FF', '#FFCF33', '#FFFFFF'], 7);
    return;
   }
   if(act === 'dailySurprise'){
    catchOceanDaily();
    return;
   }
   if(act === 'pilot'){
    state.pilot = state.pilot === 'bunny' ? 'frog' : 'bunny';
    saveState(state);
    sound.pop();
    ctx.say(state.pilot, true);
    redrawSub();
    drawBottomBar(ctx.view);
    return;
   }
   if(act === 'food'){
    dropFood(subX + facing * 42, subY + 26);
    return;
   }
   if(act === 'book'){
    sound.pop();
    enterBook('dive');
    return;
   }
   if(act === 'aquarium'){
    sound.splash();
    newFindPulse = false;
    enterAquarium();
    return;
   }
   if(act === 'camera'){
    const snap = cameraTarget || entities.find(e => e.def.id === 'whale');
    if(snap) snapPhoto(snap);
    return;
   }
   if(act === 'zone'){
    const zid = actEl.getAttribute('data-zone');
    const z = ZONES.find(zz => zz.id === zid);
    if(z){
     shyApproach = false;
     sound.bubble(zid === 'dark' ? 0.8 : 1.3);
     target = { x: subX, y: (z.y0 + z.y1) / 2 };
    }
    return;
   }
   if(act === 'hide'){
    const hid = actEl.getAttribute('data-id');
    const hs = hideSpots.find(h => h.id === hid);
    if(hs) openHideSpot(hs);
    return;
   }
   if(act === 'creature'){
    const cid = actEl.getAttribute('data-id');
    const ent = entities.find(e => e.def.id === cid);
    if(!ent) return;
    const want = quest.step();
    if(want && want.kind === 'find'){
     const visible = !ent.def.glows || ent.def.zone !== 'dark' || ent.found || ent.litProg > 0.35;
     if(cid === want.target && ent.found){ if(questDid('find', cid)) ctx.say('q_yes', true); return; }
     if(cid !== want.target && visible && questGuess('find', cid)){ sound.pop(); ctx.say('q_no', true); return; }
    }
    if(want && want.kind === 'find' && cid === want.target && ent.def.mech === 'food' && !ent.found){
     sound.pop();
     ctx.say('q_snack', true);
     return;
    }
    /* Shy creature gentle brake & whisper cue instead of ramming! */
    if(ent.def.mech === 'still' && !ent.found){
     const dist = Math.hypot(ent.x - subX, ent.y - subY);
     subVx *= 0.2;
     subVy *= 0.2;
     if(dist < 190){
      target = null;
      shyApproach = false;
     }else{
      const ang = Math.atan2(subY - ent.y, subX - ent.x);
      target = {
       x: ctx.clamp(ent.x + Math.cos(ang) * 145, -ctx.view.W / 2 + 88, ctx.view.W / 2 - 88),
       y: ctx.clamp(ent.y + Math.sin(ang) * 145, 100, WORLD_H - 110)
      };
      shyApproach = true;
     }
     sound.stillTick(0.25);
     ctx.say('shy_cue', true);
     showWhisperCue(ent.x, ent.y + (-ctx.view.cy - camY));
     return;
    }
    if(cid === 'whale'){
     snapPhoto(ent);
     return;
    }
    if(ent.def.mech === 'light' && ent.litProg > 0.35){
     ent.found = true;
     triggerDiscover(ent, ent.x, ent.y);
     return;
    }
    if(ent.found && Date.now() - lastSayAt > 1200){
     lastSayAt = Date.now();
     sound.bubble(1.3);
     const kidKey = 'kid:ocean:' + cid;
     if(Playroom.audio && Playroom.audio.hasClip && Playroom.audio.hasClip(kidKey)){
      Playroom.audio.playClip(kidKey, true);
     }else{
      ctx.say(cid, true);
     }
     showDiscoveryBanner(cid, false);
     return;
    }
   }

   /* Ignore steering taps on HUD band */
   if(p.y < -ctx.view.cy + 96) return;
   shyApproach = false;
   steering = true;
   steerJoy = { x0: p.x, y0: p.y, curX: p.x, curY: p.y, downAt: performance.now(), active: false };
   if(ctx.view.W > 860){
    const wy = p.y - (-ctx.view.cy - camY);
    target = { x: p.x, y: ctx.clamp(wy, 100, WORLD_H - 110) };
   }
   sound.bubble(0.95);
  },
  move(p){
   if(!steering || !steerJoy) return;
   const v = ctx.view;
   steerJoy.curX = p.x;
   steerJoy.curY = p.y;
   if(v.W <= 860){
    const dx = p.x - steerJoy.x0;
    const dy = p.y - steerJoy.y0;
    const dist = Math.hypot(dx, dy);
    if(dist > 14) steerJoy.active = true;
    if(steerJoy.active){
     const cap = 64;
     const s = dist > cap ? cap / dist : 1;
     const tx = steerJoy.x0 + dx * s;
     const ty = steerJoy.y0 + dy * s;
     joyG.innerHTML =
      `<circle cx="${steerJoy.x0.toFixed(1)}" cy="${steerJoy.y0.toFixed(1)}" r="54" fill="#FFFFFF" fill-opacity=".14" stroke="#FFFFFF" stroke-opacity=".55" stroke-width="3"/>` +
      `<line x1="${steerJoy.x0.toFixed(1)}" y1="${steerJoy.y0.toFixed(1)}" x2="${tx.toFixed(1)}" y2="${ty.toFixed(1)}" stroke="#8FE4FF" stroke-opacity=".6" stroke-width="6" stroke-linecap="round"/>` +
      `<circle cx="${tx.toFixed(1)}" cy="${ty.toFixed(1)}" r="22" fill="#8FE4FF" fill-opacity=".62" stroke="#FFFFFF" stroke-width="3"/>`;
    }
    return;
   }
   let wy = p.y - (-v.cy - camY);
   const relY = (p.y + v.cy) / v.H;
   if(relY > 0.72) wy += 120;
   else if(relY < 0.25) wy -= 120;
   target = { x: p.x, y: ctx.clamp(wy, 100, WORLD_H - 110) };
  },
  up(_p, _id, cancel){
   joyG.innerHTML = '';
   if(!cancel && steerJoy){
    if(steerJoy.active){
     target = null;
    }else if(ctx.view.W <= 860 && performance.now() - steerJoy.downAt <= 320){
     const wy = steerJoy.y0 - (-ctx.view.cy - camY);
     target = { x: steerJoy.x0, y: ctx.clamp(wy, 100, WORLD_H - 110) };
    }
   }
   steering = false;
   steerJoy = null;
  },
  layout: draw,
  hint: () => [[subX + 120, subY - ctx.view.cy - camY + 120]]
 };
 ctx.setScreen(diveScreen);

 if(token !== sceneToken) return;
 ctx.idle();
}

/* ===== SCENE 2: The Aquarium ===== */
function enterAquarium(){
 sceneToken++;
 stopLoop();
 ctx.clearAll();
 ctx.layers.tray.innerHTML = '';
 ctx.layers.cust.innerHTML = '';
 ctx.layers.stage.innerHTML = '';
 ctx.drawPips(null, 0);
 if(Playroom.audio && Playroom.audio.stopKidRecord) Playroom.audio.stopKidRecord(true);
 ctx.setNav('dashboard', ctx.goDashboard);
 newFindPulse = false;

 let showDecorTray = false;
 let lightIdx = Math.max(0, LIGHTS.findIndex(l => l.id === state.light));
 let dragFish = null;
 let dragDecor = null;
 let dragStart = null;
 let dragMoved = 0;
 let lastSayAt = 0;
 let aqFeedCount = 0;
 let trickBannerTimer = 0;
 let photoZoomTimer = 0;
 let volcanoCd = 2.0;

 const stage = ctx.layers.stage;
 const waterBgG = ctx.G(stage, '');
 const wallPropG = ctx.G(stage, '');
 const raysG = ctx.G(stage, '');
 const decorG = ctx.G(stage, '');
 const fishG = ctx.G(stage, '');
 const fxTankG = ctx.G(stage, '');
 const glassG = ctx.G(stage, '');
 const hudG = ctx.G(stage, '');
 const trayG = ctx.G(stage, '');
 const bannerG = ctx.G(stage, '');
 const modalG = ctx.G(stage, '');

 activeMissionRefresh = () => drawHud(ctx.view);

 function applyTankLight(){
  const L = LIGHTS[lightIdx];
  state.light = L.id;
  saveState(state);
  ctx.setTheme(L.mid);
  ctx.setBackdrop((v, l) => {
   l.wall.innerHTML =
    `<rect x="${-v.W / 2 - 4}" y="${-v.cy - 4}" width="${v.W + 8}" height="${v.H + 8}" fill="${L.mid}"/>` +
    `<rect x="${-v.W / 2 - 4}" y="${-v.cy - 4}" width="${v.W + 8}" height="${v.H * 0.42}" fill="${L.top}" opacity=".68"/>` +
    `<rect x="${-v.W / 2 - 4}" y="${-v.cy + v.H * 0.56}" width="${v.W + 8}" height="${v.H * 0.5}" fill="${L.bot}" opacity=".65"/>`;
   l.counter.innerHTML = '';
  });
  raysG.innerHTML =
   `<polygon points="-240,-450 -100,-450 -20,260 -200,260" fill="${L.beam}" opacity=".16"/>` +
   `<polygon points="100,-450 240,-450 310,260 140,260" fill="${L.beam}" opacity=".14"/>`;
 }

 const swimList = CREATURES.filter(c => state.discovered[c.id] && !c.photoOnly && !c.propOnly);
 const fishNodes = swimList.map((def, i) => {
  const saved = state.creaturePos[def.id];
  const v = ctx.view;
  const x = saved ? ctx.clamp(saved.x, -v.W / 2 + 80, v.W / 2 - 80) : ctx.rnd(-Math.min(280, v.W * 0.3), Math.min(280, v.W * 0.3));
  const y = saved ? ctx.clamp(saved.y, -v.cy + 150, v.H - v.cy - 200) : ctx.rnd(-v.cy + 180, Math.min(40, v.H - v.cy - 240));
  const ent = {
   def,
   x,
   y,
   vx: (i % 2 === 0 ? 1 : -1) * ctx.rnd(18, Math.max(28, def.speed * 0.65)),
   vy: 0,
   dir: i % 2 === 0 ? 1 : -1,
   phase: Math.random() * 6.28,
   trickT: 0,
   octoIdx: Math.floor(Math.random() * OCTO_COLORS.length),
   node: null,
   artNode: null
  };
  const wrap = ctx.G(fishG, '', x, y);
  const art = ctx.G(wrap, `<g data-act="fish" data-id="${def.id}" style="cursor:pointer">${creatureSvg(def.id, { scale: def.scale, tint: def.id === 'octopus' ? OCTO_COLORS[ent.octoIdx] : null, glow: !!def.glows })}</g>`);
  ent.node = wrap;
  ent.artNode = art;
  return ent;
 });

 const aqBubbles = [];
 function spawnAqBubble(x, y, r = 18){
  const g = ctx.G(fxTankG, `<circle data-act="bubble" r="${r}" fill="url(#odBubbleGrad)" stroke="#FFFFFF" stroke-width="2.5" style="cursor:pointer"/>`, x, y);
  const b = { x, y, r, vy: ctx.rnd(-48, -76), ph: Math.random() * 6.28, g, age: 0 };
  g.bubble = b;
  aqBubbles.push(b);
 }

 const aqFood = [];
 function sprinkleFood(){
  aqFeedCount = 0;
  sound.plop();
  ctx.say('food');
  const v = ctx.view;
  const cols = ['#FF7A2F', '#FFCF33', '#F0507E', '#6CBF5B', '#58B6F0'];
  for(let i = 0; i < 8; i++){
   const px = ctx.rnd(-Math.min(280, v.W * 0.34), Math.min(280, v.W * 0.34));
   const py = -v.cy + 88 + ctx.rnd(-16, 20);
   const g = ctx.G(fxTankG, `<circle r="8.5" fill="${cols[i % cols.length]}" stroke="#FFFFFF" stroke-width="2"/>`, px, py);
   g.setAttribute('pointer-events', 'none');
   aqFood.push({ x: px, y: py, vy: ctx.rnd(34, 58), age: 0, g });
  }
 }

 const decorOpen = {};
 function renderDecorations(){
  const v = ctx.view;
  const sandY = v.H - v.cy - 134;
  decorG.innerHTML = '';
  state.decorations.forEach(d => {
   const isOpen = !!decorOpen[d.id];
   const g = ctx.G(decorG, `<g data-act="decor" data-id="${d.id}" style="cursor:pointer">${decorSvg(d.type, isOpen)}</g>`, d.x, sandY);
   d.node = g;
  });
  if(state.discovered.bottle){
   ctx.G(decorG, `<g data-act="bottle" transform="scale(.78)" style="cursor:pointer">${creatureSvg('bottle', { glow: true })}</g>`, -Math.min(310, v.W * 0.35), sandY - 12);
  }
 }

 function renderWallProps(v){
  wallPropG.innerHTML = '';
  const pinned = (Array.isArray(state.pinnedPhotos) && state.pinnedPhotos.length)
   ? state.pinnedPhotos
   : (state.discovered.whale ? ['whale'] : []);
  if(pinned.length){
   const n = pinned.length;
   const gap = Math.min(130, (v.W - 220) / Math.max(1, n));
   const py = -v.cy + 158;
   pinned.forEach((cid, i) => {
    const px = (i - (n - 1) / 2) * gap;
    const tilt = (i % 2 === 0 ? -5 : 4);
    ctx.G(
     wallPropG,
     `<g data-act="wallPhoto" data-id="${cid}" transform="rotate(${tilt})" style="cursor:pointer">${photoCardSvg(cid, 0.56, showWordLabels())}</g>`,
     px,
     py
    );
   });
  }
  if(!swimList.length){
   ctx.G(
    wallPropG,
    `<g opacity=".82" pointer-events="none">
     <circle cx="0" cy="${-v.cy + v.H * 0.42}" r="76" fill="#FFFFFF" fill-opacity=".2"/>
     <g transform="translate(0 ${-v.cy + v.H * 0.42}) scale(.85)">${submarineSvg(state.pilot, 1, false)}</g>
    </g>`
   );
  }
 }

 function renderGlassAndSand(v){
  const top = -v.cy;
  const bot = v.H - v.cy;
  const sandY = bot - 148;
  waterBgG.innerHTML =
   `<path d="M${-v.W / 2 - 4} ${top + 66}Q${-v.W / 4} ${top + 48} 0 ${top + 66}T${v.W / 2 + 4} ${top + 66}V${top - 4}H${-v.W / 2 - 4}z" fill="#FFFFFF" opacity=".18"/>` +
   `<rect x="${-v.W / 2 - 4}" y="${sandY}" width="${v.W + 8}" height="200" fill="url(#odSandGrad)"/>` +
   `<ellipse cx="${-v.W * 0.26}" cy="${sandY + 8}" rx="${v.W * 0.3}" ry="18" fill="#FFF0BF" opacity=".55"/>` +
   `<ellipse cx="${v.W * 0.24}" cy="${sandY + 12}" rx="${v.W * 0.28}" ry="16" fill="#D9B16E" opacity=".55"/>`;
  glassG.innerHTML = `<rect x="${-v.W / 2}" y="${top}" width="${v.W}" height="${v.H}" fill="url(#odTankGlass)" pointer-events="none"/>`;
 }

 function drawHud(v){
  const by = v.H - v.cy - 68;
  const gap = Math.min(108, (v.W - 56) / 5);
  const L = LIGHTS[lightIdx];
  const needsDive = swimList.length === 0;
  const buttons = [
   { act: 'dive', bg: '#FFF7E0', stroke: '#FFCA2E', pulse: needsDive, art: `<g transform="scale(.42)">${submarineSvg(state.pilot, 1, false)}</g>` },
   { act: 'feed', bg: '#FFE8D4', stroke: '#FF8A2B', art: `<circle cx="-11" cy="-8" r="8" fill="#FF7A2F"/><circle cx="11" cy="-6" r="8" fill="#FFCF33"/><circle cx="0" cy="10" r="8" fill="#F0507E"/><circle cx="-12" cy="12" r="5" fill="#6CBF5B"/><circle cx="12" cy="12" r="5" fill="#4FD7EB"/>` },
   { act: 'decorate', bg: showDecorTray ? '#E5FFD8' : '#FFFFFF', stroke: '#45B36B', art: `<g transform="translate(0 24) scale(.35)">${decorSvg('castle')}</g>` },
   { act: 'light', bg: '#FFFFFF', stroke: L.btn, art: `<circle r="19" fill="${L.btn}"/><path d="M-9 -9q7-6 14-2" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round"/>` },
   { act: 'book', bg: '#FFF9E8', stroke: '#E8A838', art: `<rect x="-22" y="-15" width="20" height="30" rx="4" fill="#fff" stroke="#34508F" stroke-width="3"/><rect x="2" y="-15" width="20" height="30" rx="4" fill="#fff" stroke="#34508F" stroke-width="3"/><g transform="translate(22 -22)"><circle r="13" fill="#34508F" stroke="#fff" stroke-width="2.5"/><text y="5" text-anchor="middle" font-size="13" font-weight="800" fill="#fff">${discoveredMainCount()}</text></g>` }
  ];
  let html = '';
  buttons.forEach((b, i) => {
   const x = (i - (buttons.length - 1) / 2) * gap;
   html += `<g data-act="${b.act}" transform="translate(${x} ${by})" style="cursor:pointer">
    <circle cy="5" r="40" fill="#0B2240" opacity=".32"/>
    <circle r="40" fill="${b.bg}" stroke="${b.stroke}" stroke-width="5"/>
    <g class="${b.pulse ? 'pulse' : ''}">${b.art}</g>
   </g>`;
  });
  hudG.innerHTML = html;

  if(!showDecorTray){
   trayG.innerHTML = '';
   return;
  }
  const unlocked = Array.isArray(state.unlockedDecor) ? state.unlockedDecor : [];
  const items = BASE_DECOR_TYPES.concat(unlocked).concat(['clear']);
  const maxPerRow = v.W < 700 ? 6 : 10;
  const rows = items.length > maxPerRow ? 2 : 1;
  const perRow = Math.ceil(items.length / rows);
  const tGap = Math.min(72, (v.W - 84) / perRow);
  const barW = perRow * tGap + 24;
  const baseTy = by - 98;
  const topTy = rows === 2 ? baseTy - 74 : baseTy;
  const barH = rows === 2 ? 150 : 76;

  let th = `<rect x="${-barW / 2}" y="${topTy - 38}" width="${barW}" height="${barH}" rx="34" fill="#0B2240" fill-opacity=".72" stroke="#FFFFFF" stroke-opacity=".6" stroke-width="3"/>`;
  items.forEach((type, i) => {
   const r = Math.floor(i / perRow);
   const c = i % perRow;
   const countInRow = r === rows - 1 ? items.length - r * perRow : perRow;
   const tx = (c - (countInRow - 1) / 2) * tGap;
   const ty = rows === 2 ? (topTy + r * 72) : baseTy;
   const isSpecial = UNLOCK_DECOR_TYPES.includes(type);
   const sc = type === 'castle' ? 0.28 : type === 'plant_kelp' ? 0.32 : type === 'pirate_ship' ? 0.3 : 0.38;
   const art = type === 'clear'
    ? `<circle r="23" fill="#C94242"/><path d="M-9 -9L9 9M9 -9L-9 9" stroke="#fff" stroke-width="4.5" stroke-linecap="round"/>`
    : `<g transform="translate(0 18) scale(${sc})">${decorSvg(type, type === 'giant_clam')}</g>`;
   th += `<g data-act="addDecor" data-type="${type}" transform="translate(${tx.toFixed(1)} ${ty.toFixed(1)})" style="cursor:pointer">
    <circle r="29" fill="${isSpecial ? '#FFF7D4' : '#FFFFFF'}" stroke="${isSpecial ? '#FFCF33' : 'none'}" stroke-width="${isSpecial ? 3.5 : 0}"/>
    ${art}
   </g>`;
  });
  trayG.innerHTML = th;
 }

 function showBottleModal(){
  const v = ctx.view;
  modalG.innerHTML = `<g data-act="closeModal" style="cursor:pointer">
   <rect x="${-v.W / 2 - 4}" y="${-v.cy - 4}" width="${v.W + 8}" height="${v.H + 8}" fill="#0B1933" opacity=".52"/>
   <g transform="translate(0 -12)">
    <rect x="-175" y="-128" width="350" height="256" rx="22" fill="#FFF3CF" stroke="#C99646" stroke-width="8"/>
    <rect x="-136" y="-82" width="272" height="164" rx="14" fill="#7CE4FF" stroke="#3B94C2" stroke-width="4"/>
    <circle cx="88" cy="-42" r="24" fill="#FFE047"/>
    <path d="M-136 22Q-80 2 -20 22T136 22V82H-136z" fill="#1E8EB8"/>
    <g transform="translate(-48 6) scale(.62)">${creatureSvg('dolphin', { glow: false })}</g>
    <g transform="translate(46 42) scale(.55)">${HEART_SVG(1.3, '#FF5E89')}</g>
    <circle cx="144" cy="-102" r="24" fill="#3FA34D" stroke="#fff" stroke-width="4"/>
    <path d="M134 -102l7 7 14-15" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
   </g>
  </g>`;
 }

 function showTrickWord(def){
  trickBannerTimer = 2.4;
  bannerG.innerHTML = '';
  if(showWordLabels() && ctx.wordBanner){
   ctx.wordBanner(bannerG, def.name.toUpperCase(), {
    bg: '#14325C',
    stroke: def.color || '#FFCF33',
    textColor: '#FFF8DC',
    act: 'banner'
   });
  }
 }

 function doFishTrick(ent){
  ent.trickT = 1.0;
  if(ent.def.id === 'octopus'){
   ent.octoIdx = (ent.octoIdx + 1) % OCTO_COLORS.length;
   ent.artNode.innerHTML = `<g data-act="fish" data-id="octopus" style="cursor:pointer">${creatureSvg('octopus', { scale: ent.def.scale, tint: OCTO_COLORS[ent.octoIdx] })}</g>`;
  }
  sound.bubble(ent.def.glows ? 1.6 : 1.15);
  ctx.burst(ent.x, ent.y, [ent.def.color, '#FFFFFF', '#FFE047'], 8);
  for(let i = 0; i < 3; i++) spawnAqBubble(ent.x + ctx.rnd(-20, 20), ent.y - 12, ctx.rnd(8, 16));
  showTrickWord(ent.def);
  trackMission('aquarium_tricks', 1);
  if(Date.now() - lastSayAt > 900){
   lastSayAt = Date.now();
   const kidKey = 'kid:ocean:' + ent.def.id;
   if(Playroom.audio && Playroom.audio.hasClip && Playroom.audio.hasClip(kidKey)){
    Playroom.audio.playClip(kidKey, true);
   }else{
    ctx.say(ent.def.id, true);
   }
  }
 }

 function draw(){
  const v = ctx.view;
  applyTankLight();
  renderGlassAndSand(v);
  renderWallProps(v);
  renderDecorations();
  drawHud(v);
 }

 draw();
 ctx.say('aquarium');

 startLoop((dt, t) => {
  const v = ctx.view;
  const topY = -v.cy + 130;
  const botY = v.H - v.cy - 172;
  const minX = -v.W / 2 + 78;
  const maxX = v.W / 2 - 78;

  /* Ambient bubbles from any placed Bubble Volcano */
  volcanoCd -= dt;
  if(volcanoCd <= 0){
   volcanoCd = 2.4;
   state.decorations.forEach(d => {
    if(d.type === 'bubble_volcano' && aqBubbles.length < 14){
     spawnAqBubble(d.x + ctx.rnd(-10, 10), v.H - v.cy - 208, ctx.rnd(9, 16));
    }
   });
  }

  for(let i = aqFood.length - 1; i >= 0; i--){
   const f = aqFood[i];
   f.age += dt;
   f.y += f.vy * dt;
   f.x += Math.sin(t * 3 + i) * 10 * dt;
   ctx.put(f.g, f.x, f.y);
   if(f.y > botY + 26 || f.age > 10){
    f.g.remove();
    aqFood.splice(i, 1);
   }
  }

  if(aqBubbles.length < 4 && Math.random() < 0.03){
   spawnAqBubble(ctx.rnd(minX, maxX), botY + 20, ctx.rnd(12, 22));
  }
  for(let i = aqBubbles.length - 1; i >= 0; i--){
   const b = aqBubbles[i];
   b.age += dt;
   b.y += b.vy * dt;
   b.x += Math.sin(t * 3 + b.ph) * 14 * dt;
   ctx.put(b.g, b.x, b.y);
   if(b.y < topY - 40){
    b.g.remove();
    aqBubbles.splice(i, 1);
   }
  }

  fishNodes.forEach(ent => {
   if(dragFish === ent){
    const w = Math.sin(t * 22) * 8;
    ent.node.setAttribute('transform', `translate(${ent.x.toFixed(1)} ${ent.y.toFixed(1)}) rotate(${w.toFixed(1)}) scale(1.12)`);
    return;
   }
   if(aqFood.length > 0){
    let best = null, bd = 320;
    for(const f of aqFood){
     const d = Math.hypot(f.x - ent.x, f.y - ent.y);
     if(d < bd){ bd = d; best = f; }
    }
    if(best){
     const dx = best.x - ent.x;
     const dy = best.y - ent.y;
     const d = Math.max(1, Math.hypot(dx, dy));
     ent.vx = (dx / d) * 90;
     ent.vy = (dy / d) * 90;
     ent.dir = dx >= 0 ? 1 : -1;
     if(d < 36){
      best.g.remove();
      const idx = aqFood.indexOf(best);
      if(idx >= 0) aqFood.splice(idx, 1);
      aqFeedCount++;
      sound.munch();
      ent.trickT = 0.65;
      ctx.burst(ent.x, ent.y - 20, ['#FF5E89', '#FFE047', '#FFFFFF'], 5);
      spawnCountPop(ctx.layers.fx, ent.x, ent.y - 34, aqFeedCount);
      if(aqFeedCount <= 6) speakLine(countWord(aqFeedCount));
      trackMission('feed_3', 1);
     }
    }
   }

   ent.x += ent.vx * dt;
   ent.y += ent.vy * dt + Math.sin(t * 1.6 + ent.phase) * 12 * dt;
   if(ent.x < minX){ ent.x = minX; ent.vx = Math.abs(ent.vx || 30); ent.dir = 1; }
   if(ent.x > maxX){ ent.x = maxX; ent.vx = -Math.abs(ent.vx || 30); ent.dir = -1; }
   ent.y = ctx.clamp(ent.y, topY, botY);
   ent.vy *= Math.pow(0.3, dt);

   const cruise = Math.max(20, ent.def.speed * 0.58);
   if(Math.abs(ent.vx) > cruise * 1.4){
    ent.vx *= Math.pow(0.35, dt);
   }

   let rot = 0, sMul = 1, dyTrick = 0;
   if(ent.trickT > 0){
    ent.trickT = Math.max(0, ent.trickT - dt * 1.45);
    const u = 1 - ent.trickT;
    if(ent.def.trick === 'flip' || ent.def.trick === 'spin'){
     rot = u * 360;
    }else if(ent.def.trick === 'jump'){
     dyTrick = -Math.sin(u * Math.PI) * 78;
    }else{
     sMul = 1 + Math.sin(u * Math.PI * 2) * 0.24;
    }
   }

   const faceX = (ent.def.id === 'jellyfish' || ent.def.id === 'squid' || ent.def.id === 'dumbo' || ent.def.id === 'octopus')
    ? 1
    : (ent.def.id === 'turtle' ? -ent.dir : ent.dir);
   ent.node.setAttribute('transform', `translate(${ent.x.toFixed(1)} ${(ent.y + dyTrick).toFixed(1)}) rotate(${rot.toFixed(1)}) scale(${(faceX * sMul).toFixed(2)} ${sMul.toFixed(2)})`);
  });

  if(trickBannerTimer > 0){
   trickBannerTimer -= dt;
   if(trickBannerTimer <= 0) bannerG.innerHTML = '';
  }
  if(photoZoomTimer > 0){
   photoZoomTimer -= dt;
   if(photoZoomTimer <= 0) modalG.innerHTML = '';
  }
 });

 ctx.setScreen({
  say: 'aquarium',
  down(p, id, t){
   const actEl = getAct(t);
   const act = actEl && actEl.getAttribute('data-act');

   if(act === 'closeModal'){
    photoZoomTimer = 0;
    modalG.innerHTML = '';
    sound.pop();
    return;
   }
   if(act === 'banner'){
    trickBannerTimer = 0;
    bannerG.innerHTML = '';
    sound.pop();
    return;
   }
   if(act === 'dive'){
    sound.splash();
    enterDive();
    return;
   }
   if(act === 'feed'){
    sprinkleFood();
    return;
   }
   if(act === 'decorate'){
    showDecorTray = !showDecorTray;
    sound.pop();
    drawHud(ctx.view);
    return;
   }
   if(act === 'light'){
    lightIdx = (lightIdx + 1) % LIGHTS.length;
    sound.light();
    applyTankLight();
    drawHud(ctx.view);
    return;
   }
   if(act === 'book'){
    sound.pop();
    enterBook('aquarium');
    return;
   }
   if(act === 'addDecor'){
    const type = actEl.getAttribute('data-type');
    if(type === 'clear'){
     state.decorations = [];
     saveState(state);
     sound.plop();
     renderDecorations();
     return;
    }
    if(state.decorations.length >= 16) state.decorations.shift();
    state.nextDecorId = (state.nextDecorId || 10) + 1;
    const x = ctx.rnd(-Math.min(280, ctx.view.W * 0.34), Math.min(280, ctx.view.W * 0.34));
    state.decorations.push({ id: 'd_' + state.nextDecorId, type, x });
    saveState(state);
    sound.pop();
    ctx.burst(x, ctx.view.H - ctx.view.cy - 160, ['#FFCF33', '#FFFFFF', '#6CBF5B'], 9);
    renderDecorations();
    return;
   }
   if(act === 'wallPhoto'){
    const cid = actEl.getAttribute('data-id');
    photoZoomTimer = 2.6;
    modalG.innerHTML = `<g data-act="closeModal" transform="translate(0 -12) rotate(-2)" style="cursor:pointer">${photoCardSvg(cid, 1.45, showWordLabels())}</g>`;
    if(cid === 'whale') sound.whaleSong();
    else sound.shutter();
    const kidKey = 'kid:ocean:' + cid;
    if(Playroom.audio && Playroom.audio.hasClip && Playroom.audio.hasClip(kidKey)){
     Playroom.audio.playClip(kidKey, true);
    }else{
     ctx.say(cid, true);
    }
    ctx.burst(p.x, p.y, ['#8FE4FF', '#FFFFFF', '#FFE047'], 10);
    return;
   }
   if(act === 'bottle'){
    sound.scoop();
    ctx.say('bottle', true);
    showBottleModal();
    return;
   }
   if(act === 'bubble'){
    const idx = aqBubbles.findIndex(b => b.g === actEl || (b.g && b.g.contains && b.g.contains(actEl)));
    if(idx >= 0){
     const b = aqBubbles[idx];
     aqBubbles.splice(idx, 1);
     b.g.remove();
     sound.bubble(1.2 + Math.random() * 0.9);
     ctx.burst(b.x, b.y, ['#FFFFFF', '#B8F0FF'], 6);
    }
    return;
   }
   if(act === 'fish'){
    const cid = actEl.getAttribute('data-id');
    const ent = fishNodes.find(e => e.def.id === cid);
    if(ent){
     dragFish = ent;
     dragStart = p;
     dragMoved = 0;
     sound.pop();
    }
    return;
   }
   if(act === 'decor'){
    const did = actEl.getAttribute('data-id');
    const d = state.decorations.find(dd => dd.id === did);
    if(d){
     dragDecor = d;
     dragStart = p;
     dragMoved = 0;
     sound.pop();
    }
    return;
   }

   if(p.y > -ctx.view.cy + 88 && p.y < ctx.view.H - ctx.view.cy - 135){
    sound.bubble(1.0 + Math.random() * 0.5);
    spawnAqBubble(p.x, p.y, ctx.rnd(15, 24));
    if(Math.random() < 0.5) spawnAqBubble(p.x + ctx.rnd(-24, 24), p.y + 18, ctx.rnd(9, 15));
   }
  },
  move(p){
   if(dragFish){
    dragMoved = Math.max(dragMoved, Math.hypot(p.x - dragStart.x, p.y - dragStart.y));
    const v = ctx.view;
    dragFish.x = ctx.clamp(p.x, -v.W / 2 + 70, v.W / 2 - 70);
    dragFish.y = ctx.clamp(p.y, -v.cy + 130, v.H - v.cy - 170);
    if(Math.random() < 0.22) spawnAqBubble(dragFish.x, dragFish.y, ctx.rnd(6, 12));
   }else if(dragDecor){
    dragMoved = Math.max(dragMoved, Math.hypot(p.x - dragStart.x, p.y - dragStart.y));
    const v = ctx.view;
    dragDecor.x = ctx.clamp(p.x, -v.W / 2 + 65, v.W / 2 - 65);
    if(dragDecor.node){
     ctx.put(dragDecor.node, dragDecor.x, v.H - v.cy - 134);
    }
   }
  },
  up(){
   if(dragFish){
    const ent = dragFish;
    dragFish = null;
    if(dragMoved < 16){
     doFishTrick(ent);
    }else{
     state.creaturePos[ent.def.id] = { x: Math.round(ent.x), y: Math.round(ent.y) };
     saveState(state);
    }
   }else if(dragDecor){
    const d = dragDecor;
    dragDecor = null;
    if(dragMoved < 16 && (d.type === 'chest' || d.type === 'giant_clam')){
     decorOpen[d.id] = !decorOpen[d.id];
     sound.chest();
     renderDecorations();
     if(decorOpen[d.id]){
      ctx.burst(d.x, ctx.view.H - ctx.view.cy - 180, d.type === 'giant_clam' ? ['#FFFFFF', '#FFE8FF', '#8FE4FF'] : ['#FFD84D', '#FFF080', '#FFFFFF'], 12);
     }
    }else if(dragMoved < 16 && d.type === 'bubble_volcano'){
     sound.bubble(1.3);
     for(let i = 0; i < 6; i++){
      spawnAqBubble(d.x + ctx.rnd(-20, 20), ctx.view.H - ctx.view.cy - 208, ctx.rnd(9, 20));
     }
     ctx.burst(d.x, ctx.view.H - ctx.view.cy - 200, ['#7CE8FF', '#FFFFFF'], 8);
    }else{
     saveState(state);
    }
   }
  },
  layout: draw,
  hint: () => {
   if(!swimList.length) return [[-ctx.view.W * 0.25, ctx.view.H - ctx.view.cy - 68]];
   return [[fishNodes[0].x, fishNodes[0].y]];
  }
 });

 ctx.idle();
}

/* ===== SCENE 3: The Picture Book + 3 Fun Facts + Kid Mic! ===== */
function enterBook(returnTo = 'dive'){
 sceneToken++;
 stopLoop();
 ctx.clearAll();
 ctx.layers.tray.innerHTML = '';
 ctx.layers.cust.innerHTML = '';
 ctx.layers.stage.innerHTML = '';
 ctx.drawPips(null, 0);
 if(Playroom.audio && Playroom.audio.stopKidRecord) Playroom.audio.stopKidRecord(true);
 ctx.setNav('dashboard', ctx.goDashboard);
 ctx.setTheme('#D9EDF7');

 ctx.setBackdrop((v, l) => {
  l.wall.innerHTML = `<rect x="${-v.W / 2 - 4}" y="${-v.cy - 4}" width="${v.W + 8}" height="${v.H + 8}" fill="#489CC4"/>`;
  l.counter.innerHTML = '';
 });

 let cardRefs = {};
 let detailId = null;
 let micMessage = '';
 let modalLayer = null;
 activeMissionRefresh = null;

 function closeDetail(){
  if(Playroom.audio && Playroom.audio.stopKidRecord) Playroom.audio.stopKidRecord(true);
  detailId = null;
  micMessage = '';
  if(modalLayer) modalLayer.innerHTML = '';
  draw();
 }

 function renderDetailModal(){
  if(!modalLayer) return;
  modalLayer.innerHTML = '';
  if(!detailId) return;

  const v = ctx.view;
  const def = CREATURE_BY_ID[detailId];
  if(!def) return;
  const z = ZONES.find(zz => zz.id === def.zone) || ZONES[0];
  const facts = Array.isArray(def.facts) && def.facts.length ? def.facts : [LINES[def.id] || def.name];
  const fIdx = ((state.factIdx && state.factIdx[detailId]) || 0) % facts.length;
  const fact = facts[fIdx];
  const kidKey = 'kid:ocean:' + detailId;
  const hasKid = Playroom.audio && Playroom.audio.hasClip && Playroom.audio.hasClip(kidKey);
  const recState = Playroom.audio && Playroom.audio.isKidRecording ? Playroom.audio.isKidRecording() : { active: false };
  const isRec = recState.active && recState.key === kidKey;
  const hasPhoto = !!(state.photos && state.photos[detailId]);

  const mW = Math.min(v.W - 56, 560);
  const mH = Math.min(v.H - 120, 620);
  const mY = (-v.cy + (v.H - v.cy)) / 2;

  const artHtml = hasPhoto
   ? photoCardSvg(detailId, 1.02, false)
   : `<g transform="scale(1.25)">${creatureSvg(detailId, { glow: true })}</g>`;

  const factLines = wrapTextLines(fact, v.W >= 620 ? 34 : 28, 3);
  const factTextSvg = factLines.map((ln, i) =>
   `<tspan x="0" dy="${i === 0 ? 0 : 28}">${escapeXml(ln)}</tspan>`
  ).join('');

  const dotsHtml = [0, 1, 2].map(i =>
   `<circle cx="${(i - 1) * 24}" cy="0" r="${i === fIdx ? 7.5 : 5.5}" fill="${i === fIdx ? '#FFCF33' : '#9DC6DF'}"/>`
  ).join('');

  const recBtnX = hasKid ? -84 : 0;
  const playBtnX = 84;
  const noticeHtml = micMessage
   ? `<text y="${(mH / 2 - 22).toFixed(1)}" text-anchor="middle" font-size="14.5" font-weight="700" fill="#B42E1D" style="font-family:inherit">${escapeXml(micMessage)}</text>`
   : '';

  modalLayer.innerHTML =
   `<g>
    <rect data-act="closeDetail" x="${-v.W / 2 - 4}" y="${-v.cy - 4}" width="${v.W + 8}" height="${v.H + 8}" fill="#0A1F38" opacity=".62" style="cursor:pointer"/>
    <g transform="translate(0 ${mY.toFixed(1)})">
     <rect x="${(-mW / 2).toFixed(1)}" y="${(-mH / 2).toFixed(1)}" width="${mW}" height="${mH}" rx="34" fill="url(#odBookPage)" stroke="${z.color}" stroke-width="6"/>
     <g data-act="closeDetail" transform="translate(${(mW / 2 - 38).toFixed(1)} ${(-mH / 2 + 38).toFixed(1)})" style="cursor:pointer">
      <circle r="24" fill="#2A74A3" stroke="#fff" stroke-width="3"/>
      <path d="M-8 -8L8 8M8 -8L-8 8" stroke="#fff" stroke-width="4.5" stroke-linecap="round"/>
     </g>
     <text y="${(-mH / 2 + 44).toFixed(1)}" text-anchor="middle" font-size="15" font-weight="800" fill="${z.id === 'dark' ? '#2A466E' : z.color}" style="font-family:inherit;letter-spacing:1px">${escapeXml(z.zoneTag)}</text>
     <text y="${(-mH / 2 + 86).toFixed(1)}" text-anchor="middle" font-size="36" font-weight="900" fill="#1C315E" style="font-family:inherit;letter-spacing:1px">${escapeXml(def.name.toUpperCase())}</text>
     <g data-act="nextFact" transform="translate(0 ${(-mH / 2 + 190).toFixed(1)})" style="cursor:pointer">
      <circle r="86" fill="${def.zone === 'dark' ? '#14264F' : '#D6F5FF'}" opacity=".85"/>
      ${artHtml}
     </g>
     <g data-act="nextFact" transform="translate(0 ${(mH / 2 - 224).toFixed(1)})" style="cursor:pointer">
      <rect x="${(-mW / 2 + 28).toFixed(1)}" y="-62" width="${mW - 56}" height="128" rx="22" fill="#FFFFFF" stroke="#89C2DE" stroke-width="3"/>
      <text y="-20" text-anchor="middle" font-size="20" font-weight="700" fill="#22304F" style="font-family:inherit">${factTextSvg}</text>
      <g transform="translate(${(mW / 2 - 64).toFixed(1)} 38)">
       <circle r="20" fill="#1E9AD6" stroke="#fff" stroke-width="2.5"/>
       <g transform="scale(.78)">${speakerIconSvg('#FFFFFF')}</g>
      </g>
      <g transform="translate(0 44)">${dotsHtml}</g>
     </g>
     <g transform="translate(0 ${(mH / 2 - 96).toFixed(1)})">
      <g data-act="kidMic" transform="translate(${recBtnX} 0)" style="cursor:pointer">
       <rect x="-74" y="-32" width="148" height="64" rx="32" fill="${isRec ? '#E03B3B' : '#E0537A'}" stroke="#FFFFFF" stroke-width="3.5" class="${isRec ? 'rec-pulse' : ''}"/>
       <g transform="translate(-44 0) scale(.9)">${micIconSvg()}</g>
       <text x="16" y="7" text-anchor="middle" font-size="18" font-weight="900" fill="#FFFFFF" style="font-family:inherit">${isRec ? 'STOP' : (hasKid ? 'REDO' : 'RECORD')}</text>
      </g>
      ${hasKid ? `
       <g data-act="kidPlay" transform="translate(${playBtnX} 0)" style="cursor:pointer">
        <rect x="-74" y="-32" width="148" height="64" rx="32" fill="#3FA34D" stroke="#FFE680" stroke-width="3.5"/>
        <g transform="translate(-44 0) scale(.88)">${speakerIconSvg('#FFFFFF')}</g>
        <text x="16" y="7" text-anchor="middle" font-size="18" font-weight="900" fill="#FFFFFF" style="font-family:inherit">MY VOICE</text>
       </g>
       <g data-act="kidClear" transform="translate(${(mW / 2 - 58).toFixed(1)} 0)" style="cursor:pointer">
        <circle r="20" fill="#6D86A3" stroke="#fff" stroke-width="2.5"/>
        <path d="M-7 -7L7 7M7 -7L-7 7" stroke="#fff" stroke-width="3.5" stroke-linecap="round"/>
       </g>
      ` : ''}
     </g>
     ${noticeHtml}
    </g>
   </g>`;
 }

 function draw(){
  const v = ctx.view;
  const stage = ctx.layers.stage;
  stage.innerHTML = '';
  cardRefs = {};

  const top = -v.cy;
  const bot = v.H - v.cy;
  const showWords = showWordLabels();
  const bookW = Math.min(v.W - 44, 860);
  const bookH = Math.min(bot - top - 165, 680);
  const bookY = top + 104 + bookH / 2;

  ctx.G(
   stage,
   `<rect x="${-bookW / 2 - 12}" y="${-bookH / 2 + 6}" width="${bookW + 24}" height="${bookH + 12}" rx="28" fill="#1C4E73" opacity=".45"/>
    <rect x="${-bookW / 2 - 10}" y="${-bookH / 2 - 10}" width="${bookW + 20}" height="${bookH + 20}" rx="26" fill="#2A74A3" stroke="#FFFFFF" stroke-width="4"/>
    <rect x="${-bookW / 2}" y="${-bookH / 2}" width="${bookW}" height="${bookH}" rx="20" fill="url(#odBookPage)"/>`,
   0,
   bookY
  );

  const foundN = discoveredMainCount();
  ctx.G(
   stage,
   `<rect x="-132" y="-26" width="264" height="52" rx="26" fill="#FFFFFF" stroke="#FFCF33" stroke-width="4"/>
    <g transform="translate(-94 0)">${STAR_SVG(14, '#FFCF33')}</g>
    <text x="-18" y="9" text-anchor="middle" font-size="25" font-weight="800" fill="#22304F" style="font-family:inherit">${foundN} / 12</text>
    <line x1="38" y1="-15" x2="38" y2="15" stroke="#B8CEE0" stroke-width="2.5"/>
    <text x="86" y="8" text-anchor="middle" font-size="18" font-weight="800" fill="#3FA34D" style="font-family:inherit">★ ${state.missionsDone || 0}</text>`,
   0,
   top + 48
  );

  const padX = 28;
  const padY = 24;
  const rowH = (bookH - padY * 2 - 86) / 4;
  const badgeW = 54;
  const gridW = bookW - padX * 2 - badgeW - 14;
  const cellW = gridW / 3;
  const cardScale = Math.min(1, (rowH - 12) / 96, (cellW - 14) / 150);

  ZONES.forEach((z, zi) => {
   const ry = bookY - bookH / 2 + padY + rowH * (zi + 0.5);
   const bx = -bookW / 2 + padX + badgeW / 2;
   ctx.G(stage, `<circle r="22" fill="${z.color}" stroke="#FFFFFF" stroke-width="3"/>${zoneIconSvg(z.icon, 11)}`, bx, ry);

   const zCreatures = MAIN_CREATURES.filter(c => c.zone === z.id);
   zCreatures.forEach((def, ci) => {
    const cx = -bookW / 2 + padX + badgeW + 14 + cellW * (ci + 0.5);
    const found = !!state.discovered[def.id];
    const hasKid = Playroom.audio && Playroom.audio.hasClip && Playroom.audio.hasClip('kid:ocean:' + def.id);
    const hasPhoto = !!(state.photos && state.photos[def.id]);
    const w = cellW - 14;
    const h = rowH - 12;
    const artY = showWords && found ? -h * 0.08 : 0;
    const artHtml = found
     ? (def.id === 'whale'
        ? photoCardSvg('whale', cardScale * 0.4, false)
        : `<g transform="scale(${(cardScale * (showWords ? 0.62 : 0.72)).toFixed(2)})">${creatureSvg(def.id, { glow: true })}</g>`)
     : `<g filter="url(#odSil)" transform="scale(${(cardScale * 0.68).toFixed(2)})">${creatureSvg(def.id, { glow: false })}</g>`;

    const cornerBadge = found && hasKid
     ? `<g transform="translate(${w / 2 - 16} ${-h / 2 + 16})"><circle r="12" fill="#3FA34D" stroke="#fff" stroke-width="2"/><g transform="scale(.44)">${micIconSvg()}</g></g>`
     : (found
        ? `<g transform="translate(${w / 2 - 14} ${-h / 2 + 14})">${STAR_SVG(10, hasPhoto ? '#58B6F0' : '#FFCF33')}</g>`
        : '');
    const labelHtml = found && showWords
     ? `<text y="${(h / 2 - 9).toFixed(1)}" text-anchor="middle" font-size="${Math.max(10.5, Math.min(13.5, w * 0.085)).toFixed(1)}" font-weight="800" fill="#22304F" style="font-family:inherit">${escapeXml(def.name.toUpperCase())}</text>`
     : '';

    const node = ctx.G(
     stage,
     `<g data-act="card" data-id="${def.id}" style="cursor:pointer">
      <rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="16" fill="${found ? '#FFFFFF' : '#E6DFCE'}" stroke="${found ? z.color : '#C9BFAA'}" stroke-width="3.5"/>
      <g transform="translate(0 ${artY.toFixed(1)})">${artHtml}</g>
      ${cornerBadge}
      ${labelHtml}
     </g>`,
     cx,
     ry
    );
    cardRefs[def.id] = node;
   });
  });

  const rareY = bookY + bookH / 2 - 48;
  ctx.G(stage, `<line x1="${-bookW / 2 + 30}" y1="${rareY - 38}" x2="${bookW / 2 - 30}" y2="${rareY - 38}" stroke="#DED3B8" stroke-width="3" stroke-dasharray="8 8"/>`);
  RARE_CREATURES.forEach((def, ri) => {
   const rx = (ri === 0 ? -1 : 1) * Math.min(130, bookW * 0.22);
   const found = !!state.discovered[def.id];
   const hasKid = Playroom.audio && Playroom.audio.hasClip && Playroom.audio.hasClip('kid:ocean:' + def.id);
   const rw = Math.min(190, bookW * 0.38);
   const rh = 62;
   const artHtml = found
    ? `<g transform="scale(.52)">${creatureSvg(def.id, { glow: true })}</g>`
    : `<g filter="url(#odSil)" transform="scale(.5)">${creatureSvg(def.id, { glow: false })}</g>`;
   const node = ctx.G(
    stage,
    `<g data-act="card" data-id="${def.id}" style="cursor:pointer">
     <rect x="${-rw / 2}" y="${-rh / 2}" width="${rw}" height="${rh}" rx="16" fill="${found ? '#FFF9DC' : '#E6DFCE'}" stroke="${found ? '#FFD23F' : '#C9BFAA'}" stroke-width="3.5"/>
     ${artHtml}
     <g transform="translate(${-rw / 2 + 20} 0)">${STAR_SVG(10, found ? '#FFD23F' : '#C2B79E')}</g>
     ${found && hasKid ? `<g transform="translate(${rw / 2 - 18} 0)"><circle r="11" fill="#3FA34D" stroke="#fff" stroke-width="2"/><g transform="scale(.4)">${micIconSvg()}</g></g>` : ''}
    </g>`,
    rx,
    rareY
   );
   cardRefs[def.id] = node;
  });

  const by = bot - 48;
  ctx.G(
   stage,
   `<g data-act="back" transform="translate(0 ${by})" style="cursor:pointer">
    <rect x="-86" y="-32" width="172" height="64" rx="32" fill="#FFFFFF" stroke="#1E9AD6" stroke-width="5"/>
    <path d="M-28 0H26M-10 -14L-28 0L-10 14" fill="none" stroke="#1E9AD6" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>
   </g>`
  );

  modalLayer = ctx.G(stage, '');
  if(detailId) renderDetailModal();
 }

 draw();
 ctx.say('book');

 ctx.setScreen({
  say: 'book',
  down(p, id, t){
   const actEl = getAct(t);
   const act = actEl && actEl.getAttribute('data-act');
   if(act === 'closeDetail'){
    sound.pop();
    closeDetail();
    return;
   }
   if(act === 'nextFact' && detailId){
    const def = CREATURE_BY_ID[detailId];
    if(!def || !def.facts) return;
    const cur = (state.factIdx && state.factIdx[detailId]) || 0;
    const next = (cur + 1) % def.facts.length;
    state.factIdx = state.factIdx || {};
    state.factIdx[detailId] = next;
    saveState(state);
    sound.pop();
    renderDetailModal();
    speakLine(def.facts[next]);
    return;
   }
   if(act === 'kidMic' && detailId){
    const kidKey = 'kid:ocean:' + detailId;
    const recState = Playroom.audio && Playroom.audio.isKidRecording ? Playroom.audio.isKidRecording() : { active: false };
    if(recState.active && recState.key === kidKey){
     Playroom.audio.stopKidRecord(false);
     return;
    }
    micMessage = '';
    Playroom.audio.startKidRecord(kidKey, {
     maxMs: 10000,
     onStop: (saved) => {
      if(!ctx || !detailId) return;
      if(saved){
       sound.yay();
       ctx.burst(0, 0, ['#FFCF33', '#7CE8FF', '#FF85B3', '#fff'], 14);
       micMessage = 'Saved! Playing your voice!';
       renderDetailModal();
       Playroom.audio.playClip(kidKey, true);
      }else{
       renderDetailModal();
      }
     },
     onError: (reason) => {
      if(!ctx || !detailId) return;
      micMessage = reason === 'permission'
       ? 'Allow the microphone in Settings to record your voice.'
       : 'Recording needs HTTPS on this device.';
      renderDetailModal();
     }
    }).then(started => {
     if(started && ctx && detailId){
      micMessage = 'Listening... tap Stop when done!';
      renderDetailModal();
     }
    });
    return;
   }
   if(act === 'kidPlay' && detailId){
    const kidKey = 'kid:ocean:' + detailId;
    if(Playroom.audio && Playroom.audio.playClip){
     Playroom.audio.playClip(kidKey, true);
     ctx.burst(84, 180, ['#FFCF33', '#6CBF5B', '#fff'], 8);
    }
    return;
   }
   if(act === 'kidClear' && detailId){
    const kidKey = 'kid:ocean:' + detailId;
    if(Playroom.audio && Playroom.audio.deleteClip){
     Playroom.audio.deleteClip(kidKey);
    }
    sound.plop();
    micMessage = '';
    renderDetailModal();
    return;
   }
   if(act === 'back'){
    if(Playroom.audio && Playroom.audio.stopKidRecord) Playroom.audio.stopKidRecord(true);
    sound.pop();
    if(returnTo === 'aquarium') enterAquarium();
    else enterDive();
    return;
   }
   if(act === 'card'){
    const cid = actEl.getAttribute('data-id');
    const def = CREATURE_BY_ID[cid];
    const node = cardRefs[cid];
    if(!def) return;
    if(state.discovered[cid]){
     sound.ding();
     if(cid === 'octopus') trackMission('book_3_hearts', 1, true);
     if(cid === 'whale') trackMission('book_biggest', 1, true);
     detailId = cid;
     micMessage = '';
     renderDetailModal();
     const kidKey = 'kid:ocean:' + cid;
     if(Playroom.audio && Playroom.audio.hasClip && Playroom.audio.hasClip(kidKey)){
      Playroom.audio.playClip(kidKey, true);
     }else if(def.facts && def.facts.length){
      const fi = ((state.factIdx && state.factIdx[cid]) || 0) % def.facts.length;
      speakLine(def.facts[fi]);
     }else{
      ctx.say(cid, true);
     }
    }else{
     sound.mystery();
     const z = ZONES.find(zz => zz.id === def.zone) || ZONES[0];
     ctx.say(z.hint, true);
     if(node){
      const bx = node.p.x;
      const by = node.p.y;
      ctx.tween(300, u => {
       ctx.put(node, bx + Math.sin(u * Math.PI * 4) * 8 * (1 - u), by, 1);
      }, () => ctx.put(node, bx, by, 1));
     }
    }
   }
  },
  layout: draw,
  hint: () => null
 });

 ctx.idle();
}

/* ===== Mount / Unmount ===== */
function mount(c){
 ctx = c;
 state = loadState();
 sound = sfx();
 missionProgress = {};
 activeMissionRefresh = null;
 quest.stop();
 ctx.setDefs(GAME_DEFS);
 enterDive();
}

function unmount(){
 stopLoop();
 if(Playroom.audio && Playroom.audio.stopKidRecord) Playroom.audio.stopKidRecord(true);
 activeMissionRefresh = null;
 quest.stop();
 ctx = null;
 state = null;
 sound = null;
}

/* ===== Treasure Box: Ocean Dive has a page of its own ===== */
const TREASURES = [
 { id: 'clownfish', key: 'ocean:clownfish', label: 'CLOWNFISH' },
 { id: 'seahorse', key: 'ocean:seahorse', label: 'SEAHORSE' },
 { id: 'turtle', key: 'ocean:turtle', label: 'SEA TURTLE' },
 { id: 'dolphin', key: 'ocean:dolphin', label: 'DOLPHIN' },
 { id: 'jellyfish', key: 'ocean:jellyfish', label: 'JELLYFISH' },
 { id: 'whale', key: 'ocean:whale', label: 'BLUE WHALE', isPhoto: true },
 { id: 'octopus', key: 'ocean:octopus', label: 'OCTOPUS' },
 { id: 'squid', key: 'ocean:squid', label: 'SQUID' },
 { id: 'manta', key: 'ocean:manta', label: 'MANTA RAY' },
 { id: 'anglerfish', key: 'ocean:anglerfish', label: 'ANGLERFISH' },
 { id: 'glowfish', key: 'ocean:glowfish', label: 'LANTERNFISH' },
 { id: 'dumbo', key: 'ocean:dumbo', label: 'DUMBO OCTO' },
 { id: 'golden_seahorse', key: 'ocean:golden_seahorse', label: 'GOLD HORSE', rare: true },
 { id: 'bottle', key: 'ocean:bottle', label: 'BOTTLE', rare: true }
].map(t => Object.assign(t, {
 art({ r, unlocked, meta }){
  const art = Playroom.oceanArt;
  if(t.isPhoto || (meta && meta.photo)){
   const raw = `<g transform="rotate(-4)">${art.photoCardSvg(t.id, (r / 56) * 0.92, false)}</g>`;
   return unlocked ? raw : `<g filter="url(#odSil)" opacity=".65">${raw}</g>`;
  }
  const raw = `<g transform="scale(${(r / 44).toFixed(2)})">${art.creatureSvg(t.id, { glow: unlocked })}</g>`;
  return unlocked ? raw : `<g filter="url(#odSil)">${raw}</g>`;
 },
 onTap(item, ui){
  Playroom.audio.snd.splash();
  const kidKey = 'kid:ocean:' + item.id;
  if(Playroom.audio.hasClip(kidKey)){
   ui.clearToast();
   Playroom.audio.playClip(kidKey, true);
  }else{
   ui.showReward();
  }
 }
})).concat([{
 id: 'missions',
 key: 'ocean:missions',
 label: 'MISSIONS',
 rare: true,
 art({ r, unlocked, meta }){
  const raw = Playroom.quest && Playroom.quest.badgeSvg
   ? Playroom.quest.badgeSvg(r, unlocked ? meta : null, '#1E9AD6')
   : '<circle r="18" fill="#FFCF33" stroke="#C98A00" stroke-width="3"/>';
  return unlocked ? raw : `<g opacity=".26">${raw}</g>`;
 },
 onTap(item, ui){
  Playroom.audio.snd.splash();
  ui.showReward();
 }
}]);

const TREASURE_TAB = {
 id: 'ocean',
 label: 'OCEAN',
 color: '#1E9AD6',
 bg: '#D6F5FF',
 slotFill: '#D6F5FF',
 slotStroke: '#2898D6',
 cols: [5, 4], // wide, tall
 locked: 'hub:locked_ocean',
 icon: () => `<g transform="scale(.48)">${Playroom.oceanArt.creatureSvg('octopus', { glow: false })}</g>`
};
const HUB_LINES = {
 locked_ocean: 'Dive in Ocean Dive to meet this sea friend!'
};

function treasuresFromSave(d){
 const out = {};
 const found = (d.discovered && typeof d.discovered === 'object') ? d.discovered : {};
 for(const cid of Object.keys(found)) if(found[cid]) out['ocean:' + cid] = null;
 const mMeta = missionMeta(d.track);
 if(mMeta) out['ocean:missions'] = mMeta;
 return out;
}

/* ===== Jokes & cheers for this game (voice clips: rw:<id>_q, rw:<id>_a, rw:<id>) ===== */
const REWARDS = {
 theme: 'ocean',
 jokes: [
  { id: 'j_ocean_1', char: 'frog',
   setup: 'What do you call a fish wearing a shiny bowtie?',
   punchline: 'So-fish-ticated!' },
  { id: 'j_ocean_2', char: 'bunny',
   setup: 'Why are fish so clever?',
   punchline: 'Because they always swim in schools!' }
 ],
 cheers: [
  { id: 'c_ocean_1', char: 'frog',
   text: 'Look how carefully you spotted sea friends deep in the ocean! Awesome explorer eyes!' }
 ]
};

Playroom.register({
 id: 'ocean-dive',
 title: 'Ocean Dive',
 bg: '#156699',
 themeColor: '#1978B0',
 cardBg: '#BFEFFF',
 cardAccent: '#1E9AD6',
 ageGroup: '4-6',
 ageLabel: '4–6',
 ageMin: 4,
 iconSvg: CARD_ICON_SVG,
 lines: LINES,
 hubLines: HUB_LINES,
 save: { key: 'od-state-v1', prefix: 'ocean:', treasures: treasuresFromSave },
 treasures: TREASURES,
 treasureTab: TREASURE_TAB,
 sharedDefs: () => Playroom.oceanArt.defs || '',
 rewards: REWARDS,
 mount,
 unmount
});
})();
