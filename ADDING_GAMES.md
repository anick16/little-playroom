# Little Playroom — Hosting & Adding New Games

**Little Playroom** is a zero-build, offline-ready multi-game web app designed for young children (no reading needed, no timers, no scores, no ads, no links out).

Every game automatically appears on the child-friendly Dashboard and gets its own section in the **Grown-ups** voice recorder (hold the gear icon on the Dashboard for 2 seconds).

---

## 1. Hosting It Anywhere (Free & Simple)

Because everything uses plain HTML, CSS, JavaScript, and relative paths (`./...`), you can drop this whole folder onto any static host with zero build step:

- **GitHub Pages**: Push this folder to a repo → Settings → Pages → Deploy from branch (`main`, `/ (root)`).
- **Cloudflare Pages**: Connect the repo or drag-and-drop this folder in the dashboard (no build command, output directory `/`).
- **Vercel / Netlify**: Connect the repo or drag-and-drop the folder as a static site.

> **Important for voice recording**: Browsers only allow microphone recording (`MediaRecorder`) over **HTTPS** (or `localhost`). On iPad/iPhone, open the HTTPS site in Safari → Share → **Add to Home Screen**, then record your voice *inside the home screen app* so recordings persist separately from Safari tabs.

> **Updating cached files**: Whenever you add or edit a game, bump the cache name in `sw.js` (e.g. `'little-playroom-1'` → `'little-playroom-2'`) so offline copies refresh cleanly.

---

## 2. How to Add a New Game (3 Steps)

### Step 1: Create `games/<id>/game.js`
Wrap your game in an IIFE and register it with `Playroom.register(...)`:

```js
(function(){
'use strict';

const Playroom = window.Playroom = window.Playroom || {};

const LINES = {
  home: 'Who needs help today?',
  wash: 'Scrub with bubbles!'
  // ...add your spoken prompts here
};

function mount(ctx){
  const { layers, setBackdrop, setNav, setScreen, say, goDashboard, idle } = ctx;

  // Top-left button goes back to the Playroom Dashboard
  setNav('dashboard', goDashboard);

  // Draw your game's wall & floor/table backdrop
  setBackdrop((v, l) => {
    l.wall.innerHTML = `<rect x="${-v.W/2}" y="${-v.cy}" width="${v.W}" height="${v.H}" fill="#D9F0EC"/>`;
    l.counter.innerHTML = '';
  });

  // Render your game onto layers.stage / layers.tray / layers.cust
  layers.stage.innerHTML = '...';

  setScreen({
    say: 'home', // automatically prefixed with <id>:
    down(p, id, target){},
    move(p, id){},
    up(p, id, cancel){},
    layout(v){},
    hint(){ return null; } // e.g. [[x, y]] or [[x1, y1], [x2, y2]]
  });

  say('home'); // automatically uses 'my-game:home'
  idle();
}

function unmount(){
  // Optional cleanup when leaving the game
}

Playroom.register({
  id: 'my-game',
  title: 'My Game',
  bg: '#D9F0EC',
  themeColor: '#D9F0EC',
  cardBg: '#D9F0EC',
  cardAccent: '#4FA3A5',
  iconSvg: '<circle r="50" fill="#4FA3A5"/>',
  lines: LINES,
  mount,
  unmount
});
})();
```

> **Voice key tip**: By default, `Playroom.register` namespaces your prompts as `<id>:<key>` so two games can both have a `home` or `feed` prompt without colliding. (Little Kitchen explicitly sets `voicePrefix: ''` only to stay backward-compatible with previously saved recordings.)

### Step 2: Load the script in `index.html`
Add one line right after Little Kitchen:

```html
<script src="games/my-game/game.js"></script>
```

### Step 3: Add it to `ASSETS` in `sw.js`
So the game works offline on an iPad:

```js
const ASSETS = [
  // ...existing files
  'games/my-game/game.js'
];
```

The Dashboard grid adapts automatically from 1 game to 2, 3, 4, 6+ games, and the Grown-ups panel automatically shows a new recording section for your game.

---

## 3. Shared Helpers Ready to Reuse

| Helper | What it provides |
|---|---|
| `Playroom.characters` | Shared Bear, Bunny, and Frog (`bear`, `bunny`, `frog`, `list`, `folk`) |
| `Playroom.audio.snd` | `pop`, `plop`, `swish`, `munch`, `ding`, `yay`, `sizzle`, `splash` |
| `ctx.setTray(keys, { art })` | Rounded white tray buttons across the bottom |
| `ctx.dragger({ can, art, hit, drop })` | Tap-OR-drag interaction for toddlers |
| `ctx.showOK(fn)` / `ctx.positionOK()` | Pulsing green checkmark button |
| `ctx.burst(x, y, cols, n)` | Celebration particle pop (respects reduced motion) |
| `ctx.drawPips(steps, si)` | Step progress dots at the top of the screen |
| `ctx.later(fn, ms)` / `ctx.tween(...)` / `ctx.fly(...)` | Epoch-safe timers & animations (auto-cancelled on exit) |

---

## 4. Next Game Blueprint: Pet Care (`games/pet-care/game.js`)

Everything is already wired for a cozy **Pet Care / Animal Vet** game reusing the same Bear, Bunny, and Frog:

- **Palette**: Soft mint tile wall (`#DCF3EE`) + warm wood bath/table (`#E6B887`).
- **Sound already included**: `Playroom.audio.snd.splash` for bubbles and rinsing!
- **Suggested prompts (`lines`)**:
  - `home`: *"Who should we care for?"*
  - `soap`: *"Rub on the bubbles!"*
  - `rinse`: *"Splash away the soap!"*
  - `dry`: *"Tap or rub the towel!"*
  - `brush`: *"Brush, brush, brush!"*
  - `bandage`: *"Put on a band-aid!"*
  - `treat`: *"Time for a yummy snack!"*
  - `yay`: *"All clean and happy!"*
- **Suggested steps** (same gentle pattern as Little Kitchen):
  1. Pick Bear, Bunny, or Frog (reuse `Playroom.characters.list`).
  2. Muddy spots overlay → scrub with sponge/bubbles (`move` + `down` tap).
  3. Rinse with shower head (`snd.splash` + sparkles).
  4. Towel dry (`swish` sound + bobbing animation).
  5. Brush fur / apply a cute star or heart sticker/band-aid.
  6. Give a quick berry or apple treat (`snd.munch` + celebration confetti!).
