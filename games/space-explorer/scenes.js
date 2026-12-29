(function(){
'use strict';

const Playroom = window.Playroom = window.Playroom || {};
const SE = Playroom.spaceExplorer = Playroom.spaceExplorer || {};
const { MARS_SURPRISES } = SE.data;
const {
 STAR_SHAPE,
 pilotSpaceSvg,
 rocketSvg,
 planetMiniSvg,
 makeStars,
 starsMarkup,
 purpleCometSvg,
 sparkleMeteorSvg,
 friendlyUfoSvg
} = SE.art;

SE.createScenes = function(rt){
 const {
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
  countWord,
  speakLine,
  showPlanetFactBanner,
  showWordLabels,
  goMap
 } = rt;

/* ===== SCENE 1: Mercury (NEW — tiny planet, sparkling crater geysers!) ===== */
function enterMercury(){
 beginScene('mercury');
 const ctx = rt.ctx, state = rt.state, sound = rt.sound;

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
  renderMissionMiniPill(ctx.layers.stage, v, 'mercury', rt.missionProgress.mercury_geysers || 0, 3);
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
  popBanner();
  renderCraters();
  trackMission('mercury', 1);
  if(pops >= 3) awardSticker('mercury');
 }

 draw();
 ctx.loop((dt, t) => {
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
   if(act === 'wordBanner'){ popBanner(); ctx.say('mercury', true); return; }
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
 beginScene('venus');
 const ctx = rt.ctx, state = rt.state, sound = rt.sound;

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
  renderMissionMiniPill(ctx.layers.stage, v, 'venus', rt.missionProgress.visit_venus || 0, 3);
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
  popBanner();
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
 ctx.loop((dt, t) => {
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
   if(act === 'wordBanner'){ popBanner(); ctx.say('venus', true); return; }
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
 beginScene('earth');
 const ctx = rt.ctx, state = rt.state, sound = rt.sound;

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
 ctx.loop((dt, t) => {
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
   if(act === 'wordBanner'){ popBanner(); ctx.say('earth', true); return; }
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
 beginScene('moon');
 const ctx = rt.ctx, state = rt.state, sound = rt.sound;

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
  renderMissionMiniPill(ctx.layers.stage, v, 'moon', rt.missionProgress.moon_jumps || 0, 3);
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
 ctx.loop((dt, t) => {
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
   if(act === 'wordBanner'){ popBanner(); ctx.say('moon', true); return; }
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
 beginScene('mars');
 const ctx = rt.ctx, state = rt.state, sound = rt.sound;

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
 ctx.loop((dt, t) => {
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
   if(act === 'wordBanner'){ popBanner(); ctx.say('mars', true); return; }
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
 beginScene('jupiter');
 const ctx = rt.ctx, state = rt.state, sound = rt.sound;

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
 ctx.loop((dt, t) => {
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
   if(act === 'wordBanner'){ popBanner(); ctx.say('jupiter', true); return; }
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
 beginScene('saturn');
 const ctx = rt.ctx, state = rt.state, sound = rt.sound;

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
 ctx.loop((dt, t) => {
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
   if(act === 'wordBanner'){ popBanner(); ctx.say('saturn', true); return; }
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
 beginScene('uranus');
 const ctx = rt.ctx, state = rt.state, sound = rt.sound;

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
 ctx.loop((dt, t) => {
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
   if(act === 'wordBanner'){ popBanner(); ctx.say('uranus', true); return; }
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
 beginScene('neptune');
 const ctx = rt.ctx, state = rt.state, sound = rt.sound;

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
  renderMissionMiniPill(ctx.layers.stage, v, 'neptune', rt.missionProgress.neptune_kite || 0, 3);
  renderBackRocket(ctx.layers.stage, v);
  renderSceneStickerBadge(ctx.layers.stage, v, 'neptune');
 }

 draw();
 ctx.loop((dt, t) => {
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
   if(act === 'wordBanner'){ popBanner(); ctx.say('neptune', true); return; }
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

 return {
  enterMercury,
  enterVenus,
  enterEarth,
  enterMoon,
  enterMars,
  enterJupiter,
  enterSaturn,
  enterUranus,
  enterNeptune
 };
};
})();
