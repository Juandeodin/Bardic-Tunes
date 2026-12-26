# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

**Bardic Tunes** — a web music player for tabletop RPG (rol) sessions. Vanilla ES6+ class-based frontend (no framework, no build step) served by a small Express backend. Dark-fantasy themed UI. Code, comments, UI strings, and commit messages are in **Spanish** — match that when editing.

## Commands

```bash
npm install        # install deps (express, bcryptjs, jsonwebtoken)
npm start          # run the server → http://localhost:3000  (alias: npm run dev)
JWT_SECRET=... npm start   # set a stable secret so tokens survive restarts
npm test                   # API + logic tests (node:test, a few seconds)
npm run test:navegador     # browser tests (Playwright; first: npx playwright install chromium)
npm run test:todo          # both; CI runs this before publishing the image
```

There is **no build or lint setup**. The frontend `js/*.js` files are loaded directly via `<script>` tags in `index.html`; editing them takes effect on browser refresh (no bundler).

### Tests
**Every new feature or bug fix ships with a test**; for bugs, write the test first and see it fail. Read `tests/README.md` for where it goes and a copyable example of each kind: `tests/api/` (`server.js`), `tests/logica/` (classes in `js/`), `tests/navegador/` (`app.js` and UI). Use the helpers in `tests/ayudas/`; tests never touch the real `data/` (`BARDIC_DATA_DIR` points the server to a temp folder).

Docker: image `ghcr.io/juandeodin/bardic-tunes`, deployed via `docker-compose.yml` (targets CasaOS). Music is bind-mounted read-only at `/app/music`; user data lives in the `bardic_data` named volume at `/app/data`. Set `JWT_SECRET` and `MUSIC_FOLDERS` env vars in production (`ADMIN_USERS` is optional).

## Architecture

### Backend (`server.js`, single file)
Express app on port 3000. Responsibilities:
- **Auth**: `POST /api/auth/register`, `POST /api/auth/login` — bcrypt hashes + JWT (7-day expiry). `JWT_SECRET` from env, else a random per-boot secret (tokens then die on restart).
- **Per-user data**: `GET`/`PUT /api/campaigns` — gated by `verifyToken()` (Bearer header). Each user's campaigns are stored as a single JSON file at `data/campaigns/<userId>.json`; users live in `data/users.json`. There is no database.
- **Uploads**: `POST`/`DELETE /api/upload` store a user's music in `data/uploads/<user>/`; with `?type=sfx` they target the `efectos/` subfolder (soundboard) and never overwrite an existing file. Served at `/user-music`.
- **Example content**: users listed in `ADMIN_USERS` (comma-separated env var) can `POST /api/example`, which snapshots their whole account into `data/example/example.json` and copies their uploaded audio to `data/example/audio/<hash>.<ext>` (served at `/example-music`; never deleted, since users' copies reference it). `GET /api/example` returns the snapshot, and `CampaignManager.addExample()` clones it into the user's data (on register, or via the sidebar button).
- **Rooms ("salas")**: a user broadcasts what they play and guests without an account listen at `/sala/<code>`. No audio is relayed: the host `PUT`s the full state (what plays, at which second) to `/api/room` on every change and every 5 s, and the server pushes it over SSE (`GET /api/rooms/:code/events`) to listeners, who play the same files themselves. Codes persist in `data/rooms.json`; everything else is in memory. `cleanRoomState()` whitelists state fields and audio paths: a new field or public audio path must be added there. Only one tab (`session`) may broadcast; others get 409 unless `takeOver`.
- **Music scanning**: `GET /api/files?folder=...` scans a folder recursively for supported audio formats, only inside `music/`, `MUSIC_FOLDERS` or the folders in `config.js` (else 403); `GET /api/server-config` exposes the `MUSIC_FOLDERS` env var to the client; `GET /api/music-tree` walks `music/`.
- **Static serving**: allowlist only — `index.html`, `sala.html`, `config.js`, `css/`, `js/`, `music/`. Never serve the project root: path blocks on `/data` can be bypassed with encoded URLs. A new public file or folder must be added to that list. Scanned folders are served, audio files only, via the `/absolute-music/<alias>/...` middleware (aliases are registered in `absoluteFoldersMap` at startup for configured folders, and when `/api/files` scans one).
- Supported audio extensions are defined in `SUPPORTED_FORMATS` in `server.js` (mirror the list in `config.js` / `configManager.js` if you change it).

### Frontend (`js/`, plain `<script>` globals — each class is attached to `window`)
`app.js` is the controller wired up on `DOMContentLoaded`; it instantiates all managers and connects them via **callback properties** (e.g. `player.onTrackEnd`, `playlist.onTrackChange`, `fileExplorer.onAddTrack`). There is no event bus — data flows through these assigned callbacks, and the managers never reference each other directly.

The main collaborating classes:
- **`UserManager`** (`userManager.js`) — login/register against the API, stores `bardic-token` + `bardic-username` in localStorage.
- **`CampaignManager`** (`campaignManager.js`) — the source of truth for persisted data: campaigns, their tracks, descriptions, and tags. Loads/saves via the `/api/campaigns` endpoints (`save()` is fire-and-forget). **Stores only serializable track metadata, never the browser `File` object.**
- **`Playlist`** (`playlist.js`) — the *temporary* in-memory playback queue (modes: `manual` / `sequential` / `shuffle`). Not persisted; dedupes by `track.path`.
- **`AudioPlayer`** (`player.js`) — HTML5 Audio wrapper. `loadTrack()` resolves the source in priority order: `track.file` (local `File` → object URL) → `track.src` (server URL) → `track.path`.
- **`Soundboard`** (`soundboard.js`) — sound-effects engine: one independent `Audio` per trigger, layered over the music. Audio only; effect data lives in `CampaignManager.soundEffects` and the UI in `app.js` (it replaces the library in the central area while open).
- **`RoomHost`** (`roomHost.js`) — broadcasts the room. `app.js` provides `getState()` and must call `roomHost.publish()` after anything that changes what is heard. In `Soundboard.getVoices()`, a voice missing from the list means it was stopped by hand; those that end on their own stay listed for 10 s.
- **`RoomListener`** (`roomListener.js`) — the listener's engine, used only by `sala.html` with its controller `sala.js`. Corrects the music when it drifts over 1 s.
- **`FileExplorer`** (`fileExplorer.js`) — the import modal's folder tree.
- **`ConfigManager`** (`configManager.js`) — preloads music folders; priority is `MUSIC_FOLDERS` env (via `/api/server-config`) **over** the local `config.js`.

### The key data-flow concept: tracks lose their `File` on persistence
A track imported through `FileExplorer` carries a live `File` object. When `CampaignManager` saves it, only metadata is kept. So to actually *play* a library track later, `app.js`'s `getPlayableTrack()` re-hydrates it by looking the path back up in `fileExplorer.files` to recover the `File` (or falls back to the server `src`). When touching playback or import flows, preserve this re-hydration step.

### Persisted data model
Server-side `data/campaigns/<userId>.json`:
```
{ activeCampaignId, tutorialSeen, soundEffects: [ { id, name, icon, src, fileName, volume, loop, folderId } ], soundFolders: [ { id, name, parentId } ], campaigns: [ { id, name, description, createdAt, tracks: [ { path, name, displayName, folder, description, src, extension, tags:[tagId] } ], tags: [ { id, name, color } ] } ] }
```
Campaigns and effects cloned from the example content also carry `exampleId` (the original's id): it prevents duplicates when adding it again, and marks effects whose audio is shared, so deleting them must **not** call `DELETE /api/upload`. Cloned campaigns also keep `examplePaths` (track paths published at the last sync), which lets `addExample()` bring in the admin's added/removed tracks without undoing the user's own changes.

`soundEffects` and `soundFolders` are per user (shared by all campaigns). Folders are a purely virtual tree: files stay flat in `efectos/`. `PUT /api/campaigns` whitelists top-level fields: add new ones in `server.js` too or they are silently dropped.

`localStorage` holds only the session token/username and playback prefs (`bardicTunes_volume`, `bardicTunes_playbackMode`, `bardicTunes_loop`, `bardicTunes_sfxVolume`, `bardicTunes_sfxPanelOpen`, `bardicTunes_sfxFolder`; for listeners, `bardicTunes_roomName`, `bardicTunes_roomMusicVolume`, `bardicTunes_roomSfxVolume`). `sessionStorage` holds `bardicTunes_roomOpen`, so the room survives a reload of that tab. Campaign data is **not** in localStorage despite older docs — it moved server-side.

## Conventions
- **Naming**: what the user sees as a "playlist" is a `campaign` in code, API, CSS and stored data (it used to be called "partida"). The `Playlist` class is the playback queue, shown as "cola". A `room` in code is a "sala" in the UI. Never say "partida" or "campaña" in the UI for it.
- Vanilla JS only, ES6+ classes, no frameworks or dependencies on the frontend. Each class file ends with `window.ClassName = ClassName`.
- Keep the dark-fantasy visual theme (CSS variables in `css/styles.css`; Cinzel/Crimson Text fonts).
- All user-facing HTML strings are built by string concatenation in `app.js`; user-supplied text must go through `escapeHtml()`.
- `CONTEXT.md` is the project's long-form design doc (partly out of date re: localStorage — server persistence is current). `.github/copilot-instructions.md` asks contributors to keep `CONTEXT.md` updated when adding features.
