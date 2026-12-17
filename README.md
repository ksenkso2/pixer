# Pixer

A living pixel world that grows every day — rendered with Phaser 4.

Each day an update is added. The game notices the new update and toasts
**"hey, here is an update! just reload :-)"**. The user reloads, sees the world
grew, and can take a light tour of what's new.

## Run

```bash
npm run dev
```

Then open http://localhost:4173

## Add an update

Write a payload file:

```json
{
  "title": "The fountain",
  "description": "A fountain appears in the meadow.",
  "features": [
    { "type": "fountain", "x": 220, "y": 185, "label": "The fountain", "note": "Water splashing in the middle of the meadow." }
  ]
}
```

Then:

```bash
npm run update -- --file payload.json
```

The `date` field is optional (defaults to today). The `id` is derived from the
date and title. Features must be one of the types in the registry — the single
source of truth, printable with:

```bash
node -e "import('./features/index.js').then(m => console.log(m.featureTypes().join(', ')))"
```

Use `--dry-run` to validate a payload without writing anything:

```bash
npm run update -- --file payload.json --dry-run
```

## Test

```bash
npm test                  # unit tests + e2e
node --test test/*.test.mjs   # unit tests only (no browser)
```

`npm test` runs the unit tests in `test/` (pure logic: updates pipeline, the
clock, and the feature registry) and then the headless browser test, which
starts a dev server, opens the game, checks that the toast appears, walks the
tour, and takes screenshots into `shots/`.

## Verifying a change didn't shift the world

The drawing is deterministic — every frame is a pure function of `t`, so a
fixed clock gives a pixel-identical picture:

1. Capture stats before your change at a fixed clock:
   `agent-browser open http://localhost:4173/` (serve the game first),
   `agent-browser eval 'window.pixer.time.setTime(12)'`, then evaluate the
   stats expression in `.omp/skills/verify/SKILL.md`.
2. Make the change, re-run the same expression at the same `t`, and compare:
   the non-transparent pixel count must match exactly; mean RGB within ±1.

## Agent skills

The repo ships four agent skills in `.omp/skills/` — read one before the
matching task:

- `verify` — the gates to run before committing (unit, e2e, golden check)
- `add-feature` — adding a new feature type (registry, bounds contract)
- `add-update` — writing a payload and running the CLI
- `debug-world` — the debug panel and `window.pixer`

## Debug

Press the backtick key (`` ` ``) to open the debug panel. It lets you pause,
step, speed up, or set the game clock, and list, select, move (arrow keys,
shift = ×10), delete, and add features — so the world can be debugged and
improved without reading code.

The panel is a thin UI over a scriptable API exposed on `window.pixer` — the
same operations, usable from `agent-browser eval` instead of clicking buttons
and pressing keys:

- `pixer.time.get()` / `isPaused()` / `speed()` / `pause()` / `resume()` / `toggle()` / `step()` / `reset()` / `setSpeed(n)` / `setTime(t)`
- `pixer.features.list()` — `[{ index, type, label, x, y }]`
- `pixer.features.get(index)` — a copy of the feature, or null
- `pixer.features.move(index, dx, dy)` — move by delta, returns the feature
- `pixer.features.delete(index)` — delete, returns true/false
- `pixer.features.add(type, x, y, opts?)` — add a feature (`opts.label`, `opts.note`, `opts.color`), returns the new feature

For example:

```bash
agent-browser eval 'window.pixer.time.pause()'
agent-browser eval 'JSON.stringify(window.pixer.features.list())'
agent-browser screenshot shots/debug.png
```

Everything is in-memory — nothing persists to `updates.json`.

## How it works

- `index.html` — the page
- `style.css` — styles
- `constants.js` — the world dimensions (`WORLD_W`, `WORLD_H`)
- `noise.js` — the deterministic `hash01` hash shared by world and features
- `time.js` — the game clock (pause, step, speed, set, reset)
- `world.js` — the drawing logic: `bakeStaticBase()` / `bakeStaticPath()` (one-time hills/meadow/path bakes) and the per-frame `drawSkyLayer()` / `drawGrassLayer()` / `drawFeatures()`
- `graphics-ctx.js` — a tiny Canvas-2D-style adapter over a Phaser `Graphics` object (lets the drawing code run unchanged on Phaser)
- `world-scene.js` — the Phaser `WorldScene`: the one place that talks to Phaser (Graphics objects, baked Image textures, `POINTER_DOWN` wiring)
- `world-state.js` — live world state shared between `game.js` and the scene
- `features/` — one file per feature type (`house.js` … `lantern.js`), each exporting `size`, `draw`, and optional `bounds`; `shared.js` holds the speckle loop and position helpers; `index.js` builds the registry (`featureTypes()`, `drawFeature()`, `featureBounds()`)
- `sprites.js` — pixel-art sprites and the renderer
- `updates.js` — fetches, sorts, and diffs updates (compares with localStorage); pure helpers with injectable args
- `tour.js` — the light tour overlay (spotlight + card); consumes `featureBounds`
- `debug.js` — the debug panel (time controls + feature list); types via `featureTypes()`
- `debug-api.js` — the same operations as `window.pixer`, exposed for scripting
- `game.js` — orchestrator: boots the Phaser game, DOM refs, updates loading, toast/changelog/feature-card wiring (the render loop belongs to Phaser)
- `updates.json` — the updates (the source of truth)
- `tools/serve.mjs` — tiny zero-dependency dev server
- `tools/add-update.mjs` — CLI to add an update (`--dry-run` validates without writing)
- `tools/test.mjs` — headless browser test
- `test/` — unit tests (`node --test test/*.test.mjs`)
