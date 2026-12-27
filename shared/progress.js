(function(){
'use strict';

const Playroom = window.Playroom = window.Playroom || {};

const STORAGE_KEY = 'lp-progress-v1';

const DEFAULT_CUSTOM_PLANET = {
 color: 'grape',
 pattern: 'spots',
 ring: 'rainbow',
 aliens: [
  { type: 'blob', x: -34, y: -22 },
  { type: 'antenna', x: 38, y: -62 }
 ]
};

const GAME_RESET_MAP = {
 'space-explorer': { storageKey: 'se-state-v1', prefix: 'space:' },
 'ocean-dive': { storageKey: 'od-state-v1', prefix: 'ocean:' },
 'bunny-hop': { storageKey: 'bh-state-v1', prefix: 'bunnyhop:' },
 'number-train': { storageKey: 'nt-state-v1', prefix: 'numtrain:' },
 'lily-pad-hop': { storageKey: 'lph-state-v1', prefix: 'lilyhop:' },
 'playroom-clock': { storageKey: 'pc-state-v1', prefix: 'clock:' },
 'little-kitchen': { storageKey: null, prefix: 'kitchen:' },
 'dress-up': { storageKey: null, prefix: 'dress:' },
 'pet-care': { storageKey: null, prefix: 'pet:' },
 'little-house': { storageKey: 'lh-state', prefix: 'house:' }
};

const MATH_LEVELS = ['starter', 'explorer', 'challenge'];
const AGE_FILTERS = ['all', '2-4', '4-6', '5-7'];
const REWARD_MODES = ['both', 'cheers', 'jokes'];

const DAILY_SURPRISES = [
 { id: 'space_comet', gameId: 'space-explorer', scene: 'saturn', title: 'PURPLE COMET', shortText: 'Purple Comet near Saturn!', spoken: 'Yay! You caught the Purple Comet near Saturn!', badgeKey: 'daily:space_comet', icon: 'comet', color: '#B57CFF' },
 { id: 'ocean_otter', gameId: 'ocean-dive', scene: 'reef', title: 'SEA OTTER', shortText: 'Sea Otter in Sunny Reef!', spoken: 'Yay! You met the cute Sea Otter in Sunny Reef!', badgeKey: 'daily:ocean_otter', icon: 'otter', color: '#C98A52' },
 { id: 'space_meteor', gameId: 'space-explorer', scene: 'moon', title: 'METEOR SHOWER', shortText: 'Meteor Shower on the Moon!', spoken: 'Yay! You caught the Meteor Sparkle Shower on the Moon!', badgeKey: 'daily:space_meteor', icon: 'meteor', color: '#FFE047' },
 { id: 'ocean_narwhal', gameId: 'ocean-dive', scene: 'blue', title: 'NARWHAL', shortText: 'Friendly Narwhal in Blue Water!', spoken: 'Yay! You swam with the Friendly Narwhal!', badgeKey: 'daily:ocean_narwhal', icon: 'narwhal', color: '#63C0F7' },
 { id: 'space_ufo', gameId: 'space-explorer', scene: 'mars', title: 'FRIENDLY UFO', shortText: 'Friendly UFO visiting Mars!', spoken: 'Beep boop! You waved to the Friendly UFO on Mars!', badgeKey: 'daily:space_ufo', icon: 'ufo', color: '#6BE675' },
 { id: 'ocean_rainbow_jelly', gameId: 'ocean-dive', scene: 'dark', title: 'RAINBOW JELLY', shortText: 'Rainbow Jelly in Deep Dark!', spoken: 'Whoa! You spotted the Glowing Rainbow Jelly!', badgeKey: 'daily:ocean_rainbow_jelly', icon: 'rainbow_jelly', color: '#FF79B0' }
];

const listeners = new Set();

function freshState(){
 return {
  v: 1,
  childName: '',
  wordLabels: true,
  dailyOffset: 0,
  pilotHats: {},
  wearPilotHat: true,
  bunnyHop: { speed: 1.0, jump: 1.0 },
  mathLevel: 'explorer',
  ageFilter: 'all',
  rewardMode: 'both',
  hiddenGames: {},
  badgeGames: {},
  treasures: {}
 };
}

function sanitizeName(raw){
 if(typeof raw !== 'string') return '';
 return raw
  .replace(/[^a-zA-Z0-9\s\-']/g, '')
  .replace(/\s+/g, ' ')
  .trim()
  .slice(0, 18);
}

function toTitleCase(name){
 if(!name) return '';
 return name.split(' ').map(word =>
  word ? word.charAt(0).toUpperCase() + word.slice(1).toLowerCase() : ''
 ).join(' ');
}

function readJson(key){
 try{
  const raw = localStorage.getItem(key);
  if(!raw) return null;
  return JSON.parse(raw);
 }catch(e){
  return null;
 }
}

function loadState(){
 const base = freshState();
 const parsed = readJson(STORAGE_KEY);
 if(!parsed || typeof parsed !== 'object') return base;
 base.childName = sanitizeName(parsed.childName);
 base.wordLabels = parsed.wordLabels !== false;
 base.dailyOffset = Number.isFinite(parsed.dailyOffset) ? (parsed.dailyOffset | 0) : 0;
 base.wearPilotHat = parsed.wearPilotHat !== false;
 if(parsed.bunnyHop && typeof parsed.bunnyHop === 'object'){
  const sp = Number(parsed.bunnyHop.speed);
  const jp = Number(parsed.bunnyHop.jump);
  if(Number.isFinite(sp)) base.bunnyHop.speed = Math.max(0.65, Math.min(1.4, sp));
  if(Number.isFinite(jp)) base.bunnyHop.jump = Math.max(0.75, Math.min(1.4, jp));
 }
 if(MATH_LEVELS.indexOf(parsed.mathLevel) >= 0){
  base.mathLevel = parsed.mathLevel;
 }
 if(AGE_FILTERS.indexOf(parsed.ageFilter) >= 0){
  base.ageFilter = parsed.ageFilter;
 }
 if(REWARD_MODES.indexOf(parsed.rewardMode) >= 0){
  base.rewardMode = parsed.rewardMode;
 }
 if(parsed.pilotHats && typeof parsed.pilotHats === 'object'){
  for(const k of Object.keys(parsed.pilotHats)){
   if(typeof parsed.pilotHats[k] === 'string' && parsed.pilotHats[k]){
    base.pilotHats[k] = parsed.pilotHats[k];
   }
  }
 }
 if(parsed.hiddenGames && typeof parsed.hiddenGames === 'object'){
  for(const k of Object.keys(parsed.hiddenGames)){
   if(parsed.hiddenGames[k]) base.hiddenGames[k] = true;
  }
 }
 if(parsed.badgeGames && typeof parsed.badgeGames === 'object'){
  for(const k of Object.keys(parsed.badgeGames)){
   if(parsed.badgeGames[k]) base.badgeGames[k] = true;
  }
 }
 if(parsed.treasures && typeof parsed.treasures === 'object'){
  for(const k of Object.keys(parsed.treasures)){
   const val = parsed.treasures[k];
   if(val && typeof val === 'object'){
    base.treasures[k] = Object.assign({ at: Date.now() }, val);
   }else if(val){
    base.treasures[k] = { at: Date.now() };
   }
  }
 }
 return base;
}

let state = loadState();

function saveState(){
 try{
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
 }catch(e){}
}

function notify(){
 listeners.forEach(fn => {
  try{ fn(state); }catch(e){}
 });
}

function customDiffersFromDefault(c){
 if(!c || typeof c !== 'object') return false;
 if(c.color !== DEFAULT_CUSTOM_PLANET.color) return true;
 if(c.pattern !== DEFAULT_CUSTOM_PLANET.pattern) return true;
 if(c.ring !== DEFAULT_CUSTOM_PLANET.ring) return true;
 if(!Array.isArray(c.aliens)) return false;
 if(c.aliens.length !== DEFAULT_CUSTOM_PLANET.aliens.length) return true;
 for(let i = 0; i < c.aliens.length; i++){
  const a = c.aliens[i];
  const d = DEFAULT_CUSTOM_PLANET.aliens[i];
  if(!a || a.type !== d.type || Math.round(a.x) !== d.x || Math.round(a.y) !== d.y){
   return true;
  }
 }
 return false;
}

function unlockInternal(key, meta){
 if(!key) return false;
 const prev = state.treasures[key];
 if(!prev){
  state.treasures[key] = Object.assign({ at: Date.now() }, meta || {});
  return { changed: true, isNew: true };
 }
 if(meta && typeof meta === 'object'){
  let changed = false;
  const next = Object.assign({}, prev);
  for(const mk of Object.keys(meta)){
   const mv = meta[mk];
   if(JSON.stringify(next[mk]) !== JSON.stringify(mv)){
    next[mk] = mv;
    changed = true;
   }
  }
  if(changed){
   state.treasures[key] = next;
   return { changed: true, isNew: false };
  }
 }
 return { changed: false, isNew: false };
}

function syncFromSaves(){
 let changed = false;

 /* 1. Space Explorer (se-state-v1) */
 const se = readJson('se-state-v1');
 if(se && typeof se === 'object'){
  if(se.stickers && typeof se.stickers === 'object'){
   for(const pid of Object.keys(se.stickers)){
    if(se.stickers[pid]){
     const r = unlockInternal('space:' + pid);
     if(r && r.changed) changed = true;
    }
   }
  }
  if(se.customEdited || customDiffersFromDefault(se.custom)){
   const r = unlockInternal('space:custom');
   if(r && r.changed) changed = true;
  }
 }

 /* 2. Ocean Dive (od-state-v1) */
 const od = readJson('od-state-v1');
 if(od && typeof od === 'object' && od.discovered && typeof od.discovered === 'object'){
  for(const cid of Object.keys(od.discovered)){
   if(od.discovered[cid]){
    const r = unlockInternal('ocean:' + cid);
    if(r && r.changed) changed = true;
   }
  }
 }

 /* 3. Little House (lh-state) */
 const lh = readJson('lh-state');
 if(lh && typeof lh === 'object'){
  const count = lh.stars | 0;
  const won = Array.isArray(lh.won) ? lh.won.filter(x => typeof x === 'string') : [];
  if(count > 0 || won.length > 0){
   const r = unlockInternal('house:stars', { count, won });
   if(r && r.changed) changed = true;
  }
 }

 /* 4. Bunny Hop Adventure (bh-state-v1) */
 const bh = readJson('bh-state-v1');
 if(bh && typeof bh === 'object'){
  const comp = (bh.completed && typeof bh.completed === 'object') ? bh.completed : {};
  const parties = (bh.parties && typeof bh.parties === 'object') ? bh.parties : {};
  const worldMap = { meadow: ['m1', 'm2', 'm3'], beach: ['b1', 'b2', 'b3'], snow: ['s1', 's2', 's3'] };
  for(const wId of Object.keys(worldMap)){
   const count = worldMap[wId].filter(lid => !!comp[lid]).length;
   const party = !!parties[wId];
   if(count > 0 || party){
    const r = unlockInternal('bunnyhop:' + wId, { count, party });
    if(r && r.changed) changed = true;
   }
  }
 }

 /* 5. Number Train (nt-state-v1) */
 const nt = readJson('nt-state-v1');
 if(nt && typeof nt === 'object' && (nt.tickets | 0) > 0){
  const r = unlockInternal('numtrain:golden', { count: nt.tickets | 0 });
  if(r && r.changed) changed = true;
 }

 /* 6. Lily-Pad Hop (lph-state-v1) */
 const lph = readJson('lph-state-v1');
 if(lph && typeof lph === 'object' && (lph.stars | 0) > 0){
  const r = unlockInternal('lilyhop:dragonfly', { count: lph.stars | 0 });
  if(r && r.changed) changed = true;
 }

 /* 7. Playroom Clock (pc-state-v1) */
 const pc = readJson('pc-state-v1');
 if(pc && typeof pc === 'object' && (pc.stars | 0) > 0){
  const r = unlockInternal('clock:star', { count: pc.stars | 0 });
  if(r && r.changed) changed = true;
 }

 if(changed){
  saveState();
  notify();
 }
 return changed;
}

/* Initial migration on boot */
syncFromSaves();

Playroom.progress = {
 STORAGE_KEY,
 getChildName: () => state.childName,
 getDisplayName: () => state.childName ? state.childName.toUpperCase() : '',
 getSpokenName: () => toTitleCase(state.childName),
 setChildName(name){
  const clean = sanitizeName(name);
  if(clean === state.childName) return state.childName;
  state.childName = clean;
  saveState();
  notify();
  return state.childName;
 },
 getWordLabels: () => state.wordLabels !== false,
 setWordLabels(on){
  const val = !!on;
  if(state.wordLabels === val) return val;
  state.wordLabels = val;
  saveState();
  notify();
  return val;
 },
 isGameHidden: gameId => !!state.hiddenGames[gameId],
 setGameHidden(gameId, hidden){
  if(!gameId) return;
  const wasHidden = !!state.hiddenGames[gameId];
  if(hidden){
   state.hiddenGames[gameId] = true;
  }else{
   delete state.hiddenGames[gameId];
   /* Auto-award NEW! ribbon when rotating a previously hidden game back onto the shelf */
   if(wasHidden) state.badgeGames[gameId] = true;
  }
  saveState();
  notify();
 },
 hasBadge: gameId => !!state.badgeGames[gameId],
 setBadge(gameId, on){
  if(!gameId) return;
  if(on) state.badgeGames[gameId] = true;
  else delete state.badgeGames[gameId];
  saveState();
  notify();
 },
 unlock(key, meta){
  const r = unlockInternal(key, meta);
  if(r && r.changed){
   saveState();
   notify();
  }
  return !!(r && r.isNew);
 },
 hasTreasure: key => !!state.treasures[key],
 getTreasure: key => state.treasures[key] || null,
 getAllTreasures: () => Object.assign({}, state.treasures),
 countTreasures(prefix){
  const keys = Object.keys(state.treasures);
  if(!prefix) return keys.length;
  return keys.filter(k => k.indexOf(prefix) === 0).length;
 },
 syncFromSaves,
 resetGame(gameId){
  const spec = GAME_RESET_MAP[gameId];
  if(spec && spec.storageKey){
   try{ localStorage.removeItem(spec.storageKey); }catch(e){}
  }
  const prefix = spec ? spec.prefix : (gameId + ':');
  for(const k of Object.keys(state.treasures)){
   if(k.indexOf(prefix) === 0) delete state.treasures[k];
  }
  saveState();
  notify();
 },
 DAILY_SURPRISES,
 getDailySurprise(){
  const now = new Date();
  const day = Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86400000); // changes at local midnight
  const len = DAILY_SURPRISES.length;
  const idx = ((day + (state.dailyOffset | 0)) % len + len) % len;
  return DAILY_SURPRISES[idx];
 },
 shuffleDailySurprise(){
  state.dailyOffset = ((state.dailyOffset | 0) + 1) % DAILY_SURPRISES.length;
  saveState();
  notify();
  return this.getDailySurprise();
 },
 isDailyCaught: id => !!state.treasures['daily:' + id],
 catchDailySurprise(id){
  if(!id) return false;
  return this.unlock('daily:' + id);
 },
 getPilotHat: charId => (charId && state.pilotHats[charId]) ? state.pilotHats[charId] : null,
 setPilotHat(charId, hatKey){
  if(!charId) return;
  if(hatKey) state.pilotHats[charId] = String(hatKey);
  else delete state.pilotHats[charId];
  saveState();
  notify();
 },
 getWearPilotHat: () => state.wearPilotHat !== false,
 setWearPilotHat(on){
  const val = !!on;
  if(state.wearPilotHat === val) return val;
  state.wearPilotHat = val;
  saveState();
  notify();
  return val;
 },
 getBunnyHopTuning: () => ({
  speed: (state.bunnyHop && Number.isFinite(state.bunnyHop.speed)) ? state.bunnyHop.speed : 1.0,
  jump: (state.bunnyHop && Number.isFinite(state.bunnyHop.jump)) ? state.bunnyHop.jump : 1.0
 }),
 setBunnyHopTuning(patch){
  state.bunnyHop = state.bunnyHop || { speed: 1.0, jump: 1.0 };
  if(patch && Number.isFinite(Number(patch.speed))){
   state.bunnyHop.speed = Math.max(0.65, Math.min(1.4, Number(patch.speed)));
  }
  if(patch && Number.isFinite(Number(patch.jump))){
   state.bunnyHop.jump = Math.max(0.75, Math.min(1.4, Number(patch.jump)));
  }
  saveState();
  notify();
  return { speed: state.bunnyHop.speed, jump: state.bunnyHop.jump };
 },
 getMathLevel: () => MATH_LEVELS.indexOf(state.mathLevel) >= 0 ? state.mathLevel : 'explorer',
 setMathLevel(level){
  if(MATH_LEVELS.indexOf(level) < 0) return state.mathLevel;
  if(state.mathLevel === level) return state.mathLevel;
  state.mathLevel = level;
  saveState();
  notify();
  return state.mathLevel;
 },
 getAgeFilter: () => AGE_FILTERS.indexOf(state.ageFilter) >= 0 ? state.ageFilter : 'all',
 setAgeFilter(filter){
  if(AGE_FILTERS.indexOf(filter) < 0) return state.ageFilter;
  if(state.ageFilter === filter) return state.ageFilter;
  state.ageFilter = filter;
  saveState();
  notify();
  return state.ageFilter;
 },
 getRewardMode: () => REWARD_MODES.indexOf(state.rewardMode) >= 0 ? state.rewardMode : 'both',
 setRewardMode(mode){
  if(REWARD_MODES.indexOf(mode) < 0) return state.rewardMode;
  if(state.rewardMode === mode) return state.rewardMode;
  state.rewardMode = mode;
  saveState();
  notify();
  return state.rewardMode;
 },
 onChange(fn){
  if(typeof fn !== 'function') return () => {};
  listeners.add(fn);
  return () => listeners.delete(fn);
 }
};
})();
