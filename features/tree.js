import { SPRITES, spriteSize, drawSprite } from '../sprites.js';
import { speckles, shadow } from './shared.js';

export const size = { w: 32, h: 30 };

export function drawTree(ctx, feature, spriteName, t) {
  const sprite = SPRITES[spriteName];
  if (!sprite) return;
  const { w, h } = spriteSize(sprite);
  shadow(ctx, feature.x + 2, feature.y + h * 2, w * 2 - 4, t);
  drawSprite(ctx, sprite, feature.x, feature.y, 2);
  // speckles — darker and lighter spots in the foliage only, not the trunk
  // foliage is in the top ~70% of the sprite (rows 0-10 of 15 for tree, 0-8 of 12 for tree2)
  const foliageRows = spriteName === 'tree' ? 11 : 9;
  speckles(ctx, feature.x + 2, feature.y + 2, 14, w * 2 - 4, foliageRows * 2 - 4, 5, 3, '#5aa843', '#2c5c2a');
  return { w: w * 2, h: h * 2 };
}

export function draw(ctx, feature, t) {
  return drawTree(ctx, feature, 'tree', t);
}
