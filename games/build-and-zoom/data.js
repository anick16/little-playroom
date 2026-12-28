/* Build & Zoom: spoken lines, car parts, stages, roads and the save */
(function(){
'use strict';

const Playroom = window.Playroom = window.Playroom || {};

/* ===== Voice prompts (editable in the Grown-ups panel) ===== */
const LINES = {
 home: 'Build your car! Then press go!',
 places: 'Where should we drive today?',
 drive: 'Hold the go button to drive. Let go to slow down!',
 easy: 'Here we go! Tap to beep the horn!',
 mud: 'Uh oh, sticky mud! What could help our car?',
 ice: 'Whoa, slippery snow! What could help our car?',
 dark: 'It’s very dark in the tunnel! What could help our car?',
 again: 'Good thinking! Let’s try a different one.',
 fix_big: 'Big wheels! They roll right over the mud!',
 fix_snow: 'Snow tires! They grip the slippery snow!',
 fix_lights: 'Headlights on! Now we can see!',
 finish: 'You made it! What a great drive!',
 car: 'Little car!',
 jeep: 'Jeep!',
 pickup: 'Pickup truck!',
 race: 'Race car!',
 garbage: 'Garbage truck! Let’s pick up the bins!',
 fire: 'Fire truck! Let’s put out the little fires!',
 road: 'Road wheels!',
 big: 'Big wheels!',
 snow: 'Snow tires!',
 lights: 'Headlights!',
 rack: 'Roof rack!',
 flag: 'Flag!',
 creek: 'Splash, deep water! What could help our car?',
 climb: 'Wow, what a steep hill! What could help our car?',
 drift: 'A big pile of snow! What could help our car?',
 fix_floats: 'Floats on! Now our car can swim!',
 fix_rocket: 'Rocket on! Up, up, up we go!',
 fix_plow: 'A snow plow! Crash, right through the snow!',
 bridge: 'Wobbly bridge! Bouncy, bouncy!',
 rally: 'It’s the big rally! Drive with your friends!',
 locked: 'Finish the road before this one, and it will open!',
 horn: 'Music horn!',
 floats: 'Floats!',
 rocket: 'Rocket!',
 plow: 'Snow plow!',
 crown: 'Golden crown!',
 won_horn: 'You made it! You won a music horn!',
 won_floats: 'You made it! You won the floats! They’re in your garage.',
 won_rocket: 'You made it! You won the rocket! It’s in your garage.',
 won_plow: 'You made it! You won the snow plow! It’s in your garage.',
 won_crown: 'You finished the big rally! Here is your golden crown!',
 pack: 'Only two helpers fit! Look at the road, then pick.',
 full: 'It’s full! Take one off first.',
 cake: 'Carry the cake! Let go of go on the bumps.',
 cakeOops: 'Oh no, the cake flew off! Here it comes back. Slow down on the bumps!',
 gap: 'A big jump! These wheels are too slow. What could help our car?',
 fix_road: 'Fast road wheels! Now hold go all the way!',
 gapAgain: 'Whoops! Up we float. Hold go all the way to the jump!',
 gold: 'Wow! You earned a gold star!',
 maker: 'Make your own road! Tap the pieces.',
 makerEmpty: 'Put a piece on the road first!',
 newPieces: 'You made it! You won new road pieces!'
};

/* ===== Parts. Positions are measured from the axle line, front of the car to the right ===== */
const BODIES = [
 { id: 'car', label: 'CAR', wheels: [-76, 78], max: 430, lamp: [122, -26], roof: [4, -99, 74], pole: [-112, -44], cab: [30, -53, .19], rear: -126, front: 130, horn: [74, -54], crown: [32, -99] },
 { id: 'jeep', label: 'JEEP', wheels: [-76, 76], max: 420, lamp: [116, -36], roof: [-14, -121, 104], pole: [-110, -52], cab: [14, -53, .24], rear: -120, front: 122, horn: [86, -56], crown: [28, -122] },
 { id: 'pickup', label: 'PICKUP', wheels: [-84, 86], max: 420, lamp: [130, -28], roof: [30, -107, 62], pole: [-126, -46], cab: [36, -56, .21], rear: -142, front: 138, horn: [110, -54], crown: [52, -106] },
 { id: 'race', label: 'RACE CAR', wheels: [-86, 90], max: 480, lamp: [132, -10], roof: null, pole: [-112, -52], cab: [-8, -40, .24], rear: -134, front: 144, horn: [66, -36], crown: [-4, -76] },
 { id: 'garbage', label: 'GARBAGE', wheels: [-92, 92], max: 400, lamp: [136, -22], roof: [96, -119, 52], pole: [-140, -120], cab: [100, -66, .22], pickup: 'bin', rear: -168, front: 142, horn: [66, -126], crown: [-56, -126] },
 { id: 'fire', label: 'FIRE', wheels: [-92, 94], max: 420, lamp: [142, -22], roof: null, pole: [-142, -92], cab: [104, -56, .22], pickup: 'fire', rear: -152, front: 148, horn: [120, -108], crown: [42, -118] }
];
const WHEELS = [
 { id: 'road', label: 'ROAD', r: 27 },
 { id: 'big', label: 'BIG', r: 40 },
 { id: 'snow', label: 'SNOW', r: 31 }
];
const EXTRAS = [
 { id: 'lights', label: 'LIGHTS' },
 { id: 'rack', label: 'RACK' },
 { id: 'flag', label: 'FLAG' },
 { id: 'horn', label: 'HORN' },
 { id: 'floats', label: 'FLOATS' },
 { id: 'rocket', label: 'ROCKET' },
 { id: 'plow', label: 'PLOW' },
 { id: 'crown', label: 'CROWN' }
];
const FREE_EXTRAS = ['lights', 'rack', 'flag']; // the others are won by finishing a road
const COLORS = ['#E5432D', '#F7B32B', '#3FA34D', '#2F8FD8', '#8F5BC9', '#F0709B'];

/* What gets a car through each tricky bit of road */
const HAZARDS = {
 mud: { need: 'big', ask: 'mud' },
 ice: { need: 'snow', ask: 'ice' },
 tunnel: { need: 'lights', ask: 'dark' },
 creek: { need: 'floats', ask: 'creek' },
 climb: { need: 'rocket', ask: 'climb' },
 drift: { need: 'plow', ask: 'drift' },
 gap: { need: 'road', ask: 'gap' }
};
/* The parts that get past something. Stages 6 and 9 have room for only two of them */
const HELPERS = ['lights', 'floats', 'rocket', 'plow'];
const hasPart = (car, part) => car.wheels === part || car.extras.includes(part);

/* ===== Stages, opened one after another. A road is a list of pieces: [kind, length, height] ===== */
const FARM = { sky: ['#8FD6FF', '#DDF5FF'], ground: '#7CC95E', deep: '#5FAE49', road: '#B98A5A', edge: '#9A6E43', far: '#A9DC8C', mid: '#8CCB6E' };
const PLACES = [
 { id: 'hills', label: 'BACKYARD HILLS', reward: 'horn', ahead: ['ramp'],
  sky: ['#7FD0FF', '#E3F7FF'], ground: '#86D266', deep: '#68B84E', road: '#D9B98A', edge: '#B8966A', far: '#BCE6A6', mid: '#9AD67F',
  pieces: [['flat', 500], ['hill', 560, 70], ['hill', 520, 55], ['flat', 200], ['ramp', 400, 95], ['flat', 420], ['bumps', 500, 14], ['flat', 200], ['boost', 240], ['flat', 80], ['hill', 720, 130], ['flat', 260], ['ramp', 420, 105], ['flat', 460], ['hill', 500, 80], ['hill', 520, 95], ['flat', 200], ['boost', 240], ['flat', 60], ['ramp', 430, 120], ['flat', 800]] },
 Object.assign({ id: 'creek', label: 'MUDDY CREEK', reward: 'floats', ahead: ['mud', 'creek'] }, FARM,
  { pieces: [['flat', 500], ['hill', 560, 70], ['flat', 260], ['mud', 620], ['flat', 300], ['creek', 560], ['flat', 320], ['hill', 600, 90], ['bumps', 500, 14], ['flat', 300], ['mud', 520], ['flat', 280], ['ramp', 420, 105], ['flat', 460], ['creek', 640], ['flat', 300], ['hill', 600, 80], ['flat', 700]] }),
 { id: 'ridge', label: 'TIMBER RIDGE', reward: 'rocket', ahead: ['climb', 'bridge'],
  sky: ['#FFC98A', '#FFEBD0'], ground: '#5E9E5A', deep: '#477E46', road: '#A9825C', edge: '#85643F', far: '#C9A7C0', mid: '#7FAF7A', peaks: true,
  pieces: [['flat', 500], ['hill', 500, 60], ['flat', 300], ['climb', 1100, 220], ['flat', 260], ['bridge', 800], ['flat', 260], ['bumps', 600, 16], ['flat', 240], ['boost', 240], ['flat', 80], ['ramp', 430, 115], ['flat', 460], ['bridge', 900], ['flat', 300], ['climb', 1200, 250], ['flat', 700]] },
 { id: 'snow', label: 'SNOWY PASS', reward: 'plow', ahead: ['ice', 'drift', 'tunnel'],
  sky: ['#A9CBF2', '#F1F7FF'], ground: '#F2F8FF', deep: '#C9DDF2', road: '#8E9BB0', edge: '#74829A', far: '#C5D8F0', mid: '#DCE8F7', peaks: true,
  pieces: [['flat', 480], ['hill', 640, 90], ['flat', 300], ['ice', 1240, 190], ['flat', 340], ['drift', 200], ['flat', 420], ['tunnel', 760], ['flat', 300], ['ramp', 430, 110], ['flat', 460], ['drift', 200], ['flat', 340], ['ice', 1080, 150], ['flat', 300], ['tunnel', 820], ['flat', 700]] },
 { id: 'rally', label: 'NIGHT RALLY', reward: 'crown', ahead: ['friends'], rally: true,
  sky: ['#1B2456', '#4B4C93'], ground: '#4A5078', deep: '#383D63', road: '#5E6485', edge: '#8890B5', far: '#2B346C', mid: '#363F7C', night: true,
  pieces: [['flat', 600], ['boost', 240], ['flat', 80], ['ramp', 430, 110], ['flat', 440], ['mud', 520], ['flat', 300], ['creek', 520], ['flat', 320], ['bridge', 700], ['flat', 260], ['climb', 1050, 210], ['flat', 300], ['tunnel', 720], ['flat', 340], ['drift', 200], ['flat', 340], ['ice', 1000, 150], ['flat', 280], ['boost', 240], ['flat', 60], ['ramp', 430, 120], ['flat', 850]] },

 /* Harder roads: each adds one new thing to think about, and glows the answer later */
 Object.assign({ id: 'pack', label: 'PACK SMART', scene: 'creek', ahead: ['friends'], pack: true, glowAfter: 2 }, FARM, { make: packRoad }),
 { id: 'cake', label: 'CAKE DELIVERY', scene: 'hills', ahead: ['cake', 'rough'], cake: true, glowAfter: 2,
  sky: ['#FFB7D0', '#FFEAF2'], ground: '#86D266', deep: '#68B84E', road: '#D9B98A', edge: '#B8966A', far: '#BCE6A6', mid: '#9AD67F',
  pieces: [['flat', 620], ['rough', 620, 17], ['flat', 420], ['hill', 620, 80], ['flat', 420], ['rough', 700, 17], ['flat', 360], ['ramp', 430, 105], ['flat', 520], ['rough', 560, 17], ['flat', 420], ['rough', 760, 17], ['flat', 750]] },
 { id: 'gap', label: 'BIG GAP', scene: 'ridge', ahead: ['mud', 'gap'], glowAfter: 2,
  sky: ['#FFC98A', '#FFEBD0'], ground: '#5E9E5A', deep: '#477E46', road: '#A9825C', edge: '#85643F', far: '#C9A7C0', mid: '#7FAF7A', peaks: true,
  pieces: [['flat', 500], ['mud', 520], ['flat', 320], ['gap', 1180, 90], ['flat', 300], ['mud', 520], ['flat', 340], ['gap', 1180, 90], ['flat', 300], ['hill', 620, 90], ['flat', 700]] },
 { id: 'grand', label: 'GRAND RALLY', scene: 'rally', ahead: ['friends', 'cake', 'gap'], rally: true, pack: true, cake: true, glowAfter: 3,
  sky: ['#1B2456', '#4B4C93'], ground: '#4A5078', deep: '#383D63', road: '#5E6485', edge: '#8890B5', far: '#2B346C', mid: '#363F7C', night: true, make: grandRoad }
];

/* The road maker's pieces. A piece opens when its stage has been finished (no stage: open from the start) */
const PIECES = [
 { id: 'hill', road: [['hill', 620, 90]] },
 { id: 'ramp', road: [['ramp', 430, 115], ['flat', 200]] },
 { id: 'boost', road: [['boost', 240], ['flat', 100]] },
 { id: 'mud', road: [['mud', 560]] },
 { id: 'tunnel', road: [['tunnel', 700]] },
 { id: 'bumps', road: [['bumps', 560, 16]], from: 'hills' },
 { id: 'creek', road: [['flat', 120], ['creek', 540]], from: 'creek' },
 { id: 'bridge', road: [['bridge', 760]], from: 'ridge' },
 { id: 'climb', road: [['climb', 1000, 210]], from: 'ridge' },
 { id: 'drift', road: [['flat', 100], ['drift', 200], ['flat', 100]], from: 'snow' },
 { id: 'ice', road: [['ice', 960, 150]], from: 'snow' },
 { id: 'rough', road: [['flat', 200], ['rough', 620, 17]], from: 'cake' },
 { id: 'gap', road: [['gap', 1180, 90]], from: 'gap' }
];
const ROAD_SLOTS = 6;
const hasPiece = (st, p) => !p.from || st.stages[p.from] > 0;

/* A child's own road */
function makerPlace(slots){
 const pieces = [['flat', 500]];
 for(const id of slots){
  const p = PIECES.find(q => q.id === id);
  if(p) pieces.push(...p.road, ['flat', 260]);
 }
 pieces.push(['flat', 560]);
 return Object.assign({ id: 'maker', label: 'MY ROAD', scene: 'hills', custom: true, cake: slots.includes('rough'), glowAfter: 1, pieces }, FARM);
}

/* Pack Smart and the Grand Rally ask for a different pair of helpers each time */
function pickTwo(){
 const kinds = ['creek', 'drift', 'tunnel', 'climb'];
 const a = kinds.splice(Math.floor(Math.random() * kinds.length), 1)[0];
 const b = kinds.splice(Math.floor(Math.random() * kinds.length), 1)[0];
 return [a, b];
}
function hazardPiece(kind){
 return { creek: ['creek', 540], drift: ['drift', 200], tunnel: ['tunnel', 700], climb: ['climb', 1000, 210], mud: ['mud', 520], ice: ['ice', 960, 150] }[kind];
}
function packRoad(){
 const [a, b] = pickTwo();
 const ground = Math.random() < .5 ? 'mud' : 'ice';
 const pieces = [['flat', 500]];
 for(const k of [a, ground, b, 'hill', ground, a, b]) pieces.push(k === 'hill' ? ['hill', 620, 90] : hazardPiece(k), ['flat', 380]);
 pieces.push(['flat', 450]);
 return { pieces, ahead: [a, ground, b] };
}
function grandRoad(){
 const [a, b] = pickTwo();
 const pieces = [['flat', 500], hazardPiece('mud'), ['flat', 320], ['gap', 1180, 90], ['flat', 300], hazardPiece(a), ['flat', 420],
  ['rough', 640, 17], ['flat', 360], hazardPiece('ice'), ['flat', 340], hazardPiece(b), ['flat', 420], ['rough', 620, 17], ['flat', 300], hazardPiece('mud'), ['flat', 800]];
 return { pieces, ahead: ['mud', a, 'gap', b, 'ice'] };
}

/* A stage is open if it is the first, the one before is finished, or it has been finished itself */
const isOpen = (st, i) => i >= 0 && i < PLACES.length && (i === 0 || st.stages[PLACES[i - 1].id] > 0 || st.stages[PLACES[i].id] > 0);
const hasExtra = (st, id) => FREE_EXTRAS.includes(id) || PLACES.some(p => p.reward === id && st.stages[p.id] > 0);

const STEP = 10;
const smooth = u => u * u * (3 - 2 * u);
const SHAPE = {
 hill: u => Math.sin(Math.PI * u) ** 2,
 bumps: u => Math.sin(Math.PI * u * 5) ** 2,
 rough: u => Math.sin(Math.PI * u * 7) ** 2,
 climb: u => u < .4 ? smooth(u / .4) : u < .55 ? 1 : 1 - smooth((u - .55) / .45),
 ice: u => u < .42 ? smooth(u / .42) : u < .58 ? 1 : 1 - smooth((u - .58) / .42)
};
const RAMP_LIP = .62; // a wooden ramp rises to its lip, then drops away, so the car jumps
const GAP = { run: 520, lip: 780, far: 1080 }; // inside a gap piece: run-up, then ramp, then the hole

/* Turns a stage into heights every STEP units, its special pieces, tricky bits, and things to collect */
function buildRoad(place){
 const heights = [];
 const zones = [];
 let x = 0;
 for(const [kind, len, h] of place.pieces){
  for(let d = 0; d < len; d += STEP) heights.push(SHAPE[kind] ? SHAPE[kind](d / len) * (h || 0) : 0);
  if(kind === 'gap'){
   zones.push(Object.assign({ kind, x0: x, x1: x + len, lip: x + GAP.lip, far: x + GAP.far, stop: x + 60 }, HAZARDS.gap));
   zones.push({ kind: 'ramp', x0: x + GAP.run, x1: x + GAP.lip + 40, lip: x + GAP.lip, h: h || 90 });
  }else if(kind !== 'flat' && kind !== 'hill' && kind !== 'bumps'){
   const zone = { kind, x0: x, x1: x + len, h: h || 0 };
   if(kind === 'ramp') zone.lip = x + len * RAMP_LIP;
   if(HAZARDS[kind]){
    const at = { ice: len * .2, mud: 170, tunnel: 20, creek: -130, climb: 40, drift: -150 }[kind];
    Object.assign(zone, { stop: x + at }, HAZARDS[kind]);
   }
   zones.push(zone);
  }
  x += len;
 }
 heights.push(0);
 const length = x;
 const finish = length - 420;
 const ground = px => {
  const p = Math.max(0, Math.min(length - 1, px)) / STEP;
  const i = Math.floor(p);
  const a = heights[i] || 0;
  return a + ((heights[i + 1] === undefined ? a : heights[i + 1]) - a) * (p - i);
 };
 const ramps = zones.filter(z => z.kind === 'ramp');
 /* What the wheels roll on: the ground, or a ramp standing on it */
 const height = px => {
  const r = ramps.find(z => px >= z.x0 && px < z.lip);
  return r ? r.h * Math.pow((px - r.x0) / (r.lip - r.x0), 1.5) : ground(px);
 };
 const items = [];
 const clear = { mud: [90, 60], tunnel: [90, 60], creek: [150, 120], drift: [200, 100], ramp: [30, 90], gap: [60, 60] };
 const count = Math.max(4, Math.min(12, Math.round((finish - 400) / 350)));
 for(let i = 0; i < count; i++){
  let px = 620 + i * (finish - 900) / (count - 1);
  for(const z of zones) if(clear[z.kind] && px > z.x0 - clear[z.kind][0] && px < z.x1 + clear[z.kind][1]) px = z.x1 + clear[z.kind][1] + 20 + i % 3 * 40;
  if(px < finish - 80 && !items.some(q => Math.abs(q - px) < 55)) items.push(px);
 }
 return { height, ground, zones, hazards: zones.filter(z => z.need), length, finish, items };
}

/* ===== Save (bz-state-v1) ===== */
const STORE_KEY = 'bz-state-v1';
const DEFAULT_CARS = [
 { body: 'car', wheels: 'road', color: '#E5432D', extras: [] },
 { body: 'garbage', wheels: 'road', color: '#3FA34D', extras: [] },
 { body: 'pickup', wheels: 'road', color: '#2F8FD8', extras: [] }
];
const known = (list, id, fallback) => list.some(o => o.id === id) ? id : fallback;

function cleanCar(c, base){
 c = c && typeof c === 'object' ? c : {};
 return {
  body: known(BODIES, c.body, base.body),
  wheels: known(WHEELS, c.wheels, base.wheels),
  color: COLORS.includes(c.color) ? c.color : base.color,
  extras: Array.isArray(c.extras) ? EXTRAS.map(e => e.id).filter(id => c.extras.includes(id)) : base.extras.slice()
 };
}

function loadState(){
 let d = {};
 try{ d = JSON.parse(localStorage.getItem(STORE_KEY)) || {}; }catch(e){}
 if(typeof d !== 'object') d = {};
 const stages = {};
 for(const p of PLACES) stages[p.id] = Math.max(0, ((d.stages || {})[p.id]) | 0);
 return {
  cups: Math.max(0, d.cups | 0),
  slot: Math.max(0, Math.min(2, d.slot | 0)),
  easy: !!d.easy,
  stages,
  gold: Object.fromEntries(PLACES.filter(p => (d.gold || {})[p.id]).map(p => [p.id, true])),
  road: (Array.isArray(d.road) ? d.road : []).filter(id => PIECES.some(p => p.id === id)).slice(0, ROAD_SLOTS),
  cars: DEFAULT_CARS.map((base, i) => cleanCar((d.cars || [])[i], base))
 };
}

function saveState(st){
 try{ localStorage.setItem(STORE_KEY, JSON.stringify(st)); }catch(e){}
}

Playroom.buildZoomData = { LINES, BODIES, WHEELS, EXTRAS, COLORS, PLACES, HAZARDS, STEP, STORE_KEY, hasPart, isOpen, hasExtra, HELPERS, PIECES, ROAD_SLOTS, hasPiece, makerPlace, buildRoad, loadState, saveState };
})();
