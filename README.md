<div align="center">

<img src="public/nocturne-mark.svg" width="110" alt="Nocturne" />

# Nocturne

A private, cinematic streaming front end for an existing **Plex Media Server**.

[![version](https://img.shields.io/badge/version-1.5.0-b31217)](#) [![license](https://img.shields.io/badge/license-MIT-007ec6)](LICENSE) [![node](https://img.shields.io/badge/node-%3E%3D22.12-339933)](#) [![React](https://img.shields.io/badge/React-19-61dafb)](#) [![platform](https://img.shields.io/badge/platform-Windows%20%7C%20Linux%20%7C%20Web-555555)](#)

</div>

Plex keeps your files, metadata, transcoder, and watch history. Nocturne is the interface in
front of them: a cinematic home page built from your real library, a dark top-navigation layout
with artwork rows and a ranked Top 10, My List, real resume progress, and an in-app player that
streams straight from Plex. It ships as a Windows app, a Linux desktop app, and a responsive web
UI translated into 19 languages.

Nocturne never renames, moves, deletes, or modifies your media. It only reads library metadata
and artwork from Plex, and plays what Plex serves.

---

## Screenshots

| Home | Title details |
| :---: | :---: |
| ![Home page with hero and artwork rows](docs/screenshots/home.png) | ![Movie detail page](docs/screenshots/title.png) |

| In-app player | Search |
| :---: | :---: |
| ![In-app player with controls](docs/screenshots/player.png) | ![Search results](docs/screenshots/search.png) |

| Profile picker | Settings |
| :---: | :---: |
| ![Profile picker with avatars](docs/screenshots/profile.png) | ![Settings page](docs/screenshots/settings.png) |

| Mobile |
| :---: |
| ![Mobile layout](docs/screenshots/mobile.png) |

---

## Features

### Library and browsing

- Connects to your existing Plex server — no second media server, no library rescan.
- Plex PIN sign-in with automatic server discovery, plus a manual token + address fallback.
- Cinematic home page built entirely from your Plex data: Continue Watching, Recently Added,
  a ranked Top 10 with numbered artwork, Popular Movies, TV Shows, Top Rated, and up to four
  populated genre collections.
- One continuous catalog per type: every movie and every series across all Plex libraries,
  with more pages loading as you scroll. No library tabs to work through.
- My List, saved in this browser, with an automatic My List home row.
- Real posters, backdrops, summaries, ratings, years, content ratings, cast, and genres.
- Search across the whole library, including episode names.
- Paginated movie and TV library pages with sorting; every library also has its own page.
- Movie and series detail pages with season switching, episode lists, and watch progress.
- Local profile picker with avatars, and an opening intro sound.
- Interface translated into 19 languages; responsive layout for desktop, tablet, and mobile,
  with a TV-oriented layout at wide viewports.

### Player

- Every Play and Resume button opens Nocturne's own full-screen player. Playback runs on your
  Plex server; Nocturne is the screen in front of it.
- Direct play for browser-compatible files (MP4/M4V/WebM with H.264/VP8/VP9/AV1 video and
  AAC/MP3/Opus/Vorbis audio). Everything else streams through Plex's HLS transcoder.
- Resume, seeking, volume, fullscreen, buffering states, and keyboard shortcuts
  (Space/K, ←/→ 10s, J/L 30s, ↑/↓, M, F, C, Esc).
- Audio and subtitle track menus. Text subtitles are validated as WebVTT before playback; if
  Plex cannot convert a track, Nocturne restarts with burn-in automatically. Image subtitles
  (PGS, VOBSUB) are always burned in by Plex.
- Skip Intro using Plex's detected intro markers, plus next-episode autoplay with an
  eight-second countdown and a cancel button.
- Watch progress and finished titles are written back to Plex, so Continue Watching stays
  current everywhere.
- Falls back to an "Open in Plex" deep link (no token in the URL) if Plex cannot produce a
  stream.

### Privacy and networking

- The Plex token never reaches the browser. All Plex API requests, artwork, and stream
  segments are proxied by the local backend; the browser only sees temporary session IDs.
- The server accepts loopback requests and, only after LAN mode is enabled, private LAN
  addresses. Public internet addresses are always rejected.
- LAN mode (Settings → Network → Watch from another screen) lets a phone, tablet, or TV
  browser on the same Wi-Fi open Nocturne. Off by default; the token stays on the host PC.
- Plex connection changes, the LAN switch, and server stop/restart are accepted only from
  the PC itself.
- The built app sends a strict Content Security Policy; state-changing API calls reject
  cross-origin requests.
- `.env`, `data/`, `dist/`, `node_modules/`, and `.tools/` are git-ignored.

### Desktop apps

- **Windows:** a standalone installer creates a real `Nocturne.exe` launcher, Start Menu and
  desktop shortcuts, an uninstaller, and optional sign-in startup. No Administrator rights, no
  Windows service; everything stays in your user profile. If Node 22.12+ is missing, the
  installer downloads a private, checksum-verified Node runtime and bundles it inside the app.
- **Linux:** `linux/Install Nocturne.sh` builds the web client, installs dependencies, and adds
  a Nocturne launcher to your applications menu. The desktop app (Electron, `npm run app`)
  starts the Nocturne user service automatically.
- **Updates in place:** Settings → Updates installs a `nocturne-update-<version>.zip` (built
  with `npm run package:update`) without redownloading the app, keeping your Plex sign-in,
  saved progress, and settings.
- **Server controls:** restart or stop the local server from Settings; a loopback-only control
  page at `http://127.0.0.1:<port + 1>` starts it again.

---

## Quick start

### Prerequisites

- A running **Plex Media Server** on this PC or your local network.
- Windows 10/11 or Linux for the desktop apps, or just a browser for the web UI.
- For development: Node.js **22.12 or newer** (Node 24 LTS recommended).

### Windows — install as an app

1. Download and extract the project to a real folder, e.g. `C:\Users\<YourName>\Projects\Nocturne`.
2. Start **Plex Media Server**.
3. Double-click **`Start Nocturne.cmd`**. No terminal, no `npm start`, no Node.js setup.
4. If SmartScreen appears, click **More info → Run anyway** — the launcher and installer are
   local scripts built on your PC, not signed binaries.
5. Answer the startup question (start with Windows), wait for **Nocturne is installed**, then
   sign in to Plex.

The same `Start Nocturne.cmd` opens the app afterwards and applies updates when the folder
holds a newer version. Each Windows account installs its own copy on its own private port and
signs in with its own Plex account; Plex decides which libraries that account can see.

New to all of this? Follow the step-by-step **[TUTORIAL.md](TUTORIAL.md)**. The shortest summary
lives in **[START HERE.txt](<START HERE.txt>)**.

### Linux

Install Node.js 22 or newer, extract the project, and run:

```bash
linux/Install Nocturne.sh
```

It builds the web client, installs dependencies, and adds a Nocturne launcher to your
applications menu. Plex Media Server and the Nocturne user service must be running; the desktop
app starts the service automatically.

### Development

```bash
npm install
cp .env.example .env   # optional; the setup screen is the normal path
npm run dev
```

- Nocturne API: `http://127.0.0.1:8787`
- Vite interface: `http://127.0.0.1:5173` — open this one

Sign in on the setup screen with **Sign in to Plex** (PIN flow), or use **Use a Plex token
instead** if automatic discovery cannot find your server. The token is stored only on this PC
in `data/config.json`. Press `Ctrl+C` to stop. For hacking on the player without a real Plex,
`npm run mock:plex` starts an isolated fake Plex + plex.tv on port 32499 (advanced).

Production: `npm start` builds the interface and serves everything at `http://127.0.0.1:8787`.

---

## Configuration

The setup screen is the normal path; `.env` is an optional advanced fallback. Copy
[.env.example](.env.example) to `.env` and adjust:

| Key | Default | Purpose |
| --- | --- | --- |
| `PORT` | `8787` | Local server port. The Vite proxy reads the same value. |
| `HOST` | `0.0.0.0` | Bind address. `127.0.0.1` forces local-only and disables the LAN toggle. |
| `PLEX_URL` | *(unset)* | Skip the setup screen by pointing at your server, e.g. `http://127.0.0.1:32400`. |
| `PLEX_TOKEN` | *(unset)* | Plex token for the fallback above. A token saved by the setup screen takes precedence. |
| `PLEX_WEB_BASE_URL` | *(unset)* | Open a specific Plex Web address when playback is launched elsewhere. |
| `PLEX_TV_BASE_URL` | *(unset)* | Automated testing only. Normally `https://plex.tv`. |

`.env` is git-ignored and must stay private. A token is equivalent to access to that Plex
account: never paste it into chat, screenshots, or a public repository, and never copy
`data/config.json` to another person.

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | API + Vite with hot reload; open `http://127.0.0.1:5173` |
| `npm run build` | Build the production interface into `dist/` |
| `npm start` | Build, then serve Nocturne at `http://127.0.0.1:8787` |
| `npm run app` | Open the Electron desktop wrapper |
| `npm run package:update` | Build `release/nocturne-update-<version>.zip` for Settings → Updates |
| `npm run mock:plex` | Start the development-only mock Plex server on port 32499 |

---

## Project structure

```text
Nocturne/
├─ server/            Express API: Plex PIN auth, Plex client, playback sessions, updates
│  ├─ index.js        Routes, static hosting, security headers
│  ├─ control.js      Loopback-only supervisor and start/stop/restart page
│  ├─ plexAuth.js     Plex PIN sign-in, plex.tv discovery, token validation
│  ├─ plex.js         Server-side Plex API client, image proxy, Plex Web deep links
│  ├─ player.js       Playback sessions, direct streaming, HLS proxy, Plex progress
│  ├─ nocturne.js     Plex → Nocturne normalization, home rows, search, details, libraries
│  ├─ update.js       In-place app updates from a package, with version checks
│  ├─ zip.js          Dependency-free ZIP reader used by the updater
│  ├─ cache.js        Short-lived in-memory cache for Plex reads
│  └─ config.js       Local data/config.json management; never exposed to the browser
├─ src/
│  ├─ components/     App shell, top nav, hero, rows, cards, player overlay, skeletons, states
│  ├─ player/         Player state provider shared by every Play button
│  ├─ pages/          Home, Library, Search, My List, Title, Setup, Settings, Not Found
│  ├─ hooks/          Data loading and page title hooks
│  ├─ i18n/           19-language UI translations
│  ├─ lib/            Formatting, media helpers, My List and profile stores
│  ├─ styles/         Design tokens, shell, components, page styles
│  ├─ api.js          Browser API client (no token handling)
│  └─ App.jsx         Route and health bootstrapping
├─ windows/           Windows installer, Nocturne.exe launcher, app icon, uninstaller
├─ linux/             Linux desktop installer, launcher, applications-menu entry
├─ electron-main.cjs  Electron desktop wrapper (`npm run app`)
├─ tools/mock-plex/   Development-only Plex + plex.tv simulator (never used in normal runs)
├─ public/            Logo, favicon, avatars, intro sound
├─ data/              Created at runtime in source mode; local Plex token/config (git-ignored)
├─ .env.example       Optional advanced configuration
├─ TUTORIAL.md        Beginner download and Windows installation guide
├─ START HERE.txt     Plain-language quick start for recipients
├─ vite.config.js
└─ package.json
```

### API surface

Only the local frontend is intended to call these routes:

```text
GET  /api/health
GET  /api/update                 → current version, update address, whether this copy can update itself
POST /api/update/source          → save or clear the update package address
POST /api/update/install         → install an update package (uploaded .zip or the saved address)
POST /api/system/stop
POST /api/system/restart
GET  /api/libraries
GET  /api/home?refresh=1
GET  /api/home/all?type=movie|show&start=0&size=60
GET  /api/languages              → available UI languages
GET  /api/library/:key?sort=recent&start=0&size=60
GET  /api/search?q=...
GET  /api/title/:ratingKey
GET  /api/season/:ratingKey
GET  /api/image?path=...&w=...&h=...
POST /api/auth/pin
GET  /api/auth/pin/:id
POST /api/auth/manual
POST /api/auth/rediscover
POST /api/auth/disconnect
POST /api/network/lan            → turn LAN access on/off (PC only)
POST /api/player                 → create a temporary playback session; accepts burnSubtitles
GET  /api/player/:id/master.m3u8 → proxied Plex HLS master playlist
GET  /api/player/:id/hls?u=...   → proxied HLS playlist or segment
GET  /api/player/:id/stream      → direct-play media with range support
GET  /api/player/:id/subtitles/:streamId → WebVTT subtitle track from Plex
POST /api/player/:id/progress     → write playback position to Plex
POST /api/player/:id/stop        → stop the transcode and finalize Plex progress
GET  /api/play/:ratingKey        → 302 fallback to the title in Plex Web (no token in URL)
```

---

## Known limitations

- Seeking in a transcoded title restarts the Plex transcode and takes a few seconds; changing
  the audio track restarts the stream at the current position.
- Single Plex account and single selected server; switching Plex Home users is not implemented.
- My List is stored in this browser, not in Plex. It does not sync between browsers or Plex
  users and is not the same as a Plex watchlist.
- The top navigation shortcuts and genre rows use the first movie and first TV library; the
  All movies / All shows catalogs cover every library.
- Skip Intro only appears when Plex has intro detection data for that episode. Subtitle success
  depends on Plex converting or burning the track.
- No Plex music or photo libraries, no notifications, rating editing, collection management, or
  library scanning controls. Nocturne is film and TV focused.
- LAN mode is for a trusted home network and has no per-device login. Remote Plex access and
  internet exposure are out of scope: **do not port-forward Nocturne's port.**

## Testing status

This build was verified end to end against an isolated mock Plex + plex.tv API: PIN sign-in and
server discovery, home rows, search, title and season details, direct play and HLS playback,
audio/subtitle menus with burn-in fallback, LAN-mode address filtering, server controls, Skip
Intro and autoplay, and the production build. Real-server connection and real-transcode playback
should be confirmed on your machine; if Plex returns an unexpected response, capture the error
shown by Nocturne rather than deleting the project.

## Roadmap

The web app runs in browsers on PCs and TV browsers. Mainstream TV platforms need separate
packaged clients (Android TV/Fire TV in Kotlin, Tizen and webOS as packaged web apps, Roku and
tvOS as native clients) that reuse the backend API, design tokens, and the `/api/player`
session layer. Before any API is exposed beyond localhost, it needs real authentication in
front of it. The web player's TV-oriented layout is the first step.

---

## License / attribution

Nocturne is released under the [MIT License](LICENSE). Bundled and third-party work keeps its
own license:

- **Manrope** (the interface typeface, shipped as `@fontsource-variable/manrope`) is licensed
  under the [SIL Open Font License 1.1](https://openfontlicense.org/).
- **Node.js**, when the Windows installer bundles a private runtime, is MIT licensed; its license
  text is copied beside the runtime as `runtime\NODE-LICENSE.txt`.
- **Plex** is a trademark of Plex, Inc. Nocturne is a personal project, is not affiliated with
  Plex or any streaming service, and only talks to the Plex server you already run.
