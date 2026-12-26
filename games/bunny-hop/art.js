(function(){
'use strict';

const Playroom = window.Playroom = window.Playroom || {};
const BH = Playroom.bunnyHop = Playroom.bunnyHop || {};

/* ===== SVG Defs ===== */
const GAME_DEFS = `
<linearGradient id="bhSkyMeadow" x1="0" y1="0" x2="0" y2="1">
 <stop offset="0%" stop-color="#6CCBFF"/>
 <stop offset="68%" stop-color="#BCEBFF"/>
 <stop offset="100%" stop-color="#EAFCD9"/>
</linearGradient>
<linearGradient id="bhSkyBeach" x1="0" y1="0" x2="0" y2="1">
 <stop offset="0%" stop-color="#4FBFF2"/>
 <stop offset="58%" stop-color="#A8EBFF"/>
 <stop offset="100%" stop-color="#FFF0C4"/>
</linearGradient>
<linearGradient id="bhSkySnow" x1="0" y1="0" x2="0" y2="1">
 <stop offset="0%" stop-color="#7CB8EB"/>
 <stop offset="65%" stop-color="#C9E7FF"/>
 <stop offset="100%" stop-color="#F2FAFF"/>
</linearGradient>
<linearGradient id="bhSkyCave" x1="0" y1="0" x2="0" y2="1">
 <stop offset="0%" stop-color="#3A2840"/>
 <stop offset="100%" stop-color="#634252"/>
</linearGradient>
<linearGradient id="bhSkyParty" x1="0" y1="0" x2="0" y2="1">
 <stop offset="0%" stop-color="#FF9EC4"/>
 <stop offset="52%" stop-color="#FFD9A8"/>
 <stop offset="100%" stop-color="#FFF5D6"/>
</linearGradient>
<radialGradient id="bhGoldGlow" cx="50%" cy="50%" r="50%">
 <stop offset="0%" stop-color="#FFF6A8" stop-opacity=".9"/>
 <stop offset="58%" stop-color="#FFCF33" stop-opacity=".3"/>
 <stop offset="100%" stop-color="#FFCF33" stop-opacity="0"/>
</radialGradient>
<radialGradient id="bhBubbleGrad" cx="34%" cy="30%" r="68%">
 <stop offset="0%" stop-color="#FFFFFF" stop-opacity=".92"/>
 <stop offset="55%" stop-color="#9BE8FF" stop-opacity=".32"/>
 <stop offset="100%" stop-color="#5AC8F5" stop-opacity=".58"/>
</radialGradient>
<linearGradient id="bhIceGrad" x1="0" y1="0" x2="0" y2="1">
 <stop offset="0%" stop-color="#E6FAFF"/>
 <stop offset="50%" stop-color="#9EE8FF"/>
 <stop offset="100%" stop-color="#5CBCE0"/>
</linearGradient>`;

const STAR_SVG = (r = 12, fill = '#FFCF33') =>
 `<path d="M0 ${-r}l${(r * .29).toFixed(1)} ${(r * .61).toFixed(1)} ${(r * .67).toFixed(1)} ${(r * .09).toFixed(1)} ${(-r * .49).toFixed(1)} ${(r * .47).toFixed(1)} ${(r * .12).toFixed(1)} ${(r * .66).toFixed(1)} ${(-r * .59).toFixed(1)} ${(-r * .32).toFixed(1)} ${(-r * .59).toFixed(1)} ${(r * .32).toFixed(1)} ${(r * .12).toFixed(1)} ${(-r * .66).toFixed(1)} ${(-r * .49).toFixed(1)} ${(-r * .47).toFixed(1)} ${(r * .67).toFixed(1)} ${(-r * .09).toFixed(1)}z" fill="${fill}"/>`;

function pilotHatOverlay(){
 if(!Playroom.progress || !Playroom.progress.getWearPilotHat || !Playroom.progress.getWearPilotHat()) return '';
 const hatKey = Playroom.progress.getPilotHat ? Playroom.progress.getPilotHat('bunny') : null;
 const hats = Playroom.dressUpArt && Playroom.dressUpArt.hats;
 if(!hatKey || !hats || !hats[hatKey]) return '';
 return `<g transform="translate(2 -58) scale(.38)">${hats[hatKey]}</g>`;
}

/* ===== Side-view Running / Hopping Bunny (anchor: feet at y = 0) ===== */
function bunnyRunnerSvg(opts = {}){
 const power = opts.power || null;
 const step = opts.step || 0;
 const air = !!opts.air;
 const facing = opts.facing === -1 ? -1 : 1;
 const legA = air ? -20 : Math.sin(step) * 18;
 const legB = air ? 18 : -Math.sin(step) * 18;
 const earTilt = air ? -16 : Math.sin(step * 1.4) * 7;
 const scale = power === 'giant' ? 1.62 : 1;

 const balloon = power === 'balloon'
  ? `<g transform="translate(-8 -96)">
      <path d="M8 58Q2 30 0 8" stroke="#FFFFFF" stroke-width="2.5" fill="none"/>
      <ellipse cx="0" cy="-14" rx="22" ry="26" fill="#FF5E89" stroke="#C42F5C" stroke-width="3"/>
      <path d="M-18 -14Q0 -30 18 -14" stroke="#FFE047" stroke-width="5" fill="none" stroke-linecap="round"/>
      <ellipse cx="-8" cy="-24" rx="5" ry="9" fill="#FFFFFF" opacity=".55" transform="rotate(-18 -8 -24)"/>
      <path d="M-4 12h8l-4 -5z" fill="#C42F5C"/>
     </g>`
  : '';
 const cape = power === 'cape'
  ? `<path d="M-8 -44Q-42 -42 -58 -24Q-40 -14 -24 -22Q-10 -14 -2 -26Z" fill="#E5432D" stroke="#A62B1A" stroke-width="2.5" stroke-linejoin="round"/>
     <path d="M-8 -40H6" stroke="#FFCF33" stroke-width="5" stroke-linecap="round"/>`
  : '';
 const giantAura = power === 'giant'
  ? '<circle cx="0" cy="-34" r="50" fill="url(#bhGoldGlow)" opacity=".65"/>'
  : '';

 return `<g transform="scale(${(facing * scale).toFixed(2)} ${scale.toFixed(2)})">
  ${giantAura}
  ${balloon}
  ${cape}
  <!-- Fluffy tail -->
  <circle cx="-22" cy="-22" r="10" fill="#FFFFFF" stroke="#D5C8DF" stroke-width="2.5"/>
  <!-- Back leg -->
  <g transform="translate(-6 -16) rotate(${legB.toFixed(1)})">
   <ellipse cx="0" cy="10" rx="10" ry="6.5" fill="#EBE2F2" stroke="#9C8CAE" stroke-width="2.5"/>
  </g>
  <!-- Body -->
  <ellipse cx="-2" cy="-28" rx="22" ry="20" fill="#F8F3FC" stroke="#B5A4C7" stroke-width="3"/>
  <!-- Cute pink scarf -->
  <path d="M-14 -40Q0 -32 14 -40" stroke="#FF79A8" stroke-width="7" fill="none" stroke-linecap="round"/>
  <!-- Front leg -->
  <g transform="translate(8 -16) rotate(${legA.toFixed(1)})">
   <ellipse cx="2" cy="11" rx="11" ry="7" fill="#FFFFFF" stroke="#9C8CAE" stroke-width="2.5"/>
  </g>
  <!-- Head -->
  <g transform="translate(4 -48)">
   <!-- Ears -->
   <g transform="translate(-10 -12) rotate(${(-14 + earTilt).toFixed(1)})">
    <ellipse cx="0" cy="-20" rx="7.5" ry="22" fill="#F8F3FC" stroke="#B5A4C7" stroke-width="2.8"/>
    <ellipse cx="0" cy="-19" rx="3.8" ry="14" fill="#FFC4D9"/>
   </g>
   <g transform="translate(4 -14) rotate(${(6 + earTilt * .8).toFixed(1)})">
    <ellipse cx="0" cy="-21" rx="7.5" ry="23" fill="#FFFFFF" stroke="#B5A4C7" stroke-width="2.8"/>
    <ellipse cx="0" cy="-20" rx="3.8" ry="14" fill="#FFC4D9"/>
   </g>
   <ellipse cx="0" cy="0" rx="21" ry="18" fill="#FFFFFF" stroke="#B5A4C7" stroke-width="3"/>
   <!-- Rosy cheek, eye, nose & smile -->
   <ellipse cx="10" cy="6" rx="5" ry="3.2" fill="#FF9EC0" opacity=".68"/>
   <circle cx="9" cy="-3" r="3.6" fill="#2B2440"/>
   <circle cx="10.2" cy="-4.3" r="1.3" fill="#FFFFFF"/>
   <circle cx="20" cy="2" r="3.2" fill="#FF79A8"/>
   <path d="M13 8Q17 11 20 7" stroke="#6E5A80" stroke-width="2.2" fill="none" stroke-linecap="round"/>
  </g>
  ${pilotHatOverlay()}
 </g>`;
}

function rescueBirdSvg(flap = 0){
 const wy = Math.sin(flap) * 18;
 return `<g>
  <path d="M-24 0Q-40 -6 -48 -14L-38 2L-48 14Z" fill="#4BA8E6" stroke="#256CA1" stroke-width="2.5" stroke-linejoin="round"/>
  <path d="M-4 -4Q-14 ${(wy - 34).toFixed(1)} 16 ${(wy - 22).toFixed(1)}Q8 -4 -4 -4Z" fill="#8FE0FF" stroke="#256CA1" stroke-width="2.8" stroke-linejoin="round"/>
  <ellipse cx="0" cy="2" rx="24" ry="16" fill="#63C8FF" stroke="#256CA1" stroke-width="3"/>
  <circle cx="18" cy="-8" r="13" fill="#63C8FF" stroke="#256CA1" stroke-width="3"/>
  <path d="M29 -9L42 -5L29 -1Z" fill="#FFCF33" stroke="#C98A00" stroke-width="2" stroke-linejoin="round"/>
  <circle cx="22" cy="-10" r="3" fill="#22304F"/>
  <circle cx="23" cy="-11" r="1" fill="#FFFFFF"/>
  <path d="M-6 4Q6 ${(wy + 24).toFixed(1)} 18 6Z" fill="#A6ECFF" stroke="#256CA1" stroke-width="2.5" stroke-linejoin="round"/>
 </g>`;
}

/* ===== Collectibles & Power-Up Props ===== */
function carrotSvg(){
 return `<g transform="rotate(-20)">
  <path d="M0 -18Q-10 -30 -4 -36Q2 -26 0 -18Q8 -30 14 -24Q6 -16 0 -18z" fill="#4DAF4F" stroke="#2F7D32" stroke-width="2" stroke-linejoin="round"/>
  <path d="M-11 -16Q0 -22 11 -16L3 24Q0 30 -3 24Z" fill="#FF8A2B" stroke="#C95912" stroke-width="2.8" stroke-linejoin="round"/>
  <path d="M-6 -6H3M-4 5H4" stroke="#E06319" stroke-width="2.5" stroke-linecap="round"/>
 </g>`;
}

function acornSvg(found = true){
 if(!found){
  return `<g opacity=".32"><path d="M-12 -4Q0 -22 12 -4Z" fill="#7A8CA6"/><path d="M-10 -4Q-12 16 0 22T10 -4Z" fill="#A6B5C9"/></g>`;
 }
 return `<g>
  <circle r="28" fill="url(#bhGoldGlow)" opacity=".65"/>
  <rect x="-2.5" y="-26" width="5" height="9" rx="2.5" fill="#7A4C1E"/>
  <path d="M-14 -4Q-16 18 0 24T14 -4Z" fill="#FFD947" stroke="#C98A00" stroke-width="3" stroke-linejoin="round"/>
  <path d="M-17 -3Q-17 -20 0 -20T17 -3Q0 2 -17 -3Z" fill="#C97E2C" stroke="#7A4C1E" stroke-width="3" stroke-linejoin="round"/>
  <ellipse cx="-5" cy="6" rx="3.5" ry="7" fill="#FFF8BA" opacity=".75"/>
 </g>`;
}

function surpriseBoxSvg(opened = false){
 if(opened){
  return `<g opacity=".52">
   <rect x="-22" y="-12" width="44" height="32" rx="7" fill="#B5936E" stroke="#6E4E2E" stroke-width="3"/>
   <path d="M-24 -12H24" stroke="#6E4E2E" stroke-width="5" stroke-linecap="round"/>
  </g>`;
 }
 return `<g>
  <rect x="-24" y="-24" width="48" height="48" rx="10" fill="#FFCF33" stroke="#C98A00" stroke-width="4"/>
  <rect x="-20" y="-20" width="40" height="10" rx="4" fill="#FFF099" opacity=".6"/>
  <text y="11" text-anchor="middle" font-size="30" font-weight="900" fill="#FFFFFF" stroke="#B87A00" stroke-width="1.5" style="font-family:inherit">?</text>
 </g>`;
}

function powerBadgeSvg(power){
 if(power === 'balloon'){
  return `<g><ellipse cy="-3" rx="12" ry="14" fill="#FF5E89" stroke="#fff" stroke-width="2"/><line x1="0" y1="11" x2="0" y2="20" stroke="#fff" stroke-width="2"/></g>`;
 }
 if(power === 'cape'){
  return `<path d="M-16 10L-6 -12H10L16 10Q0 18 -16 10z" fill="#E5432D" stroke="#FFCF33" stroke-width="2.5" stroke-linejoin="round"/>`;
 }
 return `<g transform="scale(.72)">${carrotSvg()}</g>`;
}

function invitationSvg(s = 1){
 return `<g transform="scale(${s})">
  <circle r="36" fill="url(#bhGoldGlow)" opacity=".6"/>
  <rect x="-28" y="-20" width="56" height="40" rx="6" fill="#FFF8E3" stroke="#D9A64C" stroke-width="3.5"/>
  <path d="M-26 -18L0 4L26 -18" fill="none" stroke="#E8B85C" stroke-width="3.5" stroke-linejoin="round"/>
  <circle cx="0" cy="4" r="9" fill="#F0507E" stroke="#C42F5C" stroke-width="2"/>
  <g transform="translate(0 4)">${STAR_SVG(5.5, '#FFE047')}</g>
  <g transform="translate(22 -22)">${STAR_SVG(8, '#FFE047')}</g>
 </g>`;
}

/* ===== Meadow Props ===== */
function flowerSvg(squish = 0, helper = false){
 const sy = 1 - squish * 0.4;
 const pet = helper ? '#7CE8FF' : '#FF79B0';
 const rim = helper ? '#298EC4' : '#C93D7A';
 return `<g transform="scale(${(1 + squish * .22).toFixed(2)} ${sy.toFixed(2)})">
  <rect x="-5" y="-34" width="10" height="36" rx="4" fill="#3FA34D" stroke="#266E31" stroke-width="2.5"/>
  <ellipse cx="-14" cy="-12" rx="11" ry="5" fill="#5CC95B" transform="rotate(-24 -14 -12)"/>
  <ellipse cx="14" cy="-12" rx="11" ry="5" fill="#5CC95B" transform="rotate(24 14 -12)"/>
  <g transform="translate(0 -38)">
   <circle cx="-16" cy="0" r="12" fill="${pet}" stroke="${rim}" stroke-width="2.5"/>
   <circle cx="16" cy="0" r="12" fill="${pet}" stroke="${rim}" stroke-width="2.5"/>
   <circle cx="0" cy="-12" r="12" fill="${pet}" stroke="${rim}" stroke-width="2.5"/>
   <circle cx="0" cy="10" r="11" fill="${pet}" stroke="${rim}" stroke-width="2.5"/>
   <circle cx="0" cy="-2" r="13" fill="#FFCF33" stroke="#D99B16" stroke-width="2.5"/>
  </g>
 </g>`;
}

function burrowSvg(){
 return `<g>
  <ellipse cx="0" cy="0" rx="40" ry="14" fill="#8C5936" stroke="#523018" stroke-width="3"/>
  <path d="M-28 0Q-28 -36 0 -36T28 0Z" fill="#4A2E1B" stroke="#8C5936" stroke-width="6"/>
  <g transform="translate(0 -58)" class="bob">
   <circle r="14" fill="#FFCF33" stroke="#fff" stroke-width="2.5"/>
   <path d="M0 -6V5M-5 0L0 6L5 0" stroke="#34508F" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
  </g>
 </g>`;
}

function hedgehogSvg(awake = false){
 return `<g>
  <path d="M-26 0Q-30 -28 0 -32T26 0Z" fill="#7D5234" stroke="#472A18" stroke-width="3" stroke-linejoin="round"/>
  <path d="M-24 -12L-30 -20M-14 -24L-18 -34M-2 -30L0 -40M10 -24L14 -34M22 -14L28 -22" stroke="#5C3A22" stroke-width="4" stroke-linecap="round"/>
  <path d="M6 -4Q24 -20 30 -2Q22 2 6 -4Z" fill="#E8C7A2" stroke="#9C714A" stroke-width="2.5"/>
  <circle cx="30" cy="-4" r="3.5" fill="#2B2440"/>
  ${awake
   ? '<circle cx="19" cy="-8" r="3.5" fill="#2B2440"/><circle cx="20" cy="-9" r="1.2" fill="#fff"/>'
   : '<path d="M15 -8q4 4 8 0" stroke="#2B2440" stroke-width="2.5" fill="none" stroke-linecap="round"/><text x="18" y="-36" font-size="14" font-weight="900" fill="#34508F" style="font-family:inherit">Z</text>'}
 </g>`;
}

/* ===== Beach Props ===== */
function crabSvg(clawUp = false){
 const cy = clawUp ? -16 : -6;
 return `<g>
  <ellipse cx="0" cy="-12" rx="22" ry="15" fill="#F0544F" stroke="#A62B28" stroke-width="3"/>
  <path d="M-16 ${cy}L-28 ${(cy - 14)}Q-38 -28 -22 -30Q-20 -20 -12 -14" fill="#F0544F" stroke="#A62B28" stroke-width="2.5" stroke-linejoin="round"/>
  <path d="M16 ${cy}L28 ${(cy - 14)}Q38 -28 22 -30Q20 -20 12 -14" fill="#F0544F" stroke="#A62B28" stroke-width="2.5" stroke-linejoin="round"/>
  <circle cx="-8" cy="-26" r="5" fill="#fff" stroke="#A62B28" stroke-width="2"/><circle cx="8" cy="-26" r="5" fill="#fff" stroke="#A62B28" stroke-width="2"/>
  <circle cx="-8" cy="-26" r="2.5" fill="#22304F"/><circle cx="8" cy="-26" r="2.5" fill="#22304F"/>
  <path d="M-6 -8Q0 -3 6 -8" stroke="#6E1E1B" stroke-width="2.2" fill="none" stroke-linecap="round"/>
 </g>`;
}

function beachBallSvg(rot = 0){
 return `<g transform="rotate(${rot.toFixed(0)})">
  <circle r="22" fill="#FFFFFF" stroke="#34508F" stroke-width="3"/>
  <path d="M0 -22A22 22 0 0 1 20 8L0 0Z" fill="#FF5E89"/>
  <path d="M0 -22A22 22 0 0 0 -20 8L0 0Z" fill="#48C2E8"/>
  <path d="M-20 8A22 22 0 0 0 20 8L0 0Z" fill="#FFCF33"/>
  <circle r="5" fill="#FFFFFF" stroke="#34508F" stroke-width="2"/>
 </g>`;
}

function bubbleSvg(r = 22){
 return `<circle r="${r}" fill="url(#bhBubbleGrad)" stroke="#FFFFFF" stroke-width="2.5"/>
  <ellipse cx="${(-r * .32).toFixed(1)}" cy="${(-r * .34).toFixed(1)}" rx="${(r * .25).toFixed(1)}" ry="${(r * .14).toFixed(1)}" fill="#fff" opacity=".8" transform="rotate(-28 ${(-r * .32).toFixed(1)} ${(-r * .34).toFixed(1)})"/>`;
}

/* ===== Snow Props ===== */
function snowballSvg(r = 22, rot = 0){
 return `<g transform="rotate(${rot.toFixed(0)})">
  <circle r="${r}" fill="#F7FCFF" stroke="#8EB8D9" stroke-width="3"/>
  <circle cx="${(-r * .28).toFixed(1)}" cy="${(-r * .28).toFixed(1)}" r="${(r * .22).toFixed(1)}" fill="#FFFFFF"/>
  <circle cx="${(r * .32).toFixed(1)}" cy="${(r * .18).toFixed(1)}" r="${(r * .12).toFixed(1)}" fill="#D4EBFA"/>
  <circle cx="${(-r * .18).toFixed(1)}" cy="${(r * .36).toFixed(1)}" r="${(r * .1).toFixed(1)}" fill="#D4EBFA"/>
 </g>`;
}

function penguinSvg(sliding = false){
 if(sliding){
  return `<g>
   <path d="M-12 -14L-32 -22" stroke="#E5432D" stroke-width="6" stroke-linecap="round"/>
   <ellipse cx="0" cy="-10" rx="26" ry="13" fill="#2A344D" stroke="#151C2E" stroke-width="3"/>
   <ellipse cx="2" cy="-5" rx="20" ry="7" fill="#FFFFFF"/>
   <circle cx="20" cy="-16" r="13" fill="#2A344D" stroke="#151C2E" stroke-width="3"/>
   <circle cx="24" cy="-19" r="3" fill="#FFFFFF"/><circle cx="25" cy="-19" r="1.5" fill="#111"/>
   <path d="M32 -16L43 -12L32 -8Z" fill="#FF9A3C" stroke="#C96B12" stroke-width="2" stroke-linejoin="round"/>
   <ellipse cx="-26" cy="-6" rx="7" ry="4" fill="#FF9A3C"/>
  </g>`;
 }
 return `<g>
  <ellipse cx="-8" cy="0" rx="8" ry="4" fill="#FF9A3C"/><ellipse cx="8" cy="0" rx="8" ry="4" fill="#FF9A3C"/>
  <ellipse cx="0" cy="-22" rx="18" ry="22" fill="#2A344D" stroke="#151C2E" stroke-width="3"/>
  <ellipse cx="0" cy="-18" rx="11" ry="15" fill="#FFFFFF"/>
  <path d="M-14 -32H14" stroke="#E5432D" stroke-width="6" stroke-linecap="round"/>
  <circle cx="-6" cy="-38" r="3" fill="#fff"/><circle cx="6" cy="-38" r="3" fill="#fff"/>
  <circle cx="-6" cy="-38" r="1.5" fill="#111"/><circle cx="6" cy="-38" r="1.5" fill="#111"/>
  <path d="M-5 -33L0 -27L5 -33Z" fill="#FF9A3C"/>
 </g>`;
}

/* ===== Builder Bridge, Finish Gate & Party Art ===== */
function bridgeSvg(wPx){
 const planks = Math.max(2, Math.round(wPx / 28));
 const pw = wPx / planks;
 let html = `<rect x="0" y="0" width="${wPx}" height="18" rx="6" fill="#C48543" stroke="#7A4C1E" stroke-width="3"/>`;
 for(let i = 1; i < planks; i++){
  html += `<line x1="${(i * pw).toFixed(1)}" y1="2" x2="${(i * pw).toFixed(1)}" y2="16" stroke="#7A4C1E" stroke-width="2"/>`;
 }
 html += `<path d="M0 0Q${(wPx / 2).toFixed(1)} -14 ${wPx} 0" fill="none" stroke="#FFCF33" stroke-width="4" stroke-dasharray="8 6"/>`;
 return html;
}

function finishGateSvg(){
 const bear = Playroom.characters && Playroom.characters.bear
  ? `<g transform="translate(68 6) scale(.38)">${Playroom.characters.bear.render(false)}</g>`
  : '';
 return `<g>
  <rect x="-56" y="-128" width="12" height="128" rx="5" fill="#FFFFFF" stroke="#D99B16" stroke-width="3"/>
  <rect x="44" y="-128" width="12" height="128" rx="5" fill="#FFFFFF" stroke="#D99B16" stroke-width="3"/>
  <path d="M-64 -124Q0 -158 64 -124" fill="none" stroke="#FF79B0" stroke-width="14" stroke-linecap="round"/>
  <g transform="translate(-32 -134)">${STAR_SVG(9, '#FFE047')}</g>
  <g transform="translate(0 -144)">${STAR_SVG(12, '#FFE047')}</g>
  <g transform="translate(32 -134)">${STAR_SVG(9, '#FFE047')}</g>
  <g transform="translate(0 -66)" class="bob">${invitationSvg(1.05)}</g>
  ${bear}
 </g>`;
}

function partyCakeSvg(){
 return `<g>
  <ellipse cx="0" cy="18" rx="76" ry="18" fill="#FFFFFF" stroke="#B8C9DB" stroke-width="3"/>
  <rect x="-58" y="-32" width="116" height="48" rx="10" fill="#FF9EC0" stroke="#C94B78" stroke-width="3.5"/>
  <path d="M-58 -24Q-42 -8 -26 -24T6 -24T38 -24T58 -24V-32H-58Z" fill="#FFFDF5"/>
  <rect x="-40" y="-70" width="80" height="40" rx="8" fill="#FFE887" stroke="#C99616" stroke-width="3.5"/>
  <path d="M-40 -62Q-26 -50 -12 -62T16 -62T40 -62V-70H-40Z" fill="#FFFDF5"/>
  ${[-18, 0, 18].map(x => `<rect x="${x - 3}" y="-92" width="6" height="22" rx="2" fill="#58B6F0"/><ellipse cx="${x}" cy="-98" rx="5" ry="8" fill="#FFCF33"/>`).join('')}
 </g>`;
}

function toolIconSvg(tool){
 switch(tool){
  case 'ground':
   return `<rect x="-20" y="-12" width="40" height="28" rx="5" fill="#B07B4A" stroke="#7A4C1E" stroke-width="2.5"/><rect x="-20" y="-14" width="40" height="10" rx="4" fill="#5CC95B"/>`;
  case 'flower':
   return `<g transform="translate(0 20) scale(.68)">${flowerSvg(0, false)}</g>`;
  case 'carrot':
   return `<g transform="scale(.86)">${carrotSvg()}</g>`;
  case 'box':
   return `<g transform="scale(.78)">${surpriseBoxSvg(false)}</g>`;
  case 'acorn':
   return `<g transform="scale(.88)">${acornSvg(true)}</g>`;
  case 'hedgehog':
   return `<g transform="translate(-2 10) scale(.76)">${hedgehogSvg(false)}</g>`;
  case 'erase':
   return `<circle r="19" fill="#E54848"/><path d="M-8 -8L8 8M8 -8L-8 8" stroke="#fff" stroke-width="4.5" stroke-linecap="round"/>`;
  default:
   return `<circle r="16" fill="#FFCF33"/>`;
 }
}

/* ===== Dashboard Card Icon ===== */
const CARD_ICON_SVG =
 `<ellipse cx="0" cy="58" rx="68" ry="18" fill="#5CC95B"/>` +
 `<g transform="translate(-44 62) scale(.85)">${flowerSvg(0, false)}</g>` +
 `<g transform="translate(50 -36) scale(.82)">${acornSvg(true)}</g>` +
 `<g transform="translate(-48 -38) scale(.78)">${carrotSvg()}</g>` +
 `<g transform="translate(0 38) scale(1.06)">${bunnyRunnerSvg({ power: 'cape', air: true, facing: 1 })}</g>`;

BH.art = {
 GAME_DEFS,
 STAR_SVG,
 bunnyRunnerSvg,
 rescueBirdSvg,
 carrotSvg,
 acornSvg,
 surpriseBoxSvg,
 powerBadgeSvg,
 invitationSvg,
 flowerSvg,
 burrowSvg,
 hedgehogSvg,
 crabSvg,
 beachBallSvg,
 bubbleSvg,
 snowballSvg,
 penguinSvg,
 bridgeSvg,
 finishGateSvg,
 partyCakeSvg,
 toolIconSvg,
 CARD_ICON_SVG
};

/* Export read-only keepsake art for Home Treasure Box */
Playroom.bunnyHopArt = {
 invitationSvg,
 acornSvg
};
})();
