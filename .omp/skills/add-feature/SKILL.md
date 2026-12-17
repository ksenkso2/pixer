---
name: add-feature
description: How to add a new feature type to the Pixer world — the file, the registry, the bounds contract, and how to verify it renders. Use when asked to add a new feature type (e.g. "add a lighthouse").
allowed-tools: Bash(npm:*), Bash(node:*), Bash(agent-browser:*), Read, Write, Edit
---

# Add a feature type

A feature is anything the world draws: a house, a bird, a cat. Everything lives in `features/` — one file per type — behind the registry in `features/index.js`.

## Checklist

1. **Create `features/<type>.js`** with:
   - `export const size = { w, h }` — the static pixel size used for the default bounding box.
   - `export function draw(ctx, feature, t)` — the drawing. Use the shared helpers from `features/shared.js` (`speckles(ctx, ...)`, position helpers like `birdPosition(feature, t)`) instead of re-deriving coordinates — the drawing and its bounds MUST agree.
   - `export function bounds(feature, t)` (optional) — defaults to `{ x: feature.x, y: feature.y, w: size.w, h: size.h }`. Only needed for moving features; it must match the drawn position exactly. Derive it from the SAME position helper the draw uses.
2. **Register it** in `features/index.js` (one import + one entry).
3. **Verify the registry**: `node -e "import('./features/index.js').then(m => console.log(m.featureTypes().join(', ')))"` — the new type must appear.
4. **Verify it renders** — drive the scriptable API in a browser session:
   - `agent-browser eval 'window.pixer.features.add("<type>", 100, 200, { label: "The new thing" })'`
   - `agent-browser screenshot shots/<type>.png` (optionally `window.pixer.time.setTime(12)` first for a deterministic image)
5. **Verify hit-testing** — clicking the feature should select it (check the feature card shows).
6. **When the world should actually gain it**, add an update: `npm run update -- --file payload.json` (see the `add-update` skill).

## Contract

- Every existing type is in `features/index.js`; `featureTypes()` is the single source of truth used by the debug panel, the update CLI, and the world renderer. Do NOT add a second type list anywhere.
- `bounds()` must cover every pixel the sprite draws (ears, tails, antennae) — it is used for click hit-testing and the tour spotlight.
- The file must stay importable from Node (no DOM access at module top level) — `tools/add-update.mjs` imports it.
- Draw code is character-for-character the same as it was before the refactor; a pixel drift means a bug, not a choice.
