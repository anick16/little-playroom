(function(){
'use strict';

const Playroom = window.Playroom = window.Playroom || {};

/* ===== Jokes & cheers =====
   Each game brings its own through `rewards` in Playroom.register().
   Only the growth-mindset cheers that suit every game live here. */
const JOKES = [];
const CHEERS = [
 { id: 'c_any_1', theme: 'any', char: 'bear',
   text: 'You stuck with it and finished every step! Trying hard helps your brain grow stronger!' },
 { id: 'c_any_2', theme: 'any', char: 'bunny',
   text: 'High five! Practicing and trying again is how you level up every single day!' },
 { id: 'c_any_3', theme: 'any', char: 'frog',
   text: 'Bear, Bunny, and Frog are cheering for your curiosity, patience, and big heart!' },
 { id: 'c_any_4', theme: 'any', char: 'bear',
   text: 'Whoa, look how focused you were! Every time you practice, tricky things get easier!' }
];

function add(rewards){
 if(!rewards || !rewards.theme) return;
 const put = (list, items) => (items || []).forEach(it => {
  const item = Object.assign({ char: 'bear' }, it, { theme: rewards.theme });
  const at = list.findIndex(x => x.id === item.id);
  if(at >= 0) list[at] = item;
  else list.push(item);
 });
 put(JOKES, rewards.jokes);
 put(CHEERS, rewards.cheers);
}

const usedIds = {};
const lastKindByTheme = {};
let playToken = 0;
let pendingTimers = [];

function clearTimers(){
 for(const t of pendingTimers) clearTimeout(t);
 pendingTimers = [];
}

function schedule(fn, ms){
 const id = setTimeout(() => {
  pendingTimers = pendingTimers.filter(x => x !== id);
  fn();
 }, ms);
 pendingTimers.push(id);
 return id;
}

function getRewardMode(){
 if(Playroom.progress && Playroom.progress.getRewardMode){
  return Playroom.progress.getRewardMode();
 }
 return 'both';
}

function pickFromPool(pool, poolKey){
 if(!pool.length) return null;
 const seen = usedIds[poolKey] || (usedIds[poolKey] = new Set());
 let avail = pool.filter(it => !seen.has(it.id));
 if(!avail.length){
  seen.clear();
  avail = pool;
 }
 const chosen = avail[Math.floor(Math.random() * avail.length)];
 seen.add(chosen.id);
 return chosen;
}

function pick(theme, opts){
 opts = opts || {};
 const t = theme || 'any';
 const pref = opts.forceKind || getRewardMode();
 let kind;
 if(pref === 'joke' || pref === 'jokes'){
  kind = 'joke';
 }else if(pref === 'cheer' || pref === 'cheers'){
  kind = 'cheer';
 }else{
  // Alternate joke -> cheer -> joke per theme so kids enjoy both!
  const prev = lastKindByTheme[t];
  kind = prev === 'joke' ? 'cheer' : 'joke';
 }
 if(kind === 'joke' && !JOKES.length) kind = 'cheer';
 lastKindByTheme[t] = kind;

 if(kind === 'joke'){
  const themed = JOKES.filter(j => j.theme === t);
  const pool = themed.length ? themed : JOKES;
  const item = pickFromPool(pool, 'joke:' + t);
  return Object.assign({ kind: 'joke' }, item);
 }

 const themed = CHEERS.filter(c => c.theme === t);
 const universal = CHEERS.filter(c => c.theme === 'any');
 const pool = themed.concat(universal);
 const item = pickFromPool(pool, 'cheer:' + t);
 return Object.assign({ kind: 'cheer' }, item);
}

function cancel(){
 playToken++;
 clearTimers();
}

async function play(item, opts){
 opts = opts || {};
 if(!item) return;
 cancel();
 const token = playToken;
 const force = !!opts.force;
 const audio = Playroom.audio;

 if(item.kind === 'joke'){
  const qKey = 'rw:' + item.id + '_q';
  const aKey = 'rw:' + item.id + '_a';
  if(audio && audio.saySequence){
   await audio.saySequence([qKey], item.setup, force);
  }else if(audio && audio.sayText){
   await audio.sayText(item.setup, force);
  }
  if(token !== playToken) return;

  // Comedic beat + playful ba-dum-tss!
  await new Promise(resolve => schedule(resolve, 260));
  if(token !== playToken) return;
  if(audio && audio.snd && audio.snd.baDumTss){
   audio.snd.baDumTss();
  }
  await new Promise(resolve => schedule(resolve, 260));
  if(token !== playToken) return;

  if(opts.onPunchline){
   try{ opts.onPunchline(); }catch(e){}
  }

  if(audio && audio.saySequence){
   await audio.saySequence([aKey], item.punchline, force);
  }else if(audio && audio.sayText){
   await audio.sayText(item.punchline, force);
  }
  if(token !== playToken) return;
  if(audio && audio.snd && audio.snd.giggle){
   audio.snd.giggle();
  }
  return;
 }

 // Growth-mindset cheer
 const cKey = 'rw:' + item.id;
 if(audio && audio.saySequence){
  await audio.saySequence([cKey], item.text, force);
 }else if(audio && audio.sayText){
  await audio.sayText(item.text, force);
 }
}

function voiceLines(){
 const out = {};
 for(const j of JOKES){
  out['rw:' + j.id + '_q'] = j.setup;
  out['rw:' + j.id + '_a'] = j.punchline;
 }
 for(const c of CHEERS){
  out['rw:' + c.id] = c.text;
 }
 return out;
}

/* ===== SVG Helpers for Shared Celebration Card ===== */
function escapeXml(str){
 return String(str || '').replace(/[<>&'"]/g, c => ({
  '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;'
 }[c]));
}

function wrapLines(text, maxChars, maxLines){
 const words = String(text || '').split(/\s+/).filter(Boolean);
 const lines = [];
 let cur = '';
 for(const w of words){
  const next = cur ? cur + ' ' + w : w;
  if(next.length > maxChars && cur){
   lines.push(cur);
   cur = w;
   if(lines.length === maxLines - 1) break;
  }else{
   cur = next;
  }
 }
 if(cur && lines.length < maxLines){
  const used = lines.join(' ').split(/\s+/).filter(Boolean).length;
  const rest = words.slice(used).join(' ');
  lines.push(rest || cur);
 }
 return lines.length ? lines : [''];
}

function roundedRect(w, h, r){
 const x = -w / 2, y = -h / 2;
 return `M${x + r} ${y}H${x + w - r}Q${x + w} ${y} ${x + w} ${y + r}V${y + h - r}Q${x + w} ${y + h} ${x + w - r} ${y + h}H${x + r}Q${x} ${y + h} ${x} ${y + h - r}V${y + r}Q${x} ${y} ${x + r} ${y}z`;
}

function starPath(r, fill, stroke){
 let d = '';
 for(let i = 0; i < 10; i++){
  const a = -Math.PI / 2 + i * Math.PI / 5;
  const rad = i % 2 === 0 ? r : r * 0.46;
  d += (i === 0 ? 'M' : 'L') + (Math.cos(a) * rad).toFixed(1) + ' ' + (Math.sin(a) * rad).toFixed(1);
 }
 return `<path d="${d}Z" fill="${fill}"${stroke ? ` stroke="${stroke}" stroke-width="2.5" stroke-linejoin="round"` : ''}/>`;
}

function charAvatarSvg(charId){
 const ch = Playroom.characters && Playroom.characters[charId || 'bear'];
 if(!ch) return '';
 return `<g clip-path="url(#rwCharClip)">
  <circle cx="0" cy="0" r="46" fill="#FFF4D6"/>
  <g transform="translate(0 36) scale(.34)">${ch.render(false)}</g>
 </g>
 <circle cx="0" cy="0" r="46" fill="none" stroke="#FFCF33" stroke-width="4.5"/>`;
}

function renderStarCard(ctx, opts){
 opts = opts || {};
 const { layers, burst, G } = ctx;
 const v = Playroom.view;
 const wide = v.W >= 820;
 const accent = opts.accent || '#FFCF33';
 const theme = opts.theme || 'any';
 const primaryLabel = opts.primaryLabel || 'PLAY AGAIN!';

 let currentItem = opts.item || pick(theme);
 let punchRevealed = currentItem.kind !== 'joke';

 const cardW = Math.min(v.W - 44, wide ? 650 : 620);
 const cardH = wide ? 468 : 540;
 const top = -v.cy;
 const bottom = v.H - v.cy;
 const safeTop = wide ? top + 90 : (v.k < 0.7 ? top + 190 : top + 110);
 const cy = Math.max(safeTop + cardH / 2 + 6, Math.min(bottom - cardH / 2 - 20, (safeTop + bottom) / 2 - 8));

 layers.stage.innerHTML = '';
 layers.tray.innerHTML = '';
 layers.fx.innerHTML = '';

 // Base card frame
 G(
  layers.stage,
  `<defs>
    <clipPath id="rwCharClip"><circle cx="0" cy="0" r="46"/></clipPath>
   </defs>
   <g class="pop">
    <g transform="translate(0 10)"><path d="${roundedRect(cardW, cardH, 34)}" fill="#1E3266" opacity=".22"/></g>
    <path d="${roundedRect(cardW, cardH, 34)}" fill="#FFFDF5" stroke="${accent}" stroke-width="7"/>
    <g transform="translate(${(-cardW * 0.28).toFixed(1)} ${(-cardH / 2 + 62).toFixed(1)})">${starPath(34, '#FFCF33', '#C98A00')}</g>
    <text x="18" y="${(-cardH / 2 + 60).toFixed(1)}" text-anchor="middle" font-size="${wide ? 36 : 34}" font-weight="900" fill="#2B3D6B" style="font-family:inherit">${escapeXml(opts.title || 'STAR!')}</text>
    <text x="18" y="${(-cardH / 2 + 94).toFixed(1)}" text-anchor="middle" font-size="21" font-weight="800" fill="#3FA34D" style="font-family:inherit">${escapeXml(opts.countText || '')}</text>
   </g>`,
  0,
  cy
 );

 const bubbleHost = G(layers.stage, '', 0, cy + (wide ? 12 : 14));

 function drawBubble(){
  const isJoke = currentItem.kind === 'joke';
  const bW = cardW - 56;
  const bH = wide ? 202 : 254;
  const badgeBg = isJoke ? '#7A4BD6' : '#2F9E44';
  const badgeTxt = isJoke ? 'SILLY JOKE!' : 'HIGH FIVE!';
  const boxBg = isJoke ? '#F5EEFF' : '#EBFBEE';
  const boxStroke = isJoke ? '#B18CFF' : '#74C983';

  const textX = 52;
  const maxC = wide ? 34 : 28;
  let contentHtml = '';
  if(isJoke){
   const qLines = wrapLines(currentItem.setup, maxC, 3);
   const qSvg = qLines.map((ln, i) => `<tspan x="${textX}" dy="${i === 0 ? 0 : 26}">${escapeXml(ln)}</tspan>`).join('');
   const aLines = punchRevealed ? wrapLines(currentItem.punchline, maxC - 2, 2) : ['...'];
   const aSvg = aLines.map((ln, i) => `<tspan x="${textX}" dy="${i === 0 ? 0 : 28}">${escapeXml(ln)}</tspan>`).join('');
   const qStartY = qLines.length >= 3 ? -36 : -26;
   const aStartY = qLines.length >= 3 ? 44 : 36;
   contentHtml =
    `<text x="${textX}" y="${qStartY}" text-anchor="middle" font-size="${wide ? 20 : 21}" font-weight="800" fill="#2B3D6B" style="font-family:inherit">${qSvg}</text>` +
    `<text x="${textX}" y="${aStartY}" text-anchor="middle" font-size="${wide ? 23 : 24}" font-weight="900" fill="${punchRevealed ? '#C93326' : '#8C7BA8'}" style="font-family:inherit">${aSvg}</text>`;
  }else{
   const cLines = wrapLines(currentItem.text, maxC, 4);
   const startY = -((cLines.length - 1) * 14) + 12;
   const cSvg = cLines.map((ln, i) => `<tspan x="${textX}" dy="${i === 0 ? 0 : 28}">${escapeXml(ln)}</tspan>`).join('');
   contentHtml =
    `<text x="${textX}" y="${startY}" text-anchor="middle" font-size="${wide ? 21 : 22}" font-weight="800" fill="#1F5931" style="font-family:inherit">${cSvg}</text>`;
  }

  bubbleHost.innerHTML =
   `<g class="pop">
     <rect x="${(-bW / 2).toFixed(1)}" y="${(-bH / 2).toFixed(1)}" width="${bW.toFixed(1)}" height="${bH}" rx="26" fill="${boxBg}" stroke="${boxStroke}" stroke-width="4"/>
     <!-- Mode badge pill -->
     <g transform="translate(0 ${(-bH / 2).toFixed(1)})">
      <rect x="-86" y="-17" width="172" height="34" rx="17" fill="${badgeBg}" stroke="#fff" stroke-width="3"/>
      <text y="6" text-anchor="middle" font-size="16" font-weight="900" fill="#fff" style="font-family:inherit;letter-spacing:.6px">${badgeTxt}</text>
     </g>
     <!-- Character avatar peeking on left -->
     <g transform="translate(${(-bW / 2 + 64).toFixed(1)} 6)">
      ${charAvatarSvg(currentItem.char)}
     </g>
     ${contentHtml}
    </g>`;
 }

 function runItem(forceAudio){
  punchRevealed = currentItem.kind !== 'joke';
  drawBubble();
  play(currentItem, {
   force: !!forceAudio,
   onPunchline: () => {
    punchRevealed = true;
    drawBubble();
    burst(0, cy + 40, ['#FFCF33', '#FF79B0', '#7A4BD6', '#6BE675', '#fff'], 16);
   }
  });
 }

 // Bottom Action Buttons: ANOTHER! + Primary (PLAY AGAIN / NEXT RIDE / HOP AGAIN)
 const btnY = cy + cardH / 2 - 52;
 const gap = 18;
 const btnW = Math.min(242, (cardW - 64 - gap) / 2);

 const anotherBtn = G(
  layers.stage,
  `<rect x="${(-btnW / 2).toFixed(1)}" y="-28" width="${btnW.toFixed(1)}" height="56" rx="28" fill="#FFCF33" stroke="#C98A00" stroke-width="4"/>
   <text y="8" text-anchor="middle" font-size="21" font-weight="900" fill="#34508F" style="font-family:inherit">ANOTHER!</text>`,
  -(btnW / 2 + gap / 2),
  btnY
 );
 anotherBtn.style.cursor = 'pointer';
 anotherBtn.btnRepeat = true;
 anotherBtn.btn = () => {
  if(Playroom.audio && Playroom.audio.snd) Playroom.audio.snd.pop();
  currentItem = pick(theme);
  runItem(true);
 };

 const primaryBtn = G(
  layers.stage,
  `<rect x="${(-btnW / 2).toFixed(1)}" y="-28" width="${btnW.toFixed(1)}" height="56" rx="28" fill="#3FA34D" stroke="#fff" stroke-width="4"/>
   <text y="8" text-anchor="middle" font-size="21" font-weight="900" fill="#fff" style="font-family:inherit">${escapeXml(primaryLabel)}</text>`,
  btnW / 2 + gap / 2,
  btnY
 );
 primaryBtn.style.cursor = 'pointer';
 primaryBtn.btn = () => {
  cancel();
  if(opts.onPrimary) opts.onPrimary();
 };

 // Kick off initial celebration!
 if(Playroom.audio && Playroom.audio.snd) Playroom.audio.snd.yay();
 burst(0, cy - 60, ['#FFCF33', '#F0507E', '#6CBF5B', '#4CB5F5', '#fff'], 24);
 runItem(false);
}

/* ===== Compact Floating Toast Banner (for Treasure Box & Planet Scenes) ===== */
function renderToastSvg(opts){
 opts = opts || {};
 const w = opts.width || 560;
 const isJoke = opts.kind === 'joke';
 const isFact = opts.kind === 'fact';
 const bg = isJoke ? '#F5EEFF' : isFact ? '#223273' : '#EBFBEE';
 const stroke = isJoke ? '#9E6BFF' : isFact ? '#FFCF33' : '#4CAF50';
 const fg = isFact ? '#FFFFFF' : '#2B3D6B';
 const punchFg = '#C93326';
 const badgeBg = isJoke ? '#7A4BD6' : isFact ? '#FFCF33' : '#2F9E44';
 const badgeFg = isFact ? '#223273' : '#FFFFFF';
 const badgeText = opts.badge || (isJoke ? 'SILLY JOKE!' : isFact ? 'FUN FACT!' : 'HIGH FIVE!');
 const h = opts.height || 104;
 const maxC = Math.max(24, Math.floor((w - 110) / 10.5));
 const textX = 38;

 let bodyHtml = '';
 if(isJoke){
  const qLines = wrapLines(opts.setup || '', maxC, 2);
  const qSvg = qLines.map((ln, i) => `<tspan x="${textX}" dy="${i === 0 ? 0 : 20}">${escapeXml(ln)}</tspan>`).join('');
  const aText = opts.revealed ? (opts.punchline || '') : '...';
  bodyHtml =
   `<text x="${textX}" y="-10" text-anchor="middle" font-size="16.5" font-weight="800" fill="${fg}" style="font-family:inherit">${qSvg}</text>` +
   `<text x="${textX}" y="${qLines.length > 1 ? 30 : 22}" text-anchor="middle" font-size="19" font-weight="900" fill="${opts.revealed ? punchFg : '#8C7BA8'}" style="font-family:inherit">${escapeXml(aText)}</text>`;
 }else{
  let fs = 16.5;
  let dy = 21;
  let lines = wrapLines(opts.text || '', maxC, 3);
  if(Math.max(...lines.map(ln => ln.length)) > maxC + 4){
   const compactC = Math.max(28, Math.floor((w - 110) / 9.2));
   fs = 14.2;
   dy = 17.5;
   lines = wrapLines(opts.text || '', compactC, 4);
  }
  const startY = (-((lines.length - 1) * dy) / 2 + 8).toFixed(1);
  const tSvg = lines.map((ln, i) => `<tspan x="${textX}" dy="${i === 0 ? 0 : dy}">${escapeXml(ln)}</tspan>`).join('');
  bodyHtml = `<text x="${textX}" y="${startY}" text-anchor="middle" font-size="${fs}" font-weight="800" fill="${fg}" style="font-family:inherit">${tSvg}</text>`;
 }

 const ch = Playroom.characters && Playroom.characters[opts.char || 'bear'];
 const avatar = ch
  ? `<g transform="translate(${(-w / 2 + 46).toFixed(1)} 4)">
      <circle r="30" fill="#FFF4D6" stroke="#FFCF33" stroke-width="3"/>
      <g transform="translate(0 23) scale(.22)">${ch.render(false)}</g>
     </g>`
  : '';

 return `<g class="pop">
   <rect x="${(-w / 2).toFixed(1)}" y="${(-h / 2 + 5).toFixed(1)}" width="${w.toFixed(1)}" height="${h}" rx="22" fill="#0B1330" opacity=".28"/>
   <rect x="${(-w / 2).toFixed(1)}" y="${(-h / 2).toFixed(1)}" width="${w.toFixed(1)}" height="${h}" rx="22" fill="${bg}" stroke="${stroke}" stroke-width="4"/>
   <g transform="translate(${(-w / 2 + 132).toFixed(1)} ${(-h / 2).toFixed(1)})">
    <rect x="-66" y="-13" width="132" height="26" rx="13" fill="${badgeBg}" stroke="#fff" stroke-width="2.5"/>
    <text y="5" text-anchor="middle" font-size="12.5" font-weight="900" fill="${badgeFg}" style="font-family:inherit;letter-spacing:.5px">${escapeXml(badgeText)}</text>
   </g>
   ${avatar}
   ${bodyHtml}
  </g>`;
}

Playroom.rewards = {
 add,
 JOKES,
 CHEERS,
 pick,
 play,
 cancel,
 voiceLines,
 renderStarCard,
 renderToastSvg,
 escapeXml,
 wrapLines
};
})();
