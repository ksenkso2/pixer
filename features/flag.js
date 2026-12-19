import { box, paint } from './shared.js';

export function build(root, feature) {
  box(root, 0x75442d, 0, 2.05, 0, 0.115, 4.1, 0.115);
  box(root, 0xffc735, 0, 4.17, 0, 0.21, 0.21, 0.21);
  const cloth = Array.from({ length: 14 }, (_, i) =>
    box(root, paint(feature, 0xed532e), 0, 0, 0, 0.134, i < 9 ? 0.96 : 0.96 - (i - 8) * 0.13, 0.05));
  return (t) => {
    let x = 0, z = 0;
    for (let i = 0; i < cloth.length; i++) {
      const angle = 0.32 + Math.sin(0.75 * i - t * 5) * 0.46;
      const dx = 0.13 * Math.cos(angle), dz = 0.13 * Math.sin(angle);
      cloth[i].rotationY = -angle;
      cloth[i].setPosition(x + dx/2, 3.57 - i * 0.012, z + dz/2);
      x += dx;
      z += dz;
    }
  };
}
