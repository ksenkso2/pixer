// Shared helpers for feature drawing — the speckle loop and the position
// helpers for every moving feature. Every moving feature draws and bounds from
// the SAME position helper, so the tour spotlight and click hit-testing track
// the sprite exactly.

import { hash01 } from '../noise.js';
import { WORLD_W } from '../constants.js';

export { hash01 };

// Deterministic speckle loop — 2×1 rects at x + (i * stepX) % areaW /
// y + (i * stepY) % areaH, with the fill chosen by hash01(sx, sy): darker when
// the hash exceeds the threshold, lighter otherwise.
export function speckles(ctx, x, y, count, areaW, areaH, stepX, stepY, light, dark, threshold = 0.5) {
  for (let i = 0; i < count; i++) {
    const sx = x + (i * stepX) % areaW;
    const sy = y + (i * stepY) % areaH;
    const n = hash01(sx, sy);
    ctx.fillStyle = n > threshold ? dark : light;
    ctx.fillRect(sx, sy, 2, 1);
  }
}

// Ground shadow: opaque stepped dark bands under a feature's feet, cast by
// the sun. Follows the same cycle as drawSun in world.js: morning (sun left)
// throws shadows right, evening (sun right) throws them left; a low sun
// stretches the shadow along the ground, noon keeps it short and centered,
// and below the horizon (night) there are no cast shadows at all.
// Draw first, before the feature itself. yBottom is the feet line.
// Opaque + integer coords only — no alpha, no antialiased edges.
export function shadow(ctx, x, yBottom, w, t = 0) {
  const cycle = (t * 0.008) % 1;
  const day = Math.sin(cycle * Math.PI); // 0 at the horizon, 1 at noon
  // Shadows fade in as the sun clears the horizon — no hard cut, and a
  // barely-risen sun throws only a short, faint streak.
  const sunUp = Math.max(0, Math.min(1, (day - 0.1) / 0.35));
  if (sunUp <= 0) return;
  const low = 1 - day; // 1 at the horizon, 0 at noon
  const wi = Math.max(1, Math.round(w));
  const length = Math.round(wi * (1 + 0.7 * low * sunUp));
  // Streak anchored to the feature's base, extending away from the sun:
  // morning (sun left) → right, evening (sun right) → left, noon → under it.
  const xi = cycle < 0.5 ? Math.round(x) : Math.round(x) + wi - length;
  // Shadows are drawn after the world-night tint, so blend them in from the
  // local (tinted) ground tone: at sunUp 0 the shadow is ground-colored and
  // invisible; as the sun clears the horizon it fades to its full color.
  const parse = (hex) => {
    const n = parseInt(hex.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  };
  const mix = (a, b, f) => a.map((v, i) => Math.round(v + (b[i] - v) * f));
  const rgb = (c) => `rgb(${c.join(', ')})`;
  const gy = Math.max(0, Math.min(1, (yBottom - 180) / 90));
  const grass = mix(parse('#8fca5f'), parse('#4f9c38'), gy);
  const tint = 0.45 * (1 - day) * Math.min(1, Math.max(0, (yBottom - 128) / 44));
  const ground = mix(grass, parse('#14101f'), tint);
  const dim = 0.3 + 0.7 * day;
  const fromGround = (hex) =>
    rgb(mix(ground, parse(hex).map((v) => Math.round(v * dim)), sunUp));
  const dark = fromGround(day > 0.4 ? '#2f5f24' : '#3f7a2e');
  const mid = fromGround(day > 0.4 ? '#3f7a2e' : '#4e8f3a');
  ctx.fillStyle = dark;
  ctx.fillRect(xi, yBottom - 1, length, 1);
  ctx.fillStyle = mid;
  ctx.fillRect(xi + Math.round(length * 0.08), yBottom, Math.round(length * 0.84), 1);
  ctx.fillRect(xi - 1, yBottom + 1, length + 2, 1);
}

export function birdPosition(feature, t) {
  const span = WORLD_W + 60;
  const progress = ((t * 30 + feature.x * 7) % span) - 30;
  const y = Math.max(20, Math.min(90, feature.y + Math.sin(t * 4) * 3));
  return { x: Math.round(progress), y: Math.round(y) };
}

export function cloudPosition(feature, t) {
  const span = WORLD_W + 80;
  const progress = ((t * 8 + feature.x * 3) % span) - 40;
  const cy = feature.y + Math.sin(t * 0.7 + feature.x) * 2;
  return { x: Math.round(progress), y: Math.round(cy) };
}

export function npcPosition(feature, t) {
  const R = 60;
  const lo = Math.max(0, feature.x - R);
  const hi = Math.min(WORLD_W - 18, feature.x + R);
  const center = (lo + hi) / 2;
  const r = (hi - lo) / 2;
  const feetY = feature.y + 26;
  const scale = depthScale(feetY);
  const screenSpeed = 10; // px/s at mid meadow (8–12 px/s)
  const worldSpeed = screenSpeed / scale;
  const k = worldSpeed / r;
  const phi = feature.x * 1.7;
  const x = center + r * Math.sin(k * t + phi);
  const facing = Math.cos(k * t + phi) >= 0 ? 1 : -1;
  return { x: Math.round(x), y: feature.y, facing };
}

export function duckPosition(feature, t) {
  const dx = feature.x + 17 + Math.sin(t * 0.8) * 15;
  const dy = feature.y + 8 + Math.sin(t * 2) * 2;
  const facing = Math.cos(t * 0.8) >= 0 ? 1 : -1;
  return { x: Math.round(dx), y: Math.round(dy), facing };
}

export function butterflyPosition(feature, t) {
  const bx = feature.x + Math.sin(t * 1.5) * 20 + Math.sin(t * 0.7) * 6;
  const by = feature.y + Math.sin(t * 2.3 + feature.x) * 8 + Math.cos(t * 1.1) * 3;
  return { x: Math.round(bx), y: Math.round(by) };
}

export function snailPosition(feature, t) {
  const R = 30;
  const lo = Math.max(0, feature.x - R);
  const hi = Math.min(WORLD_W - 12, feature.x + R);
  const center = (lo + hi) / 2;
  const r = (hi - lo) / 2;
  const feetY = feature.y + 7;
  const scale = depthScale(feetY);
  const screenSpeed = 5; // px/s creep
  const worldSpeed = screenSpeed / scale;
  const k = worldSpeed / r;
  const phi = feature.x * 1.3;
  const x = center + r * Math.sin(k * t + phi);
  const facing = Math.cos(k * t + phi) >= 0 ? 1 : -1;
  return { x: Math.round(x), y: feature.y, facing };
}

export function catTail(feature, t) {
  return Math.round(Math.sin(t * 2) * 3);
}

// Night factor — same sun cycle as the world's dayness (125 s period). Returns
// 0 at noon, 1 at the horizon/midnight, clamped to [0, 1].
export function nightAlpha(t) {
  const cycle = (t * 0.008) % 1;
  const day = Math.sin(cycle * Math.PI);
  return Math.max(0, Math.min(1, 1 - day));
}

// Depth scale — the one owner of the feet-anchored depth rule. Returns 0.55 at
// feet y=180, ~0.96 at y≈237, 1.20 at y=270.
// Linear in (feetY-180): on a ground plane, screen offset from the horizon
// and object height are both ∝ 1/depth, so scale tracks the grid's rows
// (y = 180 + 90/Z). The 0.55 floor keeps horizon features readable.
export function depthScale(feetY) {
  const t = Math.max(0, Math.min(1, (feetY - 180) / 90));
  return 0.55 + 0.65 * t;
}
