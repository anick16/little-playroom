# AGENTS.md

Short guidelines for AI coding tools adding or editing games in **Little Playroom**.

**Read [ADDING_GAMES.md](ADDING_GAMES.md) first** — it documents `Playroom.register(...)`, `Playroom.progress` Treasure Box helpers, voice line keys, and multi-file game layout.

## Architecture & Constraints

- **No build step.** Use plain HTML, CSS, SVG, and vanilla JavaScript wrapped in IIFEs attached to `window.Playroom`. Do not add npm, bundlers, ES modules, frameworks, or external CDN links/assets.
- **Offline-first & relative paths only** (`./...`) so the app works on root domains, subpaths, and offline PWAs.
- **Update the service worker every time.** Whenever you add or edit cached files, bump `C` in `sw.js` (e.g. `'little-playroom-15'` → `'little-playroom-16'`).
- **A game describes itself.** Its save key, treasures, treasure art, jokes and cheers go in its own `Playroom.register(...)`, and its files go in `games/list.js`. Do not add game names to `play/index.html`, `sw.js`, `dashboard.js` or `shared/`.
- **Two pages.** `index.html` is for parents and may link out. `play/index.html` is for children: no outbound links, and no link back to the parent page. Never move the games to another domain or subdomain, because saves and recordings belong to the address.
- **Build file addresses with `Playroom.asset('games/...')`** in anything `play/index.html` runs, because that page is one folder down.
- Keep each game isolated in `games/<id>/` (split large games into `data.js`, `art.js`, optional scene files, and `game.js` loaded in order via `games/list.js`).
- **Standalone exception: `games/little-house/`.** Little House is its own page (`index.html`) because it has a scrolling world, throw physics, and dynamically composed `speechSynthesis` wishes that do not map to fixed `ctx.say` keys. `games/little-house/game.js` handles its dashboard tile and Treasure Box sync, and `games/little-house/index.html` already reads the Playroom’s `voice` mute and `lp-tts-voice` preferences. Do not rewrite it onto `shared/core.js`, and do not copy its standalone pattern for new games.

## Kid-Friendly Design Rules (Ages 2–7)

- **No timers, no countdowns, no fail states, and no game-over screens.** Keep every interaction kind and forgiving (for example, gentle rescues or automatic helpers if a child gets stuck).
- **Tap must work alongside drag.** Young kids often tap instead of dragging; make touch targets large and generous.
- **No ads, no accounts, no analytics, and no outbound links.** All child data (name, progress, custom levels, voice recordings) stays strictly on-device in `localStorage` / IndexedDB.
- **Reuse shared friends & audio.** Use `Playroom.characters` (Bear, Bunny, Frog), friendly rounded SVG art, and `ctx.say(...)` voice prompts so parent recordings automatically appear in the Grown-ups panel.
- **Responsive centered SVG stage.** Respect `Playroom.view` (`W`, `H`, `cy`) across iPad landscape/portrait and phones. Remember that `x = 0` is the **screen center** (left edge is `-v.W / 2`, right edge is `+v.W / 2`).
- **Keep settings in Grown-ups.** Put optional parent tuning (like speed/jump presets or shelf visibility) in the Grown-ups panel rather than cluttering play screens.

## Before Finishing

0. Run `node scripts/check.js --base origin/main` — it automates items 1–3 below (CI runs it on every PR). Items 4 is still manual.
1. Run `node --check` on every modified JS file.
2. Confirm every file in `games/list.js`, every `<script>` path in `play/index.html` and every entry in `sw.js` `ASSETS` exists on disk.
3. Verify the cache version `C` in `sw.js` was bumped if any cached file changed.
4. Double-check layout math on both landscape iPad (`1024×768`) and portrait phone (`390×844`) viewports so text and controls stay inside bounds.
