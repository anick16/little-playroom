(function(){
'use strict';

const Playroom = window.Playroom = window.Playroom || {};

/* ===== Voice Prompts (editable in Grown-ups panel) ===== */
const LINES = {
 home: 'Tick tock! Welcome to Playroom Clock! Pick a time game to play!',
 oclock: 'Move the red hour hand to match the time on the clock!',
 half: 'Move the red hour hand and blue minute hand to match the time!',
 read: 'Look closely at the clock hands and tap the matching digital time!',
 ding: 'Ding dong! Great job!',
 tryagain: 'Check the red hour hand and the blue minute hand, and try another card!',
 close_min: 'Almost there! Check the blue minute hand!',
 star: 'Hooray! You earned a golden clock star!'
};

/* ===== Persistent Progress (pc-state-v1) ===== */
const STORE_KEY = 'pc-state-v1';

function loadState(){
 try{
  const raw = localStorage.getItem(STORE_KEY);
  if(raw){
   const d = JSON.parse(raw);
   if(d && typeof d === 'object'){
    return {
     clocks: d.clocks | 0,
     stars: d.stars | 0
    };
   }
  }
 }catch(e){}
 return { clocks: 0, stars: 0 };
}

function saveState(st){
 try{
  localStorage.setItem(STORE_KEY, JSON.stringify({
   clocks: st.clocks | 0,
   stars: st.stars | 0
  }));
 }catch(e){}
}

/* ===== Clock Sounds (Web Audio synth) ===== */
function playTick(high){
 if(!Playroom.audio || !Playroom.audio.tone) return;
 Playroom.audio.tone(high ? 920 : 680, .055, 'triangle', .18, 0, high ? 620 : 480);
}

function playChime(){
 if(!Playroom.audio || !Playroom.audio.tone) return;
 const t = Playroom.audio.tone;
 // Warm Westminster-style ding-dong bell
 t(784, .45, 'sine', .22, 0);
 t(1568, .3, 'sine', .07, 0);
 t(659, .6, 'sine', .24, .26);
 t(1318, .4, 'sine', .07, .26);
}

/* ===== Daily Routine Moments & Sky Palettes ===== */
const ROUTINES = [
 { label: 'WAKE UP!', period: 'morning', skyTop: '#FFA87C', skyBot: '#FFE5B4', charId: 'bear', hours: [6, 7], prop: 'sun' },
 { label: 'BREAKFAST!', period: 'morning', skyTop: '#8BD3F7', skyBot: '#DDF5FF', charId: 'bunny', hours: [8, 9], prop: 'cup' },
 { label: 'PLAYTIME!', period: 'day', skyTop: '#5ABDF0', skyBot: '#C9EEFF', charId: 'frog', hours: [10, 11], prop: 'ball' },
 { label: 'LUNCHTIME!', period: 'day', skyTop: '#4CB5F5', skyBot: '#BCEBFF', charId: 'bear', hours: [12, 1], prop: 'apple' },
 { label: 'SNACK TIME!', period: 'afternoon', skyTop: '#7CC8F2', skyBot: '#FFF0C2', charId: 'frog', hours: [2, 3, 4], prop: 'cupcake' },
 { label: 'DINNER!', period: 'sunset', skyTop: '#F07A65', skyBot: '#FFD08A', charId: 'bunny', hours: [5, 6], prop: 'bowl' },
 { label: 'STORYTIME!', period: 'evening', skyTop: '#4F5FA8', skyBot: '#9B89D4', charId: 'bunny', hours: [7], prop: 'book' },
 { label: 'BEDTIME!', period: 'night', skyTop: '#1E2A5E', skyBot: '#394C94', charId: 'bear', hours: [8, 9], prop: 'moon' }
];

function routineForTime(h, m, preferNight){
 if(preferNight && (h === 7 || h === 8 || h === 9)){
  return h === 7 ? ROUTINES[6] : ROUTINES[7];
 }
 if(h === 6 || h === 7) return ROUTINES[0];
 if(h === 8 || h === 9) return ROUTINES[1];
 if(h === 10 || h === 11) return ROUTINES[2];
 if(h === 12 || h === 1) return ROUTINES[3];
 if(h === 2 || h === 3 || h === 4) return ROUTINES[4];
 if(h === 5) return ROUTINES[5];
 return ROUTINES[0];
}

/* ===== SVG Helpers ===== */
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

function formatTime(h, m){
 const hh = ((h - 1 + 12) % 12) + 1;
 const mm = String(m).padStart(2, '0');
 return `${hh}:${mm}`;
}

/* Dashboard Icon SVG */
const ICON = `
<!-- Cute alarm clock bells & feet -->
<path d="M-46 -64A22 22 0 0 1 -10 -78Z" fill="#FFCF33" stroke="#C98A00" stroke-width="3.5" stroke-linejoin="round"/>
<path d="M46 -64A22 22 0 0 0 10 -78Z" fill="#FFCF33" stroke="#C98A00" stroke-width="3.5" stroke-linejoin="round"/>
<rect x="-46" y="54" width="16" height="22" rx="8" fill="#C98A00" transform="rotate(22 -38 65)"/>
<rect x="30" y="54" width="16" height="22" rx="8" fill="#C98A00" transform="rotate(-22 38 65)"/>
<!-- Outer bezel -->
<circle r="74" fill="#F29B2E" stroke="#B86214" stroke-width="5"/>
<circle r="60" fill="#FFFDF5" stroke="#FFE3A8" stroke-width="3"/>
<!-- 12, 3, 6, 9 markers -->
<text x="0" y="-39" text-anchor="middle" font-size="18" font-weight="900" fill="#D93829" style="font-family:inherit">12</text>
<text x="44" y="6" text-anchor="middle" font-size="18" font-weight="900" fill="#D93829" style="font-family:inherit">3</text>
<text x="0" y="51" text-anchor="middle" font-size="18" font-weight="900" fill="#D93829" style="font-family:inherit">6</text>
<text x="-44" y="6" text-anchor="middle" font-size="18" font-weight="900" fill="#D93829" style="font-family:inherit">9</text>
<!-- Hands showing 3:00 -->
<line x1="0" y1="4" x2="0" y2="-36" stroke="#2D7DD2" stroke-width="7" stroke-linecap="round"/>
<line x1="-4" y1="0" x2="28" y2="0" stroke="#E5432D" stroke-width="9" stroke-linecap="round"/>
<circle r="8" fill="#FFCF33" stroke="#34508F" stroke-width="3"/>`;

/* Living sky window showing time-of-day atmosphere + Playroom friend */
function windowSceneSvg(routine, w, h){
 const ch = Playroom.characters && Playroom.characters[routine.charId];
 const isNight = routine.period === 'night' || routine.period === 'evening';
 const celestial = isNight
  ? `<g transform="translate(${(w * 0.27).toFixed(1)} ${(-h * 0.24).toFixed(1)})">
      <circle r="18" fill="#FFF2A6"/>
      <circle cx="8" cy="-4" r="15" fill="${routine.skyTop}"/>
     </g>
     <g transform="translate(${(-w * 0.28).toFixed(1)} ${(-h * 0.26).toFixed(1)})">${starPath(7, '#FFF6B8')}</g>
     <g transform="translate(${(-w * 0.08).toFixed(1)} ${(-h * 0.31).toFixed(1)})">${starPath(5, '#FFF6B8')}</g>
     <g transform="translate(${(w * 0.06).toFixed(1)} ${(-h * 0.16).toFixed(1)})">${starPath(5, '#FFF6B8')}</g>`
  : `<g transform="translate(${(w * 0.26).toFixed(1)} ${(-h * 0.23).toFixed(1)})">
      <circle r="24" fill="#FFE875" opacity=".35"/>
      <circle r="16" fill="#FFCF33"/>
     </g>
     <g transform="translate(${(-w * 0.22).toFixed(1)} ${(-h * 0.24).toFixed(1)})" opacity=".88">
      <circle cx="-12" cy="4" r="10" fill="#fff"/><circle cx="0" cy="0" r="13" fill="#fff"/><circle cx="13" cy="4" r="9" fill="#fff"/>
     </g>`;

 const charScale = Math.min(w, h) / 290;
 const clipId = 'pcWin_' + Math.round(w) + '_' + Math.round(h) + '_' + routine.period;
 return `
  <defs>
   <clipPath id="${clipId}">
    <rect x="${(-w / 2).toFixed(1)}" y="${(-h / 2).toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" rx="18"/>
   </clipPath>
  </defs>
  <g clip-path="url(#${clipId})">
   <rect x="${(-w / 2).toFixed(1)}" y="${(-h / 2).toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" fill="${routine.skyTop}"/>
   <rect x="${(-w / 2).toFixed(1)}" y="0" width="${w.toFixed(1)}" height="${(h / 2).toFixed(1)}" fill="${routine.skyBot}" opacity=".68"/>
   ${celestial}
   <!-- Rolling window sill meadow -->
   <path d="M${(-w / 2).toFixed(1)} ${(h * 0.26).toFixed(1)}Q0 ${(h * 0.12).toFixed(1)} ${(w / 2).toFixed(1)} ${(h * 0.26).toFixed(1)}V${(h / 2).toFixed(1)}H${(-w / 2).toFixed(1)}Z" fill="${isNight ? '#2F5C52' : '#7BCC6E'}"/>
   <!-- Friend peeking happily in the window -->
   <g transform="translate(0 ${(h * 0.44).toFixed(1)}) scale(${charScale.toFixed(2)})">
    ${ch ? ch.render(false) : ''}
   </g>
  </g>
  <!-- Window frame border -->
  <rect x="${(-w / 2).toFixed(1)}" y="${(-h / 2).toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" rx="18" fill="none" stroke="#8C5830" stroke-width="5"/>`;
}

/* Full Interactive Analog Clock Face centered at (0, 0) with radius R */
function clockFaceSvg(R, hour, minute, opts){
 opts = opts || {};
 const interactive = !!opts.interactive;
 const showMinHints = opts.showMinHints !== false;
 const showMinuteHand = true;
 const markMinute = opts.markMinute !== false;

 let ticks = '';
 for(let i = 0; i < 60; i++){
  const ang = (i * 6 - 90) * Math.PI / 180;
  const isHour = i % 5 === 0;
  const r1 = R * (isHour ? 0.86 : 0.91);
  const r2 = R * 0.95;
  ticks += `<line x1="${(Math.cos(ang) * r1).toFixed(1)}" y1="${(Math.sin(ang) * r1).toFixed(1)}" x2="${(Math.cos(ang) * r2).toFixed(1)}" y2="${(Math.sin(ang) * r2).toFixed(1)}" stroke="${isHour ? '#34508F' : '#B8C7DC'}" stroke-width="${isHour ? 3.5 : 1.8}" stroke-linecap="round"/>`;
 }

 let nums = '';
 for(let h = 1; h <= 12; h++){
  const ang = (h * 30 - 90) * Math.PI / 180;
  const nr = R * 0.72;
  const nx = Math.cos(ang) * nr;
  const ny = Math.sin(ang) * nr;
  const fs = R * 0.165;
  const tapAttr = interactive ? ` data-hour="${h}" style="cursor:pointer"` : '';
  nums += `<g${tapAttr}>
   ${interactive ? `<circle cx="${nx.toFixed(1)}" cy="${ny.toFixed(1)}" r="${(R * 0.135).toFixed(1)}" fill="transparent"/>` : ''}
   <text x="${nx.toFixed(1)}" y="${(ny + fs * 0.35).toFixed(1)}" text-anchor="middle" font-size="${fs.toFixed(1)}" font-weight="900" fill="#C93326" style="font-family:inherit">${h}</text>
  </g>`;

  if(showMinHints){
   const mr = R * 1.11;
   const mx = Math.cos(ang) * mr;
   const my = Math.sin(ang) * mr;
   const mVal = (h % 12) * 5;
   const mStr = ':' + String(mVal).padStart(2, '0');
   const mFs = R * 0.088;
   const isHighlighted = markMinute && minute === mVal;
   nums += `<g${interactive ? ` data-min="${mVal}" style="cursor:pointer"` : ''}>
    <circle cx="${mx.toFixed(1)}" cy="${my.toFixed(1)}" r="${(R * 0.095).toFixed(1)}" fill="${isHighlighted ? '#2D7DD2' : '#EBF4FF'}" stroke="${isHighlighted ? '#FFCF33' : '#9EC6F2'}" stroke-width="2"/>
    <text x="${mx.toFixed(1)}" y="${(my + mFs * 0.35).toFixed(1)}" text-anchor="middle" font-size="${mFs.toFixed(1)}" font-weight="900" fill="${isHighlighted ? '#fff' : '#2D7DD2'}" style="font-family:inherit">${mStr}</text>
   </g>`;
  }
 }

 // Real analog clock angles: hour hand smoothly advances with minutes!
 const hDeg = ((hour % 12) + minute / 60) * 30;
 const mDeg = minute * 6;
 const hLen = R * 0.48;
 const mLen = R * 0.74;

 const minuteHandHtml = showMinuteHand
  ? `<g transform="rotate(${mDeg.toFixed(1)})" data-hand="minute" style="cursor:${interactive ? 'grab' : 'default'}">
      <line x1="0" y1="${(R * 0.12).toFixed(1)}" x2="0" y2="${(-mLen).toFixed(1)}" stroke="#2D7DD2" stroke-width="${(R * 0.056).toFixed(1)}" stroke-linecap="round"/>
      <polygon points="0,${(-mLen - R * 0.07).toFixed(1)} ${(-R * 0.055).toFixed(1)},${(-mLen + R * 0.04).toFixed(1)} ${(R * 0.055).toFixed(1)},${(-mLen + R * 0.04).toFixed(1)}" fill="#2D7DD2"/>
      ${interactive ? `<circle cx="0" cy="${(-mLen * 0.92).toFixed(1)}" r="${(R * 0.14).toFixed(1)}" fill="transparent"/>` : ''}
     </g>`
  : '';

 const hourHandHtml =
  `<g transform="rotate(${hDeg.toFixed(1)})" data-hand="hour" style="cursor:${interactive ? 'grab' : 'default'}">
    <line x1="0" y1="${(R * 0.1).toFixed(1)}" x2="0" y2="${(-hLen).toFixed(1)}" stroke="#E5432D" stroke-width="${(R * 0.074).toFixed(1)}" stroke-linecap="round"/>
    <polygon points="0,${(-hLen - R * 0.06).toFixed(1)} ${(-R * 0.065).toFixed(1)},${(-hLen + R * 0.04).toFixed(1)} ${(R * 0.065).toFixed(1)},${(-hLen + R * 0.04).toFixed(1)}" fill="#E5432D"/>
    ${interactive ? `<circle cx="0" cy="${(-hLen * 0.85).toFixed(1)}" r="${(R * 0.15).toFixed(1)}" fill="transparent"/>` : ''}
   </g>`;

 return `
  <!-- Clock shadow & warm wooden bezel -->
  <circle cy="8" r="${(R * 1.03).toFixed(1)}" fill="#1E3266" opacity=".2"/>
  <circle r="${(R * 1.02).toFixed(1)}" fill="#F29B2E" stroke="#B86214" stroke-width="5"/>
  <circle r="${(R * 0.96).toFixed(1)}" fill="#FFFDF5" stroke="#FFE3A8" stroke-width="3"/>
  ${ticks}
  ${nums}
  ${minuteHandHtml}
  ${hourHandHtml}
  <circle r="${(R * 0.085).toFixed(1)}" fill="#FFCF33" stroke="#34508F" stroke-width="3.5"/>`;
}

/* Color-coded digital time SVG (red hours : blue minutes) */
function digitalTimeTextSvg(h, m, fs, y){
 const hh = ((h - 1 + 12) % 12) + 1;
 const mm = String(m).padStart(2, '0');
 return `<text y="${y}" text-anchor="middle" font-size="${fs}" font-weight="900" style="font-family:inherit">
  <tspan fill="#D93829">${hh}</tspan><tspan fill="#34508F">:</tspan><tspan fill="#2D7DD2">${mm}</tspan>
 </text>`;
}

/* Tray tile art for Read-the-Clock digital choice cards */
function digitalChoiceArt(timeObj){
 return `
  <rect x="-46" y="-30" width="92" height="60" rx="16" fill="#FFFDF5" stroke="#34508F" stroke-width="3.5"/>
  ${digitalTimeTextSvg(timeObj.h, timeObj.m, 27, 10)}`;
}

/* Tray tile art for Set-the-Clock step buttons (-1h, +1h, -min, +min) */
function stepButtonArt(spec){
 const isHr = spec.unit === 'h';
 const fill = isHr ? '#FFE4E0' : '#DEF0FF';
 const border = isHr ? '#E5432D' : '#2D7DD2';
 const fg = isHr ? '#B8291A' : '#1B5EA6';
 return `
  <rect x="-44" y="-40" width="88" height="80" rx="20" fill="${fill}" stroke="${border}" stroke-width="3.5"/>
  <text y="-2" text-anchor="middle" font-size="24" font-weight="900" fill="${fg}" style="font-family:inherit">${spec.top}</text>
  <text y="24" text-anchor="middle" font-size="16" font-weight="900" fill="${fg}" style="font-family:inherit">${spec.bot}</text>`;
}

/* ===== Level & Puzzle Generator ===== */
function getMathLevel(){
 return (Playroom.progress && Playroom.progress.getMathLevel) ? Playroom.progress.getMathLevel() : 'explorer';
}

function nextMathLevel(cur){
 return cur === 'starter' ? 'explorer' : cur === 'explorer' ? 'challenge' : 'starter';
}

function levelLabel(lvl){
 return lvl === 'starter' ? 'LEVEL: O\'CLOCK & :30' : lvl === 'challenge' ? 'LEVEL: 5-MINUTE' : 'LEVEL: QUARTERS';
}

function allowedMinutes(mode, level){
 if(mode === 'oclock') return [0];
 if(mode === 'half'){
  if(level === 'starter') return [0, 30];
  if(level === 'explorer') return [0, 15, 30, 45];
  return [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55];
 }
 // read mode
 if(level === 'starter') return [0, 30];
 if(level === 'explorer') return [0, 15, 30, 45];
 return [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55];
}

function stepSizeFor(mode, level){
 if(mode === 'oclock') return 60;
 if(level === 'starter') return 30;
 if(level === 'explorer') return 15;
 return 5;
}

function makeRound(mode, level, prevKey){
 const mins = allowedMinutes(mode, level);
 const pick = arr => arr[Math.floor(Math.random() * arr.length)];
 let th = 1 + Math.floor(Math.random() * 12);
 let tm = pick(mins);
 // Ensure variety and never repeat the exact previous time
 if(mode === 'half' && mins.length > 1 && tm === 0 && Math.random() < 0.72){
  tm = pick(mins.filter(x => x !== 0));
 }
 if(`${th}:${tm}` === prevKey){
  th = (th % 12) + 1;
 }
 const preferNight = (th === 7 || th === 8 || th === 9) && Math.random() < 0.45;
 const routine = routineForTime(th, tm, preferNight);

 // Starting hand position (distinct from target so kids actively move hands!)
 let sh = ((th + 2 + Math.floor(Math.random() * 7)) % 12) + 1;
 let sm = mode === 'oclock' ? 0 : pick(mins);
 if(sh === th && sm === tm) sh = (th % 12) + 1;

 if(mode === 'read'){
  const keyOf = o => `${o.h}:${o.m}`;
  const seen = new Set([keyOf({ h: th, m: tm })]);
  const choices = [{ h: th, m: tm }];
  const altMins = mins.length > 1 ? mins : [0, 30];
  let tries = 0;
  while(choices.length < 4 && tries < 40){
   tries++;
   const modePick = tries % 3;
   let ch, cm;
   if(modePick === 0){
    // Same minute, nearby hour
    ch = ((th - 1 + pick([-2, -1, 1, 2, 3]) + 12) % 12) + 1;
    cm = tm;
   }else if(modePick === 1){
    // Same hour, different minute
    ch = th;
    cm = pick(altMins);
   }else{
    // Nearby hour + different minute
    ch = ((th - 1 + pick([-1, 1, 2]) + 12) % 12) + 1;
    cm = pick(altMins);
   }
   const k = `${ch}:${cm}`;
   if(!seen.has(k)){
    seen.add(k);
    choices.push({ h: ch, m: cm });
   }
  }
  choices.sort((a, b) => (a.h * 60 + a.m) - (b.h * 60 + b.m));
  return { mode, targetH: th, targetM: tm, curH: th, curM: tm, routine, choices, answered: false };
 }

 const minStep = stepSizeFor(mode, level);
 return { mode, targetH: th, targetM: tm, curH: sh, curM: sm, minStep, routine, solved: false };
}

/* ===== Spoken Time Sequences (Kokoro-82M af_heart clips) ===== */
function timeVoiceKeys(h, m){
 const hh = ((h - 1 + 12) % 12) + 1;
 const hk = 'num:' + hh;
 if(m === 0) return [hk, 'op:oclock'];
 if(m === 5) return [hk, 'op:oh_five'];
 const mk = 'num:' + m;
 if(Playroom.voicePack && Playroom.voicePack[mk]) return [hk, mk];
 return [hk];
}

function timeSpokenText(h, m){
 const hh = ((h - 1 + 12) % 12) + 1;
 if(m === 0) return `${hh} o'clock`;
 if(m === 5) return `${hh} oh five`;
 return `${hh} ${m}`;
}

/* ===== Main Mount ===== */
function mount(ctx){
 const { layers, setBackdrop, setNav, setScreen, say, goDashboard, drawPips, setTray, dragger, burst, idle, later, G } = ctx;
 const st = loadState();
 const ROUND_GOAL = 5;

 let screenMode = 'menu'; // 'menu' | 'play' | 'star'
 let playMode = 'oclock'; // 'oclock' | 'half' | 'read'
 let round = null;
 let roundIndex = 0;
 let busy = false;
 let lastKey = '';
 let dragHandler = null;
 let activeHandDrag = null; // { pointerId, hand: 'hour' | 'minute' }
 let checkTimer = null;

 let clockCenter = { x: 0, y: 0, R: 180 };
 let clockGroup = null;
 let liveReadoutGroup = null;
 let statusGroup = null;

 const showWords = () => Playroom.progress ? Playroom.progress.getWordLabels() : true;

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

 function drawBackdrop(v, l){
  const top = -v.cy;
  const bottom = v.H - v.cy;
  l.wall.innerHTML =
   `<rect x="${-v.W / 2}" y="${top}" width="${v.W}" height="${v.H}" fill="#FFF1D6"/>` +
   // Warm wallpaper subtle stripes
   `<rect x="${-v.W / 2}" y="${bottom - 180}" width="${v.W}" height="180" fill="#F2DFC2"/>` +
   `<rect x="${-v.W / 2}" y="${bottom - 184}" width="${v.W}" height="10" fill="#D9BA8C"/>`;
  l.counter.innerHTML = '';
 }

 setBackdrop(drawBackdrop);

 /* ===== SCREEN 1: Clock Room Menu ===== */
 function renderMenu(){
  screenMode = 'menu';
  busy = false;
  activeHandDrag = null;
  clearTimeout(checkTimer);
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
  const safeTop = wide ? 86 : (v.k < 0.7 ? 236 : 118);

  const titleY = top + safeTop;
  G(
   layers.stage,
   `<text text-anchor="middle" font-size="${wide ? 62 : 54}" font-weight="900" fill="#34508F" style="font-family:inherit">Playroom Clock</text>`,
   0,
   titleY
  );

  // Level selector pill + Clock Stars pill
  const pillY = titleY + (wide ? 54 : 62);
  const lvl = getMathLevel();
  const lvlBtn = G(
   layers.stage,
   `<rect x="-132" y="-24" width="264" height="48" rx="24" fill="#fff" stroke="#34508F" stroke-width="4"/>
    <text y="7" text-anchor="middle" font-size="17" font-weight="900" fill="#34508F" style="font-family:inherit">${levelLabel(lvl)}</text>`,
   wide ? -144 : -118,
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
   `<rect x="-106" y="-24" width="212" height="48" rx="24" fill="#FFF2B8" stroke="#D99B16" stroke-width="4"/>
    <g transform="translate(-72 0)">${starPath(14, '#FFCF33', '#C98A00')}</g>
    <text x="14" y="7" text-anchor="middle" font-size="19" font-weight="900" fill="#7A4C00" style="font-family:inherit">STARS: ${st.stars}</text>`,
   wide ? 144 : 124,
   pillY
  );

  // 3 Mode Cards
  const modes = [
   { id: 'oclock', title: 'O\'CLOCK', sub: '3:00 • 7:00', bg: '#FFE8D6', accent: '#E5432D', h: 3, m: 0 },
   { id: 'half', title: 'HALF & QUARTER', sub: '7:30 • 3:15', bg: '#DEF0FF', accent: '#2D7DD2', h: 7, m: 30 },
   { id: 'read', title: 'READ THE CLOCK', sub: 'WHAT TIME?', bg: '#DCF7D9', accent: '#3FA34D', h: 10, m: 15 }
  ];

  const cardsTop = pillY + 52;
  const footerY = bottom - (wide ? 96 : 124);
  const cardsBot = footerY - (wide ? 72 : 84);
  const availH = Math.max(200, cardsBot - cardsTop);
  const cardGap = wide ? 26 : 18;
  const cardW = wide ? Math.min(286, (v.W - 96 - cardGap * 2) / 3) : Math.min(580, v.W - 64);
  const cardH = wide ? Math.min(295, availH) : Math.min(168, (availH - cardGap * 2) / 3);
  const centerY = (cardsTop + cardsBot) / 2;

  modes.forEach((m, i) => {
   const cx = wide ? (i - 1) * (cardW + cardGap) : 0;
   const cy = wide ? centerY : (cardsTop + cardH / 2 + i * (cardH + cardGap));
   const d = roundedRect(cardW, cardH, 26);
   const miniClock = clockFaceSvg(48, m.h, m.m, { interactive: false, showMinHints: false });
   const inner = wide
    ? `<g transform="translate(0 10)"><path d="${d}" fill="#1E3266" opacity=".22"/></g>
       <path d="${d}" fill="#fff" stroke="${m.accent}" stroke-width="5"/>
       <rect x="${(-cardW / 2 + 16).toFixed(1)}" y="${(-cardH / 2 + 16).toFixed(1)}" width="${(cardW - 32).toFixed(1)}" height="${(cardH * 0.56).toFixed(1)}" rx="18" fill="${m.bg}"/>
       <g transform="translate(0 ${(-cardH * 0.14).toFixed(1)})">${miniClock}</g>
       <text y="${(cardH * 0.25).toFixed(1)}" text-anchor="middle" font-size="22" font-weight="900" fill="#2B3D6B" style="font-family:inherit">${showWords() ? m.title : m.sub}</text>
       <text y="${(cardH * 0.40).toFixed(1)}" text-anchor="middle" font-size="20" font-weight="800" fill="${m.accent}" style="font-family:inherit">${m.sub}</text>`
    : `<g transform="translate(0 8)"><path d="${d}" fill="#1E3266" opacity=".22"/></g>
       <path d="${d}" fill="#fff" stroke="${m.accent}" stroke-width="5"/>
       <rect x="${(-cardW / 2 + 16).toFixed(1)}" y="${(-cardH / 2 + 16).toFixed(1)}" width="${(cardH - 12).toFixed(1)}" height="${(cardH - 32).toFixed(1)}" rx="18" fill="${m.bg}"/>
       <g transform="translate(${(-cardW / 2 + 16 + (cardH - 12) / 2).toFixed(1)} 0) scale(.96)">${miniClock}</g>
       <text x="${(cardH * 0.46).toFixed(1)}" y="-10" text-anchor="middle" font-size="26" font-weight="900" fill="#2B3D6B" style="font-family:inherit">${showWords() ? m.title : m.sub}</text>
       <text x="${(cardH * 0.46).toFixed(1)}" y="28" text-anchor="middle" font-size="23" font-weight="800" fill="${m.accent}" style="font-family:inherit">${m.sub}</text>`;

   const card = G(layers.stage, inner, cx, cy);
   card.style.cursor = 'pointer';
   card.btn = () => {
    playMode = m.id;
    roundIndex = 0;
    playChime();
    startRound(true);
   };
  });

  // Cozy living window preview at bottom
  const winW = wide ? 260 : 280;
  const winH = wide ? 116 : 124;
  G(layers.stage, windowSceneSvg(ROUTINES[0], winW, winH), 0, footerY);
 }

 /* ===== SCREEN 2: Active Clock Round ===== */
 function renderClockScene(){
  const v = Playroom.view;
  const top = -v.cy;
  const wide = v.W >= 860;
  const trayTop = v.ty - 76;

  layers.stage.innerHTML = '';
  layers.cust.innerHTML = '';
  layers.fx.innerHTML = '';

  if(wide){
   // Landscape: Left story card, Right big analog clock
   const areaTop = top + 102;
   const areaBot = trayTop - 16;
   const cy = (areaTop + areaBot) / 2;

   // Story & Target Card on left
   const cardW = Math.min(350, v.W * 0.34);
   const cardH = Math.min(340, areaBot - areaTop - 78);
   const cardX = -v.W * 0.24;
   const cardY = cy - 22;
   const winW = cardW - 40;
   const winH = cardH * 0.46;
   const targetHtml = round.mode === 'read'
    ? `<text y="${(cardH * 0.32).toFixed(1)}" text-anchor="middle" font-size="26" font-weight="900" fill="#34508F" style="font-family:inherit">WHAT TIME?</text>`
    : `<rect x="${(-cardW * 0.38).toFixed(1)}" y="${(cardH * 0.14).toFixed(1)}" width="${(cardW * 0.76).toFixed(1)}" height="74" rx="18" fill="#FFFDF5" stroke="#FFCF33" stroke-width="4.5"/>
       ${digitalTimeTextSvg(round.targetH, round.targetM, 48, (cardH * 0.14 + 54).toFixed(1))}`;

   G(
    layers.stage,
    `<g transform="translate(0 8)"><path d="${roundedRect(cardW, cardH, 28)}" fill="#1E3266" opacity=".2"/></g>
     <path d="${roundedRect(cardW, cardH, 28)}" fill="#FFF8E7" stroke="#F29B2E" stroke-width="5"/>
     <g transform="translate(0 ${(-cardH * 0.22).toFixed(1)})">${windowSceneSvg(round.routine, winW, winH)}</g>
     <text y="${(cardH * 0.08).toFixed(1)}" text-anchor="middle" font-size="24" font-weight="900" fill="#34508F" style="font-family:inherit">${showWords() ? round.routine.label : ''}</text>
     ${targetHtml}`,
    cardX,
    cardY
   );

   // Big Analog Clock on right (leave clear gap below live readout for status toast)
   const R = Math.min(156, (areaBot - areaTop - 130) * 0.41, v.W * 0.175);
   clockCenter = { x: v.W * 0.19, y: cy - 42, R };
   clockGroup = G(layers.stage, '', clockCenter.x, clockCenter.y);
   liveReadoutGroup = G(layers.stage, '', clockCenter.x, clockCenter.y + R * 1.24 + 24);
   statusGroup = G(layers.stage, '', 0, areaBot - 10);
  }else{
   // Portrait: Compact story banner on top (well below #nav/#mute/#say), big clock in middle
   const bannerTop = top + (v.k < 0.7 ? 196 : 118);
   const bannerW = Math.min(v.W - 44, 620);
   const bannerH = 128;
   const bannerCY = bannerTop + bannerH / 2;
   const winW = 148;
   const winH = 98;
   const rightTextX = 68;
   const targetHtml = round.mode === 'read'
    ? `<text x="${rightTextX}" y="30" text-anchor="middle" font-size="30" font-weight="900" fill="#3FA34D" style="font-family:inherit">WHAT TIME?</text>`
    : `<rect x="${(rightTextX - 96).toFixed(1)}" y="0" width="192" height="54" rx="16" fill="#FFFDF5" stroke="#FFCF33" stroke-width="4"/>
       <g transform="translate(${rightTextX} 0)">${digitalTimeTextSvg(round.targetH, round.targetM, 40, 41)}</g>`;

   G(
    layers.stage,
    `<g transform="translate(0 7)"><path d="${roundedRect(bannerW, bannerH, 24)}" fill="#1E3266" opacity=".2"/></g>
     <path d="${roundedRect(bannerW, bannerH, 24)}" fill="#FFF8E7" stroke="#F29B2E" stroke-width="5"/>
     <g transform="translate(${(-bannerW / 2 + 16 + winW / 2).toFixed(1)} 0)">${windowSceneSvg(round.routine, winW, winH)}</g>
     <text x="${rightTextX}" y="-18" text-anchor="middle" font-size="24" font-weight="900" fill="#34508F" style="font-family:inherit">${showWords() ? round.routine.label : ''}</text>
     ${targetHtml}`,
    0,
    bannerCY
   );

   const clockAreaTop = bannerTop + bannerH + 26;
   const clockAreaBot = trayTop - 88;
   const availH = Math.max(240, clockAreaBot - clockAreaTop);
   const R = Math.min(210, availH * 0.42, (v.W - 96) * 0.42);
   clockCenter = { x: 0, y: (clockAreaTop + clockAreaBot) / 2 - 6, R };
   clockGroup = G(layers.stage, '', clockCenter.x, clockCenter.y);
   liveReadoutGroup = G(layers.stage, '', 0, clockCenter.y + R * 1.22 + 22);
   statusGroup = G(layers.stage, '', 0, trayTop - 16);
  }

  renderClockHands();
 }

 function renderClockHands(){
  if(!clockGroup || !round) return;
  const interactive = round.mode !== 'read' && !busy;
  const showMinHints = round.mode !== 'oclock';
  clockGroup.innerHTML = clockFaceSvg(clockCenter.R, round.curH, round.curM, {
   interactive,
   showMinHints,
   // On the hardest level, lighting up the minute badge would give the answer away
   markMinute: !(round.mode === 'read' && getMathLevel() === 'challenge')
  });
  if(liveReadoutGroup){
   if(round.mode === 'read'){
    liveReadoutGroup.innerHTML = '';
   }else{
    const match = round.curH === round.targetH && round.curM === round.targetM;
    liveReadoutGroup.innerHTML =
     `<rect x="-86" y="-22" width="172" height="44" rx="22" fill="${match ? '#DFF2E3' : '#fff'}" stroke="${match ? '#3FA34D' : '#34508F'}" stroke-width="3.5"/>
      ${digitalTimeTextSvg(round.curH, round.curM, 28, 10)}`;
   }
  }
 }

 function showStatusPill(text, bg, stroke, fg){
  if(!statusGroup) return;
  const w = Math.min(Playroom.view.W - 44, Math.max(250, text.length * 12.5 + 48));
  statusGroup.innerHTML =
   `<g class="pop">
     <rect x="${(-w / 2).toFixed(1)}" y="-21" width="${w.toFixed(1)}" height="42" rx="21" fill="${bg}" stroke="${stroke}" stroke-width="3.5"/>
     <text y="7" text-anchor="middle" font-size="19" font-weight="900" fill="${fg}" style="font-family:inherit">${text}</text>
    </g>`;
 }

 function checkSetSolved(delayMs){
  clearTimeout(checkTimer);
  if(busy || !round || round.mode === 'read') return;
  if(round.curH === round.targetH && round.curM === round.targetM){
   checkTimer = later(() => {
    if(busy || !round) return;
    if(round.curH === round.targetH && round.curM === round.targetM){
     completeClockRound();
    }
   }, delayMs || 380);
  }else if(round.curH === round.targetH && round.mode !== 'oclock'){
   showStatusPill('Red hour matches! Now move the blue minute hand', '#FFF4CC', '#D99B16', '#7A4C00');
  }else if(statusGroup){
   statusGroup.innerHTML = '';
  }
 }

 function adjustTime(unit, delta){
  if(busy || !round || round.mode === 'read') return;
  if(unit === 'h'){
   round.curH = ((round.curH - 1 + delta + 12) % 12) + 1;
   playTick(true);
  }else{
   let nextM = round.curM + delta;
   let nextH = round.curH;
   if(nextM >= 60){
    nextM -= 60;
    nextH = (nextH % 12) + 1;
   }else if(nextM < 0){
    nextM += 60;
    nextH = ((nextH - 2 + 12) % 12) + 1;
   }
   round.curH = nextH;
   round.curM = nextM;
   playTick(false);
  }
  renderClockHands();
  checkSetSolved(350);
  idle();
 }

 function handleReadChoice(choice, fxNode){
  if(fxNode) fxNode.remove();
  if(busy || !round || round.mode !== 'read') return;
  if(choice.h === round.targetH && choice.m === round.targetM){
   round.answered = true;
   completeClockRound();
  }else{
   Playroom.audio.snd.plop();
   showStatusPill('Look at the red hour & blue minute hand!', '#FFF4CC', '#D99B16', '#7A4C00');
   say('tryagain');
   idle();
  }
 }

 function completeClockRound(){
  busy = true;
  clearTimeout(checkTimer);
  const curRound = round;
  playChime();
  if(Playroom.audio && Playroom.audio.snd) Playroom.audio.snd.yay();
  burst(clockCenter.x, clockCenter.y, ['#FFCF33', '#E5432D', '#2D7DD2', '#6CBF5B', '#fff'], 20);
  const tStr = formatTime(round.targetH, round.targetM);
  showStatusPill(`Ding dong! It's ${tStr} — ${round.routine.label}`, '#DFF2E3', '#3FA34D', '#2B7A38');

  const keys = ['playroom-clock:ding'].concat(timeVoiceKeys(round.targetH, round.targetM));
  const fallback = `Ding dong! Great job! ${timeSpokenText(round.targetH, round.targetM)}!`;
  const speechDone = Promise.race([
   speakSeq(keys, fallback).catch(() => {}),
   new Promise(resolve => later(resolve, 8000))
  ]);

  st.clocks = (st.clocks | 0) + 1;
  roundIndex++;
  const wonStar = roundIndex >= ROUND_GOAL;
  if(wonStar){
   st.stars = (st.stars | 0) + 1;
   if(Playroom.progress){
    Playroom.progress.unlock('clock:star', { count: st.stars });
   }
  }
  saveState(st);
  drawPips(Array(ROUND_GOAL).fill('clock'), Math.min(roundIndex, ROUND_GOAL));

  const minWait = new Promise(resolve => later(resolve, 1300));
  Promise.all([minWait, speechDone]).then(() => {
   later(() => {
    if(screenMode !== 'play' || round !== curRound) return;
    if(wonStar){
     showStarCelebration();
    }else{
     startRound(false);
    }
   }, 260);
  });
 }

 function showStarCelebration(){
  screenMode = 'star';
  busy = false;
  if(Playroom.rewards && Playroom.rewards.renderStarCard){
   Playroom.rewards.renderStarCard(ctx, {
    theme: 'clock',
    title: 'CLOCK STAR!',
    countText: `Total Stars: ${st.stars}`,
    primaryLabel: 'PLAY AGAIN!',
    accent: '#F29B2E',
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
  burst(0, -40, ['#FFCF33', '#E5432D', '#2D7DD2', '#6CBF5B', '#fff'], 24);

  const card = G(
   layers.stage,
   `<g class="pop">
     <path d="${roundedRect(460, 320, 32)}" fill="#FFFDF5" stroke="#FFCF33" stroke-width="7"/>
     <g transform="translate(0 -72)">${starPath(48, '#FFCF33', '#C98A00')}</g>
     <text y="12" text-anchor="middle" font-size="34" font-weight="900" fill="#34508F" style="font-family:inherit">CLOCK STAR!</text>
     <text y="52" text-anchor="middle" font-size="22" font-weight="800" fill="#3FA34D" style="font-family:inherit">Total Stars: ${st.stars}</text>
     <g transform="translate(0 112)">
      <rect x="-122" y="-28" width="244" height="56" rx="28" fill="#3FA34D" stroke="#fff" stroke-width="4"/>
      <text y="9" text-anchor="middle" font-size="24" font-weight="900" fill="#fff" style="font-family:inherit">PLAY AGAIN!</text>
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

 function setupTray(){
  if(!round) return;
  if(round.mode === 'read'){
   setTray(round.choices, { art: ch => digitalChoiceArt(ch) });
   dragHandler = dragger({
    can: () => !busy,
    art: ch => digitalChoiceArt(ch),
    hit: q => q.y < Playroom.view.ty - 45,
    drop: (g, _q, fx) => handleReadChoice(g.key, fx)
   });
   return;
  }

  dragHandler = null;
  const step = round.minStep || 15;
  const btns = round.mode === 'oclock'
   ? [
      { unit: 'h', delta: -1, top: '−1', bot: 'HOUR' },
      { unit: 'h', delta: 1, top: '+1', bot: 'HOUR' }
     ]
   : [
      { unit: 'h', delta: -1, top: '−1', bot: 'HOUR' },
      { unit: 'h', delta: 1, top: '+1', bot: 'HOUR' },
      { unit: 'm', delta: -step, top: `−${step}`, bot: 'MIN' },
      { unit: 'm', delta: step, top: `+${step}`, bot: 'MIN' }
     ];

  const nodes = setTray(btns, { art: spec => stepButtonArt(spec) });
  nodes.forEach((node, i) => {
   const spec = btns[i];
   node.btnRepeat = true;
   node.btnDebounce = 120;
   node.btn = () => adjustTime(spec.unit, spec.delta);
  });
 }

 function angleToClock(p, hand){
  const dx = p.x - clockCenter.x;
  const dy = p.y - clockCenter.y;
  let deg = Math.atan2(dy, dx) * 180 / Math.PI + 90;
  if(deg < 0) deg += 360;
  if(hand === 'hour'){
   // The hour hand also creeps forward with the minutes, so take that off before rounding
   const h = ((Math.round((deg - round.curM * .5) / 30) % 12) + 12) % 12;
   return h === 0 ? 12 : h;
  }
  const step = round.minStep || 15;
  const rawMin = Math.round((deg / 6) / step) * step;
  return ((rawMin % 60) + 60) % 60;
 }

 function startRound(announce){
  screenMode = 'play';
  busy = false;
  activeHandDrag = null;
  clearTimeout(checkTimer);
  ctx.clearAll();
  setNav('home', showMenu);
  drawPips(Array(ROUND_GOAL).fill('clock'), roundIndex);

  const lvl = getMathLevel();
  round = makeRound(playMode, lvl, lastKey);
  lastKey = `${round.targetH}:${round.targetM}`;

  renderClockScene();
  setupTray();

  if(announce){
   say(playMode);
  }else if(round.mode === 'read'){
   say('read');
  }else{
   speakSeq(timeVoiceKeys(round.targetH, round.targetM), timeSpokenText(round.targetH, round.targetM));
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
   if(screenMode !== 'play' || busy || !round) return;
   if(round.mode === 'read'){
    if(dragHandler) dragHandler.down(p, id, target);
    return;
   }
   // Direct tap on an hour numeral or outer minute badge
   const minEl = target && target.closest ? target.closest('[data-min]') : null;
   if(minEl && round.mode !== 'oclock'){
    const mVal = parseInt(minEl.getAttribute('data-min'), 10);
    if(Number.isFinite(mVal)){
     const step = round.minStep || 15;
     const snapped = (Math.round(mVal / step) * step) % 60;
     round.curM = snapped;
     playTick(false);
     renderClockHands();
     checkSetSolved(350);
     return;
    }
   }
   const hrEl = target && target.closest ? target.closest('[data-hour]') : null;
   if(hrEl){
    const hVal = parseInt(hrEl.getAttribute('data-hour'), 10);
    if(Number.isFinite(hVal)){
     round.curH = hVal;
     playTick(true);
     renderClockHands();
     checkSetSolved(350);
     return;
    }
   }
   // Direct drag on either clock hand or anywhere inside the clock face
   const dist = Math.hypot(p.x - clockCenter.x, p.y - clockCenter.y);
   if(dist <= clockCenter.R * 1.24){
    const handEl = target && target.closest ? target.closest('[data-hand]') : null;
    let hand = handEl ? handEl.getAttribute('data-hand') : null;
    if(round.mode === 'oclock'){
     hand = 'hour';
    }else if(!hand){
     // Closer to center -> hour hand; closer to outer ring -> minute hand
     hand = dist < clockCenter.R * 0.56 ? 'hour' : 'minute';
    }
    activeHandDrag = { pointerId: id, hand };
    clearTimeout(checkTimer);
    const val = angleToClock(p, hand);
    if(hand === 'hour' && val !== round.curH){
     round.curH = val;
     playTick(true);
     renderClockHands();
    }else if(hand === 'minute' && val !== round.curM){
     round.curM = val;
     playTick(false);
     renderClockHands();
    }
   }
  },
  move(p, id){
   if(screenMode !== 'play' || busy || !round) return;
   if(round.mode === 'read'){
    if(dragHandler) dragHandler.move(p, id);
    return;
   }
   if(activeHandDrag && activeHandDrag.pointerId === id){
    const hand = activeHandDrag.hand;
    const val = angleToClock(p, hand);
    if(hand === 'hour' && val !== round.curH){
     round.curH = val;
     playTick(true);
     renderClockHands();
    }else if(hand === 'minute' && val !== round.curM){
     round.curM = val;
     playTick(false);
     renderClockHands();
    }
   }
  },
  up(p, id, cancel){
   if(screenMode !== 'play' || !round) return;
   if(round.mode === 'read'){
    if(dragHandler) dragHandler.up(p, id, cancel);
    return;
   }
   if(activeHandDrag && activeHandDrag.pointerId === id){
    activeHandDrag = null;
    if(!cancel) checkSetSolved(350);
   }
  },
  layout(){
   if(screenMode === 'menu'){
    renderMenu();
   }else if(screenMode === 'star'){
    showStarCelebration();
   }else if(round){
    renderClockScene();
    setupTray();
   }
  },
  hint(){
   if(screenMode !== 'play' || busy || !round) return null;
   if(round.mode === 'read'){
    const trayChildren = Array.from(layers.tray.children);
    const match = trayChildren.find(g => g.key && g.key.h === round.targetH && g.key.m === round.targetM);
    return match ? [[match.p.x, Playroom.view.ty]] : null;
   }
   if(round.curH !== round.targetH){
    const ang = (round.targetH * 30 - 90) * Math.PI / 180;
    return [[clockCenter.x + Math.cos(ang) * clockCenter.R * 0.72, clockCenter.y + Math.sin(ang) * clockCenter.R * 0.72]];
   }
   if(round.curM !== round.targetM){
    const ang = (round.targetM * 6 - 90) * Math.PI / 180;
    return [[clockCenter.x + Math.cos(ang) * clockCenter.R * 1.1, clockCenter.y + Math.sin(ang) * clockCenter.R * 1.1]];
   }
   return null;
  }
 });

 showMenu();
}

function unmount(){
 // core.resetStage clears all layers & epoch timers
}

function miniClockSvg(){
 return `<path d="M-22 -24A10 10 0 0 1 -6 -30Z" fill="#FFCF33" stroke="#C98A00" stroke-width="2" stroke-linejoin="round"/>` +
  `<path d="M22 -24A10 10 0 0 0 6 -30Z" fill="#FFCF33" stroke="#C98A00" stroke-width="2" stroke-linejoin="round"/>` +
  `<circle r="26" fill="#F29B2E" stroke="#B86214" stroke-width="2.5"/>` +
  `<circle r="20" fill="#FFFDF5" stroke="#FFE3A8" stroke-width="1.5"/>` +
  `<line x1="0" y1="2" x2="0" y2="-13" stroke="#2D7DD2" stroke-width="3.5" stroke-linecap="round"/>` +
  `<line x1="-2" y1="0" x2="11" y2="0" stroke="#E5432D" stroke-width="4.5" stroke-linecap="round"/>` +
  `<circle r="3.5" fill="#FFCF33" stroke="#34508F" stroke-width="1.5"/>`;
}

/* ===== Treasure Box keepsakes. icon() is drawn around 0,0 within about 38 units ===== */
const TREASURES = [
 { key: 'clock:star', label: 'CLOCK STAR', bg: '#FFE8C7', icon: miniClockSvg, showCount: true }
];
const HUB_LINES = {
 star_clock: 'Ding dong! You earned a golden clock star!'
};

/* ===== Jokes & cheers for this game (voice clips: rw:<id>_q, rw:<id>_a, rw:<id>) ===== */
const REWARDS = {
 theme: 'clock',
 jokes: [
  { id: 'j_clock_1', char: 'bear',
   setup: 'Why did the kid throw a clock out the window?',
   punchline: 'To see time fly!' },
  { id: 'j_clock_2', char: 'bunny',
   setup: 'Why is a clock never hungry at lunch?',
   punchline: 'Because it always goes back for seconds!' }
 ],
 cheers: [
  { id: 'c_clock_1', char: 'bear',
   text: 'You checked the red hour hand and blue minute hand like a real time detective!' }
 ]
};

Playroom.register({
 id: 'playroom-clock',
 title: 'Playroom Clock',
 bg: '#FFF1D6',
 themeColor: '#FFF1D6',
 cardBg: '#FFE8C7',
 cardAccent: '#F29B2E',
 ageGroup: '5-7',
 ageLabel: '5–7',
 ageMin: 5,
 iconSvg: ICON,
 lines: LINES,
 hubLines: HUB_LINES,
 save: {
  key: STORE_KEY,
  prefix: 'clock:',
  treasures: d => (d.stars | 0) > 0 ? { 'clock:star': { count: d.stars | 0 } } : {}
 },
 treasures: TREASURES,
 rewards: REWARDS,
 mount,
 unmount
});
})();
