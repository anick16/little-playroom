# Little Playroom — Hosting & Adding New Games

**Little Playroom** is a zero-build, offline-ready multi-game web app designed for young children (ages 2–5): no ads, no external links, no fail states, no countdown timers, and tap works alongside drag.

Every game automatically appears on the child-friendly Dashboard, can be shown/hidden or given a `NEW!` ribbon in **Grown-ups**, can award keepsakes into the shared **Home Treasure Box**, and gets its own section in the **Grown-ups** voice recorder (hold the gear icon on the Dashboard for 2 seconds).

---

## 1. Hosting It Anywhere (Free & Simple)

Because everything uses plain HTML, CSS, JavaScript, and relative paths (`./...`), you can drop this whole folder onto any static host with zero build step:

- **GitHub Pages**: Push this folder to a repo → Settings → Pages → Deploy from branch (`main`, `/ (root)`).
- **Cloudflare Pages**: Connect the repo or drag-and-drop this folder in the dashboard (no build command, output directory `/`).
- **Vercel / Netlify**: Connect the repo or drag-and-drop the folder as a static site.

> **Important for voice recording**: Browsers only allow microphone recording (`MediaRecorder`) over **HTTPS** (or `localhost`). On iPad/iPhone, open the HTTPS site in Safari → Share → **Add to Home Screen**, then record your voice *inside the home screen app* so recordings persist separately from Safari tabs. Use **Backup recordings** / **Restore recordings** in Grown-ups to move voice packs between devices.

> **Updating cached files**: Whenever you add or edit a game, bump the cache name in `sw.js` (e.g. `'little-playroom-8'` → `'little-playroom-9'`) so offline copies refresh cleanly. `sw.js` uses a `1500ms` network timeout so weak connections fall back to cache immediately.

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
Add one line after the shared scripts (`shared/characters.js`, `shared/progress.js`, `shared/audio.js`, `shared/core.js`, `dashboard.js`):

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

### Optional: Multi-File Plain-`<script>` Convention
As games grow beyond ~1,000 lines, split them into plain `<script>` files (still zero-build, no ES modules needed) loaded in order:
1. `games/<id>/data.js` — constants, palettes, facts, missions
2. `games/<id>/art.js` — pure SVG artwork helpers
3. `games/<id>/game.js` — scene logic and `Playroom.register(...)`

List all three files in both `index.html` and `sw.js` `ASSETS`.

---

## 3. Shared Helpers Ready to Reuse

| Helper | What it provides |
|---|---|
| `Playroom.characters` | Shared Bear, Bunny, and Frog (`bear`, `bunny`, `frog`, `list`, `folk`) |
| `Playroom.progress` | Child name (`getChildName`, `getDisplayName`, `getSpokenName`), `getWordLabels()`, shelf rotation (`isGameHidden`, `setGameHidden`, `hasBadge`, `setBadge`), unified Treasure Box (`unlock`, `hasTreasure`, `getTreasure`, `countTreasures`, `syncFromSaves`, `resetGame`) |
| `Playroom.audio.snd` | `pop`, `plop`, `swish`, `munch`, `ding`, `yay`, `sizzle`, `splash` |
| `Playroom.audio` | `say`, `repeat`, `hush`, `setLine`, `exportVoices`, `importVoices` |
| `g.btn` / `g.btnRepeat` | Tap handler on any SVG `<g>`. One-shot by default; set `g.btnRepeat = true` (optional `g.btnDebounce` ms, default `180`) for repeatable tabs/buttons |
| `ctx.setTray(keys, { art })` | Rounded white tray buttons across the bottom |
| `ctx.dragger({ can, art, hit, drop })` | Tap-OR-drag interaction for young kids |
| `ctx.showOK(fn)` / `ctx.positionOK()` | Pulsing green checkmark button |
| `ctx.burst(x, y, cols, n)` | Celebration particle pop (respects reduced motion) |
| `ctx.drawPips(steps, si)` | Step progress dots at the top of the screen |
| `ctx.later(fn, ms)` / `ctx.tween(...)` / `ctx.fly(...)` | Epoch-safe timers & animations (auto-cancelled on exit) |

---

## 4. Shared Progress & Treasure Box API (`shared/progress.js`)

`Playroom.progress` stores unified state under `localStorage['lp-progress-v1']` and automatically migrates existing per-game saves (`se-state-v1`, `od-state-v1`, `lh-state`) on startup and whenever the Dashboard or Treasure Box opens.

```js
// Unlock a keepsake in the Home Treasure Box (returns true if newly unlocked)
if (Playroom.progress) {
  Playroom.progress.unlock('my-game:star_1');
}

// Respect the Grown-ups sight-word label toggle
const showWords = Playroom.progress ? Playroom.progress.getWordLabels() : true;
```

Currently registered Treasure Box prefixes:
- `space:` — Space Explorer planet stickers (`moon`, `mars`, `jupiter`, `saturn`, `neptune`, `earth`) + `custom`
- `ocean:` — Ocean Dive creatures (12 main + `golden_seahorse`, `bottle`)
- `kitchen:` — Little Kitchen Chef Stars (`pizza`, `pancake`, `cupcake`)
- `dress:` — Dress-Up Stars (`bear`, `bunny`, `frog`)
- `pet:` — Pet Care Hearts (`bear`, `bunny`, `frog`)
- `house:` — Little House Wish Stars (`stars` with `{ count, won }`)

When adding a new resettable game, register its `storageKey` and `prefix` in `GAME_RESET_MAP` inside `shared/progress.js`.
