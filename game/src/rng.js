// Emberfist Arena — a tiny seeded RNG (mulberry32) so the screenshot scenes
// and the autopilot play the exact same frames on every run.

export function makeRng(seed) {
  let state = (seed >>> 0) || 1;
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

/** Integer in [min, max] from a seeded RNG. */
export function rangeInt(rng, min, max) {
  return min + Math.floor(rng() * (max - min + 1));
}

/** Float in [min, max) from a seeded RNG. */
export function rangeFloat(rng, min, max) {
  return min + rng() * (max - min);
}
