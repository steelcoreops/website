// Tiny synthesised sounds, so there are no audio files to load.
let ctx: AudioContext | null = null;

function tone(freq: number, dur: number, type: OscillatorType, gain: number, when = 0): OscillatorNode {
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
  return o;
}

/** Point on the wheel's CSS easing, cubic-bezier(.16,.72,.15,1), at curve parameter s. */
function ease(s: number): [number, number] {
  const a = 3 * (1 - s) * (1 - s) * s;
  const b = 3 * (1 - s) * s * s;
  const c = s * s * s;
  return [a * 0.16 + b * 0.15 + c, a * 0.72 + b + c];
}

export const sound = {
  /** Call from a click, so browsers allow the audio to play later. */
  unlock() {
    ctx ??= new AudioContext();
    if (ctx.state === 'suspended') ctx.resume();
  },
  /**
   * The prize-wheel click: one click each time a slice edge passes the pointer, timed to the
   * wheel's own easing, so it races at first and slows to the last click as the wheel stops.
   * Returns a function that silences any clicks still to come.
   */
  spin(fromDeg: number, toDeg: number, ms: number, slice: number) {
    const clicks: OscillatorNode[] = [];
    let edge = Math.floor(fromDeg / slice);
    let last = -1;
    for (let i = 1; i <= 2000; i++) {
      const [x, y] = ease(i / 2000);
      const e = Math.floor((fromDeg + (toDeg - fromDeg) * y) / slice);
      if (e === edge) continue;
      edge = e;
      const at = (x * ms) / 1000;
      if (at - last < 0.035) continue; // too fast to hear as separate clicks
      last = at;
      clicks.push(tone(2200, 0.018, 'square', 0.07, at), tone(900, 0.03, 'triangle', 0.12, at));
    }
    return () => clicks.forEach((o) => { try { o.stop(); } catch { /* already finished */ } });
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
