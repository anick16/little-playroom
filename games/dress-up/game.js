(function(){
'use strict';

const Playroom = window.Playroom = window.Playroom || {};

/* ===== Spoken prompts (auto-prefixed with 'dress-up:') ===== */
const LINES = {
 home: 'Who should we dress up?',
 hat: 'Pick a fun hat!',
 glasses: 'Pick some cool glasses!',
 outfit: 'Pick a pretty outfit!',
 extra: 'Add some fun stickers!',
 photo: 'Tap the camera for a picture!',
 yay: 'You look amazing!'
};

const STEPS = ['hat', 'glasses', 'outfit', 'extra', 'photo'];
const PET_Y = 148;
const PET_S = 1.48;

const GAME_DEFS = `
<pattern id="dressWall" width="96" height="96" patternUnits="userSpaceOnUse">
 <rect width="96" height="96" fill="#EFE4FA"/>
 <circle cx="24" cy="24" r="5" fill="#F7F1FD"/>
 <circle cx="72" cy="72" r="5" fill="#F7F1FD"/>
 <path d="M72 18l3 6 6 3-6 3-3 6-3-6-6-3 6-3z" fill="#E1CEF6"/>
 <path d="M24 66l2.5 5 5 2.5-5 2.5-2.5 5-2.5-5-5-2.5 5-2.5z" fill="#F6D5EA"/>
</pattern>
<clipPath id="duBow"><path d="M-76 16Q-72-20 0-20T76 16z"/></clipPath>`;

/* ===== Hats (anchored at head top: y ~ -148 in character coords) ===== */
const HATS = {
 crown:
  '<path d="M-50 6L-58-42l26 22L0-54l32 34 26-22L50 6z" fill="#FFCF33" stroke="#D99B16" stroke-width="4" stroke-linejoin="round"/>' +
  '<rect x="-50" y="-4" width="100" height="16" rx="6" fill="#FFD95C" stroke="#D99B16" stroke-width="3.5"/>' +
  '<circle cx="0" cy="-16" r="8" fill="#F0507E"/>' +
  '<circle cx="-28" cy="-10" r="6" fill="#4C9ED9"/>' +
  '<circle cx="28" cy="-10" r="6" fill="#4C9ED9"/>',
 party:
  '<path d="M-40 10L0-78L40 10z" fill="#F0507E" stroke="#C73460" stroke-width="4" stroke-linejoin="round"/>' +
  '<path d="M-29-14L24-28M-18-40L14-48M-35 2L32-10" stroke="#FFCF33" stroke-width="8" stroke-linecap="round"/>' +
  '<circle cx="0" cy="-82" r="14" fill="#FFCF33" stroke="#E0A512" stroke-width="3"/>',
 bow:
  '<path d="M0-14C-24-44-62-36-58-4C-54 24-22 22 0 4Z" fill="#FF7EA8" stroke="#D94D7C" stroke-width="4"/>' +
  '<path d="M0-14C24-44 62-36 58-4C54 24 22 22 0 4Z" fill="#FF7EA8" stroke="#D94D7C" stroke-width="4"/>' +
  '<circle cx="-30" cy="-8" r="6" fill="#FFB8D0"/>' +
  '<circle cx="30" cy="-8" r="6" fill="#FFB8D0"/>' +
  '<rect x="-14" y="-20" width="28" height="30" rx="12" fill="#F0507E" stroke="#C73460" stroke-width="3.5"/>',
 flowers:
  '<path d="M-66 4Q0-14 66 4" stroke="#4DAF4F" stroke-width="10" fill="none" stroke-linecap="round"/>' +
  '<g transform="translate(-44 -4)"><circle cy="-10" r="9" fill="#FF9EC0"/><circle cx="10" r="9" fill="#FF9EC0"/><circle cy="10" r="9" fill="#FF9EC0"/><circle cx="-10" r="9" fill="#FF9EC0"/><circle r="7" fill="#FFCF33"/></g>' +
  '<g transform="translate(0 -12)"><circle cy="-11" r="10" fill="#fff"/><circle cx="11" r="10" fill="#fff"/><circle cy="11" r="10" fill="#fff"/><circle cx="-11" r="10" fill="#fff"/><circle r="8" fill="#FFCF33"/></g>' +
  '<g transform="translate(44 -4)"><circle cy="-10" r="9" fill="#B6D8FF"/><circle cx="10" r="9" fill="#B6D8FF"/><circle cy="10" r="9" fill="#B6D8FF"/><circle cx="-10" r="9" fill="#B6D8FF"/><circle r="7" fill="#FFCF33"/></g>',
 sunhat:
  '<ellipse cx="0" cy="4" rx="84" ry="22" fill="#F2CA74" stroke="#CC9E44" stroke-width="4"/>' +
  '<path d="M-46 2Q-46-48 0-48T46 2z" fill="#F7D98C" stroke="#CC9E44" stroke-width="4"/>' +
  '<rect x="-46" y="-12" width="92" height="14" rx="5" fill="#F0507E"/>' +
  '<circle cx="30" cy="-6" r="8" fill="#fff"/>',
 wizard:
  '<ellipse cx="0" cy="8" rx="76" ry="18" fill="#6F42B5" stroke="#4B2685" stroke-width="4"/>' +
  '<path d="M-44 6Q-28-56 10-86Q0-48 44 6z" fill="#8854D0" stroke="#4B2685" stroke-width="4" stroke-linejoin="round"/>' +
  '<path d="M-12-26l4 9 9 1-7 6 2 9-8-5-8 5 2-9-7-6 9-1z" fill="#FFCF33"/>' +
  '<circle cx="14" cy="-48" r="5" fill="#FFCF33"/>' +
  '<circle cx="-20" cy="-6" r="4" fill="#FFCF33"/>',
 /* Cross-game unlockable Space & Ocean hats */
 astro:
  '<ellipse cx="0" cy="14" rx="74" ry="16" fill="#E6EEF7" stroke="#8FA5C4" stroke-width="4"/>' +
  '<path d="M-66 12Q-72-78 0-80T66 12z" fill="#BCE8FF" fill-opacity=".35" stroke="#D9F2FF" stroke-width="6"/>' +
  '<path d="M-42 -34q14-24 34-22" stroke="#fff" stroke-width="7" fill="none" stroke-linecap="round" opacity=".78"/>' +
  '<rect x="-66" y="4" width="132" height="12" rx="6" fill="#FFCF33" stroke="#D99B16" stroke-width="2.5"/>',
 antenna:
  '<path d="M-56 12Q0 -16 56 12" fill="none" stroke="#57D1A4" stroke-width="11" stroke-linecap="round"/>' +
  '<path d="M-26 -2L-42 -48M26 -2L42 -48" stroke="#309E77" stroke-width="6" fill="none" stroke-linecap="round"/>' +
  '<circle cx="-42" cy="-52" r="13" fill="#FFE047" stroke="#D99B16" stroke-width="3"/>' +
  '<circle cx="42" cy="-52" r="13" fill="#FFE047" stroke="#D99B16" stroke-width="3"/>' +
  '<circle cx="-45" cy="-56" r="4" fill="#fff"/><circle cx="39" cy="-56" r="4" fill="#fff"/>',
 lantern:
  '<path d="M-54 12Q-50 -36 0 -38T54 12z" fill="#2A4663" stroke="#182B40" stroke-width="4"/>' +
  '<path d="M8 -32Q38 -74 62 -36" fill="none" stroke="#85C7E8" stroke-width="5" stroke-linecap="round"/>' +
  '<circle cx="62" cy="-34" r="18" fill="#FFF199" opacity=".55"/>' +
  '<circle cx="62" cy="-34" r="11" fill="#FFF6A8" stroke="#FFBC26" stroke-width="3"/>' +
  '<circle cx="59" cy="-37" r="3" fill="#fff"/>',
 coral:
  '<path d="M-56 12L-48 -28Q-38 -12 -32 -4L-18 -54L-4 -10L12 -46L22 -6L42 -36L52 12z" fill="#FF789B" stroke="#C43B64" stroke-width="3.5" stroke-linejoin="round"/>' +
  '<circle cx="-48" cy="-30" r="7" fill="#FFAE42"/>' +
  '<circle cx="-18" cy="-56" r="8" fill="#FFE047"/>' +
  '<circle cx="12" cy="-48" r="7" fill="#5CE1A8"/>' +
  '<circle cx="42" cy="-38" r="7" fill="#78B8FF"/>' +
  '<circle cx="0" cy="4" r="8" fill="#FFFFFF" stroke="#E0C8FF" stroke-width="2.5"/>'
};

/* ===== Glasses (anchored at eye line: y = -92, lenses at x = ±32) ===== */
const GLASSES = {
 hearts:
  '<path d="M-12-6h24" stroke="#E83E72" stroke-width="7" stroke-linecap="round"/>' +
  '<path d="M-32 22Q-60 2-52-14-42-28-32-12-22-28-12-14-4 2-32 22z" fill="#FF8EB5" fill-opacity=".65" stroke="#E83E72" stroke-width="6"/>' +
  '<path d="M32 22Q4 2 12-14 22-28 32-12 42-28 52-14 60 2 32 22z" fill="#FF8EB5" fill-opacity=".65" stroke="#E83E72" stroke-width="6"/>' +
  '<ellipse cx="-42" cy="-8" rx="5" ry="3" fill="#fff" opacity=".8"/><ellipse cx="22" cy="-8" rx="5" ry="3" fill="#fff" opacity=".8"/>',
 stars:
  '<path d="M-12 0h24" stroke="#D99B16" stroke-width="7" stroke-linecap="round"/>' +
  '<g transform="translate(-32 0)"><path d="M0-28l8 17 19 2-14 13 4 19L0 14l-17 9 4-19-14-13 19-2z" fill="#FFE680" fill-opacity=".65" stroke="#D99B16" stroke-width="5" stroke-linejoin="round"/></g>' +
  '<g transform="translate(32 0)"><path d="M0-28l8 17 19 2-14 13 4 19L0 14l-17 9 4-19-14-13 19-2z" fill="#FFE680" fill-opacity=".65" stroke="#D99B16" stroke-width="5" stroke-linejoin="round"/></g>',
 round:
  '<path d="M-10 0Q0-8 10 0" stroke="#2D968A" stroke-width="7" fill="none" stroke-linecap="round"/>' +
  '<path d="M-58-2h-16M58-2h16" stroke="#2D968A" stroke-width="7" stroke-linecap="round"/>' +
  '<circle cx="-32" cy="0" r="24" fill="#B5F0EA" fill-opacity=".42" stroke="#2D968A" stroke-width="7"/>' +
  '<circle cx="32" cy="0" r="24" fill="#B5F0EA" fill-opacity=".42" stroke="#2D968A" stroke-width="7"/>' +
  '<path d="M-44-10q8-8 16-4M20-10q8-8 16-4" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round" opacity=".8"/>',
 sun:
  '<path d="M-12-8h24" stroke="#34508F" stroke-width="8" stroke-linecap="round"/>' +
  '<path d="M-60-14H-6v14Q-6 22-33 22T-60 0z" fill="#2A2C40" stroke="#34508F" stroke-width="6" stroke-linejoin="round"/>' +
  '<path d="M6-14h54v14Q60 22 33 22T6 0z" fill="#2A2C40" stroke="#34508F" stroke-width="6" stroke-linejoin="round"/>' +
  '<path d="M-50-4l12 14M16-4l12 14" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".55"/>',
 cat:
  '<path d="M-12-2h24" stroke="#8F5BC9" stroke-width="7" stroke-linecap="round"/>' +
  '<path d="M-68-18L-44-14Q-10-14-10 4Q-10 20-34 20Q-58 20-58-2z" fill="#DFC5FA" fill-opacity=".55" stroke="#8F5BC9" stroke-width="6" stroke-linejoin="round"/>' +
  '<path d="M68-18L44-14Q10-14 10 4Q10 20 34 20Q58 20 58-2z" fill="#DFC5FA" fill-opacity=".55" stroke="#8F5BC9" stroke-width="6" stroke-linejoin="round"/>' +
  '<circle cx="-58" cy="-12" r="4" fill="#FFCF33"/><circle cx="58" cy="-12" r="4" fill="#FFCF33"/>',
 /* Cross-game unlockable Ocean glasses */
 scuba:
  '<path d="M58 -2H72V-52" fill="none" stroke="#FF7A2F" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>' +
  '<circle cx="72" cy="-54" r="6" fill="#FFCF33"/>' +
  '<path d="M-58 -22Q0 -30 58 -22Q64 2 56 22Q28 32 8 18Q0 10 -8 18Q-28 32 -56 22Q-64 2 -58 -22z" fill="#FFCF33" stroke="#C98A00" stroke-width="4.5" stroke-linejoin="round"/>' +
  '<path d="M-48 -14Q0 -20 48 -14Q52 2 46 14Q24 22 6 10Q0 4 -6 10Q-24 22 -46 14Q-52 2 -48 -14z" fill="#8FE8FF" fill-opacity=".62" stroke="#2D96B8" stroke-width="3"/>' +
  '<path d="M-36 -6l12 12M18 -6l12 12" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".65"/>'
};

/* ===== Outfits (anchored over bib region: x ~ -76..76, y ~ -22..16) ===== */
const OUTFITS = {
 dress:
  '<path d="M-76 16Q-72-18 0-18T76 16z" fill="#FF85B3"/>' +
  '<path d="M-76 14q12-10 25 0t25 0 26 0 26 0 25 0 25 0" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round"/>' +
  '<path d="M0 4Q-14-6-10-13-6-19 0-12 6-19 10-13 14-6 0 4z" fill="#fff"/>',
 cape:
  '<path d="M-78 18Q-74-18-32-18H32Q74-18 78 18z" fill="#E5432D"/>' +
  '<path d="M-38-18Q0-2 38-18" fill="none" stroke="#FFCF33" stroke-width="8" stroke-linecap="round"/>' +
  '<circle cx="0" cy="-6" r="11" fill="#FFCF33" stroke="#D99B16" stroke-width="3"/>',
 bowtie:
  '<path d="M-76 16Q-72-20 0-20T76 16z" fill="#3C5E9E"/>' +
  '<path d="M-30-20L0 6L30-20z" fill="#fff"/>' +
  '<path d="M0-10L-20-20V0zM0-10L20-20V0z" fill="#E5432D"/>' +
  '<circle cx="0" cy="-10" r="6" fill="#B82B19"/>',
 rainbow:
  '<g clip-path="url(#duBow)">' +
  '<rect x="-80" y="-22" width="160" height="8" fill="#F0507E"/>' +
  '<rect x="-80" y="-14" width="160" height="8" fill="#FF9F43"/>' +
  '<rect x="-80" y="-6" width="160" height="8" fill="#FFCF33"/>' +
  '<rect x="-80" y="2" width="160" height="8" fill="#6CBF5B"/>' +
  '<rect x="-80" y="10" width="160" height="8" fill="#4C9ED9"/>' +
  '</g>' +
  '<path d="M-76 16Q-72-20 0-20T76 16z" fill="none" stroke="#fff" stroke-width="3"/>',
 overalls:
  '<path d="M-76 16Q-72-18 0-18T76 16z" fill="#FFE887"/>' +
  '<path d="M-44-18h18V16h-18zM26-18h18V16H26zM-44-4H44V16H-44z" fill="#4C8FD6"/>' +
  '<circle cx="-35" cy="1" r="6" fill="#FFCF33"/>' +
  '<circle cx="35" cy="1" r="6" fill="#FFCF33"/>',
 lei:
  '<path d="M-74 14Q-70-18 0-18T74 14z" fill="#52B593"/>' +
  '<g transform="translate(-44 -4)"><circle r="11" fill="#FF9EC0"/><circle r="4.5" fill="#FFCF33"/></g>' +
  '<g transform="translate(-22 6)"><circle r="11" fill="#fff"/><circle r="4.5" fill="#F0507E"/></g>' +
  '<g transform="translate(0 10)"><circle r="11" fill="#FFCF33"/><circle r="4.5" fill="#fff"/></g>' +
  '<g transform="translate(22 6)"><circle r="11" fill="#B6D8FF"/><circle r="4.5" fill="#FFCF33"/></g>' +
  '<g transform="translate(44 -4)"><circle r="11" fill="#F0507E"/><circle r="4.5" fill="#fff"/></g>',
 /* Cross-game unlockable Space & Ocean outfits */
 jetpack:
  '<rect x="-78" y="-12" width="22" height="32" rx="8" fill="#D9E2EC" stroke="#6E82A3" stroke-width="3"/>' +
  '<rect x="56" y="-12" width="22" height="32" rx="8" fill="#D9E2EC" stroke="#6E82A3" stroke-width="3"/>' +
  '<path d="M-74 20L-67 34L-60 20zM60 20L67 34L74 20z" fill="#FF9A3C"/>' +
  '<path d="M-68 16Q-62-18 0-18T68 16z" fill="#E5432D" stroke="#A62B1A" stroke-width="3"/>' +
  '<rect x="-42" y="-18" width="14" height="34" rx="5" fill="#D9E2EC"/>' +
  '<rect x="28" y="-18" width="14" height="34" rx="5" fill="#D9E2EC"/>' +
  '<circle cx="0" cy="-2" r="9" fill="#FFCF33"/>',
 saturn_belt:
  '<path d="M-76 16Q-72-18 0-18T76 16z" fill="#23316B" stroke="#121A42" stroke-width="3"/>' +
  '<ellipse cx="0" cy="0" rx="58" ry="12" fill="none" stroke="#F5D993" stroke-width="7" transform="rotate(-12)"/>' +
  '<circle cx="0" cy="0" r="14" fill="#EBD196" stroke="#C9963D" stroke-width="2.5"/>' +
  '<circle cx="-38" cy="-8" r="3" fill="#fff"/><circle cx="38" cy="-6" r="3" fill="#FFE047"/>',
 mermaid:
  '<path d="M-76 16Q-72-18 0-18T76 16z" fill="#46D6C4" stroke="#1E8C84" stroke-width="3"/>' +
  '<path d="M-54 4q10-12 20 0t20 0 20 0 20 0 20 0" fill="none" stroke="#B580F5" stroke-width="5" stroke-linecap="round"/>' +
  '<path d="M-40 14q10-10 20 0t20 0 20 0 20 0" fill="none" stroke="#FFFFFF" stroke-width="4" stroke-linecap="round" opacity=".8"/>' +
  '<path d="M-12 -10Q0 -22 12 -10Q0 0 -12 -10z" fill="#FF85B3" stroke="#fff" stroke-width="2"/>'
};

/* Cross-game unlock rules */
const CLASSIC_KEYS = {
 hat: ['crown', 'party', 'bow', 'flowers', 'sunhat', 'wizard'],
 glasses: ['hearts', 'stars', 'round', 'sun', 'cat'],
 outfit: ['dress', 'cape', 'bowtie', 'rainbow', 'overalls', 'lei']
};
const THEMED_KEYS = {
 hat: ['astro', 'antenna', 'lantern', 'coral'],
 glasses: ['scuba'],
 outfit: ['jetpack', 'saturn_belt', 'mermaid']
};
const UNLOCK_RULES = {
 astro:       { game: 'space', check: p => p.countTreasures('space:') >= 1, hint: 'Play Space Explorer to unlock the Astronaut Helmet!' },
 antenna:     { game: 'space', check: p => p.countTreasures('space:') >= 2 || p.hasTreasure('space:custom'), hint: 'Collect 2 Space stickers or build My Planet to unlock Alien Antennas!' },
 jetpack:     { game: 'space', check: p => p.countTreasures('space:') >= 1, hint: 'Play Space Explorer to unlock the Rocket Jetpack!' },
 saturn_belt: { game: 'space', check: p => p.countTreasures('space:') >= 2 || p.hasTreasure('space:saturn'), hint: 'Visit Saturn or collect 2 Space stickers to unlock the Saturn Belt!' },
 coral:       { game: 'ocean', check: p => p.countTreasures('ocean:') >= 1, hint: 'Play Ocean Dive to unlock the Coral Crown!' },
 scuba:       { game: 'ocean', check: p => p.countTreasures('ocean:') >= 1, hint: 'Play Ocean Dive to unlock the Scuba Mask!' },
 lantern:     { game: 'ocean', check: p => p.countTreasures('ocean:') >= 2 || p.hasTreasure('ocean:anglerfish'), hint: 'Find 2 Ocean friends or the Anglerfish to unlock the Glow-Lantern Hat!' },
 mermaid:     { game: 'ocean', check: p => p.countTreasures('ocean:') >= 2, hint: 'Discover 2 Ocean friends to unlock the Mermaid Outfit!' }
};
const LOCK_ICON = '<g transform="translate(26 -26)"><circle r="15" fill="#5A668A" stroke="#fff" stroke-width="2.5"/><path d="M-5 -1v-4a5 5 0 0 1 10 0v4" fill="none" stroke="#fff" stroke-width="2.5"/><rect x="-7" y="-1" width="14" height="10" rx="2.5" fill="#FFCF33"/></g>';
function isUnlocked(key){
 const rule = UNLOCK_RULES[key];
 if(!rule) return true;
 if(!Playroom.progress) return false;
 Playroom.progress.syncFromSaves && Playroom.progress.syncFromSaves();
 return !!rule.check(Playroom.progress);
}

/* ===== Stickers (placed freely around the animal/mirror) ===== */
const STICKERS = {
 butterfly:
  '<path d="M0 0C-18-32-44-24-38 0C-34 14-14 14 0 4Z" fill="#B580F5" stroke="#7E48C2" stroke-width="3"/>' +
  '<path d="M0 0C18-32 44-24 38 0C34 14 14 14 0 4Z" fill="#B580F5" stroke="#7E48C2" stroke-width="3"/>' +
  '<path d="M0 4C-20 8-30 28-14 32C-4 34 0 22 0 12Z" fill="#FF9EC0" stroke="#D95E8C" stroke-width="3"/>' +
  '<path d="M0 4C20 8 30 28 14 32C4 34 0 22 0 12Z" fill="#FF9EC0" stroke="#D95E8C" stroke-width="3"/>' +
  '<rect x="-4" y="-12" width="8" height="32" rx="4" fill="#4B2685"/>',
 rainbow:
  '<path d="M-36 18a36 36 0 0 1 72 0" fill="none" stroke="#F0507E" stroke-width="10" stroke-linecap="round"/>' +
  '<path d="M-26 18a26 26 0 0 1 52 0" fill="none" stroke="#FFCF33" stroke-width="10" stroke-linecap="round"/>' +
  '<path d="M-16 18a16 16 0 0 1 32 0" fill="none" stroke="#4C9ED9" stroke-width="10" stroke-linecap="round"/>' +
  '<circle cx="-36" cy="20" r="10" fill="#fff"/><circle cx="36" cy="20" r="10" fill="#fff"/>',
 balloon:
  '<path d="M0 16Q-6 30 2 44" stroke="#8B98A8" stroke-width="3" fill="none" stroke-linecap="round"/>' +
  '<ellipse cy="-8" rx="22" ry="26" fill="#FF6B9C" stroke="#D9457A" stroke-width="3"/>' +
  '<path d="M-6 18h12l-6-6z" fill="#D9457A"/>' +
  '<ellipse cx="-8" cy="-18" rx="6" ry="9" fill="#fff" opacity=".55" transform="rotate(-22 -8 -18)"/>',
 heart:
  '<path d="M0 24Q-32 2-24-14-14-28 0-12 14-28 24-14 32 2 0 24z" fill="#F0507E"/><ellipse cx="-11" cy="-10" rx="5" ry="3.5" fill="#fff" opacity=".65"/>',
 star:
  '<path d="M0-30l9 18 20 3-15 14 4 20L0 15l-18 10 4-20-15-14 20-3z" fill="#FFCF33" stroke="#E0A512" stroke-width="3" stroke-linejoin="round"/>',
 flower:
  '<circle cy="-16" r="13" fill="#FF9EC0"/><circle cx="15" cy="-5" r="13" fill="#FF9EC0"/><circle cx="9" cy="13" r="13" fill="#FF9EC0"/><circle cx="-9" cy="13" r="13" fill="#FF9EC0"/><circle cx="-15" cy="-5" r="13" fill="#FF9EC0"/><circle r="11" fill="#FFCF33"/>'
};

/* ===== Dashboard card icon (Bunny + crown + heart glasses + stars) ===== */
const CARD_ICON_SVG = (() => {
 const bunny = Playroom.characters && Playroom.characters.bunny ? Playroom.characters.bunny.render(false) : '';
 return (
  `<g transform="translate(0 58) scale(.54)">${bunny}` +
  `<g transform="translate(0 -92)">${GLASSES.hearts}</g>` +
  `<g transform="translate(0 -148)">${HATS.crown}</g>` +
  `</g>` +
  `<g transform="translate(-62 -46) scale(.52)">${STICKERS.star}</g>` +
  `<g transform="translate(64 -34) scale(.42)">${STICKERS.star}</g>` +
  `<g transform="translate(60 32) scale(.55)">${STICKERS.heart}</g>`
 );
})();

const CAMERA_BTN =
 '<circle cy="6" r="76" fill="#1E3266" opacity=".32"/>' +
 '<circle r="76" fill="#F0507E" stroke="#fff" stroke-width="7"/>' +
 '<rect x="-38" y="-22" width="76" height="52" rx="12" fill="#fff"/>' +
 '<path d="M-18-22l6-12h24l6 12z" fill="#fff"/>' +
 '<circle cx="0" cy="4" r="17" fill="#34508F"/>' +
 '<circle cx="0" cy="4" r="9" fill="#7AC8F5"/>' +
 '<circle cx="24" cy="-10" r="5" fill="#FFCF33"/>';

/* ===== Game instance state ===== */
let ctx = null;
let pet = null;
let steps = null;
let si = 0;
let counterLineY = -150;
let activeHintReset = null;

function mount(gameCtx){
 ctx = gameCtx;
 const { layers, view, setScreen, setBackdrop, setDefs, setNav, say, goDashboard, clearAll, drawPips, setTray, dragger, big, showOK, positionOK, burst, idle, later, tween, fly, G, put, rnd, pick, clamp, calm } = ctx;
 const { stage, tray, fx, cust, hand } = layers;
 const { snd, tone, noise } = Playroom.audio;
 const chars = Playroom.characters.list;

 pet = null;
 steps = null;
 si = 0;
 counterLineY = view.LINE;

 setDefs(GAME_DEFS);
 setBackdrop((v, l) => {
  const line = counterLineY;
  l.wall.innerHTML = `<rect x="${-v.W / 2}" y="${-v.cy}" width="${v.W}" height="${v.H}" fill="url(#dressWall)"/>`;
  l.counter.innerHTML =
   `<rect x="${-v.W / 2}" y="${line}" width="${v.W}" height="${v.H}" fill="#C774B2"/>` +
   `<rect x="${-v.W / 2}" y="${line}" width="${v.W}" height="22" fill="#E0A3D0"/>` +
   `<rect x="${-v.W / 2}" y="${v.ty - 76}" width="${v.W}" height="200" fill="#A55892"/>`;
 });

 function drawMirror(){
  return (
   `<ellipse cx="0" cy="18" rx="220" ry="240" fill="#fff" fill-opacity=".68" stroke="#E0A3D0" stroke-width="14"/>` +
   `<ellipse cx="0" cy="18" rx="198" ry="218" fill="none" stroke="#F7F1FD" stroke-width="6"/>`
  );
 }

 function drawDressedPet(open = false){
  return (
   `<ellipse cy="12" rx="135" ry="28" fill="#7D3C6F" opacity=".28"/>` +
   pet.char.render(open) +
   (pet.outfit ? OUTFITS[pet.outfit] : '') +
   (pet.glasses ? `<g transform="translate(0 -92)">${GLASSES[pet.glasses]}</g>` : '') +
   (pet.hat ? `<g transform="translate(0 -148)">${HATS[pet.hat]}</g>` : '')
  );
 }

 function drawStickersHtml(){
  return (pet.stickers || []).map(s =>
   `<g transform="translate(${s.x} ${s.y}) rotate(${s.r}) scale(${s.s})">${STICKERS[s.k]}</g>`
  ).join('');
 }

 function makeEquipStep({ category, sayKey, itemsObj, trayTransform, apply, burstY, hasEquipped }){
  stage.innerHTML = '';
  counterLineY = PET_Y;
  ctx.layout();
  G(stage, drawMirror(), 0, 0, 1);
  const petG = G(stage, drawDressedPet(false), 0, PET_Y, PET_S);
  G(stage, drawStickersHtml(), 0, 0, 1);

  const classicList = CLASSIC_KEYS[category] || Object.keys(itemsObj);
  const themedList = THEMED_KEYS[category] || [];
  let activeTab = 'classic';
  let items = [];
  const tabG = G(stage, '');

  function renderTray(){
   const keys = activeTab === 'themed' ? themedList : classicList;
   items = setTray(keys, {
    art: k => {
     const ok = isUnlocked(k);
     const raw = `<g transform="${trayTransform}" opacity="${ok ? 1 : .3}">${itemsObj[k]}</g>`;
     return ok ? raw : (raw + LOCK_ICON);
    }
   });
   if(activeTab === 'themed'){
    items.forEach(g => {
     if(isUnlocked(g.key)){
      const ring = document.createElementNS(Playroom.NS, 'circle');
      ring.setAttribute('r', '60');
      ring.setAttribute('fill', 'none');
      ring.setAttribute('stroke', '#FFCF33');
      ring.setAttribute('stroke-width', '5');
      g.appendChild(ring);
     }
    });
   }
  }

  function renderTabs(){
   if(!themedList.length){ tabG.innerHTML = ''; return; }
   const y = view.ty - 92;
   const anyUnlocked = themedList.some(k => isUnlocked(k));
   const tabs = [
    { id: 'classic', label: 'CLASSIC', x: -102 },
    { id: 'themed', label: 'SPACE & OCEAN', x: 112 }
   ];
   tabG.innerHTML = '';
   tabs.forEach(tb => {
    const on = activeTab === tb.id;
    const w = tb.id === 'themed' ? 210 : 160;
    const g = G(
     tabG,
     `<rect x="${-w / 2}" y="-22" width="${w}" height="44" rx="22" fill="${on ? '#FFCF33' : '#fff'}" stroke="${on ? '#D99B16' : '#9B65C9'}" stroke-width="3.5"/>
      <text y="6" text-anchor="middle" font-size="16" font-weight="900" fill="${on ? '#22304F' : '#5E3D85'}" style="font-family:inherit">${tb.label}</text>
      ${tb.id === 'themed' && anyUnlocked ? `<circle cx="${w / 2 - 14}" cy="-14" r="8" fill="#3FA34D" stroke="#fff" stroke-width="2"/>` : ''}`,
     tb.x,
     y
    );
    g.style.cursor = 'pointer';
    g.btnRepeat = true;
    g.btn = () => {
     if(activeTab !== tb.id){
      activeTab = tb.id;
      renderTabs();
      renderTray();
     }
    };
   });
  }

  renderTabs();
  renderTray();

  if(hasEquipped()){
   showOK(() => { snd.yay(); next(); });
  }

  const it = dragger({
   can: g => {
    if(isUnlocked(g.key)) return true;
    const rule = UNLOCK_RULES[g.key];
    snd.plop();
    if(rule && Playroom.audio && Playroom.audio.sayText){
     Playroom.audio.sayText(rule.hint, true);
    }
    return false;
   },
   art: k => `<g transform="${trayTransform}">${itemsObj[k]}</g>`,
   hit: p => Math.hypot(p.x / 200, (p.y - 10) / 200) < 1,
   drop(g, _p, f){
    fly(f, 0, burstY, 1.0, f.p.y > view.ty - 90 ? 300 : 120, () => {
     f.remove();
     apply(g.key);
     petG.innerHTML = `<g class="pop">${drawDressedPet(false)}</g>`;
     snd.plop();
     burst(0, burstY, ['#FF9EC0', '#FFCF33', '#B580F5', '#fff'], 10);
     showOK(() => {
      snd.yay();
      next();
     });
    });
   }
  });
  it.say = sayKey;
  it.layout = () => { positionOK(); renderTabs(); };
  it.hint = () => hasEquipped()
   ? [[view.W / 2 - 82, view.ty - 165]]
   : (items.length ? [[items[0].p.x, view.ty], [0, burstY]] : null);
  return it;
 }

 const STEP = {
  hat(){
   return makeEquipStep({
    category: 'hat',
    sayKey: 'hat',
    itemsObj: HATS,
    trayTransform: 'translate(0 18) scale(.62)',
    apply: k => {
     pet.hat = k;
     if(Playroom.progress && Playroom.progress.setPilotHat && pet.char){
      Playroom.progress.setPilotHat(pet.char.id, k);
     }
    },
    burstY: PET_Y - 148 * PET_S,
    hasEquipped: () => !!pet.hat
   });
  },

  glasses(){
   return makeEquipStep({
    category: 'glasses',
    sayKey: 'glasses',
    itemsObj: GLASSES,
    trayTransform: 'scale(.7)',
    apply: k => { pet.glasses = k; },
    burstY: PET_Y - 92 * PET_S,
    hasEquipped: () => !!pet.glasses
   });
  },

  outfit(){
   return makeEquipStep({
    category: 'outfit',
    sayKey: 'outfit',
    itemsObj: OUTFITS,
    trayTransform: 'scale(.62)',
    apply: k => { pet.outfit = k; },
    burstY: PET_Y - 4 * PET_S,
    hasEquipped: () => !!pet.outfit
   });
  },

  extra(){
   stage.innerHTML = '';
   counterLineY = PET_Y;
   ctx.layout();
   G(stage, drawMirror(), 0, 0, 1);
   G(stage, drawDressedPet(false), 0, PET_Y, PET_S);
   const stickerG = G(stage, drawStickersHtml(), 0, 0, 1);

   const keys = Object.keys(STICKERS);
   const items = setTray(keys, { art: k => `<g transform="scale(.88)">${STICKERS[k]}</g>` });

   const it = dragger({
    can: () => true,
    art: k => STICKERS[k],
    hit: p => Math.hypot(p.x / 290, (p.y - 10) / 270) < 1,
    drop(g, p, f){
     let x, y;
     if(!p){
      const side = Math.random() < .5 ? -1 : 1;
      x = side * rnd(135, 225);
      y = rnd(-165, 110);
     }else{
      x = clamp(p.x, -280, 280);
      y = clamp(p.y, -230, 155);
     }
     const s = rnd(.75, 1.05);
     const r = rnd(-20, 20);
     fly(f, x, y, s, f.p.y > view.ty - 90 ? 320 : 100, () => {
      f.remove();
      pet.stickers.push({ k: g.key, x, y, r, s });
      if(pet.stickers.length > 40) pet.stickers.shift();
      stickerG.innerHTML = drawStickersHtml();
      snd.plop();
      burst(x, y, ['#FF9EC0', '#FFCF33', '#B580F5', '#fff'], 7);
      showOK(() => {
       snd.yay();
       next();
      });
     });
    }
   });
   it.say = 'extra';
   it.layout = () => positionOK();
   it.hint = () => pet.stickers.length
    ? [[view.W / 2 - 82, view.ty - 165]]
    : [[items[0].p.x, view.ty], [-170, -40]];
   return it;
  },

  photo(){
   tray.innerHTML = '';
   stage.innerHTML = '';
   counterLineY = PET_Y;
   ctx.layout();
   drawPips(null, 0);

   /* Festive golden photo frame */
   G(stage,
    '<rect x="-258" y="-232" width="516" height="430" rx="34" fill="#1E3266" opacity=".22"/>' +
    '<rect x="-258" y="-244" width="516" height="430" rx="34" fill="#fff" stroke="#FFCF33" stroke-width="12"/>' +
    '<rect x="-238" y="-224" width="476" height="390" rx="22" fill="#F7F1FD"/>',
    0, 0, 1
   );
   const petG = G(stage, drawDressedPet(false), 0, PET_Y - 12, PET_S * .92);
   G(stage, drawStickersHtml(), 0, -8, .88);

   /* Optional toggle to wear chosen hat in Rocket & Submarine portholes */
   const wearHatG = G(stage, '');
   const renderWearHatToggle = () => {
    wearHatG.innerHTML = '';
    if(!pet.hat || !pet.char || (pet.char.id !== 'bunny' && pet.char.id !== 'frog') || !Playroom.progress || !Playroom.progress.getWearPilotHat) return;
    const on = Playroom.progress.getWearPilotHat();
    const g = G(
     wearHatG,
     `<rect x="-152" y="-22" width="304" height="44" rx="22" fill="${on ? '#3FA34D' : '#FFFFFF'}" stroke="${on ? '#FFE680' : '#9B65C9'}" stroke-width="3.5"/>
      <text y="6" text-anchor="middle" font-size="14.5" font-weight="900" fill="${on ? '#FFFFFF' : '#5E3D85'}" style="font-family:inherit">WEAR IN ROCKET &amp; SUB: ${on ? 'ON' : 'OFF'}</text>`,
     0,
     -view.cy + 58
    );
    g.style.cursor = 'pointer';
    g.btnRepeat = true;
    g.btn = () => {
     Playroom.progress.setWearPilotHat(!Playroom.progress.getWearPilotHat());
     renderWearHatToggle();
    };
   };
   renderWearHatToggle();

   let snapped = false;
   const btnY = Math.min(view.ty - 95, 228);
   let camBtn = big(CAMERA_BTN, 0, btnY, snap);

   function snap(){
    if(snapped) return;
    snapped = true;
    if(camBtn && camBtn.isConnected) camBtn.remove();
    hand.innerHTML = '';
    if(activeHintReset) activeHintReset();

    /* Camera shutter + gentle white flash */
    noise(.08, 2200, .25);
    tone(880, .1, 'triangle', .18);
    if(!calm){
     const fl = G(fx, `<rect x="${-view.W / 2}" y="${-view.cy}" width="${view.W}" height="${view.H}" fill="#fff"/>`, 0, 0);
     fl.setAttribute('pointer-events', 'none');
     tween(420, (_e, u) => fl.setAttribute('opacity', Math.max(0, 1 - u)), () => fl.remove());
    }

    petG.innerHTML = drawDressedPet(true);
    if(Playroom.progress && pet && pet.char) Playroom.progress.unlock('dress:' + pet.char.id);
    later(() => {
     say('yay');
     snd.yay();
     if(!calm){
      const cols = ['#F0507E', '#FFCF33', '#B580F5', '#4C9ED9', '#fff'];
      for(let i = 0; i < 36; i++){
       const shape = pick([STICKERS.heart, STICKERS.star, STICKERS.butterfly, `<circle r="18" fill="${pick(cols)}"/>`]);
       const g = G(fx, shape, rnd(-view.W / 2, view.W / 2), -view.cy - 60, rnd(.45, .88), rnd(-40, 40));
       const x = g.p.x;
       g.setAttribute('pointer-events', 'none');
       later(() => {
        const y = g.p.y;
        tween(rnd(1800, 3200), (_e, u) => put(g, x + Math.sin(u * 9 + i) * 26, y + (view.H + 140) * u, g.p.s, u * 180), () => g.remove());
       }, i * 45);
      }
     }
     later(() => {
      const chosen = pet.char;
      const endY = Math.min(view.ty - 95, 228);
      big('<circle cy="6" r="80" fill="#1E3266" opacity=".35"/><circle r="80" fill="#3FA34D"/><path d="M32-22A40 40 0 1 0 40 8" stroke="#fff" stroke-width="14" fill="none" stroke-linecap="round"/><path d="M42-46v30H12z" fill="#fff"/>', -105, endY, () => start(chosen));
      big('<circle cy="6" r="80" fill="#1E3266" opacity=".35"/><circle r="80" fill="#F7B32B"/><path d="M-44 4L0-38 44 4" fill="none" stroke="#fff" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"/><path d="M-30 4v38h60V4L0-24z" fill="#fff"/>', 105, endY, goHome);
     }, 1250);
    }, 320);
   }

   return {
    say: 'photo',
    layout: () => {
     if(camBtn && camBtn.isConnected){
      put(camBtn, 0, Math.min(view.ty - 95, 228));
     }
     renderWearHatToggle();
    },
    hint: () => snapped ? null : [[0, Math.min(view.ty - 95, 228)]],
    down(){
     snap();
    }
   };
  }
 };

 function run(){
  clearAll();
  setScreen(null);
  const stepName = steps[si];
  const stepScreen = STEP[stepName]();
  activeHintReset = () => { stepScreen.hint = null; };
  setScreen(stepScreen);
  if(stepName === 'photo') drawPips(null, 0);
  else drawPips(steps, si);
  say(stepScreen.say);
  idle();
 }

 function next(){
  si++;
  run();
 }

 function start(char){
  pet = { char, hat: null, glasses: null, outfit: null, stickers: [] };
  steps = STEPS;
  si = 0;
  setNav('home', goHome);
  run();
 }

 function goHome(){
  clearAll();
  steps = null;
  pet = null;
  cust.innerHTML = '';
  tray.innerHTML = '';
  counterLineY = view.LINE;
  setNav('dashboard', goDashboard);
  ctx.layout();

  let cards = [];
  const draw = () => {
   stage.innerHTML = '';
   cards = [];
   const row = view.W >= 940;
   G(stage, `<text text-anchor="middle" font-size="${row ? 84 : 78}" font-weight="800" fill="#34508F" style="font-family:inherit">Dress-Up</text>`, 0, -view.cy + (row ? 128 : view.k < .7 ? 250 : 150));

   const bgs = ['#FFE3CF', '#F2E0FA', '#D8F3D0'];
   chars.forEach((ch, i) => {
    const x = row ? (i - 1) * Math.min(330, view.W / 3.25) : [-190, 190, 0][i];
    const y = row ? 50 : [-20, -20, 320][i];
    const g = G(
     stage,
     `<circle r="150" cy="12" fill="#1E3266" opacity=".28"/>` +
     `<circle r="150" fill="#fff"/>` +
     `<circle r="132" fill="${bgs[i]}"/>` +
     `<g class="bob" style="animation-delay:${(-i * .5).toFixed(2)}s"><g transform="translate(0 70) scale(.76)">${ch.render(false)}</g>` +
     `<g transform="translate(68 -68) scale(.42)">${STICKERS.star}</g></g>`,
     x,
     y
    );
    g.style.cursor = 'pointer';
    g.btn = () => start(ch);
    cards.push(g);
   });
  };

  setScreen({
   say: 'home',
   down(){},
   layout: draw,
   hint: () => {
    const g = cards[1] || cards[0];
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
 pet = null;
 steps = null;
 activeHintReset = null;
}

/* Shared hats map so Space Explorer & Ocean Dive can render chosen hats in portholes */
Playroom.dressUpArt = { hats: HATS };

/* ===== Treasure Box keepsakes. icon() is drawn around 0,0 within about 38 units ===== */
const TREASURES = ['bear', 'bunny', 'frog'].map(id => ({
 key: 'dress:' + id,
 label: id.toUpperCase(),
 bg: '#F2E0FA',
 icon: () => `<g transform="translate(0 23.5) scale(.34)">${Playroom.characters[id].render(false)}</g>`,
 corner: { size: 12 }
}));
const HUB_LINES = {
 star_dress: 'Fabulous! A dress-up star!'
};

/* ===== Jokes & cheers for this game (voice clips: rw:<id>_q, rw:<id>_a, rw:<id>) ===== */
const REWARDS = {
 theme: 'dress',
 jokes: [
  { id: 'j_dress_1', char: 'bunny',
   setup: 'What did the hat say to the scarf?',
   punchline: 'You hang around, I will go on ahead!' },
  { id: 'j_dress_2', char: 'frog',
   setup: 'Why did Frog wear sunglasses inside the playroom?',
   punchline: 'Because the future was looking super bright!' }
 ],
 cheers: [
  { id: 'c_dress_1', char: 'bunny',
   text: 'What creative style! Trying out new colors and ideas is how great artists grow!' }
 ]
};

Playroom.register({
 id: 'dress-up',
 title: 'Dress-Up',
 bg: '#EFE4FA',
 themeColor: '#EFE4FA',
 cardBg: '#EFE4FA',
 cardAccent: '#9B65C9',
 ageGroup: '2-4',
 ageLabel: '2–4',
 ageMin: 2,
 iconSvg: CARD_ICON_SVG,
 lines: LINES,
 hubLines: HUB_LINES,
 save: { prefix: 'dress:' },
 treasures: TREASURES,
 rewards: REWARDS,
 mount,
 unmount
});
})();
