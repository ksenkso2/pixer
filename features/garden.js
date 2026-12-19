import { SPRITES, drawSprite } from '../sprites.js';
import { speckles, shadow } from './shared.js';

export const size = { w: 48, h: 16 };

export function draw(ctx, feature, t) {
  shadow(ctx, feature.x, feature.y + 16, 48);
  const sprite = SPRITES.garden;
  drawSprite(ctx, sprite, feature.x, feature.y, 2);
  // dirt speckles — darker and lighter spots in the dirt
  speckles(ctx, feature.x + 2, feature.y + 2, 20, 44, 12, 7, 5, '#7a4a2e', '#54331f');
  // sprouts sway — little plants with leaves, not crosses
  const sway = Math.round(Math.sin(t * 2 + feature.x) * 1.5);
  ctx.fillStyle = '#5aa843';
  for (let i = 0; i < 4; i++) {
    const sx = feature.x + 6 + i * 10 + sway;
    const sy = feature.y + 2;
    // stem
    ctx.fillRect(sx, sy, 2, 5);
    // leaves — angled, not symmetric crosses
    ctx.fillRect(sx - 2, sy + 2, 2, 2);
    ctx.fillRect(sx + 2, sy + 1, 2, 2);
    // leaf tip
    ctx.fillRect(sx, sy - 1, 2, 2);
  }
}
