// A tiny seeded random source (mulberry32). Every random choice in the
// game comes from one of these, so a screenshot seed replays the same
// world and the same frame every time.
export function makeRandom(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** An integer in [min, max] from the seeded source. */
export function intBetween(rnd, min, max) {
  return min + Math.floor(rnd() * (max - min + 1));
}

/** One element of an array, picked by the seeded source. */
export function pick(rnd, items) {
  return items[Math.floor(rnd() * items.length)];
}
