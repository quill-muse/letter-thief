// Seeded random numbers for LETTER THIEF.
// mulberry32: a tiny deterministic generator, so ?seed=1 always deals the same
// hand and the same Wanted patterns — the screenshots can be staged exactly.
export function makeRng(seed) {
  let state = seed >>> 0;
  return function next() {
    state |= 0;
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Pick one element of an array with the given rng.
export function pick(rng, array) {
  return array[Math.floor(rng() * array.length)];
}

// Fisher-Yates shuffle that consumes the rng in a fixed order.
export function shuffle(rng, array) {
  const out = array.slice();
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

// A random seed from the clock, for real (unseeded) games.
export function randomSeed() {
  return Math.floor(Math.random() * 2147483647) + 1;
}
