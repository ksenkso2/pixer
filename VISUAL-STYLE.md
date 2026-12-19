# Visual Style Guide — Pixer (archived 2D renderer)

> This guide documents the previous flat canvas artwork. The current game uses
> 3D models, world-space lighting and a perspective camera. See the [rendering
> overview](README.md#how-it-works) for the active implementation.

Single reference for the look and feel of Pixer, a living pixel-art world rendered
with Phaser 4 (`pixelArt: true`, `Phaser.AUTO`). Written for implementers and agents
who change the world — tuning a surface, adding a feature, moving an NPC, restyling
the chrome. Read top to bottom; nothing depends on external docs. Where the repo
currently differs from this guide, the difference is marked **current → target**
(proposed, not yet applied), never silently folded in.

One mental model: the world is a pure function of a single clock `t` (seconds, owned
by `time.js`). Everything — sky, sun, hills, meadow, path, grass, features, UI —
derives from `t`; a fixed `t` gives a pixel-identical image. Canvas 540×270
(`constants.js`), centered 480-wide content zone (`CONTENT_OFFSET_X = 30`); margins
are plain sky and grass, never decoration.

**How to use it:** change a value in the named file, then recapture the golden
baseline (see *Golden check* at the bottom). Change a shared concept once — the
relevant section names the one owner.

## The world in one breath

A warm, quiet, golden-hour village meadow — late-afternoon light, never noon glare
or neon. Six sky bands fade from blue to warm gold at the horizon; a sun arcs
behind the hills; two hill bands step down to a farm meadow streaked by a winding
path; foreground grass, flowers and a handful of agents give it life. Depth is
carried by **lightness, haze, size and position — never hue or temperature**: far =
lighter, hazier, smaller, higher; near = richer, larger, lower. The UI is a frame
around the world — same sun palette and night-indigo family, chunky borders, hard
offset shadows, `Press Start 2P` reserved for chrome text.

Two colors are not negotiable: sun orange `#e8792e` (world accent + UI accent) and
the night-sky indigo family (`#14101f`, `#1c1530`, `#0e0b18`). Everything else is
hierarchy under those two anchors.

---

## Colors & palette

Mood: late-afternoon warmth. The palette must never: add gradients outside the sun;
saturate pure colors that fight the 2px grid (#ff0000, #00ff00, pure #fff sky);
hue-shift a surface between far and near; put a UI color that collides with a world color.

### Sky (current, keep as-is)

Six stepped bands, drawn top→horizon every frame, lerped night→day by `dayness(t)`
(0 = horizon, 1 = noon) in `drawSky`:

| # | Horizon y | Day | Night |
|---|---|---|---|
| 0 | 0–30 | `#5ba8d8` | `#1a1a3e` |
| 1 | 30–60 | `#6eb8e0` | `#23234e` |
| 2 | 60–90 | `#8ec8e8` | `#2e2e5e` |
| 3 | 90–120 | `#b0d8e8` | `#38385e` |
| 4 | 120–150 | `#d8e8c0` | `#3e3a5e` |
| 5 | 150–180 | `#f0d898` | `#453a5a` |

Stars: white `rgba(255,255,255, brightness*alpha)`, brightness 0.4–0.7, sizes 1–2px,
only when `day < 0.4` (alpha `(0.4 - day) / 0.4`). **No moon** — it would compete with
the sun's arc.

### Sun (current, keep as-is)

`drawSun`: disc `#ff7a3c` → `#ffc84d` → `#fff3b0`; spot `#d95f2e` → `#e8a84a`;
highlight `#ffb37a` → `#fff7d0`; glow = stepped rings r=14/19/25 at alpha
0.18/0.10/0.05 × (0.25 + day×0.75). No sky-wide bloom.

### Hills (current → target)

Back hill `#b7d283`, front hill `#93cb5d`; both stay at **8% noise, 0.10/0.10
light/dark, fade 0**, 60/50 speckles (`drawHills`):

| Surface | Current | Target |
|---|---|---|
| Back hill fill | `#9ed07a` | `#b7d283` |
| Back speckles | `#8ec060` / `#7ab050` | `#a5cd73` / `#8fbf5e` |
| Front hill fill | `#7ec850` | `#93cb5d` |
| Front speckles | `#6ab040` / `#5a9a30` | `#87c45a` / `#6fae40` |

Noise alpha must never exceed 0.05 on foreground surfaces.

### Meadow (current → target)

`drawGroundBase`: keep base `#6ab04c`; add haze strip `rgba(240,216,152,0.28)` over
y180–205; keep 5% noise at 0.06/0.06; raise fadeTop from 25 to **40**; keep 160
speckles in the 4-color set `#5aa843` / `#7ec850` / `#4e8f3a` / `#8ed060`, weighting
the dark `#4e8f3a` toward y220+. Speckle structure: *Textures*.

### Path (current → target)

`bakeStaticPath` (`PATH_RECTS`): base `#d9b382` stays — the light/far value. The old
"darker border" comment was wrong: the far end is the light end, so the dark stripe
moves to the **near/bottom edge** (last 4px of each rect), hex `#c9a06a` unchanged.
Noise stays 12% at 0.10/0.10, fade 0. Speckles `#b88a5a` / `#e0c090` / `#c9a06a`; add
`#e8cda0` highlight for the foreground half only. Haze strip `rgba(240,216,152,0.22)`
over y192–210.

### Depth rule

Far surfaces read lighter and hazier toward the horizon; near surfaces read richer
and more saturated. Never hue or temperature.

- Far surfaces (back hills, path far end, far meadow, sky horizon): lightened
  8–14% and hazed toward horizon gold `#f0d898` — strip 30–40px deep, alpha 0.22–0.28.
- Near speckles darker and denser (`#4e8f3a`, `#b88a5a`); far speckles sparse and light-only.
- Grass tufts and features are foreground-only — never pale or thin near the horizon.
- Night: same rule, haze `rgba(69,58,90,0.35)`, far surfaces within ~15% of
  night-horizon `#453a5a`; night foreground stays the darkest green (`#566f54` meadow,
  `#5f7a56` front hills).

### Night (current: missing — the biggest gap)

Today the world does not darken — only sky bands and stars change. Add
`drawWorldNight(ctx, t)` in `world.js`, called by the scene **after the grass layer
and before features**: fill y≥132 with `rgba(20,16,31, 0.45 * nightAlpha)`,
`nightAlpha = clamp(1 - day, 0, 1)`. This darkens hills/meadow/path/grass without
touching the sky or the features (stay lit — a lantern-lit pool, which is the point).
Never bake it in; never fold it into `drawSky` (it gets painted over). Feature colors
are not day-lerped — saturated bodies pop at night, acceptable and intended.

Night hexes (mix day 55% toward `#453a5a` far; 30–35% near):

| Surface | Day | Night |
|---|---|---|
| Back hills | `#b7d283` | `#6d7e68` |
| Front hills | `#93cb5d` | `#5f7a56` |
| Meadow | `#6ab04c` | `#566f54` |
| Path base / stripe | `#d9b382` / `#c9a06a` | `#88706c` / `#806861` |
| Grass tufts | `#6ab04c` / `#5aa843` | `#566f54` / `#4a714d` |
| Speckles | 4-color set | mix 55% toward `#453a5a` |

### Feature palette anchors (current, keep; the audit surface)

| Anchor | Hexes | Status |
|---|---|---|
| Foliage greens | `#2c5c2a` dark, `#3e7c3a` base, `#5aa843` light, `#6ab04c` (tree2), stems `#3e7c3a`/`#5aa843`/`#2c5c2a` | keep |
| Wood browns | `#3a2a18` dark, `#5a3a22` dark-mid, `#6b4a2f` trunk, `#7a4a2e` mid, `#8a5a3a` light, `#9a6a4a` highlight, `#6e452c` dirt | keep |
| Skin / accent oranges | NPC skin `#f2c9a0`, body `#e8792e` + stripe `#c95a1a`, hair `#5a3a22`, eyes `#2b2118`, shoes `#1a1410`, duck/beak `#e8792e`, flag `#c96f4a`/`#e8956a` | keep — world's only saturated oranges; never for a background |
| Earthy stone | rocks `#8a8a8a`/`#6e6e6e`/`#a8a8a8`, well/fountain `#b8b0a4`/`#8a8278`/`#c8c0b4`/`#d0c8bc`/`#a09888`, lamp post `#4a4a5a`/`#3a3a4a` | keep |
| Water | `#6ec1e4` light, `#4aa8d8` mid, `#3a8ec8` deep, `#a8dff0` ripple, `#8ed4f0` speckle | keep; at night all lerp 50% toward `#23234e` |
| Light glow | lamp/lantern `rgba(255,224,138,…)` + `rgba(255,240,180,…)`, windows `#ffe08a` | keep — the only "lit at night" colors |
| Clouds | `rgba(255,255,255,0.92)` body, `rgba(220,220,230,0.6)` shade | keep; night: lerp 55% toward `#453a5a` |
| Flowers/petals | default `#ff7eb6` + highlight `#ffb8d0` + center `#ffd76a`/`#e8b84a`, `#ff9eb6` variant | keep |

The NPC, bird and duck `#e8792e` orange is the world's one warm accent — keep it only
on those feature types (and the UI accent), never on foliage, stone or water.

### UI tokens (current, keep; propose 2 changes)

Dark — `--night` `#14101f` (page bg) · `--panel` `#1c1530` · `--panel-2` `#241a38`
· `--panel-edge` `#0e0b18` (borders). Light — `--cream` `#fdf6e3` · `--cream-2`
`#f7ecd0` · `--cream-3` `#efe0b8`. Text — `--ink` `#2b2118` · `--ink-soft` `#5a4a3a`.
Accents — `--accent` `#e8792e` · `--accent-dark` `#c95d1c` · `--gold` `#ffd76a` ·
`--sky` `#5ba8d8` · `--shadow-block` `rgba(0,0,0,0.35)`. Scrollbars and page
background: keep — cream-thumb `#b09a6a`/`#8a6f4d`, dark-thumb `#3a2f52`, star dots
+ `rgba(0,0,0,0.45)` vignette. `.btn` bg `#fdf6e3`, hover `#fffdf4`, gold hover
`#ffe08a` — keep.

Proposed changes (do not add anything else):
- `.btn-primary` (`background: var(--accent); color: #fff`) fails contrast at small sizes — use `color: #2b2118` (ink, like `.btn-gold`).
- Keep one dark edge — `--panel-edge` `#0e0b18`; `#14101f` page bg and `#1c1530` panels are the only darks. Never add a third.

### Consistency rules

1. The UI inherits exactly two world anchors — the sun palette (`#e8792e` accent,
   `#ffd76a` gold, `#ffe08a` hover) and the night-sky indigo family. Never import
   world-scene greens, sky blues or meadow colors into the UI.
2. Text on dark panels: `rgba(253,246,227,…)` cream or `#fff`. On cream panels:
   `#2b2118` / `#5a4a3a`. No third text color anywhere.
3. The world palette never spills outside the canvas except through the two
   sanctioned anchors (1). No chrome uses `#5ba8d8`, `#6ab04c`, `#6ec1e4`.
4. Feature saturated colors (`#e8792e`, `#ff7eb6`, `#ffd76a`) are the only colors
   allowed to pop against the world; chrome uses none except through (1).
5. Contrast floor: cream on `#1c1530` ≈ 11:1; ink on cream ≈ 12:1; `#e8792e` with
   white text ≈ 2.6:1 (fails) — use ink on accent.

**Do not:** gradient fills on surfaces (stepped banding only); hue-shift surfaces far→near; a moon or second sky element; noise alpha above 0.05 on foregrounds; a third dark, or a UI color that collides with a world color.

---

## Composition, perspective & depth

Current state: a flat side-view plane — sky bands, hills, meadow and path at fixed
sizes, features drawn at `x/y` with no depth scaling. **The fix is not more haze —
it is a consistent depth stack: far = lighter + smaller + higher; near = richer +
larger + lower.** Depth is built from size, position and weight, never hue or
temperature.

### Depth lanes (far → near)

| Lane | Canvas y | Content x | Notes |
|---|---|---|---|
| Sky + sun | 0–180 | full width | `drawSky`, `drawSun` |
| Back hills | ~132–180 | content (0–480) | `BACK_HILL_RECTS`, `drawHills` |
| Front hills | ~152–180 | content | `FRONT_HILL_RECTS`, same function |
| Meadow | 180–270 | full width | `drawGroundBase` |
| Grass | 190–260 | full width | `drawGrassLayer` |
| Path | 192–270 | centered ~265 | `PATH_RECTS`, `bakeStaticPath` |
| Features | feet y ~140–270 | content (0–480) | `drawFeatures`, `features/index.js` |

- **Sky/sun** — zero perspective; a flat billboard (depths 0/1). Stars and clouds live here; neither scales. **Back hills** — farthest ground surface: lighter, hazier, gentler steps. **Front hills** — closer band, a touch richer. **Meadow** — the ground plane; haze at the top, speckle weighting toward y220+. **Path** — the strong depth cue: narrow at the horizon, widening toward the viewer. **Grass** — a foreground texture band; sparse/small at the top, dense/rich at the bottom. **Features** — the only agents; feet anchor to a lane and scale follows the lane; feet are the one thing that must sit exactly on the ground.

### The perspective rule

Sky = infinitely far (flat); horizon at y=180 = single clean seam; path widening
~65px at y192 to ~120px at y270, same center; features lower in the frame (larger
feet y) = closer, larger and fully lit — never hazed.

### Size attenuation — the canonical formula

```
feetY = bounds.y + bounds.h        // ground-contact line (bottom of sprite)
scale(feetY) = 0.85 + 0.35 * clamp((feetY - 180) / (270 - 180), 0, 1)
```
→ **0.85 at feet y=180** (horizon), **~1.07 at y≈237**, **1.20 at y=270**.
Sky-borne features (birds, clouds) are exempt — sky has no depth.

- **Owner:** new helper `depthScale(feetY)` in `features/shared.js`.
- **`drawFeatures`** (world.js) wraps each feature in translate/scale/translate around `(feetX, feetY)` — `graphics-ctx.js` needs a scale mode; today it only supports `translateX/translateY`.
- **`featureBounds`** (`features/index.js`) must return the scaled bounds, same anchor, or the tour spotlight, the card and click hit-testing miss the sprite by up to ~20%.
- Anchor at the **feet**, never center (a feature must stay planted); never scale the static bakes.

### Path

- `PATH_RECTS` (world.js). Straight-ish center: x ≈ 232.5 / 225 / 215 / 205 for widths 65 / 80 / 100 / 120 (center 265, tolerance ±2px); never drift off-center as it widens.
- Each segment wider by ≥ 15px and taller by ≥ 8px, steps crisp and straight.
- No curve in the centre — one heading, straight-ish.
- Haze strip `rgba(240,216,152,0.22)` over y192–210; dark `#c9a06a` stripe on the **near/bottom** edge of each rect (last 4px).
- Speckle density increases toward the foreground: of the 70 speckles in `bakeStaticPath`, weight ~70% to y220–270 and widen to 3px in the foreground half.

### Hills

Two distinct bands (`BACK_HILL_RECTS`, `FRONT_HILL_RECTS`), drawn back → front,
bottoms flush at y=180. Back lighter, front richer — lightness, not hue. The horizon
is a single clean line: no rect below y=180, no ragged mid-row dips. Back: wider,
gentler steps. Front: a touch richer, higher peaks, same flush-at-180 foot.
Speckle + noise only — never one ridge.

### Grass tufts

- Distribution concentrated toward the bottom: `y = 190 + Math.pow(n, 0.6) * 70` (concentrates near y≈260) instead of the current uniform `190 + i*17 % 70`.
- Count: ~12–15 tufts in y190–220, ~35–38 in y220–270 — sparse and small far, dense and rich near.
- Size: 3px tall at the top band, 4–5px near the bottom; colors unchanged (`#6ab04c`/`#5aa843`) — not a pale far set, just smaller and sparser.
- Exclude tufts whose footprint falls inside the path's x-span at their y — the path draws above the grass (depth 3 vs 2) and a tuft under the road is wasted.
- Tufts never scale with depth — decoration, not agents.

### Sky

No depth. Flat; six stepped bands stay as-is; the sun stays a billboard. Its arc
is the only far-depth cue (sets behind the hills). Stars never fade with y.

### Feature placement by lane

Feet-anchored. `x` in content coords (0–480), `y` = sprite top; the lane is set by `feetY = y + h`.

| Lane | feet y | Types |
|---|---|---|
| Far sky | — (sprite y 10–110) | bird, cloud |
| Horizon | 175–195 | house, tree, tree2, well, flag, lamp, bush |
| Mid meadow | 190–230 | fountain, garden, pond, sign, bench, fence, rock, lantern, npc |
| Near foreground | 225–270 | flower, sunflower, mushroom, snail, butterfly, duck, cat |

- Birds stay in y20–90 (`birdPosition`) — never below y=100, never scaled. Clouds stay in y10–60 (`cloudPosition`) — never below y=60, never scaled. Clouds drift at `t*8`; birds at `t*30` — distant things move slower. Keep that gap.
- NPC roams in x only, feet y fixed (`npcPosition`). Never crosses the horizon — feet ≥ 180.
- Snail crawls along the ground — x motion only, fixed y in the near band. Never climbs the path.
- Duck wades near the pond — x wobble ±15, fixed y; never wanders the foreground.
- Butterfly hovers within ~30px of its anchor plant — small x/y sway, never above the horizon.
- Flowers/sunflowers/mushrooms/cats — static, near band (feet y≥225).
- Houses/trees/wells/flags/lamps — horizon band (feet y175–195), scaled 0.85.
- Pond/fountain — mid meadow (feet y190–230), never drawn against a foreground feature.
- Lamps/lanterns — path edge, the night-light sources; never deep in the far meadow.

### Layer order

Canvas stack, far → near (`world-scene.js` depths 0–4), unchanged in order with two fixes:

1. **Sky + sun** (depth 0) — `drawSkyLayer`, unchanged.
2. **Static bake** (depth 1) — hills + meadow (`bakeStaticBase`), unchanged.
3. **Grass tufts** (depth 2) — `drawGrassLayer`, with tuft–path exclusion.
4. **Path** (depth 3) — `bakeStaticPath`, drawn above grass so the road stays clean.
5. **Features** (depth 4) — `drawFeatures`, with a **rerank**: sort ground features by feet y ascending per frame so nearer features paint over far ones. Clouds and birds stay behind all ground features.
6. **Night tint** — new `drawWorldNight` fills y≥132 after the grass layer, before features; features stay lit.

**Do not:** add depth cues to sky bands, sun, or stars; scale the static bakes; move a feature's authored size; push features past the y=180 horizon or above their lane; break the single clean seam; let the path drift off-center; fade hills or path noise; let tufts live under the path; scale sky-borne features.

---

## Shapes, sizes & detail

The world is a chunky pixel grid, not a smooth illustration: every surface and
every feature is built from 1px `fillRect` steps with zero antialiasing. Depth
comes from size/position/weight/lightness (see Composition); shape never carries
information the lightness/size channels already carry.

### Pixel grid

- Canvas 540×270; features live in the centered 480-wide content zone (`CONTENT_OFFSET_X = 30`).
- All world drawing is `fillRect` — rects, not paths, not arcs. Even the sun (the one deliberate curve) is 1px row bands with width from `sqrt(r² − dy²)` — a stepped circle (`drawSun`). Stars and glow are square 1–2px cells. No `arc` / `ellipse` / `roundRect` / gradients in the canvas.
- Bakes run on a real 2D canvas; per-frame layers run through the graphics-ctx shim over Phaser `Graphics` (`pixelArt`). Hard edges: no soft shadows, blur, or rounding.
- Sub-pixel motion is banned: every animated value is `Math.round`ed before the rect.
- Sprite art (`sprites.js`): character rows → palette lookup → integer scale. Every sprite is drawn at scale 2 today → even 2px cells. Keep scale 2; scale 1 reads as the wrong size class, 3 breaks the 2px grid. Raw-rect features use the 1px grid. Minimum detail mark: 2×1 or 2×2.

### Size classes

Reference sizes from each feature's `size` export; siblings share sizes.

| Class | Width × Height | Types |
|---|---|---|
| Sky (far, unscaled) | 42×18 / 16×10 | cloud, bird |
| Horizon structures | 36–44 × 24–38 | house 38×38, well 44×32, tree 32×30, tree2 36×24 |
| Horizon ornaments | 14–16 × 28–30 | flag 16×28, lamp 16×30, bush 24×14 |
| Mid meadow (wide) | 24–48 × 12–26 | fountain 44×26, pond 48×16, garden 48×16, rock 24×12, bench 28×16, fence 32×14 |
| Mid meadow (tall/person) | 14–28 × 18–26 | lantern 14×22, npc 18×26, cat 20×18, sign 28×20 |
| Near foreground | 10–18 × 5–24 | flower 10×14, sunflower 12×24, mushroom 12×10, snail 18×10, butterfly 12×5, duck 14×7 |

Ratio by class: structures 1.38:1–1.07:1; wide mounds/animals 1.6:1–3:1 (pond/garden 3:1, bush 1.71, fountain 1.69, fence 2.29, butterfly 2.40, duck 2.00, snail 1.80); ornaments, poles, stem plants 0.5:1–0.7:1 (lamp 0.53, flag 0.57, lantern 0.64, sunflower 0.50, npc 0.69, flower 0.71); sky widest (cloud 2.33, bird 1.60).

**Depth scaling** (see Composition): ground features scale with feet y via `depthScale(feetY)`, anchored at the feet. Only the draw/bounds scale may change — never the authored `size`, never the bakes. A new feature gets a new row in the table when a real class gap emerges — never a new scale rule.

### Feature footprint vs bounds contract

Each feature file exports `{ size: {w, h}, draw(ctx, feature, t), bounds? }`:

- `size` is the **declared footprint**, authoritative for the registry's default bounds (`featureBounds`, `features/index.js`). It is a hint, not a drawing command — it should match the drawn art within ~2px per side; never pad beyond the art.
- `bounds(feature, t)` is required when the drawn extent is not exactly `size` — animated positions, ears/tail/wing overhang, moving sprite. The registry calls it for the tour spotlight, hit-testing, the card; if bounds lies, those miss the sprite.
- Bounds must cover the **actual drawn pixels at every frame** — the cat's bounds (`y - 2` ears, `h 23` tail) and the butterfly's (`y - 2` antennae, `h 6`) are the pattern.
- Sprite types draw at scale 2, so drawn extent is `(spriteW * 2) × (spriteH * 2)`; declared sizes are a small padded allowance (house draws 36×38, `size` 38×38). All `size` values are even-pixel multiples where possible.

### Detail density

Detail lives on **feature bodies**, never baked surfaces.

| Surface / feature | Noise | Speckles / marks | Guidance |
|---|---|---|---|
| Hills (back/front) | 8% | 60 / 50 | far, sparse & light |
| Path | 12% | 70 | no per-rect decoration |
| Meadow | 5% (fadeTop 40) | 160 | darker marks toward y220+ |
| Grass tufts | — | ~50 instances | 3–5px tall, widths 2–3px, not scaled |
| Mid-size feature bodies | — | **8–20** det. speckles (2×1 or 3×2 marks) | 2–3 nested stepped bodies, ≤ 2 texture layers |
| Small features (≤16px) | — | **0–6** marks | inline highlight/shade rects only |
| Sky features | — | **0** | flat color + 1 shading stripe |

Rules: no per-pixel randomness in feature bodies — deterministic speckles
(`speckles()` in `features/shared.js`, fixed `hash01(sx, sy)` seeds, 2×1 rects,
light/dark pair) plus inline highlight/shade rects; ≤ 2–3 texture layers per body;
the same feature at the same position must look identical every frame — `hash01`,
not `Math.random`.

### Shape language — world

- Big shapes are **2–3 nested stepped rects**, never smooth: well (stepped stone + 16 speckles), fountain (stepped rim/spout + basin bands + water particles), bush (4 stacked steps + highlight accents), cloud (5 stepped rects + shade stripe), house (stepped sprite + wall speckles).
- **Rects not curves.** No `arc`, no rounding, no ellipses; the sun's stepped circle is the deliberate exception and is itself 1px row bands.
- Stepped grid ≥ 2px height per step for big shapes; smallest step 1–2px (ears, caps, highlights). Hard shadows only (1–2px darker rect at the base) — flat stepped alpha rects (sun glow rings, lamp/lantern glow), never soft blurs.
- Structures are square-to-wide, shrubs shrub-wide (bush 1.71:1), stem plants stem-tall (flower, sunflower), ornaments narrow-tall, sky widest. Never let the silhouette carry a depth cue the lightness/size channels already carry.

### Shape language — UI

See *UI & interactions* for the full rule set: chunky 3–4px `--panel-edge` borders
(2px for inputs, chips, badges, the spotlight frame); hard radius only (buttons/
inputs/sliders/panels/cards `border-radius: 0`, chips 4px, tour spotlight 2px,
notched `clip-path` with 7–8px diagonal corner cuts shared by `.tour-card` /
`.debug-panel` / `.feature-card` / `.changelog` / `.toast`); hard offset shadows;
buttons 0.72rem / 800 / uppercase / 0.06em letter-spacing / 3px border /
`border-radius: 0` / hard drop-shadow / press-down (`translate(3px, 3px)` + shadow
shrink); `.btn-small` 0.66rem, `.btn-ghost` 2px border transparent bg,
`.btn-primary` accent bg + border. Fonts: `Press Start 2P` for headings/badges/steps;
system stack for body. Animations: `steps(4–5)` easing only (`pop-in`, `toast-in`).

### Consistency rules

1. **Siblings share sizes** — all houses ≈38×38, all flowers 10×14, all lamps 16×30, all fountains 44×26.
2. **One draw path per feature** — `drawFeature` in `features/index.js` dispatches through the registry; never special-case a type in world.js. The feature-type list lives only in `features/index.js`.
3. **1px grid, 2px sprite cells** — never fractional-pixel edges; a rect at a fractional coordinate is a bug.
4. **Animated extents must be in `bounds`** — cat ears/tail, butterfly antennae, NPC bob, duck/snail overhang — at their live positions.
5. **New feature type**: export `size` + `draw` (+ `bounds` if animated or extent ≠ size), honor the 1px grid, deterministic `hash01` speckles, 8–20 texture marks (≤16px: 0–6), sit in a lane per Composition, register in `features/index.js`. No new scale rule — depth comes from `depthScale(feetY)`.

**Do not:** draw curves in the world; use sub-pixel rects; scale sprite cells below or above 2px; pad `size` beyond the art; put texture marks anywhere except feature bodies or the two world bakes.

---

## Textures, noise & grain

**Texture is static and deterministic** — never a per-frame effect. Nothing in the
world canvas may re-randomize. Texture must be legible as grain at a glance, not as scribble.

### The texture language

- **Deterministic static noise only.** `hash01(x, y)` in `noise.js`, shared by the bakes and the feature speckles. Never `Math.random`, never a per-frame hash.
- **Speckles = hash-chosen marks.** World bakes draw 2×1 / 2×2 / 3×2 rects at `(i * step) % area`. Feature bodies draw 2×1 rects via `speckles()`. Nothing else pretends to be grain.
- **No gradients in the world canvas.** Sun glow rings and sky bands are stepped rects; the only gradients in the project are the UI page background.
- **No soft rounded shadows.** World shadows are absent or flat stepped alpha rects; hard offset shadows live only in the chrome.
- **Bakes stay static.** Noise and speckles live in the two one-time bakes; per-frame layers stay free of texture loops.

### Noise & speckle strategy — canonical

| Surface | File / fn | Density | Alpha (light/dark) | fadeTop | Speckles |
|---|---|---|---|---|---|
| Back hills | `drawHills` | 8% | 0.10 / 0.10 | 0 | 60 |
| Front hills | `drawHills` | 8% | 0.10 / 0.10 | 0 | 50 |
| Meadow | `drawGroundBase` | 5% | 0.06 / 0.06 | 40 | 160 |
| Path | `bakeStaticPath` | 12% | 0.10 / 0.10 | 0 | 70 |
| Feature bodies | feature files | — | — | — | 8–20 inline (below) |

- Hills stay at **8%, fade 0** — far surfaces are just grainy enough.
- Meadow stays at **5%** — the fade is the anti-grain for the far meadow (alpha ramps 0 → full over fadeTop px). fadeTop is **40** (raised from 25). Never fade hills or path.
- Path stays at **12%, fade 0** — speckle weighting (~70% of the 70 marks toward y220–270, 3px in the foreground half), not noise, carries the gradient.
- Features carry **5–10% coverage as inline marks** (8–20 on bodies, 0–6 on ≤16px, 0 on sky-borne) — never a full-canvas noise texture; a feature never calls `drawNoise`. Grass tufts are decoration, not texture.

**Mechanism:** `getNoiseTexture(surface, y0, y1, density, lightColor, darkColor, fadeTop, width)` renders an offscreen canvas once per cache key (`${surface}-${width}-${y0}-${y1}-${density}-${fadeTop}`) and `drawNoise` draws it. Per pixel: `n = hash01(x, y + y0)`; `n > 1 - density` → light rect, `n < density` → dark rect, alpha = fade (ramps over fadeTop px at the top). Bakes clip via `clipToRects` — texture never leaks onto neighboring surfaces.

### Speckle rules

Counts scale with surface area, not position — a surface does not densify toward the viewer. 4-color sets, bucket-threshold rule: `> 0.7` darker/saturated → `> 0.4` mid → `> 0.2` light → else lightest, one size step per bucket (3×2, 2×2, 2×1, 2×1). The meadow is the reference: `#5aa843` → `#7ec850` → `#4e8f3a` → `#8ed060`. Hills and path today run a 3-bucket variant (hills `> 0.6`/`> 0.3`, path `> 0.7`/`> 0.4`) — acceptable, but buckets must span the range with ≥ 0.2 gaps.

**Feature speckles** — `speckles(ctx, x, y, count, areaW, areaH, stepX, stepY, light, dark, threshold = 0.5)` — 2×1 rects at `x + (i * stepX) % areaW`, `y + (i * stepY) % areaH`; `n > threshold` → dark, else light. Budgets:

| Feature | Marks | Notes |
|---|---|---|
| Garden | 20 | widest mid-size body; dirt-tone pair |
| Well | 16 | stone base strip only |
| Tree / tree2 | 14 | foliage rows only, never trunk |
| House | 12 inline | walls only, never door/window cols |
| Fountain | 10 | basin strip + 2 static spout marks |
| Rock | 10 | whole body |
| Sign | 8 | whole body |
| Bench / fence | 2–4 inline | hand-placed; not `speckles()` |
| Pond / water | 2 inline | ripple-coupled shimmer; not grain |
| Small ≤16px | 0–6 | inline shade/highlight rects only |
| Sky (bird, cloud) | 0 | flat color + 1 shading stripe |

House wall speckle skips (door/window guards): `features/house.js`. Tree foliage-only clip: `features/tree.js` (`foliageRows`). Inline 1–2px marks (pond, bench, fence, fountain spout, cat stripes): feature files (hand-placed).

**Separation:** marks must read as grain — at minimum **5–10% lighter/darker** than the surface they mark (meadow `#6ab04c` base vs `#7ec850`/`#5aa843`, path `#d9b382` base vs `#e0c090`/`#b88a5a`). ±2% is disguise; anything beyond ~15% becomes a stripe.

**Invariants:** identical look every frame; speckles clipped to their surface or hand-bounded to the body; nothing lands on a sibling surface. Hash-seeded speckles never animate; hand-placed shimmer marks (pond ripple, fountain's falling water) are *separate* animated effects, never mixed into the speckle pass.

### Gradients — only two sanctioned gradient-like textures, both stepped

1. **Sky banding** (`drawSky`) — 6 stepped bands, 30px each, day→night lerped per-band. The only place color transitions happen across a surface, and it is a step, never a ramp.
2. **Sun glow** (`drawSun`) — stepped alpha rings at r = 14/19/25, alpha 0.18/0.10/0.05 × (0.25 + day × 0.75), each ring a row of 2px-tall rects. No radial gradient, no bloom.

Everything else — hills, meadow, path, grass, feature bodies — is flat fill + static noise + speckles. A continuous gradient anywhere in the world canvas breaks the 2px-cell rhythm, smears the ±1 mean-RGB golden check, and reads as a different art style.

### Night

When the night tint ships (per Colors), the noise layers and speckles inherit the darkening for free. Noise must never be *brighter* than the surface it sits on at night: white overlays drop (0.10 → ≤0.05) or the tint closes the gap; dark overlays strengthen; speckles at night come from the night table (mix 55% toward `#453a5a` far, 30–35% near) — never from pure white, never brighter than the night horizon. Stars are the only white/bright elements allowed at night, and they live in the sky only. Features stay lit (lantern-lit pool) — no noise texture on feature bodies at all, so no night exception is needed.

### UI texture

Chrome texture is the two sanctioned exceptions, both on the *page background* — nowhere else:

- **Star dots** (`body` in style.css): 5 radial-gradients, each a 1–2px dot at ~0.18–0.35 alpha (white ×3, gold `rgba(255,215,106,0.35)`, sky `rgba(168,223,240,0.30)`), on a 208px tile, repeat. Keep exactly as-is.
- **Vignette** (`body`): one ellipse, transparent 52% → `rgba(0,0,0,0.45)` at 100%, at 50% 38%, no-repeat. Keep exactly as-is.
- **Hard offset shadows** on chrome (toast `6px 6px 0 rgba(0,0,0,0.4)` + soft gold halo; buttons `filter: drop-shadow(4px 4px 0 var(--btn-shadow))`; panels/toasts/tour/debug 6px 6px 0; feature card 5px 5px 0; press-down `translate(3px,3px)` + shadow shrink). Keep — no blur, no gradient, no inset shadows. The single narrow exception: the soft gold halo (`drop-shadow(0 0 9–10px rgba(255,215,106,0.25–0.5))`) on the celebratory elements (toast, tour card, active gold button) — never panels, chips or buttons.
- **Must NOT change:** no noise texture, no dot tile, no gradient, no inner shadow or glow inside panels, cards, chips, badges, buttons, inputs, sliders or the debug panel. Scrollbar thumbs (cream `#b09a6a`/`#8a6f4d`, dark `#3a2f52`) stay as-is.

**Do not:** re-randomize texture per frame; bake noise into per-frame layers; use `Math.random`; exceed 5% overlay alpha on foregrounds; add gradients to world surfaces; fade hills or path noise; skip the meadow fadeTop ramp; add a fourth speckle bucket to hills/path; put grain below the night tint; draw a soft shadow in the world.

---

## Movement & animation

**Objects move the way they actually move** — an NPC walks, a snail creeps, a cloud drifts, a bird flies; none hover or sway in place. Every animated feature is a pure function of the clock `t` owned by `time.js`; pause = frozen world, step = exactly 1/60 s, speed 0.1×–4× scales the clock only. No `performance.now()`, `Date.now()`, or `Math.random()` anywhere in the world. In-world motion is linear or sine/cosine, rounded to pixels (no springs, no beziers, no eased/blended motion); `dayness(t)` and the sun's arc stay cosine-family. Phases are seeded from `feature.x` / `feature.y` (or the instance index in `drawGrassLayer`), never a random source. Every animated value is `Math.round`ed before the rect.

**Draw and bounds share one helper.** Every moving feature computes its live position in a shared helper in `features/shared.js`, called from both `draw()` and `bounds()` — the tour spotlight, hit-testing and feature card must track the sprite exactly. (`birdPosition`, `cloudPosition`, `npcPosition`, `duckPosition`, `butterflyPosition`, `snailPosition`, `catTail`.)

### Depth consistency

- Sky features are exempt from depth scaling. Keep the gap: birds **30 px/s**, clouds **8 px/s** — distant things move slower.
- Ground features move in world x only (feet y fixed), and target screen-space speed scales with `depthScale(feetY)` (0.85 → ~1.07 → 1.20).
- **Hard bound: no moving ground feature exceeds ~20 px/s on screen** — far lane (feet y≈180) ≤ ~10 px/s; near lane (feet y≈260) ≤ ~16–18 px/s.

### Per-feature movement rules

- **Bird** — 30 px/s, left→right across the sky, continuous; straight track or shallow arc (≤ ±3 px, ~0.5–0.8 Hz sine, rounded). y stays y20–90 (never below y=100, never scaled; keep the track low, y≈55–90, below the sun's apex). Wings: stepped 2-phase flap (`sin(t * 12) > 0`), ~2 Hz, sharp on/off, no third state.
- **Cloud** — drifts left→right at 8 px/s, y stays y10–60 (never below y=60, never scaled). Subtle bob only: ≤ ±2 px at ~0.7 rad/s. Never sways side to side, never changes speed, never flaps.
- **NPC** — **walks**, never hovers. Travels in x: ~10–14 px/s near (feet 225–270, scaled by `depthScale`), ~8–10 px/s mid (feet 190–230). Feet y fixed; never crosses the horizon (feet ≥ 180); turns at roam bounds, walks a defined roam zone. **Facing = direction**: flip the body/head 2 px in the walking direction. **Legs two-phase gait** (legs alternate 1–2 px at ~2 steps/s) + **body bob matches the gait** (±1–2 px at the same tempo, same phase). **Gently turns**: ease speed to ~0 over ~0.5–1 s, flip facing, ease back — never a 5 → -5 px/s instant reversal, never a teleport.
- **Duck** — paddles: x wobble ±15 px across the pond at ~0.8 rad/s, y fixed. **y-bob tied to the water**: ±1–2 px at the pond's ripple tempo (`sin(t * 2) * 2` in `features/pond.js`), phase-synced. **Facing matches travel**: `facing` from the sign of `dx/dt` (`cos(t * 0.8) >= 0`). On a pond, the duck draws the same 1px ripple at the same tempo.
- **Butterfly** — **wanders**, never hovers: `x = sin(t * 1.5) * 20 + sin(t * 0.7) * 6`, `y = sin(t * 2.3 + feature.x) * 8 + cos(t * 1.1) * 3` — two-to-three incommensurate frequencies give a rosette, not a rectangle. Total travel ≤ 30 px from the anchor plant, never above the horizon. Peak speed ≈ 34–39 px/s as the authored formula yields (the earlier "≤ ~15 px/s" line was retired as unreconcilable — resolved per owner decision 2026-12-18, formula kept as authored); stepped 2-phase wing flutter ~2.4 Hz (`sin(t * 15) > 0`), sharp on/off. Never sits still in the box.
- **Snail** — **creeps forward continuously** at 3–6 px/s across a defined roam range. At roam bounds: ease to ~0 over ~0.5–1 s, flip facing, ease back — never a bounce. Fixed y in the near band (feet 225–270); x motion only; never climbs the path. Gentle body lean: ±1 px shell/body wobble at ~0.5 Hz.
- **Cat** — no positional drift — x and y fixed, feet anchored. Tail wag ±3 px at 2 rad/s (`sin(t * 2) * 3`, rounded) + head-bob ±1 px at the same tempo, both stepped, never eased. Tail tip and ears in `bounds()` at live positions.
- **Flag** — cloth **waves along segments**, not a uniform bob: 4–7 columns each shift by `round(sin(t * 4 - col * 0.7) * 2)` — phase gradient along the cloth (`col * 0.7`). Amplitude ≤ 2 px, tempo ~4 rad/s. Never one-piece uniform sway.
- **Fountain** — water **falls with gravity**: `fallY = y - 6 + phase * phase * 18` (replacing linear `phase * 16`), 8 staggered particles (`phase = (t * 3 + i * 0.7) % 1`), each a 2×2 rect, visible only while `phase < 0.85`. Basin shimmer (`sin(t * 4) * 2`) keeps its stepped ~0.6 Hz motion. Never animate the basin itself.
- **Flower / sunflower** — sway **around the base**: stem bottom and leaves static, petal head shifts ≤ ±2 px at ~2 rad/s (`sin(t * 2 + feature.x) * 1.5`, rounded), phase per-position so siblings don't move in unison. Never whole-body bob (never translate the stem).
- **Grass** — slow sway, low amplitude: ±1 px at ~1.5 rad/s (`sin(t * 1.5 + i) * 1`, rounded), per-tuft phase. Never a big lateral slide, never a whole-tuft hop, never scaled with depth.
- **Sun** — **arcs, stays whole, never flickers.** Disc + glow redraw every frame with a continuous `dayness(t)` lerp — no stepping, no alpha blinking, no split-frame drawing. The golden check is the regression gate. Cycle stays 125 s (`t * 0.008 % 1`), rising from behind the left hills, dipping below the horizon at both ends.
- **Stars / sky** — **no movement.** Bands are static rects; stars are static positions drawn only when `day < 0.4`, alpha `(0.4 - day) / 0.4` — never translated, never twinkling. No clouds in the sky-banding layer — clouds are features.

### Speed & amplitude table

| Lane / feature | Speed (px/s) | Amplitude | Frequency / tempo |
|---|---|---|---|
| Bird (far sky) | 30 (constant) | ±3 px arc | flap ~2 Hz (12 rad/s), 2-phase |
| Cloud (far sky) | 8 (constant) | ±2 px | 0.7 rad/s bob |
| NPC — mid meadow | 8–12 | ±1–2 px gait | 2 steps/s |
| NPC — near foreground | 10–16 | ±1–2 px | 2–3 steps/s |
| Duck (near, pond) | wobble ±15 px | y ±1–2 px | 0.8 rad/s wobble, 2 rad/s bob |
| Butterfly (near) | peak ~35 | rosette ≤ 30 px | 1.5 / 2.3 / 0.7 rad/s mix |
| Snail (near) | 3–6 | ±1 px lean | ~0.5 Hz |
| Cat (near) | none | tail ±3 px, head ±1 px | 2 rad/s |
| Flag (horizon) | none | ±2 px/column | 4 rad/s, 0.7 phase/col |
| Fountain (mid) | fall | ~16–18 px fall | 3 rad/s, staggered |
| Flower / sunflower (near) | none | ±1.5–2 px | 2 rad/s, per-position |
| Grass (edge) | none | ±1 px | 1.5 rad/s, per-tuft |
| Sun (sky) | ~4.8 (arc) | full width | 125 s cycle |
| Stars | none | fade only | — |

**What never happens:** no up-and-down "bob-in-place" for a walk / creep / drift / fly feature; no hover-in-place for the wanderer, snail, duck, butterfly; no positional x/y drift for cats, flags, fountains, flowers, stars, sky; no animation ignoring `depthScale`; no per-lane speed beyond the bound; no speed snaps or quantization; no eased/spring physics; no fractional-pixel draws; no `Math.random` / `Date.now()` / wall-clock.

**Do not:** add movement to stars; scale sky features; let a ground feature exceed ~20 px/s on screen; move in y (except the sanctioned petal-head sway); animate the basin or the sky; run a moving feature on a wall clock.

---

## UI & interactions

**Chrome matches the world** — same sun palette and night-indigo family, chunky borders, hard offset shadows, `Press Start 2P` reserved for chrome text. The canvas is drawn by Phaser; everything here is DOM/CSS over it, driven by derived state (updates, toast, changelog). Chrome motion is `steps(4–5)` only, driven by CSS — never by the canvas clock and never by `performance.now()`.

### The UI language

- **Chrome matches the world** — 3–4px `--panel-edge` borders (2px for chips, badges, inputs, spotlight), `clip-path` notched corners (7–8px cuts), hard offset shadows only (buttons `drop-shadow(4px 4px 0 var(--btn-shadow))`, chips `3px 3px 0`, toolbar 5px, feature card 5px, panels/toasts/tour/debug 6px), `border-radius: 0` except 4px chips and 2px spotlight.
- **Typography** — `Press Start 2P` for chrome text only (titles, badges, chips, step counters, toast title); system stack (`Segoe UI` / system-ui) for body copy. Cream-on-indigo on dark panels (`rgba(253,246,227,…)` or `#fff`); ink `#2b2118` / `#5a4a3a` on cream. Never a third text color.
- **Palette discipline** — two world anchors only (sun orange `#e8792e`, gold `#ffd76a`, cream-on-indigo); never import world-scene greens or sky blues into the UI (see Colors).

### Layout map

| Element | Role / size | Owner |
|---|---|---|
| `#game-container` + canvas | Edge-to-edge (`object-fit: cover`, `pixelated`); cursor `pointer`, `crosshair` in plant mode | `index.html` + style.css; renders via `world-scene.js` |
| `.toolbar` | `fixed top: 12px`, centered, `z-index: 7`, panel bg, 3px border, 5px 5px shadow + 2px cream ring, padding 8px 10px, flex wrap | `index.html` + style.css; handlers in `game.js` |
| toolbar cluster | `#world-age` chip (4px radius, tabular-nums, 3px shadow) · 2px `.toolbar-sep` · `#refresh-btn` (`.btn btn-small`, gold `↻`) · `#changelog-btn` (`.btn btn-primary`, `✦` + gold `#changelog-badge`) · `#plant-btn` (`.btn btn-gold`, `aria-pressed`) · `#debug-btn` (`.btn btn-ghost`) | `index.html` |
| `#changelog` aside | `fixed top: 74px right: 12px`, `width: min(420px, calc(100vw - 24px))`, `max-height: calc(100vh - 92px)`, `z-index: 20`, cream-2 bg, 3px border, notched 8px corners, 6px shadow, `pop-in 0.28s steps(5)`, flex column | `index.html` + style.css; `renderChangelog()` in `game.js` |
| `.feature-card` | `fixed`, `z-index: 35`, cream bg, 3px border, notched 7px corners, 5px shadow, `max-width: 250px`, `pop-in 0.2s steps(4)` | `index.html` + style.css; `showFeatureCard()` in `game.js` |
| `.toast` | fixed `bottom: 22px left: 22px`, `z-index: 30`, `max-width: 372px`, panel bg, 4px gold border, notched 7px corners, 6px shadow + soft halo, `toast-in 0.3s steps(5)`, `role="status" aria-live="polite"` | `index.html` + style.css; `checkToast()` / `hideToast()` in `game.js` |
| `#tour-overlay` | `fixed inset: 0`, `z-index: 40`. Spotlight — 3px gold border, radius 2px, `box-shadow: 0 0 0 9999px rgba(20,16,28,0.62)` + glow, `pointer-events: none`, positioned every frame. Card — `288px`, panel bg, 4px gold border, notched 7px corners, 6px shadow + halo, `pop-in 0.25s steps(5)`, `role="dialog" aria-modal="true"` | `index.html` + style.css; `startTour()` in `tour.js` |
| `#debug-panel` | `fixed top: 64px right: 14px`, `width: min(336px, calc(100vw - 28px))`, `max-height: calc(100vh - 90px)`, `z-index: 50`, panel bg, 3px border, notched 8px corners, 6px shadow, `pop-in 0.25s steps(5)`, flex column, `gap: 11px` | `index.html` + style.css; `initDebugPanel()` in `debug.js` |

Mobile (`@media max-width: 640px`): toolbar wraps tighter, divider hides; toast full-width; changelog and debug panel become full-screen sheets.

### Interactions

- **Click a feature → feature card.** Canvas click → `worldState.onPointerDown` (`game.js`) → `featureAt(x, y, t)` iterates `worldState.features` **in reverse** (front-most wins), `featureBounds(feature, t)` → viewport px. Hit → `showFeatureCard()`: `label` (or type) into `#feature-card-label`, `note` into `#feature-card-note`, card beside the feature (prefer right, fall back left, clamp to 8px margins, never cover the sprite). Miss → `hideFeatureCard()`. `#feature-card-close` closes it; a document click outside the card does too. The card is the **inspection** surface — distinct from toast and tour.
- **Toast → tour (bottom-left).** `checkToast()` (game.js): `unseenUpdates(updates)` → the badge on `#changelog-btn` shows the count (hidden at 0); if unseen, the toast shows the latest update's id (`#toast dataset.updateId`) with the CTA `see what's new` / `see what's new (n)`. `#toast-tour` → `tourUpdate(update)` → closes the changelog, `hideToast()`, `startTour(...)`. On `onDone`: `tourActive = false`, `markSeen(update.id)` (localStorage `pixer.lastSeen`), `checkToast()` re-checks, `renderChangelog()`. `#toast-dismiss` just hides the toast. The toast is the **invite** surface — gold border, `✦` icon, `role="status"`.
- **Plant mode.** `#plant-btn` toggles via `setPlantMode(on)`: `active` class, `aria-pressed`, `body.plant-mode`, hide any open feature card. While active, canvas clicks go to `spawnFlower(wx, wy)` instead of hit-testing: clamps `y` to `[185, WORLD_H - 14]`, `x` to `[0, WORLD_W - 10]`, picks a color from `FLOWER_COLORS`, pushes `{ type: 'flower', ..., updateId: 'spawned' }` (label `A flower you planted`) onto `spawnedFlowers` + `worldState.features` (in-memory only, preserved across refreshes). Esc exits — but not while typing in a field or while the tour overlay is open. Button while active: `.btn-gold.active` → brighter bg (`#ffe08a`) + larger shadow + soft glow; crosshair cursor.
- **Tour — spotlight + card.** `startTour()` (`tour.js`) — each step shows the feature's label/note, a gold step chip (`n / total`), and three actions: `#tour-skip` (`.btn btn-ghost`), `#tour-prev` (`.btn btn-dark`, disabled at index 0), `#tour-next` (`.btn btn-primary`, `next →` → `done ✓`). The spotlight is **positioned every frame** by a `requestAnimationFrame` loop: `featureBounds(feature, t)` at the live clock → content→canvas `CONTENT_OFFSET_X` conversion → viewport px, padded 6px and **clamped to the canvas rect**. The card is centered under the spotlight (falls above if no room below; clamped to the viewport). Keys: `Escape` → skip, `ArrowRight`/`Enter` → next, `ArrowLeft` → prev. Completion or skip → `close()` → `onDone`. The tour hides the toast but does not stack modals: the debug panel stays independent (z 50 > overlay 40).
- **Debug panel — time + objects.** `initDebugPanel({ api })` (`debug.js`) — open via the toolbar button, the backtick key (not while typing in a field), or `#debug-close`; `setPanel(open)` re-renders list and time display. **Time** — pause/resume, step (1/60 s), reset; speed slider (0.1×–4×, `step 0.1`); time number input + `set` button; display refreshes every 100 ms while open but never clobbers the field while typing in it. **Objects** — `#debug-obj-count` chip; `#debug-feature-list` of `.debug-feature-item` buttons (`type — label (x, y)`, monospace 0.66rem, 2px `#3a2f52` border; `.selected` → gold bg + ink text + 3px shadow; hover → `#2c2247`). Click toggles selection; arrow keys move the selected feature (`shift = ×10`) — **disabled while the tour is open or while typing in a field**. `#debug-delete` (`.btn btn-small`, disabled with no selection) deletes via `api.features.delete`; `#debug-add-type` (`<select>` from `featureTypes()`, the single registry) + two number inputs + `#debug-add` add a feature at x/y. Everything goes through `debug-api.js` (`createDebugApi`), exposed as `window.pixer` — scriptable via `agent-browser eval`. Edits are **in-memory only**; nothing here persists to `updates.json`.
- **Changelog — what's new.** `renderChangelog()` (game.js): newest first; `#changelog-footer` shows `N updates · M features`; empty state ("No updates yet…" + `npm run update` affordance). Each `.changelog-item` is a cream card (2px border, 3px shadow, no radius) with a `.date` (Press Start 2P 0.58rem, accent-dark), `h3` title (0.95rem), `p` description (0.8rem, ink-soft), a `.feat-count` (0.7rem uppercase), and a `.btn btn-dark btn-small` **tour** button calling `tourUpdate(update)` — the same entry point as the toast.
- **Refresh — the world grows.** `#refresh-btn` (plain `.btn btn-small`, cream) → `load()` re-fetches `updates.json` (or `?updates=`), re-derives `worldState.features` via `allFeatures(updates)` **preserving planted flowers** (`concat`), re-renders the world-age chip (`worldAgeDays`), the changelog, the toast/badge (`checkToast()`), and re-renders the debug panel. World age is a `.chip`: `world age: N days`.

### Interaction rules

**Hover** — lighten the background, never the border: cream → `#fffdf4`, gold → `#ffe08a`, accent → `#c95d1c`, dark → `#2e2447`, ghost → subtle tint, icon → subtle tint + ink glyph. Only the press and the `.active` state change the shadow.
**Press** — down-right shift `translate(3px, 3px)`, shadow dropping to `1px 1px 0` (`.btn:active`); icon buttons micro-press `translate(1px, 1px)`; ghosts do nothing on press (no shadow).
**Disabled** — `button:disabled` → `cursor: not-allowed` + `opacity: 0.55`. No disabled panels.
**Focus** — one global rule: `:focus-visible { outline: 3px solid var(--gold); outline-offset: 2px; }` — every control. No inset rings, no shadow rings.
**Motion** — `pop-in` 0.2–0.3s `steps(4–5)` (`translateY(12px) scale(0.97)` + fade) on cards/panels/tour card (changelog 0.28s, feature card 0.2s steps(4), tour card / debug panel 0.25s); `toast-in` 0.3s `steps(5)` (`translateY(20px)` + fade) on the toast; buttons transition `transform/filter 0.06s ease` + `background 0.12s ease`. The tour spotlight does **not** animate — it re-positions every frame (rAF), so it is positioned, never transitioned.
**Reduced motion** — `@media (prefers-reduced-motion: reduce)` zeroes every animation and transition (`0.01ms`, `1` iteration), collapsing pop-in/toast-in to an instant appear; the world still animates from the clock (`t` unaffected).

### Accessibility & consistency

- `[hidden] { display: none !important; }` is the single hide mechanism — feature card, toast, changelog, tour overlay, debug panel all use the `hidden` attribute; never `display: none` toggles.
- `role="application"` on `#game-container`, `role="toolbar"` + `aria-label="Game controls"` on the toolbar, `role="status"` + `aria-live="polite"` on the toast, `role="dialog" aria-modal="true"` on the tour card, `aria-label="Changelog"` on the aside, `aria-label` (`Close`, `Dismiss`) on icon `×`.
- `aria-pressed` on toggles: `#plant-btn` flips it on click (`String(on)`). **`#debug-btn` ships `aria-pressed="false"` in HTML but `debug.js` never flips it** — it toggles only the `.active` class; flip the attribute for parity (the plant button is the pattern to copy).
- Active toggles: `.active` class + `aria-pressed` (plant); the debug toggle uses only `.active`. Visible state must survive the panel's own `hidden` toggle.
- Text semantics: toast announces via `aria-live` polite; feature cards and the tour use labels/notes as `h3`/`p`, not live regions (the world is not live).
- The toast is the one chrome element that appears/disappears on its own — everything else is user-driven.
- Icon buttons are `.btn-icon` (30×30, transparent, `×`) with `aria-label`; the tour is fully keyboard-reachable (skip/back/next + Esc). Focus ring is the one sanctioned ring: no removal, no shadow duplicates.

### Typography detail (canonical)

| Surface | Font | Size |
|---|---|---|
| `.tour-card h3` / `.debug-panel` title | Press Start 2P | 0.78rem |
| `.tour-step` / `.toast-title` | Press Start 2P | 0.6–0.62rem |
| `.badge` | Press Start 2P | 0.5–0.6rem |
| `.chip` | Press Start 2P | 0.72rem (tabular-nums) |
| `.changelog-item .date` | Press Start 2P | 0.58rem (accent-dark) |
| `.changelog-item h3` / `p` | system | 0.95rem / 0.8rem (ink-soft) |
| `.changelog-item .feat-count` | system | 0.7rem (uppercase) |
| `.debug-feature-item` | monospace | 0.66rem |
| Body / system UI | `Segoe UI` / system-ui | 0.66–0.84rem |

**Do not:** import world colors or greens into the chrome; introduce a third text color; blur or gradient a shadow; add eased transitions to chrome; transition the tour spotlight; make chrome read the wall clock; let the toast stack with other surfaces; remove focus rings; use `display: none` toggles (use `hidden`).

---

## Visual effects & consistency

Read alongside *Textures* (static grain), *Movement* (the clock and per-feature touch), *UI* (chrome motion); do not redefine those here. The canvas is the world's one place where light, water and motion enter the frame — effects are the one exception to "baked once, static forever", and they are held to the same discipline the bakes get. Mood: sparse, stepped, and honest — never flicker, bloom or smear.

### The effects language

**Allowed in the world (stepped, 1px-grid, deterministic):** stepped glow rings — sun halo (r = 14/19/25), lamp/lantern halo (nested stepped alpha rects). Alpha-fade lighting — the night tint (`rgba(20,16,31, 0.45*nightAlpha)` over y≥132, after grass, before features — the spec in Colors) and the sky's own day→night lerp. Water particles — stepped 2×2 rects with an accelerating fall (gravity), staggered spawn. Ripples — semi-transparent shimmer bands drifting inside the water, stepped by `Math.round`. Sway — gentle, base-anchored, ±2px max, one per plant/tuft. A timer-free pulse — lamp/lantern glow breathing at `sin(t*3)`; deterministic sines, never per-frame noise.

**Banned in the world (and in feature bodies):** drop shadows / blurred shadows (hard offset shadows are UI-chrome only); soft gradients / continuous ramps; antialiasing (no `arc`/`ellipse`/`roundRect`/gradients; the only curve is the sun's stepped 1px disc); screen-space bloom (no glow stack, no vignette in the canvas, no sky-wide halo); per-frame flicker (no particle/alpha blinking on independent randoms, no hash-per-frame, no twinkle on stars, no random sparkle on water); motion-ignoring effects (no scaling, no rotation, no flicker tied to wall-clock or `Math.random`).

Allowed effects never stack two ways on the same sprite; one surface, one effect.

### The sun — the one thing that must never flicker

`drawSun` (world.js), a pure function of `t`:

- **Arc**: `cycle = (t * 0.008) % 1` (125 s), `cx = Math.round(-30 + cycle * (CANVAS_W + 60))`, `cy = Math.round(185 - sin(cycle * PI) * 165)`. Rises from behind the left hills, sets behind the right — never a fade-in/out, never a second arc.
- **Glow**: three stepped rings at r = 14/19/25, alpha 0.18/0.10/0.05 × `(0.25 + day * 0.75)`, each ring a row of 2px-height rects (width from `sqrt(r² − dy²)`). Scaled by dayness, never blinked.
- **Disc**: 1px row bands, diameter 20, width from `sqrt(r² − dy²)`; color lerped `#ff7a3c` → `#ffc84d` → `#fff3b0`.
- **Disc texture**: three darker spot rects (`#d95f2e` → `#e8a84a` lerp) + a highlight pair upper-left (`#ffb37a` → `#fff7d0`). Static shading marks, never animated.

**Prior bug — the flicker that must never come back.** The sun once flickered in and out; the fix was keeping the disc + glow a single continuous `dayness`-lerped draw every frame with no stepping, no alpha blinking, no split-frame redraw. A golden check at a fixed `t` is the regression gate. If any change makes the sun pop, blink or appear/disappear, it has gone backwards.

### Night lighting — tint, lamps, windows, stars

Order matters. The authoritative spec is in Colors — `drawWorldNight(ctx, t)` in `world.js`, after the grass layer and before features, filling y≥132 with `rgba(20,16,31, 0.45 * nightAlpha)`. Features stay lit (a lantern-lit pool — that is the point). Never baked in; never folded into `drawSky`.

- **Lamp / lantern glow** — the world's only per-feature night light. `lamp.js` / `lantern.js`: a stepped halo of three nested alpha rects (0.15 / 0.30 / 0.50, × `glow` breathing at `sin(t*3)`, amplitude ±0.25) + the lamp core (`rgba(255,224,138, glow)` + `rgba(255,240,180, glow*0.8)` inner spot). Stepped rects, never a radial gradient; the breathing is a slow sine, never per-frame noise. `rgba(255,224,138,…)` / `rgba(255,240,180,…)` are the only "lit at night" colors — daylit bodies never carry them.
- **Windows** — the sanctioned warm yellow `#ffe08a` is for windows only. A feature with a window carries a warm yellow glow at night, not at day; the window area must stay clipped to the window cells (house.js body-speckle pass already guards the door/window columns — the glow is the same guard region, painted over the same columns).
- **Stars** — static positions, sizes 1–2px, brightness 0.4–0.7 × `alpha = (0.4 - day) / 0.4`, only when `day < 0.4`. No twinkle, no independent sines, no y-fade. Stars are the only white/bright elements allowed at night, and only in the sky.
- **Moon** — never. It would compete with the sun's arc. No second celestial body, no crescent, no bright disc.
- **What stays lit** — features. The tint darkens hills/meadow/path/grass only; feature bodies are never tinted or day-lerped. Any surface the tint must not reach (feature bodies, lamp core, windows) is handled by the tint's `y>=132` bound + ordering, never by repainting.

### Water

**Fountain** (`fountain.js`):
- **Particles** — 8 staggered 2×2 rects, `phase = (t * 3 + i * 0.7) % 1`, `spread = (i - 3.5) * 4`, `fallX = x + 22 + spread * phase`, `fallY = y - 6 + phase * phase * 18` (gravity — the target; the phase and count stay either way), rects visible only while `phase < 0.85`. Stepped, rounded; never a continuous stream, never a flicker.
- **Basin speckles** — 10 marks from `speckles()` (`x + 2, y + 12, 10, 40, 6, 5, 3, '#d0c8bc', '#a09888'`) — stone texture, not a motion effect.
- **Basin shimmer** — two stepped bands inside the water (`sin(t * 4) * 2`, rounded) at `y + 11` and `y + 12` — a slow ~0.6 Hz shimmer, not a ripple or a waterfall. The basin itself never animates.

**Pond** (`pond.js`):
- **Ripple** — two shimmer bands inside the basin, `ripple = Math.round(sin(t * 2) * 2)` and `ripple2 = Math.round(sin(t * 2 + 1.5) * 2)`, drawn as 8×2 / 6×2 rects at `y + 6` / `y + 10`, with two companion 2×1 speckle marks shifted with each ripple. Semi-transparent light blue (`#a8dff0`), never white. ~2 rad/s, ±2px, rounded — never a ring expand/collapse, never an ellipse.
- No ripples fall on the cat or the duck — the duck's bob is phase-synced to the pond's ripple tempo (per Movement) but its body is not tinted by the ripple.

### Grass sway & flowers

- **Grass** (`drawGrassLayer`, world.js) — ±1px sway at ~1.5 rad/s, per-tuft phase (`sin(t * 1.5 + i) * 1`), rounded, 50 instances. Base-anchored, no hop, never scaled, never more than one sway axis.
- **Flower / sunflower** (`flower.js` / `sunflower.js`) — base-anchored sway of the petal head only: `sway = Math.round(sin(t * 2 + feature.x) * 1.5)`, ±1.5px at 2 rad/s, stems and leaves static. No whole-body bob, never the leaves move. Phase per-position so siblings never move in unison. **One sway per surface** — a plant never also carries a second motion.

### UI motion — chrome is not the world

Chrome motion is `steps()`-stepped and short-lived, driven by CSS, never by the canvas clock (see UI for the full rule set):

- **`pop-in`** — `translateY(12px) scale(0.97)` + fade to identity, `0.2s–0.3s`, `steps(4–5)`. On `.changelog` (0.28s steps(5)), `.feature-card` (0.2s steps(4)), `.tour-card` (0.25s steps(5)), `.debug-panel` (0.25s steps(5)). Never on body text, never on inputs.
- **`toast-in`** — `translateY(20px)` + fade, `0.3s`, `steps(5)`.
- **Tour spotlight** — `positioned`, never `transitioned`; re-positioned every frame by tour.js's rAF loop. No `transition` on it, ever.
- **Buttons** — hover: lighten background only, never border; `transition: transform 0.06s ease, filter 0.06s ease, background 0.12s ease`. Press: `translate(3px, 3px)` + shadow shrink to `1px 1px 0`. `.btn-gold.active` is the one exception — bigger shadow + soft glow.
- **Reduced motion** — global `prefers-reduced-motion` collapse to 0.01ms/1 iteration; the canvas keeps animating from `t`.

### Consistency rules (the checklist)

1. **Deterministic, pure-t.** No `Math.random`, no wall-clock reads; Phaser `update()` passes one `t` down. Same feature, same `t` → identical frame.
2. **1px grid.** Every animated value is `Math.round`ed before the rect or the style (except the sanctioned `translateY(12px) scale(0.97)` of `pop-in`, a chrome keyframe).
3. **One effect per surface is the norm** — two on the same body need a reason (fountain = particles + shimmer, both water-themed).
4. **No more than 3 effects per feature** — lamp/lantern: glow + breathing (one effect, two stages); fountain: particles + shimmer + speckles; pond: ripple + speckles. Anything else: resist.
5. **No two effects fight each other** — no flickering alpha on a swaying object; overlapping motion sources share phase (lamp core and halo both use the same `glow`).
6. **Effects never outlive their phase** — sun keeps a single continuous draw; stars never twinkle; ripples never bounce.
7. **Effects respect the grid** — no effect may draw outside `y>=132`, outside the feature footprint, or over a sibling surface.
8. **Effects are the exception to static bakes** — if an effect can be baked once it should be. Only genuinely animated layers (sun, water, stars, glow, sway) stay per-frame.

### Treatment per feature class

| Class | Effect | Where |
|---|---|---|
| Sun (sky) | Stepped glow rings + stepped disc (never flicker) | world.js → `drawSun` |
| Stars (sky) | Alpha-fade by day; no movement | world.js → `drawSky` |
| Cloud (sky) | None — flat fill + shading stripe; drift only | features/cloud.js |
| Bird (sky) | None — wing-flap via movement, not an effect | features/bird.js |
| Lamp / lantern (horizon/mid) | Stepped glow halo + breathing alpha | features/lamp.js, features/lantern.js |
| House (horizon) | None today; night window `#ffe08a` glow is the sanctioned target | features/house.js |
| Fountain (mid) | Stepped particles + basin shimmer + speckle texture | features/fountain.js |
| Pond (mid) | Stepped ripple bands + companion speckles | features/pond.js |
| Flower / sunflower (near) | Base-anchored sway (petal head only) | features/flower.js, features/sunflower.js |
| Cat (near) | Tail wag ±3px (movement, not effect) | features/cat.js |
| Flag (horizon) | Column wave along cloth (movement) | features/flag.js |
| Grass tufts (edge) | ±1px sway, base-anchored | world.js → `drawGrassLayer` |
| NPC / duck / butterfly / snail (moving) | Movement only — no extra effect | features/*.js |
| Night (world) | `rgba(20,16,31, 0.45*nightAlpha)` tint over y≥132, features untouched | world.js → `drawWorldNight` (per Colors, not yet wired) |

**Do not:** animate stars, bake effects per-frame, stack two effects on one sprite without a shared purpose, flicker the sun, add a moon, or paint a soft shadow in the world.

---

## How to change the palette / texture / movement

Intent → owner. Values marked **target** are proposed (see the section notes).

| Intent | File / function |
|---|---|
| Retune a sky band | `drawSky` bands array in world.js (6 `day`/`night` pairs) |
| Retune the sun | `drawSun` lerp stops + glow alphas/r in world.js |
| Retune hills / meadow / path | fill hexes + noise params + speckles in `drawHills` / `drawGroundBase` / `bakeStaticPath` (world.js) |
| Retune grass tufts | `drawGrassLayer` fill hexes and heights (world.js) |
| Night tint (target) | new `drawWorldNight` + night-hex table in world.js (see Colors) |
| Feature accents | NPC/bird/duck `#e8792e`, flower/butterfly `#ff7eb6`, sunflower `#ffd76a` — feature files |
| UI palette | `:root` tokens in style.css — accent/gold/cream are the only three to change for a full retune |
| Star palette | `drawSky` stars array — white `rgba`; change alpha/brightness only |
| Depth scale formula (target) | `features/shared.js` → `depthScale()` (see Composition) |
| Feature scale + bounds | `features/index.js` → `drawFeature`, `featureBounds`; wrapper in world.js → `drawFeatures` |
| Path center / widths / haze / stripe / speckle weighting | world.js → `PATH_RECTS`, `bakeStaticPath` |
| Hills banding | world.js → `drawHills`, `BACK_HILL_RECTS` / `FRONT_HILL_RECTS` |
| Grass density / size | world.js → `drawGrassLayer` |
| Feature placement | `updates.json` (authoring), `features/*.js` (bounds) |
| Feature sort order | world.js → `drawFeatures` (feet-y sort) |
| Noise density / overlay alpha / fadeTop | `getNoiseTexture` / `drawNoise` (world.js) — hills/meadow/path call sites |
| Speckle counts / bucket thresholds / sizes / sets | `drawHills` / `drawGroundBase` / `bakeStaticPath` loops (world.js) |
| Meadow fadeTop (target) | `drawGroundBase` → `drawNoise(…, 40)` (world.js) |
| Feature speckle budget / threshold | `speckles()` (features/shared.js) + each feature file's count/pair choice |
| House wall speckle skips | `features/house.js` (door/window guards) |
| Tree foliage-only clip | `features/tree.js` (`foliageRows`) |
| Inline 1–2px marks | feature files (hand-placed, never `speckles()`) |
| Feature motion | `features/shared.js` — `birdPosition` / `cloudPosition` / `npcPosition` / `duckPosition` / `butterflyPosition` / `snailPosition` / `catTail`; plus `flag.js` / `fountain.js` / `flower.js` / `sunflower.js` / `pond.js` |
| Chrome tokens / radius / shadow | style.css (`:root`, `.btn*`, `.chip`, `.badge`, `.feature-card`, `.toast`, `.tour-card`, `.debug-panel`) |
| Chrome motion | style.css — `@keyframes pop-in`, `toast-in`, `.btn` transitions |
| Debug clock / panel | `time.js` (`getTime` / `setTime`); `debug.js`; `debug-api.js` (`createDebugApi`) |

---

## Golden check — verification

Every world draw is a pure function of `t`, so a fixed `t` gives a pixel-identical
picture. Before any palette, texture, or movement change, capture a baseline from an
unmodified checkout:

1. `agent-browser open http://localhost:4173/`
2. `agent-browser eval 'window.pixer.time.setTime(12)'` (freeze the world)
3. Evaluate the stats expression from the verify skill and compare against the baseline — **pixel count exact, mean RGB ±1**.

Any change to the knobs above is expected to shift the baseline — that is not a regression, it is the signal that the change landed; recapture the baseline after the change. If a change makes the sun pop, the stars flicker, or a feature drift, the baseline will say so — do not commit until the world at a fixed `t` is stable. Chrome does not affect the canvas, but `body.plant-mode` and the toast/changelog state do change interactive state — freeze the world and snapshot with the same DOM state.

Freeze before every screenshot, never trust a moving snapshot.
