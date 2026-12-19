import { TAU } from '../constants.js';
import { box } from './shared.js';
import { masonry } from './well.js';

const gravity = 9.81;
const launch = 2.32;
export const flight = (launch + Math.sqrt(launch ** 2 + 2 * gravity * 1.12)) / gravity;
export const jet = age => ({ radius: 0.32 + age * 0.93, y: 1.59 + launch * age - gravity * age * age / 2 });

export function build(root) {
  masonry(root, 0.2, 1.31, 16, 0.41, 0.23);
  masonry(root, 0.48, 1.32, 16, 0.16, 0.32, 0.5);
  root.add(root.world.addCylinder(0, 0.41, 0, 1.27, 0.12, null, null, 16).setTint(0x3cbcc9).setReflection(0.22));
  for (const [y, r, h] of [[0.59,0.54,0.27],[1,0.28,0.84],[1.37,0.49,0.17],[1.5,0.59,0.13],[1.68,0.18,0.25]]) {
    root.add(root.world.addCylinder(0, y, 0, r, h, null, null, 8).setTint(0xc9beab));
  }
  const drops = [];
  for (let i = 0; i < 7; i++) {
    const a = TAU * i / 7;
    for (let j = 0; j < 16; j++) {
      const bead = box(root, j % 4 ? 0x66d7ee : 0xd7ffff, 0, 0, 0, 0.08, 0.092, 0.08).setCastShadow(false);
      drops.push({ bead, phase: (j + i * 0.38) / 16, dx: Math.sin(a), dz: Math.cos(a) });
    }
  }
  return t => {
    for (const { bead, phase, dx, dz } of drops) {
      const age = ((t / flight + phase) % 1 + 1) % 1 * flight;
      const p = jet(age);
      bead.setPosition(p.radius * dx, p.y, p.radius * dz);
      bead.scaleY = 0.87 + Math.abs(launch - gravity * age) * 0.21;
    }
  };
}
