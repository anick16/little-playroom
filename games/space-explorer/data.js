(function(){
'use strict';

const Playroom = window.Playroom = window.Playroom || {};
const SE = Playroom.spaceExplorer = Playroom.spaceExplorer || {};

/* ===== Spoken prompts (auto-prefixed with 'space-explorer:') =====
   All 12 original keys are preserved verbatim for backward compatibility
   with existing parent recordings. */
const LINES = {
 home: 'Fly the rocket to a planet!',
 mercury: 'Mercury is tiny and super close to the Sun! Tap craters to launch space geysers!',
 venus: 'Venus is the hottest planet, wrapped in golden clouds! Blow them away to see bubbly volcanoes!',
 earth: 'Earth is our home! Spin it from day to night!',
 moon: 'On the Moon, you can jump super high!',
 mars: 'Mars is the red planet! Drive the rover to dig!',
 jupiter: 'Jupiter is the biggest planet! Swirl the giant storm!',
 saturn: 'Saturn has sparkly icy rings! Slide around!',
 uranus: 'Uranus rolls sideways like a bowling ball! Spin it top to bottom!',
 neptune: 'Neptune has the fastest wind! Fly the kite!',
 builder: 'Build your own silly planet!',
 custom_land: 'Welcome to your very own silly planet! Hop around and say hi to your aliens!',
 passport: 'Look at your Space Passport! Tap any planet to hear fun facts or record your own voice!',
 sticker: 'Yay! You got a new sticker!',
 bunny: 'Bunny is flying the rocket!',
 frog: 'Frog is flying the rocket!',
 alien: 'Beep boop! A silly space alien!'
};

const STORAGE_KEY = 'se-state-v1';
const SOLAR_ORDER = ['mercury', 'venus', 'earth', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune'];
const PLANET_IDS = ['mercury', 'venus', 'earth', 'moon', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune'];
const COUNT_WORDS = ['One!', 'Two!', 'Three!', 'Four!', 'Five!', 'Six!'];

/* ===== World Metadata & 3 Rotating Fun Facts per World ===== */
const WORLDS = {
 mercury: {
  id: 'mercury',
  name: 'MERCURY',
  spoken: 'Mercury',
  order: 1,
  subtitle: '#1 FROM THE SUN',
  accent: '#C9D0DC',
  facts: [
   'Mercury is the smallest planet in our solar system!',
   'It zips around the Sun faster than every other planet.',
   'Mercury is covered in dusty round craters from space rocks.'
  ]
 },
 venus: {
  id: 'venus',
  name: 'VENUS',
  spoken: 'Venus',
  order: 2,
  subtitle: '#2 FROM THE SUN',
  accent: '#FFC65C',
  facts: [
   'Venus is the hottest planet in the whole solar system!',
   'Thick golden clouds cover Venus like a giant cozy blanket.',
   'Venus spins backward compared to almost every other planet!'
  ]
 },
 earth: {
  id: 'earth',
  name: 'EARTH',
  spoken: 'Earth',
  order: 3,
  subtitle: '#3 FROM THE SUN',
  accent: '#52C46B',
  facts: [
   'Earth is our home, full of blue oceans and green trees!',
   'It takes one whole day for Earth to spin around once.',
   'Earth has air for breathing and just the right warmth for life.'
  ]
 },
 moon: {
  id: 'moon',
  name: 'MOON',
  spoken: 'the Moon',
  order: null,
  subtitle: "EARTH'S MOON",
  accent: '#DCE2EE',
  facts: [
   'The Moon orbits around Earth every month!',
   'Because gravity is light on the Moon, you can jump super high.',
   'Footprints on the Moon stay there for millions of years because there is no wind!'
  ]
 },
 mars: {
  id: 'mars',
  name: 'MARS',
  spoken: 'Mars',
  order: 4,
  subtitle: '#4 FROM THE SUN',
  accent: '#F07550',
  facts: [
   'Mars is called the Red Planet because its dust looks rusty orange!',
   'Mars has the tallest volcano in our solar system.',
   'Real robot rovers roll around Mars taking photos and digging rocks!'
  ]
 },
 jupiter: {
  id: 'jupiter',
  name: 'JUPITER',
  spoken: 'Jupiter',
  order: 5,
  subtitle: '#5 FROM THE SUN',
  accent: '#E89B64',
  facts: [
   'Jupiter is the biggest planet! Eleven Earths could fit across it.',
   'The Great Red Spot is a giant swirling storm bigger than Earth!',
   'Jupiter is a gas giant with fluffy striped clouds and no solid ground.'
  ]
 },
 saturn: {
  id: 'saturn',
  name: 'SATURN',
  spoken: 'Saturn',
  order: 6,
  subtitle: '#6 FROM THE SUN',
  accent: '#F5D993',
  facts: [
   'Saturn has wide, sparkly rings made of ice and shiny rocks!',
   'Saturn is so light that it could float in a giant bathtub!',
   'It takes Saturn almost thirty years to go around the Sun once.'
  ]
 },
 uranus: {
  id: 'uranus',
  name: 'URANUS',
  spoken: 'Uranus',
  order: 7,
  subtitle: '#7 FROM THE SUN',
  accent: '#7CE8E8',
  facts: [
   'Uranus rolls sideways like a bowling ball as it goes around the Sun!',
   'Its pale blue-green color comes from icy clouds in the sky.',
   'Uranus has skinny vertical rings that go up and down!'
  ]
 },
 neptune: {
  id: 'neptune',
  name: 'NEPTUNE',
  spoken: 'Neptune',
  order: 8,
  subtitle: '#8 FROM THE SUN',
  accent: '#63A8FF',
  facts: [
   'Neptune is the farthest big planet from the Sun and super chilly!',
   'It has the fastest winds in our solar system.',
   'Neptune is a bright deep blue ice giant with swirling white clouds.'
  ]
 },
 custom: {
  id: 'custom',
  name: 'MY PLANET',
  spoken: 'your silly planet',
  order: null,
  subtitle: 'CUSTOM WORLD',
  accent: '#C49BFF',
  facts: [
   'You built this silly planet all by yourself!',
   'You can change its colors, patterns, rings, and alien friends anytime.',
   'Tap Land Rocket to bounce around right on your own planet!'
  ]
 }
};

/* ===== Gentle, Skippable Missions ===== */
const MISSIONS = [
 {
  id: 'visit_uranus',
  planetId: 'uranus',
  shortText: 'Sideways planet!',
  prompt: 'Visit Uranus, the planet that rolls sideways!',
  target: 1
 },
 {
  id: 'dig_mars_3',
  planetId: 'mars',
  shortText: 'Dig 3 on Mars!',
  prompt: 'Dig up 3 Mars treasures with the rover!',
  target: 3
 },
 {
  id: 'visit_venus',
  planetId: 'venus',
  shortText: 'Blow Venus clouds!',
  prompt: 'Find Venus, the hottest cloudy planet, and blow away 3 clouds!',
  target: 3
 },
 {
  id: 'mercury_geysers',
  planetId: 'mercury',
  shortText: 'Pop 3 geysers!',
  prompt: 'Visit tiny Mercury near the Sun and pop 3 sparkling geysers!',
  target: 3
 },
 {
  id: 'jupiter_storm',
  planetId: 'jupiter',
  shortText: 'Swirl biggest planet!',
  prompt: 'Visit Jupiter, the biggest planet, and swirl its giant storm!',
  target: 1
 },
 {
  id: 'saturn_crystals',
  planetId: 'saturn',
  shortText: '4 ring crystals!',
  prompt: 'Slide on Saturn’s icy rings and collect 4 musical crystals!',
  target: 4
 },
 {
  id: 'moon_jumps',
  planetId: 'moon',
  shortText: '3 Moon jumps!',
  prompt: 'Do 3 super-high bouncy jumps on the Moon!',
  target: 3
 },
 {
  id: 'earth_spin',
  planetId: 'earth',
  shortText: 'Day to night!',
  prompt: 'Spin Earth from sunny day to starry night!',
  target: 1
 },
 {
  id: 'neptune_kite',
  planetId: 'neptune',
  shortText: '3 star clouds!',
  prompt: 'Fly the kite on windy Neptune and catch 3 star clouds!',
  target: 3
 },
 {
  id: 'custom_land',
  planetId: 'custom',
  shortText: 'Land on My Planet!',
  prompt: 'Open My Planet and tap Land Rocket to visit your silly world!',
  target: 1
 }
];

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

/* ===== Surprise Treasures for Mars ===== */
const STAR_MINI = (r = 13, fill = '#A67F58') =>
 `<path d="M0 ${-r}l${(r * .29).toFixed(1)} ${(r * .61).toFixed(1)} ${(r * .67).toFixed(1)} ${(r * .09).toFixed(1)} ${(-r * .49).toFixed(1)} ${(r * .47).toFixed(1)} ${(r * .12).toFixed(1)} ${(r * .66).toFixed(1)} ${(-r * .59).toFixed(1)} ${(-r * .32).toFixed(1)} ${(-r * .59).toFixed(1)} ${(r * .32).toFixed(1)} ${(r * .12).toFixed(1)} ${(-r * .66).toFixed(1)} ${(-r * .49).toFixed(1)} ${(-r * .47).toFixed(1)} ${(r * .67).toFixed(1)} ${(-r * .09).toFixed(1)}z" fill="${fill}"/>`;

const MARS_SURPRISES = [
 { id: 'crystal', svg: '<path d="M0 -34L18 -6L8 16H-8L-18 -6z" fill="#7BF2FF" stroke="#2FA8C4" stroke-width="3"/><path d="M0 -34L6 -4L0 16L-6 -4z" fill="#D5FBFF" opacity=".7"/>' },
 { id: 'worm', svg: '<path d="M-24 12Q-20 -18 -4 -14T12 -24" stroke="#6BE675" stroke-width="14" fill="none" stroke-linecap="round"/><circle cx="14" cy="-26" r="9" fill="#6BE675"/><circle cx="11" cy="-28" r="2.5" fill="#22304F"/><circle cx="18" cy="-28" r="2.5" fill="#22304F"/>' },
 { id: 'duck', svg: '<path d="M-24 2Q-12 -4 -2 -2Q22 -8 24 6Q20 18 0 18Q-20 18 -24 2z" fill="#FFD93D"/><circle cx="10" cy="-14" r="14" fill="#FFD93D"/><path d="M22 -17L34 -13L22 -8z" fill="#FF8A2B"/><circle cx="14" cy="-18" r="3" fill="#22304F"/>' },
 { id: 'fossil', svg: '<circle r="20" fill="#E6D9C3" stroke="#B5A184" stroke-width="3"/>' + STAR_MINI(13, '#A67F58') },
 { id: 'robot', svg: '<line x1="0" y1="-28" x2="0" y2="-38" stroke="#8FA5C4" stroke-width="4"/><circle cx="0" cy="-40" r="5" fill="#FF5E7E"/><rect x="-20" y="-26" width="40" height="34" rx="8" fill="#B6C7DC" stroke="#5C7699" stroke-width="3"/><circle cx="-8" cy="-12" r="5" fill="#FFCF33"/><circle cx="8" cy="-12" r="5" fill="#FFCF33"/><rect x="-10" y="-2" width="20" height="5" rx="2" fill="#22304F"/>' },
 { id: 'flower', svg: '<path d="M0 16V-12" stroke="#57D1A4" stroke-width="6" stroke-linecap="round"/><circle cx="-12" cy="-14" r="9" fill="#FF79B0"/><circle cx="12" cy="-14" r="9" fill="#FF79B0"/><circle cx="0" cy="-26" r="9" fill="#FF79B0"/><circle cx="0" cy="-2" r="9" fill="#FF79B0"/><circle cy="-14" r="7" fill="#FFE047"/>' },
 { id: 'boot', svg: '<path d="M-10 -24H10V-2Q28 0 28 16H-14V-24z" fill="#69B4FF" stroke="#296BB5" stroke-width="3" stroke-linejoin="round"/><rect x="-16" y="12" width="46" height="8" rx="4" fill="#FFCF33"/>' }
];

/* ===== Persistence (reads legacy se-state-v1 seamlessly) ===== */
function freshState(){
 const stickers = {};
 for(const id of PLANET_IDS) stickers[id] = false;
 return {
  pilot: 'bunny',
  stickers,
  customEdited: false,
  custom: {
   color: DEFAULT_CUSTOM.color,
   pattern: DEFAULT_CUSTOM.pattern,
   ring: DEFAULT_CUSTOM.ring,
   aliens: DEFAULT_CUSTOM.aliens.map(a => ({ type: a.type, x: a.x, y: a.y }))
  },
  missionId: MISSIONS[0].id,
  missionsDone: 0,
  factIdx: {}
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
  if(parsed && typeof parsed.missionId === 'string' && MISSIONS.some(m => m.id === parsed.missionId)){
   base.missionId = parsed.missionId;
  }
  if(parsed && Number.isFinite(parsed.missionsDone) && parsed.missionsDone >= 0){
   base.missionsDone = parsed.missionsDone | 0;
  }
  if(parsed && parsed.factIdx && typeof parsed.factIdx === 'object'){
   for(const k of Object.keys(parsed.factIdx)){
    const v = parsed.factIdx[k] | 0;
    if(v >= 0 && v < 3) base.factIdx[k] = v;
   }
  }
 }catch(e){}
 return base;
}

function saveState(st){
 try{ localStorage.setItem(STORAGE_KEY, JSON.stringify(st)); }catch(e){}
}

SE.data = {
 LINES,
 STORAGE_KEY,
 SOLAR_ORDER,
 PLANET_IDS,
 COUNT_WORDS,
 WORLDS,
 MISSIONS,
 BUILD_COLORS,
 BUILD_PATTERNS,
 BUILD_RINGS,
 ALIEN_TYPES,
 DEFAULT_CUSTOM,
 MARS_SURPRISES,
 colorById,
 freshState,
 loadState,
 saveState
};
})();
