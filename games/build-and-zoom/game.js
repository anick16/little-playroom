/* Build & Zoom: build a car in the garage, then drive roads that open one after another, or make their own.
   When a road gets tricky, swap a part. Nobody loses. */
(function(){
'use strict';

const Playroom = window.Playroom = window.Playroom || {};
const data = Playroom.buildZoomData;
const art = Playroom.buildZoomArt;
const { BODIES, WHEELS, EXTRAS, COLORS, PLACES, HELPERS, PIECES, ROAD_SLOTS, hasPart, hasPiece, isOpen, hasExtra } = data;

let ctx = null;
let st = null;
let screen = 'garage';
let tab = 'body';
let rafId = 0;
let cleanKeys = null;
let picked = 0; // the road maker's chosen slot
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

function honk(car){
 const body = car.body;
 if(car.extras.includes('horn')) [523, 659, 784, 659, 784, 1047].forEach((f, i) => tone(f, i === 5 ? .4 : .14, 'triangle', .16, i * .12));
 else if(body === 'fire') [0, .22, .44, .66].forEach((t, i) => tone(i % 2 ? 560 : 740, .22, 'triangle', .16, t));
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
   honk(st.cars[i]);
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
 shown.btn = () => honk(car);

 const go = goSpot();
 button(layers.stage, `<g class="pulse"><circle cy="7" r="74" fill="#1E3266" opacity=".35"/><circle r="74" fill="#3FA34D" stroke="#fff" stroke-width="7"/>${text('GO!', 50, '#fff', 18)}</g>`, go.x, go.y, 1, places);

 /* Part picker */
 const tabW = Math.min(158, (v.W - 40) / 4);
 TABS.forEach((t, i) => {
  const on = t.id === tab;
  button(layers.stage, pill(tabW - 10, 50, on ? '#34508F' : '#fff', on ? '#FFCF33' : '#34508F') + text(t.label, 20, on ? '#fff' : '#34508F', 7), (i - 1.5) * tabW, v.ty - 104, 1, () => { tab = t.id; drawGarage(); });
 });
 const list = tab === 'color' ? COLORS.map(id => ({ id })) : { body: BODIES, wheels: WHEELS, extras: EXTRAS.filter(e => hasExtra(st, e.id)) }[tab];
 const isOn = id => tab === 'extras' ? car.extras.includes(id) : car[tab] === id;
 ctx.setTray(list.map(o => o.id), { art: id => (isOn(id) ? '<circle r="57" fill="#FFF2B8" stroke="#F0A500" stroke-width="7"/>' : '') + art.partSvg(tab, id, car) }).forEach((g, i) => {
  const o = list[i];
  if(list.length > 6) ctx.put(g, g.p.x, 0, .76); // room for the parts won on the road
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
 const hint = () => {
  const c = screen === 'places' && mapCards().find(c => !c.p.custom && isOpen(st, c.i) && !st.stages[c.p.id]);
  return c ? [[c.x, c.y]] : null;
 };
 ctx.setScreen({ say: 'places', layout: drawPlaces, hint });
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

 mapCards().forEach(({ p, i, x, y, cw, ch }) => {
  const open = (p.custom || isOpen(st, i)), done = st.stages[p.id] > 0;
  const next = open && !done && !p.custom;
  const picW = cw - 20, picH = ch - 100;
  const px = -picW / 2, py = -ch / 2 + 10;
  const id = 'bzPic' + p.id;
  const scenery = art.SCENERY[p.scene || p.id];
  const icons = p.ahead.slice(0, 4);
  const card = button(layers.stage, `
   ${next ? `<rect class="pulse" x="${-cw / 2 - 9}" y="${-ch / 2 - 9}" width="${cw + 18}" height="${ch + 18}" rx="34" fill="#FFCF33"/>` : ''}
   <rect x="${-cw / 2}" y="${-ch / 2 + 8}" width="${cw}" height="${ch}" rx="26" fill="#1E3266" opacity=".25"/>
   <rect x="${-cw / 2}" y="${-ch / 2}" width="${cw}" height="${ch}" rx="26" fill="#fff" stroke="${next ? '#F0A500' : '#34508F'}" stroke-width="${next ? 7 : 5}"/>
   <clipPath id="${id}"><rect x="${px}" y="${py}" width="${picW}" height="${picH}" rx="18"/></clipPath>
   <g clip-path="url(#${id})"><rect x="${px}" y="${py}" width="${picW}" height="${picH}" fill="${p.sky[0]}"/>
    <g transform="translate(0 ${py + picH - 36})"><g transform="translate(${-picW * .32} 0) scale(.66)">${scenery[0]}</g><g transform="translate(${picW * .3} 0) scale(.66)">${scenery[1]}</g>
    <rect x="${-picW}" width="${picW * 2}" height="70" fill="${p.ground}"/><rect x="${-picW}" width="${picW * 2}" height="14" fill="${p.road}"/><g transform="translate(-4 6) scale(.38)">${art.carSvg(myCar())}</g></g></g>
   <g transform="translate(0 ${ch / 2 - 62})">${text(p.label, Math.min(22, (cw - 16) / (p.label.length * .68)), '#2B3D6B')}</g>
   <g transform="translate(0 ${ch / 2 - 30})">${icons.map((h, k) => `<g transform="translate(${(k - (icons.length - 1) / 2) * 40}) scale(.7)">${art.hazardSvg(h)}</g>`).join('')}</g>
   ${done ? `<g transform="translate(${cw / 2 - 26} ${-ch / 2 + 30}) scale(.8)">${art.cupSvg()}</g>` : ''}
   ${st.gold[p.id] ? `<g transform="translate(${cw / 2 - 72} ${-ch / 2 + 30})">${art.starPath(20, '#FFCF33', '#C98A00')}</g>` : ''}
   ${open ? '' : `<rect x="${-cw / 2}" y="${-ch / 2}" width="${cw}" height="${ch}" rx="26" fill="#2B3D6B" opacity=".6"/><g transform="translate(0 -26)"><path d="M-20 0V-18A20 20 0 0 1 20-18V0" fill="none" stroke="#fff" stroke-width="11"/><rect x="-34" y="-4" width="68" height="54" rx="12" fill="#FFCF33" stroke="#fff" stroke-width="5"/><circle cy="18" r="8" fill="#22304F"/><path d="M0 20V34" stroke="#22304F" stroke-width="7" stroke-linecap="round"/></g>`}
   <g transform="translate(${-cw / 2 + 28} ${-ch / 2 + 28})"><circle r="21" fill="#fff" stroke="#34508F" stroke-width="4"/>${p.custom ? '<path d="M-10 10L-7 1 6-12 12-6-1 7Z" fill="#34508F"/>' : text(i + 1, 25, '#2B3D6B', 9)}</g>`, x, y, 1, () => {
   if(p.custom) return maker();
   if(open) return p.pack ? packing(p) : drive(p);
   tone(220, .12, 'sine', .2, 0, 160);
   ctx.say('locked');
  });
  card.setAttribute('aria-label', p.label + (open ? '' : ' (locked)'));
 });
}

/* The stage cards, then the road maker: five across when wide, three or two across when tall */
const MAKER_CARD = { id: 'maker', label: 'ROAD MAKER', scene: 'hills', custom: true, ahead: ['hill', 'ramp', 'mud'], sky: ['#FFE7A8', '#FFF7DC'], ground: '#86D266', road: '#D9B98A' };
function mapCards(){
 const { v, wide, bottom, safeTop } = edges();
 const list = PLACES.concat(MAKER_CARD);
 const top = safeTop + 108, space = bottom - 30 - top, gap = 18;
 const cols = wide ? 5 : space < 1100 ? 3 : 2, rows = Math.ceil(list.length / cols);
 const cw = Math.min(330, (v.W - 40 - gap * (cols - 1)) / cols);
 const ch = Math.min(270, (space - gap * (rows - 1)) / rows);
 const first = top + (space - (rows * ch + (rows - 1) * gap)) / 2 + ch / 2;
 return list.map((p, i) => {
  const row = Math.floor(i / cols);
  const inRow = Math.min(cols, list.length - row * cols);
  return { p, i, cw, ch, x: (i % cols - (inRow - 1) / 2) * (cw + gap), y: first + row * (ch + gap) };
 });
}

const roadBackdrop = (v, l) => {
 const top = -v.cy, bottom = v.H - v.cy;
 l.wall.innerHTML = `<rect x="${-v.W / 2}" y="${top}" width="${v.W}" height="${v.H}" fill="#BDE7FA"/><path d="M${-v.W / 2} ${bottom - 170}Q${-v.W / 4} ${bottom - 250} 0 ${bottom - 170}T${v.W / 2} ${bottom - 180}V${bottom}H${-v.W / 2}Z" fill="#8CCB6E"/>`;
};
const goButton = (x, y, fn, label = 'GO!') => button(ctx.layers.stage, `<circle cy="7" r="66" fill="#1E3266" opacity=".35"/><circle r="66" fill="#3FA34D" stroke="#fff" stroke-width="7"/>${text(label, 44, '#fff', 16)}`, x, y, 1, fn);
const tile = (on, w = 112, h = 104) => `<rect x="${-w / 2}" y="${-h / 2 + 6}" width="${w}" height="${h}" rx="24" fill="#1E3266" opacity=".25"/><rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="24" fill="${on ? '#FFF2B8' : '#fff'}" stroke="${on ? '#F0A500' : '#34508F'}" stroke-width="${on ? 7 : 4}"/>`;
const easyToggle = (x, y, redraw) => button(ctx.layers.stage, pill(270, 50, st.easy ? '#FFF2B8' : '#fff', st.easy ? '#F0A500' : '#34508F') + text(st.easy ? 'CAR DRIVES ITSELF' : 'I DRIVE', 20, '#34508F', 7), x, y, 1, () => { st.easy = !st.easy; save(); redraw(); });

/* ===== Packing: look at what is ahead, pick wheels and only two helpers ===== */
function packing(place){
 screen = 'pack';
 clearScreen();
 ctx.setNav('home', places);
 ctx.setBackdrop(roadBackdrop);
 const run = Object.assign({}, place, place.make()); // this time's road
 const car = JSON.parse(JSON.stringify(myCar()));
 car.extras = car.extras.filter(e => !HELPERS.includes(e));
 car.wheels = 'road';
 const draw = bounce => {
  if(screen !== 'pack') return;
  const { layers, G } = ctx;
  const { v, wide, bottom, safeTop } = edges();
  layers.stage.innerHTML = '';
  G(layers.stage, text('Pack your car', wide ? 46 : 52, '#2B3D6B'), 0, safeTop + 8);
  const n = run.ahead.length, step = Math.min(104, (v.W - 80) / n);
  G(layers.stage, pill(n * step + 40, 92, '#fff', '#34508F') + run.ahead.map((h, i) => `<g transform="translate(${(i - (n - 1) / 2) * step}) scale(1.25)">${art.hazardSvg(h)}</g>`).join(''), 0, safeTop + 82);
  const have = car.extras.filter(e => HELPERS.includes(e));
  const carY = wide ? safeTop + 375 : (safeTop + 150 + bottom - 420) / 2 + 60;
  G(layers.stage, `<g class="${bounce ? 'pop' : ''}" style="transform-origin:0 0">${art.carSvg(car)}</g>`, -30, carY, 1.1);
  [0, 1].forEach(i => {
   const id = have[i];
   const sx = wide ? 230 + i * 86 : -43 + i * 86, sy = wide ? carY - 60 : carY + 74;
   const html = tile(!!id, 74, 70) + (id ? `<g transform="scale(.6)">${art.partSvg('extras', id, car)}</g>` : text('?', 34, '#8FA6C4', 12));
   if(id) button(layers.stage, html, sx, sy, 1, () => { car.extras = car.extras.filter(e => e !== id); tone(240, .1, 'sine', .16, 0, 170); draw(true); }).setAttribute('aria-label', 'remove ' + id);
   else G(layers.stage, html, sx, sy);
  });
  const rowY = bottom - (wide ? 184 : 300), gapX = Math.min(128, (v.W - 40) / 4);
  HELPERS.forEach((id, i) => {
   const on = car.extras.includes(id);
   const b = button(layers.stage, tile(on, gapX - 14) + art.partSvg('extras', id, car), (i - 1.5) * gapX, rowY, 1, () => {
    if(on){ car.extras = car.extras.filter(e => e !== id); tone(240, .1, 'sine', .16, 0, 170); }
    else if(have.length >= 2){ tone(220, .14, 'sine', .2, 0, 160); ctx.say('full'); return; }
    else{ car.extras = car.extras.concat(id); tone(330, .1, 'square', .08); ctx.say(id); }
    draw(true);
   });
   b.setAttribute('aria-label', 'take ' + id);
  });
  WHEELS.forEach((w, i) => button(layers.stage, tile(car.wheels === w.id, gapX - 14, 96) + `<g transform="scale(.95)">${art.partSvg('wheels', w.id, car)}</g>`, (i - 1) * gapX - (wide ? 0 : 70), bottom - (wide ? 70 : 172), 1, () => { car.wheels = w.id; tone(260, .08, 'square', .08); ctx.say(w.id); draw(true); }).setAttribute('aria-label', 'wheels ' + w.id));
  goButton(wide ? v.W / 2 - 110 : v.W / 2 - 120, bottom - (wide ? 110 : 160), () => drive(run, car)).setAttribute('aria-label', 'start');
 };
 ctx.setScreen({ say: 'pack', layout: () => draw(), hint: () => null });
 draw();
 ctx.say('pack');
 ctx.idle();
}

/* ===== Road Maker ===== */
function maker(){
 screen = 'maker';
 clearScreen();
 ctx.setNav('home', places);
 ctx.setBackdrop(roadBackdrop);
 picked = Math.min(st.road.length, ROAD_SLOTS - 1);
 ctx.setScreen({ say: 'maker', layout: drawMaker, hint: () => null });
 drawMaker();
 ctx.say('maker');
 ctx.idle();
}

function drawMaker(){
 if(screen !== 'maker') return;
 const { layers, G } = ctx;
 const { v, wide, bottom, safeTop } = edges();
 layers.stage.innerHTML = '';
 G(layers.stage, text('My Road', wide ? 50 : 54, '#2B3D6B'), 0, safeTop + 10);
 easyToggle(0, safeTop + 62, drawMaker);

 /* the road, in slots */
 const across = wide ? ROAD_SLOTS : 3, sw = Math.min(150, (v.W - 40) / across);
 const roadY = safeTop + 172;
 for(let i = 0; i < ROAD_SLOTS; i++){
  const x = (i % across - (across - 1) / 2) * sw, y = roadY + Math.floor(i / across) * 124;
  const id = st.road[i];
  const slot = button(layers.stage, `<rect x="${-sw / 2 + 5}" y="-54" width="${sw - 10}" height="108" rx="18" fill="#5E6485" stroke="${i === picked ? '#FFCF33' : '#fff'}" stroke-width="${i === picked ? 8 : 4}"/><path d="M${-sw / 2 + 18} 36H${sw / 2 - 18}" stroke="#fff" stroke-width="5" stroke-dasharray="14 12"/>${id ? `<g transform="translate(0 -8) scale(1.45)">${art.hazardSvg(id)}</g>` : text(i + 1, 30, '#C5CBE3', 6)}`, x, y, 1, () => {
   if(picked === i && st.road[i]){ st.road.splice(i, 1); picked = Math.min(i, st.road.length); tone(240, .12, 'sine', .2, 0, 160); }
   else picked = Math.min(i, st.road.length);
   save();
   drawMaker();
  });
  slot.setAttribute('aria-label', 'road ' + (i + 1));
 }

 /* the pieces */
 const cols = wide ? 7 : 5, pw = Math.min(108, (v.W - 30) / cols);
 const top = roadY + (wide ? 150 : 270);
 PIECES.forEach((p, k) => {
  const open = hasPiece(st, p);
  const row = Math.floor(k / cols), inRow = Math.min(cols, PIECES.length - row * cols);
  const piece = button(layers.stage, tile(false, pw - 10, 92) + `<g transform="scale(1.35)" opacity="${open ? 1 : .25}">${art.hazardSvg(p.id)}</g>` + (open ? '' : '<g transform="translate(24 20) scale(.45)"><path d="M-20 0V-18A20 20 0 0 1 20-18V0" fill="none" stroke="#22304F" stroke-width="11"/><rect x="-34" y="-4" width="68" height="54" rx="12" fill="#FFCF33"/></g>'), (k % cols - (inRow - 1) / 2) * pw, top + row * 108, 1, () => {
   if(!open){ tone(220, .12, 'sine', .2, 0, 160); ctx.say('locked'); return; }
   st.road[picked] = p.id;
   picked = Math.min(st.road.length, ROAD_SLOTS - 1);
   save();
   tone(440, .08, 'triangle', .14); tone(660, .12, 'triangle', .12, .07);
   drawMaker();
  });
  piece.setAttribute('aria-label', 'piece ' + p.id);
 });

 goButton(v.W / 2 - 100, bottom - 96, () => {
  if(!st.road.length){ ctx.say('makerEmpty'); return; }
  drive(data.makerPlace(st.road));
 });
 button(layers.stage, pill(150, 58, '#fff', '#E5432D') + text('CLEAR', 22, '#E5432D', 8), -v.W / 2 + 106, bottom - 90, 1, () => { st.road = []; picked = 0; save(); tone(300, .2, 'sine', .2, 0, 120); drawMaker(); });
}

/* ===== Driving ===== */
function drive(place, packed){
 screen = 'drive';
 clearScreen();
 ctx.setNav('home', place.custom ? maker : places);
 const { layers, G, put, view } = ctx;
 const road = data.buildRoad(place);
 const car = JSON.parse(JSON.stringify(packed || myCar())); // swaps on the road don't change the car in the garage
 if(place.cake) car.extras = car.extras.filter(e => e !== 'crown'); // the cake rides where the crown goes
 const glowAfter = place.glowAfter || 1;
 const spec = art.body(car.body);
 const itemKind = spec.pickup || 'star';
 const GRAVITY = 1500;
 const zonesOf = kind => road.zones.filter(z => z.kind === kind);
 const zoneAt = (kind, px) => road.zones.find(z => z.kind === kind && px >= z.x0 && px < z.x1);
 const clamp = (n, a, b) => Math.max(a, Math.min(b, n));

 const me = { x: 180, y: road.height(180), vy: 0, air: false };
 let speed = 0, tilt = 0, spin = 0, time = 0, boostUntil = 0, susp = 0, suspV = 0, wet = null, onBridge = null;
 let flight = null, wobble = 0, cakeOff = 0, stops = 0, drops = 0, misses = 0;
 let slowTold = place.cake && !st.easy ? (road.zones.find(g => g.kind === 'rough' && g.x0 < 900) || false) : false;
 const CAKE_LIMIT = 215; // faster than this on the bumps and the cake starts to slide
 let camX = 0, camY = 0, stuck = null, tries = 0, finished = false, got = 0, lastPutt = 0, lastDust = 0, lastCreak = 0;
 const holds = new Set();
 let keyGo = false;
 const going = () => !stuck && (finished || st.easy || holds.size > 0 || keyGo);

 /* A log bridge sags under whoever is on it */
 function sag(px, at){
  const z = zoneAt('bridge', at);
  if(!z) return 0;
  const u = (at - z.x0) / (z.x1 - z.x0);
  return (44 + Math.sin(time * 9) * 7) * Math.sin(Math.PI * u) * Math.max(0, 1 - Math.abs(px - at) / 230);
 }
 /* Gravity, hills and jumps for one car. Returns how hard it landed */
 function ride(r, v, dt){
  const under = road.height(r.x) - sag(r.x, r.x);
  r.vy -= GRAVITY * dt;
  r.y += r.vy * dt;
  let impact = 0;
  if(r.y <= under){
   if(r.air && r.vy < -330) impact = -r.vy;
   r.y = under;
   r.vy = dt ? clamp(v * (road.height(r.x) - road.height(r.x - 12)) / 12, -700, 700) : 0;
  }
  r.air = r.y - under > 8;
  return impact;
 }
 /* Which way a car leans */
 function lean(r){
  if(r.air) return clamp(-r.vy / 40, -16, 16);
  const ramp = zoneAt('ramp', r.x);
  if(ramp && r.x < ramp.lip) return -Math.atan2(road.height(r.x) - road.height(r.x - 50), 50) * 57.3;
  return -Math.atan2(road.height(r.x + 62) - road.height(r.x - 62), 124) * 57.3;
 }

 /* --- Scenery that slides slower than the road --- */
 ctx.setBackdrop((v, l) => {
  const top = -v.cy;
  l.wall.innerHTML = `<defs><linearGradient id="bzSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${place.sky[0]}"/><stop offset="1" stop-color="${place.sky[1]}"/></linearGradient></defs><rect x="${-v.W / 2}" y="${top}" width="${v.W}" height="${v.H}" fill="url(#bzSky)"/>` +
   (place.night ? `<circle cx="${v.W * .24}" cy="${top + 170}" r="44" fill="#FFF3C4"/>` + Array.from({ length: 22 }, (_, i) => `<circle cx="${((i * 173) % v.W) - v.W / 2}" cy="${top + 40 + (i * 97) % (v.H * .42)}" r="${2 + i % 3}" fill="#fff" opacity=".75"/>`).join('') : `<circle cx="${v.W * .24}" cy="${top + 170}" r="52" fill="#FFE27A"/>`);
 });
 const TILE = 1600;
 const wave = (h, n) => { let d = `M0 0`; for(let i = 0; i < 2 * n; i++) d += `q${TILE / n / 2} ${-h * (1 + (i % n) % 2 * .5)} ${TILE / n} 0`; return d + `V1500H0Z`; };
 const skyline = Array.from({ length: 2 }, (_, k) => [150, 230, 120, 270, 180, 210, 130, 250].map((h, i) => `<rect x="${k * TILE + i * 200 + 12}" y="${-h}" width="150" height="${h + 40}" rx="8" fill="${place.mid}"/>` + [0, 1, 2].map(r => `<rect x="${k * TILE + i * 200 + 34 + (r * 41 + i * 13) % 84}" y="${-h + 22 + r * 34}" width="16" height="20" rx="3" fill="#FFE28A" opacity=".7"/>`).join('')).join('')).join('');
 const far = G(layers.stage, `<path d="${wave(place.peaks ? 420 : 210, 3)}" fill="${place.far}"/>`, 0, 0);
 const midHills = G(layers.stage, place.night ? skyline + `<rect y="38" width="${TILE * 2}" height="1500" fill="${place.mid}"/>` : `<path d="${wave(130, 4)}" fill="${place.mid}"/>`, 0, 0);

 /* --- The road, in chunks so only what is on screen is drawn --- */
 const world = G(layers.stage, '', 0, 0);
 const chunks = [];
 const CHUNK = 700;
 const piece = (a, b, html, x = 0, y = 0) => { const node = G(world, html, x, y); chunks.push({ a, b, parts: [node] }); return node; };
 const inside = (px, pad) => road.zones.some(z => z.kind !== 'mud' && z.kind !== 'ice' && z.kind !== 'boost' && z.kind !== 'climb' && px > z.x0 - pad && px < z.x1 + pad);
 for(let a = -CHUNK; a < road.length + CHUNK * 2; a += CHUNK){
  let back = '';
  for(let i = 0; i < 2; i++){
   const sx = a + 120 + i * 350 + (Math.abs(a) * 7 + i * 91) % 160;
   if(!inside(sx, 200) && Math.abs(sx - road.finish) > 240) back += `<g transform="translate(${sx} ${-road.ground(sx) + 4}) scale(${1.05 + (sx * 3 % 7) / 20})">${art.SCENERY[place.scene || place.id][Math.abs(Math.round(sx / 35)) % art.SCENERY[place.scene || place.id].length]}</g>`;
  }
  piece(a, a + CHUNK, back);
 }
 for(const z of zonesOf('tunnel')){
  const w = z.x1 - z.x0;
  const hump = place.night ? '#596096' : '#A9BBD3';
  piece(z.x0 - 200, z.x1 + 200, `<path d="M-150 10Q-90-300 ${w * .3}-360T${w * .75}-350Q${w + 90}-290 ${w + 150} 10Z" fill="${hump}"/><path d="M0 0V-150Q0-236 86-236H${w - 86}Q${w}-236 ${w}-150V0Z" fill="#141830" stroke="#6B7590" stroke-width="16"/>${Array.from({ length: Math.floor(w / 190) }, (_, i) => `<circle cx="${130 + i * 190}" cy="-196" r="8" fill="#FFE28A" opacity=".55"/>`).join('')}`, z.x0, 0);
 }
 for(let a = -CHUNK; a < road.length + CHUNK * 2; a += CHUNK){
  const b = a + CHUNK;
  let top = '';
  for(let px = a; px <= b + 20; px += 20) top += `${top ? 'L' : 'M'}${px} ${(-road.ground(px)).toFixed(1)}`;
  let html = `<path d="${top}V1500H${a}Z" fill="${place.ground}"/><path d="${top}" transform="translate(0 72)" fill="none" stroke="${place.deep}" stroke-width="10" opacity=".5"/><path d="${top}" transform="translate(0 13)" fill="none" stroke="${place.road}" stroke-width="30"/><path d="${top}" transform="translate(0 28)" fill="none" stroke="${place.edge}" stroke-width="5"/>`;
  for(const z of road.zones){
   if(z.kind !== 'mud' && z.kind !== 'ice') continue;
   const from = Math.max(z.x0, a), to = Math.min(z.kind === 'ice' ? z.x0 + (z.x1 - z.x0) * .46 : z.x1, b + 20);
   if(from >= to) continue;
   let d = '';
   for(let px = Math.ceil(from / 20) * 20; px <= to; px += 20) d += `${d ? 'L' : 'M'}${px} ${(-road.ground(px)).toFixed(1)}`;
   if(d.includes('L')) html += z.kind === 'mud'
    ? `<path d="${d}" transform="translate(0 9)" fill="none" stroke="#6B4423" stroke-width="30"/><path d="${d}" transform="translate(0 2)" fill="none" stroke="#8F6038" stroke-width="8" stroke-dasharray="46 30" stroke-linecap="round"/>`
    : `<path d="${d}" transform="translate(0 9)" fill="none" stroke="#D3EEFF" stroke-width="30"/><path d="${d}" transform="translate(0 4)" fill="none" stroke="#fff" stroke-width="7" stroke-dasharray="60 34" stroke-linecap="round"/>`;
  }
  piece(a, b, html);
 }

 for(const z of zonesOf('boost')) piece(z.x0, z.x1, `<rect y="-2" width="${z.x1 - z.x0}" height="22" rx="11" fill="#FF7A2F"/>` + [0, 1, 2, 3].map(i => `<path d="M${28 + i * 56} 1l20 8-20 8" fill="none" stroke="#FFF3A6" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>`).join(''), z.x0, 0);
 for(const z of zonesOf('ramp')){
  const w = z.lip - z.x0;
  let top = '';
  for(let i = 0; i <= 12; i++) top += `L${(w * i / 12).toFixed(1)} ${(-road.height(z.x0 + w * i / 12 - (i === 12 ? .1 : 0))).toFixed(1)}`;
  piece(z.x0, z.lip + 40, `<path d="M0 0${top}V0Z" fill="#C98A4B" stroke="#7A4E2B" stroke-width="6" stroke-linejoin="round"/>` + [.45, .65, .85].map(u => `<path d="M${w * u} 0V${-road.height(z.x0 + w * u) + 8}" stroke="#7A4E2B" stroke-width="6"/>`).join('') + `<path d="M${w} ${-z.h - 4}V0" stroke="#FFCF33" stroke-width="10"/>`, z.x0, 0);
 }
 for(const z of zonesOf('creek')) piece(z.x0, z.x1, `<path d="M0-4H${z.x1 - z.x0}L${z.x1 - z.x0 - 40} 74H40Z" fill="#2E8FD0"/>`, z.x0, 0);
 for(const z of zonesOf('gap')){
  const w = z.far - z.lip;
  piece(z.lip - 20, z.far + 20, `<path d="M0-4H${w}L${w - 34} 320H34Z" fill="#5B3F2E"/><path d="M22 210H${w - 22}L${w - 34} 320H34Z" fill="#3E9BD8"/><path d="M60 250h60M${w - 130} 272h70" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".6"/><path d="M${w} -6V-60" stroke="#7A4E2B" stroke-width="8"/><path d="M${w} -60l34 12-34 12Z" fill="#FFCF33"/>`, z.lip, 0);
 }
 if(place.cake) for(const z of zonesOf('rough')) piece(z.x0 - 330, z.x0 - 230, art.slowSvg, z.x0 - 280, -road.height(z.x0 - 280));
 const bridges = zonesOf('bridge').map(z => {
  const w = z.x1 - z.x0;
  const posts = [0, w].map(px => `<path d="M${px} 20V-64" stroke="#7A4E2B" stroke-width="16" stroke-linecap="round"/>`).join('');
  piece(z.x0 - 40, z.x1 + 40, `<path d="M0-4L40 210H${w - 40}L${w}-4Z" fill="#7A5B45"/><path d="M28 150H${w - 28}L${w - 40} 210H40Z" fill="#3E9BD8"/><path d="M80 176h60M${w * .45} 188h70M${w - 170} 172h60" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".6"/>${posts}`, z.x0, 0);
  const deck = piece(z.x0 - 40, z.x1 + 40, '');
  const n = Math.round(w / 46);
  const logs = Array.from({ length: n + 1 }, (_, i) => ({ x: z.x0 + i * w / n, node: G(deck, '<rect x="-20" y="-3" width="40" height="24" rx="11" fill="#B07A45" stroke="#7A4E2B" stroke-width="4"/>', 0, 0) }));
  return { z, logs };
 });
 piece(road.finish - 130, road.finish + 130, art.finishSvg, road.finish, 0);

 const items = road.items.map(px => ({ x: px, node: G(world, `<g class="${itemKind === 'bin' ? '' : 'bob'}">${art.itemSvg(itemKind)}</g>`, px, -road.height(px) + 2), done: false }));

 /* --- Cars --- */
 function makeCar(c, who, scale){
  const node = G(world, '', 0, 0);
  const o = { node, c, scale, wheels: [] };
  o.draw = () => {
   node.innerHTML = '';
   const b = art.body(c.body), r = art.wheel(c.wheels).r;
   o.beam = G(node, '<path d="M0-8L330-74V66L0 10Z" fill="#FFF3A6" opacity=".38"/>', b.lamp[0] + 6, b.lamp[1] - r);
   o.beam.style.display = 'none';
   o.flame = G(node, '<g class="pulse"><path d="M6-13Q-70 0 6 13Q-10 0 6-13Z" fill="#FF7A2F"/><path d="M6-7Q-36 0 6 7Z" fill="#FFCF33"/></g>', b.rear - 40, -30 - r);
   o.flame.style.display = 'none';
   o.body = G(node, art.bodySvg(c, who), 0, 0);
   if(place.cake && who === 'bear') o.cake = G(o.body, art.cakeSvg, b.crown[0], b.crown[1] - r);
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
  { who: 'bunny', c: { body: 'car', wheels: 'big', color: '#F0709B', extras: ['lights'] }, gap: 250, x: 430 },
  { who: 'frog', c: { body: 'jeep', wheels: 'big', color: '#3FA34D', extras: ['lights'] }, gap: -270, x: 20 }
 ];
 for(const f of friends){ Object.assign(f, { spin: 0, y: road.height(f.x), vy: 0, air: false }); f.car = makeCar(f.c, f.who, .6); }
 const mine = makeCar(car, 'bear', .86);
 const balloons = G(world, art.balloonsSvg, 0, 0);
 balloons.style.display = 'none';
 const falling = G(world, art.chuteSvg + art.cakeSvg, 0, 0);
 falling.style.display = 'none';
 const dust = Array.from({ length: 16 }, () => ({ node: G(world, '<circle r="10"/>', 0, 0), age: 9 }));
 for(const d of dust) d.node.setAttribute('opacity', 0);
 let dustNext = 0;
 function puff(px, py, color, up){
  const d = dust[dustNext++ % dust.length];
  Object.assign(d, { x: px, y: py, vx: -60 - Math.random() * 60, vy: -up - Math.random() * up, age: 0 });
  d.node.firstChild.setAttribute('fill', color);
 }

 /* Water and snow piles go in front of the cars */
 for(const z of zonesOf('creek')){
  const w = z.x1 - z.x0;
  let waves = '';
  for(let i = 0; i < Math.floor((w - 40) / 60); i++) waves += 'q15-10 30 0t30 0';
  const end = 20 + Math.floor((w - 40) / 60) * 60;
  piece(z.x0, z.x1, `<path d="M20-20${waves}L${end - 14} 66H34Z" fill="#4CB5F5" opacity=".78"/><path d="M20-20${waves}" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round"/>` +
   [0, w].map(px => `<ellipse cx="${px}" cy="6" rx="34" ry="17" fill="#9AA5B8" stroke="#6E7A94" stroke-width="4"/>`).join(''), z.x0, 0);
 }
 const drifts = zonesOf('drift').map(z => ({ z, gone: false, node: piece(z.x0 - 40, z.x1 + 40, `<path d="M-44 10C10 0 34-128 100-128S196 0 248 10Z" fill="#fff" stroke="#7FA9D8" stroke-width="7" stroke-linejoin="round"/><path d="M112-124C150-110 170-30 236 8H150C166-40 146-100 112-124Z" fill="#CFE2F7"/><g fill="#fff" stroke="#7FA9D8" stroke-width="5"><circle cx="-24" cy="-6" r="17"/><circle cx="6" cy="0" r="12"/><circle cx="214" cy="-4" r="15"/></g><path d="M62-62l14 14M76-62l-14 14M118-34l12 12M130-34l-12 12M84-100l10 10M94-100l-10 10" stroke="#9FC0E4" stroke-width="5" stroke-linecap="round"/>`, z.x0, 0) }));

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
  button(hud, `<circle cy="6" r="58" fill="#1E3266" opacity=".35"/><circle r="58" fill="#FFCF33" stroke="#fff" stroke-width="6"/><path d="M-30-9H-14L10-27V27L-14 9H-30Z" fill="${art.INK}"/><path d="M21-14Q29 0 21 14M31-24Q46 0 31 24" stroke="${art.INK}" stroke-width="6" fill="none" stroke-linecap="round"/>`, -v.W / 2 + 92, bottom - 92, 1, () => honk(car)).btnDebounce = 350;
  pedal = st.easy ? null : G(hud, `<circle cy="7" r="76" fill="#1E3266" opacity=".35"/><circle r="76" fill="#3FA34D" stroke="#fff" stroke-width="7"/>${text('GO', 50, '#fff', 18)}`, v.W / 2 - 112, bottom - 108);
  showHud(!stuck && !finished);
 }
 function drawCount(){
  counter.innerHTML = pill(150, 54, '#fff', '#34508F') + `<g transform="translate(-34 ${itemKind === 'star' ? 34 : 19}) scale(.56)">${art.itemSvg(itemKind)}</g>` + `<g transform="translate(26 0)">${text(got, 30, '#2B3D6B', 11)}</g>`;
 }

 const base = () => { const { bottom, v } = edges(); return bottom - Math.max(250, v.H * .3); };
 const home = () => -view.W * (view.W >= 860 ? .2 : .16);

 /* --- Stuck: Bear asks, she picks a part --- */
 const PART_TAB = id => WHEELS.some(w => w.id === id) ? 'wheels' : 'extras';
 const PART_NAME = { big: 'BIG', snow: 'SNOW', road: 'ROAD', lights: 'LIGHTS', floats: 'FLOATS', rocket: 'ROCKET', plow: 'PLOW' };
 function getStuck(z){
  stuck = z;
  tries = 0;
  stops++;
  holds.clear();
  keyGo = false;
  showHud(false);
  if(screenCfg) screenCfg.say = z.ask;
  ctx.say(z.ask);
  /* the right part and two others, in a mixed-up order */
  const turn = Math.floor(me.x);
  const wrong = Object.keys(PART_NAME).filter(id => id !== z.need);
  const mixed = wrong.map((_, i) => wrong[(i + turn) % wrong.length]);
  const picks = mixed.filter(id => !hasPart(car, id)).concat(mixed.filter(id => hasPart(car, id))).slice(0, 2); // parts not on the car yet come first
  picks.splice(turn % 3, 0, z.need);
  z.picks = picks;
  later(700, () => { if(stuck === z) showParts(); });
 }
 function later(ms, f){ ctx.later(f, ms); }
 function showParts(){
  const z = stuck;
  const order = z.picks;
  const hintOn = () => tries >= glowAfter || st.easy;
  const buttons = ctx.setTray(order, { art: id => `<g class="${hintOn() && id === z.need ? 'pulse' : ''}">${art.partSvg(PART_TAB(id), id, car)}</g>` });
  buttons.forEach((g, i) => {
   const id = order[i];
   if(hintOn() && id === z.need) g.insertAdjacentHTML('afterbegin', '<circle class="pulse" r="70" fill="#FFCF33"/>');
   if(labels()) g.insertAdjacentHTML('beforeend', `<g transform="translate(0 66)">${pill(96, 28, '#fff', '#34508F')}${text(PART_NAME[id], 16, '#34508F', 6)}</g>`);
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
  if(PART_TAB(id) === 'wheels') car.wheels = id;
  else{
   const have = car.extras.filter(e => HELPERS.includes(e));
   if(place.pack && have.length >= 2){ // still only two fit: leave one behind
    const later = road.hazards.filter(h => h.x1 > me.x).map(h => h.need);
    const out = have.find(e => !later.includes(e)) || have[0];
    car.extras = car.extras.filter(e => e !== out);
   }
   car.extras = car.extras.concat(id);
  }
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
   put(n, from.x + (me.x - from.x) * u, from.y - 130 * Math.sin(Math.PI * u) , 1 - u * .8, itemKind === 'bin' ? -100 * u : 0);
   if(u >= 1){ n.remove(); it.anim = null; }
  };
 }

 function arrive(){
  finished = true;
  showHud(false);
  const first = !place.custom && !st.stages[place.id];
  st.cups++;
  if(!place.custom) st.stages[place.id]++;
  const prize = first ? EXTRAS.find(e => e.id === place.reward) : null;
  const pieces = first ? PIECES.filter(p => p.from === place.id) : [];
  if(prize && (prize.id === 'horn' || prize.id === 'crown')){ // just for fun, so it goes straight on; the others she chooses
   const mineNow = st.cars[st.slot];
   if(!mineNow.extras.includes(prize.id)) mineNow.extras = EXTRAS.map(e => e.id).filter(id => id === prize.id || mineNow.extras.includes(id));
  }
  /* Gold star: a clean drive on the harder roads. Asking for a hint never costs it */
  const clean = place.id === 'pack' ? stops === 0 : place.id === 'cake' ? drops === 0 : place.id === 'gap' ? misses === 0 : place.id === 'grand' ? drops + misses === 0 : false;
  const gold = clean && !st.easy;
  if(gold) st.gold[place.id] = true;
  save();
  if(Playroom.progress) Playroom.progress.unlock('zoom:cup', { count: st.cups });
  Playroom.audio.snd.yay();
  ctx.burst(home() + 120, base() - 190, ['#FFCF33', '#F0507E', '#6CBF5B', '#4CB5F5', '#fff'], 26);
  if(place.rally) [600, 1300].forEach((ms, i) => later(ms, () => { if(screen === 'drive') ctx.burst((i ? 1 : -1) * view.W * .25, base() - 260, ['#FFCF33', '#F0507E', '#6CBF5B', '#4CB5F5', '#fff'], 24); }));
  const show = prize ? `<g transform="scale(1.6)">${art.partSvg('extras', prize.id, car)}</g>`
   : gold ? art.starPath(72, '#FFCF33', '#C98A00')
   : pieces.map((p, i) => `<g transform="translate(${(i - (pieces.length - 1) / 2) * 76}) scale(1.6)">${art.hazardSvg(p.id)}</g>`).join('');
  if(show){
   const { safeTop } = edges();
   G(layers.stage, `<g class="pop"><circle r="104" fill="#fff" stroke="#FFCF33" stroke-width="11"/>${show}</g>`, 0, safeTop + 190);
  }
  ctx.say(prize ? 'won_' + prize.id : gold ? 'gold' : pieces.length ? 'newPieces' : 'finish');
  later(show ? 4600 : 3300, () => {
   if(screen !== 'drive') return;
   stopDriving();
   screen = 'card';
   ctx.setScreen({ layout(){}, hint: () => null });
   ctx.setNav('home', garage);
   const next = first && place.id !== PLACES[PLACES.length - 1].id;
   const note = prize ? `New: ${prize.label}!` : gold ? 'GOLD STAR!' : pieces.length ? 'New road pieces!' : `Total Cups: ${st.cups}`;
   Playroom.rewards.renderStarCard(ctx, { theme: 'zoom', title: 'ZOOM CUP!', countText: note, primaryLabel: next ? 'NEXT ROAD!' : 'DRIVE AGAIN!', accent: '#E5432D', onPrimary: place.custom ? maker : places });
  });
 }

 /* --- The big jump: fly over, or float back on balloons and try again --- */
 function jump(z){
  const lipY = road.height(z.lip - 1);
  const made = speed >= 265 || st.easy || misses >= 3; // after three tries she gets a push
  if(made){
   tone(300, .7, 'sine', .16, 0, 900);
   flight = { t: 0, dur: .95, x0: me.x, y0: lipY, x1: z.far + 50, y1: 0, arc: 150, turn: -14 };
  }else{
   misses++;
   tone(500, .6, 'sine', .18, 0, 160);
   flight = { t: 0, dur: .7, x0: me.x, y0: lipY, x1: z.lip + 120, y1: -190, arc: 40, turn: 18, then: () => {
    Playroom.audio.snd.splash();
    ctx.say('gapAgain');
    flight = { t: 0, dur: 1.8, x0: me.x, y0: me.y, x1: z.x0 + 80, y1: 0, arc: 230, turn: 0, float: true, then: () => { speed = 0; } };
   } };
  }
 }
 /* --- The cake slides off and floats back on a parachute --- */
 function dropCake(){
  drops++;
  wobble = 0;
  cakeOff = 2.6;
  speed = 0; // a finger still on GO carries on once the cake is back
  tone(400, .5, 'sine', .18, 0, 130);
  ctx.say('cakeOops');
 }

 function tick(dt){
  time += dt;
  if(cakeOff > 0) cakeOff -= dt;
  const go = going() && cakeOff <= 0 && !flight;
  if(zoneAt('boost', me.x) && !me.air){
   if(boostUntil <= time){ tone(300, .5, 'sawtooth', .06, 0, 900); Playroom.audio.snd.swish(); }
   boostUntil = time + 1.1;
  }
  const climb = zoneAt('climb', me.x);
  const rocket = car.extras.includes('rocket');
  const blasting = rocket && go && !finished && (time < boostUntil || (climb && me.x < climb.x0 + (climb.x1 - climb.x0) * .42));
  const fast = time < boostUntil || blasting;
  const slope = me.air ? 0 : clamp((road.height(me.x) - road.height(me.x - 24)) / 24, -1, 1);
  const bumpy = place.cake && zoneAt('rough', me.x);
  const max = finished ? (me.x < road.finish + 150 ? 240 : 0) : st.easy ? (bumpy ? 190 : 290) : bumpy && drops >= 3 ? 190 : spec.max * (fast ? 1.4 : 1); // after three cakes the car eases itself over
  if(go && max){
   speed += (max - speed) * (fast ? 4 : 1.5) * dt - (blasting ? 0 : slope * 330 * dt);
   speed = Math.max(speed, Math.min(110, max));
  }else if(!me.air){
   speed -= (speed * 1.3 + 50) * dt;
   if(slope < 0 && speed > 30) speed -= slope * 200 * dt;
  }
  speed = clamp(speed, 0, spec.max * 1.5);
  if(cakeOff > 0) speed = 0;
  if(finished && !max) speed = Math.max(0, speed - 420 * dt);

  /* Tricky road: without the right part, the car gently stops */
  const z = road.hazards.find(h => me.x >= h.stop && me.x < h.x1 && !hasPart(car, h.need));
  let sink = 0;
  if(z){
   if(!stuck && me.x < z.stop + 60){ speed = 0; getStuck(z); }
   if(stuck){
    speed = 0;
    spin += (z.kind === 'tunnel' || z.kind === 'creek' || time % 1.6 > .8 ? 0 : 900) * dt;
    if(z.kind === 'mud') sink = 14;
   }
  }
  let impact = 0;
  if(flight){
   const fl = flight;
   fl.t += dt;
   const u = Math.min(1, fl.t / fl.dur);
   me.x = fl.x0 + (fl.x1 - fl.x0) * u;
   me.y = fl.y0 + (fl.y1 - fl.y0) * u + Math.sin(Math.PI * u) * fl.arc;
   me.vy = 0;
   me.air = true;
   if(u >= 1){
    flight = null;
    me.air = false;
    if(fl.then) fl.then();
    else{ me.y = road.height(me.x); if(!fl.float) impact = 420; }
   }
  }else{
   const before = me.x;
   me.x += speed * dt;
   const pit = road.zones.find(g => g.kind === 'gap' && before < g.lip && me.x >= g.lip);
   if(pit){ me.x = pit.lip; jump(pit); }
   else impact = ride(me, speed, dt);
  }

  /* The cake wobbles when the bumps are taken too fast */
  if(mine.cake){
   if(bumpy && !st.easy && drops < 3 && !finished && speed > CAKE_LIMIT && cakeOff <= 0) wobble += dt;
   else wobble = Math.max(0, wobble - dt * 2);
   if(wobble > .5) dropCake();
   const b = art.body(car.body), r = art.wheel(car.wheels).r;
   put(mine.cake, b.crown[0] + Math.sin(time * 24) * wobble * 22, b.crown[1] - r, 1, Math.sin(time * 24) * wobble * 55);
   mine.cake.style.display = cakeOff > 0 ? 'none' : '';
   falling.style.display = cakeOff > 0 ? '' : 'none';
   if(cakeOff > 0){ // up and away, then gently down onto the car again
    const u = 1 - cakeOff / 2.6;
    put(falling, me.x + Math.sin(u * Math.PI) * -150, -me.y - 110 - Math.sin(Math.PI * Math.min(1, u * 1.3)) * 170, .86, Math.sin(time * 4) * 8);
   }
   const near = road.zones.find(g => g.kind === 'rough' && me.x > g.x0 - 420 && me.x < g.x0 - 100);
   if(near && !slowTold && !st.easy){ slowTold = near; ctx.say('cake'); }
   else if(slowTold && !near && me.x > slowTold.x1) slowTold = false;
  }
  if(impact){ tone(90, .12, 'sine', .22, 0, 60); suspV = Math.min(230, impact * .4); for(let i = 0; i < 4; i++) puff(me.x - 60 + i * 40, -me.y - 4, '#E8E2D4', 60); }
  suspV += (-220 * susp - 15 * suspV) * dt;
  susp += suspV * dt;
  put(mine.body, 0, susp);

  /* Water: the floats bob */
  const creek = zoneAt('creek', me.x);
  if(creek && creek !== wet) Playroom.audio.snd.splash();
  wet = creek;
  /* Bridge: it creaks and wobbles */
  const bridge = zoneAt('bridge', me.x);
  if(bridge && bridge !== onBridge && !finished) ctx.say('bridge');
  onBridge = bridge;
  if(bridge && speed > 60 && time - lastCreak > .34){ lastCreak = time; tone(150 + (lastCreak * 97 % 60), .1, 'triangle', .1, 0, 100); }
  /* Snow piles: the plow bursts through */
  for(const d of drifts){
   if(d.gone || !car.extras.includes('plow') || me.x + 130 < d.z.x0) continue;
   d.gone = true;
   d.node.remove();
   Playroom.audio.snd.splash();
   tone(120, .3, 'sine', .22, 0, 60);
   ctx.burst(d.z.x0 + 100 - camX, base() + camY - 70, ['#fff', '#DCEBFB', '#9FC0E4'], 30);
   for(let i = 0; i < 8; i++) puff(d.z.x0 + i * 24, -20 - (i % 3) * 25, '#fff', 180);
  }

  tilt += ((flight ? flight.turn : lean(me)) - tilt) * Math.min(1, dt * (me.air ? 4 : 14));
  balloons.style.display = flight && flight.float ? '' : 'none';
  if(flight && flight.float) put(balloons, me.x, -me.y - 110);
  spin += speed * dt / (art.wheel(car.wheels).r * .86) * 57.3;
  const shake = go && !me.air && !stuck && !creek ? Math.sin(time * 42) * 1.1 : sink ? Math.sin(time * 30) * 1.5 : 0;
  const bob = creek ? Math.sin(time * 6) * 4 - 5 : 0;
  mine.place(me.x, -me.y + 6 + sink + shake + bob, tilt, spin);
  mine.flame.style.display = blasting ? '' : 'none';
  const dark = place.night || road.hazards.some(h => h.kind === 'tunnel' && me.x > h.x0 - 180 && me.x < h.x1);
  mine.beam.style.display = dark && car.extras.includes('lights') ? '' : 'none';

  for(const f of friends){
   let goal = Math.min(road.finish + (f.gap > 0 ? 330 : 40), me.x + f.gap + Math.sin(time * .5 + f.gap) * 90);
   /* a friend never waits inside a snow pile or over a gap: it goes right over */
   for(const d of drifts) if(!d.gone && goal > d.z.x0 - 110 && goal < d.z.x1 + 160) goal = d.z.x1 + 160;
   for(const g of zonesOf('gap')) if((goal > g.lip - 60 && goal < g.far + 110) || (f.x > g.lip - 40 && f.x < g.far + 40)) goal = Math.max(goal, g.far + 110);
   const dx = Math.max(0, Math.min(520 * dt, (goal - f.x) * Math.min(1, dt * 1.8)));
   f.x += dx;
   f.spin += dx / 26 * 57.3;
   ride(f, dt ? dx / dt : 0, dt);
   const pile = drifts.find(d => !d.gone && f.x > d.z.x0 - 110 && f.x < d.z.x1 + 110);
   let hop = pile ? Math.sin(Math.PI * (f.x - pile.z.x0 + 110) / (pile.z.x1 - pile.z.x0 + 220)) * 170 : 0; // friends hop right over
   const pit = road.zones.find(g => g.kind === 'gap' && f.x > g.lip - 40 && f.x < g.far + 40);
   if(pit) hop = Math.sin(Math.PI * (f.x - pit.lip + 40) / (pit.far - pit.lip + 80)) * 190;
   f.car.place(f.x, -f.y - 9 - hop, lean(f), f.spin);
  }

  for(const b of bridges){
   for(const log of b.logs){
    const dip = Math.max(sag(log.x, me.x), ...friends.map(f => sag(log.x, f.x) * .6));
    put(log.node, log.x, dip);
   }
  }

  for(const it of items){
   if(it.anim) it.anim();
   else if(!it.done && me.x + 70 > it.x && me.x - 60 < it.x && me.y - road.height(it.x) < 110) collect(it);
  }

  if(go && !me.air && time - lastPutt > .13){ lastPutt = time; tone(62 + speed * .13, .09, 'triangle', .07); }
  if(time - lastDust > (fast ? .05 : .1) && ((go && speed > 60 && !me.air) || sink)){
   lastDust = time;
   const color = creek ? '#BDE7FA' : sink || zoneAt('mud', me.x) ? '#7A5028' : fast ? '#FFF3A6' : place.id === 'snow' ? '#fff' : '#E8E2D4';
   puff(me.x - 100, -me.y - (creek ? 24 : 6), color, sink ? 130 : creek ? 110 : 45);
  }
  for(const d of dust){
   if(d.age > .6) continue;
   d.age += dt; d.vy += 260 * dt; d.x += d.vx * dt; d.y += d.vy * dt;
   put(d.node, d.x, d.y, .7 + d.age * 2);
   d.node.setAttribute('opacity', Math.max(0, .75 - d.age * 1.25).toFixed(2));
  }
  if(!finished && me.x > road.finish) arrive();

  /* Camera */
  camX = me.x - home();
  camY += ((me.y > 40 ? (me.y - 40) * .7 : 0) - camY) * Math.min(1, dt * 5);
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

 screenCfg = {
  say: st.easy ? 'easy' : 'drive',
  down(p, id){ if(finished || stuck) return; if(st.easy) honk(car); else holds.add(id); },
  up(p, id){ holds.delete(id); },
  layout: drawHud,
  hint(){
   if(finished) return null;
   if(stuck){ const i = [...layers.tray.children].findIndex(g => g.key === stuck.need); return tries >= glowAfter && i >= 0 ? [[layers.tray.children[i].p.x, view.ty]] : null; }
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
 ctx.say(place.cake && !st.easy ? 'cake' : place.rally ? 'rally' : st.easy ? 'easy' : 'drive');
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
