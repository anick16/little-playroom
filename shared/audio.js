(function(){
'use strict';

const Playroom = window.Playroom = window.Playroom || {};

/* ===== Web Audio synth ===== */
let ac;
function unlock(){
 try{
  ac = ac || new (window.AudioContext || window.webkitAudioContext)();
  if(ac.state !== 'running') ac.resume();
 }catch(e){}
}

function tone(f, d = .15, type = 'sine', v = .2, when = 0, to){
 if(!ac) return;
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
 if(!ac) return;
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
 splash: () => { noise(.22, 1800, .18); tone(380, .18, 'sine', .18, 0, 740); tone(540, .14, 'sine', .12, .06, 260); }
};

/* ===== Voice registry & IndexedDB persistence =====
   Keep DB name 'little-kitchen' (v1, store 'v') so existing recordings stay intact. */
const groups = [];
const linesMap = {};
let voiceOn = true;
let clips = {};
let playing = null;
let last = 'hub:home';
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

function hush(){
 try{ playing && playing.stop(); }catch(e){}
 playing = null;
 try{ speechSynthesis.cancel(); }catch(e){}
}

function robot(fullKey){
 const text = linesMap[fullKey];
 if(!text || !('speechSynthesis' in window)) return;
 const u = new SpeechSynthesisUtterance(text);
 u.lang = 'en-US';
 u.rate = .92;
 u.pitch = 1.15;
 const v = speechSynthesis.getVoices().filter(voice => /^en/.test(voice.lang));
 u.voice = v.find(voice => /Samantha|Karen|Google US/.test(voice.name)) || v[0] || null;
 speechSynthesis.speak(u);
}

async function say(fullKey, force){
 last = fullKey;
 if(!voiceOn && !force) return;
 hush();
 const n = ++sayNo;
 if(clips[fullKey] && ac){
  try{
   const b = await ac.decodeAudioData(clips[fullKey].slice(0));
   if(n !== sayNo) return;
   const s = ac.createBufferSource();
   s.buffer = b;
   s.connect(ac.destination);
   s.start();
   playing = s;
   return;
  }catch(e){}
 }
 robot(fullKey);
}

function repeat(){
 unlock();
 say(last, true);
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
 const msg = document.getElementById('msg');
 const rowsBox = document.getElementById('rows');

 const updateToggle = () => {
  vtog.textContent = 'Spoken prompts: ' + (voiceOn ? 'on' : 'off');
 };
 updateToggle();

 vtog.onclick = () => {
  voiceOn = !voiceOn;
  try{ localStorage.setItem('voice', voiceOn ? 'on' : 'off'); }catch(e){}
  updateToggle();
 };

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
   msg.textContent = '';
   renderRows();
   panel.hidden = false;
  }, 2000);
 });
 for(const ev of ['pointerup', 'pointerleave', 'pointercancel']){
  gear.addEventListener(ev, cancelHold);
 }

 closeBtn.onclick = () => {
  if(rec) rec.stop();
  hush();
  panel.hidden = true;
  if(Playroom.idle) Playroom.idle();
 };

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
 hush,
 say,
 repeat,
 has: fullKey => Object.prototype.hasOwnProperty.call(linesMap, fullKey),
 initPanel,
 getLast: () => last
};
})();
