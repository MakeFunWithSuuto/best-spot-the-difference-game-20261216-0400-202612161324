// The rules of one hunt, with no drawing in them: a click finds a difference or costs the fuse
// seconds, finds close together build a streak, a streak of three earns a loupe back, and the
// loupe closes in on a difference still hidden. The hunt ends when every difference is found
// (cleared) or the fuse burns out (the rest are shown).
import {
  LOUPES_PER_PRINT,
  LOUPE_FINAL_RADIUS,
  LOUPE_SECONDS,
  LOUPE_START_RADIUS,
  MISS_PENALTY,
  POINTS_PER_FIND,
  POINTS_PER_SECOND,
  STREAK_FOR_LOUPE,
  STREAK_WINDOW,
} from './tuning.js';
import { makeRng } from './rng.js';

export const HUNT_ON = 'on';
export const HUNT_CLEARED = 'cleared';
export const HUNT_BURNT = 'burnt';

/** What a click did, for the effects and sounds to answer. */
export const CLICK_FOUND = 'found';
export const CLICK_MISS = 'miss';
export const CLICK_AGAIN = 'again';

export function startHunt(print, tier) {
  return {
    print,
    tier,
    found: [],
    misses: 0,
    seconds: tier.seconds,
    elapsed: 0,
    loupes: LOUPES_PER_PRINT,
    loupe: null,
    streak: 0,
    bestStreak: 0,
    lastFindAt: -Infinity,
    score: 0,
    status: HUNT_ON,
  };
}

export function remaining(hunt) {
  return hunt.print.changes.length - hunt.found.length;
}

function isFound(hunt, change) {
  return hunt.found.some((entry) => entry.change === change);
}

/** The difference whose circle holds the point (scene units), found or not; nearest wins. */
function changeAt(hunt, x, y) {
  let best = null;
  let bestDistance = Infinity;
  for (const change of hunt.print.changes) {
    const distance = Math.hypot(change.x - x, change.y - y);
    if (distance <= change.r && distance < bestDistance) {
      best = change;
      bestDistance = distance;
    }
  }
  return best;
}

/** A click at scene point (x, y) on either panel. */
export function clickAt(hunt, x, y) {
  if (hunt.status !== HUNT_ON) return { result: CLICK_AGAIN };
  const change = changeAt(hunt, x, y);
  if (change && isFound(hunt, change)) return { result: CLICK_AGAIN, change };
  if (!change) {
    hunt.misses += 1;
    hunt.seconds = Math.max(0, hunt.seconds - MISS_PENALTY);
    hunt.streak = 0;
    if (hunt.seconds === 0) hunt.status = HUNT_BURNT;
    return { result: CLICK_MISS };
  }
  const quick = hunt.elapsed - hunt.lastFindAt <= STREAK_WINDOW;
  hunt.streak = quick ? hunt.streak + 1 : 1;
  hunt.bestStreak = Math.max(hunt.bestStreak, hunt.streak);
  hunt.lastFindAt = hunt.elapsed;
  hunt.score += POINTS_PER_FIND * hunt.streak;
  const earnedLoupe = hunt.streak > 0 && hunt.streak % STREAK_FOR_LOUPE === 0;
  if (earnedLoupe) hunt.loupes += 1;
  hunt.found.push({ change, at: hunt.elapsed, streak: hunt.streak });
  if (hunt.loupe && hunt.loupe.change === change) hunt.loupe = null;
  if (remaining(hunt) === 0) {
    hunt.status = HUNT_CLEARED;
    hunt.score += Math.ceil(hunt.seconds) * POINTS_PER_SECOND;
  }
  return { result: CLICK_FOUND, change, earnedLoupe };
}

/**
 * Lifts the loupe: it picks a hidden difference (the one hidden longest, by the print's order),
 * starts wide and off-centre, and closes in over LOUPE_SECONDS. Returns false with none left.
 */
export function useLoupe(hunt) {
  if (hunt.status !== HUNT_ON || hunt.loupes === 0 || hunt.loupe) return false;
  const hidden = hunt.print.changes.filter((change) => !isFound(hunt, change));
  if (!hidden.length) return false;
  const rng = makeRng(hunt.print.seed + hunt.loupes * 977 + hunt.found.length);
  const change = hidden[0];
  const angle = rng() * Math.PI * 2;
  hunt.loupes -= 1;
  hunt.loupe = { change, age: 0, startX: change.x + Math.cos(angle) * 90, startY: change.y + Math.sin(angle) * 70 };
  return true;
}

/** Where the loupe is now: centre and radius in scene units, or null. */
export function loupeNow(hunt) {
  if (!hunt.loupe) return null;
  const { change, age, startX, startY } = hunt.loupe;
  const t = Math.min(1, age / LOUPE_SECONDS);
  const ease = 1 - (1 - t) ** 3;
  return {
    x: startX + (change.x - startX) * ease,
    y: startY + (change.y - startY) * ease,
    r: LOUPE_START_RADIUS + (LOUPE_FINAL_RADIUS - LOUPE_START_RADIUS) * ease,
    settled: t >= 0.8,
    change,
  };
}

/**
 * Advances the hunt's clock by dt seconds, and while the hunt is on, the fuse and the loupe too.
 * The clock keeps running after the end so the last ring still finishes popping in.
 */
export function tickHunt(hunt, dt) {
  hunt.elapsed += dt;
  if (hunt.status !== HUNT_ON) return;
  hunt.seconds = Math.max(0, hunt.seconds - dt);
  if (hunt.loupe) hunt.loupe.age += dt;
  if (hunt.seconds === 0) hunt.status = HUNT_BURNT;
}

/** Stars for a cleared hunt: a third of the fuse left and at most two misses earn each one more. */
export function starsFor(hunt) {
  if (hunt.status !== HUNT_CLEARED) return 0;
  const share = hunt.seconds / hunt.tier.seconds;
  let stars = 1;
  if (share >= 0.33 && hunt.misses <= 4) stars += 1;
  if (share >= 0.5 && hunt.misses <= 2) stars += 1;
  return stars;
}
