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
import { WORLD_W, WORLD_H, CANVAS_W, CONTENT_OFFSET_X } from './constants.js';
import { drawFeature } from './features/index.js';

// The actual shapes of the hills and the path — noise and speckles are clipped
// to these, never to a bounding rectangle, so texture lands only on the surface.
const BACK_HILL_RECTS = [
  { x: 0, y: 150, w: 100, h: 30 },
  { x: 20, y: 140, w: 60, h: 10 },
  { x: 40, y: 132, w: 20, h: 8 },
  { x: 340, y: 148, w: 140, h: 32 },
  { x: 370, y: 140, w: 60, h: 8 },
  { x: 100, y: 156, w: 240, h: 24 },
];
const FRONT_HILL_RECTS = [
  { x: 0, y: 165, w: 120, h: 15 },
  { x: 30, y: 155, w: 60, h: 10 },
  { x: 280, y: 160, w: 200, h: 20 },
  { x: 320, y: 152, w: 80, h: 8 },
];
const PATH_RECTS = [
  { x: 235, y: 192, w: 65, h: 10 },
  { x: 225, y: 202, w: 80, h: 18 },
  { x: 215, y: 220, w: 100, h: 20 },
  { x: 205, y: 240, w: 120, h: 30 },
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
  const p = (hex) => [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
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

function drawHills(ctx) {
  // the hills are drawn in the content region (centered in the canvas) — the
  // empty margins show plain sky and grass.
  ctx.save();
  ctx.translate(CONTENT_OFFSET_X, 0);
  // back hill — stepped
  ctx.fillStyle = '#9ed07a';
  drawRects(ctx, BACK_HILL_RECTS);
  // per-surface noise on the hills
  clipToRects(ctx, BACK_HILL_RECTS);
  drawNoise(ctx, 'hills', 130, 180, 0.08, 'rgba(255, 255, 255, 0.10)', 'rgba(0, 0, 0, 0.10)', 0, WORLD_W);
  ctx.restore();
  // back hill speckles — varied sizes and colors, only on the hills
  clipToRects(ctx, BACK_HILL_RECTS);
  for (let i = 0; i < 60; i++) {
    const x = (i * 31 + 5) % WORLD_W;
    const y = 132 + (i * 11) % 48;
    const n = hash01(x, y);
    if (n > 0.6) {
      ctx.fillStyle = '#8ec060';
      ctx.fillRect(x, y, 3, 2);
    } else if (n > 0.3) {
      ctx.fillStyle = '#7ab050';
      ctx.fillRect(x, y, 2, 2);
    } else {
      ctx.fillStyle = '#9ed070';
      ctx.fillRect(x, y, 2, 1);
    }
  }
  ctx.restore();

  // front hill — stepped
  ctx.fillStyle = '#7ec850';
  drawRects(ctx, FRONT_HILL_RECTS);
  // per-surface noise on the front hills
  clipToRects(ctx, FRONT_HILL_RECTS);
  drawNoise(ctx, 'hills-front', 150, 180, 0.08, 'rgba(255, 255, 255, 0.10)', 'rgba(0, 0, 0, 0.10)', 0, WORLD_W);
  ctx.restore();
  // front hill speckles — varied sizes and colors, only on the hills
  clipToRects(ctx, FRONT_HILL_RECTS);
  for (let i = 0; i < 50; i++) {
    const x = (i * 41 + 3) % WORLD_W;
    const y = 152 + (i * 9) % 28;
    const n = hash01(x, y);
    if (n > 0.6) {
      ctx.fillStyle = '#6ab040';
      ctx.fillRect(x, y, 3, 2);
    } else if (n > 0.3) {
      ctx.fillStyle = '#7ec850';
      ctx.fillRect(x, y, 2, 2);
    } else {
      ctx.fillStyle = '#5a9a30';
      ctx.fillRect(x, y, 2, 1);
    }
  }
  ctx.restore();
  ctx.restore();
}

function drawGroundBase(ctx) {
  ctx.fillStyle = '#6ab04c';
  ctx.fillRect(0, 180, CANVAS_W, 90);
  // per-surface noise — subtle, not grainy; fades out toward the horizon so the far meadow doesn't look damaged
  drawNoise(ctx, 'ground', 180, 270, 0.05, 'rgba(255, 255, 255, 0.06)', 'rgba(0, 0, 0, 0.06)', 25, CANVAS_W);
  // ground speckles — varied sizes and colors
  for (let i = 0; i < 160; i++) {
    const x = (i * 37 + 11) % CANVAS_W;
    const y = 186 + (i * 13 + 7) % 78;
    const n = hash01(x, y);
    if (n > 0.7) {
      ctx.fillStyle = '#5aa843';
      ctx.fillRect(x, y, 3, 2);
    } else if (n > 0.4) {
      ctx.fillStyle = '#7ec850';
      ctx.fillRect(x, y, 2, 2);
    } else if (n > 0.2) {
      ctx.fillStyle = '#4e8f3a';
      ctx.fillRect(x, y, 2, 1);
    } else {
      ctx.fillStyle = '#8ed060';
      ctx.fillRect(x, y, 2, 1);
    }
  }
}

// Bake the hills and the meadow (everything static except the path and the
// grass) once, and hand the scene a canvas to show as an Image texture.
export function bakeStaticBase() {
  const c = document.createElement('canvas');
  c.width = CANVAS_W;
  c.height = WORLD_H;
  const ctx = c.getContext('2d');
  drawHills(ctx);
  drawGroundBase(ctx);
  return c;
}

// Bake the dirt path once — it sits above the grass, so it is a separate
// static texture from the ground.
export function bakeStaticPath() {
  const c = document.createElement('canvas');
  c.width = CANVAS_W;
  c.height = WORLD_H;
  const ctx = c.getContext('2d');
  ctx.save();
  ctx.translate(CONTENT_OFFSET_X, 0);
  // stepped path — darker border
  ctx.fillStyle = '#d9b382';
  drawRects(ctx, PATH_RECTS);
  ctx.fillStyle = '#c9a06a';
  for (const { x, y, w } of PATH_RECTS) ctx.fillRect(x, y, w, 2);
  // per-surface noise — brown speckles, only on the path
  clipToRects(ctx, PATH_RECTS);
  drawNoise(ctx, 'path', 192, 270, 0.12, 'rgba(255, 255, 255, 0.10)', 'rgba(0, 0, 0, 0.10)', 0, WORLD_W);
  ctx.restore();
  // path speckles — varied sizes and colors, only on the path
  clipToRects(ctx, PATH_RECTS);
  for (let i = 0; i < 70; i++) {
    const x = 205 + (i * 13) % 120;
    const y = 192 + (i * 7) % 78;
    const n = hash01(x, y);
    if (n > 0.7) {
      ctx.fillStyle = '#b88a5a';
      ctx.fillRect(x, y, 3, 2);
    } else if (n > 0.4) {
      ctx.fillStyle = '#e0c090';
      ctx.fillRect(x, y, 2, 1);
    } else {
      ctx.fillStyle = '#c9a06a';
      ctx.fillRect(x, y, 2, 1);
    }
  }
  ctx.restore();
  ctx.restore();
  return c;
}

// ── per-frame layers (via the graphics-ctx shim) ──

function drawSky(ctx, t) {
  // stepped gradient — pixel-art sky, no smooth banding
  const day = dayness(t);
  const bands = [
    { y: 0,   h: 30, day: '#5ba8d8', night: '#1a1a3e' },
    { y: 30,  h: 30, day: '#6eb8e0', night: '#23234e' },
    { y: 60,  h: 30, day: '#8ec8e8', night: '#2e2e5e' },
    { y: 90,  h: 30, day: '#b0d8e8', night: '#38385e' },
    { y: 120, h: 30, day: '#d8e8c0', night: '#3e3a5e' },
    { y: 150, h: 30, day: '#f0d898', night: '#453a5a' },
  ];
  for (const { y, h, day: dayColor, night } of bands) {
    ctx.fillStyle = lerpColor(night, dayColor, day);
    ctx.fillRect(0, y, CANVAS_W, h);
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
  // pixelated glow — stepped rings, fainter further out
  for (const [r, alpha] of [[14, 0.18], [19, 0.10], [25, 0.05]]) {
    ctx.globalAlpha = alpha * (0.25 + day * 0.75);
    ctx.fillStyle = disc;
    for (let dy = -r; dy <= r; dy += 2) {
      const w = Math.round(2 * Math.sqrt(r * r - dy * dy));
      ctx.fillRect(Math.round(cx - w / 2), cy + dy, w, 2);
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
  // disc texture — darker spots in the sun
  ctx.fillStyle = spot;
  ctx.fillRect(cx - 4, cy - 3, 2, 2);
  ctx.fillRect(cx + 2, cy + 1, 2, 2);
  ctx.fillRect(cx - 1, cy + 4, 2, 1);
  // disc highlight — lighter spot in the upper-left
  ctx.fillStyle = highlight;
  ctx.fillRect(cx - 3, cy - 5, 3, 2);
  ctx.fillRect(cx - 2, cy - 4, 2, 1);
}

export function drawSkyLayer(ctx, t) {
  drawSky(ctx, t);
  drawSun(ctx, t);
}

export function drawGrassLayer(ctx, t) {
  // swaying grass tufts — varied heights and widths
  for (let i = 0; i < 50; i++) {
    const x = (i * 43 + 7) % CANVAS_W;
    const y = 190 + (i * 17) % 70;
    const sway = Math.round(Math.sin(t * 1.5 + i) * 1);
    const n = hash01(x, y);
    const height = n > 0.6 ? 5 : n > 0.3 ? 4 : 3;
    const width = n > 0.7 ? 3 : 2;
    // color varies — lighter and darker green
    ctx.fillStyle = n > 0.5 ? '#6ab04c' : '#5aa843';
    ctx.fillRect(x + sway, y, width, height);
    ctx.fillRect(x + width + sway, y + 1, width, height - 1);
    if (n > 0.4) {
      ctx.fillRect(x + width * 2 + sway, y, width, height);
    }
  }
}

export function drawFeatures(ctx, features, t) {
  // features, sorted so clouds/birds draw behind ground-level features
  const back = features.filter((f) => f.type === 'cloud' || f.type === 'bird');
  const front = features.filter((f) => f.type !== 'cloud' && f.type !== 'bird');
  for (const f of back) drawFeature(ctx, f, t);
  for (const f of front) drawFeature(ctx, f, t);
}
