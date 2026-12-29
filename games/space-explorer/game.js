(function(){
'use strict';

const Playroom = window.Playroom = window.Playroom || {};
const SE = Playroom.spaceExplorer = Playroom.spaceExplorer || {};
const D = SE.data;
const A = SE.art;

const {
 LINES,
 SOLAR_ORDER,
 PLANET_IDS,
 COUNT_WORDS,
 WORLDS,
 MISSIONS,
 loadState,
 saveState
} = D;

const {
 GAME_DEFS,
 STAR_SHAPE,
 pilotHeadSvg,
 rocketSvg,
 planetMiniSvg,
 renderCustomPlanet,
 makeStars,
 starsMarkup,
 passportIconSvg,
 CARD_ICON_SVG
} = A;

/* ===== Daily Surprise Helpers ===== */
function activeDailyFor(sceneId){
 const d = Playroom.progress && Playroom.progress.getDailySurprise ? Playroom.progress.getDailySurprise() : null;
 if(d && d.gameId === 'space-explorer' && d.scene === sceneId) return d;
 return null;
}

function catchSpaceDaily(daily, x, y){
 if(!daily || !ctx) return;
 if(Playroom.progress && Playroom.progress.catchDailySurprise){
  Playroom.progress.catchDailySurprise(daily.id);
 }
 sound.missionDone();
 ctx.burst(x, y, ['#FFCF33', '#B57CFF', '#7CE8FF', '#FF79B0', '#FFFFFF'], 22);
 showMissionToast(showWordLabels() ? 'DAILY SURPRISE!' : 'YAY!');
 ctx.later(() => speakLine(daily.spoken), 180);
}

/* ===== Small XML & SVG text wrapping helpers ===== */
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

function speakSpaceFact(worldId, idx){
 const w = WORLDS[worldId];
 if(!w || !w.facts || !w.facts.length) return;
 const i = ((idx | 0) % w.facts.length + w.facts.length) % w.facts.length;
 const text = w.facts[i];
 const key = 'sf:' + worldId + '_' + i;
 if(Playroom.audio && Playroom.audio.saySequence){
  Playroom.audio.saySequence([key], text, true);
 }else{
  speakLine(text);
 }
}

let spaceToastNode = null;
let spaceToastTimer = null;

function clearSpaceToast(){
 if(spaceToastTimer){ clearTimeout(spaceToastTimer); spaceToastTimer = null; }
 if(spaceToastNode && spaceToastNode.remove) spaceToastNode.remove();
 spaceToastNode = null;
}

function showPlanetFactBanner(planetId){
 if(!ctx || !state) return;
 const w = WORLDS[planetId];
 if(!w || !w.facts || !w.facts.length){
  ctx.say(planetId);
  return;
 }
 state.factIdx = state.factIdx || {};
 const cur = (state.factIdx[planetId] | 0);
 const idx = cur % w.facts.length;
 state.factIdx[planetId] = (idx + 1) % w.facts.length;
 saveState(state);

 clearSpaceToast();
 if(Playroom.rewards && Playroom.rewards.cancel) Playroom.rewards.cancel();
 sound.pop();

 const v = ctx.view;
 const tw = Math.min(v.W - 44, 620);
 const ty = v.H - v.cy - 86;
 if(Playroom.rewards && Playroom.rewards.renderToastSvg){
  spaceToastNode = ctx.G(
   ctx.layers.fx,
   Playroom.rewards.renderToastSvg({
    width: tw,
    height: 112,
    kind: 'fact',
    badge: w.name + ' FACT!',
    char: state.pilot || 'bunny',
    text: w.facts[idx]
   }),
   0,
   ty
  );
  spaceToastNode.style.cursor = 'pointer';
  spaceToastNode.btn = clearSpaceToast;
  spaceToastTimer = setTimeout(clearSpaceToast, 7500);
 }
 speakSpaceFact(planetId, idx);
}

function showSpaceRewardToast(){
 if(!ctx || !Playroom.rewards) return;
 clearSpaceToast();
 const rw = Playroom.rewards.pick('space');
 if(!rw) return;
 const v = ctx.view;
 const tw = Math.min(v.W - 44, 620);
 const ty = v.H - v.cy - 86;
 spaceToastNode = ctx.G(ctx.layers.fx, '', 0, ty);
 spaceToastNode.style.cursor = 'pointer';
 spaceToastNode.btn = () => {
  if(Playroom.rewards && Playroom.rewards.cancel) Playroom.rewards.cancel();
  clearSpaceToast();
 };
 const draw = revealed => {
  if(!spaceToastNode || !spaceToastNode.isConnected) return;
  spaceToastNode.innerHTML = Playroom.rewards.renderToastSvg({
   width: tw,
   height: 112,
   kind: rw.kind,
   char: rw.char,
   setup: rw.setup,
   punchline: rw.punchline,
   text: rw.text,
   revealed
  });
 };
 draw(rw.kind !== 'joke');
 Playroom.rewards.play(rw, {
  force: false,
  onPunchline: () => {
   draw(true);
   if(ctx) ctx.burst(0, ty - 14, ['#FFCF33', '#FF79B0', '#7A4BD6', '#6BE675', '#fff'], 14);
  }
 }).then(() => {
  if(spaceToastTimer) clearTimeout(spaceToastTimer);
  spaceToastTimer = setTimeout(clearSpaceToast, 3400);
 });
}

function showWordLabels(){
 return Playroom.progress ? Playroom.progress.getWordLabels() : true;
}

/* ===== Space audio helpers ===== */
function sfx(){
 const a = Playroom.audio;
 const tone = a ? a.tone : () => {};
 const noise = a ? a.noise : () => {};
 const snd = a ? a.snd : {};
 return {
  pop: () => snd.pop && snd.pop(),
  plop: () => snd.plop && snd.plop(),
  ding: () => snd.ding && snd.ding(),
  yay: () => snd.yay && snd.yay(),
  whoosh: () => {
   noise(.42, 650, .14);
   tone(260, .38, 'sine', .12, 0, 620);
  },
  boingSlow: () => {
   tone(175, .52, 'sine', .2, 0, 470);
   tone(350, .32, 'triangle', .08, .08, 600);
  },
  dig: () => {
   noise(.18, 420, .2);
   tone(310, .14, 'triangle', .16, .08, 440);
   tone(523, .22, 'sine', .16, .18, 784);
  },
  swirl: (pitch = 1) => {
   const f = 320 * Math.max(.7, Math.min(2.2, pitch));
   tone(f, .18, 'sine', .1, 0, f * 1.35);
  },
  slide: (i = 0) => {
   const notes = [523, 587, 659, 784, 880, 1047, 1175, 1318];
   const f = notes[i % notes.length];
   tone(f, .28, 'sine', .16, 0, f * 1.03);
   tone(f * 2, .16, 'triangle', .06);
  },
  wind: () => {
   noise(.45, 1650, .12);
   tone(620, .22, 'sine', .07, .04, 940);
  },
  geyser: (i = 0) => {
   const base = 420 + (i % 6) * 70;
   noise(.28, 2100, .12);
   tone(base, .22, 'sine', .16, 0, base * 1.85);
   tone(base * 1.5, .26, 'triangle', .1, .08, base * 2.1);
  },
  volcano: () => {
   noise(.26, 520, .18);
   tone(180, .18, 'sine', .2, 0, 320);
   tone(360, .24, 'triangle', .14, .09, 640);
  },
  iceRoll: (pitch = 1) => {
   const f = 520 * Math.max(.75, Math.min(1.85, pitch));
   tone(f, .22, 'triangle', .12, 0, f * 1.18);
   tone(f * 1.5, .14, 'sine', .06, .04);
  },
  chimeDay: () => {
   tone(523, .3, 'triangle', .15, 0);
   tone(659, .3, 'triangle', .15, .09);
   tone(784, .4, 'sine', .16, .18);
  },
  chimeNight: () => {
   tone(587, .38, 'sine', .14, 0);
   tone(440, .42, 'sine', .14, .11);
   tone(330, .5, 'sine', .12, .22);
  },
  alien: () => {
   tone(480, .1, 'square', .06, 0, 920);
   tone(760, .12, 'sine', .12, .08, 520);
   tone(620, .14, 'triangle', .1, .18, 1080);
  },
  missionDone: () => {
   [523, 659, 784, 1047, 1319].forEach((f, i) => {
    tone(f, .32, i % 2 === 0 ? 'triangle' : 'sine', .2, i * .09);
   });
  }
 };
}

/* ===== Active Game Instance ===== */
let ctx = null;
let state = null;
let sound = null;
let mode = 'map';
let sceneToken = 0;
let stickerAnim = null;
let sceneBadge = null;
let missionProgress = {};
let missionDoneInScene = false;
let missionPillNode = null;
let sceneBanner = null;
let sunWaveTimers = [];

function clearSunWave(){
 while(sunWaveTimers.length){
  clearTimeout(sunWaveTimers.pop());
 }
}

function beginScene(sceneMode, opts = {}){
 sceneToken++;
 clearSunWave();
 ctx.clearAll();
 ctx.layers.tray.innerHTML = '';
 ctx.layers.cust.innerHTML = '';
 if(opts.clearStage){
  ctx.layers.stage.innerHTML = '';
  ctx.drawPips(null, 0);
 }
 mode = sceneMode;
 if(!opts.keepMission) missionDoneInScene = false;
 if(opts.nav === 'dashboard') ctx.setNav('dashboard', ctx.goDashboard);
 else ctx.setNav('home', goMap);
}

function popBanner(){
 if(sceneBanner) sceneBanner.pop();
}

function setSpaceBackdrop(){
 ctx.setBackdrop((v, l) => {
  const top = -v.cy;
  l.wall.innerHTML = `<rect x="${-v.W / 2 - 4}" y="${top - 4}" width="${v.W + 8}" height="${v.H + 8}" fill="url(#seSpaceBg)"/>`;
  l.counter.innerHTML = '';
 });
}

function foundStickerCount(){
 if(!state || !state.stickers) return 0;
 return PLANET_IDS.filter(id => !!state.stickers[id]).length;
}

/* ===== Mission track: five stages, each a little harder ===== */
const goTo = (target, line, text) => ({ kind: 'go', target, line, text });
const RIDDLES = { mars: 'The red one', saturn: 'Big rings', jupiter: 'The biggest', uranus: 'Rolls sideways', venus: 'The hottest', neptune: 'Fastest wind', earth: 'Where we live', moon: 'Jump high' };
const ORDERS = { mercury: 'Closest to Sun', earth: 'Third from Sun', venus: 'Second from Sun', jupiter: 'After Mars', neptune: 'Farthest away', uranus: 'Before Neptune', saturn: 'After Jupiter' };
const TRIPS = { a: ['moon', 'mars', 'saturn'], b: ['venus', 'jupiter', 'moon'], c: ['neptune', 'earth', 'mars'], d: ['saturn', 'mercury', 'uranus', 'earth'], e: ['jupiter', 'venus', 'neptune', 'moon'] };
const ACTIONS = { mars: [2, 'Dig on the red one'], moon: [3, 'Jump up high'], neptune: [3, 'Windy stars'], venus: [3, 'Hot clouds'], mercury: [3, 'Pop geysers'] };
const planetName = id => id === 'moon' ? 'the Moon' : id[0].toUpperCase() + id.slice(1);
let lastTrip = '';
const STAGES = [
 { id: 'find', name: 'FIND IT', glowAfter: 0, make: () => Playroom.quest.pick(PLANET_IDS, 3).map(id => goTo(id, 'q_go_' + id, 'Fly to ' + planetName(id))) },
 { id: 'riddle', name: 'RIDDLES', glowAfter: 2, make: () => Playroom.quest.pick(Object.keys(RIDDLES), 4).map(id => goTo(id, 'q_r_' + id, RIDDLES[id])) },
 { id: 'order', name: 'SUN ORDER', glowAfter: 2, make: () => Playroom.quest.pick(Object.keys(ORDERS), 4).map(id => goTo(id, 'q_o_' + id, ORDERS[id])) },
 /* A trip names all its stops at once: she has to remember them (tapping the bar says it again) */
 { id: 'trip', name: 'DELIVERY', glowAfter: 2, make: () => {
  const k = lastTrip = Playroom.quest.pick(Object.keys(TRIPS).filter(t => t !== lastTrip), 1)[0];
  return TRIPS[k].map((id, i) => goTo(id, 'q_t_' + k, 'Stop ' + (i + 1)));
 } },
 { id: 'expert', name: 'EXPLORER', glowAfter: 2, make: () => Playroom.quest.pick(Object.keys(ACTIONS), 3).map(id => ({ kind: 'do', target: id, n: ACTIONS[id][0], line: 'q_a_' + id, text: ACTIONS[id][1] })) }
];
/* A browser can hold the old page for a few minutes after an update, without shared/quest.js: play on without missions */
const NO_QUEST = { active: () => false, step: () => null, button(){}, stop(){}, show(){}, event: () => 'no' };
const quest = !Playroom.quest ? NO_QUEST : Playroom.quest.create({
 title: 'Space Missions',
 stages: STAGES,
 icon: (s, r) => planetMiniSvg(s.target, r),
 words: () => showWordLabels(),
 getTrack: () => state.track,
 save: () => saveState(state),
 ctx: () => ctx
});

function openQuests(){
 sceneToken++;
 clearSunWave();
 clearSpaceToast();
 ctx.clearAll();
 ctx.layers.tray.innerHTML = '';
 ctx.layers.cust.innerHTML = '';
 mode = 'quests';
 sceneBadge = null;
 sceneBanner = null;
 missionPillNode = null;
 ctx.setNav('dashboard', ctx.goDashboard);
 quest.show(goMap, goMap);
}

function missionMeta(track){
 const done = (track && track.done) || {};
 const gold = (track && track.gold) || {};
 const states = STAGES.map(s => gold[s.id] ? 2 : done[s.id] ? 1 : 0);
 return states.some(Boolean) ? { states } : null;
}

/* A stage was just finished: cheer, then back to the track */
function questDone(wait){
 const r = quest.last;
 const mMeta = missionMeta(state && state.track);
 if(mMeta && Playroom.progress) Playroom.progress.unlock('space:missions', mMeta);
 const token = sceneToken;
 sound.missionDone();
 ctx.burst(0, 0, ['#FFCF33', '#6BE675', '#FF79B0', '#6EC4FF', '#fff'], 30);
 showMissionToast(showWordLabels() ? (r.gold ? 'GOLD STAR!' : 'MISSION COMPLETE!') : 'YAY!');
 ctx.later(() => { if(token === sceneToken) ctx.say(r.gold ? 'q_gold' : 'q_done'); }, wait);
 ctx.later(() => { if(token === sceneToken) openQuests(); }, wait + 3800);
}

function removeBar(){
 if(missionPillNode && missionPillNode.remove) missionPillNode.remove();
 missionPillNode = null;
}

/* Taps on the clue bar while on a planet */
function questTap(act){
 if(act === 'questSpeak'){ quest.sayStep(); return true; }
 if(act === 'questStop'){ quest.stop(); removeBar(); return true; }
 return false;
}

/* ===== Mission Engine ===== */
function getCurrentMission(){
 if(!state) return MISSIONS[0];
 return MISSIONS.find(m => m.id === state.missionId) || MISSIONS[0];
}

function advanceMission(speakNext = false){
 if(!state) return MISSIONS[0];
 const cur = getCurrentMission();
 const curIdx = MISSIONS.findIndex(m => m.id === cur.id);
 const nextIdx = (curIdx + 1) % MISSIONS.length;
 const next = MISSIONS[nextIdx];
 state.missionId = next.id;
 missionProgress[next.id] = 0;
 saveState(state);
 if(speakNext) speakLine(next.prompt);
 return next;
}

function showMissionToast(titleText){
 if(!ctx) return;
 const v = ctx.view;
 const cy = (-v.cy + (v.H - v.cy)) / 2 - 60;
 const w = Math.min(v.W - 80, 400);
 const toast = ctx.G(
  ctx.layers.fx,
  `<g class="pop">
   <rect x="${-w / 2}" y="-46" width="${w}" height="92" rx="46" fill="#1A265C" stroke="#FFCF33" stroke-width="6"/>
   <g transform="translate(${-w / 2 + 48} 0)">${STAR_SHAPE(24, '#FFCF33')}</g>
   <text x="16" y="10" text-anchor="middle" font-size="25" font-weight="900" fill="#FFF8DC" style="font-family:inherit">${escapeXml(titleText)}</text>
  </g>`,
  0,
  cy
 );
 toast.setAttribute('pointer-events', 'none');
 ctx.later(() => {
  ctx.fly(toast, 0, -v.cy - 80, .5, 420, () => toast.remove());
 }, 1800);
}

function renderMissionMiniPill(layer, v, planetId, current, target){
 removeBar();
 if(quest.active()){ // the clue bar takes the everyday mission's place
  const s = quest.step();
  if(s.kind === 'do' && s.target === planetId) missionPillNode = quest.bar(layer, v, true);
  return missionPillNode;
 }
 const m = getCurrentMission();
 if(!m || m.planetId !== planetId || missionDoneInScene) return null;
 const shown = Math.min(current, target);
 const y = -v.cy + (v.W >= 860 ? 102 : 114);
 const pill = ctx.G(
  layer,
  `<g data-act="missionPill" style="cursor:pointer">
   <rect x="-78" y="-19" width="156" height="38" rx="19" fill="#162359" fill-opacity=".86" stroke="#6BE675" stroke-width="3"/>
   <g transform="translate(-48 0)">${STAR_SHAPE(11, shown >= target ? '#FFCF33' : '#6BE675')}</g>
   <text x="12" y="7" text-anchor="middle" font-size="20" font-weight="900" fill="#FFF8DC" style="font-family:inherit">${shown} / ${target}</text>
  </g>`,
  0,
  y
 );
 missionPillNode = pill;
 return pill;
}

function trackMission(planetId, amount, isAbsolute = false){
 if(!ctx || !state) return;
 if(quest.active()){
  const got = quest.event('do', planetId, amount);
  if(got === 'no') return;
  const parent = missionPillNode && missionPillNode.parentNode;
  removeBar();
  if(got === 'stage'){ questDone(900); return; }
  if(got === 'step'){ sound.missionDone(); showMissionToast(showWordLabels() ? 'DONE! BLAST OFF!' : 'YAY!'); }
  else if(parent) missionPillNode = quest.bar(parent, ctx.view, true);
  return;
 }
 const m = getCurrentMission();
 if(!m || m.planetId !== planetId || missionDoneInScene) return;
 const curVal = missionProgress[m.id] || 0;
 const nextVal = isAbsolute ? Math.max(curVal, amount) : (curVal + amount);
 missionProgress[m.id] = nextVal;
 if(missionPillNode && missionPillNode.isConnected){
  const parent = missionPillNode.parentNode;
  if(parent) renderMissionMiniPill(parent, ctx.view, planetId, nextVal, m.target);
 }
 if(nextVal >= m.target){
  missionDoneInScene = true;
  state.missionsDone = (state.missionsDone || 0) + 1;
  const spokenName = Playroom.progress ? Playroom.progress.getSpokenName() : '';
  const cheer = spokenName
   ? `Mission complete! Awesome job, ${spokenName}!`
   : 'Mission complete! Awesome space explorer!';
  advanceMission(false);
  sound.missionDone();
  ctx.burst(0, 0, ['#FFCF33', '#6BE675', '#FF79B0', '#6EC4FF', '#fff'], 22);
  showMissionToast(showWordLabels() ? 'MISSION COMPLETE!' : 'YAY!');
  ctx.later(() => speakLine(cheer), 180);
  if(missionPillNode && missionPillNode.remove){
   missionPillNode.remove();
   missionPillNode = null;
  }
 }
}

/* ===== Shared Scene Chrome ===== */
function renderBackRocket(layer, v){
 const x = -v.W / 2 + 76;
 const y = v.H - v.cy - 76;
 return ctx.G(
  layer,
  `<g data-act="blastoff" style="cursor:pointer">
   <circle r="46" fill="#1C2858" fill-opacity=".86" stroke="#FFCF33" stroke-width="4"/>
   <g transform="translate(0 4) scale(.48)">${rocketSvg(state.pilot, 1, false)}</g>
   <path d="M-14 -30L0 -42L14 -30" fill="none" stroke="#FFCF33" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" opacity=".9"/>
  </g>`,
  x,
  y
 );
}

function stickerBadgeInnerHtml(planetId){
 const earned = !!state.stickers[planetId];
 return `<g data-act="stickerInfo" style="cursor:pointer">
  <circle r="40" fill="#1C2858" fill-opacity=".75" stroke="${earned ? '#FFCF33' : '#7E95CC'}" stroke-width="4" stroke-dasharray="${earned ? '' : '7 7'}"/>
  <g opacity="${earned ? 1 : .28}">${planetMiniSvg(planetId, 26)}</g>
  ${earned ? `<g transform="translate(26 -26)">${STAR_SHAPE(15, '#FFCF33')}</g>` : ''}
 </g>`;
}

function renderSceneStickerBadge(layer, v, planetId){
 const x = v.W / 2 - 72;
 const y = v.H - v.cy - 72;
 const g = ctx.G(layer, stickerBadgeInnerHtml(planetId), x, y);
 sceneBadge = { node: g, planetId };
 return g;
}

function renderSceneBanner(layer, planetId, customTitle){
 sceneBanner = null;
 const w = WORLDS[planetId];
 const title = customTitle || (w ? w.name : String(planetId).toUpperCase());
 const badge = (!customTitle && w && w.order) ? '#' + w.order : '';
 if(ctx.wordBanner){
  sceneBanner = ctx.wordBanner(layer, title, {
   badge,
   act: 'wordBanner',
   stroke: (w && w.accent) || '#FFCF33'
  });
 }
 return sceneBanner;
}

function awardSticker(planetId, onAfter){
 if(!ctx || !state) return;
 if(state.stickers[planetId]) return;
 state.stickers[planetId] = true;
 saveState(state);
 if(Playroom.progress) Playroom.progress.unlock('space:' + planetId);
 sound.yay();
 ctx.say('sticker');
 const v = ctx.view;
 const cy = (-v.cy + (v.H - v.cy)) / 2;
 ctx.burst(0, cy, ['#FFCF33', '#FF79B0', '#6BE675', '#6EC4FF', '#fff'], 18);
 const pop = ctx.G(
  ctx.layers.fx,
  `<g transform="scale(1)">
   <circle r="92" fill="url(#seSunGlow)"/>
   <circle r="66" fill="#fff" stroke="#FFCF33" stroke-width="8"/>
   <g>${planetMiniSvg(planetId, 46)}</g>
   <g transform="translate(46 -46)">${STAR_SHAPE(24, '#FFCF33')}</g>
  </g>`,
  0,
  cy,
  .2
 );
 pop.setAttribute('pointer-events', 'none');
 stickerAnim = pop;
 ctx.tween(520, u => {
  const s = .2 + u * .95;
  ctx.put(pop, 0, cy - u * 16, s);
 }, () => {
  ctx.later(() => {
   ctx.fly(pop, v.W / 2 - 72, v.H - v.cy - 72, .38, 460, () => {
    pop.remove();
    stickerAnim = null;
    if(sceneBadge && sceneBadge.planetId === planetId && sceneBadge.node && sceneBadge.node.isConnected){
     sceneBadge.node.innerHTML = `<g class="pop">${stickerBadgeInnerHtml(planetId)}</g>`;
     ctx.burst(v.W / 2 - 72, v.H - v.cy - 72, ['#FFCF33', '#fff'], 6);
    }
    showSpaceRewardToast();
    if(onAfter) onAfter();
   });
  }, 1100);
 });
}

function getAct(target){
 let el = target;
 while(el){
  if(el.getAttribute && el.getAttribute('data-act')) return el;
  el = el.parentNode;
 }
 return null;
}

/* ===== SCENE: Ordered 8-Planet Solar System Map ===== */
function goMap(){
 sceneToken++;
 clearSunWave();
 ctx.clearAll();
 ctx.layers.tray.innerHTML = '';
 ctx.layers.cust.innerHTML = '';
 ctx.layers.stage.innerHTML = '';
 ctx.drawPips(null, 0);
 mode = 'map';
 sceneBadge = null;
 sceneBanner = null;
 missionPillNode = null;
 missionDoneInScene = false;
 if(Playroom.audio && Playroom.audio.stopKidRecord) Playroom.audio.stopKidRecord(true);
 ctx.setNav('dashboard', ctx.goDashboard);
 setSpaceBackdrop();

 const stars = makeStars(42, 46, -720, 720, -560, 560);
 let starLayer, sunNode, planetsLayer, rocketNode, hudLayer, missionLayer;
 let planetNodes = {};
 let planetPos = {};
 let sunPos = { x: 0, y: 0 };
 let rx = 0, ry = 0, rrot = 0, rScale = 1;
 let flying = false;
 let draggingRocket = false;
 let dragOffset = { x: 0, y: 0 };
 let dragPrev = { x: 0, y: 0 };
 let nearestId = null;
 let exhaustT = 0;

 const STOPS = [
  'mercury', 'venus', 'earth', 'moon', 'mars',
  'jupiter', 'saturn', 'uranus', 'neptune', 'builder'
 ];

 function computePositions(v){
  const top = -v.cy;
  const bottom = v.H - v.cy;
  const safeTop = top + (v.W >= 860 ? 116 : 168);
  const safeBottom = bottom - (v.W >= 860 ? 124 : 138);
  const midY = (safeTop + safeBottom) / 2;
  const spanH = Math.max(260, safeBottom - safeTop);
  const wide = v.W >= 860;

  if(wide){
   const hw = Math.min(v.W * .43, 490);
   sunPos = { x: -v.W / 2 + 24, y: midY + 4 };
   planetPos = {
    mercury: { x: -hw * .78, y: midY - spanH * .24, r: 28 },
    venus:   { x: -hw * .60, y: midY + spanH * .14, r: 35 },
    earth:   { x: -hw * .38, y: midY - spanH * .26, r: 39 },
    moon:    { x: -hw * .26, y: midY - spanH * .41, r: 22 },
    mars:    { x: -hw * .15, y: midY + spanH * .18, r: 34 },
    jupiter: { x:  hw * .14, y: midY - spanH * .20, r: 54 },
    saturn:  { x:  hw * .44, y: midY + spanH * .16, r: 44 },
    uranus:  { x:  hw * .69, y: midY - spanH * .22, r: 38 },
    neptune: { x:  hw * .88, y: midY + spanH * .12, r: 36 },
    builder: { x:  hw * .05, y: midY + spanH * .40, r: 38 }
   };
  }else{
   /* Portrait: spacious 2-row/S-curve zig-zag so every planet has generous touch space */
   const hw = Math.min(v.W * .35, 255);
   const y0 = safeTop + spanH * .06;
   const dy = (safeBottom - y0) / 5.1;
   sunPos = { x: -hw * .82, y: y0 - 20 };
   planetPos = {
    mercury: { x: -hw * .22, y: y0 + dy * .26, r: 29 },
    venus:   { x:  hw * .54, y: y0 + dy * .42, r: 36 },
    earth:   { x: -hw * .50, y: y0 + dy * 1.48, r: 42 },
    moon:    { x: -hw * .06, y: y0 + dy * 1.12, r: 24 },
    mars:    { x:  hw * .48, y: y0 + dy * 1.72, r: 36 },
    jupiter: { x: -hw * .42, y: y0 + dy * 2.86, r: 56 },
    saturn:  { x:  hw * .52, y: y0 + dy * 3.06, r: 45 },
    uranus:  { x: -hw * .48, y: y0 + dy * 4.22, r: 40 },
    neptune: { x:  hw * .50, y: y0 + dy * 4.26, r: 38 },
    builder: { x:  0,        y: y0 + dy * 5.05, r: 40 }
   };
  }
 }

 function spawnExhaust(x, y, col){
  if(ctx.calm) return;
  const g = ctx.G(
   ctx.layers.fx,
   `<circle r="${ctx.rnd(5, 11).toFixed(1)}" fill="${col || ctx.pick(['#FFE66D', '#FF9A3C', '#fff'])}"/>`,
   x,
   y
  );
  g.setAttribute('pointer-events', 'none');
  ctx.fly(g, x + ctx.rnd(-28, 28), y + ctx.rnd(-28, 28), .1, 380, () => g.remove());
 }

 function renderMissionBubble(v){
  missionLayer.innerHTML = '';
  if(quest.active()){
   quest.bar(missionLayer, v);
   const t = quest.revealed() && planetPos[quest.step().target];
   if(t) ctx.G(missionLayer, `<g class="pulse"><circle r="${t.r + 26}" fill="none" stroke="#FFCF33" stroke-width="7" stroke-dasharray="16 12"/></g>`, t.x, t.y).setAttribute('pointer-events', 'none');
   return;
  }
  const m = getCurrentMission();
  const wide = v.W >= 860;
  const showWords = showWordLabels();
  const barW = wide ? Math.min(470, v.W - 260) : Math.min(440, v.W - 240);
  const barH = wide ? 64 : 68;
  const by = -v.cy + (wide ? 48 : 88);
  const iconHtml = m.planetId === 'custom'
   ? renderCustomPlanet(state.custom, 18, 'seIconBuildClip', false, .5)
   : planetMiniSvg(m.planetId, 20);
  const fs = showWords ? (wide ? 21 : 19) : 20;
  const textHtml = showWords
   ? `<text x="-10" y="7" text-anchor="middle" font-size="${fs}" font-weight="800" fill="#1C2858" style="font-family:inherit">${escapeXml(m.shortText)}</text>`
   : `<g transform="translate(8 0)">${STAR_SHAPE(15, '#FFCF33')}</g>`;

  ctx.G(
   missionLayer,
   `<g>
    <rect x="${(-barW / 2).toFixed(1)}" y="${(-barH / 2 + 4).toFixed(1)}" width="${barW.toFixed(1)}" height="${barH}" rx="${barH / 2}" fill="#0D1438" opacity=".42"/>
    <g data-act="missionSpeak" style="cursor:pointer">
     <rect x="${(-barW / 2).toFixed(1)}" y="${(-barH / 2).toFixed(1)}" width="${barW.toFixed(1)}" height="${barH}" rx="${barH / 2}" fill="#FFF9E6" stroke="#FFCF33" stroke-width="4.5"/>
     <circle cx="${(-barW / 2 + 34).toFixed(1)}" cy="0" r="24" fill="#23316B"/>
     <g transform="translate(${(-barW / 2 + 34).toFixed(1)} 0)">${iconHtml}</g>
     ${textHtml}
    </g>
    <g data-act="missionSkip" transform="translate(${(barW / 2 - 32).toFixed(1)} 0)" style="cursor:pointer">
     <circle r="24" fill="#4B6BD6" stroke="#fff" stroke-width="3"/>
     <path d="M-8 -5A9 9 0 1 1 -5 8" fill="none" stroke="#fff" stroke-width="3.5" stroke-linecap="round"/>
     <path d="M-12 -10L-7 -3L-1 -8" fill="#fff"/>
    </g>
   </g>`,
   0,
   by
  );
 }

 function renderHud(v){
  hudLayer.innerHTML = '';
  const bottom = v.H - v.cy;
  const hy = bottom - 68;
  const wide = v.W >= 860;

  // Pilot toggle pills (Bunny / Frog) on bottom-left
  const pilotX = wide ? -v.W / 2 + 86 : -v.W / 2 + 76;
  const gap = 82;
  ['bunny', 'frog'].forEach((pId, i) => {
   const px = pilotX + i * gap;
   const active = state.pilot === pId;
   ctx.G(
    hudLayer,
    `<g data-act="pilot" data-pilot="${pId}" style="cursor:pointer">
     <circle r="37" fill="${active ? '#FFCF33' : '#24336E'}" stroke="${active ? '#fff' : '#6A83C2'}" stroke-width="4.5"/>
     <g transform="translate(0 6) scale(.33)">${pilotHeadSvg(pId, 1)}</g>
    </g>`,
    px,
    hy
   );
  });

  // Space Passport button on bottom-right
  const foundN = foundStickerCount();
  const px = v.W / 2 - (wide ? 138 : 118);
  const labelHtml = showWordLabels()
   ? `<text x="30" y="7" text-anchor="middle" font-size="${wide ? 20 : 18}" font-weight="900" fill="#FFF8DC" style="font-family:inherit">PASSPORT</text>`
   : '';
  const bw = showWordLabels() ? (wide ? 226 : 202) : 96;
  ctx.G(
   hudLayer,
   `<g data-act="passport" style="cursor:pointer">
    <rect x="${(-bw / 2).toFixed(1)}" y="-34" width="${bw}" height="68" rx="34" fill="#0B1233" opacity=".45" transform="translate(0 4)"/>
    <rect x="${(-bw / 2).toFixed(1)}" y="-34" width="${bw}" height="68" rx="34" fill="#2A3C82" stroke="#FFCF33" stroke-width="4.5"/>
    <g transform="translate(${showWordLabels() ? (-bw / 2 + 36) : 0} 2) scale(.84)">${passportIconSvg(foundN, PLANET_IDS.length)}</g>
    ${labelHtml}
   </g>`,
   showWordLabels() ? px : (v.W / 2 - 74),
   hy
  );
  quest.button(hudLayer, v.W / 2 - 62, v.H - v.cy - 164);
 }

 function playSunOrderWave(){
  clearSunWave();
  sound.chimeDay();
  ctx.burst(sunPos.x + 22, sunPos.y, ['#FFE66D', '#FF9A3C', '#fff'], 14);
  speakLine('Mercury, Venus, Earth, Mars, Jupiter, Saturn, Uranus, Neptune!');
  SOLAR_ORDER.forEach((pid, idx) => {
   const tm = setTimeout(() => {
    if(!ctx || mode !== 'map') return;
    sound.slide(idx);
    const gl = planetNodes[pid] && planetNodes[pid].querySelector('.se-glow');
    const pop = planetNodes[pid] && planetNodes[pid].querySelector('.se-wave');
    if(gl) gl.setAttribute('opacity', '.95');
    if(pop){
     pop.classList.remove('pop');
     void pop.getBBox;
     pop.classList.add('pop');
    }
    const pos = planetPos[pid];
    if(pos) ctx.burst(pos.x, pos.y, ['#FFCF33', '#fff'], 5);
    const offTm = setTimeout(() => {
     if(gl && nearestId !== pid) gl.setAttribute('opacity', '0');
    }, 520);
    sunWaveTimers.push(offTm);
   }, idx * 430);
   sunWaveTimers.push(tm);
  });
 }

 function draw(){
  const v = ctx.view;
  computePositions(v);
  ctx.layers.stage.innerHTML = '';

  starLayer = ctx.G(ctx.layers.stage, starsMarkup(stars, 0));

  // Orbit line connecting Sun -> 1..8 planets in real order
  const orbitG = ctx.G(ctx.layers.stage, '');
  orbitG.setAttribute('pointer-events', 'none');
  const pathPts = [sunPos].concat(SOLAR_ORDER.map(id => planetPos[id]));
  const pathD = pathPts.map((pt, i) => `${i ? 'L' : 'M'}${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`).join(' ');
  const ePos = planetPos.earth;
  const mPos = planetPos.moon;
  orbitG.innerHTML =
   `<path d="${pathD}" fill="none" stroke="#809BE0" stroke-width="3.5" stroke-dasharray="10 14" opacity=".42" stroke-linecap="round"/>` +
   `<line x1="${ePos.x.toFixed(1)}" y1="${ePos.y.toFixed(1)}" x2="${mPos.x.toFixed(1)}" y2="${mPos.y.toFixed(1)}" stroke="#DCE2EE" stroke-width="2.5" stroke-dasharray="6 8" opacity=".4"/>`;

  // Peeking smiling Sun (tap for 1..8 planet order wave!)
  sunNode = ctx.G(
   ctx.layers.stage,
   `<g data-act="sun" style="cursor:pointer">
    <circle r="108" fill="url(#seSunGlow)"/>
    <circle r="60" fill="#FFD147"/>
    <circle cx="12" cy="-10" r="4.5" fill="#7A4918"/>
    <circle cx="32" cy="-10" r="4.5" fill="#7A4918"/>
    <path d="M14 6Q22 15 30 6" stroke="#7A4918" stroke-width="3.8" fill="none" stroke-linecap="round"/>
   </g>`,
   sunPos.x,
   sunPos.y
  );

  // Planets + Order badges + optional uppercase sight-word pills
  const showWords = showWordLabels();
  const todayDaily = Playroom.progress && Playroom.progress.getDailySurprise ? Playroom.progress.getDailySurprise() : null;
  const dailyScene = todayDaily && todayDaily.gameId === 'space-explorer' ? todayDaily.scene : null;
  planetsLayer = ctx.G(ctx.layers.stage, '');
  planetNodes = {};
  for(const stopId of STOPS){
   const pos = planetPos[stopId];
   const isBuilder = stopId === 'builder';
   const world = WORLDS[isBuilder ? 'custom' : stopId];
   const hasSticker = !isBuilder && !!state.stickers[stopId];
   const isDailyStop = dailyScene === stopId;
   const innerArt = isBuilder
    ? renderCustomPlanet(state.custom, pos.r * .86, 'seIconBuildClip', true, .68)
    : planetMiniSvg(stopId, pos.r);
   const badge = isBuilder
    ? `<g transform="translate(${pos.r * .72} ${pos.r * .62})"><circle r="16" fill="#FFCF33" stroke="#fff" stroke-width="3"/><path d="M-6 4L4 -6L7 -3L-3 7z" fill="#34508F"/></g>`
    : hasSticker
     ? `<g transform="translate(${pos.r * .66} ${-pos.r * .66})">${STAR_SHAPE(15, '#FFCF33')}</g>`
     : '';
   const dailyDot = isDailyStop
    ? `<g transform="translate(${pos.r * .74} ${pos.r * .58})" class="pulse">
        <circle r="16" fill="#B57CFF" stroke="#FFE047" stroke-width="3"/>
        ${STAR_SHAPE(10, '#FFE047')}
       </g>`
    : '';
   const orderBadge = (world && world.order)
    ? `<g transform="translate(${-pos.r * .72} ${-pos.r * .68})">
        <circle r="13" fill="#FFCF33" stroke="#162359" stroke-width="2.5"/>
        <text y="5" text-anchor="middle" font-size="14" font-weight="900" fill="#162359" style="font-family:inherit">${world.order}</text>
       </g>`
    : '';
   const namePill = showWords && world
    ? `<g transform="translate(0 ${(pos.r + 22).toFixed(1)})">
        <rect x="${(-Math.max(44, world.name.length * 4.8 + 14)).toFixed(1)}" y="-11" width="${Math.max(88, world.name.length * 9.6 + 28).toFixed(1)}" height="22" rx="11" fill="#121A42" fill-opacity=".86" stroke="${hasSticker ? '#FFCF33' : '#536CB0'}" stroke-width="2"/>
        <text y="4.5" text-anchor="middle" font-size="12.5" font-weight="800" fill="#FFF8DC" style="font-family:inherit;letter-spacing:.6px">${escapeXml(world.name)}</text>
       </g>`
    : '';
   const g = ctx.G(
    planetsLayer,
    `<g data-act="planet" data-id="${stopId}" style="cursor:pointer">
     <circle class="se-glow" r="${pos.r + 20}" fill="url(#seGlowWhite)" opacity="0"/>
     <circle r="${pos.r + 24}" fill="transparent"/>
     <g class="se-wave"><g class="se-bob">${innerArt}</g></g>
     ${badge}
     ${dailyDot}
     ${orderBadge}
     ${namePill}
    </g>`,
    pos.x,
    pos.y
   );
   planetNodes[stopId] = g;
  }

  // Starting position of rocket near Earth
  if(rx === 0 && ry === 0){
   rx = planetPos.earth.x;
   ry = planetPos.earth.y + planetPos.earth.r + 54;
  }else{
   rx = ctx.clamp(rx, -v.W / 2 + 46, v.W / 2 - 46);
   ry = ctx.clamp(ry, -v.cy + 70, v.H - v.cy - 96);
  }
  rScale = .58;

  rocketNode = ctx.G(
   ctx.layers.stage,
   `<g data-act="rocket" style="cursor:grab">
    <circle r="60" fill="transparent"/>
    ${rocketSvg(state.pilot, 1, true)}
   </g>`,
   rx,
   ry,
   rScale,
   rrot
  );

  missionLayer = ctx.G(ctx.layers.stage, '');
  hudLayer = ctx.G(ctx.layers.stage, '');
  renderMissionBubble(v);
  renderHud(v);
 }

 function highlightNearest(x, y){
  let best = null, bestD = 120;
  for(const stopId of STOPS){
   const pos = planetPos[stopId];
   const d = Math.hypot(x - pos.x, y - pos.y);
   if(d < pos.r + 54 && d < bestD){
    bestD = d;
    best = stopId;
   }
  }
  if(best !== nearestId){
   nearestId = best;
   for(const stopId of STOPS){
    const gl = planetNodes[stopId] && planetNodes[stopId].querySelector('.se-glow');
    if(gl) gl.setAttribute('opacity', stopId === nearestId ? '.85' : '0');
   }
  }
  return best;
 }

 function launchTo(planetId){
  if(flying || !planetPos[planetId]) return;
  if(quest.active() && planetId !== quest.step().target){ // not that one: stay on the map and try again
   if(planetId !== 'builder'){
    quest.miss();
    sound.pop();
    ctx.say('q_nope_' + planetId);
   }
   rx = planetPos.earth.x;
   ry = planetPos.earth.y + planetPos.earth.r + 54;
   rrot = 0;
   draw();
   return;
  }
  clearSunWave();
  flying = true;
  sound.whoosh();
  const dest = planetPos[planetId];
  const sx = rx, sy = ry;
  const cx = (sx + dest.x) / 2;
  const cy = Math.min(sy, dest.y) - 82;
  let lastPuff = 0;
  ctx.tween(640, (e, u) => {
   const m = 1 - u;
   const nx = m * m * sx + 2 * m * u * cx + u * u * dest.x;
   const ny = m * m * sy + 2 * m * u * cy + u * u * dest.y;
   const dx = nx - rx;
   const dy = ny - ry;
   if(Math.hypot(dx, dy) > .5){
    rrot = Math.atan2(dy, dx) * 180 / Math.PI + 90;
   }
   rx = nx;
   ry = ny;
   rScale = .58 - u * .2;
   ctx.put(rocketNode, rx, ry, rScale, rrot);
   if(u - lastPuff > .08){
    lastPuff = u;
    spawnExhaust(rx, ry);
   }
  }, () => {
   flying = false;
   enterScene(planetId);
  });
 }

 draw();
 ctx.loop((dt, t) => {
  if(starLayer && Math.floor(t * 6) !== Math.floor((t - dt) * 6)){
   starLayer.innerHTML = starsMarkup(stars, t);
  }
  if(!draggingRocket && !flying){
   ctx.put(rocketNode, rx, ry + Math.sin(t * 3.1) * 6, rScale, rrot + Math.sin(t * 1.9) * 3);
  }
  STOPS.forEach((stopId, idx) => {
   const bob = planetNodes[stopId] && planetNodes[stopId].querySelector('.se-bob');
   if(bob && !ctx.calm){
    bob.setAttribute('transform', `translate(0 ${(Math.sin(t * 1.45 + idx * .9) * 4).toFixed(1)})`);
   }
  });
 });

 const mapScreen = {
  say: quest.active() ? quest.step().line : 'home',
  down(p, id, target){
   if(flying) return;
   const actEl = getAct(target);
   const act = actEl ? actEl.getAttribute('data-act') : null;
   if(act === 'passport'){
    clearSunWave();
    sound.pop();
    passport.enterPassport('map');
    return;
   }
   if(act === 'questOpen'){ sound.pop(); openQuests(); return; }
   if(act === 'questSpeak'){ sound.pop(); quest.sayStep(); return; }
   if(act === 'questStop'){ sound.pop(); quest.stop(); mapScreen.say = 'home'; draw(); return; }
   if(act === 'missionSpeak'){
    const m = getCurrentMission();
    sound.pop();
    speakLine(m.prompt);
    ctx.burst(p.x, p.y, ['#FFCF33', '#fff'], 6);
    return;
   }
   if(act === 'missionSkip'){
    sound.pop();
    advanceMission(true);
    renderMissionBubble(ctx.view);
    ctx.burst(p.x, p.y, ['#6EC4FF', '#FFCF33', '#fff'], 7);
    return;
   }
   if(act === 'pilot'){
    const np = actEl.getAttribute('data-pilot');
    if(np === 'bunny' || np === 'frog'){
     state.pilot = np;
     saveState(state);
     sound.pop();
     ctx.say(np);
     const rInner = rocketNode.querySelector('[data-act="rocket"]');
     if(rInner) rInner.innerHTML = `<circle r="60" fill="transparent"/>${rocketSvg(state.pilot, 1, true)}`;
     renderHud(ctx.view);
     ctx.burst(p.x, p.y, ['#FFCF33', '#fff'], 7);
    }
    return;
   }
   if(act === 'sun'){
    playSunOrderWave();
    return;
   }
   if(act === 'rocket' || Math.hypot(p.x - rx, p.y - ry) < 54){
    draggingRocket = true;
    dragOffset = { x: rx - p.x, y: ry - p.y };
    dragPrev = { x: rx, y: ry };
    rScale = .7;
    sound.pop();
    return;
   }
   if(act === 'planet'){
    const pid = actEl.getAttribute('data-id');
    if(pid) launchTo(pid);
   }
  },
  move(p){
   if(!draggingRocket || flying) return;
   const nx = p.x + dragOffset.x;
   const ny = p.y + dragOffset.y;
   const dx = nx - dragPrev.x;
   const dy = ny - dragPrev.y;
   if(Math.hypot(dx, dy) > 2){
    rrot = Math.atan2(dy, dx) * 180 / Math.PI + 90;
    dragPrev = { x: nx, y: ny };
    exhaustT += 1;
    if(exhaustT % 2 === 0) spawnExhaust(rx, ry);
   }
   rx = nx;
   ry = ny;
   ctx.put(rocketNode, rx, ry, rScale, rrot);
   highlightNearest(rx, ry);
  },
  up(){
   if(!draggingRocket) return;
   draggingRocket = false;
   rScale = .58;
   const hit = highlightNearest(rx, ry);
   if(hit){
    launchTo(hit);
   }else{
    ctx.put(rocketNode, rx, ry, rScale, rrot);
   }
  },
  layout: draw,
  hint: () => {
   if(quest.active() && !quest.revealed()) return null; // a riddle is hers to solve
   const m = quest.active() ? { planetId: quest.step().target } : getCurrentMission();
   const targetId = m && m.planetId === 'custom' ? 'builder' : (m ? m.planetId : 'uranus');
   const dest = planetPos[targetId] || planetPos.jupiter || { x: 0, y: 0 };
   return [[rx, ry], [dest.x, dest.y]];
  }
 };
 ctx.setScreen(mapScreen);

 if(quest.active()) quest.sayStep();
 else ctx.say('home');
 ctx.idle();
}

const rt = {
 get ctx(){ return ctx; },
 get state(){ return state; },
 get sound(){ return sound; },
 get mode(){ return mode; },
 get sceneToken(){ return sceneToken; },
 get missionProgress(){ return missionProgress; },
 beginScene,
 popBanner,
 setSpaceBackdrop,
 quest,
 questTap,
 getCurrentMission,
 renderMissionMiniPill,
 trackMission,
 renderBackRocket,
 renderSceneStickerBadge,
 renderSceneBanner,
 awardSticker,
 getAct,
 activeDailyFor,
 catchSpaceDaily,
 foundStickerCount,
 escapeXml,
 wrapTextLines,
 countWord,
 speakLine,
 speakSpaceFact,
 showPlanetFactBanner,
 showWordLabels,
 goMap
};

const scenes = SE.createScenes(rt);
const builder = SE.createBuilder(rt);
const passport = SE.createPassport(rt);

function enterScene(id){
 clearSpaceToast();
 if(Playroom.rewards && Playroom.rewards.cancel) Playroom.rewards.cancel();
 switch(id){
  case 'mercury': scenes.enterMercury(); break;
  case 'venus': scenes.enterVenus(); break;
  case 'earth': scenes.enterEarth(); break;
  case 'moon': scenes.enterMoon(); break;
  case 'mars': scenes.enterMars(); break;
  case 'jupiter': scenes.enterJupiter(); break;
  case 'saturn': scenes.enterSaturn(); break;
  case 'uranus': scenes.enterUranus(); break;
  case 'neptune': scenes.enterNeptune(); break;
  case 'builder': builder.enterBuilder(); break;
  case 'custom': builder.enterCustomSurface(); break;
  case 'passport': passport.enterPassport('map'); break;
  default: goMap();
 }
 if(!quest.active() || id === 'passport') return;
 const s = quest.step();
 if(s.kind === 'go'){
  const got = quest.event('go', id);
  if(got === 'step'){ sound.missionDone(); showMissionToast(showWordLabels() ? 'YES! BLAST OFF!' : 'YAY!'); }
  else if(got === 'stage') questDone(2800);
 }else if(s.target === id){
  quest.sayStep();
 }
}

/* ===== Mount / Unmount ===== */
function mount(c){
 ctx = c;
 state = loadState();
 sound = sfx();
 missionProgress = {};
 missionDoneInScene = false;
 quest.stop();
 ctx.setDefs(GAME_DEFS);
 goMap();
}

function unmount(){
 clearSunWave();
 clearSpaceToast();
 if(Playroom.rewards && Playroom.rewards.cancel) Playroom.rewards.cancel();
 if(Playroom.audio && Playroom.audio.stopKidRecord) Playroom.audio.stopKidRecord(true);
 if(stickerAnim && stickerAnim.remove){
  stickerAnim.remove();
  stickerAnim = null;
 }
 sceneBadge = null;
 sceneBanner = null;
 missionPillNode = null;
 quest.stop();
 ctx = null;
 state = null;
 sound = null;
}

/* ===== Treasure Box: Space Explorer has a page of its own ===== */
const TREASURES = [
 { id: 'mercury', key: 'space:mercury', label: 'MERCURY' },
 { id: 'venus', key: 'space:venus', label: 'VENUS' },
 { id: 'earth', key: 'space:earth', label: 'EARTH' },
 { id: 'moon', key: 'space:moon', label: 'MOON' },
 { id: 'mars', key: 'space:mars', label: 'MARS' },
 { id: 'jupiter', key: 'space:jupiter', label: 'JUPITER' },
 { id: 'saturn', key: 'space:saturn', label: 'SATURN' },
 { id: 'uranus', key: 'space:uranus', label: 'URANUS' },
 { id: 'neptune', key: 'space:neptune', label: 'NEPTUNE' },
 { id: 'custom', key: 'space:custom', label: 'MY PLANET' }
].map(t => Object.assign(t, {
 art({ r, unlocked }){
  const raw = t.id === 'custom' ? Playroom.spaceArt.customPlanetSvg(r * 0.92) : Playroom.spaceArt.planetSvg(t.id, r);
  return unlocked ? raw : `<g opacity=".26">${raw}</g>`;
 },
 onTap: tapPlanetTreasure
})).concat([{
 id: 'missions',
 key: 'space:missions',
 label: 'MISSIONS',
 rare: true,
 art({ r, unlocked, meta }){
  const raw = Playroom.quest && Playroom.quest.badgeSvg
   ? Playroom.quest.badgeSvg(r, unlocked ? meta : null, '#4B6BD6')
   : '<circle r="18" fill="#FFCF33" stroke="#C98A00" stroke-width="3"/>';
  return unlocked ? raw : `<g opacity=".26">${raw}</g>`;
 },
 onTap(item, ui){
  Playroom.audio.snd.ding();
  ui.showReward();
 }
}]);

const factCursor = {};

/* The child's own recording wins, then the next funny fact */
function tapPlanetTreasure(item, ui){
 Playroom.audio.snd.ding();
 const kidKey = 'kid:space:' + item.id;
 if(Playroom.audio.hasClip(kidKey)){
  ui.clearToast();
  Playroom.audio.playClip(kidKey, true);
  return;
 }
 const w = Playroom.spaceExplorer.data.WORLDS[item.id];
 const facts = (w && w.facts) || [];
 if(!facts.length){
  Playroom.audio.say(item.id === 'custom' ? 'space-explorer:builder' : 'space-explorer:' + item.id, true);
  return;
 }
 const fi = (factCursor[item.id] || 0) % facts.length;
 factCursor[item.id] = (fi + 1) % facts.length;
 ui.showFact(w.name + ' FACT!', facts[fi], 'sf:' + item.id + '_' + fi, 'bunny');
}

const TREASURE_TAB = {
 id: 'space',
 label: 'SPACE',
 color: '#4B6BD6',
 bg: '#E3ECFF',
 slotFill: '#23316B',
 slotStroke: '#7090F0',
 textColor: '#FFF8DC',
 cols: [5, 4], // wide, tall
 locked: 'hub:locked_space',
 icon: () => `<g transform="scale(.56) rotate(22)">
   <path d="M-12 18L-24 34L-8 28zM12 18L24 34L8 28z" fill="#E5432D"/>
   <path d="M0 -34Q18 -14 14 22H-14Q-18 -14 0 -34z" fill="#F5F8FC" stroke="#34508F" stroke-width="4"/>
   <path d="M0 -34Q11 -20 12 -6H-12Q-11 -20 0 -34z" fill="#E5432D"/>
   <circle cy="2" r="8" fill="#58B6F0" stroke="#FFCF33" stroke-width="3"/>
  </g>`
};
const HUB_LINES = {
 locked_space: 'Fly the rocket in Space Explorer to find this sticker!'
};

function customDiffersFromDefault(c){
 const d = Playroom.spaceExplorer.data.DEFAULT_CUSTOM;
 if(!c || typeof c !== 'object') return false;
 if(c.color !== d.color || c.pattern !== d.pattern || c.ring !== d.ring) return true;
 if(!Array.isArray(c.aliens)) return false;
 if(c.aliens.length !== d.aliens.length) return true;
 return c.aliens.some((a, i) => !a || a.type !== d.aliens[i].type || Math.round(a.x) !== d.aliens[i].x || Math.round(a.y) !== d.aliens[i].y);
}

function treasuresFromSave(d){
 const out = {};
 const stickers = (d.stickers && typeof d.stickers === 'object') ? d.stickers : {};
 for(const pid of Object.keys(stickers)) if(stickers[pid]) out['space:' + pid] = null;
 if(d.customEdited || customDiffersFromDefault(d.custom)) out['space:custom'] = null;
 const mMeta = missionMeta(d.track);
 if(mMeta) out['space:missions'] = mMeta;
 return out;
}

/* Extra lines for scripts/generate-voices.py that are not in LINES */
function extraVoiceLines(){
 const out = {};
 const worlds = Playroom.spaceExplorer.data.WORLDS;
 for(const id of Object.keys(worlds)) (worlds[id].facts || []).forEach((f, i) => { out['sf:' + id + '_' + i] = f; });
 return out;
}

/* ===== Jokes & cheers for this game (voice clips: rw:<id>_q, rw:<id>_a, rw:<id>) ===== */
const REWARDS = {
 theme: 'space',
 jokes: [
  { id: 'j_space_1', char: 'bunny',
   setup: 'How do you throw a party in outer space?',
   punchline: 'You planet!' },
  { id: 'j_space_2', char: 'bear',
   setup: 'Why did the cow fly up to outer space?',
   punchline: 'To visit the Milky Way!' }
 ],
 cheers: [
  { id: 'c_space_1', char: 'bunny',
   text: 'What a curious space explorer! Asking questions and exploring new worlds makes your mind shine!' }
 ]
};

Playroom.register({
 id: 'space-explorer',
 title: 'Space Explorer',
 bg: '#18204A',
 themeColor: '#18204A',
 cardBg: '#23316B',
 cardAccent: '#FF9A3C',
 ageGroup: '4-6',
 ageLabel: '4–6',
 ageMin: 4,
 iconSvg: CARD_ICON_SVG,
 lines: LINES,
 hubLines: HUB_LINES,
 save: { key: 'se-state-v1', prefix: 'space:', treasures: treasuresFromSave },
 treasures: TREASURES,
 treasureTab: TREASURE_TAB,
 sharedDefs: () => Playroom.spaceArt.defs || '',
 extraVoiceLines,
 rewards: REWARDS,
 mount,
 unmount
});
})();
