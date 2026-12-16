// Draws the hunt screen: the two prints side by side under a burning fuse, a ring on every found
// difference on both prints, the twin cursor (your pointer echoed on the other print), the loupe,
// the counter of differences left and the tray of cards, one per difference.
import { FRAME, FUSE_WARNING, PANEL, PANEL_LEFT, PANEL_RIGHT, TRAY } from './tuning.js';
import { HUNT_BURNT, HUNT_CLEARED, loupeNow, remaining, starsFor } from './hunt.js';
import { drawPanelEffects, shakeOffset } from './effects.js';

const TAU = Math.PI * 2;
export const COLORS = {
  frame: '#191d36',
  frameLight: '#262b4d',
  mat: '#efe6d4',
  marker: '#ff2e88',
  markerInk: '#ffffff',
  reveal: '#ffb020',
  rope: '#c98b4a',
  ash: '#565b80',
  spark: '#ffcf3f',
  warn: '#ff4d4d',
  text: '#f4ecdc',
  dim: '#9aa0c8',
};
export const FONT = '"Trebuchet MS", "Segoe UI", sans-serif';
export const SERIF = 'Georgia, "Times New Roman", serif';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function capitalise(text) {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** Writes `text` at `size`, shrinking it until it fits `maxWidth`. */
function fitText(ctx, text, x, y, maxWidth, weight, size) {
  let px = size;
  ctx.font = `${weight} ${px}px ${FONT}`;
  while (px > 10 && ctx.measureText(text).width > maxWidth) {
    px -= 1;
    ctx.font = `${weight} ${px}px ${FONT}`;
  }
  ctx.fillText(text, x, y);
}

function popScale(age) {
  if (age >= 0.35) return 1;
  const t = age / 0.35;
  return 0.2 + 0.8 * t + Math.sin(t * Math.PI) * 0.35;
}

/** The lasting mark on a found difference: a fat pink ring, a white keyline and its number. */
function drawFoundMarker(ctx, change, order, age) {
  const k = popScale(age);
  const r = change.r * k;
  ctx.lineWidth = 7.5;
  ctx.strokeStyle = COLORS.markerInk;
  ctx.beginPath();
  ctx.arc(change.x, change.y, r, 0, TAU);
  ctx.stroke();
  ctx.lineWidth = 4.5;
  ctx.strokeStyle = COLORS.marker;
  ctx.stroke();
  const bx = change.x + r * 0.72;
  const by = change.y - r * 0.72;
  ctx.fillStyle = COLORS.marker;
  ctx.beginPath();
  ctx.arc(bx, by, 13, 0, TAU);
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = COLORS.markerInk;
  ctx.stroke();
  ctx.fillStyle = COLORS.markerInk;
  ctx.font = `700 16px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(order), bx, by + 1);
  ctx.textBaseline = 'alphabetic';
}

/** A difference the fuse ran out on: a dashed amber ring. */
function drawMissedMarker(ctx, change) {
  ctx.setLineDash([10, 8]);
  ctx.lineWidth = 5;
  ctx.strokeStyle = COLORS.reveal;
  ctx.beginPath();
  ctx.arc(change.x, change.y, change.r, 0, TAU);
  ctx.stroke();
  ctx.setLineDash([]);
}

function drawTwinCursor(ctx, x, y, echo) {
  ctx.strokeStyle = echo ? 'rgba(25,29,54,0.75)' : '#191d36';
  ctx.lineWidth = echo ? 2 : 3;
  if (echo) ctx.setLineDash([5, 4]);
  ctx.beginPath();
  ctx.arc(x, y, 16, 0, TAU);
  ctx.moveTo(x - 26, y);
  ctx.lineTo(x - 8, y);
  ctx.moveTo(x + 8, y);
  ctx.lineTo(x + 26, y);
  ctx.moveTo(x, y - 26);
  ctx.lineTo(x, y - 8);
  ctx.moveTo(x, y + 8);
  ctx.lineTo(x, y + 26);
  ctx.stroke();
  ctx.setLineDash([]);
}

/** The loupe: a brass lens that magnifies the reprint where it rests, closing in on a change. */
function drawLoupe(ctx, view, lens, magnify) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(lens.x, lens.y, lens.r, 0, TAU);
  ctx.clip();
  if (magnify) {
    const zoom = 1.6;
    const source = view.panels.right;
    const scale = source.width / PANEL.width;
    const sw = (lens.r * 2) / zoom;
    ctx.drawImage(source, (lens.x - sw / 2) * scale, (lens.y - sw / 2) * scale, sw * scale, sw * scale, lens.x - lens.r, lens.y - lens.r, lens.r * 2, lens.r * 2);
  } else {
    ctx.fillStyle = 'rgba(255, 233, 160, 0.22)';
    ctx.fillRect(lens.x - lens.r, lens.y - lens.r, lens.r * 2, lens.r * 2);
  }
  if (lens.settled) {
    ctx.setLineDash([8, 6]);
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = COLORS.reveal;
    ctx.beginPath();
    ctx.arc(lens.change.x, lens.change.y, Math.min(lens.r - 8, lens.change.r * 0.8), 0, TAU);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.restore();
  ctx.lineWidth = 8;
  ctx.strokeStyle = '#b8893a';
  ctx.beginPath();
  ctx.arc(lens.x, lens.y, lens.r, 0, TAU);
  ctx.stroke();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#f7d78a';
  ctx.stroke();
  const hx = lens.x + lens.r * 0.72;
  const hy = lens.y + lens.r * 0.72;
  ctx.lineWidth = 11;
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#6b4a22';
  ctx.beginPath();
  ctx.moveTo(hx, hy);
  ctx.lineTo(hx + 30, hy + 30);
  ctx.stroke();
}

function drawPanel(ctx, view, side, origin, now) {
  const { hunt, fx } = view;
  const warn = hunt.seconds <= FUSE_WARNING && hunt.status === 'on';
  const pulse = warn ? 0.5 + 0.5 * Math.sin(now * 8) : 0;
  roundRect(ctx, origin.x - 8, origin.y - 8, PANEL.width + 16, PANEL.height + 16, 6);
  ctx.fillStyle = warn ? `rgba(255, 77, 77, ${0.55 + pulse * 0.45})` : COLORS.mat;
  ctx.fill();
  ctx.drawImage(view.panels[side], origin.x, origin.y, PANEL.width, PANEL.height);

  ctx.save();
  ctx.translate(origin.x, origin.y);
  ctx.beginPath();
  ctx.rect(0, 0, PANEL.width, PANEL.height);
  ctx.clip();
  if (hunt.paused) {
    ctx.fillStyle = COLORS.frameLight;
    ctx.fillRect(0, 0, PANEL.width, PANEL.height);
  } else {
    hunt.found.forEach((entry, i) => drawFoundMarker(ctx, entry.change, i + 1, hunt.elapsed - entry.at));
    if (hunt.status === HUNT_BURNT) {
      for (const change of hunt.print.changes) {
        if (!hunt.found.some((entry) => entry.change === change)) drawMissedMarker(ctx, change);
      }
    }
    const lens = loupeNow(hunt);
    if (lens) drawLoupe(ctx, view, lens, side === 'right');
    drawPanelEffects(ctx, fx, COLORS.marker);
    if (view.cursor && hunt.status === 'on') drawTwinCursor(ctx, view.cursor.x, view.cursor.y, view.cursor.side !== side);
  }
  ctx.restore();

  const tag = side === 'left' ? 'Proof' : 'Reprint';
  ctx.font = `700 15px ${FONT}`;
  const w = ctx.measureText(tag).width + 20;
  roundRect(ctx, origin.x + 10, origin.y + PANEL.height - 32, w, 24, 12);
  ctx.fillStyle = 'rgba(25, 29, 54, 0.82)';
  ctx.fill();
  ctx.fillStyle = COLORS.text;
  ctx.textAlign = 'left';
  ctx.fillText(tag, origin.x + 20, origin.y + PANEL.height - 15);
}

/** The fuse along the top of both prints: rope ahead of the spark, ash behind it. */
function drawFuse(ctx, hunt, now) {
  const x0 = PANEL_LEFT.x;
  const x1 = PANEL_RIGHT.x + PANEL.width;
  const y = 80;
  const share = hunt.seconds / hunt.tier.seconds;
  const burnX = x0 + (x1 - x0) * share;
  const warn = hunt.seconds <= FUSE_WARNING;
  ctx.lineCap = 'round';
  ctx.setLineDash([3, 7]);
  ctx.lineWidth = 3;
  ctx.strokeStyle = COLORS.ash;
  ctx.beginPath();
  ctx.moveTo(burnX, y);
  ctx.lineTo(x1, y);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.lineWidth = 7;
  ctx.strokeStyle = warn ? COLORS.warn : COLORS.rope;
  ctx.beginPath();
  ctx.moveTo(x0, y);
  ctx.lineTo(burnX, y);
  ctx.stroke();
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(25,29,54,0.6)';
  for (let x = x0 + 6; x < burnX - 4; x += 12) {
    ctx.beginPath();
    ctx.moveTo(x, y - 3);
    ctx.lineTo(x + 5, y + 3);
    ctx.stroke();
  }
  if (hunt.status === 'on' && share > 0) {
    const flicker = 1 + 0.25 * Math.sin(now * 40);
    ctx.fillStyle = 'rgba(255, 140, 40, 0.35)';
    ctx.beginPath();
    ctx.arc(burnX, y, 18 * flicker, 0, TAU);
    ctx.fill();
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * TAU + now * 6;
      ctx.strokeStyle = i % 2 ? COLORS.spark : '#ff7a1a';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(burnX, y);
      ctx.lineTo(burnX + Math.cos(a) * 13 * flicker, y + Math.sin(a) * 13 * flicker);
      ctx.stroke();
    }
  }
  const secs = Math.ceil(hunt.seconds);
  const label = `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`;
  ctx.font = `700 17px ${FONT}`;
  ctx.textAlign = 'center';
  const lx = Math.min(x1 - 34, burnX + 52);
  roundRect(ctx, lx - 30, y - 12, 60, 24, 12);
  ctx.fillStyle = warn ? COLORS.warn : COLORS.frameLight;
  ctx.fill();
  ctx.fillStyle = COLORS.text;
  ctx.fillText(label, lx, y + 6);
}

/** The top bar: where you are, the big counter of differences left, points, streak, loupes. */
function drawTopBar(ctx, view) {
  const { hunt, title, subtitle } = view;
  ctx.textAlign = 'left';
  ctx.fillStyle = COLORS.text;
  ctx.font = `italic 700 30px ${SERIF}`;
  ctx.fillText(title, 28, 40);
  ctx.font = `15px ${FONT}`;
  ctx.fillStyle = COLORS.dim;
  ctx.fillText(subtitle, 30, 62);

  const total = hunt.print.changes.length;
  const left = remaining(hunt);
  const cx = FRAME.width / 2;
  ctx.textAlign = 'center';
  ctx.font = `700 34px ${FONT}`;
  if (hunt.status === HUNT_CLEARED) {
    ctx.fillStyle = COLORS.marker;
    ctx.fillText('Print cleared', cx - 50, 38);
    const stars = starsFor(hunt);
    ctx.font = `30px ${FONT}`;
    for (let i = 0; i < 3; i += 1) {
      ctx.fillStyle = i < stars ? COLORS.spark : COLORS.ash;
      ctx.fillText('★', cx + 100 + i * 30, 37);
    }
  } else if (hunt.status === HUNT_BURNT) {
    ctx.fillStyle = COLORS.reveal;
    ctx.fillText(`Fuse out: ${left} left hidden`, cx, 38);
  } else {
    ctx.fillStyle = COLORS.text;
    ctx.fillText(`${left} left to find`, cx, 38);
  }
  const gap = 24;
  const startX = cx - ((total - 1) * gap) / 2;
  for (let i = 0; i < total; i += 1) {
    const x = startX + i * gap;
    ctx.beginPath();
    ctx.arc(x, 56, 8, 0, TAU);
    if (i < hunt.found.length) {
      ctx.fillStyle = COLORS.marker;
      ctx.fill();
    } else {
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = COLORS.dim;
      ctx.stroke();
    }
  }

  ctx.textAlign = 'right';
  ctx.font = `700 24px ${FONT}`;
  ctx.fillStyle = COLORS.text;
  ctx.fillText(`${hunt.score} pts`, 1252, 34);
  ctx.font = `15px ${FONT}`;
  ctx.fillStyle = hunt.streak > 1 ? COLORS.spark : COLORS.dim;
  ctx.fillText(hunt.streak > 1 ? `streak x${hunt.streak}` : `misses ${hunt.misses}`, 1252, 56);
  for (let i = 0; i < Math.max(hunt.loupes, 3); i += 1) {
    const x = 1060 - i * 30;
    ctx.globalAlpha = i < hunt.loupes ? 1 : 0.25;
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#d9a845';
    ctx.beginPath();
    ctx.arc(x, 30, 9, 0, TAU);
    ctx.stroke();
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x + 7, 37);
    ctx.lineTo(x + 14, 44);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.font = `13px ${FONT}`;
  ctx.fillStyle = COLORS.dim;
  ctx.textAlign = 'right';
  ctx.fillText('H: loupe', 1074, 62);
}

/**
 * The evidence on a found card: the proof and the reprint cut out around the change, side by
 * side with an arrow, so the card shows what changed as well as saying it.
 */
function drawEvidence(ctx, view, change, x, y, width, size) {
  const gap = width - size * 2;
  const crop = change.r * 1.15;
  [['left', x], ['right', x + size + gap]].forEach(([side, cx]) => {
    const source = view.panels[side];
    const k = source.width / PANEL.width;
    ctx.save();
    roundRect(ctx, cx, y, size, size, 5);
    ctx.clip();
    ctx.drawImage(source, (change.x - crop) * k, (change.y - crop) * k, crop * 2 * k, crop * 2 * k, cx, y, size, size);
    ctx.restore();
    roundRect(ctx, cx, y, size, size, 5);
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = COLORS.frame;
    ctx.stroke();
  });
  ctx.fillStyle = COLORS.marker;
  ctx.textAlign = 'center';
  ctx.font = `700 16px ${FONT}`;
  ctx.fillText('→', x + width / 2, y + size / 2 + 6);
}

/** One card per difference: found ones carry their pink number, a before and after, and what changed. */
function drawTray(ctx, view) {
  const { hunt } = view;
  const changes = hunt.print.changes;
  const helpWidth = 236;
  const cardsWidth = TRAY.width - helpWidth - 12;
  const cardW = Math.min(132, (cardsWidth - (changes.length - 1) * 8) / changes.length);
  const y = TRAY.y;
  changes.forEach((change, i) => {
    const x = TRAY.x + i * (cardW + 8);
    const foundIndex = hunt.found.findIndex((entry) => entry.change === change);
    const order = foundIndex + 1;
    roundRect(ctx, x, y, cardW, 96, 8);
    if (foundIndex >= 0) {
      ctx.fillStyle = COLORS.mat;
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = COLORS.marker;
      ctx.stroke();
      ctx.fillStyle = COLORS.marker;
      ctx.beginPath();
      ctx.arc(x + 20, y + 22, 12, 0, TAU);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.font = `700 15px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText(String(order), x + 20, y + 27);
      ctx.textAlign = 'left';
      ctx.fillStyle = COLORS.frame;
      fitText(ctx, capitalise(change.what), x + 36, y + 27, cardW - 42, 700, 15);
      drawEvidence(ctx, view, change, x + 8, y + 38, cardW - 16, 36);
      ctx.textAlign = 'left';
      ctx.fillStyle = COLORS.frame;
      fitText(ctx, change.how, x + 10, y + 90, cardW - 16, 400, 14);
    } else {
      const shown = hunt.status === HUNT_BURNT;
      ctx.setLineDash([6, 5]);
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = shown ? COLORS.reveal : COLORS.dim;
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.textAlign = 'center';
      ctx.fillStyle = shown ? COLORS.reveal : COLORS.dim;
      if (shown) {
        fitText(ctx, capitalise(change.what), x + cardW / 2, y + 44, cardW - 12, 700, 15);
        fitText(ctx, change.how, x + cardW / 2, y + 64, cardW - 12, 400, 14);
      } else {
        ctx.font = `700 40px ${FONT}`;
        ctx.fillText('?', x + cardW / 2, y + 62);
      }
    }
  });
  const hx = TRAY.x + TRAY.width - helpWidth;
  roundRect(ctx, hx, y, helpWidth, 96, 8);
  ctx.fillStyle = COLORS.frameLight;
  ctx.fill();
  ctx.textAlign = 'left';
  ctx.font = `14px ${FONT}`;
  ctx.fillStyle = COLORS.dim;
  helpLines(hunt).forEach(([text, strong], i) => {
    ctx.font = `${strong ? 700 : 400} 14px ${FONT}`;
    ctx.fillStyle = strong ? COLORS.text : COLORS.dim;
    ctx.fillText(text, hx + 14, y + 22 + i * 21);
  });
}

/**
 * The four lines of the help box: how to play while the hunt is on, and once it is over, the
 * result and what each key does next (so the result never covers the prints).
 */
function helpLines(hunt) {
  if (hunt.status === HUNT_CLEARED) {
    return [[`${hunt.score} pts, ${hunt.misses} misses`, true], [`best streak x${hunt.bestStreak}`, false], ['Enter: next print', true], ['R: again   Esc: town map', false]];
  }
  if (hunt.status === HUNT_BURNT) {
    return [[`${remaining(hunt)} hidden, ringed in amber`, true], ['R: try this print again', true], ['Esc: town map', false], ['', false]];
  }
  return [['Click a change on either print', false], ['Arrows + Space: keyboard cursor', false], ['Miss: fuse loses 6 s', false], ['H loupe   P pause   M sound', false]];
}

export function drawHunt(ctx, view, now) {
  ctx.fillStyle = COLORS.frame;
  ctx.fillRect(0, 0, FRAME.width, FRAME.height);
  const dx = shakeOffset(view.fx);
  ctx.save();
  ctx.translate(dx, 0);
  drawPanel(ctx, view, 'left', PANEL_LEFT, now);
  drawPanel(ctx, view, 'right', PANEL_RIGHT, now);
  ctx.restore();
  drawFuse(ctx, view.hunt, now);
  drawTopBar(ctx, view);
  drawTray(ctx, view);
  if (view.fx.flash > 0) {
    ctx.fillStyle = `rgba(255, 46, 136, ${view.fx.flash})`;
    ctx.fillRect(0, 0, FRAME.width, FRAME.height);
  }
  if (view.hunt.paused) {
    ctx.textAlign = 'center';
    ctx.fillStyle = COLORS.text;
    ctx.font = `italic 700 40px ${SERIF}`;
    ctx.fillText('Paused: the prints are covered', FRAME.width / 2, 330);
    ctx.font = `16px ${FONT}`;
    ctx.fillStyle = COLORS.dim;
    ctx.fillText('P to go on', FRAME.width / 2, 362);
  }
}
