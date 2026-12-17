---
name: verify
description: How to verify the Pixer repo after a code change — the e2e test, the unit tests, and the fixed-time golden check. Use before committing, and after any refactor.
allowed-tools: Bash(npm:*), Bash(node:*), Bash(agent-browser:*)
---

# Verify the Pixer repo

Run all three gates, in this order. All three must pass:

1. **Unit tests** — pure-logic tests (no browser):
   `node --test test/*.test.mjs`
   (`npm test` runs the unit tests and the e2e test below together)
2. **E2E test** — serves the game on port 4199, opens headless Chrome, checks the toast / tour / changelog, screenshots into `shots/`:
   `node tools/test.mjs`
3. **Golden check** — the drawing is deterministic, so a fixed clock gives a fixed image. This is the strongest guard against accidental visual regressions:
   - `agent-browser open http://localhost:4173/` (serve the game first with `npm run dev`, or use the test server's port),
   - `agent-browser eval 'window.pixer.time.setTime(12)'` (pauses the clock at t=12),
   - `agent-browser eval '(async () => { await new Promise(r => setTimeout(r, 150)); const img = await new Promise(r => window.pixer.snapshot(r)); const c = document.createElement("canvas"); c.width = img.width; c.height = img.height; const ctx = c.getContext("2d"); ctx.drawImage(img, 0, 0); const d = ctx.getImageData(0,0,c.width,c.height).data; let n=0,r=0,g=0,b=0; for (let i=0;i<d.length;i+=4) { if (d[i+3]>0) { n++; r+=d[i]; g+=d[i+1]; b+=d[i+2]; } } return { nonTransparent: n, meanR: Math.round(r/n), meanG: Math.round(g/n), meanB: Math.round(b/n) }; })()'`
   - compare the printed stats against a baseline captured **before your change** (paste the stats into your notes or a scratch JSON file — the numbers must be captured from an unmodified checkout). Pixel-count must match exactly; the mean RGB values must stay within ±1.

Notes:

- The clock can be paused/resumed/stepped via the scriptable API: `window.pixer.time.pause()`, `.setTime(t)`, `.step()`. The animation is a pure function of `t`, so a fixed `t` gives a pixel-identical world.
- The world is rendered by Phaser 4 (`window.pixer.snapshot(callback)` captures the canvas as an `HTMLImageElement` via the renderer's snapshot API — the game canvas is WebGL, so it cannot be read with a 2D `getContext("2d")`).
- The e2e test uses a temporary `test-tmp.json` and never touches the real `updates.json`.
- If the golden stats drift, the change altered pixels — find out exactly what changed; don't "accept" the new stats silently.
