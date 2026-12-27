(function(){
'use strict';

const Playroom = window.Playroom = window.Playroom || {};
const BH = Playroom.bunnyHop = Playroom.bunnyHop || {};
const D = BH.data;
const A = BH.art;

const {
 TILE,
 GROUND_ROW,
 BUILDER_COLS,
 BUILDER_ROWS,
 LINES,
 WORLDS,
 LEVELS,
 createBlankCustomLevel,
 compileCustomLevel,
 loadState,
 saveState
} = D;

const {
 GAME_DEFS,
 STAR_SVG,
 bunnyRunnerSvg,
 rescueBirdSvg,
 carrotSvg,
 acornSvg,
 surpriseBoxSvg,
 powerBadgeSvg,
 invitationSvg,
 flowerSvg,
 burrowSvg,
 hedgehogSvg,
 crabSvg,
 beachBallSvg,
 bubbleSvg,
 snowballSvg,
 penguinSvg,
 bridgeSvg,
 finishGateSvg,
 partyCakeSvg,
 toolIconSvg,
 CARD_ICON_SVG
} = A;

function escapeXml(str){
 return String(str || '').replace(/[<>&'"]/g, c => ({
  '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;'
 }[c]));
}

function showWordLabels(){
 return Playroom.progress ? Playroom.progress.getWordLabels() : true;
}

function speakLine(text){
 if(text && Playroom.audio && Playroom.audio.sayText){
  Playroom.audio.sayText(text, true);
 }
}

function getAct(target){
 let el = target;
 while(el){
  if(el.getAttribute && el.getAttribute('data-act')) return el;
  el = el.parentNode;
 }
 return null;
}

/* ===== Synthesized Sound Effects ===== */
function sfx(){
 const a = Playroom.audio;
 const tone = a ? a.tone : () => {};
 const noise = a ? a.noise : () => {};
 const snd = a ? a.snd : {};
 return {
  pop: () => snd.pop && snd.pop(),
  plop: () => snd.plop && snd.plop(),
  yay: () => snd.yay && snd.yay(),
  hop: () => tone(310, .12, 'sine', .16, 0, 560),
  bigHop: () => tone(360, .18, 'triangle', .18, 0, 740),
  flowerBoing: () => {
   tone(260, .28, 'sine', .2, 0, 820);
   tone(520, .22, 'triangle', .1, .05, 980);
  },
  carrot: (combo = 0) => {
   const notes = [523, 587, 659, 784, 880, 1047];
   const f = notes[combo % notes.length];
   tone(f, .14, 'sine', .16, 0, f * 1.12);
  },
  acorn: () => {
   [659, 880, 1175, 1568].forEach((f, i) => tone(f, .24, 'triangle', .18, i * .07));
  },
  boxPop: () => {
   noise(.12, 1600, .15);
   tone(380, .18, 'square', .08, 0, 760);
   tone(760, .22, 'sine', .14, .08, 1140);
  },
  stomp: () => {
   tone(150, .18, 'triangle', .28, 0, 62);
   noise(.14, 340, .22);
  },
  hedgehogBoing: () => {
   tone(420, .15, 'sine', .16, 0, 760);
   tone(640, .12, 'triangle', .08, .06);
  },
  ballBoing: () => tone(290, .16, 'sine', .2, 0, 520),
  bubbleFloat: () => tone(520, .11, 'sine', .1, 0, 880),
  iceSlide: () => noise(.12, 2400, .06),
  birdRescue: () => {
   tone(980, .14, 'sine', .15, 0, 1380);
   tone(1120, .16, 'sine', .14, .14, 1560);
  },
  caveWarp: () => {
   tone(460, .16, 'sine', .14, 0, 260);
   tone(320, .22, 'triangle', .12, .12, 640);
  },
  inviteWin: () => {
   [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, .32, i % 2 ? 'sine' : 'triangle', .2, i * .09));
  },
  partyHorn: () => {
   tone(440, .26, 'sawtooth', .08, 0, 660);
   tone(660, .32, 'triangle', .16, .18, 880);
  },
  bridgeHelp: () => {
   tone(523, .14, 'triangle', .16, 0);
   tone(659, .14, 'triangle', .16, .1);
   tone(784, .22, 'sine', .18, .2);
  }
 };
}

/* ===== Active Game State ===== */
let ctx = null;
let state = null;
let sound = null;
let rafId = 0;
let tickFn = null;
let prevT = 0;
let sceneToken = 0;
let keyCleanup = null;

function stopLoop(){
 if(rafId){
  cancelAnimationFrame(rafId);
  rafId = 0;
 }
 tickFn = null;
 if(keyCleanup){
  keyCleanup();
  keyCleanup = null;
 }
}

function startLoop(fn){
 stopLoop();
 tickFn = fn;
 prevT = 0;
 const token = sceneToken;
 function step(ms){
  if(!ctx || token !== sceneToken || !tickFn) return;
  const t = ms / 1000;
  const dt = prevT ? Math.min(0.04, t - prevT) : 0.016;
  prevT = t;
  tickFn(dt, t);
  if(ctx && token === sceneToken && tickFn){
   rafId = requestAnimationFrame(step);
  }
 }
 rafId = requestAnimationFrame(step);
}

function worldAcornCount(worldId){
 const w = WORLDS[worldId];
 if(!w) return 0;
 return w.levels.reduce((sum, lid) => {
  const arr = state.acorns[lid] || [];
  return sum + arr.filter(Boolean).length;
 }, 0);
}

function worldCompleteCount(worldId){
 const w = WORLDS[worldId];
 if(!w) return 0;
 return w.levels.filter(lid => !!state.completed[lid]).length;
}

/* ===== SCENE 1: World & Level Hub ===== */
function goHub(){
 sceneToken++;
 stopLoop();
 ctx.clearAll();
 ctx.layers.tray.innerHTML = '';
 ctx.layers.cust.innerHTML = '';
 ctx.layers.stage.innerHTML = '';
 ctx.drawPips(null, 0);
 ctx.setNav('dashboard', ctx.goDashboard);
 ctx.setTheme('#88D8FF');

 ctx.setBackdrop((v, l) => {
  const top = -v.cy;
  const bot = v.H - v.cy;
  l.wall.innerHTML =
   `<rect x="${-v.W / 2 - 4}" y="${top - 4}" width="${v.W + 8}" height="${v.H + 8}" fill="url(#bhSkyMeadow)"/>` +
   `<circle cx="${-v.W * .34}" cy="${top + 110}" r="58" fill="#FFE66D" opacity=".9"/>` +
   `<ellipse cx="${-v.W * .25}" cy="${bot - 20}" rx="${v.W * .48}" ry="145" fill="#7FD978"/>` +
   `<ellipse cx="${v.W * .28}" cy="${bot - 10}" rx="${v.W * .5}" ry="155" fill="#5CC95B"/>`;
  l.counter.innerHTML = '';
 });

 function draw(){
  const v = ctx.view;
  const top = -v.cy;
  const bot = v.H - v.cy;
  const wide = v.W >= 880;
  const stage = ctx.layers.stage;
  stage.innerHTML = '';

  /* Title */
  const titleY = top + (wide ? 66 : 92);
  ctx.G(
   stage,
   `<text text-anchor="middle" font-size="${wide ? 50 : 42}" font-weight="900" fill="#2A4678" style="font-family:inherit">Bunny Hop Adventure</text>
    <text y="${wide ? 30 : 28}" text-anchor="middle" font-size="18" font-weight="800" fill="#4E6B99" style="font-family:inherit">${showWordLabels() ? "FIND BEAR'S PARTY INVITATIONS!" : ''}</text>`,
   0,
   titleY
  );

  /* Mode Toggle Pill (Easy vs Explorer) + Build My Level button */
  const ctrlY = titleY + (wide ? 68 : 74);
  const easyOn = state.mode === 'easy';
  ctx.G(
   stage,
   `<g data-act="modeEasy" transform="translate(-186 0)" style="cursor:pointer">
     <rect x="-86" y="-26" width="172" height="52" rx="26" fill="${easyOn ? '#3FA34D' : '#FFFFFF'}" stroke="${easyOn ? '#FFE680' : '#8BA6CC'}" stroke-width="4"/>
     <text y="7" text-anchor="middle" font-size="17" font-weight="900" fill="${easyOn ? '#FFFFFF' : '#34508F'}" style="font-family:inherit">EASY RUN</text>
    </g>
    <g data-act="modeExplorer" transform="translate(0 0)" style="cursor:pointer">
     <rect x="-88" y="-26" width="176" height="52" rx="26" fill="${!easyOn ? '#4B6BD6' : '#FFFFFF'}" stroke="${!easyOn ? '#FFE680' : '#8BA6CC'}" stroke-width="4"/>
     <text y="7" text-anchor="middle" font-size="17" font-weight="900" fill="${!easyOn ? '#FFFFFF' : '#34508F'}" style="font-family:inherit">EXPLORER</text>
    </g>
    <g data-act="builder" transform="translate(194 0)" style="cursor:pointer">
     <rect x="-98" y="-26" width="196" height="52" rx="26" fill="#FFCF33" stroke="#FFFFFF" stroke-width="4"/>
     <text y="7" text-anchor="middle" font-size="17" font-weight="900" fill="#2A4678" style="font-family:inherit">BUILD LEVEL!</text>
    </g>`,
   0,
   ctrlY
  );

  /* 3 World Cards */
  const worldList = ['meadow', 'beach', 'snow'];
  const areaTop = ctrlY + 54;
  const areaBot = bot - 36;
  const gap = wide ? 26 : 18;
  const cardW = wide ? Math.min(315, (v.W - 96 - gap * 2) / 3) : Math.min(620, v.W - 64);
  const cardH = wide ? Math.min(380, areaBot - areaTop - 20) : Math.min(200, (areaBot - areaTop - gap * 2) / 3);
  const centerY = (areaTop + areaBot) / 2;

  worldList.forEach((wId, idx) => {
   const w = WORLDS[wId];
   const x = wide ? (idx - 1) * (cardW + gap) : 0;
   const y = wide ? centerY : (areaTop + cardH / 2 + idx * (cardH + gap));
   const acN = worldAcornCount(wId);
   const compN = worldCompleteCount(wId);
   const partyUnlocked = compN >= 3 || !!state.parties[wId];

   const lvlBtns = w.levels.map((lid, li) => {
    const done = !!state.completed[lid];
    const acArr = state.acorns[lid] || [false, false, false];
    const bx = wide ? (li - 1) * (cardW * 0.29) : (cardW * 0.08 + li * 82);
    const by = wide ? (cardH * 0.24) : 14;
    const dots = [0, 1, 2].map(di =>
     `<circle cx="${(di - 1) * 14}" cy="24" r="5" fill="${acArr[di] ? '#FFCF33' : '#C8D4E3'}" stroke="${acArr[di] ? '#B87A00' : 'none'}" stroke-width="1.5"/>`
    ).join('');
    return `<g data-act="playLevel" data-id="${lid}" transform="translate(${bx.toFixed(1)} ${by.toFixed(1)})" style="cursor:pointer">
     <rect x="-34" y="-34" width="68" height="68" rx="18" fill="${done ? '#3FA34D' : w.accent}" stroke="#FFFFFF" stroke-width="4"/>
     <text y="6" text-anchor="middle" font-size="26" font-weight="900" fill="#FFFFFF" style="font-family:inherit">${li + 1}</text>
     ${done ? `<g transform="translate(22 -22)">${STAR_SVG(10, '#FFE047')}</g>` : ''}
     ${dots}
    </g>`;
   }).join('');

   const partyBadge = partyUnlocked
    ? `<g data-act="party" data-world="${wId}" transform="translate(${wide ? cardW / 2 - 42 : -cardW / 2 + 56} ${wide ? -cardH / 2 + 40 : cardH / 2 - 32})" style="cursor:pointer" class="pulse">
        <circle r="24" fill="#FF79B0" stroke="#FFFFFF" stroke-width="3.5"/>
        <path d="M-12 6L-14 -8L-5 0L0 -12L5 0L14 -8L12 6Z" fill="#FFCF33"/>
       </g>`
    : '';

   const artX = wide ? 0 : (-cardW / 2 + 104);
   const artY = wide ? -cardH * 0.14 : -8;
   const titleX = wide ? 0 : (-cardW / 2 + 258);
   const titleTextY = wide ? -cardH * 0.36 : -40;

   const heroArt = wId === 'meadow'
    ? `<g transform="scale(.95)">${flowerSvg(0, false)}</g><g transform="translate(52 -8) scale(.72)">${bunnyRunnerSvg({ air: true })}</g>`
    : wId === 'beach'
     ? `<g transform="translate(-32 8) scale(.9)">${crabSvg(true)}</g><g transform="translate(36 -8) scale(.85)">${beachBallSvg(15)}</g>`
     : `<g transform="translate(-26 8) scale(.95)">${penguinSvg(true)}</g><g transform="translate(36 8) scale(.9)">${snowballSvg(20, 0)}</g>`;

   ctx.G(
    stage,
    `<g>
     <rect x="${(-cardW / 2).toFixed(1)}" y="${(-cardH / 2 + 8).toFixed(1)}" width="${cardW}" height="${cardH}" rx="28" fill="#1E3266" opacity=".2"/>
     <rect x="${(-cardW / 2).toFixed(1)}" y="${(-cardH / 2).toFixed(1)}" width="${cardW}" height="${cardH}" rx="28" fill="#FFFFFF" stroke="${w.accent}" stroke-width="5"/>
     <rect x="${(-cardW / 2 + 12).toFixed(1)}" y="${(-cardH / 2 + 12).toFixed(1)}" width="${cardW - 24}" height="${cardH - 24}" rx="20" fill="${w.cardBg}"/>
     <text x="${titleX}" y="${titleTextY}" text-anchor="middle" font-size="${wide ? 28 : 26}" font-weight="900" fill="#2A4678" style="font-family:inherit">${w.name}</text>
     <g transform="translate(${wide ? -22 : (-cardW / 2 + 236)} ${wide ? (cardH * 0.41).toFixed(1) : 6})">
      <g transform="scale(.56)">${acornSvg(true)}</g>
      <text x="26" y="7" font-size="18" font-weight="900" fill="#7A4C1E" style="font-family:inherit">${acN}/9</text>
     </g>
     <g transform="translate(${artX} ${artY})">${heroArt}</g>
     ${lvlBtns}
     ${partyBadge}
    </g>`,
    x,
    y
   );
  });
 }

 draw();
 ctx.say('home');

 ctx.setScreen({
  say: 'home',
  down(p, id, target){
   const actEl = getAct(target);
   const act = actEl && actEl.getAttribute('data-act');
   if(act === 'modeEasy'){
    state.mode = 'easy';
    saveState(state);
    sound.pop();
    draw();
    return;
   }
   if(act === 'modeExplorer'){
    state.mode = 'explorer';
    saveState(state);
    sound.pop();
    draw();
    return;
   }
   if(act === 'builder'){
    sound.pop();
    enterBuilder(0);
    return;
   }
   if(act === 'party'){
    sound.partyHorn();
    enterParty(actEl.getAttribute('data-world') || 'meadow');
    return;
   }
   if(act === 'playLevel'){
    const lid = actEl.getAttribute('data-id');
    const lvl = LEVELS[lid];
    if(lvl){
     sound.pop();
     enterLevel(lvl);
    }
   }
  },
  layout: draw,
  hint: () => null
 });
 ctx.idle();
}

/* ===== SCENE 2: Playable Platformer (9 Levels + Custom Levels + Secret Caves!) ===== */
function enterLevel(levelDef, opts = {}){
 sceneToken++;
 stopLoop();
 ctx.clearAll();
 ctx.layers.tray.innerHTML = '';
 ctx.layers.cust.innerHTML = '';
 ctx.layers.stage.innerHTML = '';
 ctx.drawPips(null, 0);

 const isCustom = !!levelDef.isCustom;
 const world = WORLDS[levelDef.world] || WORLDS.meadow;
 const tuning = Playroom.progress && Playroom.progress.getBunnyHopTuning
  ? Playroom.progress.getBunnyHopTuning()
  : { speed: 1.0, jump: 1.0 };

 ctx.setNav('home', () => isCustom ? enterBuilder(opts.customSlot || 0) : goHub());
 ctx.setTheme(world.accent);

 /* Clone mutable runtime state from level definition */
 const groundSegs = (levelDef.ground || []).map(g => ({
  x: g.x * TILE, y: g.y * TILE, w: g.w * TILE, h: (g.h || 3) * TILE, ice: !!g.ice
 }));
 const platSegs = (levelDef.platforms || []).map(p => ({
  x: p.x * TILE, y: p.y * TILE, w: p.w * TILE, h: 20, ice: !!p.ice, bridge: !!p.bridge
 }));
 const flowers = (levelDef.flowers || []).map(f => ({
  x: f.x * TILE, y: f.y * TILE, squish: 0, helper: !!f.helper
 }));
 const hedgehogs = (levelDef.hedgehogs || []).map(h => ({
  x: h.x * TILE, y: h.y * TILE, xMin: h.xMin * TILE, xMax: h.xMax * TILE, dir: 1, awake: 0, gone: false
 }));
 const burrows = (levelDef.burrows || []).map(b => ({
  x: b.x * TILE, y: b.y * TILE, caveId: b.caveId
 }));
 const crabs = (levelDef.crabs || []).map(c => ({
  x: c.x * TILE, y: c.y * TILE, cd: 1.6 + Math.random() * 1.4, claw: 0
 }));
 const beachBalls = [];
 const bubblesCols = (levelDef.bubbles || []).map(b => ({
  x: b.x * TILE, yBot: b.yBot * TILE, yTop: b.yTop * TILE, phase: Math.random() * 6.28
 }));
 const snowballs = (levelDef.snowballs || []).map(sb => ({
  x: sb.x * TILE, y: sb.y * TILE, r: 20, vx: 0, rot: 0, gone: false
 }));
 const boxes = (levelDef.boxes || []).map(bx => ({
  x: bx.x * TILE, y: bx.y * TILE, power: bx.power || 'balloon', opened: false
 }));
 const savedAcorns = (!isCustom && state.acorns[levelDef.id]) ? state.acorns[levelDef.id] : [false, false, false];
 const acorns = (levelDef.acorns || []).map((ac, i) => ({
  idx: i, x: ac.x * TILE, y: ac.y * TILE, inCave: ac.inCave || null, got: !!savedAcorns[i]
 }));
 const carrots = (levelDef.carrots || []).map(([cx, cy]) => ({
  x: cx * TILE, y: cy * TILE, got: false
 }));
 const finishX = (levelDef.finishX || 40) * TILE;
 const finishY = (GROUND_ROW - 1) * TILE;

 /* Penguin buddy in Snow world */
 let penguin = levelDef.penguin
  ? { x: levelDef.penguin.x * TILE, y: levelDef.penguin.y * TILE, vy: 0, happy: 0 }
  : null;

 /* Bunny physics state */
 const bunny = {
  x: 2.2 * TILE,
  y: (GROUND_ROW - 1) * TILE,
  vx: 0,
  vy: 0,
  facing: 1,
  onGround: false,
  onIce: false,
  coyote: 0,
  jumpBuf: 0,
  holdJump: false,
  holdT: 0,
  step: 0,
  power: null,
  powerT: 0,
  waitingEdge: false
 };
 let lastSafe = { x: bunny.x, y: bunny.y };
 let rescuing = false;
 let fallX = -9999;
 let fallCount = 0;
 let rescueT = 0;
 let rescueFrom = { x: 0, y: 0 };
 let finished = false;
 let carrotCount = 0;
 let carrotCombo = 0;
 let camX = ctx.view.W / 2; // distance from the screen centre, so W / 2 puts the level start at the left edge
 let activeCave = null; // { id, returnX, returnY, carrots, acornPos, acornGot, acornIdx }
 let iceCd = 0;
 let bubbleCd = 0;
 let mode = state.mode || 'easy';

 /* Multi-touch & keyboard input state */
 const pointerRoles = new Map(); // pointerId -> 'left' | 'right' | 'jump'
 const keys = { left: false, right: false, jump: false };
 let jumpJustPressed = false;

 function isLeftHeld(){
  if(keys.left) return true;
  for(const role of pointerRoles.values()) if(role === 'left') return true;
  return false;
 }
 function isRightHeld(){
  if(keys.right) return true;
  for(const role of pointerRoles.values()) if(role === 'right') return true;
  return false;
 }
 function isJumpHeld(){
  if(keys.jump) return true;
  for(const role of pointerRoles.values()) if(role === 'jump') return true;
  return false;
 }

 const onKeyDown = e => {
  if(e.code === 'ArrowLeft' || e.code === 'KeyA') keys.left = true;
  if(e.code === 'ArrowRight' || e.code === 'KeyD') keys.right = true;
  if(e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW'){
   e.preventDefault();
   if(!keys.jump) jumpJustPressed = true;
   keys.jump = true;
  }
  if((e.code === 'ArrowDown' || e.code === 'KeyS') && !activeCave){
   tryEnterNearbyBurrow();
  }
 };
 const onKeyUp = e => {
  if(e.code === 'ArrowLeft' || e.code === 'KeyA') keys.left = false;
  if(e.code === 'ArrowRight' || e.code === 'KeyD') keys.right = false;
  if(e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') keys.jump = false;
 };
 addEventListener('keydown', onKeyDown);
 addEventListener('keyup', onKeyUp);
 keyCleanup = () => {
  removeEventListener('keydown', onKeyDown);
  removeEventListener('keyup', onKeyUp);
 };

 /* Layers */
 const stage = ctx.layers.stage;
 const worldG = ctx.G(stage, '');
 const groundG = ctx.G(worldG, '');
 const decorG = ctx.G(worldG, '');
 const dynG = ctx.G(worldG, '');
 const bunnyG = ctx.G(worldG, '');
 const birdG = ctx.G(worldG, '');
 const hudG = ctx.G(stage, '');
 const ctrlG = ctx.G(stage, '');
 const modalG = ctx.G(stage, '');

 function drawBackdrop(){
  ctx.setBackdrop((v, l) => {
   const top = -v.cy;
   const bot = v.H - v.cy;
   if(activeCave){
    l.wall.innerHTML = `<rect x="${-v.W / 2 - 4}" y="${top - 4}" width="${v.W + 8}" height="${v.H + 8}" fill="url(#bhSkyCave)"/>`;
    l.counter.innerHTML = '';
    return;
   }
   l.wall.innerHTML =
    `<rect x="${-v.W / 2 - 4}" y="${top - 4}" width="${v.W + 8}" height="${v.H + 8}" fill="url(#${world.skyGrad})"/>` +
    `<circle cx="${v.W * .3}" cy="${top + 110}" r="54" fill="#FFE66D" opacity=".88"/>` +
    `<ellipse cx="${-v.W * .25}" cy="${bot - 80}" rx="${v.W * .48}" ry="165" fill="${world.hillColor}" opacity=".75"/>` +
    `<ellipse cx="${v.W * .28}" cy="${bot - 60}" rx="${v.W * .5}" ry="175" fill="${world.hillColor}" opacity=".9"/>`;
   l.counter.innerHTML = '';
  });
 }

 function drawStaticWorld(){
  groundG.innerHTML = '';
  decorG.innerHTML = '';
  if(activeCave){
   /* Cozy underground secret carrot cave */
   groundG.innerHTML =
    `<rect x="0" y="${7 * TILE}" width="${15 * TILE}" height="${4 * TILE}" fill="#593B2A"/>` +
    `<rect x="0" y="${7 * TILE}" width="${15 * TILE}" height="18" rx="6" fill="#8C6245"/>` +
    `<rect x="0" y="${1 * TILE}" width="${15 * TILE}" height="${1.2 * TILE}" fill="#472D20"/>`;
   /* Exit ladder on left */
   decorG.innerHTML =
    `<g data-act="exitCave" transform="translate(${1.6 * TILE} ${7 * TILE})" style="cursor:pointer">
     <rect x="-18" y="-220" width="8" height="220" rx="4" fill="#C98A4B"/>
     <rect x="10" y="-220" width="8" height="220" rx="4" fill="#C98A4B"/>
     ${[0, 1, 2, 3, 4, 5].map(i => `<rect x="-16" y="${-200 + i * 34}" width="32" height="7" rx="3" fill="#E6B26E"/>`).join('')}
     <g transform="translate(0 -248)" class="bob"><circle r="16" fill="#FFCF33" stroke="#fff" stroke-width="2.5"/><path d="M0 7V-5M-6 0L0 -6L6 0" stroke="#34508F" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g>
    </g>`;
   return;
  }

  let gHtml = '';
  groundSegs.forEach(g => {
   gHtml += `<rect x="${g.x}" y="${g.y}" width="${g.w}" height="${g.h}" rx="10" fill="${world.groundFill}"/>`;
   gHtml += `<rect x="${g.x}" y="${g.y}" width="${g.w}" height="22" rx="8" fill="${g.ice ? 'url(#bhIceGrad)' : world.groundTop}"/>`;
   if(g.ice){
    gHtml += `<path d="M${g.x + 12} ${g.y + 8}H${g.x + g.w - 12}" stroke="#FFFFFF" stroke-width="4" stroke-linecap="round" opacity=".75"/>`;
   }
  });
  platSegs.forEach(p => {
   if(p.bridge){
    gHtml += `<g transform="translate(${p.x} ${p.y})">${bridgeSvg(p.w)}</g>`;
   }else{
    gHtml += `<rect x="${p.x}" y="${p.y}" width="${p.w}" height="22" rx="10" fill="${world.groundFill}"/>`;
    gHtml += `<rect x="${p.x}" y="${p.y}" width="${p.w}" height="12" rx="6" fill="${p.ice ? 'url(#bhIceGrad)' : world.groundTop}"/>`;
   }
  });
  groundG.innerHTML = gHtml;

  let dHtml = '';
  burrows.forEach((b, i) => {
   dHtml += `<g data-act="burrow" data-idx="${i}" transform="translate(${b.x} ${b.y})" style="cursor:pointer">${burrowSvg()}</g>`;
  });
  dHtml += `<g transform="translate(${finishX} ${finishY})">${finishGateSvg()}</g>`;
  decorG.innerHTML = dHtml;
 }

 function drawHud(){
  const v = ctx.view;
  const top = -v.cy;
  hudG.innerHTML = '';

  /* Acorn slots + Carrot counter pill */
  const acHtml = [0, 1, 2].map(i =>
   `<g transform="translate(${-84 + i * 38} 0) scale(.56)">${acornSvg(!!(acorns[i] && acorns[i].got))}</g>`
  ).join('');
  ctx.G(
   hudG,
   `<rect x="-126" y="-26" width="252" height="52" rx="26" fill="#FFFFFF" fill-opacity=".92" stroke="${world.accent}" stroke-width="4"/>
    ${acHtml}
    <line x1="22" y1="-15" x2="22" y2="15" stroke="#D5DFEB" stroke-width="2.5"/>
    <g transform="translate(52 0) scale(.56)">${carrotSvg()}</g>
    <text x="92" y="8" text-anchor="middle" font-size="22" font-weight="900" fill="#2A4678" style="font-family:inherit">${carrotCount}</text>`,
   0,
   top + 48
  );

  /* Active power-up badge */
  if(bunny.power && bunny.powerT > 0){
   ctx.G(
    hudG,
    `<rect x="-56" y="-20" width="112" height="40" rx="20" fill="#2A4678" stroke="#FFCF33" stroke-width="3"/>
     <g transform="translate(-26 0)">${powerBadgeSvg(bunny.power)}</g>
     <text x="20" y="7" text-anchor="middle" font-size="18" font-weight="900" fill="#FFE680" style="font-family:inherit">${Math.ceil(bunny.powerT)}s</text>`,
    0,
    top + 104
   );
  }

  /* Controls for Explorer Mode (or simple mode pill) */
  ctrlG.innerHTML = '';
  if(mode === 'explorer'){
   const by = v.H - v.cy - 84;
   ctx.G(
    ctrlG,
    `<g data-act="btnLeft" transform="translate(${(-v.W / 2 + 78).toFixed(1)} ${by})">
      <circle r="54" fill="#FFFFFF" fill-opacity=".86" stroke="#34508F" stroke-width="5"/>
      <path d="M12 -20L-14 0L12 20" fill="none" stroke="#34508F" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>
     </g>
     <g data-act="btnRight" transform="translate(${(-v.W / 2 + 202).toFixed(1)} ${by})">
      <circle r="54" fill="#FFFFFF" fill-opacity=".86" stroke="#34508F" stroke-width="5"/>
      <path d="M-12 -20L14 0L-12 20" fill="none" stroke="#34508F" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>
     </g>
     <g data-act="btnJump" transform="translate(${(v.W / 2 - 92).toFixed(1)} ${by})">
      <circle r="60" fill="#FFCF33" fill-opacity=".95" stroke="#FFFFFF" stroke-width="5"/>
      <path d="M-20 12L0 -18L20 12" fill="none" stroke="#2A4678" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>
     </g>`
   );
  }
 }

 function findFloorBelow(x, y, maxDrop = 160){
  const list = activeCave
   ? [{ x: 0, y: 7 * TILE, w: 15 * TILE, ice: false }]
   : groundSegs.concat(platSegs);
  let best = null;
  for(const s of list){
   if(x + 14 > s.x && x - 14 < s.x + s.w){
    if(s.y >= y - 14 && s.y <= y + maxDrop){
     if(!best || s.y < best.y) best = s;
    }
   }
  }
  return best;
 }

 function isGapAhead(x, y){
  if(activeCave) return false;
  /* Look 44px ahead for ground at roughly same level or lower; if none, check if gap is > 72px */
  const near = findFloorBelow(x + 44, y, 240);
  if(near) return false;
  const far = findFloorBelow(x + 92, y, 240);
  return !far;
 }

 function isWallAhead(x, y){
  if(activeCave) return x > 14 * TILE;
  for(const g of groundSegs){
   if(x + 22 >= g.x && x + 22 <= g.x + 28 && y > g.y + 12 && y - 48 < g.y + g.h){
    return g;
   }
  }
  return null;
 }

 function tryEnterNearbyBurrow(){
  if(activeCave) return false;
  const b = burrows.find(br => Math.abs(bunny.x - br.x) < 58 && Math.abs(bunny.y - br.y) < 42);
  if(!b) return false;
  const caveDef = levelDef.caves && levelDef.caves[b.caveId];
  if(!caveDef) return false;
  sound.caveWarp();
  ctx.say('cave', true);
  activeCave = {
   id: b.caveId,
   returnX: b.x,
   returnY: b.y,
   carrots: (caveDef.carrots || []).map(([cx, cy]) => ({ x: cx * TILE, y: cy * TILE, got: false })),
   acornPos: caveDef.acornPos ? [caveDef.acornPos[0] * TILE, caveDef.acornPos[1] * TILE] : null,
   acornIdx: caveDef.acornIdx !== undefined ? caveDef.acornIdx : 0
  };
  bunny.x = 2.8 * TILE;
  bunny.y = 7 * TILE;
  bunny.vx = 0;
  bunny.vy = 0;
  drawBackdrop();
  drawStaticWorld();
  return true;
 }

 function exitCave(){
  if(!activeCave) return;
  sound.caveWarp();
  bunny.x = activeCave.returnX + 54;
  bunny.y = activeCave.returnY;
  bunny.vx = 0;
  bunny.vy = -260;
  activeCave = null;
  drawBackdrop();
  drawStaticWorld();
 }

 function collectAcorn(acIdx, wx, wy){
  const ac = acorns[acIdx];
  if(!ac || ac.got) return;
  ac.got = true;
  sound.acorn();
  ctx.say('acorn');
  const scrX = wx + (-camX);
  ctx.burst(scrX, wy + worldOriginY, ['#FFCF33', '#FFF8BA', '#FFFFFF'], 14);
  if(penguin) penguin.happy = 1.2;
  if(!isCustom){
   state.acorns[levelDef.id] = acorns.map(a => !!a.got);
   saveState(state);
  }
  drawHud();
 }

 function finishLevel(){
  if(finished) return;
  finished = true;
  sound.inviteWin();
  ctx.say('invite', true);
  if(!isCustom){
   state.completed[levelDef.id] = true;
   state.acorns[levelDef.id] = acorns.map(a => !!a.got);
   const w = WORLDS[levelDef.world];
   if(w && w.levels.every(lid => state.completed[lid])){
    state.parties[w.id] = true;
   }
   saveState(state);
   if(Playroom.progress && Playroom.progress.syncFromSaves) Playroom.progress.syncFromSaves();
  }
  ctx.burst(0, -40, ['#FFCF33', '#FF79B0', '#6BE675', '#6EC4FF', '#FFFFFF'], 26);

  const w = WORLDS[levelDef.world];
  const isLastInWorld = !isCustom && w && levelDef.num === 3;
  const nextLid = !isCustom && w && levelDef.num < 3 ? w.levels[levelDef.num] : null;
  const acGot = acorns.filter(a => a.got).length;

  const btnPrimary = isCustom
   ? { act: 'editCustom', label: 'EDIT', bg: '#8F5BC9' }
   : isLastInWorld
    ? { act: 'goParty', label: 'PARTY!', bg: '#FF79B0' }
    : { act: 'nextLevel', label: 'NEXT', bg: '#3FA34D' };

  modalG.innerHTML =
   `<g>
    <rect x="-1500" y="-1200" width="3000" height="2400" fill="#132245" opacity=".46"/>
    <g transform="translate(0 -12)" class="pop">
     <rect x="-220" y="-170" width="440" height="340" rx="34" fill="#FFFDF5" stroke="#FFCF33" stroke-width="6"/>
     <g transform="translate(0 -92)">${invitationSvg(1.25)}</g>
     <text y="-6" text-anchor="middle" font-size="30" font-weight="900" fill="#2A4678" style="font-family:inherit">INVITATION FOUND!</text>
     <g transform="translate(0 38)">
      ${[0, 1, 2].map(i => `<g transform="translate(${(i - 1) * 52} 0) scale(.78)">${acornSvg(!!(acorns[i] && acorns[i].got))}</g>`).join('')}
     </g>
     <text y="78" text-anchor="middle" font-size="16" font-weight="800" fill="#5A729E" style="font-family:inherit">${acGot} / 3 ACORNS  \u2022  ${carrotCount} CARROTS</text>
     <g transform="translate(0 124)">
      <g data-act="${btnPrimary.act}" transform="translate(-88 0)" style="cursor:pointer">
       <rect x="-74" y="-26" width="148" height="52" rx="26" fill="${btnPrimary.bg}" stroke="#fff" stroke-width="3.5"/>
       <text y="7" text-anchor="middle" font-size="19" font-weight="900" fill="#fff" style="font-family:inherit">${btnPrimary.label}</text>
      </g>
      <g data-act="goHub" transform="translate(88 0)" style="cursor:pointer">
       <rect x="-74" y="-26" width="148" height="52" rx="26" fill="#4B6BD6" stroke="#fff" stroke-width="3.5"/>
       <text y="7" text-anchor="middle" font-size="19" font-weight="900" fill="#fff" style="font-family:inherit">${isCustom ? 'WORLDS' : 'WORLDS'}</text>
      </g>
     </g>
    </g>
   </g>`;
  modalG._nextLid = nextLid;
 }

 /* Bunny sits about a third of the way across, so the path ahead is visible */
 function levelCam(v){
  const maxCamX = Math.max(0, levelDef.length * TILE - v.W);
  return ctx.clamp(bunny.x - v.W * 0.32, 0, maxCamX) + v.W / 2;
 }

 /* After three falls in one place, the bird sets Bunny down on the far side */
 function nextSafeAfter(x){
  const next = groundSegs.filter(g => g.x > x - TILE / 2).sort((a, b) => a.x - b.x || a.y - b.y)[0];
  return next ? { x: next.x + Math.min(next.w / 2, 60), y: next.y } : null;
 }

 let worldOriginY = 0;
 function computeLayout(){
  const v = ctx.view;
  const groundScreenY = v.H - v.cy - (mode === 'explorer' ? 185 : 132);
  worldOriginY = groundScreenY - (GROUND_ROW - 1) * TILE;
  drawBackdrop();
  drawStaticWorld();
  drawHud();
 }

 computeLayout();
 ctx.say(isCustom ? 'builder' : levelDef.world);
 if(opts.helperAdded){
  ctx.later(() => {
   sound.bridgeHelp();
   ctx.say('bridge_help', true);
  }, 600);
 }

 const GRAVITY = 1380;

 startLoop((dt, t) => {
  if(finished){
   return;
  }
  const v = ctx.view;
  const runSpeed = 235 * tuning.speed * (bunny.onIce ? 1.35 : 1) * (bunny.power === 'cape' && bunny.vy > 0 && bunny.holdJump ? 1.25 : 1);
  const jumpVel = 560 * tuning.jump;

  /* Rescue bird flies Bunny kindly back to lastSafe */
  if(rescuing){
   rescueT += dt;
   const u = Math.min(1, rescueT / 0.95);
   const ease = 1 - Math.pow(1 - u, 3);
   bunny.x = rescueFrom.x + (lastSafe.x - rescueFrom.x) * ease;
   bunny.y = rescueFrom.y + (lastSafe.y - rescueFrom.y) * ease - Math.sin(u * Math.PI) * 140;
   birdG.innerHTML = `<g transform="translate(${bunny.x.toFixed(1)} ${(bunny.y - 68).toFixed(1)})">${rescueBirdSvg(t * 22)}</g>`;
   bunnyG.innerHTML = `<g transform="translate(${bunny.x.toFixed(1)} ${bunny.y.toFixed(1)})">${bunnyRunnerSvg({ power: bunny.power, air: true, facing: bunny.facing })}</g>`;
   if(u >= 1){
    rescuing = false;
    birdG.innerHTML = '';
    bunny.vx = 0;
    bunny.vy = 0;
    bunny.onGround = true;
   }
   camX += (levelCam(v) - camX) * Math.min(1, dt * 6);
   ctx.put(worldG, -camX, worldOriginY);
   return;
  }

  /* Power-up timer */
  if(bunny.power){
   bunny.powerT -= dt;
   if(bunny.powerT <= 0){
    bunny.power = null;
    bunny.powerT = 0;
    drawHud();
   }else if(Math.floor(bunny.powerT + dt) !== Math.floor(bunny.powerT)){
    drawHud();
   }
  }

  /* Input handling */
  const holdingJump = isJumpHeld();
  bunny.holdJump = holdingJump;
  if(jumpJustPressed){
   bunny.jumpBuf = 0.16;
   jumpJustPressed = false;
  }
  if(bunny.jumpBuf > 0) bunny.jumpBuf -= dt;
  if(bunny.coyote > 0) bunny.coyote -= dt;

  /* Horizontal motion */
  bunny.waitingEdge = false;
  if(mode === 'easy'){
   if(activeCave){
    if(bunny.x > 13.5 * TILE) bunny.facing = -1;
    else if(bunny.x < 1.8 * TILE){ exitCave(); return; }
    bunny.vx = bunny.facing * runSpeed * 0.85;
   }else{
    if(bunny.onGround && isGapAhead(bunny.x, bunny.y) && bunny.jumpBuf <= 0){
     bunny.vx = 0;
     bunny.waitingEdge = true;
    }else{
     const wall = isWallAhead(bunny.x, bunny.y);
     if(wall && bunny.onGround){
      bunny.vy = -jumpVel * 0.92;
      bunny.onGround = false;
      sound.hop();
     }
     bunny.vx = runSpeed;
     bunny.facing = 1;
    }
   }
  }else{
   let dir = 0;
   if(isLeftHeld()) dir -= 1;
   if(isRightHeld()) dir += 1;
   if(dir !== 0){
    bunny.facing = dir;
    const accel = bunny.onIce ? 4.5 : 14;
    bunny.vx += (dir * runSpeed - bunny.vx) * Math.min(1, dt * accel);
   }else{
    const drag = bunny.onIce ? 0.25 : 0.002;
    bunny.vx *= Math.pow(drag, dt);
    if(Math.abs(bunny.vx) < 4) bunny.vx = 0;
   }
  }

  /* Jump trigger (coyote time + jump buffer) */
  if(bunny.jumpBuf > 0 && bunny.coyote > 0){
   bunny.vy = -jumpVel;
   bunny.onGround = false;
   bunny.coyote = 0;
   bunny.jumpBuf = 0;
   bunny.holdT = 0.24;
   sound.hop();
  }

  /* Vertical physics + power-up float/glide */
  let effGrav = GRAVITY;
  if(bunny.power === 'balloon'){
   if(holdingJump){
    bunny.vy += (-210 - bunny.vy) * Math.min(1, dt * 6);
    effGrav = 0;
   }else if(bunny.vy > 125){
    bunny.vy = 125;
   }
  }else if(bunny.power === 'cape' && holdingJump && bunny.vy > 0){
   effGrav = GRAVITY * 0.25;
   if(bunny.vy > 110) bunny.vy = 110;
  }else if(holdingJump && bunny.vy < 0 && bunny.holdT > 0){
   bunny.holdT -= dt;
   effGrav = GRAVITY * 0.48;
  }
  bunny.vy += effGrav * dt;

  const prevY = bunny.y;
  bunny.x = Math.max(0.6 * TILE, bunny.x + bunny.vx * dt);
  if(activeCave) bunny.x = Math.min(14.2 * TILE, bunny.x);
  bunny.y += bunny.vy * dt;

  /* Floor & platform collision */
  let landed = false;
  bunny.onIce = false;
  const checkSegs = activeCave
   ? [{ x: 0, y: 7 * TILE, w: 15 * TILE, ice: false }]
   : groundSegs.concat(platSegs);
  if(bunny.vy >= 0){
   for(const s of checkSegs){
    if(bunny.x + 16 > s.x && bunny.x - 16 < s.x + s.w){
     if(prevY <= s.y + 16 && bunny.y >= s.y){
      bunny.y = s.y;
      if(!bunny.onGround && bunny.power === 'giant' && bunny.vy > 220){
       sound.stomp();
       ctx.burst(bunny.x - camX, bunny.y + worldOriginY, ['#FFE680', '#D9A66C', '#FFFFFF'], 10);
      }
      bunny.vy = 0;
      bunny.onGround = true;
      bunny.onIce = !!s.ice;
      bunny.coyote = 0.14;
      landed = true;
      if(!activeCave && bunny.x > s.x + 28 && bunny.x < s.x + s.w - 28){
       lastSafe = { x: bunny.x, y: bunny.y };
      }
      break;
     }
    }
   }
  }

  /* Snowball stand-on-top collision */
  if(!activeCave && bunny.vy >= 0){
   for(const sb of snowballs){
    if(sb.gone) continue;
    if(Math.abs(bunny.x - sb.x) < sb.r * 0.95 && prevY <= sb.y - sb.r * 1.4 && bunny.y >= sb.y - sb.r * 1.9){
     bunny.y = sb.y - sb.r * 1.9;
     bunny.vy = 0;
     bunny.onGround = true;
     bunny.coyote = 0.14;
     landed = true;
     break;
    }
   }
  }

  if(!landed) bunny.onGround = false;

  if(bunny.onIce && bunny.onGround && Math.abs(bunny.vx) > 60){
   iceCd -= dt;
   if(iceCd <= 0){
    iceCd = 0.25;
    sound.iceSlide();
   }
  }

  /* Rescue bird catch */
  if(!activeCave && bunny.y > (GROUND_ROW + 3.2) * TILE){
   rescuing = true;
   rescueT = 0;
   rescueFrom = { x: bunny.x, y: bunny.y };
   fallCount = Math.abs(bunny.x - fallX) < 3 * TILE ? fallCount + 1 : 1;
   fallX = bunny.x;
   if(fallCount >= 3){
    lastSafe = nextSafeAfter(bunny.x) || lastSafe;
    fallCount = 0;
   }
   sound.birdRescue();
   ctx.say('bird', true);
  }

  /* Walk step animation */
  if(bunny.onGround && Math.abs(bunny.vx) > 15){
   bunny.step += Math.abs(bunny.vx) * dt * 0.055;
  }

  /* ---- Active Cave Update ---- */
  if(activeCave){
   let dHtml = '';
   activeCave.carrots.forEach(c => {
    if(c.got) return;
    if(Math.hypot(bunny.x - c.x, (bunny.y - 30) - c.y) < 42){
     c.got = true;
     carrotCount++;
     carrotCombo++;
     sound.carrot(carrotCombo);
     drawHud();
    }else{
     dHtml += `<g transform="translate(${c.x} ${(c.y + Math.sin(t * 4 + c.x) * 4).toFixed(1)})">${carrotSvg()}</g>`;
    }
   });
   const caveAc = acorns[activeCave.acornIdx];
   if(activeCave.acornPos && caveAc && !caveAc.got){
    const [ax, ay] = activeCave.acornPos;
    if(Math.hypot(bunny.x - ax, (bunny.y - 30) - ay) < 48){
     collectAcorn(activeCave.acornIdx, ax, ay);
    }else{
     dHtml += `<g transform="translate(${ax} ${(ay + Math.sin(t * 3.5) * 6).toFixed(1)})">${acornSvg(true)}</g>`;
    }
   }
   dynG.innerHTML = dHtml;
   if(bunny.x < 1.8 * TILE && mode === 'explorer' && isLeftHeld()){
    exitCave();
   }
   bunnyG.innerHTML = `<g transform="translate(${bunny.x.toFixed(1)} ${bunny.y.toFixed(1)})">${bunnyRunnerSvg({ power: bunny.power, step: bunny.step, air: !bunny.onGround, facing: bunny.facing })}</g>`;
   const caveCam = v.W >= 15 * TILE
    ? 7.5 * TILE
    : ctx.clamp(bunny.x - v.W * 0.4, 0, 15 * TILE - v.W) + v.W / 2;
   camX += (caveCam - camX) * Math.min(1, dt * 6);
   ctx.put(worldG, -camX, worldOriginY);
   return;
  }

  /* ---- Main World Interactions ---- */
  let dHtml = '';

  /* Bouncy Flowers */
  flowers.forEach(f => {
   if(f.squish > 0) f.squish = Math.max(0, f.squish - dt * 4);
   if(bunny.vy >= 0 && Math.abs(bunny.x - f.x) < 38 && Math.abs(bunny.y - f.y) < 36){
    bunny.vy = -jumpVel * 1.42;
    bunny.onGround = false;
    bunny.coyote = 0;
    f.squish = 1;
    sound.flowerBoing();
    ctx.burst(f.x - camX, f.y + worldOriginY - 30, ['#FF79B0', '#FFE047', '#FFFFFF'], 8);
   }
   dHtml += `<g transform="translate(${f.x} ${f.y})">${flowerSvg(f.squish, f.helper)}</g>`;
  });

  /* Sleepy Hedgehogs */
  hedgehogs.forEach(h => {
   if(h.gone) return;
   if(h.awake > 0) h.awake -= dt;
   h.x += h.dir * 38 * dt;
   if(h.x < h.xMin){ h.x = h.xMin; h.dir = 1; }
   if(h.x > h.xMax){ h.x = h.xMax; h.dir = -1; }
   if(Math.hypot(bunny.x - h.x, bunny.y - h.y) < (bunny.power === 'giant' ? 60 : 38)){
    if(bunny.power === 'giant'){
     h.gone = true;
     sound.stomp();
     ctx.burst(h.x - camX, h.y + worldOriginY - 16, ['#FFE047', '#FF79B0', '#FFFFFF'], 12);
    }else{
     bunny.vy = -420;
     bunny.onGround = false;
     h.awake = 2.0;
     sound.hedgehogBoing();
    }
   }
   dHtml += `<g transform="translate(${h.x.toFixed(1)} ${h.y}) scale(${h.dir} 1)">${hedgehogSvg(h.awake > 0)}</g>`;
  });

  /* Beach Crabs & Bouncy Beach Balls */
  crabs.forEach(c => {
   if(c.claw > 0) c.claw -= dt;
   c.cd -= dt;
   if(c.cd <= 0 && Math.abs(c.x - bunny.x) < 760){
    c.cd = 2.8;
    c.claw = 0.5;
    beachBalls.push({ x: c.x - 16, y: c.y - 34, vx: -135, vy: -320, rot: 0, life: 5 });
   }
   dHtml += `<g transform="translate(${c.x} ${c.y})">${crabSvg(c.claw > 0)}</g>`;
  });
  for(let i = beachBalls.length - 1; i >= 0; i--){
   const bb = beachBalls[i];
   bb.life -= dt;
   bb.vy += 680 * dt;
   bb.x += bb.vx * dt;
   bb.y += bb.vy * dt;
   bb.rot += bb.vx * dt * 1.4;
   const fl = findFloorBelow(bb.x, bb.y + 20, 40);
   if(fl && bb.vy > 0 && bb.y + 20 >= fl.y){
    bb.y = fl.y - 20;
    bb.vy = -340;
   }
   if(Math.hypot(bunny.x - bb.x, (bunny.y - 26) - bb.y) < 42){
    bunny.vy = -jumpVel * 1.15;
    bunny.onGround = false;
    bb.vy = -440;
    bb.vx = bunny.facing * 180;
    sound.ballBoing();
   }
   if(bb.life <= 0 || bb.y > 12 * TILE) beachBalls.splice(i, 1);
   else dHtml += `<g transform="translate(${bb.x.toFixed(1)} ${bb.y.toFixed(1)})">${beachBallSvg(bb.rot)}</g>`;
  }

  /* Beach Bubble Streams (float Bunny upward!) */
  bubblesCols.forEach(bc => {
   for(let bi = 0; bi < 4; bi++){
    const u = ((t * 0.45 + bi * 0.25 + bc.phase) % 1);
    const by = bc.yBot + (bc.yTop - bc.yBot) * u;
    const bx = bc.x + Math.sin(t * 3 + bi * 2) * 14;
    dHtml += `<g transform="translate(${bx.toFixed(1)} ${by.toFixed(1)})">${bubbleSvg(14 + (bi % 2) * 8)}</g>`;
   }
   if(Math.abs(bunny.x - bc.x) < 42 && bunny.y <= bc.yBot + 20 && bunny.y >= bc.yTop - 30){
    bunny.vy += (-235 - bunny.vy) * Math.min(1, dt * 7);
    bunny.onGround = false;
    bubbleCd -= dt;
    if(bubbleCd <= 0){
     bubbleCd = 0.22;
     sound.bubbleFloat();
    }
   }
  });

  /* Snow: Pushable Growing Snowballs */
  snowballs.forEach(sb => {
   if(sb.gone) return;
   if(Math.abs(bunny.x - sb.x) < sb.r + 22 && bunny.y > sb.y - sb.r * 1.4 && bunny.y <= sb.y + 10){
    if(bunny.power === 'giant'){
     sb.gone = true;
     sound.stomp();
     ctx.burst(sb.x - camX, sb.y + worldOriginY - 20, ['#FFFFFF', '#9EE8FF'], 12);
    }else if(Math.abs(bunny.vx) > 20){
     const push = Math.sign(bunny.vx) * 115;
     sb.vx = push;
     sb.r = Math.min(44, sb.r + dt * 9);
    }
   }
   if(Math.abs(sb.vx) > 4){
    sb.x += sb.vx * dt;
    sb.rot += sb.vx * dt * 2.2;
    sb.vx *= Math.pow(0.25, dt);
   }
   dHtml += `<g transform="translate(${sb.x.toFixed(1)} ${(sb.y - sb.r).toFixed(1)})">${snowballSvg(sb.r, sb.rot)}</g>`;
  });

  /* Snow: Friendly sliding Penguin buddy! */
  if(penguin){
   const wantX = bunny.x - 56 * bunny.facing;
   penguin.x += (wantX - penguin.x) * Math.min(1, dt * 4.2);
   const pFloor = findFloorBelow(penguin.x, penguin.y, 180);
   penguin.y += ((pFloor ? pFloor.y : bunny.y) - penguin.y) * Math.min(1, dt * 8);
   if(penguin.happy > 0) penguin.happy -= dt;
   const pHop = penguin.happy > 0 ? Math.abs(Math.sin(t * 14)) * -22 : 0;
   dHtml += `<g transform="translate(${penguin.x.toFixed(1)} ${(penguin.y + pHop).toFixed(1)}) scale(${bunny.facing} 1)">${penguinSvg(bunny.onIce || Math.abs(bunny.vx) > 80)}</g>`;
  }

  /* Surprise Boxes (Balloon / Cape / Giant Snack) */
  boxes.forEach(bx => {
   if(!bx.opened && Math.hypot(bunny.x - bx.x, (bunny.y - 30) - bx.y) < 48){
    bx.opened = true;
    bunny.power = bx.power;
    bunny.powerT = bx.power === 'giant' ? 10 : 12;
    sound.boxPop();
    ctx.say(bx.power, true);
    ctx.burst(bx.x - camX, bx.y + worldOriginY, ['#FFCF33', '#FF5E89', '#7CE8FF', '#FFFFFF'], 14);
    drawHud();
   }
   dHtml += `<g transform="translate(${bx.x} ${bx.y})">${surpriseBoxSvg(bx.opened)}</g>`;
  });

  /* Carrots */
  carrots.forEach(c => {
   if(c.got) return;
   if(Math.hypot(bunny.x - c.x, (bunny.y - 30) - c.y) < 42){
    c.got = true;
    carrotCount++;
    carrotCombo++;
    sound.carrot(carrotCombo);
    drawHud();
   }else{
    dHtml += `<g transform="translate(${c.x} ${(c.y + Math.sin(t * 4 + c.x * 0.05) * 4).toFixed(1)})">${carrotSvg()}</g>`;
   }
  });

  /* Golden Acorns (visible outside caves) */
  acorns.forEach(ac => {
   if(ac.got || ac.inCave) return;
   if(Math.hypot(bunny.x - ac.x, (bunny.y - 30) - ac.y) < 48){
    collectAcorn(ac.idx, ac.x, ac.y);
   }else{
    dHtml += `<g transform="translate(${ac.x} ${(ac.y + Math.sin(t * 3.2 + ac.idx) * 6).toFixed(1)})">${acornSvg(true)}</g>`;
   }
  });

  /* Always-kind waiting edge cue in Easy mode */
  if(bunny.waitingEdge){
   dHtml += `<g transform="translate(${bunny.x.toFixed(1)} ${(bunny.y - 108 + Math.sin(t * 8) * 6).toFixed(1)})">
    <circle r="18" fill="#FFCF33" stroke="#fff" stroke-width="3"/>
    <path d="M-8 4L0 -7L8 4" stroke="#2A4678" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
   </g>`;
  }

  dynG.innerHTML = dHtml;
  bunnyG.innerHTML = `<g transform="translate(${bunny.x.toFixed(1)} ${bunny.y.toFixed(1)})">${bunnyRunnerSvg({ power: bunny.power, step: bunny.step, air: !bunny.onGround, facing: bunny.facing })}</g>`;

  /* Reach Finish Gate & Bear's Invitation! */
  if(bunny.x > finishX - 58 && !rescuing){
   finishLevel();
   return;
  }

  /* Smooth camera follow */
  camX += (levelCam(v) - camX) * Math.min(1, dt * 6.5);
  ctx.put(worldG, -camX, worldOriginY);
 });

 ctx.setScreen({
  say: isCustom ? 'builder' : levelDef.world,
  down(p, id, target){
   const actEl = getAct(target);
   const act = actEl && actEl.getAttribute('data-act');

   if(finished){
    if(act === 'nextLevel' && modalG._nextLid){ sound.pop(); enterLevel(LEVELS[modalG._nextLid]); return; }
    if(act === 'goParty'){ sound.partyHorn(); enterParty(levelDef.world); return; }
    if(act === 'editCustom'){ sound.pop(); enterBuilder(opts.customSlot || 0); return; }
    if(act === 'goHub'){ sound.pop(); goHub(); return; }
    return;
   }

   if(act === 'exitCave'){ exitCave(); return; }
   if(act === 'burrow'){
    if(tryEnterNearbyBurrow()) return;
   }

   if(mode === 'explorer'){
    if(act === 'btnLeft'){ pointerRoles.set(id, 'left'); return; }
    if(act === 'btnRight'){ pointerRoles.set(id, 'right'); return; }
    if(act === 'btnJump'){ pointerRoles.set(id, 'jump'); jumpJustPressed = true; return; }
   }else{
    /* Easy mode: tap/hold anywhere below HUD to jump/float/glide */
    if(p.y > -ctx.view.cy + 92){
     pointerRoles.set(id, 'jump');
     jumpJustPressed = true;
    }
   }
  },
  move(p, id){
   if(mode === 'explorer'){
    /* Allow sliding thumb smoothly between Left/Right buttons */
    const role = pointerRoles.get(id);
    if(role === 'left' || role === 'right'){
     const mid = -ctx.view.W / 2 + 140;
     pointerRoles.set(id, p.x < mid ? 'left' : 'right');
    }
   }
  },
  up(_p, id){
   pointerRoles.delete(id);
  },
  layout: computeLayout,
  hint: () => null
 });
 ctx.idle();
}

/* ===== SCENE 3: World Party Celebration ===== */
function enterParty(worldId){
 sceneToken++;
 stopLoop();
 ctx.clearAll();
 ctx.layers.tray.innerHTML = '';
 ctx.layers.cust.innerHTML = '';
 ctx.layers.stage.innerHTML = '';
 ctx.drawPips(null, 0);
 ctx.setNav('home', goHub);
 ctx.setTheme('#FF9EC4');

 const w = WORLDS[worldId] || WORLDS.meadow;
 const stage = ctx.layers.stage;
 const balloons = [];
 const colors = ['#FF5E89', '#FFCF33', '#6BE675', '#6EC4FF', '#B57CFF'];

 ctx.setBackdrop((v, l) => {
  const top = -v.cy;
  const bot = v.H - v.cy;
  l.wall.innerHTML =
   `<rect x="${-v.W / 2 - 4}" y="${top - 4}" width="${v.W + 8}" height="${v.H + 8}" fill="url(#bhSkyParty)"/>` +
   `<rect x="${-v.W / 2 - 4}" y="${bot - 165}" width="${v.W + 8}" height="210" fill="${w.groundTop}"/>`;
  l.counter.innerHTML = '';
 });

 function draw(){
  const v = ctx.view;
  const top = -v.cy;
  const bot = v.H - v.cy;
  const gy = bot - 160;
  stage.innerHTML = '';

  /* Festive bunting banner */
  const pts = [-320, -240, -160, -80, 0, 80, 160, 240, 320];
  ctx.G(
   stage,
   `<path d="M-380 -10Q0 30 380 -10" stroke="#fff" stroke-width="4" fill="none"/>` +
   pts.map((x, i) => `<polygon points="${x - 28},0 ${x + 28},0 ${x},42" fill="${colors[i % colors.length]}" stroke="#fff" stroke-width="2"/>`).join(''),
   0,
   top + 102
  );

  ctx.G(
   stage,
   `<text text-anchor="middle" font-size="36" font-weight="900" fill="#2A4678" style="font-family:inherit">${escapeXml(w.partyTitle)}</text>`,
   0,
   top + 64
  );

  /* Dancing friends & cake */
  const bear = Playroom.characters.bear ? Playroom.characters.bear.render(true) : '';
  const bunny = Playroom.characters.bunny ? Playroom.characters.bunny.render(true) : '';
  const frog = Playroom.characters.frog ? Playroom.characters.frog.render(true) : '';
  ctx.G(stage, `<g data-act="cheer" class="bob" style="cursor:pointer" transform="scale(.78)">${bear}</g>`, -195, gy + 8);
  ctx.G(stage, `<g data-act="cheer" class="bob" style="cursor:pointer;animation-delay:-.3s" transform="scale(.74)">${bunny}</g>`, 195, gy + 8);
  ctx.G(stage, `<g data-act="cheer" class="bob" style="cursor:pointer;animation-delay:-.6s" transform="scale(.66)">${frog}</g>`, -85, gy + 16);
  if(worldId === 'snow'){
   ctx.G(stage, `<g data-act="cheer" class="bob" style="cursor:pointer" transform="scale(1.25)">${penguinSvg(false)}</g>`, 95, gy + 12);
  }
  ctx.G(stage, `<g data-act="cake" style="cursor:pointer">${partyCakeSvg()}</g>`, 0, gy - 16);

  /* Floating tappable balloons */
  balloons.length = 0;
  for(let i = 0; i < 6; i++){
   const bx = -240 + i * 96;
   const by = top + 200 + (i % 2) * 58;
   const bg = ctx.G(
    stage,
    `<g data-act="balloon" data-idx="${i}" style="cursor:pointer">
     <path d="M0 24Q-4 44 4 62" stroke="#fff" stroke-width="2.5" fill="none"/>
     <ellipse rx="24" ry="30" fill="${colors[i % colors.length]}" stroke="#fff" stroke-width="3"/>
     <ellipse cx="-8" cy="-10" rx="6" ry="9" fill="#fff" opacity=".5"/>
    </g>`,
    bx,
    by
   );
   balloons.push({ g: bg, x: bx, y: by, ph: i * 1.1, col: colors[i % colors.length] });
  }

  /* Back to Worlds button */
  ctx.G(
   stage,
   `<g data-act="worlds" transform="translate(0 ${bot - 66})" style="cursor:pointer">
    <rect x="-102" y="-30" width="204" height="60" rx="30" fill="#3FA34D" stroke="#fff" stroke-width="4.5"/>
    <text y="7" text-anchor="middle" font-size="20" font-weight="900" fill="#fff" style="font-family:inherit">BACK TO WORLDS</text>
   </g>`
  );
 }

 draw();
 sound.partyHorn();
 ctx.say('party', true);
 ctx.burst(0, -40, colors, 24);

 startLoop((_dt, t) => {
  balloons.forEach(b => {
   if(b.g && b.g.isConnected){
    ctx.put(b.g, b.x + Math.sin(t * 1.4 + b.ph) * 14, b.y + Math.sin(t * 2.1 + b.ph) * 10);
   }
  });
 });

 ctx.setScreen({
  say: 'party',
  down(p, _id, target){
   const actEl = getAct(target);
   const act = actEl && actEl.getAttribute('data-act');
   if(act === 'worlds'){ sound.pop(); goHub(); return; }
   if(act === 'balloon'){
    const b = balloons[+actEl.getAttribute('data-idx')];
    if(b && b.g.isConnected){
     sound.pop();
     ctx.burst(b.g.p.x, b.g.p.y, [b.col, '#FFCF33', '#fff'], 12);
     b.g.remove();
    }
    return;
   }
   if(act === 'cake' || act === 'cheer'){
    sound.partyHorn();
    ctx.burst(p.x, p.y, colors, 14);
   }
  },
  layout: draw,
  hint: () => null
 });
 ctx.idle();
}

/* ===== SCENE 4: Level Builder (drag/tap tiles + auto-bridge helper + 4 save slots!) ===== */
function enterBuilder(slotIdx = 0){
 sceneToken++;
 stopLoop();
 ctx.clearAll();
 ctx.layers.tray.innerHTML = '';
 ctx.layers.cust.innerHTML = '';
 ctx.layers.stage.innerHTML = '';
 ctx.drawPips(null, 0);
 ctx.setNav('home', goHub);
 ctx.setTheme('#FFEBB8');

 let curSlot = Math.max(0, Math.min(3, slotIdx | 0));
 let scrollCol = 0;
 let activeTool = 'ground';
 let boxCycle = 0;
 let painting = false;
 const TOOLS = ['ground', 'flower', 'carrot', 'box', 'acorn', 'hedgehog', 'erase'];
 const BOX_POWERS = ['balloon', 'cape', 'giant'];

 function slotObj(){
  if(!state.customLevels[curSlot]){
   state.customLevels[curSlot] = createBlankCustomLevel(curSlot, 'meadow');
  }
  return state.customLevels[curSlot];
 }

 function cellSize(){
  const v = ctx.view;
  return Math.max(42, Math.min(54, (v.H - 290) / BUILDER_ROWS));
 }

 let gridOriginX = 0, gridOriginY = 0, cs = 48, visCols = 14;
 let gridG, uiG;

 function applyCell(c, r){
  if(c < 0 || c >= BUILDER_COLS || r < 0 || r >= BUILDER_ROWS) return;
  /* Protect start (col 1) and finish (col 33) columns from accidentally blocking play */
  if((c === 1 || c === 33) && r < 7 && activeTool === 'ground') return;
  const s = slotObj();
  const k = `${c},${r}`;
  if(activeTool === 'erase'){
   delete s.cells[k];
  }else if(activeTool === 'box'){
   const pw = BOX_POWERS[boxCycle % 3];
   boxCycle++;
   s.cells[k] = 'box:' + pw;
  }else if(activeTool === 'acorn'){
   const existing = Object.keys(s.cells).filter(ck => s.cells[ck] === 'acorn');
   if(existing.length >= 3 && s.cells[k] !== 'acorn'){
    delete s.cells[existing[0]];
   }
   s.cells[k] = 'acorn';
  }else{
   s.cells[k] = activeTool;
  }
  saveState(state);
  sound.pop();
  renderGrid();
 }

 function renderGrid(){
  const s = slotObj();
  const w = WORLDS[s.world] || WORLDS.meadow;
  let html = `<rect x="0" y="0" width="${visCols * cs}" height="${BUILDER_ROWS * cs}" rx="12" fill="url(#${w.skyGrad})" stroke="#34508F" stroke-width="4"/>`;
  for(let lc = 0; lc < visCols; lc++){
   const c = scrollCol + lc;
   if(c >= BUILDER_COLS) break;
   for(let r = 0; r < BUILDER_ROWS; r++){
    const x = lc * cs;
    const y = r * cs;
    html += `<rect x="${x}" y="${y}" width="${cs}" height="${cs}" fill="none" stroke="#FFFFFF" stroke-opacity=".3" stroke-width="1"/>`;
    const val = s.cells[`${c},${r}`];
    if(val === 'ground'){
     html += `<rect x="${x}" y="${y}" width="${cs}" height="${cs}" fill="${w.groundFill}"/>` +
      `<rect x="${x}" y="${y}" width="${cs}" height="${Math.round(cs * .28)}" fill="${w.groundTop}"/>`;
    }else if(val === 'flower'){
     html += `<g transform="translate(${x + cs / 2} ${y + cs}) scale(${(cs / 78).toFixed(2)})">${flowerSvg(0, false)}</g>`;
    }else if(val === 'carrot'){
     html += `<g transform="translate(${x + cs / 2} ${y + cs / 2}) scale(${(cs / 64).toFixed(2)})">${carrotSvg()}</g>`;
    }else if(val && val.indexOf('box:') === 0){
     html += `<g transform="translate(${x + cs / 2} ${y + cs / 2}) scale(${(cs / 64).toFixed(2)})">${surpriseBoxSvg(false)}</g>`;
    }else if(val === 'acorn'){
     html += `<g transform="translate(${x + cs / 2} ${y + cs / 2}) scale(${(cs / 62).toFixed(2)})">${acornSvg(true)}</g>`;
    }else if(val === 'hedgehog'){
     html += `<g transform="translate(${x + cs / 2} ${y + cs - 2}) scale(${(cs / 68).toFixed(2)})">${hedgehogSvg(false)}</g>`;
    }
   }
   /* Start & Finish markers */
   if(c === 1){
    html += `<g transform="translate(${lc * cs + cs / 2} ${7 * cs}) scale(${(cs / 72).toFixed(2)})">${bunnyRunnerSvg({ facing: 1 })}</g>`;
   }
   if(c === 33){
    html += `<g transform="translate(${lc * cs + cs / 2} ${7 * cs}) scale(${(cs / 110).toFixed(2)})">${finishGateSvg()}</g>`;
   }
  }
  gridG.innerHTML = html;
  ctx.put(gridG, gridOriginX, gridOriginY);
 }

 function renderUI(){
  const v = ctx.view;
  const top = -v.cy;
  const bot = v.H - v.cy;
  const s = slotObj();
  const w = WORLDS[s.world] || WORLDS.meadow;
  uiG.innerHTML = '';

  /* Top toolbar: 4 save slots + Theme toggle + Clear + PLAY! */
  const ty = top + 50;
  [0, 1, 2, 3].forEach(i => {
   const on = curSlot === i;
   ctx.G(
    uiG,
    `<g data-act="slot" data-idx="${i}" style="cursor:pointer">
     <circle r="22" fill="${on ? '#FFCF33' : '#FFFFFF'}" stroke="${on ? '#D99B16' : '#8BA6CC'}" stroke-width="3.5"/>
     <text y="7" text-anchor="middle" font-size="18" font-weight="900" fill="#2A4678" style="font-family:inherit">${i + 1}</text>
    </g>`,
    -200 + i * 52,
    ty
   );
  });
  ctx.G(
   uiG,
   `<g data-act="theme" style="cursor:pointer">
    <rect x="-56" y="-22" width="112" height="44" rx="22" fill="${w.accent}" stroke="#fff" stroke-width="3"/>
    <text y="6" text-anchor="middle" font-size="14" font-weight="900" fill="#fff" style="font-family:inherit">${w.name}</text>
   </g>`,
   40,
   ty
  );
  ctx.G(
   uiG,
   `<g data-act="play" style="cursor:pointer">
    <rect x="-66" y="-24" width="132" height="48" rx="24" fill="#3FA34D" stroke="#FFE680" stroke-width="4"/>
    <text y="7" text-anchor="middle" font-size="18" font-weight="900" fill="#fff" style="font-family:inherit">PLAY!</text>
   </g>`,
   178,
   ty
  );

  /* Scroll bar arrows above bottom tool palette */
  const scY = bot - 134;
  ctx.G(
   uiG,
   `<g data-act="scrollL" transform="translate(-180 0)" style="cursor:pointer">
     <circle r="24" fill="#FFFFFF" stroke="#34508F" stroke-width="3.5"/>
     <path d="M5 -10L-7 0L5 10" stroke="#34508F" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
    </g>
    <rect x="-136" y="-10" width="272" height="20" rx="10" fill="#D5E2F0" stroke="#8BA6CC" stroke-width="2"/>
    <rect x="${(-132 + (scrollCol / Math.max(1, BUILDER_COLS - visCols)) * 184).toFixed(1)}" y="-8" width="80" height="16" rx="8" fill="#4B6BD6"/>
    <g data-act="scrollR" transform="translate(180 0)" style="cursor:pointer">
     <circle r="24" fill="#FFFFFF" stroke="#34508F" stroke-width="3.5"/>
     <path d="M-5 -10L7 0L-5 10" stroke="#34508F" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
    </g>
    <g data-act="resetSlot" transform="translate(260 0)" style="cursor:pointer">
     <circle r="24" fill="#FFE8E8" stroke="#C8321F" stroke-width="3"/>
     <text y="5" text-anchor="middle" font-size="11" font-weight="900" fill="#C8321F" style="font-family:inherit">CLR</text>
    </g>`,
   0,
   scY
  );

  /* Bottom 7-tool palette */
  const py = bot - 62;
  const gap = Math.min(82, (v.W - 56) / TOOLS.length);
  TOOLS.forEach((tool, i) => {
   const tx = (i - (TOOLS.length - 1) / 2) * gap;
   const on = activeTool === tool;
   ctx.G(
    uiG,
    `<g data-act="tool" data-tool="${tool}" style="cursor:pointer">
     <circle r="34" fill="${on ? '#FFCF33' : '#FFFFFF'}" stroke="${on ? '#2A4678' : '#9EB5CF'}" stroke-width="${on ? 5 : 3}"/>
     ${toolIconSvg(tool)}
    </g>`,
    tx,
    py
   );
  });
 }

 function draw(){
  const v = ctx.view;
  ctx.setBackdrop((vw, l) => {
   l.wall.innerHTML = `<rect x="${-vw.W / 2 - 4}" y="${-vw.cy - 4}" width="${vw.W + 8}" height="${vw.H + 8}" fill="#FFF4D6"/>`;
   l.counter.innerHTML = '';
  });
  cs = cellSize();
  visCols = Math.max(8, Math.min(BUILDER_COLS, Math.floor((v.W - 44) / cs)));
  scrollCol = Math.max(0, Math.min(BUILDER_COLS - visCols, scrollCol));
  gridOriginX = -(visCols * cs) / 2;
  gridOriginY = -v.cy + 104;

  ctx.layers.stage.innerHTML = '';
  gridG = ctx.G(ctx.layers.stage, '');
  uiG = ctx.G(ctx.layers.stage, '');
  renderGrid();
  renderUI();
 }

 draw();
 ctx.say('builder');

 function ptToCell(p){
  const lc = Math.floor((p.x - gridOriginX) / cs);
  const r = Math.floor((p.y - gridOriginY) / cs);
  if(lc < 0 || lc >= visCols || r < 0 || r >= BUILDER_ROWS) return null;
  return { c: scrollCol + lc, r };
 }

 ctx.setScreen({
  say: 'builder',
  down(p, _id, target){
   const actEl = getAct(target);
   const act = actEl && actEl.getAttribute('data-act');
   if(act === 'slot'){
    curSlot = +actEl.getAttribute('data-idx');
    scrollCol = 0;
    sound.pop();
    draw();
    return;
   }
   if(act === 'theme'){
    const s = slotObj();
    const order = ['meadow', 'beach', 'snow'];
    s.world = order[(order.indexOf(s.world) + 1) % order.length];
    saveState(state);
    sound.pop();
    draw();
    return;
   }
   if(act === 'resetSlot'){
    state.customLevels[curSlot] = createBlankCustomLevel(curSlot, slotObj().world);
    saveState(state);
    sound.plop();
    draw();
    return;
   }
   if(act === 'scrollL'){
    scrollCol = Math.max(0, scrollCol - 4);
    sound.pop();
    renderGrid();
    renderUI();
    return;
   }
   if(act === 'scrollR'){
    scrollCol = Math.min(BUILDER_COLS - visCols, scrollCol + 4);
    sound.pop();
    renderGrid();
    renderUI();
    return;
   }
   if(act === 'tool'){
    activeTool = actEl.getAttribute('data-tool');
    sound.pop();
    renderUI();
    return;
   }
   if(act === 'play'){
    const compiled = compileCustomLevel(slotObj());
    saveState(state);
    sound.yay();
    enterLevel(compiled.level, { customSlot: curSlot, helperAdded: compiled.helperAdded });
    return;
   }
   const cell = ptToCell(p);
   if(cell){
    painting = true;
    applyCell(cell.c, cell.r);
   }
  },
  move(p){
   if(!painting) return;
   const cell = ptToCell(p);
   if(cell) applyCell(cell.c, cell.r);
  },
  up(){ painting = false; },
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
 ctx.setDefs(GAME_DEFS);
 goHub();
}

function unmount(){
 stopLoop();
 ctx = null;
 state = null;
 sound = null;
}

/* ===== Treasure Box keepsakes. icon() is drawn around 0,0 within about 38 units ===== */
const worldTreasure = (id, tint, bg) => ({
 key: 'bunnyhop:' + id,
 label: id.toUpperCase(),
 bg,
 icon: () => Playroom.bunnyHopArt.invitationSvg(1),
 iconScale: .85,
 corner: { size: 11, fill: tint, stroke: '' }
});
const TREASURES = [
 worldTreasure('meadow', '#5CC95B', '#D8F5D0'),
 worldTreasure('beach', '#FF9A3C', '#FFEBB8'),
 worldTreasure('snow', '#58B6F0', '#D6F0FF')
];
const HUB_LINES = {
 star_bunny: 'Hooray! You found Bear\u2019s party invitations!'
};

function treasuresFromSave(d){
 const comp = (d.completed && typeof d.completed === 'object') ? d.completed : {};
 const parties = (d.parties && typeof d.parties === 'object') ? d.parties : {};
 const worldMap = { meadow: ['m1', 'm2', 'm3'], beach: ['b1', 'b2', 'b3'], snow: ['s1', 's2', 's3'] };
 const out = {};
 for(const wId of Object.keys(worldMap)){
  const count = worldMap[wId].filter(lid => !!comp[lid]).length;
  const party = !!parties[wId];
  if(count > 0 || party) out['bunnyhop:' + wId] = { count, party };
 }
 return out;
}

/* ===== Jokes & cheers for this game (voice clips: rw:<id>_q, rw:<id>_a, rw:<id>) ===== */
const REWARDS = {
 theme: 'bunny',
 jokes: [
  { id: 'j_bunny_1', char: 'bunny',
   setup: 'How do you know carrots are good for your eyes?',
   punchline: 'You never see a bunny wearing glasses!' },
  { id: 'j_bunny_2', char: 'bunny',
   setup: 'What is a bunny\u2019s favorite kind of music?',
   punchline: 'Hip-hop!' }
 ],
 cheers: [
  { id: 'c_bunny_1', char: 'bunny',
   text: 'You kept hopping and never gave up! Practice made every single jump even smoother!' }
 ]
};

Playroom.register({
 id: 'bunny-hop',
 title: 'Bunny Hop',
 bg: '#BCEBFF',
 themeColor: '#88D8FF',
 cardBg: '#DFF7D8',
 cardAccent: '#4FB854',
 ageGroup: '4-6',
 ageLabel: '4–6',
 ageMin: 4,
 iconSvg: CARD_ICON_SVG,
 lines: LINES,
 hubLines: HUB_LINES,
 save: { key: 'bh-state-v1', prefix: 'bunnyhop:', treasures: treasuresFromSave },
 treasures: TREASURES,
 rewards: REWARDS,
 mount,
 unmount
});
})();
