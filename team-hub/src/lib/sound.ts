// Tiny synthesised sounds, so there are no audio files to load.
let ctx: AudioContext | null = null;

function tone(freq: number, dur: number, type: OscillatorType, gain: number, when = 0) {
  ctx ??= new AudioContext();
  if (ctx.state === 'suspended') ctx.resume();
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  const t = ctx.currentTime + when;
  o.type = type;
  o.frequency.value = freq;
  o.connect(g);
  g.connect(ctx.destination);
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.start(t);
  o.stop(t + dur);
}

export const sound = {
  /** Call from a click, so browsers allow the audio to play later. */
  unlock() {
    ctx ??= new AudioContext();
    if (ctx.state === 'suspended') ctx.resume();
  },
  land() {
    tone(150, 0.09, 'square', 0.14);
    tone(340, 0.13, 'square', 0.1, 0.09);
  },
  tick() {
    tone(880, 0.05, 'square', 0.08);
  },
  blip() {
    tone(520, 0.07, 'sine', 0.14);
    tone(780, 0.09, 'sine', 0.12, 0.06);
  },
  buzz() {
    tone(150, 0.5, 'sawtooth', 0.16);
  },
  win() {
    [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, 'triangle', 0.18, i * 0.13));
    tone(1047, 0.6, 'sine', 0.14, 0.52);
  },
  ding() {
    tone(660, 0.14, 'sine', 0.2);
    tone(990, 0.2, 'sine', 0.16, 0.12);
  },
};
