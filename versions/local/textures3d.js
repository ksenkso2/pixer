// textures3d.js — pixel-art material textures generated once on 2D canvases
// and registered as Phaser textures for World3D meshes. Small (8–32 px),
// deterministic (hash01), nearest-neighbour via pixelArt: true. Tinted
// meshes multiply these, so tintable materials (petal, cloth, bird) are
// drawn near-white / neutral and get their hue from setTint().

import { hash01 } from './noise.js';

export function hexToNumber(hex) {
  return parseInt(hex.slice(1), 16);
}

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function px(ctx, x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}

function speckle(ctx, w, h, light, dark, density = 0.16, salt = 0) {
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const n = hash01(x + salt * 37, y + salt * 11);
      if (n > 1 - density * 0.5) px(ctx, x, y, 1, 1, light);
      else if (n < density * 0.5) px(ctx, x, y, 1, 1, dark);
    }
  }
}

const DRAWERS = {
  grass(ctx, w, h) {
    px(ctx, 0, 0, w, h, '#5aa843');
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const n = hash01(x, y);
        if (n < 0.2) px(ctx, x, y, 1, 1, '#4e8f3a');
        else if (n > 0.8) px(ctx, x, y, 1, 1, '#7ec850');
      }
    }
    // grass blades: 1x3 strokes
    for (let i = 0; i < 22; i++) {
      const x = Math.floor(hash01(i, 3) * w);
      const y = Math.floor(hash01(i, 5) * (h - 3));
      px(ctx, x, y, 1, 3, hash01(i, 7) > 0.5 ? '#4e8f3a' : '#8ed060');
    }
  },
  dirt(ctx, w, h) {
    px(ctx, 0, 0, w, h, '#c9a06a');
    speckle(ctx, w, h, '#e8cda0', '#b88a5a', 0.4, 1);
    for (let i = 0; i < 6; i++) px(ctx, Math.floor(hash01(i, 9) * (w - 2)), Math.floor(hash01(i, 13) * (h - 1)), 2, 1, '#a87f4e');
  },
  plaster(ctx, w, h) {
    px(ctx, 0, 0, w, h, '#f2e2c4');
    speckle(ctx, w, h, '#e8d0a8', '#d8c090', 0.12, 2);
  },
  roof(ctx, w, h) {
    px(ctx, 0, 0, w, h, '#c96f4a');
    for (let row = 0; row < h; row += 4) {
      px(ctx, 0, row, w, 1, '#8a4a3a');
      const off = (row / 4) % 2 === 0 ? 0 : 2;
      for (let x = off; x < w; x += 4) px(ctx, x, row, 1, 4, '#a85a3a');
    }
    speckle(ctx, w, h, '#d87a55', '#9a4a32', 0.15, 3);
  },
  wood(ctx, w, h) {
    px(ctx, 0, 0, w, h, '#8a5a3a');
    for (let row = 0; row < h; row += 4) px(ctx, 0, row, w, 1, '#6a3a22');
    speckle(ctx, w, h, '#9a6a4a', '#7a4a2e', 0.25, 4);
  },
  stone(ctx, w, h) {
    px(ctx, 0, 0, w, h, '#b8b0a4');
    for (let row = 0; row < h; row += 4) {
      px(ctx, 0, row, w, 1, '#8a8278');
      const off = (row / 4) % 2 === 0 ? 0 : 2;
      for (let x = off; x < w; x += 4) px(ctx, x, row, 1, 4, '#8a8278');
    }
    speckle(ctx, w, h, '#d0c8bc', '#a09888', 0.18, 5);
  },
  bark(ctx, w, h) {
    px(ctx, 0, 0, w, h, '#6b4a2f');
    for (let x = 0; x < w; x++) {
      if (hash01(x, 1) > 0.55) px(ctx, x, 0, 1, h, '#54331f');
      else if (hash01(x, 2) > 0.6) px(ctx, x, 0, 1, h, '#7a5a3a');
    }
  },
  leaf(ctx, w, h) {
    px(ctx, 0, 0, w, h, '#3e7c3a');
    for (let y = 0; y < h; y += 2) {
      for (let x = 0; x < w; x += 2) {
        const n = hash01(x, y);
        if (n < 0.3) px(ctx, x, y, 2, 2, '#2c5c2a');
        else if (n > 0.7) px(ctx, x, y, 2, 2, '#5aa843');
      }
    }
  },
  water(ctx, w, h) {
    // Horizontally seamless (16 px period) so setTextureScroll slides cleanly.
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const n = hash01(x % 16, y);
        px(ctx, x, y, 1, 1, n < 0.25 ? '#3a8ec8' : n > 0.75 ? '#6ec1e4' : '#4aa8d8');
      }
    }
    for (let i = 0; i < 8; i++) {
      const x = Math.floor(hash01(i, 21) * 16);
      const y = Math.floor(hash01(i, 23) * h);
      px(ctx, x, y, 3, 1, '#a8dff0');
      px(ctx, x + 16, y, 3, 1, '#a8dff0');
    }
  },
  cloth(ctx, w, h) {
    px(ctx, 0, 0, w, h, '#f8f0e0');
    for (let y = 0; y < h; y += 2) px(ctx, 0, y, w, 1, '#e8ddc8');
    for (let x = 0; x < w; x += 2) px(ctx, x, 0, 1, h, '#efe6d2');
  },
  metal(ctx, w, h) {
    px(ctx, 0, 0, w, h, '#4a4a5a');
    px(ctx, 0, 0, w, 1, '#6a6a7a');
    px(ctx, 0, h - 1, w, 1, '#3a3a4a');
  },
  glass(ctx, w, h) {
    px(ctx, 0, 0, w, h, 'rgba(210, 235, 245, 0.9)');
    px(ctx, 1, 1, 2, 3, 'rgba(255, 255, 255, 0.9)');
  },
  skin(ctx, w, h) {
    px(ctx, 0, 0, w, h, '#f2c9a0');
    px(ctx, 0, h - 1, w, 1, '#e0b088');
  },
  petal(ctx, w, h) {
    px(ctx, 0, 0, w, h, '#ffffff');
    px(ctx, 0, h - 1, w, 1, '#d8d8d8');
    px(ctx, w - 1, 0, 1, h, '#e8e8e8');
  },
  soil(ctx, w, h) {
    px(ctx, 0, 0, w, h, '#6e452c');
    speckle(ctx, w, h, '#7a4a2e', '#54331f', 0.5, 6);
  },
  cap(ctx, w, h) {
    px(ctx, 0, 0, w, h, '#c94a4a');
    px(ctx, 0, h - 2, w, 2, '#a63a3a');
    for (const [x, y] of [[3, 3], [10, 2], [6, 8], [13, 7], [1, 10]]) px(ctx, x, y, 2, 2, '#fdf6e3');
  },
  bird(ctx, w, h) {
    px(ctx, 0, 0, w, h, '#3a2a18');
    px(ctx, 0, h - 3, w, 3, '#4a3822');
    px(ctx, 0, h - 1, w, 1, '#2b2118');
    speckle(ctx, w, h, '#5a4630', '#2b2118', 0.2, 7);
  },
  droplet(ctx, w, h) {
    ctx.clearRect(0, 0, w, h);
    px(ctx, 3, 1, 2, 6, 'rgba(168, 223, 240, 0.95)');
    px(ctx, 2, 2, 4, 4, 'rgba(168, 223, 240, 0.95)');
    px(ctx, 3, 2, 1, 2, '#ffffff');
  },
  star(ctx, w, h) {
    ctx.clearRect(0, 0, w, h);
    px(ctx, 3, 0, 2, 8, '#ffffff');
    px(ctx, 0, 3, 8, 2, '#ffffff');
  },
  cloud(ctx, w, h) {
    ctx.clearRect(0, 0, w, h);
    const blocks = [
      [4, 8, 24, 6], [7, 4, 18, 5], [11, 1, 12, 4], [5, 6, 8, 4], [20, 6, 7, 4],
    ];
    for (const [x, y, bw, bh] of blocks) px(ctx, x, y, bw, bh, '#ffffff');
    px(ctx, 4, 13, 24, 1, '#dcdce6');
  },
  sky(ctx, w, h) {
    const bands = [
      ['#3f8fd0', 0.0], ['#6fb8e8', 0.35], ['#a8d8f0', 0.55], ['#f0d898', 0.72],
      ['#e8c88a', 0.78], ['#8fbf62', 0.82], ['#5aa843', 1.0],
    ];
    for (let y = 0; y < h; y++) {
      const f = y / (h - 1);
      let a = bands[0];
      let b = bands[bands.length - 1];
      for (let i = 0; i < bands.length - 1; i++) {
        if (f >= bands[i][1] && f <= bands[i + 1][1]) { a = bands[i]; b = bands[i + 1]; break; }
      }
      const local = b[1] === a[1] ? 0 : (f - a[1]) / (b[1] - a[1]);
      const ca = hexToRgbArr(a[0]);
      const cb = hexToRgbArr(b[0]);
      ctx.fillStyle = `rgb(${Math.round(ca[0] + (cb[0] - ca[0]) * local)},${Math.round(ca[1] + (cb[1] - ca[1]) * local)},${Math.round(ca[2] + (cb[2] - ca[2]) * local)})`;
      ctx.fillRect(0, y, w, 1);
    }
  },
};

function hexToRgbArr(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

const SIZES = {
  grass: [32, 32], dirt: [16, 16], plaster: [16, 16], roof: [16, 16],
  wood: [16, 16], stone: [16, 16], bark: [8, 16], leaf: [16, 16],
  water: [32, 16], cloth: [16, 16], metal: [8, 8], glass: [8, 8],
  skin: [8, 8], petal: [16, 16], soil: [16, 16], cap: [16, 16],
  bird: [16, 8], droplet: [8, 8], star: [8, 8], cloud: [32, 16],
  sky: [512, 256],
};

export function registerTextures(scene) {
  for (const [key, draw] of Object.entries(DRAWERS)) {
    if (scene.textures.exists(key)) continue;
    const [w, h] = SIZES[key];
    const canvas = makeCanvas(w, h);
    draw(canvas.getContext('2d'), w, h);
    scene.textures.addCanvas(key, canvas);
  }
}
