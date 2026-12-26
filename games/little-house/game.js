(function(){
'use strict';

/* Dashboard tile for Little House. The game is its own page (index.html in this
   folder) because it has a scrolling world, its own saving and touch handling. */
const Playroom = window.Playroom = window.Playroom || {};
const URL_ = 'games/little-house/index.html';

const ICON = `
<path d="M-74 -8H74V84Q74 92 66 92H-66Q-74 92 -74 84z" fill="#FFE6A3"/>
<rect x="36" y="-84" width="22" height="46" rx="4" fill="#C94230"/>
<path d="M0 -98L98 -4Q102 6 90 6H-90Q-102 6 -98 -4z" fill="#E5533D"/>
<path d="M0 -98L98 -4Q102 6 90 6H70L0 -62L-70 6H-90Q-102 6 -98 -4z" fill="#F47A5B"/>
<circle cx="0" cy="-26" r="15" fill="#fff"/><path d="M0 -17Q-13 -26 -9 -32 -4 -36 0 -31 4 -36 9 -32 13 -26 0 -17z" fill="#F0507E"/>
<rect x="-62" y="18" width="66" height="58" rx="8" fill="#fff"/><rect x="-55" y="25" width="52" height="44" rx="4" fill="#8ED6F7"/>
<g transform="translate(-29 54)"><path d="M-14 -13Q-32 -18 -29 6 -25 12 -20 2zM14 -13Q32 -18 29 6 25 12 20 2z" fill="#F4EFF7"/><path d="M-22 15Q-26 -18 0 -18T22 15z" fill="#F4EFF7"/><circle cx="-8" cy="-4" r="3" fill="#2B2440"/><circle cx="8" cy="-4" r="3" fill="#2B2440"/><path d="M-3 2H3L0 6z" fill="#EE7A9A"/></g>
<path d="M22 92V44Q22 26 40 26T58 44V92z" fill="#5C76C9"/><circle cx="50" cy="62" r="4" fill="#FFCF33"/>`;

function mount(ctx){
 ctx.setNav('dashboard', ctx.goDashboard);
 ctx.setBackdrop((v, l) => {
  l.wall.innerHTML = `<rect x="${-v.W / 2}" y="${-v.cy}" width="${v.W}" height="${v.H}" fill="#AEE0F7"/>`;
  l.counter.innerHTML = '';
 });
 ctx.setScreen({ down(){}, move(){}, up(){}, layout(){}, hint: () => null });
 /* If Safari brings this page back from memory (edge swipe), show the dashboard again */
 addEventListener('pageshow', e => { if(e.persisted) ctx.goDashboard(); }, { once: true });
 location.href = URL_;
}

Playroom.register({
 id: 'little-house',
 title: 'Little House',
 bg: '#AEE0F7',
 themeColor: '#AEE0F7',
 cardBg: '#CDEBFA',
 cardAccent: '#E5533D',
 ageGroup: '2-4',
 ageLabel: '2–4',
 ageMin: 2,
 iconSvg: ICON,
 lines: {},
 mount,
 unmount(){}
});
})();
