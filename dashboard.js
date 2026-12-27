(function(){
'use strict';

const Playroom = window.Playroom = window.Playroom || {};

function buildHubLines(){
 const spoken = Playroom.progress ? Playroom.progress.getSpokenName() : '';
 const lines = {
  home: spoken ? `Hi ${spoken}! What do you want to play?` : 'What do you want to play?',
  treasures: spoken ? `Look at ${spoken}\u2019s treasures!` : 'Look at all your treasures!',
  locked_stars: 'Play games to win more shiny stars!',
  locked_daily: 'Look for the sparkling star on a game to catch today\u2019s surprise!'
 };
 return Object.assign({}, lines, ...(Playroom.games || []).map(g => g.hubLines));
}

function refreshLines(){
 const lines = buildHubLines();
 if(Playroom.audio){
  Playroom.audio.registerGroup('hub', 'Playroom Home', 'hub:', lines);
 }
 return lines;
}

refreshLines();

const SHARED_DEFS = `
<pattern id="playroomDots" width="84" height="84" patternUnits="userSpaceOnUse">
 <rect width="84" height="84" fill="#FFF4D6"/>
 <circle cx="20" cy="20" r="6" fill="#FFE6A8"/>
 <circle cx="62" cy="62" r="5" fill="#FDE1B8"/>
 <circle cx="62" cy="22" r="3.5" fill="#E8F4F0"/>
 <circle cx="22" cy="64" r="3.5" fill="#FBE0E6"/>
</pattern>`;

function mergedSharedDefs(){
 let html = SHARED_DEFS;
 for(const game of Playroom.games) if(game.sharedDefs) html += game.sharedDefs();
 return html;
}

function roundedCardPath(w, h, r){
 const x = -w / 2;
 const y = -h / 2;
 return `M${x + r} ${y}H${x + w - r}Q${x + w} ${y} ${x + w} ${y + r}V${y + h - r}Q${x + w} ${y + h} ${x + w - r} ${y + h}H${x + r}Q${x} ${y + h} ${x} ${y + h - r}V${y + r}Q${x} ${y} ${x + r} ${y}z`;
}

function starPath(r = 12, fill = '#FFCF33', stroke = ''){
 let d = '';
 for(let i = 0; i < 10; i++){
  const a = -Math.PI / 2 + i * Math.PI / 5;
  const rad = i % 2 === 0 ? r : r * 0.46;
  d += (i === 0 ? 'M' : 'L') + (Math.cos(a) * rad).toFixed(1) + ' ' + (Math.sin(a) * rad).toFixed(1);
 }
 return `<path d="${d}Z" fill="${fill}"${stroke ? ` stroke="${stroke}" stroke-width="2.5" stroke-linejoin="round"` : ''}/>`;
}

function escapeXml(str){
 return String(str || '').replace(/[<>&'"]/g, c => ({
  '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;'
 }[c]));
}

function treasureChestSvg(count, displayName, showLabels){
 const labelText = displayName && showLabels ? `${displayName}'S TREASURES` : '';
 const labelW = labelText ? Math.max(150, Math.min(250, labelText.length * 10.6 + 26)) : 0;
 const labelFs = labelText.length > 18 ? 14 : labelText.length > 14 ? 15.5 : 17;
 const pillHtml = labelText
  ? `<g transform="translate(0 46)">
      <rect x="${(-labelW / 2).toFixed(1)}" y="-14" width="${labelW.toFixed(1)}" height="28" rx="14" fill="#34508F" stroke="#FFCF33" stroke-width="3"/>
      <text y="5" text-anchor="middle" font-size="${labelFs}" font-weight="800" fill="#FFF8DC" style="font-family:inherit">${escapeXml(labelText)}</text>
     </g>`
  : '';
 const countBadge = count > 0
  ? `<g transform="translate(52 -46)">
      <circle r="19" fill="#FFCF33" stroke="#fff" stroke-width="3.5"/>
      <text y="6" text-anchor="middle" font-size="16" font-weight="800" fill="#34508F" style="font-family:inherit">${count}</text>
     </g>`
  : '';

 return `
  <ellipse cx="0" cy="30" rx="58" ry="12" fill="#2A6B5E" opacity=".28"/>
  <!-- Soft sparkle gems peeking around chest -->
  <g transform="translate(-44 -34) scale(.85)">${starPath(12, '#FFE875')}</g>
  <g transform="translate(30 -52) scale(.72)">${starPath(11, '#FF8FB8')}</g>
  <!-- Open lid shadow & curved top -->
  <path d="M-48 -24Q-48 -56 0 -56T48 -24Z" fill="#C93B4E" stroke="#7A1D2B" stroke-width="4"/>
  <path d="M-38 -24Q-38 -48 0 -48T38 -24Z" fill="#E35365" opacity=".75"/>
  <!-- Chest body -->
  <rect x="-50" y="-26" width="100" height="58" rx="12" fill="#B52E42" stroke="#7A1D2B" stroke-width="4"/>
  <rect x="-50" y="-26" width="100" height="14" rx="6" fill="#D94558"/>
  <!-- Gold straps -->
  <rect x="-32" y="-51" width="11" height="82" rx="3" fill="#FFCF33" stroke="#C98A00" stroke-width="2.5"/>
  <rect x="21" y="-51" width="11" height="82" rx="3" fill="#FFCF33" stroke="#C98A00" stroke-width="2.5"/>
  <!-- Center gold band & clasp -->
  <rect x="-52" y="-29" width="104" height="10" rx="4" fill="#FFD95E" stroke="#C98A00" stroke-width="2.5"/>
  <rect x="-14" y="-34" width="28" height="28" rx="7" fill="#FFCF33" stroke="#C98A00" stroke-width="3"/>
  <circle cx="0" cy="-22" r="4.5" fill="#7A1D2B"/>
  <path d="M-2 -19h4l1 8h-6z" fill="#7A1D2B"/>
  <!-- Shine highlight -->
  <ellipse cx="-24" cy="-40" rx="11" ry="4" fill="#fff" opacity=".45" transform="rotate(-18 -24 -40)"/>
  ${countBadge}
  ${pillHtml}`;
}

function newRibbonSvg(showLabels){
 if(!showLabels){
  return `<g transform="translate(0 -4)">
   <circle r="24" fill="#FF5E5B" stroke="#fff" stroke-width="4"/>
   ${starPath(13, '#FFE875')}
  </g>`;
 }
 return `<g transform="rotate(11)">
  <rect x="-38" y="-16" width="76" height="32" rx="16" fill="#FF5E5B" stroke="#fff" stroke-width="4"/>
  <text y="6" text-anchor="middle" font-size="18" font-weight="900" fill="#fff" style="font-family:inherit;letter-spacing:.6px">NEW!</text>
 </g>`;
}

function dailyBadgeSvg(showLabels, caught){
 const fill = caught ? '#3FA34D' : '#FFCF33';
 const stroke = caught ? '#FFE875' : '#fff';
 if(!showLabels){
  return `<g transform="translate(0 -4)">
   <circle r="24" fill="${fill}" stroke="${stroke}" stroke-width="4"/>
   ${caught
    ? '<path d="M-9 1l6 7 13-14" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'
    : starPath(13, '#fff')}
  </g>`;
 }
 return `<g transform="rotate(-10)">
  <rect x="-46" y="-16" width="92" height="32" rx="16" fill="${fill}" stroke="${stroke}" stroke-width="4"/>
  <text y="6" text-anchor="middle" font-size="15" font-weight="900" fill="${caught ? '#fff' : '#34508F'}" style="font-family:inherit;letter-spacing:.5px">${caught ? 'CAUGHT!' : 'TODAY!'}</text>
 </g>`;
}

function dailyIconSvg(icon){
 switch(icon){
  case 'comet':
   return `<g transform="rotate(-24)">
    <path d="M-38 0L4 -10L4 10Z" fill="#D4A6FF" opacity=".82"/>
    <path d="M-26 0L4 -6L4 6Z" fill="#F2E2FF" opacity=".9"/>
    <circle cx="8" cy="0" r="14" fill="#9E57FF" stroke="#fff" stroke-width="2.5"/>
    <circle cx="4" cy="-4" r="4.5" fill="#fff" opacity=".8"/>
    <g transform="translate(-26 -10)">${starPath(7, '#FFE047')}</g>
   </g>`;
  case 'otter':
   return `<g>
    <ellipse cx="0" cy="12" rx="26" ry="12" fill="#9E6234" stroke="#5C3618" stroke-width="2.5"/>
    <circle cx="-18" cy="-4" r="14" fill="#B57543" stroke="#5C3618" stroke-width="2.5"/>
    <circle cx="-26" cy="-14" r="5" fill="#9E6234"/><circle cx="-10" cy="-14" r="5" fill="#9E6234"/>
    <ellipse cx="-18" cy="-1" rx="8" ry="6" fill="#E8C7A2"/>
    <circle cx="-22" cy="-5" r="2" fill="#22304F"/><circle cx="-14" cy="-5" r="2" fill="#22304F"/>
    <circle cx="-18" cy="-2" r="2.2" fill="#5C3618"/>
    <path d="M-2 10Q6 -6 16 10Q6 18 -2 10z" fill="#FF9EC0" stroke="#B85C83" stroke-width="2"/>
   </g>`;
  case 'meteor':
   return `<g>
    <path d="M-32 -20L6 4M-22 10L16 26M-10 -30L22 -12" stroke="#FFE875" stroke-width="5" stroke-linecap="round" opacity=".85"/>
    <g transform="translate(8 4)">${starPath(14, '#FFE047', '#D99B16')}</g>
    <g transform="translate(-14 -12)">${starPath(8, '#7CE8FF')}</g>
   </g>`;
  case 'narwhal':
   return `<g>
    <path d="M18 -4L46 -18L22 2z" fill="#FFE047" stroke="#C99616" stroke-width="2" stroke-linejoin="round"/>
    <ellipse cx="-4" cy="4" rx="24" ry="16" fill="#63C0F7" stroke="#256CA1" stroke-width="2.5"/>
    <path d="M-26 4L-40 -6L-36 4L-40 14z" fill="#4BA8E6" stroke="#256CA1" stroke-width="2" stroke-linejoin="round"/>
    <ellipse cx="-2" cy="11" rx="16" ry="6" fill="#E3F5FF"/>
    <circle cx="10" cy="0" r="3" fill="#22304F"/>
   </g>`;
  case 'ufo':
   return `<g>
    <path d="M-16 -2Q-16 -24 0 -24T16 -2z" fill="#9CE8FF" stroke="#3B8FB8" stroke-width="2.5"/>
    <circle cx="0" cy="-12" r="5" fill="#6BE675"/>
    <ellipse cx="0" cy="4" rx="30" ry="11" fill="#C7D5E8" stroke="#53688A" stroke-width="2.5"/>
    <circle cx="-14" cy="5" r="3.5" fill="#FF79B0"/>
    <circle cx="0" cy="6" r="3.5" fill="#FFE047"/>
    <circle cx="14" cy="5" r="3.5" fill="#6BE675"/>
   </g>`;
  case 'rainbow_jelly':
   return `<g>
    <path d="M-12 6Q-16 20 -10 28M-4 8Q-4 22 0 30M4 8Q6 22 8 28M12 6Q16 18 14 26" stroke="#FF79B0" stroke-width="4" fill="none" stroke-linecap="round"/>
    <path d="M-22 6Q-22 -24 0 -24T22 6Q10 12 0 6T-22 6z" fill="#FF79B0" stroke="#fff" stroke-width="2.5"/>
    <path d="M-14 -2Q0 -16 14 -2" stroke="#FFE047" stroke-width="4" fill="none" stroke-linecap="round"/>
    <path d="M-10 4Q0 -6 10 4" stroke="#6BE675" stroke-width="3.5" fill="none" stroke-linecap="round"/>
    <circle cx="-7" cy="-6" r="2.6" fill="#22304F"/><circle cx="7" cy="-6" r="2.6" fill="#22304F"/>
   </g>`;
  default:
   return starPath(18, '#FFCF33', '#D99B16');
 }
}

function miniHeartSvg(r = 16){
 return `<path d="M0 ${r}Q${-r * 1.4} ${r * .05} ${-r} ${-r * .55} ${-r * .55} ${-r * 1.1} 0 ${-r * .38} ${r * .55} ${-r * 1.1} ${r} ${-r * .55} ${r * 1.4} ${r * .05} 0 ${r}z" fill="#F0507E" stroke="#C42F5C" stroke-width="2"/>`;
}

/* ===== Treasure Box pages =====
   A game with a `treasureTab` gets its own page; every other game's `treasures` share the Stars page. */
function dailyTab(){
 const daily = (Playroom.progress && Playroom.progress.DAILY_SURPRISES) || [];
 return {
  id: 'daily', label: 'DAILY', color: '#C97B18', bg: '#FFEFC4', slotFill: '#FFF2C7', cols: [3, 2],
  locked: 'hub:locked_daily',
  icon: () => `<g transform="translate(-5 -2)">${starPath(16, '#FFE047', '#D99B16')}</g><g transform="translate(12 -12)">${starPath(8, '#FF79B0')}</g>`,
  items: daily.map(d => ({
   key: d.badgeKey,
   label: d.title,
   rare: true,
   icon: () => dailyIconSvg(d.icon),
   iconScale: 38 / 36,
   corner: null,
   onTap(){
    Playroom.audio.snd.yay();
    Playroom.audio.sayText(d.spoken, true);
   }
  }))
 };
}

function treasureTabs(){
 const own = [], shared = [];
 for(const game of Playroom.games){
  const items = (game.treasures || []).map(t => Object.assign({}, t, { game }));
  if(!items.length) continue;
  if(game.treasureTab) own.push(Object.assign({}, game.treasureTab, { items }));
  else shared.push(...items);
 }
 const stars = {
  id: 'stars', label: 'STARS', color: '#D99B16', bg: '#FFF0C2', cols: [5, 3],
  locked: 'hub:locked_stars',
  icon: () => starPath(20, '#FFCF33', '#D99B16'),
  items: shared
 };
 return own.concat(stars, dailyTab()).filter(t => t.items.length);
}

/* Picture for one keepsake. A game can take over completely with its own art(). */
function treasureArt(item, r, unlocked, meta){
 if(item.art) return item.art({ r, unlocked, meta });
 const at = (x, y, svg) => `<g transform="translate(${(r * x).toFixed(1)} ${(r * y).toFixed(1)})">${svg}</g>`;
 let raw = `<g transform="scale(${((r / 38) * (item.iconScale || 1)).toFixed(2)})">${item.icon ? item.icon() : starPath(24, '#FFCF33', '#D99B16')}</g>`;
 if(item.corner !== null){
  const c = Object.assign({ type: 'star', size: 14, fill: '#FFCF33', stroke: '#D99B16' }, item.corner);
  raw += at(0.72, -0.7, c.type === 'heart' ? miniHeartSvg(c.size) : starPath(c.size, c.fill, c.stroke));
 }
 if(item.showCount && unlocked && meta && meta.count > 0){
  raw += at(-0.7, -0.68, `<circle r="13" fill="#34508F" stroke="#fff" stroke-width="2"/><text y="5" text-anchor="middle" font-size="13" font-weight="800" fill="#FFCF33" style="font-family:inherit">${meta.count}</text>`);
 }
 return unlocked ? raw : `<g opacity=".26">${raw}</g>`;
}

const countTab = (tab, progress) => tab.items.filter(it => progress.hasTreasure(it.key)).length;

function totalUnlocked(progress){
 return treasureTabs().reduce((sum, tab) => sum + countTab(tab, progress), 0);
}

function mount(ctx){
 const { layers, setScreen, setBackdrop, setNav, say, openGame, idle } = ctx;
 const { G } = Playroom;
 const chars = Playroom.characters.list;
 const progress = Playroom.progress;

 let cardNodes = [];
 let chestNode = null;
 let viewMode = 'home'; // 'home' | 'treasure'
 let activeTab = '';

 if(progress) progress.syncFromSaves();
 refreshLines();

 layers.sharedDefs.innerHTML = mergedSharedDefs();

 setBackdrop((v, l) => {
  const top = -v.cy;
  const bottom = v.H - v.cy;
  if(viewMode === 'treasure'){
   l.wall.innerHTML =
    `<rect x="${-v.W / 2}" y="${top}" width="${v.W}" height="${v.H}" fill="#2E3C73"/>` +
    `<circle cx="${-v.W * .35}" cy="${top + 120}" r="180" fill="#4659A3" opacity=".28"/>` +
    `<circle cx="${v.W * .38}" cy="${bottom - 100}" r="220" fill="#1F2B57" opacity=".45"/>`;
   l.counter.innerHTML = '';
   return;
  }
  const shelfY = bottom - (v.W > v.H ? 62 : 90);
  l.wall.innerHTML = `<rect x="${-v.W / 2}" y="${top}" width="${v.W}" height="${v.H}" fill="url(#playroomDots)"/>`;
  l.counter.innerHTML =
   `<rect x="${-v.W / 2}" y="${shelfY}" width="${v.W}" height="${v.H}" fill="#76C7B7"/>` +
   `<rect x="${-v.W / 2}" y="${shelfY}" width="${v.W}" height="20" fill="#A5DFD3"/>` +
   `<rect x="${-v.W / 2}" y="${shelfY + 20}" width="${v.W}" height="6" fill="#59A899" opacity=".35"/>`;
 });

 function ageColor(group){
  return group === '5-7' ? '#E5533D' : group === '4-6' ? '#4B6BD6' : '#4FA89A';
 }

 const AGE_TABS = [
  { id: 'all', label: 'ALL', color: '#34508F', bg: '#FFFFFF' },
  { id: '2-4', label: 'AGES 2–4', color: '#4FA89A', bg: '#E6F7F4' },
  { id: '4-6', label: 'AGES 4–6', color: '#4B6BD6', bg: '#E8EEFF' },
  { id: '5-7', label: 'AGES 5–7', color: '#E5533D', bg: '#FFEBE6' }
 ];

 function drawHome(){
  viewMode = 'home';
  if(progress) progress.syncFromSaves();
  refreshLines();
  setNav('gear');
  const v = Playroom.view;
  const top = -v.cy;
  const bottom = v.H - v.cy;
  const wide = v.W >= 900;
  const showLabels = progress ? progress.getWordLabels() : true;
  const displayName = progress ? progress.getDisplayName() : '';
  const allGames = Playroom.games.slice().sort((a, b) => (a.ageMin || 2) - (b.ageMin || 2));
  let visibleGames = progress ? allGames.filter(g => !progress.isGameHidden(g.id)) : allGames;
  if(!visibleGames.length) visibleGames = allGames;

  let activeAge = (progress && progress.getAgeFilter) ? progress.getAgeFilter() : 'all';
  let games = activeAge === 'all' ? visibleGames : visibleGames.filter(g => g.ageGroup === activeAge);
  if(!games.length){
   activeAge = 'all';
   games = visibleGames;
  }
  const n = games.length;

  const shelfY = bottom - (wide ? 62 : 90);
  const titleY = wide ? top + 72 : (v.k < .7 ? top + 226 : top + 114);
  const titleSize = wide ? 62 : (v.k < .7 ? 56 : 60);
  const subtitleY = titleY + (wide ? 30 : (v.k < .7 ? 36 : 32));
  const subtitleSize = wide ? 21 : (v.k < .7 ? 25 : 23);

  layers.stage.innerHTML = '';
  layers.cust.innerHTML = '';
  layers.fx.innerHTML = '';
  Playroom.put(layers.cust, 0, 0, 1, 0);
  cardNodes = [];
  chestNode = null;

  /* Shelf friends + shiny Treasure Chest across 4 slots */
  const friendScale = wide ? .56 : .62;
  const slotSpacing = Math.min(220, (v.W - 104) / 3.8);
  chars.forEach((ch, i) => {
   const fx = (-1.5 + i) * slotSpacing;
   const delay = (-i * 0.55).toFixed(2);
   G(
    layers.cust,
    `<g class="sway" style="animation-delay:${delay}s">${ch.render(false)}</g>`,
    fx,
    shelfY + 12,
    friendScale
   );
  });

  const chestX = 1.5 * slotSpacing;
  const chestScale = wide ? .92 : .84;
  const count = progress ? totalUnlocked(progress) : 0;
  chestNode = G(
   layers.cust,
   `<g class="bob" style="animation-delay:-0.35s">${treasureChestSvg(count, displayName, showLabels)}</g>`,
   chestX,
   shelfY - 12,
   chestScale
  );
  chestNode.style.cursor = 'pointer';
  chestNode.btn = openTreasureBox;

  /* Title & Subtitle */
  G(
   layers.stage,
   `<text text-anchor="middle" font-size="${titleSize}" font-weight="800" fill="#34508F" style="font-family:inherit">Little Playroom</text>`,
   0,
   titleY
  );
  G(
   layers.stage,
   `<text text-anchor="middle" font-size="${subtitleSize}" font-weight="700" fill="#5670A3" style="font-family:inherit">Free, ad-free games for young kids</text>`,
   0,
   subtitleY
  );

  /* Age Range Filter Pills */
  const filterY = subtitleY + (wide ? 36 : 42);
  const availTabs = AGE_TABS.filter(tb => tb.id === 'all' || visibleGames.some(g => g.ageGroup === tb.id));
  const pillGap = wide ? 14 : 12;
  const pillH = wide ? 40 : 44;
  const pillW = Math.min(wide ? 148 : 172, (Math.min(v.W - 44, 780) - pillGap * (availTabs.length - 1)) / availTabs.length);
  availTabs.forEach((tb, idx) => {
   const px = (idx - (availTabs.length - 1) / 2) * (pillW + pillGap);
   const isOn = activeAge === tb.id;
   const cnt = tb.id === 'all' ? visibleGames.length : visibleGames.filter(g => g.ageGroup === tb.id).length;
   const lbl = showLabels ? tb.label : (tb.id === 'all' ? `ALL (${cnt})` : tb.label.replace('AGES ', ''));
   const fs = wide ? 16 : 17;
   const pill = G(
    layers.stage,
    `<rect x="${(-pillW / 2).toFixed(1)}" y="${(-pillH / 2 + 3).toFixed(1)}" width="${pillW.toFixed(1)}" height="${pillH}" rx="${pillH / 2}" fill="#1E3266" opacity=".18"/>
     <rect x="${(-pillW / 2).toFixed(1)}" y="${(-pillH / 2).toFixed(1)}" width="${pillW.toFixed(1)}" height="${pillH}" rx="${pillH / 2}" fill="${isOn ? tb.color : tb.bg}" stroke="${isOn ? '#FFCF33' : tb.color}" stroke-width="${isOn ? 3.5 : 2.5}"/>
     <text y="${(fs * 0.35).toFixed(1)}" text-anchor="middle" font-size="${fs}" font-weight="900" fill="${isOn ? '#fff' : tb.color}" style="font-family:inherit;letter-spacing:.4px">${escapeXml(lbl)}</text>`,
    px,
    filterY
   );
   pill.style.cursor = 'pointer';
   pill.btnRepeat = true;
   pill.btn = () => {
    if(progress && progress.setAgeFilter) progress.setAgeFilter(tb.id);
    drawHome();
   };
  });

  /* Responsive game cards grid — sorted by age range & enlarges cards when filtered */
  const areaTop = filterY + pillH / 2 + (wide ? 22 : 28);
  const friendTop = shelfY - 165 * friendScale;
  const areaBottom = friendTop - (wide ? 16 : 30);
  const areaH = Math.max(240, areaBottom - areaTop);
  const centerY = (areaTop + areaBottom) / 2;

  const maxW = Math.min(v.W - 56, 1180);
  const gapX = wide ? (n >= 7 ? 24 : 36) : 24;
  const gapY = wide ? (n >= 7 ? 24 : 32) : 26;

  function cardSizeForCols(cCount, cap){
   const rCount = Math.ceil(n / cCount);
   const cw = (maxW - gapX * (cCount - 1)) / cCount;
   const ch = (areaH - gapY * (rCount - 1)) / rCount;
   return Math.min(cap, cw, ch * 0.92);
  }

  let cols = 1;
  let capW = n === 1 ? 380 : n === 2 ? 350 : 300;
  if(n === 1){
   cols = 1;
  }else if(n === 2){
   cols = cardSizeForCols(1, capW) > cardSizeForCols(2, capW) ? 1 : 2;
  }else{
   let bestSize = -1;
   const maxCols = wide ? Math.min(n, 5) : Math.min(n, 3);
   for(let c = 2; c <= maxCols; c++){
    const sz = cardSizeForCols(c, capW);
    if(sz > bestSize){
     bestSize = sz;
     cols = c;
    }
   }
  }

  const rows = Math.ceil(n / cols);
  const cardW = cardSizeForCols(cols, capW);
  const cardH = n === 1 ? cardW * 1.06 : cardW * 1.08;
  const rx = Math.round(cardW * 0.13);
  const innerSize = cardW * 0.76;
  const innerY = -cardH * 0.08;
  const labelY = cardH * 0.37;
  const iconScale = (cardW / 325) * 1.0;

  const gridH = rows * cardH + (rows - 1) * gapY;

  games.forEach((game, i) => {
   const r = Math.floor(i / cols);
   const c = i % cols;
   const rowCount = r === rows - 1 ? n - r * cols : cols;
   const rowW = rowCount * cardW + (rowCount - 1) * gapX;
   const x = -rowW / 2 + cardW / 2 + c * (cardW + gapX);
   const y = centerY - gridH / 2 + cardH / 2 + r * (cardH + gapY);

   const bg = game.cardBg || '#FFEBB8';
   const accent = game.cardAccent || '#F7B32B';
   const delay = (-i * 0.4).toFixed(2);
   const shadowD = roundedCardPath(cardW, cardH, rx);
   const hasNew = progress ? progress.hasBadge(game.id) : false;
   const daily = progress && progress.getDailySurprise ? progress.getDailySurprise() : null;
   const isDailyGame = !!(daily && daily.gameId === game.id);
   const dailyCaught = isDailyGame && progress.isDailyCaught ? progress.isDailyCaught(daily.id) : false;
   const titleStr = showLabels ? game.title.toUpperCase() : game.title;
   const availW = cardW - 30;
   const baseLabelFs = Math.min(32, cardW * 0.112);
   const cardLabelFs = Math.max(11, Math.min(baseLabelFs, availW / Math.max(1, titleStr.length * 0.69)));
   const badgeScale = Math.max(0.72, Math.min(1, cardW / 230));
   const badgeHtml = hasNew
    ? `<g transform="translate(${(cardW / 2 - 22).toFixed(1)} ${(-cardH / 2 + 12).toFixed(1)}) scale(${badgeScale.toFixed(2)})">${newRibbonSvg(showLabels)}</g>`
    : '';
   const dailyHtml = isDailyGame
    ? `<g transform="translate(${(-cardW / 2 + 28).toFixed(1)} ${(-cardH / 2 + 14).toFixed(1)}) scale(${badgeScale.toFixed(2)})">${dailyBadgeSvg(showLabels, dailyCaught)}</g>`
    : '';
   const ageTag = game.ageLabel || '2–4';
   const ageCol = ageColor(game.ageGroup);
   const ageScale = Math.max(0.78, Math.min(1.05, cardW / 220));
   const ageBadgeHtml =
    `<g transform="translate(0 ${(-cardH / 2 + 2).toFixed(1)}) scale(${ageScale.toFixed(2)})">
      <rect x="-27" y="-12" width="54" height="24" rx="12" fill="${ageCol}" stroke="#fff" stroke-width="2.5"/>
      <text y="5" text-anchor="middle" font-size="13.5" font-weight="900" fill="#fff" style="font-family:inherit">${escapeXml(ageTag)}</text>
     </g>`;

   const cardHtml =
    `<g transform="translate(0 12)"><path d="${shadowD}" fill="#1E3266" opacity=".22"/></g>` +
    `<path d="${shadowD}" fill="#fff" stroke="${accent}" stroke-width="5"/>` +
    `<circle cx="0" cy="${innerY}" r="${innerSize * 0.48}" fill="${bg}"/>` +
    `<g class="bob" style="animation-delay:${delay}s"><g transform="translate(0 ${innerY}) scale(${iconScale})">${game.iconSvg || ''}</g></g>` +
    `<text x="0" y="${labelY}" text-anchor="middle" font-size="${cardLabelFs.toFixed(1)}" font-weight="800" fill="#34508F" style="font-family:inherit">${escapeXml(titleStr)}</text>` +
    ageBadgeHtml +
    badgeHtml +
    dailyHtml;

   const g = G(layers.stage, cardHtml, x, y);
   g.style.cursor = 'pointer';
   g.btn = () => {
    if(progress && progress.hasBadge(game.id)){
     progress.setBadge(game.id, false);
    }
    openGame(game.id);
   };
   cardNodes.push(g);
  });

  if(Playroom.layout && ctx.layers.wall){
   /* Keep backdrop aligned with home mode */
   const shelf = bottom - (v.W > v.H ? 62 : 90);
   ctx.layers.wall.innerHTML = `<rect x="${-v.W / 2}" y="${top}" width="${v.W}" height="${v.H}" fill="url(#playroomDots)"/>`;
   ctx.layers.counter.innerHTML =
    `<rect x="${-v.W / 2}" y="${shelf}" width="${v.W}" height="${v.H}" fill="#76C7B7"/>` +
    `<rect x="${-v.W / 2}" y="${shelf}" width="${v.W}" height="20" fill="#A5DFD3"/>` +
    `<rect x="${-v.W / 2}" y="${shelf + 20}" width="${v.W}" height="6" fill="#59A899" opacity=".35"/>`;
  }
 }

 function drawTreasureBox(){
  viewMode = 'treasure';
  if(progress) progress.syncFromSaves();
  setNav('home', closeTreasureBox);
  const v = Playroom.view;
  const top = -v.cy;
  const bottom = v.H - v.cy;
  const wide = v.W >= 820;
  const showLabels = progress ? progress.getWordLabels() : true;
  const displayName = progress ? progress.getDisplayName() : '';

  /* Refresh album backdrop */
  layers.wall.innerHTML =
   `<rect x="${-v.W / 2}" y="${top}" width="${v.W}" height="${v.H}" fill="#2E3C73"/>` +
   `<circle cx="${-v.W * .35}" cy="${top + 120}" r="180" fill="#4659A3" opacity=".28"/>` +
   `<circle cx="${v.W * .38}" cy="${bottom - 100}" r="220" fill="#1F2B57" opacity=".45"/>`;
  layers.counter.innerHTML = '';
  layers.cust.innerHTML = '';
  layers.stage.innerHTML = '';
  layers.fx.innerHTML = '';

  /* Warm storybook album panel */
  const padX = wide ? 36 : 22;
  const panelTop = top + (wide ? 96 : 112);
  const panelBot = bottom - 28;
  const panelW = Math.min(v.W - padX * 2, 1080);
  const panelH = Math.max(420, panelBot - panelTop);
  const panelCY = (panelTop + panelBot) / 2;

  G(
   layers.stage,
   `<g transform="translate(0 10)"><path d="${roundedCardPath(panelW, panelH, 34)}" fill="#162047" opacity=".45"/></g>` +
   `<path d="${roundedCardPath(panelW, panelH, 34)}" fill="#FFF8E7" stroke="#FFCF33" stroke-width="6"/>`,
   0,
   panelCY
  );

  /* Header banner */
  const headerY = top + (wide ? 54 : 64);
  if(displayName && showLabels){
   const title = `${displayName}'S TREASURES`;
   const fs = wide ? 44 : Math.min(34, Math.max(22, (v.W - 220) / (title.length * 0.62)));
   G(
    layers.stage,
    `<g transform="translate(${(-title.length * fs * 0.34 - 28).toFixed(1)} -12)">${starPath(16, '#FFCF33')}</g>` +
    `<text text-anchor="middle" font-size="${fs.toFixed(1)}" font-weight="900" fill="#FFF8DC" style="font-family:inherit">${escapeXml(title)}</text>` +
    `<g transform="translate(${(title.length * fs * 0.34 + 28).toFixed(1)} -12)">${starPath(16, '#FFCF33')}</g>`,
    0,
    headerY
   );
  }else{
   G(
    layers.stage,
    `<g transform="translate(-54 -10)">${starPath(14, '#FFCF33')}</g>` +
    `<path d="M-30 8L-36 -20L-16 -6L0 -26L16 -6L36 -20L30 8Z" fill="#FFCF33" stroke="#D99B16" stroke-width="3" stroke-linejoin="round"/>` +
    `<rect x="-30" y="2" width="60" height="10" rx="4" fill="#FFD95E" stroke="#D99B16" stroke-width="2.5"/>` +
    `<circle cx="0" cy="-4" r="5" fill="#F0507E"/>` +
    `<g transform="translate(54 -10)">${starPath(14, '#FFCF33')}</g>`,
    0,
    headerY
   );
  }

  /* Big Category Tabs */
  const tabs = treasureTabs();
  const tab = tabs.find(t => t.id === activeTab) || tabs[0];
  const tabY = panelTop + 50;
  const tabGap = wide ? 18 : 10;
  const tabW = Math.min(210, (panelW - 44 - tabGap * (tabs.length - 1)) / tabs.length);
  const tabH = 66;
  tabs.forEach((tb, i) => {
   const tx = (i - (tabs.length - 1) / 2) * (tabW + tabGap);
   const isOn = tab.id === tb.id;
   const got = progress ? countTab(tb, progress) : 0;
   const tot = tb.items.length;
   const pillW = wide ? 52 : 44;
   const iconX = showLabels ? -tabW * 0.34 : -22;
   const textHtml = showLabels
    ? `<text x="${(wide ? -4 : -2).toFixed(1)}" y="7" text-anchor="middle" font-size="${wide ? 18 : 13.5}" font-weight="800" fill="${isOn ? '#fff' : '#34508F'}" style="font-family:inherit">${tb.label}</text>`
    : '';
   const tabHtml =
    `<path d="${roundedCardPath(tabW, tabH, 20)}" fill="${isOn ? tb.color : tb.bg}" stroke="${isOn ? '#34508F' : tb.color}" stroke-width="${isOn ? 4.5 : 3}"/>` +
    `<g transform="translate(${iconX.toFixed(1)} 0) scale(${wide ? 0.92 : 0.78})">${tb.icon()}</g>` +
    textHtml +
    `<g transform="translate(${(tabW / 2 - pillW / 2 - 8).toFixed(1)} 0)">
      <rect x="${-pillW / 2}" y="-13" width="${pillW}" height="26" rx="13" fill="${isOn ? '#FFCF33' : '#fff'}" stroke="${isOn ? '#fff' : tb.color}" stroke-width="2"/>
      <text y="5" text-anchor="middle" font-size="${wide ? 14 : 12.5}" font-weight="800" fill="#34508F" style="font-family:inherit">${got}/${tot}</text>
     </g>`;

   const tg = G(layers.stage, tabHtml, tx, tabY);
   tg.style.cursor = 'pointer';
   tg.btnRepeat = true;
   tg.btn = () => {
    if(tab.id !== tb.id){
     clearTreasureToast();
     activeTab = tb.id;
     drawTreasureBox();
    }
   };
  });

  /* Album Item Grid */
  const gridTop = tabY + tabH / 2 + 24;
  const gridBot = panelBot - 24;
  const gridW = panelW - 44;
  const gridH = Math.max(240, gridBot - gridTop);
  const gridCY = (gridTop + gridBot) / 2;

  const items = tab.items;
  const cols = (tab.cols || [5, 4])[wide ? 0 : 1];
  const rows = Math.ceil(items.length / cols);
  const gapX = wide ? 18 : 12;
  const gapY = wide ? 18 : 12;
  const cellW = (gridW - gapX * (cols - 1)) / cols;
  const cellH = (gridH - gapY * (rows - 1)) / rows;
  const slotW = Math.min(wide ? 190 : 170, cellW);
  const slotH = Math.min(wide ? 186 : 162, cellH);
  const totalGridH = rows * slotH + (rows - 1) * gapY;

  items.forEach((item, i) => {
   const r = Math.floor(i / cols);
   const c = i % cols;
   const rowCount = r === rows - 1 ? items.length - r * cols : cols;
   const rowW = rowCount * slotW + (rowCount - 1) * gapX;
   const ix = -rowW / 2 + slotW / 2 + c * (slotW + gapX);
   const iy = gridCY - totalGridH / 2 + slotH / 2 + r * (slotH + gapY);

   const unlocked = progress ? progress.hasTreasure(item.key) : false;
   const artR = Math.min(slotW, slotH) * 0.3;
   const artY = showLabels && unlocked ? -slotH * 0.08 : 0;

   const artHtml = treasureArt(item, artR, unlocked, progress ? progress.getTreasure(item.key) : null);
   const cardFill = unlocked ? (tab.slotFill || item.bg || '#FFF0C2') : '#EFE6D2';
   const stroke = unlocked
    ? (item.rare ? '#FFCF33' : tab.slotStroke || '#E8A838')
    : '#D5C9B0';
   const textColor = tab.textColor || '#34508F';
   const labelFs = Math.max(12, Math.min(16, slotW * 0.11));
   const labelHtml = unlocked && showLabels
    ? `<text y="${(slotH / 2 - 14).toFixed(1)}" text-anchor="middle" font-size="${labelFs.toFixed(1)}" font-weight="800" fill="${textColor}" style="font-family:inherit">${escapeXml(item.label)}</text>`
    : '';
   const starCorner = unlocked && item.rare
    ? `<g transform="translate(${(slotW / 2 - 18).toFixed(1)} ${(-slotH / 2 + 18).toFixed(1)})">${starPath(11, '#FFCF33')}</g>`
    : '';

   const innerHtml =
    `<path d="${roundedCardPath(slotW, slotH, 20)}" fill="${cardFill}" stroke="${stroke}" stroke-width="${unlocked ? 3.5 : 2.5}"${unlocked ? '' : ' stroke-dasharray="7 6"'}/>` +
    `<g transform="translate(0 ${artY.toFixed(1)})">${artHtml}</g>` +
    starCorner +
    labelHtml;

   const g = G(layers.stage, innerHtml, ix, iy);
   g.style.cursor = 'pointer';
   g.btnRepeat = true;
   g.btn = () => {
    if(!unlocked){
     Playroom.audio.snd.plop();
     Playroom.audio.say(tab.locked || 'hub:locked_stars', true);
     return;
    }
    /* Pop bounce + confetti, then whatever this keepsake does (default: a joke or cheer from its game) */
    g.innerHTML = `<g class="pop">${innerHtml}</g>`;
    if(ctx.burst) ctx.burst(ix, iy, ['#FFCF33', '#F0507E', '#6BE675', '#6EC4FF', '#fff'], 14);
    const ui = {
     clearToast: clearTreasureToast,
     showFact: showTreasureFact,
     showReward: () => showTreasureReward(Playroom.rewards.pick(item.game && item.game.rewards && item.game.rewards.theme))
    };
    if(item.onTap) item.onTap(item, ui);
    else ui.showReward();
   };
  });

  // Floating toast host at bottom of Treasure Box album (tap to dismiss)
  treasureToastHost = G(layers.fx, '', 0, panelBot - 58);
  treasureToastHost.style.cursor = 'pointer';
  treasureToastHost.btnRepeat = true;
  treasureToastHost.btn = () => clearTreasureToast();
 }

 let treasureToastHost = null;

 function clearTreasureToast(){
  if(Playroom.rewards && Playroom.rewards.cancel) Playroom.rewards.cancel();
  if(treasureToastHost) treasureToastHost.innerHTML = '';
 }

 function showTreasureReward(rw){
  if(!rw || !Playroom.rewards) return;
  const v = Playroom.view;
  const tw = Math.min(v.W - 44, 620);
  const draw = revealed => {
   if(!treasureToastHost) return;
   treasureToastHost.innerHTML = Playroom.rewards.renderToastSvg({
    width: tw,
    kind: rw.kind,
    char: rw.char,
    setup: rw.setup,
    punchline: rw.punchline,
    text: rw.text,
    revealed
   });
  };
  draw(rw.kind !== 'joke');
  Playroom.rewards.play(rw, {
   force: true,
   onPunchline: () => {
    draw(true);
    if(ctx.burst && treasureToastHost){
     ctx.burst(0, treasureToastHost.p.y - 10, ['#FFCF33', '#FF79B0', '#7A4BD6', '#6BE675', '#fff'], 14);
    }
   }
  });
 }

 function showTreasureFact(badge, text, clipKey, charId){
  if(Playroom.rewards && Playroom.rewards.cancel) Playroom.rewards.cancel();
  if(treasureToastHost && Playroom.rewards){
   const v = Playroom.view;
   const tw = Math.min(v.W - 44, 620);
   treasureToastHost.innerHTML = Playroom.rewards.renderToastSvg({
    width: tw,
    kind: 'fact',
    badge,
    char: charId || 'bunny',
    text
   });
  }
  if(Playroom.audio && Playroom.audio.saySequence){
   Playroom.audio.saySequence([clipKey], text, true);
  }else if(Playroom.audio && Playroom.audio.sayText){
   Playroom.audio.sayText(text, true);
  }
 }

 function pickDefaultTab(){
  const tabs = treasureTabs();
  const started = progress && tabs.find(t => countTab(t, progress) > 0);
  return (started || tabs[0]).id;
 }

 function openTreasureBox(){
  if(progress) progress.syncFromSaves();
  activeTab = pickDefaultTab();
  Playroom.audio.snd.yay();
  drawTreasureBox();
  Playroom.audio.say('hub:treasures');
 }

 function closeTreasureBox(){
  clearTreasureToast();
  viewMode = 'home';
  drawHome();
  say('home');
  idle();
 }

 setScreen({
  say: 'hub:home',
  down(){},
  layout: () => {
   if(viewMode === 'treasure') drawTreasureBox();
   else drawHome();
  },
  hint: () => {
   if(viewMode === 'treasure') return null;
   return cardNodes.length ? [[cardNodes[0].p.x, cardNodes[0].p.y + 40]] : null;
  }
 });

 drawHome();
 say('home');
 idle();
}

function unmount(){
 /* Nothing extra to clean up; core.resetStage clears all layers */
}

Playroom.dashboard = { mount, unmount, refreshLines, get lines(){ return buildHubLines(); } };
})();
