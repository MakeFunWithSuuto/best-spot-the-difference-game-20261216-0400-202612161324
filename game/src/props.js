// The props a Bramblewick print is made of. Each kind says how big it stands (its box, for hit
// tests and fair placement), which kinds of change it can carry, and how to print it. A painter
// draws in the prop's own units: (0, 0) is the middle of its base and it grows upward (-y).
// Every field a change can touch (ink, ink2, count, pattern, lit, tilt, flip) shows in the paint.

const TAU = Math.PI * 2;

function path(ctx, points) {
  ctx.beginPath();
  ctx.moveTo(points[0], points[1]);
  for (let i = 2; i < points.length; i += 2) ctx.lineTo(points[i], points[i + 1]);
  ctx.closePath();
}

function fillPath(ctx, points, color) {
  path(ctx, points);
  ctx.fillStyle = color;
  ctx.fill();
}

function disc(ctx, x, y, r, color) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fillStyle = color;
  ctx.fill();
}

function box(ctx, x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}

function line(ctx, x1, y1, x2, y2, color, width) {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.stroke();
}

/**
 * Overprints a pattern inside the current path: 0 plain, 1 stripes, 2 dots. The path must be
 * set (beginPath ... closePath) before the call.
 */
function overprint(ctx, pattern, color, x, y, w, h) {
  if (pattern === 0) return;
  ctx.save();
  ctx.clip();
  ctx.fillStyle = color;
  if (pattern === 1) {
    for (let sx = x; sx < x + w; sx += 10) ctx.fillRect(sx, y, 5, h);
  } else {
    for (let sy = y + 4; sy < y + h; sy += 9) {
      for (let sx = x + ((sy / 9) % 2 ? 4 : 8); sx < x + w; sx += 9) {
        ctx.beginPath();
        ctx.arc(sx, sy, 2.2, 0, TAU);
        ctx.fill();
      }
    }
  }
  ctx.restore();
}

function star(ctx, x, y, outer, inner, color) {
  ctx.beginPath();
  for (let i = 0; i < 10; i += 1) {
    const r = i % 2 ? inner : outer;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
  }
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}

function glow(ctx, x, y, r, color) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
}

/** The kinds of change: the quiet ones (tilt, count, pattern, light) are the hard ones to see. */
export const CHANGE_KINDS = ['vanish', 'appear', 'recolor', 'shift', 'resize', 'mirror', 'tilt', 'count', 'pattern', 'light'];
export const QUIET_KINDS = new Set(['tilt', 'count', 'pattern', 'light']);

/**
 * What a found card says changed, given the prop before and after: short enough for a card.
 * A countable prop names what it counts (`counts`), so a count change reads "one more apple".
 */
export function describeChange(kind, before, after) {
  const spec = PROPS[before.kind];
  switch (kind) {
    case 'vanish': return 'gone';
    case 'appear': return 'added';
    case 'recolor': return 'new colour';
    case 'shift': return 'moved over';
    case 'resize': return after.scale > before.scale ? 'bigger' : 'smaller';
    case 'mirror': return 'turned around';
    case 'tilt': return spec.tiltIsHands ? 'hands moved' : 'tilted';
    case 'count': return `${after.count > before.count ? 'one more' : 'one fewer'} ${spec.counts}`;
    case 'pattern': return spec.patternIsEmblem ? 'new emblem' : 'new pattern';
    case 'light':
      if (spec.lightIsPhase) return 'new phase';
      return after.lit ? 'lit up' : 'gone dark';
    default: return kind;
  }
}

export const PROPS = {
  house: {
    name: 'house',
    box: (p) => [104, 112 + (p.extra ? 8 : 0)],
    changes: ['recolor', 'count', 'light', 'pattern'],
    range: { count: [1, 4] },
    counts: 'window',
    paint(ctx, p, c) {
      box(ctx, -45, -70, 90, 70, c(p.ink));
      path(ctx, [-52, -68, 0, -110, 52, -68]);
      ctx.fillStyle = c(p.ink2);
      ctx.fill();
      overprint(ctx, p.pattern, c('key'), -52, -110, 104, 42);
      if (p.extra) box(ctx, 22, -112, 12, 26, c(p.ink2));
      const gap = 90 / (p.count + 1);
      for (let i = 0; i < p.count; i += 1) {
        const wx = -45 + gap * (i + 1) - 7;
        box(ctx, wx, -58, 14, 17, p.lit ? c('light') : c('key'));
        line(ctx, wx + 7, -58, wx + 7, -41, c(p.ink), 1.5);
      }
      box(ctx, -9, -26, 18, 26, c('key'));
    },
  },
  tree: {
    name: 'tree',
    box: () => [76, 104],
    changes: ['recolor', 'count', 'resize', 'vanish', 'shift'],
    range: { count: [2, 6] },
    counts: 'apple',
    paint(ctx, p, c) {
      box(ctx, -6, -42, 12, 42, c('key'));
      disc(ctx, 0, -70, 30, c(p.ink));
      disc(ctx, -20, -56, 22, c(p.ink));
      disc(ctx, 20, -56, 22, c(p.ink));
      const spots = [[-14, -76], [12, -82], [-24, -52], [22, -54], [0, -58], [6, -94]];
      for (let i = 0; i < p.count; i += 1) disc(ctx, spots[i][0], spots[i][1], 5, c(p.ink2));
    },
  },
  boat: {
    name: 'boat',
    box: () => [104, 92],
    changes: ['mirror', 'recolor', 'pattern', 'shift', 'vanish'],
    paint(ctx, p, c) {
      fillPath(ctx, [-52, -20, 52, -20, 38, 0, -38, 0], c(p.ink));
      line(ctx, 0, -20, 0, -90, c('key'), 3);
      path(ctx, [4, -86, 4, -26, 44, -26]);
      ctx.fillStyle = c(p.ink2);
      ctx.fill();
      path(ctx, [4, -86, 4, -26, 44, -26]);
      overprint(ctx, p.pattern, c('paper'), 4, -86, 40, 60);
      fillPath(ctx, [0, -90, -16, -85, 0, -80], c('key'));
    },
  },
  lantern: {
    name: 'lantern',
    box: () => [30, 52],
    changes: ['light', 'recolor', 'vanish', 'appear', 'shift'],
    paint(ctx, p, c) {
      if (p.lit) glow(ctx, 0, -24, 34, c('light'));
      line(ctx, 0, -52, 0, -40, c('key'), 2);
      ctx.beginPath();
      ctx.ellipse(0, -24, 12, 16, 0, 0, TAU);
      ctx.fillStyle = p.lit ? c('light') : c(p.ink);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(0, -24, 6, 16, 0, 0, TAU);
      ctx.fillStyle = c(p.ink);
      ctx.globalAlpha *= 0.55;
      ctx.fill();
      ctx.globalAlpha /= 0.55;
      box(ctx, -7, -42, 14, 4, c('key'));
      box(ctx, -7, -10, 14, 4, c('key'));
    },
  },
  cat: {
    name: 'cat',
    box: () => [48, 48],
    changes: ['mirror', 'recolor', 'vanish', 'appear'],
    paint(ctx, p, c) {
      ctx.beginPath();
      ctx.moveTo(-12, -6);
      ctx.quadraticCurveTo(-34, -10, -24, -30);
      ctx.strokeStyle = c(p.ink);
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(0, -16, 15, 16, 0, 0, TAU);
      ctx.fillStyle = c(p.ink);
      ctx.fill();
      disc(ctx, 7, -36, 10, c(p.ink));
      fillPath(ctx, [0, -42, 2, -52, 7, -44], c(p.ink));
      fillPath(ctx, [9, -45, 14, -53, 16, -42], c(p.ink));
      disc(ctx, 11, -37, 2, c('light'));
    },
  },
  bird: {
    name: 'bird',
    box: () => [30, 22],
    changes: ['mirror', 'recolor', 'vanish', 'appear', 'shift'],
    paint(ctx, p, c) {
      fillPath(ctx, [-10, -8, -18, -14, -16, -4], c(p.ink));
      ctx.beginPath();
      ctx.ellipse(0, -8, 11, 7, 0, 0, TAU);
      ctx.fillStyle = c(p.ink);
      ctx.fill();
      disc(ctx, 9, -14, 5.5, c(p.ink));
      fillPath(ctx, [14, -15, 20, -13, 14, -11], c('light'));
      disc(ctx, 10, -15, 1.4, c('paper'));
    },
  },
  crate: {
    name: 'crate',
    box: (p) => [48, 36 * p.count + 4],
    changes: ['count', 'recolor', 'pattern', 'shift'],
    range: { count: [1, 3] },
    counts: 'crate',
    paint(ctx, p, c) {
      for (let i = 0; i < p.count; i += 1) {
        const y = -36 * (i + 1);
        const x = i % 2 ? -20 : -23;
        ctx.beginPath();
        ctx.rect(x, y, 44, 34);
        ctx.fillStyle = c(p.ink);
        ctx.fill();
        ctx.beginPath();
        ctx.rect(x, y, 44, 34);
        overprint(ctx, p.pattern, c(p.ink2), x, y, 44, 34);
        line(ctx, x + 3, y + 3, x + 41, y + 31, c('key'), 2);
        ctx.strokeStyle = c('key');
        ctx.lineWidth = 2;
        ctx.strokeRect(x + 1, y + 1, 42, 32);
      }
    },
  },
  pot: {
    name: 'flowerpot',
    box: () => [44, 64],
    changes: ['count', 'recolor', 'vanish', 'appear'],
    range: { count: [1, 4] },
    counts: 'flower',
    paint(ctx, p, c) {
      const heads = [[-12, -50], [10, -56], [0, -62], [16, -44]];
      for (let i = 0; i < p.count; i += 1) {
        line(ctx, 0, -24, heads[i][0], heads[i][1], c('key'), 2);
        disc(ctx, heads[i][0], heads[i][1], 7, c(p.ink2));
        disc(ctx, heads[i][0], heads[i][1], 2.5, c('light'));
      }
      fillPath(ctx, [-16, -26, 16, -26, 11, 0, -11, 0], c(p.ink));
      box(ctx, -18, -30, 36, 6, c(p.ink));
    },
  },
  awning: {
    name: 'market stall',
    box: () => [136, 104],
    changes: ['pattern', 'recolor', 'count'],
    range: { count: [2, 6] },
    counts: 'melon',
    paint(ctx, p, c) {
      line(ctx, -58, -78, -58, 0, c('key'), 4);
      line(ctx, 58, -78, 58, 0, c('key'), 4);
      box(ctx, -62, -36, 124, 36, c(p.ink));
      for (let i = 0; i < p.count; i += 1) disc(ctx, -48 + i * 19, -42, 8, c(p.ink2));
      path(ctx, [-68, -104, 68, -104, 62, -80, -62, -80]);
      ctx.fillStyle = c(p.ink2);
      ctx.fill();
      path(ctx, [-68, -104, 68, -104, 62, -80, -62, -80]);
      overprint(ctx, p.pattern, c('paper'), -68, -104, 136, 24);
      for (let x = -62; x < 62; x += 16) {
        ctx.beginPath();
        ctx.arc(x + 8, -80, 8, 0, Math.PI);
        ctx.fillStyle = c(p.ink2);
        ctx.fill();
      }
    },
  },
  clock: {
    name: 'clock',
    box: () => [60, 60],
    changes: ['tilt', 'recolor'],
    tiltIsHands: true,
    paint(ctx, p, c) {
      disc(ctx, 0, -30, 28, c(p.ink));
      disc(ctx, 0, -30, 22, c('paper'));
      for (let i = 0; i < 12; i += 1) {
        const a = (i * TAU) / 12;
        line(ctx, Math.cos(a) * 17, -30 + Math.sin(a) * 17, Math.cos(a) * 20, -30 + Math.sin(a) * 20, c('key'), 1.5);
      }
      const hour = p.tilt * 3 - Math.PI / 2;
      const minute = p.tilt * 36 - Math.PI / 2;
      line(ctx, 0, -30, Math.cos(hour) * 11, -30 + Math.sin(hour) * 11, c('key'), 3.5);
      line(ctx, 0, -30, Math.cos(minute) * 17, -30 + Math.sin(minute) * 17, c(p.ink2), 2.5);
      disc(ctx, 0, -30, 2.5, c('key'));
    },
  },
  bunting: {
    name: 'bunting',
    box: () => [150, 42],
    changes: ['count', 'recolor'],
    range: { count: [4, 8] },
    counts: 'flag',
    paint(ctx, p, c) {
      ctx.beginPath();
      ctx.moveTo(-72, -40);
      ctx.quadraticCurveTo(0, -20, 72, -40);
      ctx.strokeStyle = c('key');
      ctx.lineWidth = 1.5;
      ctx.stroke();
      for (let i = 0; i < p.count; i += 1) {
        const t = (i + 0.5) / p.count;
        const x = -72 + 144 * t;
        const y = -40 + 40 * t * (1 - t) * 1.0;
        fillPath(ctx, [x - 8, y, x + 8, y, x, y + 18], c(i % 2 ? p.ink2 : p.ink));
      }
    },
  },
  cloud: {
    name: 'cloud',
    box: () => [112, 50],
    changes: ['shift', 'resize', 'vanish', 'appear'],
    paint(ctx, p, c) {
      disc(ctx, -30, -16, 16, c('paper'));
      disc(ctx, -6, -26, 24, c('paper'));
      disc(ctx, 22, -20, 19, c('paper'));
      box(ctx, -40, -18, 76, 18, c('paper'));
    },
  },
  orb: {
    name: 'moon',
    lightIsPhase: true,
    box: () => [72, 72],
    changes: ['light', 'recolor', 'resize'],
    paint(ctx, p, c) {
      glow(ctx, 0, -36, 52, c('light'));
      ctx.beginPath();
      ctx.arc(0, -36, 32, 0, TAU);
      if (!p.lit) ctx.arc(14, -44, 28, 0, TAU, true);
      ctx.fillStyle = c(p.ink);
      ctx.fill('evenodd');
    },
  },
  fish: {
    name: 'fish',
    box: () => [64, 32],
    changes: ['mirror', 'recolor', 'pattern', 'shift', 'vanish'],
    paint(ctx, p, c) {
      fillPath(ctx, [-18, -16, -34, -28, -34, -4], c(p.ink2));
      ctx.beginPath();
      ctx.ellipse(2, -16, 24, 12, 0, 0, TAU);
      ctx.fillStyle = c(p.ink);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(2, -16, 24, 12, 0, 0, TAU);
      overprint(ctx, p.pattern, c(p.ink2), -22, -28, 48, 24);
      disc(ctx, 16, -19, 3.5, c('paper'));
      disc(ctx, 17, -19, 1.6, c('key'));
    },
  },
  umbrella: {
    name: 'umbrella',
    box: () => [76, 84],
    changes: ['pattern', 'recolor', 'tilt', 'vanish'],
    paint(ctx, p, c) {
      line(ctx, 0, -60, 0, -6, c('key'), 3);
      ctx.beginPath();
      ctx.arc(-6, -6, 6, 0, Math.PI);
      ctx.strokeStyle = c('key');
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, -56, 36, Math.PI, 0);
      ctx.closePath();
      ctx.fillStyle = c(p.ink);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(0, -56, 36, Math.PI, 0);
      ctx.closePath();
      overprint(ctx, p.pattern, c(p.ink2), -36, -92, 72, 36);
      line(ctx, 0, -92, 0, -98, c('key'), 3);
    },
  },
  bottle: {
    name: 'jars',
    box: (p) => [18 * p.count + 6, 42],
    changes: ['count', 'recolor'],
    range: { count: [1, 4] },
    counts: 'jar',
    paint(ctx, p, c) {
      const left = -9 * p.count;
      for (let i = 0; i < p.count; i += 1) {
        const x = left + i * 18;
        box(ctx, x + 2, -30, 14, 30, c(i % 2 ? p.ink2 : p.ink));
        box(ctx, x + 5, -38, 8, 8, c(i % 2 ? p.ink2 : p.ink));
        box(ctx, x + 4, -42, 10, 4, c('key'));
        box(ctx, x + 4, -22, 10, 8, c('paper'));
      }
    },
  },
  books: {
    name: 'books',
    box: (p) => [64, 13 * p.count + 4],
    changes: ['count', 'recolor', 'shift'],
    range: { count: [2, 5] },
    counts: 'book',
    paint(ctx, p, c) {
      for (let i = 0; i < p.count; i += 1) {
        const w = 56 - (i % 3) * 6;
        const x = -w / 2 + (i % 2 ? 4 : -3);
        const y = -13 * (i + 1);
        box(ctx, x, y, w, 12, c(i % 2 ? p.ink2 : p.ink));
        box(ctx, x + 4, y + 4, w - 12, 3, c('paper'));
      }
    },
  },
  sign: {
    name: 'shop sign',
    patternIsEmblem: true,
    box: () => [56, 70],
    changes: ['pattern', 'recolor', 'tilt'],
    paint(ctx, p, c) {
      line(ctx, -26, -68, 26, -68, c('key'), 3);
      line(ctx, -16, -68, -16, -52, c('key'), 1.5);
      line(ctx, 16, -68, 16, -52, c('key'), 1.5);
      box(ctx, -24, -52, 48, 34, c(p.ink));
      if (p.pattern === 0) disc(ctx, 0, -35, 10, c(p.ink2));
      else if (p.pattern === 1) star(ctx, 0, -35, 12, 5, c(p.ink2));
      else {
        disc(ctx, -6, -35, 7, c(p.ink2));
        box(ctx, -2, -37, 18, 4, c(p.ink2));
        box(ctx, 10, -37, 4, 9, c(p.ink2));
      }
    },
  },
  lamp: {
    name: 'street lamp',
    box: () => [36, 132],
    changes: ['light', 'recolor', 'tilt'],
    paint(ctx, p, c) {
      if (p.lit) glow(ctx, 0, -112, 46, c('light'));
      box(ctx, -3, -100, 6, 100, c(p.ink));
      box(ctx, -9, -6, 18, 6, c(p.ink));
      fillPath(ctx, [-12, -102, 12, -102, 8, -124, -8, -124], p.lit ? c('light') : c('key'));
      fillPath(ctx, [-14, -124, 14, -124, 0, -134], c(p.ink));
    },
  },
  kite: {
    name: 'kite',
    box: () => [48, 96],
    changes: ['recolor', 'pattern', 'tilt', 'shift', 'count'],
    range: { count: [1, 4] },
    counts: 'tail bow',
    paint(ctx, p, c) {
      ctx.beginPath();
      ctx.moveTo(0, -48);
      ctx.bezierCurveTo(-10, -32, 10, -16, 0, 0);
      ctx.strokeStyle = c('key');
      ctx.lineWidth = 1.5;
      ctx.stroke();
      for (let i = 0; i < p.count; i += 1) {
        const y = -40 + i * 11;
        fillPath(ctx, [-6, y - 3, 6, y + 3, 6, y - 3, -6, y + 3], c(p.ink2));
      }
      path(ctx, [0, -96, 20, -72, 0, -48, -20, -72]);
      ctx.fillStyle = c(p.ink);
      ctx.fill();
      path(ctx, [0, -96, 20, -72, 0, -48, -20, -72]);
      overprint(ctx, p.pattern, c(p.ink2), -20, -96, 40, 48);
      line(ctx, 0, -96, 0, -48, c('key'), 1.2);
      line(ctx, -20, -72, 20, -72, c('key'), 1.2);
    },
  },
  star: {
    name: 'star',
    box: () => [22, 22],
    changes: ['vanish', 'appear', 'shift'],
    paint(ctx, p, c) {
      star(ctx, 0, -11, 11, 4.5, c('light'));
    },
  },
  weed: {
    name: 'plant',
    box: () => [42, 72],
    changes: ['count', 'recolor', 'resize', 'mirror'],
    range: { count: [2, 5] },
    counts: 'leaf',
    paint(ctx, p, c) {
      for (let i = 0; i < p.count; i += 1) {
        const lean = (i - (p.count - 1) / 2) * 9 + 4;
        ctx.beginPath();
        ctx.moveTo(lean * 0.2 - 3, 0);
        ctx.quadraticCurveTo(lean - 6, -36, lean * 1.4, -64 + (i % 2) * 12);
        ctx.quadraticCurveTo(lean + 6, -34, lean * 0.2 + 3, 0);
        ctx.fillStyle = c(i % 2 ? p.ink2 : p.ink);
        ctx.fill();
      }
    },
  },
  bench: {
    name: 'bench',
    box: () => [92, 44],
    changes: ['count', 'recolor', 'shift'],
    range: { count: [2, 4] },
    counts: 'slat',
    paint(ctx, p, c) {
      box(ctx, -40, -18, 6, 18, c('key'));
      box(ctx, 34, -18, 6, 18, c('key'));
      box(ctx, -46, -22, 92, 6, c(p.ink));
      for (let i = 0; i < p.count; i += 1) box(ctx, -44, -44 + i * (18 / p.count), 88, 4, c(p.ink));
    },
  },
  shell: {
    name: 'shell',
    box: () => [40, 30],
    changes: ['mirror', 'recolor', 'pattern', 'vanish', 'appear'],
    paint(ctx, p, c) {
      ctx.beginPath();
      ctx.moveTo(-18, 0);
      ctx.quadraticCurveTo(-20, -28, 4, -28);
      ctx.quadraticCurveTo(20, -26, 18, -10);
      ctx.quadraticCurveTo(14, 0, -18, 0);
      ctx.fillStyle = c(p.ink);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-18, 0);
      ctx.quadraticCurveTo(-20, -28, 4, -28);
      ctx.quadraticCurveTo(20, -26, 18, -10);
      ctx.quadraticCurveTo(14, 0, -18, 0);
      overprint(ctx, p.pattern, c(p.ink2), -20, -28, 40, 28);
      ctx.beginPath();
      ctx.arc(4, -12, 7, 0, Math.PI * 1.5);
      ctx.strokeStyle = c('key');
      ctx.lineWidth = 2;
      ctx.stroke();
    },
  },
};

/** The prop's box in scene units after its scale: [width, height]. */
export function propSize(prop) {
  const [w, h] = PROPS[prop.kind].box(prop);
  return [w * prop.scale, h * prop.scale];
}

/** The middle of the prop's box in scene units. */
export function propCentre(prop) {
  const [, h] = propSize(prop);
  return { x: prop.x, y: prop.y - h / 2 };
}
