import { TAU } from '../constants.js';
import { box, joint, pick, random, signs } from './shared.js';

export function masonry(root, y, radius, count, h, depth, offset = 0) {
  const rand = random(2351);
  for (let i = 0; i < count; i++) {
    const stone = joint(root);
    stone.rotationY = TAU * (i + offset) / count;
    box(stone, pick([0xb9ad97, 0xcbbba1, 0x948f88, 0xada598], rand()), 0, y, radius, 2 * Math.tan(Math.PI / count) * (radius + depth * 0.42), h, depth, 'brick');
  }
}

export function build(root) {
  root.rotationY = -0.34;
  for (let j = 0; j < 3; j++) masonry(root, 0.16 + 0.32 * j, 0.87, 12, 0.316, 0.29, j * 0.5);
  masonry(root, 1.03, 0.91, 12, 0.17, 0.37, 0.5);
  root.add(root.world.addCylinder(0, 0.53, 0, 0.83, 0.1, null, null, 12).setTint(0x1e6f79));
  for (const s of signs) {
    box(root, 0x864531, s * 0.86, 1.76, 0, 0.17, 1.71, 0.18, 'bark');
    for (let i = 0; i < 5; i++) {
      const z = s * (1.03 - i * 0.226);
      box(root, i % 2 ? 0xd3542d : 0xc9472b, 0, 2.35 + i * 0.15, z, 2.6, 0.22, 0.32, 'shingles');
      box(root, 0x673426, 0, 2.22 + i * 0.15, z, 2.62, 0.1, 0.29);
    }
  }
  box(root, 0x673526, 0, 1.91, 0, 2.28, 0.14, 0.14);
  box(root, 0xb98248, 0, 1.91, 0, 0.42, 0.24, 0.23);
  box(root, 0x5f3c2b, 0, 1.42, 0, 0.04, 1, 0.04);
  box(root, 0xab6c38, 0, 1.06, 0, 0.41, 0.36, 0.41, 'bark');
}
