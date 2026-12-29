(function(){
'use strict';

const Playroom = window.Playroom = window.Playroom || {};
const OD = Playroom.oceanDive = Playroom.oceanDive || {};
const {
 CREATURES,
 OCTO_COLORS,
 LIGHTS,
 BASE_DECOR_TYPES,
 UNLOCK_DECOR_TYPES,
 saveState
} = OD.data;
const {
 HEART_SVG,
 submarineSvg,
 creatureSvg,
 decorSvg,
 photoCardSvg
} = OD.art;

OD.createAquarium = function(rt){
 const {
  beginScene,
  discoveredMainCount,
  trackMission,
  countWord,
  speakLine,
  showWordLabels,
  getAct,
  spawnCountPop
 } = rt;

/* ===== SCENE 2: The Aquarium ===== */
function enterAquarium(){
 beginScene();
 const ctx = rt.ctx, state = rt.state, sound = rt.sound;
 rt.newFindPulse = false;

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

 rt.activeMissionRefresh = () => drawHud(ctx.view);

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

 ctx.loop((dt, t) => {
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
    rt.enterDive();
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
    rt.enterBook('aquarium');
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

 return { enterAquarium };
};
})();
