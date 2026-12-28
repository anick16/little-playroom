/* Mission tracks: five stages that open one at a time. Used by Space Explorer and Ocean Dive.
   A game gives its stages and reports what the child does; this draws the track and the clue bar. */
(function(){
'use strict';

const Playroom = window.Playroom = window.Playroom || {};

/* Saved inside the game's own state as state.track */
function cleanTrack(t){
 const out = { done: {}, gold: {} };
 for(const key of ['done', 'gold']){
  if(t && t[key] && typeof t[key] === 'object') for(const id of Object.keys(t[key])) if(t[key][id]) out[key][id] = true;
 }
 return out;
}

const pick = (list, n) => list.slice().sort(() => Math.random() - .5).slice(0, n);

const star = (r, fill, stroke = '#C98A00', sw = 2.5) => `<path d="M0 ${-r}L${r * .29} ${-r * .39} ${r * .95} ${-r * .31} ${r * .47} ${r * .15} ${r * .59} ${r * .81} 0 ${r * .48} ${-r * .59} ${r * .81} ${-r * .47} ${r * .15} ${-r * .95} ${-r * .31} ${-r * .29} ${-r * .39}Z" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round"/>`;
const txt = (s, size, fill, y = 0) => `<text y="${y}" text-anchor="middle" font-size="${size}" font-weight="900" fill="${fill}" style="font-family:inherit">${s}</text>`;

/* game: { title, stages:[{id,name,glowAfter,make()}], icon(step, r), words(), getTrack(), save(), ctx() } */
function create(game){
 let run = null; // the stage being played

 const track = () => game.getTrack();
 const isOpen = i => i === 0 || !!track().done[game.stages[i - 1].id] || !!track().done[game.stages[i].id];
 const step = () => run ? run.steps[run.i] : null;
 const revealed = () => !!run && (run.stage.glowAfter === 0 || run.misses >= run.stage.glowAfter);

 function start(i){
  if(!game.stages[i] || !isOpen(i)) return false;
  const stage = game.stages[i];
  run = { stage, steps: stage.make(), i: 0, count: 0, misses: 0, mistakes: 0 };
  return true;
 }
 function stop(){ run = null; }
 function sayStep(){
  const s = step();
  if(s) game.ctx().say(s.line);
 }
 /* A wrong guess: after a couple, the answer shows */
 function miss(){
  if(!run) return;
  run.misses++;
  run.mistakes++;
 }

 /* The child did something. Returns 'no' (not this step), 'count', 'step' or 'stage' */
 function event(kind, id, amount = 1){
  const s = step();
  if(!s || s.kind !== kind || s.target !== id) return 'no';
  run.count += amount;
  if(run.count < (s.n || 1)) return 'count';
  run.i++;
  run.count = 0;
  run.misses = 0;
  if(run.i < run.steps.length) return 'step';
  const sid = run.stage.id;
  track().done[sid] = true;
  if(!run.mistakes) track().gold[sid] = true;
  api.last = { name: run.stage.name, gold: !run.mistakes };
  run = null;
  game.save();
  return 'stage';
 }

 /* The clue bar, in place of the everyday mission. low: under a planet's own title */
 function bar(layer, v, low){
  const s = step();
  if(!s) return null;
  const wide = v.W >= 860;
  const w = wide ? Math.min(560, v.W - 260) : Math.min(470, v.W - 190);
  const phone = v.k < .7; // the corner buttons reach further down on a phone screen
  const y = -v.cy + (low ? (wide ? 176 : phone ? 300 : 190) : (wide ? 50 : phone ? 222 : 92));
  const words = game.words();
  const icon = revealed() ? game.icon(s, 22) : txt('?', 34, '#FFF9E6', 12);
  const dots = run.steps.map((_, i) => `<circle cx="${(i - (run.steps.length - 1) / 2) * 20}" r="6.5" fill="${i < run.i ? '#3FA34D' : i === run.i ? '#F0A500' : '#C9D2EA'}"/>`).join('');
  const label = s.n > 1 ? `${s.text} ${run.count}/${s.n}` : s.text;
  const fs = Math.min(wide ? 22 : 19, (w - 130) / (label.length * .62));
  return game.ctx().G(layer, `<g>
   <rect x="${-w / 2}" y="-34" width="${w}" height="76" rx="34" fill="#0D1438" opacity=".35"/>
   <g data-act="questSpeak" style="cursor:pointer">
    <rect x="${-w / 2}" y="-38" width="${w}" height="76" rx="34" fill="#FFF9E6" stroke="#FFCF33" stroke-width="5"/>
    <circle cx="${-w / 2 + 40}" r="29" fill="#23316B"/>
    <g transform="translate(${-w / 2 + 40} 0)">${icon}</g>
    <g transform="translate(4 -5)">${words ? txt(label, fs, '#1C2858') : star(15, '#FFCF33')}</g>
    <g transform="translate(4 20)">${dots}</g>
   </g>
   <g data-act="questStop" transform="translate(${w / 2 - 34} 0)" style="cursor:pointer" aria-label="stop mission">
    <circle r="24" fill="#8FA0CC" stroke="#fff" stroke-width="3"/><path d="M-8-8L8 8M8-8L-8 8" stroke="#fff" stroke-width="5" stroke-linecap="round"/>
   </g>
  </g>`, 0, y);
 }

 /* The round button that opens the track */
 function button(layer, x, y){
  return game.ctx().G(layer, `<g data-act="questOpen" style="cursor:pointer" aria-label="missions">
   <circle cy="4" r="40" fill="#0B1233" opacity=".4"/>
   <circle r="40" fill="#FFF9E6" stroke="#FFCF33" stroke-width="5"/>
   <path d="M-12 20V-20" stroke="#34508F" stroke-width="6" stroke-linecap="round"/><path d="M-10-20H20L12-9 20 2H-10Z" fill="#E5432D" stroke="#34508F" stroke-width="3" stroke-linejoin="round"/>
  </g>`, x, y);
 }

 /* The track screen. onStart() and onBack() are the game's ways back to play */
 function show(onStart, onBack){
  const ctx = game.ctx();
  run = null;
  function draw(){
   const v = ctx.view;
   const layer = ctx.layers.stage;
   layer.innerHTML = '';
   const bottom = v.H - v.cy, safeTop = -v.cy + (v.W >= 860 ? 60 : v.k < .7 ? 200 : 110);
   ctx.G(layer, `<rect x="${-v.W / 2 - 4}" y="${-v.cy - 4}" width="${v.W + 8}" height="${v.H + 8}" fill="#141C46"/>`);
   ctx.G(layer, txt(game.title, v.W >= 860 ? 44 : 38, '#FFF8DC'), 0, safeTop);
   const top = safeTop + 40, space = bottom - 130 - top;
   const cols = v.W >= 860 ? 5 : 2, rows = Math.ceil(game.stages.length / cols);
   const cw = Math.min(220, (v.W - 30 - (cols - 1) * 14) / cols), ch = Math.min(250, (space - (rows - 1) * 14) / rows);
   const firstY = top + (space - rows * ch - (rows - 1) * 14) / 2 + ch / 2;
   game.stages.forEach((st, i) => {
    const row = Math.floor(i / cols), inRow = Math.min(cols, game.stages.length - row * cols);
    const x = (i % cols - (inRow - 1) / 2) * (cw + 14), y = firstY + row * (ch + 14);
    const open = isOpen(i), done = !!track().done[st.id], gold = !!track().gold[st.id];
    ctx.G(layer, `<g data-act="questStage" data-i="${i}" style="cursor:pointer" aria-label="${st.name}${open ? '' : ' (locked)'}">
     <rect x="${-cw / 2}" y="${-ch / 2}" width="${cw}" height="${ch}" rx="22" fill="${open ? '#FFF9E6' : '#3A467C'}" stroke="${open && !done ? '#FFCF33' : '#6A83C2'}" stroke-width="${open && !done ? 8 : 4}"/>
     <g transform="translate(0 ${-ch * .22})"><circle r="${Math.min(34, ch * .2)}" fill="${open ? '#23316B' : '#232C5A'}"/>${open ? txt(i + 1, Math.min(32, ch * .19), '#FFF8DC', Math.min(11, ch * .07)) : '<path d="M-10 0V-7a10 10 0 0 1 20 0V0" fill="none" stroke="#C5CBE3" stroke-width="5"/><rect x="-15" y="-2" width="30" height="22" rx="5" fill="#FFCF33"/>'}</g>
     <g transform="translate(0 ${ch * .1})">${txt(st.name, Math.min(22, (cw - 16) / (st.name.length * .64)), open ? '#1C2858' : '#C5CBE3')}</g>
     <g transform="translate(0 ${ch * .31})">${gold ? star(Math.min(22, ch * .13), '#FFCF33') : done ? star(Math.min(22, ch * .13), '#D5DCE8') : ''}</g>
    </g>`, x, y);
   });
   ctx.G(layer, `<g data-act="questBack" style="cursor:pointer" aria-label="back to play"><rect x="-90" y="-32" width="180" height="64" rx="32" fill="#3FA34D" stroke="#fff" stroke-width="5"/>${txt('BACK', 28, '#fff', 10)}</g>`, 0, bottom - 72);
  }
  draw();
  ctx.setScreen({
   say: 'q_pick',
   layout: draw,
   hint: () => null,
   down(p, id, target){
    let el = target;
    while(el && !(el.getAttribute && el.getAttribute('data-act'))) el = el.parentNode;
    const act = el && el.getAttribute('data-act');
    if(act === 'questBack'){ Playroom.audio && Playroom.audio.snd && Playroom.audio.snd.pop(); onBack(); }
    else if(act === 'questStage'){
     if(start(+el.getAttribute('data-i'))){ Playroom.audio && Playroom.audio.snd && Playroom.audio.snd.pop(); onStart(); }
     else ctx.say('q_locked');
    }
   }
  });
  ctx.say('q_pick');
  ctx.idle();
 }

 const api = { start, stop, step, event, miss, revealed, sayStep, bar, button, show, last: null, active: () => !!run };
 return api;
}

/* Mission track keepsake medallion: ribbon, flag crest, and one mini star per stage */
function badgeSvg(r, meta, accent = '#4B6BD6'){
 const states = Array.isArray(meta && meta.states) && meta.states.length ? meta.states : [0, 0, 0, 0, 0];
 const allDone = states.every(s => s > 0);
 const allGold = states.every(s => s === 2);
 const stars = states.map((st, i) => {
  const cx = (i - (states.length - 1) / 2) * 14.5;
  const fill = st === 2 ? '#FFCF33' : st === 1 ? '#D5DCE8' : '#7E8CB8';
  const stroke = st === 2 ? '#C98A00' : st === 1 ? '#7E8CB8' : '#52608C';
  return `<g transform="translate(${cx.toFixed(1)} 29)">${star(6.2, fill, stroke, 1.4)}</g>`;
 }).join('');
 return `<g transform="scale(${(r / 38).toFixed(2)})">
  <path d="M-12 10L-21 33L-10 27L-3 33L0 15Z" fill="#E5432D" stroke="#9B2316" stroke-width="2" stroke-linejoin="round"/>
  <path d="M12 10L21 33L10 27L3 33L0 15Z" fill="#E5432D" stroke="#9B2316" stroke-width="2" stroke-linejoin="round"/>
  <circle cy="-7" r="24" fill="${allGold ? '#FFCF33' : allDone ? '#FFE066' : accent}" stroke="#C98A00" stroke-width="3.5"/>
  <circle cy="-7" r="18.5" fill="#FFF9E6" stroke="${accent}" stroke-width="2.5"/>
  <g transform="translate(0 -7) scale(.62)">
   <path d="M-12 18V-18" stroke="#34508F" stroke-width="6" stroke-linecap="round"/>
   <path d="M-10-18H20L12-7 20 4H-10Z" fill="#E5432D" stroke="#34508F" stroke-width="3" stroke-linejoin="round"/>
  </g>
  ${stars}
 </g>`;
}

Playroom.quest = { create, cleanTrack, pick, badgeSvg };
})();
