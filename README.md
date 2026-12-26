# Little Playroom

A portable, zero-build multi-game web app (PWA) designed for young kids — no reading, no timers, no scores, no ads, and tap works just as well as drag. Currently includes **Little Kitchen**, with a clean plugin-style dashboard ready for more games (like **Pet Care / Animal Vet**).

## Folder Layout

```text
.
├── index.html                    # Playroom shell, SVG layers, HUD & Grown-ups panel
├── dashboard.js                  # Responsive home screen game picker
├── manifest.webmanifest          # PWA metadata ("Little Playroom")
├── sw.js                         # Network-first service worker for offline play
├── icon.png                      # App icon
├── ADDING_GAMES.md               # Full game API guide & Pet Care blueprint
├── shared/
│   ├── styles.css                # Shared HUD, animations & Grown-ups panel styles
│   ├── characters.js             # Shared animal friends (bear, bunny, frog)
│   ├── audio.js                  # Web Audio synth, voice registry & IndexedDB recordings
│   └── core.js                   # Playroom engine, registry, layout, drag/tap & hint hand
└── games/
    └── little-kitchen/
        └── game.js               # Little Kitchen (pizza, pancakes, cupcake)
```

## Grown-ups Voice Panel

Hold the small **gear** button in the top-left corner of the Playroom home screen for **2 seconds** to open the Grown-ups panel. Every game's spoken prompts appear in their own grouped section with a recorded count badge.

> Existing Little Kitchen recordings remain intact because `little-kitchen` uses `voicePrefix: ''` and keeps the same IndexedDB database (`little-kitchen`).

## Adding a New Game

Each game lives in its own folder at `games/<id>/game.js` and calls `Playroom.register(...)`. The dashboard automatically renders a big tappable card for it, and the Grown-ups panel automatically lists its voice prompts.

To wire up a new game:
1. Create `games/<id>/game.js` (see [ADDING_GAMES.md](ADDING_GAMES.md) for the full template, shared helpers, and the **Pet Care / Animal Vet** blueprint).
2. Add `<script src="games/<id>/game.js"></script>` in `index.html` right after Little Kitchen.
3. Add `'games/<id>/game.js'` to `ASSETS` in `sw.js` and bump the cache version (e.g. `little-playroom-2`).

## Running Locally

```sh
python3 -m http.server 8080
```

Open `http://localhost:8080` in a browser.

## Hosting with Caddy

Serve the folder on its own subdomain so the service worker, manifest, and IndexedDB voice recordings stay isolated from your other apps:

```caddyfile
play.home.lab {
	tls internal

	root * /var/www/little-playroom

	# Check promptly for new games / SW updates
	@nocache path /sw.js /manifest.webmanifest /index.html
	header @nocache Cache-Control "no-cache"

	file_server
}
```

### iPad / iPhone Notes
- Both offline PWA support (`sw.js`) and voice recording (`MediaRecorder`) require a **trusted** HTTPS certificate.
- If using `tls internal`, install Caddy's `root.crt` profile on the device and enable full trust under **Settings → General → About → Certificate Trust Settings**.
- Record voice prompts inside the **Home Screen app**, since Safari tabs and standalone Home Screen apps keep separate IndexedDB storage.
