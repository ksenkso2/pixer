// graphics-ctx.js — a tiny Canvas-2D-style adapter over a Phaser Graphics
// object. The world's drawing code (world.js and every feature file) is written
// against the canvas-2D subset: `fillStyle` (hex or rgba() strings),
// `globalAlpha` and `fillRect`. Implementing that subset here lets the whole
// drawing code run unchanged on Phaser's renderer. Everything that needs the
// full canvas API — clipping, drawImage — lives in the one-time static bake
// (world.js), which draws on a real <canvas> directly.

export function parseColor(value) {
  // Returns { color: 0xRRGGBB, alpha: 0..1 }
  if (typeof value === 'number') return { color: value, alpha: 1 };
  const m = /^#([0-9a-fA-F]{6})$/.exec(value);
  if (m) return { color: parseInt(m[1], 16), alpha: 1 };
  const mm = /^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*([\d.]+(?:e[+-]?\d+)?)\s*)?\)$/.exec(value);
  if (mm) {
    const color = (Number(mm[1]) << 16) | (Number(mm[2]) << 8) | Number(mm[3]);
    const alpha = mm[4] === undefined ? 1 : Number(mm[4]);
    return { color, alpha };
  }
  throw new Error(`unsupported color: ${value}`);
}

export function makeGraphicsCtx(graphics, opts = {}) {
  const { translateX = 0, translateY = 0, scale = 1 } = opts;
  let color = 0xffffff;
  let fillAlpha = 1;
  let globalAlpha = 1;
  let lastColor = null;
  let lastAlpha = null;

  const shim = {
    set fillStyle(value) {
      const { color: c, alpha } = parseColor(value);
      color = c;
      fillAlpha = alpha;
    },
    get fillStyle() {
      return `#${color.toString(16).padStart(6, '0')}`;
    },
    set globalAlpha(value) {
      globalAlpha = value;
    },
    get globalAlpha() {
      return globalAlpha;
    },
    fillRect(x, y, w, h) {
      const alpha = fillAlpha * globalAlpha;
      if (color !== lastColor || alpha !== lastAlpha) {
        graphics.fillStyle(color, alpha);
        lastColor = color;
        lastAlpha = alpha;
      }
      graphics.fillRect((x + translateX) * scale, (y + translateY) * scale, w * scale, h * scale);
    },
  };
  shim._graphics = graphics;
  return shim;
}
