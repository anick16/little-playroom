(function(){
'use strict';

const Playroom = window.Playroom = window.Playroom || {};

/* Address of a project file. Pages in a subfolder (play/) set Playroom.root = '../' */
Playroom.asset = path => (Playroom.root || '') + path;

/* ===== Web Audio synth, iOS Media Audio Element & TTS warm-up ===== */
let ac;
let cachedVoices = [];
let ttsPrimed = false;
const SILENT_WAV = 'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';
const mp3El = typeof Audio !== 'undefined' ? new Audio() : null;
let mp3Unlocked = false;
let mp3Active = false;
if(mp3El){
 mp3El.preload = 'auto';
 try{ mp3El.setAttribute('playsinline', ''); }catch(e){}
}

function setAudioSessionPlayback(){
 try{
  if(navigator && navigator.audioSession && navigator.audioSession.type !== 'playback'){
   navigator.audioSession.type = 'playback';
  }
 }catch(e){}
}
setAudioSessionPlayback();

function loadVoices(){
 if(!('speechSynthesis' in window)) return [];
 try{
  const list = speechSynthesis.getVoices();
  if(list && list.length) cachedVoices = list;
 }catch(e){}
 return cachedVoices;
}

if('speechSynthesis' in window){
 loadVoices();
 try{
  if(typeof speechSynthesis.addEventListener === 'function'){
   speechSynthesis.addEventListener('voiceschanged', loadVoices);
  }else{
   speechSynthesis.onvoiceschanged = loadVoices;
  }
 }catch(e){}
}

function primeTTS(){
 if(ttsPrimed || !('speechSynthesis' in window)) return;
 ttsPrimed = true;
 loadVoices();
 try{
  if(!speechSynthesis.speaking && !speechSynthesis.pending){
   const u = new SpeechSynthesisUtterance(' ');
   u.lang = 'en-US';
   u.volume = 0;
   u.rate = 2;
   speechSynthesis.speak(u);
  }
 }catch(e){}
}

function unlock(){
 setAudioSessionPlayback();
 try{
  ac = ac || new (window.AudioContext || window.webkitAudioContext)();
  if(ac.state !== 'running') ac.resume();
 }catch(e){}
 if(mp3El && !mp3Unlocked && !mp3Active){
  mp3Unlocked = true;
  try{
   mp3El.src = SILENT_WAV;
   const pr = mp3El.play();
   if(pr && typeof pr.then === 'function'){
    pr.then(() => {
     if(!mp3Active && mp3El.src === SILENT_WAV){
      try{ mp3El.pause(); }catch(e){}
     }
    }).catch(() => { mp3Unlocked = false; });
   }
  }catch(e){
   mp3Unlocked = false;
  }
 }
 primeTTS();
}

function tone(f, d = .15, type = 'sine', v = .2, when = 0, to){
 if(!ac || !voiceOn) return; // OFF means all sound, not only the voice
 const t = ac.currentTime + when;
 const o = ac.createOscillator();
 const g = ac.createGain();
 o.type = type;
 o.frequency.setValueAtTime(f, t);
 if(to) o.frequency.exponentialRampToValueAtTime(to, t + d);
 g.gain.setValueAtTime(v, t);
 g.gain.exponentialRampToValueAtTime(.001, t + d);
 o.connect(g).connect(ac.destination);
 o.start(t);
 o.stop(t + d);
}

function noise(d = .15, f = 1500, v = .15){
 if(!ac || !voiceOn) return;
 const n = ac.sampleRate * d | 0;
 const b = ac.createBuffer(1, n, ac.sampleRate);
 const c = b.getChannelData(0);
 for(let i = 0; i < n; i++) c[i] = (Math.random() * 2 - 1) * (1 - i / n);
 const s = ac.createBufferSource();
 const q = ac.createBiquadFilter();
 const g = ac.createGain();
 s.buffer = b;
 q.type = 'bandpass';
 q.frequency.value = f;
 g.gain.value = v;
 s.connect(q).connect(g).connect(ac.destination);
 s.start();
}

const snd = {
 pop: () => tone(420, .12, 'sine', .25, 0, 800),
 plop: () => tone(300, .16, 'sine', .3, 0, 110),
 swish: () => noise(.14, 1100, .12),
 munch: () => { noise(.1, 900, .45); setTimeout(() => noise(.1, 700, .4), 170); },
 ding: () => { tone(1320, .8, 'sine', .25); tone(1980, .7, 'sine', .1); },
 yay: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, .3, 'triangle', .22, i * .11)),
 sizzle: () => noise(1.1, 4200, .12),
 splash: () => { noise(.22, 1800, .18); tone(380, .18, 'sine', .18, 0, 740); tone(540, .14, 'sine', .12, .06, 260); },
 baDumTss: () => {
  tone(190, .11, 'triangle', .28, 0, 115);
  tone(145, .13, 'triangle', .28, .13, 88);
  setTimeout(() => noise(.26, 5400, .13), 240);
 },
 giggle: () => {
  tone(580, .09, 'sine', .18, 0, 760);
  tone(680, .09, 'sine', .18, .1, 900);
  tone(800, .14, 'sine', .2, .2, 1120);
 }
};

/* ===== Voice registry & IndexedDB persistence =====
   Keep DB name 'little-kitchen' (v1, store 'v') so existing recordings stay intact. */
const groups = [];
const linesMap = {};
let voiceOn = true;
let clips = {};
let playing = null;
let last = 'hub:home';
let lastText = null;
let db = null;
let sayNo = 0;

try{ voiceOn = localStorage.getItem('voice') !== 'off'; }catch(e){}

const store = mode => db.transaction('v', mode).objectStore('v');
try{
 const r = indexedDB.open('little-kitchen', 1);
 r.onupgradeneeded = () => r.result.createObjectStore('v');
 r.onsuccess = () => {
  db = r.result;
  const q = store('readonly').openCursor();
  q.onsuccess = () => {
   const c = q.result;
   if(c){
    clips[c.key] = c.value;
    c.continue();
   }
  };
 };
}catch(e){}

function registerGroup(id, title, prefix, lines){
 const existing = groups.find(g => g.id === id);
 const entries = Object.keys(lines).map(key => {
  const fullKey = prefix + key;
  linesMap[fullKey] = lines[key];
  return { key, fullKey, text: lines[key] };
 });
 const group = { id, title, prefix, entries };
 if(existing){
  Object.assign(existing, group);
 }else{
  groups.push(group);
 }
}

function setLine(fullKey, text){
 linesMap[fullKey] = text;
 for(const group of groups){
  const entry = group.entries.find(item => item.fullKey === fullKey);
  if(entry){
   entry.text = text;
   break;
  }
 }
}

const VOICE_PREF_KEY = 'lp-tts-voice';
let preferredVoiceURI = '';
let clauseTimer = null;
try{ preferredVoiceURI = localStorage.getItem(VOICE_PREF_KEY) || ''; }catch(e){}

const NOVELTY_VOICE_RE = /\b(Albert|Bad News|Bahh|Bells|Boing|Bubbles|Cellos|Deranged|Eddy|Eloquence|Flo|Fred|Good News|Grandma|Grandpa|Hysterical|Jester|Junior|Kathy|Organ|Pipe Organ|Princess|Ralph|Reed|Rocko|Sandy|Shelley|Superstar|Trinoids|Whisper|Wobble|Zarvox)\b/i;
const HIGH_QUALITY_RE = /\b(Premium|Enhanced|Natural|Neural|Siri)\b|Google US|Google UK/i;

function scoreVoice(voice){
 if(!voice || !/^en/i.test(voice.lang || '')) return -999;
 const name = voice.name || '';
 if(NOVELTY_VOICE_RE.test(name)) return -100;
 let score = 0;
 if(/Premium/i.test(name)) score += 130;
 else if(/Natural|Neural/i.test(name)) score += 125;
 else if(/Siri/i.test(name)) score += 115;
 else if(/Enhanced/i.test(name)) score += 105;
 else if(/Google US English/i.test(name)) score += 90;
 else if(/Google UK English Female/i.test(name)) score += 84;
 else if(/Google/i.test(name)) score += 72;

 // Warm, child-friendly named voices across iOS, macOS, Windows/Edge, Android
 if(/\b(Ana|Zoe|Ava|Aria|Jenny)\b/i.test(name)) score += 38;
 else if(/\b(Nicky|Emma|Allison|Matilda|Serena|Sonia|Libby|Clara|Moira|Tessa)\b/i.test(name)) score += 28;
 else if(/\b(Karen|Victoria|Martha|Joelle|Stephanie)\b/i.test(name)) score += 18;
 else if(/\bSamantha\b/i.test(name)) score += 12;

 // Accent preference (US/CA/GB/AU)
 const lang = (voice.lang || '').toLowerCase();
 if(lang === 'en-us') score += 20;
 else if(lang === 'en-ca' || lang === 'en-gb' || lang === 'en-au') score += 14;
 else score += 6;

 if(voice.default) score += 4;
 return score;
}

function getEnglishVoices(){
 const all = cachedVoices.length ? cachedVoices : loadVoices();
 return all
  .filter(v => v && /^en/i.test(v.lang || ''))
  .slice()
  .sort((a, b) => scoreVoice(b) - scoreVoice(a) || (a.name || '').localeCompare(b.name || ''));
}

function pickVoice(){
 const list = getEnglishVoices();
 if(!list.length) return null;
 if(preferredVoiceURI){
  const exact = list.find(v => v.voiceURI === preferredVoiceURI || v.name === preferredVoiceURI);
  if(exact) return exact;
 }
 return list[0] || null;
}

function setPreferredVoice(uri){
 preferredVoiceURI = uri || '';
 try{
  if(preferredVoiceURI) localStorage.setItem(VOICE_PREF_KEY, preferredVoiceURI);
  else localStorage.removeItem(VOICE_PREF_KEY);
 }catch(e){}
}

function splitClauses(text){
 const clean = String(text || '').replace(/\s+/g, ' ').trim();
 if(!clean) return [];
 const parts = clean.match(/[^.!?]+[.!?]*/g);
 if(!parts) return [clean];
 return parts.map(p => p.trim()).filter(Boolean);
}

let lastSeq = null;
let speakingTimer = null;
let isSpeakingNow = false;
let lastSpokeEndAt = 0;

function setSpeaking(on){
 clearTimeout(speakingTimer);
 speakingTimer = null;
 const next = !!on;
 if(isSpeakingNow && !next){
  lastSpokeEndAt = typeof performance !== 'undefined' ? performance.now() : Date.now();
 }
 isSpeakingNow = next;
 const el = typeof document !== 'undefined' ? document.getElementById('say') : null;
 if(!el) return;
 el.classList.toggle('speaking', next);
 if(next){
  // Safety auto-clear in case browser misses onended
  speakingTimer = setTimeout(() => {
   isSpeakingNow = false;
   lastSpokeEndAt = typeof performance !== 'undefined' ? performance.now() : Date.now();
   el.classList.remove('speaking');
  }, 12000);
 }
}

function syncSoundUi(){
 if(typeof document === 'undefined') return;
 const sayBtn = document.getElementById('say');
 const muteBtn = document.getElementById('mute');
 const vtog = document.getElementById('vtog');
 if(sayBtn){
  sayBtn.classList.toggle('muted', !voiceOn);
  sayBtn.setAttribute('aria-label', voiceOn ? 'Say it again' : 'Sound is off — tap to turn on and speak');
 }
 if(muteBtn){
  muteBtn.classList.toggle('muted', !voiceOn);
  muteBtn.setAttribute('aria-pressed', voiceOn ? 'false' : 'true');
  muteBtn.setAttribute('aria-label', voiceOn ? 'Sound is on — tap to mute' : 'Sound is off — tap to unmute');
  muteBtn.textContent = voiceOn ? 'ON' : 'OFF';
 }
 if(vtog){
  vtog.textContent = 'Sound: ' + (voiceOn ? 'on' : 'off');
 }
}

function setVoiceOn(on){
 voiceOn = !!on;
 try{ localStorage.setItem('voice', voiceOn ? 'on' : 'off'); }catch(e){}
 if(!voiceOn) hush();
 syncSoundUi();
}

function hush(){
 sayNo++;
 clearTimeout(clauseTimer);
 clauseTimer = null;
 setSpeaking(false);
 if(mp3El){
  mp3Active = false;
  mp3El.onended = null;
  mp3El.onerror = null;
  try{ mp3El.pause(); }catch(e){}
 }
 try{ playing && playing.stop(); }catch(e){}
 playing = null;
 if('speechSynthesis' in window){
  try{
   if(speechSynthesis.speaking || speechSynthesis.pending){
    speechSynthesis.cancel();
   }
  }catch(e){}
 }
}

function speakRaw(text, token){
 if(!text || !('speechSynthesis' in window)) return Promise.resolve();
 const clauses = splitClauses(text);
 if(!clauses.length) return Promise.resolve();
 const chosen = pickVoice();
 const hiQual = !!(chosen && HIGH_QUALITY_RE.test(chosen.name || ''));
 const myToken = token !== undefined ? token : sayNo;

 return new Promise(resolve => {
  let finished = false;
  const finish = () => {
   if(finished) return;
   finished = true;
   clearTimeout(guard);
   if(myToken === sayNo) setSpeaking(false);
   resolve();
  };
  const guard = setTimeout(finish, Math.max(2500, Math.min(10000, text.length * 120)));

  function speakNext(idx){
   if(myToken !== sayNo || idx >= clauses.length){
    finish();
    return;
   }
   const part = clauses[idx];
   const u = new SpeechSynthesisUtterance(part);
   u.lang = (chosen && chosen.lang) || 'en-US';
   if(chosen) u.voice = chosen;

   const isExclaim = /!$/.test(part);
   const isQuestion = /\?$/.test(part);
   const baseRate = hiQual ? 0.98 : 0.96;
   const basePitch = hiQual ? 1.0 : 1.04;
   u.rate = Math.max(0.85, Math.min(1.08, baseRate + (isExclaim ? 0.02 : isQuestion ? -0.02 : 0)));
   u.pitch = Math.max(0.95, Math.min(1.12, basePitch + (isExclaim ? (hiQual ? 0.01 : 0.04) : 0)));

   setSpeaking(true);
   u.onend = () => {
    if(myToken !== sayNo){ finish(); return; }
    if(idx + 1 < clauses.length){
     clauseTimer = setTimeout(() => speakNext(idx + 1), 130);
    }else{
     finish();
    }
   };
   u.onerror = () => finish();
   try{ speechSynthesis.speak(u); }catch(e){ finish(); }
  }

  speakNext(0);
 });
}

function robot(fullKey, token){
 const fallback = linesMap[fullKey] || (Playroom.voicePack && Playroom.voicePack[fullKey]);
 speakRaw(fallback, token);
}

/* ===== Bundled Cheerful Storybook Voice Pack (lazy-loaded MP3s) ===== */
const packBuffers = {};
const packBlobUrls = {};
const packInFlight = {};
let tempClipBlobUrl = null;

function keyToPackUrl(fullKey){
 const slug = String(fullKey || '').replace(/:/g, '__').replace(/[^a-zA-Z0-9_-]/g, '_');
 return Playroom.asset('audio/en/' + slug + '.mp3');
}

function hasMatchingPackClip(fullKey){
 const pack = Playroom.voicePack;
 if(!pack || !Object.prototype.hasOwnProperty.call(pack, fullKey)) return false;
 // If registered in linesMap, skip bundled clip only if personalized (e.g. child's name)
 if(Object.prototype.hasOwnProperty.call(linesMap, fullKey)){
  return pack[fullKey] === linesMap[fullKey];
 }
 return true;
}

async function fetchPackBuffer(fullKey){
 if(packBuffers[fullKey]) return packBuffers[fullKey];
 if(packInFlight[fullKey]) return packInFlight[fullKey];
 const url = keyToPackUrl(fullKey);
 const p = (async () => {
  const hasAbort = typeof AbortController !== 'undefined';
  const ctrl = hasAbort ? new AbortController() : null;
  const timer = ctrl ? setTimeout(() => ctrl.abort(), 3500) : null;
  try{
   const res = await fetch(url, ctrl ? { signal: ctrl.signal } : undefined);
   if(!res || !res.ok) return null;
   const buf = await res.arrayBuffer();
   if(buf && buf.byteLength > 256){
    packBuffers[fullKey] = buf;
    return buf;
   }
   return null;
  }catch(e){
   return null;
  }finally{
   if(timer) clearTimeout(timer);
   delete packInFlight[fullKey];
  }
 })();
 packInFlight[fullKey] = p;
 return p;
}

function getPackBlobUrl(fullKey, buf){
 if(packBlobUrls[fullKey]) return packBlobUrls[fullKey];
 if(typeof Blob === 'undefined' || typeof URL === 'undefined' || !URL.createObjectURL) return null;
 const u = URL.createObjectURL(new Blob([buf], { type: 'audio/mpeg' }));
 packBlobUrls[fullKey] = u;
 return u;
}

/* Play via HTMLAudioElement (plays on iOS media channel even with Silent Switch ON) */
function playBlobOnEl(blobUrl, token, waitEnd){
 if(!mp3El || !blobUrl) return Promise.resolve(false);
 setAudioSessionPlayback();
 return new Promise(resolve => {
  let settled = false;
  const done = ok => {
   if(settled) return;
   settled = true;
   resolve(ok);
  };
  mp3Active = true;
  mp3El.onended = () => {
   mp3Active = false;
   if(token === sayNo && !waitEnd) setSpeaking(false);
   done(true);
  };
  mp3El.onerror = () => {
   mp3Active = false;
   if(token === sayNo) setSpeaking(false);
   done(false);
  };
  try{
   mp3El.pause();
   mp3El.currentTime = 0;
  }catch(e){}
  mp3El.src = blobUrl;
  try{
   const pr = mp3El.play();
   if(pr && typeof pr.then === 'function'){
    pr.then(() => {
     if(token !== sayNo){
      mp3Active = false;
      try{ mp3El.pause(); }catch(e){}
      done(true);
      return;
     }
     mp3Unlocked = true;
     setSpeaking(true);
     if(!waitEnd) done(true);
    }).catch(() => {
     mp3Active = false;
     done(false);
    });
   }else{
    setSpeaking(true);
    if(!waitEnd) done(true);
   }
  }catch(e){
   mp3Active = false;
   done(false);
  }
 });
}

async function playArrayBuffer(rawBuf, token, waitEnd){
 if(!rawBuf) return false;
 if(!ac) unlock();
 if(!ac) return false;
 try{
  if(ac.state === 'suspended'){
   try{ await ac.resume(); }catch(e){}
  }
  const decoded = await ac.decodeAudioData(rawBuf.slice(0));
  if(token !== sayNo) return true;
  return await new Promise(resolve => {
   const s = ac.createBufferSource();
   s.buffer = decoded;
   s.connect(ac.destination);
   s.onended = () => {
    if(playing === s) playing = null;
    if(token === sayNo && !waitEnd) setSpeaking(false);
    if(waitEnd) resolve(true);
   };
   setSpeaking(true);
   s.start();
   playing = s;
   if(!waitEnd) resolve(true);
  });
 }catch(e){
  return false;
 }
}

function sniffMime(raw){
 try{
  const b = raw instanceof Uint8Array ? raw : new Uint8Array(raw);
  if(b.length >= 4 && b[0] === 0x1A && b[1] === 0x45 && b[2] === 0xDF && b[3] === 0xA3) return 'audio/webm';
  if(b.length >= 8 && b[4] === 0x66 && b[5] === 0x74 && b[6] === 0x79 && b[7] === 0x70) return 'audio/mp4';
  if(b.length >= 4 && b[0] === 0x4F && b[1] === 0x67 && b[2] === 0x67 && b[3] === 0x53) return 'audio/ogg';
  if(b.length >= 4 && b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46) return 'audio/wav';
 }catch(e){}
 return 'audio/mpeg';
}

async function playKeyAudio(fullKey, token, waitEnd){
 // 1. Parent recording in IndexedDB always wins
 if(clips[fullKey]){
  const raw = clips[fullKey];
  if(typeof Blob !== 'undefined' && typeof URL !== 'undefined' && URL.createObjectURL){
   if(tempClipBlobUrl){ try{ URL.revokeObjectURL(tempClipBlobUrl); }catch(e){} tempClipBlobUrl = null; }
   tempClipBlobUrl = URL.createObjectURL(new Blob([raw], { type: sniffMime(raw) }));
   if(await playBlobOnEl(tempClipBlobUrl, token, waitEnd)) return true;
   if(token !== sayNo) return true;
  }
  if(await playArrayBuffer(raw, token, waitEnd)) return true;
  if(token !== sayNo) return true;
 }
 // 2. Built-in cheerful storybook MP3 (lazy-loaded & SW-cached on first play)
 if(hasMatchingPackClip(fullKey)){
  const buf = await fetchPackBuffer(fullKey);
  if(token !== sayNo) return true;
  if(buf){
   const bUrl = getPackBlobUrl(fullKey, buf);
   if(bUrl && await playBlobOnEl(bUrl, token, waitEnd)) return true;
   if(token !== sayNo) return true;
   if(await playArrayBuffer(buf, token, waitEnd)) return true;
   if(token !== sayNo) return true;
  }else if(location.protocol === 'file:'){
   // Opened as a file, not from a web address: browsers block fetch(), but <audio> can still play the clip
   if(await playBlobOnEl(keyToPackUrl(fullKey), token, waitEnd)) return true;
   if(token !== sayNo) return true;
  }
 }
 return false;
}

/* OFF means silent. Only the Grown-ups panel (preview a voice or recording) may play while off. */
function muted(force){
 if(voiceOn) return false;
 const panel = typeof document !== 'undefined' ? document.getElementById('panel') : null;
 return !(force && panel && !panel.hidden);
}

async function say(fullKey, force){
 last = fullKey;
 lastText = null;
 lastSeq = null;
 if(muted(force)) return;
 hush();
 const n = ++sayNo;
 if(await playKeyAudio(fullKey, n, false)) return;
 if(n !== sayNo) return;
 robot(fullKey, n);
}

async function saySequence(keys, fallbackText, force){
 if(!Array.isArray(keys) || !keys.length){
  if(fallbackText) return await sayText(fallbackText, force);
  return;
 }
 lastSeq = { keys: keys.slice(), fallbackText: fallbackText || '' };
 lastText = null;
 if(muted(force)) return;
 hush();
 const n = ++sayNo;
 // Pre-fetch all clips in parallel so transitions are seamless
 const preloads = keys.map(k => (hasMatchingPackClip(k) && !clips[k]) ? fetchPackBuffer(k) : Promise.resolve(null));
 await Promise.all(preloads);
 if(n !== sayNo) return;
 let playedAny = false;
 for(let i = 0; i < keys.length; i++){
  if(n !== sayNo) return;
  const ok = await playKeyAudio(keys[i], n, true);
  if(n !== sayNo) return;
  if(ok){
   playedAny = true;
  }else if(!playedAny && fallbackText){
   await speakRaw(fallbackText, n);
   return;
  }
 }
 if(n === sayNo) setSpeaking(false);
}

function sayText(text, force){
 if(!text) return Promise.resolve();
 lastText = text;
 lastSeq = null;
 if(muted(force)) return Promise.resolve();
 hush();
 const n = ++sayNo;
 return speakRaw(text, n);
}

function repeat(){
 unlock();
 if(!voiceOn) setVoiceOn(true);
 if(lastSeq) saySequence(lastSeq.keys, lastSeq.fallbackText, true);
 else if(lastText) sayText(lastText, true);
 else say(last, true);
}

function hasClip(fullKey){
 return !!clips[fullKey];
}

function deleteClip(fullKey){
 if(!fullKey) return;
 delete clips[fullKey];
 try{ db && store('readwrite').delete(fullKey); }catch(e){}
}

async function playClip(fullKey, force){
 if(!fullKey || !clips[fullKey]) return false;
 if(muted(force)) return false;
 last = fullKey;
 lastText = null;
 lastSeq = null;
 unlock();
 hush();
 const n = ++sayNo;
 return await playKeyAudio(fullKey, n, false);
}

/* ===== In-game Kid Mic recording (separate kid:* keys) ===== */
let kidRec = null;
let kidRecKey = null;
let kidStream = null;
let kidTimer = null;
let kidDiscard = false;

function stopKidRecord(discard){
 if(discard !== undefined) kidDiscard = !!discard;
 clearTimeout(kidTimer);
 kidTimer = null;
 if(kidRec){
  try{
   if(kidRec.state !== 'inactive') kidRec.stop();
  }catch(e){}
 }
 if(kidStream){
  try{ kidStream.getTracks().forEach(t => t.stop()); }catch(e){}
  kidStream = null;
 }
 if(discard){
  kidRec = null;
  kidRecKey = null;
 }
}

function isKidRecording(){
 return { active: !!kidRec, key: kidRecKey };
}

async function startKidRecord(fullKey, opts){
 opts = opts || {};
 if(rec){
  try{ rec.stop(); }catch(e){}
 }
 if(kidRec){
  stopKidRecord(true);
 }
 if(!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !window.MediaRecorder){
  if(opts.onError) opts.onError('unsupported');
  return false;
 }
 let st;
 try{
  st = await navigator.mediaDevices.getUserMedia({ audio: true });
 }catch(e){
  if(opts.onError) opts.onError('permission');
  return false;
 }
 hush();
 const parts = [];
 kidDiscard = false;
 kidStream = st;
 kidRecKey = fullKey;
 let localRec;
 try{
  localRec = new MediaRecorder(st);
 }catch(e){
  try{ st.getTracks().forEach(t => t.stop()); }catch(_){}
  kidStream = null;
  kidRecKey = null;
  if(opts.onError) opts.onError('unsupported');
  return false;
 }
 kidRec = localRec;
 localRec.ondataavailable = e => {
  if(e.data && e.data.size > 0) parts.push(e.data);
 };
 localRec.onstop = async () => {
  clearTimeout(kidTimer);
  kidTimer = null;
  try{ st.getTracks().forEach(t => t.stop()); }catch(e){}
  if(kidStream === st) kidStream = null;
  const shouldDiscard = kidDiscard;
  const savedKey = fullKey;
  if(kidRec === localRec){
   kidRec = null;
   kidRecKey = null;
  }
  if(!shouldDiscard && parts.length){
   try{
    const buf = await new Blob(parts).arrayBuffer();
    if(buf && buf.byteLength){
     clips[savedKey] = buf;
     if(db){
      try{ store('readwrite').put(buf, savedKey); }catch(e){}
     }
     if(opts.onStop) opts.onStop(true, savedKey);
     return;
    }
   }catch(e){}
  }
  if(opts.onStop) opts.onStop(false, savedKey);
 };
 localRec.start();
 const maxMs = opts.maxMs || 10000;
 kidTimer = setTimeout(() => {
  if(kidRec === localRec){
   stopKidRecord(false);
  }
 }, maxMs);
 return true;
}

/* ===== Voice Pack Export / Import (chunked base64) ===== */
function bufToB64(buf){
 const bytes = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
 let binary = '';
 const chunk = 0x8000;
 for(let i = 0; i < bytes.length; i += chunk){
  binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
 }
 return btoa(binary);
}

function b64ToBuf(b64){
 const binary = atob(b64);
 const len = binary.length;
 const bytes = new Uint8Array(len);
 for(let i = 0; i < len; i++){
  bytes[i] = binary.charCodeAt(i);
 }
 return bytes.buffer;
}

async function toArrayBuffer(val){
 if(!val) return null;
 if(val instanceof ArrayBuffer) return val;
 if(ArrayBuffer.isView(val)){
  return val.buffer.slice(val.byteOffset, val.byteOffset + val.byteLength);
 }
 if(typeof Blob !== 'undefined' && val instanceof Blob){
  return await val.arrayBuffer();
 }
 return null;
}

async function exportVoices(){
 const packed = {};
 let count = 0;
 const keys = Object.keys(clips);
 for(const key of keys){
  const ab = await toArrayBuffer(clips[key]);
  if(!ab || !ab.byteLength) continue;
  packed[key] = bufToB64(ab);
  count++;
 }
 const payload = {
  app: 'little-playroom-voices',
  version: 1,
  exportedAt: new Date().toISOString(),
  clips: packed
 };
 const blob = new Blob([JSON.stringify(payload)], { type: 'application/json' });
 const url = URL.createObjectURL(blob);
 const a = document.createElement('a');
 a.href = url;
 a.download = 'little-playroom-voices.json';
 document.body.appendChild(a);
 a.click();
 a.remove();
 setTimeout(() => URL.revokeObjectURL(url), 1000);
 return count;
}

async function importVoices(jsonText){
 const data = JSON.parse(jsonText);
 if(!data || typeof data !== 'object' || !data.clips || typeof data.clips !== 'object'){
  throw new Error('Invalid voice backup file.');
 }
 const keys = Object.keys(data.clips);
 let count = 0;
 for(const key of keys){
  const b64 = data.clips[key];
  if(typeof b64 !== 'string' || !b64) continue;
  const buf = b64ToBuf(b64);
  if(!buf.byteLength) continue;
  clips[key] = buf;
  if(db){
   try{
    await new Promise((resolve, reject) => {
     const q = store('readwrite').put(buf, key);
     q.onsuccess = () => resolve();
     q.onerror = () => reject(q.error);
    });
   }catch(e){}
  }
  count++;
 }
 return count;
}

/* ===== Grown-ups panel (hold gear for 2 seconds) ===== */
let holdT = null;
let rec = null;
let panelReady = false;

function initPanel(){
 if(panelReady) return;
 panelReady = true;
 const gear = document.getElementById('gear');
 const panel = document.getElementById('panel');
 const closeBtn = document.getElementById('close');
 const vtog = document.getElementById('vtog');
 const wtog = document.getElementById('wtog');
 const msg = document.getElementById('msg');
 const settingsBox = document.getElementById('settings');
 const rowsBox = document.getElementById('rows');
 let needsDashboardRefresh = false;
 let resetConfirmTimers = {};

 const setMsg = (text, ok) => {
  msg.textContent = text || '';
  msg.className = ok ? 'ok' : '';
 };

 const updateToggle = () => {
  syncSoundUi();
 };
 const updateWordToggle = () => {
  if(!wtog) return;
  const on = Playroom.progress ? Playroom.progress.getWordLabels() : true;
  wtog.textContent = 'Big word labels: ' + (on ? 'on' : 'off');
 };
 updateToggle();
 updateWordToggle();

 const muteBtn = document.getElementById('mute');
 if(muteBtn){
  muteBtn.onclick = () => {
   unlock();
   const next = !voiceOn;
   setVoiceOn(next);
   if(next){
    snd.pop();
    repeat();
   }
  };
 }

 vtog.onclick = () => {
  setVoiceOn(!voiceOn);
 };

 if(wtog){
  wtog.onclick = () => {
   if(!Playroom.progress) return;
   const next = !Playroom.progress.getWordLabels();
   Playroom.progress.setWordLabels(next);
   needsDashboardRefresh = true;
   updateWordToggle();
   setMsg('Big word labels turned ' + (next ? 'on.' : 'off.'), true);
  };
 }

 const cancelHold = () => {
  clearTimeout(holdT);
  holdT = null;
  gear.classList.remove('holding');
 };

 gear.addEventListener('pointerdown', e => {
  e.preventDefault();
  unlock();
  cancelHold();
  gear.classList.add('holding');
  holdT = setTimeout(() => {
   gear.classList.remove('holding');
   hush();
   needsDashboardRefresh = false;
   setMsg('');
   updateToggle();
   updateWordToggle();
   renderSettings();
   renderRows();
   panel.hidden = false;
  }, 2000);
 });
 for(const ev of ['pointerup', 'pointerleave', 'pointercancel']){
  gear.addEventListener(ev, cancelHold);
 }

 closeBtn.onclick = () => {
  if(rec) rec.stop();
  Object.keys(resetConfirmTimers).forEach(k => clearTimeout(resetConfirmTimers[k]));
  resetConfirmTimers = {};
  hush();
  panel.hidden = true;
  const activeId = Playroom.getActiveGameId ? Playroom.getActiveGameId() : 'dashboard';
  if((activeId === 'dashboard' || needsDashboardRefresh) && Playroom.openDashboard){
   needsDashboardRefresh = false;
   Playroom.openDashboard();
   return;
  }
  if(Playroom.idle) Playroom.idle();
 };

 function renderSettings(){
  if(!settingsBox) return;
  settingsBox.innerHTML = '';
  const progress = Playroom.progress;

  /* 1. Personalization & Voice Backup */
  const persSec = document.createElement('section');
  persSec.className = 'section';

  const persHead = document.createElement('div');
  persHead.className = 'section-head';
  const persTitle = document.createElement('h2');
  persTitle.textContent = 'Personalize & Backup';
  persHead.append(persTitle);
  persSec.append(persHead);

  if(progress){
   const nameRow = document.createElement('div');
   nameRow.className = 'row';
   const nameInput = document.createElement('input');
   nameInput.type = 'text';
   nameInput.className = 'name-input';
   nameInput.maxLength = 18;
   nameInput.placeholder = "Child's name (e.g. Maya)";
   nameInput.setAttribute('aria-label', "Child's name");
   nameInput.value = progress.getChildName();

   const saveName = (silentIfUnchanged) => {
    const prev = progress.getChildName();
    const saved = progress.setChildName(nameInput.value);
    nameInput.value = saved;
    if(Playroom.dashboard && typeof Playroom.dashboard.refreshLines === 'function'){
     Playroom.dashboard.refreshLines();
    }
    if(prev !== saved){
     needsDashboardRefresh = true;
     renderRows();
     setMsg(saved ? `Greeting updated for ${progress.getSpokenName()}!` : 'Child name cleared.', true);
    }else if(!silentIfUnchanged){
     setMsg(saved ? `Saved as ${progress.getSpokenName()}.` : 'Enter a name to personalize the home screen.', true);
    }
   };

   nameInput.addEventListener('keydown', e => {
    if(e.key === 'Enter'){
     e.preventDefault();
     saveName(false);
    }
   });
   nameInput.addEventListener('blur', () => saveName(true));

   const nameActions = document.createElement('div');
   nameActions.className = 'row-actions';
   const saveBtn = document.createElement('button');
   saveBtn.textContent = 'Save name';
   saveBtn.onclick = () => saveName(false);
   const clearBtn = document.createElement('button');
   clearBtn.textContent = 'Clear';
   clearBtn.onclick = () => {
    nameInput.value = '';
    saveName(false);
   };
   nameActions.append(saveBtn, clearBtn);
   nameRow.append(nameInput, nameActions);
   persSec.append(nameRow);
  }

  /* Default spoken voice selector & preview */
  if('speechSynthesis' in window){
   loadVoices();
   const voices = getEnglishVoices().filter(v => scoreVoice(v) > -50);
   const autoVoice = voices[0] || null;
   const voiceRow = document.createElement('div');
   voiceRow.className = 'row';
   const voiceSelect = document.createElement('select');
   voiceSelect.className = 'voice-select';
   voiceSelect.setAttribute('aria-label', 'Default spoken voice');

   const autoOpt = document.createElement('option');
   autoOpt.value = '';
   autoOpt.textContent = autoVoice
    ? `Auto (${autoVoice.name})`
    : 'Auto (best available voice)';
   voiceSelect.append(autoOpt);

   voices.forEach(v => {
    const opt = document.createElement('option');
    opt.value = v.voiceURI || v.name;
    opt.textContent = `${v.name} (${v.lang})`;
    voiceSelect.append(opt);
   });
   voiceSelect.value = preferredVoiceURI;
   if(voiceSelect.value !== preferredVoiceURI) voiceSelect.value = '';

   voiceSelect.onchange = () => {
    setPreferredVoice(voiceSelect.value);
    const picked = pickVoice();
    setMsg(picked ? `Default voice set to ${picked.name}.` : 'Default voice set to Auto.', true);
   };

   const voiceActions = document.createElement('div');
   voiceActions.className = 'row-actions';
   const testBtn = document.createElement('button');
   testBtn.textContent = 'Test voice';
   testBtn.onclick = () => {
    unlock();
    const spokenName = progress ? progress.getSpokenName() : '';
    const sample = spokenName
     ? `Hi ${spokenName}! Welcome to Little Playroom! What do you want to play?`
     : 'Hi there! Welcome to Little Playroom! What do you want to play?';
    sayText(sample, true);
   };
   voiceActions.append(testBtn);
   voiceRow.append(voiceSelect, voiceActions);
   persSec.append(voiceRow);

   const tip = document.createElement('p');
   tip.className = 'voice-tip';
   tip.textContent = 'Game prompts use the built-in storybook voice by default (cached as you play). This setting picks the fallback voice for personalized child-name greetings and live math recaps.';
   persSec.append(tip);
  }

  /* Recordings backup & restore */
  const backupRow = document.createElement('div');
  backupRow.className = 'row';
  const backupLabel = document.createElement('span');
  backupLabel.textContent = 'Voice recordings backup';
  const backupActions = document.createElement('div');
  backupActions.className = 'row-actions';

  const exportBtn = document.createElement('button');
  exportBtn.textContent = 'Backup recordings';
  exportBtn.onclick = async () => {
   try{
    const n = await exportVoices();
    setMsg(n ? `Downloaded backup (${n} recording${n === 1 ? '' : 's'}).` : 'Downloaded backup (0 recordings saved yet).', true);
   }catch(e){
    setMsg('Could not export voice backup.');
   }
  };

  const fileInput = document.createElement('input');
  fileInput.type = 'file';
  fileInput.accept = '.json,application/json';
  fileInput.hidden = true;
  fileInput.onchange = async () => {
   const file = fileInput.files && fileInput.files[0];
   fileInput.value = '';
   if(!file) return;
   try{
    const text = await file.text();
    const n = await importVoices(text);
    renderRows();
    setMsg(`Restored ${n} recording${n === 1 ? '' : 's'}!`, true);
   }catch(e){
    setMsg('Could not restore that file. Pick a Little Playroom backup JSON.');
   }
  };

  const importBtn = document.createElement('button');
  importBtn.textContent = 'Restore recordings';
  importBtn.onclick = () => fileInput.click();

  backupActions.append(exportBtn, importBtn, fileInput);
  backupRow.append(backupLabel, backupActions);
  persSec.append(backupRow);

  if(progress && progress.getDailySurprise){
   const dailyRow = document.createElement('div');
   dailyRow.className = 'row';
   const daily = progress.getDailySurprise();
   const dailyLabel = document.createElement('span');
   dailyLabel.textContent = `Today\u2019s surprise: ${daily.shortText}`;
   const dailyActions = document.createElement('div');
   dailyActions.className = 'row-actions';
   const shuffleBtn = document.createElement('button');
   shuffleBtn.textContent = 'Shuffle surprise';
   shuffleBtn.onclick = () => {
    const next = progress.shuffleDailySurprise();
    needsDashboardRefresh = true;
    renderSettings();
    setMsg(`Today\u2019s surprise is now: ${next.shortText}`, true);
   };
   dailyActions.append(shuffleBtn);
   dailyRow.append(dailyLabel, dailyActions);
   persSec.append(dailyRow);
  }

  if(progress && progress.getWearPilotHat){
   const hatRow = document.createElement('div');
   hatRow.className = 'row';
   const hatLabel = document.createElement('span');
   hatLabel.textContent = 'Wear Dress-Up hat in Rocket & Sub';
   const hatActions = document.createElement('div');
   hatActions.className = 'row-actions';
   const hatOn = progress.getWearPilotHat();
   const hatBtn = document.createElement('button');
   hatBtn.className = 'pill-btn' + (hatOn ? ' active' : '');
   hatBtn.textContent = hatOn ? 'ON' : 'OFF';
   hatBtn.onclick = () => {
    const next = !progress.getWearPilotHat();
    progress.setWearPilotHat(next);
    needsDashboardRefresh = true;
    renderSettings();
    setMsg('Dress-Up pilot hat turned ' + (next ? 'on.' : 'off.'), true);
   };
   hatActions.append(hatBtn);
   hatRow.append(hatLabel, hatActions);
   persSec.append(hatRow);
  }

  settingsBox.append(persSec);

  /* Bunny Hop Speed & Jump Height Tuning */
  if(progress && progress.getBunnyHopTuning){
   const bhSec = document.createElement('section');
   bhSec.className = 'section';
   const bhHead = document.createElement('div');
   bhHead.className = 'section-head';
   const bhTitle = document.createElement('h2');
   bhTitle.textContent = 'Bunny Hop Jump & Speed';
   bhHead.append(bhTitle);
   bhSec.append(bhHead);

   const tuning = progress.getBunnyHopTuning();

   const addPresetRow = (labelText, presets, curVal, key) => {
    const r = document.createElement('div');
    r.className = 'row';
    const lbl = document.createElement('span');
    lbl.textContent = labelText;
    const acts = document.createElement('div');
    acts.className = 'row-actions';
    presets.forEach(([txt, val]) => {
     const b = document.createElement('button');
     b.className = 'pill-btn' + (Math.abs(curVal - val) < 0.03 ? ' active' : '');
     b.textContent = txt;
     b.onclick = () => {
      const patch = {};
      patch[key] = val;
      progress.setBunnyHopTuning(patch);
      renderSettings();
      setMsg(`Bunny Hop ${key} set to ${txt}.`, true);
     };
     acts.append(b);
    });
    r.append(lbl, acts);
    bhSec.append(r);
   };

   addPresetRow('Run speed', [['Slow (0.75×)', 0.75], ['Cozy (0.9×)', 0.9], ['Normal (1.0×)', 1.0], ['Fast (1.2×)', 1.2]], tuning.speed, 'speed');
   addPresetRow('Jump height', [['Short (0.85×)', 0.85], ['Normal (1.0×)', 1.0], ['High (1.15×)', 1.15], ['Super (1.3×)', 1.3]], tuning.jump, 'jump');
   settingsBox.append(bhSec);
  }

  /* Number & Clock Games Level (Number Train, Lily-Pad Hop & Playroom Clock) */
  if(progress && progress.getMathLevel){
   const mathSec = document.createElement('section');
   mathSec.className = 'section';
   const mathHead = document.createElement('div');
   mathHead.className = 'section-head';
   const mathTitle = document.createElement('h2');
   mathTitle.textContent = 'Number & Clock Level';
   mathHead.append(mathTitle);
   mathSec.append(mathHead);

   const curLvl = progress.getMathLevel();
   const mRow = document.createElement('div');
   mRow.className = 'row';
   const mLbl = document.createElement('span');
   mLbl.textContent = 'Number Train, Lily-Pad Hop & Clock';
   const mActs = document.createElement('div');
   mActs.className = 'row-actions';
   const levels = [
    ['Starter (1–10)', 'starter'],
    ['Explorer (1–20)', 'explorer'],
    ['Challenge (20 & ?)', 'challenge']
   ];
   levels.forEach(([txt, val]) => {
    const b = document.createElement('button');
    b.className = 'pill-btn' + (curLvl === val ? ' active' : '');
    b.textContent = txt;
    b.onclick = () => {
     progress.setMathLevel(val);
     renderSettings();
     setMsg(`Number games level set to ${txt}.`, true);
    };
    mActs.append(b);
   });
   mRow.append(mLbl, mActs);
   mathSec.append(mRow);
   settingsBox.append(mathSec);
  }

  /* Celebration Jokes & Cheers Mode */
  if(progress && progress.getRewardMode){
   const rwSec = document.createElement('section');
   rwSec.className = 'section';
   const rwHead = document.createElement('div');
   rwHead.className = 'section-head';
   const rwTitle = document.createElement('h2');
   rwTitle.textContent = 'Celebration Jokes & Cheers';
   rwHead.append(rwTitle);
   rwSec.append(rwHead);

   const curRw = progress.getRewardMode();
   const rRow = document.createElement('div');
   rRow.className = 'row';
   const rLbl = document.createElement('span');
   rLbl.textContent = 'When earning stars & tapping treasures';
   const rActs = document.createElement('div');
   rActs.className = 'row-actions';
   const modes = [
    ['Jokes & Cheers', 'both'],
    ['Cheers only', 'cheers'],
    ['Jokes only', 'jokes']
   ];
   modes.forEach(([txt, val]) => {
    const b = document.createElement('button');
    b.className = 'pill-btn' + (curRw === val ? ' active' : '');
    b.textContent = txt;
    b.onclick = () => {
     progress.setRewardMode(val);
     renderSettings();
     setMsg(`Celebration rewards set to ${txt}.`, true);
    };
    rActs.append(b);
   });
   rRow.append(rLbl, rActs);
   rwSec.append(rRow);
   settingsBox.append(rwSec);
  }

  /* 2. Game Shelf Rotation & Per-Game Reset */
  if(progress && Array.isArray(Playroom.games) && Playroom.games.length){
   const shelfSec = document.createElement('section');
   shelfSec.className = 'section';

   const shelfHead = document.createElement('div');
   shelfHead.className = 'section-head';
   const shelfTitle = document.createElement('h2');
   shelfTitle.textContent = 'Game Shelf & Progress';
   const visibleCount = Playroom.games.filter(g => !progress.isGameHidden(g.id)).length;
   const shelfBadge = document.createElement('span');
   shelfBadge.className = 'badge';
   shelfBadge.textContent = `${visibleCount} / ${Playroom.games.length} shown`;
   shelfHead.append(shelfTitle, shelfBadge);
   shelfSec.append(shelfHead);

   const sortedGames = Playroom.games.slice().sort((a, b) => (a.ageMin || 2) - (b.ageMin || 2));
   for(const game of sortedGames){
    const r = document.createElement('div');
    r.className = 'row shelf-row';

    const label = document.createElement('label');
    label.className = 'shelf-toggle';
    const cb = document.createElement('input');
    cb.type = 'checkbox';
    cb.checked = !progress.isGameHidden(game.id);
    cb.onchange = () => {
     const currentlyShown = Playroom.games.filter(g => !progress.isGameHidden(g.id)).length;
     if(!cb.checked && currentlyShown <= 1){
      cb.checked = true;
      setMsg('Keep at least one game on the shelf.');
      return;
     }
     progress.setGameHidden(game.id, !cb.checked);
     needsDashboardRefresh = true;
     setMsg(
      cb.checked
       ? `${game.title} is back on the shelf with a NEW! ribbon.`
       : `${game.title} is hidden from the shelf.`,
      true
     );
     renderSettings();
    };
    const titleSpan = document.createElement('span');
    titleSpan.textContent = game.title;
    const ageSpan = document.createElement('span');
    ageSpan.className = 'badge';
    ageSpan.style.flex = 'none';
    ageSpan.style.minWidth = 'auto';
    ageSpan.textContent = 'Ages ' + (game.ageLabel || '2–4');
    label.append(cb, titleSpan, ageSpan);

    const actions = document.createElement('div');
    actions.className = 'row-actions';

    const hasNew = progress.hasBadge(game.id);
    const newBtn = document.createElement('button');
    newBtn.className = 'pill-btn' + (hasNew ? ' active' : '');
    newBtn.textContent = 'NEW!: ' + (hasNew ? 'on' : 'off');
    newBtn.onclick = () => {
     progress.setBadge(game.id, !progress.hasBadge(game.id));
     needsDashboardRefresh = true;
     renderSettings();
    };

    const resetBtn = document.createElement('button');
    resetBtn.textContent = 'Reset';
    let armed = false;
    resetBtn.onclick = () => {
     if(!armed){
      armed = true;
      resetBtn.textContent = 'Confirm reset?';
      resetBtn.className = 'danger';
      clearTimeout(resetConfirmTimers[game.id]);
      resetConfirmTimers[game.id] = setTimeout(() => {
       armed = false;
       resetBtn.textContent = 'Reset';
       resetBtn.className = '';
      }, 3500);
      return;
     }
     clearTimeout(resetConfirmTimers[game.id]);
     delete resetConfirmTimers[game.id];
     armed = false;
     progress.resetGame(game.id);
     if(Playroom.getActiveGameId && Playroom.getActiveGameId() === game.id){
      needsDashboardRefresh = true;
     }
     resetBtn.textContent = 'Reset';
     resetBtn.className = '';
     setMsg(`Reset ${game.title} progress.`, true);
    };

    actions.append(newBtn, resetBtn);
    r.append(label, actions);
    shelfSec.append(r);
   }
   settingsBox.append(shelfSec);
  }
 }

 function renderRows(){
  rowsBox.innerHTML = '';
  for(const group of groups){
   const sec = document.createElement('section');
   sec.className = 'section';

   const head = document.createElement('div');
   head.className = 'section-head';
   const h2 = document.createElement('h2');
   h2.textContent = group.title;
   const recorded = group.entries.filter(item => !!clips[item.fullKey]).length;
   const total = group.entries.length;
   const badge = document.createElement('span');
   badge.className = 'badge' + (recorded === total && total > 0 ? ' done' : '');
   badge.textContent = `${recorded} / ${total} recorded`;
   head.append(h2, badge);
   sec.append(head);

   for(const item of group.entries){
    const r = document.createElement('div');
    r.className = 'row';
    const label = document.createElement('span');
    label.textContent = item.text;
    r.append(label);

    const actions = document.createElement('div');
    actions.className = 'row-actions';
    const mkBtn = (text, fn) => {
     const b = document.createElement('button');
     b.textContent = text;
     b.onclick = () => fn(b);
     actions.append(b);
     return b;
    };

    mkBtn(clips[item.fullKey] ? 'Redo' : 'Record', b => recordLine(item.fullKey, b));
    if(clips[item.fullKey]){
     mkBtn('Play', () => { unlock(); say(item.fullKey, true); });
     mkBtn('Clear', () => {
      delete clips[item.fullKey];
      try{ db && store('readwrite').delete(item.fullKey); }catch(e){}
      renderRows();
     });
    }
    r.append(actions);
    sec.append(r);
   }
   rowsBox.append(sec);
  }
 }

 async function recordLine(fullKey, btn){
  if(rec){
   rec.stop();
   return;
  }
  msg.textContent = '';
  if(!navigator.mediaDevices || !window.MediaRecorder){
   msg.textContent = 'Recording needs the game to be opened over HTTPS.';
   return;
  }
  let st;
  try{
   st = await navigator.mediaDevices.getUserMedia({ audio: true });
  }catch(e){
   msg.textContent = 'The microphone is blocked. Allow it for this site in Settings, then try again.';
   return;
  }
  hush();
  const parts = [];
  rec = new MediaRecorder(st);
  rec.ondataavailable = e => parts.push(e.data);
  rec.onstop = async () => {
   st.getTracks().forEach(t => t.stop());
   rec = null;
   const buf = await new Blob(parts).arrayBuffer();
   clips[fullKey] = buf;
   if(db){
    const q = store('readwrite').put(buf, fullKey);
    q.onerror = () => { msg.textContent = 'That recording could not be saved.'; };
   }
   renderRows();
  };
  rec.start();
  btn.textContent = 'Stop';
  btn.className = 'rec';
  const mine = rec;
  setTimeout(() => { if(rec === mine) rec.stop(); }, 8000);
 }
}

Playroom.audio = {
 unlock,
 tone,
 noise,
 snd,
 registerGroup,
 setLine,
 hush,
 say,
 saySequence,
 sayText,
 repeat,
 setVoiceOn,
 isVoiceOn: () => voiceOn,
 isSpeaking: () => isSpeakingNow,
 msSinceSpeechEnd: () => lastSpokeEndAt ? ((typeof performance !== 'undefined' ? performance.now() : Date.now()) - lastSpokeEndAt) : 99999,
 syncSoundUi,
 hasClip,
 playClip,
 deleteClip,
 startKidRecord,
 stopKidRecord,
 isKidRecording,
 exportVoices,
 importVoices,
 getEnglishVoices,
 pickVoice,
 setPreferredVoice,
 has: fullKey => Object.prototype.hasOwnProperty.call(linesMap, fullKey),
 initPanel,
 getLast: () => last
};
})();
