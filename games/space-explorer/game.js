(function(){
'use strict';

const Playroom = window.Playroom = window.Playroom || {};

/* ===== Spoken prompts (auto-prefixed with 'space-explorer:') ===== */
const LINES = {
 home: 'Fly the rocket to a planet!',
 moon: 'On the Moon, you can jump super high!',
 mars: 'Mars is the red planet! Drive the rover to dig!',
 jupiter: 'Jupiter is the biggest planet! Swirl the giant storm!',
 saturn: 'Saturn has sparkly icy rings! Slide around!',
 neptune: 'Neptune has the fastest wind! Fly the kite!',
 earth: 'Earth is our home! Spin it from day to night!',
 builder: 'Build your own silly planet!',
 sticker: 'Yay! You got a new sticker!',
 bunny: 'Bunny is flying the rocket!',
 frog: 'Frog is flying the rocket!',
 alien: 'Beep boop! A silly space alien!'
};

const PLANET_IDS = ['moon', 'mars', 'jupiter', 'saturn', 'neptune', 'earth'];
const STORAGE_KEY = 'se-state-v1';

/* ===== Builder palettes & options ===== */
const BUILD_COLORS = [
 { id: 'berry', fill: '#F0507E', dark: '#C43260', light: '#FF8FB0' },
 { id: 'mango', fill: '#FF9A3C', dark: '#D9731A', light: '#FFC98A' },
 { id: 'lemon', fill: '#FFD93D', dark: '#D9AD14', light: '#FFF099' },
 { id: 'mint', fill: '#57D1A4', dark: '#309E77', light: '#A2F0D3' },
 { id: 'sky', fill: '#52B4FF', dark: '#2982CC', light: '#A8DAFF' },
 { id: 'grape', fill: '#A471F5', dark: '#7743C9', light: '#D1B5FF' }
];
const BUILD_PATTERNS = ['plain', 'spots', 'stripes', 'swirls', 'hearts'];
const BUILD_RINGS = ['none', 'gold', 'rainbow', 'ice', 'stars'];
const ALIEN_TYPES = ['blob', 'cyclops', 'antenna', 'star', 'octo'];

const DEFAULT_CUSTOM = {
 color: 'grape',
 pattern: 'spots',
 ring: 'rainbow',
 aliens: [
  { type: 'blob', x: -34, y: -22 },
  { type: 'antenna', x: 38, y: -62 }
 ]
};

const colorById = id => BUILD_COLORS.find(c => c.id === id) || BUILD_COLORS[0];

/* ===== Persistence ===== */
function freshState(){
 return {
  pilot: 'bunny',
  stickers: { moon: false, mars: false, jupiter: false, saturn: false, neptune: false, earth: false },
  customEdited: false,
  custom: {
   color: DEFAULT_CUSTOM.color,
   pattern: DEFAULT_CUSTOM.pattern,
   ring: DEFAULT_CUSTOM.ring,
   aliens: DEFAULT_CUSTOM.aliens.map(a => ({ type: a.type, x: a.x, y: a.y }))
  }
 };
}

function loadState(){
 const base = freshState();
 try{
  const raw = localStorage.getItem(STORAGE_KEY);
  if(!raw) return base;
  const parsed = JSON.parse(raw);
  if(parsed && (parsed.pilot === 'bunny' || parsed.pilot === 'frog')) base.pilot = parsed.pilot;
  if(parsed && parsed.customEdited) base.customEdited = true;
  if(parsed && parsed.stickers && typeof parsed.stickers === 'object'){
   for(const id of PLANET_IDS){
    if(parsed.stickers[id]) base.stickers[id] = true;
   }
  }
  if(parsed && parsed.custom && typeof parsed.custom === 'object'){
   const c = parsed.custom;
   if(BUILD_COLORS.some(x => x.id === c.color)) base.custom.color = c.color;
   if(BUILD_PATTERNS.includes(c.pattern)) base.custom.pattern = c.pattern;
   if(BUILD_RINGS.includes(c.ring)) base.custom.ring = c.ring;
   if(Array.isArray(c.aliens)){
    base.custom.aliens = c.aliens
     .filter(a => a && ALIEN_TYPES.includes(a.type) && Number.isFinite(a.x) && Number.isFinite(a.y))
     .slice(0, 10)
     .map(a => ({ type: a.type, x: a.x, y: a.y }));
   }
  }
 }catch(e){}
 return base;
}

function saveState(st){
 try{ localStorage.setItem(STORAGE_KEY, JSON.stringify(st)); }catch(e){}
}

/* ===== Space audio helpers ===== */
function sfx(){
 const a = Playroom.audio;
 const tone = a ? a.tone : () => {};
 const noise = a ? a.noise : () => {};
 const snd = a ? a.snd : {};
 return {
  pop: () => snd.pop && snd.pop(),
  plop: () => snd.plop && snd.plop(),
  yay: () => snd.yay && snd.yay(),
  whoosh: () => {
   noise(.42, 650, .14);
   tone(260, .38, 'sine', .12, 0, 620);
  },
  boingSlow: () => {
   tone(175, .52, 'sine', .2, 0, 470);
   tone(350, .32, 'triangle', .08, .08, 600);
  },
  dig: () => {
   noise(.18, 420, .2);
   tone(310, .14, 'triangle', .16, .08, 440);
   tone(523, .22, 'sine', .16, .18, 784);
  },
  swirl: (pitch = 1) => {
   const f = 320 * Math.max(.7, Math.min(2.2, pitch));
   tone(f, .18, 'sine', .1, 0, f * 1.35);
  },
  slide: (i = 0) => {
   const notes = [523, 587, 659, 784, 880, 1047, 1175];
   const f = notes[i % notes.length];
   tone(f, .28, 'sine', .16, 0, f * 1.03);
   tone(f * 2, .16, 'triangle', .06);
  },
  wind: () => {
   noise(.45, 1650, .12);
   tone(620, .22, 'sine', .07, .04, 940);
  },
  chimeDay: () => {
   tone(523, .3, 'triangle', .15, 0);
   tone(659, .3, 'triangle', .15, .09);
   tone(784, .4, 'sine', .16, .18);
  },
  chimeNight: () => {
   tone(587, .38, 'sine', .14, 0);
   tone(440, .42, 'sine', .14, .11);
   tone(330, .5, 'sine', .12, .22);
  },
  alien: () => {
   tone(480, .1, 'square', .06, 0, 920);
   tone(760, .12, 'sine', .12, .08, 520);
   tone(620, .14, 'triangle', .1, .18, 1080);
  }
 };
}

/* ===== Shared SVG Defs ===== */
const GAME_DEFS = `
<radialGradient id="seSpaceBg" cx="35%" cy="42%" r="80%">
 <stop offset="0%" stop-color="#293978"/>
 <stop offset="55%" stop-color="#19224D"/>
 <stop offset="100%" stop-color="#0F1433"/>
</radialGradient>
<radialGradient id="seSunGlow" cx="50%" cy="50%" r="50%">
 <stop offset="0%" stop-color="#FFE680" stop-opacity=".95"/>
 <stop offset="55%" stop-color="#FFB347" stop-opacity=".35"/>
 <stop offset="100%" stop-color="#FF9A3C" stop-opacity="0"/>
</radialGradient>
<radialGradient id="seGlowWhite" cx="50%" cy="50%" r="50%">
 <stop offset="0%" stop-color="#FFFFFF" stop-opacity=".8"/>
 <stop offset="100%" stop-color="#FFFFFF" stop-opacity="0"/>
</radialGradient>
<linearGradient id="seRainbow" x1="0" y1="0" x2="1" y2="0">
 <stop offset="0%" stop-color="#FF5E7E"/>
 <stop offset="25%" stop-color="#FFB84D"/>
 <stop offset="50%" stop-color="#FFE761"/>
 <stop offset="75%" stop-color="#5CE1A8"/>
 <stop offset="100%" stop-color="#69B4FF"/>
</linearGradient>
<linearGradient id="seJupiterGrad" x1="0" y1="0" x2="0" y2="1">
 <stop offset="0%" stop-color="#D99B6C"/>
 <stop offset="20%" stop-color="#F6DFB8"/>
 <stop offset="40%" stop-color="#D97B4A"/>
 <stop offset="60%" stop-color="#F5CE99"/>
 <stop offset="80%" stop-color="#C97045"/>
 <stop offset="100%" stop-color="#E7BA8D"/>
</linearGradient>
<linearGradient id="seSaturnGrad" x1="0" y1="0" x2="0" y2="1">
 <stop offset="0%" stop-color="#EBD196"/>
 <stop offset="45%" stop-color="#F8E7B9"/>
 <stop offset="100%" stop-color="#D1AB63"/>
</linearGradient>
<linearGradient id="seMarsSky" x1="0" y1="0" x2="0" y2="1">
 <stop offset="0%" stop-color="#5C365A"/>
 <stop offset="45%" stop-color="#C46A5A"/>
 <stop offset="100%" stop-color="#F4B082"/>
</linearGradient>
<linearGradient id="seNeptuneSky" x1="0" y1="0" x2="0" y2="1">
 <stop offset="0%" stop-color="#14235E"/>
 <stop offset="55%" stop-color="#2255A6"/>
 <stop offset="100%" stop-color="#48A3E0"/>
</linearGradient>
<linearGradient id="seMoonSky" x1="0" y1="0" x2="0" y2="1">
 <stop offset="0%" stop-color="#0E1436"/>
 <stop offset="65%" stop-color="#1D2758"/>
 <stop offset="100%" stop-color="#2E3D75"/>
</linearGradient>
<clipPath id="seEarthClip"><circle cx="0" cy="0" r="175"/></clipPath>
<clipPath id="seJupiterClip"><circle cx="0" cy="0" r="245"/></clipPath>
<clipPath id="seBuildClip"><circle cx="0" cy="0" r="136"/></clipPath>
<clipPath id="seIconBuildClip"><circle cx="0" cy="0" r="46"/></clipPath>`;

/* ===== Reusable SVG Art ===== */
const STAR_SHAPE = (r = 12, fill = '#FFCF33') =>
 `<path d="M0 ${-r}l${(r * .29).toFixed(1)} ${(r * .61).toFixed(1)} ${(r * .67).toFixed(1)} ${(r * .09).toFixed(1)} ${(-r * .49).toFixed(1)} ${(r * .47).toFixed(1)} ${(r * .12).toFixed(1)} ${(r * .66).toFixed(1)} ${(-r * .59).toFixed(1)} ${(-r * .32).toFixed(1)} ${(-r * .59).toFixed(1)} ${(r * .32).toFixed(1)} ${(r * .12).toFixed(1)} ${(-r * .66).toFixed(1)} ${(-r * .49).toFixed(1)} ${(-r * .47).toFixed(1)} ${(r * .67).toFixed(1)} ${(-r * .09).toFixed(1)}z" fill="${fill}"/>`;

function pilotHeadSvg(pilot, scale = 1){
 const ch = Playroom.characters && Playroom.characters[pilot];
 if(ch && ch.render){
  return `<g transform="scale(${scale}) translate(0 78)">${ch.render(false)}</g>`;
 }
 // Simple fallback head if characters helper isn't present
 if(pilot === 'frog'){
  return `<g transform="scale(${scale})"><circle cx="-18" cy="-24" r="12" fill="#6CBF5B"/><circle cx="18" cy="-24" r="12" fill="#6CBF5B"/><ellipse rx="32" ry="26" fill="#6CBF5B"/><circle cx="-12" cy="-6" r="4" fill="#2B2440"/><circle cx="12" cy="-6" r="4" fill="#2B2440"/></g>`;
 }
 return `<g transform="scale(${scale})"><ellipse cx="-18" cy="-26" rx="9" ry="18" fill="#F4EFF7"/><ellipse cx="18" cy="-26" rx="9" ry="18" fill="#F4EFF7"/><ellipse rx="30" ry="26" fill="#F4EFF7"/><circle cx="-11" cy="-4" r="4" fill="#2B2440"/><circle cx="11" cy="-4" r="4" fill="#2B2440"/></g>`;
}

function pilotSpaceSvg(pilot, s = 1){
 const ch = Playroom.characters && Playroom.characters[pilot];
 const suitColor = pilot === 'frog' ? '#FFCE3A' : '#FF79A8';
 const bodyColor = pilot === 'frog' ? '#6CBF5B' : '#F4EFF7';
 const head = ch ? `<g transform="translate(0 -12) scale(.56)">${ch.render(false)}</g>` : pilotHeadSvg(pilot, .7);
 return `<g transform="scale(${s})">
  <rect x="-28" y="-34" width="56" height="44" rx="18" fill="#E3EDF7" stroke="#9DB3CC" stroke-width="4"/>
  <path d="M-24 2Q-28 52 0 54T24 2z" fill="#fff" stroke="#9DB3CC" stroke-width="4"/>
  <rect x="-18" y="8" width="36" height="22" rx="8" fill="${suitColor}"/>
  <circle cx="-10" cy="19" r="3.5" fill="#fff"/><circle cx="10" cy="19" r="3.5" fill="#4AD295"/>
  <rect x="-34" y="8" width="16" height="30" rx="8" fill="#fff" stroke="#9DB3CC" stroke-width="3.5" transform="rotate(18 -26 12)"/>
  <rect x="18" y="8" width="16" height="30" rx="8" fill="#fff" stroke="#9DB3CC" stroke-width="3.5" transform="rotate(-18 26 12)"/>
  <circle cx="-32" cy="36" r="8" fill="${suitColor}"/>
  <circle cx="32" cy="36" r="8" fill="${suitColor}"/>
  <rect x="-20" y="48" width="16" height="24" rx="8" fill="#fff" stroke="#9DB3CC" stroke-width="3.5"/>
  <rect x="4" y="48" width="16" height="24" rx="8" fill="#fff" stroke="#9DB3CC" stroke-width="3.5"/>
  <ellipse cx="-12" cy="70" rx="12" ry="7" fill="#5C76C9"/>
  <ellipse cx="12" cy="70" rx="12" ry="7" fill="#5C76C9"/>
  <g transform="translate(0 -12)">
   <circle cy="-36" r="56" fill="#BFE7FF" fill-opacity=".28" stroke="#D9F0FF" stroke-width="5"/>
   ${head}
   <path d="M-36 -66q12-20 30-16" stroke="#fff" stroke-width="6" fill="none" stroke-linecap="round" opacity=".7"/>
   <ellipse cy="10" rx="40" ry="12" fill="${suitColor}" stroke="#fff" stroke-width="3"/>
   <circle cx="0" cy="-36" r="56" fill="none" stroke="#fff" stroke-width="2" opacity=".45"/>
   <circle cx="0" cy="-88" r="0" fill="${bodyColor}"/>
  </g>
 </g>`;
}

function rocketSvg(pilot, s = 1, showFlame = true){
 const flame = showFlame
  ? '<g class="se-flame"><path d="M-16 56Q0 108 16 56z" fill="#FF8A2B"/><path d="M-9 56Q0 88 9 56z" fill="#FFE66D"/></g>'
  : '';
 return `<g transform="scale(${s})">
  ${flame}
  <path d="M-30 16L-54 54L-22 46z" fill="#E5432D" stroke="#B82C1B" stroke-width="3" stroke-linejoin="round"/>
  <path d="M30 16L54 54L22 46z" fill="#E5432D" stroke="#B82C1B" stroke-width="3" stroke-linejoin="round"/>
  <path d="M-24 50h48l6 10h-60z" fill="#5C76C9"/>
  <path d="M0 -84Q36 -40 30 50H-30Q-36 -40 0 -84z" fill="#F5F8FC" stroke="#8FA5C4" stroke-width="4" stroke-linejoin="round"/>
  <path d="M0 -84Q22 -56 26 -24H-26Q-22 -56 0 -84z" fill="#E5432D"/>
  <rect x="-29" y="34" width="58" height="12" rx="4" fill="#FFCF33"/>
  <circle cx="0" cy="4" r="21" fill="#3B5B99" stroke="#FFD95E" stroke-width="5"/>
  <g transform="translate(0 13) scale(.19)">${Playroom.characters && Playroom.characters[pilot] ? Playroom.characters[pilot].render(false) : ''}</g>
  <path d="M-12 -8q6-8 14-6" stroke="#fff" stroke-width="3.5" fill="none" stroke-linecap="round" opacity=".55"/>
 </g>`;
}

/* ===== Planet Mini Icons (for Map, Sticker Tray & Card) ===== */
function planetMiniSvg(id, r = 46){
 const k = r / 46;
 switch(id){
  case 'moon':
   return `<g transform="scale(${k})">
    <circle r="46" fill="#DCE2EE"/>
    <circle cx="-16" cy="-12" r="11" fill="#BFC9DC"/>
    <circle cx="18" cy="10" r="13" fill="#BFC9DC"/>
    <circle cx="12" cy="-22" r="7" fill="#BFC9DC"/>
    <circle cx="-14" cy="22" r="6" fill="#BFC9DC"/>
    <circle cx="-18" cy="-14" r="8" fill="#CFD7E6"/>
    <circle cx="16" cy="8" r="9.5" fill="#CFD7E6"/>
    <ellipse cx="-18" cy="-26" rx="10" ry="5" fill="#fff" opacity=".5" transform="rotate(-25 -18 -26)"/>
   </g>`;
  case 'mars':
   return `<g transform="scale(${k})">
    <circle r="46" fill="#E56846"/>
    <path d="M-38 -14Q-10 -24 22 -8Q36 -2 44 -10A46 46 0 0 0 -38 -14z" fill="#F08A64" opacity=".65"/>
    <ellipse cx="-14" cy="10" rx="13" ry="8" fill="#C44D31" opacity=".65"/>
    <circle cx="18" cy="18" r="8" fill="#C44D31" opacity=".6"/>
    <circle cx="16" cy="-16" r="6" fill="#C44D31" opacity=".5"/>
    <ellipse cx="-16" cy="-24" rx="10" ry="5" fill="#FFD1BD" opacity=".45" transform="rotate(-20 -16 -24)"/>
   </g>`;
  case 'jupiter':
   return `<g transform="scale(${k})">
    <circle r="46" fill="#E6BE94"/>
    <path d="M-43 -18H43M-46 -2H46M-43 16H43" stroke="#C96F46" stroke-width="9" opacity=".82"/>
    <path d="M-37 -28H37M-45 8H45" stroke="#F8E7CA" stroke-width="6" opacity=".85"/>
    <ellipse cx="14" cy="12" rx="13" ry="8" fill="#D94F3D" stroke="#F5B298" stroke-width="2.5"/>
    <circle r="46" fill="none" stroke="#B56E48" stroke-width="2" opacity=".3"/>
   </g>`;
  case 'saturn':
   return `<g transform="scale(${k})">
    <ellipse cx="0" cy="4" rx="68" ry="18" fill="none" stroke="#E5BA63" stroke-width="11" transform="rotate(-16)" opacity=".75"/>
    <circle r="38" fill="url(#seSaturnGrad)"/>
    <path d="M-36 -8H36M-38 4H38" stroke="#D1A254" stroke-width="5" opacity=".55"/>
    <path d="M-66 10A68 18 -16 0 0 66 -10" fill="none" stroke="#F5D993" stroke-width="11" stroke-linecap="round"/>
    <path d="M-56 10A58 14 -16 0 0 56 -8" fill="none" stroke="#D9A84E" stroke-width="4" opacity=".65"/>
   </g>`;
  case 'neptune':
   return `<g transform="scale(${k})">
    <circle r="46" fill="#3270D6"/>
    <path d="M-44 -14Q-10 -24 22 -8Q38 0 45 -6" fill="none" stroke="#6EC4FF" stroke-width="7" stroke-linecap="round" opacity=".7"/>
    <path d="M-42 12Q-8 22 24 6Q36 0 44 4" fill="none" stroke="#204BA1" stroke-width="8" stroke-linecap="round" opacity=".65"/>
    <ellipse cx="-14" cy="2" rx="10" ry="6" fill="#1B3C82" opacity=".65"/>
    <path d="M-24 -22Q-8 -30 8 -24" stroke="#C5ECFF" stroke-width="4" fill="none" stroke-linecap="round" opacity=".75"/>
   </g>`;
  case 'earth':
   return `<g transform="scale(${k})">
    <circle r="46" fill="#3D9BF0"/>
    <path d="M-26 -24Q-8 -34 6 -16Q12 -6 -4 2Q-18 8 -24 22Q-36 10 -34 -8z" fill="#52C46B"/>
    <path d="M10 -12Q30 -18 36 4Q32 22 14 26Q4 18 14 6z" fill="#52C46B"/>
    <ellipse cx="-10" cy="-28" rx="14" ry="5" fill="#fff" opacity=".82"/>
    <ellipse cx="18" cy="14" rx="12" ry="4.5" fill="#fff" opacity=".78"/>
   </g>`;
  default:
   return `<circle r="${r}" fill="#A471F5"/>`;
 }
}

/* ===== Silly Alien Artwork ===== */
function alienSvg(type, s = 1){
 switch(type){
  case 'blob':
   return `<g transform="scale(${s})">
    <path d="M-26 22Q-32 -20 0 -24T26 22Q14 28 0 22T-26 22z" fill="#6BE675" stroke="#309E46" stroke-width="3.5"/>
    <circle cx="-9" cy="-4" r="7" fill="#fff"/><circle cx="9" cy="-4" r="7" fill="#fff"/>
    <circle cx="-8" cy="-4" r="3.5" fill="#22304F"/><circle cx="10" cy="-4" r="3.5" fill="#22304F"/>
    <path d="M-8 10Q0 17 8 10" stroke="#22304F" stroke-width="3" fill="none" stroke-linecap="round"/>
   </g>`;
  case 'cyclops':
   return `<g transform="scale(${s})">
    <ellipse cx="0" cy="4" rx="22" ry="26" fill="#FF79B0" stroke="#C93D7A" stroke-width="3.5"/>
    <path d="M-12 -18L-18 -34M12 -18L18 -34" stroke="#C93D7A" stroke-width="4" stroke-linecap="round"/>
    <circle cx="-18" cy="-36" r="5" fill="#FFCF33"/><circle cx="18" cy="-36" r="5" fill="#FFCF33"/>
    <circle cx="0" cy="-4" r="13" fill="#fff" stroke="#C93D7A" stroke-width="2.5"/>
    <circle cx="0" cy="-4" r="6" fill="#22304F"/><circle cx="-3" cy="-7" r="2" fill="#fff"/>
    <path d="M-8 14Q0 20 8 14" stroke="#22304F" stroke-width="3" fill="none" stroke-linecap="round"/>
   </g>`;
  case 'antenna':
   return `<g transform="scale(${s})">
    <path d="M0 -18V-36" stroke="#2A80B9" stroke-width="4" stroke-linecap="round"/>
    <circle cx="0" cy="-40" r="7" fill="#FFCF33"/>
    <rect x="-22" y="-18" width="44" height="38" rx="18" fill="#5ED1FF" stroke="#2A80B9" stroke-width="3.5"/>
    <circle cx="-10" cy="-2" r="5" fill="#fff"/><circle cx="0" cy="-6" r="5" fill="#fff"/><circle cx="10" cy="-2" r="5" fill="#fff"/>
    <circle cx="-10" cy="-2" r="2.5" fill="#22304F"/><circle cx="0" cy="-6" r="2.5" fill="#22304F"/><circle cx="10" cy="-2" r="2.5" fill="#22304F"/>
    <path d="M-9 10h18" stroke="#22304F" stroke-width="3" stroke-linecap="round"/>
   </g>`;
  case 'star':
   return `<g transform="scale(${s})">
    <path d="M0 -30l8 16 18 3-13 12 3 19-16-9-16 9 3-19-13-12 18-3z" fill="#FFE047" stroke="#D99B16" stroke-width="3.5" stroke-linejoin="round"/>
    <circle cx="-7" cy="-2" r="3.8" fill="#22304F"/><circle cx="7" cy="-2" r="3.8" fill="#22304F"/>
    <circle cx="-6" cy="-3.5" r="1.3" fill="#fff"/><circle cx="8" cy="-3.5" r="1.3" fill="#fff"/>
    <path d="M-6 7Q0 12 6 7" stroke="#22304F" stroke-width="2.5" fill="none" stroke-linecap="round"/>
   </g>`;
  case 'octo':
   return `<g transform="scale(${s})">
    <path d="M-20 14Q-24 28 -14 26M-7 16Q-8 30 0 28M7 16Q8 30 14 26M20 14Q26 28 24 20" stroke="#A678F7" stroke-width="7" fill="none" stroke-linecap="round"/>
    <path d="M-22 14Q-24 -24 0 -24T22 14z" fill="#B68DFC" stroke="#7A4EC9" stroke-width="3.5"/>
    <circle cx="-8" cy="-3" r="5" fill="#22304F"/><circle cx="8" cy="-3" r="5" fill="#22304F"/>
    <circle cx="-6.5" cy="-5" r="1.8" fill="#fff"/><circle cx="9.5" cy="-5" r="1.8" fill="#fff"/>
    <ellipse cx="-14" cy="4" rx="4" ry="2.5" fill="#FF8C94" opacity=".7"/>
    <ellipse cx="14" cy="4" rx="4" ry="2.5" fill="#FF8C94" opacity=".7"/>
   </g>`;
  default:
   return `<circle r="18" fill="#6BE675"/>`;
 }
}

/* ===== Custom Planet Renderer ===== */
function renderRingSvg(ring, rx, ry, half){
 if(ring === 'none') return '';
 const stroke = ring === 'rainbow' ? 'url(#seRainbow)'
  : ring === 'ice' ? '#B9ECFF'
  : ring === 'stars' ? '#FFE169'
  : '#F5C96B';
 const sw = Math.max(8, rx * .12);
 const dBack = `M ${-rx} 0 A ${rx} ${ry} 0 0 1 ${rx} 0`;
 const dFront = `M ${-rx} 0 A ${rx} ${ry} 0 0 0 ${rx} 0`;
 const d = half === 'back' ? dBack : dFront;
 let extra = '';
 if(ring === 'stars'){
  const pts = half === 'back' ? [-0.65, 0, 0.65] : [-0.75, -0.35, 0, 0.35, 0.75];
  extra = pts.map(u => {
   const x = u * rx;
   const y = Math.sqrt(Math.max(0, 1 - u * u)) * ry * (half === 'back' ? -1 : 1);
   return `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)})">${STAR_SHAPE(Math.max(7, rx * .09), '#FFF4A3')}</g>`;
  }).join('');
 }
 return `<g transform="rotate(-14)"><path d="${d}" fill="none" stroke="${stroke}" stroke-width="${sw.toFixed(1)}" stroke-linecap="round" opacity="${half === 'back' ? .75 : .95}"/>${extra}</g>`;
}

function renderPatternSvg(pattern, col, r){
 if(pattern === 'spots'){
  return `<g fill="${col.light}" opacity=".68">
   <circle cx="${-r * .42}" cy="${-r * .28}" r="${r * .18}"/>
   <circle cx="${r * .36}" cy="${r * .2}" r="${r * .22}"/>
   <circle cx="${r * .22}" cy="${-r * .42}" r="${r * .12}"/>
   <circle cx="${-r * .18}" cy="${r * .46}" r="${r * .14}"/>
   <circle cx="${-r * .56}" cy="${r * .2}" r="${r * .09}"/>
  </g>`;
 }
 if(pattern === 'stripes'){
  return `<g fill="${col.light}" opacity=".55">
   <rect x="${-r}" y="${-r * .62}" width="${r * 2}" height="${r * .16}"/>
   <rect x="${-r}" y="${-r * .16}" width="${r * 2}" height="${r * .18}"/>
   <rect x="${-r}" y="${r * .32}" width="${r * 2}" height="${r * .15}"/>
  </g>`;
 }
 if(pattern === 'swirls'){
  return `<g fill="none" stroke="${col.light}" stroke-width="${(r * .09).toFixed(1)}" stroke-linecap="round" opacity=".68">
   <path d="M ${-r * .75} ${-r * .3} Q ${-r * .2} ${-r * .6} ${r * .2} ${-r * .25} T ${r * .85} ${-r * .35}"/>
   <path d="M ${-r * .8} ${r * .18} Q ${-r * .2} ${-r * .08} ${r * .3} ${r * .28} T ${r * .85} ${r * .12}"/>
   <path d="M ${-r * .5} ${r * .58} Q ${0} ${r * .36} ${r * .55} ${r * .6}"/>
  </g>`;
 }
 if(pattern === 'hearts'){
  const h = (cx, cy, s) => `<path transform="translate(${(cx * r).toFixed(1)} ${(cy * r).toFixed(1)}) scale(${(s * r / 100).toFixed(3)})" d="M0 16Q-24 -2 -18 -14 -10 -24 0 -10 10 -24 18 -14 24 -2 0 16z" fill="${col.light}" opacity=".75"/>`;
  return h(-.38, -.28, 120) + h(.34, -.32, 85) + h(.28, .28, 130) + h(-.28, .38, 95) + h(0, .02, 100);
 }
 return '';
}

function renderCustomPlanet(custom, r, clipId, includeAliens = true, alienScale = 1){
 const col = colorById(custom.color);
 const rx = r * 1.68;
 const ry = r * .42;
 const aliensHtml = includeAliens ? (custom.aliens || []).map((a, i) => {
  const ax = (a.x / 136) * r;
  const ay = (a.y / 136) * r;
  return `<g transform="translate(${ax.toFixed(1)} ${ay.toFixed(1)})">${alienSvg(a.type, alienScale * (r / 136))}</g>`;
 }).join('') : '';
 return `<g>
  ${renderRingSvg(custom.ring, rx, ry, 'back')}
  <circle r="${r}" fill="${col.fill}"/>
  <g clip-path="url(#${clipId})">
   ${renderPatternSvg(custom.pattern, col, r)}
   <circle cx="${r * .34}" cy="${r * .34}" r="${r * 1.02}" fill="${col.dark}" opacity=".22"/>
   <ellipse cx="${-r * .38}" cy="${-r * .42}" rx="${r * .28}" ry="${r * .14}" fill="#fff" opacity=".32" transform="rotate(-32 ${(-r * .38).toFixed(1)} ${(-r * .42).toFixed(1)})"/>
  </g>
  ${renderRingSvg(custom.ring, rx, ry, 'front')}
  ${aliensHtml}
 </g>`;
}

/* ===== Deterministic Starfield ===== */
function makeStars(seed, count, xMin, xMax, yMin, yMax){
 const out = [];
 let s = seed >>> 0;
 const next = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
 for(let i = 0; i < count; i++){
  out.push({
   x: xMin + next() * (xMax - xMin),
   y: yMin + next() * (yMax - yMin),
   r: 1.5 + next() * 3.5,
   ph: next() * 6.28,
   sparkle: next() > .78
  });
 }
 return out;
}

function starsMarkup(stars, t = 0){
 return stars.map(st => {
  const op = .45 + .55 * (.5 + .5 * Math.sin(t * 2.2 + st.ph));
  if(st.sparkle){
   return `<g transform="translate(${st.x.toFixed(1)} ${st.y.toFixed(1)})" opacity="${op.toFixed(2)}">${STAR_SHAPE(st.r * 2.4, '#FFF8CC')}</g>`;
  }
  return `<circle cx="${st.x.toFixed(1)}" cy="${st.y.toFixed(1)}" r="${st.r.toFixed(1)}" fill="#fff" opacity="${op.toFixed(2)}"/>`;
 }).join('');
}

/* ===== Surprise Treasures for Mars ===== */
const MARS_SURPRISES = [
 { id: 'crystal', svg: '<path d="M0 -34L18 -6L8 16H-8L-18 -6z" fill="#7BF2FF" stroke="#2FA8C4" stroke-width="3"/><path d="M0 -34L6 -4L0 16L-6 -4z" fill="#D5FBFF" opacity=".7"/>' },
 { id: 'worm', svg: '<path d="M-24 12Q-20 -18 -4 -14T12 -24" stroke="#6BE675" stroke-width="14" fill="none" stroke-linecap="round"/><circle cx="14" cy="-26" r="9" fill="#6BE675"/><circle cx="11" cy="-28" r="2.5" fill="#22304F"/><circle cx="18" cy="-28" r="2.5" fill="#22304F"/>' },
 { id: 'duck', svg: '<path d="M-24 2Q-12 -4 -2 -2Q22 -8 24 6Q20 18 0 18Q-20 18 -24 2z" fill="#FFD93D"/><circle cx="10" cy="-14" r="14" fill="#FFD93D"/><path d="M22 -17L34 -13L22 -8z" fill="#FF8A2B"/><circle cx="14" cy="-18" r="3" fill="#22304F"/>' },
 { id: 'fossil', svg: '<circle r="20" fill="#E6D9C3" stroke="#B5A184" stroke-width="3"/>' + STAR_SHAPE(13, '#A67F58') },
 { id: 'robot', svg: '<line x1="0" y1="-28" x2="0" y2="-38" stroke="#8FA5C4" stroke-width="4"/><circle cx="0" cy="-40" r="5" fill="#FF5E7E"/><rect x="-20" y="-26" width="40" height="34" rx="8" fill="#B6C7DC" stroke="#5C7699" stroke-width="3"/><circle cx="-8" cy="-12" r="5" fill="#FFCF33"/><circle cx="8" cy="-12" r="5" fill="#FFCF33"/><rect x="-10" y="-2" width="20" height="5" rx="2" fill="#22304F"/>' },
 { id: 'flower', svg: '<path d="M0 16V-12" stroke="#57D1A4" stroke-width="6" stroke-linecap="round"/><circle cx="-12" cy="-14" r="9" fill="#FF79B0"/><circle cx="12" cy="-14" r="9" fill="#FF79B0"/><circle cx="0" cy="-26" r="9" fill="#FF79B0"/><circle cx="0" cy="-2" r="9" fill="#FF79B0"/><circle cy="-14" r="7" fill="#FFE047"/>' },
 { id: 'boot', svg: '<path d="M-10 -24H10V-2Q28 0 28 16H-14V-24z" fill="#69B4FF" stroke="#296BB5" stroke-width="3" stroke-linejoin="round"/><rect x="-16" y="12" width="46" height="8" rx="4" fill="#FFCF33"/>' }
];

/* ===== Dashboard Card Icon ===== */
const CARD_ICON_SVG =
 `<circle cx="-54" cy="-58" r="3" fill="#fff"/>` +
 `<circle cx="58" cy="-52" r="2.5" fill="#FFF4A3"/>` +
 `<circle cx="-68" cy="48" r="2.5" fill="#fff"/>` +
 `<g transform="translate(46 -40) scale(.5)">${planetMiniSvg('saturn', 46)}</g>` +
 `<g transform="translate(-48 42) scale(.48)">${planetMiniSvg('mars', 46)}</g>` +
 `<g transform="translate(-2 4) rotate(28) scale(.92)">${rocketSvg('bunny', 1, true)}</g>`;

/* ===== Active Game Instance ===== */
let ctx = null;
let state = null;
let sound = null;
let rafId = 0;
let tickFn = null;
let prevT = 0;
let mode = 'map';
let sceneToken = 0;
let stickerAnim = null;
let sceneBadge = null;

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
  const dt = prevT ? Math.min(.05, t - prevT) : .016;
  prevT = t;
  tickFn(dt, t);
  if(ctx && token === sceneToken && tickFn){
   rafId = requestAnimationFrame(step);
  }
 }
 rafId = requestAnimationFrame(step);
}

function setSpaceBackdrop(){
 ctx.setBackdrop((v, l) => {
  const top = -v.cy;
  l.wall.innerHTML = `<rect x="${-v.W / 2 - 4}" y="${top - 4}" width="${v.W + 8}" height="${v.H + 8}" fill="url(#seSpaceBg)"/>`;
  l.counter.innerHTML = '';
 });
}

/* Shared mini blast-off rocket button (bottom-left of every planet scene) */
function renderBackRocket(layer, v){
 const x = -v.W / 2 + 76;
 const y = v.H - v.cy - 76;
 return ctx.G(
  layer,
  `<g data-act="blastoff" style="cursor:pointer">
   <circle r="46" fill="#1C2858" fill-opacity=".86" stroke="#FFCF33" stroke-width="4"/>
   <g transform="translate(0 4) scale(.48)">${rocketSvg(state.pilot, 1, false)}</g>
   <path d="M-14 -30L0 -42L14 -30" fill="none" stroke="#FFCF33" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" opacity=".9"/>
  </g>`,
  x,
  y
 );
}

/* Shared earned sticker pill in bottom-right of planet scenes */
function stickerBadgeInnerHtml(planetId){
 const earned = !!state.stickers[planetId];
 return `<g data-act="stickerInfo" style="cursor:pointer">
  <circle r="40" fill="#1C2858" fill-opacity=".75" stroke="${earned ? '#FFCF33' : '#7E95CC'}" stroke-width="4" stroke-dasharray="${earned ? '' : '7 7'}"/>
  <g opacity="${earned ? 1 : .28}">${planetMiniSvg(planetId, 26)}</g>
  ${earned ? `<g transform="translate(26 -26)">${STAR_SHAPE(15, '#FFCF33')}</g>` : ''}
 </g>`;
}

function renderSceneStickerBadge(layer, v, planetId){
 const x = v.W / 2 - 72;
 const y = v.H - v.cy - 72;
 const g = ctx.G(layer, stickerBadgeInnerHtml(planetId), x, y);
 sceneBadge = { node: g, planetId };
 return g;
}

function awardSticker(planetId, onAfter){
 if(!ctx || !state) return;
 if(state.stickers[planetId]) return;
 state.stickers[planetId] = true;
 saveState(state);
 if(Playroom.progress) Playroom.progress.unlock('space:' + planetId);
 sound.yay();
 ctx.say('sticker');
 const v = ctx.view;
 const cy = ( -v.cy + (v.H - v.cy) ) / 2;
 ctx.burst(0, cy, ['#FFCF33', '#FF79B0', '#6BE675', '#6EC4FF', '#fff'], 18);
 const pop = ctx.G(
  ctx.layers.fx,
  `<g transform="scale(1)">
   <circle r="92" fill="url(#seSunGlow)"/>
   <circle r="66" fill="#fff" stroke="#FFCF33" stroke-width="8"/>
   <g>${planetMiniSvg(planetId, 46)}</g>
   <g transform="translate(46 -46)">${STAR_SHAPE(24, '#FFCF33')}</g>
  </g>`,
  0,
  cy,
  .2
 );
 pop.setAttribute('pointer-events', 'none');
 stickerAnim = pop;
 ctx.tween(520, u => {
  const s = .2 + u * .95;
  ctx.put(pop, 0, cy - u * 16, s);
 }, () => {
  ctx.later(() => {
   ctx.fly(pop, v.W / 2 - 72, v.H - v.cy - 72, .38, 460, () => {
    pop.remove();
    stickerAnim = null;
    if(sceneBadge && sceneBadge.planetId === planetId && sceneBadge.node && sceneBadge.node.isConnected){
     sceneBadge.node.innerHTML = `<g class="pop">${stickerBadgeInnerHtml(planetId)}</g>`;
     ctx.burst(v.W / 2 - 72, v.H - v.cy - 72, ['#FFCF33', '#fff'], 6);
    }
    if(onAfter) onAfter();
   });
  }, 1100);
 });
}

function getAct(target){
 let el = target;
 while(el){
  if(el.getAttribute && el.getAttribute('data-act')) return el;
  el = el.parentNode;
 }
 return null;
}

/* ===== SCENE: Solar System Map ===== */
function goMap(){
 sceneToken++;
 stopLoop();
 ctx.clearAll();
 ctx.layers.tray.innerHTML = '';
 ctx.layers.cust.innerHTML = '';
 ctx.layers.stage.innerHTML = '';
 ctx.drawPips(null, 0);
 mode = 'map';
 sceneBadge = null;
 ctx.setNav('dashboard', ctx.goDashboard);
 setSpaceBackdrop();

 const stars = makeStars(42, 42, -700, 700, -520, 520);
 let starLayer, sunNode, planetsLayer, rocketNode, hudLayer;
 let planetNodes = {};
 let planetPos = {};
 let rx = 0, ry = 0, rrot = 0, rScale = 1;
 let flying = false;
 let draggingRocket = false;
 let dragOffset = { x: 0, y: 0 };
 let dragPrev = { x: 0, y: 0 };
 let nearestId = null;
 let exhaustT = 0;

 const STOPS = [
  { id: 'earth', r: 54 },
  { id: 'moon', r: 44 },
  { id: 'mars', r: 52 },
  { id: 'jupiter', r: 68 },
  { id: 'saturn', r: 58 },
  { id: 'neptune', r: 52 },
  { id: 'builder', r: 56 }
 ];

 function computePositions(v){
  const top = -v.cy;
  const bottom = v.H - v.cy;
  const safeTop = top + 108;
  const safeBottom = bottom - 156;
  const midY = (safeTop + safeBottom) / 2;
  const halfH = Math.max(120, (safeBottom - safeTop) / 2);
  const wide = v.W >= 820;

  if(wide){
   const hw = Math.min(v.W * .42, 470);
   planetPos = {
    earth:   { x: -hw * .74, y: midY - halfH * .38, r: 52 },
    moon:    { x: -hw * .50, y: midY - halfH * .76, r: 34 },
    mars:    { x: -hw * .22, y: midY + halfH * .28, r: 48 },
    jupiter: { x:  hw * .12, y: midY - halfH * .36, r: 66 },
    saturn:  { x:  hw * .56, y: midY + halfH * .18, r: 56 },
    neptune: { x:  hw * .82, y: midY - halfH * .50, r: 48 },
    builder: { x:  hw * .10, y: midY + halfH * .66, r: 50 }
   };
  }else{
   const hw = Math.min(v.W * .38, 250);
   planetPos = {
    moon:    { x: -hw * .62, y: midY - halfH * .72, r: 34 },
    earth:   { x:  hw * .50, y: midY - halfH * .66, r: 46 },
    mars:    { x: -hw * .58, y: midY - halfH * .18, r: 44 },
    jupiter: { x:  hw * .46, y: midY - halfH * .10, r: 58 },
    saturn:  { x: -hw * .54, y: midY + halfH * .38, r: 48 },
    neptune: { x:  hw * .52, y: midY + halfH * .40, r: 44 },
    builder: { x:  0,        y: midY + halfH * .78, r: 46 }
   };
  }
 }

 function spawnExhaust(x, y, col){
  if(ctx.calm) return;
  const g = ctx.G(
   ctx.layers.fx,
   `<circle r="${ctx.rnd(5, 11).toFixed(1)}" fill="${col || ctx.pick(['#FFE66D', '#FF9A3C', '#fff'])}"/>`,
   x,
   y
  );
  g.setAttribute('pointer-events', 'none');
  ctx.fly(g, x + ctx.rnd(-28, 28), y + ctx.rnd(-28, 28), .1, 380, () => g.remove());
 }

 function renderHud(v){
  hudLayer.innerHTML = '';
  const bottom = v.H - v.cy;
  const hy = bottom - 68;
  const wide = v.W >= 820;

  // Pilot toggle pills (Bunny / Frog)
  const pilotX = wide ? -v.W / 2 + 94 : -v.W / 2 + 78;
  const gap = 82;
  ['bunny', 'frog'].forEach((pId, i) => {
   const px = pilotX + i * gap;
   const active = state.pilot === pId;
   ctx.G(
    hudLayer,
    `<g data-act="pilot" data-pilot="${pId}" style="cursor:pointer">
     <circle r="38" fill="${active ? '#FFCF33' : '#24336E'}" stroke="${active ? '#fff' : '#6A83C2'}" stroke-width="4.5"/>
     <g transform="translate(0 6) scale(.34)">${pilotHeadSvg(pId, 1)}</g>
    </g>`,
    px,
    hy
   );
  });

  // Sticker collection bar (6 planet slots)
  const slotGap = wide ? 64 : 52;
  const barW = slotGap * PLANET_IDS.length + 28;
  const barX = wide ? Math.max(40, v.W / 2 - barW / 2 - 36) : Math.min(v.W / 2 - barW / 2 - 14, 92);
  const bx = Math.max(-v.W / 2 + 230 + barW / 2, barX);
  const trayX = wide ? bx : Math.max(66, v.W / 2 - barW / 2 - 18);
  const finalX = (v.W < 620) ? 0 : trayX;
  const finalY = (v.W < 620) ? bottom - 134 : hy;

  const pillG = ctx.G(
   hudLayer,
   `<rect x="${-barW / 2}" y="-38" width="${barW}" height="76" rx="38" fill="#131A40" fill-opacity=".82" stroke="#5A72B5" stroke-width="3.5"/>`,
   finalX,
   finalY
  );
  PLANET_IDS.forEach((id, i) => {
   const sx = (i - (PLANET_IDS.length - 1) / 2) * slotGap;
   const has = !!state.stickers[id];
   ctx.G(
    pillG,
    `<g data-act="traySticker" data-id="${id}" style="cursor:pointer">
     <circle r="${wide ? 25 : 21}" fill="${has ? '#283878' : '#18224D'}" stroke="${has ? '#FFCF33' : '#5368A6'}" stroke-width="3" stroke-dasharray="${has ? '' : '5 5'}"/>
     <g opacity="${has ? 1 : .25}">${planetMiniSvg(id, wide ? 18 : 15)}</g>
     ${has ? `<g transform="translate(15 -15)">${STAR_SHAPE(9, '#FFCF33')}</g>` : ''}
    </g>`,
    sx,
    0
   );
  });
 }

 function draw(){
  const v = ctx.view;
  computePositions(v);
  ctx.layers.stage.innerHTML = '';

  starLayer = ctx.G(ctx.layers.stage, starsMarkup(stars, 0));

  // Peeking Sun on left edge
  const sunX = -v.W / 2 + 24;
  const sunY = -v.cy + v.H * .44;
  sunNode = ctx.G(
   ctx.layers.stage,
   `<g data-act="sun" style="cursor:pointer">
    <circle r="118" fill="url(#seSunGlow)"/>
    <circle r="68" fill="#FFD147"/>
    <circle cx="16" cy="-10" r="5" fill="#7A4918"/>
    <circle cx="38" cy="-10" r="5" fill="#7A4918"/>
    <path d="M18 6Q27 16 36 6" stroke="#7A4918" stroke-width="4" fill="none" stroke-linecap="round"/>
   </g>`,
   sunX,
   sunY
  );

  // Subtle dashed orbit arcs
  const orbitG = ctx.G(ctx.layers.stage, '');
  orbitG.setAttribute('pointer-events', 'none');
  const order = ['moon', 'earth', 'mars', 'jupiter', 'saturn', 'neptune'];
  const pathD = order.map((id, i) => `${i ? 'L' : 'M'}${planetPos[id].x.toFixed(1)} ${planetPos[id].y.toFixed(1)}`).join(' ');
  orbitG.innerHTML = `<path d="${pathD}" fill="none" stroke="#6E89CC" stroke-width="3" stroke-dasharray="10 14" opacity=".32" stroke-linecap="round"/>`;

  // Planets
  planetsLayer = ctx.G(ctx.layers.stage, '');
  planetNodes = {};
  for(const stop of STOPS){
   const pos = planetPos[stop.id];
   const isBuilder = stop.id === 'builder';
   const hasSticker = !isBuilder && !!state.stickers[stop.id];
   const innerArt = isBuilder
    ? renderCustomPlanet(state.custom, pos.r * .86, 'seIconBuildClip', true, .72)
    : planetMiniSvg(stop.id, pos.r);
   const badge = isBuilder
    ? `<g transform="translate(${pos.r * .72} ${pos.r * .62})"><circle r="18" fill="#FFCF33" stroke="#fff" stroke-width="3"/><path d="M-7 5L5 -7L8 -4L-4 8z" fill="#34508F"/></g>`
    : hasSticker
     ? `<g transform="translate(${pos.r * .68} ${-pos.r * .68})">${STAR_SHAPE(18, '#FFCF33')}</g>`
     : '';
   const g = ctx.G(
    planetsLayer,
    `<g data-act="planet" data-id="${stop.id}" style="cursor:pointer">
     <circle class="se-glow" r="${pos.r + 22}" fill="url(#seGlowWhite)" opacity="0"/>
     <circle r="${pos.r + 26}" fill="transparent"/>
     <g class="se-bob">${innerArt}</g>
     ${badge}
    </g>`,
    pos.x,
    pos.y
   );
   planetNodes[stop.id] = g;
  }

  // Starting position of rocket near Earth / center-left
  if(rx === 0 && ry === 0){
   rx = planetPos.earth.x;
   ry = planetPos.earth.y + planetPos.earth.r + 56;
  }else{
   rx = ctx.clamp(rx, -v.W / 2 + 50, v.W / 2 - 50);
   ry = ctx.clamp(ry, -v.cy + 70, v.H - v.cy - 90);
  }
  rScale = .68;

  // Rocket
  rocketNode = ctx.G(
   ctx.layers.stage,
   `<g data-act="rocket" style="cursor:grab">
    <circle r="66" fill="transparent"/>
    ${rocketSvg(state.pilot, 1, true)}
   </g>`,
   rx,
   ry,
   rScale,
   rrot
  );

  hudLayer = ctx.G(ctx.layers.stage, '');
  renderHud(v);
 }

 function highlightNearest(x, y){
  let best = null, bestD = 128;
  for(const stop of STOPS){
   const pos = planetPos[stop.id];
   const d = Math.hypot(x - pos.x, y - pos.y);
   if(d < pos.r + 56 && d < bestD){
    bestD = d;
    best = stop.id;
   }
  }
  if(best !== nearestId){
   nearestId = best;
   for(const stop of STOPS){
    const gl = planetNodes[stop.id] && planetNodes[stop.id].querySelector('.se-glow');
    if(gl) gl.setAttribute('opacity', stop.id === nearestId ? '.85' : '0');
   }
  }
  return best;
 }

 function launchTo(planetId){
  if(flying || !planetPos[planetId]) return;
  flying = true;
  sound.whoosh();
  const dest = planetPos[planetId];
  const sx = rx, sy = ry;
  const cx = (sx + dest.x) / 2;
  const cy = Math.min(sy, dest.y) - 90;
  let lastPuff = 0;
  ctx.tween(680, (e, u) => {
   const m = 1 - u;
   const nx = m * m * sx + 2 * m * u * cx + u * u * dest.x;
   const ny = m * m * sy + 2 * m * u * cy + u * u * dest.y;
   const dx = nx - rx;
   const dy = ny - ry;
   if(Math.hypot(dx, dy) > .5){
    rrot = Math.atan2(dy, dx) * 180 / Math.PI + 90;
   }
   rx = nx;
   ry = ny;
   rScale = .68 - u * .24;
   ctx.put(rocketNode, rx, ry, rScale, rrot);
   if(u - lastPuff > .08){
    lastPuff = u;
    spawnExhaust(rx, ry);
   }
  }, () => {
   flying = false;
   enterScene(planetId);
  });
 }

 draw();
 startLoop((dt, t) => {
  if(starLayer && Math.floor(t * 6) !== Math.floor((t - dt) * 6)){
   starLayer.innerHTML = starsMarkup(stars, t);
  }
  if(!draggingRocket && !flying){
   ctx.put(rocketNode, rx, ry + Math.sin(t * 3.1) * 7, rScale, rrot + Math.sin(t * 1.9) * 3);
  }
  for(const stop of STOPS){
   const bob = planetNodes[stop.id] && planetNodes[stop.id].querySelector('.se-bob');
   if(bob && !ctx.calm){
    const phase = STOPS.indexOf(stop) * 1.1;
    bob.setAttribute('transform', `translate(0 ${(Math.sin(t * 1.5 + phase) * 5).toFixed(1)})`);
   }
  }
 });

 ctx.setScreen({
  say: 'home',
  down(p, id, target){
   if(flying) return;
   const actEl = getAct(target);
   const act = actEl ? actEl.getAttribute('data-act') : null;
   if(act === 'pilot'){
    const np = actEl.getAttribute('data-pilot');
    if(np === 'bunny' || np === 'frog'){
     state.pilot = np;
     saveState(state);
     sound.pop();
     ctx.say(np);
     const rInner = rocketNode.querySelector('[data-act="rocket"]');
     if(rInner) rInner.innerHTML = `<circle r="66" fill="transparent"/>${rocketSvg(state.pilot, 1, true)}`;
     renderHud(ctx.view);
     ctx.burst(actEl.parentNode ? p.x : p.x, p.y, ['#FFCF33', '#fff'], 7);
    }
    return;
   }
   if(act === 'traySticker'){
    const pid = actEl.getAttribute('data-id');
    if(state.stickers[pid]){
     sound.yay();
     ctx.burst(p.x, p.y, ['#FFCF33', '#6EC4FF', '#fff'], 10);
     ctx.say(pid);
    }else{
     sound.pop();
     launchTo(pid);
    }
    return;
   }
   if(act === 'sun'){
    sound.chimeDay();
    ctx.burst(sunNode.p.x + 26, sunNode.p.y, ['#FFE66D', '#FF9A3C', '#fff'], 12);
    return;
   }
   if(act === 'rocket' || Math.hypot(p.x - rx, p.y - ry) < 62){
    draggingRocket = true;
    dragOffset = { x: rx - p.x, y: ry - p.y };
    dragPrev = { x: rx, y: ry };
    rScale = .78;
    sound.pop();
    return;
   }
   if(act === 'planet'){
    const pid = actEl.getAttribute('data-id');
    if(pid) launchTo(pid);
   }
  },
  move(p){
   if(!draggingRocket || flying) return;
   const nx = p.x + dragOffset.x;
   const ny = p.y + dragOffset.y;
   const dx = nx - dragPrev.x;
   const dy = ny - dragPrev.y;
   if(Math.hypot(dx, dy) > 2){
    rrot = Math.atan2(dy, dx) * 180 / Math.PI + 90;
    dragPrev = { x: nx, y: ny };
    exhaustT += 1;
    if(exhaustT % 2 === 0) spawnExhaust(rx, ry);
   }
   rx = nx;
   ry = ny;
   ctx.put(rocketNode, rx, ry, rScale, rrot);
   highlightNearest(rx, ry);
  },
  up(){
   if(!draggingRocket) return;
   draggingRocket = false;
   rScale = .68;
   const hit = highlightNearest(rx, ry);
   if(hit){
    launchTo(hit);
   }else{
    ctx.put(rocketNode, rx, ry, rScale, rrot);
   }
  },
  layout: draw,
  hint: () => {
   const j = planetPos.jupiter || { x: 0, y: 0 };
   return [[rx, ry], [j.x, j.y]];
  }
 });

 ctx.say('home');
 ctx.idle();
}

/* ===== SCENE 1: Moon (slow-mo bounce + footprints) ===== */
function enterMoon(){
 sceneToken++;
 stopLoop();
 ctx.clearAll();
 ctx.layers.tray.innerHTML = '';
 ctx.layers.cust.innerHTML = '';
 mode = 'moon';
 ctx.setNav('home', goMap);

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

  // Earth hanging in the sky
  earthNode = ctx.G(
   ctx.layers.stage,
   `<g data-act="skyEarth" style="cursor:pointer"><circle r="66" fill="url(#seGlowWhite)" opacity=".35"/>${planetMiniSvg('earth', 46)}</g>`,
   Math.min(v.W / 2 - 140, 260),
   top + 135
  );

  // Parked rocket
  ctx.G(ctx.layers.stage, `<g transform="scale(.78)">${rocketSvg(state.pilot, 1, false)}</g>`, -v.W / 2 + 170, groundY - 40);

  fpLayer = ctx.G(ctx.layers.stage, footprints.map(f =>
   `<ellipse cx="${f.x.toFixed(1)}" cy="${f.y.toFixed(1)}" rx="18" ry="6" fill="#9AA7BF" opacity=".82"/>`
  ).join(''));

  charNode = ctx.G(ctx.layers.stage, pilotSpaceSvg(state.pilot, 1), charX, charY - 68, 1, spin);
  renderBackRocket(ctx.layers.stage, v);
  renderSceneStickerBadge(ctx.layers.stage, v, 'moon');
 }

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
 startLoop((dt, t) => {
  if(starLayer && Math.floor(t * 5) !== Math.floor((t - dt) * 5)){
   starLayer.innerHTML = starsMarkup(stars, t);
  }
  if(air){
   vy += 420 * dt; // dreamy low Moon gravity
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
    footprints.push({ x: charX - 10, y: groundY + 4 });
    footprints.push({ x: charX + 12, y: groundY + 8 });
    if(footprints.length > 26) footprints.splice(0, 2);
    fpLayer.innerHTML = footprints.map(f =>
     `<ellipse cx="${f.x.toFixed(1)}" cy="${f.y.toFixed(1)}" rx="18" ry="6" fill="#9AA7BF" opacity=".82"/>`
    ).join('');
    ctx.burst(charX, groundY + 4, ['#E8EDF7', '#BFC9DC'], 10);
    if(jumps >= 2) awardSticker('moon');
   }
  }
  const idleBob = air ? 0 : Math.sin(t * 2.2) * 3;
  ctx.put(charNode, charX, charY - 68 + idleBob, 1, air ? Math.sin(t * 5) * 14 : 0);
 });

 ctx.setScreen({
  say: 'moon',
  down(p, id, target){
   const actEl = getAct(target);
   const act = actEl && actEl.getAttribute('data-act');
   if(act === 'blastoff'){ sound.whoosh(); goMap(); return; }
   if(act === 'stickerInfo'){ sound.pop(); ctx.say('moon'); return; }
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

/* ===== SCENE 2: Mars (drive rover + dig up surprises) ===== */
function enterMars(){
 sceneToken++;
 stopLoop();
 ctx.clearAll();
 ctx.layers.tray.innerHTML = '';
 ctx.layers.cust.innerHTML = '';
 mode = 'mars';
 ctx.setNav('home', goMap);

 let groundY = 200;
 let roverX = -150, targetX = -150, facing = 1, wheelRot = 0, scooping = 0;
 let dugCount = 0;
 let mounds = [];
 let surprises = [];
 let roverNode, moundsLayer, surprisesLayer;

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

 function renderMounds(){
  moundsLayer.innerHTML = mounds.filter(m => !m.dug).map((m, i) =>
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
  renderMounds();
  renderSurprises();
  if(dugCount >= 2) awardSticker('mars');
  if(mounds.every(x => x.dug)){
   ctx.later(() => {
    resetMounds(ctx.view);
    renderMounds();
   }, 1600);
  }
 }

 function draw(){
  const v = ctx.view;
  const top = -v.cy;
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
  renderMounds();
  renderSurprises();
  renderBackRocket(ctx.layers.stage, v);
  renderSceneStickerBadge(ctx.layers.stage, v, 'mars');
 }

 let dragging = false;
 draw();
 startLoop((dt) => {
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
   if(act === 'blastoff'){ sound.whoosh(); goMap(); return; }
   if(act === 'stickerInfo'){ sound.pop(); ctx.say('mars'); return; }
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

/* ===== SCENE 3: Jupiter (swirl the giant storm) ===== */
function enterJupiter(){
 sceneToken++;
 stopLoop();
 ctx.clearAll();
 ctx.layers.tray.innerHTML = '';
 ctx.layers.cust.innerHTML = '';
 mode = 'jupiter';
 ctx.setNav('home', goMap);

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

  // Great Red Spot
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

  // Hovering rocket watching the storm
  ctx.G(ctx.layers.stage, `<g transform="rotate(24) scale(.62)">${rocketSvg(state.pilot, 1, true)}</g>`, -Math.min(v.W * .36, 290), jupCenterY - 120);

  renderBackRocket(ctx.layers.stage, v);
  renderSceneStickerBadge(ctx.layers.stage, v, 'jupiter');
 }

 function spawnRibbon(x, y){
  const cols = ['#FFCF33', '#FF7B54', '#FFEED6', '#F0507E', '#FFB870'];
  swirlFX.push({ x, y: y - jupCenterY, ang: ctx.rnd(0, 360), r: ctx.rnd(18, 42), life: 1, col: ctx.pick(cols) });
  if(swirlFX.length > 22) swirlFX.shift();
 }

 draw();
 startLoop((dt, t) => {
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
   if(act === 'blastoff'){ sound.whoosh(); goMap(); return; }
   if(act === 'stickerInfo'){ sound.pop(); ctx.say('jupiter'); return; }
   lastP = p;
   taps++;
   swirlSpeed = Math.min(480, swirlSpeed + 180);
   spawnRibbon(p.x, p.y);
   sound.swirl(1 + swirlSpeed / 400);
   ctx.burst(p.x, p.y, ['#FFE680', '#FF8A5B', '#fff'], 6);
   if(taps >= 3) awardSticker('jupiter');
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
    if(totalSwirl >= 480) awardSticker('jupiter');
   }
  },
  up(){ lastP = null; },
  layout: draw,
  hint: () => [[spotX - 40, jupCenterY + spotY], [spotX, jupCenterY + spotY - 40], [spotX + 40, jupCenterY + spotY], [spotX, jupCenterY + spotY + 40]]
 });
 ctx.say('jupiter');
 ctx.idle();
}

/* ===== SCENE 4: Saturn (slide around the rings) ===== */
function enterSaturn(){
 sceneToken++;
 stopLoop();
 ctx.clearAll();
 ctx.layers.tray.innerHTML = '';
 ctx.layers.cust.innerHTML = '';
 mode = 'saturn';
 ctx.setNav('home', goMap);

 const stars = makeStars(404, 34, -680, 680, -480, 480);
 const RX = 305, RY = 86;
 let satY = 0;
 let angle = .75;
 let angVel = .55;
 let targetAngle = null;
 let crystals = [0, 1.05, 2.1, 3.15, 4.2, 5.25].map(a => ({ a, got: false }));
 let gotCount = 0;
 let ringLayerBack, ringLayerFront, sledBack, sledFront, starLayer, satTiltG;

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

  renderBackRocket(ctx.layers.stage, v);
  renderSceneStickerBadge(ctx.layers.stage, v, 'saturn');
 }

 function toRingAngle(p){
  const rad = 14 * Math.PI / 180;
  const sc = satTiltG.p.s || 1;
  const dx = (p.x) / sc;
  const dy = (p.y - satY) / sc;
  const lx = dx * Math.cos(rad) - dy * Math.sin(rad);
  const ly = dx * Math.sin(rad) + dy * Math.cos(rad);
  return Math.atan2(ly / RY, lx / RX);
 }

 let dragging = false;
 draw();
 startLoop((dt, t) => {
  if(starLayer && Math.floor(t * 5) !== Math.floor((t - dt) * 5)){
   starLayer.innerHTML = starsMarkup(stars, t);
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
   let d = Math.abs(Math.atan2(Math.sin(angle - c.a), Math.cos(angle - c.a)));
   if(d < .24){
    c.got = true;
    gotCount++;
    sound.slide(gotCount);
    const rad = -14 * Math.PI / 180;
    const sc = satTiltG.p.s || 1;
    const lx = Math.cos(c.a) * RX * sc;
    const ly = Math.sin(c.a) * RY * sc;
    const wx = lx * Math.cos(rad) - ly * Math.sin(rad);
    const wy = satY + lx * Math.sin(rad) + ly * Math.cos(rad);
    ctx.burst(wx, wy, ['#8EF7FF', '#FFE680', '#fff'], 10);
    renderCrystals();
    if(gotCount >= 3) awardSticker('saturn');
    if(crystals.every(x => x.got)){
     ctx.later(() => { crystals.forEach(x => { x.got = false; }); renderCrystals(); }, 1500);
    }
   }
  }
 });

 ctx.setScreen({
  say: 'saturn',
  down(p, id, target){
   const actEl = getAct(target);
   const act = actEl && actEl.getAttribute('data-act');
   if(act === 'blastoff'){ sound.whoosh(); goMap(); return; }
   if(act === 'stickerInfo'){ sound.pop(); ctx.say('saturn'); return; }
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

/* ===== SCENE 5: Neptune (fly a kite in super-fast wind) ===== */
function enterNeptune(){
 sceneToken++;
 stopLoop();
 ctx.clearAll();
 ctx.layers.tray.innerHTML = '';
 ctx.layers.cust.innerHTML = '';
 mode = 'neptune';
 ctx.setNav('home', goMap);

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

  renderBackRocket(ctx.layers.stage, v);
  renderSceneStickerBadge(ctx.layers.stage, v, 'neptune');
 }

 draw();
 startLoop((dt, t) => {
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
    ctx.burst(c.x, c.y, ['#BCE9FF', '#FFE680', '#fff'], 10);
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
   if(act === 'blastoff'){ sound.whoosh(); goMap(); return; }
   if(act === 'stickerInfo'){ sound.pop(); ctx.say('neptune'); return; }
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

/* ===== SCENE 6: Earth (spin from day to night) ===== */
function enterEarth(){
 sceneToken++;
 stopLoop();
 ctx.clearAll();
 ctx.layers.tray.innerHTML = '';
 ctx.layers.cust.innerHTML = '';
 mode = 'earth';
 ctx.setNav('home', goMap);

 const stars = makeStars(606, 36, -680, 680, -480, 480);
 let phase = 0; // 0 = day, PI = night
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

  // Sun & Moon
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

  // Earth
  const eG = ctx.G(ctx.layers.stage, `<circle r="196" fill="url(#seGlowWhite)" opacity=".35"/>`, 0, earthCY);
  const disc = ctx.G(eG, `<circle data-act="earth" r="175" fill="#2F8CE6" style="cursor:grab"/>`);
  const clipped = ctx.G(disc, '');
  clipped.setAttribute('clip-path', 'url(#seEarthClip)');
  clipped.setAttribute('pointer-events', 'none');
  earthScroll = ctx.G(clipped, renderContinents());
  lightsG = ctx.G(clipped, renderCityLights());
  ctx.G(clipped, `<circle r="175" fill="#0B1130" class="se-night-shade" opacity="0"/>`);
  ctx.G(eG, `<circle r="175" fill="none" stroke="#9AD6FF" stroke-width="6" opacity=".65"/>`);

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
 startLoop((dt, t) => {
  if(!dragging){
   phase += vel * dt;
   vel *= Math.pow(.18, dt);
   if(Math.abs(vel) < .01) vel = 0;
  }
  const nightAmt = (1 - Math.cos(phase)) / 2; // 0 day, 1 night
  if(nightAmt < .25) sawDay = true;
  if(nightAmt > .75) sawNight = true;
  if(sawDay && sawNight) awardSticker('earth');

  const nowNight = nightAmt > .55;
  if(nowNight !== isNightNow){
   isNightNow = nowNight;
   if(nowNight) sound.chimeNight();
   else sound.chimeDay();
  }

  // Sky tint: blue day -> coral sunset -> deep night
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
   if(act === 'blastoff'){ sound.whoosh(); goMap(); return; }
   if(act === 'stickerInfo'){ sound.pop(); ctx.say('earth'); return; }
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

/* ===== SCENE 7: Build Your Own Silly Planet ===== */
function enterBuilder(){
 sceneToken++;
 stopLoop();
 ctx.clearAll();
 ctx.layers.tray.innerHTML = '';
 ctx.layers.cust.innerHTML = '';
 mode = 'builder';
 ctx.setNav('home', goMap);

 const stars = makeStars(707, 30, -680, 680, -480, 480);
 let activeTab = 'color';
 let planetY = -30;
 let dragAlienIdx = -1;
 let starLayer, planetNode, uiLayer;

 function drawPlanet(){
  const custom = state.custom;
  planetNode.innerHTML = renderCustomPlanet(custom, 136, 'seBuildClip', false, 1);
  // Render interactive aliens separately so they can be dragged & tapped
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

  // 4 zero-reading category tabs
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

  // Swatch bar background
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

  // Randomize wand button (bottom-right, or slightly higher on narrow screens)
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
  planetY = (top + (bottom - 180)) / 2 + 8;
  setSpaceBackdrop();
  ctx.layers.stage.innerHTML = '';
  starLayer = ctx.G(ctx.layers.stage, starsMarkup(stars, 0));
  planetNode = ctx.G(ctx.layers.stage, '', 0, planetY);
  uiLayer = ctx.G(ctx.layers.stage, '');
  drawPlanet();
  drawUi(v);
  renderBackRocket(ctx.layers.stage, v);
 }

 draw();
 startLoop((dt, t) => {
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
   if(act === 'blastoff'){ sound.whoosh(); goMap(); return; }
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

function enterScene(id){
 switch(id){
  case 'moon': enterMoon(); break;
  case 'mars': enterMars(); break;
  case 'jupiter': enterJupiter(); break;
  case 'saturn': enterSaturn(); break;
  case 'neptune': enterNeptune(); break;
  case 'earth': enterEarth(); break;
  case 'builder': enterBuilder(); break;
  default: goMap();
 }
}

/* ===== Mount / Unmount ===== */
function mount(c){
 ctx = c;
 state = loadState();
 sound = sfx();
 ctx.setDefs(GAME_DEFS);
 goMap();
}

function unmount(){
 stopLoop();
 if(stickerAnim && stickerAnim.remove){
  stickerAnim.remove();
  stickerAnim = null;
 }
 sceneBadge = null;
 ctx = null;
 state = null;
 sound = null;
}

/* Read-only art helpers for the Home Treasure Box */
Playroom.spaceArt = {
 defs: `
<linearGradient id="seRainbow" x1="0" y1="0" x2="1" y2="0">
 <stop offset="0%" stop-color="#FF5E7E"/>
 <stop offset="25%" stop-color="#FFB84D"/>
 <stop offset="50%" stop-color="#FFE761"/>
 <stop offset="75%" stop-color="#5CE1A8"/>
 <stop offset="100%" stop-color="#69B4FF"/>
</linearGradient>
<linearGradient id="seSaturnGrad" x1="0" y1="0" x2="0" y2="1">
 <stop offset="0%" stop-color="#EBD196"/>
 <stop offset="45%" stop-color="#F8E7B9"/>
 <stop offset="100%" stop-color="#D1AB63"/>
</linearGradient>
<clipPath id="seTreasureBuildClip"><circle cx="0" cy="0" r="64"/></clipPath>`,
 planetSvg: (id, r = 46) => planetMiniSvg(id, r),
 customPlanetSvg: (r = 64) => {
  const saved = loadState();
  const s = r / 64;
  return `<g transform="scale(${s.toFixed(4)})">${renderCustomPlanet(saved.custom, 64, 'seTreasureBuildClip', true, 1)}</g>`;
 },
 planets: PLANET_IDS
};

Playroom.register({
 id: 'space-explorer',
 title: 'Space Explorer',
 bg: '#18204A',
 themeColor: '#18204A',
 cardBg: '#23316B',
 cardAccent: '#FF9A3C',
 iconSvg: CARD_ICON_SVG,
 lines: LINES,
 mount,
 unmount
});
})();
