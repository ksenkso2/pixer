import { SPRITES, spriteSize, drawSprite } from '../sprites.js';
import { speckles } from './shared.js';

export const size = { w: 24, h: 12 };

export function draw(ctx, feature) {
  const sprite = SPRITES.rock;
  if (!sprite) return;
  const { w, h } = spriteSize(sprite);
  drawSprite(ctx, sprite, feature.x, feature.y, 2);
  // speckles — darker and lighter spots in the rock
  speckles(ctx, feature.x + 2, feature.y + 2, 10, w * 2 - 4, h * 2 - 4, 4, 3, '#a8a8a8', '#6e6e6e');
  return { w: w * 2, h: h * 2 };
}
