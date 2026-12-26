(function(){
'use strict';

const Playroom = window.Playroom = window.Playroom || {};
const SE = Playroom.spaceExplorer = Playroom.spaceExplorer || {};
const D = SE.data;

/* ===== Shared SVG Defs ===== */
const GAME_DEFS = `
<radialGradient id="seSpaceBg" cx="35%" cy="42%" r="80%">
 <stop offset="0%" stop-color="#293978"/>
 <stop offset="55%" stop-color="#19224D"/>
 <stop offset="100%" stop-color="#0F1433"/>
</radialGradient>
<radialGradient id="seSunGlow" cx="50%" cy="50%" r="50%">
 <stop offset="0%" stop-color="#FFE680" stop-opacity=".95"/>
 <stop offset="55%" stop-color="#FFB347" stop-opacity=".35"/>
 <stop offset="100%" stop-color="#FF9A3C" stop-opacity="0"/>
</radialGradient>
<radialGradient id="seGlowWhite" cx="50%" cy="50%" r="50%">
 <stop offset="0%" stop-color="#FFFFFF" stop-opacity=".8"/>
 <stop offset="100%" stop-color="#FFFFFF" stop-opacity="0"/>
</radialGradient>
<linearGradient id="seRainbow" x1="0" y1="0" x2="1" y2="0">
 <stop offset="0%" stop-color="#FF5E7E"/>
 <stop offset="25%" stop-color="#FFB84D"/>
 <stop offset="50%" stop-color="#FFE761"/>
 <stop offset="75%" stop-color="#5CE1A8"/>
 <stop offset="100%" stop-color="#69B4FF"/>
</linearGradient>
<radialGradient id="seMercuryGrad" cx="36%" cy="32%" r="72%">
 <stop offset="0%" stop-color="#E6E8EE"/>
 <stop offset="55%" stop-color="#B8BECA"/>
 <stop offset="100%" stop-color="#7F8696"/>
</radialGradient>
<linearGradient id="seMercurySky" x1="0" y1="0" x2="0" y2="1">
 <stop offset="0%" stop-color="#2B1E47"/>
 <stop offset="50%" stop-color="#5C3252"/>
 <stop offset="100%" stop-color="#B86B43"/>
</linearGradient>
<radialGradient id="seVenusGrad" cx="36%" cy="30%" r="74%">
 <stop offset="0%" stop-color="#FFF0BA"/>
 <stop offset="48%" stop-color="#F5C563"/>
 <stop offset="100%" stop-color="#C98332"/>
</radialGradient>
<linearGradient id="seVenusSky" x1="0" y1="0" x2="0" y2="1">
 <stop offset="0%" stop-color="#8A4B2E"/>
 <stop offset="45%" stop-color="#D98B41"/>
 <stop offset="100%" stop-color="#F7C97E"/>
</linearGradient>
<linearGradient id="seJupiterGrad" x1="0" y1="0" x2="0" y2="1">
 <stop offset="0%" stop-color="#D99B6C"/>
 <stop offset="20%" stop-color="#F6DFB8"/>
 <stop offset="40%" stop-color="#D97B4A"/>
 <stop offset="60%" stop-color="#F5CE99"/>
 <stop offset="80%" stop-color="#C97045"/>
 <stop offset="100%" stop-color="#E7BA8D"/>
</linearGradient>
<linearGradient id="seSaturnGrad" x1="0" y1="0" x2="0" y2="1">
 <stop offset="0%" stop-color="#EBD196"/>
 <stop offset="45%" stop-color="#F8E7B9"/>
 <stop offset="100%" stop-color="#D1AB63"/>
</linearGradient>
<radialGradient id="seUranusGrad" cx="35%" cy="32%" r="74%">
 <stop offset="0%" stop-color="#C8FAFF"/>
 <stop offset="52%" stop-color="#76DADE"/>
 <stop offset="100%" stop-color="#3DA1B8"/>
</radialGradient>
<linearGradient id="seUranusSky" x1="0" y1="0" x2="0" y2="1">
 <stop offset="0%" stop-color="#0D253B"/>
 <stop offset="55%" stop-color="#1A4B63"/>
 <stop offset="100%" stop-color="#2E758C"/>
</linearGradient>
<linearGradient id="seMarsSky" x1="0" y1="0" x2="0" y2="1">
 <stop offset="0%" stop-color="#5C365A"/>
 <stop offset="45%" stop-color="#C46A5A"/>
 <stop offset="100%" stop-color="#F4B082"/>
</linearGradient>
<linearGradient id="seNeptuneSky" x1="0" y1="0" x2="0" y2="1">
 <stop offset="0%" stop-color="#14235E"/>
 <stop offset="55%" stop-color="#2255A6"/>
 <stop offset="100%" stop-color="#48A3E0"/>
</linearGradient>
<linearGradient id="seMoonSky" x1="0" y1="0" x2="0" y2="1">
 <stop offset="0%" stop-color="#0E1436"/>
 <stop offset="65%" stop-color="#1D2758"/>
 <stop offset="100%" stop-color="#2E3D75"/>
</linearGradient>
<linearGradient id="sePassportBg" x1="0" y1="0" x2="0" y2="1">
 <stop offset="0%" stop-color="#1D2B64"/>
 <stop offset="100%" stop-color="#121A42"/>
</linearGradient>
<clipPath id="seEarthClip"><circle cx="0" cy="0" r="175"/></clipPath>
<clipPath id="seJupiterClip"><circle cx="0" cy="0" r="245"/></clipPath>
<clipPath id="seUranusClip"><circle cx="0" cy="0" r="175"/></clipPath>
<clipPath id="seBuildClip"><circle cx="0" cy="0" r="136"/></clipPath>
<clipPath id="seIconBuildClip"><circle cx="0" cy="0" r="46"/></clipPath>
<clipPath id="seCustomGroundClip"><ellipse cx="0" cy="240" rx="900" ry="300"/></clipPath>`;

/* ===== Reusable SVG Art ===== */
const STAR_SHAPE = (r = 12, fill = '#FFCF33') =>
 `<path d="M0 ${-r}l${(r * .29).toFixed(1)} ${(r * .61).toFixed(1)} ${(r * .67).toFixed(1)} ${(r * .09).toFixed(1)} ${(-r * .49).toFixed(1)} ${(r * .47).toFixed(1)} ${(r * .12).toFixed(1)} ${(r * .66).toFixed(1)} ${(-r * .59).toFixed(1)} ${(-r * .32).toFixed(1)} ${(-r * .59).toFixed(1)} ${(r * .32).toFixed(1)} ${(r * .12).toFixed(1)} ${(-r * .66).toFixed(1)} ${(-r * .49).toFixed(1)} ${(-r * .47).toFixed(1)} ${(r * .67).toFixed(1)} ${(-r * .09).toFixed(1)}z" fill="${fill}"/>`;

function pilotHeadSvg(pilot, scale = 1){
 const ch = Playroom.characters && Playroom.characters[pilot];
 if(ch && ch.render){
  return `<g transform="scale(${scale}) translate(0 78)">${ch.render(false)}</g>`;
 }
 if(pilot === 'frog'){
  return `<g transform="scale(${scale})"><circle cx="-18" cy="-24" r="12" fill="#6CBF5B"/><circle cx="18" cy="-24" r="12" fill="#6CBF5B"/><ellipse rx="32" ry="26" fill="#6CBF5B"/><circle cx="-12" cy="-6" r="4" fill="#2B2440"/><circle cx="12" cy="-6" r="4" fill="#2B2440"/></g>`;
 }
 return `<g transform="scale(${scale})"><ellipse cx="-18" cy="-26" rx="9" ry="18" fill="#F4EFF7"/><ellipse cx="18" cy="-26" rx="9" ry="18" fill="#F4EFF7"/><ellipse rx="30" ry="26" fill="#F4EFF7"/><circle cx="-11" cy="-4" r="4" fill="#2B2440"/><circle cx="11" cy="-4" r="4" fill="#2B2440"/></g>`;
}

function pilotHatOverlay(pilot){
 if(!Playroom.progress || !Playroom.progress.getWearPilotHat || !Playroom.progress.getWearPilotHat()) return '';
 const hatKey = Playroom.progress.getPilotHat ? Playroom.progress.getPilotHat(pilot) : null;
 const hats = Playroom.dressUpArt && Playroom.dressUpArt.hats;
 if(!hatKey || !hats || !hats[hatKey]) return '';
 return `<g transform="translate(0 -148)">${hats[hatKey]}</g>`;
}

function pilotSpaceSvg(pilot, s = 1){
 const ch = Playroom.characters && Playroom.characters[pilot];
 const suitColor = pilot === 'frog' ? '#FFCE3A' : '#FF79A8';
 const bodyColor = pilot === 'frog' ? '#6CBF5B' : '#F4EFF7';
 const head = ch ? `<g transform="translate(0 -12) scale(.56)">${ch.render(false)}${pilotHatOverlay(pilot)}</g>` : pilotHeadSvg(pilot, .7);
 return `<g transform="scale(${s})">
  <rect x="-28" y="-34" width="56" height="44" rx="18" fill="#E3EDF7" stroke="#9DB3CC" stroke-width="4"/>
  <path d="M-24 2Q-28 52 0 54T24 2z" fill="#fff" stroke="#9DB3CC" stroke-width="4"/>
  <rect x="-18" y="8" width="36" height="22" rx="8" fill="${suitColor}"/>
  <circle cx="-10" cy="19" r="3.5" fill="#fff"/><circle cx="10" cy="19" r="3.5" fill="#4AD295"/>
  <rect x="-34" y="8" width="16" height="30" rx="8" fill="#fff" stroke="#9DB3CC" stroke-width="3.5" transform="rotate(18 -26 12)"/>
  <rect x="18" y="8" width="16" height="30" rx="8" fill="#fff" stroke="#9DB3CC" stroke-width="3.5" transform="rotate(-18 26 12)"/>
  <circle cx="-32" cy="36" r="8" fill="${suitColor}"/>
  <circle cx="32" cy="36" r="8" fill="${suitColor}"/>
  <rect x="-20" y="48" width="16" height="24" rx="8" fill="#fff" stroke="#9DB3CC" stroke-width="3.5"/>
  <rect x="4" y="48" width="16" height="24" rx="8" fill="#fff" stroke="#9DB3CC" stroke-width="3.5"/>
  <ellipse cx="-12" cy="70" rx="12" ry="7" fill="#5C76C9"/>
  <ellipse cx="12" cy="70" rx="12" ry="7" fill="#5C76C9"/>
  <g transform="translate(0 -12)">
   <circle cy="-36" r="56" fill="#BFE7FF" fill-opacity=".28" stroke="#D9F0FF" stroke-width="5"/>
   ${head}
   <path d="M-36 -66q12-20 30-16" stroke="#fff" stroke-width="6" fill="none" stroke-linecap="round" opacity=".7"/>
   <ellipse cy="10" rx="40" ry="12" fill="${suitColor}" stroke="#fff" stroke-width="3"/>
   <circle cx="0" cy="-36" r="56" fill="none" stroke="#fff" stroke-width="2" opacity=".45"/>
   <circle cx="0" cy="-88" r="0" fill="${bodyColor}"/>
  </g>
 </g>`;
}

function rocketSvg(pilot, s = 1, showFlame = true){
 const flame = showFlame
  ? '<g class="se-flame"><path d="M-16 56Q0 108 16 56z" fill="#FF8A2B"/><path d="M-9 56Q0 88 9 56z" fill="#FFE66D"/></g>'
  : '';
 return `<g transform="scale(${s})">
  ${flame}
  <path d="M-30 16L-54 54L-22 46z" fill="#E5432D" stroke="#B82C1B" stroke-width="3" stroke-linejoin="round"/>
  <path d="M30 16L54 54L22 46z" fill="#E5432D" stroke="#B82C1B" stroke-width="3" stroke-linejoin="round"/>
  <path d="M-24 50h48l6 10h-60z" fill="#5C76C9"/>
  <path d="M0 -84Q36 -40 30 50H-30Q-36 -40 0 -84z" fill="#F5F8FC" stroke="#8FA5C4" stroke-width="4" stroke-linejoin="round"/>
  <path d="M0 -84Q22 -56 26 -24H-26Q-22 -56 0 -84z" fill="#E5432D"/>
  <rect x="-29" y="34" width="58" height="12" rx="4" fill="#FFCF33"/>
  <circle cx="0" cy="4" r="21" fill="#3B5B99" stroke="#FFD95E" stroke-width="5"/>
  <g transform="translate(0 13) scale(.19)">${Playroom.characters && Playroom.characters[pilot] ? Playroom.characters[pilot].render(false) + pilotHatOverlay(pilot) : ''}</g>
  <path d="M-12 -8q6-8 14-6" stroke="#fff" stroke-width="3.5" fill="none" stroke-linecap="round" opacity=".55"/>
 </g>`;
}

/* ===== Planet Mini Icons (all 9 worlds in order) ===== */
function planetMiniSvg(id, r = 46){
 const k = r / 46;
 switch(id){
  case 'mercury':
   return `<g transform="scale(${k})">
    <circle r="46" fill="url(#seMercuryGrad)"/>
    <circle cx="-18" cy="-14" r="10" fill="#8E96A8"/>
    <circle cx="-20" cy="-15" r="7.5" fill="#A6AEBF"/>
    <circle cx="16" cy="14" r="12" fill="#8E96A8"/>
    <circle cx="14" cy="12" r="8.5" fill="#A3ABB8"/>
    <circle cx="18" cy="-18" r="7" fill="#8E96A8"/>
    <circle cx="-10" cy="22" r="6" fill="#878FA1"/>
    <ellipse cx="-16" cy="-28" rx="10" ry="4.5" fill="#fff" opacity=".48" transform="rotate(-24 -16 -28)"/>
   </g>`;
  case 'venus':
   return `<g transform="scale(${k})">
    <circle r="46" fill="url(#seVenusGrad)"/>
    <path d="M-40 -14Q-12 -28 18 -10Q34 -2 43 -12" fill="none" stroke="#FFF2C2" stroke-width="9" stroke-linecap="round" opacity=".78"/>
    <path d="M-44 4Q-14 -10 16 10Q34 18 44 6" fill="none" stroke="#D98A36" stroke-width="8" stroke-linecap="round" opacity=".58"/>
    <path d="M-36 24Q-6 14 22 26" fill="none" stroke="#FFE9A3" stroke-width="7" stroke-linecap="round" opacity=".7"/>
    <ellipse cx="-16" cy="-25" rx="11" ry="5" fill="#fff" opacity=".46" transform="rotate(-24 -16 -25)"/>
   </g>`;
  case 'earth':
   return `<g transform="scale(${k})">
    <circle r="46" fill="#3D9BF0"/>
    <path d="M-26 -24Q-8 -34 6 -16Q12 -6 -4 2Q-18 8 -24 22Q-36 10 -34 -8z" fill="#52C46B"/>
    <path d="M10 -12Q30 -18 36 4Q32 22 14 26Q4 18 14 6z" fill="#52C46B"/>
    <ellipse cx="-10" cy="-28" rx="14" ry="5" fill="#fff" opacity=".82"/>
    <ellipse cx="18" cy="14" rx="12" ry="4.5" fill="#fff" opacity=".78"/>
   </g>`;
  case 'moon':
   return `<g transform="scale(${k})">
    <circle r="46" fill="#DCE2EE"/>
    <circle cx="-16" cy="-12" r="11" fill="#BFC9DC"/>
    <circle cx="18" cy="10" r="13" fill="#BFC9DC"/>
    <circle cx="12" cy="-22" r="7" fill="#BFC9DC"/>
    <circle cx="-14" cy="22" r="6" fill="#BFC9DC"/>
    <circle cx="-18" cy="-14" r="8" fill="#CFD7E6"/>
    <circle cx="16" cy="8" r="9.5" fill="#CFD7E6"/>
    <ellipse cx="-18" cy="-26" rx="10" ry="5" fill="#fff" opacity=".5" transform="rotate(-25 -18 -26)"/>
   </g>`;
  case 'mars':
   return `<g transform="scale(${k})">
    <circle r="46" fill="#E56846"/>
    <path d="M-38 -14Q-10 -24 22 -8Q36 -2 44 -10A46 46 0 0 0 -38 -14z" fill="#F08A64" opacity=".65"/>
    <ellipse cx="-14" cy="10" rx="13" ry="8" fill="#C44D31" opacity=".65"/>
    <circle cx="18" cy="18" r="8" fill="#C44D31" opacity=".6"/>
    <circle cx="16" cy="-16" r="6" fill="#C44D31" opacity=".5"/>
    <ellipse cx="-16" cy="-24" rx="10" ry="5" fill="#FFD1BD" opacity=".45" transform="rotate(-20 -16 -24)"/>
   </g>`;
  case 'jupiter':
   return `<g transform="scale(${k})">
    <circle r="46" fill="#E6BE94"/>
    <path d="M-43 -18H43M-46 -2H46M-43 16H43" stroke="#C96F46" stroke-width="9" opacity=".82"/>
    <path d="M-37 -28H37M-45 8H45" stroke="#F8E7CA" stroke-width="6" opacity=".85"/>
    <ellipse cx="14" cy="12" rx="13" ry="8" fill="#D94F3D" stroke="#F5B298" stroke-width="2.5"/>
    <circle r="46" fill="none" stroke="#B56E48" stroke-width="2" opacity=".3"/>
   </g>`;
  case 'saturn':
   return `<g transform="scale(${k})">
    <ellipse cx="0" cy="4" rx="68" ry="18" fill="none" stroke="#E5BA63" stroke-width="11" transform="rotate(-16)" opacity=".75"/>
    <circle r="38" fill="url(#seSaturnGrad)"/>
    <path d="M-36 -8H36M-38 4H38" stroke="#D1A254" stroke-width="5" opacity=".55"/>
    <path d="M-66 10A68 18 -16 0 0 66 -10" fill="none" stroke="#F5D993" stroke-width="11" stroke-linecap="round"/>
    <path d="M-56 10A58 14 -16 0 0 56 -8" fill="none" stroke="#D9A84E" stroke-width="4" opacity=".65"/>
   </g>`;
  case 'uranus':
   return `<g transform="scale(${k})">
    <ellipse cx="0" cy="0" rx="62" ry="14" fill="none" stroke="#BCEFF2" stroke-width="7" transform="rotate(82)" opacity=".72"/>
    <circle r="39" fill="url(#seUranusGrad)"/>
    <path d="M-12 -36Q-6 0 -12 36" fill="none" stroke="#D4FBFF" stroke-width="6" opacity=".5"/>
    <path d="M10 -36Q16 0 10 36" fill="none" stroke="#4BAEC2" stroke-width="6" opacity=".45"/>
    <path d="M-9 -61A62 14 82 0 0 9 61" fill="none" stroke="#E6FDFF" stroke-width="7" stroke-linecap="round" opacity=".92"/>
    <ellipse cx="-14" cy="-18" rx="9" ry="5" fill="#fff" opacity=".48" transform="rotate(-24 -14 -18)"/>
   </g>`;
  case 'neptune':
   return `<g transform="scale(${k})">
    <circle r="46" fill="#3270D6"/>
    <path d="M-44 -14Q-10 -24 22 -8Q38 0 45 -6" fill="none" stroke="#6EC4FF" stroke-width="7" stroke-linecap="round" opacity=".7"/>
    <path d="M-42 12Q-8 22 24 6Q36 0 44 4" fill="none" stroke="#204BA1" stroke-width="8" stroke-linecap="round" opacity=".65"/>
    <ellipse cx="-14" cy="2" rx="10" ry="6" fill="#1B3C82" opacity=".65"/>
    <path d="M-24 -22Q-8 -30 8 -24" stroke="#C5ECFF" stroke-width="4" fill="none" stroke-linecap="round" opacity=".75"/>
   </g>`;
  default:
   return `<circle r="${r}" fill="#A471F5"/>`;
 }
}

/* ===== Silly Alien Artwork ===== */
function alienSvg(type, s = 1){
 switch(type){
  case 'blob':
   return `<g transform="scale(${s})">
    <path d="M-26 22Q-32 -20 0 -24T26 22Q14 28 0 22T-26 22z" fill="#6BE675" stroke="#309E46" stroke-width="3.5"/>
    <circle cx="-9" cy="-4" r="7" fill="#fff"/><circle cx="9" cy="-4" r="7" fill="#fff"/>
    <circle cx="-8" cy="-4" r="3.5" fill="#22304F"/><circle cx="10" cy="-4" r="3.5" fill="#22304F"/>
    <path d="M-8 10Q0 17 8 10" stroke="#22304F" stroke-width="3" fill="none" stroke-linecap="round"/>
   </g>`;
  case 'cyclops':
   return `<g transform="scale(${s})">
    <ellipse cx="0" cy="4" rx="22" ry="26" fill="#FF79B0" stroke="#C93D7A" stroke-width="3.5"/>
    <path d="M-12 -18L-18 -34M12 -18L18 -34" stroke="#C93D7A" stroke-width="4" stroke-linecap="round"/>
    <circle cx="-18" cy="-36" r="5" fill="#FFCF33"/><circle cx="18" cy="-36" r="5" fill="#FFCF33"/>
    <circle cx="0" cy="-4" r="13" fill="#fff" stroke="#C93D7A" stroke-width="2.5"/>
    <circle cx="0" cy="-4" r="6" fill="#22304F"/><circle cx="-3" cy="-7" r="2" fill="#fff"/>
    <path d="M-8 14Q0 20 8 14" stroke="#22304F" stroke-width="3" fill="none" stroke-linecap="round"/>
   </g>`;
  case 'antenna':
   return `<g transform="scale(${s})">
    <path d="M0 -18V-36" stroke="#2A80B9" stroke-width="4" stroke-linecap="round"/>
    <circle cx="0" cy="-40" r="7" fill="#FFCF33"/>
    <rect x="-22" y="-18" width="44" height="38" rx="18" fill="#5ED1FF" stroke="#2A80B9" stroke-width="3.5"/>
    <circle cx="-10" cy="-2" r="5" fill="#fff"/><circle cx="0" cy="-6" r="5" fill="#fff"/><circle cx="10" cy="-2" r="5" fill="#fff"/>
    <circle cx="-10" cy="-2" r="2.5" fill="#22304F"/><circle cx="0" cy="-6" r="2.5" fill="#22304F"/><circle cx="10" cy="-2" r="2.5" fill="#22304F"/>
    <path d="M-9 10h18" stroke="#22304F" stroke-width="3" stroke-linecap="round"/>
   </g>`;
  case 'star':
   return `<g transform="scale(${s})">
    <path d="M0 -30l8 16 18 3-13 12 3 19-16-9-16 9 3-19-13-12 18-3z" fill="#FFE047" stroke="#D99B16" stroke-width="3.5" stroke-linejoin="round"/>
    <circle cx="-7" cy="-2" r="3.8" fill="#22304F"/><circle cx="7" cy="-2" r="3.8" fill="#22304F"/>
    <circle cx="-6" cy="-3.5" r="1.3" fill="#fff"/><circle cx="8" cy="-3.5" r="1.3" fill="#fff"/>
    <path d="M-6 7Q0 12 6 7" stroke="#22304F" stroke-width="2.5" fill="none" stroke-linecap="round"/>
   </g>`;
  case 'octo':
   return `<g transform="scale(${s})">
    <path d="M-20 14Q-24 28 -14 26M-7 16Q-8 30 0 28M7 16Q8 30 14 26M20 14Q26 28 24 20" stroke="#A678F7" stroke-width="7" fill="none" stroke-linecap="round"/>
    <path d="M-22 14Q-24 -24 0 -24T22 14z" fill="#B68DFC" stroke="#7A4EC9" stroke-width="3.5"/>
    <circle cx="-8" cy="-3" r="5" fill="#22304F"/><circle cx="8" cy="-3" r="5" fill="#22304F"/>
    <circle cx="-6.5" cy="-5" r="1.8" fill="#fff"/><circle cx="9.5" cy="-5" r="1.8" fill="#fff"/>
    <ellipse cx="-14" cy="4" rx="4" ry="2.5" fill="#FF8C94" opacity=".7"/>
    <ellipse cx="14" cy="4" rx="4" ry="2.5" fill="#FF8C94" opacity=".7"/>
   </g>`;
  default:
   return `<circle r="18" fill="#6BE675"/>`;
 }
}

/* ===== Custom Planet Renderer ===== */
function renderRingSvg(ring, rx, ry, half){
 if(ring === 'none') return '';
 const stroke = ring === 'rainbow' ? 'url(#seRainbow)'
  : ring === 'ice' ? '#B9ECFF'
  : ring === 'stars' ? '#FFE169'
  : '#F5C96B';
 const sw = Math.max(8, rx * .12);
 const dBack = `M ${-rx} 0 A ${rx} ${ry} 0 0 1 ${rx} 0`;
 const dFront = `M ${-rx} 0 A ${rx} ${ry} 0 0 0 ${rx} 0`;
 const d = half === 'back' ? dBack : dFront;
 let extra = '';
 if(ring === 'stars'){
  const pts = half === 'back' ? [-0.65, 0, 0.65] : [-0.75, -0.35, 0, 0.35, 0.75];
  extra = pts.map(u => {
   const x = u * rx;
   const y = Math.sqrt(Math.max(0, 1 - u * u)) * ry * (half === 'back' ? -1 : 1);
   return `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)})">${STAR_SHAPE(Math.max(7, rx * .09), '#FFF4A3')}</g>`;
  }).join('');
 }
 return `<g transform="rotate(-14)"><path d="${d}" fill="none" stroke="${stroke}" stroke-width="${sw.toFixed(1)}" stroke-linecap="round" opacity="${half === 'back' ? .75 : .95}"/>${extra}</g>`;
}

function renderPatternSvg(pattern, col, r){
 if(pattern === 'spots'){
  return `<g fill="${col.light}" opacity=".68">
   <circle cx="${-r * .42}" cy="${-r * .28}" r="${r * .18}"/>
   <circle cx="${r * .36}" cy="${r * .2}" r="${r * .22}"/>
   <circle cx="${r * .22}" cy="${-r * .42}" r="${r * .12}"/>
   <circle cx="${-r * .18}" cy="${r * .46}" r="${r * .14}"/>
   <circle cx="${-r * .56}" cy="${r * .2}" r="${r * .09}"/>
  </g>`;
 }
 if(pattern === 'stripes'){
  return `<g fill="${col.light}" opacity=".55">
   <rect x="${-r}" y="${-r * .62}" width="${r * 2}" height="${r * .16}"/>
   <rect x="${-r}" y="${-r * .16}" width="${r * 2}" height="${r * .18}"/>
   <rect x="${-r}" y="${r * .32}" width="${r * 2}" height="${r * .15}"/>
  </g>`;
 }
 if(pattern === 'swirls'){
  return `<g fill="none" stroke="${col.light}" stroke-width="${(r * .09).toFixed(1)}" stroke-linecap="round" opacity=".68">
   <path d="M ${-r * .75} ${-r * .3} Q ${-r * .2} ${-r * .6} ${r * .2} ${-r * .25} T ${r * .85} ${-r * .35}"/>
   <path d="M ${-r * .8} ${r * .18} Q ${-r * .2} ${-r * .08} ${r * .3} ${r * .28} T ${r * .85} ${r * .12}"/>
   <path d="M ${-r * .5} ${r * .58} Q ${0} ${r * .36} ${r * .55} ${r * .6}"/>
  </g>`;
 }
 if(pattern === 'hearts'){
  const h = (cx, cy, s) => `<path transform="translate(${(cx * r).toFixed(1)} ${(cy * r).toFixed(1)}) scale(${(s * r / 100).toFixed(3)})" d="M0 16Q-24 -2 -18 -14 -10 -24 0 -10 10 -24 18 -14 24 -2 0 16z" fill="${col.light}" opacity=".75"/>`;
  return h(-.38, -.28, 120) + h(.34, -.32, 85) + h(.28, .28, 130) + h(-.28, .38, 95) + h(0, .02, 100);
 }
 return '';
}

function renderCustomPlanet(custom, r, clipId, includeAliens = true, alienScale = 1){
 const col = D.colorById(custom.color);
 const rx = r * 1.68;
 const ry = r * .42;
 const aliensHtml = includeAliens ? (custom.aliens || []).map(a => {
  const ax = (a.x / 136) * r;
  const ay = (a.y / 136) * r;
  return `<g transform="translate(${ax.toFixed(1)} ${ay.toFixed(1)})">${alienSvg(a.type, alienScale * (r / 136))}</g>`;
 }).join('') : '';
 return `<g>
  ${renderRingSvg(custom.ring, rx, ry, 'back')}
  <circle r="${r}" fill="${col.fill}"/>
  <g clip-path="url(#${clipId})">
   ${renderPatternSvg(custom.pattern, col, r)}
   <circle cx="${r * .34}" cy="${r * .34}" r="${r * 1.02}" fill="${col.dark}" opacity=".22"/>
   <ellipse cx="${-r * .38}" cy="${-r * .42}" rx="${r * .28}" ry="${r * .14}" fill="#fff" opacity=".32" transform="rotate(-32 ${(-r * .38).toFixed(1)} ${(-r * .42).toFixed(1)})"/>
  </g>
  ${renderRingSvg(custom.ring, rx, ry, 'front')}
  ${aliensHtml}
 </g>`;
}

/* ===== Deterministic Starfield ===== */
function makeStars(seed, count, xMin, xMax, yMin, yMax){
 const out = [];
 let s = seed >>> 0;
 const next = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
 for(let i = 0; i < count; i++){
  out.push({
   x: xMin + next() * (xMax - xMin),
   y: yMin + next() * (yMax - yMin),
   r: 1.5 + next() * 3.5,
   ph: next() * 6.28,
   sparkle: next() > .78
  });
 }
 return out;
}

function starsMarkup(stars, t = 0){
 return stars.map(st => {
  const op = .45 + .55 * (.5 + .5 * Math.sin(t * 2.2 + st.ph));
  if(st.sparkle){
   return `<g transform="translate(${st.x.toFixed(1)} ${st.y.toFixed(1)})" opacity="${op.toFixed(2)}">${STAR_SHAPE(st.r * 2.4, '#FFF8CC')}</g>`;
  }
  return `<circle cx="${st.x.toFixed(1)}" cy="${st.y.toFixed(1)}" r="${st.r.toFixed(1)}" fill="#fff" opacity="${op.toFixed(2)}"/>`;
 }).join('');
}

/* ===== Small UI Icons for Passport, Kid Mic & Builder ===== */
function passportIconSvg(foundCount, totalCount){
 return `<g>
  <rect x="-24" y="-22" width="48" height="44" rx="8" fill="#1D2B64" stroke="#FFCF33" stroke-width="3.5"/>
  <rect x="-18" y="-22" width="6" height="44" fill="#324694"/>
  <g transform="translate(3 -2)">${STAR_SHAPE(11, '#FFCF33')}</g>
  <g transform="translate(22 -22)">
   <circle r="15" fill="#FFCF33" stroke="#fff" stroke-width="2.5"/>
   <text y="5" text-anchor="middle" font-size="13" font-weight="900" fill="#1D2B64" style="font-family:inherit">${foundCount}/${totalCount}</text>
  </g>
 </g>`;
}

function micIconSvg(recording){
 const col = recording ? '#FFFFFF' : '#FFFFFF';
 return `<g>
  <rect x="-7" y="-17" width="14" height="22" rx="7" fill="${col}"/>
  <path d="M-13 -3A13 13 0 0 0 13 -3" fill="none" stroke="${col}" stroke-width="3.8" stroke-linecap="round"/>
  <line x1="0" y1="10" x2="0" y2="18" stroke="${col}" stroke-width="3.8" stroke-linecap="round"/>
  <line x1="-8" y1="18" x2="8" y2="18" stroke="${col}" stroke-width="3.8" stroke-linecap="round"/>
 </g>`;
}

function speakerIconSvg(fill = '#FFFFFF'){
 return `<g>
  <path d="M-15 -7h7l9 -8v30l-9 -8h-7z" fill="${fill}"/>
  <path d="M6 -6q5 6 0 12M11 -11q9 11 0 22" fill="none" stroke="${fill}" stroke-width="3.5" stroke-linecap="round"/>
 </g>`;
}

function landRocketIconSvg(){
 return `<g>
  <g transform="translate(0 -4) scale(.42) rotate(12)">
   <path d="M-16 40L-28 58L-10 52zM16 40L28 58L10 52z" fill="#E5432D"/>
   <path d="M0 -44Q22 -14 18 42H-18Q-22 -14 0 -44z" fill="#fff"/>
   <path d="M0 -44Q14 -26 16 -4H-16Q-14 -26 0 -44z" fill="#E5432D"/>
   <circle cy="12" r="9" fill="#52B4FF" stroke="#FFCF33" stroke-width="3"/>
  </g>
 </g>`;
}

/* ===== Dashboard Card Icon ===== */
const CARD_ICON_SVG =
 `<circle cx="-54" cy="-58" r="3" fill="#fff"/>` +
 `<circle cx="58" cy="-52" r="2.5" fill="#FFF4A3"/>` +
 `<circle cx="-68" cy="48" r="2.5" fill="#fff"/>` +
 `<g transform="translate(46 -40) scale(.5)">${planetMiniSvg('saturn', 46)}</g>` +
 `<g transform="translate(-52 38) scale(.42)">${planetMiniSvg('uranus', 46)}</g>` +
 `<g transform="translate(48 42) scale(.44)">${planetMiniSvg('mars', 46)}</g>` +
 `<g transform="translate(-4 2) rotate(28) scale(.9)">${rocketSvg('bunny', 1, true)}</g>`;

/* ===== Daily Surprise Art ===== */
function purpleCometSvg(){
 return `<g>
  <path d="M-92 -12L-6 -20L-6 20Z" fill="#B57CFF" opacity=".52"/>
  <path d="M-64 -6L-6 -12L-6 12Z" fill="#E6CCFF" opacity=".78"/>
  <circle cx="0" cy="0" r="24" fill="#9E57FF" stroke="#FFFFFF" stroke-width="4"/>
  <circle cx="-6" cy="-7" r="7" fill="#FFFFFF" opacity=".7"/>
  <g transform="translate(-44 -18)">${STAR_SHAPE(11, '#FFE047')}</g>
  <g transform="translate(-26 16)">${STAR_SHAPE(8, '#FFFFFF')}</g>
 </g>`;
}

function sparkleMeteorSvg(){
 return `<g transform="rotate(-24)">
  <path d="M-68 0L0 -10L0 10Z" fill="#7CE8FF" opacity=".62"/>
  <path d="M-42 0L0 -5L0 5Z" fill="#FFFFFF" opacity=".85"/>
  <g transform="translate(6 0)">${STAR_SHAPE(22, '#FFE047')}</g>
  <g transform="translate(6 0)">${STAR_SHAPE(11, '#FFFFFF')}</g>
 </g>`;
}

function friendlyUfoSvg(){
 return `<g>
  <path d="M-24 -6Q-24 -38 0 -38T24 -6z" fill="#A6F0FF" fill-opacity=".86" stroke="#3B94B8" stroke-width="3.5"/>
  <g transform="translate(0 -18) scale(.55)">${alienSvg('blob', 1)}</g>
  <ellipse cx="0" cy="4" rx="50" ry="18" fill="#C7D5E8" stroke="#53688A" stroke-width="4"/>
  <path d="M-42 4H42" stroke="#8FA5C4" stroke-width="3" opacity=".7"/>
  <circle cx="-26" cy="6" r="5.5" fill="#FF79B0"/>
  <circle cx="-9" cy="9" r="5.5" fill="#FFE047"/>
  <circle cx="9" cy="9" r="5.5" fill="#6BE675"/>
  <circle cx="26" cy="6" r="5.5" fill="#69B4FF"/>
 </g>`;
}

SE.art = {
 GAME_DEFS,
 STAR_SHAPE,
 pilotHeadSvg,
 pilotSpaceSvg,
 rocketSvg,
 planetMiniSvg,
 alienSvg,
 renderRingSvg,
 renderPatternSvg,
 renderCustomPlanet,
 makeStars,
 starsMarkup,
 passportIconSvg,
 micIconSvg,
 speakerIconSvg,
 landRocketIconSvg,
 purpleCometSvg,
 sparkleMeteorSvg,
 friendlyUfoSvg,
 CARD_ICON_SVG
};

/* Read-only art helpers for the Home Treasure Box */
Playroom.spaceArt = {
 defs: `
<linearGradient id="seRainbow" x1="0" y1="0" x2="1" y2="0">
 <stop offset="0%" stop-color="#FF5E7E"/>
 <stop offset="25%" stop-color="#FFB84D"/>
 <stop offset="50%" stop-color="#FFE761"/>
 <stop offset="75%" stop-color="#5CE1A8"/>
 <stop offset="100%" stop-color="#69B4FF"/>
</linearGradient>
<radialGradient id="seMercuryGrad" cx="36%" cy="32%" r="72%">
 <stop offset="0%" stop-color="#E6E8EE"/>
 <stop offset="55%" stop-color="#B8BECA"/>
 <stop offset="100%" stop-color="#7F8696"/>
</radialGradient>
<radialGradient id="seVenusGrad" cx="36%" cy="30%" r="74%">
 <stop offset="0%" stop-color="#FFF0BA"/>
 <stop offset="48%" stop-color="#F5C563"/>
 <stop offset="100%" stop-color="#C98332"/>
</radialGradient>
<linearGradient id="seSaturnGrad" x1="0" y1="0" x2="0" y2="1">
 <stop offset="0%" stop-color="#EBD196"/>
 <stop offset="45%" stop-color="#F8E7B9"/>
 <stop offset="100%" stop-color="#D1AB63"/>
</linearGradient>
<radialGradient id="seUranusGrad" cx="35%" cy="32%" r="74%">
 <stop offset="0%" stop-color="#C8FAFF"/>
 <stop offset="52%" stop-color="#76DADE"/>
 <stop offset="100%" stop-color="#3DA1B8"/>
</radialGradient>
<clipPath id="seTreasureBuildClip"><circle cx="0" cy="0" r="64"/></clipPath>`,
 planetSvg: (id, r = 46) => planetMiniSvg(id, r),
 customPlanetSvg: (r = 64) => {
  const saved = D.loadState();
  const s = r / 64;
  return `<g transform="scale(${s.toFixed(4)})">${renderCustomPlanet(saved.custom, 64, 'seTreasureBuildClip', true, 1)}</g>`;
 },
 planets: D.PLANET_IDS
};
})();
