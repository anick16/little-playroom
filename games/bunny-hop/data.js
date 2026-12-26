(function(){
'use strict';

const Playroom = window.Playroom = window.Playroom || {};
const BH = Playroom.bunnyHop = Playroom.bunnyHop || {};

const STORAGE_KEY = 'bh-state-v1';
const TILE = 64;
const GROUND_ROW = 8;
const BUILDER_COLS = 36;
const BUILDER_ROWS = 9;

/* ===== Parent-recordable spoken prompts (auto-prefixed 'bunny-hop:') ===== */
const LINES = {
 home: 'Bear\u2019s party invitations blew away! Pick a world to hop and find them!',
 meadow: 'Hop through Sunny Meadow! Bounce on flowers and peek in secret burrows!',
 beach: 'Splash into Sandy Beach! Ride floating bubbles and bounce beach balls!',
 snow: 'Slide into Snowy Hills! Push growing snowballs and slide with Penguin!',
 balloon: 'Ooh, a Balloon! Hold jump to float way up high!',
 cape: 'Super Cape! Hold jump in the air to glide!',
 giant: 'Giant Carrot Snack! Now Bunny is huge and stompy!',
 acorn: 'Shiny golden acorn!',
 cave: 'You found a secret carrot cave!',
 bird: 'Tweet tweet! Little bird carried you right back!',
 invite: 'Hooray! You found Bear\u2019s party invitation!',
 party: 'Yay! Bear\u2019s party is on! Time to celebrate!',
 builder: 'Build your own Bunny Hop level! Drag pieces in, then tap Play!',
 bridge_help: 'I added a helper bridge so Bunny can always reach the end!'
};

/* ===== 3 Worlds ===== */
const WORLDS = {
 meadow: {
  id: 'meadow',
  name: 'MEADOW',
  label: 'Sunny Meadow',
  levels: ['m1', 'm2', 'm3'],
  skyGrad: 'bhSkyMeadow',
  groundTop: '#5CC95B',
  groundFill: '#B07B4A',
  hillColor: '#7FD978',
  accent: '#4FB854',
  cardBg: '#DFF7D8',
  partyTitle: 'MEADOW PICNIC PARTY!'
 },
 beach: {
  id: 'beach',
  name: 'BEACH',
  label: 'Sandy Beach',
  levels: ['b1', 'b2', 'b3'],
  skyGrad: 'bhSkyBeach',
  groundTop: '#FFE499',
  groundFill: '#E0B463',
  hillColor: '#48C2E8',
  accent: '#FF9A3C',
  cardBg: '#FFF0C7',
  partyTitle: 'BEACH LUAU PARTY!'
 },
 snow: {
  id: 'snow',
  name: 'SNOW',
  label: 'Snowy Hills',
  levels: ['s1', 's2', 's3'],
  skyGrad: 'bhSkySnow',
  groundTop: '#FFFFFF',
  groundFill: '#A3CCE6',
  hillColor: '#D6ECFA',
  accent: '#489DE0',
  cardBg: '#DCF0FF',
  partyTitle: 'SNOW COCOA PARTY!'
 }
};

/* Helper: arc of guiding carrots between two tile points */
function carrotArc(x0, y0, x1, y1, count = 4, arcH = 1.6){
 const out = [];
 for(let i = 0; i < count; i++){
  const u = count === 1 ? 0.5 : i / (count - 1);
  const x = x0 + (x1 - x0) * u;
  const y = y0 + (y1 - y0) * u - Math.sin(u * Math.PI) * arcH;
  out.push([Number(x.toFixed(2)), Number(y.toFixed(2))]);
 }
 return out;
}

/* ===== 9 Crafted Short Levels (3 per world, 3 golden acorns each) ===== */
const LEVELS = {
 /* ---------- MEADOW ---------- */
 m1: {
  id: 'm1', world: 'meadow', num: 1, title: 'FLOWER HOP', length: 44, finishX: 41,
  ground: [
   { x: 0, w: 9, y: 7 },
   { x: 11, w: 7, y: 7 },
   { x: 20, w: 9, y: 7 },
   { x: 31, w: 13, y: 7 }
  ],
  platforms: [
   { x: 13, w: 3, y: 4.5 },
   { x: 23, w: 4, y: 4 },
   { x: 34, w: 3, y: 4.2 }
  ],
  flowers: [
   { x: 8.2, y: 7 },
   { x: 16.5, y: 7 },
   { x: 28.2, y: 7 },
   { x: 32.5, y: 7 }
  ],
  hedgehogs: [
   { x: 24, y: 7, xMin: 21, xMax: 27 }
  ],
  burrows: [
   { x: 14.5, y: 7, caveId: 'm1_cave' }
  ],
  caves: {
   m1_cave: {
    acornIdx: 0,
    carrots: [[3, 5.8], [4, 5.2], [5, 4.8], [6, 5.2], [7, 5.8], [8, 5.2], [9, 4.8], [10, 5.2], [11, 5.8]],
    acornPos: [7, 3.6]
   }
  },
  boxes: [
   { x: 21.5, y: 5.1, power: 'balloon' }
  ],
  acorns: [
   { x: 14.5, y: 6.2, inCave: 'm1_cave' },
   { x: 14.5, y: 3.1 },
   { x: 35.5, y: 2.8 }
  ],
  carrots: [
   [4, 6], [5, 6], [6, 6],
   ...carrotArc(8.2, 5.8, 12.2, 5.8, 4, 2.0),
   [13.5, 3.5], [15.5, 3.5],
   ...carrotArc(17.5, 5.8, 20.5, 5.8, 3, 1.4),
   [24, 3], [25.5, 3],
   ...carrotArc(28.5, 5.8, 31.8, 5.8, 4, 1.8),
   [37, 6], [38.5, 6], [39.5, 6]
  ]
 },
 m2: {
  id: 'm2', world: 'meadow', num: 2, title: 'CAPE MEADOW', length: 48, finishX: 45,
  ground: [
   { x: 0, w: 8, y: 7 },
   { x: 10, w: 6, y: 6 },
   { x: 18, w: 8, y: 7 },
   { x: 29, w: 7, y: 6 },
   { x: 38, w: 10, y: 7 }
  ],
  platforms: [
   { x: 12, w: 3, y: 3.4 },
   { x: 21, w: 4, y: 3.6 },
   { x: 31, w: 3, y: 3.2 }
  ],
  flowers: [
   { x: 7.2, y: 7 },
   { x: 15.2, y: 6 },
   { x: 25.2, y: 7 },
   { x: 35.2, y: 6 }
  ],
  hedgehogs: [
   { x: 20.5, y: 7, xMin: 18.8, xMax: 24 },
   { x: 32, y: 6, xMin: 29.8, xMax: 34.5 }
  ],
  burrows: [
   { x: 40, y: 7, caveId: 'm2_cave' }
  ],
  caves: {
   m2_cave: {
    acornIdx: 2,
    carrots: [[3, 5.5], [4.5, 4.6], [6, 5.5], [7.5, 4.6], [9, 5.5], [10.5, 4.6], [12, 5.5]],
    acornPos: [7.5, 3.3]
   }
  },
  boxes: [
   { x: 11.5, y: 4.1, power: 'cape' }
  ],
  acorns: [
   { x: 13.5, y: 2.1 },
   { x: 23, y: 2.2 },
   { x: 40, y: 6.2, inCave: 'm2_cave' }
  ],
  carrots: [
   [3, 6], [4.5, 6], [6, 6],
   ...carrotArc(7.5, 5.6, 10.8, 4.6, 4, 1.8),
   ...carrotArc(15.5, 4.4, 20.5, 5.2, 5, 1.8),
   ...carrotArc(25.5, 5.5, 29.8, 4.4, 4, 1.8),
   [32, 2.2], [33.5, 2.2],
   ...carrotArc(35.8, 4.6, 39.2, 5.8, 4, 1.2),
   [42, 6], [43.5, 6]
  ]
 },
 m3: {
  id: 'm3', world: 'meadow', num: 3, title: 'STOMPY GROVE', length: 50, finishX: 47,
  ground: [
   { x: 0, w: 10, y: 7 },
   { x: 12, w: 10, y: 7 },
   { x: 24, w: 10, y: 7 },
   { x: 36, w: 14, y: 7 }
  ],
  platforms: [
   { x: 5, w: 3, y: 4.2 },
   { x: 16, w: 4, y: 3.8 },
   { x: 27, w: 4, y: 4.2 },
   { x: 39, w: 4, y: 3.8 }
  ],
  flowers: [
   { x: 4.2, y: 7 },
   { x: 11.2, y: 7 },
   { x: 21.2, y: 7 },
   { x: 33.2, y: 7 },
   { x: 37.8, y: 7 }
  ],
  hedgehogs: [
   { x: 14.5, y: 7, xMin: 12.8, xMax: 19 },
   { x: 26.5, y: 7, xMin: 24.8, xMax: 32 },
   { x: 42, y: 7, xMin: 38.5, xMax: 44.5 }
  ],
  burrows: [
   { x: 29, y: 7, caveId: 'm3_cave' }
  ],
  caves: {
   m3_cave: {
    acornIdx: 1,
    carrots: [[2.5, 5.6], [4, 5], [5.5, 4.4], [7, 4.4], [8.5, 5], [10, 5.6], [11.5, 5.6]],
    acornPos: [6.5, 3.2]
   }
  },
  boxes: [
   { x: 8, y: 5.1, power: 'giant' },
   { x: 25, y: 5.1, power: 'balloon' }
  ],
  acorns: [
   { x: 6.5, y: 2.8 },
   { x: 29, y: 6.2, inCave: 'm3_cave' },
   { x: 41, y: 2.4 }
  ],
  carrots: [
   [3, 6], [6, 3.1], [7.2, 3.1],
   ...carrotArc(9.5, 5.8, 12.5, 5.8, 4, 1.8),
   [16.5, 2.7], [18, 2.7], [19.5, 2.7],
   ...carrotArc(21.5, 5.6, 24.8, 5.6, 4, 1.8),
   ...carrotArc(33.2, 5.6, 36.8, 5.6, 4, 1.8),
   [40, 2.7], [42, 2.7], [44.5, 6], [45.5, 6]
  ]
 },

 /* ---------- BEACH ---------- */
 b1: {
  id: 'b1', world: 'beach', num: 1, title: 'BUBBLE COVE', length: 46, finishX: 43,
  ground: [
   { x: 0, w: 9, y: 7 },
   { x: 11, w: 8, y: 7 },
   { x: 22, w: 8, y: 7 },
   { x: 33, w: 13, y: 7 }
  ],
  platforms: [
   { x: 13, w: 4, y: 4.0 },
   { x: 25, w: 4, y: 3.4 },
   { x: 36, w: 3, y: 4.1 }
  ],
  flowers: [
   { x: 8.2, y: 7 },
   { x: 32.0, y: 7 }
  ],
  crabs: [
   { x: 16, y: 7 },
   { x: 28, y: 7 }
  ],
  bubbles: [
   { x: 10.2, yBot: 7.4, yTop: 2.8 },
   { x: 20.6, yBot: 7.4, yTop: 2.2 },
   { x: 31.4, yBot: 7.4, yTop: 2.8 }
  ],
  boxes: [
   { x: 12.2, y: 5.1, power: 'balloon' }
  ],
  acorns: [
   { x: 15, y: 2.6 },
   { x: 27, y: 2.0 },
   { x: 37.5, y: 2.7 }
  ],
  carrots: [
   [3.5, 6], [5, 6], [6.5, 6],
   [10.2, 5.8], [10.2, 4.4], [10.2, 3.2],
   [14, 2.9], [16, 2.9],
   [20.6, 5.6], [20.6, 4.0],
   [26, 2.3], [28, 2.3],
   [31.4, 5.4], [31.4, 3.8],
   [39, 6], [40.5, 6], [41.5, 6]
  ]
 },
 b2: {
  id: 'b2', world: 'beach', num: 2, title: 'CRAB PIER', length: 48, finishX: 45,
  ground: [
   { x: 0, w: 8, y: 7 },
   { x: 10, w: 9, y: 6 },
   { x: 22, w: 9, y: 7 },
   { x: 34, w: 14, y: 7 }
  ],
  platforms: [
   { x: 12, w: 4, y: 3.1 },
   { x: 24, w: 4, y: 3.6 },
   { x: 37, w: 4, y: 3.5 }
  ],
  flowers: [
   { x: 7.2, y: 7 },
   { x: 18.2, y: 6 }
  ],
  crabs: [
   { x: 14.5, y: 6 },
   { x: 27, y: 7 },
   { x: 41, y: 7 }
  ],
  bubbles: [
   { x: 20.4, yBot: 7.4, yTop: 2.5 },
   { x: 32.5, yBot: 7.4, yTop: 2.2 }
  ],
  boxes: [
   { x: 23, y: 5.1, power: 'cape' }
  ],
  acorns: [
   { x: 14, y: 1.8 },
   { x: 26, y: 2.3 },
   { x: 39, y: 2.1 }
  ],
  carrots: [
   [3, 6], [4.5, 6], [6, 6],
   ...carrotArc(7.4, 5.8, 10.6, 4.6, 4, 1.8),
   [13, 2.1], [15, 2.1],
   [20.4, 5.4], [20.4, 4.0],
   [25, 2.5], [27, 2.5],
   [32.5, 5.4], [32.5, 3.8],
   [38, 2.4], [40, 2.4], [42.5, 6], [43.5, 6]
  ]
 },
 b3: {
  id: 'b3', world: 'beach', num: 3, title: 'SUNSET SHORE', length: 50, finishX: 47,
  ground: [
   { x: 0, w: 9, y: 7 },
   { x: 12, w: 9, y: 7 },
   { x: 24, w: 10, y: 6 },
   { x: 37, w: 13, y: 7 }
  ],
  platforms: [
   { x: 6, w: 3, y: 4.1 },
   { x: 14, w: 4, y: 3.4 },
   { x: 27, w: 4, y: 3.0 },
   { x: 40, w: 3, y: 3.8 }
  ],
  flowers: [
   { x: 5.2, y: 7 },
   { x: 20.2, y: 7 },
   { x: 33.2, y: 6 }
  ],
  crabs: [
   { x: 16, y: 7 },
   { x: 29, y: 6 },
   { x: 43, y: 7 }
  ],
  bubbles: [
   { x: 10.6, yBot: 7.4, yTop: 2.4 },
   { x: 22.6, yBot: 7.4, yTop: 2.2 },
   { x: 35.6, yBot: 7.4, yTop: 2.5 }
  ],
  boxes: [
   { x: 8, y: 5.1, power: 'giant' },
   { x: 25.2, y: 4.1, power: 'balloon' }
  ],
  acorns: [
   { x: 16, y: 2.0 },
   { x: 29, y: 1.7 },
   { x: 41.5, y: 2.4 }
  ],
  carrots: [
   [3, 6], [6.8, 3.0], [8, 3.0],
   [10.6, 5.8], [10.6, 4.2],
   [15, 2.3], [17, 2.3],
   [22.6, 5.6], [22.6, 3.9],
   [28, 1.9], [30, 1.9],
   [35.6, 5.6], [35.6, 4.0],
   [44, 6], [45.5, 6]
  ]
 },

 /* ---------- SNOW ---------- */
 s1: {
  id: 's1', world: 'snow', num: 1, title: 'PENGUIN SLIDE', length: 46, finishX: 43,
  ground: [
   { x: 0, w: 12, y: 7, ice: true },
   { x: 14, w: 10, y: 7, ice: true },
   { x: 26, w: 8, y: 7, ice: true },
   { x: 36, w: 10, y: 7, ice: false }
  ],
  platforms: [
   { x: 8, w: 3, y: 4.0, ice: true },
   { x: 18, w: 4, y: 3.6, ice: true },
   { x: 29, w: 3, y: 4.0, ice: true }
  ],
  flowers: [
   { x: 11.2, y: 7 },
   { x: 23.2, y: 7 },
   { x: 33.2, y: 7 }
  ],
  snowballs: [
   { x: 5.5, y: 7 },
   { x: 16.5, y: 7 }
  ],
  penguin: { x: 2.4, y: 7 },
  boxes: [
   { x: 27.5, y: 5.1, power: 'cape' }
  ],
  acorns: [
   { x: 9.5, y: 2.6 },
   { x: 20, y: 2.2 },
   { x: 30.5, y: 2.6 }
  ],
  carrots: [
   [3.5, 6], [5, 6], [7, 6], [9, 6],
   ...carrotArc(11.4, 5.8, 14.5, 5.8, 4, 1.8),
   [19, 2.5], [21, 2.5],
   ...carrotArc(23.4, 5.8, 26.5, 5.8, 4, 1.8),
   ...carrotArc(33.4, 5.8, 36.5, 5.8, 4, 1.8),
   [38.5, 6], [40, 6], [41.5, 6]
  ]
 },
 s2: {
  id: 's2', world: 'snow', num: 2, title: 'SNOWBALL RUN', length: 48, finishX: 45,
  ground: [
   { x: 0, w: 10, y: 7, ice: true },
   { x: 12, w: 11, y: 7, ice: true },
   { x: 25, w: 10, y: 6, ice: true },
   { x: 37, w: 11, y: 7, ice: true }
  ],
  platforms: [
   { x: 14, w: 4, y: 3.4, ice: true },
   { x: 28, w: 4, y: 2.9, ice: true },
   { x: 40, w: 3, y: 4.0, ice: true }
  ],
  flowers: [
   { x: 9.2, y: 7 },
   { x: 22.2, y: 7 },
   { x: 34.2, y: 6 }
  ],
  snowballs: [
   { x: 4.5, y: 7 },
   { x: 15.5, y: 7 },
   { x: 27, y: 6 }
  ],
  penguin: { x: 2.2, y: 7 },
  boxes: [
   { x: 13.5, y: 5.1, power: 'balloon' }
  ],
  acorns: [
   { x: 16, y: 2.0 },
   { x: 30, y: 1.6 },
   { x: 41.5, y: 2.6 }
  ],
  carrots: [
   [3.5, 6], [6, 6], [8, 6],
   ...carrotArc(9.4, 5.8, 12.6, 5.8, 4, 1.8),
   [15, 2.3], [17, 2.3],
   ...carrotArc(22.4, 5.8, 25.6, 4.6, 4, 1.8),
   [29, 1.9], [31, 1.9],
   ...carrotArc(34.6, 4.4, 38.2, 5.6, 4, 1.6),
   [42, 6], [43.5, 6]
  ]
 },
 s3: {
  id: 's3', world: 'snow', num: 3, title: 'FROSTY SUMMIT', length: 50, finishX: 47,
  ground: [
   { x: 0, w: 10, y: 7, ice: true },
   { x: 12, w: 9, y: 7, ice: true },
   { x: 23, w: 11, y: 7, ice: true },
   { x: 36, w: 14, y: 7, ice: true }
  ],
  platforms: [
   { x: 5, w: 3, y: 4.0, ice: true },
   { x: 15, w: 4, y: 3.3, ice: true },
   { x: 27, w: 4, y: 3.5, ice: true },
   { x: 40, w: 4, y: 3.2, ice: true }
  ],
  flowers: [
   { x: 4.2, y: 7 },
   { x: 11.2, y: 7 },
   { x: 20.2, y: 7 },
   { x: 33.2, y: 7 },
   { x: 38.8, y: 7 }
  ],
  snowballs: [
   { x: 7, y: 7 },
   { x: 14.2, y: 7 },
   { x: 26, y: 7 },
   { x: 41.5, y: 7 }
  ],
  penguin: { x: 2.2, y: 7 },
  boxes: [
   { x: 9, y: 5.1, power: 'giant' },
   { x: 24.5, y: 5.1, power: 'cape' }
  ],
  acorns: [
   { x: 6.5, y: 2.6 },
   { x: 17, y: 2.0 },
   { x: 42, y: 1.8 }
  ],
  carrots: [
   [3, 6], [6, 2.9], [7.5, 2.9],
   ...carrotArc(10.5, 5.8, 13, 5.8, 4, 1.8),
   [16, 2.2], [18, 2.2],
   ...carrotArc(20.4, 5.8, 23.8, 5.8, 4, 1.8),
   [28, 2.4], [30, 2.4],
   ...carrotArc(33.4, 5.8, 36.8, 5.8, 4, 1.8),
   [41, 2.1], [43, 2.1], [44.5, 6], [45.5, 6]
  ]
 }
};

/* ===== Level Builder Starter Template & Auto-Finish Safety Helper ===== */
function createBlankCustomLevel(slotIndex, worldId = 'meadow'){
 const cells = {};
 /* Safe starting pad (cols 0..4) and finish pad (cols 30..35) */
 for(let c = 0; c <= 4; c++){ cells[`${c},7`] = 'ground'; cells[`${c},8`] = 'ground'; }
 for(let c = 7; c <= 14; c++){ cells[`${c},7`] = 'ground'; cells[`${c},8`] = 'ground'; }
 for(let c = 17; c <= 26; c++){ cells[`${c},7`] = 'ground'; cells[`${c},8`] = 'ground'; }
 for(let c = 29; c < BUILDER_COLS; c++){ cells[`${c},7`] = 'ground'; cells[`${c},8`] = 'ground'; }
 /* Starter fun pieces */
 cells['3,6'] = 'carrot';
 cells['8,6'] = 'flower';
 cells['11,6'] = 'carrot';
 cells['12,6'] = 'carrot';
 cells['19,5'] = 'box:balloon';
 cells['22,6'] = 'hedgehog';
 cells['24,5'] = 'acorn';
 cells['31,6'] = 'carrot';
 return {
  slot: slotIndex,
  world: WORLDS[worldId] ? worldId : 'meadow',
  cells
 };
}

/* Convert builder grid to playable level and automatically add bridges/flowers
   whenever a pit is wider than 3 tiles or a step climbs more than 2 tiles! */
function compileCustomLevel(slot){
 const src = slot || createBlankCustomLevel(0, 'meadow');
 const world = WORLDS[src.world] ? src.world : 'meadow';
 const cells = src.cells || {};

 const ground = [];
 const flowers = [];
 const carrots = [];
 const boxes = [];
 const acorns = [];
 const hedgehogs = [];
 const colTopY = new Array(BUILDER_COLS).fill(null);

 for(let c = 0; c < BUILDER_COLS; c++){
  let segStart = -1;
  for(let r = 0; r < BUILDER_ROWS; r++){
   const val = cells[`${c},${r}`];
   if(val === 'ground'){
    if(colTopY[c] === null || r < colTopY[c]) colTopY[c] = r;
    if(segStart < 0) segStart = r;
   }else{
    if(segStart >= 0){
     ground.push({ x: c, w: 1, y: segStart, h: r - segStart, ice: world === 'snow' });
     segStart = -1;
    }
    if(val === 'flower') flowers.push({ x: c + 0.5, y: r + 1 });
    else if(val === 'carrot') carrots.push([c + 0.5, r + 0.5]);
    else if(val && val.indexOf('box:') === 0){
     const pw = val.slice(4);
     boxes.push({ x: c + 0.5, y: r + 0.5, power: (pw === 'cape' || pw === 'giant') ? pw : 'balloon' });
    }
    else if(val === 'acorn') acorns.push({ x: c + 0.5, y: r + 0.5 });
    else if(val === 'hedgehog') hedgehogs.push({ x: c + 0.5, y: r + 1, xMin: Math.max(1, c - 2), xMax: Math.min(BUILDER_COLS - 3, c + 2.5) });
   }
  }
  if(segStart >= 0){
   ground.push({ x: c, w: 1, y: segStart, h: BUILDER_ROWS - segStart, ice: world === 'snow' });
  }
 }

 /* Ensure start & finish pads exist */
 for(const c of [0, 1, 2, 32, 33, 34, 35]){
  if(colTopY[c] === null){
   colTopY[c] = 7;
   ground.push({ x: c, w: 1, y: 7, h: 2, ice: world === 'snow' });
  }
 }

 /* Auto-finish safety helper: scan left-to-right for wide gaps (> 3 tiles) or high walls (> 2 tiles) */
 const bridges = [];
 let helperAdded = false;
 let lastSolidX = 0;
 let lastSolidY = colTopY[0] !== null ? colTopY[0] : 7;

 for(let c = 1; c < BUILDER_COLS; c++){
  if(colTopY[c] !== null){
   const gap = c - lastSolidX - 1;
   if(gap > 3){
    const by = Math.max(lastSolidY, colTopY[c]);
    bridges.push({ x: lastSolidX + 1, w: gap, y: by, bridge: true });
    helperAdded = true;
   }
   const rise = lastSolidY - colTopY[c];
   if(rise > 2){
    const hasFlowerNear = flowers.some(f => Math.abs(f.x - (lastSolidX + 0.5)) < 2.2 && Math.abs(f.y - lastSolidY) < 1.5);
    if(!hasFlowerNear){
     flowers.push({ x: lastSolidX + 0.5, y: lastSolidY, helper: true });
     helperAdded = true;
    }
   }
   lastSolidX = c;
   lastSolidY = colTopY[c];
  }
 }

 /* Merge adjacent identical ground columns for cleaner rendering */
 const mergedGround = [];
 const byRow = {};
 for(const g of ground){
  const k = `${g.y},${g.h || 2}`;
  if(!byRow[k]) byRow[k] = [];
  byRow[k].push(g.x);
 }
 for(const k of Object.keys(byRow)){
  const [ys, hs] = k.split(',').map(Number);
  const xs = byRow[k].sort((a, b) => a - b);
  let sx = xs[0], prev = xs[0];
  for(let i = 1; i < xs.length; i++){
   if(xs[i] === prev + 1){
    prev = xs[i];
   }else{
    mergedGround.push({ x: sx, w: prev - sx + 1, y: ys, h: hs, ice: world === 'snow' });
    sx = prev = xs[i];
   }
  }
  mergedGround.push({ x: sx, w: prev - sx + 1, y: ys, h: hs, ice: world === 'snow' });
 }

 return {
  helperAdded,
  level: {
   id: 'custom_' + (src.slot || 0),
   world,
   num: 0,
   title: 'MY LEVEL',
   isCustom: true,
   customSlot: src.slot || 0,
   length: BUILDER_COLS,
   finishX: 33,
   ground: mergedGround,
   platforms: bridges,
   flowers,
   hedgehogs,
   crabs: [],
   bubbles: [],
   snowballs: [],
   burrows: [],
   caves: {},
   boxes,
   acorns: acorns.slice(0, 3),
   carrots
  }
 };
}

/* ===== Persistence ===== */
function freshState(){
 return {
  mode: 'easy',
  completed: {},
  acorns: {},
  parties: {},
  customLevels: [
   createBlankCustomLevel(0, 'meadow'),
   createBlankCustomLevel(1, 'beach'),
   createBlankCustomLevel(2, 'snow'),
   createBlankCustomLevel(3, 'meadow')
  ]
 };
}

function loadState(){
 const base = freshState();
 try{
  const raw = localStorage.getItem(STORAGE_KEY);
  if(!raw) return base;
  const parsed = JSON.parse(raw);
  if(!parsed || typeof parsed !== 'object') return base;
  if(parsed.mode === 'easy' || parsed.mode === 'explorer') base.mode = parsed.mode;
  if(parsed.completed && typeof parsed.completed === 'object'){
   for(const k of Object.keys(parsed.completed)){
    if(parsed.completed[k]) base.completed[k] = true;
   }
  }
  if(parsed.parties && typeof parsed.parties === 'object'){
   for(const k of Object.keys(parsed.parties)){
    if(parsed.parties[k]) base.parties[k] = true;
   }
  }
  if(parsed.acorns && typeof parsed.acorns === 'object'){
   for(const k of Object.keys(parsed.acorns)){
    if(Array.isArray(parsed.acorns[k])){
     base.acorns[k] = parsed.acorns[k].map(Boolean).slice(0, 3);
    }
   }
  }
  if(Array.isArray(parsed.customLevels)){
   for(let i = 0; i < 4; i++){
    const cl = parsed.customLevels[i];
    if(cl && typeof cl === 'object' && cl.cells && typeof cl.cells === 'object'){
     base.customLevels[i] = {
      slot: i,
      world: WORLDS[cl.world] ? cl.world : base.customLevels[i].world,
      cells: Object.assign({}, cl.cells)
     };
    }
   }
  }
 }catch(e){}
 return base;
}

function saveState(st){
 try{ localStorage.setItem(STORAGE_KEY, JSON.stringify(st)); }catch(e){}
}

BH.data = {
 STORAGE_KEY,
 TILE,
 GROUND_ROW,
 BUILDER_COLS,
 BUILDER_ROWS,
 LINES,
 WORLDS,
 LEVELS,
 createBlankCustomLevel,
 compileCustomLevel,
 freshState,
 loadState,
 saveState
};
})();
