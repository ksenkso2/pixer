import { SPRITES, drawSprite } from '../sprites.js';
import { speckles, shadow } from './shared.js';

export const size = { w: 44, h: 32 };

export function draw(ctx, feature, t) {
  shadow(ctx, feature.x, feature.y + 32, 44, t);
  const sprite = SPRITES.well;
  drawSprite(ctx, sprite, feature.x, feature.y, 2);
  // stone base speckles — darker and lighter spots in the stone
  speckles(ctx, feature.x + 2, feature.y + 24, 16, 40, 8, 5, 3, '#c8c0b4', '#8a8278');
}
