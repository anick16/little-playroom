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
 'little-kitchen': { storageKey: null, prefix: 'kitchen:' },
 'dress-up': { storageKey: null, prefix: 'dress:' },
 'pet-care': { storageKey: null, prefix: 'pet:' },
 'little-house': { storageKey: 'lh-state', prefix: 'house:' }
};

const listeners = new Set();

function freshState(){
 return {
  v: 1,
  childName: '',
  wordLabels: true,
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
 onChange(fn){
  if(typeof fn !== 'function') return () => {};
  listeners.add(fn);
  return () => listeners.delete(fn);
 }
};
})();
