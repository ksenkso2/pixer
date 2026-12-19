import { box, joint, signs, random, pick } from './shared.js';

export function build(root) {
  const rand = random(175);
  root.rotationY = -0.09;
  box(root, 0x794025, 0, 0.07, 0, 3.45, 0.16, 1.88, 'bark');
  for (const s of signs) {
    box(root, 0xbd784b, 0, 0.13, s * 0.96, 3.65, 0.25, 0.12);
    box(root, 0xb97342, s * 1.76, 0.13, 0, 0.15, 0.25, 1.88);
  }
  for (let i = 0; i < 6; i++) {
    for (let j = 0; j < 3; j++) {
      const plant = joint(root, (i - 2.5) * 0.55, 0.14, (j - 1) * 0.57);
      plant.rotationY = rand() * 3;
      const c = pick([0xea6429, 0xf89022, 0xf9aa25], rand());
      box(plant, c, 0, 0.1, 0, 0.34, 0.24, 0.34);
      box(plant, c, 0, 0.16, 0, 0.26, 0.27, 0.26);
      for (const s of signs) box(plant, 0x489233, s * 0.08, 0.34, 0, 0.12, 0.22, 0.12).rotationZ = s * -0.55;
    }
  }
}
