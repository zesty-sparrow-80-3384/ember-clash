// Ember Clash — the one seeded random source. Live play seeds from the
// clock; the screenshot scenes seed from 1, so the same seed stages the
// same frame every time. Nothing in the drawing path uses an unseeded
// source, or the screenshots would not be reproducible.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Pick one item from a list with the given random source.
export function pick(list, rnd) {
  return list[Math.floor(rnd() * list.length)];
}

// A number in [min, max) from the given random source.
export function range(min, max, rnd) {
  return min + rnd() * (max - min);
}
