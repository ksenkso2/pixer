import { npcPosition } from './shared.js';

export const size = { w: 18, h: 26 };

export function draw(ctx, feature, t) {
  const { x } = feature;
  const by = npcPosition(feature, t).y;
  // body — with texture
  ctx.fillStyle = feature.color || '#e8792e';
  ctx.fillRect(x + 4, by + 8, 10, 10);
  // body stripe — darker line
  ctx.fillStyle = '#c95a1a';
  ctx.fillRect(x + 4, by + 12, 10, 1);
  // head
  ctx.fillStyle = '#f2c9a0';
  ctx.fillRect(x + 5, by, 8, 8);
  // hair — darker cap
  ctx.fillStyle = '#5a3a22';
  ctx.fillRect(x + 5, by, 8, 2);
  // eyes
  ctx.fillStyle = '#2b2118';
  ctx.fillRect(x + 7, by + 3, 1, 2);
  ctx.fillRect(x + 10, by + 3, 1, 2);
  // mouth
  ctx.fillRect(x + 8, by + 6, 2, 1);
  // legs
  ctx.fillStyle = '#2b2118';
  ctx.fillRect(x + 5, by + 18, 3, 6);
  ctx.fillRect(x + 10, by + 18, 3, 6);
  // shoes
  ctx.fillStyle = '#1a1410';
  ctx.fillRect(x + 5, by + 23, 3, 1);
  ctx.fillRect(x + 10, by + 23, 3, 1);
}

export function bounds(feature, t) {
  const pos = npcPosition(feature, t);
  return { x: pos.x, y: pos.y, w: 18, h: 26 };
}
