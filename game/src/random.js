// Seeded random numbers and deterministic shuffling.

export function random(
  seed = 7
) {
  let a = seed >>> 0;
  return () => {
    a += 0x6D2B79F5;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t ^= t + Math.imul(t ^ t >>> 7, 61 | t);
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

export function shuffle(
  list,
  rng
) {
  const a = [...list];
  for (let i = a.length - 1;i > 0;i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
export const pick = (a, rng) => a[Math.floor(rng() * a.length)];
