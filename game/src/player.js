// Wren, the forager: where she stands, what she carries, and what her
// body is doing. All the survival numbers live here.
import { PLAYER, WORLD, YIELD, RECIPES } from './config.js';
import { isNight, nearestFire, nodesNear, nodeSpent } from './world.js';

export function makePlayer(world) {
  return {
    // Start by the stone circle, in the open.
    x: world.circle.x + 60,
    y: world.circle.y + 190,
    vx: 0,
    vy: 0,
    facing: 1,
    health: PLAYER.maxHealth,
    hunger: PLAYER.maxHunger,
    pack: { wood: 0, stone: 0, berry: 0, fiber: 0, mushroom: 0 },
    // Axe swing in progress, seconds left; 0 when idle.
    swing: 0,
    swingTarget: null,
    // Seconds since the last axe hit landed on a wolf.
    axeCooldown: 0,
    hasTorch: false,
    // Torchlight burns down; a fresh torch lasts the night.
    torchFuel: 0,
    sheltered: false,
    moving: false,
    sprinting: false,
    steps: 0,
  };
}

/** Clamp a number into [min, max]. */
function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

/** Is the player warm right now: by a fire, holding a lit torch, or indoors. */
export function isWarm(player, world) {
  if (player.sheltered) return true;
  if (player.hasTorch && player.torchFuel > 0) return true;
  const near = nearestFire(world, player.x, player.y);
  return near !== null && near.distance < PLAYER.fireWarmth;
}

/** Move the player one fixed step from held keys; returns nothing. */
export function stepPlayer(player, world, input, dt) {
  const speed = PLAYER.speed * (input.sprint ? PLAYER.sprintMultiplier : 1);
  let mx = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  let my = (input.down ? 1 : 0) - (input.up ? 1 : 0);
  const len = Math.hypot(mx, my);
  if (len > 0) {
    mx /= len;
    my /= len;
  }
  player.x = clamp(player.x + mx * speed * dt, 24, WORLD.width - 24);
  player.y = clamp(player.y + my * speed * dt, 24, WORLD.height - 24);
  player.moving = len > 0;
  player.sprinting = input.sprint && len > 0;
  if (mx !== 0) player.facing = mx > 0 ? 1 : -1;
  if (player.moving) player.steps += dt * (player.sprinting ? 11 : 8);

  // Hunger always falls; sprinting burns faster.
  const drain = player.sprinting ? PLAYER.sprintDrain : PLAYER.hungerDrain;
  player.hunger = clamp(player.hunger - drain * dt, 0, PLAYER.maxHunger);
  if (player.hunger <= 0) {
    player.health = clamp(player.health - 1.5 * dt, 0, PLAYER.maxHealth);
  }

  // Night cold bites away from warmth; shelter slowly mends.
  if (isNight(world.time)) {
    if (isWarm(player, world)) {
      if (player.sheltered) player.health = clamp(player.health + 1.2 * dt, 0, PLAYER.maxHealth);
    } else {
      player.health = clamp(player.health - PLAYER.coldDrain * dt, 0, PLAYER.maxHealth);
    }
  }

  if (player.hasTorch) {
    player.torchFuel = Math.max(0, player.torchFuel - dt);
    if (player.torchFuel <= 0) player.hasTorch = false;
  }
  if (player.axeCooldown > 0) player.axeCooldown -= dt;

  // An axe swing lands partway through: gather, then cool down.
  if (player.swing > 0) {
    player.swing -= dt;
    if (player.swing <= 0 && player.swingTarget !== null) {
      const node = player.swingTarget;
      player.swingTarget = null;
      if (!nodeSpent(node)) {
        node.hits -= 1;
        const gain = YIELD[node.kind] ?? {};
        for (const [item, n] of Object.entries(gain)) {
          player.pack[item] = (player.pack[item] ?? 0) + n;
        }
      }
    }
  }
}

/** Start an axe swing at the nearest gatherable node, or at a wolf. */
export function swingAxe(player, world, wolves) {
  if (player.swing > 0) return false;
  // A wolf in reach takes the swing first.
  if (player.axeCooldown <= 0) {
    for (const wolf of wolves) {
      if (wolf.state === 'gone') continue;
      const d = Math.hypot(wolf.x - player.x, wolf.y - player.y);
      if (d < PLAYER.reach + 20) {
        wolf.state = 'fleeing';
        wolf.flee = 2.2;
        player.axeCooldown = 0.7;
        player.swing = PLAYER.swingSeconds;
        return true;
      }
    }
  }
  const near = nodesNear(world, player.x, player.y, PLAYER.reach);
  if (near.length === 0) {
    player.swing = PLAYER.swingSeconds;
    return false;
  }
  player.swingTarget = near[0];
  player.swing = PLAYER.swingSeconds;
  return true;
}

/** Can the player afford this recipe right now? */
export function canCraft(player, world, key) {
  const recipe = RECIPES[key];
  if (recipe === undefined) return false;
  if (recipe.needsFire) {
    const near = nearestFire(world, player.x, player.y);
    if (near === null || near.distance > PLAYER.fireWarmth) return false;
  }
  if (key === 'torch' && player.hasTorch) return false;
  return Object.entries(recipe.cost).every(([item, n]) => (player.pack[item] ?? 0) >= n);
}

/** Spend the cost and raise the build (or eat the stew). Returns what happened. */
export function craft(player, world, key) {
  if (!canCraft(player, world, key)) return null;
  const recipe = RECIPES[key];
  for (const [item, n] of Object.entries(recipe.cost)) player.pack[item] -= n;
  if (key === 'campfire') {
    world.built.push({ kind: 'campfire', x: player.x + 44 * player.facing, y: player.y + 30, lit: true });
    return 'campfire';
  }
  if (key === 'torch') {
    player.hasTorch = true;
    player.torchFuel = 240;
    return 'torch';
  }
  if (key === 'shelter') {
    world.built.push({ kind: 'shelter', x: player.x, y: player.y - 10 });
    player.sheltered = true;
    return 'shelter';
  }
  if (key === 'stew') {
    player.hunger = clamp(player.hunger + 45, 0, PLAYER.maxHunger);
    return 'stew';
  }
  return null;
}

/** Eat one berry from the pack. */
export function eatBerry(player) {
  if ((player.pack.berry ?? 0) <= 0) return false;
  player.pack.berry -= 1;
  player.hunger = clamp(player.hunger + 18, 0, PLAYER.maxHunger);
  return true;
}

/** Stepping into the shelter door counts as indoors; leaving counts as out. */
export function updateShelter(player, world) {
  let inside = false;
  for (const b of world.built) {
    if (b.kind !== 'shelter') continue;
    if (Math.hypot(b.x - player.x, b.y - player.y) < 46) inside = true;
  }
  player.sheltered = inside;
}

/** The player has died when health reaches zero. */
export function isDead(player) {
  return player.health <= 0;
}

/** Days survived so far, whole days. */
export function daysSurvived(world) {
  return Math.floor((WORLD.startHour + world.time / WORLD.dayLength * 24) / 24);
}
