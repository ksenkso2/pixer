import { npcPosition, shadow } from './shared.js';

export const size = { w: 18, h: 26 };

export function draw(ctx, feature, t) {
  const pos = npcPosition(feature, t);
  const x = pos.x;
  const by = feature.y; // fixed feet anchor — feet never cross the horizon
  const facing = pos.facing || 1;
  shadow(ctx, x + 2, by + 24, 14, t);
  // one shared clock — legs alternate, body/head bob at the same tempo and phase
  const lamPhase = Math.sin(t * 6 + feature.x * 1.3);
  const bob = Math.round(lamPhase);
  const headShift = facing * 2;
  // feet alternate at ~2 steps/s — each foot lifts 2px as the other plants
  const liftL = Math.max(0, Math.round(-lamPhase * 2));
  const liftR = Math.max(0, Math.round(lamPhase * 2));
  // body — with texture
  ctx.fillStyle = feature.color || '#e8792e';
  ctx.fillRect(x + 4, by + 8 + bob, 10, 10);
  // body stripe — darker line
  ctx.fillStyle = '#c95a1a';
  ctx.fillRect(x + 4, by + 12 + bob, 10, 1);
  // head — shifts 2px toward the walking direction
  ctx.fillStyle = '#f2c9a0';
  ctx.fillRect(x + 5 + headShift, by + bob, 8, 8);
  // hair — darker cap
  ctx.fillStyle = '#5a3a22';
  ctx.fillRect(x + 5 + headShift, by + bob, 8, 2);
  // eyes
  ctx.fillStyle = '#2b2118';
  ctx.fillRect(x + 7 + headShift, by + 3 + bob, 1, 2);
  ctx.fillRect(x + 10 + headShift, by + 3 + bob, 1, 2);
  // mouth
  ctx.fillRect(x + 8 + headShift, by + 6 + bob, 2, 1);
  // legs — hip-anchored at the body's bottom edge (which bobs with the body),
  // extending down to the shoe at the foot position; the foot lifts with the gait
  // — the leg never detaches from the body and never stretches beyond ~7px
  const legTop = by + 18 + bob;
  const footL = by + 23 - liftL;
  const footR = by + 23 - liftR;
  ctx.fillStyle = '#2b2118';
  ctx.fillRect(x + 5, legTop, 3, footL - legTop);
  ctx.fillRect(x + 10, legTop, 3, footR - legTop);
  // shoes — glued to the legs, lifting with them
  ctx.fillStyle = '#1a1410';
  ctx.fillRect(x + 5, footL, 3, 1);
  ctx.fillRect(x + 10, footR, 3, 1);
}

export function bounds(feature, t) {
  const pos = npcPosition(feature, t);
  return { x: pos.x, y: pos.y, w: 18, h: 26 };
}
