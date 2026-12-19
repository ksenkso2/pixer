import { box } from './shared.js';

export function stone(parent, x, z, size, color = 0xa39a8b) {
  box(parent, color, x, 0.19 * size, z, size, size * 0.41, size * 0.74, 'brick');
  box(parent, color, x - 0.04 * size, 0.42 * size, z, size * 0.72, size * 0.22, size * 0.64, 'brick');
}

export function build(root) {
  stone(root, 0, 0, 0.85);
  stone(root, 0.43, 0.16, 0.42, 0x847b7b);
  root.rotationY = -0.38;
}
