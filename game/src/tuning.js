// Every number worth tuning in one place: the frame layout, the three tiers of a district,
// the cost of a miss, the loupe, the fuse and the streak.

/** The logical frame every screen is drawn in; the canvas scales it to the window. */
export const FRAME = { width: 1280, height: 720 };

/** One printed picture: both panels share this size, in scene units. */
export const PANEL = { width: 600, height: 450 };

/** Where the left (original) and right (reprint) panels sit on the frame. */
export const PANEL_LEFT = { x: 28, y: 96 };
export const PANEL_RIGHT = { x: 652, y: 96 };

/** The tray of difference cards under the panels. */
export const TRAY = { x: 28, y: 566, width: 1224, height: 128 };

/**
 * The three tiers every district is printed in. Morning changes big props in plain ways; Dusk
 * hides more changes on smaller props; Lamplight hides the most, prefers quiet kinds of change
 * (a tilt, one window more, a pattern) and burns the fuse fastest.
 */
export const TIERS = [
  { key: 'morning', name: 'Morning', changes: 5, seconds: 150, minScale: 0.85, quietShare: 0.2 },
  { key: 'dusk', name: 'Dusk', changes: 7, seconds: 130, minScale: 0.65, quietShare: 0.45 },
  { key: 'lamplight', name: 'Lamplight', changes: 9, seconds: 115, minScale: 0.5, quietShare: 0.7 },
];

/** Prints per tier of a district: 8 districts x 3 tiers x 4 prints = 96 scenes. */
export const PRINTS_PER_TIER = 4;

/** Prints of a tier to clear before the next tier of that district opens. */
export const PRINTS_TO_UNLOCK = 2;

/** Seconds the fuse loses on a click that hits no difference. */
export const MISS_PENALTY = 6;

/** Loupes a print starts with, and the streak that earns one back. */
export const LOUPES_PER_PRINT = 3;
export const STREAK_FOR_LOUPE = 3;

/** Seconds the loupe takes to close in on a difference, and how close it gets. */
export const LOUPE_SECONDS = 1.6;
export const LOUPE_START_RADIUS = 140;
export const LOUPE_FINAL_RADIUS = 52;

/** A find within this many seconds of the last one keeps the streak going. */
export const STREAK_WINDOW = 5;

/** Points: each find, times the streak; each second left on the fuse at the end. */
export const POINTS_PER_FIND = 100;
export const POINTS_PER_SECOND = 10;

/** The fuse burns red and ticks when this many seconds remain. */
export const FUSE_WARNING = 20;

/** How far a click may land from a difference's centre and still find it, at the least. */
export const MIN_HIT_RADIUS = 24;

/** Keyboard cursor speed, in scene units per second. */
export const CURSOR_SPEED = 420;
