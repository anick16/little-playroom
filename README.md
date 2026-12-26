# Little Playroom

A portable, zero-build multi-game web app (PWA) designed for young kids (ages 2–5) — no ads, no external links, no fail states, no countdown timers, tap works alongside drag, and full offline support.

## Included Games

- **Space Explorer** — Fly Bunny or Frog to the Moon, Mars, Jupiter, Saturn, Neptune, and Earth, earn planet stickers, and design your own silly planet with aliens.
- **Ocean Dive** — Steer a submarine through Sunny Reef, Blue Water, Twilight, and Deep Dark zones, discover 12 sea creatures + 2 rare surprises, snap the Blue Whale photo, and visit your Aquarium & Picture Book.
- **Little Kitchen** — Cook and decorate pizza, pancakes, and cupcakes for Bear, Bunny, and Frog.
- **Dress-Up** — Style Bear, Bunny, and Frog with hats, glasses, outfits, stickers, and a photo flash.
- **Pet Care** — Wash, rinse, dry, brush, bandage, and treat muddy animal friends.
- **Little House** — A cozy, scrolling pretend-play cottage (standalone page under `games/little-house/`).

## Folder Layout

```text
.
├── index.html                    # Playroom shell, SVG layers, HUD & Grown-ups panel
├── dashboard.js                  # Game shelf, personalized Treasure Box & Keepsake Album
├── manifest.webmanifest          # PWA metadata ("Little Playroom")
├── sw.js                         # Network-first (1.5s timeout) service worker for offline play
├── icon.png                      # App icon
├── ADDING_GAMES.md               # Game API, shared progress & multi-file guide
├── shared/
│   ├── styles.css                # Shared HUD, animations & Grown-ups panel styles
│   ├── characters.js             # Shared animal friends (Bear, Bunny, Frog)
│   ├── progress.js               # Name, word labels, shelf rotation & Treasure Box store
│   ├── audio.js                  # Web Audio synth, TTS warm-up, IndexedDB voices & backup
│   └── core.js                   # Playroom engine, registry, layout, drag/tap & hint hand
└── games/
    ├── little-kitchen/game.js    # Little Kitchen (pizza, pancakes, cupcake)
    ├── pet-care/game.js          # Pet Care (wash, rinse, dry, brush, bandage, treat)
    ├── dress-up/game.js          # Dress-Up (hats, glasses, outfits, stickers, photo)
    ├── little-house/             # Standalone pretend-play house (+ launcher game.js)
    ├── space-explorer/game.js    # Space Explorer (planets, stickers & Planet Builder)
    └── ocean-dive/game.js        # Ocean Dive (4 depth zones, Aquarium & Picture Book)
```

## Grown-ups Panel & Home Treasure Box

Hold the small **gear** button in the top-left corner of the Playroom home screen for **2 seconds** to open the **Grown-ups** panel:

- **Child Name & Personalized Greeting:** Enter your child's name (e.g. `Maya`) to personalize the home greeting (`"Hi Maya! What do you want to play?"`) and label the shelf chest **`MAYA'S TREASURES`**.
- **Big Word Labels Toggle:** Turn uppercase sight-word labels `on` or `off` across the home shelf and Treasure Box album.
- **Game Shelf Rotation:** Show or hide individual games to keep the active shelf uncluttered and enlarge cards on smaller screens. Rotating a hidden game back onto the shelf automatically gives it a **`NEW!`** ribbon.
- **Per-Game Reset:** Reset stickers/progress for any single game (2-tap inline confirmation) without affecting other games or voice recordings.
- **Voice Recordings & Backup/Restore:** Every game's spoken prompts appear in their own grouped section with a recorded count badge. Use **Backup recordings** / **Restore recordings** to export or import a `.json` voice pack between phone and iPad.

> Existing Little Kitchen recordings remain intact because `little-kitchen` uses `voicePrefix: ''` and keeps the same IndexedDB database (`little-kitchen`).

### Home Treasure Box
Tap the shiny **Treasure Chest** on the teal shelf next to Bear, Bunny, and Frog to open the full-screen **Sticker & Keepsake Album** collecting rewards from all 6 games:
- **Space:** Planet stickers + your custom silly planet
- **Ocean:** Discovered sea creatures, Blue Whale photo & rare surprises
- **Stars:** Kitchen Chef Stars, Dress-Up Stars, Pet Care Hearts & Little House Wish Stars

Existing saves (`se-state-v1`, `od-state-v1`, `lh-state`) are automatically migrated into `lp-progress-v1` with nothing lost.

## Adding a New Game

Each game lives in its own folder at `games/<id>/game.js` and calls `Playroom.register(...)`. See [ADDING_GAMES.md](ADDING_GAMES.md) for the full API, `Playroom.progress` Treasure Box helpers, and multi-file plain-`<script>` conventions.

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

### Offline & iPad / iPhone Notes
- `sw.js` uses a **1.5-second network timeout** (`AbortController`) before falling back to cache, so cached games boot quickly even on weak mobile/car Wi-Fi.
- Both offline PWA support (`sw.js`) and voice recording (`MediaRecorder`) require a **trusted** HTTPS certificate.
- If using `tls internal`, install Caddy's `root.crt` profile on the device and enable full trust under **Settings → General → About → Certificate Trust Settings**.
- Record voice prompts inside the **Home Screen app**, since Safari tabs and standalone Home Screen apps keep separate IndexedDB storage.
