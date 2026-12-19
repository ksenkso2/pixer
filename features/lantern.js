import { box } from './shared.js';
import { fixture } from './lamp.js';

export function build(root) {
  box(root, 0x84472d, 0, 0.43, 0, 0.24, 0.86, 0.24, 'bark');
  return fixture(root, 0, 1.09, 0, 0.74);
}
