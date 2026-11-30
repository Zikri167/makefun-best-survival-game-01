// The screenshot scenes behind ?shot=dawn|gather|craft|night. Each one
// plays the real rules forward from a fresh seeded world, steered by a
// small director (walk to a target, gather it, build on it), so the frame
// is what a short game really looks like — and the same seed always
// gives the same frame.
import { WORLD } from './config.js';
import { makeWorld } from './world.js';
import { makePlayer, stepPlayer, swingAxe, craft, canCraft, updateShelter } from './player.js';
import { makeWolves, stepWolves } from './wolves.js';
import { makeRandom } from './random.js';

const STEP = 1 / 60;

/** Steer the player toward (tx, ty) for up to `seconds`, stepping the world. */
function walkTo(game, tx, ty, seconds) {
  const { player, world, wolves, rnd } = game;
  let left = seconds;
  while (left > 0) {
    const dx = tx - player.x;
    const dy = ty - player.y;
    if (Math.hypot(dx, dy) < 26) break;
    const input = {
      left: dx < -8,
      right: dx > 8,
      up: dy < -8,
      down: dy > 8,
      sprint: false,
    };
    stepAll(game, input, STEP);
    left -= STEP;
  }
}

/** Chop the nearest gatherable node until it is spent (or the clock runs out). */
function gatherHere(game, seconds) {
  const { player, world, wolves, rnd } = game;
  let left = seconds;
  while (left > 0) {
    if (player.swing <= 0) swingAxe(player, world, wolves.list);
    stepAll(game, { left: false, right: false, up: false, down: false, sprint: false }, STEP);
    left -= STEP;
  }
}

/** Advance every system one fixed step. */
function stepAll(game, input, dt) {
  const { player, world, wolves, rnd } = game;
  world.time += dt;
  stepPlayer(player, world, input, dt);
  stepWolves(wolves, world, player, dt, rnd);
  updateShelter(player, world);
}

/** The nearest node of a kind to the player. */
function nearestNode(world, kind, x, y) {
  let best = null;
  let bestD = Infinity;
  for (const node of world.nodes) {
    if (node.kind !== kind || node.hits <= 0) continue;
    const d = Math.hypot(node.x - x, node.y - y);
    if (d < bestD) {
      bestD = d;
      best = node;
    }
  }
  return best;
}

/** Build a fresh game and stage it into the named scene. */
export function stageShot(name, seed) {
  const world = makeWorld(seed);
  const rnd = makeRandom(seed * 7919 + 13);
  const player = makePlayer(world);
  const wolves = makeWolves(world);
  const game = { world, player, wolves, rnd };
  // Fast-forward past the title screen: the shots show play, not the menu.
  const scene = name === 'gather' || name === 'craft' || name === 'night' ? name : 'dawn';

  if (scene === 'dawn') {
    // Morning of day 1: gather a little wood and stone by the circle.
    const tree = nearestNode(world, 'tree', player.x, player.y);
    if (tree !== null) {
      walkTo(game, tree.x, tree.y + 40, 20);
      gatherHere(game, 12);
    }
    const rock = nearestNode(world, 'rock', player.x, player.y);
    if (rock !== null) {
      walkTo(game, rock.x, rock.y + 40, 20);
      gatherHere(game, 8);
    }
    // Settle the clock at 09:40 for soft morning light.
    world.time = ((9 + 40 / 60 - WORLD.startHour) / 24) * WORLD.dayLength;
  } else if (scene === 'gather') {
    // Midday: the forager works a berry bush, pack already half full.
    player.pack.wood = 6;
    player.pack.stone = 4;
    player.pack.fiber = 3;
    const bush = nearestNode(world, 'bush', player.x, player.y);
    if (bush !== null) {
      walkTo(game, bush.x, bush.y + 36, 25);
      gatherHere(game, 10);
    }
    world.time = ((13 + 10 / 60 - WORLD.startHour) / 24) * WORLD.dayLength;
  } else if (scene === 'craft') {
    // Golden afternoon: campfire lit, shelter raised, stew on the go.
    player.pack.wood = 14;
    player.pack.stone = 6;
    player.pack.fiber = 6;
    player.pack.berry = 4;
    player.pack.mushroom = 2;
    craft(player, world, 'campfire');
    craft(player, world, 'shelter');
    craft(player, world, 'torch');
    walkTo(game, world.built[0].x + 90, world.built[0].y + 60, 6);
    world.time = ((17 + 20 / 60 - WORLD.startHour) / 24) * WORLD.dayLength;
  } else if (scene === 'night') {
    // First night, 23:10: fire lit, torch in hand, wolves circling.
    player.pack.wood = 10;
    player.pack.stone = 4;
    player.pack.fiber = 4;
    craft(player, world, 'campfire');
    craft(player, world, 'torch');
    world.time = ((23 + 10 / 60 - WORLD.startHour) / 24) * WORLD.dayLength;
    // Let the pack come out and close in: first wolf almost at once.
    wolves.spawnIn = 0.1;
    let left = 26;
    while (left > 0) {
      stepAll(game, { left: false, right: false, up: false, down: false, sprint: false }, STEP);
      left -= STEP;
    }
    // Show the clock at 23:10 again: the frame is the first night.
    world.time = ((23 + 10 / 60 - WORLD.startHour) / 24) * WORLD.dayLength;
  }
  return game;
}
