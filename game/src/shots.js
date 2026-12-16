// The screenshot scenes behind ?shot=<name>. Each one opens a real print and plays the real rules
// forward (finds by clicking a difference's centre, a miss by clicking empty paper, the loupe by
// lifting it), then freezes the clock so the same URL always gives the same frame.

const FROZEN_AT = 12.25;

/** Finds the print's differences listed in `which`, spacing the finds `gap` seconds apart. */
function findSome(api, which, gap) {
  const hunt = api.game.hunt;
  for (const index of which) {
    api.tickHunt(hunt, gap);
    const change = hunt.print.changes[index];
    api.huntClick(change.x, change.y);
  }
}

/** A point on the print at least `clear` units from every difference, for a miss. */
function emptyPaper(hunt, clear) {
  for (let y = 60; y < 420; y += 20) {
    for (let x = 40; x < 560; x += 20) {
      if (hunt.print.changes.every((c) => Math.hypot(c.x - x, c.y - y) > c.r + clear)) return { x, y };
    }
  }
  return { x: 300, y: 225 };
}

function settle(api, seconds) {
  const steps = Math.round(seconds / 0.02);
  for (let i = 0; i < steps; i += 1) {
    api.tickEffects(api.game.fx, 0.02);
    api.tickHunt(api.game.hunt, 0.02);
  }
}

const SHOTS = {
  /** Quayside at dusk: three of seven found in a streak, the loupe closing on a fourth. */
  cover(api) {
    const hunt = api.openPrint(0, 1, 0);
    findSome(api, [0, 1], 2.2);
    settle(api, 1.4);
    api.useLoupe(hunt);
    settle(api, 0.9);
    findSome(api, [3], 0.4);
    settle(api, 0.25);
    hunt.seconds = hunt.tier.seconds * 0.58;
    const c = hunt.print.changes[4];
    api.game.cursor = { x: Math.max(40, c.x - 120), y: Math.min(400, c.y + 70), side: 'left' };
  },
  /** Lantern Market by lamplight: five of nine found, a miss just stamped, the fuse running red. */
  lamplight(api) {
    const hunt = api.openPrint(1, 2, 1);
    findSome(api, [0, 1, 2, 3, 4], 3.1);
    settle(api, 1.2);
    hunt.seconds = 16.4;
    const miss = emptyPaper(hunt, 40);
    api.huntClick(miss.x, miss.y);
    settle(api, 0.12);
    api.game.cursor = { x: miss.x, y: miss.y, side: 'right' };
  },
  /** The town map with a few districts under way. */
  map(api) {
    const stars = {};
    const played = [[0, 0, 3], [0, 1, 2], [0, 2, 1], [1, 0, 4], [1, 1, 1], [2, 0, 2], [3, 0, 3], [3, 1, 2], [5, 0, 1], [6, 0, 2]];
    for (const [d, t, n] of played) for (let p = 0; p < n; p += 1) stars[`${d}-${t}-${p}`] = 1 + ((d + t + p) % 3);
    api.game.progress = { stars, best: 2140 };
    api.game.selection = { districtIndex: 1, tierIndex: 1, printIndex: 1 };
  },
  /** Orchard at dusk, cleared: every difference ringed and the stars counted. */
  cleared(api) {
    const hunt = api.openPrint(5, 1, 2);
    findSome(api, hunt.print.changes.map((_, i) => i), 2.6);
    settle(api, 1.6);
  },
};

export function applyShot(name, api) {
  const shot = SHOTS[name];
  if (!shot) return;
  shot(api);
  api.game.frozenAt = FROZEN_AT;
}
