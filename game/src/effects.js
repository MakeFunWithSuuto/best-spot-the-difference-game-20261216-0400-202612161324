// What a find or a miss looks like in the moment: ink splats thrown out of a found difference on
// both panels, a stamped cross where a miss landed, a short shake, a flash and the points
// floating up. Everything here fades on its own; the lasting marks are drawn from the hunt.

const TAU = Math.PI * 2;

export function makeEffects() {
  return { splats: [], crosses: [], floats: [], shake: 0, flash: 0, freeze: 0 };
}

/** A find: twelve splats from its centre, a brief freeze, and its points rising. */
export function effectFind(fx, change, points, streak, rng) {
  for (let i = 0; i < 12; i += 1) {
    const a = (i / 12) * TAU + rng() * 0.4;
    const speed = 120 + rng() * 140;
    fx.splats.push({ x: change.x, y: change.y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, r: 3 + rng() * 4, life: 0.55 });
  }
  fx.floats.push({ x: change.x, y: change.y - change.r - 6, text: streak > 1 ? `+${points}  streak x${streak}` : `+${points}`, life: 1.0 });
  fx.flash = 0.12;
  fx.freeze = 0.06;
}

/** A miss: a stamped cross where the click landed and a shake of the frame. */
export function effectMiss(fx, x, y, penalty) {
  fx.crosses.push({ x, y, life: 0.9 });
  fx.floats.push({ x, y: y - 26, text: `-${penalty}s`, life: 0.9, warn: true });
  fx.shake = 0.28;
}

/** A streak earned a loupe back: says so a line above the find's points. */
export function effectLoupeEarned(fx, change) {
  fx.floats.push({ x: change.x, y: change.y - change.r - 32, text: '+1 loupe', life: 1.0 });
}

export function tickEffects(fx, dt) {
  fx.shake = Math.max(0, fx.shake - dt);
  fx.flash = Math.max(0, fx.flash - dt);
  fx.freeze = Math.max(0, fx.freeze - dt);
  for (const s of fx.splats) {
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.vx *= 0.9;
    s.vy *= 0.9;
    s.life -= dt;
  }
  for (const c of fx.crosses) c.life -= dt;
  for (const f of fx.floats) {
    f.y -= 34 * dt;
    f.life -= dt;
  }
  fx.splats = fx.splats.filter((s) => s.life > 0);
  fx.crosses = fx.crosses.filter((c) => c.life > 0);
  fx.floats = fx.floats.filter((f) => f.life > 0);
}

/** The frame offset of the current shake: big first, settling, sideways only. */
export function shakeOffset(fx) {
  if (fx.shake <= 0) return 0;
  return Math.sin(fx.shake * 90) * 9 * (fx.shake / 0.28);
}

/** Draws the passing effects into one panel; the context is already in scene units. */
export function drawPanelEffects(ctx, fx, marker) {
  for (const s of fx.splats) {
    ctx.globalAlpha = Math.min(1, s.life * 2.5);
    ctx.fillStyle = marker;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, TAU);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const c of fx.crosses) {
    ctx.globalAlpha = Math.min(1, c.life * 2);
    ctx.strokeStyle = '#d7263d';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    const k = 14;
    ctx.beginPath();
    ctx.moveTo(c.x - k, c.y - k);
    ctx.lineTo(c.x + k, c.y + k);
    ctx.moveTo(c.x + k, c.y - k);
    ctx.lineTo(c.x - k, c.y + k);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.font = '700 22px "Trebuchet MS", "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  for (const f of fx.floats) {
    ctx.globalAlpha = Math.min(1, f.life * 2);
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#191d36';
    ctx.strokeText(f.text, f.x, f.y);
    ctx.fillStyle = f.warn ? '#ff6b6b' : '#ffffff';
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
}
