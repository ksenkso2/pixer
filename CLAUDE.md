# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

Zero-dependency vanilla JS — ES modules, no build step, no lint, no typecheck.

- `npm run dev` — serve the game at http://localhost:4173 (`npm start` is the same). The server accepts `--port <n>` (approuter passes it).
- `npm test` — headless-browser test: starts the dev server on port 4199, opens the game via the `agent-browser` CLI, checks the toast / tour / changelog, and writes screenshots to `shots/`. Uses a temporary `test-tmp.json`, never touches the real `updates.json`. There is no per-test runner — this one script is the whole test suite.
- `npm run update -- --file payload.json` — validate and append an update to `updates.json` (`--json '{...}'` also works). The `date` field is optional (defaults to today); the `id` is derived from date + title.

## Debugging

The debug panel is the main tool for inspecting and improving the world — it's in the game, not a separate harness. Press the backtick key (`` ` ``) to open it (it's hidden while the user is typing in a field). It has two sections:

- **Time** — pause/resume, step one frame (1/60 s), reset, speed slider (0.1×–4×), and set the clock to a specific value. This is what makes it possible to freeze the sun at noon, slow the birds down, or step one frame at a time.
- **Objects** — a list of every feature (with its type, label and position). Click to select, then arrow keys to move it (shift = ×10), delete it, or add a new feature of any type at a chosen x/y. Arrow-key movement is disabled while the tour is active or while typing in a field.

Time and object edits are in-memory only — they don't persist to `updates.json`. The panel is also where user-planted flowers (`spawnedFlowers` in `game.js`) live, so deleting a flower there removes it from the world.

### Scriptable API

The panel is a thin UI over a scriptable API — the same operations, exposed on `window.pixer` (see `debug-api.js`). Prefer this over clicking the panel or pressing keys:

- `pixer.time.get()` / `isPaused()` / `speed()` / `pause()` / `resume()` / `toggle()` / `step()` / `reset()` / `setSpeed(n)` / `setTime(t)`
- `pixer.features.list()` — `[{ index, type, label, x, y }]`
- `pixer.features.get(index)` — a copy of the feature, or null
- `pixer.features.move(index, dx, dy)` — move by delta, returns the feature
- `pixer.features.delete(index)` — delete, returns true/false
- `pixer.features.add(type, x, y, opts?)` — add a feature (`opts.label`, `opts.note`, `opts.color`), returns the new feature

Drive it with `agent-browser eval 'window.pixer.time.pause()'`, `agent-browser eval 'JSON.stringify(window.pixer.features.list())'`, then screenshot with `agent-browser screenshot`.

## Architecture

- Everything is driven from a single `t` in seconds owned by `time.js` (pause / step / speed / set / reset). All animations derive from `t`; the debug panel manipulates the clock.
- `game.js` — the main loop: fetches updates, renders the world (sky, sun, hills, ground, path, features), wires the toast, changelog, tour, feature card, and flower spawning.
- `features.js` — per-type drawing plus `featureBounds(feature, t)`. For moving features (bird, cloud, npc, duck, butterfly, snail) the bounds must match the drawn position — the tour spotlight and click hit-testing both use it.
- `sprites.js` — pixel-art sprites (rows of characters + a palette) and the renderer.
- `updates.js` — fetches `updates.json` (or `?updates=<file>`), sorts by date, diffs against localStorage (`pixer.lastSeen`).
- `tour.js` — the light tour overlay (spotlight + card); tracks moving features every frame.
- `debug.js` — the debug panel (see Debugging). `debug-api.js` — the same operations as `window.pixer`, exposed for scripting.
- `tools/serve.mjs` — tiny zero-dependency static server. `tools/add-update.mjs` — the update CLI. `tools/test.mjs` — the headless test.
- `updates.json` — the source of truth for the world; every feature in the world is derived from it. User-planted flowers live in memory only (`spawnedFlowers` in `game.js`).

## Conventions worth knowing

- The canvas is 480×270, scaled with an integer factor (`fitCanvas` in `game.js`) so pixels stay crisp — non-integer scales blur the world.
- Noise textures are pre-rendered per surface and cached (`noiseTextures` in `game.js`); the noise function is deterministic per position so it doesn't flicker.
- Clouds and birds are drawn behind ground-level features.
- `updates.json` is the only persisted state; localStorage only stores `pixer.lastSeen` (the newest seen update id).
- `shots/` and `test-tmp.json` are gitignored — test artifacts, not source.
