(function(){
'use strict';

const Playroom = window.Playroom = window.Playroom || {};
const OD = Playroom.oceanDive = Playroom.oceanDive || {};
const {
 WORLD_H,
 ZONES,
 CREATURES,
 CREATURE_BY_ID,
 OCTO_COLORS,
 saveState
} = OD.data;
const {
 lerpHex,
 STAR_SVG,
 HEART_SVG,
 submarineSvg,
 creatureSvg,
 hidingSpotSvg,
 decorSvg,
 photoCardSvg,
 buoySvg,
 cameraIconSvg,
 seaOtterSvg,
 narwhalSvg,
 rainbowJellySvg
} = OD.art;

OD.createDive = function(rt){
 const {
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
  countWord,
  speakLine,
  showWordLabels,
  getAct,
  spawnCountPop
 } = rt;

/* ===== SCENE 1: The Dive ===== */
function enterDive(){
 const token = beginScene();
 const ctx = rt.ctx, state = rt.state, sound = rt.sound;
 ctx.setTheme('#1978B0');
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
 rt.activeMissionRefresh = () => {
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
   { act: 'aquarium', bg: '#D6F5FF', stroke: '#1E9AD6', art: `<rect x="-24" y="-16" width="48" height="34" rx="8" fill="#43D2EA" stroke="#1E6DA8" stroke-width="3.5"/><rect x="-20" y="8" width="40" height="7" rx="3" fill="#F5DC9C"/><circle cx="-6" cy="-2" r="6" fill="#FF7A2F"/><circle cx="12" cy="-5" r="5" fill="#FFE047"/>${rt.newFindPulse ? `<g transform="translate(22 -24)">${STAR_SVG(12, '#FFE047')}</g>` : ''}` }
  ];
  let html = '';
  buttons.forEach((b, i) => {
   const x = (i - (buttons.length - 1) / 2) * gap;
   html += `<g data-act="${b.act}" transform="translate(${x} ${by})" style="cursor:pointer">
    <circle cy="5" r="42" fill="#0B2240" opacity=".32"/>
    <circle r="42" fill="${b.bg}" stroke="${b.stroke}" stroke-width="5"/>
    <g class="${b.act === 'aquarium' && rt.newFindPulse ? 'pulse' : ''}">${b.art}</g>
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
 ctx.loop((dt, t) => {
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
   if(act === 'questStop'){ sound.pop(); quest.stop(); if(rt.activeMissionRefresh) rt.activeMissionRefresh(); return; }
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
    rt.enterBook('dive');
    return;
   }
   if(act === 'aquarium'){
    sound.splash();
    rt.newFindPulse = false;
    rt.enterAquarium();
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

 if(token !== rt.sceneToken) return;
 ctx.idle();
}

 return { enterDive };
};
})();
