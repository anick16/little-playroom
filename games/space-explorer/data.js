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
 alien: 'Beep boop! A silly space alien!',
 q_pick: 'Pick a mission!',
 q_locked: 'Finish the one before to open this!',
 q_go_mercury: 'Can you fly to Mercury?',
 q_nope_mercury: 'That is Mercury. Try another one!',
 q_go_venus: 'Can you fly to Venus?',
 q_nope_venus: 'That is Venus. Try another one!',
 q_go_earth: 'Can you fly to Earth?',
 q_nope_earth: 'That is Earth. Try another one!',
 q_go_moon: 'Can you fly to the Moon?',
 q_nope_moon: 'That is the Moon. Try another one!',
 q_go_mars: 'Can you fly to Mars?',
 q_nope_mars: 'That is Mars. Try another one!',
 q_go_jupiter: 'Can you fly to Jupiter?',
 q_nope_jupiter: 'That is Jupiter. Try another one!',
 q_go_saturn: 'Can you fly to Saturn?',
 q_nope_saturn: 'That is Saturn. Try another one!',
 q_go_uranus: 'Can you fly to Uranus?',
 q_nope_uranus: 'That is Uranus. Try another one!',
 q_go_neptune: 'Can you fly to Neptune?',
 q_nope_neptune: 'That is Neptune. Try another one!',
 q_done: 'Mission complete! What a clever space explorer!',
 q_gold: 'Wow! No wrong turns! You earned a gold star!',
 q_r_mars: 'Fly to the red planet!',
 q_r_saturn: 'Which planet has big sparkly rings?',
 q_r_jupiter: 'Find the biggest planet of all!',
 q_r_uranus: 'Which planet rolls on its side?',
 q_r_venus: 'Find the hottest planet!',
 q_r_neptune: 'Which planet has the fastest wind?',
 q_r_earth: 'Fly to the planet where we live!',
 q_r_moon: 'Where can you jump super high?',
 q_o_mercury: 'Which planet is closest to the Sun?',
 q_o_earth: 'Find the third planet from the Sun!',
 q_o_venus: 'Which planet is second from the Sun?',
 q_o_jupiter: 'Find the planet right after Mars!',
 q_o_neptune: 'Which planet is farthest from the Sun?',
 q_o_uranus: 'Find the planet just before Neptune!',
 q_o_saturn: 'Find the planet right after Jupiter!',
 q_t_a: 'Delivery trip! Go to the Moon, then Mars, then Saturn. Remember!',
 q_t_b: 'Delivery trip! Go to Venus, then Jupiter, then the Moon. Remember!',
 q_t_c: 'Delivery trip! Go to Neptune, then Earth, then Mars. Remember!',
 q_t_d: 'Delivery trip! Go to Saturn, then Mercury, then Uranus, then Earth. Remember!',
 q_t_e: 'Delivery trip! Go to Jupiter, then Venus, then Neptune, then the Moon. Remember!',
 q_a_mars: 'Go to the red planet and dig up two treasures!',
 q_a_moon: 'Go where you can jump super high, and do three jumps!',
 q_a_neptune: 'Go to the windiest planet and catch three star clouds!',
 q_a_venus: 'Go to the hottest planet and blow away three clouds!',
 q_a_mercury: 'Go closest to the Sun and pop three geysers!'
};

const STORAGE_KEY = 'se-state-v1';
const SOLAR_ORDER = ['mercury', 'venus', 'earth', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune'];
const PLANET_IDS = ['mercury', 'venus', 'earth', 'moon', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune'];
const COUNT_WORDS = ['One!', 'Two!', 'Three!', 'Four!', 'Five!', 'Six!'];

/* ===== World Metadata & 3 Rotating Funny Science Facts per World ===== */
const WORLDS = {
 mercury: {
  id: 'mercury',
  name: 'MERCURY',
  spoken: 'Mercury',
  order: 1,
  subtitle: '#1 FROM THE SUN',
  accent: '#C9D0DC',
  facts: [
   'Mercury is the tiniest planet and zooms around the Sun like a super speedy race car! A whole year there is only 88 days, so your birthday would come about every three months!',
   'Mercury has no blanket of air, so daytime is hotter than a pizza oven and bedtime is colder than a giant popsicle!',
   'Mercury is covered in bumpy round craters from space rocks playing cosmic dodgeball!'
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
   'Venus is the hottest planet in space! It is so toasty you could bake a pizza just by setting it on a rock!',
   'Venus spins backward like a silly dizzy top, so the Sun rises in the opposite spot every day!',
   'Venus wears a super thick golden cloud coat that traps heat like a giant fluffy winter blanket!'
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
   'Earth is our awesome home, and the only planet in the whole universe known to have puppies, puddles, and pizza!',
   'Earth spins around like a giant merry-go-round once every day, giving us sunny playtime and starry nights!',
   'More than half of Earth is covered in splashy blue oceans! It is basically a giant floating water park!'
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
   'Gravity on the Moon is super light! If you jumped there, you could leap right over a pony!',
   'Footprints on the Moon stay there forever because there is no wind, no rain, and nobody sweeping with a broom!',
   'The Moon does not shine on its own! It acts like a giant space mirror bouncing sunshine down to us!'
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
   'Mars is bright rusty red because it is covered in iron dust, like a giant dusty red meatball in space!',
   'Mars has a volcano three times taller than Mount Everest! That is one humongous mountain to climb!',
   'Real robot rovers roll around Mars taking selfies, digging rocks, and leaving tire tracks in the red dust!'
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
   'Jupiter is so humongous that more than a thousand Earths could fit inside it like marbles in a giant jar!',
   'Jupiter\u2019s Great Red Spot is a swirly hurricane bigger than Earth that has been blowing for hundreds of years without getting tired!',
   'Jupiter has no solid ground to stand on! It is a giant fluffy ball of swirling gas clouds!'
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
   'Saturn is so surprisingly light that in a cosmic bathtub big enough, Saturn would actually float like a rubber ducky!',
   'Saturn\u2019s glittery rings are made of billions of icy snowballs and shiny rocks zooming in a giant hula hoop!',
   'A single year on Saturn takes almost thirty Earth years! Imagine waiting thirty years for your next birthday!'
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
   'Uranus got tipped right over on its side, so it rolls around the Sun like a giant icy bowling ball!',
   'Uranus smells a little bit like stinky rotten eggs up in its icy clouds! Good thing astronauts wear helmets!',
   'Uranus has skinny rings that go straight up and down instead of sideways! What a silly rebel planet!'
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
   'Neptune has the wildest, fastest winds in the solar system! Hold onto your hat or it will blow right into next week!',
   'Neptune is so far from the Sun that it takes one hundred and sixty five Earth years to go around just once!',
   'Neptune is a chilly deep blue ice giant where scientists think it might even rain tiny sparkly diamonds!'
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
   'Scientists have never seen a planet this silly, because you invented it all by yourself!',
   'Tap the colors, patterns, rings, and goofy aliens anytime to give your planet a wild new makeover!',
   'Tap Land Rocket to bounce around on your very own world and make your aliens giggle!'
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
  factIdx: {},
  track: { done: {}, gold: {} }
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
  if(parsed && parsed.track) base.track = Playroom.quest ? Playroom.quest.cleanTrack(parsed.track) : parsed.track;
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
