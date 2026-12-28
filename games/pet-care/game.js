(function(){
'use strict';

const Playroom = window.Playroom = window.Playroom || {};

/* ===== Spoken prompts (auto-prefixed with 'pet-care:') ===== */
const LINES = {
 home: 'Who should we care for?',
 soap: 'Scrub away the mud!',
 rinse: 'Splash off the bubbles!',
 dry: 'Dry off with the towel!',
 brush: 'Brush, brush, brush!',
 bandaid: 'Pick a fun band-aid!',
 treat: 'Time for a yummy snack!',
 yay: 'All clean and happy!'
};

const STEPS = ['soap', 'rinse', 'dry', 'brush', 'bandaid', 'treat'];
const PET_Y = 145;
const PET_S = 1.5;
const MOUTH_Y = 82;

const GAME_DEFS = `
<pattern id="petTile" width="90" height="90" patternUnits="userSpaceOnUse">
 <rect width="90" height="90" fill="#D9F2EC"/>
 <path d="M0 0H90M0 0V90" stroke="#ECFAF7" stroke-width="5"/>
</pattern>`;

/* ===== Overlay spots in animal-local coords (head center ~0,-76, rx~86, ry~78) ===== */
const MUD_SPOTS = [
 { x: -42, y: -112, r: 22 },
 { x: 46, y: -108, r: 19 },
 { x: -58, y: -52, r: 24 },
 { x: 52, y: -58, r: 21 },
 { x: -6, y: -124, r: 16 },
 { x: 18, y: -22, r: 18 }
];

const FOAM_SPOTS = [
 { x: -52, y: -122, r: 26 },
 { x: -12, y: -136, r: 30 },
 { x: 34, y: -128, r: 28 },
 { x: 64, y: -96, r: 24 },
 { x: -68, y: -82, r: 26 },
 { x: -42, y: -40, r: 24 },
 { x: 44, y: -42, r: 25 },
 { x: 4, y: -26, r: 22 }
];

const DROP_SPOTS = [
 { x: -48, y: -116, s: 1.0 },
 { x: 44, y: -120, s: .9 },
 { x: -62, y: -62, s: .95 },
 { x: 60, y: -54, s: 1.05 },
 { x: -12, y: -30, s: .85 },
 { x: 18, y: -132, s: .8 }
];

/* ===== Tool & item artwork ===== */
const mudSvg = (spots = MUD_SPOTS) => spots.map(m =>
 `<g transform="translate(${m.x} ${m.y})">` +
 `<circle r="${m.r}" fill="#7C5333"/>` +
 `<circle cx="${m.r * .52}" cy="${-m.r * .38}" r="${m.r * .42}" fill="#7C5333"/>` +
 `<circle cx="${-m.r * .48}" cy="${m.r * .34}" r="${m.r * .36}" fill="#7C5333"/>` +
 `<ellipse cx="${-m.r * .2}" cy="${-m.r * .22}" rx="${m.r * .28}" ry="${m.r * .16}" fill="#9B6E4A" opacity=".7"/>` +
 `</g>`
).join('');

const foamSvg = () => FOAM_SPOTS.map(f =>
 `<g transform="translate(${f.x} ${f.y})">` +
 `<circle r="${f.r}" fill="#fff" stroke="#C6E4F2" stroke-width="3"/>` +
 `<ellipse cx="${-f.r * .28}" cy="${-f.r * .3}" rx="${f.r * .28}" ry="${f.r * .16}" fill="#E6F6FD"/>` +
 `</g>`
).join('');

const dropArt = (s = 1) =>
 `<g transform="scale(${s})">` +
 `<path d="M0-18Q16 2 10 14a12 12 0 0 1-20 0Q-16 2 0-18z" fill="#64B9F2" stroke="#3C94D1" stroke-width="2.5"/>` +
 `<ellipse cx="-3" cy="2" rx="3" ry="5" fill="#D5EEFC" opacity=".85"/>` +
 `</g>`;

const dropsSvg = () => DROP_SPOTS.map(d =>
 `<g transform="translate(${d.x} ${d.y})">${dropArt(d.s)}</g>`
).join('');

const BUBBLE = '<circle r="22" fill="#fff" fill-opacity=".82" stroke="#9ED8F5" stroke-width="4"/><ellipse cx="-7" cy="-8" rx="6" ry="3.5" fill="#fff" transform="rotate(-35 -7 -8)"/>';
const HEART = '<path d="M0 24Q-32 2-24-14-14-28 0-12 14-28 24-14 32 2 0 24z" fill="#F0507E"/><ellipse cx="-11" cy="-10" rx="5" ry="3.5" fill="#fff" opacity=".65"/>';
const STAR = '<path d="M0-28l8 17 19 2-14 13 4 19L0 14l-17 9 4-19-14-13 19-2z" fill="#FFCF33" stroke="#E8A512" stroke-width="3" stroke-linejoin="round"/>';

const SPONGE_TOOL =
 '<g transform="rotate(-14)">' +
 '<rect x="-56" y="-34" width="112" height="68" rx="22" fill="#FFD94D" stroke="#E5B120" stroke-width="5"/>' +
 '<circle cx="-28" cy="-10" r="8" fill="#E5B120" opacity=".65"/>' +
 '<circle cx="6" cy="12" r="10" fill="#E5B120" opacity=".65"/>' +
 '<circle cx="30" cy="-12" r="7" fill="#E5B120" opacity=".65"/>' +
 '<circle cx="-38" cy="24" r="16" fill="#fff" stroke="#A6DCF6" stroke-width="3"/>' +
 '<circle cx="44" cy="18" r="13" fill="#fff" stroke="#A6DCF6" stroke-width="3"/>' +
 '</g>';

const SHOWER_TOOL =
 '<g transform="rotate(24)">' +
 '<rect x="-12" y="-128" width="24" height="106" rx="12" fill="#4C9ED9" stroke="#2D78B0" stroke-width="4"/>' +
 '<path d="M-46-24h92l14 36q0 12-14 12H-46q-14 0-14-12z" fill="#7AC8F5" stroke="#2D78B0" stroke-width="4"/>' +
 '<g fill="#3C94D1"><circle cx="-30" cy="8" r="5"/><circle cx="-10" cy="10" r="5"/><circle cx="10" cy="10" r="5"/><circle cx="30" cy="8" r="5"/></g>' +
 '</g>';

const TOWEL_TOOL =
 '<g transform="rotate(-8)">' +
 '<rect x="-64" y="-38" width="128" height="76" rx="20" fill="#FFE169" stroke="#E5B526" stroke-width="5"/>' +
 '<rect x="-64" y="-4" width="128" height="16" fill="#FFF3B0"/>' +
 '<path d="M-54 38v12M-28 38v12M0 38v12M28 38v12M54 38v12" stroke="#E5B526" stroke-width="6" stroke-linecap="round"/>' +
 '</g>';

const BRUSH_TOOL =
 '<g transform="rotate(-22)">' +
 '<rect x="-12" y="16" width="24" height="78" rx="12" fill="#8F5BC9" stroke="#683D9A" stroke-width="4"/>' +
 '<ellipse cy="-22" rx="44" ry="52" fill="#A774DE" stroke="#683D9A" stroke-width="5"/>' +
 '<ellipse cy="-22" rx="30" ry="38" fill="#D5B8F5"/>' +
 '<g fill="#683D9A"><circle cx="-14" cy="-38" r="3.5"/><circle cy="-42" r="3.5"/><circle cx="14" cy="-38" r="3.5"/><circle cx="-16" cy="-22" r="3.5"/><circle cy="-24" r="3.5"/><circle cx="16" cy="-22" r="3.5"/><circle cx="-14" cy="-6" r="3.5"/><circle cy="-6" r="3.5"/><circle cx="14" cy="-6" r="3.5"/></g>' +
 '</g>';

/* ===== Band-aid designs ===== */
const baseBandaid = (bg, stroke, mark) =>
 `<rect x="-46" y="-20" width="92" height="40" rx="18" fill="${bg}" stroke="${stroke}" stroke-width="4"/>` +
 `<rect x="-19" y="-17" width="38" height="34" rx="8" fill="#fff" opacity=".88"/>` +
 mark;

const BANDAIDS = {
 heart: baseBandaid('#FF9EC0', '#E06C94', '<path d="M0 10Q-14 0-10-7-6-13 0-6 6-13 10-7 14 0 0 10z" fill="#E83E72"/>'),
 star: baseBandaid('#A9D8FF', '#5A9FD6', '<path d="M0-11l3.5 7 7.5 1-5.5 5 1.5 7.5L0 6l-7 3.5 1.5-7.5L-11-3l7.5-1z" fill="#FFCF33" stroke="#E5A512" stroke-width="1.5"/>'),
 rainbow: baseBandaid('#FFF5CC', '#E0BA4C', '<path d="M-14 8a14 14 0 0 1 28 0" fill="none" stroke="#EE5A5A" stroke-width="4"/><path d="M-9 8a9 9 0 0 1 18 0" fill="none" stroke="#FFCF33" stroke-width="4"/><path d="M-4 8a4 4 0 0 1 8 0" fill="none" stroke="#4C9ED9" stroke-width="4"/>'),
 dots: baseBandaid('#B5EDD8', '#52B593', '<circle cx="-30" cy="-6" r="4.5" fill="#fff"/><circle cx="-26" cy="8" r="3.5" fill="#fff"/><circle cx="30" cy="-6" r="4.5" fill="#fff"/><circle cx="28" cy="8" r="3.5" fill="#fff"/><circle cy="0" r="6" fill="#4FA89A"/>'),
 flower: baseBandaid('#DEC5FF', '#9769D6', '<circle cx="0" cy="-8" r="5" fill="#FF9EC0"/><circle cx="8" cy="0" r="5" fill="#FF9EC0"/><circle cx="0" cy="8" r="5" fill="#FF9EC0"/><circle cx="-8" cy="0" r="5" fill="#FF9EC0"/><circle r="4.5" fill="#FFCF33"/>')
};

/* ===== Treat artwork ===== */
const TREATS = {
 berry: '<path d="M0 32Q-30 10-24-10-15-26 0-18 15-26 24-10 30 10 0 32z" fill="#EB3B4F"/><path d="M0-14l-16 1 6-7-8-7 12 1 6-8 6 8 12-1-8 7 6 7z" fill="#4DAF4F"/><g fill="#FFE1A0"><circle cx="-10" cy="2" r="2.6"/><circle cx="10" cy="2" r="2.6"/><circle cy="12" r="2.6"/></g>',
 apple: '<path d="M0-16Q4-30 14-34" stroke="#7A4928" stroke-width="5" fill="none" stroke-linecap="round"/><ellipse cx="12" cy="-22" rx="10" ry="5" fill="#4DAF4F" transform="rotate(-24 12 -22)"/><path d="M0-18Q-28-24-30 4-30 32 0 30 30 32 30 4 28-24 0-18z" fill="#E8453C"/><ellipse cx="-12" cy="-4" rx="6" ry="10" fill="#fff" opacity=".35"/>',
 carrot: '<g transform="rotate(28)"><path d="M0-24l-14-14M0-24v-18M0-24l14-14" stroke="#4DAF4F" stroke-width="6" stroke-linecap="round"/><path d="M-16-20Q0-28 16-20L4 34Q0 42-4 34z" fill="#F58529"/><path d="M-8-4h10M-5 12h8" stroke="#D16412" stroke-width="4" stroke-linecap="round"/></g>',
 cookie: '<circle r="30" fill="#DFA25F" stroke="#BE7D3B" stroke-width="4"/><circle cx="-11" cy="-10" r="5" fill="#6A3D22"/><circle cx="12" cy="-6" r="6" fill="#6A3D22"/><circle cx="-4" cy="12" r="5.5" fill="#6A3D22"/><circle cx="14" cy="14" r="4" fill="#6A3D22"/>'
};

/* ===== Dashboard card icon (Bear + bubbles + sparkle + band-aid) ===== */
const CARD_ICON_SVG = (() => {
 const bear = Playroom.characters && Playroom.characters.bear ? Playroom.characters.bear.render(false) : '';
 return (
  `<g transform="translate(0 54) scale(.56)">${bear}</g>` +
  `<g transform="translate(-62 -46) scale(.9)">${BUBBLE}</g>` +
  `<g transform="translate(64 -38) scale(.7)">${BUBBLE}</g>` +
  `<g transform="translate(-72 22) scale(.55)">${BUBBLE}</g>` +
  `<g transform="translate(58 18) rotate(-18) scale(.42)">${BANDAIDS.heart}</g>` +
  `<g transform="translate(22 -64) scale(.55)">${STAR}</g>`
 );
})();

/* ===== Where tapped band-aids land (pet's own coordinates), clear of the eyes and mouth ===== */
const EARS = { bear: [64, -138], bunny: [106, -98], frog: [46, -148] };
function aidSpots(id){
 const [ex, ey] = EARS[id] || EARS.bear;
 return [[0, -130], [-62, -46], [62, -46], [0, -6], [-ex, ey], [ex, ey],
  [-48, -14], [48, -14], [-72, -96], [72, -96], [-44, 8], [44, 8]];
}

/* ===== Game instance state ===== */
let ctx = null;
let pet = null;
let steps = null;
let si = 0;
let counterLineY = -150;
let activeHintReset = null;

function mount(gameCtx){
 ctx = gameCtx;
 const { layers, view, setScreen, setBackdrop, setDefs, setNav, say, goDashboard, clearAll, drawPips, setTray, dragger, big, showOK, positionOK, burst, idle, later, tween, fly, G, put, rnd, pick, clamp, calm } = ctx;
 const { stage, tray, fx, cust, hand } = layers;
 const { snd, tone } = Playroom.audio;
 const chars = Playroom.characters.list;

 pet = null;
 steps = null;
 si = 0;
 counterLineY = view.LINE;

 setDefs(GAME_DEFS);
 setBackdrop((v, l) => {
  const line = counterLineY;
  l.wall.innerHTML = `<rect x="${-v.W / 2}" y="${-v.cy}" width="${v.W}" height="${v.H}" fill="url(#petTile)"/>`;
  l.counter.innerHTML =
   `<rect x="${-v.W / 2}" y="${line}" width="${v.W}" height="${v.H}" fill="#D99A62"/>` +
   `<rect x="${-v.W / 2}" y="${line}" width="${v.W}" height="24" fill="#ECC092"/>` +
   `<rect x="${-v.W / 2}" y="${v.ty - 76}" width="${v.W}" height="200" fill="#BA7D48"/>`;
 });

 function drawBaseAnimal(open = false){
  const bandaidsHtml = (pet.bandaids || []).map(b =>
   `<g transform="translate(${b.x} ${b.y}) rotate(${b.r}) scale(.62)">${BANDAIDS[b.k]}</g>`
  ).join('');
  return (
   `<ellipse cy="10" rx="140" ry="30" fill="#9E6534" opacity=".28"/>` +
   pet.char.render(open) +
   bandaidsHtml
  );
 }

 /* Shared helper for scrub/spray/dry/brush steps: works with BOTH dragging and tapping */
 function makeToolStep({ sayKey, toolSvg, toolStart, overlayHtml, onProgress, onEffect, need = 1800, tapChunk = 300, finishBurstCols }){
  tray.innerHTML = '';
  stage.innerHTML = '';
  counterLineY = PET_Y;
  ctx.layout();

  const petG = G(stage, drawBaseAnimal(false), 0, PET_Y, PET_S);
  const overlayG = G(stage, overlayHtml || '', 0, PET_Y, PET_S);
  const toolG = G(stage, toolSvg, toolStart[0], toolStart[1], 1);
  toolG.setAttribute('pointer-events', 'none');

  let progress = 0;
  let stepAcc = 0;
  let done = false;
  const activeDrags = new Map();

  function advance(amount, p){
   if(done) return;
   progress = Math.min(need, progress + amount);
   const u = clamp(progress / need, 0, 1);
   if(onProgress) onProgress(u, overlayG, petG);
   if(onEffect) onEffect(p, u);
   if(u >= 1){
    done = true;
    snd.yay();
    burst(0, 20, finishBurstCols || ['#FFCF33', '#7AC8F5', '#fff', '#FF9EC0'], 14);
    fly(toolG, 520, -480, 1, 450);
    later(next, 950);
   }
  }

  return {
   say: sayKey,
   hint: () => done ? null : [[-65, 25], [65, 5], [-50, 70], [55, 55]],
   down(p, id){
    if(done) return;
    activeDrags.set(id, { p });
    put(toolG, p.x, p.y, 1.05);
    snd.pop();
    advance(tapChunk, p);
   },
   move(p, id){
    const d = activeDrags.get(id);
    if(!d || done) return;
    const dist = Math.min(90, Math.hypot(p.x - d.p.x, p.y - d.p.y));
    d.p = p;
    put(toolG, p.x, p.y, 1);
    stepAcc += dist;
    if(stepAcc > 140){
     stepAcc = 0;
     advance(140, p);
    }else{
     progress = Math.min(need, progress + dist * .3);
     const u = clamp(progress / need, 0, 1);
     if(onProgress) onProgress(u, overlayG, petG);
     if(u >= 1) advance(0, p);
    }
   },
   up(p, id){
    activeDrags.delete(id);
   }
  };
 }

 const STEP = {
  soap(){
   return makeToolStep({
    sayKey: 'soap',
    toolSvg: SPONGE_TOOL,
    toolStart: [165, -45],
    overlayHtml: `<g class="mud">${mudSvg()}</g><g class="foam" opacity="0">${foamSvg()}</g>`,
    need: 1650,
    tapChunk: 280,
    finishBurstCols: ['#fff', '#A6DCF6', '#FFE169'],
    onProgress(u, overlayG){
     overlayG.querySelector('.mud').setAttribute('opacity', Math.max(0, 1 - u * 1.15));
     overlayG.querySelector('.foam').setAttribute('opacity', Math.min(1, u * 1.25));
    },
    onEffect(p){
     snd.swish();
     if(calm) return;
     for(let i = 0; i < 3; i++){
      const bx = p.x + rnd(-45, 45);
      const by = p.y + rnd(-35, 35);
      const b = G(fx, BUBBLE, bx, by, rnd(.45, .95));
      b.setAttribute('pointer-events', 'none');
      fly(b, bx + rnd(-28, 28), by - rnd(70, 140), .12, 700, () => b.remove());
     }
    }
   });
  },

  rinse(){
   return makeToolStep({
    sayKey: 'rinse',
    toolSvg: SHOWER_TOOL,
    toolStart: [165, -80],
    overlayHtml: `<g class="foam">${foamSvg()}</g><g class="drops" opacity="0">${dropsSvg()}</g>`,
    need: 1650,
    tapChunk: 280,
    finishBurstCols: ['#7AC8F5', '#fff', '#4C9ED9'],
    onProgress(u, overlayG){
     overlayG.querySelector('.foam').setAttribute('opacity', Math.max(0, 1 - u * 1.1));
     overlayG.querySelector('.drops').setAttribute('opacity', Math.min(1, u * 1.2));
    },
    onEffect(p){
     snd.splash();
     if(calm) return;
     for(let i = 0; i < 4; i++){
      const dx = p.x + rnd(-42, 42);
      const dy = p.y + rnd(-10, 25);
      const d = G(fx, dropArt(rnd(.7, 1.15)), dx, dy, 1);
      d.setAttribute('pointer-events', 'none');
      fly(d, dx + rnd(-18, 18), dy + rnd(95, 165), .25, 520, () => d.remove());
     }
    }
   });
  },

  dry(){
   return makeToolStep({
    sayKey: 'dry',
    toolSvg: TOWEL_TOOL,
    toolStart: [165, -25],
    overlayHtml: `<g class="drops">${dropsSvg()}</g>`,
    need: 1550,
    tapChunk: 270,
    finishBurstCols: ['#FFE169', '#fff', '#A5DFD3'],
    onProgress(u, overlayG, petG){
     overlayG.querySelector('.drops').setAttribute('opacity', Math.max(0, 1 - u * 1.15));
     if(!calm && u < 1){
      put(petG, Math.sin(u * 26) * 5, PET_Y, PET_S);
     }else{
      put(petG, 0, PET_Y, PET_S);
     }
    },
    onEffect(p){
     snd.swish();
     burst(p.x, p.y, ['#fff', '#FFE169'], 4);
    }
   });
  },

  brush(){
   return makeToolStep({
    sayKey: 'brush',
    toolSvg: BRUSH_TOOL,
    toolStart: [165, -35],
    overlayHtml: '',
    need: 1550,
    tapChunk: 270,
    finishBurstCols: ['#FFCF33', '#D5B8F5', '#fff'],
    onProgress(u, _overlayG, petG){
     if(!calm && u < 1){
      put(petG, 0, PET_Y - Math.abs(Math.sin(u * 18)) * 12, PET_S);
     }else{
      put(petG, 0, PET_Y, PET_S);
     }
    },
    onEffect(p){
     snd.swish();
     tone(rnd(620, 920), .12, 'triangle', .12, 0, rnd(980, 1280));
     if(calm) return;
     const sx = p.x + rnd(-40, 40);
     const sy = p.y + rnd(-40, 40);
     const st = G(fx, STAR, sx, sy, rnd(.45, .85));
     st.setAttribute('pointer-events', 'none');
     fly(st, sx + rnd(-30, 30), sy - rnd(55, 110), .1, 620, () => st.remove());
    }
   });
  },

  bandaid(){
   stage.innerHTML = '';
   counterLineY = PET_Y;
   ctx.layout();
   const petG = G(stage, drawBaseAnimal(false), 0, PET_Y, PET_S);
   const keys = Object.keys(BANDAIDS);
   const flying = []; // band-aids still on their way, so quick taps don't share a spot
   let nextSpot = 0;
   const items = setTray(keys, { art: k => `<g transform="scale(.95)">${BANDAIDS[k]}</g>` });

   const it = dragger({
    can: () => true,
    art: k => BANDAIDS[k],
    hit: p => Math.hypot(p.x / 200, (p.y - 25) / 165) < 1, // the whole pet, ears to tummy
    drop(g, p, f){
     let x, y;
     if(!p){
      // A tap fills the next empty spot
      const spots = aidSpots(pet.char.id);
      const free = spots.find(s => !pet.bandaids.concat(flying).some(b => Math.hypot(b.x - s[0], b.y - s[1]) < 20));
      [x, y] = free || spots[nextSpot++ % spots.length];
     }else{
      // A drag stays where the child puts it
      x = clamp(p.x / PET_S, -124, 124);
      y = clamp((p.y - PET_Y) / PET_S, -158, 12);
     }
     const spot = { x, y };
     flying.push(spot);
     const tx = x * PET_S;
     const ty = PET_Y + y * PET_S;
     const r = rnd(-18, 18);
     fly(f, tx, ty, .62 * PET_S, f.p.y > view.ty - 90 ? 330 : 110, () => {
      f.remove();
      flying.splice(flying.indexOf(spot), 1);
      pet.bandaids.push({ k: g.key, x, y, r });
      if(pet.bandaids.length > 12) pet.bandaids.shift();
      petG.innerHTML = drawBaseAnimal(false);
      snd.plop();
      burst(tx, ty, ['#FF9EC0', '#FFCF33', '#fff'], 7);
      showOK(() => {
       snd.yay();
       next();
      });
     });
    }
   });
   it.say = 'bandaid';
   it.layout = () => positionOK();
   it.hint = () => pet.bandaids.length ? [[view.W / 2 - 82, view.ty - 165]] : [[items[0].p.x, view.ty], [0, 30]];
   return it;
  },

  treat(){
   stage.innerHTML = '';
   counterLineY = PET_Y;
   ctx.layout();
   const petG = G(stage, drawBaseAnimal(false), 0, PET_Y, PET_S);
   const keys = Object.keys(TREATS);
   const items = setTray(keys, { art: k => TREATS[k] });
   let eaten = 0;
   let busy = false;

   function chewAndHearts(){
    petG.innerHTML = drawBaseAnimal(true);
    const body = petG.querySelector('.body');
    if(body) body.classList.add('chew');
    if(!calm){
     for(let i = 0; i < 4; i++){
      const hx = rnd(-55, 55);
      const h = G(fx, HEART, hx, MOUTH_Y - 30, rnd(.45, .8));
      h.setAttribute('pointer-events', 'none');
      fly(h, hx + rnd(-30, 30), MOUTH_Y - rnd(130, 210), .15, 760, () => h.remove());
     }
    }
    later(() => {
     if(eaten < 3) petG.innerHTML = drawBaseAnimal(false);
    }, 820);
   }

   const it = dragger({
    can: () => !busy && eaten < 3,
    art: k => TREATS[k],
    hit: p => Math.hypot(p.x / 185, (p.y - 45) / 165) < 1,
    drop(g, _p, f){
     busy = true;
     fly(f, 0, MOUTH_Y, .7, f.p.y > view.ty - 90 ? 360 : 180, () => {
      f.remove();
      eaten++;
      snd.munch();
      chewAndHearts();
      later(() => {
       busy = false;
       if(eaten >= 3){
        finish(petG);
       }
      }, eaten >= 3 ? 850 : 620);
     });
    }
   });
   it.say = 'treat';
   it.hint = () => eaten < 3 ? [[items[eaten % items.length].p.x, view.ty], [0, MOUTH_Y]] : null;
   return it;
  }
 };

 function finish(petG){
  tray.innerHTML = '';
  hand.innerHTML = '';
  if(activeHintReset) activeHintReset();
  if(Playroom.progress && pet && pet.char) Playroom.progress.unlock('pet:' + pet.char.id);
  say('yay');
  snd.yay();
  petG.innerHTML = drawBaseAnimal(true);
  later(() => { petG.innerHTML = drawBaseAnimal(false); }, 1500);

  const cols = ['#FF9EC0', '#FFCF33', '#7AC8F5', '#fff'];
  if(!calm){
   for(let i = 0; i < 34; i++){
    const shape = pick([HEART, STAR, BUBBLE, `<circle r="18" fill="${pick(cols)}"/>`]);
    const g = G(fx, shape, rnd(-view.W / 2, view.W / 2), -view.cy - 60, rnd(.45, .9), rnd(-40, 40));
    const x = g.p.x;
    g.setAttribute('pointer-events', 'none');
    later(() => {
     const y = g.p.y;
     tween(rnd(1800, 3200), (_e, u) => put(g, x + Math.sin(u * 9 + i) * 26, y + (view.H + 140) * u, g.p.s, u * 180), () => g.remove());
    }, i * 45);
   }
  }

  later(() => {
   const chosen = pet.char;
   const btnY = Math.min(view.ty - 115, 225);
   big('<circle cy="6" r="82" fill="#1E3266" opacity=".35"/><circle r="82" fill="#3FA34D"/><path d="M34-22A42 42 0 1 0 42 8" stroke="#fff" stroke-width="14" fill="none" stroke-linecap="round"/><path d="M44-48v32H12z" fill="#fff"/>', -105, btnY, () => start(chosen));
   big('<circle cy="6" r="82" fill="#1E3266" opacity=".35"/><circle r="82" fill="#F7B32B"/><path d="M-46 4L0-40 46 4" fill="none" stroke="#fff" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"/><path d="M-32 4v40h64V4L0-26z" fill="#fff"/>', 105, btnY, goHome);
  }, 1350);
 }

 function run(){
  clearAll();
  setScreen(null);
  const stepScreen = STEP[steps[si]]();
  activeHintReset = () => { stepScreen.hint = null; };
  setScreen(stepScreen);
  drawPips(steps, si);
  say(stepScreen.say);
  idle();
 }

 function next(){
  si++;
  run();
 }

 function start(char){
  pet = { char, bandaids: [] };
  steps = STEPS;
  si = 0;
  setNav('home', goHome);
  run();
 }

 function goHome(){
  clearAll();
  steps = null;
  pet = null;
  cust.innerHTML = '';
  tray.innerHTML = '';
  counterLineY = view.LINE;
  setNav('dashboard', goDashboard);
  ctx.layout();

  let cards = [];
  const draw = () => {
   stage.innerHTML = '';
   cards = [];
   const row = view.W >= 940;
   G(stage, `<text text-anchor="middle" font-size="${row ? 84 : 78}" font-weight="800" fill="#34508F" style="font-family:inherit">Pet Care</text>`, 0, -view.cy + (row ? 128 : view.k < .7 ? 250 : 150));

   const bgs = ['#FFE3CF', '#F2E0FA', '#D8F3D0'];
   const previewMud = mudSvg([{ x: -42, y: -92, r: 16 }, { x: 48, y: -56, r: 18 }]);
   chars.forEach((ch, i) => {
    const x = row ? (i - 1) * Math.min(330, view.W / 3.25) : [-190, 190, 0][i];
    const y = row ? 50 : [-20, -20, 320][i];
    const g = G(
     stage,
     `<circle r="150" cy="12" fill="#1E3266" opacity=".28"/>` +
     `<circle r="150" fill="#fff"/>` +
     `<circle r="132" fill="${bgs[i]}"/>` +
     `<g class="bob" style="animation-delay:${(-i * .5).toFixed(2)}s"><g transform="translate(0 70) scale(.76)">${ch.render(false)}${previewMud}</g></g>`,
     x,
     y
    );
    g.style.cursor = 'pointer';
    g.btn = () => start(ch);
    cards.push(g);
   });
  };

  setScreen({
   say: 'home',
   down(){},
   layout: draw,
   hint: () => {
    const g = cards[1] || cards[0];
    return g ? [[g.p.x, g.p.y + 30]] : null;
   }
  });
  draw();
  drawPips(null, 0);
  say('home');
  idle();
 }

 goHome();
}

function unmount(){
 ctx = null;
 pet = null;
 steps = null;
 activeHintReset = null;
}

/* ===== Treasure Box keepsakes. icon() is drawn around 0,0 within about 38 units ===== */
const TREASURES = ['bear', 'bunny', 'frog'].map(id => ({
 key: 'pet:' + id,
 label: id.toUpperCase(),
 bg: '#D9F2EC',
 icon: () => `<g transform="translate(0 23.5) scale(.34)">${Playroom.characters[id].render(false)}</g>`,
 corner: { type: 'heart', size: 11 }
}));
const HUB_LINES = {
 star_pet: 'All clean! A happy pet heart!'
};

/* ===== Jokes & cheers for this game (voice clips: rw:<id>_q, rw:<id>_a, rw:<id>) ===== */
const REWARDS = {
 theme: 'pet',
 jokes: [
  { id: 'j_pet_1', char: 'bear',
   setup: 'What do you call a puppy that does magic tricks?',
   punchline: 'A labra-cadabra-dor!' },
  { id: 'j_pet_2', char: 'bear',
   setup: 'Why did Bear wash those muddy paws ten times?',
   punchline: 'To be beary clean!' }
 ],
 cheers: [
  { id: 'c_pet_1', char: 'bunny',
   text: 'You were so gentle and patient helping your muddy friend! Kindness is a real superpower!' }
 ]
};

Playroom.register({
 id: 'pet-care',
 title: 'Pet Care',
 bg: '#D9F2EC',
 themeColor: '#D9F2EC',
 cardBg: '#D9F2EC',
 cardAccent: '#4FA89A',
 ageGroup: '2-4',
 ageLabel: '2–4',
 ageMin: 2,
 iconSvg: CARD_ICON_SVG,
 lines: LINES,
 hubLines: HUB_LINES,
 save: { prefix: 'pet:' },
 treasures: TREASURES,
 rewards: REWARDS,
 mount,
 unmount
});
})();
