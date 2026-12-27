(function(){
'use strict';

const Playroom = window.Playroom = window.Playroom || {};

/* ===== Spoken prompts (exact original keys kept for saved voice recordings) ===== */
const LINES = {
 home: 'What should we cook?',
 add: 'Put everything in the bowl!',
 stir: 'Stir, stir, stir!',
 roll: 'Roll the dough!',
 sauce: 'Spread the sauce!',
 tops: 'Add your toppings!',
 oven: 'Tap the oven to bake it!',
 wait: 'It\u2019s baking!',
 ready: 'Ding! It\u2019s ready!',
 flip: 'Tap the pancake to flip it!',
 frost: 'Pick a frosting color!',
 feed: 'Time to eat! Tap the food!',
 yum: 'Yum! Thank you, chef!'
};

/* ===== Art: every piece is drawn around 0,0 at roughly 45 radius ===== */
const shine = '<ellipse cx="-12" cy="-14" rx="8" ry="5" fill="#fff" opacity=".5" transform="rotate(-35 -12 -14)"/>';
const bottle = (c, cap, mark) => `<path d="M-11-46h22v18q15 8 15 24v36q0 10-10 10h-32q-10 0-10-10V-4q0-16 15-24z" fill="${c}"/><rect x="-14" y="-52" width="28" height="13" rx="4" fill="${cap}"/>${mark}`;
const bag = (c, mark) => `<path d="M-30-34l8-10 8 8 8-8 6 8 8-8 8 8 8-8 6 10q8 38 2 76h-64q-6-38 2-76z" fill="${c}"/><rect x="-24" y="-18" width="48" height="42" rx="10" fill="#fff"/>${mark}`;
const drop = c => `<path d="M0-12Q15 8 9 17a12 12 0 0 1-18 0Q-15 8 0-12z" fill="${c}"/>`;

const ART = {
 flour: bag('#E9B872', '<path d="M0 20V-6M0 2q-10 0-10-9 10 0 10 9 0-9 10-9 0 9-10 9M0 14q-10 0-10-9 10 0 10 9 0-9 10-9 0 9-10 9" stroke="#C98A32" stroke-width="3" fill="#F0C46C"/>'),
 sugar: bag('#F191B2', '<path d="M-14-6h12v12h-12zM3-9h12v12H3zM-5 8H7v12H-5z" fill="#fff" stroke="#F191B2" stroke-width="3"/>'),
 water: bottle('#7CC8F0', '#2E7DB5', `<g transform="translate(0 6)">${drop('#fff')}</g>`),
 oil: bottle('#EBC63C', '#5B8C3A', '<ellipse cy="8" rx="11" ry="14" fill="#6E9B3F"/><circle cy="13" r="4" fill="#EBC63C"/>'),
 milk: '<path d="M-26-18L-12-44h24l14 26v58q0 6-6 6h-40q-6 0-6-6z" fill="#fff"/><path d="M-26-18L-12-44h24l14 26z" fill="#4C8FD6"/><path d="M-26 8q13-10 26 0t26 0v32q0 6-6 6h-40q-6 0-6-6z" fill="#9CCBF2"/>',
 egg: '<path d="M0-42Q32-14 32 10a32 32 0 0 1-64 0Q-32-14 0-42z" fill="#F6D2AE"/>' + shine,
 butter: '<path d="M-42-6l18-18h66L26-6z" fill="#FFE98A"/><path d="M-42-6h68v32h-68z" fill="#FFD84D"/><path d="M26-6l16-18V8L26 26z" fill="#EDBE2F"/><path d="M-20-6v32M4-6v32" stroke="#EDBE2F" stroke-width="3"/>',
 cheese: '<path d="M-42 8L30-28q12 14 12 36z" fill="#FFE17A"/><path d="M-42 8h84v24h-84z" fill="#FFC93C"/><circle cx="-18" cy="20" r="6" fill="#E9A920"/><circle cx="14" cy="19" r="8" fill="#E9A920"/><circle cx="12" cy="-6" r="5" fill="#F2C443"/>',
 shred: '<g stroke="#FFD65C" stroke-width="9" stroke-linecap="round"><path d="M-28-10l24 8M4-26l12 22M-20 18l26-6M14 10l16 16M-6 30l4-10"/></g><g stroke="#FFF0B0" stroke-width="4" stroke-linecap="round"><path d="M-28-12l22 7M-18 15l20-5"/></g>',
 mush: '<path d="M-9 0h18l4 26q-13 10-26 0z" fill="#F3E4D0"/><path d="M-34 6Q-34-32 0-32T34 6Q17 12 0 6-17 12-34 6z" fill="#C79B74"/><path d="M-26 2Q-24-23 0-23T26 2" fill="none" stroke="#F3E4D0" stroke-width="6"/>',
 pepper: '<path d="M0-30q12-9 23 1 13 11 5 25 6 17-9 26-10 8-19 1-10 7-20-1-14-10-8-26-8-14 5-25 11-10 23-1z" fill="none" stroke="#3FA34D" stroke-width="11"/><path d="M-22-18q5-8 12-8" stroke="#9BDD8B" stroke-width="4" fill="none" stroke-linecap="round"/>',
 olive: '<circle r="19" fill="none" stroke="#3B3350" stroke-width="14"/><path d="M-18-9q5-10 14-11" stroke="#8B80A8" stroke-width="4" fill="none" stroke-linecap="round"/>',
 tomato: '<circle r="32" fill="#E5432D"/><circle r="25" fill="#F47A5B"/><g fill="#E5432D"><path d="M-3-25h6V25h-6zM-25-3h50v6h-50z"/></g><g fill="#FFE1A0"><ellipse cx="-12" cy="-12" rx="3" ry="5"/><ellipse cx="12" cy="-12" rx="3" ry="5"/><ellipse cx="-12" cy="12" rx="3" ry="5"/><ellipse cx="12" cy="12" rx="3" ry="5"/></g>',
 basil: '<path d="M0 34Q-34 8 0-36 34 8 0 34z" fill="#4DAF4F"/><path d="M0 34V-20M0 14l-11-10M0 14L11 4M0-2l-8-8M0-2l8-8" stroke="#2F8438" stroke-width="3" stroke-linecap="round"/>',
 straw: '<path d="M0 38Q-36 12-29-12-18-30 0-21 18-30 29-12 36 12 0 38z" fill="#EB3B4F"/><path d="M0-17l-20 1 8-9-10-8 15 1 7-10 7 10 15-1-10 8 8 9z" fill="#4DAF4F"/><g fill="#FFE1A0"><ellipse cx="-13" cy="0" rx="2.5" ry="4"/><ellipse cx="13" cy="0" rx="2.5" ry="4"/><ellipse cy="8" rx="2.5" ry="4"/><ellipse cx="-7" cy="20" rx="2.5" ry="4"/><ellipse cx="8" cy="20" rx="2.5" ry="4"/></g>',
 blue: '<circle cx="-13" cy="8" r="17" fill="#4A63C4"/><circle cx="14" cy="9" r="16" fill="#3C52AC"/><circle cy="-12" r="17" fill="#5A76DB"/><path d="M-6-14l6 4 6-4-2 7h-8zM-19 7l6 4 6-4-2 7h-8z" fill="#2B3A80"/>',
 banana: '<circle r="29" fill="#F7DC6B"/><circle r="24" fill="#FFF3C0"/><g fill="#C9A24A"><ellipse cy="-8" rx="2.5" ry="5"/><ellipse cx="-8" cy="5" rx="2.5" ry="5" transform="rotate(60 -8 5)"/><ellipse cx="8" cy="5" rx="2.5" ry="5" transform="rotate(-60 8 5)"/></g>',
 cream: '<path d="M-34 18Q-40-2-20-4-24-22-6-22-4-34 6-40 4-26 14-20 26-14 20-3 40 0 34 18 0 34-34 18z" fill="#fff" stroke="#B9CDE0" stroke-width="3"/><path d="M-20-3Q0 8 20-3M-10-20Q2-12 14-20" stroke="#B9CDE0" stroke-width="4" fill="none" stroke-linecap="round"/>',
 syrup: '<path d="M-34-8Q-28-28 0-27 32-28 35-6 36 8 27 8q-4 0-5 12-2 16-10 16T3 20Q2 9-6 9t-9 7q-1 10-8 10t-7-12Q-38 6-34-8z" fill="#B4601B"/><path d="M-22-10q6-9 20-9" stroke="#EBA656" stroke-width="6" fill="none" stroke-linecap="round"/>',
 cherry: '<path d="M0 0Q2-26 22-36" stroke="#4B8B3B" stroke-width="5" fill="none" stroke-linecap="round"/><circle cy="12" r="23" fill="#D81F3F"/><ellipse cx="-8" cy="4" rx="6" ry="4" fill="#fff" opacity=".6"/>',
 star: '<path d="M0-34l10 21 23 3-17 16 5 23L0 18l-21 11 5-23-17-16 23-3z" fill="#FFCF33" stroke="#E8A512" stroke-width="4" stroke-linejoin="round"/>',
 heart: '<path d="M0 30Q-40 2-30-18-18-36 0-15 18-36 30-18 40 2 0 30z" fill="#F0507E"/><ellipse cx="-15" cy="-14" rx="7" ry="5" fill="#fff" opacity=".6"/>',
 sprink: '<g stroke-width="8" stroke-linecap="round"><path d="M-26-14l10 8" stroke="#F0507E"/><path d="M2-28l2 13" stroke="#4C8FD6"/><path d="M22-12l10-7" stroke="#3FA34D"/><path d="M-10 6l12-5" stroke="#FFCF33"/><path d="M18 10l6 11" stroke="#F0507E"/><path d="M-26 20l11-6" stroke="#8F5BC9"/><path d="M-2 28l11-3" stroke="#4C8FD6"/></g>',
 choc: '<g fill="#6A3D22"><path d="M-22 6q-14 0-8-10l8-13 9 13q5 10-9 10zM14-4q-14 0-8-10l8-14 9 14q5 10-9 10zM4 30q-14 0-8-10l8-14 9 14q5 10-9 10z"/></g>',
 lemon: '<path d="M-40 0q8-6 12-12Q-12-32 12-26q16 5 20 18 4 6 9 8-7 3-10 10Q22 30-2 28-22 26-30 12-34 5-40 0z" fill="#FFDf3D"/>' + shine
};

const INBOWL = {
 flour: '<path d="M-85 22Q-72-46-20-44 34-66 62-22 96 6 78 34 0 72-85 22z" fill="#FFFDF6"/><path d="M-40-10q30-18 60 0" stroke="#EADFC8" stroke-width="6" fill="none" stroke-linecap="round"/>',
 sugar: '<path d="M-60 20Q-30-50 0-36 40-46 60 20 0 50-60 20z" fill="#fff"/><g fill="#F9C2D4"><circle cx="-20" r="5"/><circle cx="12" cy="-14" r="5"/><circle cx="28" cy="12" r="5"/><circle cy="18" r="5"/></g>',
 water: '<ellipse rx="78" ry="52" fill="#9AD6F5"/><path d="M-40-14q24-16 50-8" stroke="#fff" stroke-width="7" fill="none" stroke-linecap="round"/>',
 milk: '<ellipse rx="80" ry="54" fill="#fff"/><path d="M-40-14q24-16 50-8" stroke="#DCE9F5" stroke-width="7" fill="none" stroke-linecap="round"/>',
 oil: '<ellipse rx="50" ry="34" fill="#F2D34F"/><circle cx="54" cy="24" r="12" fill="#F2D34F"/><ellipse cx="-14" cy="-10" rx="14" ry="6" fill="#FFF0A8"/>',
 egg: '<path d="M-58 0Q-60-40-14-42 40-50 56-10 66 34 14 42-50 46-58 0z" fill="#fff" opacity=".92"/><circle r="26" fill="#FFB52B"/><ellipse cx="-8" cy="-9" rx="8" ry="5" fill="#fff" opacity=".7"/>',
 butter: '<rect x="-32" y="-26" width="64" height="52" rx="8" fill="#FFD84D"/><rect x="-32" y="-26" width="64" height="16" rx="8" fill="#FFEB99"/>'
};

const TOPSVG = k => k === 'cheese' ? ART.shred : ART[k];

function bowl(inner){
 return `<ellipse cy="28" rx="212" ry="206" fill="#1E3266" opacity=".3"/><circle r="208" fill="#F7B32B"/><circle r="188" fill="#D98F12"/><circle r="172" fill="#FFE2A0"/><g clip-path="url(#bowlClip)">${inner}</g>`;
}

const board = '<rect x="-255" y="-226" width="510" height="478" rx="44" fill="#1E3266" opacity=".28"/><rect x="-255" y="-236" width="510" height="472" rx="44" fill="#DFA468"/><path d="M-215-120H215M-215 0H215M-215 120H215" stroke="#CF9254" stroke-width="5" stroke-linecap="round"/>';
const plate = '<ellipse cy="16" rx="245" ry="228" fill="#1E3266" opacity=".28"/><ellipse rx="240" ry="222" fill="#fff"/><ellipse rx="196" ry="180" fill="#EAF2F8"/>';

function food(d){
 const tops = (d.tops || []).map(t => `<g transform="translate(${t.x} ${t.y}) rotate(${t.r}) scale(${t.s})">${TOPSVG(t.k)}</g>`).join('');
 const b = d.baked;
 if(d.type === 'pizza'){
  return `<circle r="200" fill="${b ? '#D99544' : '#EBCB92'}"/><circle r="188" fill="${b ? '#EDB565' : '#F7E0B3'}"/>${d.sauce ? '<circle r="165" fill="#D9452E"/><circle r="150" fill="#E5573B"/>' : ''}${tops}`;
 }
 if(d.type === 'pancake'){
  let h = '';
  for(let i = 0; i < 3; i++){
   const y = 120 - i * 52;
   h += `<path d="M-190 ${y - 26}v26a190 82 0 0 0 380 0v-26z" fill="#F4CF8A"/><ellipse cy="${y - 26}" rx="190" ry="82" fill="#D98F3F"/><ellipse cy="${y - 29}" rx="172" ry="70" fill="#E6A552"/>`;
  }
  return h + tops;
 }
 const c = d.frost;
 let h = '<path d="M-118 30H118L88 200q-88 16-176 0z" fill="#4FB3C8"/><path d="M-78 34l14 170M-38 34l8 174M0 34v176M38 34l-8 174M78 34l-14 170" stroke="#2F8FA6" stroke-width="7"/>';
 h += b
  ? '<path d="M-134 36Q-140-62 0-66T134 36q-26 18-50 2-26 16-50 2-34 14-68 0-26 14-50-2-26 16-50-2z" fill="#D99A55"/><path d="M-96-4q14-34 60-42" stroke="#EDBd80" stroke-width="10" fill="none" stroke-linecap="round"/>'
  : '<ellipse cy="32" rx="118" ry="20" fill="#F9E3A9"/>';
 if(c){
  h += `<g fill="${c[0]}" stroke="${c[1]}" stroke-width="6"><path d="M-142 14Q-160-50-90-56H90Q160-50 142 14 100 40 60 18 20 42-20 18-90 42-142 14z"/><path d="M-104-44Q-118-104-54-108H60Q118-98 100-44 0-14-104-44z"/><path d="M-66-98Q-74-146-16-152-8-184 24-196 12-166 40-148 78-134 62-98 0-76-66-98z"/></g>`;
 }
 return h + tops;
}

const AREA = {
 pizza: { x: 0, y: 0, rx: 142, ry: 142 },
 pancake: { x: 0, y: -10, rx: 145, ry: 48 },
 cupcake: { x: 0, y: -55, rx: 92, ry: 75 }
};

const RECIPE = {
 pizza: { add: ['flour', 'water', 'oil'], mix: '#F2D9A6', steps: ['add', 'stir', 'roll', 'sauce', 'tops', 'oven', 'feed'], tops: ['cheese', 'tomato', 'mush', 'pepper', 'olive', 'basil'] },
 pancake: { add: ['flour', 'egg', 'milk'], mix: '#F8E2A6', steps: ['add', 'stir', 'flip', 'tops', 'feed'], tops: ['syrup', 'butter', 'straw', 'blue', 'banana', 'cream'] },
 cupcake: { add: ['flour', 'sugar', 'egg', 'butter'], mix: '#F9DF9B', steps: ['add', 'stir', 'oven', 'frost', 'tops', 'feed'], tops: ['sprink', 'cherry', 'star', 'heart', 'choc', 'straw'] }
};

const TOP_NAMES = {
 cheese: ['cheese', 'cheeses'],
 tomato: ['tomato', 'tomatoes'],
 mush: ['mushroom', 'mushrooms'],
 pepper: ['pepper', 'peppers'],
 olive: ['olive', 'olives'],
 basil: ['basil leaf', 'basil leaves'],
 syrup: ['syrup', 'syrups'],
 butter: ['butter pat', 'butter pats'],
 straw: ['strawberry', 'strawberries'],
 blue: ['blueberry', 'blueberries'],
 banana: ['banana slice', 'banana slices'],
 cream: ['cream swirl', 'cream swirls'],
 sprink: ['sprinkle', 'sprinkles'],
 cherry: ['cherry', 'cherries'],
 star: ['star', 'stars'],
 heart: ['heart', 'hearts'],
 choc: ['chocolate chip', 'chocolate chips']
};
const COUNT_WORDS = ['One!', 'Two!', 'Three!', 'Four!', 'Five!'];

const SPOTS = [[-62, -50], [62, -34], [-34, 64], [66, 68]];

const MENU = [
 ['pizza', { type: 'pizza', baked: 1, sauce: 1, tops: [['cheese', -60, -60], ['tomato', 60, -50], ['basil', 0, 10], ['mush', -70, 60], ['olive', 70, 60], ['cheese', 10, -110], ['pepper', 0, 100]].map(([k, x, y]) => ({ k, x, y, r: x / 3, s: 1 })) }],
 ['pancake', { type: 'pancake', tops: [['syrup', -50, 0], ['syrup', 40, 8], ['straw', -10, -30], ['blue', 70, -20]].map(([k, x, y]) => ({ k, x, y, r: 0, s: 1.1 })) }],
 ['cupcake', { type: 'cupcake', baked: 1, frost: ['#FF9EC0', '#EE7AA3'], tops: [['sprink', -60, -20], ['sprink', 50, -70], ['sprink', 40, -5], ['cherry', 12, -190]].map(([k, x, y]) => ({ k, x, y, r: 0, s: 1.05 })) }]
];

const GAME_DEFS = `
<pattern id="tile" width="90" height="90" patternUnits="userSpaceOnUse"><rect width="90" height="90" fill="#CBE6F4"/><path d="M0 0H90M0 0V90" stroke="#E4F3FA" stroke-width="5"/></pattern>
<clipPath id="sauceClip"><circle r="165"/></clipPath>
<clipPath id="bowlClip"><circle r="172"/></clipPath>`;

const CARD_ICON_SVG =
 `<g transform="translate(-48 24) rotate(-14) scale(.28)">${food(MENU[0][1])}</g>` +
 `<g transform="translate(52 28) rotate(12) scale(.26)">${food(MENU[1][1])}</g>` +
 `<g transform="translate(0 -6) scale(.38)">${food(MENU[2][1])}</g>`;

/* ===== Game instance state ===== */
let ctx = null;
let FOLK = null;
let face = null;
let custPos = 'side';
let dish = null;
let steps = null;
let si = 0;
let lastFace = 0;
let activeHintReset = null;

function mount(gameCtx){
 ctx = gameCtx;
 const { layers, view, setScreen, setBackdrop, setDefs, setNav, say, goDashboard, clearAll, drawPips, setTray, dragger, big, showOK, positionOK, burst, idle, later, tween, fly, G, put, rnd, pick, clamp, calm, ring } = ctx;
 const { stage, tray, fx, cust, hand } = layers;
 const { snd, tone } = Playroom.audio;
 const NS = Playroom.NS;

 FOLK = Playroom.characters.folk;
 face = FOLK[0];
 custPos = 'none';
 dish = null;
 steps = null;
 si = 0;
 lastFace = 0;

 setDefs(GAME_DEFS);
 setBackdrop((v, l) => {
  l.wall.innerHTML = `<rect x="${-v.W / 2}" y="${-v.cy}" width="${v.W}" height="${v.H}" fill="url(#tile)"/>`;
  l.counter.innerHTML =
   `<rect x="${-v.W / 2}" y="${v.LINE}" width="${v.W}" height="${v.H}" fill="#4566AE"/>` +
   `<rect x="${-v.W / 2}" y="${v.LINE}" width="${v.W}" height="24" fill="#7F9DDB"/>` +
   `<rect x="${-v.W / 2}" y="${v.ty - 76}" width="${v.W}" height="200" fill="#34508F"/>`;
  placeCust();
 });

 function placeCust(){
  if(custPos === 'none'){
   cust.innerHTML = '';
   return;
  }
  custPos === 'mid'
   ? put(cust, 0, view.LINE + 4, 1.1)
   : put(cust, -view.W / 2 + (view.W > view.H ? 235 : 165), view.LINE + 4, .85);
 }

 function drawCust(open){
  cust.innerHTML = face(open);
 }

 function chew(){
  drawCust(true);
  const b = cust.querySelector('.body');
  if(b) b.classList.add('chew');
  later(() => drawCust(false), 850);
 }

 const inBowl = () => RECIPE[dish.type].add.map((q, i) => `<g transform="translate(${SPOTS[i]})">${INBOWL[q]}</g>`).join('');

 /* Keeps track of pointer positions for drag steps that don't use dragger() */
 const localDrags = new Map();

 const STEP = {
  add(){
   stage.innerHTML = '';
   const b = G(stage, bowl('<g class="in"></g>'));
   const inn = b.querySelector('.in');
   const items = setTray(RECIPE[dish.type].add, { art: q => ART[q] });
   let left = items.length;
   const it = dragger({
    can: g => !g.used && !g.busy,
    art: q => ART[q],
    hit: p => Math.hypot(p.x, p.y) < 270,
    drop(g, p, f){
     g.used = true;
     g.setAttribute('opacity', '.28');
     const [x, y] = SPOTS[+g.dataset.i];
     fly(f, x, y, .7, p ? 160 : 420, () => {
      f.remove();
      snd.plop();
      G(inn, `<g class="pop">${INBOWL[g.key]}</g>`, x, y);
      burst(x, y, ['#fff', '#FFE2A0'], 8);
      if(!--left){
       snd.yay();
       later(next, 950);
      }
     });
    }
   });
   it.say = 'add';
   it.hint = () => {
    const g = items.find(x => !x.used);
    return g && [[g.p.x, view.ty], [0, 0]];
   };
   return it;
  },

  stir(){
   tray.innerHTML = '';
   const mix = RECIPE[dish.type].mix;
   stage.innerHTML = '';
   G(stage, bowl(`<g class="raw">${inBowl()}</g><g class="mix" opacity="0"><circle r="150" fill="${mix}"/><path d="M0 0q30-34 58 4 18 60-52 72-92 0-90-84 14-92 104-94" stroke="#fff" stroke-opacity=".6" stroke-width="13" fill="none" stroke-linecap="round"/></g>`));
   const raw = stage.querySelector('.raw');
   const mx = stage.querySelector('.mix');
   const sp = G(stage, '<rect x="-11" y="-250" width="22" height="240" rx="11" fill="#A9683A"/><ellipse rx="34" ry="44" fill="#C98550"/><ellipse cy="4" rx="22" ry="30" fill="#A9683A"/>', 60, 30, 1, 18);
   let sum = 0, ang = 0, done = false, sw = 0;
   const need = 3600;
   const at = p => {
    const d = Math.hypot(p.x, p.y);
    const m = d > 130 ? 130 / d : 1;
    put(sp, p.x * m, p.y * m, 1, 18);
   };
   return {
    say: 'stir',
    hint: () => ring(110),
    down(p, id){
     localDrags.set(id, { p });
     at(p);
    },
    move(p, id){
     const d = localDrags.get(id);
     if(!d || done) return;
     const s = Math.min(90, Math.hypot(p.x - d.p.x, p.y - d.p.y));
     d.p = p;
     at(p);
     sum += s;
     sw += s;
     ang += s * .32;
     if(sw > 230){
      sw = 0;
      snd.swish();
     }
     const u = clamp(sum / need, 0, 1);
     raw.setAttribute('transform', `rotate(${ang * .7}) scale(${1 - u * .45})`);
     raw.setAttribute('opacity', 1 - u);
     mx.setAttribute('opacity', Math.min(1, u * 1.3));
     mx.setAttribute('transform', `rotate(${ang})`);
     if(u >= 1){
      done = true;
      snd.yay();
      burst(0, 0);
      later(next, 900);
     }
    },
    up(p, id){
     localDrags.delete(id);
    }
   };
  },

  roll(){
   tray.innerHTML = '';
   stage.innerHTML = '';
   G(stage, board);
   const d = G(stage, '<ellipse class="o" fill="#E3C084"/><ellipse class="i" fill="#F7E0B3"/>');
   const pin = G(stage, '<rect x="-250" y="-14" width="500" height="28" rx="14" fill="#8A4F2A"/><rect x="-190" y="-34" width="380" height="68" rx="26" fill="#C98550"/><rect x="-170" y="-24" width="340" height="12" rx="6" fill="#E3AB78"/>', 0, -150);
   let u = 0, done = false, acc = 0, wob = 0;
   const draw = () => {
    const r = 92 + 108 * u;
    for(const [c, o] of [['.o', 0], ['.i', 12]]){
     const e = d.querySelector(c);
     e.setAttribute('rx', r - o + wob);
     e.setAttribute('ry', r - o - wob);
    }
   };
   draw();
   return {
    say: 'roll',
    hint: () => [[0, -120], [0, 130], [0, -120]],
    down(p, id){
     localDrags.set(id, { p });
    },
    move(p, id){
     const q = localDrags.get(id);
     if(!q || done) return;
     const s = Math.min(80, Math.hypot(p.x - q.p.x, p.y - q.p.y));
     q.p = p;
     put(pin, 0, clamp(p.y, -190, 190));
     u = Math.min(1, u + s / 2600);
     acc += s;
     wob = Math.sin(acc / 60) * 10 * (1 - u);
     if(acc % 260 < s) snd.swish();
     draw();
     if(u >= 1){
      done = true;
      wob = 0;
      draw();
      snd.yay();
      fly(pin, 0, -700, 1, 500);
      burst(0, 0);
      later(next, 1000);
     }
    },
    up(p, id){
     localDrags.delete(id);
    }
   };
  },

  sauce(){
   tray.innerHTML = '';
   stage.innerHTML = '';
   G(stage, board);
   const foodG = G(stage, food(dish));
   const s = G(stage, '<g clip-path="url(#sauceClip)"></g>').firstChild;
   const l = G(stage, '<rect x="-9" y="-230" width="18" height="215" rx="9" fill="#8B98A8"/><circle r="42" fill="#B9C4D0"/><circle r="32" fill="#D9452E"/>', 120, -120, 1, 25);
   const cells = [];
   for(let x = -140; x <= 140; x += 40){
    for(let y = -140; y <= 140; y += 40){
     if(Math.hypot(x, y) < 150) cells.push({ x, y });
    }
   }
   const total = cells.length;
   let done = false, c = 0;
   const dab = p => {
    if(done) return;
    put(l, p.x, p.y, 1, 25);
    if(Math.hypot(p.x, p.y) > 215) return;
    const n = document.createElementNS(NS, 'circle');
    n.setAttribute('cx', p.x);
    n.setAttribute('cy', p.y);
    n.setAttribute('r', 54);
    n.setAttribute('fill', '#E5573B');
    s.appendChild(n);
    if(++c % 9 === 1) snd.swish();
    for(let i = cells.length; i--;){
     if(Math.hypot(cells[i].x - p.x, cells[i].y - p.y) < 62) cells.splice(i, 1);
    }
    if(cells.length <= total * .12){
     done = true;
     dish.sauce = true;
     foodG.innerHTML = food(dish);
     s.innerHTML = '';
     snd.yay();
     fly(l, 500, -600, 1, 500);
     burst(0, 0);
     later(next, 900);
    }
   };
   return {
    say: 'sauce',
    hint: () => [[-110, -90], [110, -50], [-110, 0], [110, 50], [-90, 100]],
    down(p, id){
     localDrags.set(id, { p });
     dab(p);
    },
    move(p, id){
     const q = localDrags.get(id);
     if(!q) return;
     const D = Math.hypot(p.x - q.p.x, p.y - q.p.y);
     if(D < 14) return;
     const n = Math.min(8, Math.ceil(D / 40));
     for(let i = 1; i <= n; i++){
      dab({ x: q.p.x + (p.x - q.p.x) * i / n, y: q.p.y + (p.y - q.p.y) * i / n });
     }
     q.p = p;
    },
    up(p, id){
     localDrags.delete(id);
    }
   };
  },

  flip(){
   tray.innerHTML = '';
   stage.innerHTML = '';
   G(stage, '<rect x="160" y="-26" width="230" height="52" rx="26" fill="#22304F"/><ellipse cy="18" rx="222" ry="216" fill="#1E3266" opacity=".35"/><circle r="214" fill="#39435C"/><circle r="188" fill="#535F7D"/>');
   const pl = G(tray, '<ellipse rx="150" ry="52" fill="#fff"/><ellipse rx="118" ry="36" fill="#EAF2F8"/><g class="st"></g>', 0, 8);
   let n = 0, state = '', c;
   const bub = Array.from({ length: 9 }, (_, i) => `<circle cx="${Math.cos(i * 2.4) * (25 + i * 11)}" cy="${Math.sin(i * 2.4) * (25 + i * 11)}" r="${7 + i % 3 * 3}" fill="#DDBB74"/>`).join('');
   const pour = () => {
    state = 'pour';
    c = G(stage, `<circle r="150" fill="#F8E2A6"/><circle r="138" fill="#FBEBBD"/><g class="b" opacity="0">${bub}</g>`, 0, 0, .05);
    snd.sizzle();
    fly(c, 0, 0, 1, 700, () => {
     tween(700, u => c.querySelector('.b').setAttribute('opacity', u), () => {
      state = 'ready';
      idle();
     });
    });
   };
   later(pour, 300);
   return {
    say: 'flip',
    hint: () => state === 'ready' ? [[0, 0]] : null,
    down(p){
     if(state !== 'ready' || Math.hypot(p.x, p.y) > 230) return;
     state = 'fly';
     tone(300, .35, 'sine', .25, 0, 900);
     let sw = false;
     tween(650, (e, u) => {
      const q = Math.abs(Math.cos(u * Math.PI));
      if(u > .5 && !sw){
       sw = true;
       c.innerHTML = '<circle r="150" fill="#C98035"/><circle r="136" fill="#E6A552"/><circle r="92" fill="#D9933F" opacity=".5"/>';
      }
      c.setAttribute('transform', `translate(0 ${-150 * Math.sin(u * Math.PI)}) scale(1 ${Math.max(.05, q)})`);
     }, () => {
      put(c, 0, 0);
      snd.sizzle();
      burst(0, 0, ['#FFE2A0', '#fff'], 8);
      later(() => fly(c, 0, view.ty - 10 - n * 18, .6, 420, () => {
       c.remove();
       snd.plop();
       G(pl.querySelector('.st'), '<path d="M-88-14v14a88 28 0 0 0 176 0v-14z" fill="#F4CF8A"/><ellipse cy="-14" rx="88" ry="28" fill="#E6A552"/>', 0, -n * 18);
       if(++n < 3) pour();
       else {
        state = 'end';
        snd.yay();
        later(next, 900);
       }
      }), 450);
     });
    }
   };
  },

  frost(){
   const COL = {
    pink: ['#FF9EC0', '#EE7AA3'],
    white: ['#FFFDF6', '#E3DCC9'],
    choc: ['#9A623C', '#7A4928'],
    mint: ['#9FE3C6', '#6CC4A0'],
    sky: ['#A9CBFF', '#7FA8EA'],
    lemon: ['#FFE887', '#EBC94C']
   };
   stage.innerHTML = '';
   G(stage, plate, 0, 0);
   const f = G(stage, food(dish));
   const items = setTray(Object.keys(COL), {
    art: q => `<path d="M-32-34Q0-50 32-34L10 26h-20z" fill="${COL[q][0]}" stroke="${COL[q][1]}" stroke-width="5" stroke-linejoin="round"/><path d="M-10 26h20l-4 18H-6z" fill="#8B98A8"/>`
   });
   return {
    say: 'frost',
    hint: () => dish.frost ? [[view.W / 2 - 82, view.ty - 165]] : [[items[2].p.x, view.ty]],
    layout: () => positionOK(),
    down(p, id, t){
     const g = t.closest('#tray>g');
     if(!g) return;
     dish.frost = COL[g.key];
     snd.plop();
     f.innerHTML = `<g class="pop">${food(dish)}</g>`;
     burst(0, -80, COL[g.key], 10);
     showOK(next);
    }
   };
  },

  tops(){
   stage.innerHTML = '';
   const A = AREA[dish.type];
   G(stage, dish.type === 'pizza' ? board : plate);
   const f = G(stage, food(dish));
   dish.tops = [];

   /* Build a gentle 2-topping spoken counting order for Bear/Bunny/Frog */
   const custList = Playroom.characters.list || [];
   const custObj = custList[lastFace] || { name: 'Bear' };
   const custName = custObj.name || 'Bear';
   const pool = RECIPE[dish.type].tops.slice().sort(() => Math.random() - .5);
   const order = [
    { key: pool[0], need: Math.random() < .5 ? 2 : 3, got: 0 },
    { key: pool[1], need: Math.random() < .5 ? 2 : 3, got: 0 }
   ];
   let orderComplete = false;
   const reqPhrase = r => `${r.need} ${(TOP_NAMES[r.key] && TOP_NAMES[r.key][r.need === 1 ? 0 : 1]) || r.key}`;
   const orderText = `${custName} wants ${reqPhrase(order[0])} and ${reqPhrase(order[1])}!`;
   const orderG = G(stage, '');
   const speakOrder = () => {
    if(Playroom.audio && Playroom.audio.sayText) Playroom.audio.sayText(orderText, true);
    else say('tops', true);
   };
   const renderOrder = () => {
    const bx = view.W >= 860 ? 225 : 0;
    const by = -view.cy + (view.W >= 860 ? 112 : 128);
    const w = 236, h = 76;
    const itemsHtml = order.map((r, i) => {
     const ix = i === 0 ? -56 : 56;
     const done = r.got >= r.need;
     return `<g transform="translate(${ix} 0)">
      <circle cx="-18" r="22" fill="${done ? '#DFF5E3' : '#FFF4D6'}" stroke="${done ? '#3FA34D' : '#E8B84B'}" stroke-width="2.5"/>
      <g transform="translate(-18 0) scale(.42)">${TOPSVG(r.key)}</g>
      ${done
       ? `<circle cx="19" cy="0" r="15" fill="#3FA34D"/><path d="M12 0l5 5 9-10" stroke="#fff" stroke-width="3.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`
       : `<text x="19" y="7" text-anchor="middle" font-size="18" font-weight="900" fill="#34508F" style="font-family:inherit">${r.got}/${r.need}</text>`}
     </g>`;
    }).join('');
    orderG.innerHTML =
     `<g style="cursor:pointer">
      <rect x="${-w / 2}" y="${-h / 2 + 4}" width="${w}" height="${h}" rx="38" fill="#1E3266" opacity=".24"/>
      <rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="38" fill="#FFFDF5" stroke="${orderComplete ? '#3FA34D' : '#FFCF33'}" stroke-width="4.5"/>
      <line x1="0" y1="-22" x2="0" y2="22" stroke="#E5DEC9" stroke-width="2.5"/>
      ${itemsHtml}
      ${orderComplete ? `<g transform="translate(${w / 2 - 14} ${-h / 2 + 12}) scale(.42)">${ART.star}</g>` : ''}
     </g>`;
    put(orderG, bx, by);
    orderG.btnRepeat = true;
    orderG.btn = speakOrder;
   };
   const popCount = (x, y, n) => {
    const cg = G(fx, `<g pointer-events="none"><circle r="24" fill="#FFCF33" stroke="#fff" stroke-width="3.5"/><text y="9" text-anchor="middle" font-size="25" font-weight="900" fill="#34508F" style="font-family:inherit">${n}</text></g>`, x, y, .5);
    cg.setAttribute('pointer-events', 'none');
    tween(760, u => {
     put(cg, x, y - u * 52, u < .25 ? .5 + u * 2.4 : 1.1 - u * .25);
     cg.setAttribute('opacity', (1 - u * u).toFixed(2));
    }, () => cg.remove());
   };
   renderOrder();
   later(speakOrder, 350);

   const items = setTray(RECIPE[dish.type].tops, { art: TOPSVG });
   const S = dish.type === 'pizza' ? .95 : dish.type === 'pancake' ? .85 : .75;
   const it = dragger({
    can: () => true,
    art: TOPSVG,
    hit: p => Math.hypot((p.x - A.x) / (A.rx + 75), (p.y - A.y) / (A.ry + 75)) < 1,
    drop(g, p, q){
     if(!p){
      const a = rnd(0, 6.283);
      const r = Math.sqrt(Math.random());
      p = { x: A.x + Math.cos(a) * r * A.rx, y: A.y + Math.sin(a) * r * A.ry };
     }else{
      const D = Math.hypot((p.x - A.x) / A.rx, (p.y - A.y) / A.ry);
      if(D > 1) p = { x: A.x + (p.x - A.x) / D, y: A.y + (p.y - A.y) / D };
     }
     const r = /syrup|cream|cherry|butter/.test(g.key) ? 0 : rnd(-35, 35);
     fly(q, p.x, p.y, S, q.p.y > view.ty - 90 ? 330 : 100, () => {
      q.remove();
      dish.tops.push({ k: g.key, x: p.x, y: p.y, r, s: S });
      if(dish.tops.length > 80) dish.tops.shift();
      f.innerHTML = food(dish);
      snd.plop();
      burst(p.x, p.y, undefined, 6);

      /* Check spoken counting order progress (free silly toppings always allowed!) */
      const req = order.find(o => o.key === g.key && o.got < o.need);
      if(req){
       req.got++;
       popCount(p.x, p.y - 24, req.got);
       const cw = COUNT_WORDS[req.got - 1] || (req.got + '!');
       if(Playroom.audio && Playroom.audio.sayText) Playroom.audio.sayText(cw, true);
       renderOrder();
       if(!orderComplete && order.every(o => o.got >= o.need)){
        orderComplete = true;
        dish.orderStar = true;
        renderOrder();
        snd.yay();
        chew();
        burst(orderG.p.x, orderG.p.y, ['#FFCF33', '#3FA34D', '#F0507E', '#fff'], 14);
        if(Playroom.progress){
         Playroom.progress.unlock('kitchen:chef_order');
         Playroom.progress.unlock('kitchen:' + dish.type, { orderStar: true });
        }
        later(() => {
         if(Playroom.audio && Playroom.audio.sayText){
          Playroom.audio.sayText('Yay! You earned a Chef Star! Add more toppings or tap green!', true);
         }
        }, 420);
       }
      }
      showOK(() => {
       snd.yay();
       next();
      });
     });
    }
   });
   it.say = null;
   it.layout = () => { positionOK(); renderOrder(); };
   it.hint = () => dish.tops.length ? [[view.W / 2 - 82, view.ty - 165]] : [[items[1].p.x, view.ty], [A.x, A.y]];
   return it;
  },

  oven(){
   tray.innerHTML = '';
   stage.innerHTML = '';
   const o = G(stage, `<rect x="-250" y="-206" width="500" height="478" rx="40" fill="#1E3266" opacity=".3"/><rect x="-250" y="-222" width="500" height="478" rx="40" fill="#E5533D"/><rect x="-250" y="-222" width="500" height="92" rx="40" fill="#F47A5B"/>
    <circle cx="-180" cy="-176" r="24" fill="#fff"/><circle cx="-112" cy="-176" r="24" fill="#fff"/><path d="M-180-194v18M-112-194v18" stroke="#34508F" stroke-width="7" stroke-linecap="round"/>
    <circle cx="180" cy="-176" r="32" fill="#FFF1D0"/><circle class="t" cx="180" cy="-176" r="24" fill="none" stroke="#3FA34D" stroke-width="13" stroke-dasharray="0 200" transform="rotate(-90 180 -176)"/>
    <rect x="-150" y="-112" width="300" height="20" rx="10" fill="#fff"/><rect class="w" x="-206" y="-78" width="412" height="300" rx="30" fill="#2C2740"/><path d="M-196 176H196" stroke="#8B98A8" stroke-width="9"/><g class="f"></g>`);
   const w = o.querySelector('.w');
   const box = o.querySelector('.f');
   const t = o.querySelector('.t');
   const flat = dish.type === 'pizza';
   const show = () => {
    box.innerHTML = flat
     ? `<g transform="translate(0 112) scale(.88 .33)">${food(dish)}</g>`
     : `<g transform="translate(0 58) scale(.58)">${food(dish)}</g>`;
   };
   show();
   let on = false;
   return {
    say: 'oven',
    hint: () => on ? null : [[0, 70]],
    down(p){
     if(on || Math.abs(p.x) > 260 || Math.abs(p.y) > 270) return;
     on = true;
     snd.pop();
     tone(200, .4, 'triangle', .2, 0, 420);
     say('wait');
     let tick = 0, b = false;
     tween(5200, (e, u) => {
      t.setAttribute('stroke-dasharray', `${u * 151} 200`);
      const g = .75 + .25 * Math.sin(u * 40);
      w.setAttribute('fill', `rgb(${90 + 165 * g * Math.min(1, u * 5) | 0},${50 + 85 * g | 0},50)`);
      if(u * 10 > tick){
       tick++;
       tone(900, .05, 'square', .03);
      }
      if(u > .6 && !b){
       b = true;
       dish.baked = true;
       show();
      }
      if(!calm) o.firstChild.parentNode.setAttribute('transform', `rotate(${Math.sin(u * 70) * .5})`);
     }, () => {
      snd.ding();
      say('ready');
      burst(0, 60);
      later(next, 1700);
     });
    }
   };
  },

  feed(){
   tray.innerHTML = '';
   stage.innerHTML = '';
   custPos = 'mid';
   placeCust();
   drawCust(false);
   const y0 = dish.type === 'pizza' ? 150 : 140;
   G(stage, plate, 0, y0, .82);
   const f = G(stage, `<mask id="bite" maskUnits="userSpaceOnUse" x="-300" y="-300" width="600" height="600"><rect x="-300" y="-300" width="600" height="600" fill="#fff"/><g class="b"></g></mask><g mask="url(#bite)">${food(dish)}</g>`, 0, y0, .72);
   const b = f.querySelector('.b');
   const B = [[130, -130], [-130, -130], [-140, 110], [140, 110], [0, 0]];
   let n = 0, busy = false;
   return {
    say: 'feed',
    hint: () => n < 5 ? [[0, y0]] : null,
    down(){
     if(busy || n >= 5) return;
     busy = true;
     const [x, y] = B[n++];
     snd.munch();
     chew();
     let h = '';
     for(let i = 0; i < 9; i++){
      const a = i / 9 * 6.283;
      h += `<circle cx="${x + Math.cos(a) * 95}" cy="${y + Math.sin(a) * 95}" r="48"/>`;
     }
     G(b, `<g fill="#000"><circle cx="${x}" cy="${y}" r="112"/>${h}</g>`);
     const c = G(fx, '<circle r="14" fill="#E6A552"/><circle cx="22" cy="10" r="9" fill="#F4CF8A"/><circle cx="-18" cy="12" r="10" fill="#D98F3F"/>', x * .6, y0 + y * .6);
     c.setAttribute('pointer-events', 'none');
     fly(c, 0, view.LINE - 45, .4, 380, () => c.remove());
     later(() => {
      busy = false;
      if(n >= 5){
       f.remove();
       finish(y0);
      }
     }, n >= 5 ? 700 : 520);
    }
   };
  }
 };

 function finish(y0){
  hand.innerHTML = '';
  if(activeHintReset) activeHintReset();
  if(Playroom.progress && dish && dish.type) Playroom.progress.unlock('kitchen:' + dish.type);
  say('yum');
  snd.yay();
  drawCust(true);
  later(() => drawCust(false), 1500);
  const col = ['#F0507E', '#FFCF33', '#6CBF5B', '#fff'];
  if(!calm){
   for(let i = 0; i < 34; i++){
    const g = G(fx, pick([ART.heart, ART.star, `<circle r="22" fill="${pick(col)}"/>`]), rnd(-view.W / 2, view.W / 2), -view.cy - 60, rnd(.4, .9), rnd(-40, 40));
    const x = g.p.x;
    g.setAttribute('pointer-events', 'none');
    later(() => {
     const y = g.p.y;
     tween(rnd(1800, 3200), (e, u) => put(g, x + Math.sin(u * 9 + i) * 26, y + (view.H + 140) * u, g.p.s, u * 200), () => g.remove());
    }, i * 45);
   }
  }
  later(() => {
   const t = dish.type;
   big('<circle cy="6" r="82" fill="#1E3266" opacity=".4"/><circle r="82" fill="#3FA34D"/><path d="M34-22A42 42 0 1 0 42 8" stroke="#fff" stroke-width="14" fill="none" stroke-linecap="round"/><path d="M44-48v32H12z" fill="#fff"/>', -105, y0, () => start(t));
   big('<circle cy="6" r="82" fill="#1E3266" opacity=".4"/><circle r="82" fill="#F7B32B"/><path d="M-46 4L0-40 46 4" fill="none" stroke="#fff" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"/><path d="M-32 4v40h64V4L0-26z" fill="#fff"/>', 105, y0, goHome);
  }, 1500);
 }

 function run(){
  clearAll();
  localDrags.clear();
  setScreen(null);
  const stepScreen = STEP[steps[si]]();
  activeHintReset = () => { stepScreen.hint = null; };
  setScreen(stepScreen);
  drawPips(steps, si);
  if(stepScreen.say) say(stepScreen.say);
  idle();
 }

 function next(){
  si++;
  run();
 }

 function start(type){
  dish = { type, tops: [] };
  steps = RECIPE[type].steps;
  si = 0;
  lastFace = (lastFace + 1) % FOLK.length;
  face = FOLK[lastFace];
  custPos = 'side';
  placeCust();
  drawCust(false);
  setNav('home', goHome);
  run();
 }

 function goHome(){
  clearAll();
  localDrags.clear();
  steps = null;
  custPos = 'none';
  placeCust();
  tray.innerHTML = '';
  setNav('dashboard', goDashboard);
  let dishCards = [];
  const draw = () => {
   stage.innerHTML = '';
   dishCards = [];
   const row = view.W >= 940;
   G(stage, `<text text-anchor="middle" font-size="${row ? 84 : 78}" font-weight="800" fill="#34508F" style="font-family:inherit">Little Kitchen</text>`, 0, -view.cy + (row ? 128 : view.k < .7 ? 250 : 150));
   MENU.forEach(([t, d], i) => {
    const x = row ? (i - 1) * Math.min(330, view.W / 3.25) : [-190, 190, 0][i];
    const y = row ? 50 : [-20, -20, 320][i];
    const g = G(stage, `<circle r="150" cy="12" fill="#1E3266" opacity=".35"/><circle r="150" fill="#fff"/><circle r="132" fill="${['#FFD9CF', '#FFEBB8', '#CFF0E4'][i]}"/><g class="bob" style="animation-delay:${-i * .5}s"><g transform="translate(0 ${[0, 8, 2][i]}) scale(${[.54, .54, .5][i]})">${food(d)}</g></g>`, x, y);
    g.style.cursor = 'pointer';
    g.btn = () => start(t);
    dishCards.push(g);
   });
  };
  setScreen({
   say: 'home',
   down(){},
   layout: draw,
   hint: () => {
    const g = dishCards[1] || dishCards[0];
    return g ? [[g.p.x, g.p.y + 30]] : null;
   }
  });
  draw();
  drawPips(null, 0);
  say('home');
  idle();
 }

 goHome();
}

function unmount(){
 ctx = null;
 dish = null;
 steps = null;
 activeHintReset = null;
}

function miniChefHatSvg(){
 return `<g>
  <circle cx="-12" cy="-12" r="11" fill="#fff" stroke="#C98A32" stroke-width="2"/>
  <circle cx="12" cy="-12" r="11" fill="#fff" stroke="#C98A32" stroke-width="2"/>
  <circle cx="0" cy="-18" r="13" fill="#fff" stroke="#C98A32" stroke-width="2"/>
  <rect x="-17" y="-8" width="34" height="16" rx="4" fill="#fff" stroke="#C98A32" stroke-width="2"/>
  <rect x="-17" y="4" width="34" height="5" rx="2" fill="#FFCF33"/>
 </g>`;
}

function miniDishSvg(id){
 if(id === 'pizza'){
  return `<circle r="34" fill="#EBCB92" stroke="#C98A32" stroke-width="3"/><circle r="27" fill="#E5573B"/><circle r="22" fill="#FFD65C" opacity=".9"/>` +
   `<circle cx="-9" cy="-6" r="5" fill="#C93B2B"/><circle cx="10" cy="-4" r="5" fill="#C93B2B"/><circle cx="0" cy="10" r="5" fill="#C93B2B"/>`;
 }
 if(id === 'pancake'){
  return `<ellipse cy="14" rx="30" ry="12" fill="#D98F3F"/><ellipse cy="6" rx="30" ry="12" fill="#E6A552"/><ellipse cy="-3" rx="30" ry="12" fill="#F4CF8A"/>` +
   `<ellipse cy="-5" rx="22" ry="8" fill="#B4601B"/><rect x="-7" y="-12" width="14" height="9" rx="2" fill="#FFE875"/>`;
 }
 return `<path d="M-20 4h40l-6 26h-28z" fill="#F092B2" stroke="#C95A7E" stroke-width="2.5"/>` +
  `<path d="M-24 4Q-24 -22 0 -22T24 4Z" fill="#FFF0F5" stroke="#E0A5BC" stroke-width="2.5"/>` +
  `<circle cy="-24" r="7" fill="#D81F3F"/>`;
}

/* ===== Treasure Box keepsakes. icon() is drawn around 0,0 within about 38 units ===== */
const TREASURES = [
 { key: 'kitchen:pizza', label: 'PIZZA', bg: '#FFD9CF', icon: () => miniDishSvg('pizza'), corner: { size: 12 } },
 { key: 'kitchen:pancake', label: 'PANCAKES', bg: '#FFEBB8', icon: () => miniDishSvg('pancake'), corner: { size: 12 } },
 { key: 'kitchen:cupcake', label: 'CUPCAKE', bg: '#CFF0E4', icon: () => miniDishSvg('cupcake'), corner: { size: 12 } },
 { key: 'kitchen:chef_order', label: 'CHEF STAR', bg: '#FFE8A3', icon: miniChefHatSvg, iconScale: 1.15 }
];
const HUB_LINES = {
 star_chef: 'Yum! A super chef star!',
 star_order: 'Super Chef! You counted the toppings perfectly!'
};

/* ===== Jokes & cheers for this game (voice clips: rw:<id>_q, rw:<id>_a, rw:<id>) ===== */
const REWARDS = {
 theme: 'kitchen',
 jokes: [
  { id: 'j_kitchen_1', char: 'bear',
   setup: 'Why did the cookie go to the doctor?',
   punchline: 'Because it was feeling crummy!' },
  { id: 'j_kitchen_2', char: 'bunny',
   setup: 'Why did the banana put on sunscreen?',
   punchline: 'So it would not peel!' }
 ],
 cheers: [
  { id: 'c_kitchen_1', char: 'bear',
   text: 'You counted and cooked with so much care! Bear, Bunny, and Frog love your kitchen teamwork!' }
 ]
};

Playroom.register({
 id: 'little-kitchen',
 title: 'Little Kitchen',
 bg: '#CBE6F4',
 themeColor: '#CBE6F4',
 cardBg: '#CBE6F4',
 cardAccent: '#4566AE',
 ageGroup: '2-4',
 ageLabel: '2–4',
 ageMin: 2,
 iconSvg: CARD_ICON_SVG,
 voicePrefix: '',
 lines: LINES,
 hubLines: HUB_LINES,
 save: { prefix: 'kitchen:' },
 treasures: TREASURES,
 rewards: REWARDS,
 mount,
 unmount
});
})();
