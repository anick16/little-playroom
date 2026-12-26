(function(){
'use strict';

const Playroom = window.Playroom = window.Playroom || {};

/* ===== Spoken prompts (auto-prefixed with 'ocean-dive:') ===== */
const LINES = {
 dive: 'Hold on the water to steer the submarine!',
 aquarium: 'Welcome to your aquarium! Tap the fish to see tricks!',
 book: 'Your ocean picture book! Tap a friend to hear a fact!',
 bunny: 'Bunny is driving the submarine!',
 frog: 'Frog is driving the submarine!',
 food: 'Yum! Here comes some fish food!',
 photo: 'Snap! What a great whale photo!',
 hint_reef: 'Explore the sunny reef and peek inside coral and seaweed!',
 hint_blue: 'Swim in the blue water! Drop food or hold super still!',
 hint_twilight: 'Look inside the sunken ship and shells in the twilight sea!',
 hint_dark: 'Turn on your headlight in the deep dark sea!',

 /* 12 main creatures */
 clownfish: 'Clownfish! Clownfish live safely inside tickly sea anemones!',
 seahorse: 'Seahorse! Seahorse daddies carry their babies in a tummy pouch!',
 turtle: 'Sea turtle! Sea turtles can hold their breath for hours!',
 dolphin: 'Dolphin! Dolphins talk to each other with clicks and whistles!',
 jellyfish: 'Jellyfish! Jellyfish have no brain and no bones!',
 whale: 'Blue whale! The blue whale is the biggest animal ever on Earth!',
 octopus: 'Octopus! An octopus has three hearts and can change color!',
 squid: 'Squid! Squids shoot a cloud of ink and zoom away fast!',
 manta: 'Manta ray! Manta rays glide like giant kites underwater!',
 anglerfish: 'Anglerfish! Anglerfish have a glowing lantern right on their head!',
 glowfish: 'Lanternfish! Lanternfish sparkle with light in the dark sea!',
 dumbo: 'Dumbo octopus! Dumbo octopuses flap little ears to swim!',

 /* 2 rare surprises */
 golden_seahorse: 'A rare golden seahorse! What a shiny treasure!',
 bottle: 'A message in a bottle! A secret postcard from the sea!'
};

const STORAGE_KEY = 'od-state-v1';
const WORLD_H = 3200;

/* ===== Depth zones ===== */
const ZONES = [
 { id: 'reef', label: 'Sunny Reef', y0: 0, y1: 800, color: '#2BB5D4', top: '#43D2EA', bot: '#1E8EB8', hint: 'hint_reef', icon: 'sun' },
 { id: 'blue', label: 'Blue Water', y0: 800, y1: 1600, color: '#1E73B8', top: '#1E8EB8', bot: '#164E94', hint: 'hint_blue', icon: 'waves' },
 { id: 'twilight', label: 'Twilight', y0: 1600, y1: 2400, color: '#283174', top: '#164E94', bot: '#161C4D', hint: 'hint_twilight', icon: 'moon' },
 { id: 'dark', label: 'Deep Dark', y0: 2400, y1: 3200, color: '#0A102A', top: '#161C4D', bot: '#060918', hint: 'hint_dark', icon: 'lantern' }
];

/* ===== 12 main creatures + 2 rare surprises ===== */
const CREATURES = [
 /* Sunny Reef */
 { id: 'clownfish', name: 'Clownfish', zone: 'reef', mech: 'hide', scale: 1.0, speed: 52, yMin: 180, yMax: 720, trick: 'flip', color: '#FF7A2F' },
 { id: 'seahorse', name: 'Seahorse', zone: 'reef', mech: 'hide', scale: 0.95, speed: 28, yMin: 240, yMax: 740, trick: 'bob', color: '#FFB833' },
 { id: 'turtle', name: 'Sea Turtle', zone: 'reef', mech: 'food', scale: 1.15, speed: 36, yMin: 190, yMax: 680, trick: 'spin', color: '#45B36B' },

 /* Blue Water */
 { id: 'dolphin', name: 'Dolphin', zone: 'blue', mech: 'food', scale: 1.15, speed: 72, yMin: 880, yMax: 1380, trick: 'jump', color: '#58B6F0' },
 { id: 'jellyfish', name: 'Jellyfish', zone: 'blue', mech: 'still', scale: 1.0, speed: 22, yMin: 920, yMax: 1520, trick: 'pulse', color: '#F58AE0' },
 { id: 'whale', name: 'Blue Whale', zone: 'blue', mech: 'photo', scale: 1.45, speed: 24, yMin: 1020, yMax: 1440, trick: 'spout', color: '#4287CC', photoOnly: true },

 /* Twilight */
 { id: 'octopus', name: 'Octopus', zone: 'twilight', mech: 'hide', scale: 1.1, speed: 36, yMin: 1700, yMax: 2320, trick: 'color', color: '#FF6B9E' },
 { id: 'squid', name: 'Squid', zone: 'twilight', mech: 'still', scale: 1.0, speed: 46, yMin: 1680, yMax: 2280, trick: 'zoom', color: '#B392F7' },
 { id: 'manta', name: 'Manta Ray', zone: 'twilight', mech: 'food', scale: 1.2, speed: 50, yMin: 1740, yMax: 2300, trick: 'glide', color: '#46619E' },

 /* Deep Dark */
 { id: 'anglerfish', name: 'Anglerfish', zone: 'dark', mech: 'light', scale: 1.05, speed: 30, yMin: 2490, yMax: 3020, trick: 'lantern', color: '#395A7A', glows: true },
 { id: 'glowfish', name: 'Lanternfish', zone: 'dark', mech: 'light', scale: 0.95, speed: 56, yMin: 2470, yMax: 3060, trick: 'sparkle', color: '#4BF2FF', glows: true },
 { id: 'dumbo', name: 'Dumbo Octopus', zone: 'dark', mech: 'light', scale: 1.05, speed: 30, yMin: 2560, yMax: 3040, trick: 'flap', color: '#FF9CE3', glows: true },

 /* Rare surprises */
 { id: 'golden_seahorse', name: 'Golden Seahorse', zone: 'reef', mech: 'hide', scale: 1.05, speed: 34, yMin: 300, yMax: 1350, trick: 'sparkle', color: '#FFD84D', rare: true, glows: true },
 { id: 'bottle', name: 'Message Bottle', zone: 'twilight', mech: 'hide', scale: 0.95, speed: 0, yMin: 600, yMax: 2350, trick: 'bottle', color: '#8FE0CF', rare: true, propOnly: true }
];

const MAIN_CREATURES = CREATURES.filter(c => !c.rare);
const RARE_CREATURES = CREATURES.filter(c => c.rare);
const CREATURE_BY_ID = {};
CREATURES.forEach(c => { CREATURE_BY_ID[c.id] = c; });

const OCTO_COLORS = ['#FF6B9E', '#A86EF7', '#35C9B4', '#FFBF3F'];

/* ===== Aquarium lights ===== */
const LIGHTS = [
 { id: 'aqua', top: '#4FD7EB', mid: '#1E8EB8', bot: '#12537F', beam: '#BDF7FF', btn: '#4FD7EB', glowOp: 0.25 },
 { id: 'blue', top: '#2E72C4', mid: '#18428A', bot: '#0D2152', beam: '#8AC4FF', btn: '#2E72C4', glowOp: 0.55 },
 { id: 'pink', top: '#F58BBF', mid: '#9B4689', bot: '#4A2059', beam: '#FFC9E4', btn: '#F58BBF', glowOp: 0.5 },
 { id: 'purple', top: '#7E57C2', mid: '#3A236F', bot: '#180E38', beam: '#CFB4FF', btn: '#7E57C2', glowOp: 0.9 },
 { id: 'emerald', top: '#4CD6A4', mid: '#177A6B', bot: '#0C3D3D', beam: '#B5FFE2', btn: '#4CD6A4', glowOp: 0.65 }
];
const LIGHT_BY_ID = {};
LIGHTS.forEach(l => { LIGHT_BY_ID[l.id] = l; });

const DECOR_TYPES = ['plant_kelp', 'plant_coral', 'castle', 'chest', 'arch'];

/* ===== Persistence ===== */
let nextDecorId = 1;
function freshState(){
 return {
  pilot: 'bunny',
  discovered: {},
  light: 'aqua',
  decorations: [
   { id: 'd1', type: 'plant_kelp', x: -240 },
   { id: 'd2', type: 'chest', x: 210 }
  ],
  creaturePos: {}
 };
}

function loadState(){
 const base = freshState();
 try{
  const raw = localStorage.getItem(STORAGE_KEY);
  if(!raw) return base;
  const parsed = JSON.parse(raw);
  if(!parsed || typeof parsed !== 'object') return base;
  if(parsed.pilot === 'bunny' || parsed.pilot === 'frog') base.pilot = parsed.pilot;
  if(parsed.light && LIGHT_BY_ID[parsed.light]) base.light = parsed.light;
  if(parsed.discovered && typeof parsed.discovered === 'object'){
   for(const c of CREATURES){
    if(parsed.discovered[c.id]) base.discovered[c.id] = true;
   }
  }
  if(Array.isArray(parsed.decorations)){
   base.decorations = parsed.decorations
    .filter(d => d && DECOR_TYPES.includes(d.type) && Number.isFinite(d.x))
    .slice(0, 18)
    .map((d, i) => ({
     id: typeof d.id === 'string' && d.id ? d.id : 'd_' + (i + 1),
     type: d.type,
     x: Math.max(-520, Math.min(520, d.x))
    }));
   nextDecorId = base.decorations.length + 10;
  }
  if(parsed.creaturePos && typeof parsed.creaturePos === 'object'){
   for(const c of CREATURES){
    const cp = parsed.creaturePos[c.id];
    if(cp && Number.isFinite(cp.x) && Number.isFinite(cp.y)){
     base.creaturePos[c.id] = { x: cp.x, y: cp.y };
    }
   }
  }
 }catch(e){}
 return base;
}

function saveState(st){
 try{ localStorage.setItem(STORAGE_KEY, JSON.stringify(st)); }catch(e){}
}

/* ===== Audio helpers ===== */
function sfx(){
 const a = Playroom.audio;
 const tone = a ? a.tone : () => {};
 const noise = a ? a.noise : () => {};
 const snd = a ? a.snd : {};
 return {
  pop: () => snd.pop && snd.pop(),
  plop: () => snd.plop && snd.plop(),
  splash: () => snd.splash && snd.splash(),
  munch: () => snd.munch && snd.munch(),
  yay: () => snd.yay && snd.yay(),
  ding: () => snd.ding && snd.ding(),
  bubble: (pitch = 1) => {
   const f = 360 * Math.max(0.7, Math.min(2.4, pitch));
   tone(f, 0.11, 'sine', 0.16, 0, f * 1.9);
  },
  scoop: () => {
   tone(340, 0.16, 'sine', 0.16, 0, 680);
   tone(523, 0.22, 'triangle', 0.14, 0.08, 1046);
   tone(784, 0.28, 'sine', 0.14, 0.18, 1318);
  },
  shutter: () => {
   noise(0.06, 2600, 0.25);
   tone(980, 0.08, 'triangle', 0.14, 0.03, 520);
   tone(1320, 0.25, 'sine', 0.12, 0.12, 1760);
  },
  whaleSong: () => {
   tone(190, 0.75, 'sine', 0.18, 0, 290);
   tone(290, 0.85, 'sine', 0.16, 0.55, 165);
   tone(240, 0.5, 'triangle', 0.06, 0.2, 320);
  },
  headlight: () => {
   tone(520, 0.1, 'triangle', 0.14, 0, 880);
   tone(880, 0.18, 'sine', 0.12, 0.06, 1180);
  },
  chest: () => {
   tone(310, 0.18, 'triangle', 0.14, 0, 220);
   tone(880, 0.24, 'sine', 0.16, 0.1, 1320);
   tone(1175, 0.3, 'sine', 0.14, 0.2, 1568);
  },
  light: () => {
   tone(620, 0.16, 'sine', 0.14, 0, 930);
   tone(930, 0.22, 'triangle', 0.08, 0.06, 1240);
  },
  mystery: () => {
   tone(330, 0.22, 'sine', 0.14, 0, 392);
   tone(392, 0.26, 'sine', 0.12, 0.14, 330);
  },
  stillTick: (p = 0.5) => {
   const f = 440 + p * 360;
   tone(f, 0.09, 'sine', 0.09, 0, f * 1.15);
  }
 };
}

/* ===== Color interpolation ===== */
function parseHex(h){
 const n = parseInt(h.slice(1), 16);
 return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function lerpHex(a, b, t){
 const u = Math.max(0, Math.min(1, t));
 const ca = parseHex(a);
 const cb = parseHex(b);
 const r = Math.round(ca[0] + (cb[0] - ca[0]) * u);
 const g = Math.round(ca[1] + (cb[1] - ca[1]) * u);
 const bl = Math.round(ca[2] + (cb[2] - ca[2]) * u);
 return `rgb(${r},${g},${bl})`;
}

/* ===== SVG Defs ===== */
const GAME_DEFS = `
<linearGradient id="odOceanGrad" x1="0" y1="0" x2="0" y2="1">
 <stop id="odOceanStop0" offset="0%" stop-color="#43D2EA"/>
 <stop id="odOceanStop1" offset="100%" stop-color="#1E8EB8"/>
</linearGradient>
<linearGradient id="odSunRay" x1="0" y1="0" x2="0" y2="1">
 <stop offset="0%" stop-color="#FFFBE0" stop-opacity=".42"/>
 <stop offset="100%" stop-color="#FFFBE0" stop-opacity="0"/>
</linearGradient>
<linearGradient id="odBeamGrad" x1="0" y1="0" x2="1" y2="0">
 <stop offset="0%" stop-color="#FFF6A8" stop-opacity=".62"/>
 <stop offset="65%" stop-color="#FFF6A8" stop-opacity=".2"/>
 <stop offset="100%" stop-color="#FFF6A8" stop-opacity="0"/>
</linearGradient>
<radialGradient id="odGoldGlow" cx="50%" cy="50%" r="50%">
 <stop offset="0%" stop-color="#FFF199" stop-opacity=".85"/>
 <stop offset="60%" stop-color="#FFD23F" stop-opacity=".28"/>
 <stop offset="100%" stop-color="#FFD23F" stop-opacity="0"/>
</radialGradient>
<radialGradient id="odCyanGlow" cx="50%" cy="50%" r="50%">
 <stop offset="0%" stop-color="#87F9FF" stop-opacity=".85"/>
 <stop offset="55%" stop-color="#30C8FF" stop-opacity=".25"/>
 <stop offset="100%" stop-color="#30C8FF" stop-opacity="0"/>
</radialGradient>
<radialGradient id="odPinkGlow" cx="50%" cy="50%" r="50%">
 <stop offset="0%" stop-color="#FFD0F2" stop-opacity=".82"/>
 <stop offset="60%" stop-color="#F57AC9" stop-opacity=".22"/>
 <stop offset="100%" stop-color="#F57AC9" stop-opacity="0"/>
</radialGradient>
<radialGradient id="odBubbleGrad" cx="35%" cy="32%" r="68%">
 <stop offset="0%" stop-color="#FFFFFF" stop-opacity=".88"/>
 <stop offset="55%" stop-color="#B8F0FF" stop-opacity=".35"/>
 <stop offset="100%" stop-color="#6DD5FA" stop-opacity=".55"/>
</radialGradient>
<linearGradient id="odSandGrad" x1="0" y1="0" x2="0" y2="1">
 <stop offset="0%" stop-color="#F5DC9C"/>
 <stop offset="100%" stop-color="#D4AE6A"/>
</linearGradient>
<linearGradient id="odDeepSand" x1="0" y1="0" x2="0" y2="1">
 <stop offset="0%" stop-color="#22305A"/>
 <stop offset="100%" stop-color="#111834"/>
</linearGradient>
<linearGradient id="odTankGlass" x1="0" y1="0" x2="1" y2="0">
 <stop offset="0%" stop-color="#FFFFFF" stop-opacity=".2"/>
 <stop offset="12%" stop-color="#FFFFFF" stop-opacity=".04"/>
 <stop offset="88%" stop-color="#FFFFFF" stop-opacity=".03"/>
 <stop offset="100%" stop-color="#FFFFFF" stop-opacity=".18"/>
</linearGradient>
<linearGradient id="odSubBody" x1="0" y1="0" x2="0" y2="1">
 <stop offset="0%" stop-color="#FFE052"/>
 <stop offset="65%" stop-color="#FFB921"/>
 <stop offset="100%" stop-color="#E6930B"/>
</linearGradient>
<linearGradient id="odBookPage" x1="0" y1="0" x2="0" y2="1">
 <stop offset="0%" stop-color="#FFFDF5"/>
 <stop offset="100%" stop-color="#F6ECD5"/>
</linearGradient>
<filter id="odSil">
 <feColorMatrix type="matrix" values="0 0 0 0 0.14  0 0 0 0 0.29  0 0 0 0 0.48  0 0 0 0.42 0"/>
</filter>
<mask id="odDarkMask" maskUnits="userSpaceOnUse" x="-1600" y="-1200" width="3200" height="2400">
 <rect x="-1600" y="-1200" width="3200" height="2400" fill="#FFFFFF"/>
 <g id="odBeamCut"></g>
</mask>
<clipPath id="odPhotoClip">
 <rect x="-66" y="-48" width="132" height="92" rx="8"/>
</clipPath>`;

/* ===== Reusable SVG Art ===== */
const STAR_SVG = (r = 12, fill = '#FFCF33') =>
 `<path d="M0 ${-r}l${(r * .29).toFixed(1)} ${(r * .61).toFixed(1)} ${(r * .67).toFixed(1)} ${(r * .09).toFixed(1)} ${(-r * .49).toFixed(1)} ${(r * .47).toFixed(1)} ${(r * .12).toFixed(1)} ${(r * .66).toFixed(1)} ${(-r * .59).toFixed(1)} ${(-r * .32).toFixed(1)} ${(-r * .59).toFixed(1)} ${(r * .32).toFixed(1)} ${(r * .12).toFixed(1)} ${(-r * .66).toFixed(1)} ${(-r * .49).toFixed(1)} ${(-r * .47).toFixed(1)} ${(r * .67).toFixed(1)} ${(-r * .09).toFixed(1)}z" fill="${fill}"/>`;

const HEART_SVG = (s = 1, fill = '#FF5E89') =>
 `<path transform="scale(${s})" d="M0 10Q-14 -2 -10 -9 -5 -15 0 -6 5 -15 10 -9 14 -2 0 10z" fill="${fill}"/>`;

function pilotHeadSvg(pilot, scale = 1){
 const ch = Playroom.characters && Playroom.characters[pilot];
 if(ch && ch.render){
  return `<g transform="scale(${scale}) translate(0 78)">${ch.render(false)}</g>`;
 }
 if(pilot === 'frog'){
  return `<g transform="scale(${scale})"><circle cx="-18" cy="-24" r="12" fill="#6CBF5B"/><circle cx="18" cy="-24" r="12" fill="#6CBF5B"/><ellipse rx="30" ry="25" fill="#6CBF5B"/><circle cx="-10" cy="-4" r="4" fill="#2B2440"/><circle cx="10" cy="-4" r="4" fill="#2B2440"/></g>`;
 }
 return `<g transform="scale(${scale})"><ellipse cx="-16" cy="-26" rx="9" ry="18" fill="#F4EFF7"/><ellipse cx="16" cy="-26" rx="9" ry="18" fill="#F4EFF7"/><ellipse rx="28" ry="24" fill="#F4EFF7"/><circle cx="-10" cy="-4" r="4" fill="#2B2440"/><circle cx="10" cy="-4" r="4" fill="#2B2440"/></g>`;
}

function submarineSvg(pilot, s = 1, headlightOn = false){
 const ch = Playroom.characters && Playroom.characters[pilot];
 const pilotArt = ch ? `<g transform="translate(0 15) scale(.24)">${ch.render(false)}</g>` : pilotHeadSvg(pilot, 0.25);
 return `<g transform="scale(${s})">
  <g class="od-prop">
   <path d="M-74 0L-94 -18L-98 0L-94 18z" fill="#E5533D" stroke="#A62B1A" stroke-width="3" stroke-linejoin="round"/>
  </g>
  <rect x="-78" y="-9" width="18" height="18" rx="6" fill="#D97E0B"/>
  <!-- Periscope -->
  <path d="M-6 -46V-72Q-6 -80 4 -80H18" fill="none" stroke="#E6930B" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/>
  <rect x="14" y="-87" width="10" height="14" rx="4" fill="#3B5B99"/>
  <rect x="20" y="-85" width="4" height="10" rx="2" fill="#A8ECFF"/>
  <!-- Conning tower -->
  <path d="M-26 -38Q-24 -58 0 -58T26 -38z" fill="#FFCA2E" stroke="#C97F06" stroke-width="4"/>
  <!-- Main hull -->
  <ellipse cx="0" cy="0" rx="68" ry="44" fill="url(#odSubBody)" stroke="#C97F06" stroke-width="4.5"/>
  <!-- Racing stripe -->
  <path d="M-64 10H64" stroke="#E5533D" stroke-width="10" stroke-linecap="round" opacity=".92"/>
  <path d="M-50 -24Q0 -38 48 -20" fill="none" stroke="#FFF4B0" stroke-width="6" stroke-linecap="round" opacity=".75"/>
  <!-- Side fins -->
  <path d="M-16 34L-34 52H8L12 34z" fill="#E5533D" stroke="#A62B1A" stroke-width="3" stroke-linejoin="round"/>
  <!-- Rivets -->
  <circle cx="-48" cy="24" r="3" fill="#C97F06"/><circle cx="-30" cy="28" r="3" fill="#C97F06"/><circle cx="32" cy="28" r="3" fill="#C97F06"/><circle cx="48" cy="22" r="3" fill="#C97F06"/>
  <!-- Main porthole (upright pilot kept separate via flip group) -->
  <circle cx="8" cy="-4" r="28" fill="#2A5B8F" stroke="#FFF3B8" stroke-width="7"/>
  <circle cx="8" cy="-4" r="26" fill="none" stroke="#C97F06" stroke-width="2.5"/>
  <g id="odSubPilot" transform="translate(8 -4)">${pilotArt}</g>
  <path d="M-10 -18q10-12 24-9" fill="none" stroke="#FFFFFF" stroke-width="4" stroke-linecap="round" opacity=".55"/>
  <!-- Small back porthole -->
  <circle cx="-38" cy="-4" r="11" fill="#7CE4FF" stroke="#FFF3B8" stroke-width="4"/>
  <!-- Front headlight lamp -->
  <rect x="61" y="-12" width="14" height="22" rx="6" fill="#466080" stroke="#22344D" stroke-width="2.5"/>
  <ellipse cx="75" cy="-1" rx="5" ry="9" fill="${headlightOn ? '#FFF8B0' : '#B9D6EB'}"/>
  ${headlightOn ? '<circle cx="78" cy="-1" r="16" fill="url(#odGoldGlow)"/>' : ''}
 </g>`;
}

function creatureSvg(id, opt = {}){
 const s = opt.scale || 1;
 const tint = opt.tint || null;
 const glow = opt.glow !== undefined ? opt.glow : true;
 let body = '';
 switch(id){
  case 'clownfish':
   body = `
    <path d="M-26 0L-46 -18Q-50 0 -46 18z" fill="#FF7A2F" stroke="#C4440D" stroke-width="3" stroke-linejoin="round"/>
    <path d="M-10 -22Q4 -34 16 -20" fill="#FF7A2F" stroke="#C4440D" stroke-width="3" stroke-linecap="round"/>
    <path d="M-12 20Q2 30 12 20" fill="#FF7A2F" stroke="#C4440D" stroke-width="3"/>
    <ellipse cx="0" cy="0" rx="34" ry="23" fill="#FF7A2F" stroke="#C4440D" stroke-width="3.5"/>
    <path d="M-14 -21Q-8 0 -14 21M8 -22Q14 0 8 22" stroke="#FFFFFF" stroke-width="10" fill="none" stroke-linecap="butt"/>
    <path d="M-14 -21Q-8 0 -14 21M8 -22Q14 0 8 22" stroke="#243047" stroke-width="2" fill="none"/>
    <path d="M-32 -12Q-28 0 -32 12" stroke="#FFFFFF" stroke-width="5" fill="none"/>
    <circle cx="20" cy="-5" r="6" fill="#FFFFFF"/><circle cx="22" cy="-5" r="3.2" fill="#22304F"/><circle cx="23" cy="-6.5" r="1.2" fill="#FFFFFF"/>
    <path d="M24 6Q29 9 32 5" stroke="#8C2F08" stroke-width="2.5" fill="none" stroke-linecap="round"/>`;
   break;
  case 'seahorse':
  case 'golden_seahorse': {
   const isGold = id === 'golden_seahorse';
   const c1 = isGold ? '#FFD84D' : '#FFB833';
   const c2 = isGold ? '#FFF6B0' : '#FFE399';
   const st = isGold ? '#C98A00' : '#C96F12';
   body = `${isGold && glow ? '<circle r="50" fill="url(#odGoldGlow)"/>' : ''}
    <path d="M-8 -8Q-26 -4 -22 10Q-18 18 -8 10" fill="${isGold ? '#FFF2A6' : '#FF914D'}" stroke="${st}" stroke-width="3" stroke-linejoin="round"/>
    <path d="M-2 -34Q12 -38 14 -26Q22 -24 28 -22Q28 -16 14 -16Q18 0 12 16Q6 34 -8 34Q-18 34 -18 24Q-18 16 -10 18Q-10 26 -4 24Q2 22 0 12Q-12 2 -8 -14Q-14 -28 -2 -34z" fill="${c1}" stroke="${st}" stroke-width="3.5" stroke-linejoin="round"/>
    <path d="M4 -8Q13 2 7 16Q1 20 -2 12Q-6 2 4 -8z" fill="${c2}" opacity=".85"/>
    <path d="M-6 -33L-10 -44L0 -36L6 -45L8 -32" fill="${isGold ? '#FFE97A' : '#FF7A2F'}" stroke="${st}" stroke-width="2.5" stroke-linejoin="round"/>
    <circle cx="7" cy="-24" r="5" fill="#FFFFFF"/><circle cx="8.5" cy="-24" r="2.8" fill="#22304F"/><circle cx="9.2" cy="-25.2" r="1" fill="#FFFFFF"/>
    ${isGold ? `<g transform="translate(26 -30)">${STAR_SVG(10, '#FFF8B8')}</g><g transform="translate(-26 22)">${STAR_SVG(7, '#FFE047')}</g>` : ''}`;
   break;
  }
  case 'turtle':
   body = `
    <path d="M-20 14L-38 28Q-30 34 -14 22z" fill="#6ED182" stroke="#2D7A43" stroke-width="3"/>
    <path d="M8 14L20 34Q30 30 22 10z" fill="#6ED182" stroke="#2D7A43" stroke-width="3"/>
    <path d="M6 -14L18 -30Q28 -26 20 -10z" fill="#6ED182" stroke="#2D7A43" stroke-width="3"/>
    <ellipse cx="-32" cy="-2" rx="18" ry="13" fill="#6ED182" stroke="#2D7A43" stroke-width="3"/>
    <path d="M-40 2Q-34 7 -28 2" stroke="#245C34" stroke-width="2.5" fill="none" stroke-linecap="round"/>
    <circle cx="-38" cy="-6" r="4.8" fill="#FFFFFF"/><circle cx="-40" cy="-6" r="2.6" fill="#22304F"/><circle cx="-39.5" cy="-7.2" r="1" fill="#FFFFFF"/>
    <ellipse cx="4" cy="0" rx="32" ry="22" fill="#3BA15E" stroke="#246B3B" stroke-width="3.5"/>
    <path d="M-12 -10L4 -18L20 -10L20 8L4 16L-12 8z" fill="#5FC47A" stroke="#246B3B" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M-24 2L-12 -10M-24 2L-12 8M20 -10L34 0M20 8L34 0" stroke="#246B3B" stroke-width="2.5"/>`;
   break;
  case 'dolphin':
   body = `
    <path d="M-44 6L-64 -10Q-56 6 -64 20Q-48 16 -44 6z" fill="#4BA8E6" stroke="#256CA1" stroke-width="3" stroke-linejoin="round"/>
    <path d="M-8 -18Q4 -40 16 -18z" fill="#4BA8E6" stroke="#256CA1" stroke-width="3" stroke-linejoin="round"/>
    <path d="M-48 6Q-24 -26 16 -20Q42 -16 56 -2Q46 6 38 6Q16 20 -18 16Q-38 14 -48 6z" fill="#63C0F7" stroke="#256CA1" stroke-width="3.5" stroke-linejoin="round"/>
    <path d="M-22 14Q10 18 38 4Q18 6 -20 6z" fill="#E3F5FF"/>
    <path d="M2 10L-12 28Q2 28 12 12z" fill="#4BA8E6" stroke="#256CA1" stroke-width="3" stroke-linejoin="round"/>
    <circle cx="28" cy="-8" r="5" fill="#FFFFFF"/><circle cx="30" cy="-8" r="2.7" fill="#22304F"/><circle cx="30.5" cy="-9.2" r="1" fill="#FFFFFF"/>
    <path d="M36 0Q44 3 52 -1" stroke="#256CA1" stroke-width="2.5" fill="none" stroke-linecap="round"/>`;
   break;
  case 'jellyfish':
   body = `
    <g stroke="#F078D8" stroke-width="5" fill="none" stroke-linecap="round" opacity=".88">
     <path d="M-18 10Q-24 28 -14 42T-18 58"/>
     <path d="M-6 12Q0 30 -8 46T-2 60"/>
     <path d="M6 12Q14 28 6 44T12 58"/>
     <path d="M18 10Q26 26 18 42T22 54"/>
    </g>
    <path d="M-32 10Q-34 -32 0 -32T32 10Q18 18 0 12T-32 10z" fill="#FF9BE9" stroke="#C94EB0" stroke-width="3.5" stroke-linejoin="round"/>
    <path d="M-18 -18Q0 -28 18 -16" fill="none" stroke="#FFE3FA" stroke-width="5" stroke-linecap="round" opacity=".8"/>
    <circle cx="-11" cy="-6" r="4.5" fill="#22304F"/><circle cx="11" cy="-6" r="4.5" fill="#22304F"/>
    <circle cx="-9.5" cy="-7.5" r="1.6" fill="#FFFFFF"/><circle cx="12.5" cy="-7.5" r="1.6" fill="#FFFFFF"/>
    <path d="M-6 3Q0 9 6 3" stroke="#9C2E85" stroke-width="2.5" fill="none" stroke-linecap="round"/>
    <ellipse cx="-20" cy="0" rx="4.5" ry="2.8" fill="#FF5EB0" opacity=".55"/>
    <ellipse cx="20" cy="0" rx="4.5" ry="2.8" fill="#FF5EB0" opacity=".55"/>`;
   break;
  case 'whale':
   body = `
    <!-- Soft water spout above blowhole -->
    <g transform="translate(26 -40)" stroke="#B8F0FF" stroke-width="5" fill="none" stroke-linecap="round" opacity=".85">
     <path d="M0 0Q-14 -24 -26 -14"/>
     <path d="M0 0Q14 -24 26 -14"/>
     <path d="M0 0V-20"/>
    </g>
    <path d="M-66 4L-98 -18Q-90 6 -98 28L-64 12z" fill="#3B7BB8" stroke="#1E4B78" stroke-width="4" stroke-linejoin="round"/>
    <path d="M-74 6Q-62 -44 10 -42Q74 -40 82 2Q80 34 16 36Q-52 38 -74 6z" fill="#4D95D6" stroke="#1E4B78" stroke-width="4" stroke-linejoin="round"/>
    <path d="M-42 20Q16 36 74 16Q60 32 14 34Q-26 34 -42 20z" fill="#D9F0FF"/>
    <path d="M-12 28Q8 26 24 24M-2 32Q18 31 36 27M-24 24Q-4 23 12 20" stroke="#7AB5E6" stroke-width="2.5" fill="none" stroke-linecap="round"/>
    <path d="M8 18L-10 42Q14 40 28 20z" fill="#3B7BB8" stroke="#1E4B78" stroke-width="3.5" stroke-linejoin="round"/>
    <circle cx="48" cy="-4" r="6" fill="#FFFFFF"/><circle cx="50" cy="-4" r="3.2" fill="#1C2C4A"/><circle cx="51" cy="-5.5" r="1.2" fill="#FFFFFF"/>
    <path d="M40 12Q60 16 78 6" stroke="#1E4B78" stroke-width="3" fill="none" stroke-linecap="round"/>`;
   break;
  case 'octopus': {
   const oc = tint || '#FF6B9E';
   body = `
    <g stroke="${oc}" stroke-width="11" fill="none" stroke-linecap="round">
     <path d="M-24 14Q-42 26 -34 40"/>
     <path d="M-12 18Q-22 38 -8 44"/>
     <path d="M0 18Q0 40 10 44"/>
     <path d="M12 18Q24 38 28 32"/>
     <path d="M24 14Q42 22 40 8"/>
    </g>
    <path d="M-30 16Q-36 -34 0 -34T30 16Q12 24 -30 16z" fill="${oc}" stroke="#22304F" stroke-width="3.2" stroke-opacity=".45" stroke-linejoin="round"/>
    <circle cx="-16" cy="-16" r="5" fill="#FFFFFF" opacity=".32"/>
    <circle cx="14" cy="-22" r="3.5" fill="#FFFFFF" opacity=".28"/>
    <circle cx="-11" cy="-2" r="7" fill="#FFFFFF"/><circle cx="11" cy="-2" r="7" fill="#FFFFFF"/>
    <circle cx="-10" cy="-2" r="3.8" fill="#22304F"/><circle cx="12" cy="-2" r="3.8" fill="#22304F"/>
    <circle cx="-8.5" cy="-3.5" r="1.4" fill="#FFFFFF"/><circle cx="13.5" cy="-3.5" r="1.4" fill="#FFFFFF"/>
    <path d="M-6 11Q0 16 6 11" stroke="#5E2340" stroke-width="2.5" fill="none" stroke-linecap="round"/>`;
   break;
  }
  case 'squid':
   body = `
    <g stroke="#9B75E6" stroke-width="5" fill="none" stroke-linecap="round">
     <path d="M-16 14Q-22 32 -12 46"/>
     <path d="M-6 16Q-10 36 -2 48"/>
     <path d="M6 16Q10 36 4 48"/>
     <path d="M16 14Q24 32 14 46"/>
    </g>
    <path d="M-24 -22L0 -42L24 -22z" fill="#C9B0FF" stroke="#6E4CB5" stroke-width="3" stroke-linejoin="round"/>
    <path d="M-22 16Q-20 -26 0 -30T22 16z" fill="#B392F7" stroke="#6E4CB5" stroke-width="3.5" stroke-linejoin="round"/>
    <path d="M-12 -10Q0 -20 12 -10" fill="none" stroke="#E8DCFF" stroke-width="4" stroke-linecap="round" opacity=".7"/>
    <circle cx="-9" cy="2" r="6" fill="#FFFFFF"/><circle cx="9" cy="2" r="6" fill="#FFFFFF"/>
    <circle cx="-8.5" cy="2" r="3.2" fill="#22304F"/><circle cx="9.5" cy="2" r="3.2" fill="#22304F"/>
    <ellipse cx="-14" cy="10" rx="4" ry="2.2" fill="#FF8EC8" opacity=".6"/>
    <ellipse cx="14" cy="10" rx="4" ry="2.2" fill="#FF8EC8" opacity=".6"/>`;
   break;
  case 'manta':
   body = `
    <path d="M-38 2Q-66 10 -80 6" stroke="#2D4173" stroke-width="5" fill="none" stroke-linecap="round"/>
    <path d="M-40 0Q-12 -40 16 -24Q42 -12 48 0Q42 12 16 24Q-12 40 -40 0z" fill="#46619E" stroke="#24355C" stroke-width="3.5" stroke-linejoin="round"/>
    <path d="M-24 0Q-4 -20 20 -10Q34 -4 38 0Q34 4 20 10Q-4 20 -24 0z" fill="#DCEBFF" opacity=".88"/>
    <path d="M40 -8L56 -14M40 8L56 14" stroke="#2D4173" stroke-width="5" stroke-linecap="round"/>
    <circle cx="-6" cy="-14" r="3.2" fill="#A8D1FF" opacity=".7"/>
    <circle cx="8" cy="-18" r="2.5" fill="#A8D1FF" opacity=".7"/>
    <circle cx="-6" cy="14" r="3.2" fill="#A8D1FF" opacity=".7"/>
    <circle cx="28" cy="-8" r="3.5" fill="#1C2C4A"/><circle cx="28" cy="8" r="3.5" fill="#1C2C4A"/>`;
   break;
  case 'anglerfish':
   body = `${glow ? '<circle cx="42" cy="-24" r="30" fill="url(#odGoldGlow)"/>' : ''}
    <path d="M-28 0L-48 -14L-44 0L-48 14z" fill="#2A4663" stroke="#182B40" stroke-width="3" stroke-linejoin="round"/>
    <path d="M8 -22Q28 -44 42 -24" fill="none" stroke="#85C7E8" stroke-width="4" stroke-linecap="round"/>
    <circle cx="42" cy="-24" r="9" fill="#FFF38A" stroke="#FFBC26" stroke-width="2.5"/>
    <circle cx="40" cy="-26" r="3" fill="#FFFFFF"/>
    <ellipse cx="0" cy="0" rx="33" ry="27" fill="#395A7A" stroke="#182B40" stroke-width="3.5"/>
    <ellipse cx="0" cy="-14" rx="18" ry="8" fill="#527FA6" opacity=".6"/>
    <path d="M-8 14Q8 22 26 12" fill="none" stroke="#182B40" stroke-width="4" stroke-linecap="round"/>
    <path d="M2 15L5 9L8 16M14 15L17 8L20 14" fill="#FFFFFF"/>
    <circle cx="15" cy="-6" r="7" fill="#FFF8BA"/><circle cx="17" cy="-6" r="3.4" fill="#1B2A47"/><circle cx="18" cy="-7.5" r="1.2" fill="#FFFFFF"/>`;
   break;
  case 'glowfish':
   body = `${glow ? '<circle r="48" fill="url(#odCyanGlow)"/>' : ''}
    <path d="M-24 0L-42 -16Q-38 0 -42 16z" fill="#28C9FF" stroke="#1272B0" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M-4 -18Q6 -32 14 -16" fill="#7BF9FF" stroke="#1272B0" stroke-width="2.5"/>
    <ellipse cx="0" cy="0" rx="30" ry="19" fill="#26B8F5" stroke="#1272B0" stroke-width="3"/>
    <ellipse cx="0" cy="-4" rx="22" ry="9" fill="#8BFBFF" opacity=".75"/>
    <circle cx="-12" cy="7" r="3.5" fill="#FFF6A8"/>
    <circle cx="-2" cy="9" r="3.5" fill="#FFF6A8"/>
    <circle cx="8" cy="8" r="3.5" fill="#FFF6A8"/>
    <circle cx="18" cy="-4" r="6" fill="#FFFFFF"/><circle cx="20" cy="-4" r="3.2" fill="#15264A"/><circle cx="21" cy="-5.5" r="1.2" fill="#FFFFFF"/>`;
   break;
  case 'dumbo':
   body = `${glow ? '<circle r="48" fill="url(#odPinkGlow)"/>' : ''}
    <ellipse cx="-26" cy="-18" rx="18" ry="11" fill="#FFB8EC" stroke="#B8569C" stroke-width="3" transform="rotate(-22 -26 -18)"/>
    <ellipse cx="26" cy="-18" rx="18" ry="11" fill="#FFB8EC" stroke="#B8569C" stroke-width="3" transform="rotate(22 26 -18)"/>
    <path d="M-26 14Q-24 -28 0 -28T26 14Q14 26 0 22T-26 14z" fill="#FF9CE3" stroke="#B8569C" stroke-width="3.5" stroke-linejoin="round"/>
    <path d="M-14 -12Q0 -20 14 -12" fill="none" stroke="#FFE0F7" stroke-width="4" stroke-linecap="round" opacity=".8"/>
    <circle cx="-10" cy="-2" r="5" fill="#22304F"/><circle cx="10" cy="-2" r="5" fill="#22304F"/>
    <circle cx="-8.5" cy="-3.5" r="1.7" fill="#FFFFFF"/><circle cx="11.5" cy="-3.5" r="1.7" fill="#FFFFFF"/>
    <path d="M-6 8Q0 13 6 8" stroke="#993D7E" stroke-width="2.5" fill="none" stroke-linecap="round"/>
    <ellipse cx="-16" cy="4" rx="4" ry="2.4" fill="#FF6BBD" opacity=".55"/>
    <ellipse cx="16" cy="4" rx="4" ry="2.4" fill="#FF6BBD" opacity=".55"/>`;
   break;
  case 'bottle':
   body = `${glow ? '<circle r="46" fill="url(#odGoldGlow)" opacity=".65"/>' : ''}
    <g transform="rotate(-22)">
     <rect x="-18" y="-14" width="36" height="46" rx="14" fill="#9EE6DB" fill-opacity=".82" stroke="#3B9489" stroke-width="3.5"/>
     <rect x="-8" y="-32" width="16" height="20" rx="4" fill="#9EE6DB" fill-opacity=".85" stroke="#3B9489" stroke-width="3.5"/>
     <rect x="-7" y="-42" width="14" height="12" rx="3" fill="#C98A4B" stroke="#7A4C1E" stroke-width="3"/>
     <!-- Rolled scroll inside -->
     <rect x="-7" y="-6" width="14" height="28" rx="4" fill="#FFF2CC" stroke="#C9A257" stroke-width="2.5" transform="rotate(14)"/>
     <path d="M-4 4H4" stroke="#E5533D" stroke-width="3" stroke-linecap="round" transform="rotate(14)"/>
     <path d="M-12 -4V20" stroke="#FFFFFF" stroke-width="3.5" stroke-linecap="round" opacity=".65"/>
    </g>
    <g transform="translate(24 -22)">${STAR_SVG(9, '#FFE047')}</g>`;
   break;
  default:
   body = `<circle r="24" fill="#FF7A2F"/>`;
 }
 return `<g transform="scale(${s})">${body}</g>`;
}

function hidingSpotSvg(type, opened = false, peekColor = '#FFFFFF'){
 if(type === 'shell'){
  return `<g>
   <path d="M-46 18Q-52 -24 0 -28T46 18Q0 34 -46 18z" fill="#F7B2CC" stroke="#B85C83" stroke-width="4" stroke-linejoin="round"/>
   <g transform="${opened ? 'translate(0 -20) rotate(-18)' : ''}">
    <path d="M-46 16Q-48 -28 0 -34T46 16Q0 2 -46 16z" fill="#FFD1E2" stroke="#B85C83" stroke-width="4" stroke-linejoin="round"/>
    <path d="M-24 -20L-18 8M0 -30V6M24 -20L18 8" stroke="#DE82A8" stroke-width="3" fill="none" stroke-linecap="round"/>
   </g>
   ${!opened ? `<g opacity=".95"><circle cx="-9" cy="14" r="4" fill="#fff"/><circle cx="9" cy="14" r="4" fill="#fff"/><circle cx="-9" cy="14" r="2" fill="#22304F"/><circle cx="9" cy="14" r="2" fill="#22304F"/></g>` : '<circle cx="0" cy="10" r="10" fill="#FFF8E8" stroke="#D9C8B0" stroke-width="2"/>'}
  </g>`;
 }
 if(type === 'anemone'){
  return `<g>
   <path d="M-42 22Q-52 -16 -30 -32Q-22 -8 -20 18" fill="#FF85B3" stroke="#B83B6B" stroke-width="3.5" stroke-linecap="round"/>
   <path d="M-18 22Q-26 -24 -4 -44Q4 -16 2 20" fill="#FFA3C7" stroke="#B83B6B" stroke-width="3.5" stroke-linecap="round"/>
   <path d="M4 20Q12 -28 28 -36Q24 -8 18 22" fill="#FF85B3" stroke="#B83B6B" stroke-width="3.5" stroke-linecap="round"/>
   <path d="M22 22Q44 -14 48 -20Q44 10 38 24" fill="#FFA3C7" stroke="#B83B6B" stroke-width="3.5" stroke-linecap="round"/>
   <ellipse cx="0" cy="24" rx="44" ry="12" fill="#D45787"/>
   ${!opened ? `<g transform="translate(0 6)"><circle cx="-9" cy="0" r="4.5" fill="#fff"/><circle cx="9" cy="0" r="4.5" fill="#fff"/><circle cx="-9" cy="0" r="2.2" fill="${peekColor === '#FFFFFF' ? '#22304F' : '#22304F'}"/><circle cx="9" cy="0" r="2.2" fill="#22304F"/></g>` : ''}
  </g>`;
 }
 if(type === 'seaweed'){
  return `<g>
   <path d="M-28 32Q-44 -4 -20 -38Q-6 -12 -14 32" fill="#32B87A" stroke="#197049" stroke-width="3.5" stroke-linejoin="round"/>
   <path d="M-4 32Q-12 -18 8 -50Q20 -18 10 32" fill="#46D690" stroke="#197049" stroke-width="3.5" stroke-linejoin="round"/>
   <path d="M18 32Q36 -6 32 -34Q12 -12 22 32" fill="#29A36B" stroke="#197049" stroke-width="3.5" stroke-linejoin="round"/>
   ${!opened ? `<g transform="translate(4 4)"><circle cx="-8" cy="0" r="4" fill="#fff"/><circle cx="8" cy="0" r="4" fill="#fff"/><circle cx="-8" cy="0" r="2" fill="#22304F"/><circle cx="8" cy="0" r="2" fill="#22304F"/></g>` : ''}
  </g>`;
 }
 /* Sunken ship */
 return `<g>
  <rect x="26" y="-82" width="12" height="72" rx="4" fill="#6E472D" stroke="#3D2616" stroke-width="3"/>
  <path d="M38 -74L72 -58L38 -42z" fill="#C9BFA9" opacity=".62"/>
  <path d="M-76 -12L78 -18Q64 38 -62 34z" fill="#8C5936" stroke="#4A2E1B" stroke-width="4" stroke-linejoin="round"/>
  <path d="M-68 -10L70 -16" stroke="#B57A4E" stroke-width="5"/>
  <circle cx="-30" cy="10" r="14" fill="${opened ? '#263B59' : '#182438'}" stroke="#D9A64C" stroke-width="5"/>
  <circle cx="22" cy="8" r="12" fill="#182438" stroke="#D9A64C" stroke-width="4.5"/>
  ${!opened ? `<g transform="translate(-30 10)"><circle cx="-5" cy="0" r="3.5" fill="#fff"/><circle cx="5" cy="0" r="3.5" fill="#fff"/><circle cx="-5" cy="0" r="1.8" fill="#22304F"/><circle cx="5" cy="0" r="1.8" fill="#22304F"/></g>` : ''}
  <path d="M-48 34Q-56 12 -44 0" stroke="#36BD7C" stroke-width="7" fill="none" stroke-linecap="round"/>
 </g>`;
}

function decorSvg(type, open = false){
 switch(type){
  case 'plant_kelp':
   return `<g class="sway">
    <path d="M-16 0Q-34 -42 -12 -86Q0 -50 -4 0" fill="#2FC47E" stroke="#18734A" stroke-width="3" stroke-linejoin="round"/>
    <path d="M0 0Q16 -52 -4 -108Q-18 -56 8 0" fill="#46DB94" stroke="#18734A" stroke-width="3" stroke-linejoin="round"/>
    <path d="M14 0Q32 -36 18 -72Q4 -40 18 0" fill="#28A86C" stroke="#18734A" stroke-width="3" stroke-linejoin="round"/>
   </g>`;
  case 'plant_coral':
   return `<g>
    <path d="M-8 0Q-14 -30 -32 -48M-6 -20Q-10 -56 0 -74M6 -20Q16 -46 32 -54M14 -36Q24 -22 30 -30" stroke="#FF789B" stroke-width="14" fill="none" stroke-linecap="round"/>
    <path d="M-8 0Q-14 -30 -32 -48M-6 -20Q-10 -56 0 -74M6 -20Q16 -46 32 -54" stroke="#FFADC2" stroke-width="6" fill="none" stroke-linecap="round" opacity=".6"/>
   </g>`;
  case 'castle':
   return `<g>
    <rect x="-46" y="-88" width="22" height="88" rx="3" fill="#B5A4E0" stroke="#5E4D8F" stroke-width="3.5"/>
    <rect x="24" y="-88" width="22" height="88" rx="3" fill="#B5A4E0" stroke="#5E4D8F" stroke-width="3.5"/>
    <rect x="-32" y="-62" width="64" height="62" rx="2" fill="#CFC2F2" stroke="#5E4D8F" stroke-width="3.5"/>
    <path d="M-50 -88L-35 -116L-20 -88zM20 -88L35 -116L50 -88z" fill="#FF79B0" stroke="#A63F6C" stroke-width="3" stroke-linejoin="round"/>
    <path d="M-14 0V-24Q-14 -38 0 -38T14 -24V0z" fill="#463770"/>
    <rect x="-40" y="-70" width="10" height="14" rx="5" fill="#463770"/>
    <rect x="30" y="-70" width="10" height="14" rx="5" fill="#463770"/>
    <line x1="-35" y1="-116" x2="-35" y2="-130" stroke="#5E4D8F" stroke-width="3"/>
    <path d="M-35 -130L-18 -124L-35 -118z" fill="#FFCF33"/>
   </g>`;
  case 'chest':
   return `<g>
    ${open ? '<circle cx="0" cy="-34" r="36" fill="url(#odGoldGlow)"/>' : ''}
    <rect x="-36" y="-32" width="72" height="32" rx="6" fill="#A66530" stroke="#5C3312" stroke-width="3.5"/>
    <rect x="-36" y="-20" width="72" height="7" fill="#FFCF33"/>
    ${open
     ? `<g><circle cx="-14" cy="-34" r="8" fill="#FFD84D" stroke="#C98A00" stroke-width="2"/><circle cx="0" cy="-38" r="9" fill="#FFF080" stroke="#C98A00" stroke-width="2"/><circle cx="15" cy="-34" r="8" fill="#FFD84D" stroke="#C98A00" stroke-width="2"/></g>
        <g transform="translate(-36 -32) rotate(-42)"><path d="M0 0Q0 -26 36 -26T72 0z" fill="#C47D3E" stroke="#5C3312" stroke-width="3.5"/><rect x="30" y="-12" width="12" height="12" rx="3" fill="#FFCF33" stroke="#5C3312" stroke-width="2"/></g>`
     : `<path d="M-36 -32Q-36 -56 0 -56T36 -32z" fill="#C47D3E" stroke="#5C3312" stroke-width="3.5"/><rect x="-7" y="-36" width="14" height="14" rx="3" fill="#FFCF33" stroke="#5C3312" stroke-width="2.5"/>`
    }
   </g>`;
  case 'arch':
   return `<g>
    <path d="M-54 0Q-56 -64 0 -64T54 0H34Q34 -44 0 -44T-34 0z" fill="#9AAEC7" stroke="#4D627D" stroke-width="3.5" stroke-linejoin="round"/>
    <g transform="translate(0 -58)">${STAR_SVG(14, '#FF8C66')}</g>
    <circle cx="-38" cy="-22" r="5" fill="#7089A8"/><circle cx="38" cy="-28" r="4" fill="#7089A8"/>
   </g>`;
  default:
   return `<circle r="20" fill="#46DB94"/>`;
 }
}

function zoneIconSvg(icon, r = 14){
 if(icon === 'sun'){
  return `<circle r="${r * 0.55}" fill="#FFE047"/>` +
   `<path d="M0 ${-r}v${r * .3}M0 ${r * .7}v${r * .3}M${-r} 0h${r * .3}M${r * .7} 0h${r * .3}" stroke="#FFE047" stroke-width="3" stroke-linecap="round"/>`;
 }
 if(icon === 'waves'){
  return `<path d="M${-r} ${-r * .2}q${r * .5} ${-r * .45} ${r} 0t${r} 0M${-r} ${r * .35}q${r * .5} ${-r * .45} ${r} 0t${r} 0" fill="none" stroke="#8FE4FF" stroke-width="3.2" stroke-linecap="round"/>`;
 }
 if(icon === 'moon'){
  return `<path d="M${r * .2} ${-r * .75}A${r * .75} ${r * .75} 0 1 0 ${r * .2} ${r * .75}A${r * .55} ${r * .55} 0 1 1 ${r * .2} ${-r * .75}z" fill="#E3C7FF"/>`;
 }
 return `<circle r="${r * .55}" fill="#FFF080"/><circle r="${r * .85}" fill="none" stroke="#FFF080" stroke-width="2" opacity=".6"/>`;
}

function whalePhotoCardSvg(scale = 1){
 return `<g transform="scale(${scale})">
  <rect x="-78" y="-60" width="156" height="132" rx="12" fill="#FFFFFF" stroke="#B8C9DB" stroke-width="4"/>
  <rect x="-66" y="-48" width="132" height="92" rx="8" fill="#1C6BA8"/>
  <g clip-path="url(#odPhotoClip)">
   <circle cx="-40" cy="-26" r="24" fill="#63C8FF" opacity=".25"/>
   <g transform="translate(0 4) scale(.66)">${creatureSvg('whale', { glow: false })}</g>
  </g>
  <g transform="translate(54 56)">${STAR_SVG(9, '#FFCF33')}</g>
 </g>`;
}

function getAct(target){
 let el = target;
 while(el){
  if(el.getAttribute && el.getAttribute('data-act')) return el;
  el = el.parentNode;
 }
 return null;
}

/* ===== Dashboard Card Icon ===== */
const CARD_ICON_SVG =
 `<circle cx="-58" cy="-50" r="8" fill="#FFFFFF" opacity=".55"/>` +
 `<circle cx="-42" cy="-68" r="5" fill="#FFFFFF" opacity=".5"/>` +
 `<circle cx="60" cy="-52" r="6" fill="#FFFFFF" opacity=".5"/>` +
 `<g transform="translate(-52 54) scale(.8)">${decorSvg('plant_coral')}</g>` +
 `<g transform="translate(50 42) scale(.75)">${creatureSvg('clownfish', { glow: false })}</g>` +
 `<g transform="translate(-4 -4) scale(.92)">${submarineSvg('bunny', 1, false)}</g>`;

/* ===== Active Game Instance State ===== */
let ctx = null;
let state = null;
let sound = null;
let rafId = 0;
let tickFn = null;
let prevT = 0;
let sceneToken = 0;
let newFindPulse = false;

function stopLoop(){
 if(rafId){
  cancelAnimationFrame(rafId);
  rafId = 0;
 }
 tickFn = null;
}

function startLoop(fn){
 stopLoop();
 tickFn = fn;
 prevT = 0;
 const token = sceneToken;
 function step(ms){
  if(!ctx || token !== sceneToken || !tickFn) return;
  const t = ms / 1000;
  const dt = prevT ? Math.min(0.05, t - prevT) : 0.016;
  prevT = t;
  tickFn(dt, t);
  if(ctx && token === sceneToken && tickFn){
   rafId = requestAnimationFrame(step);
  }
 }
 rafId = requestAnimationFrame(step);
}

function discoveredMainCount(){
 return MAIN_CREATURES.reduce((acc, c) => acc + (state.discovered[c.id] ? 1 : 0), 0);
}

function markDiscovered(id){
 const isNew = !state.discovered[id];
 state.discovered[id] = true;
 saveState(state);
 if(Playroom.progress) Playroom.progress.unlock('ocean:' + id);
 if(isNew) newFindPulse = true;
 return isNew;
}

function clampHideX(rawX, v){
 if(v.W <= 860){
  return Math.max(-275, Math.min(v.W / 2 - 95, rawX));
 }
 return Math.max(-v.W / 2 + 115, Math.min(v.W / 2 - 95, rawX));
}

/* ===== SCENE: The Dive ===== */
function enterDive(){
 sceneToken++;
 stopLoop();
 ctx.clearAll();
 ctx.layers.tray.innerHTML = '';
 ctx.layers.cust.innerHTML = '';
 ctx.layers.stage.innerHTML = '';
 ctx.drawPips(null, 0);
 ctx.setNav('dashboard', ctx.goDashboard);
 ctx.setTheme('#1978B0');

 const token = sceneToken;
 const v0 = ctx.view;

 /* Submarine world state */
 let subX = 0;
 let subY = 230;
 let subVx = 0;
 let subVy = 0;
 let facing = 1;
 let pilotFlipped = false;
 let target = null; // { worldX, worldY }
 let steering = false;
 let steerJoy = null; // { x0, y0, curX, curY, downAt, active }
 let camY = Math.max(0, subY - v0.H * 0.45);
 let headlightOn = false;
 let lastHeadlight = false;
 let beamAngle = 0;
 let lastSayAt = 0;
 let stillTickAt = 0;
 let bannerTimer = 0;
 let flashTimer = 0;
 let photoCardTimer = 0;
 let bottleScrollOpen = false;
 let whaleBtnVisible = false;

 /* Ocean background gradient update */
 ctx.setBackdrop((v, l) => {
  l.wall.innerHTML = `<rect x="${-v.W / 2 - 4}" y="${-v.cy - 4}" width="${v.W + 8}" height="${v.H + 8}" fill="url(#odOceanGrad)"/>`;
  l.counter.innerHTML = '';
 });

 /* Randomized dive world generation */
 const rngPick = a => a[Math.floor(Math.random() * a.length)];
 const randRange = (a, b) => a + Math.random() * (b - a);

 /* Spawn hiding spots (always randomized!) */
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
 // Extra empty ship or shell for fun exploration
 hideSpots.push({ id: 'hs_decoy', type: hideSpots[2].type === 'ship' ? 'shell' : 'ship', x: twiSlots[1].x, y: twiSlots[1].y, creatureId: null, opened: false });

 /* Rare surprises (1–2 per dive in random spots) */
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
   hidden: !!opts.hidden,
   stillProg: 0,
   litProg: 0,
   octoColorIdx: Math.floor(Math.random() * OCTO_COLORS.length),
   octoTimer: 0,
   hungryTimer: 0,
   node: null,
   haloNode: null,
   hintNode: null
  });
 }

 // Food & still & photo & light creatures start swimming
 CREATURES.filter(c => !c.rare && c.mech !== 'hide').forEach(def => {
  spawnEntity(def, {
   x: def.id === 'whale' ? -180 : randRange(-280, 280),
   y: def.id === 'whale' ? 1240 : randRange(def.yMin, def.yMax)
  });
 });
 // Extra playful decorative jellyfish parade buddies
 const extraJellies = [
  { x: -240, y: 1120, s: 0.65, ph: 0.5 },
  { x: 240, y: 1320, s: 0.7, ph: 2.1 },
  { x: 90, y: 1020, s: 0.55, ph: 4.0 }
 ];

 /* Decorative ambient specks */
 const motes = Array.from({ length: 40 }, () => ({
  x: randRange(-560, 560),
  y: randRange(80, WORLD_H - 40),
  r: randRange(2, 5.5),
  ph: Math.random() * 6.28,
  speed: randRange(8, 22)
 }));

 /* World layer hierarchy (created once, updated via transforms) */
 const stage = ctx.layers.stage;
 const worldG = ctx.G(stage, '', 0, 0);
 const raysG = ctx.G(worldG, '');
 for(let i = 0; i < 4; i++){
  const rx = -340 + i * 220;
  ctx.G(raysG, `<polygon points="${rx - 28},0 ${rx + 42},0 ${rx + 150},780 ${rx - 10},780" fill="url(#odSunRay)"/>`);
 }

 /* Scenic reef ground & coral props */
 const sceneryG = ctx.G(worldG, '');
 ctx.G(sceneryG, `<rect x="-800" y="700" width="1600" height="140" fill="url(#odSandGrad)" opacity=".92"/>`);
 ctx.G(sceneryG, `<g transform="translate(-390 715)">${decorSvg('plant_coral')}</g>`);
 ctx.G(sceneryG, `<g transform="translate(380 725)">${decorSvg('plant_kelp')}</g>`);
 ctx.G(sceneryG, `<g transform="translate(-140 735) scale(.75)">${decorSvg('arch')}</g>`);
 /* Twilight ledges */
 ctx.G(sceneryG, `<ellipse cx="-260" cy="2310" rx="220" ry="60" fill="#1C275C" opacity=".8"/>`);
 ctx.G(sceneryG, `<ellipse cx="260" cy="2290" rx="240" ry="65" fill="#1C275C" opacity=".8"/>`);
 /* Abyss floor */
 ctx.G(sceneryG, `<rect x="-800" y="3090" width="1600" height="260" fill="url(#odDeepSand)"/>`);
 ctx.G(sceneryG, `<ellipse cx="-220" cy="3100" rx="180" ry="34" fill="#2A3E73" opacity=".6"/>`);
 ctx.G(sceneryG, `<ellipse cx="240" cy="3105" rx="210" ry="38" fill="#2A3E73" opacity=".6"/>`);

 /* Water surface ripples at y = 0 */
 const surfG = ctx.G(worldG, `<path d="M-800 32Q-600 8 -400 32T0 32T400 32T800 32V-400H-800z" fill="#7CEBFF" opacity=".45"/>`);

 /* Ambient motes */
 const moteNodes = motes.map(m => {
  const g = ctx.G(worldG, `<circle r="${m.r}" fill="#FFFFFF" opacity=".32"/>`, m.x, m.y);
  return { m, g, col: '#FFFFFF' };
 });

 /* Hiding spots nodes */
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

 /* Extra decorative jellyfish parade */
 const extraJellyNodes = extraJellies.map(j => {
  const g = ctx.G(worldG, `<g opacity=".62">${creatureSvg('jellyfish', { scale: j.s, glow: false })}</g>`, j.x, j.y);
  return { j, g };
 });

 /* Creature nodes */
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

 /* Food pellets & floating bubbles */
 const fxWorldG = ctx.G(worldG, '');
 const pellets = [];
 const bubbles = [];
 const scoops = [];

 /* Submarine target ripple */
 const rippleG = ctx.G(worldG, `<circle r="22" fill="none" stroke="#FFFFFF" stroke-width="4" opacity="0" pointer-events="none"/>`);

 /* Submarine node */
 const subG = ctx.G(worldG, '', subX, subY);
 const beamCone = ctx.G(subG, `<polygon points="74,-12 370,-115 370,115 74,12" fill="url(#odBeamGrad)" opacity="0" pointer-events="none"/>`);
 const subArt = ctx.G(subG, submarineSvg(state.pilot, 1.0, false));
 let subPilotEl = subArt.querySelector('#odSubPilot');

 /* Deep Dark overlay mask (in screen coords, above world, below lit creatures/HUD) */
 const darkOverlay = ctx.G(stage, `<rect x="-1500" y="-1200" width="3000" height="2400" fill="#040818" opacity="0" mask="url(#odDarkMask)" pointer-events="none"/>`);
 const beamCutEl = document.getElementById('odBeamCut');

 /* Unmasked deep-sea glow layer so anglerfish/glowfish/dumbo shine brightly inside headlight */
 const glowWorldG = ctx.G(stage, '');
 const glowRefs = [];
 entities.forEach(ent => {
  if(ent.def.glows){
   glowRefs.push(ent);
   glowWorldG.appendChild(ent.glowPin);
   glowWorldG.appendChild(ent.litNode);
  }
 });

 /* Screen-space camera flash */
 const flashRect = ctx.G(stage, `<rect x="-1500" y="-1200" width="3000" height="2400" fill="#FFFFFF" opacity="0" pointer-events="none"/>`);

 /* HUD layer */
 const hudG = ctx.G(stage, '');
 const meterG = ctx.G(hudG, '');
 const joyG = ctx.G(hudG, '');
 joyG.setAttribute('pointer-events', 'none');
 const bottomBarG = ctx.G(hudG, '');
 const whaleCamG = ctx.G(hudG, '');
 const bannerG = ctx.G(hudG, '');
 const modalG = ctx.G(stage, '');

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
   { act: 'aquarium', bg: '#D6F5FF', stroke: '#1E9AD6', art: `<rect x="-24" y="-16" width="48" height="34" rx="8" fill="#43D2EA" stroke="#1E6DA8" stroke-width="3.5"/><rect x="-20" y="8" width="40" height="7" rx="3" fill="#F5DC9C"/><circle cx="-6" cy="-2" r="6" fill="#FF7A2F"/><circle cx="12" cy="-5" r="5" fill="#FFE047"/>${newFindPulse ? `<g transform="translate(22 -24)">${STAR_SVG(12, '#FFE047')}</g>` : ''}` }
  ];
  let html = '';
  buttons.forEach((b, i) => {
   const x = (i - (buttons.length - 1) / 2) * gap;
   html += `<g data-act="${b.act}" transform="translate(${x} ${by})" style="cursor:pointer">
    <circle cy="5" r="42" fill="#0B2240" opacity=".32"/>
    <circle r="42" fill="${b.bg}" stroke="${b.stroke}" stroke-width="5"/>
    <g class="${b.act === 'aquarium' && newFindPulse ? 'pulse' : ''}">${b.art}</g>
   </g>`;
  });
  bottomBarG.innerHTML = html;
 }

 function drawWhaleCamButton(v){
  if(!whaleBtnVisible){ whaleCamG.innerHTML = ''; return; }
  whaleCamG.innerHTML = `<g data-act="camera" transform="translate(${v.W / 2 - 84} ${v.H - v.cy - 178})" style="cursor:pointer">
   <g class="pulse">
    <circle cy="5" r="46" fill="#0B2240" opacity=".35"/>
    <circle r="46" fill="#FFFFFF" stroke="#FFCF33" stroke-width="6"/>
    <rect x="-22" y="-14" width="44" height="30" rx="7" fill="#34508F"/>
    <rect x="-10" y="-21" width="20" height="9" rx="3" fill="#34508F"/>
    <circle cx="0" cy="1" r="10" fill="#7CE4FF" stroke="#FFFFFF" stroke-width="3"/>
    <circle cx="14" cy="-7" r="3" fill="#FFE047"/>
   </g>
  </g>`;
 }

 function showDiscoveryBanner(id, isNew){
  bannerTimer = 2.6;
  const def = CREATURE_BY_ID[id];
  const v = ctx.view;
  const by = -v.cy + 104;
  bannerG.innerHTML = `<g data-act="banner" transform="translate(0 ${by})" style="cursor:pointer">
   <rect x="-168" y="-42" width="336" height="84" rx="42" fill="#FFFFFF" stroke="${def.rare ? '#FFD23F' : '#1E9AD6'}" stroke-width="5"/>
   <g transform="translate(-112 0) scale(.62)">${creatureSvg(id, { glow: true })}</g>
   <text x="18" y="8" text-anchor="middle" font-size="28" font-weight="800" fill="#22304F" style="font-family:inherit">${def.name}</text>
   ${isNew ? `<g transform="translate(136 -28)">${STAR_SVG(16, '#FFCF33')}</g>` : ''}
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
    <!-- Wordless illustrated ocean postcard -->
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
  sound.plop();
  ctx.say('food');
  const cols = ['#FF7A2F', '#FFCF33', '#F0507E', '#6CBF5B', '#58B6F0'];
  for(let i = 0; i < 6; i++){
   const px = wx + randRange(-55, 55);
   const py = wy + randRange(-15, 25);
   const g = ctx.G(fxWorldG, `<circle r="8" fill="${cols[i % cols.length]}" stroke="#FFFFFF" stroke-width="2"/>`, px, py);
   pellets.push({ x: px, y: py, vx: randRange(-10, 10), vy: randRange(36, 56), age: 0, g });
  }
 }

 function spawnWorldBubble(x, y, r = 10){
  const g = ctx.G(fxWorldG, `<circle r="${r}" fill="url(#odBubbleGrad)" stroke="#FFFFFF" stroke-width="2"/>`, x, y);
  g.setAttribute('pointer-events', 'none');
  bubbles.push({ x, y, vx: randRange(-14, 14), vy: randRange(-48, -82), age: 0, life: randRange(1.2, 2.4), g });
 }

 function triggerDiscover(entOrId, sx, sy){
  const id = typeof entOrId === 'string' ? entOrId : entOrId.def.id;
  const def = CREATURE_BY_ID[id];
  const isNew = markDiscovered(id);

  if(id === 'whale'){
   sound.shutter();
   sound.whaleSong();
   flashTimer = 0.25;
   photoCardTimer = 2.6;
   modalG.innerHTML = `<g data-act="closePhoto" transform="translate(0 -12) rotate(-3)" style="cursor:pointer">${whalePhotoCardSvg(1.45)}</g>`;
   ctx.burst(0, -12, ['#FFCF33', '#8FE4FF', '#FFFFFF'], 14);
   ctx.say('whale', true);
   drawBottomBar(ctx.view);
   return;
  }

  sound.scoop();
  if(isNew) ctx.later(() => sound.yay(), 180);
  ctx.say(id, true);
  showDiscoveryBanner(id, isNew);
  drawBottomBar(ctx.view);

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
   const def = CREATURE_BY_ID[hs.creatureId];
   if(hs.creatureId === 'bottle'){
    triggerDiscover('bottle', hs.x, hs.y - 30);
   }else{
    spawnEntity(def, { x: hs.x, y: hs.y - 26, found: true });
    const ent = entities[entities.length - 1];
    ent.swimmingOut = true;
    ent.vx = (hs.x < 0 ? 1 : -1) * Math.max(46, def.speed);
    ent.dir = ent.vx >= 0 ? 1 : -1;
    // Create DOM node for newly revealed creature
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
  drawBottomBar(v);
  drawWhaleCamButton(v);
 }

 draw();
 ctx.say('dive');

 /* Main animation loop */
 startLoop((dt, t) => {
  const v = ctx.view;
  const maxCam = Math.max(0, WORLD_H - v.H);

  /* Relative joystick / press-hold steering on mobile */
  if(steering && steerJoy){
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

  /* Smooth submarine steering */
  if(target){
   const dx = target.x - subX;
   const dy = target.y - subY;
   const dist = Math.hypot(dx, dy);
   if(dist > 8){
    const desiredSpeed = Math.min(265, dist * 3.1);
    const tx = (dx / dist) * desiredSpeed;
    const ty = (dy / dist) * desiredSpeed;
    subVx += (tx - subVx) * Math.min(1, dt * 6.5);
    subVy += (ty - subVy) * Math.min(1, dt * 6.5);
    if(Math.abs(dx) > 6) facing = dx >= 0 ? 1 : -1;
   }else{
    subVx *= Math.pow(0.08, dt);
    subVy *= Math.pow(0.08, dt);
    if(!steering) target = null;
   }
  }else{
   subVx *= Math.pow(0.06, dt);
   subVy *= Math.pow(0.06, dt);
  }

  subX = ctx.clamp(subX + subVx * dt, -v.W / 2 + 88, v.W / 2 - 88);
  subY = ctx.clamp(subY + subVy * dt, 100, WORLD_H - 110);
  const subSpeed = Math.hypot(subVx, subVy);

  /* Camera smoothly follows sub vertical depth */
  const desiredCam = ctx.clamp(subY - v.H * 0.44, 0, maxCam);
  camY += (desiredCam - camY) * Math.min(1, dt * 3.8);

  /* Scroll world & glow layers */
  const worldShiftY = -v.cy - camY;
  ctx.put(worldG, 0, worldShiftY);
  ctx.put(glowWorldG, 0, worldShiftY);

  /* Ocean depth gradient interpolation */
  const zoneFrac = ctx.clamp(camY / (WORLD_H - Math.max(100, v.H)), 0, 1);
  const zIdx = Math.min(2, Math.floor(zoneFrac * 3));
  const localT = zoneFrac * 3 - zIdx;
  const s0 = lerpHex(ZONES[zIdx].top, ZONES[zIdx + 1].top, localT);
  const s1 = lerpHex(ZONES[zIdx].bot, ZONES[zIdx + 1].bot, localT);
  const stop0 = document.getElementById('odOceanStop0');
  const stop1 = document.getElementById('odOceanStop1');
  if(stop0) stop0.setAttribute('stop-color', s0);
  if(stop1) stop1.setAttribute('stop-color', s1);

  /* Sunbeams fade below Sunny Reef */
  raysG.setAttribute('opacity', Math.max(0, 1 - camY / 850).toFixed(2));
  surfG.setAttribute('transform', `translate(${Math.sin(t * 0.7) * 18} 0)`);

  /* Headlight auto-on in Deep Dark */
  headlightOn = subY > 2180;
  if(headlightOn !== lastHeadlight){
   lastHeadlight = headlightOn;
   redrawSub();
   if(headlightOn) sound.headlight();
  }
  const darkAlpha = ctx.clamp((subY - 2160) / 380, 0, 0.88);
  darkOverlay.setAttribute('opacity', darkAlpha.toFixed(2));

  /* Smooth beam direction */
  const wantAngle = facing >= 0 ? 0 : 180;
  if(subSpeed > 18){
   const rawAng = Math.atan2(subVy, subVx) * 180 / Math.PI;
   beamAngle = facing >= 0 ? ctx.clamp(rawAng, -35, 35) : ctx.clamp(rawAng > 0 ? rawAng - 180 : rawAng + 180, -35, 35);
  }else{
   beamAngle *= Math.pow(0.2, dt);
  }
  beamCone.setAttribute('opacity', headlightOn ? '0.92' : '0');
  beamCone.setAttribute('transform', `rotate(${(facing >= 0 ? beamAngle : -beamAngle).toFixed(1)} 74 -1)`);

  /* Carve stepped feathered headlight cone inside SVG mask */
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

  /* Submarine transform (keep pilot upright when facing left) */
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

  /* Update depth meter marker */
  const ms = document.getElementById('odMeterSub');
  if(ms && meterG._h){
   const my = (subY / WORLD_H) * meterG._h;
   ms.setAttribute('transform', `translate(0 ${my.toFixed(1)})`);
  }

  /* Ripple indicator */
  if(target && steering){
   const rp = 1 + 0.35 * Math.sin(t * 7);
   rippleG.setAttribute('opacity', '0.55');
   ctx.put(rippleG, target.x, target.y, rp);
  }else{
   rippleG.setAttribute('opacity', '0');
  }

  /* Motes drift */
  const inDark = camY > 1500;
  moteNodes.forEach(({ m, g }) => {
   const my = m.y - t * m.speed;
   const wy = ((my % WORLD_H) + WORLD_H) % WORLD_H;
   ctx.put(g, m.x + Math.sin(t + m.ph) * 14, wy);
   if(inDark){
    g.setAttribute('opacity', (0.28 + 0.45 * (0.5 + 0.5 * Math.sin(t * 3 + m.ph))).toFixed(2));
   }
  });

  /* Decorative jellyfish parade */
  extraJellyNodes.forEach(({ j, g }) => {
   ctx.put(g, j.x + Math.sin(t * 0.6 + j.ph) * 28, j.y + Math.sin(t * 1.6 + j.ph) * 16);
  });

  /* Hiding spots wiggle slightly when occupied */
  hideSpots.forEach(hs => {
   if(!hs.opened && hs.creatureId){
    const w = Math.sin(t * 4.2 + hs.x * 0.05) * 4;
    hs.node.setAttribute('transform', `translate(${hs.x} ${hs.y}) rotate(${w.toFixed(1)})`);
    if(hs.sparkle){
     ctx.put(hs.sparkle, hs.x + 28, hs.y - 26 + Math.sin(t * 3) * 5, 0.8 + 0.25 * Math.sin(t * 5));
    }
    if(Math.hypot(subX - hs.x, subY - hs.y) < 105){
     openHideSpot(hs);
    }
   }
  });

  /* Update food pellets */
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

  /* Update floating world bubbles */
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

  /* Update bubble scoop flying animations */
  for(let i = scoops.length - 1; i >= 0; i--){
   const sc = scoops[i];
   sc.t += dt;
   const u = Math.min(1, sc.t / sc.dur);
   const ease = 1 - Math.pow(1 - u, 3);
   const x = sc.x0 + (sc.x1 - sc.x0) * ease + Math.sin(u * 6.28) * 32;
   const y = sc.y0 + (sc.y1 - sc.y0) * ease - Math.sin(u * Math.PI) * 70;
   const s = u < 0.3 ? 0.45 + (u / 0.3) * 0.7 : 1.15 - (u - 0.3) * 0.85;
   ctx.put(sc.g, x, y, s);
   if(u >= 1){
    sc.g.remove();
    scoops.splice(i, 1);
   }
  }

  /* Update creatures & discovery mechanics */
  let nearWhale = false;
  entities.forEach(ent => {
   const def = ent.def;
   const distSub = Math.hypot(ent.x - subX, ent.y - subY);

   /* Octopus color cycling */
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

   /* Food-loving creatures swim toward nearby pellets */
   if(def.mech === 'food' && pellets.length > 0 && !ent.found){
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
      sound.munch();
      ent.found = true;
      triggerDiscover(ent, ent.x, ent.y);
     }
    }
   }else if(def.mech === 'still' && !ent.found){
    /* Shy creatures gently scoot away if rushed, approach when sub holds still nearby */
    if(distSub < 250){
     if(subSpeed > 75){
      const awayX = ent.x - subX;
      ent.vx = (awayX >= 0 ? 1 : -1) * Math.max(def.speed * 1.4, 60);
      ent.stillProg = Math.max(0, ent.stillProg - dt * 0.8);
     }else if(subSpeed < 42){
      ent.stillProg = Math.min(1, ent.stillProg + dt * 0.82);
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
    /* Check if creature is inside submarine headlight cone */
    const rad = (wantAngle + beamAngle) * Math.PI / 180;
    const dx = ent.x - subX;
    const dy = ent.y - subY;
    const dot = (dx * Math.cos(rad) + dy * Math.sin(rad)) / Math.max(1, distSub);
    const inBeam = headlightOn && distSub < 380 && dot > 0.72;
    if(inBeam){
     ent.litProg = Math.min(1, ent.litProg + dt * 1.45);
     if(ent.litProg >= 1 && !ent.found){
      ent.found = true;
      triggerDiscover(ent, ent.x, ent.y);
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
   }else if(def.id === 'whale'){
    if(distSub < 290 && Math.abs(ent.y - camY - v.H / 2) < v.H * 0.6){
     nearWhale = true;
    }
   }

   /* Normal drifting patrol */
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

   /* Subtle hint icons near submarine */
   if(ent.hintNode && ent.hintNode.firstChild){
    const showHint = !ent.found && distSub < 260 && (def.mech === 'food' || def.mech === 'still');
    ent.hintNode.firstChild.setAttribute('opacity', showHint ? (0.65 + 0.3 * Math.sin(t * 5)).toFixed(2) : '0');
    ent.hintNode.setAttribute('transform', `translate(0 ${(-56 + Math.sin(t * 4) * 4).toFixed(1)}) scale(${faceX} 1)`);
   }
  });

  /* Toggle whale camera button */
  if(nearWhale !== whaleBtnVisible){
   whaleBtnVisible = nearWhale;
   drawWhaleCamButton(v);
  }

  /* Transient timers */
  if(bannerTimer > 0){
   bannerTimer -= dt;
   if(bannerTimer <= 0) bannerG.innerHTML = '';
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

 ctx.setScreen({
  say: 'dive',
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
    enterBook('dive');
    return;
   }
   if(act === 'aquarium'){
    sound.splash();
    newFindPulse = false;
    enterAquarium();
    return;
   }
   if(act === 'camera'){
    const whale = entities.find(e => e.def.id === 'whale');
    if(whale) triggerDiscover(whale, whale.x, whale.y);
    return;
   }
   if(act === 'zone'){
    const zid = actEl.getAttribute('data-zone');
    const z = ZONES.find(zz => zz.id === zid);
    if(z){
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
    if(cid === 'whale'){
     triggerDiscover(ent, ent.x, ent.y);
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
     ctx.say(cid, true);
     return;
    }
   }

   /* Ignore steering taps on HUD band */
   if(p.y < -ctx.view.cy + 88) return;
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
      `<circle cx="${steerJoy.x0.toFixed(1)}" cy="${steerJoy.y0.toFixed(1)}" r="54" fill="#FFFFFF" fill-opacity=".14" stroke="#FFFFFF" stroke-opacity=".5" stroke-width="3"/>` +
      `<circle cx="${tx.toFixed(1)}" cy="${ty.toFixed(1)}" r="22" fill="#8FE4FF" fill-opacity=".55" stroke="#FFFFFF" stroke-width="3"/>`;
    }
    return;
   }
   let wy = p.y - (-v.cy - camY);
   /* Gently nudge deeper/shallower when holding near bottom/top edge */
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
 });

 if(token !== sceneToken) return;
 ctx.idle();
}

/* ===== SCENE: Her Aquarium ===== */
function enterAquarium(){
 sceneToken++;
 stopLoop();
 ctx.clearAll();
 ctx.layers.tray.innerHTML = '';
 ctx.layers.cust.innerHTML = '';
 ctx.layers.stage.innerHTML = '';
 ctx.drawPips(null, 0);
 ctx.setNav('dashboard', ctx.goDashboard);
 newFindPulse = false;

 let showDecorTray = false;
 let lightIdx = Math.max(0, LIGHTS.findIndex(l => l.id === state.light));
 let dragFish = null;
 let dragDecor = null;
 let dragStart = null;
 let dragMoved = 0;
 let lastSayAt = 0;
 let bottleOpen = false;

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
 const modalG = ctx.G(stage, '');

 /* Active tank lights gradient */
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

 /* Fish instances for discovered swimming creatures */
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

 /* Ambient tappable rising bubbles (toddler favorite!) */
 const aqBubbles = [];
 function spawnAqBubble(x, y, r = 18){
  const g = ctx.G(fxTankG, `<circle data-act="bubble" r="${r}" fill="url(#odBubbleGrad)" stroke="#FFFFFF" stroke-width="2.5" style="cursor:pointer"/>`, x, y);
  const b = { x, y, r, vy: ctx.rnd(-48, -76), ph: Math.random() * 6.28, g, age: 0 };
  g.setAttribute('data-idx', String(aqBubbles.length));
  g.bubble = b;
  aqBubbles.push(b);
 }

 const aqFood = [];
 function sprinkleFood(){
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

 /* Decorations state */
 const chestOpen = {};
 function renderDecorations(){
  const v = ctx.view;
  const sandY = v.H - v.cy - 134;
  decorG.innerHTML = '';
  state.decorations.forEach(d => {
   const isOpen = !!chestOpen[d.id];
   const g = ctx.G(decorG, `<g data-act="decor" data-id="${d.id}" style="cursor:pointer">${decorSvg(d.type, isOpen)}</g>`, d.x, sandY);
   d.node = g;
  });
  if(state.discovered.bottle){
   ctx.G(decorG, `<g data-act="bottle" transform="scale(.78)" style="cursor:pointer">${creatureSvg('bottle', { glow: true })}</g>`, -Math.min(310, v.W * 0.35), sandY - 12);
  }
 }

 function renderWallProps(v){
  wallPropG.innerHTML = '';
  if(state.discovered.whale){
   ctx.G(wallPropG, `<g data-act="whalePhoto" style="cursor:pointer">${whalePhotoCardSvg(0.72)}</g>`, Math.min(260, v.W * 0.28), -v.cy + 168);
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

  /* Decoration picker drawer */
  if(!showDecorTray){
   trayG.innerHTML = '';
   return;
  }
  const ty = by - 98;
  const items = DECOR_TYPES.concat(['clear']);
  const tGap = Math.min(76, (v.W - 80) / items.length);
  const barW = items.length * tGap + 24;
  let th = `<rect x="${-barW / 2}" y="${ty - 38}" width="${barW}" height="76" rx="38" fill="#0B2240" fill-opacity=".68" stroke="#FFFFFF" stroke-opacity=".6" stroke-width="3"/>`;
  items.forEach((type, i) => {
   const tx = (i - (items.length - 1) / 2) * tGap;
   const art = type === 'clear'
    ? `<circle r="24" fill="#C94242"/><path d="M-9 -9L9 9M9 -9L-9 9" stroke="#fff" stroke-width="4.5" stroke-linecap="round"/>`
    : `<g transform="translate(0 18) scale(${type === 'castle' ? 0.3 : type === 'plant_kelp' ? 0.34 : 0.42})">${decorSvg(type, false)}</g>`;
   th += `<g data-act="addDecor" data-type="${type}" transform="translate(${tx} ${ty})" style="cursor:pointer">
    <circle r="30" fill="#FFFFFF" fill-opacity=".92"/>
    ${art}
   </g>`;
  });
  trayG.innerHTML = th;
 }

 function showBottleModal(){
  bottleOpen = true;
  const v = ctx.view;
  modalG.innerHTML = `<g data-act="closeBottle" style="cursor:pointer">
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

 function doFishTrick(ent){
  ent.trickT = 1.0;
  if(ent.def.id === 'octopus'){
   ent.octoIdx = (ent.octoIdx + 1) % OCTO_COLORS.length;
   ent.artNode.innerHTML = `<g data-act="fish" data-id="octopus" style="cursor:pointer">${creatureSvg('octopus', { scale: ent.def.scale, tint: OCTO_COLORS[ent.octoIdx] })}</g>`;
  }
  sound.bubble(ent.def.glows ? 1.6 : 1.15);
  ctx.burst(ent.x, ent.y, [ent.def.color, '#FFFFFF', '#FFE047'], 8);
  for(let i = 0; i < 3; i++) spawnAqBubble(ent.x + ctx.rnd(-20, 20), ent.y - 12, ctx.rnd(8, 16));
  if(Date.now() - lastSayAt > 900){
   lastSayAt = Date.now();
   ctx.say(ent.def.id, true);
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

 /* Main aquarium loop */
 startLoop((dt, t) => {
  const v = ctx.view;
  const topY = -v.cy + 130;
  const botY = v.H - v.cy - 172;
  const minX = -v.W / 2 + 78;
  const maxX = v.W / 2 - 78;

  /* Food pellets sink and draw hungry fish */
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

  /* Update bubbles */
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

  /* Update swimming creatures */
  fishNodes.forEach(ent => {
   if(dragFish === ent){
    const w = Math.sin(t * 22) * 8;
    ent.node.setAttribute('transform', `translate(${ent.x.toFixed(1)} ${ent.y.toFixed(1)}) rotate(${w.toFixed(1)}) scale(1.12)`);
    return;
   }
   /* Seek food pellets if any */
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
      sound.munch();
      ent.trickT = 0.65;
      ctx.burst(ent.x, ent.y - 20, ['#FF5E89', '#FFE047', '#FFFFFF'], 5);
     }
    }
   }

   ent.x += ent.vx * dt;
   ent.y += ent.vy * dt + Math.sin(t * 1.6 + ent.phase) * 12 * dt;
   if(ent.x < minX){ ent.x = minX; ent.vx = Math.abs(ent.vx || 30); ent.dir = 1; }
   if(ent.x > maxX){ ent.x = maxX; ent.vx = -Math.abs(ent.vx || 30); ent.dir = -1; }
   ent.y = ctx.clamp(ent.y, topY, botY);
   ent.vy *= Math.pow(0.3, dt);

   /* Gentle return to cruise speed after feeding */
   const cruise = Math.max(20, ent.def.speed * 0.58);
   if(Math.abs(ent.vx) > cruise * 1.4){
    ent.vx *= Math.pow(0.35, dt);
   }

   let rot = 0;
   let sMul = 1;
   let dyTrick = 0;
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
 });

 ctx.setScreen({
  say: 'aquarium',
  down(p, id, t){
   const actEl = getAct(t);
   const act = actEl && actEl.getAttribute('data-act');

   if(act === 'closeBottle'){
    bottleOpen = false;
    modalG.innerHTML = '';
    sound.pop();
    return;
   }
   if(act === 'dive'){
    sound.splash();
    enterDive();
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
    enterBook('aquarium');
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
    const x = ctx.rnd(-Math.min(280, ctx.view.W * 0.34), Math.min(280, ctx.view.W * 0.34));
    state.decorations.push({ id: 'd_' + (nextDecorId++), type, x });
    saveState(state);
    sound.pop();
    ctx.burst(x, ctx.view.H - ctx.view.cy - 160, ['#FFCF33', '#FFFFFF', '#6CBF5B'], 9);
    renderDecorations();
    return;
   }
   if(act === 'whalePhoto'){
    sound.whaleSong();
    ctx.say('whale', true);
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
    const bNode = actEl;
    const idx = aqBubbles.findIndex(b => b.g === bNode || (b.g && b.g.contains && b.g.contains(bNode)));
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

   /* Tapping empty water pops up a fun rising bubble (2-year-old delight!) */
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
    if(dragMoved < 16 && d.type === 'chest'){
     chestOpen[d.id] = !chestOpen[d.id];
     sound.chest();
     renderDecorations();
     if(chestOpen[d.id]){
      ctx.burst(d.x, ctx.view.H - ctx.view.cy - 180, ['#FFD84D', '#FFF080', '#FFFFFF'], 12);
     }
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

/* ===== SCENE: The Picture Book ===== */
function enterBook(returnTo = 'dive'){
 sceneToken++;
 stopLoop();
 ctx.clearAll();
 ctx.layers.tray.innerHTML = '';
 ctx.layers.cust.innerHTML = '';
 ctx.layers.stage.innerHTML = '';
 ctx.drawPips(null, 0);
 ctx.setNav('dashboard', ctx.goDashboard);
 ctx.setTheme('#D9EDF7');

 ctx.setBackdrop((v, l) => {
  l.wall.innerHTML = `<rect x="${-v.W / 2 - 4}" y="${-v.cy - 4}" width="${v.W + 8}" height="${v.H + 8}" fill="#489CC4"/>`;
  l.counter.innerHTML = '';
 });

 let cardRefs = {};

 function draw(){
  const v = ctx.view;
  const stage = ctx.layers.stage;
  stage.innerHTML = '';
  cardRefs = {};

  const top = -v.cy;
  const bot = v.H - v.cy;
  const bookW = Math.min(v.W - 44, 860);
  const bookH = Math.min(bot - top - 165, 680);
  const bookY = top + 104 + bookH / 2;

  /* Book cover & pages */
  ctx.G(
   stage,
   `<rect x="${-bookW / 2 - 12}" y="${-bookH / 2 + 6}" width="${bookW + 24}" height="${bookH + 12}" rx="28" fill="#1C4E73" opacity=".45"/>
    <rect x="${-bookW / 2 - 10}" y="${-bookH / 2 - 10}" width="${bookW + 20}" height="${bookH + 20}" rx="26" fill="#2A74A3" stroke="#FFFFFF" stroke-width="4"/>
    <rect x="${-bookW / 2}" y="${-bookH / 2}" width="${bookW}" height="${bookH}" rx="20" fill="url(#odBookPage)"/>`,
   0,
   bookY
  );

  /* Header counter pill */
  const foundN = discoveredMainCount();
  ctx.G(
   stage,
   `<rect x="-92" y="-26" width="184" height="52" rx="26" fill="#FFFFFF" stroke="#FFCF33" stroke-width="4"/>
    <g transform="translate(-52 0)">${STAR_SVG(15, '#FFCF33')}</g>
    <text x="16" y="10" text-anchor="middle" font-size="28" font-weight="800" fill="#22304F" style="font-family:inherit">${foundN} / 12</text>`,
   0,
   top + 48
  );

  /* 4 Depth rows with 3 creature slots each */
  const padX = 28;
  const padY = 26;
  const rowH = (bookH - padY * 2 - 86) / 4;
  const badgeW = 54;
  const gridW = bookW - padX * 2 - badgeW - 14;
  const cellW = gridW / 3;
  const cardScale = Math.min(1, (rowH - 12) / 96, (cellW - 14) / 150);

  ZONES.forEach((z, zi) => {
   const ry = bookY - bookH / 2 + padY + rowH * (zi + 0.5);
   const bx = -bookW / 2 + padX + badgeW / 2;
   ctx.G(
    stage,
    `<circle r="22" fill="${z.color}" stroke="#FFFFFF" stroke-width="3"/>
     ${zoneIconSvg(z.icon, 11)}`,
    bx,
    ry
   );

   const zCreatures = MAIN_CREATURES.filter(c => c.zone === z.id);
   zCreatures.forEach((def, ci) => {
    const cx = -bookW / 2 + padX + badgeW + 14 + cellW * (ci + 0.5);
    const found = !!state.discovered[def.id];
    const isWhale = def.id === 'whale';
    const w = cellW - 14;
    const h = rowH - 12;
    const artHtml = found
     ? (isWhale
        ? whalePhotoCardSvg(cardScale * 0.42)
        : `<g transform="scale(${(cardScale * 0.72).toFixed(2)})">${creatureSvg(def.id, { glow: true })}</g>`)
     : `<g filter="url(#odSil)" transform="scale(${(cardScale * 0.68).toFixed(2)})">${creatureSvg(def.id, { glow: false })}</g>`;

    const node = ctx.G(
     stage,
     `<g data-act="card" data-id="${def.id}" style="cursor:pointer">
      <rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="16" fill="${found ? '#FFFFFF' : '#E6DFCE'}" stroke="${found ? z.color : '#C9BFAA'}" stroke-width="3.5"/>
      ${artHtml}
      ${found ? `<g transform="translate(${w / 2 - 14} ${-h / 2 + 14})">${STAR_SVG(10, '#FFCF33')}</g>` : ''}
     </g>`,
     cx,
     ry
    );
    cardRefs[def.id] = node;
   });
  });

  /* Rare Surprises row at the bottom of the book */
  const rareY = bookY + bookH / 2 - 48;
  ctx.G(stage, `<line x1="${-bookW / 2 + 30}" y1="${rareY - 38}" x2="${bookW / 2 - 30}" y2="${rareY - 38}" stroke="#DED3B8" stroke-width="3" stroke-dasharray="8 8"/>`);
  RARE_CREATURES.forEach((def, ri) => {
   const rx = (ri === 0 ? -1 : 1) * Math.min(130, bookW * 0.22);
   const found = !!state.discovered[def.id];
   const rw = Math.min(180, bookW * 0.36);
   const rh = 62;
   const artHtml = found
    ? `<g transform="scale(.56)">${creatureSvg(def.id, { glow: true })}</g>`
    : `<g filter="url(#odSil)" transform="scale(.54)">${creatureSvg(def.id, { glow: false })}</g>`;
   const node = ctx.G(
    stage,
    `<g data-act="card" data-id="${def.id}" style="cursor:pointer">
     <rect x="${-rw / 2}" y="${-rh / 2}" width="${rw}" height="${rh}" rx="16" fill="${found ? '#FFF9DC' : '#E6DFCE'}" stroke="${found ? '#FFD23F' : '#C9BFAA'}" stroke-width="3.5"/>
     ${artHtml}
     <g transform="translate(${-rw / 2 + 20} 0)">${STAR_SVG(10, found ? '#FFD23F' : '#C2B79E')}</g>
    </g>`,
    rx,
    rareY
   );
   cardRefs[def.id] = node;
  });

  /* Back button at bottom center */
  const by = bot - 48;
  ctx.G(
   stage,
   `<g data-act="back" transform="translate(0 ${by})" style="cursor:pointer">
    <rect x="-86" y="-32" width="172" height="64" rx="32" fill="#FFFFFF" stroke="#1E9AD6" stroke-width="5"/>
    <path d="M-28 0H26M-10 -14L-28 0L-10 14" fill="none" stroke="#1E9AD6" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>
   </g>`
  );
 }

 draw();
 ctx.say('book');

 ctx.setScreen({
  say: 'book',
  down(p, id, t){
   const actEl = getAct(t);
   const act = actEl && actEl.getAttribute('data-act');
   if(act === 'back'){
    sound.pop();
    if(returnTo === 'aquarium') enterAquarium();
    else enterDive();
    return;
   }
   if(act === 'card'){
    const cid = actEl.getAttribute('data-id');
    const def = CREATURE_BY_ID[cid];
    const node = cardRefs[cid];
    if(!def) return;
    if(state.discovered[cid]){
     sound.ding();
     ctx.say(cid, true);
     if(node){
      ctx.burst(node.p.x, node.p.y, ['#FFCF33', '#8FE4FF', def.color], 10);
      ctx.tween(320, u => {
       const s = 1 + Math.sin(u * Math.PI) * 0.16;
       ctx.put(node, node.p.x, node.p.y, s);
      }, () => ctx.put(node, node.p.x, node.p.y, 1));
     }
    }else{
     sound.mystery();
     const z = ZONES.find(zz => zz.id === def.zone) || ZONES[0];
     ctx.say(z.hint, true);
     if(node){
      const bx = node.p.x;
      const by = node.p.y;
      ctx.tween(300, u => {
       const dx = Math.sin(u * Math.PI * 4) * 8 * (1 - u);
       ctx.put(node, bx + dx, by, 1);
      }, () => ctx.put(node, bx, by, 1));
     }
    }
   }
  },
  layout: draw,
  hint: () => null
 });

 ctx.idle();
}

/* ===== Mount / Unmount ===== */
function mount(c){
 ctx = c;
 state = loadState();
 sound = sfx();
 ctx.setDefs(GAME_DEFS);
 enterDive();
}

function unmount(){
 stopLoop();
 ctx = null;
 state = null;
 sound = null;
}

/* Read-only art helpers for the Home Treasure Box */
Playroom.oceanArt = {
 defs: `
<radialGradient id="odGoldGlow" cx="50%" cy="50%" r="50%">
 <stop offset="0%" stop-color="#FFF199" stop-opacity=".85"/>
 <stop offset="60%" stop-color="#FFD23F" stop-opacity=".28"/>
 <stop offset="100%" stop-color="#FFD23F" stop-opacity="0"/>
</radialGradient>
<radialGradient id="odCyanGlow" cx="50%" cy="50%" r="50%">
 <stop offset="0%" stop-color="#87F9FF" stop-opacity=".85"/>
 <stop offset="55%" stop-color="#30C8FF" stop-opacity=".25"/>
 <stop offset="100%" stop-color="#30C8FF" stop-opacity="0"/>
</radialGradient>
<radialGradient id="odPinkGlow" cx="50%" cy="50%" r="50%">
 <stop offset="0%" stop-color="#FFD0F2" stop-opacity=".82"/>
 <stop offset="60%" stop-color="#F57AC9" stop-opacity=".22"/>
 <stop offset="100%" stop-color="#F57AC9" stop-opacity="0"/>
</radialGradient>
<filter id="odSil">
 <feColorMatrix type="matrix" values="0 0 0 0 0.14  0 0 0 0 0.29  0 0 0 0 0.48  0 0 0 0.42 0"/>
</filter>
<clipPath id="odPhotoClip">
 <rect x="-66" y="-48" width="132" height="92" rx="8"/>
</clipPath>`,
 creatureSvg,
 whalePhotoCardSvg,
 creatures: CREATURES
};

Playroom.register({
 id: 'ocean-dive',
 title: 'Ocean Dive',
 bg: '#156699',
 themeColor: '#1978B0',
 cardBg: '#BFEFFF',
 cardAccent: '#1E9AD6',
 iconSvg: CARD_ICON_SVG,
 lines: LINES,
 mount,
 unmount
});
})();
