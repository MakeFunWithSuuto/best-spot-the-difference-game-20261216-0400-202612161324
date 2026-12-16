// Mouse and keyboard, turned into frame coordinates and named actions. The mouse points and
// clicks; the arrow keys (or WASD) steer a cursor over the prints and Space or Enter clicks
// where it rests, so the whole game plays from either.
import { FRAME } from './tuning.js';

export function makeInput(canvas, view) {
  const input = {
    pointer: null,
    clicks: [],
    pressed: [],
    held: new Set(),
  };

  function toFrame(event) {
    const rect = canvas.getBoundingClientRect();
    const fit = view.fit;
    return {
      x: ((event.clientX - rect.left) * (canvas.width / rect.width)) / fit.scale - fit.offsetX / fit.scale,
      y: ((event.clientY - rect.top) * (canvas.height / rect.height)) / fit.scale - fit.offsetY / fit.scale,
    };
  }

  canvas.addEventListener('pointermove', (event) => {
    input.pointer = toFrame(event);
  });
  canvas.addEventListener('pointerleave', () => {
    input.pointer = null;
  });
  canvas.addEventListener('pointerdown', (event) => {
    if (event.button !== 0) return;
    const point = toFrame(event);
    input.pointer = point;
    input.clicks.push(point);
  });
  window.addEventListener('keydown', (event) => {
    const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' ', 'Tab'].includes(key)) event.preventDefault();
    if (!event.repeat) input.pressed.push(key);
    input.held.add(key);
  });
  window.addEventListener('keyup', (event) => {
    const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
    input.held.delete(key);
  });
  return input;
}

/** The held direction of the arrows or WASD, as a unit-ish vector. */
export function heldDirection(input) {
  const h = input.held;
  const x = (h.has('ArrowRight') || h.has('d') ? 1 : 0) - (h.has('ArrowLeft') || h.has('a') ? 1 : 0);
  const y = (h.has('ArrowDown') || h.has('s') ? 1 : 0) - (h.has('ArrowUp') || h.has('w') ? 1 : 0);
  return { x, y };
}

/** Takes this frame's clicks and key presses, leaving the queues empty. */
export function drainInput(input) {
  const clicks = input.clicks;
  const pressed = input.pressed;
  input.clicks = [];
  input.pressed = [];
  return { clicks, pressed };
}

export const FRAME_SIZE = FRAME;
