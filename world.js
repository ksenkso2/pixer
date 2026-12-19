// World rendering — pure scene drawing, no DOM access at module top level.
//
// Two rendering targets:
//   1. The one-time static bakes (bakeStaticBase / bakeStaticPath). The hills,
//      the ground, the noise textures and the speckles are all static, so they
//      are drawn once on a real canvas at boot and shown by the Phaser scene
//      as Image textures. Full Canvas 2D (clip, drawImage) is needed here.
//   2. Per-frame layers (drawSkyLayer / drawGrassLayer / drawFeatures), drawn
//      through a graphics-ctx shim over a Phaser Graphics object — the sky,
//      the sun, the swaying grass, and every feature.
//
// Layer order per frame, unchanged from the canvas world:
//   sky+sun → static base (hills + ground) → grass → static path → features

import { hash01 } from './noise.js';
import { WORLD_W, WORLD_H, CANVAS_W, CONTENT_OFFSET_X, DEVICE_SCALE, DEVICE_W, DEVICE_H } from './constants.js';
import { drawFeature, unscaledBounds, isSkyBorne } from './features/index.js';
import { depthScale } from './features/shared.js';

// The actual shapes of the hills and the path — noise and speckles are clipped
// to these, never to a bounding rectangle, so texture lands only on the surface.
const BACK_HILL_RECTS = [
  { x: 0,   y: 163, w: 90,  h: 17 },
  { x: 90,  y: 157, w: 80,  h: 23 },
  { x: 170, y: 162, w: 70,  h: 18 },
  { x: 240, y: 151, w: 90,  h: 29 },
  { x: 330, y: 159, w: 70,  h: 21 },
  { x: 400, y: 156, w: 80,  h: 24 },
];
const FRONT_HILL_RECTS = [
  { x: 0,   y: 170, w: 70,  h: 10 },
  { x: 70,  y: 164, w: 60,  h: 16 },
  { x: 130, y: 168, w: 80,  h: 12 },
  { x: 210, y: 158, w: 70,  h: 22 },
  { x: 280, y: 166, w: 60,  h: 14 },
  { x: 340, y: 146, w: 70,  h: 34 },
  { x: 410, y: 160, w: 70,  h: 20 },
];
const PATH_RECTS = [
  { x: 233, y: 192, w: 65, h: 7 },
  { x: 225, y: 199, w: 80, h: 15 },
  { x: 215, y: 214, w: 100, h: 23 },
  { x: 205, y: 237, w: 120, h: 33 },
];

// pre-rendered noise texture for a specific surface — drawn only on that surface
// fadeTop — the noise fades in from the top over this many pixels, so the far
// part of a surface doesn't look as grainy as the near part
const noiseTextures = {};
function getNoiseTexture(surface, y0, y1, density, lightColor, darkColor, fadeTop = 0, width = CANVAS_W) {
  const key = `${surface}-${width}-${y0}-${y1}-${density}-${fadeTop}`;
  if (noiseTextures[key]) return noiseTextures[key];
  const c = document.createElement('canvas');
  c.width = width;
  c.height = y1 - y0;
  const nctx = c.getContext('2d');
  for (let y = 0; y < y1 - y0; y++) {
    const fade = fadeTop > 0 ? Math.min(1, (y + 1) / fadeTop) : 1;
    for (let x = 0; x < width; x++) {
      const n = hash01(x, y + y0);
      if (n > 1 - density) {
        nctx.globalAlpha = fade;
        nctx.fillStyle = lightColor;
        nctx.fillRect(x, y, 1, 1);
      } else if (n < density) {
        nctx.globalAlpha = fade;
        nctx.fillStyle = darkColor;
        nctx.fillRect(x, y, 1, 1);
      }
    }
  }
  nctx.globalAlpha = 1;
  noiseTextures[key] = c;
  return c;
}

function drawNoise(ctx, surface, y0, y1, density, lightColor, darkColor, fadeTop = 0, width = CANVAS_W) {
  const tex = getNoiseTexture(surface, y0, y1, density, lightColor, darkColor, fadeTop, width);
  ctx.drawImage(tex, 0, y0);
}

function lerpColor(c1, c2, t) {
  const p = (c) => {
    const m = /^rgb\(\s*(\d+),\s*(\d+),\s*(\d+)\)$/.exec(c);
    if (m) return [Number(m[1]), Number(m[2]), Number(m[3])];
    return [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
  };
  const [r1, g1, b1] = p(c1);
  const [r2, g2, b2] = p(c2);
  const r = Math.round(r1 + (r2 - r1) * t);
  const g = Math.round(g1 + (g2 - g1) * t);
  const b = Math.round(b1 + (b2 - b1) * t);
  return `rgb(${r}, ${g}, ${b})`;
}

function dayness(t) {
  // 0 = dawn/dusk (horizon), 1 = noon
  const cycle = (t * 0.008) % 1;
  return Math.sin(cycle * Math.PI);
}

function clipToRects(ctx, rects) {
  ctx.save();
  ctx.beginPath();
  for (const { x, y, w, h } of rects) ctx.rect(x, y, w, h);
  ctx.clip();
}

function drawRects(ctx, rects) {
  for (const { x, y, w, h } of rects) ctx.fillRect(x, y, w, h);
}

// ── static bakes (one-time, real canvas 2D) ──

// Smooth hill silhouettes — sampled every 2 logical px (1 device px at 2x),
// so ridgelines roll instead of stair-stepping.
const backHillY = (x) => 162 + Math.sin(x * 0.021 + 1.3) * 6 + Math.sin(x * 0.047 + 0.4) * 3;
const frontHillY = (x) => 168 + Math.sin(x * 0.017 + 4.0) * 7 + Math.sin(x * 0.052 + 2.1) * 3.5;

// Crisp pixel hills: one opaque column per logical px (2 device px at 2x),
// so ridgelines roll in 1px steps with no strokes, gradients, or alpha.
function drawHill(ctx, yFn, topColor, bottomColor, rimColor, surface, seedX, light, dark) {
  for (let x = 0; x < CANVAS_W; x++) {
    const top = Math.round(yFn(x));
    // body in 2px depth bands — darker toward the base
    for (let y = top; y < 180; y += 2) {
      ctx.fillStyle = lerpColor(topColor, bottomColor, Math.min(1, (y - top) / 18));
      ctx.fillRect(x, y, 1, 2);
    }
    // 1px opaque rim light on the crest
    ctx.fillStyle = rimColor;
    ctx.fillRect(x, top, 1, 1);
  }
  // sparse texture inside the silhouette only (checked against the crest)
  for (let i = 0; i < 55; i++) {
    const x = (i * seedX + 5) % CANVAS_W;
    const y = Math.round(yFn(x)) + 2 + Math.floor(hash01(i, seedX) * 12);
    if (y >= 180) continue;
    ctx.fillStyle = hash01(x, y) > 0.5 ? dark : light;
    ctx.fillRect(x, y, hash01(i, 3) > 0.6 ? 2 : 1, 1);
  }
  void surface;
}

function drawHills(ctx) {
  // full canvas width, so ridgelines run edge to edge instead of cutting off
  // at the content safe-zone boundary
  drawHill(ctx, backHillY, '#a9cf7d', '#8fbf62', '#e6f5be', 'hills', 31, '#b7d283', '#7fb04e');
  drawHill(ctx, frontHillY, '#7ec850', '#5aa843', '#dcf5aa', 'hills-front', 41, '#8ed060', '#4e8f3a');
}

function drawGroundBase(ctx) {
  // vertical shading: hazy pale far meadow deepening to richer near grass
  for (let y = 180; y < 270; y += 3) {
    ctx.fillStyle = lerpColor('#8fca5f', '#4f9c38', Math.min(1, (y - 180) / 90));
    ctx.fillRect(0, y, CANVAS_W, 3);
  }
  drawNoise(ctx, 'ground', 180, 270, 0.04, 'rgba(255, 255, 255, 0.05)', 'rgba(0, 0, 0, 0.06)', 40, CANVAS_W);
  for (let i = 0; i < 120; i++) {
    const x = (i * 37 + 11) % CANVAS_W;
    const far = hash01(i, 7) >= 0.35; // 65% foreground
    const y = far ? 220 + Math.floor(hash01(i, 5) * 50) : 186 + Math.floor(hash01(i, 3) * 34);
    const n = hash01(x, y);
    if (n > 0.7) {
      ctx.fillStyle = '#5aa843';
      ctx.fillRect(x, y, 2, 1);
    } else if (n > 0.4) {
      ctx.fillStyle = '#7ec850';
      ctx.fillRect(x, y, 2, 1);
    } else if (n > 0.2 && y >= 220) {
      ctx.fillStyle = '#4e8f3a';
      ctx.fillRect(x, y, 1, 1);
    } else {
      ctx.fillStyle = '#8ed060';
      ctx.fillRect(x, y, 1, 1);
    }
  }
}

// Bake the hills and the meadow (everything static except the path and the
// grass) once, and hand the scene a canvas to show as an Image texture.
export function bakeStaticBase() {
  const c = document.createElement('canvas');
  c.width = DEVICE_W;
  c.height = DEVICE_H;
  const ctx = c.getContext('2d');
  ctx.scale(DEVICE_SCALE, DEVICE_SCALE);
  drawHills(ctx);
  drawGroundBase(ctx);
  return c;
}

// Bake the dirt path once — it sits above the grass, so it is a separate
// static texture from the ground.
export function bakeStaticPath() {
  const c = document.createElement('canvas');
  c.width = DEVICE_W;
  c.height = DEVICE_H;
  const ctx = c.getContext('2d');
  ctx.scale(DEVICE_SCALE, DEVICE_SCALE);
  ctx.save();
  ctx.translate(CONTENT_OFFSET_X, 0);
  // Dirt road on the perspective grid: straight edges through the vanishing
  // point (270, 180) — width ∝ (y-180), 16px at the top, 120px at the bottom.
  for (let y = 192; y < 270; y++) {
    const k = (y - 180) / 90;
    const width = Math.max(1, Math.round(120 * k));
    const left = 270 - Math.floor(width / 2);
    const right = left + width;
    ctx.fillStyle = lerpColor('#e0c090', '#c9a06a', Math.min(1, k));
    ctx.fillRect(left, y, width, 1);
    // worn center strip — centered on the path, same fraction of its width
    const half = width * 0.19;
    ctx.fillStyle = '#e4c48e';
    ctx.fillRect(Math.round(270 - half), y, Math.round(half * 2), 1);
    // dark edge pixels
    ctx.fillStyle = '#a87f4e';
    ctx.fillRect(left, y, 1, 1);
    ctx.fillRect(right - 1, y, 1, 1);
  }
  // sparse texture
  for (let i = 0; i < 55; i++) {
    const foreground = hash01(i, 11) < 0.7;
    const x = foreground ? 235 + Math.floor(hash01(i, 7) * 65) : 260 + Math.floor(hash01(i, 7) * 20);
    const y = foreground ? 220 + Math.floor(hash01(i, 9) * 50) : 194 + Math.floor(hash01(i, 13) * 26);
    ctx.fillStyle = hash01(x, y) > 0.6 ? '#b88a5a' : '#e8cda0';
    ctx.fillRect(x, y, 2, 1);
  }
  ctx.restore();
  return c;
}

// ── per-frame layers (via the graphics-ctx shim) ──

function drawSky(ctx, t) {
  // Stepped gradient: 12 opaque bands, no smooth interpolation.
  const day = dayness(t);
  for (let band = 0; band < 12; band++) {
    const k = band / 11;
    const dayColor = lerpColor('#4f9fd6', '#f0d898', Math.pow(k, 0.85));
    const nightColor = lerpColor('#14142e', '#453a5a', Math.pow(k, 0.85));
    ctx.fillStyle = lerpColor(nightColor, dayColor, day);
    ctx.fillRect(0, band * 15, CANVAS_W, 15);
  }
  // stars appear at night — varied sizes and brightness
  if (day < 0.4) {
    const alpha = (0.4 - day) / 0.4;
    const stars = [
      [30, 20, 2, 0.7], [90, 40, 1, 0.5], [150, 15, 2, 0.6], [210, 35, 1, 0.4], [260, 25, 2, 0.7], [320, 45, 1, 0.5], [380, 20, 2, 0.6], [430, 40, 1, 0.4], [60, 60, 2, 0.7], [180, 55, 1, 0.5], [340, 60, 2, 0.6], [450, 60, 1, 0.4],
      [45, 35, 1, 0.5], [120, 25, 2, 0.6], [200, 50, 1, 0.4], [280, 15, 2, 0.7], [360, 35, 1, 0.5], [410, 55, 2, 0.6], [15, 50, 1, 0.4], [230, 40, 2, 0.7], [300, 55, 1, 0.5], [400, 15, 2, 0.6],
    ];
    for (const [sx, sy, size, brightness] of stars) {
      ctx.fillStyle = `rgba(255, 255, 255, ${brightness * alpha})`;
      ctx.fillRect(sx, sy, size, size);
    }
  }
}

function drawSun(ctx, t) {
  // the sun travels an arc that dips below the horizon at both ends of the cycle —
  // it rises from behind the hills at the left and sets behind them at the right
  const cycle = (t * 0.008) % 1; // full cycle every 125 seconds
  const cx = Math.round(-30 + cycle * (CANVAS_W + 60));
  const cy = Math.round(185 - Math.sin(cycle * Math.PI) * 165);
  const day = dayness(t); // 0 at the horizon, 1 at noon
  // color like the real sun — deep orange at the horizon, bright warm white at noon
  const disc = day < 0.5
    ? lerpColor('#ff7a3c', '#ffc84d', day / 0.5)
    : lerpColor('#ffc84d', '#fff3b0', (day - 0.5) / 0.5);
  const spot = lerpColor('#d95f2e', '#e8a84a', day);
  const highlight = lerpColor('#ffb37a', '#fff7d0', day);
  // stepped glow rings — integer rows, low alpha so the core stays brightest
  for (const [r, alpha] of [[26, 0.10], [19, 0.16], [14, 0.22]]) {
    ctx.globalAlpha = alpha * (0.25 + day * 0.75);
    ctx.fillStyle = disc;
    for (let dy = -r; dy <= r; dy++) {
      const w = Math.round(2 * Math.sqrt(r * r - dy * dy));
      ctx.fillRect(Math.round(cx - w / 2), cy + dy, w, 1);
    }
  }
  ctx.globalAlpha = 1;
  // disc — proper stepped circle, 1px bands
  ctx.fillStyle = disc;
  const r = 10;
  for (let dy = -r; dy <= r; dy++) {
    const w = Math.round(2 * Math.sqrt(r * r - dy * dy));
    ctx.fillRect(Math.round(cx - w / 2), cy + dy, w, 1);
  }
  // disc texture — subtle darker spots, kept small so the disc reads clean
  ctx.fillStyle = spot;
  ctx.fillRect(cx - 4, cy - 2, 2, 2);
  ctx.fillRect(cx + 3, cy + 2, 2, 2);
  // disc highlight — upper-left arc
  ctx.fillStyle = highlight;
  ctx.fillRect(cx - 4, cy - 6, 4, 2);
  ctx.fillRect(cx - 5, cy - 4, 3, 2);
  ctx.fillRect(cx - 4, cy - 3, 2, 1);
}

// Debug perspective grid over the ground plane — horizon y=180, vanishing
// point at the canvas center. Longitudinal lines fan from the VP; transverse
// rows sit at depths Z = 7..2 (y = 180 + 90/Z), crowded near the horizon.
// Integer fillRect steps only — no AA, no alpha.
export function drawPerspectiveGrid(ctx) {
  const horizon = 180;
  const vpX = CANVAS_W / 2;
  const color = '#ff3fa4';
  const line = (x0, y0, x1, y1) => {
    const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
    for (let i = 0; i <= steps; i++) {
      ctx.fillRect(Math.round(x0 + ((x1 - x0) * i) / steps), Math.round(y0 + ((y1 - y0) * i) / steps), 1, 1);
    }
  };
  ctx.fillStyle = color;
  // horizon
  ctx.fillRect(0, horizon, CANVAS_W, 1);
  // longitudinals — every 27px across the bottom edge
  for (let bx = 0; bx < CANVAS_W; bx += 27) line(vpX, horizon, bx, WORLD_H);
  // transverses — depth rows at Z = 7..2 (y = 180 + 90/Z): crowded near
  // the horizon, spread toward the viewer, as on a real ground plane
  for (let z = 7; z >= 2; z--) {
    const y = Math.round(horizon + (WORLD_H - horizon) / z);
    line(0, y, CANVAS_W - 1, y);
  }
  // vanishing point marker
  ctx.fillStyle = '#ffe14d';
  ctx.fillRect(vpX - 2, horizon, 5, 1);
  ctx.fillRect(vpX, horizon, 1, 3);
}

export function drawSkyLayer(ctx, t) {
  drawSky(ctx, t);
  drawSun(ctx, t);
}

export function drawGrassLayer(ctx, t) {
  // 1px grass blades in 3-blade tufts — concentrated near the bottom, never on the path
  for (let i = 0; i < 60; i++) {
    const x = (i * 43 + 7) % CANVAS_W;
    const y = 190 + Math.pow(hash01(i, 7), 0.6) * 70; // y ∈ 190..260, ~65% below y=220
    const sway = Math.round(Math.sin(t * 1.5 + i));
    const n = hash01(x, Math.floor(y));
    const height = y < 220 ? 3 : (n > 0.5 ? 5 : 4);
    let span = null;
    for (const { x: px, y: py, w, h } of PATH_RECTS) {
      if (y >= py && y < py + h) { span = { x: CONTENT_OFFSET_X + px, w }; break; }
    }
    if (span && x < span.x + span.w + 2 && x + 3 > span.x) continue;
    ctx.fillStyle = n > 0.66 ? '#7ec850' : n > 0.33 ? '#5aa843' : '#4e8f3a';
    // center blade tallest, flank blades shorter; integer positions only
    ctx.fillRect(x + sway, y - height + 1, 1, height);
    ctx.fillRect(x - 1 + sway, y - height + 2, 1, height - 1);
    ctx.fillRect(x + 1 + sway, y - height + 2, 1, height - 1);
  }
}

// Orchestration of the per-frame feature draw. Pure — the scene supplies
// `prepare(feature, index, bounds, feet, scale)`, which owns the per-feature
// Graphics (clear / transform / return a shim backed by it). world.js owns the
// ordering and the feet/scale math; the scene owns the Graphics lifecycle.
export function drawFeatures(prepare, features, t) {
  const back = [];
  const ground = [];
  features.forEach((f, i) => (isSkyBorne(f) ? back : ground).push([f, i]));
  // Ground features sorted far → near (feet y ascending) so nearer ones paint over.
  ground.sort(([a], [b]) => {
    const ba = unscaledBounds(a, t);
    const bb = unscaledBounds(b, t);
    return (ba.y + ba.h) - (bb.y + bb.h);
  });
  for (const [f, i] of back) {
    const bounds = unscaledBounds(f, t);
    drawFeature(prepare(f, i, bounds, null, null), f, t);
  }
  for (const [f, i] of ground) {
    const bounds = unscaledBounds(f, t);
    const feetX = bounds.x + bounds.w / 2;
    const feetY = bounds.y + bounds.h;
    let depthOffset = 0;
    if (f.type === 'duck') {
      // The duck swims ON the pond — it must paint above the pond's surface,
      // even though its own feet-y sits above the pond's bottom edge.
      const pondEntry = ground.find(([g]) => g.type === 'pond');
      if (pondEntry) {
        const pb = unscaledBounds(pondEntry[0], t);
        depthOffset = Math.round(pb.y + pb.h) - Math.round(feetY) + 1;
      }
    }
    drawFeature(prepare(f, i, bounds, { feetX, feetY, depthOffset }, depthScale(feetY)), f, t);
  }
}

// World-night tint — painted between the path layer and the features layer.
// Not baked; pure per-frame overlay.
export function drawWorldNight(ctx, t) {
  const day = dayness(t);
  const nightAlpha = Math.max(0, Math.min(1, 1 - day));
  if (nightAlpha <= 0) return;
  // fade in from the sky so the tint has no hard horizontal edge
  for (let y = 128; y < WORLD_H; y += 2) {
    const fade = Math.min(1, Math.max(0, (y - 128) / 44));
    ctx.fillStyle = `rgba(20,16,31,${0.45 * nightAlpha * fade})`;
    ctx.fillRect(0, y, CANVAS_W, 2);
  }
  // Night haze over the far-ground band (same y180–205 far-meadow zone)
  ctx.fillStyle = `rgba(69,58,90,${0.35 * nightAlpha})`;
  ctx.fillRect(0, 180, CANVAS_W, 25);
}
