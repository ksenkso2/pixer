import { clamp } from './constants.js';
import { hash01 } from './noise.js';
import { mix } from './features/shared.js';

// Two ridgelines with broad foothills and smaller gullies. Sample them in
// metres so that moving the camera reveals a continuous, solid landscape.
export function elevation(x, z) {
  const r = Math.hypot(x, z);
  if (r < 26) return 0;
  const a = Math.atan2(x, -z);
  const ridge = (radius, width, base, height, phase) => {
    const u = a * 9 + phase;
    const crest = 0.54 + 0.24 * Math.cos(u) + 0.16 * Math.cos(2.23 * u)
      + 0.11 * Math.sin(4 * u) + 0.053 * Math.sin(6.7 * u);
    const slope = Math.abs(r - radius - 3.2 * Math.sin(u + 1.4) - 1.4 * Math.cos(3 * u)) / width;
    return (base + height * crest) * clamp(1 - slope);
  };
  const top = Math.max(ridge(41, 18, 3.4, 6.7, 42), ridge(65, 26, 6.6, 12.6, 65));
  return Math.round((top + hash01(x, z) * 0.55) * clamp((r - 26) / 8) * 1.45) / 1.45;
}

// Emit only exposed faces. Using indexed chunks keeps the hills in a few
// static draw calls, each below World3D's 16-bit vertex limit.
export function mountains(world) {
  const step = 1.14, n = 75;
  const heights = Array.from({ length: 2 * n + 2 }, (_, i) =>
    Array.from({ length: 2 * n + 2 }, (_, j) => elevation((i - n) * step, (j - n) * step)));
  let vertices = [], indices = [], colors = [], id = 0;
  function flush() {
    if (!vertices.length) return;
    const geo = world.createGeometry('ridge-' + id++, vertices, undefined, indices, undefined, colors);
    world.addMesh(0, 0, 0, geo).setCastShadow(false);
    vertices = [];
    indices = [];
    colors = [];
  }
  function quad(c, a, b, d, e) {
    const k = vertices.length / 3;
    vertices.push(...a, ...b, ...d, ...e);
    colors.push(c, c, c, c);
    indices.push(k, k+1, k+2, k, k+2, k+3);
    if (k >= 64000) flush();
  }
  for (let i = 1; i < 2 * n; i++) {
    for (let j = 1; j < 2 * n; j++) {
      const x = (i - n) * step, z = (j - n) * step;
      const h = heights[i][j];
      if (!h || z > 34 || Math.hypot(x, z) > 85) continue;
      const low = mix(0x418572, 0x386883, clamp(h / 8));
      const rock = mix(low, 0x6773a5, clamp((h - 6) / 5));
      const snow = h > 13.15 + 1.16 * Math.sin(x * 0.36) + hash01(i, j) * 1.2;
      const c = snow ? 0xf6ffff : rock;
      const r = x + step, f = z + step;
      quad(c, [x,h,z], [x,h,f], [r,h,f], [r,h,z]);
      const edges = [
        [heights[i-1][j], x,z, x,f], [heights[i+1][j], r,f, r,z],
        [heights[i][j-1], r,z, x,z], [heights[i][j+1], x,f, r,f],
      ];
      for (const [bottom, x1, z1, x2, z2] of edges) {
        if (bottom < h) quad(c, [x1,h,z1], [x1,bottom || -0.1,z1], [x2,bottom || -0.1,z2], [x2,h,z2]);
      }
    }
  }
  flush();
}
