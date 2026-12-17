# Pixer

A living pixel world that grows every day.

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
date and title. Features must be one of: house, tree, tree2, rock, sign, well,
garden, fountain, lamp, npc, bird, cloud, flower.

## Test

```bash
npm test
```

Starts the dev server, opens the game in a headless browser, checks that the
toast appears, walks the tour, and takes screenshots into `shots/`.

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
- `game.js` — main loop, fetches updates, renders the world, wires the toast and tour
- `time.js` — the game clock (pause, step, speed, set, reset)
- `debug.js` — the debug panel (time controls + feature list)
- `debug-api.js` — the same operations as `window.pixer`, exposed for scripting
- `features.js` — draws each feature type on the canvas
- `sprites.js` — pixel-art sprites and the renderer
- `updates.js` — fetches and diffs updates (compares with localStorage)
- `tour.js` — the light tour overlay (spotlight + card)
- `updates.json` — the updates (the source of truth)
- `tools/serve.mjs` — tiny zero-dependency dev server
- `tools/add-update.mjs` — CLI to add an update
- `tools/test.mjs` — headless browser test
