// The Last Lighthouse Keeper — sound.
// One job: every sound is a tiny WebAudio synth (wind, click, chime, lamp
// hum). No audio files, no network, nothing fetched. Mute with M.

let audioCtx = null;
let muted = false;
let windNodes = null;
let humNodes = null;
let gestureSeen = false;

// The page must have seen a real click or keypress before any AudioContext
// is created: browsers refuse autoplay otherwise, and headless runs stay
// free of console warnings. Real play always gestures before it needs sound.
export function noteGesture() {
  gestureSeen = true;
}

export function isMuted() {
  return muted;
}

export function toggleMute() {
  muted = !muted;
  if (windNodes) windNodes.gain.gain.value = muted ? 0 : 0.05;
  if (humNodes) humNodes.gain.gain.value = muted ? 0 : 0.04;
  return muted;
}

// Create the context on the first user gesture; headless loads never fail.
export function ensureAudio() {
  if (!gestureSeen) return null;
  if (audioCtx) {
    if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
    return audioCtx;
  }
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    audioCtx = new AC();
    startWind(audioCtx);
  } catch {
    audioCtx = null;
  }
  return audioCtx;
}

function noiseBuffer(ctx, seconds) {
  const buf = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  return buf;
}

// A low, slow wind loop: filtered noise breathing in and out.
function startWind(ctx) {
  try {
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer(ctx, 3);
    src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 320;
    const gain = ctx.createGain();
    gain.gain.value = muted ? 0 : 0.05;
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.09;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 0.025;
    lfo.connect(lfoGain);
    lfoGain.connect(gain.gain);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start();
    lfo.start();
    windNodes = { gain };
  } catch {
    windNodes = null;
  }
}

// The lamp's low hum, once it burns.
export function startLampHum() {
  const ctx = ensureAudio();
  if (!ctx || humNodes) return;
  try {
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = 82;
    const osc2 = ctx.createOscillator();
    osc2.type = 'triangle';
    osc2.frequency.value = 164;
    const gain = ctx.createGain();
    gain.gain.value = muted ? 0 : 0.04;
    osc.connect(gain);
    osc2.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc2.start();
    humNodes = { gain };
  } catch {
    humNodes = null;
  }
}

function blip(freq, dur, type, vol) {
  const ctx = ensureAudio();
  if (!ctx || muted) return;
  try {
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.value = freq;
    const gain = ctx.createGain();
    gain.gain.value = vol;
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + dur);
  } catch {
    // Silence is fine; the game never depends on sound.
  }
}

export function playClick() {
  blip(660, 0.07, 'square', 0.05);
}

export function playPickup() {
  blip(523, 0.12, 'sine', 0.09);
  setTimeout(() => blip(784, 0.18, 'sine', 0.09), 90);
}

export function playUnlock() {
  blip(392, 0.1, 'triangle', 0.08);
  setTimeout(() => blip(587, 0.16, 'triangle', 0.08), 110);
}

export function playChime() {
  [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => blip(f, 0.3, 'sine', 0.08), i * 110));
}
