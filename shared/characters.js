(function(){
'use strict';

const Playroom = window.Playroom = window.Playroom || {};

/* Shared animal friends: head sits above the counter line at y = 0 */
const FACE = (c, ear, snout, bib) => open =>
 `<g class="body"><path d="M-74 14Q-70-20 0-20T74 14z" fill="${bib}"/>${ear}<ellipse cy="-76" rx="86" ry="78" fill="${c}"/>${snout}
 <g class="blink"><circle cx="-32" cy="-92" r="10" fill="#2B2440"/><circle cx="32" cy="-92" r="10" fill="#2B2440"/><circle cx="-29" cy="-96" r="3.5" fill="#fff"/><circle cx="35" cy="-96" r="3.5" fill="#fff"/></g>
 <ellipse cx="-56" cy="-66" rx="13" ry="9" fill="#FF8C94" opacity=".55"/><ellipse cx="56" cy="-66" rx="13" ry="9" fill="#FF8C94" opacity=".55"/>
 ${open ? '<ellipse cy="-42" rx="22" ry="19" fill="#7A2436"/><ellipse cy="-32" rx="13" ry="8" fill="#F27C8D"/>' : '<path d="M-17-50Q0-32 17-50" stroke="#2B2440" stroke-width="6" fill="none" stroke-linecap="round"/>'}</g>`;

const nose = '<path d="M-10-72h20q0 12-10 13-10-1-10-13z" fill="#2B2440"/>';

const bear = {
 id: 'bear',
 name: 'Bear',
 color: '#B07A4F',
 render: FACE(
  '#B07A4F',
  '<circle cx="-62" cy="-132" r="27" fill="#B07A4F"/><circle cx="62" cy="-132" r="27" fill="#B07A4F"/><circle cx="-62" cy="-132" r="14" fill="#E2B48C"/><circle cx="62" cy="-132" r="14" fill="#E2B48C"/>',
  '<ellipse cy="-54" rx="38" ry="30" fill="#EACBA8"/>' + nose,
  '#E5432D'
 )
};

const bunny = {
 id: 'bunny',
 name: 'Bunny',
 color: '#F4EFF7',
 render: FACE(
  '#F4EFF7',
  '<path d="M-50-130Q-128-160-128-74-124-30-100-44-86-90-50-104z" fill="#F4EFF7"/><path d="M50-130Q128-160 128-74 124-30 100-44 86-90 50-104z" fill="#F4EFF7"/><path d="M-66-126Q-112-134-114-78-108-60-104-66-92-100-66-112z" fill="#F6B8CB"/><path d="M66-126Q112-134 114-78 108-60 104-66 92-100 66-112z" fill="#F6B8CB"/>',
  '<path d="M-9-70h18q0 10-9 11-9-1-9-11z" fill="#EE7A9A"/>',
  '#8F5BC9'
 )
};

const frog = {
 id: 'frog',
 name: 'Frog',
 color: '#6CBF5B',
 render: FACE(
  '#6CBF5B',
  '<circle cx="-42" cy="-140" r="28" fill="#6CBF5B"/><circle cx="42" cy="-140" r="28" fill="#6CBF5B"/><circle cx="-42" cy="-142" r="9" fill="#A8E08F"/><circle cx="42" cy="-142" r="9" fill="#A8E08F"/>',
  '<ellipse cy="-44" rx="58" ry="32" fill="#BDE8A6"/><circle cx="-8" cy="-68" r="3" fill="#2F6B2C"/><circle cx="8" cy="-68" r="3" fill="#2F6B2C"/>',
  '#F7B32B'
 )
};

const list = [bear, bunny, frog];
const folk = list.map(c => c.render);

Playroom.characters = { FACE, bear, bunny, frog, list, folk };
})();
