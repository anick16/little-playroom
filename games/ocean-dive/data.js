(function(){
'use strict';

const Playroom = window.Playroom = window.Playroom || {};
const OD = Playroom.oceanDive = Playroom.oceanDive || {};

/* ===== Spoken prompts (auto-prefixed with 'ocean-dive:') =====
   All 26 original keys are preserved verbatim for backward compatibility
   with existing parent recordings. */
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

 /* Phase 3 additions */
 shy_cue: 'Shh... hold super still so it swims close!',
 snap_any: 'Snap! What a great underwater photo!',
 mission_new: 'New ocean mission! Let\u2019s explore!',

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
 bottle: 'A message in a bottle! A secret postcard from the sea!',
 q_pick: 'Pick a mission!',
 q_locked: 'Finish the one before to open this!',
 q_done: 'Mission complete! What a brave ocean explorer!',
 q_gold: 'Wow! No wrong guesses! You earned a gold star!',
 q_yes: 'Yes! You got it!',
 q_snack: 'Give it a snack! Tap the food button.',
 q_no: 'Not that one. Keep looking!',
 q_f_clownfish: 'Can you find a clownfish? Peek where it hides!',
 q_f_seahorse: 'Can you find a seahorse? Peek where it hides!',
 q_f_turtle: 'Can you find a sea turtle? Give it a snack!',
 q_f_dolphin: 'Can you find a dolphin? Swim down to the blue water and give it a snack!',
 q_r_octopus: 'Who has three hearts and can change color?',
 q_r_whale: 'Find the biggest animal of all!',
 q_r_jellyfish: 'Who has no brain and no bones? Hold very still!',
 q_r_seahorse: 'Which daddy carries the babies?',
 q_r_turtle: 'Who swims with a shell on its back?',
 q_r_dolphin: 'Who talks with clicks and whistles?',
 q_p_manta: 'Take a photo of the fish that flies like a big kite!',
 q_p_squid: 'Take a photo of the one that squirts ink!',
 q_p_dolphin: 'Take a photo of the one that jumps and whistles!',
 q_p_clownfish: 'Take a photo of the orange fish with white stripes!',
 q_p_whale: 'Take a photo of the biggest animal!',
 q_s_turtle: 'Snack time! Drop food for the sea turtle!',
 q_s_dolphin: 'Snack time! Drop food for the dolphin!',
 q_s_manta: 'Snack time! Drop food for the manta ray!',
 q_s2_turtle: 'Now take the sea turtle’s photo!',
 q_s2_dolphin: 'Now take the dolphin’s photo!',
 q_s2_manta: 'Now take the manta ray’s photo!',
 q_d_a: 'Deep dive! Find the fish with a lantern on its head, then the octopus with little ears, then the biggest animal. Remember!',
 q_d_b: 'Deep dive! Find the octopus with little ears, then the one with no bones, then the fish that sparkles in the dark. Remember!',
 q_d_c: 'Deep dive! Find the one with three hearts, then the fish that sparkles in the dark, then the sea turtle. Remember!'
};

const STORAGE_KEY = 'od-state-v1';
const WORLD_H = 3200;
const COUNT_WORDS = ['One!', 'Two!', 'Three!', 'Four!', 'Five!', 'Six!'];

/* ===== Depth zones ===== */
const ZONES = [
 { id: 'reef', label: 'Sunny Reef', zoneTag: 'SUNNY REEF', y0: 0, y1: 800, color: '#2BB5D4', top: '#43D2EA', bot: '#1E8EB8', hint: 'hint_reef', icon: 'sun' },
 { id: 'blue', label: 'Blue Water', zoneTag: 'BLUE WATER', y0: 800, y1: 1600, color: '#1E73B8', top: '#1E8EB8', bot: '#164E94', hint: 'hint_blue', icon: 'waves' },
 { id: 'twilight', label: 'Twilight', zoneTag: 'TWILIGHT SEA', y0: 1600, y1: 2400, color: '#283174', top: '#164E94', bot: '#161C4D', hint: 'hint_twilight', icon: 'moon' },
 { id: 'dark', label: 'Deep Dark', zoneTag: 'DEEP DARK', y0: 2400, y1: 3200, color: '#0A102A', top: '#161C4D', bot: '#060918', hint: 'hint_dark', icon: 'lantern' }
];

/* ===== 12 main creatures + 2 rare surprises (3 facts each) ===== */
const CREATURES = [
 /* Sunny Reef */
 {
  id: 'clownfish', name: 'Clownfish', zone: 'reef', mech: 'hide', scale: 1.0, speed: 52, yMin: 180, yMax: 720, trick: 'flip', color: '#FF7A2F',
  facts: [
   'Clownfish live safely inside tickly sea anemones!',
   'Their bright orange and white stripes make them easy to spot on a reef.',
   'They clean the anemone by nibbling away tiny bits of leftover food.'
  ]
 },
 {
  id: 'seahorse', name: 'Seahorse', zone: 'reef', mech: 'hide', scale: 0.95, speed: 28, yMin: 240, yMax: 740, trick: 'bob', color: '#FFB833',
  facts: [
   'Seahorse daddies carry their babies in a tummy pouch!',
   'Seahorses use their curly tails to hold onto seaweed like a hug.',
   'Each eye can look in a different direction at the same time!'
  ]
 },
 {
  id: 'turtle', name: 'Sea Turtle', zone: 'reef', mech: 'food', scale: 1.15, speed: 36, yMin: 190, yMax: 680, trick: 'spin', color: '#45B36B',
  facts: [
   'Sea turtles can hold their breath for hours!',
   'Their front flippers work like big wings to glide through water.',
   'Sea turtles swim back to the very same beach where they were born.'
  ]
 },

 /* Blue Water */
 {
  id: 'dolphin', name: 'Dolphin', zone: 'blue', mech: 'food', scale: 1.15, speed: 72, yMin: 880, yMax: 1380, trick: 'jump', color: '#58B6F0',
  facts: [
   'Dolphins talk to each other with clicks and whistles!',
   'Each dolphin has its own special whistle that works like a name.',
   'They breathe air through a blowhole right on top of their head.'
  ]
 },
 {
  id: 'jellyfish', name: 'Jellyfish', zone: 'blue', mech: 'still', scale: 1.0, speed: 22, yMin: 920, yMax: 1520, trick: 'pulse', color: '#F58AE0',
  facts: [
   'Jellyfish have no brain and no bones!',
   'They are mostly made of water, so sunlight can shine right through them.',
   'Jellyfish wiggle their soft bell like a little umbrella to float up!'
  ]
 },
 {
  id: 'whale', name: 'Blue Whale', zone: 'blue', mech: 'photo', scale: 1.45, speed: 24, yMin: 1020, yMax: 1440, trick: 'spout', color: '#4287CC', photoOnly: true,
  facts: [
   'The blue whale is the biggest animal ever on Earth!',
   'Its heart is about the size of a little car!',
   'Blue whales sing super low songs that travel for miles underwater.'
  ]
 },

 /* Twilight */
 {
  id: 'octopus', name: 'Octopus', zone: 'twilight', mech: 'hide', scale: 1.1, speed: 36, yMin: 1700, yMax: 2320, trick: 'color', color: '#FF6B9E',
  facts: [
   'An octopus has three hearts and can change color!',
   'It has eight wiggly arms covered with sticky suction cups.',
   'Octopuses are super smart and love squeezing into cozy hiding spots.'
  ]
 },
 {
  id: 'squid', name: 'Squid', zone: 'twilight', mech: 'still', scale: 1.0, speed: 46, yMin: 1680, yMax: 2280, trick: 'zoom', color: '#B392F7',
  facts: [
   'Squids shoot a cloud of ink and zoom away fast!',
   'They have eight arms plus two extra long stretchy tentacles.',
   'Squids swim backward like a little water rocket!'
  ]
 },
 {
  id: 'manta', name: 'Manta Ray', zone: 'twilight', mech: 'food', scale: 1.2, speed: 50, yMin: 1740, yMax: 2300, trick: 'glide', color: '#46619E',
  facts: [
   'Manta rays glide like giant kites underwater!',
   'They love doing happy underwater somersaults when they eat!',
   'Every manta ray has its own spotted belly pattern like a fingerprint.'
  ]
 },

 /* Deep Dark */
 {
  id: 'anglerfish', name: 'Anglerfish', zone: 'dark', mech: 'light', scale: 1.05, speed: 30, yMin: 2490, yMax: 3020, trick: 'lantern', color: '#395A7A', glows: true,
  facts: [
   'Anglerfish have a glowing lantern right on their head!',
   'They live super deep where sunlight never reaches.',
   'Tiny glowing helpers inside the lantern make it shine in the dark!'
  ]
 },
 {
  id: 'glowfish', name: 'Lanternfish', zone: 'dark', mech: 'light', scale: 0.95, speed: 56, yMin: 2470, yMax: 3060, trick: 'sparkle', color: '#4BF2FF', glows: true,
  facts: [
   'Lanternfish sparkle with light in the dark sea!',
   'They have rows of tiny glowing dots along their tummy.',
   'At night, huge schools swim upward together to look for snacks!'
  ]
 },
 {
  id: 'dumbo', name: 'Dumbo Octopus', zone: 'dark', mech: 'light', scale: 1.05, speed: 30, yMin: 2560, yMax: 3040, trick: 'flap', color: '#FF9CE3', glows: true,
  facts: [
   'Dumbo octopuses flap little ears to swim!',
   'Those cute flaps are actually soft fins on top of its head.',
   'They are the deepest-living octopuses in the whole ocean!'
  ]
 },

 /* Rare surprises */
 {
  id: 'golden_seahorse', name: 'Golden Seahorse', zone: 'reef', mech: 'hide', scale: 1.05, speed: 34, yMin: 300, yMax: 1350, trick: 'sparkle', color: '#FFD84D', rare: true, glows: true,
  facts: [
   'A rare golden seahorse shimmers like sunken treasure!',
   'Real seahorses can change colors to hide in yellow coral.',
   'You found a sparkling secret friend of the Sunny Reef!'
  ]
 },
 {
  id: 'bottle', name: 'Message Bottle', zone: 'twilight', mech: 'hide', scale: 0.95, speed: 0, yMin: 600, yMax: 2350, trick: 'bottle', color: '#8FE0CF', rare: true, propOnly: true,
  facts: [
   'A secret postcard drifted across the ocean inside a glass bottle!',
   'Ocean currents carry floating bottles all around the world.',
   'Inside this one is a friendly postcard from a happy dolphin!'
  ]
 }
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

/* ===== Aquarium Decorations (5 base + 4 mission unlockables) ===== */
const BASE_DECOR_TYPES = ['plant_kelp', 'plant_coral', 'castle', 'chest', 'arch'];
const UNLOCK_DECOR_TYPES = ['pirate_ship', 'giant_clam', 'bubble_volcano', 'rainbow_coral'];
const DECOR_TYPES = BASE_DECOR_TYPES.concat(UNLOCK_DECOR_TYPES);
const DECOR_NAMES = {
 pirate_ship: 'Sunken Pirate Ship',
 giant_clam: 'Giant Clam Pearl',
 bubble_volcano: 'Bubble Volcano',
 rainbow_coral: 'Rainbow Coral'
};

/* ===== Gentle, Skippable Dive Missions ===== */
const MISSIONS = [
 {
  id: 'feed_3',
  shortText: 'Feed 3 sea animals!',
  prompt: 'Drop food and feed 3 hungry sea animals!',
  target: 3,
  iconId: 'turtle'
 },
 {
  id: 'deep_glow_2',
  shortText: '2 glowing friends!',
  prompt: 'Dive to the Deep Dark and find 2 glowing friends!',
  target: 2,
  iconId: 'anglerfish'
 },
 {
  id: 'snap_2_photos',
  shortText: 'Snap 2 photos!',
  prompt: 'Use your submarine camera to snap 2 fun sea photos!',
  target: 2,
  iconId: 'dolphin'
 },
 {
  id: 'shy_friend',
  shortText: 'Meet a shy friend!',
  prompt: 'Hold super still to meet a shy Jellyfish or Squid!',
  target: 1,
  iconId: 'jellyfish'
 },
 {
  id: 'book_3_hearts',
  shortText: '3 hearts in book!',
  prompt: 'Open your Picture Book and tap the animal with 3 hearts!',
  target: 1,
  iconId: 'octopus'
 },
 {
  id: 'peek_2_hides',
  shortText: 'Peek 2 hiding spots!',
  prompt: 'Peek inside 2 hiding spots in the ocean!',
  target: 2,
  iconId: 'clownfish'
 },
 {
  id: 'book_biggest',
  shortText: 'Biggest in book!',
  prompt: 'Open your Picture Book and tap the biggest animal ever on Earth!',
  target: 1,
  iconId: 'whale'
 },
 {
  id: 'aquarium_tricks',
  shortText: '3 Aquarium tricks!',
  prompt: 'Visit your Aquarium and tap 3 sea friends to see their tricks!',
  target: 3,
  iconId: 'seahorse'
 }
];

/* ===== Persistence (reads legacy od-state-v1 seamlessly) ===== */
function freshState(){
 return {
  pilot: 'bunny',
  discovered: {},
  photos: {},
  pinnedPhotos: [],
  light: 'aqua',
  decorations: [
   { id: 'd1', type: 'plant_kelp', x: -240 },
   { id: 'd2', type: 'chest', x: 210 }
  ],
  unlockedDecor: [],
  creaturePos: {},
  missionId: MISSIONS[0].id,
  missionsDone: 0,
  factIdx: {},
  nextDecorId: 10,
  track: { done: {}, gold: {} }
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
  if(parsed.photos && typeof parsed.photos === 'object'){
   for(const c of CREATURES){
    if(parsed.photos[c.id]) base.photos[c.id] = true;
   }
  }
  /* Auto-seed whale photo if whale was already discovered in legacy save */
  if(base.discovered.whale && !base.photos.whale){
   base.photos.whale = true;
  }
  if(Array.isArray(parsed.pinnedPhotos)){
   base.pinnedPhotos = parsed.pinnedPhotos
    .filter(id => typeof id === 'string' && CREATURE_BY_ID[id] && base.photos[id])
    .filter((id, idx, arr) => arr.indexOf(id) === idx)
    .slice(0, 4);
  }
  if(!base.pinnedPhotos.length && base.photos.whale){
   base.pinnedPhotos = ['whale'];
  }
  if(Array.isArray(parsed.unlockedDecor)){
   base.unlockedDecor = parsed.unlockedDecor
    .filter(t => UNLOCK_DECOR_TYPES.includes(t))
    .filter((t, idx, arr) => arr.indexOf(t) === idx);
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
   base.nextDecorId = Math.max(base.nextDecorId, base.decorations.length + 10);
  }
  if(parsed.creaturePos && typeof parsed.creaturePos === 'object'){
   for(const c of CREATURES){
    const cp = parsed.creaturePos[c.id];
    if(cp && Number.isFinite(cp.x) && Number.isFinite(cp.y)){
     base.creaturePos[c.id] = { x: cp.x, y: cp.y };
    }
   }
  }
  if(typeof parsed.missionId === 'string' && MISSIONS.some(m => m.id === parsed.missionId)){
   base.missionId = parsed.missionId;
  }
  if(Number.isFinite(parsed.missionsDone) && parsed.missionsDone >= 0){
   base.missionsDone = parsed.missionsDone | 0;
  }
  if(parsed.track) base.track = Playroom.quest ? Playroom.quest.cleanTrack(parsed.track) : parsed.track;
  if(parsed.factIdx && typeof parsed.factIdx === 'object'){
   for(const k of Object.keys(parsed.factIdx)){
    const v = parsed.factIdx[k] | 0;
    if(v >= 0 && v < 3) base.factIdx[k] = v;
   }
  }
  if(Number.isFinite(parsed.nextDecorId) && parsed.nextDecorId > base.nextDecorId){
   base.nextDecorId = parsed.nextDecorId | 0;
  }
 }catch(e){}
 return base;
}

function saveState(st){
 try{ localStorage.setItem(STORAGE_KEY, JSON.stringify(st)); }catch(e){}
}

OD.data = {
 LINES,
 STORAGE_KEY,
 WORLD_H,
 COUNT_WORDS,
 ZONES,
 CREATURES,
 MAIN_CREATURES,
 RARE_CREATURES,
 CREATURE_BY_ID,
 OCTO_COLORS,
 LIGHTS,
 LIGHT_BY_ID,
 BASE_DECOR_TYPES,
 UNLOCK_DECOR_TYPES,
 DECOR_TYPES,
 DECOR_NAMES,
 MISSIONS,
 freshState,
 loadState,
 saveState
};
})();
