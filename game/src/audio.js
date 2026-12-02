// Chainspell sounds: tiny WebAudio blips, no audio files, no network.
// Sound starts only after the player first interacts (browser autoplay rule).
let ctx = null;
let muted = false;

export function unlockAudio() {
  if (!ctx) {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      ctx = new AudioCtx();
    } catch {
      ctx = null;
    }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

function blip(freq, seconds, type, gainValue) {
  if (muted || !ctx) return;
  try {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(gainValue, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + seconds);
    osc.connect(gain).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + seconds);
  } catch {
    // Sound is garnish: a failure here must never break the game.
  }
}

export function soundSelect() { blip(660, 0.06, 'sine', 0.08); }
export function soundGood(chain) {
  blip(523, 0.09, 'triangle', 0.12);
  setTimeout(() => blip(659 + chain * 40, 0.12, 'triangle', 0.12), 70);
}
export function soundBad() { blip(180, 0.16, 'sawtooth', 0.07); }
export function soundDrop() { blip(330, 0.05, 'sine', 0.04); }
export function soundLevel() {
  [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => blip(f, 0.14, 'triangle', 0.12), i * 90));
}
