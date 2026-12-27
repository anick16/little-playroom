(function(){
'use strict';

const Playroom = window.Playroom = window.Playroom || {};

/* ===== Voice Prompts (editable in Grown-ups panel) ===== */
const LINES = {
 home: 'Ribbit! Pick a pond adventure to hop along the lily pads!',
 add: 'Hop forward on the lily pads to catch the golden dragonfly!',
 sub: 'Hop back on the lily pads to catch the golden dragonfly!',
 skip: 'Skip count across the pond and catch every glowing firefly!',
 overshoot: 'Splash! Too far! Tap a hop back card to turn around!',
 undershoot: 'Oops, hop forward to catch the dragonfly!',
 trySkip: 'Try the matching skip card to land on the glowing firefly!',
 catch: 'Ribbit! You caught the golden dragonfly!',
 star: 'Hooray! You earned a golden pond star!'
};

/* ===== Persistent Progress (lph-state-v1) ===== */
const STORE_KEY = 'lph-state-v1';

function loadState(){
 try{
  const raw = localStorage.getItem(STORE_KEY);
  if(raw){
   const d = JSON.parse(raw);
   if(d && typeof d === 'object'){
    return {
     ponds: d.ponds | 0,
     stars: d.stars | 0
    };
   }
  }
 }catch(e){}
 return { ponds: 0, stars: 0 };
}

function saveState(st){
 try{
  localStorage.setItem(STORE_KEY, JSON.stringify({
   ponds: st.ponds | 0,
   stars: st.stars | 0
  }));
 }catch(e){}
}

/* ===== Pond Sounds (Web Audio synth) ===== */
function playBoing(step){
 if(!Playroom.audio || !Playroom.audio.tone) return;
 const base = step < 0 ? 340 : 210 + Math.min(5, Math.abs(step)) * 22;
 Playroom.audio.tone(base, .18, 'sine', .24, 0, step < 0 ? 170 : base * 2.1);
}

function playRibbit(){
 if(!Playroom.audio || !Playroom.audio.tone) return;
 Playroom.audio.tone(190, .09, 'triangle', .2, 0, 340);
 Playroom.audio.tone(240, .12, 'triangle', .22, .11, 460);
}

function playFirefly(idx){
 if(!Playroom.audio || !Playroom.audio.tone) return;
 const notes = [523, 587, 659, 784, 880, 1047];
 const f = notes[idx % notes.length];
 Playroom.audio.tone(f, .24, 'sine', .2, 0, f * 1.03);
 Playroom.audio.tone(f * 1.5, .18, 'triangle', .1, .04);
}

/* ===== SVG Art Helpers ===== */
function starPath(r, fill, stroke){
 let d = '';
 for(let i = 0; i < 10; i++){
  const a = -Math.PI / 2 + i * Math.PI / 5;
  const rad = i % 2 === 0 ? r : r * 0.46;
  d += (i === 0 ? 'M' : 'L') + (Math.cos(a) * rad).toFixed(1) + ' ' + (Math.sin(a) * rad).toFixed(1);
 }
 return `<path d="${d}Z" fill="${fill}"${stroke ? ` stroke="${stroke}" stroke-width="2.5" stroke-linejoin="round"` : ''}/>`;
}

function roundedRect(w, h, r){
 const x = -w / 2, y = -h / 2;
 return `M${x + r} ${y}H${x + w - r}Q${x + w} ${y} ${x + w} ${y + r}V${y + h - r}Q${x + w} ${y + h} ${x + w - r} ${y + h}H${x + r}Q${x} ${y + h} ${x} ${y + h - r}V${y + r}Q${x} ${y} ${x + r} ${y}z`;
}

/* Dashboard Icon SVG */
const ICON = `
<ellipse cx="0" cy="48" rx="82" ry="26" fill="#46B869" stroke="#2D7E45" stroke-width="4"/>
<path d="M0 48L68 34L62 56Z" fill="#7CD9F2"/>
<path d="M-48 44Q-20 40 0 48M-22 28Q-10 38 0 48M32 30Q18 39 0 48" stroke="#6ED688" stroke-width="3" fill="none" stroke-linecap="round"/>
<!-- Frog sitting on lily pad -->
<g transform="translate(-8 34) scale(.42)">
 ${Playroom.characters && Playroom.characters.frog ? Playroom.characters.frog.render(false) : '<circle cy="-60" r="60" fill="#6CBF5B"/>'}
</g>
<!-- Golden dragonfly above -->
<g transform="translate(52 -46) rotate(-18)">
 <ellipse cx="-14" cy="-8" rx="18" ry="6" fill="#FFF7C2" opacity=".9" transform="rotate(-18 -14 -8)"/>
 <ellipse cx="14" cy="-8" rx="18" ry="6" fill="#FFF7C2" opacity=".9" transform="rotate(18 14 -8)"/>
 <rect x="-3" y="-14" width="6" height="30" rx="3" fill="#FFCF33" stroke="#C98A00" stroke-width="2"/>
 <circle cy="-16" r="6" fill="#FFCF33" stroke="#C98A00" stroke-width="2"/>
</g>
<!-- Hop arc +2 badge -->
<path d="M-54 -14Q-6 -72 42 -36" stroke="#FFCF33" stroke-width="5" stroke-dasharray="9 7" fill="none" stroke-linecap="round"/>
<g transform="translate(-6 -56)">
 <circle r="18" fill="#FFCF33" stroke="#fff" stroke-width="3"/>
 <text y="6" text-anchor="middle" font-size="18" font-weight="900" fill="#2B3D6B" style="font-family:inherit">+2</text>
</g>`;

function dragonflySvg(){
 return `
  <g class="bob">
   <circle r="30" fill="#FFE875" opacity=".28"/>
   <ellipse cx="-20" cy="-6" rx="22" ry="7.5" fill="#E6FAFF" stroke="#7ACCE6" stroke-width="2" transform="rotate(-16 -20 -6)"/>
   <ellipse cx="20" cy="-6" rx="22" ry="7.5" fill="#E6FAFF" stroke="#7ACCE6" stroke-width="2" transform="rotate(16 20 -6)"/>
   <ellipse cx="-16" cy="5" rx="16" ry="5.5" fill="#FFF9D6" stroke="#D9B44A" stroke-width="1.8" transform="rotate(12 -16 5)"/>
   <ellipse cx="16" cy="5" rx="16" ry="5.5" fill="#FFF9D6" stroke="#D9B44A" stroke-width="1.8" transform="rotate(-12 16 5)"/>
   <rect x="-4" y="-14" width="8" height="36" rx="4" fill="#FFCF33" stroke="#C98A00" stroke-width="2.5"/>
   <circle cy="-16" r="8" fill="#FFCF33" stroke="#C98A00" stroke-width="2.5"/>
   <circle cx="-3" cy="-18" r="2.2" fill="#2B2440"/><circle cx="3" cy="-18" r="2.2" fill="#2B2440"/>
  </g>`;
}

function fireflySvg(caught){
 if(caught){
  return `<g opacity=".45">${starPath(11, '#FFE875')}</g>`;
 }
 return `
  <g class="bob">
   <circle r="20" fill="#FFE875" opacity=".36"/>
   <ellipse cx="-9" cy="-5" rx="9" ry="4" fill="#fff" opacity=".88" transform="rotate(-24 -9 -5)"/>
   <ellipse cx="9" cy="-5" rx="9" ry="4" fill="#fff" opacity=".88" transform="rotate(24 9 -5)"/>
   <circle r="9" fill="#FFDF3B" stroke="#C98A00" stroke-width="2"/>
  </g>`;
}

function lilyPadSvg(num, rx, ry, opts){
 opts = opts || {};
 const isGoal = !!opts.goal;
 const isCurrent = !!opts.current;
 const isMuted = !!opts.muted;
 const fill = isGoal ? '#56CC72' : isCurrent ? '#4CC26A' : isMuted ? '#6FB88A' : '#3FB35E';
 const stroke = isGoal ? '#FFCF33' : isCurrent ? '#FFF8DC' : '#24733B';
 const sw = isGoal || isCurrent ? 4.5 : 3;
 const fs = num >= 10 ? Math.min(24, rx * 0.78) : Math.min(26, rx * 0.86);
 return `
  <ellipse cy="${(ry * 0.28).toFixed(1)}" rx="${(rx * 1.04).toFixed(1)}" ry="${(ry * 0.96).toFixed(1)}" fill="#166A87" opacity=".28"/>
  ${isGoal ? `<ellipse rx="${(rx * 1.18).toFixed(1)}" ry="${(ry * 1.24).toFixed(1)}" fill="#FFE875" opacity=".35"/>` : ''}
  <ellipse rx="${rx.toFixed(1)}" ry="${ry.toFixed(1)}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>
  <path d="M${(rx * 0.52).toFixed(1)} ${(-ry * 0.14).toFixed(1)}L${(rx * 1.02).toFixed(1)} ${(-ry * 0.36).toFixed(1)}L${(rx * 0.96).toFixed(1)} ${(ry * 0.14).toFixed(1)}Z" fill="#52C4DF"/>
  <text y="${(ry * 0.24 + fs * 0.26).toFixed(1)}" text-anchor="middle" font-size="${fs.toFixed(1)}" font-weight="900" fill="${isMuted ? '#E6F5EC' : '#fff'}" stroke="#1F5930" stroke-width="4" paint-order="stroke" style="font-family:inherit">${num}</text>`;
}

function frogSvg(facingLeft){
 const flip = facingLeft ? 'scale(-1 1)' : '';
 return `<g transform="${flip}">
  <g transform="scale(.32)">
   ${Playroom.characters && Playroom.characters.frog ? Playroom.characters.frog.render(false) : '<circle cy="-70" r="70" fill="#6CBF5B"/>'}
  </g>
 </g>`;
}

function hopCardArt(step, highlight){
 const isNeg = step < 0;
 const fill = isNeg ? '#FF7D6B' : '#4CB5F5';
 const dark = isNeg ? '#C93A2B' : '#2272B0';
 const stroke = highlight ? '#FFCF33' : dark;
 const sw = highlight ? 5 : 3.5;
 const arrow = isNeg
  ? '<path d="M16 -20Q0 -34 -16 -20M-16 -20l9 -1M-16 -20l2 9" fill="none" stroke="#fff" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>'
  : '<path d="M-16 -20Q0 -34 16 -20M16 -20l-9 -1M16 -20l-2 9" fill="none" stroke="#fff" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>';
 const txt = step > 0 ? `+${step}` : `${step}`;
 return `
  <rect x="-42" y="-42" width="84" height="84" rx="22" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>
  ${arrow}
  <text y="22" text-anchor="middle" font-size="34" font-weight="900" fill="#fff" stroke="${dark}" stroke-width="4" paint-order="stroke" style="font-family:inherit">${txt}</text>`;
}

/* ===== Level & Puzzle Generator ===== */
function getMathLevel(){
 return (Playroom.progress && Playroom.progress.getMathLevel) ? Playroom.progress.getMathLevel() : 'explorer';
}

function nextMathLevel(cur){
 return cur === 'starter' ? 'explorer' : cur === 'explorer' ? 'challenge' : 'starter';
}

function levelLabel(lvl){
 return lvl === 'starter' ? 'LEVEL: 1–10' : lvl === 'challenge' ? 'LEVEL: 20 & ?' : 'LEVEL: 1–20';
}

function makeRound(mode, level, prevGoal){
 const pickInt = (min, max) => min + Math.floor(Math.random() * (max - min + 1));

 if(mode === 'skip'){
  let step, count, pads;
  if(level === 'starter'){
   step = Math.random() < 0.65 ? 2 : 5;
   if(step === 2){
    count = 5; // 2,4,6,8,10
    pads = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
   }else{
    count = 4; // 5,10,15,20
    pads = [0, 5, 10, 15, 20];
   }
  }else if(level === 'explorer'){
   const opts = [2, 5, 10];
   step = opts[Math.floor(Math.random() * opts.length)];
   if(step === 2){
    count = 5;
    pads = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
   }else if(step === 5){
    count = 5;
    pads = [0, 5, 10, 15, 20, 25];
   }else{
    count = 5;
    pads = [0, 10, 20, 30, 40, 50];
   }
  }else{
   const opts = [2, 3, 5, 10];
   step = opts[Math.floor(Math.random() * opts.length)];
   if(step === 2){
    count = 6;
    pads = [0, 2, 4, 6, 8, 10, 12];
   }else if(step === 3){
    count = 5;
    pads = [0, 3, 6, 9, 12, 15];
   }else if(step === 5){
    count = 6;
    pads = [0, 5, 10, 15, 20, 25, 30];
   }else{
    count = 6;
    pads = [0, 10, 20, 30, 40, 50, 60];
   }
  }
  const targets = [];
  for(let i = 1; i <= count; i++) targets.push(i * step);
  const pool = step === 10 ? [2, 5, 10, 1] : step === 5 ? [1, 2, 5, 10] : step === 3 ? [1, 2, 3, 5] : [1, 2, 3, 5];
  return {
   mode: 'skip',
   step,
   pads,
   start: 0,
   pos: 0,
   goal: targets[targets.length - 1],
   targets,
   caught: 0,
   hops: [],
   traySteps: pool
  };
 }

 // Number line window of 11 pads (so numbers stay big & readable)
 let minPad = 0;
 let maxPad = 10;
 if(level === 'explorer'){
  minPad = Math.random() < 0.5 ? 0 : 6;
  maxPad = minPad + 10;
 }else if(level === 'challenge'){
  minPad = Math.random() < 0.35 ? 4 : 10;
  maxPad = minPad + 10;
 }
 const pads = [];
 for(let n = minPad; n <= maxPad; n++) pads.push(n);

 if(mode === 'sub'){
  let goal = pickInt(minPad, minPad + 5);
  if(goal === prevGoal) goal = goal < minPad + 5 ? goal + 1 : minPad;
  const dist = pickInt(2, Math.min(8, maxPad - goal));
  const start = goal + dist;
  return {
   mode: 'sub',
   pads,
   start,
   pos: start,
   goal,
   hops: [],
   facingLeft: true
  };
 }

 // mode === 'add'
 const start = pickInt(minPad, minPad + 5);
 const dist = pickInt(2, Math.min(8, maxPad - start));
 let goal = start + dist;
 if(goal === prevGoal && goal < maxPad) goal++;
 return {
  mode: 'add',
  pads,
  start,
  pos: start,
  goal,
  hops: [],
  facingLeft: false
 };
}

/* ===== Main Mount ===== */
function mount(ctx){
 const { layers, setBackdrop, setNav, setScreen, say, goDashboard, drawPips, setTray, dragger, burst, idle, later, tween, G, put } = ctx;
 const st = loadState();
 const ROUND_GOAL = 5;

 let screenMode = 'menu'; // 'menu' | 'play' | 'star'
 let playMode = 'add';    // 'add' | 'sub' | 'skip'
 let round = null;
 let roundIndex = 0;
 let busy = false;
 let lastGoal = -1;
 let dragHandler = null;

 let signGroup = null;
 let arcsGroup = null;
 let padsGroup = null;
 let frogNode = null;
 let dragonflyNode = null;
 let statusGroup = null;
 let padCoords = new Map(); // num -> { x, y, rx, ry }
 let pondY = 80;

 const showWords = () => Playroom.progress ? Playroom.progress.getWordLabels() : true;

 function drawBackdrop(v, l){
  const top = -v.cy;
  const bottom = v.H - v.cy;
  const shoreY = top + (v.W >= 860 ? 220 : 320);
  l.wall.innerHTML =
   `<rect x="${-v.W / 2}" y="${top}" width="${v.W}" height="${v.H}" fill="#52C4DF"/>` +
   // Soft sky & grassy bank at top
   `<rect x="${-v.W / 2}" y="${top}" width="${v.W}" height="${(shoreY - top).toFixed(1)}" fill="#CBEBF9"/>` +
   `<path d="M${-v.W / 2 - 40} ${shoreY + 12}Q${-v.W * 0.25} ${shoreY - 26} 0 ${shoreY - 4}T${v.W / 2 + 40} ${shoreY + 6}V${shoreY + 34}H${-v.W / 2 - 40}Z" fill="#7BCC6E"/>` +
   // Gentle water ripples
   `<g stroke="#8CE2F5" stroke-width="4" stroke-linecap="round" opacity=".55" fill="none">
     <path d="M${(-v.W * 0.36).toFixed(1)} ${(shoreY + 110).toFixed(1)}q24 -8 48 0"/>
     <path d="M${(v.W * 0.24).toFixed(1)} ${(shoreY + 150).toFixed(1)}q28 -8 56 0"/>
     <path d="M${(-v.W * 0.18).toFixed(1)} ${(bottom - 220).toFixed(1)}q24 -8 48 0"/>
     <path d="M${(v.W * 0.14).toFixed(1)} ${(bottom - 180).toFixed(1)}q22 -8 44 0"/>
    </g>` +
   // Cozy pink lotus flowers near corners
   `<g transform="translate(${(-v.W / 2 + 54).toFixed(1)} ${(shoreY + 52).toFixed(1)}) scale(.75)">
     <ellipse rx="28" ry="12" fill="#3FB35E"/>
     <path d="M0 -18Q12 -2 0 4Q-12 -2 0 -18Z" fill="#FF9EC0"/>
     <path d="M-14 -10Q0 -2 -2 6Q-16 4 -14 -10Z" fill="#F0507E"/>
     <path d="M14 -10Q0 -2 2 6Q16 4 14 -10Z" fill="#F0507E"/>
    </g>` +
   `<g transform="translate(${(v.W / 2 - 54).toFixed(1)} ${(shoreY + 62).toFixed(1)}) scale(.7)">
     <ellipse rx="28" ry="12" fill="#3FB35E"/>
     <path d="M0 -18Q12 -2 0 4Q-12 -2 0 -18Z" fill="#FF9EC0"/>
     <path d="M-14 -10Q0 -2 -2 6Q-16 4 -14 -10Z" fill="#F0507E"/>
     <path d="M14 -10Q0 -2 2 6Q16 4 14 -10Z" fill="#F0507E"/>
    </g>`;
  l.counter.innerHTML = '';
 }

 setBackdrop(drawBackdrop);

 function numKey(n){
  const k = 'num:' + (n | 0);
  return (Playroom.voicePack && Playroom.voicePack[k]) ? k : null;
 }

 function speakSeq(keys, fallbackText){
  const clean = keys.filter(Boolean);
  if(clean.length && Playroom.audio && Playroom.audio.saySequence){
   return Playroom.audio.saySequence(clean, fallbackText);
  }
  if(fallbackText && Playroom.audio && Playroom.audio.sayText){
   return Playroom.audio.sayText(fallbackText);
  }
  return Promise.resolve();
 }

 /* ===== SCREEN 1: Pond Menu ===== */
 function renderMenu(){
  screenMode = 'menu';
  busy = false;
  dragHandler = null;
  ctx.clearAll();
  drawPips(null, 0);
  setNav('dashboard', goDashboard);
  layers.stage.innerHTML = '';
  layers.tray.innerHTML = '';
  layers.cust.innerHTML = '';
  layers.fx.innerHTML = '';

  const v = Playroom.view;
  const top = -v.cy;
  const bottom = v.H - v.cy;
  const wide = v.W >= 860;
  const safeTop = wide ? 86 : (v.k < 0.7 ? 204 : 118);

  const titleY = top + safeTop;
  G(
   layers.stage,
   `<text text-anchor="middle" font-size="${wide ? 62 : 54}" font-weight="900" fill="#1F4A6E" style="font-family:inherit">Lily-Pad Hop</text>`,
   0,
   titleY
  );

  // Level selector pill + Pond Stars pill
  const pillY = titleY + (wide ? 54 : 62);
  const lvl = getMathLevel();
  const lvlBtn = G(
   layers.stage,
   `<rect x="-120" y="-24" width="240" height="48" rx="24" fill="#fff" stroke="#1F4A6E" stroke-width="4"/>
    <text y="7" text-anchor="middle" font-size="19" font-weight="900" fill="#1F4A6E" style="font-family:inherit">${levelLabel(lvl)}</text>`,
   wide ? -136 : -112,
   pillY
  );
  lvlBtn.style.cursor = 'pointer';
  lvlBtn.btnRepeat = true;
  lvlBtn.btn = () => {
   const next = nextMathLevel(getMathLevel());
   if(Playroom.progress && Playroom.progress.setMathLevel){
    Playroom.progress.setMathLevel(next);
   }
   Playroom.audio.snd.pop();
   renderMenu();
  };

  G(
   layers.stage,
   `<rect x="-112" y="-24" width="224" height="48" rx="24" fill="#FFF2B8" stroke="#D99B16" stroke-width="4"/>
    <g transform="translate(-76 0)">${starPath(14, '#FFCF33', '#C98A00')}</g>
    <text x="14" y="7" text-anchor="middle" font-size="19" font-weight="900" fill="#7A4C00" style="font-family:inherit">STARS: ${st.stars}</text>`,
   wide ? 136 : 112,
   pillY
  );

  // 3 Mode Cards
  const modes = [
   { id: 'add', title: 'HOP FORWARD', sub: '4 + ? = 9', bg: '#DCF7D9', accent: '#3FA34D', badge: '+2' },
   { id: 'sub', title: 'HOP BACK', sub: '10 − ? = 6', bg: '#FFE6E3', accent: '#E5432D', badge: '−2' },
   { id: 'skip', title: 'SKIP COUNT', sub: '2, 4, 6, 8, 10', bg: '#FFF4CC', accent: '#D99B16', badge: '2s 5s' }
  ];

  const cardsTop = pillY + 52;
  const frogFooterY = bottom - (wide ? 48 : 74);
  const cardsBot = frogFooterY - (wide ? 128 : 138);
  const availH = Math.max(200, cardsBot - cardsTop);
  const cardGap = wide ? 26 : 18;
  const cardW = wide ? Math.min(280, (v.W - 96 - cardGap * 2) / 3) : Math.min(580, v.W - 64);
  const cardH = wide ? Math.min(290, availH) : Math.min(168, (availH - cardGap * 2) / 3);
  const centerY = (cardsTop + cardsBot) / 2;

  modes.forEach((m, i) => {
   const cx = wide ? (i - 1) * (cardW + cardGap) : 0;
   const cy = wide ? centerY : (cardsTop + cardH / 2 + i * (cardH + cardGap));
   const d = roundedRect(cardW, cardH, 26);
   const padArt =
    `<ellipse cy="16" rx="54" ry="22" fill="#46B869" stroke="#24733B" stroke-width="3.5"/>
     <text y="24" text-anchor="middle" font-size="24" font-weight="900" fill="#fff" style="font-family:inherit">${m.badge}</text>`;
   const inner = wide
    ? `<g transform="translate(0 10)"><path d="${d}" fill="#124A63" opacity=".22"/></g>
       <path d="${d}" fill="#fff" stroke="${m.accent}" stroke-width="5"/>
       <rect x="${(-cardW / 2 + 16).toFixed(1)}" y="${(-cardH / 2 + 16).toFixed(1)}" width="${(cardW - 32).toFixed(1)}" height="${(cardH * 0.54).toFixed(1)}" rx="18" fill="${m.bg}"/>
       <g transform="translate(0 ${(-cardH * 0.14).toFixed(1)})">${padArt}</g>
       <text y="${(cardH * 0.24).toFixed(1)}" text-anchor="middle" font-size="24" font-weight="900" fill="#1F4A6E" style="font-family:inherit">${showWords() ? m.title : m.sub}</text>
       <text y="${(cardH * 0.39).toFixed(1)}" text-anchor="middle" font-size="22" font-weight="800" fill="${m.accent}" style="font-family:inherit">${m.sub}</text>`
    : `<g transform="translate(0 8)"><path d="${d}" fill="#124A63" opacity=".22"/></g>
       <path d="${d}" fill="#fff" stroke="${m.accent}" stroke-width="5"/>
       <rect x="${(-cardW / 2 + 16).toFixed(1)}" y="${(-cardH / 2 + 16).toFixed(1)}" width="${(cardH - 12).toFixed(1)}" height="${(cardH - 32).toFixed(1)}" rx="18" fill="${m.bg}"/>
       <g transform="translate(${(-cardW / 2 + 16 + (cardH - 12) / 2).toFixed(1)} -4) scale(.92)">${padArt}</g>
       <text x="${(cardH * 0.45).toFixed(1)}" y="-10" text-anchor="middle" font-size="28" font-weight="900" fill="#1F4A6E" style="font-family:inherit">${showWords() ? m.title : m.sub}</text>
       <text x="${(cardH * 0.45).toFixed(1)}" y="28" text-anchor="middle" font-size="25" font-weight="800" fill="${m.accent}" style="font-family:inherit">${m.sub}</text>`;

   const card = G(layers.stage, inner, cx, cy);
   card.style.cursor = 'pointer';
   card.btn = () => {
    playMode = m.id;
    roundIndex = 0;
    playRibbit();
    startRound(true);
   };
  });

  // Frog on giant lily pad + hovering dragonfly at bottom
  G(layers.stage, lilyPadSvg(0, 74, 28, { current: true }), -36, frogFooterY + 6);
  G(layers.stage, `<g class="bob">${frogSvg(false)}</g>`, -36, frogFooterY - 14);
  G(layers.stage, dragonflySvg(), 82, frogFooterY - 44);
 }

 /* ===== SCREEN 2: Active Pond Round ===== */
 function computePadCoords(){
  padCoords = new Map();
  if(!round) return;
  const v = Playroom.view;
  const wide = v.W >= 860;
  const pads = round.pads;
  const n = pads.length;
  const padMargin = wide ? 56 : 46;
  const usableW = Math.min(v.W - padMargin * 2, 1000);

  // Clean left-to-right number line with slight wave so children clearly see left = smaller, right = bigger
  const stepX = n > 1 ? usableW / (n - 1) : 0;
  const rx = Math.max(25, Math.min(wide ? 42 : 33, stepX * 0.45));
  const ry = rx * 0.56;

  pads.forEach((num, i) => {
   const x = -usableW / 2 + i * stepX;
   // Gentle natural pond wave (even pads slightly up, odd slightly down on very tight screens so numbers never collide)
   const wave = (!wide && n > 8) ? (i % 2 === 0 ? -24 : 24) : Math.sin(i * 0.85) * 10;
   padCoords.set(num, { x, y: pondY + wave, rx, ry });
  });
 }

 function renderPondScene(){
  const v = Playroom.view;
  const top = -v.cy;
  const wide = v.W >= 860;
  const trayTop = v.ty - 76;

  layers.stage.innerHTML = '';
  layers.cust.innerHTML = '';
  layers.fx.innerHTML = '';

  const signY = top + (wide ? 124 : (v.k < 0.7 ? 236 : 154));
  pondY = Math.min(trayTop - 72, signY + (wide ? 235 : 290));

  computePadCoords();

  signGroup = G(layers.stage, '', 0, signY);
  padsGroup = G(layers.stage, '', 0, 0);
  arcsGroup = G(layers.stage, '', 0, 0);
  statusGroup = G(layers.stage, '', 0, pondY + (wide ? 92 : 108));

  renderSignboard();
  renderPadsAndActors();
  renderArcs();
 }

 function renderSignboard(){
  if(!signGroup || !round) return;
  const v = Playroom.view;
  const wide = v.W >= 860;
  const boardW = Math.min(v.W - 48, wide ? 560 : 520);
  const boardH = 114;

  let topLabel = '';
  let mainEq = '';
  let border = '#3FA34D';

  if(round.mode === 'skip'){
   border = '#D99B16';
   topLabel = showWords() ? `SKIP COUNT BY ${round.step}s!` : `+${round.step}`;
   const caughtSeq = round.targets.slice(0, round.caught);
   mainEq = caughtSeq.length
    ? caughtSeq.join(', ') + (round.caught < round.targets.length ? ', ?' : '!')
    : `0 + ${round.step} = ?`;
  }else if(round.mode === 'sub'){
   border = round.pos === round.goal ? '#3FA34D' : round.pos < round.goal ? '#E5432D' : '#4CB5F5';
   topLabel = showWords() ? `HOP BACK TO ${round.goal}!` : `GOAL: ${round.goal}`;
   if(round.hops.length === 0){
    mainEq = `${round.start} − ? = ${round.goal}`;
   }else{
    const net = round.start - round.pos;
    if(round.pos === round.goal){
     mainEq = `${round.start} − ${net} = ${round.goal}!`;
    }else{
     mainEq = `At ${round.pos}   (Goal: ${round.goal})`;
    }
   }
  }else{
   border = round.pos === round.goal ? '#3FA34D' : round.pos > round.goal ? '#E5432D' : '#3FA34D';
   topLabel = showWords() ? `HOP FORWARD TO ${round.goal}!` : `GOAL: ${round.goal}`;
   if(round.hops.length === 0){
    mainEq = `${round.start} + ? = ${round.goal}`;
   }else{
    const net = round.pos - round.start;
    if(round.pos === round.goal){
     mainEq = `${round.start} + ${net} = ${round.goal}!`;
    }else{
     mainEq = `At ${round.pos}   (Goal: ${round.goal})`;
    }
   }
  }

  const eqFs = mainEq.length > 20 ? 30 : mainEq.length > 15 ? 36 : 44;
  signGroup.innerHTML =
   `<g transform="translate(0 7)"><path d="${roundedRect(boardW, boardH, 24)}" fill="#124A63" opacity=".24"/></g>
    <path d="${roundedRect(boardW, boardH, 24)}" fill="#FFFDF5" stroke="${border}" stroke-width="5"/>
    <text y="-22" text-anchor="middle" font-size="19" font-weight="800" fill="${border}" style="font-family:inherit">${topLabel}</text>
    <text y="28" text-anchor="middle" font-size="${eqFs}" font-weight="900" fill="#1F4A6E" style="font-family:inherit">${mainEq}</text>`;
 }

 function renderPadsAndActors(){
  if(!padsGroup || !round) return;
  padsGroup.innerHTML = '';

  const skipTargets = round.mode === 'skip' ? new Set(round.targets) : null;
  const nextSkipTarget = round.mode === 'skip' ? round.targets[round.caught] : null;

  round.pads.forEach(num => {
   const pt = padCoords.get(num);
   if(!pt) return;
   const isCurrent = num === round.pos;
   const isGoal = round.mode === 'skip' ? (num === nextSkipTarget) : (num === round.goal);
   const isMuted = round.mode === 'skip' && num !== 0 && !skipTargets.has(num);

   G(padsGroup, lilyPadSvg(num, pt.rx, pt.ry, { current: isCurrent, goal: isGoal, muted: isMuted }), pt.x, pt.y);

   // In skip mode, show glowing fireflies above each target pad
   if(round.mode === 'skip' && skipTargets.has(num)){
    const idx = round.targets.indexOf(num);
    const alreadyCaught = idx < round.caught;
    G(padsGroup, fireflySvg(alreadyCaught), pt.x, pt.y - pt.ry - 34);
   }
  });

  // Dragonfly above goal pad (in add / sub modes)
  dragonflyNode = null;
  if(round.mode !== 'skip'){
   const gp = padCoords.get(round.goal);
   if(gp){
    dragonflyNode = G(padsGroup, dragonflySvg(), gp.x, gp.y - gp.ry - 48);
   }
  }

  // Frog sitting on back rim of current pad so the pad number stays readable
  const fp = padCoords.get(round.pos);
  if(fp){
   frogNode = G(padsGroup, frogSvg(round.facingLeft), fp.x, fp.y - fp.ry * 0.72);
  }
 }

 function renderArcs(){
  if(!arcsGroup || !round) return;
  arcsGroup.innerHTML = '';
  round.hops.forEach(h => {
   const a = padCoords.get(h.from);
   const b = padCoords.get(h.to);
   if(!a || !b) return;
   const mx = (a.x + b.x) / 2;
   const span = Math.abs(b.x - a.x);
   const peakY = Math.min(a.y, b.y) - Math.max(54, Math.min(115, span * 0.45 + 34));
   const col = h.step < 0 ? '#FF7D6B' : '#FFCF33';
   const lbl = h.step > 0 ? `+${h.step}` : `${h.step}`;
   G(
    arcsGroup,
    `<path d="M${a.x.toFixed(1)} ${(a.y - 16).toFixed(1)}Q${mx.toFixed(1)} ${peakY.toFixed(1)} ${b.x.toFixed(1)} ${(b.y - 16).toFixed(1)}" stroke="${col}" stroke-width="4.5" stroke-dasharray="9 6" fill="none" stroke-linecap="round"/>
     <g transform="translate(${mx.toFixed(1)} ${(peakY + 18).toFixed(1)})">
      <rect x="-22" y="-13" width="44" height="26" rx="13" fill="#fff" stroke="${col}" stroke-width="3"/>
      <text y="5" text-anchor="middle" font-size="15" font-weight="900" fill="#1F4A6E" style="font-family:inherit">${lbl}</text>
     </g>`,
    0,
    0
   );
  });
 }

 function showStatusPill(text, bg, stroke, fg){
  if(!statusGroup) return;
  const w = Math.min(Playroom.view.W - 48, Math.max(240, text.length * 13 + 48));
  statusGroup.innerHTML =
   `<g class="pop">
     <rect x="${(-w / 2).toFixed(1)}" y="-22" width="${w.toFixed(1)}" height="44" rx="22" fill="${bg}" stroke="${stroke}" stroke-width="3.5"/>
     <text y="7" text-anchor="middle" font-size="20" font-weight="900" fill="${fg}" style="font-family:inherit">${text}</text>
    </g>`;
 }

 function trayStepsForRound(){
  if(!round) return [1, 2, 3, 5];
  if(round.mode === 'skip') return round.traySteps;
  if(round.mode === 'add'){
   if(round.pos > round.goal){
    // Offer gentle hop-back cards when overshot!
    return [-2, -1, 1, 2];
   }
   return [1, 2, 3, 5];
  }
  // sub mode
  if(round.pos < round.goal){
   return [-2, -1, 1, 2];
  }
  return [-5, -3, -2, -1];
 }

 function setupTray(){
  if(!round) return;
  const steps = trayStepsForRound();
  const needBack = round.mode === 'add' && round.pos > round.goal;
  const needFwd = round.mode === 'sub' && round.pos < round.goal;

  setTray(steps, {
   art: step => hopCardArt(step, (needBack && step < 0) || (needFwd && step > 0))
  });
  dragHandler = dragger({
   can: () => !busy,
   art: step => hopCardArt(step, false),
   hit: q => q.y < Playroom.view.ty - 40,
   drop: (g, _q, fx) => handleHopCard(g.key, fx)
  });
 }

 function animateFrogJump(fromNum, toNum, step, done){
  const a = padCoords.get(fromNum);
  const b = padCoords.get(toNum);
  if(!a || !b || !frogNode){
   if(done) done();
   return;
  }
  round.facingLeft = step < 0;
  frogNode.innerHTML = frogSvg(round.facingLeft);
  playBoing(step);
  const span = Math.abs(b.x - a.x);
  const arcH = Math.max(58, Math.min(125, span * 0.42 + 38));
  tween(380, (_eased, u) => {
   const x = a.x + (b.x - a.x) * u;
   const y = a.y + (b.y - a.y) * u - a.ry * 0.72 - Math.sin(u * Math.PI) * arcH;
   const sq = 1 + Math.sin(u * Math.PI) * 0.14;
   if(frogNode) put(frogNode, x, y, sq);
  }, () => {
   if(Playroom.audio && Playroom.audio.snd) Playroom.audio.snd.pop();
   if(done) done();
  });
 }

 function handleHopCard(step, fxNode){
  if(fxNode) fxNode.remove();
  if(busy || !round) return;

  if(round.mode === 'skip'){
   if(step !== round.step){
    Playroom.audio.snd.plop();
    showStatusPill(`Look for +${round.step} to count by ${round.step}s!`, '#FFF4CC', '#D99B16', '#7A4C00');
    say('trySkip');
    idle();
    return;
   }
   const from = round.pos;
   const to = round.targets[round.caught];
   busy = true;
   animateFrogJump(from, to, step, () => {
    round.hops.push({ from, to, step });
    round.pos = to;
    round.caught++;
    playFirefly(round.caught - 1);
    const tp = padCoords.get(to);
    if(tp) burst(tp.x, tp.y - 36, ['#FFE875', '#FFCF33', '#fff', '#6CBF5B'], 10);
    renderSignboard();
    renderPadsAndActors();
    renderArcs();

    if(round.caught >= round.targets.length){
     const seqText = round.targets.join(', ');
     showStatusPill(`Awesome! ${seqText}!`, '#DFF2E3', '#3FA34D', '#2B7A38');
     completePond(['lily-pad-hop:catch'], `Ribbit! You counted by ${round.step}s: ${seqText}!`);
    }else{
     busy = false;
     showStatusPill(`${to}! Hop +${round.step} again!`, '#FFF4CC', '#D99B16', '#7A4C00');
     const nk = numKey(to);
     speakSeq(nk ? [nk] : [], `${to}!`);
     idle();
    }
   });
   return;
  }

  // Add or Sub mode
  const minP = round.pads[0];
  const maxP = round.pads[round.pads.length - 1];
  const nextPos = round.pos + step;

  if(nextPos < minP || nextPos > maxP){
   Playroom.audio.snd.plop();
   showStatusPill(
    nextPos > maxP ? 'That jumps off the pond! Try a smaller hop!' : 'Cannot hop below ' + minP + '! Try a smaller hop!',
    '#FFE6E3', '#E5432D', '#A62A1B'
   );
   speakSeq(['op:smaller_hop'], 'Try a smaller hop to stay on the lily pads!');
   idle();
   return;
  }

  const from = round.pos;
  busy = true;
  animateFrogJump(from, nextPos, step, () => {
   round.hops.push({ from, to: nextPos, step });
   round.pos = nextPos;
   renderSignboard();
   renderPadsAndActors();
   renderArcs();
   setupTray();

   if(round.pos === round.goal){
    const diff = Math.abs(round.goal - round.start);
    const word = round.mode === 'sub' ? 'minus' : 'plus';
    const opKey = round.mode === 'sub' ? 'op:minus' : 'op:plus';
    const sym = round.mode === 'sub' ? '−' : '+';
    showStatusPill(`Ribbit! ${round.start} ${sym} ${diff} = ${round.goal}!`, '#DFF2E3', '#3FA34D', '#2B7A38');
    completePond(
     ['lily-pad-hop:catch', numKey(round.start), opKey, numKey(diff), 'op:equals', numKey(round.goal)],
     `Ribbit! ${round.start} ${word} ${diff} equals ${round.goal}!`
    );
   }else if(round.mode === 'add' && round.pos > round.goal){
    busy = false;
    showStatusPill(`At ${round.pos}! Hop back ${round.pos - round.goal} to reach ${round.goal}`, '#FFE6E3', '#E5432D', '#A62A1B');
    say('overshoot');
    idle();
   }else if(round.mode === 'sub' && round.pos < round.goal){
    busy = false;
    showStatusPill(`At ${round.pos}! Hop forward ${round.goal - round.pos} to reach ${round.goal}`, '#FFE6E3', '#E5432D', '#A62A1B');
    say('undershoot');
    idle();
   }else{
    busy = false;
    const rem = Math.abs(round.goal - round.pos);
    showStatusPill(`Now on ${round.pos}! ${rem} more to ${round.goal}`, '#FFF4CC', '#D99B16', '#7A4C00');
    const nk = numKey(round.pos);
    speakSeq(nk ? [nk] : [], `Now on ${round.pos}!`);
    idle();
   }
  });
 }

 function completePond(seqKeys, fallbackRecap){
  busy = true;
  const curRound = round;
  playRibbit();
  if(Playroom.audio && Playroom.audio.snd) Playroom.audio.snd.yay();
  const gp = padCoords.get(round.goal);
  if(gp) burst(gp.x, gp.y - 30, ['#FFCF33', '#6CBF5B', '#4CB5F5', '#F0507E', '#fff'], 18);
  if(dragonflyNode) dragonflyNode.remove();
  const speechDone = Promise.race([
   speakSeq(seqKeys, fallbackRecap).catch(() => {}),
   new Promise(resolve => later(resolve, 9000))
  ]);

  st.ponds = (st.ponds | 0) + 1;
  roundIndex++;
  const wonStar = roundIndex >= ROUND_GOAL;
  if(wonStar){
   st.stars = (st.stars | 0) + 1;
   if(Playroom.progress){
    Playroom.progress.unlock('lilyhop:dragonfly', { count: st.stars });
   }
  }
  saveState(st);
  drawPips(Array(ROUND_GOAL).fill('hop'), Math.min(roundIndex, ROUND_GOAL));

  const minWait = new Promise(resolve => later(resolve, 1300));
  Promise.all([minWait, speechDone]).then(() => {
   later(() => {
    if(screenMode !== 'play' || round !== curRound) return;
    if(wonStar){
     showStarCelebration();
    }else{
     startRound(false);
    }
   }, 240);
  });
 }

 function showStarCelebration(){
  screenMode = 'star';
  busy = false;
  if(Playroom.rewards && Playroom.rewards.renderStarCard){
   Playroom.rewards.renderStarCard(ctx, {
    theme: 'pond',
    title: 'POND STAR!',
    countText: `Total Stars: ${st.stars}`,
    primaryLabel: 'HOP AGAIN!',
    accent: '#3FA34D',
    onPrimary: () => {
     roundIndex = 0;
     startRound(true);
    }
   });
   return;
  }
  layers.stage.innerHTML = '';
  layers.tray.innerHTML = '';
  layers.fx.innerHTML = '';
  Playroom.audio.snd.yay();
  say('star', true);
  burst(0, -40, ['#FFCF33', '#6CBF5B', '#4CB5F5', '#F0507E', '#fff'], 24);

  const card = G(
   layers.stage,
   `<g class="pop">
     <path d="${roundedRect(460, 320, 32)}" fill="#FFFDF5" stroke="#FFCF33" stroke-width="7"/>
     <g transform="translate(0 -72)">${starPath(48, '#FFCF33', '#C98A00')}</g>
     <text y="12" text-anchor="middle" font-size="34" font-weight="900" fill="#1F4A6E" style="font-family:inherit">POND STAR!</text>
     <text y="52" text-anchor="middle" font-size="22" font-weight="800" fill="#3FA34D" style="font-family:inherit">Total Stars: ${st.stars}</text>
     <g transform="translate(0 112)">
      <rect x="-118" y="-28" width="236" height="56" rx="28" fill="#3FA34D" stroke="#fff" stroke-width="4"/>
      <text y="9" text-anchor="middle" font-size="24" font-weight="900" fill="#fff" style="font-family:inherit">HOP AGAIN!</text>
     </g>
    </g>`,
   0,
   0
  );
  card.style.cursor = 'pointer';
  card.btn = () => {
   roundIndex = 0;
   startRound(true);
  };
 }

 function startRound(announce){
  screenMode = 'play';
  busy = false;
  ctx.clearAll();
  setNav('home', showMenu);
  drawPips(Array(ROUND_GOAL).fill('hop'), roundIndex);

  const lvl = getMathLevel();
  round = makeRound(playMode, lvl, lastGoal);
  lastGoal = round.goal;

  renderPondScene();
  setupTray();

  if(announce){
   say(playMode);
  }else if(round.mode === 'skip'){
   const sk = 'op:skip_' + round.step;
   speakSeq((Playroom.voicePack && Playroom.voicePack[sk]) ? [sk] : ['lily-pad-hop:skip'], `Skip count by ${round.step}s!`);
  }else{
   say(playMode);
  }
  idle();
 }

 function showMenu(){
  renderMenu();
  say('home');
  idle();
 }

 setScreen({
  say: 'home',
  down(p, id, target){
   if(screenMode === 'play' && dragHandler) dragHandler.down(p, id, target);
  },
  move(p, id){
   if(screenMode === 'play' && dragHandler) dragHandler.move(p, id);
  },
  up(p, id, cancel){
   if(screenMode === 'play' && dragHandler) dragHandler.up(p, id, cancel);
  },
  layout(){
   if(screenMode === 'menu'){
    renderMenu();
   }else if(screenMode === 'star'){
    showStarCelebration();
   }else if(round){
    renderPondScene();
    setupTray();
   }
  },
  hint(){
   if(screenMode !== 'play' || busy || !round) return null;
   const trayChildren = Array.from(layers.tray.children);
   if(!trayChildren.length) return null;
   if(round.mode === 'skip'){
    const match = trayChildren.find(g => g.key === round.step);
    return match ? [[match.p.x, Playroom.view.ty]] : null;
   }
   const diff = round.goal - round.pos;
   let best = trayChildren.find(g => g.key === diff);
   if(!best){
    const sameDir = trayChildren.filter(g => (diff > 0 ? g.key > 0 && g.key <= diff : g.key < 0 && g.key >= diff));
    if(sameDir.length){
     sameDir.sort((a, b) => Math.abs(b.key) - Math.abs(a.key));
     best = sameDir[0];
    }else{
     best = trayChildren[0];
    }
   }
   const fp = padCoords.get(round.pos);
   return best ? (fp ? [[best.p.x, Playroom.view.ty], [fp.x, fp.y - 24]] : [[best.p.x, Playroom.view.ty]]) : null;
  }
 });

 showMenu();
}

function unmount(){
 // core.resetStage clears all layers & epoch timers
}

function miniLilySvg(){
 return `<ellipse cy="12" rx="28" ry="11" fill="#3FB35E" stroke="#24733B" stroke-width="2.5"/>` +
  `<ellipse cx="-12" cy="-14" rx="14" ry="5" fill="#E6FAFF" stroke="#7ACCE6" stroke-width="1.5" transform="rotate(-18 -12 -14)"/>` +
  `<ellipse cx="12" cy="-14" rx="14" ry="5" fill="#E6FAFF" stroke="#7ACCE6" stroke-width="1.5" transform="rotate(18 12 -14)"/>` +
  `<rect x="-3" y="-20" width="6" height="24" rx="3" fill="#FFCF33" stroke="#C98A00" stroke-width="2"/>` +
  `<circle cy="-22" r="5.5" fill="#FFCF33" stroke="#C98A00" stroke-width="2"/>`;
}

/* ===== Treasure Box keepsakes. icon() is drawn around 0,0 within about 38 units ===== */
const TREASURES = [
 { key: 'lilyhop:dragonfly', label: 'POND STAR', bg: '#D8F5E0', icon: miniLilySvg, showCount: true }
];
const HUB_LINES = {
 star_frog: 'Ribbit! You earned a golden pond star!'
};

/* ===== Jokes & cheers for this game (voice clips: rw:<id>_q, rw:<id>_a, rw:<id>) ===== */
const REWARDS = {
 theme: 'pond',
 jokes: [
  { id: 'j_pond_1', char: 'frog',
   setup: 'What is a frog\u2019s favorite kind of year?',
   punchline: 'A leap year!' },
  { id: 'j_pond_2', char: 'frog',
   setup: 'What happens when a frog\u2019s car breaks down?',
   punchline: 'It gets toad away!' }
 ],
 cheers: [
  { id: 'c_pond_1', char: 'frog',
   text: 'Big hops, backward hops, and skip hops! Your brain is getting stronger with every single jump!' }
 ]
};

Playroom.register({
 id: 'lily-pad-hop',
 title: 'Lily-Pad Hop',
 bg: '#52C4DF',
 themeColor: '#52C4DF',
 cardBg: '#D8F5E0',
 cardAccent: '#3FA34D',
 ageGroup: '5-7',
 ageLabel: '5–7',
 ageMin: 5,
 iconSvg: ICON,
 lines: LINES,
 hubLines: HUB_LINES,
 save: {
  key: STORE_KEY,
  prefix: 'lilyhop:',
  treasures: d => (d.stars | 0) > 0 ? { 'lilyhop:dragonfly': { count: d.stars | 0 } } : {}
 },
 treasures: TREASURES,
 rewards: REWARDS,
 mount,
 unmount
});
})();
