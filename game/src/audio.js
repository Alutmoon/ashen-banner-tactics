// Procedural WebAudio: sword clangs, bow twangs, fire whoosh, heal chime,
// UI ticks and a low ember-drone ambience. No audio files, no network.
let ctx = null, master = null, muted = false;

export function initAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = 0.5; master.connect(ctx.destination);
    startAmbience();
  } catch { ctx = null; }
}
export const toggleMute = () => { muted = !muted; if (master) master.gain.value = muted ? 0 : 0.5; return muted; };
export const isMuted = () => muted;

function tone(freq, dur, type = 'sine', vol = 0.2, slideTo = null, delay = 0) {
  if (!ctx || muted) return;
  const t = ctx.currentTime + delay;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t + dur);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.02);
}
function noise(dur, vol = 0.2, freq = 1200, delay = 0) {
  if (!ctx || muted) return;
  const t = ctx.currentTime + delay;
  const len = Math.floor(ctx.sampleRate * dur);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource(); src.buffer = buf;
  const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = 0.8;
  const g = ctx.createGain(); g.gain.value = vol;
  src.connect(f); f.connect(g); g.connect(master); src.start(t);
}
function startAmbience() {
  // Two detuned low drones + slow filtered noise: a smouldering battlefield.
  for (const [freq, vol] of [[73.4, 0.035], [110, 0.022], [146.8, 0.012]]) {
    const o = ctx.createOscillator(), g = ctx.createGain(), lfo = ctx.createOscillator(), lg = ctx.createGain();
    o.type = 'triangle'; o.frequency.value = freq;
    g.gain.value = vol; lfo.frequency.value = 0.07 + freq / 4000; lg.gain.value = vol * 0.5;
    lfo.connect(lg); lg.connect(g.gain); o.connect(g); g.connect(master);
    o.start(); lfo.start();
  }
}
export const sfx = {
  select: () => tone(660, 0.07, 'triangle', 0.12),
  move: () => { noise(0.12, 0.06, 500); tone(180, 0.1, 'triangle', 0.05, 120); },
  sword: () => { noise(0.14, 0.22, 3200); tone(1400, 0.18, 'square', 0.05, 700); },
  bow: () => { tone(900, 0.16, 'sawtooth', 0.06, 240); noise(0.1, 0.1, 2000); },
  fire: () => { noise(0.45, 0.28, 700); tone(160, 0.4, 'sawtooth', 0.1, 60); },
  heal: () => { tone(523, 0.25, 'sine', 0.14); tone(784, 0.35, 'sine', 0.12, null, 0.12); },
  hit: () => { tone(120, 0.16, 'square', 0.18, 60); noise(0.1, 0.16, 900); },
  crit: () => { tone(120, 0.25, 'square', 0.24, 50); noise(0.22, 0.26, 2400); tone(1560, 0.2, 'triangle', 0.1, 900, 0.03); },
  miss: () => noise(0.16, 0.1, 2600),
  death: () => { tone(220, 0.5, 'sawtooth', 0.14, 55); noise(0.4, 0.14, 400); },
  stun: () => { tone(300, 0.2, 'square', 0.12, 180); tone(300, 0.2, 'square', 0.1, 180, 0.16); },
  turn: () => { tone(392, 0.18, 'triangle', 0.12); tone(587, 0.24, 'triangle', 0.12, null, 0.14); },
  enemyTurn: () => { tone(196, 0.3, 'triangle', 0.14); tone(147, 0.4, 'triangle', 0.14, null, 0.16); },
  victory: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.4, 'triangle', 0.16, null, i * 0.16)),
  defeat: () => [392, 330, 262, 196].forEach((f, i) => tone(f, 0.5, 'triangle', 0.15, null, i * 0.22)),
  error: () => tone(160, 0.14, 'square', 0.1, 120),
};
