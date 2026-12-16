// The press's drawing primitives, shared by the props and the backdrops: flat shapes in one ink,
// overprinted stripes and dots, halftone fields and the glow of a lit lamp.

const TAU = Math.PI * 2;

export function path(ctx, points) {
  ctx.beginPath();
  ctx.moveTo(points[0], points[1]);
  for (let i = 2; i < points.length; i += 2) ctx.lineTo(points[i], points[i + 1]);
  ctx.closePath();
}

export function fillPath(ctx, points, color) {
  path(ctx, points);
  ctx.fillStyle = color;
  ctx.fill();
}

export function disc(ctx, x, y, r, color) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fillStyle = color;
  ctx.fill();
}

export function box(ctx, x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}

export function line(ctx, x1, y1, x2, y2, color, width) {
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
export function overprint(ctx, pattern, color, x, y, w, h) {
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

export function star(ctx, x, y, outer, inner, color) {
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

export function glow(ctx, x, y, r, color) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
}

/** A field of halftone dots, bigger toward `grow` (0 top, 1 bottom), the riso way to shade. */
export function halftone(ctx, x, y, w, h, color, step, grow) {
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

/** A full-width band of one ink across the panel. */
export function band(ctx, y, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(0, y, 600, h);
}

export function waves(ctx, y0, y1, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  for (let y = y0; y < y1; y += 14) {
    ctx.beginPath();
    for (let x = 0; x <= 600; x += 6) ctx.lineTo(x, y + Math.sin(x / 18 + y) * 2.5);
    ctx.stroke();
  }
}

/** A row of gabled houses far off, one height each. */
export function skyline(ctx, base, color, heights, width) {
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
