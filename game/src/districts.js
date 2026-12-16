// The eight districts of Bramblewick. Each one has its own riso inks, a backdrop printed under
// the props (never changed, so never a difference), and a recipe: which props stand where.
// Recipe rows: [kind, min, max, x0, x1, baseY0, baseY1, scale0, scale1, layer].

const TAU = Math.PI * 2;

/** A field of halftone dots, bigger toward `grow` (0 top, 1 bottom), the riso way to shade. */
function halftone(ctx, x, y, w, h, color, step, grow) {
  ctx.fillStyle = color;
  for (let sy = y + step / 2; sy < y + h; sy += step) {
    const t = (sy - y) / h;
    const r = step * 0.42 * (grow ? t : 1 - t);
    if (r < 0.4) continue;
    const offset = Math.round((sy - y) / step) % 2 ? step / 2 : 0;
    for (let sx = x + offset; sx < x + w; sx += step) {
      ctx.beginPath();
      ctx.arc(sx, sy, r, 0, TAU);
      ctx.fill();
    }
  }
}

function band(ctx, y, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(0, y, 600, h);
}

function waves(ctx, y0, y1, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  for (let y = y0; y < y1; y += 14) {
    ctx.beginPath();
    for (let x = 0; x <= 600; x += 6) ctx.lineTo(x, y + Math.sin(x / 18 + y) * 2.5);
    ctx.stroke();
  }
}

function skyline(ctx, base, color, heights, width) {
  ctx.fillStyle = color;
  for (let i = 0; i < heights.length; i += 1) {
    const h = heights[i];
    ctx.fillRect(i * width, base - h, width - 2, h);
    ctx.beginPath();
    ctx.moveTo(i * width - 3, base - h);
    ctx.lineTo(i * width + width / 2 - 1, base - h - 14);
    ctx.lineTo(i * width + width + 1, base - h);
    ctx.fill();
  }
}

export const DISTRICTS = [
  {
    key: 'quayside',
    name: 'Quayside',
    blurb: 'boats in, nets out',
    inks: { paper: '#f6eedf', sky: '#a8d8d4', sea: '#2f7f9c', ground: '#e3ae73', a: '#ef5b5b', b: '#2a9d8f', c: '#f6c445', d: '#3d5a98', key: '#232946', light: '#ffd84d' },
    backdrop(ctx, k) {
      band(ctx, 0, 230, k('sky'));
      halftone(ctx, 0, 0, 600, 230, k('paper'), 12, true);
      band(ctx, 230, 120, k('sea'));
      waves(ctx, 240, 345, 'rgba(255,255,255,0.28)');
      band(ctx, 345, 105, k('ground'));
      halftone(ctx, 0, 345, 600, 105, k('a'), 10, true);
      band(ctx, 342, 6, k('key'));
    },
    recipe: [
      ['orb', 1, 1, 80, 520, 100, 130, 0.8, 1, 0],
      ['cloud', 2, 3, 40, 560, 60, 150, 0.8, 1.2, 0],
      ['bird', 3, 4, 30, 570, 60, 200, 1, 1.3, 0],
      ['kite', 1, 1, 60, 540, 160, 200, 0.8, 1, 0],
      ['boat', 3, 3, 60, 540, 285, 330, 0.8, 1.1, 1],
      ['fish', 1, 2, 40, 560, 300, 330, 0.8, 1, 1],
      ['house', 3, 3, 70, 530, 350, 352, 0.85, 1, 2],
      ['pot', 1, 2, 30, 570, 352, 356, 0.9, 1.1, 2],
      ['lamp', 1, 2, 30, 570, 440, 446, 0.9, 1, 3],
      ['crate', 2, 3, 30, 570, 425, 446, 0.9, 1.1, 3],
      ['cat', 1, 2, 30, 570, 425, 446, 1, 1.2, 3],
    ],
  },
  {
    key: 'lantern-market',
    name: 'Lantern Market',
    blurb: 'stalls under strung light',
    inks: { paper: '#f7efe0', sky: '#2b2d5c', ground: '#4a3b6b', a: '#ff5c8a', b: '#36c5b0', c: '#ffb347', d: '#8e7cf0', key: '#141530', light: '#ffe680' },
    backdrop(ctx, k) {
      band(ctx, 0, 450, k('sky'));
      halftone(ctx, 0, 0, 600, 260, k('d'), 14, false);
      skyline(ctx, 250, '#22234a', [90, 130, 70, 150, 110, 80, 140, 100, 120, 60, 95, 135], 50);
      band(ctx, 250, 200, k('ground'));
      halftone(ctx, 0, 250, 600, 200, k('key'), 11, true);
    },
    recipe: [
      ['orb', 1, 1, 60, 540, 90, 110, 0.7, 0.9, 0],
      ['star', 4, 6, 20, 580, 20, 140, 0.8, 1.2, 0],
      ['bunting', 2, 2, 100, 500, 150, 190, 1, 1.2, 0],
      ['lantern', 4, 5, 30, 570, 200, 230, 0.9, 1.2, 0],
      ['awning', 3, 3, 90, 510, 350, 360, 0.9, 1.05, 1],
      ['sign', 1, 2, 40, 560, 250, 270, 0.9, 1, 1],
      ['bottle', 1, 2, 40, 560, 420, 440, 1, 1.2, 2],
      ['umbrella', 1, 2, 30, 570, 430, 446, 0.9, 1.1, 2],
      ['cat', 1, 1, 30, 570, 430, 446, 1, 1.2, 2],
      ['crate', 1, 2, 30, 570, 425, 446, 0.9, 1, 2],
      ['pot', 1, 1, 30, 570, 430, 446, 1, 1.1, 2],
    ],
  },
  {
    key: 'glasshouse',
    name: 'Glasshouse',
    blurb: 'warm panes, wet soil',
    inks: { paper: '#f3f0e2', sky: '#d4eec5', ground: '#7a5c3e', a: '#e86a92', b: '#3fa34d', c: '#f2c14e', d: '#5b8def', key: '#1f3326', light: '#fff3a0' },
    backdrop(ctx, k) {
      band(ctx, 0, 450, k('sky'));
      ctx.strokeStyle = k('b');
      ctx.globalAlpha = 0.35;
      ctx.lineWidth = 4;
      for (let x = 0; x <= 600; x += 75) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, 330);
        ctx.stroke();
      }
      for (let y = 40; y <= 330; y += 70) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(600, y);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      halftone(ctx, 0, 0, 600, 330, k('paper'), 13, false);
      band(ctx, 330, 22, k('key'));
      band(ctx, 352, 98, k('ground'));
      halftone(ctx, 0, 352, 600, 98, k('key'), 9, true);
    },
    recipe: [
      ['clock', 1, 1, 80, 520, 90, 120, 1, 1.1, 0],
      ['bird', 1, 2, 30, 570, 60, 160, 1, 1.2, 0],
      ['weed', 3, 4, 30, 570, 326, 330, 0.9, 1.2, 1],
      ['pot', 4, 5, 30, 570, 326, 330, 1, 1.25, 1],
      ['bottle', 1, 1, 30, 570, 326, 330, 1, 1.1, 1],
      ['tree', 2, 2, 60, 540, 430, 446, 1, 1.2, 2],
      ['weed', 1, 2, 30, 570, 430, 446, 1.1, 1.4, 2],
      ['pot', 1, 2, 30, 570, 430, 446, 1.2, 1.4, 2],
      ['cat', 1, 1, 30, 570, 430, 446, 1, 1.2, 2],
      ['crate', 1, 1, 30, 570, 430, 446, 1, 1.1, 2],
    ],
  },
  {
    key: 'rooftops',
    name: 'Rooftops',
    blurb: 'chimneys and a tall moon',
    inks: { paper: '#f1ece2', sky: '#1f3a5f', ground: '#4b5d7e', a: '#f25f5c', b: '#70c1b3', c: '#ffe066', d: '#b388eb', key: '#10172a', light: '#fff0a6' },
    backdrop(ctx, k) {
      band(ctx, 0, 450, k('sky'));
      halftone(ctx, 0, 0, 600, 300, k('d'), 15, false);
      skyline(ctx, 300, '#2c4a72', [60, 90, 40, 110, 70, 50, 95, 80, 65, 100, 45, 85], 50);
      band(ctx, 300, 150, k('ground'));
      ctx.fillStyle = k('key');
      for (let x = -20; x < 620; x += 30) {
        ctx.beginPath();
        ctx.moveTo(x, 450);
        ctx.lineTo(x + 30, 300);
        ctx.lineTo(x + 33, 300);
        ctx.lineTo(x + 3, 450);
        ctx.fill();
      }
    },
    recipe: [
      ['orb', 1, 1, 80, 520, 110, 130, 1, 1.15, 0],
      ['star', 5, 7, 20, 580, 20, 170, 0.8, 1.2, 0],
      ['cloud', 1, 2, 40, 560, 60, 150, 0.7, 0.9, 0],
      ['kite', 1, 1, 60, 540, 150, 200, 0.8, 0.9, 0],
      ['house', 4, 4, 60, 540, 330, 338, 0.85, 1, 1],
      ['lantern', 1, 2, 30, 570, 240, 260, 0.9, 1, 1],
      ['cat', 2, 2, 30, 570, 425, 440, 1.1, 1.3, 2],
      ['bird', 1, 2, 30, 570, 420, 440, 1, 1.2, 2],
      ['pot', 1, 2, 30, 570, 425, 440, 1, 1.2, 2],
      ['lamp', 1, 1, 30, 570, 440, 446, 0.9, 1, 2],
    ],
  },
  {
    key: 'reading-room',
    name: 'Reading Room',
    blurb: 'shelves, a clock, a sleeping cat',
    inks: { paper: '#f5eedd', sky: '#cdb89a', ground: '#8b5e3c', a: '#d1495b', b: '#00798c', c: '#edae49', d: '#30638e', key: '#2b2118', light: '#ffe08a' },
    backdrop(ctx, k) {
      band(ctx, 0, 450, k('sky'));
      halftone(ctx, 0, 0, 600, 360, k('ground'), 12, false);
      ctx.fillStyle = k('ground');
      for (const y of [150, 250, 350]) ctx.fillRect(0, y, 600, 10);
      band(ctx, 360, 90, k('ground'));
      halftone(ctx, 0, 360, 600, 90, k('key'), 10, true);
    },
    recipe: [
      ['clock', 1, 1, 260, 340, 70, 80, 1.1, 1.2, 0],
      ['books', 3, 4, 30, 570, 150, 150, 0.9, 1.1, 0],
      ['bottle', 1, 2, 30, 570, 150, 150, 0.9, 1.1, 0],
      ['books', 3, 4, 30, 570, 250, 250, 0.9, 1.1, 1],
      ['pot', 1, 1, 30, 570, 250, 250, 1, 1.1, 1],
      ['bird', 1, 1, 30, 570, 250, 250, 1, 1.2, 1],
      ['books', 2, 3, 30, 570, 350, 350, 0.9, 1.1, 2],
      ['bottle', 1, 1, 30, 570, 350, 350, 1, 1.1, 2],
      ['lamp', 1, 1, 30, 570, 440, 446, 0.85, 0.95, 3],
      ['cat', 1, 2, 30, 570, 430, 446, 1.2, 1.4, 3],
      ['weed', 1, 2, 30, 570, 430, 446, 1, 1.2, 3],
      ['bench', 1, 1, 120, 480, 440, 446, 1.1, 1.2, 3],
    ],
  },
  {
    key: 'orchard',
    name: 'Orchard',
    blurb: 'apples, kites, a long hill',
    inks: { paper: '#fbf1e1', sky: '#ffd6a5', ground: '#9bc97a', a: '#e63946', b: '#2d6a4f', c: '#f4a261', d: '#457b9d', key: '#2b2d42', light: '#fff1a8' },
    backdrop(ctx, k) {
      band(ctx, 0, 450, k('sky'));
      halftone(ctx, 0, 0, 600, 250, k('c'), 13, true);
      ctx.fillStyle = k('ground');
      ctx.beginPath();
      ctx.moveTo(0, 260);
      ctx.quadraticCurveTo(200, 190, 380, 240);
      ctx.quadraticCurveTo(500, 270, 600, 230);
      ctx.lineTo(600, 450);
      ctx.lineTo(0, 450);
      ctx.fill();
      halftone(ctx, 0, 260, 600, 190, k('b'), 11, true);
    },
    recipe: [
      ['orb', 1, 1, 60, 540, 100, 120, 0.9, 1.1, 0],
      ['cloud', 2, 3, 40, 560, 60, 160, 0.8, 1.2, 0],
      ['kite', 2, 2, 60, 540, 140, 200, 0.8, 1, 0],
      ['bird', 2, 3, 30, 570, 50, 180, 1, 1.2, 0],
      ['tree', 4, 5, 40, 560, 300, 330, 0.8, 1, 1],
      ['house', 1, 1, 80, 520, 290, 300, 0.75, 0.8, 1],
      ['tree', 2, 2, 40, 560, 425, 446, 1.05, 1.2, 2],
      ['crate', 2, 2, 30, 570, 425, 446, 1, 1.1, 2],
      ['cat', 1, 1, 30, 570, 430, 446, 1.1, 1.2, 2],
      ['pot', 1, 1, 30, 570, 430, 446, 1, 1.1, 2],
    ],
  },
  {
    key: 'tide-pools',
    name: 'Tide Pools',
    blurb: 'under the pier at low water',
    inks: { paper: '#eef6ef', sky: '#7fd1c7', ground: '#f1d8a8', a: '#ff7f50', b: '#6a4c93', c: '#ffca3a', d: '#1982c4', key: '#0b2545', light: '#fff6b0' },
    backdrop(ctx, k) {
      band(ctx, 0, 450, k('sky'));
      halftone(ctx, 0, 0, 600, 360, k('d'), 12, true);
      ctx.fillStyle = 'rgba(255,255,255,0.18)';
      for (let i = 0; i < 6; i += 1) {
        ctx.beginPath();
        ctx.moveTo(60 + i * 100, 0);
        ctx.lineTo(110 + i * 100, 0);
        ctx.lineTo(40 + i * 100, 360);
        ctx.lineTo(10 + i * 100, 360);
        ctx.fill();
      }
      ctx.fillStyle = k('ground');
      ctx.beginPath();
      ctx.moveTo(0, 370);
      ctx.quadraticCurveTo(300, 330, 600, 375);
      ctx.lineTo(600, 450);
      ctx.lineTo(0, 450);
      ctx.fill();
      halftone(ctx, 0, 360, 600, 90, k('c'), 9, true);
    },
    recipe: [
      ['fish', 5, 6, 40, 560, 60, 300, 0.9, 1.4, 0],
      ['star', 2, 3, 20, 580, 30, 280, 0.8, 1.1, 0],
      ['boat', 1, 1, 100, 500, 40, 40, 0.8, 0.8, 0],
      ['weed', 4, 5, 30, 570, 370, 400, 1, 1.5, 1],
      ['shell', 3, 4, 30, 570, 415, 446, 1, 1.3, 2],
      ['bottle', 1, 1, 30, 570, 425, 446, 1, 1.1, 2],
      ['crate', 1, 1, 30, 570, 430, 446, 0.9, 1, 2],
      ['fish', 1, 2, 40, 560, 330, 360, 0.8, 1, 1],
    ],
  },
  {
    key: 'station',
    name: 'Station',
    blurb: 'the 6:40 is late again',
    inks: { paper: '#f6f0ea', sky: '#e7d6f2', ground: '#9a8c98', a: '#ff6b35', b: '#004e89', c: '#f7c548', d: '#1a936f', key: '#22223b', light: '#fff0a0' },
    backdrop(ctx, k) {
      band(ctx, 0, 450, k('sky'));
      halftone(ctx, 0, 0, 600, 300, k('b'), 14, false);
      band(ctx, 60, 18, k('key'));
      for (let x = 30; x < 600; x += 140) {
        ctx.fillStyle = k('key');
        ctx.fillRect(x, 78, 10, 250);
      }
      band(ctx, 300, 30, k('b'));
      ctx.fillStyle = k('paper');
      for (let x = 10; x < 600; x += 60) ctx.fillRect(x, 307, 40, 14);
      band(ctx, 330, 120, k('ground'));
      band(ctx, 330, 8, k('c'));
      halftone(ctx, 0, 338, 600, 112, k('key'), 10, true);
    },
    recipe: [
      ['clock', 1, 1, 120, 480, 140, 150, 1.1, 1.2, 0],
      ['sign', 2, 2, 40, 560, 160, 190, 1, 1.1, 0],
      ['bunting', 1, 1, 100, 500, 110, 120, 1, 1.1, 0],
      ['bird', 2, 3, 30, 570, 50, 100, 1, 1.2, 0],
      ['lamp', 2, 2, 40, 560, 330, 332, 0.9, 1, 1],
      ['bench', 2, 2, 80, 520, 380, 400, 1, 1.1, 1],
      ['umbrella', 2, 3, 30, 570, 420, 446, 1, 1.2, 2],
      ['crate', 1, 2, 30, 570, 425, 446, 0.9, 1, 2],
      ['cat', 1, 1, 30, 570, 430, 446, 1.1, 1.2, 2],
      ['books', 1, 1, 30, 570, 430, 446, 1, 1.1, 2],
    ],
  },
];
