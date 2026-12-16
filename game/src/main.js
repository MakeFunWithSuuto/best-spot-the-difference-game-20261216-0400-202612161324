// Bramblewick, Twice: boots the canvas, keeps the frame fitted to the window, and runs the two
// screens (the town map and a hunt) from mouse and keyboard. ?shot=<name> sets up a fixed scene
// for the screenshots instead of the live game.
import { CURSOR_SPEED, FRAME, FUSE_WARNING, MISS_PENALTY, PANEL, PANEL_LEFT, PANEL_RIGHT, PRINTS_PER_TIER, TIERS } from './tuning.js';
import { DISTRICTS } from './districts.js';
import { composeScene, printSeed } from './scene.js';
import { hideDifferences } from './changes.js';
import { printPanel } from './painter.js';
import { CLICK_FOUND, CLICK_MISS, HUNT_BURNT, HUNT_CLEARED, HUNT_ON, clickAt, remaining, starsFor, startHunt, tickHunt, useLoupe } from './hunt.js';
import { effectFind, effectLoupeEarned, effectMiss, makeEffects, tickEffects } from './effects.js';
import { drawHunt } from './huntview.js';
import { drawMap, mapTarget } from './mapview.js';
import { drainInput, heldDirection, makeInput } from './input.js';
import { loadProgress, nextPrint, recordClear, tierOpen } from './progress.js';
import { soundBurnt, soundClick, soundCleared, soundFind, soundLoupe, soundMiss, soundTick, toggleMute } from './audio.js';
import { hashSeed, makeRng } from './rng.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const statusLine = document.getElementById('status');
const ctx = canvas.getContext('2d');

const game = {
  screen: 'map',
  fit: { scale: 1, offsetX: 0, offsetY: 0 },
  progress: loadProgress(),
  selection: { districtIndex: 0, tierIndex: 0, printIndex: 0 },
  thumbs: [],
  hunt: null,
  fx: makeEffects(),
  panels: null,
  cursor: null,
  keyboardCursor: null,
  current: null,
  fxRng: makeRng(7),
  lastTick: 0,
  frozenAt: null,
};

function announce(text) {
  statusLine.textContent = text;
}

function fitCanvas() {
  const dpr = window.devicePixelRatio || 1;
  canvas.width = Math.round(window.innerWidth * dpr);
  canvas.height = Math.round(window.innerHeight * dpr);
  const scale = Math.min(canvas.width / FRAME.width, canvas.height / FRAME.height);
  game.fit = {
    scale,
    offsetX: (canvas.width - FRAME.width * scale) / 2,
    offsetY: (canvas.height - FRAME.height * scale) / 2,
  };
  if (game.current) printCurrent();
  game.thumbs = [];
}

function dailyPrint() {
  const day = Math.floor(Date.now() / 86400000);
  return { districtIndex: day % DISTRICTS.length, tierIndex: 1, printIndex: -1, seed: hashSeed(day, 77) };
}

function printCurrent() {
  const { district, hidden } = game.current;
  const scale = Math.max(1, game.fit.scale);
  game.panels = { left: printPanel(district, hidden.left, scale), right: printPanel(district, hidden.right, scale) };
}

/** Opens a print: lays out its scene, hides its differences, prints both panels, lights the fuse. */
function openPrint(districtIndex, tierIndex, printIndex, seed = printSeed(districtIndex, tierIndex, printIndex)) {
  const district = DISTRICTS[districtIndex];
  const tier = TIERS[tierIndex];
  const scene = composeScene(districtIndex, seed);
  const hidden = hideDifferences(scene, tier);
  game.current = { districtIndex, tierIndex, printIndex, district, tier, hidden };
  printCurrent();
  game.hunt = startHunt({ seed, changes: hidden.changes }, tier);
  game.fx = makeEffects();
  game.screen = 'hunt';
  game.keyboardCursor = null;
  announce(`${district.name}, ${tier.name}: ${hidden.changes.length} differences to find.`);
  return game.hunt;
}

function huntTitle() {
  const { district, tier, printIndex } = game.current;
  const which = printIndex < 0 ? 'Daily print' : `print ${printIndex + 1} of ${PRINTS_PER_TIER}`;
  return { title: district.name, subtitle: `${tier.name} tier, ${which}, ${district.blurb}` };
}

/** Which print and where on it a frame point falls, or null between the prints. */
function scenePoint(point) {
  for (const [side, origin] of [['left', PANEL_LEFT], ['right', PANEL_RIGHT]]) {
    const x = point.x - origin.x;
    const y = point.y - origin.y;
    if (x >= 0 && y >= 0 && x <= PANEL.width && y <= PANEL.height) return { side, x, y };
  }
  return null;
}

/** A click on a print at scene point (x, y): the find or miss, its marks and its sound. */
function huntClick(x, y) {
  const hunt = game.hunt;
  const outcome = clickAt(hunt, x, y);
  if (outcome.result === CLICK_FOUND) {
    const entry = hunt.found[hunt.found.length - 1];
    effectFind(game.fx, outcome.change, 100 * entry.streak, entry.streak, game.fxRng);
    soundFind(entry.streak);
    if (outcome.earnedLoupe) effectLoupeEarned(game.fx, outcome.change);
    announce(`Found: ${outcome.change.label}. ${remaining(hunt)} left.`);
    if (hunt.status === HUNT_CLEARED) finishHunt();
  } else if (outcome.result === CLICK_MISS) {
    effectMiss(game.fx, x, y, MISS_PENALTY);
    soundMiss();
    if (hunt.status === HUNT_BURNT) finishHunt();
  }
  return outcome;
}

function finishHunt() {
  const hunt = game.hunt;
  const { districtIndex, tierIndex, printIndex } = game.current;
  if (hunt.status === HUNT_CLEARED) {
    soundCleared();
    if (printIndex >= 0) recordClear(game.progress, districtIndex, tierIndex, printIndex, starsFor(hunt), hunt.score);
    announce(`Print cleared with ${starsFor(hunt)} stars and ${hunt.score} points.`);
  } else {
    soundBurnt();
    announce(`The fuse burnt out. ${remaining(hunt)} differences were still hidden.`);
  }
}

function openNext() {
  const { districtIndex, tierIndex, printIndex } = game.current;
  if (printIndex < 0) return goToMap();
  if (printIndex + 1 < PRINTS_PER_TIER) return openPrint(districtIndex, tierIndex, printIndex + 1);
  if (tierIndex + 1 < TIERS.length && tierOpen(game.progress, districtIndex, tierIndex + 1)) return openPrint(districtIndex, tierIndex + 1, 0);
  const next = (districtIndex + 1) % DISTRICTS.length;
  const pick = nextPrint(game.progress, next);
  return openPrint(next, pick.tierIndex, pick.printIndex);
}

function goToMap() {
  if (game.current) {
    game.selection = { districtIndex: game.current.districtIndex, tierIndex: game.current.tierIndex, printIndex: Math.max(0, game.current.printIndex) };
  }
  game.screen = 'map';
  game.current = null;
}

function moveSelection(key) {
  const s = game.selection;
  if (key === 'ArrowRight') {
    s.printIndex += 1;
    if (s.printIndex >= PRINTS_PER_TIER) {
      s.printIndex = 0;
      s.districtIndex = (s.districtIndex + 1) % DISTRICTS.length;
    }
  } else if (key === 'ArrowLeft') {
    s.printIndex -= 1;
    if (s.printIndex < 0) {
      s.printIndex = PRINTS_PER_TIER - 1;
      s.districtIndex = (s.districtIndex + DISTRICTS.length - 1) % DISTRICTS.length;
    }
  } else if (key === 'ArrowDown') {
    s.tierIndex += 1;
    if (s.tierIndex >= TIERS.length) {
      s.tierIndex = 0;
      s.districtIndex = (s.districtIndex + 4) % DISTRICTS.length;
    }
  } else if (key === 'ArrowUp') {
    s.tierIndex -= 1;
    if (s.tierIndex < 0) {
      s.tierIndex = TIERS.length - 1;
      s.districtIndex = (s.districtIndex + 4) % DISTRICTS.length;
    }
  }
}

function updateMap(clicks, pressed) {
  for (const point of clicks) {
    const target = mapTarget(point, game.progress);
    if (!target) continue;
    soundClick();
    if (target.type === 'print') openPrint(target.districtIndex, target.tierIndex, target.printIndex);
    else if (target.type === 'district') {
      const pick = nextPrint(game.progress, target.districtIndex);
      openPrint(target.districtIndex, pick.tierIndex, pick.printIndex);
    } else if (target.type === 'daily') {
      const daily = dailyPrint();
      openPrint(daily.districtIndex, daily.tierIndex, daily.printIndex, daily.seed);
    } else if (target.type === 'locked') announce('Clear two prints of the tier above to open this one.');
    return;
  }
  for (const key of pressed) {
    if (key === 'm') toggleMute();
    else if (key === 'Enter' || key === ' ') {
      const s = game.selection;
      if (tierOpen(game.progress, s.districtIndex, s.tierIndex)) openPrint(s.districtIndex, s.tierIndex, s.printIndex);
      else announce('That tier is still locked.');
    } else if (key === 'd') {
      const daily = dailyPrint();
      openPrint(daily.districtIndex, daily.tierIndex, daily.printIndex, daily.seed);
    } else moveSelection(key);
  }
}

function updateHunt(dt, clicks, pressed, input) {
  const hunt = game.hunt;
  for (const key of pressed) {
    if (key === 'Escape') return goToMap();
    if (key === 'm') toggleMute();
    if (key === 'p' && hunt.status === HUNT_ON) hunt.paused = !hunt.paused;
    if (key === 'r') {
      const { districtIndex, tierIndex, printIndex } = game.current;
      openPrint(districtIndex, tierIndex, printIndex, game.hunt.print.seed);
      return undefined;
    }
    if (key === 'Enter' && hunt.status === HUNT_CLEARED) return openNext();
    if (hunt.paused) continue;
    if (key === 'h' && useLoupe(hunt)) soundLoupe();
    if ((key === ' ' || key === 'Enter') && game.keyboardCursor && hunt.status === HUNT_ON) huntClick(game.keyboardCursor.x, game.keyboardCursor.y);
  }
  if (hunt.paused) return undefined;

  const dir = heldDirection(input);
  if (dir.x || dir.y) {
    const k = game.keyboardCursor ?? { x: PANEL.width / 2, y: PANEL.height / 2, side: 'right' };
    k.x = Math.min(PANEL.width, Math.max(0, k.x + dir.x * CURSOR_SPEED * dt));
    k.y = Math.min(PANEL.height, Math.max(0, k.y + dir.y * CURSOR_SPEED * dt));
    game.keyboardCursor = k;
  }
  const pointed = input.pointer ? scenePoint(input.pointer) : null;
  if (pointed) game.keyboardCursor = null;
  game.cursor = pointed ?? game.keyboardCursor;

  for (const point of clicks) {
    const hit = scenePoint(point);
    if (hit && hunt.status === HUNT_ON) huntClick(hit.x, hit.y);
  }

  if (game.fx.freeze <= 0) {
    const before = Math.ceil(hunt.seconds);
    tickHunt(hunt, dt);
    const after = Math.ceil(hunt.seconds);
    if (after !== before && after <= FUSE_WARNING && hunt.status === HUNT_ON) soundTick();
    if (hunt.status === HUNT_BURNT) finishHunt();
  }
  return undefined;
}

function ensureThumbs() {
  if (game.thumbs.length) return;
  game.thumbs = DISTRICTS.map((district, index) => {
    const scene = composeScene(index, printSeed(index, 0, 0));
    return printPanel(district, scene.props, 0.5 * Math.max(1, game.fit.scale));
  });
}

function render(now) {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#191d36';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(game.fit.scale, 0, 0, game.fit.scale, game.fit.offsetX, game.fit.offsetY);
  if (game.screen === 'map') {
    ensureThumbs();
    const daily = dailyPrint();
    drawMap(ctx, { progress: game.progress, thumbs: game.thumbs, selection: game.selection, dailyName: `${DISTRICTS[daily.districtIndex].name}, Dusk` }, now);
  } else {
    drawHunt(ctx, { hunt: game.hunt, fx: game.fx, panels: game.panels, cursor: game.cursor, ...huntTitle() }, now);
  }
}

function frame(time) {
  const now = game.frozenAt ?? time / 1000;
  const dt = Math.min(0.05, now - (game.lastTick || now));
  game.lastTick = now;
  if (game.frozenAt === null) {
    const { clicks, pressed } = drainInput(input);
    if (game.screen === 'map') updateMap(clicks, pressed);
    else updateHunt(dt, clicks, pressed, input);
    tickEffects(game.fx, dt);
  }
  render(now);
  requestAnimationFrame(frame);
}

fitCanvas();
window.addEventListener('resize', fitCanvas);
const input = makeInput(canvas, game);

const shot = new URLSearchParams(window.location.search).get('shot');
if (shot) {
  applyShot(shot, { game, openPrint, huntClick, useLoupe, tickHunt, tickEffects });
}
requestAnimationFrame(frame);

/** The live game, for a test harness to read; the game itself never imports it. */
export { game };
