import { drawTree } from './tree.js';

export const size = { w: 36, h: 24 };

export function draw(ctx, feature, t) {
  return drawTree(ctx, feature, 'tree2', t);
}
