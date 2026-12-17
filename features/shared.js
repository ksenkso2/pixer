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

export function birdPosition(feature, t) {
  const span = WORLD_W + 60;
  const progress = ((t * 30 + feature.x * 7) % span) - 30;
  const by = feature.y + Math.sin(t * 2) * 4;
  return { x: Math.round(progress), y: Math.round(by) };
}

export function cloudPosition(feature, t) {
  const span = WORLD_W + 80;
  const progress = ((t * 8 + feature.x * 3) % span) - 40;
  const cy = feature.y + Math.sin(t * 0.7 + feature.x) * 2;
  return { x: Math.round(progress), y: Math.round(cy) };
}

export function npcPosition(feature, t) {
  const by = feature.y + Math.sin(t * 3 + feature.x) * 1.5;
  return { x: feature.x, y: Math.round(by) };
}

export function duckPosition(feature, t) {
  const dx = feature.x + 17 + Math.sin(t * 0.8) * 15;
  const dy = feature.y + 8 + Math.sin(t * 2) * 1;
  const facing = Math.cos(t * 0.8) >= 0 ? 1 : -1;
  return { x: Math.round(dx), y: Math.round(dy), facing };
}

export function butterflyPosition(feature, t) {
  const bx = feature.x + Math.sin(t * 1.5) * 20;
  const by = feature.y + Math.cos(t * 2.3) * 10;
  return { x: Math.round(bx), y: Math.round(by) };
}

export function snailPosition(feature, t) {
  const cycle = (t * 5 + feature.x * 3) % 120;
  const progress = cycle < 60 ? cycle - 30 : 90 - cycle;
  const facing = cycle < 60 ? 1 : -1;
  return { x: Math.round(feature.x + progress), y: feature.y, facing };
}

export function catTail(feature, t) {
  return Math.round(Math.sin(t * 2) * 3);
}
