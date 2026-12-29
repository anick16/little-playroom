(function(){
'use strict';

const Playroom = window.Playroom = window.Playroom || {};
const OD = Playroom.oceanDive = Playroom.oceanDive || {};
const D = OD.data;
const A = OD.art;

const {
 LINES,
 COUNT_WORDS,
 MAIN_CREATURES,
 UNLOCK_DECOR_TYPES,
 DECOR_NAMES,
 MISSIONS,
 loadState,
 saveState
} = D;

const {
 GAME_DEFS,
 STAR_SVG,
 creatureSvg,
 photoCardSvg,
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
let sceneToken = 0;
let newFindPulse = false;
let missionProgress = {};
let activeMissionRefresh = null;

function beginScene(){
 sceneToken++;
 ctx.clearAll();
 ctx.layers.tray.innerHTML = '';
 ctx.layers.cust.innerHTML = '';
 ctx.layers.stage.innerHTML = '';
 ctx.drawPips(null, 0);
 if(Playroom.audio && Playroom.audio.stopKidRecord) Playroom.audio.stopKidRecord(true);
 ctx.setNav('dashboard', ctx.goDashboard);
 activeMissionRefresh = null;
 return sceneToken;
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

const rt = {
 get ctx(){ return ctx; },
 get state(){ return state; },
 get sound(){ return sound; },
 get sceneToken(){ return sceneToken; },
 get newFindPulse(){ return newFindPulse; },
 set newFindPulse(v){ newFindPulse = v; },
 get activeMissionRefresh(){ return activeMissionRefresh; },
 set activeMissionRefresh(fn){ activeMissionRefresh = fn; },
 beginScene,
 discoveredMainCount,
 markDiscovered,
 recordPhoto,
 clampHideX,
 quest,
 openQuests,
 questDid,
 questGuess,
 getCurrentMission,
 advanceMission,
 showMissionToast,
 trackMission,
 renderMissionBubble,
 escapeXml,
 wrapTextLines,
 countWord,
 speakLine,
 showWordLabels,
 getAct,
 spawnCountPop
};

const { enterDive } = OD.createDive(rt);
const { enterAquarium } = OD.createAquarium(rt);
const { enterBook } = OD.createBook(rt);
rt.enterDive = enterDive;
rt.enterAquarium = enterAquarium;
rt.enterBook = enterBook;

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
