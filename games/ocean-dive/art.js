(function(){
'use strict';

const Playroom = window.Playroom = window.Playroom || {};
const OD = Playroom.oceanDive = Playroom.oceanDive || {};
const D = OD.data;

/* ===== Color interpolation ===== */
function parseHex(h){
 const n = parseInt(h.slice(1), 16);
 return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function lerpHex(a, b, t){
 const u = Math.max(0, Math.min(1, t));
 const ca = parseHex(a);
 const cb = parseHex(b);
 const r = Math.round(ca[0] + (cb[0] - ca[0]) * u);
 const g = Math.round(ca[1] + (cb[1] - ca[1]) * u);
 const bl = Math.round(ca[2] + (cb[2] - ca[2]) * u);
 return `rgb(${r},${g},${bl})`;
}

/* ===== SVG Defs ===== */
const GAME_DEFS = `
<linearGradient id="odOceanGrad" x1="0" y1="0" x2="0" y2="1">
 <stop id="odOceanStop0" offset="0%" stop-color="#43D2EA"/>
 <stop id="odOceanStop1" offset="100%" stop-color="#1E8EB8"/>
</linearGradient>
<linearGradient id="odSunRay" x1="0" y1="0" x2="0" y2="1">
 <stop offset="0%" stop-color="#FFFBE0" stop-opacity=".42"/>
 <stop offset="100%" stop-color="#FFFBE0" stop-opacity="0"/>
</linearGradient>
<linearGradient id="odBeamGrad" x1="0" y1="0" x2="1" y2="0">
 <stop offset="0%" stop-color="#FFF6A8" stop-opacity=".62"/>
 <stop offset="65%" stop-color="#FFF6A8" stop-opacity=".2"/>
 <stop offset="100%" stop-color="#FFF6A8" stop-opacity="0"/>
</linearGradient>
<radialGradient id="odGoldGlow" cx="50%" cy="50%" r="50%">
 <stop offset="0%" stop-color="#FFF199" stop-opacity=".85"/>
 <stop offset="60%" stop-color="#FFD23F" stop-opacity=".28"/>
 <stop offset="100%" stop-color="#FFD23F" stop-opacity="0"/>
</radialGradient>
<radialGradient id="odCyanGlow" cx="50%" cy="50%" r="50%">
 <stop offset="0%" stop-color="#87F9FF" stop-opacity=".85"/>
 <stop offset="55%" stop-color="#30C8FF" stop-opacity=".25"/>
 <stop offset="100%" stop-color="#30C8FF" stop-opacity="0"/>
</radialGradient>
<radialGradient id="odPinkGlow" cx="50%" cy="50%" r="50%">
 <stop offset="0%" stop-color="#FFD0F2" stop-opacity=".82"/>
 <stop offset="60%" stop-color="#F57AC9" stop-opacity=".22"/>
 <stop offset="100%" stop-color="#F57AC9" stop-opacity="0"/>
</radialGradient>
<radialGradient id="odPearlGlow" cx="38%" cy="34%" r="68%">
 <stop offset="0%" stop-color="#FFFFFF" stop-opacity=".98"/>
 <stop offset="55%" stop-color="#FFE8F7" stop-opacity=".75"/>
 <stop offset="100%" stop-color="#BFE6FF" stop-opacity="0"/>
</radialGradient>
<linearGradient id="odRainbowGrad" x1="0" y1="1" x2="1" y2="0">
 <stop offset="0%" stop-color="#FF5E89"/>
 <stop offset="28%" stop-color="#FFAE42"/>
 <stop offset="55%" stop-color="#FFE45E"/>
 <stop offset="78%" stop-color="#5CE1A8"/>
 <stop offset="100%" stop-color="#78B8FF"/>
</linearGradient>
<radialGradient id="odBubbleGrad" cx="35%" cy="32%" r="68%">
 <stop offset="0%" stop-color="#FFFFFF" stop-opacity=".88"/>
 <stop offset="55%" stop-color="#B8F0FF" stop-opacity=".35"/>
 <stop offset="100%" stop-color="#6DD5FA" stop-opacity=".55"/>
</radialGradient>
<linearGradient id="odSandGrad" x1="0" y1="0" x2="0" y2="1">
 <stop offset="0%" stop-color="#F5DC9C"/>
 <stop offset="100%" stop-color="#D4AE6A"/>
</linearGradient>
<linearGradient id="odDeepSand" x1="0" y1="0" x2="0" y2="1">
 <stop offset="0%" stop-color="#22305A"/>
 <stop offset="100%" stop-color="#111834"/>
</linearGradient>
<linearGradient id="odTankGlass" x1="0" y1="0" x2="1" y2="0">
 <stop offset="0%" stop-color="#FFFFFF" stop-opacity=".2"/>
 <stop offset="12%" stop-color="#FFFFFF" stop-opacity=".04"/>
 <stop offset="88%" stop-color="#FFFFFF" stop-opacity=".03"/>
 <stop offset="100%" stop-color="#FFFFFF" stop-opacity=".18"/>
</linearGradient>
<linearGradient id="odSubBody" x1="0" y1="0" x2="0" y2="1">
 <stop offset="0%" stop-color="#FFE052"/>
 <stop offset="65%" stop-color="#FFB921"/>
 <stop offset="100%" stop-color="#E6930B"/>
</linearGradient>
<linearGradient id="odBookPage" x1="0" y1="0" x2="0" y2="1">
 <stop offset="0%" stop-color="#FFFDF5"/>
 <stop offset="100%" stop-color="#F6ECD5"/>
</linearGradient>
<filter id="odSil">
 <feColorMatrix type="matrix" values="0 0 0 0 0.14  0 0 0 0 0.29  0 0 0 0 0.48  0 0 0 0.42 0"/>
</filter>
<mask id="odDarkMask" maskUnits="userSpaceOnUse" x="-1600" y="-1200" width="3200" height="2400">
 <rect x="-1600" y="-1200" width="3200" height="2400" fill="#FFFFFF"/>
 <g id="odBeamCut"></g>
</mask>
<clipPath id="odPhotoClip">
 <rect x="-66" y="-48" width="132" height="92" rx="8"/>
</clipPath>`;

/* ===== Reusable SVG Art ===== */
const STAR_SVG = (r = 12, fill = '#FFCF33') =>
 `<path d="M0 ${-r}l${(r * .29).toFixed(1)} ${(r * .61).toFixed(1)} ${(r * .67).toFixed(1)} ${(r * .09).toFixed(1)} ${(-r * .49).toFixed(1)} ${(r * .47).toFixed(1)} ${(r * .12).toFixed(1)} ${(r * .66).toFixed(1)} ${(-r * .59).toFixed(1)} ${(-r * .32).toFixed(1)} ${(-r * .59).toFixed(1)} ${(r * .32).toFixed(1)} ${(r * .12).toFixed(1)} ${(-r * .66).toFixed(1)} ${(-r * .49).toFixed(1)} ${(-r * .47).toFixed(1)} ${(r * .67).toFixed(1)} ${(-r * .09).toFixed(1)}z" fill="${fill}"/>`;

const HEART_SVG = (s = 1, fill = '#FF5E89') =>
 `<path transform="scale(${s})" d="M0 10Q-14 -2 -10 -9 -5 -15 0 -6 5 -15 10 -9 14 -2 0 10z" fill="${fill}"/>`;

function pilotHeadSvg(pilot, scale = 1){
 const ch = Playroom.characters && Playroom.characters[pilot];
 if(ch && ch.render){
  return `<g transform="scale(${scale}) translate(0 78)">${ch.render(false)}</g>`;
 }
 if(pilot === 'frog'){
  return `<g transform="scale(${scale})"><circle cx="-18" cy="-24" r="12" fill="#6CBF5B"/><circle cx="18" cy="-24" r="12" fill="#6CBF5B"/><ellipse rx="30" ry="25" fill="#6CBF5B"/><circle cx="-10" cy="-4" r="4" fill="#2B2440"/><circle cx="10" cy="-4" r="4" fill="#2B2440"/></g>`;
 }
 return `<g transform="scale(${scale})"><ellipse cx="-16" cy="-26" rx="9" ry="18" fill="#F4EFF7"/><ellipse cx="16" cy="-26" rx="9" ry="18" fill="#F4EFF7"/><ellipse rx="28" ry="24" fill="#F4EFF7"/><circle cx="-10" cy="-4" r="4" fill="#2B2440"/><circle cx="10" cy="-4" r="4" fill="#2B2440"/></g>`;
}

function pilotHatOverlay(pilot){
 if(!Playroom.progress || !Playroom.progress.getWearPilotHat || !Playroom.progress.getWearPilotHat()) return '';
 const hatKey = Playroom.progress.getPilotHat ? Playroom.progress.getPilotHat(pilot) : null;
 const hats = Playroom.dressUpArt && Playroom.dressUpArt.hats;
 if(!hatKey || !hats || !hats[hatKey]) return '';
 return `<g transform="translate(0 -148)">${hats[hatKey]}</g>`;
}

function submarineSvg(pilot, s = 1, headlightOn = false){
 const ch = Playroom.characters && Playroom.characters[pilot];
 const pilotArt = ch ? `<g transform="translate(0 15) scale(.24)">${ch.render(false)}${pilotHatOverlay(pilot)}</g>` : pilotHeadSvg(pilot, 0.25);
 return `<g transform="scale(${s})">
  <g class="od-prop">
   <path d="M-74 0L-94 -18L-98 0L-94 18z" fill="#E5533D" stroke="#A62B1A" stroke-width="3" stroke-linejoin="round"/>
  </g>
  <rect x="-78" y="-9" width="18" height="18" rx="6" fill="#D97E0B"/>
  <path d="M-6 -46V-72Q-6 -80 4 -80H18" fill="none" stroke="#E6930B" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/>
  <rect x="14" y="-87" width="10" height="14" rx="4" fill="#3B5B99"/>
  <rect x="20" y="-85" width="4" height="10" rx="2" fill="#A8ECFF"/>
  <path d="M-26 -38Q-24 -58 0 -58T26 -38z" fill="#FFCA2E" stroke="#C97F06" stroke-width="4"/>
  <ellipse cx="0" cy="0" rx="68" ry="44" fill="url(#odSubBody)" stroke="#C97F06" stroke-width="4.5"/>
  <path d="M-64 10H64" stroke="#E5533D" stroke-width="10" stroke-linecap="round" opacity=".92"/>
  <path d="M-50 -24Q0 -38 48 -20" fill="none" stroke="#FFF4B0" stroke-width="6" stroke-linecap="round" opacity=".75"/>
  <path d="M-16 34L-34 52H8L12 34z" fill="#E5533D" stroke="#A62B1A" stroke-width="3" stroke-linejoin="round"/>
  <circle cx="-48" cy="24" r="3" fill="#C97F06"/><circle cx="-30" cy="28" r="3" fill="#C97F06"/><circle cx="32" cy="28" r="3" fill="#C97F06"/><circle cx="48" cy="22" r="3" fill="#C97F06"/>
  <circle cx="8" cy="-4" r="28" fill="#2A5B8F" stroke="#FFF3B8" stroke-width="7"/>
  <circle cx="8" cy="-4" r="26" fill="none" stroke="#C97F06" stroke-width="2.5"/>
  <g id="odSubPilot" transform="translate(8 -4)">${pilotArt}</g>
  <path d="M-10 -18q10-12 24-9" fill="none" stroke="#FFFFFF" stroke-width="4" stroke-linecap="round" opacity=".55"/>
  <circle cx="-38" cy="-4" r="11" fill="#7CE4FF" stroke="#FFF3B8" stroke-width="4"/>
  <rect x="61" y="-12" width="14" height="22" rx="6" fill="#466080" stroke="#22344D" stroke-width="2.5"/>
  <ellipse cx="75" cy="-1" rx="5" ry="9" fill="${headlightOn ? '#FFF8B0' : '#B9D6EB'}"/>
  ${headlightOn ? '<circle cx="78" cy="-1" r="16" fill="url(#odGoldGlow)"/>' : ''}
 </g>`;
}

function creatureSvg(id, opt = {}){
 const s = opt.scale || 1;
 const tint = opt.tint || null;
 const glow = opt.glow !== undefined ? opt.glow : true;
 let body = '';
 switch(id){
  case 'clownfish':
   body = `
    <path d="M-26 0L-46 -18Q-50 0 -46 18z" fill="#FF7A2F" stroke="#C4440D" stroke-width="3" stroke-linejoin="round"/>
    <path d="M-10 -22Q4 -34 16 -20" fill="#FF7A2F" stroke="#C4440D" stroke-width="3" stroke-linecap="round"/>
    <path d="M-12 20Q2 30 12 20" fill="#FF7A2F" stroke="#C4440D" stroke-width="3"/>
    <ellipse cx="0" cy="0" rx="34" ry="23" fill="#FF7A2F" stroke="#C4440D" stroke-width="3.5"/>
    <path d="M-14 -21Q-8 0 -14 21M8 -22Q14 0 8 22" stroke="#FFFFFF" stroke-width="10" fill="none" stroke-linecap="butt"/>
    <path d="M-14 -21Q-8 0 -14 21M8 -22Q14 0 8 22" stroke="#243047" stroke-width="2" fill="none"/>
    <path d="M-32 -12Q-28 0 -32 12" stroke="#FFFFFF" stroke-width="5" fill="none"/>
    <circle cx="20" cy="-5" r="6" fill="#FFFFFF"/><circle cx="22" cy="-5" r="3.2" fill="#22304F"/><circle cx="23" cy="-6.5" r="1.2" fill="#FFFFFF"/>
    <path d="M24 6Q29 9 32 5" stroke="#8C2F08" stroke-width="2.5" fill="none" stroke-linecap="round"/>`;
   break;
  case 'seahorse':
  case 'golden_seahorse': {
   const isGold = id === 'golden_seahorse';
   const c1 = isGold ? '#FFD84D' : '#FFB833';
   const c2 = isGold ? '#FFF6B0' : '#FFE399';
   const st = isGold ? '#C98A00' : '#C96F12';
   body = `${isGold && glow ? '<circle r="50" fill="url(#odGoldGlow)"/>' : ''}
    <path d="M-8 -8Q-26 -4 -22 10Q-18 18 -8 10" fill="${isGold ? '#FFF2A6' : '#FF914D'}" stroke="${st}" stroke-width="3" stroke-linejoin="round"/>
    <path d="M-2 -34Q12 -38 14 -26Q22 -24 28 -22Q28 -16 14 -16Q18 0 12 16Q6 34 -8 34Q-18 34 -18 24Q-18 16 -10 18Q-10 26 -4 24Q2 22 0 12Q-12 2 -8 -14Q-14 -28 -2 -34z" fill="${c1}" stroke="${st}" stroke-width="3.5" stroke-linejoin="round"/>
    <path d="M4 -8Q13 2 7 16Q1 20 -2 12Q-6 2 4 -8z" fill="${c2}" opacity=".85"/>
    <path d="M-6 -33L-10 -44L0 -36L6 -45L8 -32" fill="${isGold ? '#FFE97A' : '#FF7A2F'}" stroke="${st}" stroke-width="2.5" stroke-linejoin="round"/>
    <circle cx="7" cy="-24" r="5" fill="#FFFFFF"/><circle cx="8.5" cy="-24" r="2.8" fill="#22304F"/><circle cx="9.2" cy="-25.2" r="1" fill="#FFFFFF"/>
    ${isGold ? `<g transform="translate(26 -30)">${STAR_SVG(10, '#FFF8B8')}</g><g transform="translate(-26 22)">${STAR_SVG(7, '#FFE047')}</g>` : ''}`;
   break;
  }
  case 'turtle':
   body = `
    <path d="M-20 14L-38 28Q-30 34 -14 22z" fill="#6ED182" stroke="#2D7A43" stroke-width="3"/>
    <path d="M8 14L20 34Q30 30 22 10z" fill="#6ED182" stroke="#2D7A43" stroke-width="3"/>
    <path d="M6 -14L18 -30Q28 -26 20 -10z" fill="#6ED182" stroke="#2D7A43" stroke-width="3"/>
    <ellipse cx="-32" cy="-2" rx="18" ry="13" fill="#6ED182" stroke="#2D7A43" stroke-width="3"/>
    <path d="M-40 2Q-34 7 -28 2" stroke="#245C34" stroke-width="2.5" fill="none" stroke-linecap="round"/>
    <circle cx="-38" cy="-6" r="4.8" fill="#FFFFFF"/><circle cx="-40" cy="-6" r="2.6" fill="#22304F"/><circle cx="-39.5" cy="-7.2" r="1" fill="#FFFFFF"/>
    <ellipse cx="4" cy="0" rx="32" ry="22" fill="#3BA15E" stroke="#246B3B" stroke-width="3.5"/>
    <path d="M-12 -10L4 -18L20 -10L20 8L4 16L-12 8z" fill="#5FC47A" stroke="#246B3B" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M-24 2L-12 -10M-24 2L-12 8M20 -10L34 0M20 8L34 0" stroke="#246B3B" stroke-width="2.5"/>`;
   break;
  case 'dolphin':
   body = `
    <path d="M-44 6L-64 -10Q-56 6 -64 20Q-48 16 -44 6z" fill="#4BA8E6" stroke="#256CA1" stroke-width="3" stroke-linejoin="round"/>
    <path d="M-8 -18Q4 -40 16 -18z" fill="#4BA8E6" stroke="#256CA1" stroke-width="3" stroke-linejoin="round"/>
    <path d="M-48 6Q-24 -26 16 -20Q42 -16 56 -2Q46 6 38 6Q16 20 -18 16Q-38 14 -48 6z" fill="#63C0F7" stroke="#256CA1" stroke-width="3.5" stroke-linejoin="round"/>
    <path d="M-22 14Q10 18 38 4Q18 6 -20 6z" fill="#E3F5FF"/>
    <path d="M2 10L-12 28Q2 28 12 12z" fill="#4BA8E6" stroke="#256CA1" stroke-width="3" stroke-linejoin="round"/>
    <circle cx="28" cy="-8" r="5" fill="#FFFFFF"/><circle cx="30" cy="-8" r="2.7" fill="#22304F"/><circle cx="30.5" cy="-9.2" r="1" fill="#FFFFFF"/>
    <path d="M36 0Q44 3 52 -1" stroke="#256CA1" stroke-width="2.5" fill="none" stroke-linecap="round"/>`;
   break;
  case 'jellyfish':
   body = `
    <g stroke="#F078D8" stroke-width="5" fill="none" stroke-linecap="round" opacity=".88">
     <path d="M-18 10Q-24 28 -14 42T-18 58"/>
     <path d="M-6 12Q0 30 -8 46T-2 60"/>
     <path d="M6 12Q14 28 6 44T12 58"/>
     <path d="M18 10Q26 26 18 42T22 54"/>
    </g>
    <path d="M-32 10Q-34 -32 0 -32T32 10Q18 18 0 12T-32 10z" fill="#FF9BE9" stroke="#C94EB0" stroke-width="3.5" stroke-linejoin="round"/>
    <path d="M-18 -18Q0 -28 18 -16" fill="none" stroke="#FFE3FA" stroke-width="5" stroke-linecap="round" opacity=".8"/>
    <circle cx="-11" cy="-6" r="4.5" fill="#22304F"/><circle cx="11" cy="-6" r="4.5" fill="#22304F"/>
    <circle cx="-9.5" cy="-7.5" r="1.6" fill="#FFFFFF"/><circle cx="12.5" cy="-7.5" r="1.6" fill="#FFFFFF"/>
    <path d="M-6 3Q0 9 6 3" stroke="#9C2E85" stroke-width="2.5" fill="none" stroke-linecap="round"/>
    <ellipse cx="-20" cy="0" rx="4.5" ry="2.8" fill="#FF5EB0" opacity=".55"/>
    <ellipse cx="20" cy="0" rx="4.5" ry="2.8" fill="#FF5EB0" opacity=".55"/>`;
   break;
  case 'whale':
   body = `
    <g transform="translate(26 -40)" stroke="#B8F0FF" stroke-width="5" fill="none" stroke-linecap="round" opacity=".85">
     <path d="M0 0Q-14 -24 -26 -14"/>
     <path d="M0 0Q14 -24 26 -14"/>
     <path d="M0 0V-20"/>
    </g>
    <path d="M-66 4L-98 -18Q-90 6 -98 28L-64 12z" fill="#3B7BB8" stroke="#1E4B78" stroke-width="4" stroke-linejoin="round"/>
    <path d="M-74 6Q-62 -44 10 -42Q74 -40 82 2Q80 34 16 36Q-52 38 -74 6z" fill="#4D95D6" stroke="#1E4B78" stroke-width="4" stroke-linejoin="round"/>
    <path d="M-42 20Q16 36 74 16Q60 32 14 34Q-26 34 -42 20z" fill="#D9F0FF"/>
    <path d="M-12 28Q8 26 24 24M-2 32Q18 31 36 27M-24 24Q-4 23 12 20" stroke="#7AB5E6" stroke-width="2.5" fill="none" stroke-linecap="round"/>
    <path d="M8 18L-10 42Q14 40 28 20z" fill="#3B7BB8" stroke="#1E4B78" stroke-width="3.5" stroke-linejoin="round"/>
    <circle cx="48" cy="-4" r="6" fill="#FFFFFF"/><circle cx="50" cy="-4" r="3.2" fill="#1C2C4A"/><circle cx="51" cy="-5.5" r="1.2" fill="#FFFFFF"/>
    <path d="M40 12Q60 16 78 6" stroke="#1E4B78" stroke-width="3" fill="none" stroke-linecap="round"/>`;
   break;
  case 'octopus': {
   const oc = tint || '#FF6B9E';
   body = `
    <g stroke="${oc}" stroke-width="11" fill="none" stroke-linecap="round">
     <path d="M-24 14Q-42 26 -34 40"/>
     <path d="M-12 18Q-22 38 -8 44"/>
     <path d="M0 18Q0 40 10 44"/>
     <path d="M12 18Q24 38 28 32"/>
     <path d="M24 14Q42 22 40 8"/>
    </g>
    <path d="M-30 16Q-36 -34 0 -34T30 16Q12 24 -30 16z" fill="${oc}" stroke="#22304F" stroke-width="3.2" stroke-opacity=".45" stroke-linejoin="round"/>
    <circle cx="-16" cy="-16" r="5" fill="#FFFFFF" opacity=".32"/>
    <circle cx="14" cy="-22" r="3.5" fill="#FFFFFF" opacity=".28"/>
    <circle cx="-11" cy="-2" r="7" fill="#FFFFFF"/><circle cx="11" cy="-2" r="7" fill="#FFFFFF"/>
    <circle cx="-10" cy="-2" r="3.8" fill="#22304F"/><circle cx="12" cy="-2" r="3.8" fill="#22304F"/>
    <circle cx="-8.5" cy="-3.5" r="1.4" fill="#FFFFFF"/><circle cx="13.5" cy="-3.5" r="1.4" fill="#FFFFFF"/>
    <path d="M-6 11Q0 16 6 11" stroke="#5E2340" stroke-width="2.5" fill="none" stroke-linecap="round"/>`;
   break;
  }
  case 'squid':
   body = `
    <g stroke="#9B75E6" stroke-width="5" fill="none" stroke-linecap="round">
     <path d="M-16 14Q-22 32 -12 46"/>
     <path d="M-6 16Q-10 36 -2 48"/>
     <path d="M6 16Q10 36 4 48"/>
     <path d="M16 14Q24 32 14 46"/>
    </g>
    <path d="M-24 -22L0 -42L24 -22z" fill="#C9B0FF" stroke="#6E4CB5" stroke-width="3" stroke-linejoin="round"/>
    <path d="M-22 16Q-20 -26 0 -30T22 16z" fill="#B392F7" stroke="#6E4CB5" stroke-width="3.5" stroke-linejoin="round"/>
    <path d="M-12 -10Q0 -20 12 -10" fill="none" stroke="#E8DCFF" stroke-width="4" stroke-linecap="round" opacity=".7"/>
    <circle cx="-9" cy="2" r="6" fill="#FFFFFF"/><circle cx="9" cy="2" r="6" fill="#FFFFFF"/>
    <circle cx="-8.5" cy="2" r="3.2" fill="#22304F"/><circle cx="9.5" cy="2" r="3.2" fill="#22304F"/>
    <ellipse cx="-14" cy="10" rx="4" ry="2.2" fill="#FF8EC8" opacity=".6"/>
    <ellipse cx="14" cy="10" rx="4" ry="2.2" fill="#FF8EC8" opacity=".6"/>`;
   break;
  case 'manta':
   body = `
    <path d="M-38 2Q-66 10 -80 6" stroke="#2D4173" stroke-width="5" fill="none" stroke-linecap="round"/>
    <path d="M-40 0Q-12 -40 16 -24Q42 -12 48 0Q42 12 16 24Q-12 40 -40 0z" fill="#46619E" stroke="#24355C" stroke-width="3.5" stroke-linejoin="round"/>
    <path d="M-24 0Q-4 -20 20 -10Q34 -4 38 0Q34 4 20 10Q-4 20 -24 0z" fill="#DCEBFF" opacity=".88"/>
    <path d="M40 -8L56 -14M40 8L56 14" stroke="#2D4173" stroke-width="5" stroke-linecap="round"/>
    <circle cx="-6" cy="-14" r="3.2" fill="#A8D1FF" opacity=".7"/>
    <circle cx="8" cy="-18" r="2.5" fill="#A8D1FF" opacity=".7"/>
    <circle cx="-6" cy="14" r="3.2" fill="#A8D1FF" opacity=".7"/>
    <circle cx="28" cy="-8" r="3.5" fill="#1C2C4A"/><circle cx="28" cy="8" r="3.5" fill="#1C2C4A"/>`;
   break;
  case 'anglerfish':
   body = `${glow ? '<circle cx="42" cy="-24" r="30" fill="url(#odGoldGlow)"/>' : ''}
    <path d="M-28 0L-48 -14L-44 0L-48 14z" fill="#2A4663" stroke="#182B40" stroke-width="3" stroke-linejoin="round"/>
    <path d="M8 -22Q28 -44 42 -24" fill="none" stroke="#85C7E8" stroke-width="4" stroke-linecap="round"/>
    <circle cx="42" cy="-24" r="9" fill="#FFF38A" stroke="#FFBC26" stroke-width="2.5"/>
    <circle cx="40" cy="-26" r="3" fill="#FFFFFF"/>
    <ellipse cx="0" cy="0" rx="33" ry="27" fill="#395A7A" stroke="#182B40" stroke-width="3.5"/>
    <ellipse cx="0" cy="-14" rx="18" ry="8" fill="#527FA6" opacity=".6"/>
    <path d="M-8 14Q8 22 26 12" fill="none" stroke="#182B40" stroke-width="4" stroke-linecap="round"/>
    <path d="M2 15L5 9L8 16M14 15L17 8L20 14" fill="#FFFFFF"/>
    <circle cx="15" cy="-6" r="7" fill="#FFF8BA"/><circle cx="17" cy="-6" r="3.4" fill="#1B2A47"/><circle cx="18" cy="-7.5" r="1.2" fill="#FFFFFF"/>`;
   break;
  case 'glowfish':
   body = `${glow ? '<circle r="48" fill="url(#odCyanGlow)"/>' : ''}
    <path d="M-24 0L-42 -16Q-38 0 -42 16z" fill="#28C9FF" stroke="#1272B0" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M-4 -18Q6 -32 14 -16" fill="#7BF9FF" stroke="#1272B0" stroke-width="2.5"/>
    <ellipse cx="0" cy="0" rx="30" ry="19" fill="#26B8F5" stroke="#1272B0" stroke-width="3"/>
    <ellipse cx="0" cy="-4" rx="22" ry="9" fill="#8BFBFF" opacity=".75"/>
    <circle cx="-12" cy="7" r="3.5" fill="#FFF6A8"/>
    <circle cx="-2" cy="9" r="3.5" fill="#FFF6A8"/>
    <circle cx="8" cy="8" r="3.5" fill="#FFF6A8"/>
    <circle cx="18" cy="-4" r="6" fill="#FFFFFF"/><circle cx="20" cy="-4" r="3.2" fill="#15264A"/><circle cx="21" cy="-5.5" r="1.2" fill="#FFFFFF"/>`;
   break;
  case 'dumbo':
   body = `${glow ? '<circle r="48" fill="url(#odPinkGlow)"/>' : ''}
    <ellipse cx="-26" cy="-18" rx="18" ry="11" fill="#FFB8EC" stroke="#B8569C" stroke-width="3" transform="rotate(-22 -26 -18)"/>
    <ellipse cx="26" cy="-18" rx="18" ry="11" fill="#FFB8EC" stroke="#B8569C" stroke-width="3" transform="rotate(22 26 -18)"/>
    <path d="M-26 14Q-24 -28 0 -28T26 14Q14 26 0 22T-26 14z" fill="#FF9CE3" stroke="#B8569C" stroke-width="3.5" stroke-linejoin="round"/>
    <path d="M-14 -12Q0 -20 14 -12" fill="none" stroke="#FFE0F7" stroke-width="4" stroke-linecap="round" opacity=".8"/>
    <circle cx="-10" cy="-2" r="5" fill="#22304F"/><circle cx="10" cy="-2" r="5" fill="#22304F"/>
    <circle cx="-8.5" cy="-3.5" r="1.7" fill="#FFFFFF"/><circle cx="11.5" cy="-3.5" r="1.7" fill="#FFFFFF"/>
    <path d="M-6 8Q0 13 6 8" stroke="#993D7E" stroke-width="2.5" fill="none" stroke-linecap="round"/>
    <ellipse cx="-16" cy="4" rx="4" ry="2.4" fill="#FF6BBD" opacity=".55"/>
    <ellipse cx="16" cy="4" rx="4" ry="2.4" fill="#FF6BBD" opacity=".55"/>`;
   break;
  case 'bottle':
   body = `${glow ? '<circle r="46" fill="url(#odGoldGlow)" opacity=".65"/>' : ''}
    <g transform="rotate(-22)">
     <rect x="-18" y="-14" width="36" height="46" rx="14" fill="#9EE6DB" fill-opacity=".82" stroke="#3B9489" stroke-width="3.5"/>
     <rect x="-8" y="-32" width="16" height="20" rx="4" fill="#9EE6DB" fill-opacity=".85" stroke="#3B9489" stroke-width="3.5"/>
     <rect x="-7" y="-42" width="14" height="12" rx="3" fill="#C98A4B" stroke="#7A4C1E" stroke-width="3"/>
     <rect x="-7" y="-6" width="14" height="28" rx="4" fill="#FFF2CC" stroke="#C9A257" stroke-width="2.5" transform="rotate(14)"/>
     <path d="M-4 4H4" stroke="#E5533D" stroke-width="3" stroke-linecap="round" transform="rotate(14)"/>
     <path d="M-12 -4V20" stroke="#FFFFFF" stroke-width="3.5" stroke-linecap="round" opacity=".65"/>
    </g>
    <g transform="translate(24 -22)">${STAR_SVG(9, '#FFE047')}</g>`;
   break;
  default:
   body = `<circle r="24" fill="#FF7A2F"/>`;
 }
 return `<g transform="scale(${s})">${body}</g>`;
}

function hidingSpotSvg(type, opened = false, peekColor = '#FFFFFF'){
 if(type === 'shell'){
  return `<g>
   <path d="M-46 18Q-52 -24 0 -28T46 18Q0 34 -46 18z" fill="#F7B2CC" stroke="#B85C83" stroke-width="4" stroke-linejoin="round"/>
   <g transform="${opened ? 'translate(0 -20) rotate(-18)' : ''}">
    <path d="M-46 16Q-48 -28 0 -34T46 16Q0 2 -46 16z" fill="#FFD1E2" stroke="#B85C83" stroke-width="4" stroke-linejoin="round"/>
    <path d="M-24 -20L-18 8M0 -30V6M24 -20L18 8" stroke="#DE82A8" stroke-width="3" fill="none" stroke-linecap="round"/>
   </g>
   ${!opened ? `<g opacity=".95"><circle cx="-9" cy="14" r="4" fill="#fff"/><circle cx="9" cy="14" r="4" fill="#fff"/><circle cx="-9" cy="14" r="2" fill="#22304F"/><circle cx="9" cy="14" r="2" fill="#22304F"/></g>` : '<circle cx="0" cy="10" r="10" fill="#FFF8E8" stroke="#D9C8B0" stroke-width="2"/>'}
  </g>`;
 }
 if(type === 'anemone'){
  return `<g>
   <path d="M-42 22Q-52 -16 -30 -32Q-22 -8 -20 18" fill="#FF85B3" stroke="#B83B6B" stroke-width="3.5" stroke-linecap="round"/>
   <path d="M-18 22Q-26 -24 -4 -44Q4 -16 2 20" fill="#FFA3C7" stroke="#B83B6B" stroke-width="3.5" stroke-linecap="round"/>
   <path d="M4 20Q12 -28 28 -36Q24 -8 18 22" fill="#FF85B3" stroke="#B83B6B" stroke-width="3.5" stroke-linecap="round"/>
   <path d="M22 22Q44 -14 48 -20Q44 10 38 24" fill="#FFA3C7" stroke="#B83B6B" stroke-width="3.5" stroke-linecap="round"/>
   <ellipse cx="0" cy="24" rx="44" ry="12" fill="#D45787"/>
   ${!opened ? `<g transform="translate(0 6)"><circle cx="-9" cy="0" r="4.5" fill="#fff"/><circle cx="9" cy="0" r="4.5" fill="#fff"/><circle cx="-9" cy="0" r="2.2" fill="${peekColor === '#FFFFFF' ? '#22304F' : '#22304F'}"/><circle cx="9" cy="0" r="2.2" fill="#22304F"/></g>` : ''}
  </g>`;
 }
 if(type === 'seaweed'){
  return `<g>
   <path d="M-28 32Q-44 -4 -20 -38Q-6 -12 -14 32" fill="#32B87A" stroke="#197049" stroke-width="3.5" stroke-linejoin="round"/>
   <path d="M-4 32Q-12 -18 8 -50Q20 -18 10 32" fill="#46D690" stroke="#197049" stroke-width="3.5" stroke-linejoin="round"/>
   <path d="M18 32Q36 -6 32 -34Q12 -12 22 32" fill="#29A36B" stroke="#197049" stroke-width="3.5" stroke-linejoin="round"/>
   ${!opened ? `<g transform="translate(4 4)"><circle cx="-8" cy="0" r="4" fill="#fff"/><circle cx="8" cy="0" r="4" fill="#fff"/><circle cx="-8" cy="0" r="2" fill="#22304F"/><circle cx="8" cy="0" r="2" fill="#22304F"/></g>` : ''}
  </g>`;
 }
 return `<g>
  <rect x="26" y="-82" width="12" height="72" rx="4" fill="#6E472D" stroke="#3D2616" stroke-width="3"/>
  <path d="M38 -74L72 -58L38 -42z" fill="#C9BFA9" opacity=".62"/>
  <path d="M-76 -12L78 -18Q64 38 -62 34z" fill="#8C5936" stroke="#4A2E1B" stroke-width="4" stroke-linejoin="round"/>
  <path d="M-68 -10L70 -16" stroke="#B57A4E" stroke-width="5"/>
  <circle cx="-30" cy="10" r="14" fill="${opened ? '#263B59' : '#182438'}" stroke="#D9A64C" stroke-width="5"/>
  <circle cx="22" cy="8" r="12" fill="#182438" stroke="#D9A64C" stroke-width="4.5"/>
  ${!opened ? `<g transform="translate(-30 10)"><circle cx="-5" cy="0" r="3.5" fill="#fff"/><circle cx="5" cy="0" r="3.5" fill="#fff"/><circle cx="-5" cy="0" r="1.8" fill="#22304F"/><circle cx="5" cy="0" r="1.8" fill="#22304F"/></g>` : ''}
  <path d="M-48 34Q-56 12 -44 0" stroke="#36BD7C" stroke-width="7" fill="none" stroke-linecap="round"/>
 </g>`;
}

function decorSvg(type, open = false){
 switch(type){
  case 'plant_kelp':
   return `<g class="sway">
    <path d="M-16 0Q-34 -42 -12 -86Q0 -50 -4 0" fill="#2FC47E" stroke="#18734A" stroke-width="3" stroke-linejoin="round"/>
    <path d="M0 0Q16 -52 -4 -108Q-18 -56 8 0" fill="#46DB94" stroke="#18734A" stroke-width="3" stroke-linejoin="round"/>
    <path d="M14 0Q32 -36 18 -72Q4 -40 18 0" fill="#28A86C" stroke="#18734A" stroke-width="3" stroke-linejoin="round"/>
   </g>`;
  case 'plant_coral':
   return `<g>
    <path d="M-8 0Q-14 -30 -32 -48M-6 -20Q-10 -56 0 -74M6 -20Q16 -46 32 -54M14 -36Q24 -22 30 -30" stroke="#FF789B" stroke-width="14" fill="none" stroke-linecap="round"/>
    <path d="M-8 0Q-14 -30 -32 -48M-6 -20Q-10 -56 0 -74M6 -20Q16 -46 32 -54" stroke="#FFADC2" stroke-width="6" fill="none" stroke-linecap="round" opacity=".6"/>
   </g>`;
  case 'castle':
   return `<g>
    <rect x="-46" y="-88" width="22" height="88" rx="3" fill="#B5A4E0" stroke="#5E4D8F" stroke-width="3.5"/>
    <rect x="24" y="-88" width="22" height="88" rx="3" fill="#B5A4E0" stroke="#5E4D8F" stroke-width="3.5"/>
    <rect x="-32" y="-62" width="64" height="62" rx="2" fill="#CFC2F2" stroke="#5E4D8F" stroke-width="3.5"/>
    <path d="M-50 -88L-35 -116L-20 -88zM20 -88L35 -116L50 -88z" fill="#FF79B0" stroke="#A63F6C" stroke-width="3" stroke-linejoin="round"/>
    <path d="M-14 0V-24Q-14 -38 0 -38T14 -24V0z" fill="#463770"/>
    <rect x="-40" y="-70" width="10" height="14" rx="5" fill="#463770"/>
    <rect x="30" y="-70" width="10" height="14" rx="5" fill="#463770"/>
    <line x1="-35" y1="-116" x2="-35" y2="-130" stroke="#5E4D8F" stroke-width="3"/>
    <path d="M-35 -130L-18 -124L-35 -118z" fill="#FFCF33"/>
   </g>`;
  case 'chest':
   return `<g>
    ${open ? '<circle cx="0" cy="-34" r="36" fill="url(#odGoldGlow)"/>' : ''}
    <rect x="-36" y="-32" width="72" height="32" rx="6" fill="#A66530" stroke="#5C3312" stroke-width="3.5"/>
    <rect x="-36" y="-20" width="72" height="7" fill="#FFCF33"/>
    ${open
     ? `<g><circle cx="-14" cy="-34" r="8" fill="#FFD84D" stroke="#C98A00" stroke-width="2"/><circle cx="0" cy="-38" r="9" fill="#FFF080" stroke="#C98A00" stroke-width="2"/><circle cx="15" cy="-34" r="8" fill="#FFD84D" stroke="#C98A00" stroke-width="2"/></g>
        <g transform="translate(-36 -32) rotate(-42)"><path d="M0 0Q0 -26 36 -26T72 0z" fill="#C47D3E" stroke="#5C3312" stroke-width="3.5"/><rect x="30" y="-12" width="12" height="12" rx="3" fill="#FFCF33" stroke="#5C3312" stroke-width="2"/></g>`
     : `<path d="M-36 -32Q-36 -56 0 -56T36 -32z" fill="#C47D3E" stroke="#5C3312" stroke-width="3.5"/><rect x="-7" y="-36" width="14" height="14" rx="3" fill="#FFCF33" stroke="#5C3312" stroke-width="2.5"/>`
    }
   </g>`;
  case 'arch':
   return `<g>
    <path d="M-54 0Q-56 -64 0 -64T54 0H34Q34 -44 0 -44T-34 0z" fill="#9AAEC7" stroke="#4D627D" stroke-width="3.5" stroke-linejoin="round"/>
    <g transform="translate(0 -58)">${STAR_SVG(14, '#FF8C66')}</g>
    <circle cx="-38" cy="-22" r="5" fill="#7089A8"/><circle cx="38" cy="-28" r="4" fill="#7089A8"/>
   </g>`;
  /* 4 Unlockable Mission Decorations */
  case 'pirate_ship':
   return `<g>
    <rect x="-4" y="-108" width="9" height="82" rx="3" fill="#6E4427" stroke="#3D2212" stroke-width="3"/>
    <path d="M5 -102L42 -90L5 -78z" fill="#E54848" stroke="#8C2323" stroke-width="2.5" stroke-linejoin="round"/>
    <g transform="translate(18 -90)">${STAR_SVG(6, '#FFE047')}</g>
    <path d="M-34 -74Q-4 -66 28 -74L22 -36Q-6 -30 -32 -38z" fill="#FFF2D4" stroke="#B58E4A" stroke-width="3" stroke-linejoin="round"/>
    <path d="M-16 -64L12 -46" stroke="#FFCF33" stroke-width="3" opacity=".7"/>
    <path d="M-64 -26L62 -32Q54 14 -50 10z" fill="#8F5731" stroke="#472814" stroke-width="4" stroke-linejoin="round"/>
    <path d="M-58 -22L56 -28" stroke="#FFCF33" stroke-width="4" opacity=".85"/>
    <circle cx="-22" cy="-6" r="10" fill="#FFE882" stroke="#472814" stroke-width="3"/>
    <circle cx="14" cy="-8" r="9" fill="#FFE882" stroke="#472814" stroke-width="3"/>
   </g>`;
  case 'giant_clam':
   return `<g>
    <path d="M-46 0Q-48 -30 0 -30T46 0Q0 16 -46 0z" fill="#C99BE0" stroke="#7A4C99" stroke-width="3.5" stroke-linejoin="round"/>
    ${open
     ? `<circle cx="0" cy="-18" r="32" fill="url(#odPearlGlow)"/>
        <circle cx="0" cy="-18" r="16" fill="#FFFFFF" stroke="#E0C8FF" stroke-width="2.5"/>
        <circle cx="-5" cy="-23" r="4.5" fill="#FFFFFF"/>
        <g transform="translate(26 -42)">${STAR_SVG(9, '#FFF4A3')}</g>
        <g transform="translate(-32 -36)">${STAR_SVG(7, '#FFE047')}</g>
        <g transform="translate(0 -16) rotate(-32)">
         <path d="M-46 0Q-48 -42 0 -46T46 0Q0 -14 -46 0z" fill="#E3C2F5" stroke="#7A4C99" stroke-width="3.5" stroke-linejoin="round"/>
         <path d="M-24 -28L-16 -6M0 -42V-8M24 -28L16 -6" stroke="#B687D4" stroke-width="3" fill="none" stroke-linecap="round"/>
        </g>`
     : `<path d="M-46 0Q-48 -42 0 -46T46 0Q0 -12 -46 0z" fill="#E3C2F5" stroke="#7A4C99" stroke-width="3.5" stroke-linejoin="round"/>
        <path d="M-24 -28L-16 -6M0 -42V-8M24 -28L16 -6" stroke="#B687D4" stroke-width="3" fill="none" stroke-linecap="round"/>
        <circle cx="0" cy="-10" r="7" fill="#FFF8FF" opacity=".7"/>`
    }
   </g>`;
  case 'bubble_volcano':
   return `<g>
    <path d="M-54 2L-22 -64H22L54 2z" fill="#2A586B" stroke="#153240" stroke-width="3.5" stroke-linejoin="round"/>
    <path d="M-22 -64Q0 -50 22 -64L28 -44Q0 -34 -28 -44z" fill="#46A8B8" opacity=".65"/>
    <ellipse cy="-64" rx="22" ry="8" fill="#5CE1E6" stroke="#153240" stroke-width="2.5"/>
    <circle cx="-10" cy="-78" r="7" fill="url(#odBubbleGrad)" stroke="#fff" stroke-width="1.5"/>
    <circle cx="10" cy="-90" r="9" fill="url(#odBubbleGrad)" stroke="#fff" stroke-width="1.5"/>
    <circle cx="0" cy="-108" r="6" fill="url(#odBubbleGrad)" stroke="#fff" stroke-width="1.5"/>
   </g>`;
  case 'rainbow_coral':
   return `<g>
    <path d="M-6 2Q-12 -32 -36 -54M-4 -18Q-10 -62 0 -86M6 -18Q18 -54 38 -62M14 -34Q28 -20 34 -34M-22 -30Q-34 -18 -40 -26" stroke="url(#odRainbowGrad)" stroke-width="14" fill="none" stroke-linecap="round"/>
    <circle cx="-36" cy="-54" r="7" fill="#FF8FB8"/>
    <circle cx="0" cy="-86" r="8" fill="#FFE875"/>
    <circle cx="38" cy="-62" r="7" fill="#7BF2FF"/>
    <circle cx="34" cy="-34" r="6" fill="#7BFFB8"/>
   </g>`;
  default:
   return `<circle r="20" fill="#46DB94"/>`;
 }
}

function zoneIconSvg(icon, r = 14){
 if(icon === 'sun'){
  return `<circle r="${r * 0.55}" fill="#FFE047"/>` +
   `<path d="M0 ${-r}v${r * .3}M0 ${r * .7}v${r * .3}M${-r} 0h${r * .3}M${r * .7} 0h${r * .3}" stroke="#FFE047" stroke-width="3" stroke-linecap="round"/>`;
 }
 if(icon === 'waves'){
  return `<path d="M${-r} ${-r * .2}q${r * .5} ${-r * .45} ${r} 0t${r} 0M${-r} ${r * .35}q${r * .5} ${-r * .45} ${r} 0t${r} 0" fill="none" stroke="#8FE4FF" stroke-width="3.2" stroke-linecap="round"/>`;
 }
 if(icon === 'moon'){
  return `<path d="M${r * .2} ${-r * .75}A${r * .75} ${r * .75} 0 1 0 ${r * .2} ${r * .75}A${r * .55} ${r * .55} 0 1 1 ${r * .2} ${-r * .75}z" fill="#E3C7FF"/>`;
 }
 return `<circle r="${r * .55}" fill="#FFF080"/><circle r="${r * .85}" fill="none" stroke="#FFF080" stroke-width="2" opacity=".6"/>`;
}

function escapeXml(str){
 return String(str || '').replace(/[<>&'"]/g, c => ({
  '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;'
 }[c]));
}

/* Universal polaroid photo card for any Ocean Dive creature */
function photoCardSvg(id, scale = 1, showLabel = false){
 const def = (D && D.CREATURE_BY_ID && D.CREATURE_BY_ID[id]) || { name: id, zone: 'blue', glows: false };
 const bg = def.zone === 'dark' ? '#0F1C47' : (def.zone === 'twilight' ? '#1E316E' : '#1C6BA8');
 const artScale = id === 'whale' ? 0.66 : (id === 'bottle' ? 0.72 : 0.78);
 const caption = showLabel
  ? `<text x="-6" y="61" text-anchor="middle" font-size="14" font-weight="900" fill="#22304F" style="font-family:inherit;letter-spacing:.4px">${escapeXml(String(def.name || '').toUpperCase())}</text>`
  : '';
 return `<g transform="scale(${scale})">
  <rect x="-78" y="-60" width="156" height="132" rx="12" fill="#FFFFFF" stroke="#B8C9DB" stroke-width="4"/>
  <rect x="-66" y="-48" width="132" height="92" rx="8" fill="${bg}"/>
  <g clip-path="url(#odPhotoClip)">
   <circle cx="-40" cy="-26" r="24" fill="${def.glows ? '#63E8FF' : '#63C8FF'}" opacity=".22"/>
   <g transform="translate(0 2) scale(${artScale})">${creatureSvg(id, { glow: !!def.glows })}</g>
  </g>
  ${caption}
  <g transform="translate(56 56)">${STAR_SVG(9, '#FFCF33')}</g>
 </g>`;
}

function whalePhotoCardSvg(scale = 1){
 return photoCardSvg('whale', scale, false);
}

/* Surface mission buoy & small UI icons */
function buoySvg(){
 return `<g>
  <ellipse cx="0" cy="20" rx="34" ry="8" fill="#FFFFFF" opacity=".42"/>
  <path d="M-22 18L-10 -24H10L22 18Z" fill="#E54848" stroke="#FFFFFF" stroke-width="3.5" stroke-linejoin="round"/>
  <path d="M-16 0H16" stroke="#FFFFFF" stroke-width="7"/>
  <line x1="0" y1="-24" x2="0" y2="-46" stroke="#FFE047" stroke-width="5" stroke-linecap="round"/>
  <circle cx="0" cy="-50" r="9" fill="#FFE047" stroke="#FFFFFF" stroke-width="2.5"/>
  <circle cx="0" cy="-50" r="18" fill="url(#odGoldGlow)" opacity=".65"/>
 </g>`;
}

function cameraIconSvg(){
 return `<g>
  <rect x="-20" y="-12" width="40" height="28" rx="7" fill="#34508F"/>
  <rect x="-9" y="-19" width="18" height="8" rx="3" fill="#34508F"/>
  <circle cx="0" cy="2" r="9" fill="#7CE4FF" stroke="#FFFFFF" stroke-width="2.8"/>
  <circle cx="13" cy="-5" r="2.8" fill="#FFE047"/>
 </g>`;
}

function micIconSvg(){
 return `<g>
  <rect x="-7" y="-17" width="14" height="22" rx="7" fill="#FFFFFF"/>
  <path d="M-13 -3A13 13 0 0 0 13 -3" fill="none" stroke="#FFFFFF" stroke-width="3.8" stroke-linecap="round"/>
  <line x1="0" y1="10" x2="0" y2="18" stroke="#FFFFFF" stroke-width="3.8" stroke-linecap="round"/>
  <line x1="-8" y1="18" x2="8" y2="18" stroke="#FFFFFF" stroke-width="3.8" stroke-linecap="round"/>
 </g>`;
}

function speakerIconSvg(fill = '#FFFFFF'){
 return `<g>
  <path d="M-15 -7h7l9 -8v30l-9 -8h-7z" fill="${fill}"/>
  <path d="M6 -6q5 6 0 12M11 -11q9 11 0 22" fill="none" stroke="${fill}" stroke-width="3.5" stroke-linecap="round"/>
 </g>`;
}

/* ===== Dashboard Card Icon ===== */
const CARD_ICON_SVG =
 `<circle cx="-58" cy="-50" r="8" fill="#FFFFFF" opacity=".55"/>` +
 `<circle cx="-42" cy="-68" r="5" fill="#FFFFFF" opacity=".5"/>` +
 `<circle cx="60" cy="-52" r="6" fill="#FFFFFF" opacity=".5"/>` +
 `<g transform="translate(-52 54) scale(.8)">${decorSvg('plant_coral')}</g>` +
 `<g transform="translate(50 42) scale(.75)">${creatureSvg('clownfish', { glow: false })}</g>` +
 `<g transform="translate(-4 -4) scale(.92)">${submarineSvg('bunny', 1, false)}</g>`;

/* ===== Daily Surprise Art ===== */
function seaOtterSvg(){
 return `<g>
  <ellipse cx="-2" cy="14" rx="40" ry="18" fill="#9E6234" stroke="#5C3618" stroke-width="3.5"/>
  <path d="M-36 16Q-52 8 -54 22Q-44 26 -30 22z" fill="#7D4B24" stroke="#5C3618" stroke-width="3"/>
  <circle cx="28" cy="2" r="20" fill="#B57543" stroke="#5C3618" stroke-width="3.5"/>
  <circle cx="18" cy="-14" r="7" fill="#9E6234" stroke="#5C3618" stroke-width="2.5"/>
  <circle cx="38" cy="-12" r="7" fill="#9E6234" stroke="#5C3618" stroke-width="2.5"/>
  <ellipse cx="28" cy="6" rx="12" ry="9" fill="#E8C7A2"/>
  <circle cx="22" cy="0" r="3.2" fill="#22304F"/><circle cx="34" cy="0" r="3.2" fill="#22304F"/>
  <ellipse cx="28" cy="5" rx="3.8" ry="2.6" fill="#5C3618"/>
  <path d="M-10 8Q0 -14 14 8Q2 20 -10 8z" fill="#FF9EC0" stroke="#B85C83" stroke-width="3"/>
  <circle cx="2" cy="4" r="5" fill="#FFF8FF"/>
  <g transform="translate(-26 -14)">${STAR_SVG(9, '#FFE047')}</g>
 </g>`;
}

function narwhalSvg(){
 return `<g>
  <path d="M40 -6L88 -26L46 4z" fill="#FFE047" stroke="#C99616" stroke-width="3" stroke-linejoin="round"/>
  <path d="M-42 6L-68 -14Q-58 6 -68 24Q-50 18 -42 6z" fill="#4BA8E6" stroke="#256CA1" stroke-width="3.5" stroke-linejoin="round"/>
  <path d="M-48 6Q-24 -28 24 -22Q50 -16 52 6Q46 28 -16 24Q-38 22 -48 6z" fill="#63C0F7" stroke="#256CA1" stroke-width="3.5" stroke-linejoin="round"/>
  <path d="M-18 22Q14 26 42 10Q18 14 -16 14z" fill="#E3F5FF"/>
  <circle cx="26" cy="-4" r="5.5" fill="#FFFFFF"/><circle cx="28" cy="-4" r="3" fill="#22304F"/>
  <path d="M28 8Q36 12 44 6" stroke="#256CA1" stroke-width="2.5" fill="none" stroke-linecap="round"/>
  <g transform="translate(74 -28)">${STAR_SVG(9, '#FFF8B8')}</g>
 </g>`;
}

function rainbowJellySvg(){
 return `<g>
  <circle r="54" fill="url(#odPinkGlow)"/>
  <g stroke-width="5" fill="none" stroke-linecap="round" opacity=".9">
   <path d="M-18 10Q-24 28 -14 42T-18 58" stroke="#FF79B0"/>
   <path d="M-6 12Q0 30 -8 46T-2 60" stroke="#FFE047"/>
   <path d="M6 12Q14 28 6 44T12 58" stroke="#6BE675"/>
   <path d="M18 10Q26 26 18 42T22 54" stroke="#7CE8FF"/>
  </g>
  <path d="M-34 10Q-36 -34 0 -34T34 10Q18 18 0 12T-34 10z" fill="url(#odRainbowGrad)" stroke="#FFFFFF" stroke-width="3.5" stroke-linejoin="round"/>
  <circle cx="-11" cy="-6" r="4.5" fill="#22304F"/><circle cx="11" cy="-6" r="4.5" fill="#22304F"/>
  <circle cx="-9.5" cy="-7.5" r="1.6" fill="#FFFFFF"/><circle cx="12.5" cy="-7.5" r="1.6" fill="#FFFFFF"/>
  <path d="M-6 3Q0 9 6 3" stroke="#5E2340" stroke-width="2.5" fill="none" stroke-linecap="round"/>
  <g transform="translate(26 -28)">${STAR_SVG(10, '#FFF8B8')}</g>
 </g>`;
}

OD.art = {
 parseHex,
 lerpHex,
 GAME_DEFS,
 STAR_SVG,
 HEART_SVG,
 pilotHeadSvg,
 submarineSvg,
 creatureSvg,
 hidingSpotSvg,
 decorSvg,
 zoneIconSvg,
 photoCardSvg,
 whalePhotoCardSvg,
 buoySvg,
 cameraIconSvg,
 micIconSvg,
 speakerIconSvg,
 seaOtterSvg,
 narwhalSvg,
 rainbowJellySvg,
 CARD_ICON_SVG
};

/* Read-only art helpers for the Home Treasure Box */
Playroom.oceanArt = {
 defs: `
<radialGradient id="odGoldGlow" cx="50%" cy="50%" r="50%">
 <stop offset="0%" stop-color="#FFF199" stop-opacity=".85"/>
 <stop offset="60%" stop-color="#FFD23F" stop-opacity=".28"/>
 <stop offset="100%" stop-color="#FFD23F" stop-opacity="0"/>
</radialGradient>
<radialGradient id="odCyanGlow" cx="50%" cy="50%" r="50%">
 <stop offset="0%" stop-color="#87F9FF" stop-opacity=".85"/>
 <stop offset="55%" stop-color="#30C8FF" stop-opacity=".25"/>
 <stop offset="100%" stop-color="#30C8FF" stop-opacity="0"/>
</radialGradient>
<radialGradient id="odPinkGlow" cx="50%" cy="50%" r="50%">
 <stop offset="0%" stop-color="#FFD0F2" stop-opacity=".82"/>
 <stop offset="60%" stop-color="#F57AC9" stop-opacity=".22"/>
 <stop offset="100%" stop-color="#F57AC9" stop-opacity="0"/>
</radialGradient>
<filter id="odSil">
 <feColorMatrix type="matrix" values="0 0 0 0 0.14  0 0 0 0 0.29  0 0 0 0 0.48  0 0 0 0.42 0"/>
</filter>
<clipPath id="odPhotoClip">
 <rect x="-66" y="-48" width="132" height="92" rx="8"/>
</clipPath>`,
 creatureSvg,
 whalePhotoCardSvg,
 photoCardSvg,
 creatures: D.CREATURES
};
})();
