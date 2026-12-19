import { box, joint, random } from './shared.js';

export function cumulus(root, seed) {
  const rand = random(seed);
  const cloud = joint(root);
  for (let i = -7; i <= 7; i++) {
    const h = Math.round((1 - Math.abs(i / 8)) * (2.1 + rand() * 2.1) + 0.5) * 0.83;
    box(cloud, 0xfff9e9, i * 1.21, h/2, 0, 1.21, h, 2 + rand() * 2.9).setCastShadow(false);
    box(cloud, 0xe7f0ff, i * 1.21, 0, 0, 1.21, 0.6, 3 + rand() * 3.3).setCastShadow(false);
  }
  return cloud;
}

export function build(root, f) {
  const cloud = cumulus(root, 78);
  return t => {
    cloud.setPosition(15 - 32 * Math.cos(0.009 * t + 1.2), 17.25 - f.y * 0.072, -26);
  };
}
