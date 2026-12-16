// Every sound is synthesised on the spot with Web Audio (no sound files): a bright two-note
// chime for a find that climbs with the streak, a dull thud for a miss, a soft sweep for the
// loupe, a tick while the fuse is short and a little fanfare for a cleared print.

let audio = null;
let muted = false;

function context() {
  if (!audio) {
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return null;
    audio = new Ctor();
  }
  if (audio.state === 'suspended') audio.resume();
  return audio;
}

function tone(freq, start, length, type, volume) {
  const ac = context();
  if (!ac || muted) return;
  const t = ac.currentTime + start;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(volume, t + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
  osc.connect(gain).connect(ac.destination);
  osc.start(t);
  osc.stop(t + length + 0.02);
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

export function isMuted() {
  return muted;
}

/** The find chime: a pentatonic step higher for every link of the streak. */
export function soundFind(streak) {
  const steps = [0, 2, 4, 7, 9, 12, 14, 16];
  const base = 523.25 * 2 ** (steps[Math.min(streak - 1, steps.length - 1)] / 12);
  tone(base, 0, 0.18, 'triangle', 0.22);
  tone(base * 1.5, 0.07, 0.3, 'sine', 0.16);
}

export function soundMiss() {
  tone(110, 0, 0.22, 'square', 0.08);
  tone(82, 0.03, 0.25, 'triangle', 0.18);
}

export function soundLoupe() {
  tone(660, 0, 0.5, 'sine', 0.06);
  tone(990, 0.12, 0.45, 'sine', 0.05);
}

export function soundTick() {
  tone(1760, 0, 0.04, 'square', 0.03);
}

export function soundCleared() {
  [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => tone(freq, i * 0.09, 0.35, 'triangle', 0.18));
}

export function soundBurnt() {
  [392, 311.13, 246.94].forEach((freq, i) => tone(freq, i * 0.14, 0.4, 'sawtooth', 0.06));
}

export function soundClick() {
  tone(880, 0, 0.05, 'triangle', 0.08);
}
