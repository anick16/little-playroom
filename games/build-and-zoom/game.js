/* Build & Zoom: build a car in the garage, then drive it. When the road gets tricky, swap a part. Nobody loses. */
(function(){
'use strict';

const Playroom = window.Playroom = window.Playroom || {};
const data = Playroom.buildZoomData;
const art = Playroom.buildZoomArt;
const { BODIES, WHEELS, EXTRAS, COLORS, PLACES, hasPart } = data;

let ctx = null;
let st = null;
let screen = 'garage';
let tab = 'body';
let rafId = 0;
let cleanKeys = null;
let introDone = false;

const TABS = [
 { id: 'body', label: 'CAR' },
 { id: 'wheels', label: 'WHEELS' },
 { id: 'extras', label: 'EXTRAS' },
 { id: 'color', label: 'PAINT' }
];

const tone = (...a) => Playroom.audio.tone && Playroom.audio.tone(...a);
const myCar = () => st.cars[st.slot];
const save = () => data.saveState(st);
const labels = () => !Playroom.progress || Playroom.progress.getWordLabels();
const text = (s, size, fill, y = 0) => `<text y="${y}" text-anchor="middle" font-size="${size}" font-weight="900" fill="${fill}" style="font-family:inherit">${s}</text>`;
const pill = (w, h, fill, stroke) => `<rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="${h / 2}" fill="${fill}" stroke="${stroke}" stroke-width="4"/>`;

function stopDriving(){
 cancelAnimationFrame(rafId);
 rafId = 0;
 if(cleanKeys){ cleanKeys(); cleanKeys = null; }
}

function button(parent, html, x, y, s, fn){
 const g = ctx.G(parent, html, x, y, s);
 g.style.cursor = 'pointer';
 g.btnRepeat = true;
 g.btn = fn;
 return g;
}

function edges(){
 const v = ctx.view;
 const wide = v.W >= 860;
 return { v, wide, top: -v.cy, bottom: v.H - v.cy, safeTop: -v.cy + (wide ? 74 : v.k < .7 ? 214 : 124) };
}

function clearScreen(){
 stopDriving();
 if(Playroom.rewards && Playroom.rewards.cancel) Playroom.rewards.cancel();
 if(Playroom.audio && Playroom.audio.hush) Playroom.audio.hush();
 ctx.clearAll();
 for(const k of ['stage', 'tray', 'cust', 'counter']) ctx.layers[k].innerHTML = '';
}

function honk(body){
 if(body === 'fire') [0, .22, .44, .66].forEach((t, i) => tone(i % 2 ? 560 : 740, .22, 'triangle', .16, t));
 else if(body === 'garbage' || body === 'pickup') [0, .3].forEach(t => { tone(196, .24, 'sawtooth', .09, t); tone(247, .24, 'sawtooth', .07, t); });
 else [0, .18].forEach(t => { tone(440, .13, 'square', .07, t); tone(554, .13, 'square', .06, t); });
}

/* ===== The garage ===== */
function garageBackdrop(v, l){
 const top = -v.cy, bottom = v.H - v.cy, floor = bottom - (v.W >= 860 ? 260 : 322);
 l.wall.innerHTML = `<rect x="${-v.W / 2}" y="${top}" width="${v.W}" height="${v.H}" fill="#CFE3F2"/>` +
  Array.from({ length: Math.max(9, Math.ceil((floor - top) / 92)) }, (_, i) => `<path d="M${-v.W / 2} ${floor - 44 - i * 92}H${v.W / 2}" stroke="#BCD5E8" stroke-width="5"/>`).join('') +
  `<rect x="${-v.W / 2}" y="${floor}" width="${v.W}" height="${bottom - floor}" fill="#7C8BA6"/><rect x="${-v.W / 2}" y="${floor}" width="${v.W}" height="12" fill="#66748F"/>`;
 l.counter.innerHTML = '';
}

function garage(){
 screen = 'garage';
 clearScreen();
 ctx.setNav('dashboard', ctx.goDashboard);
 ctx.setBackdrop(garageBackdrop);
 ctx.setScreen({ say: 'home', layout: drawGarage, hint: () => screen === 'garage' ? [[goSpot().x, goSpot().y]] : null });
 drawGarage();
 if(!introDone){ introDone = true; ctx.say('home'); }
 ctx.idle();
}

function goSpot(){
 const { v, bottom, wide } = edges();
 return { x: v.W / 2 - (wide ? 130 : 105), y: bottom - (wide ? 400 : 520) };
}

function drawGarage(bounce){
 if(screen !== 'garage') return;
 const { layers, G } = ctx;
 const { v, wide, bottom, safeTop } = edges();
 const car = myCar();
 layers.stage.innerHTML = '';

 G(layers.stage, text('Build & Zoom', wide ? 54 : 56, '#2B3D6B'), 0, safeTop + 12);

 /* Three parking spots, so everyone can keep a car */
 const slotY = safeTop + (wide ? 74 : 90);
 st.cars.forEach((c, i) => {
  const on = i === st.slot;
  const g = button(layers.stage, `<rect x="-68" y="-38" width="136" height="76" rx="18" fill="${on ? '#FFF2B8' : '#fff'}" stroke="${on ? '#F0A500' : '#8FA6C4'}" stroke-width="${on ? 6 : 4}"/><g transform="translate(0 25) scale(.32)">${art.carSvg(c)}</g>`, (i - 1) * 154, slotY, 1, () => {
   st.slot = i;
   save();
   honk(st.cars[i].body);
   drawGarage(true);
  });
  g.setAttribute('aria-label', 'Car ' + (i + 1));
 });

 /* The car on its lift */
 const carY = bottom - (wide ? 268 : 330);
 const size = wide ? 1.32 : 1.45;
 const cx = wide ? -20 : -60;
 G(layers.stage, `<ellipse cy="10" rx="250" ry="26" fill="#4F5D78" opacity=".45"/><rect x="-236" y="-4" width="472" height="20" rx="10" fill="#FFCF33" stroke="#C98A00" stroke-width="4"/>`, cx, carY);
 const shown = G(layers.stage, `<g class="${bounce ? 'pop' : ''}" style="transform-origin:0 0">${art.carSvg(car)}</g>`, cx, carY - 4, size);
 shown.style.cursor = 'pointer';
 shown.btnRepeat = true;
 shown.btn = () => honk(car.body);

 const go = goSpot();
 button(layers.stage, `<g class="pulse"><circle cy="7" r="74" fill="#1E3266" opacity=".35"/><circle r="74" fill="#3FA34D" stroke="#fff" stroke-width="7"/>${text('GO!', 50, '#fff', 18)}</g>`, go.x, go.y, 1, places);

 /* Part picker */
 const tabW = Math.min(158, (v.W - 40) / 4);
 TABS.forEach((t, i) => {
  const on = t.id === tab;
  button(layers.stage, pill(tabW - 10, 50, on ? '#34508F' : '#fff', on ? '#FFCF33' : '#34508F') + text(t.label, 20, on ? '#fff' : '#34508F', 7), (i - 1.5) * tabW, v.ty - 104, 1, () => { tab = t.id; drawGarage(); });
 });
 const list = tab === 'color' ? COLORS.map(id => ({ id })) : { body: BODIES, wheels: WHEELS, extras: EXTRAS }[tab];
 const isOn = id => tab === 'extras' ? car.extras.includes(id) : car[tab] === id;
 ctx.setTray(list.map(o => o.id), { art: id => (isOn(id) ? '<circle r="57" fill="#FFF2B8" stroke="#F0A500" stroke-width="7"/>' : '') + art.partSvg(tab, id, car) }).forEach((g, i) => {
  const o = list[i];
  if(o.label && labels()) g.insertAdjacentHTML('beforeend', `<g transform="translate(0 66)">${pill(Math.max(76, o.label.length * 13 + 22), 28, '#fff', '#34508F')}${text(o.label, 16, '#34508F', 6)}</g>`);
  g.btn = () => {
   if(tab === 'extras') car.extras = isOn(o.id) ? car.extras.filter(e => e !== o.id) : car.extras.concat(o.id);
   else car[tab] = o.id;
   save();
   tone(260, .07, 'square', .08); tone(390, .1, 'square', .08, .08);
   if(tab !== 'color' && isOn(o.id)) ctx.say(o.id);
   drawGarage(true);
  };
 });
}

/* ===== Choosing a place ===== */
function places(){
 screen = 'places';
 clearScreen();
 ctx.setNav('home', garage);
 ctx.setBackdrop((v, l) => {
  const top = -v.cy, bottom = v.H - v.cy;
  l.wall.innerHTML = `<rect x="${-v.W / 2}" y="${top}" width="${v.W}" height="${v.H}" fill="#BDE7FA"/><path d="M${-v.W / 2} ${bottom - 170}Q${-v.W / 4} ${bottom - 250} 0 ${bottom - 170}T${v.W / 2} ${bottom - 180}V${bottom}H${-v.W / 2}Z" fill="#8CCB6E"/><rect x="${-v.W / 2}" y="${bottom - 82}" width="${v.W}" height="82" fill="#5E6485"/><path d="M${-v.W / 2} ${bottom - 40}H${v.W / 2}" stroke="#fff" stroke-width="7" stroke-dasharray="44 34"/>`;
 });
 ctx.setScreen({ say: 'places', layout: drawPlaces, hint: () => null });
 drawPlaces();
 ctx.say('places');
 ctx.idle();
}

function drawPlaces(){
 if(screen !== 'places') return;
 const { layers, G } = ctx;
 const { v, wide, bottom, safeTop } = edges();
 layers.stage.innerHTML = '';
 G(layers.stage, text('Where to?', wide ? 54 : 56, '#2B3D6B'), 0, safeTop + 12);
 button(layers.stage, pill(270, 50, st.easy ? '#FFF2B8' : '#fff', st.easy ? '#F0A500' : '#34508F') + text(st.easy ? 'CAR DRIVES ITSELF' : 'I DRIVE', 20, '#34508F', 7), 0, safeTop + 66, 1, () => { st.easy = !st.easy; save(); drawPlaces(); });

 const cw = wide ? Math.min(290, (v.W - 88) / 3) : Math.min(660, v.W - 80), ch = wide ? 330 : 236;
 const mid = (safeTop + 100 + bottom - 90) / 2;
 PLACES.forEach((p, i) => {
  const x = wide ? (i - 1) * (cw + 26) : 0;
  const y = wide ? mid : mid + (i - 1) * (ch + 22);
  const picW = wide ? cw - 24 : 330, picH = wide ? 180 : ch - 24;
  const px = wide ? -picW / 2 : -cw / 2 + 12, py = -ch / 2 + 12;
  const id = 'bzPic' + p.id;
  const scenery = art.SCENERY[p.id];
  const tx = wide ? 0 : 170, ty = wide ? 72 : -34;
  button(layers.stage, `
   <rect x="${-cw / 2}" y="${-ch / 2 + 8}" width="${cw}" height="${ch}" rx="28" fill="#1E3266" opacity=".25"/>
   <rect x="${-cw / 2}" y="${-ch / 2}" width="${cw}" height="${ch}" rx="28" fill="#fff" stroke="#34508F" stroke-width="5"/>
   <clipPath id="${id}"><rect x="${px}" y="${py}" width="${picW}" height="${picH}" rx="18"/></clipPath>
   <g clip-path="url(#${id})"><rect x="${px}" y="${py}" width="${picW}" height="${picH}" fill="${p.sky[0]}"/>
    <g transform="translate(${px + picW / 2} ${py + picH - 44})"><g transform="translate(${-picW * .3} 0) scale(.78)">${scenery[0]}</g><g transform="translate(${picW * .27} 0) scale(.78)">${scenery[1]}</g>
    <rect x="${-picW}" width="${picW * 2}" height="70" fill="${p.ground}"/><rect x="${-picW}" width="${picW * 2}" height="17" fill="${p.road}"/><g transform="translate(-8 8) scale(.46)">${art.carSvg(myCar())}</g></g></g>
   <g transform="translate(${tx} ${ty})">${text(p.label, wide ? 25 : 27, '#2B3D6B')}
    ${p.ahead.map((h, k) => `<g transform="translate(${(k - (p.ahead.length - 1) / 2) * 60} ${wide ? 42 : 48})">${art.hazardSvg(h)}</g>`).join('')}
    ${st.done[p.id] ? `<g transform="translate(${wide ? cw * .36 : 118} ${wide ? 42 : 48}) scale(.8)">${art.cupSvg()}</g>` : ''}</g>`, x, y, 1, () => drive(p));
 });
}

/* ===== Driving ===== */
function drive(place){
 screen = 'drive';
 clearScreen();
 ctx.setNav('home', places);
 const { layers, G, put, view } = ctx;
 const road = data.buildRoad(place);
 const car = JSON.parse(JSON.stringify(myCar())); // swaps on the road don't change the car in the garage
 const spec = art.body(car.body);
 const itemKind = spec.pickup || 'star';
 const GRAVITY = 1500;

 let x = 180, y = road.height(180), vy = 0, speed = 0, tilt = 0, spin = 0, time = 0;
 let camX = 0, camY = 0, stuck = null, tries = 0, finished = false, got = 0, lastPutt = 0, lastDust = 0, moved = false;
 const holds = new Set();
 let keyGo = false;
 const going = () => !stuck && (finished || st.easy || holds.size > 0 || keyGo);

 /* --- Scenery that slides slower than the road --- */
 ctx.setBackdrop((v, l) => {
  const top = -v.cy;
  l.wall.innerHTML = `<defs><linearGradient id="bzSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${place.sky[0]}"/><stop offset="1" stop-color="${place.sky[1]}"/></linearGradient></defs><rect x="${-v.W / 2}" y="${top}" width="${v.W}" height="${v.H}" fill="url(#bzSky)"/>` +
   (place.night ? `<circle cx="${v.W * .24}" cy="${top + 170}" r="44" fill="#FFF3C4"/>` + Array.from({ length: 22 }, (_, i) => `<circle cx="${((i * 173) % v.W) - v.W / 2}" cy="${top + 40 + (i * 97) % (v.H * .42)}" r="${2 + i % 3}" fill="#fff" opacity=".75"/>`).join('') : `<circle cx="${v.W * .24}" cy="${top + 170}" r="52" fill="#FFE27A"/>`);
 });
 const TILE = 1600;
 const wave = (h, n) => { let d = `M0 0`; for(let i = 0; i < 2 * n; i++) d += `q${TILE / n / 2} ${-h * (1 + (i % n) % 2 * .5)} ${TILE / n} 0`; return d + `V1500H0Z`; };
 const skyline = Array.from({ length: 2 }, (_, k) => [150, 230, 120, 270, 180, 210, 130, 250].map((h, i) => `<rect x="${k * TILE + i * 200 + 12}" y="${-h}" width="150" height="${h + 40}" rx="8" fill="${place.mid}"/>` + [0, 1, 2].map(r => `<rect x="${k * TILE + i * 200 + 34 + (r * 41 + i * 13) % 84}" y="${-h + 22 + r * 34}" width="16" height="20" rx="3" fill="#FFE28A" opacity=".7"/>`).join('')).join('')).join('');
 const far = G(layers.stage, `<path d="${wave(place.id === 'mountain' ? 420 : 210, 3)}" fill="${place.far}"/>`, 0, 0);
 const midHills = G(layers.stage, place.night ? skyline + `<rect y="38" width="${TILE * 2}" height="1500" fill="${place.mid}"/>` : `<path d="${wave(130, 4)}" fill="${place.mid}"/>`, 0, 0);

 /* --- The road, in chunks so only what is on screen is drawn --- */
 const world = G(layers.stage, '', 0, 0);
 const chunks = [];
 const CHUNK = 700;
 const inside = (px, pad) => road.hazards.some(z => z.kind === 'tunnel' && px > z.x0 - pad && px < z.x1 + pad);
 for(let a = -CHUNK; a < road.length + CHUNK * 2; a += CHUNK){
  let back = '';
  for(let i = 0; i < 2; i++){
   const sx = a + 120 + i * 350 + (Math.abs(a) * 7 + i * 91) % 160;
   if(!inside(sx, 260) && Math.abs(sx - road.finish) > 240) back += `<g transform="translate(${sx} ${-road.height(sx) + 4}) scale(${1.05 + (sx * 3 % 7) / 20})">${art.SCENERY[place.id][Math.abs(Math.round(sx / 35)) % art.SCENERY[place.id].length]}</g>`;
  }
  chunks.push({ a, b: a + CHUNK, parts: [G(world, back, 0, 0)] });
 }
 for(const z of road.hazards) if(z.kind === 'tunnel'){
  const w = z.x1 - z.x0;
  const hump = place.night ? '#596096' : '#A9BBD3';
  chunks.push({ a: z.x0 - 200, b: z.x1 + 200, parts: [G(world, `<path d="M-150 10Q-90-300 ${w * .3}-360T${w * .75}-350Q${w + 90}-290 ${w + 150} 10Z" fill="${hump}"/><path d="M0 0V-150Q0-236 86-236H${w - 86}Q${w}-236 ${w}-150V0Z" fill="#141830" stroke="#6B7590" stroke-width="16"/>${Array.from({ length: Math.floor(w / 190) }, (_, i) => `<circle cx="${130 + i * 190}" cy="-196" r="8" fill="#FFE28A" opacity=".55"/>`).join('')}`, z.x0, 0)] });
 }
 for(const c of chunks.slice()){
  if(c.b - c.a !== CHUNK || c.parts.length > 1) continue;
  let top = '';
  for(let px = c.a; px <= c.b + 20; px += 20) top += `${top ? 'L' : 'M'}${px} ${(-road.height(px)).toFixed(1)}`;
  let html = `<path d="${top}V1500H${c.a}Z" fill="${place.ground}"/><path d="${top}" transform="translate(0 72)" fill="none" stroke="${place.deep}" stroke-width="10" opacity=".5"/><path d="${top}" transform="translate(0 13)" fill="none" stroke="${place.road}" stroke-width="30"/><path d="${top}" transform="translate(0 28)" fill="none" stroke="${place.edge}" stroke-width="5"/>`;
  for(const z of road.hazards){
   const s = Math.max(z.x0, c.a), e = Math.min(z.kind === 'ice' ? z.x0 + (z.x1 - z.x0) * .46 : z.x1, c.b + 20);
   if(z.kind === 'tunnel' || s >= e) continue;
   let d = '';
   for(let px = Math.ceil(s / 20) * 20; px <= e; px += 20) d += `${d ? 'L' : 'M'}${px} ${(-road.height(px)).toFixed(1)}`;
   if(d.includes('L')) html += z.kind === 'mud'
    ? `<path d="${d}" transform="translate(0 9)" fill="none" stroke="#6B4423" stroke-width="30"/><path d="${d}" transform="translate(0 2)" fill="none" stroke="#8F6038" stroke-width="8" stroke-dasharray="46 30" stroke-linecap="round"/>`
    : `<path d="${d}" transform="translate(0 9)" fill="none" stroke="#D3EEFF" stroke-width="30"/><path d="${d}" transform="translate(0 4)" fill="none" stroke="#fff" stroke-width="7" stroke-dasharray="60 34" stroke-linecap="round"/>`;
  }
  c.front = html;
 }
 chunks.push({ a: road.finish - 130, b: road.finish + 130, parts: [G(world, art.finishSvg, road.finish, 0)] });
 for(const c of chunks) if(c.front) c.parts.push(G(world, c.front, 0, 0));

 const items = road.items.map(px => ({ x: px, node: G(world, `<g class="${itemKind === 'bin' ? '' : 'bob'}">${art.itemSvg(itemKind)}</g>`, px, -road.height(px) + 2), done: false }));

 /* --- Cars --- */
 function makeCar(c, who, scale){
  const node = G(world, '', 0, 0);
  const o = { node, c, scale, wheels: [] };
  o.draw = () => {
   node.innerHTML = '';
   o.beam = G(node, '<path d="M0-8L330-74V66L0 10Z" fill="#FFF3A6" opacity=".38"/>', art.body(c.body).lamp[0] + 6, art.body(c.body).lamp[1] - art.wheel(c.wheels).r);
   o.beam.style.display = 'none';
   G(node, art.bodySvg(c, who), 0, 0);
   o.wheels = art.wheelSpots(c).map(([wx, wy]) => ({ x: wx, y: wy, node: G(node, art.wheelSvg(c.wheels), wx, wy) }));
  };
  o.draw();
  o.place = (px, py, deg, turn) => {
   put(node, px, py, scale, deg);
   for(const w of o.wheels) put(w.node, w.x, w.y, 1, turn);
  };
  return o;
 }
 const friends = [
  { who: 'bunny', c: { body: 'car', wheels: 'big', color: '#F0709B', extras: ['lights'] }, gap: 250, x: 430, spin: 0 },
  { who: 'frog', c: { body: 'jeep', wheels: 'big', color: '#3FA34D', extras: ['lights'] }, gap: -270, x: 20, spin: 0 }
 ];
 for(const f of friends) f.car = makeCar(f.c, f.who, .6);
 const mine = makeCar(car, 'bear', .86);
 const dust = Array.from({ length: 10 }, () => ({ node: G(world, '<circle r="10"/>', 0, 0), age: 9 }));
 for(const d of dust) d.node.setAttribute('opacity', 0);
 let dustNext = 0;
 function puff(px, py, color, up){
  const d = dust[dustNext++ % dust.length];
  Object.assign(d, { x: px, y: py, vx: -60 - Math.random() * 60, vy: -up - Math.random() * up, age: 0 });
  d.node.firstChild.setAttribute('fill', color);
 }

 /* --- Buttons and counter --- */
 const hud = G(layers.stage, '', 0, 0);
 const showHud = on => { hud.style.display = on ? '' : 'none'; };
 let screenCfg = null;
 let pedal = null, counter = null;
 function drawHud(){
  const { v, wide, top, bottom } = edges();
  hud.innerHTML = '';
  counter = G(hud, '', 0, top + (wide ? 46 : v.k < .7 ? 150 : 60));
  drawCount();
  button(hud, `<circle cy="6" r="58" fill="#1E3266" opacity=".35"/><circle r="58" fill="#FFCF33" stroke="#fff" stroke-width="6"/><path d="M-30-9H-14L10-27V27L-14 9H-30Z" fill="${art.INK}"/><path d="M21-14Q29 0 21 14M31-24Q46 0 31 24" stroke="${art.INK}" stroke-width="6" fill="none" stroke-linecap="round"/>`, -v.W / 2 + 92, bottom - 92, 1, () => honk(car.body)).btnDebounce = 350;
  pedal = st.easy ? null : G(hud, `<circle cy="7" r="76" fill="#1E3266" opacity=".35"/><circle r="76" fill="#3FA34D" stroke="#fff" stroke-width="7"/>${text('GO', 50, '#fff', 18)}`, v.W / 2 - 112, bottom - 108);
  showHud(!stuck && !finished);
 }
 function drawCount(){
  counter.innerHTML = pill(150, 54, '#fff', '#34508F') + `<g transform="translate(-34 ${itemKind === 'star' ? 34 : 19}) scale(.56)">${art.itemSvg(itemKind)}</g>` + `<g transform="translate(26 0)">${text(got, 30, '#2B3D6B', 11)}</g>`;
 }

 const base = () => { const { bottom, v } = edges(); return bottom - Math.max(250, v.H * .3); };
 const home = () => -view.W * (view.W >= 860 ? .2 : .16);

 /* --- Stuck: Bear asks, she picks a part --- */
 function getStuck(z){
  stuck = z;
  tries = 0;
  holds.clear();
  keyGo = false;
  showHud(false);
  if(screenCfg) screenCfg.say = z.ask;
  ctx.say(z.ask);
  later(700, () => { if(stuck === z) showParts(false); });
 }
 function later(ms, f){ ctx.later(f, ms); }
 function showParts(){
  const z = stuck;
  const ids = ['big', 'snow', 'lights'];
  const shift = Math.floor(x) % 3;
  const order = ids.map((_, i) => ids[(i + shift) % 3]);
  const kind = id => id === 'lights' ? 'extras' : 'wheels';
  const hintOn = () => tries > 0 || st.easy;
  const buttons = ctx.setTray(order, { art: id => `<g class="${hintOn() && id === z.need ? 'pulse' : ''}">${art.partSvg(kind(id), id, car)}</g>` });
  buttons.forEach((g, i) => {
   const id = order[i];
   if(hintOn() && id === z.need) g.insertAdjacentHTML('afterbegin', '<circle class="pulse" r="70" fill="#FFCF33"/>');
   if(labels()) g.insertAdjacentHTML('beforeend', `<g transform="translate(0 66)">${pill(96, 28, '#fff', '#34508F')}${text({ big: 'BIG', snow: 'SNOW', lights: 'LIGHTS' }[id], 16, '#34508F', 6)}</g>`);
   g.btn = () => {
    if(stuck !== z) return;
    if(id === z.need) return fixIt(id);
    tries++;
    tone(240, .16, 'sine', .2, 0, 180);
    ctx.say('again');
    showParts();
   };
  });
  ctx.idle();
 }
 function fixIt(id){
  if(id === 'lights') car.extras = car.extras.concat('lights');
  else car.wheels = id;
  mine.draw();
  layers.tray.innerHTML = '';
  tone(330, .08, 'square', .09); tone(495, .1, 'square', .09, .1); tone(660, .16, 'square', .09, .2);
  ctx.burst(home(), base() - 90, ['#FFCF33', '#fff', '#6FC3E8'], 14);
  ctx.say('fix_' + id);
  stuck = null;
  showHud(true);
  if(screenCfg) screenCfg.say = st.easy ? 'easy' : 'drive';
  ctx.idle();
 }

 function collect(it){
  it.done = true;
  got++;
  drawCount();
  if(itemKind === 'bin'){ tone(150, .12, 'square', .1); tone(110, .16, 'square', .1, .12); }
  else if(itemKind === 'fire') Playroom.audio.snd.splash();
  else { tone(880, .12, 'sine', .2); tone(1320, .2, 'sine', .16, .08); }
  const n = it.node, from = n.p, t0 = time;
  it.anim = () => {
   const u = Math.min(1, (time - t0) / .45);
   put(n, from.x + (x - from.x) * u, from.y - 130 * Math.sin(Math.PI * u) , 1 - u * .8, itemKind === 'bin' ? -100 * u : 0);
   if(u >= 1){ n.remove(); it.anim = null; }
  };
 }

 function arrive(){
  finished = true;
  showHud(false);
  st.cups++;
  st.done[place.id]++;
  save();
  if(Playroom.progress) Playroom.progress.unlock('zoom:cup', { count: st.cups });
  Playroom.audio.snd.yay();
  ctx.burst(home() + 120, base() - 190, ['#FFCF33', '#F0507E', '#6CBF5B', '#4CB5F5', '#fff'], 26);
  ctx.say('finish');
  later(3300, () => {
   if(screen !== 'drive') return;
   stopDriving();
   screen = 'card';
   ctx.setScreen({ layout(){}, hint: () => null });
   ctx.setNav('home', garage);
   Playroom.rewards.renderStarCard(ctx, { theme: 'zoom', title: 'ZOOM CUP!', countText: `Total Cups: ${st.cups}`, primaryLabel: 'DRIVE AGAIN!', accent: '#E5432D', onPrimary: places });
  });
 }

 function tick(dt){
  time += dt;
  const go = going();
  const slope = (road.height(x + 20) - road.height(x - 20)) / 40;
  const max = finished ? (x < road.finish + 150 ? 240 : 0) : st.easy ? 290 : spec.max;
  if(go && max){
   speed += (max - speed) * 1.5 * dt - slope * 330 * dt;
   speed = Math.max(speed, Math.min(110, max));
   moved = true;
  }else{
   speed -= (speed * 1.3 + 50) * dt;
   if(slope < 0 && speed > 30) speed -= slope * 200 * dt;
  }
  speed = Math.max(0, Math.min(speed, spec.max * 1.25));
  if(finished && !max) speed = Math.max(0, speed - 420 * dt);

  /* Tricky road: without the right part, the car gently stops */
  const z = road.hazards.find(h => x >= h.stop && x < h.x1 && !hasPart(car, h.need));
  let sink = 0;
  if(z){
   if(!stuck && x < h0(z) + 60){ speed = 0; getStuck(z); }
   if(stuck){
    speed = 0;
    spin += (z.kind === 'tunnel' || time % 1.6 > .8 ? 0 : 900) * dt;
    if(z.kind === 'mud') sink = 14;
   }
  }
  x += speed * dt;
  if(stuck && stuck.kind === 'ice') x = Math.max(stuck.stop, x);

  const ground = road.height(x);
  const before = y;
  vy -= GRAVITY * dt;
  y += vy * dt;
  if(y <= ground){
   if(vy < -520) tone(90, .12, 'sine', .22, 0, 60);
   y = ground;
   vy = dt ? Math.max(-700, Math.min(700, speed * slope)) : 0;
  }
  const air = y - ground > 8;
  const wb = 62;
  const want = air ? Math.max(-14, Math.min(14, -vy / 40)) : -Math.atan2(road.height(x + wb) - road.height(x - wb), wb * 2) * 57.3;
  tilt += (want - tilt) * Math.min(1, dt * (air ? 4 : 14));
  spin += speed * dt / (art.wheel(car.wheels).r * .86) * 57.3;
  const shake = go && !air && !stuck ? Math.sin(time * 42) * 1.1 : stuck && sink ? Math.sin(time * 30) * 1.5 : 0;
  mine.place(x, -y + 6 + sink + shake, tilt, spin);
  const dark = place.night || road.hazards.some(h => h.kind === 'tunnel' && x > h.x0 - 180 && x < h.x1);
  mine.beam.style.display = dark && car.extras.includes('lights') ? '' : 'none';

  for(const f of friends){
   const goal = Math.min(road.finish + (f.gap > 0 ? 330 : 40), x + f.gap + Math.sin(time * .5 + f.gap) * 90);
   const dx = Math.max(0, Math.min(520 * dt, (goal - f.x) * Math.min(1, dt * 1.8)));
   f.x += dx;
   f.spin += dx / 26 * 57.3;
   f.car.place(f.x, -road.height(f.x) - 9, -Math.atan2(road.height(f.x + 45) - road.height(f.x - 45), 90) * 57.3, f.spin);
  }

  for(const it of items){
   if(it.anim) it.anim();
   else if(!it.done && x + 70 > it.x && x - 60 < it.x && y - road.height(it.x) < 90) collect(it);
  }

  if(go && !air && time - lastPutt > .13){ lastPutt = time; tone(62 + speed * .13, .09, 'triangle', .07); }
  if(time - lastDust > .1 && ((go && speed > 60 && !air) || sink)){
   lastDust = time;
   puff(x - 100, -y - 6, sink || (z && z.kind === 'mud') || road.hazards.some(h => h.kind === 'mud' && x > h.x0 && x < h.x1) ? '#7A5028' : place.id === 'mountain' ? '#fff' : '#E8E2D4', sink ? 130 : 45);
  }
  for(const d of dust){
   if(d.age > .6) continue;
   d.age += dt; d.vy += 260 * dt; d.x += d.vx * dt; d.y += d.vy * dt;
   put(d.node, d.x, d.y, .7 + d.age * 2);
   d.node.setAttribute('opacity', Math.max(0, .75 - d.age * 1.25).toFixed(2));
  }
  if(!finished && x > road.finish) arrive();

  /* Camera */
  camX = x - home();
  camY += ((y > 40 ? (y - 40) * .7 : 0) - camY) * Math.min(1, dt * 5);
  const by = base() + camY;
  put(world, -camX, by);
  put(far, -view.W / 2 - ((camX * .12) % TILE + TILE) % TILE, by - 40);
  put(midHills, -view.W / 2 - ((camX * .35) % TILE + TILE) % TILE, by - 6);
  const left = camX - view.W / 2 - 160, right = camX + view.W / 2 + 160;
  for(const c of chunks){
   const show = c.b > left && c.a < right;
   if(show !== c.show){ c.show = show; for(const n of c.parts) n.style.display = show ? '' : 'none'; }
  }
  if(pedal) put(pedal, pedal.p.x, pedal.p.y, holds.size || keyGo ? .9 : 1);
 }
 const h0 = z => z.stop;

 screenCfg = {
  say: st.easy ? 'easy' : 'drive',
  down(p, id){ if(finished || stuck) return; if(st.easy) honk(car.body); else holds.add(id); },
  up(p, id){ holds.delete(id); },
  layout: drawHud,
  hint(){
   if(finished) return null;
   if(stuck){ const i = [...layers.tray.children].findIndex(g => g.key === stuck.need); return tries && i >= 0 ? [[layers.tray.children[i].p.x, view.ty]] : null; }
   return pedal && !going() ? [[pedal.p.x, pedal.p.y]] : null;
  }
 };
 ctx.setScreen(screenCfg);
 drawHud();

 const onKey = on => e => { if(e.key === 'ArrowRight' || e.key === ' '){ e.preventDefault(); keyGo = on && !stuck; } };
 const kd = onKey(true), ku = onKey(false);
 const drop = () => { holds.clear(); keyGo = false; };
 addEventListener('keydown', kd); addEventListener('keyup', ku); addEventListener('blur', drop);
 cleanKeys = () => { removeEventListener('keydown', kd); removeEventListener('keyup', ku); removeEventListener('blur', drop); };

 let prev = 0;
 tick(0);
 rafId = requestAnimationFrame(function step(ms){
  if(screen !== 'drive' || !ctx) return;
  const dt = prev ? Math.min(.034, (ms - prev) / 1000) : .016;
  prev = ms;
  rafId = requestAnimationFrame(step);
  tick(dt);
 });
 ctx.say(st.easy ? 'easy' : 'drive');
 ctx.idle();
}

/* ===== Start and stop ===== */
function mount(c){
 ctx = c;
 st = data.loadState();
 tab = 'body';
 introDone = false;
 garage();
}

function unmount(){
 stopDriving();
 screen = 'off';
 ctx = null;
}

const TREASURES = [
 { key: 'zoom:cup', label: 'ZOOM CUP', bg: '#FFDCD3', icon: art.cupSvg, showCount: true }
];

const REWARDS = {
 theme: 'zoom',
 jokes: [
  { id: 'j_zoom_1', char: 'frog', setup: 'What has four wheels and flies?', punchline: 'A garbage truck!' },
  { id: 'j_zoom_2', char: 'bear', setup: 'What did the traffic light say to the car?', punchline: 'Don’t look, I’m changing!' }
 ],
 cheers: [
  { id: 'c_zoom_1', char: 'bear', text: 'You kept going over every bump and every hill! That’s what great drivers do!' }
 ]
};

Playroom.register({
 id: 'build-and-zoom',
 title: 'Build & Zoom',
 bg: '#CFE3F2',
 themeColor: '#CFE3F2',
 cardBg: '#FFE3DB',
 cardAccent: '#E5432D',
 ageGroup: '4-6',
 ageLabel: '4–6',
 ageMin: 4,
 iconSvg: art.iconSvg,
 lines: data.LINES,
 save: {
  key: data.STORE_KEY,
  prefix: 'zoom:',
  treasures: d => (d.cups | 0) > 0 ? { 'zoom:cup': { count: d.cups | 0 } } : {}
 },
 treasures: TREASURES,
 rewards: REWARDS,
 mount,
 unmount
});
})();
