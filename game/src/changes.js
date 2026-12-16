// Hides the differences of a print. The left panel keeps the original props; the right panel is
// the reprint, where a few props were changed in one of ten ways. A change is fair when its prop
// is not hidden behind a prop printed over it and its hit circle keeps clear of the others; a
// harder tier picks smaller props and more of the quiet kinds (tilt, count, pattern, light).
import { PROPS, QUIET_KINDS, describeChange, propCentre, propSize } from './props.js';
import { MIN_HIT_RADIUS, PANEL } from './tuning.js';
import { between, makeRng, pick, shuffle } from './rng.js';

const INK_KEYS = ['a', 'b', 'c', 'd'];
const MAX_HIT_RADIUS = 64;
/** The smallest prop area (scene units squared) each tier will change, before it relaxes. */
const MIN_AREA = { morning: 2400, dusk: 1100, lamplight: 350 };

function covered(prop, props) {
  const centre = propCentre(prop);
  const index = props.indexOf(prop);
  return props.slice(index + 1).some((over) => {
    if (over.hidden) return false;
    const [w, h] = propSize(over);
    return Math.abs(centre.x - over.x) < w * 0.42 && centre.y < over.y - 4 && centre.y > over.y - h + 4;
  });
}

function chooseKind(rng, prop, quietShare) {
  const kinds = PROPS[prop.kind].changes;
  const quiet = kinds.filter((kind) => QUIET_KINDS.has(kind));
  const loud = kinds.filter((kind) => !QUIET_KINDS.has(kind));
  if (quiet.length && (rng() < quietShare || !loud.length)) return pick(rng, quiet);
  const varied = loud.filter((kind) => kind !== 'recolor');
  return varied.length && rng() < 0.6 ? pick(rng, varied) : pick(rng, loud);
}

/** Changes `after` (a copy of `before`) by `kind`; returns how far it moved, for the hit circle. */
function applyChange(rng, kind, before, after, hide) {
  const spec = PROPS[before.kind];
  switch (kind) {
    case 'vanish':
      after.hidden = true;
      break;
    case 'appear':
      hide.hidden = true;
      break;
    case 'recolor': {
      const choices = INK_KEYS.filter((key) => key !== before.ink && key !== before.ink2);
      after.ink = pick(rng, choices);
      break;
    }
    case 'shift': {
      const away = between(rng, 26, 40) * (rng() < 0.5 ? -1 : 1);
      after.x = Math.min(580, Math.max(20, before.x + away));
      return Math.abs(after.x - before.x);
    }
    case 'resize':
      after.scale = before.scale * (rng() < 0.5 ? 0.7 : 1.32);
      break;
    case 'mirror':
      after.flip = !before.flip;
      break;
    case 'tilt': {
      const turn = spec.tiltIsHands ? between(rng, 0.45, 0.8) : between(rng, 0.3, 0.45);
      after.tilt = before.tilt + turn * (rng() < 0.5 ? -1 : 1);
      break;
    }
    case 'count': {
      const [low, high] = spec.range.count;
      const up = before.count < high && (before.count === low || rng() < 0.5);
      after.count = before.count + (up ? 1 : -1);
      break;
    }
    case 'pattern':
      after.pattern = (before.pattern + (rng() < 0.5 ? 1 : 2)) % 3;
      break;
    case 'light':
      after.lit = !before.lit;
      break;
    default:
      throw new Error(`unknown change ${kind}`);
  }
  return 0;
}

function hitCircle(before, after, moved) {
  const [bw, bh] = propSize(before);
  const [aw, ah] = propSize(after);
  const a = propCentre(before);
  const b = propCentre(after);
  const size = Math.max(bw, bh, aw, ah);
  const r = Math.min(MAX_HIT_RADIUS, Math.max(MIN_HIT_RADIUS, size * 0.5 + 4)) + moved / 2;
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, r };
}

function tryHide(scene, tier, rng, minArea, gap) {
  const left = scene.props.map((prop) => ({ ...prop }));
  const right = scene.props.map((prop) => ({ ...prop }));
  const changes = [];
  const candidates = shuffle(rng, left.map((_, index) => index));
  for (const index of candidates) {
    if (changes.length === tier.changes) break;
    const before = left[index];
    const [w, h] = propSize(before);
    if (w * h < minArea || covered(before, left)) continue;
    const kind = chooseKind(rng, before, tier.quietShare);
    const after = right[index];
    const trial = { ...after };
    const hide = { ...before };
    const moved = applyChange(rng, kind, before, trial, hide);
    const circle = hitCircle(before, trial, moved);
    const inside = circle.x - circle.r >= 2 && circle.x + circle.r <= PANEL.width - 2 && circle.y - circle.r >= 2 && circle.y + circle.r <= PANEL.height - 2;
    if (!inside) continue;
    const clash = changes.some((other) => Math.hypot(other.x - circle.x, other.y - circle.y) < other.r + circle.r + gap);
    if (clash) continue;
    Object.assign(after, trial);
    if (hide.hidden) left[index].hidden = true;
    const what = PROPS[before.kind].name;
    const how = describeChange(kind, before, trial);
    changes.push({ index: changes.length, kind, what, how, label: `${what}, ${how}`, ...circle });
  }
  return { left, right, changes };
}

/**
 * The print's two panels and its differences. Tries the tier's own rules first, then relaxes the
 * prop size and the spacing so a crowded district still hides every change it promises.
 */
export function hideDifferences(scene, tier) {
  const rng = makeRng(scene.seed ^ 0x5eed);
  const passes = [
    [MIN_AREA[tier.key], 10],
    [MIN_AREA[tier.key], 10],
    [MIN_AREA[tier.key] / 2, 4],
    [MIN_AREA[tier.key] / 2, 4],
    [0, 0],
    [0, 0],
    [0, 0],
  ];
  let best = null;
  for (const [minArea, gap] of passes) {
    const result = tryHide(scene, tier, rng, minArea, gap);
    if (!best || result.changes.length > best.changes.length) best = result;
    if (result.changes.length === tier.changes) break;
  }
  return best;
}
