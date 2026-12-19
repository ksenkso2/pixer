import { box, lampLight, signs } from './shared.js';

export function fixture(root, x, y, z, scale) {
  const iron = 0x392e35;
  const s = scale;
  box(root, 0xffd26a, x, y, z, 0.42*s, 0.58*s, 0.42*s).setLighting(false);
  for (const a of signs) {
    for (const b of signs) box(root, iron, x + a*0.215*s, y, z + b*0.215*s, 0.065*s, 0.64*s, 0.065*s);
    box(root, iron, x, y + a*0.34*s, z, 0.6*s, 0.11*s, 0.6*s);
  }
  box(root, iron, x, y + 0.44*s, z, 0.41*s, 0.13*s, 0.41*s);
  box(root, 0xa7672f, x, y + 0.55*s, z, 0.16*s, 0.16*s, 0.16*s);
  const light = lampLight(root, x, y, z, 4.7*s);
  return (t, day) => light.setIntensity((1 - day) * (2.3 + 0.08*Math.sin(t * 5)));
}

export function build(root) {
  box(root, 0x493438, 0, 1.27, 0, 0.15, 2.54, 0.15);
  box(root, 0x453440, 0, 0.27, 0, 0.34, 0.55, 0.34);
  for (const y of [0.55, 2.23]) box(root, 0xc78337, 0, y, 0, 0.25, 0.12, 0.25);
  return fixture(root, 0, 2.74, 0, 1);
}
