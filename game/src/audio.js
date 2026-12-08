// Tiny WebAudio synth: whistle, kick thump, crowd swell. No assets, offline.
let ctx = null;
function ensure() {
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; } }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}
function tone(freq, dur, type = 'sine', gain = 0.05, slide = 0) {
  const c = ensure(); if (!c) return;
  const o = c.createOscillator(), g = c.createGain();
  o.type = type; o.frequency.value = freq;
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), c.currentTime + dur);
  g.gain.setValueAtTime(gain, c.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + dur);
  o.connect(g).connect(c.destination); o.start(); o.stop(c.currentTime + dur);
}
export const sfx = {
  kick(power = 0.5) { tone(90 + power * 60, 0.12, 'triangle', 0.09, -50); },
  whistle(n = 1) { for (let i = 0; i < n; i++) setTimeout(() => tone(2350, 0.16, 'square', 0.025), i * 220); },
  post() { tone(620, 0.35, 'sine', 0.07, -120); },
  goal() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.28, 'triangle', 0.07), i * 110)); },
  tackle() { tone(140, 0.1, 'sawtooth', 0.04, -70); },
};
