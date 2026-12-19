import { SPRITES, spriteSize, drawSprite } from '../sprites.js';
import { speckles, shadow } from './shared.js';

export const size = { w: 28, h: 20 };

export function draw(ctx, feature, t) {
  const sprite = SPRITES.sign;
  if (!sprite) return;
  const { w, h } = spriteSize(sprite);
  shadow(ctx, feature.x, feature.y + h * 2, w * 2, t);
  drawSprite(ctx, sprite, feature.x, feature.y, 2);
  // speckles — darker and lighter spots in the wood
  speckles(ctx, feature.x + 2, feature.y + 2, 8, w * 2 - 4, h * 2 - 4, 4, 3, '#9a6a4a', '#5a3a22');
  return { w: w * 2, h: h * 2 };
}
