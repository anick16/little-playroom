(function(){
'use strict';

const Playroom = window.Playroom = window.Playroom || {};

/* ===== Basics ===== */
const $ = id => document.getElementById(id);
const NS = 'http://www.w3.org/2000/svg';
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.random() * a.length | 0];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

function G(parent, html, x = 0, y = 0, s = 1, r = 0){
 const g = document.createElementNS(NS, 'g');
 g.innerHTML = html;
 put(g, x, y, s, r);
 parent.appendChild(g);
 return g;
}

function put(g, x, y, s = 1, r = 0){
 g.setAttribute('transform', `translate(${x} ${y}) rotate(${r}) scale(${s})`);
 g.p = { x, y, s, r };
}

/* ===== Epoch-based timing & animations ===== */
let epoch = 0;
let loopRaf = 0;
let loopToken = 0;

function stopLoop(){
 loopToken++;
 if(loopRaf){
  cancelAnimationFrame(loopRaf);
  loopRaf = 0;
 }
}

function loop(fn, maxDt = 0.05){
 stopLoop();
 if(typeof fn !== 'function') return stopLoop;
 const e = epoch;
 const tok = loopToken;
 let prevT = 0;
 function step(ms){
  if(e !== epoch || tok !== loopToken) return;
  const t = ms / 1000;
  const dt = prevT ? Math.min(maxDt, Math.max(0, t - prevT)) : 0.016;
  prevT = t;
  fn(dt, t);
  if(e === epoch && tok === loopToken){
   loopRaf = requestAnimationFrame(step);
  }
 }
 loopRaf = requestAnimationFrame(step);
 return () => { if(tok === loopToken) stopLoop(); };
}
function later(f, ms){
 const e = epoch;
 return setTimeout(() => { if(e === epoch) f(); }, ms);
}

function tween(ms, f, done){
 const e = epoch;
 const t0 = performance.now();
 (function k(t){
  if(e !== epoch) return;
  const u = clamp((t - t0) / ms, 0, 1);
  f(1 - Math.pow(1 - u, 3), u);
  u < 1 ? requestAnimationFrame(k) : done && done();
 })(t0);
}

function fly(g, x, y, s, ms, done){
 const a = g.p;
 tween(ms, u => put(g, a.x + (x - a.x) * u, a.y + (y - a.y) * u, a.s + (s - a.s) * u, a.r), done);
}

/* ===== Live layout state ===== */
const view = { W: 800, H: 800, cy: 365, k: 1, ty: 343, LINE: -150 };
let layers = null;
let cur = null;
let backdropFn = null;
let activeGame = null;
let activePrefix = '';
let navHandler = null;
let pipsState = { steps: null, si: 0 };
const drags = new Map();
const activePointers = new Set();
let okBtn = null;
let idleT = null;
let hinted = false;

/* ===== Game Registry ===== */
const games = [];

const APP_TITLE = 'Little Playroom: free, ad-free games for young kids';

function register(gameDef){
 if(!gameDef || !gameDef.id) throw new Error('Game definition must include an id');
 const prefix = gameDef.voicePrefix !== undefined ? gameDef.voicePrefix : gameDef.id + ':';
 const normalized = Object.assign({
  bg: '#CBE6F4',
  themeColor: gameDef.bg || '#CBE6F4',
  cardBg: '#FFEBB8',
  cardAccent: '#F7B32B',
  ageGroup: '2-4',
  ageLabel: '2–4',
  ageMin: 2,
  iconSvg: '',
  lines: {},
  hubLines: {},
  treasures: [],
  voicePrefix: prefix
 }, gameDef);

 if(Playroom.audio && Object.keys(normalized.lines).length){
  Playroom.audio.registerGroup(normalized.id, normalized.title, normalized.voicePrefix, normalized.lines);
 }
 if(Playroom.progress) Playroom.progress.registerSave(normalized.id, normalized.save);
 if(Playroom.rewards) Playroom.rewards.add(normalized.rewards);

 const idx = games.findIndex(g => g.id === normalized.id);
 if(idx >= 0) games[idx] = normalized;
 else games.push(normalized);
 return normalized;
}

/* ===== Helpers for screen rendering & interaction ===== */
function setTheme(bgColor){
 document.documentElement.style.background = bgColor;
 document.body.style.background = bgColor;
 const meta = document.querySelector('meta[name="theme-color"]');
 if(meta) meta.setAttribute('content', bgColor);
}

const NAV_ICONS = {
 dashboard: '<svg viewBox="0 0 40 40"><rect x="4" y="4" width="14" height="14" rx="4" fill="#34508f"/><rect x="22" y="4" width="14" height="14" rx="4" fill="#34508f"/><rect x="4" y="22" width="14" height="14" rx="4" fill="#34508f"/><rect x="22" y="22" width="14" height="14" rx="4" fill="#34508f"/></svg>',
 home: '<svg viewBox="0 0 40 40"><path d="M4 20L20 5l16 15" fill="none" stroke="#34508f" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><path d="M9 20v15h22V20L20 10z" fill="#34508f"/></svg>'
};

function setNav(mode, onClick){
 const navBtn = $('nav');
 const gearBtn = $('gear');
 navHandler = onClick || null;
 if(mode === 'hidden'){
  navBtn.hidden = true;
  gearBtn.hidden = true;
 }else if(mode === 'gear'){
  navBtn.hidden = true;
  gearBtn.hidden = false;
 }else if(mode === 'dashboard'){
  gearBtn.hidden = true;
  navBtn.hidden = false;
  navBtn.innerHTML = NAV_ICONS.dashboard;
  navBtn.setAttribute('aria-label', 'All games');
 }else if(mode === 'home'){
  gearBtn.hidden = true;
  navBtn.hidden = false;
  navBtn.innerHTML = NAV_ICONS.home;
  navBtn.setAttribute('aria-label', 'Game home');
 }
}

function layout(){
 if(!layers) return;
 const w = innerWidth;
 const h = innerHeight;
 view.k = Math.min(w, h) / 800;
 view.W = w / view.k;
 view.H = h / view.k;
 view.cy = (view.H - 190) / 2 + 60;
 view.ty = view.H - 92 - view.cy;
 layers.svg.setAttribute('viewBox', `${-view.W / 2} ${-view.cy} ${view.W} ${view.H}`);
 if(backdropFn) backdropFn(view, layers);
 put(layers.tray, 0, view.ty);
 drawPips(pipsState.steps, pipsState.si);
 if(cur && cur.layout) cur.layout(view);
}

function pt(e){
 return { x: e.clientX / view.k - view.W / 2, y: e.clientY / view.k - view.cy };
}

function setTray(keys, opt = {}){
 layers.tray.innerHTML = '';
 const gap = Math.min(132, 780 / keys.length);
 return keys.map((key, i) => {
  const x = (i - (keys.length - 1) / 2) * gap;
  const artHtml = opt.art ? opt.art(key) : '';
  const g = G(layers.tray, `<circle r="60" cy="5" fill="#1E3266" opacity=".35"/><circle r="60" fill="#fff"/><g class="it">${artHtml}</g>`, x, 0);
  g.dataset.i = i;
  g.key = key;
  g.style.cursor = 'pointer';
  return g;
 });
}

/* Generic drag-or-tap helper: tap works just as well as drag */
function dragger({ can, art, hit, drop }){
 return {
  down(p, id, t){
   const g = t.closest && t.closest('#tray>g');
   if(!g || !can(g)) return;
   Playroom.audio.snd.pop();
   drags.set(id, { g, start: p, moved: 0, f: G(layers.fx, art(g.key), p.x, p.y, 1.25) });
   g.busy = true;
  },
  move(p, id){
   const d = drags.get(id);
   if(!d || !d.f) return;
   d.moved = Math.max(d.moved, Math.hypot(p.x - d.start.x, p.y - d.start.y));
   put(d.f, p.x, p.y - 20, 1.25);
  },
  up(p, id, cancel){
   const d = drags.get(id);
   if(!d || !d.f) return;
   drags.delete(id);
   d.g.busy = false;
   const q = { x: p.x, y: p.y - 20 };
   if(!cancel && (d.moved < 16 || hit(q))){
    drop(d.g, d.moved < 16 ? null : q, d.f);
   }else{
    fly(d.f, d.g.p.x, view.ty, .6, 260, () => d.f.remove());
   }
  }
 };
}

function big(html, x, y, f){
 const g = G(layers.fx, `<g class="pulse">${html}</g>`, x, y);
 g.style.cursor = 'pointer';
 g.btn = f;
 return g;
}

const CHECK_SVG = '<circle cy="6" r="62" fill="#1E3266" opacity=".4"/><circle r="62" fill="#3FA34D"/><path d="M-28 2l19 20 38-42" stroke="#fff" stroke-width="15" fill="none" stroke-linecap="round" stroke-linejoin="round"/>';

function showOK(f){
 if(okBtn && okBtn.isConnected) return;
 okBtn = big(CHECK_SVG, view.W / 2 - 82, view.ty - 165, f);
 Playroom.audio.snd.pop();
}

function positionOK(){
 if(okBtn && okBtn.isConnected){
  put(okBtn, view.W / 2 - 82, view.ty - 165);
 }
}

/* ===== Hint hand ===== */
const HAND = '<path d="M-10-4V-44q0-11 10-11t10 11v30q5-6 12-2 3 1 4 5 7-4 12 2 2 2 2 6 9 0 9 11 0 34-18 44H-4Q-20 34-30 8q-4-11 4-14 7-3 16 8z" fill="#fff" stroke="#22304F" stroke-width="6" stroke-linejoin="round" transform="translate(0 55)"/>';

function idle(){
 if(!layers) return;
 clearTimeout(idleT);
 layers.hand.innerHTML = '';
 layers.hand.n = (layers.hand.n || 0) + 1;
 const e = epoch;
 function schedule(delay){
  clearTimeout(idleT);
  idleT = setTimeout(() => {
   if(e !== epoch || !cur || !cur.hint || drags.size) return;
   const panel = $('panel');
   if(panel && !panel.hidden) return;
   // Wait until active speech finishes + a quiet pause so long prompts never play twice in a row
   if(Playroom.audio && Playroom.audio.isSpeaking && Playroom.audio.isSpeaking()){
    schedule(2500);
    return;
   }
   const sinceEnd = (Playroom.audio && Playroom.audio.msSinceSpeechEnd) ? Playroom.audio.msSinceSpeechEnd() : 99999;
   if(sinceEnd < 4000){
    schedule(Math.max(1200, 4500 - sinceEnd));
    return;
   }
   const path = cur.hint();
   if(!path || !path.length) return;
   if(!hinted){
    hinted = true;
    if(cur.say){
     const prefixed = activePrefix + cur.say;
     const key = Playroom.audio.has(prefixed) ? prefixed : cur.say;
     Playroom.audio.say(key);
    }
   }
   layers.hand.innerHTML = HAND;
   const n = layers.hand.n;
   const t0 = performance.now();
   (function go(t){
    if(n !== layers.hand.n) return;
    const u = ((t - t0) / 1500) % 1.25;
    const a = Math.min(u, 1) * (path.length - 1);
    const i = Math.min(a | 0, Math.max(0, path.length - 2));
    const f = a - i;
    if(path.length === 1){
     put(layers.hand, path[0][0], path[0][1], 1 + .14 * Math.sin(t / 160));
    }else{
     put(layers.hand, path[i][0] + (path[i + 1][0] - path[i][0]) * f, path[i][1] + (path[i + 1][1] - path[i][1]) * f);
    }
    layers.hand.setAttribute('opacity', u > 1 && path.length > 1 ? .25 : 1);
    requestAnimationFrame(go);
   })(t0);
  }, delay);
 }
 schedule(4500);
}

const ring = (r, n = 14) => Array.from({ length: n + 1 }, (_, i) => [Math.cos(i / n * 6.283) * r, Math.sin(i / n * 6.283) * r]);

function burst(x, y, cols = ['#FFCF33', '#F0507E', '#fff', '#6CBF5B'], n = 12){
 if(calm) n = 4;
 for(let i = 0; i < n; i++){
  const a = i / n * 6.283;
  const r = rnd(70, 150);
  const g = G(layers.fx, `<circle r="${rnd(6, 13)}" fill="${pick(cols)}"/>`, x, y);
  g.setAttribute('pointer-events', 'none');
  fly(g, x + Math.cos(a) * r, y + Math.sin(a) * r, .1, 550, () => g.remove());
 }
}

function drawPips(steps, si){
 pipsState = { steps: steps || null, si: si || 0 };
 if(!layers) return;
 const p = layers.pips;
 if(!steps || steps[si] === 'feed'){
  p.innerHTML = '';
  return;
 }
 const n = steps.length;
 p.innerHTML = steps.map((_, i) =>
  `<circle cx="${(i - (n - 1) / 2) * 38}" cy="${-view.cy + 46}" r="${i === si ? 14 : 10}" fill="${i < si ? '#3FA34D' : i === si ? '#F7B32B' : '#fff'}"/>`
 ).join('');
}

function clearAll(){
 epoch++;
 stopLoop();
 clearTimeout(idleT);
 drags.clear();
 activePointers.clear();
 if(layers){
  layers.fx.innerHTML = '';
  layers.hand.innerHTML = '';
  layers.hand.n = (layers.hand.n || 0) + 1;
 }
 okBtn = null;
 hinted = false;
}

function escapeXml(str){
 return String(str || '').replace(/[<>&'"]/g, c => ({
  '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;'
 }[c]));
}

/* Reusable sight-word pill banner (respects Grown-ups big word labels toggle) */
function wordBanner(parent, text, opts = {}){
 const show = opts.always || (Playroom.progress ? Playroom.progress.getWordLabels() : true);
 if(!show || !parent) return null;
 const wide = view.W >= 860;
 const x = opts.x !== undefined ? opts.x : 0;
 const y = opts.y !== undefined ? opts.y : (-view.cy + (wide ? 52 : 66));
 const bg = opts.bg || '#1A265C';
 const stroke = opts.stroke || '#FFCF33';
 const textColor = opts.textColor || '#FFF8DC';
 const act = opts.act || 'wordBanner';

 function buildInner(txt, bdg){
  const upper = String(txt || '').toUpperCase();
  const hasBadge = !!bdg;
  const maxW = opts.maxW || (wide ? 460 : 390);
  let fs = opts.fontSize || (wide ? 30 : 26);
  const badgeReserve = hasBadge ? 48 : 0;
  const estW = upper.length * fs * 0.68 + 46 + badgeReserve;
  if(estW > maxW){
   fs = Math.max(17, fs * (maxW / estW));
  }
  const pillW = Math.min(maxW, Math.max(150, upper.length * fs * 0.68 + 46 + badgeReserve));
  const pillH = opts.height || (wide ? 58 : 54);
  const rx = pillH / 2;
  const textX = hasBadge ? 18 : 0;
  const badgeHtml = hasBadge
   ? `<g transform="translate(${(-pillW / 2 + rx).toFixed(1)} 0)">
      <circle r="${(rx - 7).toFixed(1)}" fill="#FFCF33"/>
      <text y="${(fs * 0.25).toFixed(1)}" text-anchor="middle" font-size="${Math.round(Math.min(20, fs * 0.72))}" font-weight="900" fill="#1A265C" style="font-family:inherit">${escapeXml(bdg)}</text>
     </g>`
   : '';
  return `<g data-act="${escapeXml(act)}" style="cursor:pointer">
   <rect x="${(-pillW / 2).toFixed(1)}" y="${(-pillH / 2 + 4).toFixed(1)}" width="${pillW.toFixed(1)}" height="${pillH}" rx="${rx}" fill="#0A102E" opacity=".38"/>
   <rect x="${(-pillW / 2).toFixed(1)}" y="${(-pillH / 2).toFixed(1)}" width="${pillW.toFixed(1)}" height="${pillH}" rx="${rx}" fill="${bg}" fill-opacity=".92" stroke="${stroke}" stroke-width="4"/>
   ${badgeHtml}
   <text x="${textX}" y="${(fs * 0.34).toFixed(1)}" text-anchor="middle" font-size="${fs.toFixed(1)}" font-weight="900" fill="${textColor}" style="font-family:inherit;letter-spacing:1px">${escapeXml(upper)}</text>
  </g>`;
 }

 const node = G(parent, `<g class="word-pop">${buildInner(text, opts.badge)}</g>`, x, y);
 let curText = text;
 let curBadge = opts.badge || '';
 return {
  node,
  pop(){
   if(!node || !node.isConnected) return;
   const inner = node.firstChild;
   if(inner && inner.classList){
    inner.classList.remove('word-pop');
    void inner.getBBox;
    node.innerHTML = `<g class="word-pop">${buildInner(curText, curBadge)}</g>`;
   }else{
    node.innerHTML = `<g class="word-pop">${buildInner(curText, curBadge)}</g>`;
   }
  },
  update(newText, newBadge){
   curText = newText;
   if(newBadge !== undefined) curBadge = newBadge;
   if(node && node.isConnected){
    node.innerHTML = `<g class="word-pop">${buildInner(curText, curBadge)}</g>`;
   }
  }
 };
}

function resetStage(){
 clearAll();
 if(Playroom.rewards && Playroom.rewards.cancel) Playroom.rewards.cancel();
 if(Playroom.audio && Playroom.audio.stopKidRecord) Playroom.audio.stopKidRecord(true);
 Playroom.audio.hush();
 cur = null;
 backdropFn = null;
 pipsState = { steps: null, si: 0 };
 if(layers){
  layers.wall.innerHTML = '';
  layers.cust.innerHTML = '';
  layers.counter.innerHTML = '';
  layers.stage.innerHTML = '';
  layers.tray.innerHTML = '';
  layers.fx.innerHTML = '';
  layers.hand.innerHTML = '';
  layers.pips.innerHTML = '';
  layers.gameDefs.innerHTML = '';
  put(layers.cust, 0, 0, 1, 0);
  put(layers.hand, 0, 0, 1, 0);
 }
}

function unmountActive(){
 stopLoop();
 if(activeGame && typeof activeGame.unmount === 'function'){
  try{ activeGame.unmount(); }catch(e){}
 }
 activeGame = null;
 activePrefix = '';
}

function setScreen(screen){
 cur = screen;
}

function setBackdrop(fn){
 backdropFn = fn;
 if(fn && layers) fn(view, layers);
}

function setDefs(html){
 if(layers) layers.gameDefs.innerHTML = html || '';
}

function openDashboard(){
 unmountActive();
 resetStage();
 document.title = APP_TITLE;
 setTheme('#FFF4D6');
 if(Playroom.dashboard && typeof Playroom.dashboard.mount === 'function'){
  activeGame = Playroom.dashboard;
  activePrefix = 'hub:';
  Playroom.dashboard.mount({
   layers,
   view,
   games,
   setScreen,
   setBackdrop,
   setDefs,
   setNav,
   setTheme,
   say: (key, force) => Playroom.audio.say('hub:' + key, force),
   openGame,
   burst,
   layout,
   idle
  });
 }
 layout();
}

function openGame(id){
 const game = games.find(g => g.id === id);
 if(!game) return;
 unmountActive();
 resetStage();
 document.title = game.title;
 setTheme(game.themeColor || game.bg || '#CBE6F4');
 activeGame = game;
 const prefix = game.voicePrefix !== undefined ? game.voicePrefix : game.id + ':';
 activePrefix = prefix;
 const ctx = {
  id: game.id,
  title: game.title,
  layers,
  view,
  setScreen,
  setBackdrop,
  setDefs,
  setNav,
  setTheme,
  say: (key, force) => Playroom.audio.say(prefix + key, force),
  goDashboard: openDashboard,
  clearAll,
  drawPips,
  setTray,
  dragger,
  big,
  showOK,
  positionOK,
  burst,
  idle,
  layout,
  later,
  loop,
  tween,
  fly,
  G,
  put,
  rnd,
  pick,
  clamp,
  calm,
  ring,
  wordBanner
 };
 game.mount(ctx);
 layout();
}

/* ===== Load every game in games/list.js, in order, then start ===== */
function loadScript(src){
 return new Promise(resolve => {
  const s = document.createElement('script');
  s.src = Playroom.asset(src);
  s.async = false; // keep list order
  s.onload = resolve;
  s.onerror = () => { console.warn('Could not load ' + src); resolve(); }; // a missing game must not stop the shelf
  document.head.appendChild(s);
 });
}

function start(){
 return Promise.all(Playroom.gameScripts().map(loadScript)).then(boot);
}

/* ===== Boot & global listeners ===== */
function boot(){
 layers = {
  svg: $('s'),
  sharedDefs: $('shared-defs'),
  gameDefs: $('game-defs'),
  wall: $('wall'),
  cust: $('cust'),
  counter: $('counter'),
  stage: $('stage'),
  tray: $('tray'),
  fx: $('fx'),
  hand: $('hand'),
  pips: $('pips')
 };

 const svg = layers.svg;
 svg.addEventListener('pointerdown', e => {
  e.preventDefault();
  Playroom.audio.unlock();
  idle();
  let t = e.target;
  while(t && t !== svg && !t.btn) t = t.parentNode;
  if(t && t.btn){
   const f = t.btn;
   if(t.btnRepeat){
    const now = performance.now();
    if(t._btnAt && now - t._btnAt < (t.btnDebounce || 180)) return;
    t._btnAt = now;
   }else{
    t.btn = null;
   }
   Playroom.audio.snd.pop();
   f();
   return;
  }
  try{ svg.setPointerCapture(e.pointerId); }catch(_){}
  activePointers.add(e.pointerId);
  cur && cur.down && cur.down(pt(e), e.pointerId, e.target);
 });

 svg.addEventListener('pointermove', e => {
  if(!activePointers.has(e.pointerId) && !drags.has(e.pointerId)) return;
  clearTimeout(idleT);
  cur && cur.move && cur.move(pt(e), e.pointerId);
 });

 const up = cancel => e => {
  activePointers.delete(e.pointerId);
  if(cur && cur.up) cur.up(pt(e), e.pointerId, cancel);
  else drags.delete(e.pointerId);
  idle();
 };
 svg.addEventListener('pointerup', up(false));
 svg.addEventListener('pointercancel', up(true));

 for(const ev of ['gesturestart', 'dblclick', 'contextmenu']){
  document.addEventListener(ev, e => e.preventDefault());
 }
 document.addEventListener('touchmove', e => {
  if(!e.target.closest('#panel')) e.preventDefault();
 }, { passive: false });

 $('nav').onclick = () => {
  Playroom.audio.unlock();
  Playroom.audio.snd.pop();
  if(navHandler) navHandler();
 };
 $('say').onclick = () => {
  Playroom.audio.repeat();
 };

 addEventListener('resize', layout);
 document.addEventListener('visibilitychange', () => {
  if(document.hidden){
   if(Playroom.audio && Playroom.audio.stopKidRecord) Playroom.audio.stopKidRecord(true);
   Playroom.audio.hush();
  }else{
   Playroom.audio.unlock();
  }
 });

 Playroom.audio.initPanel();
 openDashboard();
}

Object.assign(Playroom, {
 $,
 NS,
 calm,
 rnd,
 pick,
 clamp,
 G,
 put,
 later,
 loop,
 stopLoop,
 tween,
 fly,
 clearAll,
 view,
 layout,
 pt,
 setTray,
 dragger,
 big,
 showOK,
 positionOK,
 wordBanner,
 HAND,
 ring,
 idle,
 burst,
 drawPips,
 setTheme,
 setNav,
 resetStage,
 games,
 register,
 openDashboard,
 openGame,
 getActiveGameId: () => activeGame ? (activeGame.id || (activeGame === Playroom.dashboard ? 'dashboard' : null)) : null,
 boot,
 start
});
})();
