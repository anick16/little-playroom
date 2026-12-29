(function(){
'use strict';

const Playroom = window.Playroom = window.Playroom || {};
const SE = Playroom.spaceExplorer = Playroom.spaceExplorer || {};
const { PLANET_IDS, WORLDS, saveState } = SE.data;
const {
 STAR_SHAPE,
 planetMiniSvg,
 renderCustomPlanet,
 makeStars,
 starsMarkup,
 micIconSvg,
 speakerIconSvg
} = SE.art;

SE.createPassport = function(rt){
 const {
  beginScene,
  setSpaceBackdrop,
  foundStickerCount,
  getAct,
  escapeXml,
  wrapTextLines,
  speakLine,
  speakSpaceFact,
  showWordLabels,
  goMap
 } = rt;

/* ===== SCENE 12: Space Passport Book + 3 Fun Facts + Kid Mic! ===== */
function enterPassport(returnTo = 'map'){
 beginScene('passport', { clearStage: true, nav: 'dashboard', keepMission: true });
 const ctx = rt.ctx, state = rt.state, sound = rt.sound;
 setSpaceBackdrop();

 let detailWorldId = null;
 let passportReward = null; // { rw, revealed } when showing a Space Joke/Cheer in modal
 let micMessage = '';
 let modalLayer = null;

 function closeDetail(){
  if(Playroom.rewards && Playroom.rewards.cancel) Playroom.rewards.cancel();
  if(Playroom.audio && Playroom.audio.stopKidRecord) Playroom.audio.stopKidRecord(true);
  detailWorldId = null;
  passportReward = null;
  micMessage = '';
  if(modalLayer) modalLayer.innerHTML = '';
  drawGrid();
 }

 function renderDetailModal(){
  if(!modalLayer) return;
  modalLayer.innerHTML = '';
  if(!detailWorldId) return;

  const v = ctx.view;
  const w = WORLDS[detailWorldId] || WORLDS.earth;
  const fIdx = (state.factIdx && state.factIdx[detailWorldId]) || 0;
  const fact = w.facts[fIdx % w.facts.length];
  const kidKey = 'kid:space:' + detailWorldId;
  const hasKid = Playroom.audio && Playroom.audio.hasClip && Playroom.audio.hasClip(kidKey);
  const recState = Playroom.audio && Playroom.audio.isKidRecording ? Playroom.audio.isKidRecording() : { active: false };
  const isRec = recState.active && recState.key === kidKey;

  const mW = Math.min(v.W - 56, 560);
  const mH = Math.min(v.H - 120, 640);
  const mY = (-v.cy + (v.H - v.cy)) / 2;

  const artHtml = detailWorldId === 'custom'
   ? renderCustomPlanet(state.custom, 60, 'seIconBuildClip', true, .72)
   : planetMiniSvg(detailWorldId, 64);

  const maxChars = v.W >= 620 ? 38 : 30;
  let cardBg = '#223273';
  let cardStroke = '#6E89CC';
  let cardInnerHtml = '';
  if(passportReward && passportReward.rw){
   const rw = passportReward.rw;
   const isJoke = rw.kind === 'joke';
   cardBg = isJoke ? '#39266E' : '#1E4D3B';
   cardStroke = isJoke ? '#D4A6FF' : '#74E090';
   if(isJoke){
    const qLines = wrapTextLines(rw.setup, maxChars, 2);
    const qSvg = qLines.map((ln, i) => `<tspan x="0" dy="${i === 0 ? 0 : 23}">${escapeXml(ln)}</tspan>`).join('');
    const aText = passportReward.revealed ? rw.punchline : '...';
    cardInnerHtml =
     `<text y="-32" text-anchor="middle" font-size="18.5" font-weight="800" fill="#FFFFFF" style="font-family:inherit">${qSvg}</text>` +
     `<text y="${qLines.length > 1 ? 18 : 8}" text-anchor="middle" font-size="21" font-weight="900" fill="${passportReward.revealed ? '#FFE066' : '#B5A6D9'}" style="font-family:inherit">${escapeXml(aText)}</text>`;
   }else{
    const cLines = wrapTextLines(rw.text, maxChars, 4);
    const cSvg = cLines.map((ln, i) => `<tspan x="0" dy="${i === 0 ? 0 : 23}">${escapeXml(ln)}</tspan>`).join('');
    cardInnerHtml = `<text y="${cLines.length >= 4 ? -36 : -26}" text-anchor="middle" font-size="18.5" font-weight="800" fill="#E8FFF0" style="font-family:inherit">${cSvg}</text>`;
   }
  }else{
   let factFs = 18.5;
   let factDy = 23;
   let factLines = wrapTextLines(fact, maxChars, 4);
   if(Math.max(...factLines.map(ln => ln.length)) > maxChars + 4){
    const compactChars = v.W >= 620 ? 48 : 38;
    factFs = 15.5;
    factLines = wrapTextLines(fact, compactChars, 5);
    factDy = factLines.length >= 5 ? 18 : 19.5;
   }
   const factY = factLines.length >= 5 ? -44 : factLines.length >= 4 ? -36 : -26;
   const factTextSvg = factLines.map((ln, i) =>
    `<tspan x="0" dy="${i === 0 ? 0 : factDy}">${escapeXml(ln)}</tspan>`
   ).join('');
   cardInnerHtml = `<text y="${factY}" text-anchor="middle" font-size="${factFs}" font-weight="700" fill="#FFFFFF" style="font-family:inherit">${factTextSvg}</text>`;
  }

  const dotsHtml = [0, 1, 2].map(i =>
   `<circle cx="${(i - 1) * 20}" cy="0" r="${(!passportReward && i === fIdx) ? 6.5 : 4.8}" fill="${(!passportReward && i === fIdx) ? '#FFCF33' : '#5970B8'}"/>`
  ).join('');

  const noticeHtml = micMessage
   ? `<text y="${(mH / 2 - 20).toFixed(1)}" text-anchor="middle" font-size="14.5" font-weight="700" fill="#FFB3A7" style="font-family:inherit">${escapeXml(micMessage)}</text>`
   : '';

  const playBtnX = hasKid ? 84 : 0;
  const recBtnX = hasKid ? -84 : 0;

  modalLayer.innerHTML =
   `<g>
    <rect data-act="closeDetail" x="${-v.W / 2 - 4}" y="${-v.cy - 4}" width="${v.W + 8}" height="${v.H + 8}" fill="#090D24" opacity=".68" style="cursor:pointer"/>
    <g transform="translate(0 ${mY.toFixed(1)})">
     <rect x="${(-mW / 2).toFixed(1)}" y="${(-mH / 2).toFixed(1)}" width="${mW}" height="${mH}" rx="34" fill="url(#sePassportBg)" stroke="#FFCF33" stroke-width="6"/>
     <!-- Close X -->
     <g data-act="closeDetail" transform="translate(${(mW / 2 - 38).toFixed(1)} ${(-mH / 2 + 38).toFixed(1)})" style="cursor:pointer">
      <circle r="24" fill="#324694" stroke="#fff" stroke-width="3"/>
      <path d="M-8 -8L8 8M8 -8L-8 8" stroke="#fff" stroke-width="4.5" stroke-linecap="round"/>
     </g>
     <!-- Order Subtitle & World Name -->
     <text y="${(-mH / 2 + 42).toFixed(1)}" text-anchor="middle" font-size="15" font-weight="800" fill="#FFCF33" style="font-family:inherit;letter-spacing:1px">${escapeXml(w.subtitle)}</text>
     <text y="${(-mH / 2 + 82).toFixed(1)}" text-anchor="middle" font-size="36" font-weight="900" fill="#FFF8DC" style="font-family:inherit;letter-spacing:1.2px">${escapeXml(w.name)}</text>
     <!-- Planet art (tap for next funny fact) -->
     <g data-act="nextFact" transform="translate(0 ${(-mH / 2 + 178).toFixed(1)})" style="cursor:pointer">
      <circle r="82" fill="url(#seGlowWhite)" opacity=".2"/>
      ${artHtml}
     </g>
     <!-- Funny Fact / Space Joke Card -->
     <g transform="translate(0 ${(mH / 2 - 224).toFixed(1)})">
      <g data-act="nextFact" style="cursor:pointer">
       <rect x="${(-mW / 2 + 26).toFixed(1)}" y="-68" width="${mW - 52}" height="150" rx="22" fill="${cardBg}" stroke="${cardStroke}" stroke-width="3"/>
       ${cardInnerHtml}
       <g transform="translate(${(-mW / 2 + 78).toFixed(1)} 56)">${dotsHtml}</g>
       <g transform="translate(${(mW / 2 - 62).toFixed(1)} 54)">
        <circle r="19" fill="#4B6BD6" stroke="#fff" stroke-width="2.5"/>
        <g transform="scale(.74)">${speakerIconSvg('#FFFFFF')}</g>
       </g>
      </g>
      <g data-act="spaceJoke" transform="translate(0 54)" style="cursor:pointer">
       <rect x="-76" y="-18" width="152" height="36" rx="18" fill="#7A4BD6" stroke="#FFE066" stroke-width="2.5"/>
       <text y="6" text-anchor="middle" font-size="14.5" font-weight="900" fill="#FFF8DC" style="font-family:inherit;letter-spacing:.5px">SPACE JOKE!</text>
      </g>
     </g>
     <!-- Kid Mic Section -->
     <g transform="translate(0 ${(mH / 2 - 86).toFixed(1)})">
      <g data-act="kidMic" transform="translate(${recBtnX} 0)" style="cursor:pointer">
       <rect x="-74" y="-32" width="148" height="64" rx="32" fill="${isRec ? '#E03B3B' : '#E0537A'}" stroke="#FFFFFF" stroke-width="3.5" class="${isRec ? 'rec-pulse' : ''}"/>
       <g transform="translate(-44 0) scale(.9)">${micIconSvg(isRec)}</g>
       <text x="16" y="7" text-anchor="middle" font-size="18" font-weight="900" fill="#FFFFFF" style="font-family:inherit">${isRec ? 'STOP' : (hasKid ? 'REDO' : 'RECORD')}</text>
      </g>
      ${hasKid ? `
       <g data-act="kidPlay" transform="translate(${playBtnX} 0)" style="cursor:pointer">
        <rect x="-74" y="-32" width="148" height="64" rx="32" fill="#3FA34D" stroke="#FFE680" stroke-width="3.5"/>
        <g transform="translate(-44 0) scale(.88)">${speakerIconSvg('#FFFFFF')}</g>
        <text x="16" y="7" text-anchor="middle" font-size="18" font-weight="900" fill="#FFFFFF" style="font-family:inherit">MY VOICE</text>
       </g>
       <g data-act="kidClear" transform="translate(${(mW / 2 - 58).toFixed(1)} 0)" style="cursor:pointer">
        <circle r="20" fill="#5A6699" stroke="#fff" stroke-width="2.5"/>
        <path d="M-7 -7L7 7M7 -7L-7 7" stroke="#fff" stroke-width="3.5" stroke-linecap="round"/>
       </g>
      ` : ''}
     </g>
     ${noticeHtml}
    </g>
   </g>`;
 }

 function drawGrid(){
  const v = ctx.view;
  const stage = ctx.layers.stage;
  stage.innerHTML = '';

  const top = -v.cy;
  const bot = v.H - v.cy;
  const wide = v.W >= 820;
  const showWords = showWordLabels();
  const topPad = wide ? 104 : (v.k < 0.7 ? 244 : 114);
  const bookW = Math.min(v.W - 44, 920);
  const bookH = Math.min(bot - (top + topPad) - 104, wide ? 690 : 860);
  const bookY = top + topPad + bookH / 2;

  ctx.G(stage, starsMarkup(makeStars(909, 28, -700, 700, -520, 520), 0));

  /* Passport book frame */
  ctx.G(
   stage,
   `<rect x="${-bookW / 2 - 12}" y="${-bookH / 2 + 6}" width="${bookW + 24}" height="${bookH + 12}" rx="30" fill="#090E29" opacity=".55"/>
    <rect x="${-bookW / 2 - 8}" y="${-bookH / 2 - 8}" width="${bookW + 16}" height="${bookH + 16}" rx="28" fill="#2A3C82" stroke="#FFCF33" stroke-width="5"/>
    <rect x="${-bookW / 2}" y="${-bookH / 2}" width="${bookW}" height="${bookH}" rx="22" fill="url(#sePassportBg)"/>`,
   0,
   bookY
  );

  /* Header counter pill */
  const foundN = foundStickerCount();
  ctx.G(
   stage,
   `<rect x="-132" y="-26" width="264" height="52" rx="26" fill="#182357" stroke="#FFCF33" stroke-width="4"/>
    <g transform="translate(-94 0)">${STAR_SHAPE(14, '#FFCF33')}</g>
    <text x="-18" y="9" text-anchor="middle" font-size="25" font-weight="900" fill="#FFF8DC" style="font-family:inherit">${foundN} / ${PLANET_IDS.length}</text>
    <line x1="38" y1="-15" x2="38" y2="15" stroke="#5D74BF" stroke-width="2.5"/>
    <text x="86" y="8" text-anchor="middle" font-size="18" font-weight="800" fill="#6BE675" style="font-family:inherit">★ ${state.missionsDone || 0}</text>`,
   0,
   wide ? top + 48 : (v.k < 0.7 ? top + 196 : top + 52)
  );

  /* Grid of all 9 Solar System worlds + My Planet card (10 total) */
  const cards = PLANET_IDS.concat(['custom']);
  const cols = wide ? 5 : 2;
  const rows = Math.ceil(cards.length / cols);
  const padX = 26;
  const padY = 24;
  const gapX = wide ? 16 : 14;
  const gapY = wide ? 18 : 14;
  const cellW = (bookW - padX * 2 - gapX * (cols - 1)) / cols;
  const cellH = (bookH - padY * 2 - gapY * (rows - 1)) / rows;
  const slotH = Math.min(wide ? 198 : 152, cellH);
  const totalGridH = rows * slotH + (rows - 1) * gapY;

  cards.forEach((cid, i) => {
   const r = Math.floor(i / cols);
   const c = i % cols;
   const x = -bookW / 2 + padX + cellW / 2 + c * (cellW + gapX);
   const y = bookY - totalGridH / 2 + slotH / 2 + r * (slotH + gapY);
   const isCustom = cid === 'custom';
   const unlocked = isCustom
    ? (Playroom.progress ? Playroom.progress.hasTreasure('space:custom') : !!state.customEdited)
    : !!state.stickers[cid];
   const w = WORLDS[cid];
   const hasKid = Playroom.audio && Playroom.audio.hasClip && Playroom.audio.hasClip('kid:space:' + cid);
   const artR = Math.min(cellW, slotH) * (showWords ? 0.28 : 0.34);
   const artY = showWords ? -slotH * 0.1 : 0;
   const rawArt = isCustom
    ? renderCustomPlanet(state.custom, artR * .92, 'seIconBuildClip', true, .62)
    : planetMiniSvg(cid, artR);
   const artHtml = unlocked ? rawArt : `<g opacity=".24">${rawArt}</g>`;
   const orderTag = (!isCustom && w && w.order)
    ? `<g transform="translate(${(-cellW / 2 + 18).toFixed(1)} ${(-slotH / 2 + 18).toFixed(1)})">
        <circle r="12" fill="${unlocked ? '#FFCF33' : '#405299'}"/>
        <text y="4.5" text-anchor="middle" font-size="12.5" font-weight="900" fill="${unlocked ? '#182357' : '#A9B8E8'}" style="font-family:inherit">${w.order}</text>
       </g>`
    : '';
   const micBadge = unlocked && hasKid
    ? `<g transform="translate(${(cellW / 2 - 18).toFixed(1)} ${(-slotH / 2 + 18).toFixed(1)})">
        <circle r="13" fill="#3FA34D" stroke="#fff" stroke-width="2"/>
        <g transform="scale(.48)">${micIconSvg(false)}</g>
       </g>`
    : (unlocked
       ? `<g transform="translate(${(cellW / 2 - 18).toFixed(1)} ${(-slotH / 2 + 18).toFixed(1)})">${STAR_SHAPE(10, '#FFCF33')}</g>`
       : '');
   const labelHtml = showWords && w
    ? `<text y="${(slotH / 2 - 14).toFixed(1)}" text-anchor="middle" font-size="${wide ? 15 : 13.5}" font-weight="800" fill="${unlocked ? '#FFF8DC' : '#7C8EC4'}" style="font-family:inherit">${escapeXml(w.name)}</text>`
    : '';

   ctx.G(
    stage,
    `<g data-act="card" data-id="${cid}" style="cursor:pointer">
     <rect x="${(-cellW / 2).toFixed(1)}" y="${(-slotH / 2).toFixed(1)}" width="${cellW.toFixed(1)}" height="${slotH.toFixed(1)}" rx="18" fill="${unlocked ? '#25367A' : '#18224D'}" stroke="${unlocked ? '#FFCF33' : '#495E9E'}" stroke-width="${unlocked ? 3.5 : 2.5}"${unlocked ? '' : ' stroke-dasharray="7 6"'}/>
     <g transform="translate(0 ${artY.toFixed(1)})">${artHtml}</g>
     ${orderTag}
     ${micBadge}
     ${labelHtml}
    </g>`,
    x,
    y
   );
  });

  /* Back button at bottom center */
  const by = bot - 48;
  ctx.G(
   stage,
   `<g data-act="back" transform="translate(0 ${by})" style="cursor:pointer">
    <rect x="-86" y="-32" width="172" height="64" rx="32" fill="#FFFFFF" stroke="#FFCF33" stroke-width="5"/>
    <path d="M-28 0H26M-10 -14L-28 0L-10 14" fill="none" stroke="#1D2B64" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>
   </g>`
  );

  modalLayer = ctx.G(stage, '');
  if(detailWorldId) renderDetailModal();
 }

 drawGrid();
 ctx.say('passport');

 ctx.setScreen({
  say: 'passport',
  down(p, id, target){
   const actEl = getAct(target);
   const act = actEl && actEl.getAttribute('data-act');
   if(act === 'closeDetail'){
    sound.pop();
    closeDetail();
    return;
   }
   if(act === 'nextFact' && detailWorldId){
    const w = WORLDS[detailWorldId];
    if(!w) return;
    if(Playroom.rewards && Playroom.rewards.cancel) Playroom.rewards.cancel();
    passportReward = null;
    const cur = (state.factIdx && state.factIdx[detailWorldId]) || 0;
    const next = (cur + 1) % w.facts.length;
    state.factIdx = state.factIdx || {};
    state.factIdx[detailWorldId] = next;
    saveState(state);
    sound.pop();
    renderDetailModal();
    speakSpaceFact(detailWorldId, next);
    return;
   }
   if(act === 'spaceJoke' && detailWorldId && Playroom.rewards){
    sound.pop();
    const rw = Playroom.rewards.pick('space', { forceKind: 'joke' });
    if(!rw) return;
    passportReward = { rw, revealed: rw.kind !== 'joke' };
    renderDetailModal();
    Playroom.rewards.play(rw, {
     force: true,
     onPunchline: () => {
      if(!detailWorldId || !passportReward || passportReward.rw !== rw) return;
      passportReward.revealed = true;
      renderDetailModal();
      ctx.burst(0, 60, ['#FFCF33', '#FF79B0', '#B57CFF', '#6BE675', '#fff'], 14);
     }
    });
    return;
   }
   if(act === 'kidMic' && detailWorldId){
    const kidKey = 'kid:space:' + detailWorldId;
    const recState = Playroom.audio && Playroom.audio.isKidRecording ? Playroom.audio.isKidRecording() : { active: false };
    if(recState.active && recState.key === kidKey){
     Playroom.audio.stopKidRecord(false);
     return;
    }
    micMessage = '';
    Playroom.audio.startKidRecord(kidKey, {
     maxMs: 10000,
     onStop: (saved) => {
      if(!rt.ctx || rt.mode !== 'passport') return;
      if(saved){
       sound.yay();
       ctx.burst(0, 0, ['#FFCF33', '#6BE675', '#FF79B0', '#fff'], 14);
       micMessage = 'Saved! Playing your voice!';
       renderDetailModal();
       Playroom.audio.playClip(kidKey, true);
      }else{
       renderDetailModal();
      }
     },
     onError: (reason) => {
      if(!rt.ctx || rt.mode !== 'passport') return;
      micMessage = reason === 'permission'
       ? 'Allow the microphone in Settings to record your voice.'
       : 'Recording needs HTTPS on this device.';
      renderDetailModal();
     }
    }).then(started => {
     if(started && rt.ctx && rt.mode === 'passport'){
      micMessage = 'Listening... tap Stop when done!';
      renderDetailModal();
     }
    });
    return;
   }
   if(act === 'kidPlay' && detailWorldId){
    const kidKey = 'kid:space:' + detailWorldId;
    if(Playroom.audio && Playroom.audio.playClip){
     Playroom.audio.playClip(kidKey, true);
     ctx.burst(84, 180, ['#FFCF33', '#6BE675', '#fff'], 8);
    }
    return;
   }
   if(act === 'kidClear' && detailWorldId){
    const kidKey = 'kid:space:' + detailWorldId;
    if(Playroom.audio && Playroom.audio.deleteClip){
     Playroom.audio.deleteClip(kidKey);
    }
    sound.plop();
    micMessage = '';
    renderDetailModal();
    return;
   }
   if(act === 'back'){
    if(Playroom.rewards && Playroom.rewards.cancel) Playroom.rewards.cancel();
    if(Playroom.audio && Playroom.audio.stopKidRecord) Playroom.audio.stopKidRecord(true);
    sound.pop();
    if(returnTo === 'map') goMap();
    else goMap();
    return;
   }
   if(act === 'card'){
    const cid = actEl.getAttribute('data-id');
    const isCustom = cid === 'custom';
    const unlocked = isCustom
     ? (Playroom.progress ? Playroom.progress.hasTreasure('space:custom') : !!state.customEdited)
     : !!state.stickers[cid];
    const w = WORLDS[cid];
    if(!unlocked){
     sound.plop();
     speakLine(isCustom
      ? 'Build your silly planet and tap Land Rocket!'
      : `Fly your rocket to ${w ? w.spoken : cid} to stamp your passport!`);
     return;
    }
    sound.ding();
    detailWorldId = cid;
    passportReward = null;
    micMessage = '';
    renderDetailModal();
    const kidKey = 'kid:space:' + cid;
    if(Playroom.audio && Playroom.audio.hasClip && Playroom.audio.hasClip(kidKey)){
     Playroom.audio.playClip(kidKey, true);
    }else if(w && w.facts){
     const fi = (state.factIdx && state.factIdx[cid]) || 0;
     speakSpaceFact(cid, fi);
    }
   }
  },
  layout: drawGrid,
  hint: () => null
 });
 ctx.idle();
}

 return {
  enterPassport
 };
};
})();
