# Little Playroom — Hosting & Adding New Games

**Little Playroom** is a zero-build, offline-ready multi-game web app designed for young children (ages 2–7): no ads, no external links, no fail states, no countdown timers, and tap works alongside drag.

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

## 2. How to Add a New Game (2 Steps)

One folder and one line. A game describes itself in `Playroom.register(...)`, so the Dashboard, Treasure Box, Grown-ups reset, jokes and offline list all pick it up.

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
  ageGroup: '4-6',            // '2-4', '4-6' or '5-7': the Grown-ups age filter
  ageLabel: '4–6',
  ageMin: 4,
  iconSvg: '<circle r="50" fill="#4FA3A5"/>',
  lines: LINES,

  // Everything below is optional
  // hubLines: { locked_mygame: 'Play My Game to unlock this sticker!' }, // only needed for custom treasureTab.locked or custom onTap audio
  save: {
    key: 'mg-state-v1',       // this game's own localStorage key; "Reset" clears it
    prefix: 'mygame:',        // its treasures start with this; "Reset" clears them
    treasures: d => (d.stars | 0) > 0 ? { 'mygame:star': { count: d.stars | 0 } } : {}
  },
  treasures: [
    { key: 'mygame:star', label: 'MY STAR', bg: '#D9F0EC', icon: () => '<circle r="24" fill="#4FA3A5"/>', showCount: true }
  ],
  rewards: {                  // said when a treasure is tapped; ids must be unique across games
    theme: 'mygame',
    jokes: [{ id: 'j_mygame_1', char: 'frog', setup: 'Question?', punchline: 'Funny answer!' }],
    cheers: [{ id: 'c_mygame_1', char: 'bear', text: 'You kept trying!' }]
  },

  mount,
  unmount
});
})();
```

> **Voice key tip**: By default, `Playroom.register` namespaces your prompts as `<id>:<key>` so two games can both have a `home` or `feed` prompt without colliding. (Little Kitchen explicitly sets `voicePrefix: ''` only to stay backward-compatible with previously saved recordings.)

### Step 2: Add one line to `games/list.js`

```js
{ id: 'my-game' }
```

`play/index.html` loads the game from this list and `sw.js` saves the same files for offline play. The order here sets the order within the same `ageMin` group (the shelf sorts by `ageMin` first) and the Stars tab order. Then bump `C` in `sw.js` so iPads fetch the new version.

To remove a game, delete its line. Its saved progress stays on the device.

### Optional: show it on the parent page

The main page (`index.html`) is plain HTML so search engines and AI assistants can read it. Copy one `<li>` in the right age group, write what the child does and practises, and add a 560×420 picture as `site/my-game.webp`.

### What each `treasures` entry can have

| Field | Meaning |
|---|---|
| `key`, `label`, `bg` | Treasure key, the word under the picture, and card colour |
| `icon()` | SVG drawn around `0,0`, within about 38 units each way |
| `iconScale` | Makes the picture bigger or smaller (default `1`) |
| `corner` | Small corner star: `{ size, fill, stroke, type: 'star' or 'heart' }`, or `null` for none |
| `showCount` | Shows the saved `count` as a badge |
| `art({ r, unlocked, meta })` | Draws the whole picture yourself instead of `icon()` |
| `onTap(item, ui)` | Replaces the usual joke or cheer (`ui.showReward()`, `ui.showFact(...)`, `ui.clearToast()`) |

Treasures share the **Stars** page. A game with lots of them can have its own page with `treasureTab` (see Space Explorer and Ocean Dive). The Stars page has 18 and fits about 20 on an iPad, so prefer one treasure per game with a count.

### Optional: Multi-File Plain-`<script>` Convention
As games grow beyond ~1,000 lines, split them into plain `<script>` files (still zero-build, no ES modules needed) loaded in order:
1. `games/<id>/data.js` — constants, palettes, facts, missions
2. `games/<id>/art.js` — pure SVG artwork helpers
3. `games/<id>/game.js` — scene logic and `Playroom.register(...)`

Very large games can also split scenes into extra files loaded before `game.js` (for example, `space-explorer` uses `scenes.js`, `builder.js`, `passport.js`, and `ocean-dive` uses `dive.js`, `aquarium.js`, `book.js`).

List them in order in `games/list.js`: `{ id: 'my-game', scripts: ['data.js', 'art.js', 'game.js'] }`. Pictures or extra pages go in `offline: ['picture.png']`.

### Standalone Exception: `games/little-house/`
Little House is the only game hosted as its own page (`games/little-house/index.html`) because it has a scrolling world, throw physics, and dynamically composed `speechSynthesis` wishes that do not map cleanly to fixed `ctx.say(...)` keys. Its `game.js` provides the dashboard tile and Treasure Box sync, and its page reads the Playroom's `voice` mute and `lp-tts-voice` preferences. New games should always use the normal `Playroom.register(...)` + `shared/core.js` setup above instead of copying this pattern.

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
| `ctx.loop(fn, maxDt)` | Epoch-safe `requestAnimationFrame` loop passing `(dt, t)` in seconds; auto-cancelled on `clearAll()` / game exit and returns a `stop()` function |
| `ctx.later(fn, ms)` / `ctx.tween(...)` / `ctx.fly(...)` | Epoch-safe timers & animations (auto-cancelled on exit) |

---

## 4. Shared Progress & Treasure Box API (`shared/progress.js`)

`Playroom.progress` stores unified state under `localStorage['lp-progress-v1']` and reads each game's own save (through its `save.treasures`) on startup and whenever the Dashboard or Treasure Box opens.

```js
// Unlock a keepsake in the Home Treasure Box (returns true if newly unlocked)
if (Playroom.progress) {
  Playroom.progress.unlock('my-game:star_1');
}

// Respect the Grown-ups sight-word label toggle
const showWords = Playroom.progress ? Playroom.progress.getWordLabels() : true;
```

Prefixes already in use: `space:`, `ocean:`, `kitchen:`, `dress:`, `pet:`, `house:`, `shape:`, `bunnyhop:`, `numtrain:`, `lilyhop:`, `clock:`, `zoom:`, `daily:`. Never rename a `save.key`, `prefix`, treasure `key` or joke/cheer `id` once it is live: children's saves and the voice clips are matched by them.
