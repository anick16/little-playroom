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
 BUILD_COLORS,
 BUILD_PATTERNS,
 BUILD_RINGS,
 ALIEN_TYPES,
 MARS_SURPRISES,
 colorById,
 loadState,
 saveState
} = D;

const {
 GAME_DEFS,
 STAR_SHAPE,
 pilotHeadSvg,
 pilotSpaceSvg,
 rocketSvg,
 planetMiniSvg,
 alienSvg,
 renderRingSvg,
 renderPatternSvg,
 renderCustomPlanet,
 makeStars,
 starsMarkup,
 passportIconSvg,
 micIconSvg,
 speakerIconSvg,
 landRocketIconSvg,
 purpleCometSvg,
 sparkleMeteorSvg,
 friendlyUfoSvg,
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
let rafId = 0;
let tickFn = null;
let prevT = 0;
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

function stopLoop(){
 clearSunWave();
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
  const dt = prevT ? Math.min(.05, t - prevT) : .016;
  prevT = t;
  tickFn(dt, t);
  if(ctx && token === sceneToken && tickFn){
   rafId = requestAnimationFrame(step);
  }
 }
 rafId = requestAnimationFrame(step);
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
 stopLoop();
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
 stopLoop();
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
 startLoop((dt, t) => {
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
    enterPassport('map');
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

/* ===== SCENE 1: Mercury (NEW — tiny planet, sparkling crater geysers!) ===== */
function enterMercury(){
 sceneToken++;
 stopLoop();
 ctx.clearAll();
 ctx.layers.tray.innerHTML = '';
 ctx.layers.cust.innerHTML = '';
 mode = 'mercury';
 missionDoneInScene = false;
 ctx.setNav('home', goMap);

 const stars = makeStars(111, 32, -680, 680, -480, 180);
 let groundY = 200;
 let pops = 0;
 let craters = [];
 let geysers = [];
 let starLayer, craterLayer, geyserLayer, sunNode;

 function resetCraters(v){
  const span = Math.min(v.W - 220, 680);
  craters = [-0.46, -0.22, 0, 0.24, 0.46].map((u, i) => ({
   id: i,
   x: u * span,
   y: groundY + 42 + (i % 2) * 34,
   rx: i % 2 === 0 ? 44 : 36,
   ry: i % 2 === 0 ? 15 : 12,
   glow: 0
  }));
 }

 function draw(){
  const v = ctx.view;
  const top = -v.cy;
  const bottom = v.H - v.cy;
  groundY = bottom - 175;
  if(!craters.length) resetCraters(v);
  else craters.forEach((c, i) => { c.y = groundY + 42 + (i % 2) * 34; });

  ctx.setBackdrop((vw, l) => {
   const t = -vw.cy;
   const b = vw.H - vw.cy;
   const gy = b - 175;
   l.wall.innerHTML =
    `<rect x="${-vw.W / 2 - 4}" y="${t - 4}" width="${vw.W + 8}" height="${vw.H + 8}" fill="url(#seMercurySky)"/>` +
    `<ellipse cx="0" cy="${gy + 168}" rx="${vw.W * .82}" ry="210" fill="#8C93A6"/>` +
    `<ellipse cx="0" cy="${gy + 184}" rx="${vw.W * .84}" ry="210" fill="#BFC5D4"/>`;
   l.counter.innerHTML = '';
  });

  ctx.layers.stage.innerHTML = '';
  starLayer = ctx.G(ctx.layers.stage, starsMarkup(stars, 0));

  // Giant warm Sun close in Mercury's sky
  sunNode = ctx.G(
   ctx.layers.stage,
   `<g data-act="bigSun" style="cursor:pointer">
    <circle r="165" fill="url(#seSunGlow)"/>
    <circle r="92" fill="#FFD147"/>
    <circle cx="-22" cy="-14" r="7" fill="#7A4918"/>
    <circle cx="22" cy="-14" r="7" fill="#7A4918"/>
    <path d="M-20 12Q0 28 20 12" stroke="#7A4918" stroke-width="5.5" fill="none" stroke-linecap="round"/>
   </g>`,
   -Math.min(v.W * .28, 220),
   top + 195
  );

  // Parked rocket & waving astronaut
  ctx.G(ctx.layers.stage, `<g transform="scale(.72)">${rocketSvg(state.pilot, 1, false)}</g>`, v.W / 2 - 150, groundY - 36);
  ctx.G(ctx.layers.stage, pilotSpaceSvg(state.pilot, .76), v.W / 2 - 245, groundY - 40);

  craterLayer = ctx.G(ctx.layers.stage, '');
  geyserLayer = ctx.G(ctx.layers.stage, '');
  renderCraters();

  renderSceneBanner(ctx.layers.stage, 'mercury');
  renderMissionMiniPill(ctx.layers.stage, v, 'mercury', missionProgress.mercury_geysers || 0, 3);
  renderBackRocket(ctx.layers.stage, v);
  renderSceneStickerBadge(ctx.layers.stage, v, 'mercury');
 }

 function renderCraters(){
  craterLayer.innerHTML = craters.map(c =>
   `<g data-act="crater" data-idx="${c.id}" transform="translate(${c.x.toFixed(1)} ${c.y.toFixed(1)})" style="cursor:pointer">
    <ellipse rx="${c.rx}" ry="${c.ry}" fill="#7A8296"/>
    <ellipse cy="2" rx="${(c.rx * .76).toFixed(1)}" ry="${(c.ry * .7).toFixed(1)}" fill="${c.glow > 0 ? '#FFE680' : '#9AA2B5'}"/>
    <g transform="translate(0 -12)" opacity="${c.glow > 0 ? 1 : .75}">${STAR_SHAPE(9, '#FFF0A3')}</g>
   </g>`
  ).join('');
 }

 function launchGeyser(c){
  c.glow = 1;
  pops++;
  sound.geyser(pops);
  const cols = ['#7CE8FF', '#FFE680', '#FFFFFF', '#FF9AD5'];
  const col = ctx.pick(cols);
  geysers.push({ x: c.x, y: c.y, h: 20, maxH: ctx.rnd(190, 290), life: 1, col });
  ctx.burst(c.x, c.y - 40, [col, '#FFFFFF', '#FFE680'], 10);
  if(pops <= 6) speakLine(countWord(pops));
  if(sceneBanner) sceneBanner.pop();
  renderCraters();
  trackMission('mercury', 1);
  if(pops >= 3) awardSticker('mercury');
 }

 draw();
 startLoop((dt, t) => {
  if(starLayer && Math.floor(t * 5) !== Math.floor((t - dt) * 5)){
   starLayer.innerHTML = starsMarkup(stars, t);
  }
  let dirtyC = false;
  for(const c of craters){
   if(c.glow > 0){
    c.glow = Math.max(0, c.glow - dt * 1.4);
    if(c.glow === 0) dirtyC = true;
   }
  }
  if(dirtyC) renderCraters();

  geysers = geysers.filter(g => {
   g.life -= dt * .95;
   g.h += (g.maxH - g.h) * Math.min(1, dt * 8);
   return g.life > 0;
  });
  geyserLayer.innerHTML = geysers.map(g =>
   `<g transform="translate(${g.x.toFixed(1)} ${g.y.toFixed(1)})" opacity="${g.life.toFixed(2)}" pointer-events="none">
    <path d="M-14 0Q-6 ${(-g.h * .5).toFixed(1)} -22 ${(-g.h).toFixed(1)}Q0 ${(-g.h - 24).toFixed(1)} 22 ${(-g.h).toFixed(1)}Q6 ${(-g.h * .5).toFixed(1)} 14 0Z" fill="${g.col}" opacity=".85"/>
    <path d="M-6 0Q0 ${(-g.h * .6).toFixed(1)} 0 ${(-g.h).toFixed(1)}Q0 ${(-g.h * .6).toFixed(1)} 6 0Z" fill="#fff" opacity=".9"/>
    <g transform="translate(-18 ${(-g.h - 10).toFixed(1)})">${STAR_SHAPE(11, '#FFE680')}</g>
    <g transform="translate(18 ${(-g.h + 8).toFixed(1)})">${STAR_SHAPE(9, '#fff')}</g>
   </g>`
  ).join('');
 });

 ctx.setScreen({
  say: 'mercury',
  down(p, id, target){
   const actEl = getAct(target);
   const act = actEl && actEl.getAttribute('data-act');
   if(questTap(act)) return;
   if(act === 'blastoff'){ sound.whoosh(); goMap(); return; }
   if(act === 'stickerInfo'){ showPlanetFactBanner('mercury'); return; }
   if(act === 'wordBanner'){ if(sceneBanner) sceneBanner.pop(); ctx.say('mercury', true); return; }
   if(act === 'missionPill'){ speakLine(getCurrentMission().prompt); return; }
   if(act === 'bigSun'){
    sound.chimeDay();
    ctx.burst(sunNode.p.x, sunNode.p.y, ['#FFE66D', '#FF9A3C', '#fff'], 14);
    return;
   }
   if(act === 'crater'){
    const idx = +actEl.getAttribute('data-idx');
    const c = craters[idx];
    if(c) launchGeyser(c);
    return;
   }
   /* Tapping anywhere near the ground fires the nearest crater */
   if(p.y >= groundY - 40){
    const nearest = craters.reduce((best, c) =>
     Math.abs(c.x - p.x) < Math.abs(best.x - p.x) ? c : best, craters[0]);
    if(nearest) launchGeyser(nearest);
   }
  },
  layout: draw,
  hint: () => craters[2] ? [[craters[2].x, craters[2].y]] : null
 });
 ctx.say('mercury');
 ctx.idle();
}

/* ===== SCENE 2: Venus (NEW — blow away golden clouds to reveal bubbly volcanoes!) ===== */
function enterVenus(){
 sceneToken++;
 stopLoop();
 ctx.clearAll();
 ctx.layers.tray.innerHTML = '';
 ctx.layers.cust.innerHTML = '';
 mode = 'venus';
 missionDoneInScene = false;
 ctx.setNav('home', goMap);

 let groundY = 200;
 let clouds = [];
 let volcanoes = [];
 let lavaBubbles = [];
 let clearedCount = 0;
 let popsCount = 0;
 let cloudLayer, volcLayer, lavaLayer;

 function resetClouds(v){
  const span = Math.min(v.W - 140, 760);
  clouds = [
   { x: -span * .36, y: groundY - 125, s: 1.15, vx: 0, blown: false, op: 1 },
   { x:  0,          y: groundY - 150, s: 1.25, vx: 0, blown: false, op: 1 },
   { x:  span * .36, y: groundY - 120, s: 1.15, vx: 0, blown: false, op: 1 },
   { x: -span * .22, y: groundY - 60,  s: 1.05, vx: 0, blown: false, op: 1 },
   { x:  span * .22, y: groundY - 58,  s: 1.05, vx: 0, blown: false, op: 1 },
   { x:  0,          y: groundY - 95,  s: 1.1,  vx: 0, blown: false, op: 1 }
  ];
 }

 function draw(){
  const v = ctx.view;
  groundY = v.H - v.cy - 155;
  const span = Math.min(v.W - 220, 620);
  volcanoes = [
   { id: 0, x: -span * .36, h: 155, w: 120 },
   { id: 1, x:  0,          h: 205, w: 156 },
   { id: 2, x:  span * .36, h: 145, w: 112 }
  ];
  if(!clouds.length) resetClouds(v);

  ctx.setBackdrop((vw, l) => {
   const t = -vw.cy;
   const b = vw.H - vw.cy;
   const gy = b - 155;
   l.wall.innerHTML =
    `<rect x="${-vw.W / 2 - 4}" y="${t - 4}" width="${vw.W + 8}" height="${vw.H + 8}" fill="url(#seVenusSky)"/>` +
    `<rect x="${-vw.W / 2 - 4}" y="${gy}" width="${vw.W + 8}" height="210" fill="#B55A2A"/>` +
    `<ellipse cx="0" cy="${gy + 12}" rx="${vw.W * .6}" ry="28" fill="#D97A3C" opacity=".6"/>`;
   l.counter.innerHTML = '';
  });

  ctx.layers.stage.innerHTML = '';
  volcLayer = ctx.G(ctx.layers.stage, '');
  lavaLayer = ctx.G(ctx.layers.stage, '');
  cloudLayer = ctx.G(ctx.layers.stage, '');

  renderVolcanoes();
  renderClouds();
  renderSceneBanner(ctx.layers.stage, 'venus');
  renderMissionMiniPill(ctx.layers.stage, v, 'venus', missionProgress.visit_venus || 0, 3);
  renderBackRocket(ctx.layers.stage, v);
  renderSceneStickerBadge(ctx.layers.stage, v, 'venus');
 }

 function renderVolcanoes(){
  volcLayer.innerHTML = volcanoes.map(vl =>
   `<g data-act="volcano" data-idx="${vl.id}" transform="translate(${vl.x.toFixed(1)} ${groundY + 18})" style="cursor:pointer">
    <path d="M${-vl.w / 2} 0L${-vl.w * .2} ${-vl.h}H${vl.w * .2}L${vl.w / 2} 0Z" fill="#7D3324" stroke="#521D14" stroke-width="4" stroke-linejoin="round"/>
    <path d="M${-vl.w * .2} ${-vl.h}Q0 ${-vl.h + 18} ${vl.w * .2} ${-vl.h}L${vl.w * .28} ${-vl.h + 38}Q0 ${-vl.h + 16} ${-vl.w * .28} ${-vl.h + 38}Z" fill="#FF8C2E"/>
    <ellipse cy="${-vl.h}" rx="${(vl.w * .2).toFixed(1)}" ry="10" fill="#FFE05C"/>
   </g>`
  ).join('');
 }

 function renderClouds(){
  cloudLayer.innerHTML = clouds.map((c, i) =>
   `<g data-act="cloud" data-idx="${i}" transform="translate(${c.x.toFixed(1)} ${c.y.toFixed(1)}) scale(${c.s})" opacity="${c.op.toFixed(2)}" style="cursor:grab">
    <ellipse cx="0" cy="6" rx="74" ry="36" fill="#E8B454"/>
    <circle cx="-40" cy="-6" r="34" fill="#FFF0BD"/>
    <circle cx="0" cy="-18" r="42" fill="#FFE699"/>
    <circle cx="42" cy="-6" r="32" fill="#FFF0BD"/>
   </g>`
  ).join('');
 }

 function erupt(vl){
  popsCount++;
  sound.volcano();
  const topY = groundY + 18 - vl.h;
  ctx.burst(vl.x, topY, ['#FFE05C', '#FF8C2E', '#FF5E7E', '#fff'], 12);
  for(let i = 0; i < 5; i++){
   lavaBubbles.push({
    x: vl.x + ctx.rnd(-16, 16),
    y: topY,
    vx: ctx.rnd(-95, 95),
    vy: ctx.rnd(-260, -140),
    r: ctx.rnd(10, 18),
    col: ctx.pick(['#FFE05C', '#FF8C2E', '#FF5E7E']),
    life: 1
   });
  }
  if(popsCount <= 3) speakLine(countWord(popsCount));
  if(sceneBanner) sceneBanner.pop();
  if(popsCount >= 2 || clearedCount >= 3) awardSticker('venus');
 }

 function blowCloud(idx){
  const c = clouds[idx];
  if(!c || c.blown) return;
  c.blown = true;
  c.vx = (c.x >= 0 ? 1 : -1) * ctx.rnd(420, 620);
  clearedCount++;
  sound.wind();
  ctx.burst(c.x, c.y, ['#FFF0BD', '#FFE066', '#fff'], 8);
  if(clearedCount <= 3) speakLine(countWord(clearedCount));
  trackMission('venus', 1);
  if(clearedCount >= 3) awardSticker('venus');
  if(clouds.every(cl => cl.blown)){
   ctx.later(() => {
    resetClouds(ctx.view);
    renderClouds();
   }, 4200);
  }
 }

 let swiping = false;
 draw();
 startLoop((dt, t) => {
  let dirty = false;
  for(const c of clouds){
   if(c.blown && c.op > 0){
    c.x += c.vx * dt;
    c.op = Math.max(0, c.op - dt * 1.15);
    dirty = true;
   }else if(!c.blown && !ctx.calm){
    c.x += Math.sin(t * .9 + c.y) * 8 * dt;
    dirty = true;
   }
  }
  if(dirty) renderClouds();

  if(Math.random() < .04 && lavaBubbles.length < 10){
   const vl = ctx.pick(volcanoes);
   if(vl){
    lavaBubbles.push({
     x: vl.x + ctx.rnd(-10, 10),
     y: groundY + 18 - vl.h,
     vx: ctx.rnd(-30, 30),
     vy: ctx.rnd(-120, -70),
     r: ctx.rnd(7, 12),
     col: '#FFE05C',
     life: 1
    });
   }
  }
  lavaBubbles = lavaBubbles.filter(b => {
   b.life -= dt * .85;
   b.vy += 260 * dt;
   b.x += b.vx * dt;
   b.y += b.vy * dt;
   return b.life > 0;
  });
  lavaLayer.innerHTML = lavaBubbles.map(b =>
   `<circle cx="${b.x.toFixed(1)}" cy="${b.y.toFixed(1)}" r="${b.r.toFixed(1)}" fill="${b.col}" opacity="${b.life.toFixed(2)}" pointer-events="none"/>`
  ).join('');
 });

 ctx.setScreen({
  say: 'venus',
  down(p, id, target){
   const actEl = getAct(target);
   const act = actEl && actEl.getAttribute('data-act');
   if(questTap(act)) return;
   if(act === 'blastoff'){ sound.whoosh(); goMap(); return; }
   if(act === 'stickerInfo'){ showPlanetFactBanner('venus'); return; }
   if(act === 'wordBanner'){ if(sceneBanner) sceneBanner.pop(); ctx.say('venus', true); return; }
   if(act === 'missionPill'){ speakLine(getCurrentMission().prompt); return; }
   if(act === 'cloud'){
    blowCloud(+actEl.getAttribute('data-idx'));
    swiping = true;
    return;
   }
   if(act === 'volcano'){
    const vl = volcanoes[+actEl.getAttribute('data-idx')];
    if(vl) erupt(vl);
    return;
   }
   swiping = true;
  },
  move(p){
   if(!swiping) return;
   clouds.forEach((c, i) => {
    if(!c.blown && Math.hypot(p.x - c.x, p.y - c.y) < 88){
     blowCloud(i);
    }
   });
  },
  up(){ swiping = false; },
  layout: draw,
  hint: () => {
   const c = clouds.find(cl => !cl.blown);
   return c ? [[c.x, c.y], [c.x + 140, c.y]] : [[0, groundY - 80]];
  }
 });
 ctx.say('venus');
 ctx.idle();
}

/* ===== SCENE 3: Earth (spin from day to night) ===== */
function enterEarth(){
 sceneToken++;
 stopLoop();
 ctx.clearAll();
 ctx.layers.tray.innerHTML = '';
 ctx.layers.cust.innerHTML = '';
 mode = 'earth';
 missionDoneInScene = false;
 ctx.setNav('home', goMap);

 const stars = makeStars(606, 36, -680, 680, -480, 480);
 let phase = 0;
 let vel = 0;
 let dragging = false, lastX = 0;
 let sawDay = false, sawNight = false;
 let earthCY = 0;
 let isNightNow = false;
 let skyRect, starLayer, sunG, moonG, earthScroll, lightsG, auroraG;

 function renderContinents(){
  const tile = (ox) =>
   `<g transform="translate(${ox} 0)">
    <path d="M-120 -70Q-70 -110 -20 -65Q0 -20 -48 18Q-90 46 -110 92Q-155 60 -150 -10z" fill="#52C46B"/>
    <path d="M40 -90Q110 -105 140 -30Q160 35 110 82Q60 95 45 45Q20 -10 40 -90z" fill="#46B862"/>
    <path d="M-50 110Q10 96 55 128Q25 162 -45 148z" fill="#63D17C"/>
    <ellipse cx="-80" cy="-115" rx="46" ry="16" fill="#fff" opacity=".82"/>
    <ellipse cx="95" cy="-42" rx="52" ry="17" fill="#fff" opacity=".8"/>
    <ellipse cx="-12" cy="58" rx="44" ry="15" fill="#fff" opacity=".76"/>
   </g>`;
  return tile(-350) + tile(0) + tile(350);
 }

 function renderCityLights(){
  const pts = [[-82, -46], [-64, -24], [-92, 18], [86, -28], [108, 12], [74, 34], [-10, 122], [18, 130]];
  const tile = (ox) => pts.map(([x, y]) =>
   `<circle cx="${x + ox}" cy="${y}" r="4.5" fill="#FFE66D"/>`
  ).join('');
  return tile(-350) + tile(0) + tile(350);
 }

 function draw(){
  const v = ctx.view;
  earthCY = (-v.cy + (v.H - v.cy)) / 2;
  ctx.setBackdrop((vw, l) => {
   const t = -vw.cy;
   l.wall.innerHTML = `<rect id="seEarthSky" x="${-vw.W / 2 - 4}" y="${t - 4}" width="${vw.W + 8}" height="${vw.H + 8}" fill="#4CA4F5"/>`;
   l.counter.innerHTML = '';
  });
  skyRect = document.getElementById('seEarthSky');

  ctx.layers.stage.innerHTML = '';
  starLayer = ctx.G(ctx.layers.stage, starsMarkup(stars, 0));
  auroraG = ctx.G(
   ctx.layers.stage,
   `<path d="M-210 -120Q-80 -195 60 -130T240 -140" fill="none" stroke="#57FFBA" stroke-width="26" stroke-linecap="round" opacity=".32"/>
    <path d="M-160 -100Q-20 -170 110 -110" fill="none" stroke="#9B7CFF" stroke-width="18" stroke-linecap="round" opacity=".28"/>`,
   0,
   earthCY
  );
  auroraG.setAttribute('pointer-events', 'none');

  const sideX = Math.min(v.W * .34, 290);
  sunG = ctx.G(
   ctx.layers.stage,
   `<g data-act="sun" style="cursor:pointer"><circle r="92" fill="url(#seSunGlow)"/><circle r="52" fill="#FFD93D"/><circle cx="-14" cy="-8" r="5" fill="#7A4918"/><circle cx="14" cy="-8" r="5" fill="#7A4918"/><path d="M-12 10Q0 22 12 10" stroke="#7A4918" stroke-width="4" fill="none" stroke-linecap="round"/></g>`,
   -sideX,
   earthCY - 95
  );
  moonG = ctx.G(
   ctx.layers.stage,
   `<g data-act="moon" style="cursor:pointer"><circle r="48" fill="#FFF3C0"/><circle cx="18" cy="-12" r="40" fill="#18224D"/><circle cx="-16" cy="-4" r="4" fill="#3B4D7A"/><path d="M-16 12Q-8 18 0 12" stroke="#3B4D7A" stroke-width="3.5" fill="none" stroke-linecap="round"/></g>`,
   sideX,
   earthCY - 95
  );

  const eG = ctx.G(ctx.layers.stage, `<circle r="196" fill="url(#seGlowWhite)" opacity=".35"/>`, 0, earthCY);
  const disc = ctx.G(eG, `<circle data-act="earth" r="175" fill="#2F8CE6" style="cursor:grab"/>`);
  const clipped = ctx.G(disc, '');
  clipped.setAttribute('clip-path', 'url(#seEarthClip)');
  clipped.setAttribute('pointer-events', 'none');
  earthScroll = ctx.G(clipped, renderContinents());
  lightsG = ctx.G(clipped, renderCityLights());
  ctx.G(clipped, `<circle r="175" fill="#0B1130" class="se-night-shade" opacity="0"/>`);
  ctx.G(eG, `<circle r="175" fill="none" stroke="#9AD6FF" stroke-width="6" opacity=".65"/>`);

  renderSceneBanner(ctx.layers.stage, 'earth');
  renderMissionMiniPill(ctx.layers.stage, v, 'earth', sawNight ? 1 : 0, 1);
  renderBackRocket(ctx.layers.stage, v);
  renderSceneStickerBadge(ctx.layers.stage, v, 'earth');
 }

 function lerpColor(a, b, u){
  const r = Math.round(a[0] + (b[0] - a[0]) * u);
  const g = Math.round(a[1] + (b[1] - a[1]) * u);
  const bl = Math.round(a[2] + (b[2] - a[2]) * u);
  return `rgb(${r},${g},${bl})`;
 }

 draw();
 startLoop((dt, t) => {
  if(!dragging){
   phase += vel * dt;
   vel *= Math.pow(.18, dt);
   if(Math.abs(vel) < .01) vel = 0;
  }
  const nightAmt = (1 - Math.cos(phase)) / 2;
  if(nightAmt < .25) sawDay = true;
  if(nightAmt > .75){
   sawNight = true;
   trackMission('earth', 1, true);
  }
  if(sawDay && sawNight) awardSticker('earth');

  const nowNight = nightAmt > .55;
  if(nowNight !== isNightNow){
   isNightNow = nowNight;
   if(nowNight) sound.chimeNight();
   else sound.chimeDay();
  }

  if(skyRect){
   const col = nightAmt < .5
    ? lerpColor([76, 164, 245], [229, 118, 92], nightAmt * 2)
    : lerpColor([229, 118, 92], [20, 28, 72], (nightAmt - .5) * 2);
   skyRect.setAttribute('fill', col);
  }
  const scrollX = ((phase / (Math.PI * 2)) * 350) % 350;
  const wrapped = scrollX > 175 ? scrollX - 350 : (scrollX < -175 ? scrollX + 350 : scrollX);
  ctx.put(earthScroll, wrapped, 0);
  ctx.put(lightsG, wrapped, 0);
  lightsG.setAttribute('opacity', Math.max(0, (nightAmt - .45) / .55).toFixed(2));
  const shade = ctx.layers.stage.querySelector('.se-night-shade');
  if(shade) shade.setAttribute('opacity', (nightAmt * .42).toFixed(2));
  starLayer.setAttribute('opacity', Math.max(.08, nightAmt).toFixed(2));
  if(Math.floor(t * 5) !== Math.floor((t - dt) * 5)){
   starLayer.innerHTML = starsMarkup(stars, t);
  }
  auroraG.setAttribute('opacity', Math.max(0, (nightAmt - .5) * 2).toFixed(2));
  ctx.put(sunG, sunG.p.x, earthCY - 95 + nightAmt * 210, 1 - nightAmt * .35);
  sunG.setAttribute('opacity', (1 - nightAmt * .85).toFixed(2));
  ctx.put(moonG, moonG.p.x, earthCY - 95 + (1 - nightAmt) * 210, .65 + nightAmt * .35);
  moonG.setAttribute('opacity', (.15 + nightAmt * .85).toFixed(2));
 });

 ctx.setScreen({
  say: 'earth',
  down(p, id, target){
   const actEl = getAct(target);
   const act = actEl && actEl.getAttribute('data-act');
   if(questTap(act)) return;
   if(act === 'blastoff'){ sound.whoosh(); goMap(); return; }
   if(act === 'stickerInfo'){ showPlanetFactBanner('earth'); return; }
   if(act === 'wordBanner'){ if(sceneBanner) sceneBanner.pop(); ctx.say('earth', true); return; }
   if(act === 'missionPill'){ speakLine(getCurrentMission().prompt); return; }
   if(act === 'sun'){ vel = 3.2; sound.chimeDay(); return; }
   if(act === 'moon'){ vel = 3.2; sound.chimeNight(); return; }
   dragging = true;
   lastX = p.x;
   vel = 0;
   sound.pop();
  },
  move(p){
   if(!dragging) return;
   const dx = p.x - lastX;
   lastX = p.x;
   phase += dx * .018;
   vel = dx * .9;
  },
  up(){
   if(!dragging) return;
   dragging = false;
   if(Math.abs(vel) < .4) vel = 2.6;
  },
  layout: draw,
  hint: () => [[-110, earthCY], [110, earthCY]]
 });
 ctx.say('earth');
 ctx.idle();
}

/* ===== SCENE 4: Moon (slow-mo bounce + footprints + counting) ===== */
function enterMoon(){
 sceneToken++;
 stopLoop();
 ctx.clearAll();
 ctx.layers.tray.innerHTML = '';
 ctx.layers.cust.innerHTML = '';
 mode = 'moon';
 missionDoneInScene = false;
 ctx.setNav('home', goMap);

 const stars = makeStars(101, 34, -660, 660, -450, 220);
 let groundY = 200;
 let charX = -40, charY = groundY, vy = 0, vx = 0, air = false, spin = 0;
 let jumps = 0;
 const footprints = [];
 let charNode, fpLayer, starLayer, earthNode;

 function draw(){
  const v = ctx.view;
  const top = -v.cy;
  const bottom = v.H - v.cy;
  groundY = bottom - 175;
  if(!air) charY = groundY;
  charX = ctx.clamp(charX, -v.W / 2 + 120, v.W / 2 - 120);

  ctx.setBackdrop((vw, l) => {
   const t = -vw.cy;
   const b = vw.H - vw.cy;
   const gy = b - 175;
   l.wall.innerHTML =
    `<rect x="${-vw.W / 2 - 4}" y="${t - 4}" width="${vw.W + 8}" height="${vw.H + 8}" fill="url(#seMoonSky)"/>` +
    `<ellipse cx="0" cy="${gy + 165}" rx="${vw.W * .82}" ry="210" fill="#BFC9DC"/>` +
    `<ellipse cx="0" cy="${gy + 182}" rx="${vw.W * .84}" ry="210" fill="#DCE2EE"/>` +
    `<ellipse cx="${-vw.W * .28}" cy="${gy + 55}" rx="56" ry="18" fill="#B5C0D4"/>` +
    `<ellipse cx="${vw.W * .24}" cy="${gy + 70}" rx="72" ry="22" fill="#B5C0D4"/>` +
    `<ellipse cx="${vw.W * .04}" cy="${gy + 110}" rx="34" ry="11" fill="#B5C0D4"/>`;
   l.counter.innerHTML = '';
  });

  ctx.layers.stage.innerHTML = '';
  starLayer = ctx.G(ctx.layers.stage, starsMarkup(stars, 0));

  earthNode = ctx.G(
   ctx.layers.stage,
   `<g data-act="skyEarth" style="cursor:pointer"><circle r="66" fill="url(#seGlowWhite)" opacity=".35"/>${planetMiniSvg('earth', 46)}</g>`,
   Math.min(v.W / 2 - 140, 260),
   top + 145
  );

  ctx.G(ctx.layers.stage, `<g transform="scale(.78)">${rocketSvg(state.pilot, 1, false)}</g>`, -v.W / 2 + 170, groundY - 40);

  fpLayer = ctx.G(ctx.layers.stage, footprints.map(f =>
   `<ellipse cx="${f.x.toFixed(1)}" cy="${f.y.toFixed(1)}" rx="18" ry="6" fill="#9AA7BF" opacity=".82"/>`
  ).join(''));

  charNode = ctx.G(ctx.layers.stage, pilotSpaceSvg(state.pilot, 1), charX, charY - 68, 1, spin);

  /* Daily Surprise: Meteor Sparkle Shower on the Moon! */
  const moonDaily = activeDailyFor('moon');
  moonMeteors = [];
  if(moonDaily){
   for(let i = 0; i < 3; i++){
    const mx = -v.W * .3 + i * (v.W * .26);
    const my = top + 165 + (i % 2) * 58;
    const mg = ctx.G(ctx.layers.stage, `<g data-act="dailySurprise" style="cursor:pointer">${sparkleMeteorSvg()}</g>`, mx, my, 0.92);
    moonMeteors.push({ g: mg, x: mx, y: my, sp: 62 + i * 16, caught: false });
   }
  }

  renderSceneBanner(ctx.layers.stage, 'moon');
  renderMissionMiniPill(ctx.layers.stage, v, 'moon', missionProgress.moon_jumps || 0, 3);
  renderBackRocket(ctx.layers.stage, v);
  renderSceneStickerBadge(ctx.layers.stage, v, 'moon');
 }

 let moonMeteors = [];
 let moonDailyDone = false;

 function jumpTo(tx){
  const v = ctx.view;
  const clamped = ctx.clamp(tx, -v.W / 2 + 120, v.W / 2 - 120);
  const dx = clamped - charX;
  vx = ctx.clamp(dx * 1.15, -340, 340);
  vy = -510;
  air = true;
  sound.boingSlow();
  ctx.burst(charX, groundY, ['#DCE2EE', '#fff', '#FFE680'], 8);
 }

 draw();
 startLoop((dt, t) => {
  if(starLayer && Math.floor(t * 5) !== Math.floor((t - dt) * 5)){
   starLayer.innerHTML = starsMarkup(stars, t);
  }
  if(air){
   vy += 420 * dt;
   charX += vx * dt;
   charY += vy * dt;
   spin += (vx >= 0 ? 1 : -1) * 32 * dt;
   const lim = ctx.view.W / 2 - 110;
   if(charX < -lim || charX > lim){ charX = ctx.clamp(charX, -lim, lim); vx *= -.5; }
   if(charY >= groundY){
    charY = groundY;
    vy = 0;
    vx = 0;
    air = false;
    spin = 0;
    jumps++;
    sound.plop();
    if(jumps <= 3) speakLine(countWord(jumps));
    footprints.push({ x: charX - 10, y: groundY + 4 });
    footprints.push({ x: charX + 12, y: groundY + 8 });
    if(footprints.length > 26) footprints.splice(0, 2);
    fpLayer.innerHTML = footprints.map(f =>
     `<ellipse cx="${f.x.toFixed(1)}" cy="${f.y.toFixed(1)}" rx="18" ry="6" fill="#9AA7BF" opacity=".82"/>`
    ).join('');
    ctx.burst(charX, groundY + 4, ['#E8EDF7', '#BFC9DC'], 10);
    trackMission('moon', 1);
    if(jumps >= 2) awardSticker('moon');
   }
  }
  const idleBob = air ? 0 : Math.sin(t * 2.2) * 3;
  ctx.put(charNode, charX, charY - 68 + idleBob, 1, air ? Math.sin(t * 5) * 14 : 0);
  if(moonMeteors.length){
   const vw = ctx.view.W;
   const top = -ctx.view.cy;
   moonMeteors.forEach((m, i) => {
    if(m.caught) return;
    m.x += m.sp * dt;
    m.y += m.sp * .26 * dt;
    if(m.x > vw / 2 + 120){
     m.x = -vw / 2 - 120;
     m.y = top + 140 + (i % 3) * 52;
    }
    ctx.put(m.g, m.x, m.y, 0.92);
   });
  }
 });

 ctx.setScreen({
  say: 'moon',
  down(p, id, target){
   const actEl = getAct(target);
   const act = actEl && actEl.getAttribute('data-act');
   if(questTap(act)) return;
   if(act === 'blastoff'){ sound.whoosh(); goMap(); return; }
   if(act === 'stickerInfo'){ showPlanetFactBanner('moon'); return; }
   if(act === 'wordBanner'){ if(sceneBanner) sceneBanner.pop(); ctx.say('moon', true); return; }
   if(act === 'missionPill'){ speakLine(getCurrentMission().prompt); return; }
   if(act === 'dailySurprise'){
    const md = activeDailyFor('moon');
    if(md && !moonDailyDone){
     moonDailyDone = true;
     catchSpaceDaily(md, p.x, p.y);
     moonMeteors.forEach(m => {
      m.caught = true;
      ctx.fly(m.g, m.x + 260, m.y - 120, 0.1, 480, () => m.g.remove());
     });
    }
    return;
   }
   if(act === 'skyEarth'){
    sound.chimeDay();
    ctx.burst(earthNode.p.x, earthNode.p.y, ['#6EC4FF', '#6BE675', '#fff'], 10);
    return;
   }
   jumpTo(p.x);
  },
  layout: draw,
  hint: () => [[charX + 130, groundY - 120]]
 });
 ctx.say('moon');
 ctx.idle();
}

/* ===== SCENE 5: Mars (drive rover + dig up treasures with counting!) ===== */
function enterMars(){
 sceneToken++;
 stopLoop();
 ctx.clearAll();
 ctx.layers.tray.innerHTML = '';
 ctx.layers.cust.innerHTML = '';
 mode = 'mars';
 missionDoneInScene = false;
 ctx.setNav('home', goMap);

 let groundY = 200;
 let roverX = -150, targetX = -150, facing = 1, wheelRot = 0, scooping = 0;
 let dugCount = 0;
 let mounds = [];
 let surprises = [];
 let roverNode, moundsLayer, surprisesLayer, countPill;

 function resetMounds(v){
  mounds = [];
  const span = Math.min(v.W - 260, 760);
  for(let i = 0; i < 4; i++){
   const mx = -span / 2 + (i + .5) * (span / 4) + ctx.rnd(-28, 28);
   mounds.push({ x: mx, dug: false, id: i });
  }
 }

 function drawRoverSvg(){
  const head = `<g transform="translate(8 -52) scale(.3)">${Playroom.characters && Playroom.characters[state.pilot] ? Playroom.characters[state.pilot].render(false) : ''}</g>`;
  const scoopAngle = scooping > 0 ? Math.sin(scooping * Math.PI) * 32 : 0;
  return `<g transform="scale(${facing} 1)">
   <g transform="translate(66 -12) rotate(${scoopAngle.toFixed(1)})">
    <path d="M0 0L42 -12" stroke="#D9E2EC" stroke-width="10" stroke-linecap="round"/>
    <path d="M36 -26L68 -16L58 14L30 2z" fill="#FFCF33" stroke="#C99616" stroke-width="4" stroke-linejoin="round"/>
   </g>
   <circle cx="4" cy="-54" r="36" fill="#C9EEFF" fill-opacity=".45" stroke="#fff" stroke-width="4"/>
   ${head}
   <rect x="-66" y="-44" width="132" height="44" rx="18" fill="#F0F5FA" stroke="#8FA5C4" stroke-width="4"/>
   <rect x="-48" y="-32" width="38" height="16" rx="6" fill="#E5533D"/>
   <circle cx="42" cy="-24" r="9" fill="#FFCF33"/>
   <rect x="-78" y="-82" width="8" height="42" fill="#8FA5C4"/>
   <circle cx="-74" cy="-86" r="8" fill="#E5533D"/>
   ${[-46, 0, 46].map(wx => `<g transform="translate(${wx} 8) rotate(${wheelRot.toFixed(0)})"><circle r="22" fill="#2A344D" stroke="#5A698A" stroke-width="4"/><circle r="8" fill="#D9E2EC"/><line x1="-14" y1="0" x2="14" y2="0" stroke="#8FA5C4" stroke-width="3"/></g>`).join('')}
  </g>`;
 }

 function updateCountPill(){
  if(!countPill) return;
  countPill.innerHTML =
   `<rect x="-64" y="-20" width="128" height="40" rx="20" fill="#5C2820" fill-opacity=".86" stroke="#FFCF33" stroke-width="3"/>
    <g transform="translate(-34 0)">${STAR_SHAPE(12, '#FFE680')}</g>
    <text x="14" y="7" text-anchor="middle" font-size="21" font-weight="900" fill="#FFF8DC" style="font-family:inherit">${dugCount}</text>`;
 }

 function renderMounds(){
  moundsLayer.innerHTML = mounds.filter(m => !m.dug).map(m =>
   `<g data-act="mound" data-idx="${m.id}" transform="translate(${m.x.toFixed(1)} ${groundY + 12})" style="cursor:pointer">
    <path d="M-54 14Q-32 -32 0 -28T54 14z" fill="#A63F26"/>
    <path d="M-40 12Q-20 -18 0 -16T40 12z" fill="#C95234"/>
    <g transform="translate(0 -34)">${STAR_SHAPE(12, '#FFE680')}</g>
   </g>`
  ).join('');
 }

 function renderSurprises(){
  surprisesLayer.innerHTML = surprises.map((s, i) =>
   `<g data-act="surprise" data-idx="${i}" transform="translate(${s.x.toFixed(1)} ${(groundY + 2 - s.bounce).toFixed(1)}) scale(${s.scale.toFixed(2)})" style="cursor:pointer">${s.svg}</g>`
  ).join('');
 }

 function digMound(m){
  if(m.dug) return;
  m.dug = true;
  scooping = 1;
  dugCount++;
  sound.dig();
  const item = ctx.pick(MARS_SURPRISES);
  surprises.push({ x: m.x, svg: item.svg, scale: .2, bounce: 36, t: 0 });
  if(surprises.length > 7) surprises.shift();
  ctx.burst(m.x, groundY - 8, ['#FF9A66', '#FFE680', '#fff'], 12);
  if(dugCount === 3) speakLine('Three treasures!');
  else if(dugCount <= 6) speakLine(countWord(dugCount));
  updateCountPill();
  renderMounds();
  renderSurprises();
  trackMission('mars', 1);
  if(dugCount >= 3) awardSticker('mars');
  if(mounds.every(x => x.dug)){
   ctx.later(() => {
    resetMounds(ctx.view);
    renderMounds();
   }, 1600);
  }
 }

 function draw(){
  const v = ctx.view;
  const bottom = v.H - v.cy;
  groundY = bottom - 180;
  if(!mounds.length) resetMounds(v);

  ctx.setBackdrop((vw, l) => {
   const t = -vw.cy;
   const b = vw.H - vw.cy;
   const gy = b - 180;
   l.wall.innerHTML =
    `<rect x="${-vw.W / 2 - 4}" y="${t - 4}" width="${vw.W + 8}" height="${vw.H + 8}" fill="url(#seMarsSky)"/>` +
    `<circle cx="${vw.W * .25}" cy="${t + 120}" r="22" fill="#E8D8C8" opacity=".8"/>` +
    `<circle cx="${vw.W * .34}" cy="${t + 150}" r="11" fill="#F4C7B0" opacity=".7"/>` +
    `<path d="M${-vw.W / 2} ${gy + 30}Q${-vw.W * .2} ${gy - 110} ${vw.W * .12} ${gy - 10}T${vw.W / 2 + 10} ${gy - 60}V${b + 10}H${-vw.W / 2}z" fill="#B54930"/>` +
    `<rect x="${-vw.W / 2 - 4}" y="${gy}" width="${vw.W + 8}" height="220" fill="#DE6845"/>` +
    `<ellipse cx="${-vw.W * .26}" cy="${gy + 58}" rx="48" ry="12" fill="#BE4C31"/>` +
    `<ellipse cx="${vw.W * .32}" cy="${gy + 84}" rx="64" ry="14" fill="#BE4C31"/>`;
   l.counter.innerHTML = '';
  });

  ctx.layers.stage.innerHTML = '';
  ctx.G(ctx.layers.stage, `<g transform="scale(.68)">${rocketSvg(state.pilot, 1, false)}</g>`, v.W / 2 - 140, groundY - 36);
  moundsLayer = ctx.G(ctx.layers.stage, '');
  surprisesLayer = ctx.G(ctx.layers.stage, '');
  roverNode = ctx.G(ctx.layers.stage, drawRoverSvg(), roverX, groundY - 10);
  /* Daily Surprise: Friendly UFO visiting Mars! */
  marsUfoNode = null;
  const marsDaily = activeDailyFor('mars');
  if(marsDaily && !marsDailyDone){
   marsUfoNode = ctx.G(ctx.layers.stage, `<g data-act="dailySurprise" style="cursor:pointer">${friendlyUfoSvg()}</g>`, 0, -v.cy + 195, 1.05);
  }
  countPill = ctx.G(ctx.layers.stage, '', 0, -v.cy + (v.W >= 860 ? 104 : 116));
  updateCountPill();
  if(quest.active()) renderMissionMiniPill(ctx.layers.stage, v, 'mars', 0, 2);
  renderMounds();
  renderSurprises();
  renderSceneBanner(ctx.layers.stage, 'mars');
  renderBackRocket(ctx.layers.stage, v);
  renderSceneStickerBadge(ctx.layers.stage, v, 'mars');
 }

 let dragging = false;
 let marsUfoNode = null;
 let marsDailyDone = false;
 draw();
 startLoop((dt, t) => {
  if(marsUfoNode && !marsDailyDone){
   const ux = Math.sin(t * 0.9) * Math.min(ctx.view.W * 0.3, 240);
   const uy = -ctx.view.cy + 195 + Math.sin(t * 2.6) * 14;
   ctx.put(marsUfoNode, ux, uy, 1.05, Math.sin(t * 1.8) * 6);
  }
  const dx = targetX - roverX;
  if(Math.abs(dx) > 4){
   const step = Math.sign(dx) * Math.min(Math.abs(dx), 360 * dt);
   roverX += step;
   facing = step >= 0 ? 1 : -1;
   wheelRot += step * 2.4;
   if(Math.random() < .25 && !ctx.calm){
    ctx.burst(roverX - facing * 48, groundY + 18, ['#F4A582', '#C95234'], 1);
   }
  }
  if(scooping > 0) scooping = Math.max(0, scooping - dt * 2.6);
  for(const m of mounds){
   if(!m.dug && Math.abs(roverX + facing * 66 - m.x) < 58){
    digMound(m);
   }
  }
  let dirty = false;
  for(const s of surprises){
   if(s.scale < 1 || s.bounce > 0){
    s.scale = Math.min(1, s.scale + dt * 3.5);
    s.bounce = Math.max(0, s.bounce - dt * 95);
    dirty = true;
   }
  }
  if(dirty) renderSurprises();
  roverNode.innerHTML = drawRoverSvg();
  ctx.put(roverNode, roverX, groundY - 10);
 });

 ctx.setScreen({
  say: 'mars',
  down(p, id, target){
   const actEl = getAct(target);
   const act = actEl && actEl.getAttribute('data-act');
   if(questTap(act)) return;
   if(act === 'blastoff'){ sound.whoosh(); goMap(); return; }
   if(act === 'stickerInfo'){ showPlanetFactBanner('mars'); return; }
   if(act === 'wordBanner'){ if(sceneBanner) sceneBanner.pop(); ctx.say('mars', true); return; }
   if(act === 'dailySurprise'){
    const md = activeDailyFor('mars');
    if(md && !marsDailyDone){
     marsDailyDone = true;
     sound.alien();
     catchSpaceDaily(md, p.x, p.y);
     if(marsUfoNode){
      const ux = marsUfoNode.p.x, uy = marsUfoNode.p.y;
      ctx.fly(marsUfoNode, ux, -ctx.view.cy - 120, 0.25, 520, () => { marsUfoNode && marsUfoNode.remove(); marsUfoNode = null; });
     }
    }
    return;
   }
   if(act === 'surprise'){
    const idx = +actEl.getAttribute('data-idx');
    const s = surprises[idx];
    if(s){
     s.bounce = 34;
     sound.alien();
     ctx.burst(s.x, groundY - 14, ['#FFE680', '#fff'], 6);
    }
    return;
   }
   dragging = true;
   const lim = ctx.view.W / 2 - 110;
   targetX = ctx.clamp(p.x, -lim, lim);
   sound.pop();
  },
  move(p){
   if(!dragging) return;
   const lim = ctx.view.W / 2 - 110;
   targetX = ctx.clamp(p.x, -lim, lim);
  },
  up(){ dragging = false; },
  layout: draw,
  hint: () => {
   const m = mounds.find(x => !x.dug);
   return m ? [[roverX, groundY - 24], [m.x, groundY]] : null;
  }
 });
 ctx.say('mars');
 ctx.idle();
}

/* ===== SCENE 6: Jupiter (swirl giant storm + scale comparison!) ===== */
function enterJupiter(){
 sceneToken++;
 stopLoop();
 ctx.clearAll();
 ctx.layers.tray.innerHTML = '';
 ctx.layers.cust.innerHTML = '';
 mode = 'jupiter';
 missionDoneInScene = false;
 ctx.setNav('home', goMap);

 const stars = makeStars(303, 30, -680, 680, -480, 480);
 let swirlAngle = 0, swirlSpeed = 28;
 let totalSwirl = 0, taps = 0;
 let spotX = 52, spotY = 58;
 let stormNode, ribbonsLayer, swirlFX = [], starLayer, jupCenterY = 0;
 let lastP = null, toneCd = 0;

 function draw(){
  const v = ctx.view;
  jupCenterY = (-v.cy + (v.H - v.cy)) / 2;
  setSpaceBackdrop();
  ctx.layers.stage.innerHTML = '';
  starLayer = ctx.G(ctx.layers.stage, starsMarkup(stars, 0));

  const jG = ctx.G(ctx.layers.stage, '', 0, jupCenterY);
  ctx.G(jG, `<circle r="275" fill="url(#seSunGlow)" opacity=".28"/>`);
  ctx.G(jG, `<circle r="245" fill="url(#seJupiterGrad)"/>`);

  const clipped = ctx.G(jG, '');
  clipped.setAttribute('clip-path', 'url(#seJupiterClip)');
  clipped.innerHTML =
   `<g opacity=".65">
    <path d="M-260 -150Q-80 -175 80 -138T260 -155" fill="none" stroke="#B85C3A" stroke-width="26"/>
    <path d="M-260 -86Q-60 -62 90 -96T260 -78" fill="none" stroke="#FFF2D6" stroke-width="20"/>
    <path d="M-260 -16Q-90 -46 70 -10T260 -28" fill="none" stroke="#D16F45" stroke-width="32"/>
    <path d="M-260 66Q-70 96 90 54T260 72" fill="none" stroke="#FAE0B4" stroke-width="24"/>
    <path d="M-260 146Q-50 120 110 156T260 136" fill="none" stroke="#B85C3A" stroke-width="28"/>
   </g>`;

  stormNode = ctx.G(
   clipped,
   `<g data-act="storm" style="cursor:grab">
    <ellipse rx="78" ry="52" fill="#E6694E" stroke="#FFD6BA" stroke-width="6"/>
    <ellipse rx="56" ry="36" fill="#C93E2F"/>
    <path d="M-38 0A38 22 0 1 1 30 14M22 -10A22 12 0 1 0 -18 8" fill="none" stroke="#FFCC99" stroke-width="8" stroke-linecap="round"/>
    <circle r="12" fill="#FFF2D6"/>
   </g>`,
   spotX,
   spotY
  );
  ribbonsLayer = ctx.G(clipped, '');
  ctx.G(jG, `<circle cx="96" cy="96" r="245" fill="#1F122E" opacity=".2"/>`);

  // Interactive scale comparison pill: tiny Earth next to BIGGEST PLANET!
  const compX = v.W >= 860 ? Math.min(v.W * .36, 330) : 0;
  const compY = v.W >= 860 ? jupCenterY - 170 : (-v.cy + 132);
  ctx.G(
   ctx.layers.stage,
   `<g data-act="scaleCompare" style="cursor:pointer">
    <rect x="-112" y="-34" width="224" height="68" rx="34" fill="#18224D" fill-opacity=".9" stroke="#FFCF33" stroke-width="3.5"/>
    <g transform="translate(-74 0)">${planetMiniSvg('earth', 20)}</g>
    ${showWordLabels()
     ? `<text x="20" y="-4" text-anchor="middle" font-size="14" font-weight="900" fill="#FFE680" style="font-family:inherit">BIGGEST PLANET!</text>
        <text x="20" y="16" text-anchor="middle" font-size="15" font-weight="800" fill="#FFF8DC" style="font-family:inherit">11× EARTH</text>`
     : `<text x="18" y="8" text-anchor="middle" font-size="22" font-weight="900" fill="#FFE680" style="font-family:inherit">11× 🌍</text>`}
   </g>`,
   compX,
   compY
  );

  ctx.G(ctx.layers.stage, `<g transform="rotate(24) scale(.62)">${rocketSvg(state.pilot, 1, true)}</g>`, -Math.min(v.W * .36, 290), jupCenterY - 120);

  renderSceneBanner(ctx.layers.stage, 'jupiter');
  renderBackRocket(ctx.layers.stage, v);
  renderSceneStickerBadge(ctx.layers.stage, v, 'jupiter');
 }

 function spawnRibbon(x, y){
  const cols = ['#FFCF33', '#FF7B54', '#FFEED6', '#F0507E', '#FFB870'];
  swirlFX.push({ x, y: y - jupCenterY, ang: ctx.rnd(0, 360), r: ctx.rnd(18, 42), life: 1, col: ctx.pick(cols) });
  if(swirlFX.length > 22) swirlFX.shift();
 }

 draw();
 startLoop((dt, t) => {
  if(starLayer && Math.floor(t * 5) !== Math.floor((t - dt) * 5)){
   starLayer.innerHTML = starsMarkup(stars, t);
  }
  swirlSpeed = 28 + (swirlSpeed - 28) * Math.pow(.18, dt);
  swirlAngle += swirlSpeed * dt;
  const sc = 1 + Math.min(.22, (swirlSpeed - 28) / 900);
  ctx.put(stormNode, spotX, spotY, sc, swirlAngle);
  if(toneCd > 0) toneCd -= dt;

  swirlFX = swirlFX.filter(s => {
   s.life -= dt * .9;
   s.ang += (180 + swirlSpeed * .8) * dt;
   s.r += 28 * dt;
   return s.life > 0;
  });
  ribbonsLayer.innerHTML = swirlFX.map(s =>
   `<g transform="translate(${s.x.toFixed(1)} ${s.y.toFixed(1)}) rotate(${s.ang.toFixed(0)})" opacity="${s.life.toFixed(2)}">
    <path d="M ${-s.r.toFixed(1)} 0 A ${s.r.toFixed(1)} ${(s.r * .6).toFixed(1)} 0 0 1 ${s.r.toFixed(1)} 0" fill="none" stroke="${s.col}" stroke-width="7" stroke-linecap="round"/>
   </g>`
  ).join('');
 });

 ctx.setScreen({
  say: 'jupiter',
  down(p, id, target){
   const actEl = getAct(target);
   const act = actEl && actEl.getAttribute('data-act');
   if(questTap(act)) return;
   if(act === 'blastoff'){ sound.whoosh(); goMap(); return; }
   if(act === 'stickerInfo'){ showPlanetFactBanner('jupiter'); return; }
   if(act === 'wordBanner'){ if(sceneBanner) sceneBanner.pop(); ctx.say('jupiter', true); return; }
   if(act === 'scaleCompare'){
    sound.chimeDay();
    ctx.burst(p.x, p.y, ['#6EC4FF', '#6BE675', '#FFE680', '#fff'], 12);
    speakLine('Jupiter is the biggest planet! Eleven Earths fit right across!');
    return;
   }
   lastP = p;
   taps++;
   swirlSpeed = Math.min(480, swirlSpeed + 180);
   spawnRibbon(p.x, p.y);
   sound.swirl(1 + swirlSpeed / 400);
   ctx.burst(p.x, p.y, ['#FFE680', '#FF8A5B', '#fff'], 6);
   if(taps >= 3){
    trackMission('jupiter', 1, true);
    awardSticker('jupiter');
   }
  },
  move(p){
   if(!lastP) return;
   const d = Math.hypot(p.x - lastP.x, p.y - lastP.y);
   lastP = p;
   if(d > 4){
    swirlSpeed = Math.min(540, swirlSpeed + d * 8);
    totalSwirl += d;
    if(Math.random() < .6) spawnRibbon(p.x, p.y);
    if(toneCd <= 0){
     sound.swirl(.9 + Math.min(1.2, d / 35));
     toneCd = .12;
    }
    if(totalSwirl >= 480){
     trackMission('jupiter', 1, true);
     awardSticker('jupiter');
    }
   }
  },
  up(){ lastP = null; },
  layout: draw,
  hint: () => [[spotX - 40, jupCenterY + spotY], [spotX, jupCenterY + spotY - 40], [spotX + 40, jupCenterY + spotY], [spotX, jupCenterY + spotY + 40]]
 });
 ctx.say('jupiter');
 ctx.idle();
}

/* ===== SCENE 7: Saturn (slide around rings + musical crystal counting 1..6) ===== */
function enterSaturn(){
 sceneToken++;
 stopLoop();
 ctx.clearAll();
 ctx.layers.tray.innerHTML = '';
 ctx.layers.cust.innerHTML = '';
 mode = 'saturn';
 missionDoneInScene = false;
 ctx.setNav('home', goMap);

 const stars = makeStars(404, 34, -680, 680, -480, 480);
 const RX = 305, RY = 86;
 let satY = 0;
 let angle = .75;
 let angVel = .55;
 let targetAngle = null;
 let crystals = [0, 1.05, 2.1, 3.15, 4.2, 5.25].map(a => ({ a, got: false }));
 let gotCount = 0;
 let ringLayerBack, ringLayerFront, sledBack, sledFront, starLayer, satTiltG, crystalPill;

 function sledSvg(){
  const head = `<g transform="translate(0 -12) scale(.34)">${Playroom.characters && Playroom.characters[state.pilot] ? Playroom.characters[state.pilot].render(false) : ''}</g>`;
  return `<g>
   <path d="M-38 14Q0 32 38 14L30 2H-30z" fill="#FF79B0" stroke="#fff" stroke-width="3.5"/>
   ${head}
   <path d="M-46 12L-68 6M-44 20L-64 20" stroke="#FFE680" stroke-width="4" stroke-linecap="round" opacity=".85"/>
  </g>`;
 }

 function crystalSvg(){
  return `<g><path d="M0 -18L13 0L0 18L-13 0z" fill="#8EF7FF" stroke="#fff" stroke-width="3"/><circle r="5" fill="#fff"/></g>`;
 }

 function updateCrystalPill(){
  if(!crystalPill) return;
  const wave = crystals.filter(c => c.got).length;
  crystalPill.innerHTML =
   `<rect x="-66" y="-19" width="132" height="38" rx="19" fill="#18224D" fill-opacity=".86" stroke="#8EF7FF" stroke-width="3"/>
    <g transform="translate(-38 0) scale(.62)">${crystalSvg()}</g>
    <text x="14" y="7" text-anchor="middle" font-size="20" font-weight="900" fill="#FFF8DC" style="font-family:inherit">${wave} / 6</text>`;
 }

 function renderCrystals(){
  const drawHalf = (front) => crystals.filter(c => !c.got && (Math.sin(c.a) >= 0) === front).map(c =>
   `<g transform="translate(${(Math.cos(c.a) * RX).toFixed(1)} ${(Math.sin(c.a) * RY).toFixed(1)})">${crystalSvg()}</g>`
  ).join('');
  ringLayerBack.innerHTML =
   `<ellipse rx="${RX}" ry="${RY}" fill="none" stroke="#E5B75C" stroke-width="36" opacity=".82"/>` +
   `<ellipse rx="${RX - 24}" ry="${RY - 8}" fill="none" stroke="#F7DDA0" stroke-width="14" opacity=".75"/>` +
   drawHalf(false);
  ringLayerFront.innerHTML =
   `<path d="M ${-RX} 0 A ${RX} ${RY} 0 0 0 ${RX} 0" fill="none" stroke="#F5D993" stroke-width="36" stroke-linecap="round"/>` +
   `<path d="M ${-(RX - 24)} 0 A ${RX - 24} ${RY - 8} 0 0 0 ${RX - 24} 0" fill="none" stroke="#FFF2CC" stroke-width="12" opacity=".8"/>` +
   `<path d="M ${-(RX + 16)} 0 A ${RX + 16} ${RY + 6} 0 0 0 ${RX + 16} 0" fill="none" stroke="#C9963D" stroke-width="7" opacity=".7"/>` +
   drawHalf(true);
 }

 function draw(){
  const v = ctx.view;
  satY = (-v.cy + (v.H - v.cy)) / 2;
  setSpaceBackdrop();
  ctx.layers.stage.innerHTML = '';
  starLayer = ctx.G(ctx.layers.stage, starsMarkup(stars, 0));

  satTiltG = ctx.G(ctx.layers.stage, '', 0, satY, Math.min(1, v.W / 760), -14);
  ringLayerBack = ctx.G(satTiltG, '');
  sledBack = ctx.G(satTiltG, sledSvg());
  ctx.G(satTiltG, `<circle r="138" fill="url(#seSaturnGrad)"/><path d="M-134 -26H134M-137 10H137M-126 48H126" stroke="#C9963D" stroke-width="14" opacity=".42"/><circle cx="52" cy="52" r="138" fill="#3B2B14" opacity=".16"/>`);
  ringLayerFront = ctx.G(satTiltG, '');
  sledFront = ctx.G(satTiltG, sledSvg());
  renderCrystals();

  crystalPill = ctx.G(ctx.layers.stage, '', 0, -v.cy + (v.W >= 860 ? 104 : 116));
  updateCrystalPill();
  /* Daily Surprise: Purple Comet near Saturn! */
  satCometNode = null;
  const satDaily = activeDailyFor('saturn');
  if(satDaily && !satDailyDone){
   satCometNode = ctx.G(ctx.layers.stage, `<g data-act="dailySurprise" style="cursor:pointer">${purpleCometSvg()}</g>`, -v.W * .35, -v.cy + 165, 1.05, -10);
  }
  renderSceneBanner(ctx.layers.stage, 'saturn');
  renderBackRocket(ctx.layers.stage, v);
  renderSceneStickerBadge(ctx.layers.stage, v, 'saturn');
 }

 let satCometNode = null;
 let satDailyDone = false;
 let satCometX = -320;

 function toRingAngle(p){
  const rad = 14 * Math.PI / 180;
  const sc = satTiltG.p.s || 1;
  const dx = p.x / sc;
  const dy = (p.y - satY) / sc;
  const lx = dx * Math.cos(rad) - dy * Math.sin(rad);
  const ly = dx * Math.sin(rad) + dy * Math.cos(rad);
  return Math.atan2(ly / RY, lx / RX);
 }

 let dragging = false;
 draw();
 startLoop((dt, t) => {
  if(starLayer && Math.floor(t * 5) !== Math.floor((t - dt) * 5)){
   starLayer.innerHTML = starsMarkup(stars, t);
  }
  if(satCometNode && !satDailyDone){
   satCometX += 86 * dt;
   if(satCometX > ctx.view.W / 2 + 120) satCometX = -ctx.view.W / 2 - 120;
   const cy = -ctx.view.cy + 168 + Math.sin(satCometX * 0.006) * 28;
   ctx.put(satCometNode, satCometX, cy, 1.05, -10);
  }
  if(targetAngle !== null){
   let diff = targetAngle - angle;
   while(diff > Math.PI) diff -= Math.PI * 2;
   while(diff < -Math.PI) diff += Math.PI * 2;
   angle += diff * Math.min(1, dt * 10);
   if(!dragging && Math.abs(diff) < .05) targetAngle = null;
  }else{
   angle += angVel * dt;
   angVel = .55 + (angVel - .55) * Math.pow(.35, dt);
  }

  const sx = Math.cos(angle) * RX;
  const sy = Math.sin(angle) * RY;
  const front = Math.sin(angle) >= 0;
  const depScale = .8 + .25 * ((Math.sin(angle) + 1) / 2);
  ctx.put(sledBack, sx, sy, front ? 0 : depScale, 0);
  ctx.put(sledFront, sx, sy, front ? depScale : 0, 0);

  for(const c of crystals){
   if(c.got) continue;
   const d = Math.abs(Math.atan2(Math.sin(angle - c.a), Math.cos(angle - c.a)));
   if(d < .24){
    c.got = true;
    gotCount++;
    const waveN = crystals.filter(x => x.got).length;
    sound.slide(waveN - 1);
    speakLine(countWord(waveN));
    const rad = -14 * Math.PI / 180;
    const sc = satTiltG.p.s || 1;
    const lx = Math.cos(c.a) * RX * sc;
    const ly = Math.sin(c.a) * RY * sc;
    const wx = lx * Math.cos(rad) - ly * Math.sin(rad);
    const wy = satY + lx * Math.sin(rad) + ly * Math.cos(rad);
    ctx.burst(wx, wy, ['#8EF7FF', '#FFE680', '#fff'], 10);
    renderCrystals();
    updateCrystalPill();
    trackMission('saturn', 1);
    if(gotCount >= 3) awardSticker('saturn');
    if(crystals.every(x => x.got)){
     ctx.later(() => {
      crystals.forEach(x => { x.got = false; });
      renderCrystals();
      updateCrystalPill();
     }, 1600);
    }
   }
  }
 });

 ctx.setScreen({
  say: 'saturn',
  down(p, id, target){
   const actEl = getAct(target);
   const act = actEl && actEl.getAttribute('data-act');
   if(questTap(act)) return;
   if(act === 'blastoff'){ sound.whoosh(); goMap(); return; }
   if(act === 'stickerInfo'){ showPlanetFactBanner('saturn'); return; }
   if(act === 'wordBanner'){ if(sceneBanner) sceneBanner.pop(); ctx.say('saturn', true); return; }
   if(act === 'dailySurprise'){
    const sd = activeDailyFor('saturn');
    if(sd && !satDailyDone){
     satDailyDone = true;
     catchSpaceDaily(sd, p.x, p.y);
     if(satCometNode){
      ctx.fly(satCometNode, ctx.view.W / 2 + 200, -ctx.view.cy - 80, 0.3, 460, () => { satCometNode && satCometNode.remove(); satCometNode = null; });
     }
    }
    return;
   }
   dragging = true;
   targetAngle = toRingAngle(p);
   angVel = 2.6;
   sound.slide(gotCount + 1);
  },
  move(p){
   if(!dragging) return;
   targetAngle = toRingAngle(p);
  },
  up(){
   dragging = false;
   angVel = 2.1;
  },
  layout: draw,
  hint: () => [[-180, satY + 60], [0, satY + 86], [180, satY + 30]]
 });
 ctx.say('saturn');
 ctx.idle();
}

/* ===== SCENE 8: Uranus (NEW — sideways-rolling ice giant with vertical rings!) ===== */
function enterUranus(){
 sceneToken++;
 stopLoop();
 ctx.clearAll();
 ctx.layers.tray.innerHTML = '';
 ctx.layers.cust.innerHTML = '';
 mode = 'uranus';
 missionDoneInScene = false;
 ctx.setNav('home', goMap);

 const stars = makeStars(7077, 36, -680, 680, -480, 480);
 let uranusY = 0;
 let rollPhase = 0;
 let rollVel = .45;
 let totalRoll = 0;
 let taps = 0;
 let dragging = false, lastY = 0, toneCd = 0;
 let starLayer, scrollBands, moonsLayer;

 function renderBands(){
  const tile = (oy) =>
   `<g transform="translate(0 ${oy})">
    <rect x="-185" y="-120" width="370" height="36" fill="#C4FBFF" opacity=".42"/>
    <rect x="-185" y="-42" width="370" height="42" fill="#46B6C9" opacity=".45"/>
    <rect x="-185" y="40" width="370" height="34" fill="#D4FDFF" opacity=".46"/>
    <rect x="-185" y="114" width="370" height="36" fill="#3B9EB3" opacity=".4"/>
   </g>`;
  return tile(-350) + tile(0) + tile(350);
 }

 function draw(){
  const v = ctx.view;
  uranusY = (-v.cy + (v.H - v.cy)) / 2;
  ctx.setBackdrop((vw, l) => {
   const t = -vw.cy;
   l.wall.innerHTML = `<rect x="${-vw.W / 2 - 4}" y="${t - 4}" width="${vw.W + 8}" height="${vw.H + 8}" fill="url(#seUranusSky)"/>`;
   l.counter.innerHTML = '';
  });

  ctx.layers.stage.innerHTML = '';
  starLayer = ctx.G(ctx.layers.stage, starsMarkup(stars, 0));

  const uG = ctx.G(ctx.layers.stage, '', 0, uranusY, Math.min(1, v.W / 660));
  /* Vertical rings (back half) */
  ctx.G(uG, `<g transform="rotate(82)"><ellipse rx="272" ry="62" fill="none" stroke="#9EE8EE" stroke-width="20" opacity=".68"/><ellipse rx="244" ry="50" fill="none" stroke="#D8FDFF" stroke-width="9" opacity=".65"/></g>`);

  /* Planet globe with scrolling vertical bands so it rolls top-to-bottom */
  ctx.G(uG, `<circle r="192" fill="url(#seGlowWhite)" opacity=".28"/>`);
  const disc = ctx.G(uG, `<circle data-act="uranus" r="175" fill="url(#seUranusGrad)" style="cursor:grab"/>`);
  const clipped = ctx.G(disc, '');
  clipped.setAttribute('clip-path', 'url(#seUranusClip)');
  clipped.setAttribute('pointer-events', 'none');
  scrollBands = ctx.G(clipped, renderBands());
  ctx.G(clipped, `<circle cx="72" cy="56" r="175" fill="#12384A" opacity=".2"/>`);

  /* Vertical rings (front half) */
  ctx.G(uG, `<g transform="rotate(82)" pointer-events="none"><path d="M -272 0 A 272 62 0 0 0 272 0" fill="none" stroke="#E0FDFF" stroke-width="20" stroke-linecap="round" opacity=".92"/><path d="M -244 0 A 244 50 0 0 0 244 0" fill="none" stroke="#9FE9EE" stroke-width="9" stroke-linecap="round" opacity=".8"/></g>`);
  moonsLayer = ctx.G(uG, '');

  renderSceneBanner(ctx.layers.stage, 'uranus');
  renderBackRocket(ctx.layers.stage, v);
  renderSceneStickerBadge(ctx.layers.stage, v, 'uranus');
 }

 draw();
 startLoop((dt, t) => {
  if(starLayer && Math.floor(t * 5) !== Math.floor((t - dt) * 5)){
   starLayer.innerHTML = starsMarkup(stars, t);
  }
  if(!dragging){
   rollPhase += rollVel * dt;
   rollVel = .45 + (rollVel - .45) * Math.pow(.28, dt);
  }
  if(toneCd > 0) toneCd -= dt;
  const scrollY = ((rollPhase / (Math.PI * 2)) * 350) % 350;
  const wrapped = scrollY > 175 ? scrollY - 350 : (scrollY < -175 ? scrollY + 350 : scrollY);
  ctx.put(scrollBands, 0, wrapped);

  /* 2 tiny icy moons orbiting vertically along the ring tilt */
  const m1a = rollPhase * 1.1;
  const m2a = rollPhase * 1.1 + Math.PI;
  const rad = 82 * Math.PI / 180;
  const mPos = (ang, rx, ry) => {
   const lx = Math.cos(ang) * rx;
   const ly = Math.sin(ang) * ry;
   return [lx * Math.cos(rad) - ly * Math.sin(rad), lx * Math.sin(rad) + ly * Math.cos(rad)];
  };
  const [m1x, m1y] = mPos(m1a, 272, 62);
  const [m2x, m2y] = mPos(m2a, 244, 50);
  moonsLayer.innerHTML =
   `<circle cx="${m1x.toFixed(1)}" cy="${m1y.toFixed(1)}" r="12" fill="#E8FAFF" stroke="#8AD6E0" stroke-width="2.5"/>` +
   `<circle cx="${m2x.toFixed(1)}" cy="${m2y.toFixed(1)}" r="9" fill="#C4F4FF" stroke="#62B5C7" stroke-width="2"/>`;
 });

 ctx.setScreen({
  say: 'uranus',
  down(p, id, target){
   const actEl = getAct(target);
   const act = actEl && actEl.getAttribute('data-act');
   if(questTap(act)) return;
   if(act === 'blastoff'){ sound.whoosh(); goMap(); return; }
   if(act === 'stickerInfo'){ showPlanetFactBanner('uranus'); return; }
   if(act === 'wordBanner'){ if(sceneBanner) sceneBanner.pop(); ctx.say('uranus', true); return; }
   dragging = true;
   lastY = p.y;
   taps++;
   rollVel = 5.2;
   sound.iceRoll(1 + (taps % 4) * .16);
   ctx.burst(p.x, p.y, ['#B8FAFF', '#FFFFFF', '#76DADE'], 8);
   if(taps >= 3){
    trackMission('uranus', 1, true);
    awardSticker('uranus');
   }
  },
  move(p){
   if(!dragging) return;
   const dy = p.y - lastY;
   lastY = p.y;
   rollPhase += dy * .022;
   rollVel = dy * .9;
   totalRoll += Math.abs(dy);
   if(toneCd <= 0 && Math.abs(dy) > 4){
    sound.iceRoll(.9 + Math.min(.8, Math.abs(dy) / 30));
    toneCd = .12;
   }
   if(totalRoll >= 260){
    trackMission('uranus', 1, true);
    awardSticker('uranus');
   }
  },
  up(){
   dragging = false;
  },
  layout: draw,
  hint: () => [[0, uranusY - 120], [0, uranusY + 120]]
 });
 ctx.say('uranus');
 ctx.idle();
}

/* ===== SCENE 9: Neptune (fly a kite in super-fast wind + counting star clouds) ===== */
function enterNeptune(){
 sceneToken++;
 stopLoop();
 ctx.clearAll();
 ctx.layers.tray.innerHTML = '';
 ctx.layers.cust.innerHTML = '';
 mode = 'neptune';
 missionDoneInScene = false;
 ctx.setNav('home', goMap);

 const KITE_PALETTES = [
  ['#FF5E7E', '#FFCF33'],
  ['#6BE675', '#6EC4FF'],
  ['#FF9A3C', '#A471F5'],
  ['#FFE047', '#FF79B0']
 ];
 let paletteIdx = 0;
 let groundY = 200;
 let kiteX = 120, kiteY = -90, ktX = 120, ktY = -90;
 let kiteSpin = 0;
 let handX = -150, handY = 120;
 let windStreaks = Array.from({ length: 10 }, (_, i) => ({
  x: -500 + i * 110,
  y: -280 + (i % 5) * 95,
  len: 70 + (i % 3) * 45,
  sp: 420 + (i % 4) * 90
 }));
 let clouds = [
  { x: 260, y: -150, hit: false },
  { x: -10, y: -220, hit: false },
  { x: 380, y: -40, hit: false }
 ];
 let hits = 0;
 let windLayer, cloudsLayer, stringPath, tailPath, kiteNode, dragging = false;

 function kiteSvg(){
  const [c1, c2] = KITE_PALETTES[paletteIdx];
  return `<g data-act="kite" style="cursor:grab">
   <path d="M0 -54L40 0L0 62L-40 0z" fill="${c1}" stroke="#fff" stroke-width="5" stroke-linejoin="round"/>
   <path d="M0 -54L40 0H0zM-40 0L0 62V0z" fill="${c2}"/>
   <line x1="0" y1="-54" x2="0" y2="62" stroke="#fff" stroke-width="3"/>
   <line x1="-40" y1="0" x2="40" y2="0" stroke="#fff" stroke-width="3"/>
   <circle cx="-12" cy="-12" r="4.5" fill="#22304F"/>
   <circle cx="12" cy="-12" r="4.5" fill="#22304F"/>
   <path d="M-8 0Q0 8 8 0" stroke="#22304F" stroke-width="3" fill="none" stroke-linecap="round"/>
  </g>`;
 }

 function draw(){
  const v = ctx.view;
  const bottom = v.H - v.cy;
  groundY = bottom - 155;
  handX = -Math.min(v.W * .26, 200);
  handY = groundY - 76;

  ctx.setBackdrop((vw, l) => {
   const t = -vw.cy;
   const b = vw.H - vw.cy;
   const gy = b - 155;
   l.wall.innerHTML =
    `<rect x="${-vw.W / 2 - 4}" y="${t - 4}" width="${vw.W + 8}" height="${vw.H + 8}" fill="url(#seNeptuneSky)"/>` +
    `<ellipse cx="0" cy="${gy + 160}" rx="${vw.W * .8}" ry="190" fill="#183A8A"/>` +
    `<ellipse cx="0" cy="${gy + 178}" rx="${vw.W * .82}" ry="190" fill="#2A5DC2"/>`;
   l.counter.innerHTML = '';
  });

  ctx.layers.stage.innerHTML = '';
  windLayer = ctx.G(ctx.layers.stage, '');
  cloudsLayer = ctx.G(ctx.layers.stage, '');

  const sp = document.createElementNS(Playroom.NS || 'http://www.w3.org/2000/svg', 'path');
  sp.setAttribute('fill', 'none');
  sp.setAttribute('stroke', '#fff');
  sp.setAttribute('stroke-width', '3.5');
  sp.setAttribute('opacity', '.8');
  ctx.layers.stage.appendChild(sp);
  stringPath = sp;

  const tp = document.createElementNS(Playroom.NS || 'http://www.w3.org/2000/svg', 'path');
  tp.setAttribute('fill', 'none');
  tp.setAttribute('stroke', '#FFCF33');
  tp.setAttribute('stroke-width', '7');
  tp.setAttribute('stroke-linecap', 'round');
  ctx.layers.stage.appendChild(tp);
  tailPath = tp;

  ctx.G(ctx.layers.stage, pilotSpaceSvg(state.pilot, .96), handX - 24, groundY - 56);
  kiteNode = ctx.G(ctx.layers.stage, kiteSvg(), kiteX, kiteY);

  renderSceneBanner(ctx.layers.stage, 'neptune');
  renderMissionMiniPill(ctx.layers.stage, v, 'neptune', missionProgress.neptune_kite || 0, 3);
  renderBackRocket(ctx.layers.stage, v);
  renderSceneStickerBadge(ctx.layers.stage, v, 'neptune');
 }

 draw();
 startLoop((dt, t) => {
  const v = ctx.view;
  for(const w of windStreaks){
   w.x -= w.sp * dt;
   if(w.x < -v.W / 2 - 140){
    w.x = v.W / 2 + 80;
    w.y = -v.cy + 60 + Math.random() * (v.H - 280);
   }
  }
  windLayer.innerHTML = windStreaks.map(w =>
   `<path d="M${w.x.toFixed(1)} ${w.y.toFixed(1)}H${(w.x + w.len).toFixed(1)}" stroke="#BCE9FF" stroke-width="5" stroke-linecap="round" opacity=".55"/>`
  ).join('');

  for(const c of clouds){
   c.x -= 92 * dt;
   if(c.x < -v.W / 2 - 80){
    c.x = v.W / 2 + 80;
    c.y = -v.cy + 120 + Math.random() * (v.H - 340);
    c.hit = false;
   }
   if(!c.hit && Math.hypot(kiteX - c.x, kiteY - c.y) < 72){
    c.hit = true;
    hits++;
    kiteSpin = 360;
    sound.wind();
    if(hits <= 3) speakLine(countWord(hits));
    ctx.burst(c.x, c.y, ['#BCE9FF', '#FFE680', '#fff'], 10);
    trackMission('neptune', 1);
    if(hits >= 2) awardSticker('neptune');
   }
  }
  cloudsLayer.innerHTML = clouds.filter(c => !c.hit).map(c =>
   `<g transform="translate(${c.x.toFixed(1)} ${c.y.toFixed(1)})">
    <circle r="22" fill="#BFE9FF" opacity=".72"/><circle cx="-18" cy="6" r="15" fill="#BFE9FF" opacity=".72"/><circle cx="18" cy="6" r="16" fill="#BFE9FF" opacity=".72"/>
    <g transform="translate(0 0)">${STAR_SHAPE(12, '#FFE680')}</g>
   </g>`
  ).join('');

  if(!dragging){
   ktX = ctx.clamp(ktX, -v.W / 2 + 80, v.W / 2 - 80);
   ktY = ctx.clamp(ktY, -v.cy + 90, groundY - 120);
  }
  kiteX += (ktX - kiteX) * Math.min(1, dt * 8);
  kiteY += (ktY - kiteY) * Math.min(1, dt * 8);
  if(kiteSpin > 0) kiteSpin = Math.max(0, kiteSpin - dt * 540);

  const bobY = Math.sin(t * 5.2) * 10;
  const ky = kiteY + bobY;
  const tilt = 16 + Math.sin(t * 3.8) * 10 + kiteSpin;
  ctx.put(kiteNode, kiteX, ky, 1, tilt);

  const midX = (handX + kiteX) / 2 - 22;
  const midY = (handY + ky) / 2 + 40;
  stringPath.setAttribute('d', `M${handX.toFixed(1)} ${handY.toFixed(1)}Q${midX.toFixed(1)} ${midY.toFixed(1)} ${kiteX.toFixed(1)} ${ky.toFixed(1)}`);

  const w1 = Math.sin(t * 14) * 16;
  const w2 = Math.cos(t * 14) * 20;
  tailPath.setAttribute('d', `M${kiteX.toFixed(1)} ${(ky + 52).toFixed(1)}Q${(kiteX - 42).toFixed(1)} ${(ky + 68 + w1).toFixed(1)} ${(kiteX - 88).toFixed(1)} ${(ky + 62 - w2).toFixed(1)}T${(kiteX - 154).toFixed(1)} ${(ky + 54 + w1).toFixed(1)}`);
 });

 ctx.setScreen({
  say: 'neptune',
  down(p, id, target){
   const actEl = getAct(target);
   const act = actEl && actEl.getAttribute('data-act');
   if(questTap(act)) return;
   if(act === 'blastoff'){ sound.whoosh(); goMap(); return; }
   if(act === 'stickerInfo'){ showPlanetFactBanner('neptune'); return; }
   if(act === 'wordBanner'){ if(sceneBanner) sceneBanner.pop(); ctx.say('neptune', true); return; }
   if(act === 'missionPill'){ speakLine(getCurrentMission().prompt); return; }
   if(act === 'kite'){
    paletteIdx = (paletteIdx + 1) % KITE_PALETTES.length;
    kiteNode.innerHTML = kiteSvg();
    kiteSpin = 360;
    sound.wind();
    ctx.burst(kiteX, kiteY, KITE_PALETTES[paletteIdx].concat('#fff'), 10);
    return;
   }
   dragging = true;
   ktX = p.x;
   ktY = p.y;
   sound.wind();
  },
  move(p){
   if(!dragging) return;
   ktX = ctx.clamp(p.x, -ctx.view.W / 2 + 60, ctx.view.W / 2 - 60);
   ktY = ctx.clamp(p.y, -ctx.view.cy + 70, groundY - 90);
  },
  up(){ dragging = false; },
  layout: draw,
  hint: () => [[kiteX, kiteY], [kiteX + 120, kiteY - 60]]
 });
 ctx.say('neptune');
 ctx.idle();
}

/* ===== SCENE 10: Build Your Own Silly Planet (+ Land Rocket!) ===== */
function enterBuilder(){
 sceneToken++;
 stopLoop();
 ctx.clearAll();
 ctx.layers.tray.innerHTML = '';
 ctx.layers.cust.innerHTML = '';
 mode = 'builder';
 ctx.setNav('home', goMap);

 const stars = makeStars(707, 30, -680, 680, -480, 480);
 let activeTab = 'color';
 let planetY = -30;
 let dragAlienIdx = -1;
 let starLayer, planetNode, uiLayer;

 function customTitle(){
  const dName = Playroom.progress ? Playroom.progress.getDisplayName() : '';
  return dName ? `${dName}'S PLANET` : 'MY PLANET';
 }

 function drawPlanet(){
  const custom = state.custom;
  planetNode.innerHTML = renderCustomPlanet(custom, 136, 'seBuildClip', false, 1);
  (custom.aliens || []).forEach((a, i) => {
   const ag = ctx.G(
    planetNode,
    `<g data-act="alien" data-idx="${i}" style="cursor:grab">${alienSvg(a.type, 1.05)}</g>`,
    a.x,
    a.y
   );
   ag.classList.add('bob');
   ag.style.animationDelay = (-i * .35).toFixed(2) + 's';
  });
 }

 function drawUi(v){
  uiLayer.innerHTML = '';
  const bottom = v.H - v.cy;
  const swatchY = bottom - 76;
  const tabY = bottom - 156;
  const wide = v.W >= 860;

  const tabs = [
   { id: 'color', icon: '<circle r="18" fill="#F0507E"/><circle cx="7" cy="-6" r="8" fill="#FFE047"/>' },
   { id: 'pattern', icon: '<circle r="18" fill="#52B4FF"/><circle cx="-6" cy="-5" r="5" fill="#fff"/><circle cx="7" cy="6" r="6" fill="#fff"/>' },
   { id: 'ring', icon: '<ellipse rx="24" ry="8" fill="none" stroke="#FFE047" stroke-width="6" transform="rotate(-18)"/><circle r="10" fill="#A471F5"/>' },
   { id: 'alien', icon: alienSvg('blob', .68) }
  ];
  const tabGap = v.W < 560 ? 64 : 86;
  const tabR = v.W < 560 ? 27 : 32;
  tabs.forEach((tb, i) => {
   const tx = (i - (tabs.length - 1) / 2) * tabGap;
   const on = activeTab === tb.id;
   ctx.G(
    uiLayer,
    `<g data-act="tab" data-tab="${tb.id}" style="cursor:pointer">
     <circle r="${tabR}" fill="${on ? '#FFCF33' : '#24336E'}" stroke="${on ? '#fff' : '#6A83C2'}" stroke-width="4"/>
     <g transform="scale(${v.W < 560 ? .84 : 1})">${tb.icon}</g>
    </g>`,
    tx,
    tabY
   );
  });

  let items = [];
  if(activeTab === 'color'){
   items = BUILD_COLORS.map(c => ({
    val: c.id,
    on: state.custom.color === c.id,
    art: `<circle r="24" fill="${c.fill}" stroke="${c.light}" stroke-width="3"/>`
   }));
  }else if(activeTab === 'pattern'){
   const col = colorById(state.custom.color);
   items = BUILD_PATTERNS.map(pt => ({
    val: pt,
    on: state.custom.pattern === pt,
    art: `<circle r="24" fill="${col.fill}"/>${renderPatternSvg(pt, col, 22)}`
   }));
  }else if(activeTab === 'ring'){
   items = BUILD_RINGS.map(rg => ({
    val: rg,
    on: state.custom.ring === rg,
    art: rg === 'none'
     ? '<circle r="20" fill="none" stroke="#fff" stroke-width="4" opacity=".5"/><line x1="-12" y1="-12" x2="12" y2="12" stroke="#FF79B0" stroke-width="5" stroke-linecap="round"/>'
     : `<circle r="13" fill="#A471F5"/>${renderRingSvg(rg, 28, 8, 'front')}`
   }));
  }else{
   items = ALIEN_TYPES.map(tp => ({
    val: tp,
    on: false,
    art: alienSvg(tp, .68)
   }));
  }
  const sGap = Math.min(78, (v.W - 180) / Math.max(1, items.length));
  const barW = items.length * sGap + 30;
  ctx.G(
   uiLayer,
   `<rect x="${-barW / 2}" y="-42" width="${barW}" height="84" rx="42" fill="#131A40" fill-opacity=".86" stroke="#5A72B5" stroke-width="3.5"/>`,
   0,
   swatchY
  );
  items.forEach((it, i) => {
   const sx = (i - (items.length - 1) / 2) * sGap;
   ctx.G(
    uiLayer,
    `<g data-act="swatch" data-val="${it.val}" style="cursor:pointer">
     <circle r="31" fill="${it.on ? '#394D99' : '#1E295E'}" stroke="${it.on ? '#FFCF33' : '#5368A6'}" stroke-width="${it.on ? 4.5 : 2.5}"/>
     ${it.art}
    </g>`,
    sx,
    swatchY
   );
  });

  // Randomize wand button (right side)
  const wandY = v.W < 560 ? tabY - 82 : tabY;
  ctx.G(
   uiLayer,
   `<g data-act="randomize" style="cursor:pointer">
    <circle r="${v.W < 560 ? 34 : 40}" fill="#8F5BC9" stroke="#fff" stroke-width="4"/>
    <path d="M-16 16L8 -8" stroke="#fff" stroke-width="7" stroke-linecap="round"/>
    <g transform="translate(12 -12)">${STAR_SHAPE(15, '#FFE047')}</g>
   </g>`,
   v.W / 2 - (v.W < 560 ? 58 : 74),
   wandY
  );

  // Land Rocket! button (right side above wand)
  const landW = showWordLabels() ? 196 : 84;
  const landX = wide ? (v.W / 2 - 122) : 0;
  const landY = wide ? (planetY - 40) : (-v.cy + 132);
  ctx.G(
   uiLayer,
   `<g data-act="landRocket" style="cursor:pointer">
    <rect x="${(-landW / 2).toFixed(1)}" y="-30" width="${landW}" height="60" rx="30" fill="#1C5C38" opacity=".45" transform="translate(0 4)"/>
    <rect x="${(-landW / 2).toFixed(1)}" y="-30" width="${landW}" height="60" rx="30" fill="#3FA34D" stroke="#FFE680" stroke-width="4.5"/>
    <g transform="translate(${showWordLabels() ? (-landW / 2 + 34) : 0} 2)">${landRocketIconSvg()}</g>
    ${showWordLabels()
     ? `<text x="16" y="7" text-anchor="middle" font-size="18" font-weight="900" fill="#FFFFFF" style="font-family:inherit">LAND ROCKET!</text>`
     : ''}
   </g>`,
   landX,
   landY
  );

  // Clear aliens button when aliens exist
  if(activeTab === 'alien' && state.custom.aliens.length){
   ctx.G(
    uiLayer,
    `<g data-act="clearAliens" style="cursor:pointer">
     <circle r="28" fill="#C94242" stroke="#fff" stroke-width="3.5"/>
     <path d="M-9 -9L9 9M9 -9L-9 9" stroke="#fff" stroke-width="5" stroke-linecap="round"/>
    </g>`,
    -v.W / 2 + (v.W < 560 ? 58 : 74),
    wandY
   );
  }
 }

 function draw(){
  const v = ctx.view;
  const top = -v.cy;
  const bottom = v.H - v.cy;
  planetY = (top + (bottom - 180)) / 2 + (v.W >= 860 ? 12 : 26);
  setSpaceBackdrop();
  ctx.layers.stage.innerHTML = '';
  starLayer = ctx.G(ctx.layers.stage, starsMarkup(stars, 0));
  planetNode = ctx.G(ctx.layers.stage, '', 0, planetY);
  uiLayer = ctx.G(ctx.layers.stage, '');
  drawPlanet();
  drawUi(v);
  renderSceneBanner(ctx.layers.stage, 'custom', customTitle());
  renderBackRocket(ctx.layers.stage, v);
 }

 draw();
 startLoop((dt, t) => {
  if(starLayer && Math.floor(t * 5) !== Math.floor((t - dt) * 5)){
   starLayer.innerHTML = starsMarkup(stars, t);
  }
  if(!ctx.calm){
   ctx.put(planetNode, 0, planetY + Math.sin(t * 1.8) * 6);
  }
 });

 ctx.setScreen({
  say: 'builder',
  down(p, id, target){
   const actEl = getAct(target);
   const act = actEl && actEl.getAttribute('data-act');
   if(questTap(act)) return;
   if(act === 'blastoff'){ sound.whoosh(); goMap(); return; }
   if(act === 'wordBanner'){ if(sceneBanner) sceneBanner.pop(); ctx.say('builder', true); return; }
   if(act === 'landRocket'){
    sound.whoosh();
    enterCustomSurface();
    return;
   }
   if(act === 'tab'){
    activeTab = actEl.getAttribute('data-tab');
    sound.pop();
    drawUi(ctx.view);
    return;
   }
   if(act === 'randomize'){
    state.custom.color = ctx.pick(BUILD_COLORS).id;
    state.custom.pattern = ctx.pick(BUILD_PATTERNS);
    state.custom.ring = ctx.pick(BUILD_RINGS);
    state.custom.aliens = [
     { type: ctx.pick(ALIEN_TYPES), x: ctx.rnd(-70, -15), y: ctx.rnd(-65, 20) },
     { type: ctx.pick(ALIEN_TYPES), x: ctx.rnd(15, 75), y: ctx.rnd(-75, 25) }
    ];
    state.customEdited = true;
    saveState(state);
    if(Playroom.progress) Playroom.progress.unlock('space:custom');
    sound.yay();
    ctx.burst(0, planetY, ['#FFCF33', '#FF79B0', '#6BE675', '#6EC4FF'], 16);
    drawPlanet();
    drawUi(ctx.view);
    return;
   }
   if(act === 'clearAliens'){
    state.custom.aliens = [];
    state.customEdited = true;
    saveState(state);
    if(Playroom.progress) Playroom.progress.unlock('space:custom');
    sound.plop();
    drawPlanet();
    drawUi(ctx.view);
    return;
   }
   if(act === 'swatch'){
    const val = actEl.getAttribute('data-val');
    if(activeTab === 'color'){
     state.custom.color = val;
     sound.pop();
    }else if(activeTab === 'pattern'){
     state.custom.pattern = val;
     sound.pop();
    }else if(activeTab === 'ring'){
     state.custom.ring = val;
     sound.slide(2);
    }else if(activeTab === 'alien'){
     if(state.custom.aliens.length >= 10) state.custom.aliens.shift();
     const a = { type: val, x: ctx.rnd(-86, 86), y: ctx.rnd(-96, 46) };
     state.custom.aliens.push(a);
     sound.alien();
     ctx.say('alien');
     ctx.burst(a.x, planetY + a.y, ['#FFE047', '#6BE675', '#fff'], 9);
    }
    state.customEdited = true;
    saveState(state);
    if(Playroom.progress) Playroom.progress.unlock('space:custom');
    drawPlanet();
    drawUi(ctx.view);
    return;
   }
   if(act === 'alien'){
    dragAlienIdx = +actEl.getAttribute('data-idx');
    sound.alien();
    ctx.burst(p.x, p.y, ['#FFE047', '#FF79B0', '#fff'], 6);
   }
  },
  move(p){
   if(dragAlienIdx < 0 || !state.custom.aliens[dragAlienIdx]) return;
   const a = state.custom.aliens[dragAlienIdx];
   a.x = ctx.clamp(p.x, -150, 150);
   a.y = ctx.clamp(p.y - planetY, -150, 120);
   drawPlanet();
  },
  up(){
   if(dragAlienIdx >= 0){
    dragAlienIdx = -1;
    state.customEdited = true;
    saveState(state);
    if(Playroom.progress) Playroom.progress.unlock('space:custom');
   }
  },
  layout: draw,
  hint: () => [[0, ctx.view.H - ctx.view.cy - 76], [0, planetY]]
 });
 ctx.say('builder');
 ctx.idle();
}

/* ===== SCENE 11: Land on Your Custom Planet! (NEW) ===== */
function enterCustomSurface(){
 sceneToken++;
 stopLoop();
 ctx.clearAll();
 ctx.layers.tray.innerHTML = '';
 ctx.layers.cust.innerHTML = '';
 mode = 'custom_surface';
 missionDoneInScene = false;
 ctx.setNav('home', goMap);

 state.customEdited = true;
 saveState(state);
 if(Playroom.progress) Playroom.progress.unlock('space:custom');

 const stars = makeStars(808, 42, -700, 700, -480, 180);
 let groundY = 200;
 let charX = -60, charY = groundY, vx = 0, vy = 0, air = false;
 let alienActors = [];
 let starLayer, charNode, aliensLayer;

 function customTitle(){
  const dName = Playroom.progress ? Playroom.progress.getDisplayName() : '';
  return dName ? `${dName}'S PLANET` : 'MY PLANET';
 }

 function buildAliens(v){
  const list = (state.custom.aliens && state.custom.aliens.length)
   ? state.custom.aliens
   : [{ type: 'blob', x: 0, y: 0 }];
  const span = Math.min(v.W - 260, 620);
  alienActors = list.slice(0, 8).map((a, i) => ({
   id: i,
   type: a.type,
   x: list.length === 1 ? 60 : (-span / 2 + (i / Math.max(1, list.length - 1)) * span),
   ph: i * 1.3,
   hop: 0
  }));
 }

 function draw(){
  const v = ctx.view;
  const col = colorById(state.custom.color);
  groundY = v.H - v.cy - 170;
  if(!air) charY = groundY;
  charX = ctx.clamp(charX, -v.W / 2 + 110, v.W / 2 - 110);
  buildAliens(v);

  ctx.setBackdrop((vw, l) => {
   const t = -vw.cy;
   const b = vw.H - vw.cy;
   const gy = b - 170;
   const ringStroke = state.custom.ring === 'rainbow' ? 'url(#seRainbow)'
    : state.custom.ring === 'ice' ? '#B9ECFF'
    : state.custom.ring === 'stars' ? '#FFE169'
    : '#F5C96B';
   const ringArc = state.custom.ring !== 'none'
    ? `<path d="M ${-vw.W * .6} ${gy - 40} Q 0 ${t + 40} ${vw.W * .6} ${gy - 10}" fill="none" stroke="${ringStroke}" stroke-width="28" opacity=".48" stroke-linecap="round"/>`
    : '';
   const pattern = renderPatternSvg(state.custom.pattern, col, 260);
   l.wall.innerHTML =
    `<rect x="${-vw.W / 2 - 4}" y="${t - 4}" width="${vw.W + 8}" height="${vw.H + 8}" fill="url(#seSpaceBg)"/>` +
    ringArc +
    `<ellipse cx="0" cy="${gy + 165}" rx="${vw.W * .88}" ry="215" fill="${col.dark}"/>` +
    `<ellipse cx="0" cy="${gy + 185}" rx="${vw.W * .9}" ry="215" fill="${col.fill}"/>` +
    `<g transform="translate(0 ${gy + 180})" opacity=".55">${pattern}</g>`;
   l.counter.innerHTML = '';
  });

  ctx.layers.stage.innerHTML = '';
  starLayer = ctx.G(ctx.layers.stage, starsMarkup(stars, 0));

  // Parked rocket
  ctx.G(ctx.layers.stage, `<g transform="scale(.74)">${rocketSvg(state.pilot, 1, false)}</g>`, -v.W / 2 + 168, groundY - 40);

  aliensLayer = ctx.G(ctx.layers.stage, '');
  charNode = ctx.G(ctx.layers.stage, pilotSpaceSvg(state.pilot, 1), charX, charY - 68);

  // Edit planet button next to back rocket
  ctx.G(
   ctx.layers.stage,
   `<g data-act="editPlanet" style="cursor:pointer">
    <circle r="40" fill="#8F5BC9" stroke="#fff" stroke-width="4"/>
    <path d="M-12 12L10 -10L15 -5L-7 17z" fill="#FFCF33"/>
   </g>`,
   -v.W / 2 + 178,
   v.H - v.cy - 76
  );

  renderSceneBanner(ctx.layers.stage, 'custom', customTitle());
  renderBackRocket(ctx.layers.stage, v);
 }

 draw();
 trackMission('custom', 1, true);
 ctx.say('custom_land');

 startLoop((dt, t) => {
  if(starLayer && Math.floor(t * 5) !== Math.floor((t - dt) * 5)){
   starLayer.innerHTML = starsMarkup(stars, t);
  }
  if(air){
   vy += 450 * dt;
   charX += vx * dt;
   charY += vy * dt;
   const lim = ctx.view.W / 2 - 110;
   if(charX < -lim || charX > lim){ charX = ctx.clamp(charX, -lim, lim); vx *= -.5; }
   if(charY >= groundY){
    charY = groundY;
    vy = 0;
    vx = 0;
    air = false;
    sound.plop();
    ctx.burst(charX, groundY + 4, [colorById(state.custom.color).light, '#fff', '#FFE680'], 9);
   }
  }
  const bob = air ? 0 : Math.sin(t * 2.4) * 3;
  ctx.put(charNode, charX, charY - 68 + bob, 1, air ? Math.sin(t * 5) * 14 : 0);

  aliensLayer.innerHTML = alienActors.map(a => {
   if(a.hop > 0) a.hop = Math.max(0, a.hop - dt * 110);
   if(!air && Math.abs(charX - a.x) < 62 && a.hop === 0){
    a.hop = 32;
   }
   const yOff = Math.abs(Math.sin(t * 2.2 + a.ph)) * -10 - a.hop;
   return `<g data-act="surfaceAlien" data-idx="${a.id}" transform="translate(${a.x.toFixed(1)} ${(groundY + 18 + yOff).toFixed(1)})" style="cursor:pointer">${alienSvg(a.type, 1.25)}</g>`;
  }).join('');
 });

 ctx.setScreen({
  say: 'custom_land',
  down(p, id, target){
   const actEl = getAct(target);
   const act = actEl && actEl.getAttribute('data-act');
   if(questTap(act)) return;
   if(act === 'blastoff'){ sound.whoosh(); goMap(); return; }
   if(act === 'editPlanet'){ sound.pop(); enterBuilder(); return; }
   if(act === 'wordBanner'){ if(sceneBanner) sceneBanner.pop(); ctx.say('custom_land', true); return; }
   if(act === 'surfaceAlien'){
    const a = alienActors[+actEl.getAttribute('data-idx')];
    if(a){
     a.hop = 58;
     sound.alien();
     ctx.say('alien');
     ctx.burst(a.x, groundY - 22, ['#FFE047', '#FF79B0', '#6BE675', '#fff'], 10);
    }
    return;
   }
   const v = ctx.view;
   const tx = ctx.clamp(p.x, -v.W / 2 + 110, v.W / 2 - 110);
   vx = ctx.clamp((tx - charX) * 1.15, -340, 340);
   vy = -490;
   air = true;
   sound.boingSlow();
   ctx.burst(charX, groundY, [colorById(state.custom.color).light, '#fff'], 7);
  },
  layout: draw,
  hint: () => [[charX + 120, groundY - 120]]
 });
 ctx.idle();
}

/* ===== SCENE 12: Space Passport Book + 3 Fun Facts + Kid Mic! ===== */
function enterPassport(returnTo = 'map'){
 sceneToken++;
 stopLoop();
 ctx.clearAll();
 ctx.layers.tray.innerHTML = '';
 ctx.layers.cust.innerHTML = '';
 ctx.layers.stage.innerHTML = '';
 ctx.drawPips(null, 0);
 mode = 'passport';
 ctx.setNav('dashboard', ctx.goDashboard);
 setSpaceBackdrop();

 let detailWorldId = null;
 let passportReward = null; // { rw, revealed } when showing a Space Joke/Cheer in modal
 let micMessage = '';
 let modalLayer = null;

 function closeDetail(){
  if(Playroom.rewards && Playroom.rewards.cancel) Playroom.rewards.cancel();
  if(Playroom.audio && Playroom.audio.stopKidRecord) Playroom.audio.stopKidRecord(true);
  detailWorldId = null;
  passportReward = null;
  micMessage = '';
  if(modalLayer) modalLayer.innerHTML = '';
  drawGrid();
 }

 function renderDetailModal(){
  if(!modalLayer) return;
  modalLayer.innerHTML = '';
  if(!detailWorldId) return;

  const v = ctx.view;
  const w = WORLDS[detailWorldId] || WORLDS.earth;
  const fIdx = (state.factIdx && state.factIdx[detailWorldId]) || 0;
  const fact = w.facts[fIdx % w.facts.length];
  const kidKey = 'kid:space:' + detailWorldId;
  const hasKid = Playroom.audio && Playroom.audio.hasClip && Playroom.audio.hasClip(kidKey);
  const recState = Playroom.audio && Playroom.audio.isKidRecording ? Playroom.audio.isKidRecording() : { active: false };
  const isRec = recState.active && recState.key === kidKey;

  const mW = Math.min(v.W - 56, 560);
  const mH = Math.min(v.H - 120, 640);
  const mY = (-v.cy + (v.H - v.cy)) / 2;

  const artHtml = detailWorldId === 'custom'
   ? renderCustomPlanet(state.custom, 60, 'seIconBuildClip', true, .72)
   : planetMiniSvg(detailWorldId, 64);

  const maxChars = v.W >= 620 ? 38 : 30;
  let cardBg = '#223273';
  let cardStroke = '#6E89CC';
  let cardInnerHtml = '';
  if(passportReward && passportReward.rw){
   const rw = passportReward.rw;
   const isJoke = rw.kind === 'joke';
   cardBg = isJoke ? '#39266E' : '#1E4D3B';
   cardStroke = isJoke ? '#D4A6FF' : '#74E090';
   if(isJoke){
    const qLines = wrapTextLines(rw.setup, maxChars, 2);
    const qSvg = qLines.map((ln, i) => `<tspan x="0" dy="${i === 0 ? 0 : 23}">${escapeXml(ln)}</tspan>`).join('');
    const aText = passportReward.revealed ? rw.punchline : '...';
    cardInnerHtml =
     `<text y="-32" text-anchor="middle" font-size="18.5" font-weight="800" fill="#FFFFFF" style="font-family:inherit">${qSvg}</text>` +
     `<text y="${qLines.length > 1 ? 18 : 8}" text-anchor="middle" font-size="21" font-weight="900" fill="${passportReward.revealed ? '#FFE066' : '#B5A6D9'}" style="font-family:inherit">${escapeXml(aText)}</text>`;
   }else{
    const cLines = wrapTextLines(rw.text, maxChars, 4);
    const cSvg = cLines.map((ln, i) => `<tspan x="0" dy="${i === 0 ? 0 : 23}">${escapeXml(ln)}</tspan>`).join('');
    cardInnerHtml = `<text y="${cLines.length >= 4 ? -36 : -26}" text-anchor="middle" font-size="18.5" font-weight="800" fill="#E8FFF0" style="font-family:inherit">${cSvg}</text>`;
   }
  }else{
   let factFs = 18.5;
   let factDy = 23;
   let factLines = wrapTextLines(fact, maxChars, 4);
   if(Math.max(...factLines.map(ln => ln.length)) > maxChars + 4){
    const compactChars = v.W >= 620 ? 48 : 38;
    factFs = 15.5;
    factLines = wrapTextLines(fact, compactChars, 5);
    factDy = factLines.length >= 5 ? 18 : 19.5;
   }
   const factY = factLines.length >= 5 ? -44 : factLines.length >= 4 ? -36 : -26;
   const factTextSvg = factLines.map((ln, i) =>
    `<tspan x="0" dy="${i === 0 ? 0 : factDy}">${escapeXml(ln)}</tspan>`
   ).join('');
   cardInnerHtml = `<text y="${factY}" text-anchor="middle" font-size="${factFs}" font-weight="700" fill="#FFFFFF" style="font-family:inherit">${factTextSvg}</text>`;
  }

  const dotsHtml = [0, 1, 2].map(i =>
   `<circle cx="${(i - 1) * 20}" cy="0" r="${(!passportReward && i === fIdx) ? 6.5 : 4.8}" fill="${(!passportReward && i === fIdx) ? '#FFCF33' : '#5970B8'}"/>`
  ).join('');

  const noticeHtml = micMessage
   ? `<text y="${(mH / 2 - 20).toFixed(1)}" text-anchor="middle" font-size="14.5" font-weight="700" fill="#FFB3A7" style="font-family:inherit">${escapeXml(micMessage)}</text>`
   : '';

  const playBtnX = hasKid ? 84 : 0;
  const recBtnX = hasKid ? -84 : 0;

  modalLayer.innerHTML =
   `<g>
    <rect data-act="closeDetail" x="${-v.W / 2 - 4}" y="${-v.cy - 4}" width="${v.W + 8}" height="${v.H + 8}" fill="#090D24" opacity=".68" style="cursor:pointer"/>
    <g transform="translate(0 ${mY.toFixed(1)})">
     <rect x="${(-mW / 2).toFixed(1)}" y="${(-mH / 2).toFixed(1)}" width="${mW}" height="${mH}" rx="34" fill="url(#sePassportBg)" stroke="#FFCF33" stroke-width="6"/>
     <!-- Close X -->
     <g data-act="closeDetail" transform="translate(${(mW / 2 - 38).toFixed(1)} ${(-mH / 2 + 38).toFixed(1)})" style="cursor:pointer">
      <circle r="24" fill="#324694" stroke="#fff" stroke-width="3"/>
      <path d="M-8 -8L8 8M8 -8L-8 8" stroke="#fff" stroke-width="4.5" stroke-linecap="round"/>
     </g>
     <!-- Order Subtitle & World Name -->
     <text y="${(-mH / 2 + 42).toFixed(1)}" text-anchor="middle" font-size="15" font-weight="800" fill="#FFCF33" style="font-family:inherit;letter-spacing:1px">${escapeXml(w.subtitle)}</text>
     <text y="${(-mH / 2 + 82).toFixed(1)}" text-anchor="middle" font-size="36" font-weight="900" fill="#FFF8DC" style="font-family:inherit;letter-spacing:1.2px">${escapeXml(w.name)}</text>
     <!-- Planet art (tap for next funny fact) -->
     <g data-act="nextFact" transform="translate(0 ${(-mH / 2 + 178).toFixed(1)})" style="cursor:pointer">
      <circle r="82" fill="url(#seGlowWhite)" opacity=".2"/>
      ${artHtml}
     </g>
     <!-- Funny Fact / Space Joke Card -->
     <g transform="translate(0 ${(mH / 2 - 224).toFixed(1)})">
      <g data-act="nextFact" style="cursor:pointer">
       <rect x="${(-mW / 2 + 26).toFixed(1)}" y="-68" width="${mW - 52}" height="150" rx="22" fill="${cardBg}" stroke="${cardStroke}" stroke-width="3"/>
       ${cardInnerHtml}
       <g transform="translate(${(-mW / 2 + 78).toFixed(1)} 56)">${dotsHtml}</g>
       <g transform="translate(${(mW / 2 - 62).toFixed(1)} 54)">
        <circle r="19" fill="#4B6BD6" stroke="#fff" stroke-width="2.5"/>
        <g transform="scale(.74)">${speakerIconSvg('#FFFFFF')}</g>
       </g>
      </g>
      <g data-act="spaceJoke" transform="translate(0 54)" style="cursor:pointer">
       <rect x="-76" y="-18" width="152" height="36" rx="18" fill="#7A4BD6" stroke="#FFE066" stroke-width="2.5"/>
       <text y="6" text-anchor="middle" font-size="14.5" font-weight="900" fill="#FFF8DC" style="font-family:inherit;letter-spacing:.5px">SPACE JOKE!</text>
      </g>
     </g>
     <!-- Kid Mic Section -->
     <g transform="translate(0 ${(mH / 2 - 86).toFixed(1)})">
      <g data-act="kidMic" transform="translate(${recBtnX} 0)" style="cursor:pointer">
       <rect x="-74" y="-32" width="148" height="64" rx="32" fill="${isRec ? '#E03B3B' : '#E0537A'}" stroke="#FFFFFF" stroke-width="3.5" class="${isRec ? 'rec-pulse' : ''}"/>
       <g transform="translate(-44 0) scale(.9)">${micIconSvg(isRec)}</g>
       <text x="16" y="7" text-anchor="middle" font-size="18" font-weight="900" fill="#FFFFFF" style="font-family:inherit">${isRec ? 'STOP' : (hasKid ? 'REDO' : 'RECORD')}</text>
      </g>
      ${hasKid ? `
       <g data-act="kidPlay" transform="translate(${playBtnX} 0)" style="cursor:pointer">
        <rect x="-74" y="-32" width="148" height="64" rx="32" fill="#3FA34D" stroke="#FFE680" stroke-width="3.5"/>
        <g transform="translate(-44 0) scale(.88)">${speakerIconSvg('#FFFFFF')}</g>
        <text x="16" y="7" text-anchor="middle" font-size="18" font-weight="900" fill="#FFFFFF" style="font-family:inherit">MY VOICE</text>
       </g>
       <g data-act="kidClear" transform="translate(${(mW / 2 - 58).toFixed(1)} 0)" style="cursor:pointer">
        <circle r="20" fill="#5A6699" stroke="#fff" stroke-width="2.5"/>
        <path d="M-7 -7L7 7M7 -7L-7 7" stroke="#fff" stroke-width="3.5" stroke-linecap="round"/>
       </g>
      ` : ''}
     </g>
     ${noticeHtml}
    </g>
   </g>`;
 }

 function drawGrid(){
  const v = ctx.view;
  const stage = ctx.layers.stage;
  stage.innerHTML = '';

  const top = -v.cy;
  const bot = v.H - v.cy;
  const wide = v.W >= 820;
  const showWords = showWordLabels();
  const topPad = wide ? 104 : (v.k < 0.7 ? 244 : 114);
  const bookW = Math.min(v.W - 44, 920);
  const bookH = Math.min(bot - (top + topPad) - 104, wide ? 690 : 860);
  const bookY = top + topPad + bookH / 2;

  ctx.G(stage, starsMarkup(makeStars(909, 28, -700, 700, -520, 520), 0));

  /* Passport book frame */
  ctx.G(
   stage,
   `<rect x="${-bookW / 2 - 12}" y="${-bookH / 2 + 6}" width="${bookW + 24}" height="${bookH + 12}" rx="30" fill="#090E29" opacity=".55"/>
    <rect x="${-bookW / 2 - 8}" y="${-bookH / 2 - 8}" width="${bookW + 16}" height="${bookH + 16}" rx="28" fill="#2A3C82" stroke="#FFCF33" stroke-width="5"/>
    <rect x="${-bookW / 2}" y="${-bookH / 2}" width="${bookW}" height="${bookH}" rx="22" fill="url(#sePassportBg)"/>`,
   0,
   bookY
  );

  /* Header counter pill */
  const foundN = foundStickerCount();
  ctx.G(
   stage,
   `<rect x="-132" y="-26" width="264" height="52" rx="26" fill="#182357" stroke="#FFCF33" stroke-width="4"/>
    <g transform="translate(-94 0)">${STAR_SHAPE(14, '#FFCF33')}</g>
    <text x="-18" y="9" text-anchor="middle" font-size="25" font-weight="900" fill="#FFF8DC" style="font-family:inherit">${foundN} / ${PLANET_IDS.length}</text>
    <line x1="38" y1="-15" x2="38" y2="15" stroke="#5D74BF" stroke-width="2.5"/>
    <text x="86" y="8" text-anchor="middle" font-size="18" font-weight="800" fill="#6BE675" style="font-family:inherit">★ ${state.missionsDone || 0}</text>`,
   0,
   wide ? top + 48 : (v.k < 0.7 ? top + 196 : top + 52)
  );

  /* Grid of all 9 Solar System worlds + My Planet card (10 total) */
  const cards = PLANET_IDS.concat(['custom']);
  const cols = wide ? 5 : 2;
  const rows = Math.ceil(cards.length / cols);
  const padX = 26;
  const padY = 24;
  const gapX = wide ? 16 : 14;
  const gapY = wide ? 18 : 14;
  const cellW = (bookW - padX * 2 - gapX * (cols - 1)) / cols;
  const cellH = (bookH - padY * 2 - gapY * (rows - 1)) / rows;
  const slotH = Math.min(wide ? 198 : 152, cellH);
  const totalGridH = rows * slotH + (rows - 1) * gapY;

  cards.forEach((cid, i) => {
   const r = Math.floor(i / cols);
   const c = i % cols;
   const x = -bookW / 2 + padX + cellW / 2 + c * (cellW + gapX);
   const y = bookY - totalGridH / 2 + slotH / 2 + r * (slotH + gapY);
   const isCustom = cid === 'custom';
   const unlocked = isCustom
    ? (Playroom.progress ? Playroom.progress.hasTreasure('space:custom') : !!state.customEdited)
    : !!state.stickers[cid];
   const w = WORLDS[cid];
   const hasKid = Playroom.audio && Playroom.audio.hasClip && Playroom.audio.hasClip('kid:space:' + cid);
   const artR = Math.min(cellW, slotH) * (showWords ? 0.28 : 0.34);
   const artY = showWords ? -slotH * 0.1 : 0;
   const rawArt = isCustom
    ? renderCustomPlanet(state.custom, artR * .92, 'seIconBuildClip', true, .62)
    : planetMiniSvg(cid, artR);
   const artHtml = unlocked ? rawArt : `<g opacity=".24">${rawArt}</g>`;
   const orderTag = (!isCustom && w && w.order)
    ? `<g transform="translate(${(-cellW / 2 + 18).toFixed(1)} ${(-slotH / 2 + 18).toFixed(1)})">
        <circle r="12" fill="${unlocked ? '#FFCF33' : '#405299'}"/>
        <text y="4.5" text-anchor="middle" font-size="12.5" font-weight="900" fill="${unlocked ? '#182357' : '#A9B8E8'}" style="font-family:inherit">${w.order}</text>
       </g>`
    : '';
   const micBadge = unlocked && hasKid
    ? `<g transform="translate(${(cellW / 2 - 18).toFixed(1)} ${(-slotH / 2 + 18).toFixed(1)})">
        <circle r="13" fill="#3FA34D" stroke="#fff" stroke-width="2"/>
        <g transform="scale(.48)">${micIconSvg(false)}</g>
       </g>`
    : (unlocked
       ? `<g transform="translate(${(cellW / 2 - 18).toFixed(1)} ${(-slotH / 2 + 18).toFixed(1)})">${STAR_SHAPE(10, '#FFCF33')}</g>`
       : '');
   const labelHtml = showWords && w
    ? `<text y="${(slotH / 2 - 14).toFixed(1)}" text-anchor="middle" font-size="${wide ? 15 : 13.5}" font-weight="800" fill="${unlocked ? '#FFF8DC' : '#7C8EC4'}" style="font-family:inherit">${escapeXml(w.name)}</text>`
    : '';

   ctx.G(
    stage,
    `<g data-act="card" data-id="${cid}" style="cursor:pointer">
     <rect x="${(-cellW / 2).toFixed(1)}" y="${(-slotH / 2).toFixed(1)}" width="${cellW.toFixed(1)}" height="${slotH.toFixed(1)}" rx="18" fill="${unlocked ? '#25367A' : '#18224D'}" stroke="${unlocked ? '#FFCF33' : '#495E9E'}" stroke-width="${unlocked ? 3.5 : 2.5}"${unlocked ? '' : ' stroke-dasharray="7 6"'}/>
     <g transform="translate(0 ${artY.toFixed(1)})">${artHtml}</g>
     ${orderTag}
     ${micBadge}
     ${labelHtml}
    </g>`,
    x,
    y
   );
  });

  /* Back button at bottom center */
  const by = bot - 48;
  ctx.G(
   stage,
   `<g data-act="back" transform="translate(0 ${by})" style="cursor:pointer">
    <rect x="-86" y="-32" width="172" height="64" rx="32" fill="#FFFFFF" stroke="#FFCF33" stroke-width="5"/>
    <path d="M-28 0H26M-10 -14L-28 0L-10 14" fill="none" stroke="#1D2B64" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>
   </g>`
  );

  modalLayer = ctx.G(stage, '');
  if(detailWorldId) renderDetailModal();
 }

 drawGrid();
 ctx.say('passport');

 ctx.setScreen({
  say: 'passport',
  down(p, id, target){
   const actEl = getAct(target);
   const act = actEl && actEl.getAttribute('data-act');
   if(act === 'closeDetail'){
    sound.pop();
    closeDetail();
    return;
   }
   if(act === 'nextFact' && detailWorldId){
    const w = WORLDS[detailWorldId];
    if(!w) return;
    if(Playroom.rewards && Playroom.rewards.cancel) Playroom.rewards.cancel();
    passportReward = null;
    const cur = (state.factIdx && state.factIdx[detailWorldId]) || 0;
    const next = (cur + 1) % w.facts.length;
    state.factIdx = state.factIdx || {};
    state.factIdx[detailWorldId] = next;
    saveState(state);
    sound.pop();
    renderDetailModal();
    speakSpaceFact(detailWorldId, next);
    return;
   }
   if(act === 'spaceJoke' && detailWorldId && Playroom.rewards){
    sound.pop();
    const rw = Playroom.rewards.pick('space', { forceKind: 'joke' });
    if(!rw) return;
    passportReward = { rw, revealed: rw.kind !== 'joke' };
    renderDetailModal();
    Playroom.rewards.play(rw, {
     force: true,
     onPunchline: () => {
      if(!detailWorldId || !passportReward || passportReward.rw !== rw) return;
      passportReward.revealed = true;
      renderDetailModal();
      ctx.burst(0, 60, ['#FFCF33', '#FF79B0', '#B57CFF', '#6BE675', '#fff'], 14);
     }
    });
    return;
   }
   if(act === 'kidMic' && detailWorldId){
    const kidKey = 'kid:space:' + detailWorldId;
    const recState = Playroom.audio && Playroom.audio.isKidRecording ? Playroom.audio.isKidRecording() : { active: false };
    if(recState.active && recState.key === kidKey){
     Playroom.audio.stopKidRecord(false);
     return;
    }
    micMessage = '';
    Playroom.audio.startKidRecord(kidKey, {
     maxMs: 10000,
     onStop: (saved) => {
      if(!ctx || mode !== 'passport') return;
      if(saved){
       sound.yay();
       ctx.burst(0, 0, ['#FFCF33', '#6BE675', '#FF79B0', '#fff'], 14);
       micMessage = 'Saved! Playing your voice!';
       renderDetailModal();
       Playroom.audio.playClip(kidKey, true);
      }else{
       renderDetailModal();
      }
     },
     onError: (reason) => {
      if(!ctx || mode !== 'passport') return;
      micMessage = reason === 'permission'
       ? 'Allow the microphone in Settings to record your voice.'
       : 'Recording needs HTTPS on this device.';
      renderDetailModal();
     }
    }).then(started => {
     if(started && ctx && mode === 'passport'){
      micMessage = 'Listening... tap Stop when done!';
      renderDetailModal();
     }
    });
    return;
   }
   if(act === 'kidPlay' && detailWorldId){
    const kidKey = 'kid:space:' + detailWorldId;
    if(Playroom.audio && Playroom.audio.playClip){
     Playroom.audio.playClip(kidKey, true);
     ctx.burst(84, 180, ['#FFCF33', '#6BE675', '#fff'], 8);
    }
    return;
   }
   if(act === 'kidClear' && detailWorldId){
    const kidKey = 'kid:space:' + detailWorldId;
    if(Playroom.audio && Playroom.audio.deleteClip){
     Playroom.audio.deleteClip(kidKey);
    }
    sound.plop();
    micMessage = '';
    renderDetailModal();
    return;
   }
   if(act === 'back'){
    if(Playroom.rewards && Playroom.rewards.cancel) Playroom.rewards.cancel();
    if(Playroom.audio && Playroom.audio.stopKidRecord) Playroom.audio.stopKidRecord(true);
    sound.pop();
    if(returnTo === 'map') goMap();
    else goMap();
    return;
   }
   if(act === 'card'){
    const cid = actEl.getAttribute('data-id');
    const isCustom = cid === 'custom';
    const unlocked = isCustom
     ? (Playroom.progress ? Playroom.progress.hasTreasure('space:custom') : !!state.customEdited)
     : !!state.stickers[cid];
    const w = WORLDS[cid];
    if(!unlocked){
     sound.plop();
     speakLine(isCustom
      ? 'Build your silly planet and tap Land Rocket!'
      : `Fly your rocket to ${w ? w.spoken : cid} to stamp your passport!`);
     return;
    }
    sound.ding();
    detailWorldId = cid;
    passportReward = null;
    micMessage = '';
    renderDetailModal();
    const kidKey = 'kid:space:' + cid;
    if(Playroom.audio && Playroom.audio.hasClip && Playroom.audio.hasClip(kidKey)){
     Playroom.audio.playClip(kidKey, true);
    }else if(w && w.facts){
     const fi = (state.factIdx && state.factIdx[cid]) || 0;
     speakSpaceFact(cid, fi);
    }
   }
  },
  layout: drawGrid,
  hint: () => null
 });
 ctx.idle();
}

function enterScene(id){
 clearSpaceToast();
 if(Playroom.rewards && Playroom.rewards.cancel) Playroom.rewards.cancel();
 switch(id){
  case 'mercury': enterMercury(); break;
  case 'venus': enterVenus(); break;
  case 'earth': enterEarth(); break;
  case 'moon': enterMoon(); break;
  case 'mars': enterMars(); break;
  case 'jupiter': enterJupiter(); break;
  case 'saturn': enterSaturn(); break;
  case 'uranus': enterUranus(); break;
  case 'neptune': enterNeptune(); break;
  case 'builder': enterBuilder(); break;
  case 'custom': enterCustomSurface(); break;
  case 'passport': enterPassport('map'); break;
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
 stopLoop();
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
