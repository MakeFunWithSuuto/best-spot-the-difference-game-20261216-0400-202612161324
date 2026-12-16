// Lays out one print: a district, a tier and a print number make a seed, and the seed places
// the district's recipe of props without letting props of one layer crowd each other.
import { DISTRICTS } from './districts.js';
import { PROPS, propSize } from './props.js';
import { between, hashSeed, intBetween, makeRng, pick } from './rng.js';

const INK_KEYS = ['a', 'b', 'c', 'd'];
const NIGHT_DISTRICTS = new Set(['lantern-market', 'rooftops']);
const PLACE_TRIES = 40;

/** A print's identity: which district, which tier, which of its prints (or a daily seed). */
export function printSeed(districtIndex, tierIndex, printIndex) {
  return hashSeed(districtIndex + 1, tierIndex + 11, printIndex + 101, 0xb4a3);
}

function boxesOverlap(a, b) {
  const [aw, ah] = propSize(a);
  const [bw, bh] = propSize(b);
  const dx = Math.max(0, Math.min(a.x + aw / 2, b.x + bw / 2) - Math.max(a.x - aw / 2, b.x - bw / 2));
  const dy = Math.max(0, Math.min(a.y, b.y) - Math.max(a.y - ah, b.y - bh));
  return dx * dy > 0.12 * Math.min(aw * ah, bw * bh);
}

function freshProp(rng, district, row, id) {
  const [kind, , , x0, x1, y0, y1, s0, s1, layer] = row;
  const spec = PROPS[kind];
  const ink = pick(rng, INK_KEYS);
  let ink2 = pick(rng, INK_KEYS);
  while (ink2 === ink) ink2 = pick(rng, INK_KEYS);
  const range = spec.range?.count ?? [1, 1];
  const nightly = NIGHT_DISTRICTS.has(district.key);
  return {
    id,
    kind,
    layer,
    x: between(rng, x0, x1),
    y: between(rng, y0, y1),
    scale: between(rng, s0, s1),
    ink,
    ink2,
    count: intBetween(rng, range[0], range[1]),
    pattern: intBetween(rng, 0, 2),
    lit: rng() < (nightly ? 0.75 : 0.45),
    tilt: spec.tiltIsHands ? between(rng, 0, Math.PI * 2) : 0,
    flip: rng() < 0.5,
    extra: rng() < 0.5,
    hidden: false,
  };
}

/** Every prop of the print, in the order they are printed (back layer first, then by base). */
export function composeScene(districtIndex, seed) {
  const district = DISTRICTS[districtIndex];
  const rng = makeRng(seed);
  const props = [];
  for (const row of district.recipe) {
    const wanted = intBetween(rng, row[1], row[2]);
    for (let n = 0; n < wanted; n += 1) {
      for (let attempt = 0; attempt < PLACE_TRIES; attempt += 1) {
        const prop = freshProp(rng, district, row, props.length);
        const [w] = propSize(prop);
        prop.x = Math.min(600 - w / 2 - 6, Math.max(w / 2 + 6, prop.x));
        const crowded = props.some((other) => other.layer === prop.layer && boxesOverlap(prop, other));
        if (!crowded) {
          props.push(prop);
          break;
        }
      }
    }
  }
  props.sort((a, b) => a.layer - b.layer || a.y - b.y);
  return { district, districtIndex, seed, props };
}
