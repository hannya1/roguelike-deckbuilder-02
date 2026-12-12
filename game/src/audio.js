// Tiny WebAudio blips: a stamp thump for attacks, a soft chime for
// skills, a low toll when the courier is hit. The context is created
// lazily inside a user gesture, and every failure is silent — sound
// must never break the game.

let context = null;
let muted = false;

function ensureContext() {
  if (context) return context;
  try {
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return null;
    context = new Ctor();
  } catch (err) {
    context = null;
  }
  return context;
}

export function blip(frequency, seconds = 0.06) {
  if (muted) return;
  const ctx = ensureContext();
  if (!ctx) return;
  try {
    if (ctx.state === 'suspended') ctx.resume();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const now = ctx.currentTime;
    osc.type = 'sine';
    osc.frequency.setValueAtTime(frequency, now);
    osc.frequency.exponentialRampToValueAtTime(
      Math.max(40, frequency * 0.6),
      now + seconds,
    );
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + seconds);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + seconds + 0.02);
  } catch (err) {
    // A silent post office is still a post office.
  }
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

export function isMuted() {
  return muted;
}
