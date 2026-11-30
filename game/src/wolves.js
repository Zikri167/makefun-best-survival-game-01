// The grey wolves of the Hollow: they come out of the north pines at
// night, circle what they hunt, and lunge when it is alone in the dark.
// Firelight and a raised axe send them back to the treeline.
import { WOLF, PLAYER } from './config.js';
import { isNight } from './world.js';

export function makeWolves(world) {
  return {
    list: [],
    // Seconds until the next wolf slips out of the den.
    spawnIn: 6,
    seed: world.seed,
  };
}

function spawnOne(pack, world, rndValue) {
  const angle = rndValue * Math.PI * 2;
  pack.list.push({
    x: world.den.x + Math.cos(angle) * 90,
    y: world.den.y + Math.sin(angle) * 60,
    vx: 0,
    vy: 0,
    state: 'stalk',
    // Seconds left on the current lunge or bite cooldown.
    timer: 0,
    biteIn: 0,
    flee: 0,
    // Each wolf picks a slightly different circling distance.
    orbit: 96 + rndValue * 60,
    phase: rndValue * Math.PI * 2,
  });
}

/** One fixed step of the pack. `rnd` is the seeded source. */
export function stepWolves(pack, world, player, dt, rnd) {
  const night = isNight(world.time);
  if (night && pack.list.filter((w) => w.state !== 'gone').length < WOLF.maxPack) {
    pack.spawnIn -= dt;
    if (pack.spawnIn <= 0) {
      spawnOne(pack, world, rnd());
      pack.spawnIn = 9 + rnd() * 9;
    }
  } else if (!night) {
    // Dawn sends the pack home; stragglers lope off.
    for (const wolf of pack.list) {
      if (wolf.state !== 'gone') wolf.state = 'fleeing';
    }
    pack.spawnIn = 6;
  }

  for (const wolf of pack.list) {
    if (wolf.state === 'gone') continue;
    const dx = player.x - wolf.x;
    const dy = player.y - wolf.y;
    const d = Math.hypot(dx, dy) || 1;
    const lit = (player.hasTorch && player.torchFuel > 0) || nearestFireGlow(world, wolf.x, wolf.y);

    if (wolf.state === 'fleeing') {
      wolf.flee -= dt;
      const away = Math.atan2(wolf.y - player.y, wolf.x - player.x);
      wolf.x += Math.cos(away) * WOLF.lungeSpeed * dt;
      wolf.y += Math.sin(away) * WOLF.lungeSpeed * dt;
      if (wolf.flee <= 0 || d > 900) wolf.state = 'gone';
      continue;
    }

    // Light frightens them: they hold outside the glow and circle.
    if (lit && d < WOLF.fearRadius + 40) {
      wolf.state = 'circle';
    } else if (wolf.state === 'circle' && (!lit || d > WOLF.fearRadius + 90)) {
      wolf.state = 'stalk';
    }

    if (wolf.state === 'stalk') {
      const speed = WOLF.speed;
      wolf.x += (dx / d) * speed * dt;
      wolf.y += (dy / d) * speed * dt;
      if (d < 70) {
        wolf.state = 'lunge';
        wolf.timer = 0.45;
      }
    } else if (wolf.state === 'circle') {
      wolf.phase += dt * 0.9;
      const tx = player.x + Math.cos(wolf.phase) * wolf.orbit;
      const ty = player.y + Math.sin(wolf.phase) * wolf.orbit;
      const tdx = tx - wolf.x;
      const tdy = ty - wolf.y;
      const td = Math.hypot(tdx, tdy) || 1;
      wolf.x += (tdx / td) * WOLF.speed * 0.8 * dt;
      wolf.y += (tdy / td) * WOLF.speed * 0.8 * dt;
    } else if (wolf.state === 'lunge') {
      wolf.timer -= dt;
      wolf.x += (dx / d) * WOLF.lungeSpeed * dt;
      wolf.y += (dy / d) * WOLF.lungeSpeed * dt;
      if (d < PLAYER.radius + WOLF.radius + 4) {
        if (wolf.biteIn <= 0) {
          player.health = Math.max(0, player.health - WOLF.biteDamage);
          wolf.biteIn = WOLF.biteCooldown;
        }
        wolf.state = 'stalk';
      } else if (wolf.timer <= 0) {
        wolf.state = 'stalk';
      }
    }
    if (wolf.biteIn > 0) wolf.biteIn -= dt;
  }
}

/** Is this spot inside any campfire's glow? */
function nearestFireGlow(world, x, y) {
  for (const b of world.built) {
    if (b.kind !== 'campfire') continue;
    if (Math.hypot(b.x - x, b.y - y) < PLAYER.fireWarmth) return true;
  }
  return false;
}

/** Wolves still on the field (not fled). */
export function activeWolves(pack) {
  return pack.list.filter((w) => w.state !== 'gone');
}
