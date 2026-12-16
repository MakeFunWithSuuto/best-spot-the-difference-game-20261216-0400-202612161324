// Which prints are cleared and with how many stars, kept in localStorage. A tier of a district
// opens once PRINTS_TO_UNLOCK prints of the tier before it are cleared.
import { PRINTS_PER_TIER, PRINTS_TO_UNLOCK, TIERS } from './tuning.js';

const STORE_KEY = 'bramblewick-twice-v1';

export function printKey(districtIndex, tierIndex, printIndex) {
  return `${districtIndex}-${tierIndex}-${printIndex}`;
}

export function loadProgress() {
  try {
    const raw = window.localStorage.getItem(STORE_KEY);
    if (raw) return { stars: {}, best: 0, ...JSON.parse(raw) };
  } catch {
    // Storage can be off (private windows); the town still plays, it just forgets.
  }
  return { stars: {}, best: 0 };
}

export function saveProgress(progress) {
  try {
    window.localStorage.setItem(STORE_KEY, JSON.stringify(progress));
  } catch {
    // See loadProgress.
  }
}

export function recordClear(progress, districtIndex, tierIndex, printIndex, stars, score) {
  const key = printKey(districtIndex, tierIndex, printIndex);
  progress.stars[key] = Math.max(progress.stars[key] ?? 0, stars);
  progress.best = Math.max(progress.best, score);
  saveProgress(progress);
}

export function starsOf(progress, districtIndex, tierIndex, printIndex) {
  return progress.stars[printKey(districtIndex, tierIndex, printIndex)] ?? 0;
}

export function clearedInTier(progress, districtIndex, tierIndex) {
  let cleared = 0;
  for (let p = 0; p < PRINTS_PER_TIER; p += 1) if (starsOf(progress, districtIndex, tierIndex, p) > 0) cleared += 1;
  return cleared;
}

export function tierOpen(progress, districtIndex, tierIndex) {
  return tierIndex === 0 || clearedInTier(progress, districtIndex, tierIndex - 1) >= PRINTS_TO_UNLOCK;
}

export function totalStars(progress) {
  return Object.values(progress.stars).reduce((sum, stars) => sum + stars, 0);
}

/** The print to offer next in a district: the first uncleared print of its highest open tier. */
export function nextPrint(progress, districtIndex) {
  for (let t = TIERS.length - 1; t >= 0; t -= 1) {
    if (!tierOpen(progress, districtIndex, t)) continue;
    for (let p = 0; p < PRINTS_PER_TIER; p += 1) {
      if (starsOf(progress, districtIndex, t, p) === 0) return { tierIndex: t, printIndex: p };
    }
  }
  return { tierIndex: 0, printIndex: 0 };
}
