// Pixel-art sprites. Each sprite is a set of rows of characters; the character
// is looked up in the sprite's palette to get a color. Space/dot = transparent.

export const SPRITES = {
  house: {
    palette: { R: '#c96f4a', W: '#f2e2c4', D: '#7a4a2e', w: '#ffe08a', T: '#8a4a3a', H: '#a85a3a', r: '#8a4a3a' },
    rows: [
      '        TT        ',
      '        TT        ',
      '       RRRRR      ',
      '      RRRRrRR     ',
      '     RRRRRRRRR    ',
      '    RRRRRRRRRRR   ',
      '   RRRRRRRRRRRRR  ',
      '  RRRRRRRRRRRRRRR ',
      '  WWWWWWWWWWWWWWW ',
      '  WHwWWWWWWWwWWWW ',
      '  WHwWWWWWWWwWWWW ',
      '  WWWWWWWWWWWWWWW ',
      '  WWWWWWWWWWWWWWW ',
      '  WWWWWWWWWWWWWWW ',
      '  WWWWWDDDWWWWWWW ',
      '  WWWWWDDDWWWWWWW ',
      '  WWWWWDDDWWWWWWW ',
      '  WWWWWDDDWWWWWWW ',
      '  WWWWWDDDWWWWWWW ',
    ],
  },
  tree: {
    palette: { G: '#3e7c3a', g: '#2c5c2a', T: '#6b4a2f', l: '#5aa843' },
    rows: [
      '      GGGG      ',
      '    GGGGGGGG    ',
      '   GGGGlGGGGG   ',
      '  GGGGGGGGGGGG  ',
      '  GGggGGGGggGG  ',
      ' GGGGGGGGGGGGGG ',
      ' GGggGGGGGGggGG ',
      '  GGGGGGGGGGGG  ',
      '   GGGGGGGGGG   ',
      '    GGggGGggG   ',
      '      GGGG      ',
      '       TT       ',
      '       TT       ',
      '       TT       ',
      '      TTTT      ',
    ],
  },
  tree2: {
    palette: { G: '#4a8c42', g: '#326332', T: '#6b4a2f', l: '#6ab04c' },
    rows: [
      '     GGGGGG     ',
      '   GGGGGGGGGG   ',
      '  GGGGlGGGGGG  ',
      '  GGggGGGGggGG  ',
      ' GGGGGGGGGGGGGG ',
      ' GGggGGGGGGggGG ',
      '  GGGGGGGGGGGG  ',
      '   GGggGGggGG   ',
      '     GGGGGG     ',
      '      TTTT      ',
      '      TTTT      ',
      '     TTTTTT     ',
    ],
  },
  rock: {
    palette: { R: '#8a8a8a', r: '#6e6e6e', l: '#a8a8a8' },
    rows: [
      '    RRRR    ',
      '  RRlRRRRlR  ',
      ' RRlRRRRRRlR ',
      ' RRrrRRRRRR ',
      'RRRRRRRRRRRR',
      'RRRRrrRRRRRR',
    ],
  },
  sign: {
    palette: { W: '#7a4a2e', w: '#f2e2c4', T: '#5a3a22', d: '#5a3a22' },
    rows: [
      '  WWWWWWWWWW  ',
      '  WwwwwddwwW  ',
      '  WwwwwwwwwW  ',
      '  WwwwwwwwwW  ',
      '  WwwwwwwwwW  ',
      '  WWWWWWWWWW  ',
      '      TT      ',
      '      TT      ',
      '      TT      ',
      '     TTTT     ',
    ],
  },
  well: {
    palette: { R: '#c96f4a', W: '#b8b0a4', w: '#8a8278', T: '#7a4a2e', B: '#2b2118', K: '#5a3a22', r: '#8a4a3a' },
    rows: [
      '        RRRR        ',
      '      RRRRRRRR      ',
      '    RRRRRRRRRRRR    ',
      '  RRRRRRRRRRRRRRRR  ',
      '  TTTTTTTTTTTTTTTT  ',
      '  TTTTrTTTTTTTTTTT  ',
      '  TTTTTTTTTTTTTTTT  ',
      '  TTTTTTTTTTTTTTTT  ',
      '  KKK      KKKK    ',
      '  KKK  BB  KKKK    ',
      '  KKK  BB  KKKK    ',
      '  KKK  KK  KKKK    ',
      '  WWWWWWWWWWWWWWWW  ',
      '  WWWWWWWWWWWWWWWW  ',
      '  WWWWWWWWWWWWWWWW  ',
      '  WWWWWWWWWWWWWWWW  ',
    ],
  },
  garden: {
    palette: { D: '#6e452c', d: '#54331f' },
    rows: [
      '  DDDDDDDDDDDDDDDDDDDDDD  ',
      '  DDDDDDDDDDDDDDDDDDDDDD  ',
      '  DDDdDDDDDDDDDDDDDDDDDD  ',
      '  DDDDDDDDDDDDDDDDDDDDDD  ',
      '  DDDDDDDDDdDDDDDDDDDDDD  ',
      '  DDDDDDDDDDDDDDDDDDDDDD  ',
      '  DDDDDDDDDDDDDDDDDDDdDD  ',
      '  DDDDDDDDDDDDDDDDDDDDDD  ',
    ],
  },
};

export function spriteSize(sprite) {
  const rows = sprite.rows;
  const h = rows.length;
  const w = Math.max(...rows.map((r) => r.length));
  return { w, h };
}

export function drawSprite(ctx, sprite, x, y, scale = 1) {
  for (let row = 0; row < sprite.rows.length; row++) {
    const line = sprite.rows[row];
    for (let col = 0; col < line.length; col++) {
      const ch = line[col];
      if (ch === ' ' || ch === '.') continue;
      const color = sprite.palette[ch];
      if (!color) continue;
      ctx.fillStyle = color;
      ctx.fillRect(x + col * scale, y + row * scale, scale, scale);
    }
  }
}
