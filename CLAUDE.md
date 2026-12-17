# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

Zero-dependency vanilla JS — ES modules, no build step, no lint, no typecheck.

- `npm run dev` — serve the game at http://localhost:4173 (`npm start` is the same). The server accepts `--port <n>` (approuter passes it).
- `npm test` — unit tests + headless-browser test: runs `node --test test/*.test.mjs` (pure-logic tests, no browser) then `tools/test.mjs` (starts the dev server on port 4199, opens the game via the `agent-browser` CLI, checks the toast / tour / changelog, and writes screenshots to `shots/`). The e2e uses a temporary `test-tmp.json`, never touches the real `updates.json`.
- `npm run update -- --file payload.json` — validate and append an update to `updates.json` (`--json '{...}'` also works). The `date` field is optional (defaults to today); the `id` is derived from date + title. Use `--dry-run` to validate without writing. Feature types come from the registry — `node -e "import('./features/index.js').then(m => console.log(m.featureTypes().join(', ')))"`.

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
- `constants.js` — `WORLD_W` / `WORLD_H`. `noise.js` — the deterministic `hash01` hash shared by world and feature drawing.
- `world.js` — pure scene drawing (`drawWorld(ctx, features, t)`): sky, sun, hills, ground, path, noise textures, then features (back: cloud/bird). No DOM except through `ctx`.
- `features/` — one file per feature type (`house.js` … `lantern.js`), each exporting `size`, `draw` and optional `bounds`; `shared.js` holds the speckle loop and the position helpers for every moving feature; `index.js` builds the registry (`featureTypes()`, `drawFeature()`, `featureBounds()`) and is the single source of truth for the feature-type list. Moving types draw and bound from the same position helper, so the tour spotlight and click hit-testing track the sprite exactly.
- `sprites.js` — pixel-art sprites (rows of characters + a palette) and the renderer. Unchanged.
- `updates.js` — fetches `updates.json` (or `?updates=<file>`), sorts by date, diffs against localStorage (`pixer.lastSeen`). Pure helpers with injectable args (`sortUpdates`, `unseenUpdates(updates, seenId?)`, `worldAgeDays(updates, now?)`).
- `tour.js` — the light tour overlay (spotlight + card); tracks moving features every frame via `featureBounds`.
- `debug.js` — the debug panel (see Debugging); lists types via `featureTypes()`. `debug-api.js` — the same operations as `window.pixer`, exposed for scripting.
- `game.js` — the orchestrator: DOM refs, state, `load()`, the loop, toast/changelog/feature-card/flower-spawning wiring.
- `tools/serve.mjs` — tiny zero-dependency static server. `tools/add-update.mjs` — the update CLI. `tools/test.mjs` — the headless test.
- `test/` — unit tests (`updates.test.mjs`, `time.test.mjs`, `features.test.mjs`).
- `updates.json` — the source of truth for the world; every feature in the world is derived from it. User-planted flowers live in memory only (`spawnedFlowers` in `game.js`).

## Agent skills and golden check

Four agent skills live in `.omp/skills/`: `verify` (the gates before committing), `add-feature`, `add-update`, `debug-world`. Read one before the matching task.

For a deterministic screenshot (or a golden check of a drawing change): `agent-browser open http://localhost:4173/`, `agent-browser eval 'window.pixer.time.setTime(12)'`, then evaluate the stats expression from the verify skill and compare against a baseline captured from an unmodified checkout (pixel count exact, mean RGB ±1). The world is a pure function of `t`, so a fixed `t` gives a pixel-identical picture.

## Conventions worth knowing

- The canvas is 480×270, scaled with an integer factor (`fitCanvas` in `game.js`) so pixels stay crisp — non-integer scales blur the world.
- Noise textures are pre-rendered per surface and cached (`noiseTextures` in `world.js`); the noise function is deterministic per position so it doesn't flicker.
- Clouds and birds are drawn behind ground-level features.
- `updates.json` is the only persisted state; localStorage only stores `pixer.lastSeen` (the newest seen update id).
- The feature-type list appears in exactly one file: `features/index.js`. The debug panel and the update CLI both source it from there.
- `shots/` and `test-tmp.json` are gitignored — test artifacts, not source.
