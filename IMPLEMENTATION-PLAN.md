# Pixer — Visual Style Implementation Plan

Implements [VISUAL-STYLE.md](./VISUAL-STYLE.md) step by step. The style guide is the
single source of truth for the look; this plan is the step-by-step work order, with
files, acceptance criteria and gates for each step. It does **not** restate the guide —
read the named sections for values.

The world is a pure function of the clock `t` (time.js). A fixed `t` gives a
pixel-identical image, so every step is verified against fixed-clock shots + golden
stats.

## How to use this plan

- Each step is self-contained: files touched, what to change, acceptance, effort, gate.
- Steps that touch the same files are adjacent; a logical step never depends on a later
  one. Do not reorder except: `1` before everything (every golden capture uses it) ·
  `2` before `3`/`6` (palette lands before night + textures) · `4` before `7` (movement
  speed is depth-scaled) · `5` before `6` (step 6 verifies step 5's speckle weights).
- Gates are allowed to run **per step** (they are recorded as pass/fail evidence, not
  full gates). The full gate (golden recapture + `npm test`) runs once at the end.
- Golden stats shift whenever a step intentionally retunes something — that is the
  expected signal that the change landed. The baseline exists to catch *unintended*
  drift (sun flicker, stars/drift, stray texels), and is **recaptured after each step**,
  never treated as a permanent record.
- `test/` pins some contracts (helper bounds, feature registry order). Where a step
  changes a pinned contract, the test is updated in the same step.

## Golden baseline — capture before step 1

Before any step lands, capture the baseline from an **unmodified** checkout:

1. `agent-browser open http://localhost:4173/` (serve the game with `npm run dev`)
2. `agent-browser eval 'window.pixer.time.setTime(12)'`
3. Paste the stats expression below and save the output to your notes / scratch file
   (it is what the golden check compares against):

```js
(async () => {
  await new Promise(r => setTimeout(r, 150));
  const img = await new Promise(r => window.pixer.snapshot(r));
  const c = document.createElement('canvas');
  c.width = img.width; c.height = img.height;
  const ctx = c.getContext('2d');
  ctx.drawImage(img, 0, 0);
  const d = ctx.getImageData(0, 0, c.width, c.height).data;
  let n = 0, r = 0, g = 0, b = 0;
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] > 0) { n++; r += d[i]; g += d[i + 1]; b += d[i + 2]; }
  }
  return { nonTransparent: n, meanR: Math.round(r / n), meanG: Math.round(g / n), meanB: Math.round(b / n) };
})()
```

Save the **`t=12` baseline** (the verify-skill standard, recorded before step 1 lands) and —
optionally — the tool's dawn/noon/dusk lines (`t=0` / `t=62.5` / `t=124.9`) after step 1 lands.
The baseline is **recaptured after every step** — it is a drift alarm, never a permanent record.
Same DOM state (toast/changelog/debug panel hidden) for every capture.

---

## Step 1 — Graphics tool: `tools/screenshot.mjs`

**Why first:** every later step needs an evidence tool. All golden captures in steps 2–9
come from this script (or the verify-skill expression).

**Files:** `tools/screenshot.mjs` (new).

**What to build** (zero-dependency, same spawn pattern as `tools/test.mjs`):

- CLI: `node tools/screenshot.mjs [--times noon,dawn,dusk] [--out shots/] [--port <n>]`
- Default clocks mapped from the sun cycle (125 s, `dayness = sin(cycle·π)`):
  - `dawn` → `t=0` (day≈0, sun at left horizon) · `noon` → `t=62.5` (day≈1, peak) ·
    `dusk` → `t=124.9` (cycle≈0.999, sun at right horizon). (The cycle wraps every
    125 s, so `t=125` is identical to `t=0` — do not use it.)
- Flow: spawn `node tools/serve.mjs --port <fixed-port>` (e.g. 4180 — any port not in
  use, never the dev server's 4173); wait for readiness (fetch `/`);
  `agent-browser open http://localhost:<port>/`; for each named clock:
  `agent-browser eval 'window.pixer.time.setTime(<t>)'`; eval the snapshot-stats
  expression (verify skill, see above) → print a line
  `<name> (t=<t>): nonTransparent=<n> meanRGB=(<r>,<g>,<b>)`; then
  `agent-browser screenshot <out>/<name>.png`; then cleanup (`agent-browser close`,
  kill server). Wrap the whole thing in `try/finally` so the server dies even on error.
- Use the **default** `updates.json` (the real world) — reading it is the point. Never
  write or copy `updates.json`.
- Idempotent; exits 1 with a readable message on any failure.
- Note: the PNG is a viewport capture for eyeballing — it does not prove pixel-identity.
  The stats expression (snapshot → 2D canvas) is the precise golden signal.

**Acceptance:**
- Running it against the **unmodified** world prints three clock lines and writes
  `shots/dawn.png`, `shots/noon.png`, `shots/dusk.png`.
- The golden baseline is the `t=12` capture from the section above (the verify-skill stats
  expression) — recorded before step 1 lands. The tool prints the dawn/noon/dusk lines, not
  `t=12`; do not confuse the two.
- Server process and browser are closed on the way out (incl. failure).
- No real `updates.json` read error (agent-browser/agent-browser CLI must work headless).

**Effort:** medium. **Gate:** run it once (this step *is* its own check) + record the
baseline. **Tests:** none.

---

## Step 2 — Palette/colors retune (hills · meadow · path · haze strips)

**Files:** `world.js` (`BACK_HILL_RECTS` untouched — see step 5 for restructure; `drawHills`,
`drawGroundBase`, `bakeStaticPath`). No new files.

**What to change** (VISUAL-STYLE.md → Colors & palette, "Hills / Meadow / Path" tables):

### Hills
- Back hill fill: `#9ed07a` → **`#b7d283`**. Back speckles: `#8ec060`/`#7ab050`/`#9ed070`
  → **`#8fbf5e` (>0.6, 3×2) / `#a5cd73` (>0.3, 2×2) / `#a5cd73` (else, 2×1)** — sparse,
  light-only. Keep 8% noise, 0.10/0.10, fade 0, 60 speckles.
- Front hill fill: `#7ec850` → **`#93cb5d`**. Front speckles: `#6ab040`/`#7ec850`/`#5a9a30`
  → **`#6fae40` (>0.6, 3×2) / `#87c45a` (>0.3, 2×2) / `#87c45a` (else, 2×1)**. Keep 50 marks,
  8% noise, 0.10/0.10.
- Haze: add `rgba(240,216,152,0.22)` strip at the bottom of the **back** hill band
  (30px deep, y150–180), clipped to `BACK_HILL_RECTS` — drawn after noise + speckles.
  Front hills: no haze (closer band, richer).
- Do **not** change: sky bands, sun, meadow base `#6ab04c`, path base `#d9b382`,
  grass tufts, noise alphas (step 6), the hill rects themselves (step 5).

### Meadow
- Base stays `#6ab04c`. Keep 5% noise at 0.06/0.06 and fadeTop at **25** — the fade
  (anti-grain) is step 6's job (25 → 40), not this step's.
- Add haze strip `rgba(240,216,152,0.28)` over y180–205, drawn last in `drawGroundBase`
  (after speckles). This is the only far→near lightness change for the ground plane.
- Speckles: keep **160** in the 4-color set `#5aa843`/`#7ec850`/`#4e8f3a`/`#8ed060`
  (weighting `#4e8f3a` toward y220+ is step 5, not here).
- Night hex table (Colors → Night): document as the *target look* for dawn/dusk only.
  The night tint (step 3) is the mechanism — day surfaces + `rgba(20,16,31,0.45·nightAlpha)`
  over y≥132. The tint does **not** reproduce the table's exact night hexes, so do **not**
  bake night hexes here; the guide's night table stays a *target* for the visual pass
  (step 9), and any visible mismatch is fixed then, not silently here.

### Path
- Base stays `#d9b382`. Dark stripe moves to the **near/bottom edge** of each rect
  (`ctx.fillRect(x, y + h - 4, w, 4)`, hex `#c9a06a` unchanged — last 4px), not the top
  2px. **Keep** 12% noise at 0.10/0.10, fade 0, 70 speckles (weighting is step 6).
- Add haze strip `rgba(240,216,152,0.22)` over y192–210, clipped to `PATH_RECTS`.
- Speckles: keep 3 bucketed colors (`#b88a5a`/`#e0c090`/`#c9a06a`); the `#e8cda0`
  foreground-half highlight is step 6. **Do not** change `PATH_RECTS` geometry yet
  (step 5).

### Explicitly not in this step
- Hills two-band restructure, grass distribution, meadow speckle weighting — step 5.
- Noise densities/fades, path speckle weighting, feature budgets, `#e8cda0` highlight — step 6.
- Night tint, windows, lamp glow — step 3.

**Acceptance:**
- Golden stats at `t=12` (and at dawn/dusk) shift — expected and recorded; no sun flicker,
  no star collapse, no stray/halo texels outside the surfaces.
- Visual shot at `t=12` (e.g. the verify-skill screenshot, or a `tools/screenshot.mjs`
  run after a `setTime(12)`) shows: lighter back hills, darker front hills,
  warm haze at the horizon band of the hills and over y180–205 and the path, dark stripe
  now at the bottom edge of each path segment.
- Unit tests green (no tests pin fill hexes — verify). Expected shift in stats only.

**Effort:** small (medium-sized text edits, zero logic). **Gate:** golden delta + visual
shot. **Tests:** `node --test test/*.test.mjs` (unchanged) — run as a sanity check.

---

## Step 3 — Night lighting: world tint + lamps/lanterns + house windows

**Files:** `world.js` (new `drawWorldNight(ctx, t)`), `world-scene.js` (new Graphics layer
+ call order), `features/shared.js` (new `nightAlpha(t)` helper), `features/lamp.js`,
`features/lantern.js`, `features/house.js`. No new files.

**What to change** (VISUAL-STYLE.md → Colors & palette → Night; → Visual effects &
consistency → Night lighting; → Shape language / effects table: Lamp/lantern + House rows):

### World tint (the mechanism)
- Add to `world.js`:
  ```js
  export function drawWorldNight(ctx, t) {
    const day = ...; // the same dayness(t) used by drawSky
    const nightAlpha = Math.max(0, Math.min(1, 1 - day));
    if (nightAlpha <= 0) return;
    ctx.fillStyle = `rgba(20,16,31,${0.45 * nightAlpha})`;
    ctx.fillRect(0, 132, CANVAS_W, WORLD_H - 132);
  }
  ```
  (Use the existing `dayness` helper — do not duplicate the formula. `WORLD_H`/`CANVAS_W`
  are already imported in `world.js`.)
- Never bake it in. Never fold it into `drawSky`. Never draw it after features.
- `world-scene.js`: add `this.night = this.add.graphics().setDepth(4);` (path stays depth
  3; **features graphics move from depth 4 → 5**, `setDepth(5)`) and, in `update()`, after
  the grass/path layers and before the feature draw: clear the night layer and call
  `drawWorldNight(makeGraphicsCtx(this.night), t)`.
- Result: hills/meadow/path/grass are tinted; sky, sun, stars and all feature bodies stay
  lit — a lantern-lit pool, exactly as the guide specifies.
- Night haze (the guide's night depth rule): in the same `drawWorldNight`, after the tint
  fill, paint the far-ground band (≈ y180–205, the same far-meadow zone) with
  `rgba(69,58,90, ${0.35 * nightAlpha})`. This is what pulls the far surfaces toward the
  night-horizon `#453a5a` at dusk (the guide's night rule); foreground stays darker/richer.
  Bakes stay static — no re-bake, no per-frame noise, features untouched.

### Lamps / lanterns — glow at night only
- `features/lamp.js`, `features/lantern.js`: every warm-light alpha currently drawn
  at full day brightness (`glow` 0.6 + sin(t*3)*0.25, halos at 0.15/0.30/0.50 × glow).
  Multiply all lamp alphas by `nightAlpha(t)` (from `features/shared.js`). Keep the same
  stepped halo + core structure, the same 3 frequencies (`sin(t*3)` breathing, amplitude
  ±0.25, step size unchanged) — only the day/night scaling is new.
- Day (`nightAlpha≈0`): the lamp reads as a dark silhouette (post + head only, no warm
  light). Night: halo + breathing + core, exactly as staged today.
- Add `nightAlpha(t)` to `features/shared.js` — same sun cycle formula as the world's
  `dayness` (125 s, `(t * 0.008) % 1`), returning `clamp(1 - day, 0, 1)`. Reuse it from
  the scene if anything else needs it.

### House windows — lit at night only
- `features/house.js`: draw the warm window glow `#ffe08a` over the window band, using the
  **same guard region as the wall-speckle pass** (cols 4–5 and 12–13, rows 9–10; ×2 →
  pixels x+8..11 and x+24..27, y+18..21), gated on `nightAlpha(t) > 0` (recommend threshold
  ~0.35). The actual `w` cells in the sprite are cols 4 and 12 (one cell wide each) — keep
  the glow inside the guard region, never wider; do not paint col 5/13's wall pixels if
  you can tell them apart (the guard is the safe ceiling). Window glow is the only surface
  allowed to carry `#ffe08a`; daytime windows stay `#ffe08a`-less (the sprite already
  paints the window cells pale yellow — those stay; do **not** repaint them at day). Do not
  repaint the door.
- Signature change: `draw(ctx, feature, t)` now receives `t` (the registry already passes
  it; house.js currently ignores the third argument). Every call site passes `t`, so no
  optional-`t` guard is needed.
- No new files; no bake changes; no noise changes.

**Acceptance:**
- Dawn/dusk shots show: darkened ground plane (hills, meadow, path, grass), clear lit
  features (npc, bird, etc. visible and warm), lantern/lamp halos prominent, house windows
  lit. Noon shot unchanged in kind (lamps dark, no window glow, tint absent).
- Golden stats shift at every clock — expected and recorded: dawn/dusk dramatically
  (tint + haze + full lamp glow); `t=62.5`/noon slightly (lamps go dark — the day look,
  no regression beyond the intended day/night scaling; no tint at noon); `t=12` (the
  golden clock, `nightAlpha≈0.70`) substantially. Sun still continuous, never flickers.
- Unit tests green (no existing test pins night colors).

**Effort:** medium (3 scene/fixture files + 3 feature files + one helper).
**Gate:** golden stats at dawn/noon/dusk + visual shots.
**Tests:** `node --test` (unchanged).

---

## Step 4 — Depth scale: `depthScale` + draw/bounds wiring

**Files:** `features/shared.js` (new `depthScale`), `features/index.js` (scaled bounds +
sky exemption), `graphics-ctx.js` (scale mode), `world.js` (`drawFeatures` wrapper +
feet-y sort), `test/features.test.mjs` (bounds tests updated).

**What to change** (VISUAL-STYLE.md → Composition, *Size attenuation — the canonical
formula*; → *Feature footprint vs bounds contract*; → *Layer order / rerank*):

1. `features/shared.js`: add
   ```js
   export function depthScale(feetY) {
     const t = Math.max(0, Math.min(1, (feetY - 180) / 90));
     return 0.85 + 0.35 * t;   // 0.85 at feet y=180, ~1.07 at y≈237, 1.20 at y=270
   }
   ```
2. `features/index.js`: keep the type registry as-is (the one place the feature-type list
   lives). Add a small `SKY_BORNE` set (`bird`, `cloud`) and export a `scaleForFeature`
   helper (or inline) — the one owner of the depth rule:
   - `feetY = bounds.y + bounds.h`; for sky-borne types returns 1;
     for ground types returns `depthScale(feetY)`.
   - `featureBounds(feature, t)` — **must return the scaled bounds**, same feet anchor:
     unscaled bounds → `feetX = x + w/2`, `feetY = y + h` → `newW = w*scale`, `newH = h*scale`,
     `newX = feetX - newW/2`, `newY = feetY - newH`, `w = newW`, `h = newH`.
   - Do **not** scale the static bakes (bakes are full-canvas).
3. `graphics-ctx.js`: extend `makeGraphicsCtx` with optional `{ scale, originX, originY }`:
   `fillRect(x, y, w, h)` maps to `fillRect(translateX + originX + (x - originX)*scale,
   originY + (y - originY)*scale, Math.round(w*scale), Math.round(h*scale))` — round the
   scaled widths/heights to ints (sub-pixel ban), and `Math.round` the resolved x/y
   too (the anchor keeps feet-y; height rounding floats the top edge by ≤1px). Keep the
   default (no scale) path byte-identical.
4. `world.js` → `drawFeatures`: accepts `opts.translateX`. For ground features, compute
   unscaled feet (`feetX = x + w/2`, `feetY = y + h`), build a per-feature
   `makeGraphicsCtx(gfx, { scale: depthScale(feetY), originX: feetX, originY: feetY,
   translateX: opts.translateX })`, then draw the feature. **Rerank:** split into `back`
   (sky-borne) and `ground` (rest); sort `ground` ascending by feetY (far → near) before
   drawing; draw sky first, then ground. This is the sort that makes nearer features paint
   over far ones.
   `world-scene.js`: simplify the call to
   `drawFeatures(makeGraphicsCtx(this.featureGraphics), worldState.features, t, { translateX:
   CONTENT_OFFSET_X })` — the scene no longer passes translateX to the shim (drawFeatures
   owns the translate).
5. Sky-borne features are never scaled and never sorted into the ground layer (clouds and
   birds stay behind all ground features — keep the current split).
Zero consumer files change: `tour.js` (spotlight), `game.js` (`featureAt`, `showFeatureCard`) and the debug panel all read `featureBounds()`, so scaling flows through automatically.

6. `test/features.test.mjs`: update the bounds tests —
   - static-types test: keep the "bounds equal size" idea, but now assert
     `featureBounds({type, x, y}, 0)` equals the **scaled** rect (`depthScale` math —
     import `depthScale` from `features/shared.js`, or compute expected values directly).
   - cat / butterfly / bird / cloud / npc / duck / snail bounds tests: assert the scaled
     bounds alongside (or instead of) the helper positions; the helper functions themselves
     are unchanged.

**Acceptance:**
- `node --test test/*.test.mjs` green.
- Golden stats at `t=12` shift (every feature is smaller/larger per its feet y — expected,
  recorded).
- Visual shot: horizon structures (houses/wells/trees/flags/lamps, feet y≈180) at ~0.85;
  near foreground features (snail feet y≈260 → ~1.16; flower/sunflower/duck feet y≈214–232
  → ~0.98–1.02); the wanderer drawn scaled at its feet-y (not yet walking — the walk itself is
  step 7); tour/card spotlight still tracks the sprite (±2px) — spot-check one moving feature
  mid-roam.
- No feature scaled above its lane expectation; no sky feature scaled.

**Effort:** large — every bounds consumer (tour, card, click hit-test) now depends on the
new contract. **Gate:** unit tests + golden stats + visual shot.

---

## Step 5 — Perspective fixes: hills · path · grass · meadow speckle weighting

**Files:** `world.js` (`BACK_HILL_RECTS`, `FRONT_HILL_RECTS`, `PATH_RECTS`, `drawHills`,
`drawGrassLayer`, `drawGroundBase` speckle loop). Adjacent to step 4 by design (same file).

**What to change** (VISUAL-STYLE.md → Composition → *Depth lanes*, *The perspective rule*,
*Hills*, *Path*, *Grass tufts*; → *Feature placement by lane*):

### Hills — two distinct bands, flush at y=180
- Restructure both rect sets so **every rect extends down to y=180** (`h = 180 - y`):
  no ragged mid-row dips, no rect below y=180, single clean horizon seam. The bands
  stay drawn back → front, both clipped by `clipToRects`.
- Back band (current `BACK_HILL_RECTS`): keep the x-ranges, **re-shape y-step so the
  steps are wider and gentler** (currently heights swing 8–48 — that's neither "gentler"
  nor uniform). Aim for a low, gradual ridge: e.g. y in the 150–170 band with
  heights in the 10–30px range. Back lighter (`#b7d283`, step 2).
- Front band (current `FRONT_HILL_RECTS`): same flush-at-180 foot, **higher peaks**
  (the current front band (y152–165) sits *below* the back band's crest (y132) — the
  guide's target silhouette is the opposite). Aim for the tallest front rect's top edge
  to be above the back band's crest (e.g. peak y≈145 or higher). Front richer
  (`#93cb5d`, step 2).
- Nothing else changes: no noise fade, no scaling, no new rects.
- This is a taste call: the exact y/heights are the implementer's, but the constraints
  above are the acceptance criteria — the reviewer sign-off requires the visual shot to
  show the front crest above the back crest and a clean y=180 seam.

### Path — widening, stripe, haze
- `PATH_RECTS`: x ≈ 232.5 / 225 / 215 / 205 for widths 65 / 80 / 100 / 120 (center 265,
  tolerance ±2px — **change only the first segment's x, 235 → 233**; the other three
  already conform). Widths already step ≥15px each (65→80→100→120 ✓). **Heights are NOT
  compliant today** (18→20 is only +2px; needs ≥8px per step, ending flush at y270). Re-tune
  (e.g. `h` = 7/15/23/33 — increments +8/+8/+10, with `y` = 192 / 199 / 214 / 237 — flush
  from y192 to y270) or any equivalent flush step, and re-verify the ≥8px rule against the
  result — do not trust the old numbers.
- Dark stripe already moved to the bottom edge in step 2; verify it still reads as the
  near edge. Haze already added in step 2; leave it.

### Grass tufts — y-distribution + density + path exclusion
- Distribution: `y = 190 + Math.pow(hash01(i, 7), 0.6) * 70` (concentrates near y≈260)
  instead of `190 + (i * 17) % 70`; 50 instances: expect ~12–15 in y190–220 and
  ~35–38 in y220–270. Heights are **band-driven**: 3px for tufts with `y < 220`, 4–5px
  for `y >= 220` (pick 4 vs 5 per tuft's own hash so neighbours don't look cloned);
  widths 2–3px as today.
- Exclude tufts whose footprint falls inside the path's x-span at their y (find the rect
  containing the tuft's y — segments are flush, never overlapping). Skip the tuft if its
  **actual** drawn footprint overlaps the span: the tuft draws up to three rects
  (`x + 0`, `x + width`, and when `n > 0.4` a third at `x + 2*width`, each `width` px wide,
  ±1px sway) — check `tuftX..tuftX + 3*width + 1` against `pathSpan.x..pathSpan.x + pathSpan.w`
  (canvas coords, i.e. `CONTENT_OFFSET_X + span`), skip if they overlap. Grass must never
  sit under the road; path draws at depth 3, grass at depth 2.
- Keep `#6ab04c`/`#5aa843` colors, sway `sin(t * 1.5 + i) * 1`, no scaling.
- Grass drawn in full-canvas coords (margins included) — exclusion math must use
  canvas coords (`CONTENT_OFFSET_X + span`).

### Meadow speckle weighting
- Keep the 160 speckles and the 4-color set (step 2) and the bucket order
  (>0.7 → `#5aa843` 3×2, >0.4 → `#7ec850` 2×2, >0.2 → `#4e8f3a` 2×1, else → `#8ed060`
  2×1). Bias speckle y toward y220+ (e.g. ~65% of marks in y220–270) and only allow the
  dark `#4e8f3a` bucket for speckles with `y >= 220` — for y < 220 the bucket remap must
  never land in `#4e8f3a` (e.g. scale `n` down or explicitly skip the branch). Light marks
  (`#8ed060`, `#5aa843`, `#7ec850`) stay spread across the band. Same deterministic
  `hash01(x, y)` bucketing — no random re-randomization.

**Acceptance:**
- Visual shot at `t=12`: back band lighter + gentler steps, front band richer + higher
  peaks (front crest above the back crest), single clean horizon line at y=180; path
  **centered** at x≈265 (first segment x 235→233; widths and total span 65→120 unchanged),
  haze band over y192–210, dark stripe at the bottom of each segment; grass sparse and small
  in y190–220, dense and rich near the bottom, zero tufts inside the path span.
- Golden stats shift (expected) — recorded; sun/stars still stable.
- Unit tests green (no test pins tuft distribution or rects).

**Effort:** medium. **Gate:** visual shot + golden delta.
**Tests:** `node --test` (unchanged).

---

## Step 6 — Noise/texture pass

**Files:** `world.js` (`getNoiseTexture` call sites, speckle loops, `bakeStaticPath`),
`features/` feature files (verify budgets; no changes expected). Adjacent to step 5.

**What to change** (VISUAL-STYLE.md → Textures, noise & grain; → Detail density; →
Feature speckle budgets):

### Bakes (surface)
- Hills: keep 8% density, fade 0 — **drop the white overlay 0.10 → 0.05** (the night
  "noise never brighter than the surface" rule; same for front hills — the dark overlay
  is covered by the bullet below).
- Meadow: keep 5% density, 0.06/0.06 — reduce white overlay 0.06 → **0.05**; **fadeTop
  25 → 40** (the fade is the anti-grain; never fade hills or path).
- Path: keep 12% density — **reduce white overlay 0.10 → 0.05**, dark stays 0.10; fade 0.
- Dark overlays (all three surfaces): keep the canonical values — 0.10 hills, 0.06 meadow,
  0.10 path. The guide's night line says "dark overlays strengthen"; do **not** turn that
  into a change — the runtime night tint darkens everything, the day look is guarded by the
  white-overlay drop, and night surface colors stay unbaked (the tint is the night
  mechanism).
- Nothing else may change: no new noise surfaces, no per-frame noise, no speckles on
  grass, no per-frame effect anywhere.

### Speckles (bakes)
- Path: keep 70 marks, but **weight ~70% to y220–270** (foreground half), widen
  foreground marks to 3px, and add **`#e8cda0`** highlight for the foreground half only
  (bucket for the lightest marks in the foreground region). Keep the 12% noise (white
  overlay now 0.05).
- Meadow: 160 marks with the y220+ weighting from step 5 (applied there; verify
  stays correct under the 0.05 white overlay).
- Hills: 60/50 marks, light-only far speckles (step 2). No changes beyond the overlay
  reduction.

### Feature texture budgets (verify, no new marks unless a budget is violated)
- House wall speckles: 12 ✓ — keep 2×1 marks; keep door/window guards.
- Garden: 20 ✓ — keep. Well: 16 ✓ (stone strip only). Tree/tree2: 14 ✓ (foliage rows
  only). Fountain: 10 ✓ (basin strip + 2 static spout marks). Rock: 10 ✓. Sign: 8 ✓.
- Bench/fence: 2–4 hand-placed ✓ (do **not** convert to `speckles()`).
- Pond: 2 inline ripple-coupled marks ✓ (keep as hand-placed, not `speckles()`).
- Small features (≤16px wide) — flower, sunflower, mushroom, lantern, butterfly, duck:
  0–6 inline marks ✓ (shade/highlight rects only, never `speckles()`).
- Sky features: 0 marks ✓ (bird/cloud flat + 1 shading stripe).
- Also verify — do not change unless a violation is found — the size-class contract
  (siblings share sizes: houses 38×38, wells 44×32, trees 32×30 / tree2 36×24, lamp 16×30,
  flag 16×28, flowers 10×14, sunflower 12×24, mushroom 12×10, snail 18×10, butterfly 12×5,
  duck 14×7, bush 24×14, cat 20×18, npc 18×26, pond 48×16, fountain 44×26, garden 48×16,
  rock 24×12, bench 28×16, fence 32×14, sign 28×20, lantern 14×22, bird 16×10, cloud 42×18)
  and the footprint contract (`size` matches the drawn art within ~2px/side, never padded).
- Do **not** add new textures to features, no `drawNoise` in feature files, no flicker,
  no per-frame randomness.

**Acceptance:**
- Golden stats shift only from the overlay reductions (small mean-RGB delta — expected).
- Visual shot at `t=12`: meadow no longer grainy near the horizon line; path reads
  heavier in the foreground half; hills read grainy but lighter; each feature body
  still carries its budget of marks.
- Unit tests green.

**Effort:** small–medium (mostly value swaps in a handful of call sites).
**Gate:** visual shot + golden delta. **Tests:** `node --test`.

---

## Step 7 — Movement fixes

**Files:** `features/shared.js` (`npcPosition` new walk model; `birdPosition` y-arc/clamp;
`duckPosition` y-bob; `butterflyPosition` rosette; `snailPosition` creep + body lean;
`catTail` unchanged), `features/npc.js` (legs + head bob + facing),
`features/snail.js` (body lean), `features/cat.js` (head bob), `features/fountain.js`
(gravity), `test/features.test.mjs` (helper/bounds tests).
Note: `bird.js` / `duck.js` / `butterfly.js` need **no** edits — they draw and bound from
the shared helpers, which is the point of the contract — only `shared.js` changes.

**What to change** (VISUAL-STYLE.md → Movement & animation; → *Per-feature movement rules*;
 → *Speed & amplitude table*; → Visual effects & consistency → per-feature effects table):

### NPC — walks, never hovers (the headline item)
- `npcPosition(feature, t)`: roam zone = `[max(0, feature.x - R), min(WORLD_W - 18, feature.x + R)]`
  (`R ≈ 60`, kept small so the NPC stays near its authored x). With the zone's lo/hi,
  `center = (lo + hi) / 2`, `R' = (hi - lo) / 2`.
- Position: sinusoid roam `x = center + R' * sin(k·t + feature.x)`, where
  `k = worldSpeed / R'` and `worldSpeed = targetScreenPxPerS ÷ depthScale(feetY)`.
  This is the smooth replacement for the current instant ping-pong: speed eases to 0
  at the roam bounds and back, facing flips naturally when `k·cos()` crosses 0.
  - **Never** a constant-velocity ping-pong or an instant 5→-5 reversal.
  - **Screen-space** speed: mid meadow 8–12 px/s (feet 190–230), near foreground 10–16 px/s
    (feet 225–270) per the guide's speed table; **world** speed = screen target ÷
    `depthScale(feetY)` (the formula in step 4). A pragmatic default: `R ≈ 60`, so
    `k ≈ worldSpeed / 60`.
  - **Feet y fixed** (`feature.y + 26`; feet must stay ≥ 180 — never cross the horizon).
    The sinusoid stays within the zone by construction (`x = center + R'·sin(...)`), so no
    extra clamping is needed; x is the only moving axis.
  - **Facing = direction** (sign of `dx/dt` = `sign(k·cos(k·t + feature.x))`): `facing: ±1`
    in the returned `{ x, y, facing }`.
- `npc.js`: legs alternate 1–2 px at ~2 steps/s (two-phase gait, not a constant-offset
  walk); body/head bob ±1–2 px at the same tempo, same phase (one shared clock:
  `legPhase = sin(gaitTempo · t + phaseOffset)`); facing flips the head 2px in the walking
  direction; shoes stay glued. Every animated value rounded.
- `npc.js` bounds: keep `{ x: pos.x, y: pos.y, w: 18, h: 26 }` — the registry scales it
  (step 4). Do not return a feet-height-adjusted h here — the registry does the scaling.
- Acceptance: the wanderer walks continuously; it never hovers in place; legs and body
  move in phase; facing tracks direction; feet never cross y=180.

### Bird — shallow arc, never below the horizon
- `birdPosition`: keep `x = (t * 30 + feature.x * 7) % (WORLD_W + 60) - 30` (30 px/s ✓).
  Change the y-arc from `sin(t * 2) * 4` to `sin(t * 4) * 3` (≤ ±3px, ~0.5–0.8 Hz, rounded)
  and clamp the final y to `[20, 90]` (never below y=100, never scaled).
- `bird.js` wing flap: unchanged (`sin(t * 12) > 0`, ~2 Hz sharp on/off ✓).

### Cloud — verify (no change expected)
- `cloudPosition`: drift 8 px/s, bob `sin(t * 0.7 + feature.x) * 2` — already matches the
  guide (8 px/s, ≤ ±2 px at ~0.7 rad/s). Confirm no side-to-side sway, never below y=60.
  No edit unless something is observably wrong.

### Duck — bob tied to pond ripple tempo
- `duckPosition`: wobble ±15 px at 0.8 rad/s ✓ keep; **y-bob** `sin(t * 2) * 1` → **`sin(t * 2) * 2`**
  (±1–2 px at the pond's ripple tempo, phase-synced) kept centered on `feature.y + 8`.
  Facing: `cos(t * 0.8) >= 0 ? 1 : -1` ✓ keep (matches dx/dt sign).

### Butterfly — wanders, never hovers
- `butterflyPosition`: rewrite to the guide's rosette:
  `x = feature.x + sin(t * 1.5) * 20 + sin(t * 0.7) * 6`
  `y = feature.y + sin(t * 2.3 + feature.x) * 8 + cos(t * 1.1) * 3`
  Total travel ≤ 30 px from the anchor (rosette amplitude 26 on x, 11 on y — check the
  diagonal, ~28px ✓), never above the horizon (feet y ≥ 225 by lane — never above y=180).
  **Guide-vs-formula inconsistency (accepted, do not silently fix):** the formula yields a
  peak speed of ~34–39 px/s, which exceeded the guide's earlier "peak speed ≤ ~15 px/s"
  line. Owner decision 2026-12-18: implement the formula as written (the authored target)
  and retire the ≤15 line (done — the guide now reads peak ~35). Do not retune the formula
  to hit 15 — that would silently change the rosette. 2-phase wing flutter ~2.4 Hz
  (`sin(t * 15) > 0` ✓ unchanged).
- `bounds`: antennae at `y - 2` ✓ unchanged.

### Snail — creeps, never bounces
- `snailPosition`: keep `3–6 px/s` (current 5 ✓), fixed y (near band, never climbs the
  path), but replace the ping-pong-with-instant-flip with the same sinusoid roam as the
  NPC — zone `[max(0, feature.x - R), min(WORLD_W - 18, feature.x + R)]`, R ≈ 30, `center =
  (lo + hi) / 2`, `R' = (hi - lo) / 2`, `x = center + R' * sin(k·t + feature.x)`,
  `k = worldSpeed / R'`. Facing = sign of `dx/dt` (`sign(k·cos(...))`).
- **Body lean:** ±1 px shell/body wobble at ~0.5 Hz (`sin(t * π)` family) — implemented in
  `snail.js` (body/shell drawn at `sx + lean`, `Math.round(Math.sin(t * Math.PI))`).
- `bounds`: `{ x: pos.x - 1, y: pos.y, w: 20, h: 10 }` — the ±1 px lean widens the drawn
  extent by 1 px on each side; keep the registry's scaling intact.

### Cat — tail wag + head bob (no positional drift)
- `catTail`: `sin(t * 2) * 3` ✓ keep.
- `cat.js`: **add head-bob** ±1 px at the same 2 rad/s tempo/phase as the tail
  (`headBob = Math.round(Math.sin(t * 2))`, applied to head/ears/eyes/nose; tail + body
  static). No x/y drift.
- `cat.js` bounds: compute live, matching the draw — ears at `headY - 2` (i.e.
  `feature.y - 2 + headBob`), tail tip at `feature.y + 19 + catTail(feature, t)`, so
  `h = (y + 19 + tail) − (y − 2 + headBob) = 21 + tail − headBob` (h ≈ 19–25, never a
  fixed 23). Note the current `{ x, y: y-2, w: 20, h: 23 }` is **1 px short of the tail tip**
  at tail=+3 (bottom should reach `y+22`) and does not track the head bob — update the
  bounds test accordingly. The ear/tail live-positions rule (guide: "Tail tip and ears in
  bounds() at live positions") is met by computing both from the live values.

### Fountain — particles fall with gravity
- `fountain.js`: `fallY = y - 6 + phase * phase * 18` (was `y - 6 + phase * 16`). Keep 8
  staggered 2×2 rects (`phase = (t * 3 + i * 0.7) % 1`), visible `phase < 0.85`, spread
  `(i - 3.5) * 4`, basin shimmer `sin(t * 4) * 2` — unchanged. Basin never animates.

### Verify — already conformant, no edits
- `flower.js`, `sunflower.js`: sway `sin(t * 2 + feature.x) * 1.5`, petal head only,
  stems/leaves static ✓
- `flag.js`: column wave `sin(t * 4 - col * 0.7) * 2` ✓ (amplitude 2, 4 rad/s, phase
  gradient 0.7/col, 7 columns — all per guide)
- `pond.js`: ripple bands + companion speckles, `sin(t * 2) * 2` and `+1.5` phase ✓
- `pond.js`/`cat.js`: no ripples on cat/duck — verified by code inspection
- `drawGrassLayer` (world.js): `sin(t * 1.5 + i) * 1` ✓ (distribution changed in step 5)
- Sun: `drawSun` — never touch (regression guard)

### Tests
- `test/features.test.mjs`: update npc / bird / duck / butterfly / snail / cat tests —
  bird body rect at helper pos ✓ still holds (bird draw coords unchanged); npc body rect
  no longer sits at exactly `pos.y + 8` — assert `pos.x + 4` x, `pos.y + 8 + bob` y (bob
  ±1–2 px, rounded), w 10, h 10; cat tail at helper pos ✓ still holds (tail drawing
  unchanged) — but the bounds test must now match the live-computed bounds (ears at
  `y-2+headBob`, bottom at `y+19+tail`). Update expected x-ranges / facing / y-clamps
  (npc roam zone, butterfly rosette, snail creep + lean bounds). Keep static-types and
  unknown-types tests. The scaled-bounds expectations from step 4 are additive.

**Acceptance:**
- `node --test test/*.test.mjs` green (including the updated tests).
- Golden stats at `t=12` shift (expected — motion changes frames).
- Visual shots at a couple of clocks: NPC walking (not hovering — x has moved across
  the frame), bird arcing, duck bobbing to the water tempo, butterfly rosette, snail
  creeping, cat with head bob, fountain with gravity-fall particles, flag waving,
  flowers swaying at the base.
- No "bob-in-place" anywhere: no NPC hovering, floating, or instant-reversal.
- NPC never crosses y=180; bird never below y=100; no sky feature scaled.

**Effort:** large. **Gate:** unit tests + golden stats + visual shot.

---

## Step 8 — UI consistency

**Files:** `style.css` (`.btn-primary` rule), `debug.js` (`setPanel`). Only files
touched: those two. (Optional one-line `game.js` edit if a gap is found — none expected.)

**What to change** (VISUAL-STYLE.md → Colors & palette → UI tokens; → UI & interactions →
*Interactions*; → *Accessibility & consistency*):

### `style.css` — primary button ink color
- `.btn-primary` rule: `color: #fff` → **`color: #2b2118`** (ink). Everything else on the
  rule stays (accent bg `#e8792e`, `3px` border `--panel-edge`, `0.12s` hover transition,
  `#c95d1c` hover background per spec — unchanged). This is the only contrast-floor fix
  the guide calls for (`#e8792e` + white ≈ 2.6:1 fails; ink on accent ≈ 11:1 passes).
- Affects all primary buttons: `#changelog-btn`, `#toast-tour`, `#tour-next`,
  `#debug-add` — consistent across the toolbar, toast, tour card and debug panel.
- Do **not** add anything else: no new accent colors, no third dark, no changes to
  `.btn-gold` / `.btn-dark` / `.btn-ghost` / `.btn-icon` / `.chip` / badges / borders.

### `debug.js` — `aria-pressed` mirror of the plant button
- `setPanel(open)`: `toggleBtn?.classList.toggle('active', open);` → add
  `toggleBtn?.setAttribute('aria-pressed', String(open));` (copy the `setPlantMode(on)`
  pattern in `game.js` — class toggle + attribute write, nothing else).
- `index.html` already ships `aria-pressed="false"` on `#debug-btn` — keep the attribute,
  just start pushing it from `setPanel` (all paths: click, backtick key, close/Escape).
- Double-check no other toggle lacks parity (`#plant-btn` already has it via
  `setPlantMode`; tour overlay `hidden` has no toggle button of its own; feature card is
  not a toggle).

**Acceptance:**
- `#changelog-btn` (and any other `.btn-primary`) reads ink-on-accent at rest; hover still
  `#c95d1c` (kept for contrast).
- Debug panel toggle flips `aria-pressed` on every path (backtick open/close, toolbar
  click, close button) — verify with the debug panel open/closed states.
- Unit tests unchanged; run `npm test` to confirm no regressions (this *is* the UI gate
  beyond visual).

**Effort:** small. **Gate:** `npm test` + visual shot (toolbar shows the debug button's
active state).

---

## Step 9 — Golden recapture · visual check · `npm test`

**Files:** none (verification only).

**What to do:**
1. Recapture the golden baseline from the final state of the tree: `t=12` (verify-skill
   expression) + dawn/noon/dusk stats via `tools/screenshot.mjs`. Record the numbers.
2. Eyeball all shots in `shots/` (dawn/noon/dusk + toast/tour states if available) — the
   world should be visibly consistent: warm late-afternoon feel, hills stepped, path
   widening, grass dense at the bottom, all features in their lanes, night tint at
   dawn/dusk, no flicker, no stray texels.
3. `npm test` — unit tests (`node --test test/*.test.mjs`) + e2e (`tools/test.mjs`).
4. Spot-check one `window.pixer.snapshot` at `t=12` for pixel-identity (the golden
   check's actual gate).

**Acceptance:**
- `npm test` green.
- The golden stats are recorded and stable across two consecutive captures of the same
  clock (no animation, no flicker).
- No feature is below the horizon line, outside its lane, or scaled out of its lane
  expectation.
- `shots/` populated; the world renders identically at the same clock every time.

**Effort:** small (verification). **Gate:** this step *is* the gate.

---

## Step 10 (apply — owner-approved 2026-12-18) — updates.json lane compliance

**Files:** `updates.json` (authoring only).

**What to check:** every feature's `y + size.h` (feet y) against the guide's lane table
(*Feature placement by lane*). The current updates.json does **not** comply:

| Feature | Current feet | Lane (per guide) | Verdict |
|---|---|---|---|
| house 40,142 | 180 | horizon 175–195 | ✓ |
| tree 380,150 | 180 | horizon 175–195 | ✓ |
| sign 130,180 | 200 | mid 190–230 | ✓ |
| fountain 350,185 | 211 | mid 190–230 | ✓ |
| lamp 100,150 | 180 | horizon 175–195 | ✓ |
| npc 160,185 | 211 | mid 190–230 | ✓ |
| bird 0,40 | — (y 40) | far sky (y 20–90) | ✓ |
| cloud 0,30 | — (y 30) | far sky (y 10–60) | ✓ |
| flower 400,200 | 214 | near 225–270 | ✗ (1-band short) |
| well 50,195 | 227 | horizon 175–195 | ✗ (far past) |
| garden 420,195 | 211 | mid 190–230 | ✓ |
| rock 100,220 | 232 | mid 190–230 | ✗ (+2) |
| tree2 430,156 | 180 | horizon 175–195 | ✓ |
| pond 330,225 | 241 | mid 190–230 | ✗ (past) |
| duck 330,225 | 232 | near 225–270 | ✓ |
| butterfly 400,190 | 195 | near 225–270 | ✗ (far short) |
| mushroom 60,230 | 240 | near 225–270 | ✓ |
| bush 140,210 | 224 | horizon 175–195 | ✗ (past) |
| cat 180,230 | 248 | near 225–270 (accepted — owner decision, guide table fixed to the same) | ✓ |
| flag 250,160 | 188 | horizon 175–195 | ✓ |
| sunflower 120,200 | 224 | near 225–270 | ✗ (1 px short) |
| snail 360,250 | 260 | near 225–270 | ✓ |
| fence 170,215 | 229 | mid 190–230 | ✓ |
| bench 100,215 | 231 | mid 190–230 | ✗ (+1) |
| lantern 120,200 | 222 | mid 190–230 | ✓ |

**Guide contradiction — resolved (owner decision 2026-12-18):** the cat is accepted as
**near** (feet ≥ 225). The style guide's lane table, size-class row and movement table now
read `cat` as near; the cat stays at x=180, feet 248 — no move needed. rock/bench/pond
(mid band, off by 1–2 px / 11 px) stay unmoved — report the numbers in the step 9 report.

**Fix (authoring only — no code), owner-approved:** move well and bush into the horizon band
(feet ≤ 195), flower/sunflower/butterfly into the near band (feet ≥ 225), checking overlap
against the full current layout (the well at x=50 sits next to the house at x=40 — pick a
free x in the horizon band, not just a y). rock/bench/pond stay in place with a report note.
Birds/clouds unchanged.

**Gate:** visual shot + the feature list in the debug panel. **Effort:** small.

---

## Step ordering & dependencies

```
1 (tool) → 2 (palette) → 3 (night) → 4 (depth scale) → 5 (perspective) → 6 (textures) → 7 (movement) → 8 (UI) → 9 (golden/tests) → 10 (optional)
```

- Step 1 must precede everything (every golden capture uses it).
- Step 2 must precede step 6 (palette before textures) and step 3 (palette before night).
- Step 4 must precede step 7 (movement speed is depth-scaled; NPC/duck/snail roam is
  depth-aware).
- Step 5 must precede step 6 (the meadow speckle weighting is step 5's; step 6 verifies
  it stays correct under the reduced white overlay). Steps 5 and 6 both touch `world.js`
  and stay adjacent.
- Step 8 is independent of steps 2–7 (overlapping only `style.css`/`debug.js` — none of
  the world-code steps touch those).
- Step 9 is last and gates the whole plan.

## Coverage checklist (guide → step)

Every style-guide section lands in a step; nothing is silently dropped:

| Guide section | Lands in |
|---|---|
| Sky bands, sun, stars — **no changes** (already conform; regression guard, step 7) | step 7 (verify only) |
| Colors & palette — hills / meadow / path | step 2 |
| Haze strips (hills, meadow, path) | step 2 |
| Night tint + night haze + lamp/lantern glow + house windows | step 3 |
| Night hex table (target look) | documented step 2, rechecked step 9 (not baked) |
| Depth scale — `depthScale` + draw/bounds wiring | step 4 |
| Perspective — hills restructure, path centering + heights, grass distribution/exclusion, meadow speckle weighting | step 5 |
| Noise / overlay / fadeTop + path speckle weighting + feature budgets + size-class verify | step 6 |
| Movement — NPC/bird/cloud/duck/butterfly/snail/cat/fountain + verification | step 7 |
| UI tokens — primary ink, aria-pressed parity | step 8 |
| Golden recapture + visual eyeball + `npm test` | step 9 |
| updates.json lane compliance (owner-approved) | step 10 |
