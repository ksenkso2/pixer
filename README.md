# Pixer

[Play Pixer on GitHub Pages](https://ksenkso2.github.io/pixer/)

A living pixel-art valley rendered with Phaser 4.3 World3D and WebGL.
Each update adds models to the world. The journal lists them and offers a
camera tour that follows the models in motion.

## Run

```bash
npm ci
npm run dev
```

Open http://localhost:4173 in a WebGL-enabled browser. Drag to orbit and
tilt the camera, scroll or pinch to zoom, and use the centre camera button
to reset the view. Click a model to inspect it. Select **Plant** and tap the
grass to plant flowers. Escape exits planting mode. **Journal** contains the
refresh button and the update history. The gear opens the debug panel.

## Publish another version

The 3D game lives at the site root. Each additional version gets its own
folder and URL. For example, `versions/alternate/index.html` will open at
`https://ksenkso2.github.io/pixer/versions/alternate/`.

1. On the other computer, sign in with `gh auth login` if needed. Clone the
   current repository into a **new folder** alongside the other game.

   ```bash
   gh auth setup-git
   gh repo clone ksenkso2/pixer pixer-publish
   cd pixer-publish
   npm ci
   mkdir -p versions/alternate
   ```

2. Copy the other game's **static build** into `versions/alternate/`, with
   `index.html` directly inside it. Keep the root game intact. Include all
   browser assets and use relative paths such as `./assets/`. If that game
   also uses this version of Phaser, files beside its `index.html` can import
   `../../node_modules/phaser/dist/phaser.esm.js`.
3. Run `npm run dev` and check both `http://localhost:4173/` and
   `http://localhost:4173/versions/alternate/`. Stop the server with Ctrl+C.
4. Commit the new folder, push it, then publish the site.

   ```bash
   git add versions/alternate
   git commit -m "Add the alternate game"
   git push origin master
   npm run deploy
   ```

Publishing is manual. After pushing changes to `master`, run `npm run deploy`
from that commit. It packages the main game, Phaser and all committed
`versions/` folders into the generated `gh-pages` branch. GitHub Pages serves
the root of that branch. Make future edits on `master`.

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

Coordinates are map positions. The origin of the 3D scene is at (240, 190)
in the update file. Increasing x by 16 moves a model one metre right and
increasing y by 10 moves it one metre toward the default camera. Moving
models use that point as the anchor of their route. Place a duck at its
pond's coordinates for swimming.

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
fixed clock, viewport and camera give a repeatable picture. Use a fresh
page at 1080 × 540 and the default camera for the reference shot.

1. Capture stats before your change at a fixed clock:
   `agent-browser open http://localhost:4173/` (serve the game first),
   `agent-browser eval 'window.pixer.time.setTime(12)'`, then evaluate the
   stats expression in `.omp/skills/verify/SKILL.md`.
2. Make the change, re-run the same expression at the same `t`, and compare:
   for changes intended to preserve the image, the non-transparent pixel
   count must match exactly and mean RGB must stay within ±1. For intentional
   artwork changes, compare screenshots and verify a round trip through
   another time of day returns the identical frame.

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
- `pixer.bounds(index)` — projected screen bounds of the live model
- `pixer.grid.toggle()` — a one-metre grid on the meadow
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

- `world-scene.js` owns the WebGL world, responsive pixel resolution, ray
  picking and model lifetime. A change to a feature replaces its model and
  removes its old lights. The DOM shell in `game.js` shares state through
  `world-state.js`.
- `world.js` sets up pixel textures, the sky, shadows, fog and the sunlight
  cycle. One day takes eight minutes. `time.js` supplies the clock for every
  animation, including the moving light.
- `landscape.js` creates the meadow, trail network, forest, windmill and
  ground cover. `mountains.js` generates indexed meshes from stepped heights.
- `camera.js` handles orbit, tilt, zoom, projection and ground intersections.
  Tours in `tour.js` follow live transforms. The cursor and tour use the
  same camera as the renderer.
- `features/index.js` registers one module per update type. A module exports
  `build(root, feature)` and attaches geometry to the supplied Mesh3D root.
  It may return a function of `(seconds, daylight, ponds)` to animate existing
  geometry. Keep local Y = 0 at the base. Mark smoke and similar effects
  with `mesh.name = 'transient'` to exclude them from picking and framing.
- `updates.json` holds the history. `updates.js` loads it and compares the
  latest ID with local storage. Debug edits and planted flowers are temporary.
