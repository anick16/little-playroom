(function(){
'use strict';

const Playroom = window.Playroom = window.Playroom || {};

/* ===== Voice Prompts (auto-prefixed with 'shape-sorter:') ===== */
const LINES = {
 shapes: 'Match the shapes!',
 colours: 'Match the colours!',
 circle: 'Circle!',
 square: 'Square!',
 star: 'Star!',
 triangle: 'Triangle!',
 heart: 'Heart!',
 diamond: 'Diamond!',
 red: 'Red!',
 blue: 'Blue!',
 yellow: 'Yellow!',
 green: 'Green!',
 purple: 'Purple!',
 orange: 'Orange!',
 tryagain: 'Oops! Try another spot!',
 board: 'Yay! You matched them all!',
 star_win: 'Hooray! You earned a shiny shape star!'
};

/* ===== Persistent Progress (ss-state-v1) ===== */
const STORE_KEY = 'ss-state-v1';

function loadState(){
 try{
  const raw = localStorage.getItem(STORE_KEY);
  if(raw){
   const d = JSON.parse(raw);
   if(d && typeof d === 'object'){
    return {
     boards: Math.max(0, d.boards | 0),
     stars: Math.max(0, d.stars | 0)
    };
   }
  }
 }catch(e){}
 return { boards: 0, stars: 0 };
}

function saveState(st){
 try{
  localStorage.setItem(STORE_KEY, JSON.stringify({
   boards: st.boards | 0,
   stars: st.stars | 0
  }));
 }catch(e){}
}

/* ===== Shapes & Colours Catalog ===== */
const SHAPES = ['circle', 'square', 'star', 'triangle', 'heart', 'diamond'];
const COLOURS = ['red', 'blue', 'yellow', 'green', 'purple', 'orange'];

const PALETTE = {
 red:    { label: 'RED',    fill: '#EF4756', stroke: '#B82938', light: '#FF9AA3', tint: '#FFDCE0' },
 blue:   { label: 'BLUE',   fill: '#3B9AE1', stroke: '#1F68A8', light: '#8AD0FF', tint: '#D9EFFF' },
 yellow: { label: 'YELLOW', fill: '#FFCF33', stroke: '#C99200', light: '#FFF2A6', tint: '#FFF5CC' },
 green:  { label: 'GREEN',  fill: '#4EC465', stroke: '#288C3D', light: '#99EBAA', tint: '#DCF7E1' },
 purple: { label: 'PURPLE', fill: '#9B6BE6', stroke: '#683CB0', light: '#D1B8FC', tint: '#EDE2FF' },
 orange: { label: 'ORANGE', fill: '#FF8C3B', stroke: '#C45C14', light: '#FFC494', tint: '#FFE7D1' }
};

const GAME_DEFS = `
<pattern id="ssWallDots" width="84" height="84" patternUnits="userSpaceOnUse">
 <rect width="84" height="84" fill="#FFF1DC"/>
 <circle cx="20" cy="22" r="5" fill="#FFE0B8"/>
 <circle cx="62" cy="60" r="6" fill="#FCE2EC"/>
 <circle cx="64" cy="18" r="3.5" fill="#DCEFF8"/>
 <circle cx="18" cy="64" r="3.5" fill="#DFF2DF"/>
</pattern>`;

const BOARDS_PER_STAR = 3;
const MAX_STAR_SCALE = 1.06;

/* ===== Chunky Toddler SVG Geometry ===== */
function roundedRectD(w, h, r){
 const x = -w / 2, y = -h / 2;
 return `M${x + r} ${y}H${x + w - r}Q${x + w} ${y} ${x + w} ${y + r}V${y + h - r}Q${x + w} ${y + h} ${x + w - r} ${y + h}H${x + r}Q${x} ${y + h} ${x} ${y + h - r}V${y + r}Q${x} ${y} ${x + r} ${y}z`;
}

function shapeGeom(shape, r){
 const f = n => n.toFixed(1);
 switch(shape){
  case 'circle':
   return `<circle r="${f(r * 0.94)}"`;
  case 'square': {
   const s = r * 1.66;
   return `<rect x="${f(-s / 2)}" y="${f(-s / 2)}" width="${f(s)}" height="${f(s)}" rx="${f(r * 0.34)}"`;
  }
  case 'triangle': {
   const top = -r * 0.96, bot = r * 0.78, hw = r * 1.0;
   const d = `M0 ${f(top)}L${f(hw)} ${f(bot)}L${f(-hw)} ${f(bot)}Z`;
   return `<path d="${d}" stroke-linejoin="round"`;
  }
  case 'star': {
   const outer = r * MAX_STAR_SCALE, inner = r * 0.5;
   let d = '';
   for(let i = 0; i < 10; i++){
    const a = -Math.PI / 2 + i * Math.PI / 5;
    const rad = i % 2 === 0 ? outer : inner;
    d += (i === 0 ? 'M' : 'L') + f(Math.cos(a) * rad) + ' ' + f(Math.sin(a) * rad);
   }
   return `<path d="${d}Z" stroke-linejoin="round"`;
  }
  case 'heart': {
   const s = r / 52;
   const d = `M0 ${f(46 * s)}C${f(-58 * s)} ${f(12 * s)} ${f(-56 * s)} ${f(-46 * s)} ${f(-26 * s)} ${f(-46 * s)}C${f(-8 * s)} ${f(-46 * s)} 0 ${f(-28 * s)} 0 ${f(-24 * s)}C0 ${f(-28 * s)} ${f(8 * s)} ${f(-46 * s)} ${f(26 * s)} ${f(-46 * s)}C${f(56 * s)} ${f(-46 * s)} ${f(58 * s)} ${f(12 * s)} 0 ${f(46 * s)}Z`;
   return `<path d="${d}" stroke-linejoin="round"`;
  }
  case 'diamond': {
   const d = `M0 ${f(-r * 1.02)}L${f(r * 0.86)} 0L0 ${f(r * 1.02)}L${f(-r * 0.86)} 0Z`;
   return `<path d="${d}" stroke-linejoin="round"`;
  }
  default:
   return `<circle r="${f(r * 0.94)}"`;
 }
}

function shapeGloss(shape, r, light){
 const f = n => n.toFixed(1);
 switch(shape){
  case 'circle':
   return `<ellipse cx="${f(-r * 0.28)}" cy="${f(-r * 0.34)}" rx="${f(r * 0.25)}" ry="${f(r * 0.14)}" transform="rotate(-28 ${f(-r * 0.28)} ${f(-r * 0.34)})" fill="${light}" opacity=".7"/>`;
  case 'square':
   return `<rect x="${f(-r * 0.56)}" y="${f(-r * 0.6)}" width="${f(r * 0.72)}" height="${f(r * 0.18)}" rx="${f(r * 0.09)}" fill="${light}" opacity=".68"/>`;
  case 'triangle':
   return `<path d="M${f(-r * 0.06)} ${f(-r * 0.44)}L${f(-r * 0.32)} ${f(r * 0.2)}" stroke="${light}" stroke-width="${f(Math.max(4, r * 0.12))}" stroke-linecap="round" opacity=".68"/>`;
  case 'star':
   return `<circle cx="${f(-r * 0.18)}" cy="${f(-r * 0.2)}" r="${f(r * 0.12)}" fill="${light}" opacity=".75"/>`;
  case 'heart':
   return `<ellipse cx="${f(-r * 0.34)}" cy="${f(-r * 0.28)}" rx="${f(r * 0.16)}" ry="${f(r * 0.1)}" transform="rotate(-25 ${f(-r * 0.34)} ${f(-r * 0.28)})" fill="${light}" opacity=".72"/>`;
  case 'diamond':
   return `<path d="M${f(-r * 0.08)} ${f(-r * 0.56)}L${f(-r * 0.38)} ${f(-r * 0.1)}" stroke="${light}" stroke-width="${f(Math.max(4, r * 0.12))}" stroke-linecap="round" opacity=".68"/>`;
  default:
   return '';
 }
}

/* Chunky wooden puzzle block piece with soft bevel shadow + glossy highlight */
function blockSvg(shape, colourId, r, opts = {}){
 const c = PALETTE[colourId] || PALETTE.red;
 const sw = Math.max(4, r * 0.085);
 const lift = opts.shadow === false ? 0 : Math.max(4, r * 0.1);
 const shadowHtml = lift
  ? `<g transform="translate(0 ${lift.toFixed(1)})">${shapeGeom(shape, r)} fill="#5C3D24" opacity=".24" stroke="#5C3D24" stroke-width="${(sw * 0.9).toFixed(1)}"/></g>`
  : '';
 const bodyStroke = shape === 'triangle' || shape === 'diamond' ? Math.max(sw * 2.2, 12) : sw;
 const bodyBase = shape === 'triangle' || shape === 'diamond'
  ? `${shapeGeom(shape, r * 0.88)} fill="${c.stroke}" stroke="${c.stroke}" stroke-width="${bodyStroke.toFixed(1)}"/>` +
    `${shapeGeom(shape, r * 0.84)} fill="${c.fill}" stroke="none"/>`
  : `${shapeGeom(shape, r)} fill="${c.fill}" stroke="${c.stroke}" stroke-width="${sw.toFixed(1)}"/>`;
 const innerShadow = lift
  ? `<g transform="translate(0 ${(lift * 0.55).toFixed(1)})">${shapeGeom(shape, shape === 'triangle' || shape === 'diamond' ? r * 0.88 : r)} fill="${c.stroke}" stroke="${c.stroke}" stroke-width="${(shape === 'triangle' || shape === 'diamond' ? bodyStroke : sw).toFixed(1)}"/></g>`
  : '';
 return `${shadowHtml}${innerShadow}${bodyBase}${shapeGloss(shape, r, c.light)}`;
}

/* Recessed wooden cutout for Shapes mode */
function shapeSlotSvg(shape, colourId, r, tinted, stateFlag){
 const c = PALETTE[colourId] || PALETTE.red;
 const fill = tinted ? c.tint : '#D9B890';
 const dash = tinted ? c.fill : '#A37B4E';
 const rimFill = tinted ? c.fill : '#C7A073';
 const sw = Math.max(4, r * 0.08);
 const glow = stateFlag === 'hover' || stateFlag === 'hint';
 const glowHtml = glow
  ? `<circle r="${(r * 1.24).toFixed(1)}" fill="none" stroke="${stateFlag === 'hover' ? '#3FA34D' : '#FFCF33'}" stroke-width="${stateFlag === 'hover' ? 9 : 8}" stroke-dasharray="${stateFlag === 'hover' ? '' : '14 10'}" opacity="${stateFlag === 'hover' ? '.95' : '.9'}"/>`
  : '';
 const scaleR = (shape === 'triangle' || shape === 'diamond') ? r * 0.88 : r;
 const outerStrokeW = (shape === 'triangle' || shape === 'diamond') ? Math.max(12, r * 0.2) : sw * 1.2;
 return `${glowHtml}` +
  `<g transform="translate(0 3)">${shapeGeom(shape, scaleR)} fill="${rimFill}" stroke="${rimFill}" stroke-width="${outerStrokeW.toFixed(1)}" opacity="${tinted ? '.38' : '.7'}"/></g>` +
  `${shapeGeom(shape, scaleR)} fill="${fill}" stroke="${dash}" stroke-width="${sw.toFixed(1)}" stroke-dasharray="12 8" opacity="${tinted ? '.95' : '1'}"/>` +
  (tinted ? `${shapeGeom(shape, scaleR * 0.72)} fill="#fff" opacity=".28"/>` : '');
}

/* Big rounded paint bucket / sorting tub for Colours mode */
function bucketSlotSvg(colourId, r, stateFlag){
 const c = PALETTE[colourId] || PALETTE.red;
 const w = r * 1.98;
 const h = r * 1.56;
 const rx = r * 0.34;
 const glow = stateFlag === 'hover' || stateFlag === 'hint';
 const glowHtml = glow
  ? `<rect x="${(-w / 2 - 14).toFixed(1)}" y="${(-h / 2 - 14).toFixed(1)}" width="${(w + 28).toFixed(1)}" height="${(h + 28).toFixed(1)}" rx="${(rx + 12).toFixed(1)}" fill="none" stroke="${stateFlag === 'hover' ? '#3FA34D' : '#FFCF33'}" stroke-width="9" stroke-dasharray="${stateFlag === 'hover' ? '' : '14 10'}"/>`
  : '';
 return `${glowHtml}` +
  `<path d="${roundedRectD(w, h, rx)}" transform="translate(0 6)" fill="#5C3D24" opacity=".22"/>` +
  `<path d="${roundedRectD(w, h, rx)}" fill="${c.tint}" stroke="${c.stroke}" stroke-width="6"/>` +
  `<rect x="${(-w / 2 - 4).toFixed(1)}" y="${(-h / 2 - 6).toFixed(1)}" width="${(w + 8).toFixed(1)}" height="${(r * 0.44).toFixed(1)}" rx="${(r * 0.22).toFixed(1)}" fill="${c.fill}" stroke="${c.stroke}" stroke-width="5"/>` +
  `<ellipse cx="0" cy="${(-h / 2 + r * 0.22).toFixed(1)}" rx="${(w * 0.4).toFixed(1)}" ry="${(r * 0.14).toFixed(1)}" fill="${c.light}" opacity=".6"/>` +
  `<circle cx="${(-w * 0.24).toFixed(1)}" cy="${(h * 0.12).toFixed(1)}" r="${(r * 0.18).toFixed(1)}" fill="${c.fill}" opacity=".22"/>` +
  `<circle cx="${(w * 0.22).toFixed(1)}" cy="${(h * 0.2).toFixed(1)}" r="${(r * 0.12).toFixed(1)}" fill="${c.fill}" opacity=".22"/>`;
}

/* Dashboard Icon: warm wooden mini-board with Red Circle, Blue Square, Yellow Star */
const CARD_ICON_SVG =
 `<path d="${roundedRectD(168, 134, 24)}" transform="translate(0 8)" fill="#8C6239" opacity=".28"/>` +
 `<path d="${roundedRectD(168, 134, 24)}" fill="#F6DEC0" stroke="#C79663" stroke-width="6"/>` +
 `<g transform="translate(-44 -20)">${blockSvg('circle', 'red', 30)}</g>` +
 `<g transform="translate(44 -20)">${blockSvg('square', 'blue', 28)}</g>` +
 `<g transform="translate(0 30)">${blockSvg('star', 'yellow', 32)}</g>` +
 `<circle cx="-64" cy="-48" r="5" fill="#fff" opacity=".85"/>` +
 `<circle cx="64" cy="40" r="5" fill="#fff" opacity=".85"/>`;

/* Treasure Box Icon (within 38 units around 0,0) */
function miniShapesSvg(){
 return `<path d="${roundedRectD(64, 52, 11)}" fill="#F6DEC0" stroke="#C79663" stroke-width="3.5"/>` +
  `<g transform="translate(-16 -9)">${blockSvg('circle', 'red', 12, { shadow: false })}</g>` +
  `<g transform="translate(16 -9)">${blockSvg('square', 'blue', 11, { shadow: false })}</g>` +
  `<g transform="translate(0 12)">${blockSvg('star', 'yellow', 13, { shadow: false })}</g>`;
}

/* ===== Helpers ===== */
function shuffle(list){
 const a = list.slice();
 for(let i = a.length - 1; i > 0; i--){
  const j = Math.random() * (i + 1) | 0;
  const tmp = a[i]; a[i] = a[j]; a[j] = tmp;
 }
 return a;
}

function derange(items){
 if(items.length < 2) return items.slice();
 let out = shuffle(items);
 let guard = 0;
 while(out.every((it, i) => it.id === items[i].id) && guard < 12){
  out = shuffle(items);
  guard++;
 }
 if(out.every((it, i) => it.id === items[i].id)){
  // Deterministic rotate if random shuffles all matched
  out = items.slice(1).concat(items[0]);
 }
 return out;
}

/* ===== Board Generator ===== */
function makeBoard(mode, count, isFirst, prevKey){
 const n = count === 4 ? 4 : 3;
 let chosenShapes, chosenColours;
 if(isFirst && n === 3){
  chosenShapes = ['circle', 'square', 'star'];
  chosenColours = ['red', 'blue', 'yellow'];
 }else{
  for(let tries = 0; tries < 10; tries++){
   chosenShapes = shuffle(SHAPES).slice(0, n);
   chosenColours = shuffle(COLOURS).slice(0, n);
   const sig = mode + ':' + chosenShapes.join(',') + ':' + chosenColours.join(',');
   if(sig !== prevKey) break;
  }
 }
 const slots = [];
 for(let i = 0; i < n; i++){
  slots.push({
   id: 's' + i,
   index: i,
   shape: chosenShapes[i],
   colour: chosenColours[i],
   x: 0,
   y: 0,
   filledBy: null
  });
 }
 const orderedPieces = slots.map((s, i) => ({
  id: 'p' + i,
  slotId: s.id,
  shape: s.shape,
  colour: s.colour,
  homeX: 0,
  homeY: 0,
  placed: false,
  misses: 0,
  saidTryAgain: false,
  hinted: false
 }));
 const pieces = derange(orderedPieces);
 return {
  key: mode + ':' + chosenShapes.join(',') + ':' + chosenColours.join(','),
  mode,
  count: n,
  slots,
  pieces,
  done: false
 };
}

/* ===== Active Game Instance ===== */
let ctx = null;
let st = null;
let mode = 'shapes';
let pieceCount = 3;
let boardsInSet = 0;
let friendIdx = 0;
let board = null;
let selectedId = null;
let drag = null; // { pointerId, piece, node, start, moved, x, y }
let boardToken = 0;
let animating = false;
let canTapAdvance = false;
let lastKey = '';
let firstShapesDone = false;
let firstColoursDone = false;

function mount(gameCtx){
 ctx = gameCtx;
 st = loadState();
 mode = 'shapes';
 pieceCount = 3;
 boardsInSet = 0;
 friendIdx = 0;
 board = null;
 selectedId = null;
 drag = null;
 animating = false;
 canTapAdvance = false;
 lastKey = '';
 firstShapesDone = false;
 firstColoursDone = false;

 const { layers, setScreen, setBackdrop, setDefs, setNav, say, goDashboard, clearAll, drawPips, burst, idle, later, tween, G, put, rnd, pick, calm } = ctx;
 const { stage, tray, fx, cust, hand } = layers;
 const { snd, tone } = Playroom.audio;
 const chars = Playroom.characters.list;

 const showWords = () => Playroom.progress ? Playroom.progress.getWordLabels() : true;

 setDefs(GAME_DEFS);
 setBackdrop((v, l) => {
  const top = -v.cy;
  const bottom = v.H - v.cy;
  l.wall.innerHTML = `<rect x="${-v.W / 2 - 4}" y="${top - 4}" width="${v.W + 8}" height="${v.H + 8}" fill="url(#ssWallDots)"/>`;
  l.counter.innerHTML =
   `<rect x="${-v.W / 2 - 4}" y="${bottom - 70}" width="${v.W + 8}" height="80" fill="#F2DFC4" opacity=".6"/>`;
 });

 let layoutGeom = null;
 let sceneG = null;
 let friendG = null;
 let wordG = null;
 let slotNodes = {};
 let pieceNodes = {};
 let nextBtn = null;
 let wordTimer = null;
 let wordText = '';
 let wordColour = '#34508F';
 let friendOpen = false;
 let friendTimer = null;

 function clearWord(){
  if(wordTimer){ clearTimeout(wordTimer); wordTimer = null; }
  wordText = '';
  if(wordG && wordG.isConnected) wordG.innerHTML = '';
 }

 function showWord(text, strokeColour){
  if(!showWords() || !wordG || !wordG.isConnected || !layoutGeom) return;
  if(wordTimer){ clearTimeout(wordTimer); wordTimer = null; }
  wordText = String(text || '').toUpperCase();
  wordColour = strokeColour || '#F0507E';
  renderWord();
  const tok = boardToken;
  wordTimer = later(() => {
   if(tok !== boardToken) return;
   wordText = '';
   if(wordG && wordG.isConnected) wordG.innerHTML = '';
  }, 1900);
 }

 function renderWord(){
  if(!wordG || !wordG.isConnected || !layoutGeom) return;
  if(!wordText || !showWords()){ wordG.innerHTML = ''; return; }
  const w = Math.max(170, Math.min(340, wordText.length * 22 + 54));
  const h = 48;
  wordG.innerHTML =
   `<g class="word-pop">` +
   `<rect x="${(-w / 2).toFixed(1)}" y="${(-h / 2 + 3).toFixed(1)}" width="${w.toFixed(1)}" height="${h}" rx="${h / 2}" fill="#1E3266" opacity=".18"/>` +
   `<rect x="${(-w / 2).toFixed(1)}" y="${(-h / 2).toFixed(1)}" width="${w.toFixed(1)}" height="${h}" rx="${h / 2}" fill="#fff" stroke="${wordColour}" stroke-width="4.5"/>` +
   `<text y="9" text-anchor="middle" font-size="25" font-weight="900" fill="#2B3D6B" style="font-family:inherit;letter-spacing:1px">${wordText}</text>` +
   `</g>`;
  put(wordG, 0, layoutGeom.wordY);
 }

 function playSnapChime(count){
  if(!tone) return;
  const notes = [523, 659, 784, 1047];
  const f = notes[Math.min(notes.length - 1, Math.max(0, count - 1))];
  tone(f, 0.24, 'triangle', 0.2, 0);
  tone(f * 1.5, 0.16, 'sine', 0.08, 0.04);
 }

 function playFloatBack(){
  if(!tone) return;
  tone(320, 0.14, 'sine', 0.14, 0, 240);
 }

 function cheerFriend(ms = 650){
  friendOpen = true;
  if(friendTimer) clearTimeout(friendTimer);
  renderFriend();
  const tok = boardToken;
  friendTimer = later(() => {
   if(tok !== boardToken) return;
   friendOpen = false;
   renderFriend();
  }, ms);
 }

 function renderFriend(){
  if(!friendG || !friendG.isConnected || !layoutGeom) return;
  const ch = chars[friendIdx % chars.length];
  if(!ch) return;
  const g = layoutGeom;
  friendG.innerHTML = `<g class="${friendOpen ? 'bob' : ''}">${ch.render(friendOpen)}</g>`;
  put(friendG, 0, g.friendY, g.friendScale);
 }

 function computeGeom(){
  const v = ctx.view;
  const top = -v.cy;
  const bottom = v.H - v.cy;
  const wide = v.W >= 860;
  const phone = v.k < 0.7;
  const words = showWords();

  const controlsY = top + (wide ? 98 : (phone ? 212 : 112));
  const pillH = wide ? 50 : (phone ? 60 : 54);
  const availTop = controlsY + pillH / 2 + 12;
  const availBot = bottom - (wide ? 28 : 40);
  const availH = Math.max(360, availBot - availTop);

  const isTwoByTwo = !wide && pieceCount === 4;
  let friendScale, slotR, pieceR, boardW, boardH, trayW, trayH, gapH, colGap, rowGap;

  if(isTwoByTwo){
   const fitScale = Math.min(1, availH / 840);
   slotR = Math.round((phone ? 78 : 74) * fitScale);
   pieceR = Math.round(slotR * 0.9);
   colGap = Math.min(250, v.W * 0.34);
   rowGap = Math.round(slotR * 2.18);
   boardW = Math.min(v.W - 56, colGap + slotR * 2 + 76);
   boardH = rowGap + slotR * 2 + 52;
   trayW = boardW;
   trayH = boardH - 12;
   friendScale = 0.4 * fitScale;
   gapH = Math.max(54, Math.min(72, Math.round(availH - (friendScale * 155 + boardH + trayH))));
  }else{
   const n = pieceCount;
   const maxBoardW = Math.min(v.W - 48, wide ? (n === 4 ? 900 : 760) : 736);
   const cellMaxR = ((maxBoardW - 44) / n) * 0.4;
   slotR = Math.round(Math.min(wide ? (n === 4 ? 76 : 86) : 88, cellMaxR));
   pieceR = Math.round(slotR * 0.91);
   colGap = (maxBoardW - 44) / n;
   rowGap = 0;
   boardW = maxBoardW;
   boardH = Math.round(slotR * 2.48);
   trayW = boardW;
   trayH = Math.round(pieceR * 2.44);
   friendScale = wide ? 0.43 : (phone ? 0.48 : 0.42);
   gapH = Math.max(58, Math.min(phone ? 96 : 82, Math.round(availH - (friendScale * 155 + boardH + trayH))));
  }

  const friendHeadH = friendScale * 158;
  const totalH = friendHeadH + boardH + gapH + trayH;
  const startY = availTop + Math.max(0, (availH - totalH) / 2);

  const boardTop = startY + friendHeadH;
  const boardY = boardTop + boardH / 2;
  const friendY = boardTop + 10; // friend's collar tucked slightly behind the board
  const wordY = boardTop + boardH + gapH / 2;
  const trayTop = boardTop + boardH + gapH;
  const trayY = trayTop + trayH / 2;

  // Assign coordinates to slots & piece home spots
  if(board){
   const n = board.count;
   board.slots.forEach((s, i) => {
    if(isTwoByTwo){
     const col = i % 2;
     const row = (i / 2) | 0;
     s.x = (col - 0.5) * colGap;
     s.y = boardY + (row - 0.5) * rowGap;
    }else{
     s.x = (i - (n - 1) / 2) * colGap;
     s.y = boardY;
    }
   });
   board.pieces.forEach((p, i) => {
    if(isTwoByTwo){
     const col = i % 2;
     const row = (i / 2) | 0;
     p.homeX = (col - 0.5) * colGap;
     p.homeY = trayY + (row - 0.5) * (rowGap - 8);
    }else{
     p.homeX = (i - (n - 1) / 2) * colGap;
     p.homeY = trayY;
    }
   });
  }

  return {
   v, wide, phone, words,
   controlsY, pillH,
   boardW, boardH, boardY,
   trayW, trayH, trayY,
   wordY,
   friendY, friendScale,
   slotR, pieceR,
   hitR: Math.max(82, pieceR + 18),
   snapDist: slotR * 1.45,
   isTwoByTwo
  };
 }

 function renderControls(g){
  const pillH = g.pillH;
  const rx = pillH / 2;
  const fs = g.wide ? 17 : (g.phone ? 21 : 18);
  const gap = g.wide ? 14 : 16;

  const wShapes = g.words ? (g.wide ? 158 : (g.phone ? 190 : 168)) : 104;
  const wColours = g.words ? (g.wide ? 168 : (g.phone ? 204 : 178)) : 104;
  const wCount = g.wide ? 96 : (g.phone ? 116 : 102);
  const totalW = wShapes + wColours + wCount + gap * 2;
  const xShapes = -totalW / 2 + wShapes / 2;
  const xColours = xShapes + wShapes / 2 + gap + wColours / 2;
  const xCount = xColours + wColours / 2 + gap + wCount / 2;

  const mkPill = (cx, w, active, inner, onTap) => {
   const fill = active ? '#FFCF33' : '#fff';
   const stroke = active ? '#D99B16' : '#C9B39A';
   const node = G(
    stage,
    `<rect x="${(-w / 2).toFixed(1)}" y="${(-pillH / 2 + 4).toFixed(1)}" width="${w}" height="${pillH}" rx="${rx}" fill="#6E4E2E" opacity=".18"/>` +
    `<rect x="${(-w / 2).toFixed(1)}" y="${(-pillH / 2).toFixed(1)}" width="${w}" height="${pillH}" rx="${rx}" fill="${fill}" stroke="${stroke}" stroke-width="${active ? 4.5 : 3.5}"/>` +
    inner,
    cx,
    g.controlsY
   );
   node.style.cursor = 'pointer';
   node.btnRepeat = true;
   node.btnDebounce = 220;
   node.btn = onTap;
  };

  // Shapes icon + label
  const shapesIconX = g.words ? -wShapes / 2 + 30 : 0;
  const shapesIcon =
   `<g transform="translate(${shapesIconX} 0)">` +
   `<circle cx="-11" cy="-5" r="7" fill="#EF4756"/>` +
   `<rect x="2" y="-12" width="13" height="13" rx="3" fill="#3B9AE1"/>` +
   `<polygon points="0,0 3,7 10,8 5,13 6,20 0,16 -6,20 -5,13 -10,8 -3,7" transform="translate(-1 1) scale(.75)" fill="#4EC465"/>` +
   `</g>`;
  const shapesLbl = g.words
   ? `<text x="18" y="${(fs * 0.34).toFixed(1)}" text-anchor="middle" font-size="${fs}" font-weight="900" fill="#2B3D6B" style="font-family:inherit">SHAPES</text>`
   : '';
  mkPill(xShapes, wShapes, mode === 'shapes', shapesIcon + shapesLbl, () => {
   if(mode === 'shapes'){ say('shapes', true); return; }
   mode = 'shapes';
   startBoard(true);
  });

  // Colours icon + label
  const colIconX = g.words ? -wColours / 2 + 32 : 0;
  const colIcon =
   `<g transform="translate(${colIconX} 0)">` +
   `<circle cx="-11" cy="4" r="7.5" fill="#EF4756"/>` +
   `<circle cx="0" cy="-7" r="7.5" fill="#FFCF33"/>` +
   `<circle cx="11" cy="4" r="7.5" fill="#3B9AE1"/>` +
   `</g>`;
  const colLbl = g.words
   ? `<text x="19" y="${(fs * 0.34).toFixed(1)}" text-anchor="middle" font-size="${fs}" font-weight="900" fill="#2B3D6B" style="font-family:inherit">COLOURS</text>`
   : '';
  mkPill(xColours, wColours, mode === 'colours', colIcon + colLbl, () => {
   if(mode === 'colours'){ say('colours', true); return; }
   mode = 'colours';
   startBoard(true);
  });

  // 3 / 4 piece count toggle
  const dots = pieceCount === 3
   ? '<circle cx="-14" cy="0" r="6" fill="#EF4756"/><circle cx="0" cy="0" r="6" fill="#3B9AE1"/><circle cx="14" cy="0" r="6" fill="#4EC465"/>'
   : '<circle cx="-11" cy="-8" r="5.5" fill="#EF4756"/><circle cx="11" cy="-8" r="5.5" fill="#3B9AE1"/><circle cx="-11" cy="8" r="5.5" fill="#FFCF33"/><circle cx="11" cy="8" r="5.5" fill="#4EC465"/>';
  const cntInner =
   `<g transform="translate(${-wCount * 0.16} 0)">${dots}</g>` +
   `<text x="${wCount * 0.25}" y="${(fs * 0.38).toFixed(1)}" text-anchor="middle" font-size="${fs + 4}" font-weight="900" fill="#2B3D6B" style="font-family:inherit">${pieceCount}</text>`;
  mkPill(xCount, wCount, false, cntInner, () => {
   pieceCount = pieceCount === 3 ? 4 : 3;
   startBoard(true);
  });
 }

 function slotStateFlag(slot, hoverSlotId){
  if(slot.filledBy) return '';
  if(hoverSlotId === slot.id) return 'hover';
  const piece = board.pieces.find(p => p.slotId === slot.id);
  if(piece && piece.hinted) return 'hint';
  return '';
 }

 function renderSlotNode(slot, hoverSlotId){
  const g = layoutGeom;
  const node = slotNodes[slot.id];
  if(!node || !node.isConnected) return;
  const flag = slotStateFlag(slot, hoverSlotId);
  const hitHtml = `<circle r="${g.hitR}" fill="#000" fill-opacity="0"/>`;
  if(slot.filledBy){
   const p = board.pieces.find(x => x.id === slot.filledBy);
   const inner = board.mode === 'colours'
    ? bucketSlotSvg(slot.colour, g.slotR, '') + `<g transform="translate(0 ${(g.slotR * 0.08).toFixed(1)})">${blockSvg(p.shape, p.colour, g.slotR * 0.62)}</g>`
    : blockSvg(p.shape, p.colour, g.slotR);
   node.innerHTML = `${hitHtml}${inner}`;
  }else{
   const tinted = board.mode === 'shapes' && board.count === 3;
   const inner = board.mode === 'colours'
    ? bucketSlotSvg(slot.colour, g.slotR, flag)
    : shapeSlotSvg(slot.shape, slot.colour, g.slotR, tinted, flag);
   node.innerHTML = `${hitHtml}${inner}`;
  }
  put(node, slot.x, slot.y);
 }

 function renderPieceNode(piece){
  const g = layoutGeom;
  const node = pieceNodes[piece.id];
  if(!node || !node.isConnected) return;
  if(piece.placed || (drag && drag.piece.id === piece.id)){
   node.innerHTML = '';
   return;
  }
  const sel = selectedId === piece.id;
  const ringHtml = sel
   ? `<g class="pulse"><circle r="${(g.pieceR * 1.18).toFixed(1)}" fill="#FFCF33" opacity=".28" stroke="#FFCF33" stroke-width="7"/></g>`
   : '';
  node.innerHTML =
   `<circle r="${g.hitR}" fill="#000" fill-opacity="0"/>` +
   ringHtml +
   `<g transform="scale(${sel ? 1.09 : 1})">${blockSvg(piece.shape, piece.colour, g.pieceR)}</g>`;
  put(node, piece.homeX, piece.homeY);
 }

 function renderBoard(){
  stage.innerHTML = '';
  tray.innerHTML = '';
  fx.innerHTML = '';
  slotNodes = {};
  pieceNodes = {};
  nextBtn = null;
  if(drag){
   // Re-attach lifted drag node cleanly after a resize
   drag.node = null;
   drag = null;
  }
  if(!board) return;

  layoutGeom = computeGeom();
  const g = layoutGeom;

  renderControls(g);

  // Peeking friend behind wooden board
  friendG = G(stage, '', 0, g.friendY, g.friendScale);
  renderFriend();

  // Warm wooden puzzle board frame
  const bColor = board.mode === 'colours' ? '#E9F4FC' : '#F4DCB9';
  const bStroke = board.mode === 'colours' ? '#95C2DF' : '#C99660';
  const bShadow = board.mode === 'colours' ? '#2A5B7C' : '#6E4826';
  G(
   stage,
   `<path d="${roundedRectD(g.boardW, g.boardH, 34)}" transform="translate(0 10)" fill="${bShadow}" opacity=".24"/>` +
   `<path d="${roundedRectD(g.boardW, g.boardH, 34)}" fill="${bColor}" stroke="${bStroke}" stroke-width="7"/>`,
   0,
   g.boardY
  );

  // Slots layer
  board.slots.forEach(s => {
   const node = G(stage, '', s.x, s.y);
   node.style.cursor = s.filledBy ? 'default' : 'pointer';
   node.dataset.slot = s.id;
   slotNodes[s.id] = node;
   renderSlotNode(s, null);
  });

  // Sight-word pill layer in the gap between board and mat
  wordG = G(stage, '', 0, g.wordY);
  renderWord();

  // Soft rug / play mat tray holding unplaced pieces
  G(
   stage,
   `<path d="${roundedRectD(g.trayW, g.trayH, 32)}" transform="translate(0 7)" fill="#4B6682" opacity=".14"/>` +
   `<path d="${roundedRectD(g.trayW, g.trayH, 32)}" fill="#FFFFFF" stroke="#E0CBB4" stroke-width="5"/>`,
   0,
   g.trayY
  );

  // Piece nodes layer
  board.pieces.forEach(p => {
   const node = G(stage, '', p.homeX, p.homeY);
   node.style.cursor = p.placed ? 'default' : 'pointer';
   node.dataset.piece = p.id;
   pieceNodes[p.id] = node;
   renderPieceNode(p);
  });

  if(board.done && boardsInSet < BOARDS_PER_STAR){
   showNextButton();
  }
 }

 function showNextButton(){
  if(nextBtn && nextBtn.isConnected) return;
  if(!layoutGeom) return;
  const g = layoutGeom;
  nextBtn = G(
   fx,
   `<g class="pulse">` +
   `<circle cy="6" r="64" fill="#1E3266" opacity=".32"/>` +
   `<circle r="64" fill="#3FA34D" stroke="#fff" stroke-width="6"/>` +
   `<path d="M-24 0H20M4 -20L24 0L4 20" stroke="#fff" stroke-width="13" fill="none" stroke-linecap="round" stroke-linejoin="round"/>` +
   `</g>`,
   0,
   g.trayY
  );
  nextBtn.style.cursor = 'pointer';
  nextBtn.btn = advanceToNextBoard;
 }

 function advanceToNextBoard(){
  if(!board || !board.done || boardsInSet >= BOARDS_PER_STAR) return;
  friendIdx = (friendIdx + 1) % chars.length;
  startBoard(false);
 }

 function findHoverSlot(x, y){
  let best = null;
  let bestD = layoutGeom.snapDist;
  for(const s of board.slots){
   if(s.filledBy) continue;
   const d = Math.hypot(x - s.x, y - s.y);
   if(d < bestD){
    bestD = d;
    best = s;
   }
  }
  return best;
 }

 function isMatch(piece, slot){
  if(!piece || !slot || slot.filledBy) return false;
  return board.mode === 'colours'
   ? piece.colour === slot.colour
   : piece.shape === slot.shape;
 }

 function findMatchingSlot(piece){
  return board.slots.find(s => isMatch(piece, s)) || null;
 }

 function updateAllSlots(hoverSlotId){
  if(!board) return;
  board.slots.forEach(s => renderSlotNode(s, hoverSlotId));
 }

 function registerMiss(piece){
  piece.misses++;
  if(piece.misses >= 2){
   piece.hinted = true;
   updateAllSlots(null);
   if(!piece.saidTryAgain){
    piece.saidTryAgain = true;
    say('tryagain', true);
   }
  }
 }

 /* Gentle buoyant float-back to the piece's home spot on the mat */
 function floatBack(piece, startX, startY, flyingNode){
  playFloatBack();
  const tok = boardToken;
  const dist = Math.hypot(piece.homeX - startX, piece.homeY - startY);
  const ms = calm ? 160 : Math.max(300, Math.min(460, 260 + dist * 0.42));
  animating = true;
  tween(ms, (ease, u) => {
   if(tok !== boardToken) return;
   const x = startX + (piece.homeX - startX) * ease;
   const y = startY + (piece.homeY - startY) * ease - (calm ? 0 : Math.sin(u * Math.PI) * 34);
   const rot = calm ? 0 : Math.sin(u * Math.PI * 2) * 8;
   const sc = 1.12 - 0.12 * ease;
   put(flyingNode, x, y, sc, rot);
  }, () => {
   flyingNode.remove();
   if(tok !== boardToken) return;
   animating = false;
   renderPieceNode(piece);
   idle();
  });
 }

 function finishMatch(piece, slot, startX, startY, flyingNode){
  const tok = boardToken;
  animating = true;
  selectedId = null;
  piece.placed = true;
  slot.filledBy = piece.id;
  piece.hinted = false;
  const dist = Math.hypot(slot.x - startX, slot.y - startY);
  const ms = calm ? 120 : Math.max(160, Math.min(300, 140 + dist * 0.3));
  const arcH = dist > 120 && !calm ? Math.min(54, dist * 0.14) : 0;

  tween(ms, (ease, u) => {
   if(tok !== boardToken) return;
   const x = startX + (slot.x - startX) * ease;
   const y = startY + (slot.y - startY) * ease - Math.sin(u * Math.PI) * arcH;
   const sc = 1.14 - 0.14 * ease;
   put(flyingNode, x, y, sc, 0);
  }, () => {
   flyingNode.remove();
   if(tok !== boardToken) return;
   animating = false;

   const placedCount = board.pieces.filter(p => p.placed).length;
   const col = PALETTE[piece.colour] || PALETTE.red;
   const label = board.mode === 'colours' ? piece.colour : piece.shape;

   renderSlotNode(slot, null);
   renderPieceNode(piece);
   updateAllSlots(null);
   playSnapChime(placedCount);
   burst(slot.x, slot.y, [col.fill, '#FFCF33', '#fff'], 14);
   cheerFriend(700);
   showWord(label, col.fill);
   say(label, true);

   if(placedCount >= board.count){
    completeBoard();
   }else{
    idle();
   }
  });
 }

 function completeBoard(){
  board.done = true;
  canTapAdvance = false;
  st.boards = (st.boards | 0) + 1;
  boardsInSet++;
  saveState(st);
  drawPips(Array(BOARDS_PER_STAR).fill('b'), Math.min(boardsInSet, BOARDS_PER_STAR));

  const tok = boardToken;
  later(() => {
   if(tok !== boardToken) return;
   snd.yay();
   cheerFriend(1400);
   burst(0, layoutGeom.boardY, ['#EF4756', '#3B9AE1', '#FFCF33', '#4EC465', '#9B6BE6', '#fff'], 26);

   if(boardsInSet >= BOARDS_PER_STAR){
    st.stars = (st.stars | 0) + 1;
    saveState(st);
    if(Playroom.progress) Playroom.progress.unlock('shape:star', { count: st.stars });
    later(() => {
     if(tok !== boardToken) return;
     clearWord();
     if(Playroom.rewards && Playroom.rewards.renderStarCard){
      Playroom.rewards.renderStarCard(ctx, {
       theme: 'shapes',
       title: 'SHAPE STAR!',
       countText: `Total Stars: ${st.stars}`,
       primaryLabel: 'PLAY AGAIN!',
       accent: '#F0507E',
       onPrimary: () => {
        boardsInSet = 0;
        friendIdx = (friendIdx + 1) % chars.length;
        startBoard(true);
       }
      });
     }else{
      say('star_win', true);
      boardsInSet = 0;
      startBoard(true);
     }
    }, 850);
   }else{
    say('board', true);
    later(() => {
     if(tok !== boardToken) return;
     showNextButton();
    }, 550);
    later(() => {
     if(tok !== boardToken) return;
     canTapAdvance = true;
    }, 900);
   }
  }, 380);
 }

 function launchFlyForSlotTap(piece, slot){
  const g = layoutGeom;
  const tok = boardToken;
  const flying = G(fx, blockSvg(piece.shape, piece.colour, g.pieceR), piece.homeX, piece.homeY, 1.08);
  flying.setAttribute('pointer-events', 'none');
  if(pieceNodes[piece.id]) pieceNodes[piece.id].innerHTML = '';

  if(isMatch(piece, slot)){
   finishMatch(piece, slot, piece.homeX, piece.homeY, flying);
  }else{
   animating = true;
   selectedId = null;
   registerMiss(piece);
   const startX = piece.homeX, startY = piece.homeY;
   const targetX = slot.x, targetY = slot.y;
   const ms = calm ? 120 : 230;
   tween(ms, (ease, u) => {
    if(tok !== boardToken) return;
    put(flying, startX + (targetX - startX) * ease, startY + (targetY - startY) * ease - (calm ? 0 : Math.sin(u * Math.PI) * 28), 1.1, 0);
   }, () => {
    if(tok !== boardToken){ flying.remove(); return; }
    floatBack(piece, targetX, targetY, flying);
   });
  }
 }

 function hitPieceAt(p){
  if(!board || !layoutGeom) return null;
  let best = null, bestD = layoutGeom.hitR;
  for(const piece of board.pieces){
   if(piece.placed) continue;
   const d = Math.hypot(p.x - piece.homeX, p.y - piece.homeY);
   if(d < bestD){
    bestD = d;
    best = piece;
   }
  }
  return best;
 }

 function hitSlotAt(p){
  if(!board || !layoutGeom) return null;
  let best = null, bestD = layoutGeom.hitR;
  for(const slot of board.slots){
   if(slot.filledBy) continue;
   const d = Math.hypot(p.x - slot.x, p.y - slot.y);
   if(d < bestD){
    bestD = d;
    best = slot;
   }
  }
  return best;
 }

 function startBoard(announce){
  boardToken++;
  clearAll();
  clearWord();
  drag = null;
  selectedId = null;
  animating = false;
  canTapAdvance = false;
  friendOpen = false;
  setNav('dashboard', goDashboard);

  const isFirst = mode === 'shapes' ? !firstShapesDone : !firstColoursDone;
  if(mode === 'shapes') firstShapesDone = true;
  else firstColoursDone = true;

  board = makeBoard(mode, pieceCount, isFirst, lastKey);
  lastKey = board.key;

  renderBoard();
  drawPips(Array(BOARDS_PER_STAR).fill('b'), Math.min(boardsInSet, BOARDS_PER_STAR));

  const screenCfg = {
   say: mode,
   down(p, id, target){
    if(animating || !board) return;
    if(board.done){
     if(canTapAdvance && boardsInSet < BOARDS_PER_STAR){
      snd.pop();
      advanceToNextBoard();
     }
     return;
    }
    if(drag) return;

    // Check piece touch first (direct hit or data-piece attribute)
    let piece = null;
    const pel = target && target.closest ? target.closest('[data-piece]') : null;
    if(pel){
     piece = board.pieces.find(x => x.id === pel.dataset.piece && !x.placed) || null;
    }
    if(!piece) piece = hitPieceAt(p);

    if(piece){
     snd.pop();
     const node = G(fx, blockSvg(piece.shape, piece.colour, layoutGeom.pieceR), p.x, p.y, 1.18);
     node.setAttribute('pointer-events', 'none');
     drag = { pointerId: id, piece, node, start: p, moved: 0, x: p.x, y: p.y };
     renderPieceNode(piece);
     return;
    }

    // If a piece is already selected, tapping a slot sends it there
    if(selectedId){
     const selPiece = board.pieces.find(x => x.id === selectedId && !x.placed);
     if(selPiece){
      let slot = null;
      const selEl = target && target.closest ? target.closest('[data-slot]') : null;
      if(selEl){
       slot = board.slots.find(s => s.id === selEl.dataset.slot && !s.filledBy) || null;
      }
      if(!slot) slot = hitSlotAt(p);
      if(slot){
       snd.pop();
       launchFlyForSlotTap(selPiece, slot);
      }
     }
    }
   },
   move(p, id){
    if(!drag || drag.pointerId !== id || !board) return;
    drag.moved = Math.max(drag.moved, Math.hypot(p.x - drag.start.x, p.y - drag.start.y));
    drag.x = p.x;
    drag.y = p.y - 18;
    put(drag.node, drag.x, drag.y, 1.18);
    const hover = findHoverSlot(drag.x, drag.y);
    updateAllSlots(hover ? hover.id : null);
   },
   up(p, id, cancel){
    if(!drag || drag.pointerId !== id || !board) return;
    const d = drag;
    drag = null;
    updateAllSlots(null);

    const piece = d.piece;
    const flying = d.node;

    if(cancel){
     floatBack(piece, d.x, d.y, flying);
     return;
    }

    // Treat short touch as a tap: first tap selects + speaks, second tap flies straight home!
    if(d.moved < 20){
     flying.remove();
     if(selectedId === piece.id){
      const matchSlot = findMatchingSlot(piece);
      if(matchSlot){
       launchFlyForSlotTap(piece, matchSlot);
       return;
      }
     }
     const prevSel = selectedId;
     selectedId = piece.id;
     if(prevSel && prevSel !== piece.id){
      const prevPiece = board.pieces.find(x => x.id === prevSel);
      if(prevPiece) renderPieceNode(prevPiece);
     }
     renderPieceNode(piece);
     const col = PALETTE[piece.colour] || PALETTE.red;
     const lbl = board.mode === 'colours' ? piece.colour : piece.shape;
     showWord(lbl, col.fill);
     say(lbl, true);
     idle();
     return;
    }

    // Drag drop: always prefer the matching slot if it is within generous snap distance
    const matchSlot = findMatchingSlot(piece);
    if(matchSlot && Math.hypot(d.x - matchSlot.x, d.y - matchSlot.y) <= layoutGeom.snapDist){
     finishMatch(piece, matchSlot, d.x, d.y, flying);
     return;
    }

    // Otherwise, if dropped near a wrong slot, count a gentle miss toward golden glow
    const wrongSlot = findHoverSlot(d.x, d.y);
    if(wrongSlot){
     registerMiss(piece);
    }
    selectedId = null;
    floatBack(piece, d.x, d.y, flying);
   },
   layout(){
    if(!board) return;
    if(board.done && boardsInSet >= BOARDS_PER_STAR){
     // Keep reward star card centered on resize
     if(Playroom.rewards && Playroom.rewards.renderStarCard){
      Playroom.rewards.renderStarCard(ctx, {
       theme: 'shapes',
       title: 'SHAPE STAR!',
       countText: `Total Stars: ${st.stars}`,
       primaryLabel: 'PLAY AGAIN!',
       accent: '#F0507E',
       onPrimary: () => {
        boardsInSet = 0;
        friendIdx = (friendIdx + 1) % chars.length;
        startBoard(true);
       }
      });
     }
     return;
    }
    renderBoard();
   },
   hint(){
    if(!board || board.done || animating || drag) return null;
    const p = board.pieces.find(x => !x.placed);
    if(!p) return null;
    const s = findMatchingSlot(p);
    if(!s) return null;
    return [[p.homeX, p.homeY], [s.x, s.y]];
   }
  };

  setScreen(screenCfg);
  if(announce) say(mode, true);
  idle();
 }

 startBoard(true);
}

function unmount(){
 ctx = null;
 st = null;
 board = null;
 drag = null;
 selectedId = null;
}

/* ===== Treasure Box Keepsake ===== */
const TREASURES = [
 { key: 'shape:star', label: 'SHAPES', bg: '#FFE6EE', icon: miniShapesSvg, showCount: true }
];

const HUB_LINES = {
 star_shapes: 'Hooray! Shiny shape stars!'
};

function treasuresFromSave(d){
 const count = d.stars | 0;
 return count > 0 ? { 'shape:star': { count } } : {};
}

/* ===== Jokes & Cheers (voice clips: rw:<id>_q, rw:<id>_a, rw:<id>) ===== */
const REWARDS = {
 theme: 'shapes',
 jokes: [
  { id: 'j_shapes_1', char: 'frog',
   setup: 'Why did the circle go to school?',
   punchline: 'Because it wanted to be well-rounded!' },
  { id: 'j_shapes_2', char: 'bunny',
   setup: 'What is a triangle’s favourite treat?',
   punchline: 'A slice of pizza!' }
 ],
 cheers: [
  { id: 'c_shapes_1', char: 'bear',
   text: 'You matched every shape and colour with such big smiles! Great trying!' }
 ]
};

Playroom.register({
 id: 'shape-sorter',
 title: 'Shapes & Colours',
 bg: '#FFF1DC',
 themeColor: '#FFF1DC',
 cardBg: '#FFE6EE',
 cardAccent: '#F0507E',
 ageGroup: '2-4',
 ageLabel: '2–4',
 ageMin: 2,
 iconSvg: CARD_ICON_SVG,
 lines: LINES,
 hubLines: HUB_LINES,
 save: { key: STORE_KEY, prefix: 'shape:', treasures: treasuresFromSave },
 treasures: TREASURES,
 rewards: REWARDS,
 mount,
 unmount
});
})();
