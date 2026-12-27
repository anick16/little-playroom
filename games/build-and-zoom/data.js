/* Build & Zoom: spoken lines, car parts, places, roads and the save */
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
 flag: 'Flag!'
};

/* ===== Parts. Positions are measured from the axle line, front of the car to the right ===== */
const BODIES = [
 { id: 'car', label: 'CAR', wheels: [-76, 78], max: 430, lamp: [122, -26], roof: [4, -99, 74], pole: [-112, -44], cab: [30, -53, .19] },
 { id: 'jeep', label: 'JEEP', wheels: [-76, 76], max: 420, lamp: [116, -36], roof: [-14, -121, 104], pole: [-110, -52], cab: [14, -53, .24] },
 { id: 'pickup', label: 'PICKUP', wheels: [-84, 86], max: 420, lamp: [130, -28], roof: [30, -107, 62], pole: [-126, -46], cab: [36, -56, .21] },
 { id: 'race', label: 'RACE CAR', wheels: [-86, 90], max: 480, lamp: [132, -10], roof: null, pole: [-112, -52], cab: [-8, -40, .24] },
 { id: 'garbage', label: 'GARBAGE', wheels: [-92, 92], max: 400, lamp: [136, -22], roof: [96, -119, 52], pole: [-140, -120], cab: [100, -66, .22], pickup: 'bin' },
 { id: 'fire', label: 'FIRE', wheels: [-92, 94], max: 420, lamp: [142, -22], roof: null, pole: [-142, -92], cab: [104, -56, .22], pickup: 'fire' }
];
const WHEELS = [
 { id: 'road', label: 'ROAD', r: 27 },
 { id: 'big', label: 'BIG', r: 40 },
 { id: 'snow', label: 'SNOW', r: 31 }
];
const EXTRAS = [
 { id: 'lights', label: 'LIGHTS' },
 { id: 'rack', label: 'RACK' },
 { id: 'flag', label: 'FLAG' }
];
const COLORS = ['#E5432D', '#F7B32B', '#3FA34D', '#2F8FD8', '#8F5BC9', '#F0709B'];

/* What gets a car through each tricky bit of road */
const HAZARDS = {
 mud: { need: 'big', ask: 'mud' },
 ice: { need: 'snow', ask: 'ice' },
 tunnel: { need: 'lights', ask: 'dark' }
};
const hasPart = (car, part) => car.wheels === part || car.extras.includes(part);

/* ===== Places. A road is a list of pieces: [kind, length, height] ===== */
const PLACES = [
 { id: 'farm', label: 'MUDDY FARM', sky: ['#8FD6FF', '#DDF5FF'], ground: '#7CC95E', deep: '#5FAE49', road: '#B98A5A', edge: '#9A6E43', far: '#A9DC8C', mid: '#8CCB6E', ahead: ['mud'],
  pieces: [['flat', 500], ['hill', 620, 80], ['flat', 160], ['hill', 520, 60], ['flat', 260], ['mud', 620], ['flat', 280], ['ramp', 430, 105], ['flat', 420], ['bumps', 600, 15], ['flat', 220], ['hill', 760, 120], ['flat', 240], ['mud', 460], ['flat', 300], ['hill', 600, 90], ['hill', 560, 70], ['flat', 240], ['ramp', 430, 115], ['flat', 460], ['bumps', 700, 15], ['flat', 240], ['hill', 820, 140], ['flat', 260], ['mud', 700], ['flat', 280], ['ramp', 430, 120], ['flat', 700]] },
 { id: 'mountain', label: 'SNOWY MOUNTAIN', sky: ['#A9CBF2', '#F1F7FF'], ground: '#F2F8FF', deep: '#C9DDF2', road: '#8E9BB0', edge: '#74829A', far: '#C5D8F0', mid: '#DCE8F7', ahead: ['ice', 'tunnel'],
  pieces: [['flat', 480], ['hill', 640, 90], ['flat', 300], ['ice', 1240, 190], ['flat', 260], ['ramp', 430, 110], ['flat', 420], ['tunnel', 760], ['flat', 280], ['hill', 700, 110], ['bumps', 480, 14], ['flat', 220], ['ice', 1080, 150], ['flat', 260], ['ramp', 430, 115], ['flat', 460], ['hill', 640, 80], ['hill', 700, 120], ['flat', 280], ['tunnel', 900], ['flat', 260], ['bumps', 600, 14], ['flat', 220], ['ramp', 430, 120], ['flat', 700]] },
 { id: 'city', label: 'CITY AT NIGHT', sky: ['#1B2456', '#4B4C93'], ground: '#4A5078', deep: '#383D63', road: '#5E6485', edge: '#8890B5', far: '#2B346C', mid: '#363F7C', night: true, ahead: ['tunnel', 'mud'],
  pieces: [['flat', 520], ['bumps', 480, 14], ['flat', 200], ['hill', 700, 100], ['flat', 280], ['tunnel', 820], ['flat', 260], ['ramp', 430, 115], ['flat', 440], ['mud', 560], ['flat', 260], ['hill', 620, 90], ['flat', 200], ['ramp', 430, 105], ['flat', 460], ['tunnel', 640], ['flat', 280], ['bumps', 600, 14], ['hill', 760, 120], ['flat', 260], ['mud', 620], ['flat', 280], ['hill', 640, 90], ['flat', 200], ['ramp', 430, 120], ['flat', 700]] }
];

const STEP = 10;
const smooth = u => u * u * (3 - 2 * u);
const SHAPE = {
 flat: () => 0,
 mud: () => 0,
 tunnel: () => 0,
 hill: u => Math.sin(Math.PI * u) ** 2,
 bumps: u => Math.sin(Math.PI * u * 5) ** 2,
 ramp: u => u < .64 ? smooth(u / .64) : 1 - smooth((u - .64) / .36),
 ice: u => u < .42 ? smooth(u / .42) : u < .58 ? 1 : 1 - smooth((u - .58) / .42)
};

/* Turns a place into heights every STEP units, its tricky bits, and things to collect */
function buildRoad(place){
 const heights = [];
 const hazards = [];
 let x = 0;
 for(const [kind, len, h] of place.pieces){
  for(let d = 0; d < len; d += STEP) heights.push(SHAPE[kind](d / len) * (h || 0));
  if(HAZARDS[kind]){
   const stop = kind === 'ice' ? x + len * .2 : kind === 'mud' ? x + 170 : x + 20;
   hazards.push(Object.assign({ kind, x0: x, x1: x + len, stop }, HAZARDS[kind]));
  }
  x += len;
 }
 heights.push(0);
 const length = x;
 const finish = length - 420;
 const height = px => {
  const p = Math.max(0, Math.min(length - 1, px)) / STEP;
  const i = Math.floor(p);
  const a = heights[i] || 0;
  return a + ((heights[i + 1] === undefined ? a : heights[i + 1]) - a) * (p - i);
 };
 const items = [];
 for(let i = 0; i < 14; i++){
  let px = 620 + i * (finish - 900) / 13;
  for(const z of hazards) if(z.kind !== 'ice' && px > z.x0 - 90 && px < z.x1 + 60) px = z.x1 + 80 + i % 3 * 50;
  items.push(px);
 }
 return { height, hazards, length, finish, items };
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
 const done = {};
 for(const p of PLACES) done[p.id] = Math.max(0, ((d.done || {})[p.id]) | 0);
 return {
  cups: Math.max(0, d.cups | 0),
  slot: Math.max(0, Math.min(2, d.slot | 0)),
  easy: !!d.easy,
  done,
  cars: DEFAULT_CARS.map((base, i) => cleanCar((d.cars || [])[i], base))
 };
}

function saveState(st){
 try{ localStorage.setItem(STORE_KEY, JSON.stringify(st)); }catch(e){}
}

Playroom.buildZoomData = { LINES, BODIES, WHEELS, EXTRAS, COLORS, PLACES, HAZARDS, STEP, STORE_KEY, hasPart, buildRoad, loadState, saveState };
})();
