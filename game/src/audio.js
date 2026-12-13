// Synthesized sound for Ashen Sigils: no audio files, just WebAudio
// oscillators and filtered noise. The context is created on the first user
// gesture (browser autoplay rules) and every sound is a few lines of math.

let ctx = null;
let muted = false;

export function setMuted(value) {
  muted = value;
}

export function isMuted() {
  return muted;
}

function ensureContext() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null) {
  if (muted) return;
  const ac = ensureContext();
  if (!ac) return;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  const t = ac.currentTime;
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
  amp.gain.setValueAtTime(gain, t);
  amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

function noiseBurst(dur, filterFreq, gain = 0.1) {
  if (muted) return;
  const ac = ensureContext();
  if (!ac) return;
  const len = Math.floor(ac.sampleRate * dur);
  const buffer = ac.createBuffer(1, len, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = filterFreq;
  const amp = ac.createGain();
  amp.gain.value = gain;
  src.connect(filter).connect(amp).connect(ac.destination);
  src.start();
}

export const sfx = {
  cardPlay() { noiseBurst(0.12, 1800, 0.06); },
  hit() { tone(140, 0.16, 'triangle', 0.16, 55); noiseBurst(0.08, 700, 0.08); },
  bigHit() { tone(90, 0.3, 'triangle', 0.22, 38); noiseBurst(0.18, 420, 0.12); },
  block() { tone(620, 0.14, 'square', 0.045, 480); tone(930, 0.1, 'sine', 0.05); },
  ember() { noiseBurst(0.25, 2600, 0.05); },
  death() { tone(320, 0.5, 'sawtooth', 0.06, 60); },
  coin() { tone(1180, 0.09, 'sine', 0.07); setTimeout(() => tone(1560, 0.14, 'sine', 0.07), 60); },
  heal() { tone(520, 0.25, 'sine', 0.07, 780); },
  turn() { tone(440, 0.1, 'sine', 0.05, 560); },
  bell() { tone(196, 0.9, 'sine', 0.14); tone(294, 0.7, 'sine', 0.06); tone(392, 0.5, 'sine', 0.04); },
  victory() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.35, 'triangle', 0.09), i * 130)); },
  defeat() { [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.4, 'triangle', 0.09), i * 170)); },
};
