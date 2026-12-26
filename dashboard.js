(function(){
'use strict';

const Playroom = window.Playroom = window.Playroom || {};

const HUB_LINES = {
 home: 'What do you want to play?'
};

if(Playroom.audio){
 Playroom.audio.registerGroup('hub', 'Playroom Home', 'hub:', HUB_LINES);
}

const SHARED_DEFS = `
<pattern id="playroomDots" width="84" height="84" patternUnits="userSpaceOnUse">
 <rect width="84" height="84" fill="#FFF4D6"/>
 <circle cx="20" cy="20" r="6" fill="#FFE6A8"/>
 <circle cx="62" cy="62" r="5" fill="#FDE1B8"/>
 <circle cx="62" cy="22" r="3.5" fill="#E8F4F0"/>
 <circle cx="22" cy="64" r="3.5" fill="#FBE0E6"/>
</pattern>`;

function roundedCardPath(w, h, r){
 const x = -w / 2;
 const y = -h / 2;
 return `M${x + r} ${y}H${x + w - r}Q${x + w} ${y} ${x + w} ${y + r}V${y + h - r}Q${x + w} ${y + h} ${x + w - r} ${y + h}H${x + r}Q${x} ${y + h} ${x} ${y + h - r}V${y + r}Q${x} ${y} ${x + r} ${y}z`;
}

function mount(ctx){
 const { layers, setScreen, setBackdrop, setNav, say, openGame, idle } = ctx;
 const { G } = Playroom;
 const chars = Playroom.characters.list;

 let cardNodes = [];

 layers.sharedDefs.innerHTML = SHARED_DEFS;
 setNav('gear');

 setBackdrop((v, l) => {
  const top = -v.cy;
  const bottom = v.H - v.cy;
  const shelfY = bottom - (v.W > v.H ? 62 : 90);
  l.wall.innerHTML = `<rect x="${-v.W / 2}" y="${top}" width="${v.W}" height="${v.H}" fill="url(#playroomDots)"/>`;
  l.counter.innerHTML =
   `<rect x="${-v.W / 2}" y="${shelfY}" width="${v.W}" height="${v.H}" fill="#76C7B7"/>` +
   `<rect x="${-v.W / 2}" y="${shelfY}" width="${v.W}" height="20" fill="#A5DFD3"/>` +
   `<rect x="${-v.W / 2}" y="${shelfY + 20}" width="${v.W}" height="6" fill="#59A899" opacity=".35"/>`;
 });

 function draw(){
  const v = Playroom.view;
  const top = -v.cy;
  const bottom = v.H - v.cy;
  const wide = v.W >= 900;
  const games = Playroom.games;
  const n = games.length;

  const shelfY = bottom - (wide ? 62 : 90);
  const titleY = wide ? top + 108 : (v.k < .7 ? top + 208 : top + 132);
  const titleSize = wide ? 78 : 66;

  layers.stage.innerHTML = '';
  layers.cust.innerHTML = '';
  Playroom.put(layers.cust, 0, 0, 1, 0);
  cardNodes = [];

  /* Cheerful peeking animal friends along the shelf */
  const friendScale = wide ? .62 : .72;
  const friendSpacing = Math.min(270, v.W / 3.2);
  chars.forEach((ch, i) => {
   const fx = (i - 1) * friendSpacing;
   const delay = (-i * 0.55).toFixed(2);
   G(
    layers.cust,
    `<g class="sway" style="animation-delay:${delay}s">${ch.render(false)}</g>`,
    fx,
    shelfY + 12,
    friendScale
   );
  });

  /* Title */
  G(
   layers.stage,
   `<text text-anchor="middle" font-size="${titleSize}" font-weight="800" fill="#34508F" style="font-family:inherit">Little Playroom</text>`,
   0,
   titleY
  );

  /* Responsive game cards grid */
  const areaTop = titleY + (wide ? 48 : 68);
  const friendTop = shelfY - 165 * friendScale;
  const areaBottom = friendTop - (wide ? 20 : 34);
  const areaH = Math.max(260, areaBottom - areaTop);
  const centerY = (areaTop + areaBottom) / 2;

  let cols = 1;
  if(n === 1) cols = 1;
  else if(n === 2) cols = 2;
  else if(n === 3) cols = wide ? 3 : 2;
  else if(n === 4) cols = 2;
  else cols = wide ? 3 : 2;

  const rows = Math.ceil(n / cols);
  const gapX = wide ? 44 : 34;
  const gapY = wide ? 38 : 34;
  const maxW = Math.min(v.W - 96, 1120);
  const cellW = (maxW - gapX * (cols - 1)) / cols;
  const cellH = (areaH - gapY * (rows - 1)) / rows;

  const cardW = n === 1
   ? Math.min(370, cellW, cellH * 0.94)
   : Math.min(310, cellW, cellH * 0.92);
  const cardH = n === 1 ? cardW * 1.06 : cardW * 1.08;
  const rx = Math.round(cardW * 0.13);
  const innerSize = cardW * 0.78;
  const innerY = -cardH * 0.1;
  const labelY = cardH * 0.37;
  const labelSize = n === 1 ? 38 : Math.max(26, Math.round(cardW * 0.125));
  const iconScale = (cardW / 320) * 1.0;

  const gridH = rows * cardH + (rows - 1) * gapY;

  games.forEach((game, i) => {
   const r = Math.floor(i / cols);
   const c = i % cols;
   const rowCount = r === rows - 1 ? n - r * cols : cols;
   const rowW = rowCount * cardW + (rowCount - 1) * gapX;
   const x = -rowW / 2 + cardW / 2 + c * (cardW + gapX);
   const y = centerY - gridH / 2 + cardH / 2 + r * (cardH + gapY);

   const bg = game.cardBg || '#FFEBB8';
   const accent = game.cardAccent || '#F7B32B';
   const delay = (-i * 0.4).toFixed(2);
   const shadowD = roundedCardPath(cardW, cardH, rx);

   const cardHtml =
    `<g transform="translate(0 12)"><path d="${shadowD}" fill="#1E3266" opacity=".22"/></g>` +
    `<path d="${shadowD}" fill="#fff" stroke="${accent}" stroke-width="5"/>` +
    `<circle cx="0" cy="${innerY}" r="${innerSize * 0.48}" fill="${bg}"/>` +
    `<g class="bob" style="animation-delay:${delay}s"><g transform="translate(0 ${innerY}) scale(${iconScale})">${game.iconSvg || ''}</g></g>` +
    `<text x="0" y="${labelY}" text-anchor="middle" font-size="${labelSize}" font-weight="800" fill="#34508F" style="font-family:inherit">${game.title}</text>`;

   const g = G(layers.stage, cardHtml, x, y);
   g.style.cursor = 'pointer';
   g.btn = () => openGame(game.id);
   cardNodes.push(g);
  });
 }

 setScreen({
  say: 'hub:home',
  down(){},
  layout: draw,
  hint: () => cardNodes.length ? [[cardNodes[0].p.x, cardNodes[0].p.y + 40]] : null
 });

 draw();
 say('home');
 idle();
}

function unmount(){
 /* Nothing extra to clean up; core.resetStage clears all layers */
}

Playroom.dashboard = { mount, unmount, lines: HUB_LINES };
})();
