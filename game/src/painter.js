// Prints a panel the riso way: the district's backdrop, then the props, then the props again in
// the key ink a few units off register (the shadow every two-drum print has), then paper grain.
// Both panels share the same grain and offsets, so only the hidden changes tell them apart.
import { PROPS } from './props.js';
import { PANEL } from './tuning.js';
import { makeRng } from './rng.js';

const MISREGISTER = { x: 3, y: 2, alpha: 0.32 };
let grainCanvas = null;

function makeCanvas(width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

/** Paper fibres and ink speckle, the same for every panel. */
function paperGrain(scale) {
  if (grainCanvas && grainCanvas.width === PANEL.width * scale) return grainCanvas;
  grainCanvas = makeCanvas(PANEL.width * scale, PANEL.height * scale);
  const ctx = grainCanvas.getContext('2d');
  const rng = makeRng(20261216);
  const image = ctx.createImageData(grainCanvas.width, grainCanvas.height);
  for (let i = 0; i < image.data.length; i += 4) {
    const v = rng();
    const dark = v < 0.5 ? 20 : 0;
    image.data[i] = 40 + dark;
    image.data[i + 1] = 30 + dark;
    image.data[i + 2] = 20 + dark;
    image.data[i + 3] = Math.floor(rng() * 26);
  }
  ctx.putImageData(image, 0, 0);
  return grainCanvas;
}

/** Draws one prop where it stands, turned and flipped as it says. */
export function paintProp(ctx, prop, inkOf) {
  if (prop.hidden) return;
  const spec = PROPS[prop.kind];
  ctx.save();
  ctx.translate(prop.x, prop.y);
  if (!spec.tiltIsHands && prop.tilt) ctx.rotate(prop.tilt);
  ctx.scale(prop.scale * (prop.flip ? -1 : 1), prop.scale);
  spec.paint(ctx, prop, inkOf);
  ctx.restore();
}

/**
 * One finished panel as an offscreen canvas `scale` times the scene size, ready to stamp onto
 * the frame each frame without printing it again.
 */
export function printPanel(district, props, scale) {
  const width = PANEL.width * scale;
  const height = PANEL.height * scale;
  const inkOf = (key) => district.inks[key] ?? key;

  const panel = makeCanvas(width, height);
  const ctx = panel.getContext('2d');
  ctx.scale(scale, scale);
  ctx.fillStyle = inkOf('paper');
  ctx.fillRect(0, 0, PANEL.width, PANEL.height);
  district.backdrop(ctx, inkOf);

  const layer = makeCanvas(width, height);
  const lctx = layer.getContext('2d');
  lctx.scale(scale, scale);
  for (const prop of props) paintProp(lctx, prop, inkOf);

  const shadow = makeCanvas(width, height);
  const sctx = shadow.getContext('2d');
  sctx.drawImage(layer, 0, 0);
  sctx.globalCompositeOperation = 'source-in';
  sctx.fillStyle = inkOf('key');
  sctx.fillRect(0, 0, width, height);

  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = MISREGISTER.alpha;
  ctx.drawImage(shadow, MISREGISTER.x * scale, MISREGISTER.y * scale);
  ctx.globalAlpha = 1;
  ctx.drawImage(layer, 0, 0);
  ctx.globalCompositeOperation = 'multiply';
  ctx.drawImage(paperGrain(scale), 0, 0);
  ctx.globalCompositeOperation = 'source-over';
  return panel;
}
