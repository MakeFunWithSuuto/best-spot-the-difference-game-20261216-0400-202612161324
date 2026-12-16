// The town map, the first screen: eight district cards, each with a thumbnail of its proof and
// three tiers of four prints (Morning, Dusk, Lamplight) as pips holding the stars earned. A pip
// opens its print; a locked tier shows what clears it. Also the daily print.
import { FRAME, PRINTS_PER_TIER, PRINTS_TO_UNLOCK, TIERS } from './tuning.js';
import { DISTRICTS } from './districts.js';
import { CHANGE_KINDS, PROPS } from './props.js';
import { clearedInTier, starsOf, tierOpen, totalStars } from './progress.js';
import { COLORS, FONT, SERIF } from './huntview.js';

const TAU = Math.PI * 2;
const CARD = { w: 290, h: 252, gapX: 13, gapY: 12, left: 40, top: 150 };
const THUMB = { w: 270, h: 118 };

function cardOrigin(index) {
  const col = index % 4;
  const row = Math.floor(index / 4);
  return { x: CARD.left + col * (CARD.w + CARD.gapX), y: CARD.top + row * (CARD.h + CARD.gapY) };
}

function pipCentre(index, tierIndex, printIndex) {
  const o = cardOrigin(index);
  return { x: o.x + 108 + printIndex * 40, y: o.y + 182 + tierIndex * 24 };
}

/** What a click on the map means: a print pip, a district card, the daily print or nothing. */
export function mapTarget(point, progress) {
  for (let d = 0; d < DISTRICTS.length; d += 1) {
    for (let t = 0; t < TIERS.length; t += 1) {
      for (let p = 0; p < PRINTS_PER_TIER; p += 1) {
        const c = pipCentre(d, t, p);
        if (Math.hypot(point.x - c.x, point.y - c.y) < 14) {
          return tierOpen(progress, d, t) ? { type: 'print', districtIndex: d, tierIndex: t, printIndex: p } : { type: 'locked', districtIndex: d };
        }
      }
    }
    const o = cardOrigin(d);
    if (point.x >= o.x && point.x <= o.x + CARD.w && point.y >= o.y && point.y <= o.y + CARD.h) return { type: 'district', districtIndex: d };
  }
  if (point.x >= 1000 && point.y >= 678 && point.y <= 712) return { type: 'daily' };
  return null;
}

function drawPip(ctx, x, y, stars, open, chosen) {
  ctx.beginPath();
  ctx.arc(x, y, 10, 0, TAU);
  if (stars > 0) {
    ctx.fillStyle = COLORS.marker;
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = `700 11px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('★'.repeat(stars), x, y + 4);
  } else {
    ctx.lineWidth = 2;
    ctx.strokeStyle = open ? COLORS.text : COLORS.ash;
    ctx.stroke();
  }
  if (chosen) {
    ctx.lineWidth = 2;
    ctx.strokeStyle = COLORS.spark;
    ctx.beginPath();
    ctx.arc(x, y, 14, 0, TAU);
    ctx.stroke();
  }
}

function drawCard(ctx, index, view) {
  const { progress, thumbs, selection } = view;
  const district = DISTRICTS[index];
  const o = cardOrigin(index);
  const chosen = selection.districtIndex === index;
  ctx.beginPath();
  ctx.roundRect(o.x, o.y, CARD.w, CARD.h, 10);
  ctx.fillStyle = COLORS.frameLight;
  ctx.fill();
  if (chosen) {
    ctx.lineWidth = 3;
    ctx.strokeStyle = COLORS.marker;
    ctx.stroke();
  }
  const thumb = thumbs[index];
  if (thumb) {
    const cropH = (thumb.width * THUMB.h) / THUMB.w;
    const cropY = (thumb.height - cropH) * 0.55;
    ctx.drawImage(thumb, 0, cropY, thumb.width, cropH, o.x + 10, o.y + 10, THUMB.w, THUMB.h);
  }
  ctx.textAlign = 'left';
  ctx.fillStyle = COLORS.text;
  ctx.font = `italic 700 21px ${SERIF}`;
  ctx.fillText(district.name, o.x + 12, o.y + 152);
  ctx.font = `13px ${FONT}`;
  ctx.fillStyle = COLORS.dim;
  ctx.fillText(district.blurb, o.x + 12, o.y + 168);
  TIERS.forEach((tier, t) => {
    const open = tierOpen(progress, index, t);
    const y = o.y + 186 + t * 24;
    ctx.textAlign = 'left';
    ctx.font = `${chosen && selection.tierIndex === t ? 700 : 400} 14px ${FONT}`;
    ctx.fillStyle = open ? COLORS.text : COLORS.ash;
    ctx.fillText(tier.name, o.x + 12, y);
    if (open) {
      for (let p = 0; p < PRINTS_PER_TIER; p += 1) {
        const c = pipCentre(index, t, p);
        drawPip(ctx, c.x, c.y, starsOf(progress, index, t, p), open, chosen && selection.tierIndex === t && selection.printIndex === p);
      }
    } else {
      const need = PRINTS_TO_UNLOCK - clearedInTier(progress, index, t - 1);
      ctx.font = `13px ${FONT}`;
      ctx.fillText(`opens after ${need} more ${TIERS[t - 1].name}`, o.x + 98, y);
    }
  });
}

export function drawMap(ctx, view, now) {
  const { progress } = view;
  ctx.fillStyle = COLORS.frame;
  ctx.fillRect(0, 0, FRAME.width, FRAME.height);
  ctx.textAlign = 'left';
  ctx.fillStyle = COLORS.text;
  ctx.font = `italic 700 56px ${SERIF}`;
  ctx.fillText('Bramblewick, Twice', 40, 78);
  ctx.font = `18px ${FONT}`;
  ctx.fillStyle = COLORS.dim;
  ctx.fillText('The town press printed every street twice. Find what changed between the proof and the reprint', 42, 110);
  ctx.fillText('before the fuse burns down.', 42, 132);

  ctx.textAlign = 'right';
  ctx.fillStyle = COLORS.text;
  ctx.font = `700 20px ${FONT}`;
  const kinds = Object.keys(PROPS).length;
  ctx.fillText(`${DISTRICTS.length} districts, ${DISTRICTS.length * TIERS.length * PRINTS_PER_TIER} prints`, 1240, 52);
  ctx.font = `15px ${FONT}`;
  ctx.fillStyle = COLORS.dim;
  ctx.fillText(`${CHANGE_KINDS.length} kinds of change on ${kinds} kinds of prop`, 1240, 76);
  ctx.fillStyle = COLORS.spark;
  ctx.font = `700 18px ${FONT}`;
  ctx.fillText(`★ ${totalStars(progress)} of ${DISTRICTS.length * TIERS.length * PRINTS_PER_TIER * 3}`, 1240, 104);

  for (let i = 0; i < DISTRICTS.length; i += 1) drawCard(ctx, i, view);

  ctx.textAlign = 'left';
  ctx.font = `14px ${FONT}`;
  ctx.fillStyle = COLORS.dim;
  ctx.fillText('Click a pip to open a print.   Arrows choose a print, Enter opens it.   D: the daily print.   M: sound', 40, 700);
  const pulse = 0.5 + 0.5 * Math.sin(now * 3);
  ctx.beginPath();
  ctx.roundRect(1000, 678, 240, 34, 17);
  ctx.fillStyle = COLORS.marker;
  ctx.globalAlpha = 0.85 + pulse * 0.15;
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#fff';
  ctx.font = `700 16px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText(`Daily print: ${view.dailyName}`, 1120, 700);
}
