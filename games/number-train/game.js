(function(){
'use strict';

const Playroom = window.Playroom = window.Playroom || {};

/* ===== Voice Prompts (editable in Grown-ups panel) ===== */
const LINES = {
 home: 'All aboard the Number Train! Pick a ride to play!',
 build: 'Add train cars to reach the number on the sign!',
 make10: 'Make ten! Add cars to fill the ten frame!',
 addup: 'Add the train cars together and tap the total!',
 overshoot: 'That is a little too big! Tap a car to take it off!',
 tryagain: 'Count the dots on both cars and try another ticket!',
 go: 'Choo choo! Great job!',
 ticket: 'Hooray! You earned a golden train ticket!'
};

/* ===== Persistent Progress (nt-state-v1) ===== */
const STORE_KEY = 'nt-state-v1';

function loadState(){
 try{
  const raw = localStorage.getItem(STORE_KEY);
  if(raw){
   const d = JSON.parse(raw);
   if(d && typeof d === 'object'){
    return {
     trains: d.trains | 0,
     tickets: d.tickets | 0
    };
   }
  }
 }catch(e){}
 return { trains: 0, tickets: 0 };
}

function saveState(st){
 try{
  localStorage.setItem(STORE_KEY, JSON.stringify({
   trains: st.trains | 0,
   tickets: st.tickets | 0
  }));
 }catch(e){}
}

/* ===== Train Sounds (Web Audio synth) ===== */
function playWhistle(){
 if(!Playroom.audio || !Playroom.audio.tone) return;
 const t = Playroom.audio.tone;
 // Warm major-6th train whistle: two joyful blasts
 [587, 740, 880].forEach(f => t(f, .24, 'triangle', .11, 0));
 [587, 740, 880].forEach(f => t(f, .38, 'triangle', .12, .28));
}

function playCouple(){
 if(!Playroom.audio || !Playroom.audio.tone) return;
 Playroom.audio.tone(240, .09, 'triangle', .22, 0, 520);
 Playroom.audio.tone(660, .1, 'sine', .16, .06, 880);
}

function playUncouple(){
 if(!Playroom.audio || !Playroom.audio.tone) return;
 Playroom.audio.tone(440, .13, 'sine', .18, 0, 210);
}

function playChug(){
 if(!Playroom.audio || !Playroom.audio.noise) return;
 Playroom.audio.noise(.12, 900, .14);
 setTimeout(() => Playroom.audio.noise(.12, 760, .12), 180);
 setTimeout(() => Playroom.audio.noise(.14, 900, .14), 360);
}

/* ===== SVG Art Helpers ===== */
const CAR_COLORS = [
 { body: '#FF8C42', dark: '#D66722', light: '#FFB57F' },
 { body: '#4CB5F5', dark: '#2987C4', light: '#8FD6FF' },
 { body: '#6CBF5B', dark: '#469638', light: '#9EE08E' },
 { body: '#B678F2', dark: '#884BC4', light: '#D4B0FA' },
 { body: '#F0507E', dark: '#C42F5C', light: '#FF92B2' },
 { body: '#F7B32B', dark: '#C98A00', light: '#FFD875' }
];

function colorForNum(n){
 return CAR_COLORS[(Math.abs(n | 0) % CAR_COLORS.length)];
}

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

/* Subitizing dot layouts for 1..10, plus exact 5-per-row grids for > 10 so dots always match the number */
function dotPositions(n){
 if(n <= 0) return [];
 if(n === 1) return [[0, 0]];
 if(n === 2) return [[-14, 0], [14, 0]];
 if(n === 3) return [[-18, 8], [0, -10], [18, 8]];
 if(n === 4) return [[-14, -10], [14, -10], [-14, 10], [14, 10]];
 if(n === 5) return [[-18, -11], [18, -11], [0, 0], [-18, 11], [18, 11]];
 if(n === 6) return [[-18, -10], [0, -10], [18, -10], [-18, 10], [0, 10], [18, 10]];
 if(n === 7) return [[-22, -10], [-7, -10], [8, -10], [23, -10], [-14, 10], [0, 10], [14, 10]];
 if(n === 8) return [[-22, -10], [-7, -10], [8, -10], [23, -10], [-22, 10], [-7, 10], [8, 10], [23, 10]];
 if(n === 9) return [[-24, -10], [-12, -10], [0, -10], [12, -10], [24, -10], [-18, 10], [-6, 10], [6, 10], [18, 10]];
 if(n === 10){
  return [
   [-24, -10], [-12, -10], [0, -10], [12, -10], [24, -10],
   [-24, 10], [-12, 10], [0, 10], [12, 10], [24, 10]
  ];
 }
 // 11..20: exact 5-column rows so counting dots always matches the car numeral
 const cols = 5;
 const rows = Math.ceil(n / cols);
 const dx = 11.5;
 const dy = rows >= 4 ? 7.6 : 9.2;
 const pts = [];
 for(let i = 0; i < n; i++){
  const r = Math.floor(i / cols);
  const c = i % cols;
  const inRow = r === rows - 1 ? n - r * cols : cols;
  const x = (c - (inRow - 1) / 2) * dx;
  const y = (r - (rows - 1) / 2) * dy;
  pts.push([Number(x.toFixed(1)), Number(y.toFixed(1))]);
 }
 return pts;
}

function cargoDotsSvg(n, dotColor){
 const count = Math.max(0, n | 0);
 const pts = dotPositions(count);
 const r = count > 15 ? 3.2 : count > 10 ? 3.7 : count >= 9 ? 4.4 : count >= 7 ? 5.2 : 6.2;
 const sw = count > 10 ? 1.2 : 1.6;
 return pts.map(([dx, dy]) =>
  `<circle cx="${dx}" cy="${dy}" r="${r}" fill="${dotColor || '#FFF8DC'}" stroke="#2B3D6B" stroke-width="${sw}"/>`
 ).join('');
}

/* Dashboard Icon SVG */
const ICON = `
<rect x="-86" y="42" width="172" height="10" rx="5" fill="#7D5A3C"/>
<path d="M-76 42h152" stroke="#D9E4F0" stroke-width="4" stroke-dasharray="18 10"/>
<!-- Engine body -->
<rect x="-66" y="-22" width="96" height="54" rx="12" fill="#E5432D" stroke="#A62A1B" stroke-width="4"/>
<rect x="-66" y="-58" width="54" height="50" rx="10" fill="#E5432D" stroke="#A62A1B" stroke-width="4"/>
<rect x="-72" y="-68" width="66" height="14" rx="7" fill="#FFCF33" stroke="#C98A00" stroke-width="3"/>
<rect x="-56" y="-46" width="34" height="28" rx="6" fill="#CBEBF9" stroke="#A62A1B" stroke-width="3"/>
<!-- Bear peeking -->
<circle cx="-46" cy="-35" r="6" fill="#B07A4F"/><circle cx="-32" cy="-35" r="6" fill="#B07A4F"/>
<circle cx="-39" cy="-29" r="11" fill="#B07A4F"/>
<circle cx="-43" cy="-31" r="2" fill="#2B2440"/><circle cx="-35" cy="-31" r="2" fill="#2B2440"/>
<ellipse cx="-39" cy="-26" rx="5" ry="3.5" fill="#EACBA8"/>
<!-- Smokestack & puff -->
<rect x="4" y="-54" width="20" height="34" rx="5" fill="#34508F"/>
<rect x="0" y="-60" width="28" height="10" rx="5" fill="#FFCF33"/>
<circle cx="22" cy="-76" r="12" fill="#fff" opacity=".92"/>
<circle cx="38" cy="-84" r="16" fill="#fff" opacity=".82"/>
<!-- Cowcatcher -->
<path d="M30 8L58 32H30Z" fill="#FFCF33" stroke="#C98A00" stroke-width="3" stroke-linejoin="round"/>
<!-- Number badge -->
<circle cx="2" cy="4" r="17" fill="#fff"/>
<text x="2" y="11" text-anchor="middle" font-size="22" font-weight="900" fill="#34508F" style="font-family:inherit">10</text>
<!-- Wheels -->
<circle cx="-44" cy="34" r="16" fill="#34508F" stroke="#FFCF33" stroke-width="4"/><circle cx="-44" cy="34" r="5" fill="#fff"/>
<circle cx="8" cy="34" r="16" fill="#34508F" stroke="#FFCF33" stroke-width="4"/><circle cx="8" cy="34" r="5" fill="#fff"/>`;

/* Full Engine facing right: front is at x=+82, back hitch is at x=-82, wheels rest on y=0 */
function engineSvg(){
 return `
 <!-- Back coupler -->
 <rect x="-92" y="-34" width="18" height="10" rx="4" fill="#34508F"/>
 <!-- Chassis -->
 <rect x="-78" y="-30" width="154" height="14" rx="6" fill="#34508F"/>
 <!-- Smokestack -->
 <rect x="26" y="-116" width="24" height="44" rx="6" fill="#34508F" stroke="#1F3263" stroke-width="3"/>
 <rect x="20" y="-124" width="36" height="14" rx="7" fill="#FFCF33" stroke="#C98A00" stroke-width="3"/>
 <!-- Brass bell -->
 <path d="M-2 -86Q6 -104 14 -86Z" fill="#FFCF33" stroke="#C98A00" stroke-width="2.5"/>
 <!-- Boiler -->
 <rect x="-12" y="-82" width="84" height="56" rx="14" fill="#E5432D" stroke="#A62A1B" stroke-width="4"/>
 <rect x="64" y="-74" width="12" height="40" rx="5" fill="#FFCF33" stroke="#C98A00" stroke-width="3"/>
 <line x1="8" y1="-82" x2="8" y2="-26" stroke="#FFCF33" stroke-width="5"/>
 <line x1="42" y1="-82" x2="42" y2="-26" stroke="#FFCF33" stroke-width="5"/>
 <!-- Cab -->
 <rect x="-78" y="-122" width="72" height="96" rx="12" fill="#E5432D" stroke="#A62A1B" stroke-width="4"/>
 <rect x="-86" y="-134" width="88" height="18" rx="9" fill="#FFCF33" stroke="#C98A00" stroke-width="3.5"/>
 <!-- Window with Conductor Bear -->
 <rect x="-66" y="-108" width="48" height="46" rx="10" fill="#CBEBF9" stroke="#A62A1B" stroke-width="3.5"/>
 <g transform="translate(-42 -63) scale(.24)">
  ${Playroom.characters && Playroom.characters.bear ? Playroom.characters.bear.render(false) : ''}
  <!-- Conductor cap -->
  <path d="M-56 -136Q0 -184 56 -136Z" fill="#34508F"/>
  <rect x="-62" y="-140" width="124" height="16" rx="8" fill="#1F3263"/>
  <circle cx="0" cy="-152" r="10" fill="#FFCF33"/>
 </g>
 <!-- Cowcatcher -->
 <path d="M72 -48L104 -16H72Z" fill="#FFCF33" stroke="#C98A00" stroke-width="3.5" stroke-linejoin="round"/>
 <!-- Wheels -->
 <g transform="translate(-52 -16)"><circle r="18" fill="#34508F" stroke="#FFCF33" stroke-width="5"/><circle r="6" fill="#fff"/></g>
 <g transform="translate(2 -16)"><circle r="18" fill="#34508F" stroke="#FFCF33" stroke-width="5"/><circle r="6" fill="#fff"/></g>
 <g transform="translate(50 -16)"><circle r="15" fill="#34508F" stroke="#FFCF33" stroke-width="4.5"/><circle r="5" fill="#fff"/></g>
 <!-- Side rod -->
 <rect x="-54" y="-19" width="106" height="6" rx="3" fill="#FFE082"/>`;
}

/* Freight car centered at x=0, wheels resting on y=0. Width ~122 */
function freightCarSvg(val, opts){
 opts = opts || {};
 const col = colorForNum(val);
 const removable = !!opts.removable;
 const highlight = !!opts.highlight;
 const stroke = highlight ? '#FFCF33' : col.dark;
 const sw = highlight ? 6 : 4;
 const badgeHtml = removable
  ? `<g transform="translate(46 -94)">
      <circle r="15" fill="#fff" stroke="#E5432D" stroke-width="3"/>
      <path d="M-5 -5L5 5M5 -5L-5 5" stroke="#E5432D" stroke-width="3.5" stroke-linecap="round"/>
     </g>`
  : '';
 return `
 <!-- Couplers -->
 <rect x="-68" y="-34" width="16" height="10" rx="4" fill="#34508F"/>
 <rect x="52" y="-34" width="16" height="10" rx="4" fill="#34508F"/>
 <!-- Chassis -->
 <rect x="-58" y="-30" width="116" height="12" rx="5" fill="#34508F"/>
 <!-- Car box -->
 <rect x="-56" y="-96" width="112" height="70" rx="14" fill="${col.body}" stroke="${stroke}" stroke-width="${sw}"/>
 <rect x="-50" y="-90" width="100" height="14" rx="6" fill="${col.light}" opacity=".55"/>
 <!-- Visual dots inside upper car -->
 <g transform="translate(0 -72) scale(.92)">${cargoDotsSvg(val, '#FFF8DC')}</g>
 <!-- Number medallion -->
 <rect x="-26" y="-52" width="52" height="28" rx="12" fill="#fff" stroke="${col.dark}" stroke-width="2.5"/>
 <text y="-31" text-anchor="middle" font-size="22" font-weight="900" fill="#2B3D6B" style="font-family:inherit">${val}</text>
 <!-- Wheels -->
 <g transform="translate(-32 -14)"><circle r="14" fill="#34508F" stroke="#FFCF33" stroke-width="4"/><circle r="4.5" fill="#fff"/></g>
 <g transform="translate(32 -14)"><circle r="14" fill="#34508F" stroke="#FFCF33" stroke-width="4"/><circle r="4.5" fill="#fff"/></g>
 ${badgeHtml}`;
}

/* Tray tile art for adding a freight car (+1, +2, +3, +5, +10) */
function trayCarArt(val){
 const col = colorForNum(val);
 return `
  <rect x="-40" y="-36" width="80" height="58" rx="14" fill="${col.body}" stroke="${col.dark}" stroke-width="3.5"/>
  <g transform="translate(0 -16) scale(.62)">${cargoDotsSvg(val, '#FFF8DC')}</g>
  <rect x="-22" y="-2" width="44" height="22" rx="10" fill="#fff"/>
  <text y="15" text-anchor="middle" font-size="18" font-weight="900" fill="#2B3D6B" style="font-family:inherit">+${val}</text>
  <circle cx="-22" cy="25" r="7" fill="#34508F" stroke="#FFCF33" stroke-width="2.5"/>
  <circle cx="22" cy="25" r="7" fill="#34508F" stroke="#FFCF33" stroke-width="2.5"/>`;
}

/* Tray tile art for Add Up! answer ticket */
function trayTicketArt(val){
 return `
  <path d="M-40 -28H40V-8A8 8 0 0 0 40 8V28H-40V8A8 8 0 0 0 -40 -8Z" fill="#FFE082" stroke="#C98A00" stroke-width="3.5" stroke-linejoin="round"/>
  <rect x="-32" y="-20" width="64" height="40" rx="6" fill="none" stroke="#C98A00" stroke-width="2" stroke-dasharray="5 4"/>
  <text y="11" text-anchor="middle" font-size="34" font-weight="900" fill="#2B3D6B" style="font-family:inherit">${val}</text>`;
}

/* Visual Ten-Frame (1 row of 10 or 2 rows of 10 when target > 10) */
function tenFrameSvg(target, baseCount, addedCount){
 const frames = target > 10 ? 2 : 1;
 const totalCount = baseCount + addedCount;
 const over = totalCount > target;
 const cell = frames === 2 ? 26 : 34;
 const gap = 6;
 const rowW = 10 * cell + 9 * gap;
 const frameH = frames === 2 ? (cell * 2 + gap + 16) : (cell + 16);
 let html = `<rect x="${(-rowW / 2 - 10).toFixed(1)}" y="${(-frameH / 2).toFixed(1)}" width="${(rowW + 20).toFixed(1)}" height="${frameH}" rx="12" fill="#FFFDF5" stroke="${over ? '#E5432D' : '#34508F'}" stroke-width="3"/>`;
 const slots = frames * 10;
 for(let i = 0; i < slots; i++){
  const r = Math.floor(i / 10);
  const c = i % 10;
  const cx = -rowW / 2 + cell / 2 + c * (cell + gap);
  const cy = frames === 2 ? (-cell / 2 - gap / 2 + r * (cell + gap)) : 0;
  const inTarget = i < target;
  const isBase = i < baseCount;
  const isAdded = i >= baseCount && i < totalCount;
  const isOver = i >= target && i < totalCount;
  const slotFill = inTarget ? '#EEF4FB' : '#F6F3EA';
  const slotStroke = inTarget ? '#9BB2D1' : '#DED6C3';
  html += `<rect x="${(cx - cell / 2).toFixed(1)}" y="${(cy - cell / 2).toFixed(1)}" width="${cell}" height="${cell}" rx="7" fill="${slotFill}" stroke="${slotStroke}" stroke-width="2"/>`;
  if(isBase){
   html += `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${(cell * 0.34).toFixed(1)}" fill="#4CB5F5" stroke="#2987C4" stroke-width="2"/>`;
  }else if(isOver){
   html += `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${(cell * 0.34).toFixed(1)}" fill="#FF6B5B" stroke="#C42A1C" stroke-width="2"/>`;
  }else if(isAdded){
   html += `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${(cell * 0.34).toFixed(1)}" fill="#6CBF5B" stroke="#3F8732" stroke-width="2"/>`;
  }else if(inTarget){
   html += `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${(cell * 0.16).toFixed(1)}" fill="#C9D8EB"/>`;
  }
 }
 return html;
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

function makeRound(mode, level, prevTarget){
 const pickInt = (min, max) => min + Math.floor(Math.random() * (max - min + 1));
 let target, start, b, trayVals;

 if(mode === 'make10'){
  target = (level === 'challenge' && Math.random() < 0.45) ? 20 : 10;
  if(target === 10){
   start = pickInt(2, 8);
   if(start === prevTarget) start = ((start + 2) % 7) + 2;
   trayVals = [1, 2, 3, 4, 5];
  }else{
   start = pickInt(7, 15);
   trayVals = [1, 2, 3, 5, 10];
  }
  return { mode, target, start, added: [], trayVals };
 }

 if(mode === 'addup'){
  let a, add;
  if(level === 'starter'){
   a = pickInt(1, 5);
   add = pickInt(1, Math.min(5, 10 - a));
  }else if(level === 'explorer'){
   a = pickInt(3, 9);
   add = pickInt(2, Math.min(9, 16 - a));
  }else{
   a = pickInt(5, 10);
   add = pickInt(4, 10);
  }
  const sum = a + add;
  const set = new Set([sum]);
  const offsets = [-3, -2, -1, 1, 2, 3];
  while(set.size < 4){
   const cand = sum + offsets[Math.floor(Math.random() * offsets.length)];
   if(cand >= 2 && cand <= 22) set.add(cand);
  }
  const choices = Array.from(set).sort((x, y) => x - y);
  return { mode, a, b: add, target: sum, choices, answered: false };
 }

 // mode === 'build'
 if(level === 'starter'){
  target = pickInt(5, 10);
  if(target === prevTarget) target = target < 10 ? target + 1 : 6;
  start = pickInt(1, Math.max(2, target - 2));
  trayVals = [1, 2, 3, 4, 5];
 }else if(level === 'explorer'){
  target = pickInt(8, 16);
  if(target === prevTarget) target = target < 16 ? target + 1 : 9;
  start = pickInt(3, target - 3);
  const diff = target - start;
  trayVals = diff > 6 ? [1, 2, 3, 5, 10] : [1, 2, 3, 4, 5];
 }else{
  target = pickInt(11, 20);
  if(target === prevTarget) target = target < 20 ? target + 1 : 12;
  start = pickInt(4, target - 4);
  trayVals = [1, 2, 3, 5, 10];
 }
 return { mode, target, start, added: [], trayVals };
}

/* ===== Main Mount ===== */
function mount(ctx){
 const { layers, setBackdrop, setNav, setScreen, say, goDashboard, drawPips, setTray, dragger, burst, idle, later, tween, G, put } = ctx;
 const st = loadState();
 const ROUND_GOAL = 5;

 let screenMode = 'menu'; // 'menu' | 'play'
 let playMode = 'build';  // 'build' | 'make10' | 'addup'
 let round = null;
 let roundIndex = 0;
 let busy = false;
 let trainGroup = null;
 let signGroup = null;
 let statusGroup = null;
 let trackY = 120;
 let lastTarget = 0;
 let dragHandler = null;

 const showWords = () => Playroom.progress ? Playroom.progress.getWordLabels() : true;

 function drawBackdrop(v, l){
  const top = -v.cy;
  const bottom = v.H - v.cy;
  const hillY = bottom - (v.W >= 860 ? 250 : 340);
  l.wall.innerHTML =
   `<rect x="${-v.W / 2}" y="${top}" width="${v.W}" height="${v.H}" fill="#CBEBF9"/>` +
   // Sunny clouds
   `<g opacity=".85">
     <g transform="translate(${(-v.W * 0.32).toFixed(1)} ${(top + 135).toFixed(1)})">
      <circle cx="-26" cy="8" r="22" fill="#fff"/><circle cx="0" cy="0" r="28" fill="#fff"/><circle cx="28" cy="8" r="20" fill="#fff"/>
     </g>
     <g transform="translate(${(v.W * 0.3).toFixed(1)} ${(top + 165).toFixed(1)}) scale(.85)">
      <circle cx="-24" cy="8" r="22" fill="#fff"/><circle cx="2" cy="0" r="26" fill="#fff"/><circle cx="28" cy="10" r="18" fill="#fff"/>
     </g>
    </g>` +
   // Rolling hills
   `<path d="M${-v.W / 2 - 40} ${bottom}V${hillY + 30}Q${-v.W * 0.22} ${hillY - 68} ${v.W * 0.08} ${hillY + 12}T${v.W / 2 + 40} ${hillY - 12}V${bottom}Z" fill="#9CE08E"/>` +
   `<path d="M${-v.W / 2 - 40} ${bottom}V${hillY + 72}Q${-v.W * 0.12} ${hillY + 18} ${v.W * 0.24} ${hillY + 62}T${v.W / 2 + 40} ${hillY + 42}V${bottom}Z" fill="#7BCC6E"/>`;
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

 /* ===== SCREEN 1: Station Menu ===== */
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

  // Title
  const titleY = top + safeTop;
  G(
   layers.stage,
   `<text text-anchor="middle" font-size="${wide ? 62 : 54}" font-weight="900" fill="#2B3D6B" style="font-family:inherit">Number Train</text>`,
   0,
   titleY
  );

  // Level selector pill + Golden Ticket count
  const pillY = titleY + (wide ? 54 : 62);
  const lvl = getMathLevel();
  const lvlBtn = G(
   layers.stage,
   `<rect x="-120" y="-24" width="240" height="48" rx="24" fill="#fff" stroke="#34508F" stroke-width="4"/>
    <text y="7" text-anchor="middle" font-size="19" font-weight="900" fill="#34508F" style="font-family:inherit">${levelLabel(lvl)}</text>`,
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
    <g transform="translate(-78 0)">${starPath(14, '#FFCF33', '#C98A00')}</g>
    <text x="14" y="7" text-anchor="middle" font-size="19" font-weight="900" fill="#7A4C00" style="font-family:inherit">TICKETS: ${st.tickets}</text>`,
   wide ? 136 : 112,
   pillY
  );

  // 3 Mode Cards
  const modes = [
   { id: 'build', title: 'BUILD A TRAIN', sub: '4 + ? = 9', bg: '#FFE6D6', accent: '#E5432D', carNum: 4 },
   { id: 'make10', title: 'MAKE 10', sub: '6 + ? = 10', bg: '#DDF2FF', accent: '#2987C4', carNum: 10 },
   { id: 'addup', title: 'ADD UP!', sub: '5 + 3 = ?', bg: '#DCF7D9', accent: '#3FA34D', carNum: 8 }
  ];

  const cardsTop = pillY + 52;
  const trainFooterY = bottom - (wide ? 42 : 66);
  const cardsBot = trainFooterY - (wide ? 148 : 158);
  const availH = Math.max(200, cardsBot - cardsTop);
  const cardGap = wide ? 26 : 18;
  const cardW = wide ? Math.min(280, (v.W - 96 - cardGap * 2) / 3) : Math.min(580, v.W - 64);
  const cardH = wide ? Math.min(300, availH) : Math.min(168, (availH - cardGap * 2) / 3);
  const centerY = (cardsTop + cardsBot) / 2;

  modes.forEach((m, i) => {
   const cx = wide ? (i - 1) * (cardW + cardGap) : 0;
   const cy = wide ? centerY : (cardsTop + cardH / 2 + i * (cardH + cardGap));
   const d = roundedRect(cardW, cardH, 26);
   const inner = wide
    ? `<g transform="translate(0 10)"><path d="${d}" fill="#1E3266" opacity=".22"/></g>
       <path d="${d}" fill="#fff" stroke="${m.accent}" stroke-width="5"/>
       <rect x="${(-cardW / 2 + 16).toFixed(1)}" y="${(-cardH / 2 + 16).toFixed(1)}" width="${(cardW - 32).toFixed(1)}" height="${(cardH * 0.56).toFixed(1)}" rx="18" fill="${m.bg}"/>
       <g transform="translate(0 ${(-cardH * 0.04).toFixed(1)}) scale(${(cardW / 250).toFixed(2)})">${freightCarSvg(m.carNum)}</g>
       <text y="${(cardH * 0.25).toFixed(1)}" text-anchor="middle" font-size="24" font-weight="900" fill="#2B3D6B" style="font-family:inherit">${showWords() ? m.title : m.sub}</text>
       <text y="${(cardH * 0.4).toFixed(1)}" text-anchor="middle" font-size="22" font-weight="800" fill="${m.accent}" style="font-family:inherit">${m.sub}</text>`
    : `<g transform="translate(0 8)"><path d="${d}" fill="#1E3266" opacity=".22"/></g>
       <path d="${d}" fill="#fff" stroke="${m.accent}" stroke-width="5"/>
       <rect x="${(-cardW / 2 + 16).toFixed(1)}" y="${(-cardH / 2 + 16).toFixed(1)}" width="${(cardH - 12).toFixed(1)}" height="${(cardH - 32).toFixed(1)}" rx="18" fill="${m.bg}"/>
       <g transform="translate(${(-cardW / 2 + 16 + (cardH - 12) / 2).toFixed(1)} ${(cardH * 0.24).toFixed(1)}) scale(.76)">${freightCarSvg(m.carNum)}</g>
       <text x="${(cardH * 0.45).toFixed(1)}" y="-10" text-anchor="middle" font-size="28" font-weight="900" fill="#2B3D6B" style="font-family:inherit">${showWords() ? m.title : m.sub}</text>
       <text x="${(cardH * 0.45).toFixed(1)}" y="28" text-anchor="middle" font-size="25" font-weight="800" fill="${m.accent}" style="font-family:inherit">${m.sub}</text>`;

   const card = G(layers.stage, inner, cx, cy);
   card.style.cursor = 'pointer';
   card.btn = () => {
    playMode = m.id;
    roundIndex = 0;
    playWhistle();
    startRound(true);
   };
  });

  // Decorative track + Bear's steam engine at bottom
  drawRails(layers.stage, v.W, trainFooterY);
  G(layers.stage, `<g class="bob">${engineSvg()}</g>`, 0, trainFooterY, wide ? 0.92 : 0.88);
 }

 function drawRails(parent, width, y){
  const hw = width / 2 + 40;
  let ties = '';
  for(let x = -hw; x <= hw; x += 42){
   ties += `<rect x="${x.toFixed(1)}" y="${(y - 4).toFixed(1)}" width="18" height="16" rx="4" fill="#8A5A36"/>`;
  }
  G(
   parent,
   `${ties}
    <rect x="${(-hw).toFixed(1)}" y="${(y - 2).toFixed(1)}" width="${(hw * 2).toFixed(1)}" height="7" fill="#687B94"/>
    <rect x="${(-hw).toFixed(1)}" y="${(y - 2).toFixed(1)}" width="${(hw * 2).toFixed(1)}" height="2.5" fill="#DCE6F2"/>`,
   0,
   0
  );
 }

 /* ===== SCREEN 2: Active Track Round ===== */
 function currentSum(){
  if(!round) return 0;
  if(round.mode === 'addup') return round.a + round.b;
  return round.start + round.added.reduce((acc, n) => acc + n, 0);
 }

 function renderTrackScene(){
  const v = Playroom.view;
  const top = -v.cy;
  const wide = v.W >= 860;
  const trayTop = v.ty - 76;

  layers.stage.innerHTML = '';
  layers.cust.innerHTML = '';
  layers.fx.innerHTML = '';

  const signY = top + (wide ? 162 : (v.k < 0.7 ? 252 : 176));
  trackY = Math.min(trayTop - 68, signY + (wide ? 285 : 320));

  // Track across the screen
  drawRails(layers.stage, v.W, trackY);

  // Target Signboard
  signGroup = G(layers.stage, '', 0, signY);
  renderSignboard();

  // Train container (slides on arrival & departure!)
  trainGroup = G(layers.stage, '', 0, trackY);
  renderTrain();

  // Feedback ribbon above tray
  statusGroup = G(layers.stage, '', 0, trackY + 46);
 }

 function renderSignboard(){
  if(!signGroup || !round) return;
  const v = Playroom.view;
  const wide = v.W >= 860;
  const boardW = Math.min(v.W - 48, wide ? 560 : 520);

  if(round.mode === 'addup'){
   const eq = round.answered
    ? `${round.a} + ${round.b} = ${round.target}!`
    : `${round.a} + ${round.b} = ?`;
   const boardH = 112;
   signGroup.innerHTML =
    `<g transform="translate(0 7)"><path d="${roundedRect(boardW, boardH, 24)}" fill="#1E3266" opacity=".24"/></g>
     <path d="${roundedRect(boardW, boardH, 24)}" fill="#FFF8E7" stroke="#3FA34D" stroke-width="5"/>
     <text y="-22" text-anchor="middle" font-size="18" font-weight="800" fill="#3FA34D" style="font-family:inherit">${showWords() ? 'HOW MANY ALTOGETHER?' : ''}</text>
     <text y="30" text-anchor="middle" font-size="52" font-weight="900" fill="#2B3D6B" style="font-family:inherit">${eq}</text>`;
   return;
  }

  const sum = currentSum();
  const addedSum = sum - round.start;
  const exact = sum === round.target;
  const over = sum > round.target;
  const eqParts = [String(round.start)];
  round.added.forEach(n => eqParts.push(String(n)));
  let eqText;
  if(exact){
   eqText = `${eqParts.join(' + ')} = ${round.target}!`;
  }else if(round.added.length === 0){
   eqText = `${round.start} + ? = ${round.target}`;
  }else{
   eqText = `${eqParts.join(' + ')} = ${sum}   (Goal: ${round.target})`;
  }

  const frameRows = round.target > 10 ? 2 : 1;
  const boardH = frameRows === 2 ? 168 : 140;
  const borderColor = exact ? '#3FA34D' : over ? '#E5432D' : '#FFCF33';
  const eqFs = eqText.length > 20 ? 28 : eqText.length > 14 ? 36 : 44;

  signGroup.innerHTML =
   `<g transform="translate(0 7)"><path d="${roundedRect(boardW, boardH, 24)}" fill="#1E3266" opacity=".24"/></g>
    <path d="${roundedRect(boardW, boardH, 24)}" fill="#FFF8E7" stroke="${borderColor}" stroke-width="5"/>
    <text y="${(-boardH / 2 + 44).toFixed(1)}" text-anchor="middle" font-size="${eqFs}" font-weight="900" fill="${over ? '#C42A1C' : exact ? '#2B7A38' : '#2B3D6B'}" style="font-family:inherit">${eqText}</text>
    <g transform="translate(0 ${(boardH / 2 - (frameRows === 2 ? 46 : 36)).toFixed(1)})">${tenFrameSvg(round.target, round.start, addedSum)}</g>`;
 }

 function renderTrain(){
  if(!trainGroup || !round) return;
  const v = Playroom.view;
  trainGroup.innerHTML = '';

  const startCars = round.start > 10
   ? [{ val: 10, removable: false }, { val: round.start - 10, removable: false }]
   : [{ val: round.start, removable: false }];
  const cars = round.mode === 'addup'
   ? [{ val: round.a, removable: false }, { val: round.b, removable: false }]
   : startCars.concat(round.added.map((val, idx) => ({ val, removable: true, idx })));

  // Engine at right-front heading right! Freight cars trail to the left of the engine.
  const carStep = 134;
  const engineW = 196;
  const totalW = engineW + cars.length * carStep + 24;
  const maxAvail = v.W - 36;
  const sc = Math.min(1.05, maxAvail / Math.max(360, totalW));
  const over = round.mode !== 'addup' && currentSum() > round.target;

  const wrapper = G(trainGroup, '', 0, 0, sc);
  const startRight = totalW / 2 - 104;

  // Draw freight cars from back (left) to front (next to engine)
  cars.forEach((car, i) => {
   const cx = startRight - 146 - i * carStep;
   const isLastOver = over && car.removable && car.idx === round.added.length - 1;
   const carNode = G(
    wrapper,
    `<g class="${isLastOver ? 'pulse' : ''}">${freightCarSvg(car.val, { removable: car.removable, highlight: isLastOver })}</g>`,
    cx,
    0
   );
   if(car.removable){
    carNode.style.cursor = 'pointer';
    carNode.btn = () => {
     if(busy) return;
     round.added.splice(car.idx, 1);
     playUncouple();
     renderSignboard();
     renderTrain();
     if(statusGroup) statusGroup.innerHTML = '';
     idle();
    };
   }
  });

  // Draw Engine on the right facing right!
  G(wrapper, engineSvg(), startRight, 0);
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

 function puffSteam(x, y){
  for(let i = 0; i < 4; i++){
   later(() => {
    const p = G(layers.fx, `<circle r="${14 + i * 5}" fill="#fff" opacity=".88"/>`, x, y);
    p.setAttribute('pointer-events', 'none');
    tween(650, u => {
     put(p, x - u * 45 - i * 10, y - u * 95, 1 + u * 0.7);
     p.setAttribute('opacity', (1 - u).toFixed(2));
    }, () => p.remove());
   }, i * 110);
  }
 }

 function celebrateAndLaunch(seqKeys, fallbackRecap){
  busy = true;
  const curRound = round;
  if(statusGroup) statusGroup.innerHTML = '';
  playWhistle();
  playChug();
  burst(0, trackY - 70, ['#FFCF33', '#F0507E', '#6CBF5B', '#4CB5F5', '#fff'], 18);
  puffSteam(120, trackY - 120);
  const speechDone = Promise.race([
   speakSeq(seqKeys, fallbackRecap).catch(() => {}),
   new Promise(resolve => later(resolve, 9000))
  ]);

  st.trains = (st.trains | 0) + 1;
  roundIndex++;
  const wonTicket = roundIndex >= ROUND_GOAL;
  if(wonTicket){
   st.tickets = (st.tickets | 0) + 1;
   if(Playroom.progress){
    Playroom.progress.unlock('numtrain:golden', { count: st.tickets });
   }
  }
  saveState(st);
  drawPips(Array(ROUND_GOAL).fill('train'), Math.min(roundIndex, ROUND_GOAL));

  // Roll the train joyfully off to the right, and wait for speech to finish before advancing
  const animDone = new Promise(resolve => {
   later(() => {
    const dist = Playroom.view.W + 320;
    tween(1050, u => {
     if(trainGroup) put(trainGroup, u * dist, trackY);
    }, resolve);
   }, 550);
  });

  Promise.all([animDone, speechDone]).then(() => {
   later(() => {
    if(screenMode !== 'play' || round !== curRound) return;
    if(wonTicket){
     showTicketCelebration();
    }else{
     startRound(false);
    }
   }, 240);
  });
 }

 function showTicketCelebration(){
  screenMode = 'ticket';
  busy = false;
  if(Playroom.rewards && Playroom.rewards.renderStarCard){
   Playroom.rewards.renderStarCard(ctx, {
    theme: 'train',
    title: 'GOLDEN TICKET!',
    countText: `Total Tickets: ${st.tickets}`,
    primaryLabel: 'NEXT RIDE!',
    accent: '#E5432D',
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
  say('ticket', true);
  burst(0, -40, ['#FFCF33', '#F0507E', '#6CBF5B', '#4CB5F5', '#fff'], 24);

  const card = G(
   layers.stage,
   `<g class="pop">
     <path d="${roundedRect(460, 320, 32)}" fill="#FFF8E7" stroke="#FFCF33" stroke-width="7"/>
     <g transform="translate(0 -72)">${starPath(48, '#FFCF33', '#C98A00')}</g>
     <text y="12" text-anchor="middle" font-size="34" font-weight="900" fill="#2B3D6B" style="font-family:inherit">GOLDEN TICKET!</text>
     <text y="52" text-anchor="middle" font-size="22" font-weight="800" fill="#3FA34D" style="font-family:inherit">Total Tickets: ${st.tickets}</text>
     <g transform="translate(0 112)">
      <rect x="-118" y="-28" width="236" height="56" rx="28" fill="#3FA34D" stroke="#fff" stroke-width="4"/>
      <text y="9" text-anchor="middle" font-size="24" font-weight="900" fill="#fff" style="font-family:inherit">NEXT RIDE!</text>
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

 function handleCarAdd(val, fxNode){
  if(fxNode) fxNode.remove();
  if(busy || !round) return;
  if(round.added.length >= 4){
   showStatusPill('Tap a car to swap it!', '#FFE8D6', '#E5432D', '#A62A1B');
   Playroom.audio.snd.plop();
   return;
  }
  round.added.push(val);
  playCouple();
  renderSignboard();
  renderTrain();

  const sum = currentSum();
  if(sum === round.target){
   const addedTotal = sum - round.start;
   showStatusPill(`Choo choo! ${round.start} + ${addedTotal} = ${round.target}!`, '#DFF2E3', '#3FA34D', '#2B7A38');
   celebrateAndLaunch(
    ['number-train:go', numKey(round.start), 'op:plus', numKey(addedTotal), 'op:makes', numKey(round.target)],
    `Choo choo! ${round.start} plus ${addedTotal} makes ${round.target}!`
   );
  }else if(sum > round.target){
   const diff = sum - round.target;
   showStatusPill(`${sum} is ${diff} too big! Tap a car to remove it`, '#FFE6E3', '#E5432D', '#A62A1B');
   say('overshoot');
  }else{
   const left = round.target - sum;
   showStatusPill(`Now ${sum}! Need ${left} more`, '#FFF4CC', '#D99B16', '#7A4C00');
   const nk = numKey(sum);
   speakSeq(nk ? ['op:now', nk] : [], `Now ${sum}!`);
  }
  idle();
 }

 function handleAnswerTicket(val, fxNode){
  if(fxNode) fxNode.remove();
  if(busy || !round) return;
  if(val === round.target){
   round.answered = true;
   renderSignboard();
   showStatusPill(`Yes! ${round.a} + ${round.b} = ${round.target}!`, '#DFF2E3', '#3FA34D', '#2B7A38');
   celebrateAndLaunch(
    ['number-train:go', numKey(round.a), 'op:plus', numKey(round.b), 'op:equals', numKey(round.target)],
    `Choo choo! ${round.a} plus ${round.b} equals ${round.target}!`
   );
  }else{
   Playroom.audio.snd.plop();
   showStatusPill(`Count the dots! ${round.a} and ${round.b}...`, '#FFF4CC', '#D99B16', '#7A4C00');
   say('tryagain');
  }
  idle();
 }

 function setupTray(){
  if(!round) return;
  if(round.mode === 'addup'){
   setTray(round.choices, { art: val => trayTicketArt(val) });
   dragHandler = dragger({
    can: () => !busy,
    art: val => trayTicketArt(val),
    hit: q => q.y < Playroom.view.ty - 50,
    drop: (g, _q, fx) => handleAnswerTicket(g.key, fx)
   });
  }else{
   setTray(round.trayVals, { art: val => trayCarArt(val) });
   dragHandler = dragger({
    can: () => !busy,
    art: val => trayCarArt(val),
    hit: q => q.y < Playroom.view.ty - 50,
    drop: (g, _q, fx) => handleCarAdd(g.key, fx)
   });
  }
 }

 function startRound(announce){
  screenMode = 'play';
  busy = false;
  ctx.clearAll();
  setNav('home', showMenu);
  drawPips(Array(ROUND_GOAL).fill('train'), roundIndex);

  const lvl = getMathLevel();
  round = makeRound(playMode, lvl, lastTarget);
  lastTarget = round.target;

  renderTrackScene();
  setupTray();

  // Gentle roll-in animation from the left
  const startX = -(Playroom.view.W * 0.45);
  if(trainGroup){
   put(trainGroup, startX, trackY);
   tween(520, u => {
    if(trainGroup) put(trainGroup, startX * (1 - u), trackY);
   });
  }

  if(announce){
   say(playMode);
  }else if(round.mode === 'addup'){
   const ka = numKey(round.a), kb = numKey(round.b);
   speakSeq(ka && kb ? [ka, 'op:plus', kb] : ['number-train:addup'], `${round.a} plus ${round.b}`);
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
   }else if(screenMode === 'ticket'){
    showTicketCelebration();
   }else if(round){
    renderTrackScene();
    setupTray();
   }
  },
  hint(){
   if(screenMode !== 'play' || busy || !round) return null;
   const trayChildren = Array.from(layers.tray.children);
   if(!trayChildren.length) return null;
   if(round.mode === 'addup'){
    const match = trayChildren.find(g => g.key === round.target);
    return match ? [[match.p.x, Playroom.view.ty]] : null;
   }
   const sum = currentSum();
   if(sum > round.target){
    // Point at the train to tap a car off
    return [[0, trackY - 56]];
   }
   const need = round.target - sum;
   let best = trayChildren.find(g => g.key === need);
   if(!best){
    const under = trayChildren.filter(g => g.key <= need);
    best = under.length ? under[under.length - 1] : trayChildren[0];
   }
   return best ? [[best.p.x, Playroom.view.ty], [0, trackY - 50]] : null;
  }
 });

 showMenu();
}

function unmount(){
 // core.resetStage clears all layers & epoch timers
}

function miniTrainSvg(){
 return `<rect x="-26" y="-12" width="44" height="24" rx="5" fill="#E5432D" stroke="#A62A1B" stroke-width="2.5"/>` +
  `<rect x="-26" y="-26" width="22" height="18" rx="4" fill="#E5432D" stroke="#A62A1B" stroke-width="2.5"/>` +
  `<rect x="6" y="-24" width="10" height="14" rx="3" fill="#34508F"/>` +
  `<path d="M18 0L30 12H18Z" fill="#FFCF33"/>` +
  `<circle cx="-14" cy="14" r="7" fill="#34508F" stroke="#FFCF33" stroke-width="2.5"/>` +
  `<circle cx="8" cy="14" r="7" fill="#34508F" stroke="#FFCF33" stroke-width="2.5"/>`;
}

/* ===== Treasure Box keepsakes. icon() is drawn around 0,0 within about 38 units ===== */
const TREASURES = [
 { key: 'numtrain:golden', label: 'TRAIN STAR', bg: '#FFE6D6', icon: miniTrainSvg, showCount: true }
];
const HUB_LINES = {
 star_train: 'Choo choo! You earned a golden train ticket!'
};

/* ===== Jokes & cheers for this game (voice clips: rw:<id>_q, rw:<id>_a, rw:<id>) ===== */
const REWARDS = {
 theme: 'train',
 jokes: [
  { id: 'j_train_1', char: 'bear',
   setup: 'What do you call a train carrying bubblegum?',
   punchline: 'A chew-chew train!' },
  { id: 'j_train_2', char: 'frog',
   setup: 'Why was six afraid of seven?',
   punchline: 'Because seven, eight, nine!' }
 ],
 cheers: [
  { id: 'c_train_1', char: 'bear',
   text: 'You put those numbers together with patience and focus! Bear gives you a giant high five!' }
 ]
};

Playroom.register({
 id: 'number-train',
 title: 'Number Train',
 bg: '#CBEBF9',
 themeColor: '#CBEBF9',
 cardBg: '#FFE6D6',
 cardAccent: '#E5432D',
 ageGroup: '5-7',
 ageLabel: '5–7',
 ageMin: 5,
 iconSvg: ICON,
 lines: LINES,
 hubLines: HUB_LINES,
 save: {
  key: STORE_KEY,
  prefix: 'numtrain:',
  treasures: d => (d.tickets | 0) > 0 ? { 'numtrain:golden': { count: d.tickets | 0 } } : {}
 },
 treasures: TREASURES,
 rewards: REWARDS,
 mount,
 unmount
});
})();
