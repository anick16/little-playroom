(function(){
'use strict';

const Playroom = window.Playroom = window.Playroom || {};
const OD = Playroom.oceanDive = Playroom.oceanDive || {};
const {
 LINES,
 ZONES,
 MAIN_CREATURES,
 RARE_CREATURES,
 CREATURE_BY_ID,
 saveState
} = OD.data;
const {
 STAR_SVG,
 creatureSvg,
 zoneIconSvg,
 photoCardSvg,
 micIconSvg,
 speakerIconSvg
} = OD.art;

OD.createBook = function(rt){
 const {
  beginScene,
  discoveredMainCount,
  trackMission,
  escapeXml,
  wrapTextLines,
  speakLine,
  showWordLabels,
  getAct
 } = rt;

/* ===== SCENE 3: The Picture Book + 3 Fun Facts + Kid Mic! ===== */
function enterBook(returnTo = 'dive'){
 beginScene();
 const ctx = rt.ctx, state = rt.state, sound = rt.sound;
 ctx.setTheme('#D9EDF7');

 ctx.setBackdrop((v, l) => {
  l.wall.innerHTML = `<rect x="${-v.W / 2 - 4}" y="${-v.cy - 4}" width="${v.W + 8}" height="${v.H + 8}" fill="#489CC4"/>`;
  l.counter.innerHTML = '';
 });

 let cardRefs = {};
 let detailId = null;
 let micMessage = '';
 let modalLayer = null;

 function closeDetail(){
  if(Playroom.audio && Playroom.audio.stopKidRecord) Playroom.audio.stopKidRecord(true);
  detailId = null;
  micMessage = '';
  if(modalLayer) modalLayer.innerHTML = '';
  draw();
 }

 function renderDetailModal(){
  if(!modalLayer) return;
  modalLayer.innerHTML = '';
  if(!detailId) return;

  const v = ctx.view;
  const def = CREATURE_BY_ID[detailId];
  if(!def) return;
  const z = ZONES.find(zz => zz.id === def.zone) || ZONES[0];
  const facts = Array.isArray(def.facts) && def.facts.length ? def.facts : [LINES[def.id] || def.name];
  const fIdx = ((state.factIdx && state.factIdx[detailId]) || 0) % facts.length;
  const fact = facts[fIdx];
  const kidKey = 'kid:ocean:' + detailId;
  const hasKid = Playroom.audio && Playroom.audio.hasClip && Playroom.audio.hasClip(kidKey);
  const recState = Playroom.audio && Playroom.audio.isKidRecording ? Playroom.audio.isKidRecording() : { active: false };
  const isRec = recState.active && recState.key === kidKey;
  const hasPhoto = !!(state.photos && state.photos[detailId]);

  const mW = Math.min(v.W - 56, 560);
  const mH = Math.min(v.H - 120, 620);
  const mY = (-v.cy + (v.H - v.cy)) / 2;

  const artHtml = hasPhoto
   ? photoCardSvg(detailId, 1.02, false)
   : `<g transform="scale(1.25)">${creatureSvg(detailId, { glow: true })}</g>`;

  const factLines = wrapTextLines(fact, v.W >= 620 ? 34 : 28, 3);
  const factTextSvg = factLines.map((ln, i) =>
   `<tspan x="0" dy="${i === 0 ? 0 : 28}">${escapeXml(ln)}</tspan>`
  ).join('');

  const dotsHtml = [0, 1, 2].map(i =>
   `<circle cx="${(i - 1) * 24}" cy="0" r="${i === fIdx ? 7.5 : 5.5}" fill="${i === fIdx ? '#FFCF33' : '#9DC6DF'}"/>`
  ).join('');

  const recBtnX = hasKid ? -84 : 0;
  const playBtnX = 84;
  const noticeHtml = micMessage
   ? `<text y="${(mH / 2 - 22).toFixed(1)}" text-anchor="middle" font-size="14.5" font-weight="700" fill="#B42E1D" style="font-family:inherit">${escapeXml(micMessage)}</text>`
   : '';

  modalLayer.innerHTML =
   `<g>
    <rect data-act="closeDetail" x="${-v.W / 2 - 4}" y="${-v.cy - 4}" width="${v.W + 8}" height="${v.H + 8}" fill="#0A1F38" opacity=".62" style="cursor:pointer"/>
    <g transform="translate(0 ${mY.toFixed(1)})">
     <rect x="${(-mW / 2).toFixed(1)}" y="${(-mH / 2).toFixed(1)}" width="${mW}" height="${mH}" rx="34" fill="url(#odBookPage)" stroke="${z.color}" stroke-width="6"/>
     <g data-act="closeDetail" transform="translate(${(mW / 2 - 38).toFixed(1)} ${(-mH / 2 + 38).toFixed(1)})" style="cursor:pointer">
      <circle r="24" fill="#2A74A3" stroke="#fff" stroke-width="3"/>
      <path d="M-8 -8L8 8M8 -8L-8 8" stroke="#fff" stroke-width="4.5" stroke-linecap="round"/>
     </g>
     <text y="${(-mH / 2 + 44).toFixed(1)}" text-anchor="middle" font-size="15" font-weight="800" fill="${z.id === 'dark' ? '#2A466E' : z.color}" style="font-family:inherit;letter-spacing:1px">${escapeXml(z.zoneTag)}</text>
     <text y="${(-mH / 2 + 86).toFixed(1)}" text-anchor="middle" font-size="36" font-weight="900" fill="#1C315E" style="font-family:inherit;letter-spacing:1px">${escapeXml(def.name.toUpperCase())}</text>
     <g data-act="nextFact" transform="translate(0 ${(-mH / 2 + 190).toFixed(1)})" style="cursor:pointer">
      <circle r="86" fill="${def.zone === 'dark' ? '#14264F' : '#D6F5FF'}" opacity=".85"/>
      ${artHtml}
     </g>
     <g data-act="nextFact" transform="translate(0 ${(mH / 2 - 224).toFixed(1)})" style="cursor:pointer">
      <rect x="${(-mW / 2 + 28).toFixed(1)}" y="-62" width="${mW - 56}" height="128" rx="22" fill="#FFFFFF" stroke="#89C2DE" stroke-width="3"/>
      <text y="-20" text-anchor="middle" font-size="20" font-weight="700" fill="#22304F" style="font-family:inherit">${factTextSvg}</text>
      <g transform="translate(${(mW / 2 - 64).toFixed(1)} 38)">
       <circle r="20" fill="#1E9AD6" stroke="#fff" stroke-width="2.5"/>
       <g transform="scale(.78)">${speakerIconSvg('#FFFFFF')}</g>
      </g>
      <g transform="translate(0 44)">${dotsHtml}</g>
     </g>
     <g transform="translate(0 ${(mH / 2 - 96).toFixed(1)})">
      <g data-act="kidMic" transform="translate(${recBtnX} 0)" style="cursor:pointer">
       <rect x="-74" y="-32" width="148" height="64" rx="32" fill="${isRec ? '#E03B3B' : '#E0537A'}" stroke="#FFFFFF" stroke-width="3.5" class="${isRec ? 'rec-pulse' : ''}"/>
       <g transform="translate(-44 0) scale(.9)">${micIconSvg()}</g>
       <text x="16" y="7" text-anchor="middle" font-size="18" font-weight="900" fill="#FFFFFF" style="font-family:inherit">${isRec ? 'STOP' : (hasKid ? 'REDO' : 'RECORD')}</text>
      </g>
      ${hasKid ? `
       <g data-act="kidPlay" transform="translate(${playBtnX} 0)" style="cursor:pointer">
        <rect x="-74" y="-32" width="148" height="64" rx="32" fill="#3FA34D" stroke="#FFE680" stroke-width="3.5"/>
        <g transform="translate(-44 0) scale(.88)">${speakerIconSvg('#FFFFFF')}</g>
        <text x="16" y="7" text-anchor="middle" font-size="18" font-weight="900" fill="#FFFFFF" style="font-family:inherit">MY VOICE</text>
       </g>
       <g data-act="kidClear" transform="translate(${(mW / 2 - 58).toFixed(1)} 0)" style="cursor:pointer">
        <circle r="20" fill="#6D86A3" stroke="#fff" stroke-width="2.5"/>
        <path d="M-7 -7L7 7M7 -7L-7 7" stroke="#fff" stroke-width="3.5" stroke-linecap="round"/>
       </g>
      ` : ''}
     </g>
     ${noticeHtml}
    </g>
   </g>`;
 }

 function draw(){
  const v = ctx.view;
  const stage = ctx.layers.stage;
  stage.innerHTML = '';
  cardRefs = {};

  const top = -v.cy;
  const bot = v.H - v.cy;
  const showWords = showWordLabels();
  const bookW = Math.min(v.W - 44, 860);
  const bookH = Math.min(bot - top - 165, 680);
  const bookY = top + 104 + bookH / 2;

  ctx.G(
   stage,
   `<rect x="${-bookW / 2 - 12}" y="${-bookH / 2 + 6}" width="${bookW + 24}" height="${bookH + 12}" rx="28" fill="#1C4E73" opacity=".45"/>
    <rect x="${-bookW / 2 - 10}" y="${-bookH / 2 - 10}" width="${bookW + 20}" height="${bookH + 20}" rx="26" fill="#2A74A3" stroke="#FFFFFF" stroke-width="4"/>
    <rect x="${-bookW / 2}" y="${-bookH / 2}" width="${bookW}" height="${bookH}" rx="20" fill="url(#odBookPage)"/>`,
   0,
   bookY
  );

  const foundN = discoveredMainCount();
  ctx.G(
   stage,
   `<rect x="-132" y="-26" width="264" height="52" rx="26" fill="#FFFFFF" stroke="#FFCF33" stroke-width="4"/>
    <g transform="translate(-94 0)">${STAR_SVG(14, '#FFCF33')}</g>
    <text x="-18" y="9" text-anchor="middle" font-size="25" font-weight="800" fill="#22304F" style="font-family:inherit">${foundN} / 12</text>
    <line x1="38" y1="-15" x2="38" y2="15" stroke="#B8CEE0" stroke-width="2.5"/>
    <text x="86" y="8" text-anchor="middle" font-size="18" font-weight="800" fill="#3FA34D" style="font-family:inherit">★ ${state.missionsDone || 0}</text>`,
   0,
   top + 48
  );

  const padX = 28;
  const padY = 24;
  const rowH = (bookH - padY * 2 - 86) / 4;
  const badgeW = 54;
  const gridW = bookW - padX * 2 - badgeW - 14;
  const cellW = gridW / 3;
  const cardScale = Math.min(1, (rowH - 12) / 96, (cellW - 14) / 150);

  ZONES.forEach((z, zi) => {
   const ry = bookY - bookH / 2 + padY + rowH * (zi + 0.5);
   const bx = -bookW / 2 + padX + badgeW / 2;
   ctx.G(stage, `<circle r="22" fill="${z.color}" stroke="#FFFFFF" stroke-width="3"/>${zoneIconSvg(z.icon, 11)}`, bx, ry);

   const zCreatures = MAIN_CREATURES.filter(c => c.zone === z.id);
   zCreatures.forEach((def, ci) => {
    const cx = -bookW / 2 + padX + badgeW + 14 + cellW * (ci + 0.5);
    const found = !!state.discovered[def.id];
    const hasKid = Playroom.audio && Playroom.audio.hasClip && Playroom.audio.hasClip('kid:ocean:' + def.id);
    const hasPhoto = !!(state.photos && state.photos[def.id]);
    const w = cellW - 14;
    const h = rowH - 12;
    const artY = showWords && found ? -h * 0.08 : 0;
    const artHtml = found
     ? (def.id === 'whale'
        ? photoCardSvg('whale', cardScale * 0.4, false)
        : `<g transform="scale(${(cardScale * (showWords ? 0.62 : 0.72)).toFixed(2)})">${creatureSvg(def.id, { glow: true })}</g>`)
     : `<g filter="url(#odSil)" transform="scale(${(cardScale * 0.68).toFixed(2)})">${creatureSvg(def.id, { glow: false })}</g>`;

    const cornerBadge = found && hasKid
     ? `<g transform="translate(${w / 2 - 16} ${-h / 2 + 16})"><circle r="12" fill="#3FA34D" stroke="#fff" stroke-width="2"/><g transform="scale(.44)">${micIconSvg()}</g></g>`
     : (found
        ? `<g transform="translate(${w / 2 - 14} ${-h / 2 + 14})">${STAR_SVG(10, hasPhoto ? '#58B6F0' : '#FFCF33')}</g>`
        : '');
    const labelHtml = found && showWords
     ? `<text y="${(h / 2 - 9).toFixed(1)}" text-anchor="middle" font-size="${Math.max(10.5, Math.min(13.5, w * 0.085)).toFixed(1)}" font-weight="800" fill="#22304F" style="font-family:inherit">${escapeXml(def.name.toUpperCase())}</text>`
     : '';

    const node = ctx.G(
     stage,
     `<g data-act="card" data-id="${def.id}" style="cursor:pointer">
      <rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="16" fill="${found ? '#FFFFFF' : '#E6DFCE'}" stroke="${found ? z.color : '#C9BFAA'}" stroke-width="3.5"/>
      <g transform="translate(0 ${artY.toFixed(1)})">${artHtml}</g>
      ${cornerBadge}
      ${labelHtml}
     </g>`,
     cx,
     ry
    );
    cardRefs[def.id] = node;
   });
  });

  const rareY = bookY + bookH / 2 - 48;
  ctx.G(stage, `<line x1="${-bookW / 2 + 30}" y1="${rareY - 38}" x2="${bookW / 2 - 30}" y2="${rareY - 38}" stroke="#DED3B8" stroke-width="3" stroke-dasharray="8 8"/>`);
  RARE_CREATURES.forEach((def, ri) => {
   const rx = (ri === 0 ? -1 : 1) * Math.min(130, bookW * 0.22);
   const found = !!state.discovered[def.id];
   const hasKid = Playroom.audio && Playroom.audio.hasClip && Playroom.audio.hasClip('kid:ocean:' + def.id);
   const rw = Math.min(190, bookW * 0.38);
   const rh = 62;
   const artHtml = found
    ? `<g transform="scale(.52)">${creatureSvg(def.id, { glow: true })}</g>`
    : `<g filter="url(#odSil)" transform="scale(.5)">${creatureSvg(def.id, { glow: false })}</g>`;
   const node = ctx.G(
    stage,
    `<g data-act="card" data-id="${def.id}" style="cursor:pointer">
     <rect x="${-rw / 2}" y="${-rh / 2}" width="${rw}" height="${rh}" rx="16" fill="${found ? '#FFF9DC' : '#E6DFCE'}" stroke="${found ? '#FFD23F' : '#C9BFAA'}" stroke-width="3.5"/>
     ${artHtml}
     <g transform="translate(${-rw / 2 + 20} 0)">${STAR_SVG(10, found ? '#FFD23F' : '#C2B79E')}</g>
     ${found && hasKid ? `<g transform="translate(${rw / 2 - 18} 0)"><circle r="11" fill="#3FA34D" stroke="#fff" stroke-width="2"/><g transform="scale(.4)">${micIconSvg()}</g></g>` : ''}
    </g>`,
    rx,
    rareY
   );
   cardRefs[def.id] = node;
  });

  const by = bot - 48;
  ctx.G(
   stage,
   `<g data-act="back" transform="translate(0 ${by})" style="cursor:pointer">
    <rect x="-86" y="-32" width="172" height="64" rx="32" fill="#FFFFFF" stroke="#1E9AD6" stroke-width="5"/>
    <path d="M-28 0H26M-10 -14L-28 0L-10 14" fill="none" stroke="#1E9AD6" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>
   </g>`
  );

  modalLayer = ctx.G(stage, '');
  if(detailId) renderDetailModal();
 }

 draw();
 ctx.say('book');

 ctx.setScreen({
  say: 'book',
  down(p, id, t){
   const actEl = getAct(t);
   const act = actEl && actEl.getAttribute('data-act');
   if(act === 'closeDetail'){
    sound.pop();
    closeDetail();
    return;
   }
   if(act === 'nextFact' && detailId){
    const def = CREATURE_BY_ID[detailId];
    if(!def || !def.facts) return;
    const cur = (state.factIdx && state.factIdx[detailId]) || 0;
    const next = (cur + 1) % def.facts.length;
    state.factIdx = state.factIdx || {};
    state.factIdx[detailId] = next;
    saveState(state);
    sound.pop();
    renderDetailModal();
    speakLine(def.facts[next]);
    return;
   }
   if(act === 'kidMic' && detailId){
    const kidKey = 'kid:ocean:' + detailId;
    const recState = Playroom.audio && Playroom.audio.isKidRecording ? Playroom.audio.isKidRecording() : { active: false };
    if(recState.active && recState.key === kidKey){
     Playroom.audio.stopKidRecord(false);
     return;
    }
    micMessage = '';
    Playroom.audio.startKidRecord(kidKey, {
     maxMs: 10000,
     onStop: (saved) => {
      if(!rt.ctx || !detailId) return;
      if(saved){
       sound.yay();
       ctx.burst(0, 0, ['#FFCF33', '#7CE8FF', '#FF85B3', '#fff'], 14);
       micMessage = 'Saved! Playing your voice!';
       renderDetailModal();
       Playroom.audio.playClip(kidKey, true);
      }else{
       renderDetailModal();
      }
     },
     onError: (reason) => {
      if(!rt.ctx || !detailId) return;
      micMessage = reason === 'permission'
       ? 'Allow the microphone in Settings to record your voice.'
       : 'Recording needs HTTPS on this device.';
      renderDetailModal();
     }
    }).then(started => {
     if(started && rt.ctx && detailId){
      micMessage = 'Listening... tap Stop when done!';
      renderDetailModal();
     }
    });
    return;
   }
   if(act === 'kidPlay' && detailId){
    const kidKey = 'kid:ocean:' + detailId;
    if(Playroom.audio && Playroom.audio.playClip){
     Playroom.audio.playClip(kidKey, true);
     ctx.burst(84, 180, ['#FFCF33', '#6CBF5B', '#fff'], 8);
    }
    return;
   }
   if(act === 'kidClear' && detailId){
    const kidKey = 'kid:ocean:' + detailId;
    if(Playroom.audio && Playroom.audio.deleteClip){
     Playroom.audio.deleteClip(kidKey);
    }
    sound.plop();
    micMessage = '';
    renderDetailModal();
    return;
   }
   if(act === 'back'){
    if(Playroom.audio && Playroom.audio.stopKidRecord) Playroom.audio.stopKidRecord(true);
    sound.pop();
    if(returnTo === 'aquarium') rt.enterAquarium();
    else rt.enterDive();
    return;
   }
   if(act === 'card'){
    const cid = actEl.getAttribute('data-id');
    const def = CREATURE_BY_ID[cid];
    const node = cardRefs[cid];
    if(!def) return;
    if(state.discovered[cid]){
     sound.ding();
     if(cid === 'octopus') trackMission('book_3_hearts', 1, true);
     if(cid === 'whale') trackMission('book_biggest', 1, true);
     detailId = cid;
     micMessage = '';
     renderDetailModal();
     const kidKey = 'kid:ocean:' + cid;
     if(Playroom.audio && Playroom.audio.hasClip && Playroom.audio.hasClip(kidKey)){
      Playroom.audio.playClip(kidKey, true);
     }else if(def.facts && def.facts.length){
      const fi = ((state.factIdx && state.factIdx[cid]) || 0) % def.facts.length;
      speakLine(def.facts[fi]);
     }else{
      ctx.say(cid, true);
     }
    }else{
     sound.mystery();
     const z = ZONES.find(zz => zz.id === def.zone) || ZONES[0];
     ctx.say(z.hint, true);
     if(node){
      const bx = node.p.x;
      const by = node.p.y;
      ctx.tween(300, u => {
       ctx.put(node, bx + Math.sin(u * Math.PI * 4) * 8 * (1 - u), by, 1);
      }, () => ctx.put(node, bx, by, 1));
     }
    }
   }
  },
  layout: draw,
  hint: () => null
 });

 ctx.idle();
}

 return { enterBook };
};
})();
