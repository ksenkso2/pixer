import { box, joint, lampLight, pick, random, signs } from './shared.js';

const beam = 0x67342a;
const oak = 0x9d5732;
const tiles = [0xbb3f28, 0xda4e2c, 0xef6732, 0xea5329, 0xce4224];

function windowBox(parent, x, y, width, blooms) {
  const frame = joint(parent, x, y, 0);
  box(frame, beam, 0, 0, 0.04, width + 0.24, 1.46, 0.16);
  box(frame, 0x344452, 0, 0, 0.14, width, 1.2, 0.07);
  for (const i of signs) {
    for (const j of signs) {
      const pane = box(frame, j < 0 ? 0xfaa443 : 0xffdc79, i * width * 0.246, 0.285 * j, 0.19, width * 0.403, 0.5, 0.05);
      pane.setLighting(false);
    }
    box(frame, 0x2a8579, i * (width / 2 + 0.27), 0, 0.12, 0.28, 1.24, 0.14, 'bark');
    for (const j of signs) box(frame, 0x30504b, i * (width / 2 + 0.27), j * 0.42, 0.2, 0.29, 0.08, 0.06);
  }
  box(frame, oak, 0, -0.75, 0.17, width + 0.55, 0.13, 0.36);
  if (!blooms) return;
  box(frame, 0x8e4529, 0, -0.67, 0.4, width + 0.33, 0.29, 0.33);
  for (let i = 0; i < 8; i++) {
    const px = (i - 3.5) * (width + 0.18) / 8;
    box(frame, i % 2 ? 0x67a53c : 0x49833b, px, -0.48, 0.4, 0.23, 0.2, 0.32);
    if (i % 3 !== 2) box(frame, i % 2 ? 0xff6880 : 0xffefad, px, -0.34, 0.45, 0.14, 0.17, 0.14);
  }
}

export function build(root) {
  const rand = random(726);
  const house = joint(root);
  house.rotationY = 0.81;
  box(house, 0xf9dda2, 0, 1.67, 0, 5, 3.2, 5, 'plaster');
  for (const s of signs) {
    for (let i = 0; i < 9; i++) {
      const c = pick([0x957468, 0xa88c7a, 0xb29780, 0x81645d], rand());
      box(house, c, (i - 4) * 0.58, 0.23, s * 2.5, 0.57, 0.46, 0.26);
      box(house, c, s * 2.5, 0.22, (i - 4) * 0.58, 0.26, 0.44, 0.57);
    }
    for (const j of signs) {
      box(house, beam, s * 2.44, 1.78, j * 2.44, 0.26, 2.94, 0.28, 'bark');
    }
    box(house, beam, 0, 3, 2.52 * s, 5.32, 0.21, 0.25);
    box(house, beam, 2.52 * s, 3, 0, 0.25, 0.21, 5.32);
    const side = joint(house, 2.5 * s, 0, 0);
    side.rotationY = Math.PI / 2 * s;
    for (const j of signs) windowBox(side, j * 1.19, 1.68, 1.05, true);
    box(side, oak, 0, 1.7, 0.02, 0.18, 2.5, 0.17);
  }
  // Individually shaded courses step up to a terracotta ridge. The overhang
  // and dark fascia are solid, so both shade the gable and side walls.
  for (let i = 0; i < 12; i++) {
    const y = 3.17 + i * 0.23;
    box(house, 0xffe6ac, 0, y, 0, 5.2 - 0.46 * i, 0.25, 5.01, 'plaster');
    for (const s of signs) {
      const px = s * (2.83 - i * 0.237);
      box(house, beam, px, y - 0.02, 0, 0.54, 0.32, 5.94);
      for (let j = 0; j < 12; j++) {
        const c = pick(tiles, rand());
        box(house, c, px, y + 0.135, (j - 5.5) * 0.5, 0.48, 0.27, 0.498, 'shingles');
      }
    }
  }
  box(house, 0xf57b3d, 0, 5.96, 0, 0.42, 0.29, 6.14, 'shingles');
  const front = joint(house, 0, 0, 2.5);
  for (const s of signs) {
    box(front, oak, s * 0.98, 3.73, 0.08, 0.14, 1.41, 0.15);
    box(front, beam, s * 1.76, 3.47, 0.08, 0.14, 0.88, 0.15).setRotation(0, 0, -s * 0.8);
  }
  box(front, beam, 0, 4.29, 0.06, 0.17, 2.5, 0.17);
  const loft = joint(front, 0, 4.05, 0.09).setScale(0.8);
  windowBox(loft, 0, 0, 0.95, false);
  windowBox(front, 1.18, 1.65, 1.12, true);
  box(front, beam, -1.05, 1.35, 0.06, 1.62, 2.56, 0.24);
  for (let i = 0; i < 6; i++) box(front, i % 2 ? 0x267d74 : 0x338678, -1.6 + i * 0.22, 1.31, 0.21, 0.215, 2.15, 0.12, 'bark');
  for (const j of signs) box(front, 0x214942, -1.05, 1.3 + j * 0.84, 0.285, 1.31, 0.11, 0.08);
  box(front, 0x593b2e, -1.05, 1.75, 0.31, 0.54, 0.54, 0.08);
  box(front, 0xffd871, -1.05, 1.75, 0.36, 0.38, 0.38, 0.04).setLighting(false);
  box(front, 0xffbe40, -0.59, 1.18, 0.34, 0.16, 0.16, 0.18);
  for (let j = 0; j < 2; j++) box(front, j ? 0xe9c39b : 0xbe9470, -1.05, 0.09 + j * 0.15, 0.53 - j * 0.21, 1.99 - j * 0.2, 0.18, 1.05 - j * 0.43);
  for (let j = 0; j < 10; j++) {
    box(house, j % 3 ? 0xa6543d : 0xc47650, -1.41, 4.29 + j * 0.253, -0.91, 0.79, 0.248, 0.82, 'brick');
  }
  box(house, 0x803e31, -1.41, 6.76, -0.91, 1.01, 0.22, 1.02);
  const smoke = Array.from({length: 7}, () => box(house, 0xfff4e3, 0, 0, 0, 1, 1, 1).setCastShadow(false).setLighting(false));
  for (const puff of smoke) puff.name = 'transient';
  const porch = lampLight(front, 0.2, 1.6, 0.82, 3.8);
  const window = lampLight(house, -3, 1.5, 0.3, 3.7);
  return (t, day) => {
    porch.setIntensity((1 - day) * 1.62);
    window.setIntensity((1 - day) * 1.46);
    smoke.forEach((p, i) => {
      const u = ((t / 5 + i / smoke.length) % 1 + 1) % 1;
      p.setPosition(-1.41 + 1.5 * u * u, 6.93 + 3 * u, -0.91 + 1.26 * u * u);
      p.setScale(0.25 + 0.66 * u).setAlpha(0.53 * (1 - u));
      p.rotationY = 1.5 * u;
    });
  };
}
