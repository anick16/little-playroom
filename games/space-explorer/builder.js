(function(){
'use strict';

const Playroom = window.Playroom = window.Playroom || {};
const SE = Playroom.spaceExplorer = Playroom.spaceExplorer || {};
const {
 BUILD_COLORS,
 BUILD_PATTERNS,
 BUILD_RINGS,
 ALIEN_TYPES,
 colorById,
 saveState
} = SE.data;
const {
 STAR_SHAPE,
 pilotSpaceSvg,
 rocketSvg,
 alienSvg,
 renderRingSvg,
 renderPatternSvg,
 renderCustomPlanet,
 makeStars,
 starsMarkup,
 landRocketIconSvg
} = SE.art;

SE.createBuilder = function(rt){
 const {
  beginScene,
  popBanner,
  setSpaceBackdrop,
  questTap,
  trackMission,
  renderBackRocket,
  renderSceneBanner,
  getAct,
  showWordLabels,
  goMap
 } = rt;

/* ===== SCENE 10: Build Your Own Silly Planet (+ Land Rocket!) ===== */
function enterBuilder(){
 beginScene('builder', { keepMission: true });
 const ctx = rt.ctx, state = rt.state, sound = rt.sound;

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
 ctx.loop((dt, t) => {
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
   if(act === 'wordBanner'){ popBanner(); ctx.say('builder', true); return; }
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
 beginScene('custom_surface');
 const ctx = rt.ctx, state = rt.state, sound = rt.sound;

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

 ctx.loop((dt, t) => {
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
   if(act === 'wordBanner'){ popBanner(); ctx.say('custom_land', true); return; }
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

 return {
  enterBuilder,
  enterCustomSurface
 };
};
})();
