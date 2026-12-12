// Deterministic randomness: a small seeded generator so a run with the
// same ?seed= always deals the same letters in the same order.

export function random(seed = 7) {
  let state = (seed >>> 0) || 1;
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffle(list, rng) {
  const copy = list.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const held = copy[i];
    copy[i] = copy[j];
    copy[j] = held;
  }
  return copy;
}

export function pick(list, rng) {
  return list[Math.floor(rng() * list.length)];
}

export function intBetween(rng, low, high) {
  return low + Math.floor(rng() * (high - low + 1));
}
