/* Build & Zoom: all the drawing. Cars face right; y = 0 is the axle line for bodies, the ground for whole cars */
(function(){
'use strict';

const Playroom = window.Playroom = window.Playroom || {};
const { BODIES, WHEELS } = Playroom.buildZoomData;
const INK = '#22304F';
const GLASS = '#CDEFFF';
const body = id => BODIES.find(b => b.id === id);
const wheel = id => WHEELS.find(w => w.id === id);

const driverSvg = ([x, y, s], who) => `<g transform="translate(${x} ${y}) scale(${s})">${Playroom.characters[who].render(false)}</g>`;
const rect = (x, y, w, h, r, fill, extra = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" ${extra}/>`;
const line = `stroke="${INK}" stroke-width="4.5" stroke-linejoin="round"`;

const BODY_ART = {
 car: (c, d) => `
  <path d="M-126 10V-28Q-126-44-108-47L-68-52-40-92Q-35-99-25-99H36Q46-99 53-91L84-52 112-46Q130-42 130-22V10Z" fill="${c}" ${line}/>
  <path d="M-56-53L-31-87H-4V-53ZM8-53V-87H35L63-53Z" fill="${GLASS}" ${line}/>${d}
  <path d="M-124-12H128" stroke="#fff" stroke-width="7" opacity=".55"/>${rect(-14, -40, 20, 7, 3.5, INK)}`,
 jeep: (c, d) => `
  ${rect(-68, -122, 116, 14, 6, INK)}<path d="M-60-112V-50M42-112L58-50" stroke="${INK}" stroke-width="9"/>
  <path d="M46-108L62-54H-54V-108Z" fill="${GLASS}" opacity=".7"/>${d}
  <path d="M-120 10V-44Q-120-54-110-54H108Q122-54 122-40V10Z" fill="${c}" ${line}/>
  <path d="M-34-52V8M34-52V8" stroke="${INK}" stroke-width="3.5" opacity=".5"/>${rect(12, -38, 16, 6, 3, INK)}
  <circle cx="-126" cy="-46" r="20" fill="#2B2F3A"/><circle cx="-126" cy="-46" r="8" fill="#D5DCE8"/>`,
 pickup: (c, d) => `
  <path d="M-138 10V-46H0V-52L18-98Q21-106 30-106H58Q67-106 72-98L92-54 124-48Q138-45 138-28V10Z" fill="${c}" ${line}/>
  <path d="M14-55L28-94H56Q60-94 63-88L78-55Z" fill="${GLASS}" ${line}/>${d}
  ${rect(-142, -54, 146, 12, 5, INK)}<path d="M-108-34V0M-72-34V0M-36-34V0" stroke="#fff" stroke-width="6" opacity=".45"/>${rect(20, -40, 18, 7, 3.5, INK)}`,
 race: (c, d) => `
  ${rect(-136, -72, 58, 13, 5, INK)}<path d="M-112-62V-30" stroke="${INK}" stroke-width="9"/>${d}
  <path d="M-134 10V-18Q-134-34-116-36L-52-42Q-38-28-10-28T32-42L96-24Q142-14 144 10Z" fill="${c}" ${line}/>
  <path d="M34-42Q26-56 12-60" stroke="${GLASS}" stroke-width="7" fill="none" stroke-linecap="round"/>
  <circle cx="-2" cy="-10" r="17" fill="#fff"/><text x="-2" y="-2" text-anchor="middle" font-size="24" font-weight="900" fill="${INK}" style="font-family:inherit">5</text>`,
 garbage: (c, d) => `
  <path d="M-150 10V-96Q-150-126-122-126H44Q56-126 56-114V10Z" fill="${c}" ${line}/>
  <path d="M-112-124V-6M-74-124V-6M-36-124V-6M2-124V-6" stroke="${INK}" stroke-width="4" opacity=".28"/>
  <path d="M-150-70L-168-34V10H-146" fill="#8995AB" ${line}/>
  <g transform="translate(-36 -66)"><circle r="31" fill="#fff"/><path d="M-13-8H13L10 17H-10ZM-17-14H17M-5-19H5" fill="#3FA34D" stroke="#3FA34D" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"/></g>
  <path d="M60 10V-108Q60-118 70-118H112Q122-118 126-108L142-58V10Z" fill="#fff" ${line}/>
  <path d="M72-64V-106H110L126-64Z" fill="${GLASS}" ${line}/>${d}
  <path d="M60-20H142" stroke="${c}" stroke-width="12"/>${rect(84, -132, 24, 14, 6, '#FF9A3C', line)}`,
 fire: (c, d) => `
  <path d="M-152 10V-82Q-152-92-142-92H56V10Z" fill="${c}" ${line}/>
  <path d="M60 10V-98Q60-108 70-108H116Q126-108 130-98L148-52V10Z" fill="${c}" ${line}/>
  <path d="M74-54V-96H114L130-54Z" fill="${GLASS}" ${line}/>${d}
  <path d="M-150-24H146" stroke="#fff" stroke-width="11"/>
  ${rect(-132, -78, 46, 40, 6, '#D5DCE8', line)}${rect(-76, -78, 46, 40, 6, '#D5DCE8', line)}<circle cx="8" cy="-58" r="19" fill="#FFCF33" ${line}/><circle cx="8" cy="-58" r="7" fill="${INK}"/>
  <path d="M-146-116H48M-146-100H48M-128-116V-100M-100-116V-100M-72-116V-100M-44-116V-100M-16-116V-100M12-116V-100M36-116V-100" stroke="#EDF1F7" stroke-width="7" stroke-linecap="round"/>
  ${rect(78, -124, 32, 16, 7, '#3E9BFF', line)}`
};

const EXTRA_ART = {
 lights: b => `<circle cx="${b.lamp[0]}" cy="${b.lamp[1]}" r="12" fill="#FFF3A6" ${line}/>`,
 rack: b => {
  const [x, y, w] = b.roof || (b.id === 'race' ? [-60, -48, 40] : [-50, -122, 90]);
  return `<g transform="translate(${x} ${y})"><path d="M${-w / 2}-3H${w / 2}" stroke="${INK}" stroke-width="7" stroke-linecap="round"/>${rect(-w * .36, -30, w * .42, 24, 5, '#C98A4B', line)}${rect(w * .1, -24, w * .28, 18, 5, '#6FC3E8', line)}</g>`;
 },
 flag: b => `<g transform="translate(${b.pole[0]} ${b.pole[1]})"><path d="M0 4V-74" stroke="${INK}" stroke-width="5" stroke-linecap="round"/><path d="M0-74L-44-60 0-44Z" fill="#FFCF33" ${line}/></g>`,
 horn: b => `<g transform="translate(${b.horn[0]} ${b.horn[1]})"><path d="M-22-7H0L24-20V6L0-7" fill="#FFCF33" ${line}/><circle cx="-23" cy="-7" r="8" fill="#E5432D" ${line}/><path d="M-6-7V3" stroke="${INK}" stroke-width="5"/></g>`,
 floats: b => `${rect(b.rear - 6, -4, b.front - b.rear + 12, 26, 13, '#FF9A3C', line)}${Array.from({ length: 5 }, (_, i) => rect(b.rear + 16 + i * (b.front - b.rear - 50) / 4, -2, 20, 22, 4, '#fff')).join('')}`,
 rocket: b => `<g transform="translate(${b.rear} -30)"><path d="M-30-15H26Q48 0 26 15H-30Z" fill="#D5DCE8" ${line}/><path d="M26-15Q48 0 26 15Z" fill="#E5432D" ${line}/><path d="M-30-15L-42-27H-16L-6-15ZM-30 15L-42 27H-16L-6 15Z" fill="#E5432D" ${line}/></g>`,
 plow: b => `<g transform="translate(${b.front} 0)"><path d="M-14-6H8" stroke="${INK}" stroke-width="8"/><path d="M4-40Q36-30 34 20L50 24H8Q20-12-2-34Z" fill="#FFCF33" ${line}/></g>`,
 crown: b => `<g transform="translate(${b.crown[0]} ${b.crown[1]})"><path d="M-24 0L-29-34-12-19 0-42 12-19 29-34 24 0Z" fill="#FFD93D" stroke="#C98A00" stroke-width="4" stroke-linejoin="round"/><circle cy="-10" r="5" fill="#E5432D"/></g>`
};

function wheelSvg(id){
 const { r } = wheel(id);
 const spokes = n => Array.from({ length: n }, (_, i) => `<path d="M0 0V${-r * .5}" stroke="#7C889E" stroke-width="5" transform="rotate(${i * 360 / n})"/>`).join('');
 const tread = id === 'big' ? `<circle r="${r - 2}" fill="none" stroke="#2B2F3A" stroke-width="9" stroke-dasharray="11 8"/>` : '';
 const chain = id === 'snow' ? `<circle r="${r - 1}" fill="none" stroke="#BFE6FF" stroke-width="7" stroke-dasharray="6 8"/><circle r="${r * .72}" fill="none" stroke="#BFE6FF" stroke-width="3"/>` : '';
 return `${tread}<circle r="${r - 2}" fill="#2B2F3A"/>${chain}<circle r="${r * .56}" fill="#E4E9F2" stroke="#7C889E" stroke-width="2.5"/>${spokes(5)}<circle r="${r * .16}" fill="#7C889E"/>`;
}

/* The car without its wheels, already lifted to axle height */
function bodySvg(car, who = 'bear'){
 const b = body(car.body);
 const r = wheel(car.wheels).r;
 const arches = b.wheels.map(x => `<path d="M${x - r - 5} 11A${r + 5} ${r + 5} 0 0 1 ${x + r + 5} 11Z" fill="${INK}"/>`).join('');
 const some = ids => ids.filter(e => car.extras.includes(e)).map(e => EXTRA_ART[e](b)).join('');
 return `<g transform="translate(0 ${-r})">${some(['flag', 'rocket'])}${BODY_ART[car.body](car.color, driverSvg(b.cab, who))}${some(['rack', 'lights', 'horn', 'crown'])}${arches}${some(['plow', 'floats'])}</g>`;
}

const wheelSpots = car => body(car.body).wheels.map(x => [x, -wheel(car.wheels).r]);

/* A whole still car, for buttons and cards */
const carSvg = (car, who) => bodySvg(car, who) + wheelSpots(car).map(([x, y]) => `<g transform="translate(${x} ${y})">${wheelSvg(car.wheels)}</g>`).join('');

/* Little pictures for the part buttons, drawn around 0,0 within about 46 units */
function partSvg(kind, id, car){
 if(kind === 'body') return `<g transform="translate(2 30) scale(.33)">${carSvg({ body: id, wheels: 'road', color: car.color, extras: [] })}</g>`;
 if(kind === 'wheels') return `<g transform="scale(${id === 'big' ? 1.05 : 1.12})">${wheelSvg(id)}</g>`;
 if(kind === 'color') return `<circle r="38" fill="${id}" stroke="#fff" stroke-width="5"/><path d="M-22-14Q-14-28 2-27" stroke="#fff" stroke-width="6" fill="none" stroke-linecap="round" opacity=".7"/>`;
 if(id === 'lights') return `<path d="M-2-16L46-34V34L-2 16Z" fill="#FFE875" opacity=".75"/><circle cx="-12" r="24" fill="#FFF3A6" ${line}/><path d="M-36-16V16" stroke="${INK}" stroke-width="10" stroke-linecap="round"/>`;
 if(id === 'rack') return `<path d="M-42 20H42M-34 20V32M34 20V32" stroke="${INK}" stroke-width="7" stroke-linecap="round"/>${rect(-34, -18, 38, 34, 6, '#C98A4B', line)}${rect(8, -8, 26, 24, 5, '#6FC3E8', line)}`;
 if(id === 'horn') return `<path d="M-30-10H-2L32-30V26L-2 6H-30Z" fill="#FFCF33" ${line}/><circle cx="-32" cy="-2" r="11" fill="#E5432D" ${line}/><path d="M38-18Q48-2 38 14" stroke="${INK}" stroke-width="5" fill="none" stroke-linecap="round"/>`;
 if(id === 'floats') return `<circle r="30" fill="none" stroke="#FF9A3C" stroke-width="20"/><circle r="30" fill="none" stroke="#fff" stroke-width="20" stroke-dasharray="23.5 23.6"/><circle r="40" fill="none" stroke="${INK}" stroke-width="3.5"/><circle r="20" fill="none" stroke="${INK}" stroke-width="3.5"/>`;
 if(id === 'rocket') return `<g transform="rotate(-35) scale(1.05)"><path d="M-30-6Q-52 0-30 6Z" fill="#FFCF33"/><path d="M-24-16H20Q46 0 20 16H-24Z" fill="#D5DCE8" ${line}/><path d="M20-16Q46 0 20 16Z" fill="#E5432D" ${line}/><path d="M-24-16L-34-30H-10L0-16ZM-24 16L-34 30H-10L0 16Z" fill="#E5432D" ${line}/><circle cx="2" r="7" fill="${GLASS}" ${line}/></g>`;
 if(id === 'plow') return `<path d="M-30-30Q20-20 16 24L40 32H-24Q-2-6-40-22Z" fill="#FFCF33" ${line}/><circle cx="30" cy="6" r="6" fill="#9FD0F5"/><circle cx="40" cy="-10" r="4" fill="#9FD0F5"/>`;
 if(id === 'crown') return `<path d="M-32 22L-39-22-17-4 0-34 17-4 39-22 32 22Z" fill="#FFD93D" stroke="#C98A00" stroke-width="5" stroke-linejoin="round"/><circle cy="7" r="7" fill="#E5432D"/>`;
 return `<path d="M-14 38V-36" stroke="${INK}" stroke-width="7" stroke-linecap="round"/><path d="M-14-36L36-18-14 2Z" fill="#FFCF33" ${line}/>`;
}

/* The cake, standing on y = 0 */
const cakeSvg = `<rect x="-30" y="-8" width="60" height="10" rx="5" fill="#D5DCE8" ${line}/><path d="M-24-8V-34Q-24-40-18-40H18Q24-40 24-34V-8Z" fill="#FF9EC0" ${line}/><path d="M-24-30q8 10 16 0q8 10 16 0q8 10 16 0" stroke="#fff" stroke-width="6" fill="none" stroke-linecap="round"/><path d="M0-40V-52" stroke="#4C9ED9" stroke-width="7"/><path d="M0-68Q8-58 0-53-8-58 0-68Z" fill="#FFCF33"/>`;
const chuteSvg = `<path d="M-52-92Q0-160 52-92Q34-104 17-92Q0-104-17-92Q-34-104-52-92Z" fill="#4CB5F5" ${line}/><path d="M-52-92L-6-50M52-92L6-50M0-98V-56" stroke="${INK}" stroke-width="2.5"/>`;
const balloonsSvg = [[-34, '#F0507E'], [0, '#FFCF33'], [34, '#4CB5F5']].map(([x, c], i) => `<path d="M${x} ${-70 - (i % 2) * 20}L0 0" stroke="${INK}" stroke-width="2.5"/><ellipse cx="${x}" cy="${-96 - (i % 2) * 20}" rx="22" ry="27" fill="${c}" ${line}/>`).join('');
/* A sign that says: slowly now */
const slowSvg = `<path d="M0 0V-70" stroke="#7A4E2B" stroke-width="10"/><circle cy="-100" r="40" fill="#fff" stroke="#E5432D" stroke-width="9"/><path d="M-20-96Q-18-122 2-120T20-96Z" fill="#4DAF4F" stroke="${INK}" stroke-width="3"/><circle cx="25" cy="-100" r="8" fill="#9AD67F" stroke="${INK}" stroke-width="3"/><path d="M-14-96v9M12-96v9" stroke="#9AD67F" stroke-width="7" stroke-linecap="round"/>`;

const hazardSvg = kind => ({
 mud: `<circle r="24" fill="#8A5A34"/><path d="M-15 6Q-8-6 0 4T15 2" stroke="#5E3A1E" stroke-width="5" fill="none" stroke-linecap="round"/><circle cx="8" cy="-10" r="3.5" fill="#5E3A1E"/>`,
 ice: `<circle r="24" fill="#BFE6FF"/><path d="M0-14V14M-12-7L12 7M12-7L-12 7" stroke="#fff" stroke-width="5" stroke-linecap="round"/>`,
 tunnel: `<circle r="24" fill="#8995AB"/><path d="M-14 13V0A14 14 0 0 1 14 0V13Z" fill="#1A1F38"/>`,
 creek: `<circle r="24" fill="#4CB5F5"/><path d="M-16-3Q-8-12 0-3T16-3M-16 10Q-8 1 0 10T16 10" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round"/>`,
 climb: `<circle r="24" fill="#5E9E5A"/><path d="M-17 14L2-15 18 14Z" fill="#A9825C" stroke="#fff" stroke-width="3" stroke-linejoin="round"/>`,
 bridge: `<circle r="24" fill="#6FC3E8"/><path d="M-20-3Q0 11 20-3" stroke="#8A5A34" stroke-width="8" fill="none" stroke-dasharray="7 3"/><path d="M-19-13V2M19-13V2" stroke="#8A5A34" stroke-width="5" stroke-linecap="round"/>`,
 drift: `<circle r="24" fill="#8FB4DD"/><path d="M-18 12Q-14-6-4-2 0-16 10-7 20-6 19 12Z" fill="#fff"/>`,
 ramp: `<circle r="24" fill="#8CCB6E"/><path d="M-17 12L14-10V12Z" fill="#C98A4B" stroke="#fff" stroke-width="3" stroke-linejoin="round"/>`,
 gap: `<circle r="24" fill="#C98A4B"/><path d="M-18 14V-2L-6-8V14ZM18 14V-6H9V14Z" fill="#fff"/><path d="M-6-13Q3-24 13-12" stroke="#fff" stroke-width="3.5" fill="none" stroke-linecap="round" stroke-dasharray="4 5"/>`,
 rough: `<circle r="24" fill="#9C7B5B"/><path d="M-18 9Q-12-9-6 9Q0-9 6 9Q12-9 18 9" stroke="#fff" stroke-width="4.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`,
 cake: `<circle r="24" fill="#FF9EC0"/><g transform="translate(0 13) scale(.52)">${cakeSvg}</g>`,
 hill: `<circle r="24" fill="#8CCB6E"/><path d="M-18 12Q0-26 18 12Z" fill="#D9B98A" stroke="#fff" stroke-width="3" stroke-linejoin="round"/>`,
 bumps: `<circle r="24" fill="#C9A27A"/><path d="M-18 8q9-14 18 0q9-14 18 0" stroke="#fff" stroke-width="4.5" fill="none" stroke-linecap="round"/>`,
 boost: `<circle r="24" fill="#FF7A2F"/><path d="M-13-10L-1 0-13 10M3-10L15 0 3 10" stroke="#FFF3A6" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`,
 friends: `<circle r="24" fill="#FFCF33"/><g fill="#fff" stroke="#C98A00" stroke-width="2.5"><circle cx="-10" cy="5" r="8"/><circle cx="10" cy="5" r="8"/><circle cy="-8" r="9"/></g>`
}[kind]);

function starPath(r, fill, stroke){
 let d = '';
 for(let i = 0; i < 10; i++){
  const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * .46 : r;
  d += (i ? 'L' : 'M') + (Math.cos(a) * q).toFixed(1) + ' ' + (Math.sin(a) * q).toFixed(1);
 }
 return `<path d="${d}Z" fill="${fill}" stroke="${stroke}" stroke-width="3.5" stroke-linejoin="round"/>`;
}

/* Things to collect, standing on the ground */
const itemSvg = kind => ({
 star: `<g transform="translate(0 -66)">${starPath(25, '#FFCF33', '#C98A00')}</g>`,
 bin: `<path d="M-19 0L-24-50H24L19 0Z" fill="#6E7A94" ${line}/><path d="M-9-40L-7-10M9-40L7-10" stroke="#fff" stroke-width="4" opacity=".5"/>${rect(-29, -62, 58, 13, 6, '#8995AB', line)}`,
 fire: `<path d="M-24 0L24-9M-24-9L24 0" stroke="#7A4E2B" stroke-width="9" stroke-linecap="round"/><path d="M0-64Q26-38 20-18 14-6 0-6T-20-18Q-22-32-8-40-6-50 0-64Z" fill="#FF7A2F" ${line}/><path d="M0-36Q12-24 8-14 4-8 0-8T-8-14Q-8-24 0-36Z" fill="#FFCF33"/>`
}[kind]);

/* Roadside scenery */
const tree = c => `<path d="M-7 0V-46H7V0Z" fill="#8A5A34"/><circle cy="-82" r="44" fill="${c}"/><circle cx="-24" cy="-64" r="26" fill="${c}"/><circle cx="26" cy="-62" r="25" fill="${c}"/>`;
const flowers = `<path d="M-30 0V-24M0 0V-34M30 0V-22" stroke="#4DAF4F" stroke-width="6" stroke-linecap="round"/><circle cx="-30" cy="-30" r="11" fill="#FF79B0"/><circle cy="-40" r="13" fill="#FFCF33"/><circle cx="30" cy="-28" r="11" fill="#A471F5"/>`;
const house = `<path d="M-60 0V-70H60V0Z" fill="#FFE0A8" ${line}/><path d="M-76-66L0-124 76-66Z" fill="#4C8FD9" ${line}/><path d="M-14 0V-40H14V0Z" fill="#B5763C" ${line}/><path d="M-46-50H-24V-30H-46ZM24-50H46V-30H24Z" fill="${GLASS}" ${line}/>`;
const pine = `<path d="M-8 0V-28H8V0Z" fill="#7A5638"/><path d="M0-160L42-90H24L58-24H-58L-24-90H-42Z" fill="#3F7D5E"/>`;
const logs = `<g fill="#B07A45" ${line}><circle cx="-24" cy="-20" r="21"/><circle cx="20" cy="-20" r="21"/><circle cx="-2" cy="-56" r="21"/></g><g fill="#E7BE86"><circle cx="-24" cy="-20" r="9"/><circle cx="20" cy="-20" r="9"/><circle cx="-2" cy="-56" r="9"/></g>`;
const SCENERY = {
 hills: [tree('#57B45A'), house, flowers, tree('#6FBF4F')],
 ridge: [pine, logs, pine, tree('#D9873A')],
 creek: [
  tree('#4FA653'),
  `<path d="M-74 0V-74L0-126 74-74V0Z" fill="#D94A3A" ${line}/><path d="M-26 0V-54H26V0Z" fill="#fff" ${line}/><path d="M-26 0L26-54M26 0L-26-54" stroke="#D94A3A" stroke-width="6"/>`,
  `<path d="M-90-34H90M-90-14H90" stroke="#fff" stroke-width="9"/><path d="M-80 0V-48M-27 0V-48M27 0V-48M80 0V-48" stroke="#fff" stroke-width="11" stroke-linecap="round"/>`,
  `<ellipse cy="-24" rx="44" ry="25" fill="#F1C64B" ${line}/><path d="M-30-24H30" stroke="#C99A20" stroke-width="4"/>`
 ],
 snow: [
  `<path d="M-7 0V-24H7V0Z" fill="#7A5638"/><path d="M0-150L40-84H22L54-22H-54L-22-84H-40Z" fill="#4F8F7B"/><path d="M0-150L22-114Q8-104 0-112-8-104-22-114Z" fill="#fff"/>`,
  `<circle cy="-26" r="28" fill="#fff" stroke="#B9CDE4" stroke-width="4"/><circle cy="-70" r="21" fill="#fff" stroke="#B9CDE4" stroke-width="4"/><circle cx="-7" cy="-74" r="3" fill="${INK}"/><circle cx="7" cy="-74" r="3" fill="${INK}"/><path d="M0-68L22-64 0-61Z" fill="#FF9A3C"/>`,
  `<path d="M-7 0V-18H7V0Z" fill="#7A5638"/><path d="M0-108L30-58H16L40-16H-40L-16-58H-30Z" fill="#5BA08B"/><path d="M0-108L16-81Q6-74 0-80-6-74-16-81Z" fill="#fff"/>`
 ],
 rally: [
  `<path d="M0 0V-140Q0-158 26-158" stroke="#8890B5" stroke-width="8" fill="none" stroke-linecap="round"/><circle cx="34" cy="-152" r="42" fill="#FFE875" opacity=".2"/><circle cx="34" cy="-152" r="13" fill="#FFF3A6"/>`,
  `${rect(-46, -190, 92, 190, 6, '#5A62A6')}${[0, 1, 2, 3].map(i => [-24, 6].map(x => rect(x, -170 + i * 42, 18, 24, 3, (i + x) % 3 ? '#FFE28A' : '#3E457F')).join('')).join('')}`,
  `${rect(-62, -130, 124, 130, 6, '#6B5AA6')}${[0, 1].map(i => [-44, -10, 24].map(x => rect(x, -112 + i * 44, 20, 26, 3, (i * 2 + x) % 4 ? '#3E457F' : '#FFE28A')).join('')).join('')}${rect(-16, -34, 32, 34, 4, '#FFB36B')}`
 ]
};

const finishSvg = `<path d="M-92 0V-210M92 0V-210" stroke="#fff" stroke-width="14" stroke-linecap="round"/><path d="M-92 0V-210M92 0V-210" stroke="#E5432D" stroke-width="14" stroke-dasharray="20 20"/>
 ${rect(-108, -262, 216, 56, 12, '#fff', line)}${Array.from({ length: 24 }, (_, i) => ((i % 12) + (i / 12 | 0)) % 2 ? '' : rect(-102 + (i % 12) * 17, -256 + (i / 12 | 0) * 22, 17, 22, 0, INK)).join('')}`;

/* Treasure Box keepsake and shelf picture */
const cupSvg = () => `<path d="M-20-26H20V-8Q20 10 0 12-20 10-20-8Z" fill="#FFCF33" stroke="#C98A00" stroke-width="3"/><path d="M-20-20H-31Q-32-2-17-2M20-20H31Q32-2 17-2" fill="none" stroke="#C98A00" stroke-width="4"/><path d="M0 12V22M-14 26H14" stroke="#C98A00" stroke-width="7" stroke-linecap="round"/><g transform="translate(0 -9)">${starPath(9, '#fff', '#fff')}</g>`;
const iconSvg = `<path d="M-84 34Q-40 6 0 26T84 18V52Q0 92-84 52Z" fill="#7CC95E"/><path d="M-84 34Q-40 6 0 26T84 18" fill="none" stroke="#5E6485" stroke-width="13" stroke-linecap="round"/>
 <g transform="translate(2 24) rotate(4) scale(.52)">${carSvg({ body: 'jeep', wheels: 'big', color: '#E5432D', extras: ['lights'] })}</g>
 <path d="M-92-22H-70M-96-2H-76" stroke="#fff" stroke-width="6" stroke-linecap="round"/>`;

Playroom.buildZoomArt = { INK, body, wheel, bodySvg, wheelSvg, wheelSpots, carSvg, partSvg, hazardSvg, itemSvg, starPath, SCENERY, finishSvg, cupSvg, iconSvg, cakeSvg, chuteSvg, balloonsSvg, slowSvg };
})();
