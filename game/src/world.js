// The Hollow itself: a walled valley with a river, a pine wood, a stone
// circle and a wolf den at the north edge. Generation is seeded, so the
// same seed always grows the same valley.
import { WORLD } from './config.js';
import { makeRandom, intBetween, pick } from './random.js';

export const KIND_TREE = 'tree';
export const KIND_ROCK = 'rock';
export const KIND_BUSH = 'bush';
export const KIND_GRASS = 'grass';
export const KIND_MUSHROOM = 'mushroom';

// The river winds down the west side as a chain of wide circles.
function riverSpine(rnd) {
  const points = [];
  let x = 320 + rnd() * 120;
  for (let y = -80; y < WORLD.height + 160; y += 170) {
    points.push({ x, y });
    x += (rnd() - 0.5) * 260;
    x = Math.max(150, Math.min(620, x));
  }
  return points;
}

function nearRiver(spine, x, y, margin) {
  for (const p of spine) {
    const dx = x - p.x;
    const dy = y - p.y;
    if (dx * dx + dy * dy < (170 + margin) * (170 + margin)) return true;
  }
  return false;
}

function clearOf(px, py, placed, minGap) {
  for (const other of placed) {
    const dx = px - other.x;
    const dy = py - other.y;
    if (dx * dx + dy * dy < minGap * minGap) return false;
  }
  return true;
}

/** Grow a fresh valley from a seed. Returns everything the game draws. */
export function makeWorld(seed) {
  const rnd = makeRandom(seed);
  const spine = riverSpine(rnd);
  const nodes = [];
  const scatter = (kind, count, gap, minX, maxX, minY, maxY) => {
    let placed = 0;
    let tries = 0;
    while (placed < count && tries < count * 30) {
      tries += 1;
      const x = minX + rnd() * (maxX - minX);
      const y = minY + rnd() * (maxY - minY);
      if (nearRiver(spine, x, y, 30)) continue;
      if (!clearOf(x, y, nodes, gap)) continue;
      nodes.push({
        kind,
        x,
        y,
        size: kind === KIND_TREE ? 0.8 + rnd() * 0.5 : 0.7 + rnd() * 0.6,
        // How many swings it still takes before it is spent.
        hits: kind === KIND_TREE ? 3 : kind === KIND_ROCK ? 3 : kind === KIND_BUSH ? 2 : 1,
        sway: rnd() * Math.PI * 2,
        tint: pick(rnd, [0, 1, 2]),
      });
      placed += 1;
    }
  };

  scatter(KIND_TREE, 90, 74, 60, WORLD.width - 60, 60, WORLD.height - 60);
  scatter(KIND_ROCK, 42, 90, 60, WORLD.width - 60, 60, WORLD.height - 60);
  scatter(KIND_BUSH, 46, 80, 60, WORLD.width - 60, 60, WORLD.height - 60);
  scatter(KIND_GRASS, 130, 44, 40, WORLD.width - 40, 40, WORLD.height - 40);
  scatter(KIND_MUSHROOM, 26, 70, 60, WORLD.width - 60, 60, WORLD.height - 60);

  // The old stone circle stands near the middle: a landmark, never gathered.
  const circle = { x: WORLD.width * 0.52, y: WORLD.height * 0.46, r: 150 };
  // The wolves den in the dark pines at the north edge.
  const den = { x: WORLD.width * 0.78, y: 130 };

  // Grass speckle so the ground is not flat colour: fixed dots per seed.
  const speckles = [];
  for (let i = 0; i < 900; i += 1) {
    speckles.push({
      x: rnd() * WORLD.width,
      y: rnd() * WORLD.height,
      r: 1 + rnd() * 2.2,
      shade: rnd(),
    });
  }

  return {
    seed,
    nodes,
    spine,
    circle,
    den,
    speckles,
    // Built things start empty; the player raises them.
    built: [],
    time: 0,
  };
}

/** The clock: hours since 07:00 on day 1, as { day, hour, minute }. */
export function clockOf(elapsedSeconds) {
  const totalHours = WORLD.startHour + elapsedSeconds / WORLD.dayLength * 24;
  const day = Math.floor(totalHours / 24) + 1;
  const hour = Math.floor(totalHours % 24);
  const minute = Math.floor((totalHours % 1) * 60);
  return { day, hour, minute };
}

/** True while the sun is down: 22:00 through 06:00. */
export function isNight(elapsedSeconds) {
  const { hour } = clockOf(elapsedSeconds);
  return hour >= WORLD.nightStart || hour < WORLD.nightEnd;
}

/** 0 at noon, 1 at midnight: how dark the world should look. */
export function darknessOf(elapsedSeconds) {
  const { hour, minute } = clockOf(elapsedSeconds);
  const h = hour + minute / 60;
  if (h >= 10 && h < 16) return 0;
  if (h >= 16 && h < 19) return (h - 16) / 3 * 0.35;
  if (h >= 19 && h < 22) return 0.35 + (h - 19) / 3 * 0.55;
  if (h >= 22 || h < 4) return 0.9;
  if (h >= 4 && h < 6) return 0.9 - (h - 4) / 2 * 0.55;
  if (h >= 6 && h < 10) return 0.35 - (h - 6) / 4 * 0.35;
  return 0;
}

/** A node is spent when its hits run out; spent nodes stay as stumps. */
export function nodeSpent(node) {
  return node.hits <= 0;
}

/** Nodes close enough to (x, y) to gather, nearest first. */
export function nodesNear(world, x, y, reach) {
  const found = [];
  for (const node of world.nodes) {
    if (nodeSpent(node)) continue;
    const dx = node.x - x;
    const dy = node.y - y;
    const d = Math.hypot(dx, dy);
    if (d <= reach + 26 * node.size) found.push({ node, d });
  }
  found.sort((a, b) => a.d - b.d);
  return found.map((entry) => entry.node);
}

/** The closest built campfire to (x, y), or null. */
export function nearestFire(world, x, y) {
  let best = null;
  let bestD = Infinity;
  for (const b of world.built) {
    if (b.kind !== 'campfire') continue;
    const d = Math.hypot(b.x - x, b.y - y);
    if (d < bestD) {
      bestD = d;
      best = b;
    }
  }
  return best === null ? null : { fire: best, distance: bestD };
}
