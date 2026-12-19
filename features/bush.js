import { random } from './shared.js';
import { crown, greens } from './tree.js';

export function build(root) {
  const rand = random(987);
  for (const i of [-1, 0, 1]) crown(root, i * 0.54, 0.31, 0, i ? 0.49 : 0.71, greens, rand, 0.22);
}
