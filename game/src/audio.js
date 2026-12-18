// Procedural WebAudio SFX — no audio files, no network.
let ctx = null;
let muted = false;
export const isMuted = () => muted;
export function toggleMute() { muted = !muted; return muted; }
function ensureCtx() {
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; } }
  if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
}
function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
  if (muted) return;
  const ac = ensureCtx(); if (!ac) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator(); const g = ac.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(ac.destination);
  osc.start(t0); osc.stop(t0 + dur + 0.02);
}
function noiseBurst(dur = 0.12, gain = 0.1, delay = 0) {
  if (muted) return;
  const ac = ensureCtx(); if (!ac) return;
  const t0 = ac.currentTime + delay;
  const len = Math.floor(ac.sampleRate * dur);
  const buf = ac.createBuffer(1, len, ac.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource(); src.buffer = buf;
  const g = ac.createGain(); g.gain.value = gain;
  const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1400;
  src.connect(f).connect(g).connect(ac.destination);
  src.start(t0);
}
export const sfx = {
  deal() { noiseBurst(0.09, 0.06); tone(520, 0.08, 'triangle', 0.05, 760); },
  select() { tone(880, 0.07, 'triangle', 0.06); },
  play() { noiseBurst(0.14, 0.12); tone(220, 0.18, 'triangle', 0.14, 440); tone(660, 0.12, 'sine', 0.07, null, 0.05); },
  hit() { noiseBurst(0.16, 0.16); tone(140, 0.2, 'sawtooth', 0.1, 60); },
  heroHit() { noiseBurst(0.22, 0.2); tone(90, 0.35, 'sawtooth', 0.16, 45); tone(392, 0.2, 'square', 0.05, 196, 0.03); },
  combo() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.16, 'triangle', 0.1, null, i * 0.07)); },
  heal() { tone(523, 0.2, 'sine', 0.08, 784); tone(784, 0.24, 'sine', 0.06, 1047, 0.1); },
  error() { tone(180, 0.16, 'square', 0.07, 120); },
  turn() { tone(392, 0.14, 'triangle', 0.09); tone(587, 0.18, 'triangle', 0.09, null, 0.1); },
  win() { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.34, 'triangle', 0.12, null, i * 0.13)); },
  lose() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.4, 'triangle', 0.11, null, i * 0.16)); },
};
