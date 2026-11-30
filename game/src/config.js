// EMBERFALL — tuning for the whole game. One place for every number the
// other files share, so a balance change never means hunting through code.
export const VIEW = { width: 1280, height: 800 };

export const WORLD = {
  width: 3200,
  height: 2400,
  // One game day in real seconds; the clock starts at 07:00 on day 1.
  dayLength: 150,
  startHour: 7,
  // Night runs 22:00-06:00; the cold bites then.
  nightStart: 22,
  nightEnd: 6,
  winDays: 3,
};

export const PLAYER = {
  radius: 16,
  speed: 205,
  // Axe swings take this long; a swing gathers from what is in reach.
  swingSeconds: 0.55,
  reach: 78,
  maxHealth: 100,
  maxHunger: 100,
  // Hunger drains this much per second; faster while sprinting.
  hungerDrain: 0.55,
  sprintDrain: 0.9,
  sprintMultiplier: 1.45,
  // Health lost per second to the night cold away from warmth.
  coldDrain: 2.2,
  // Warmth radius around a lit campfire or the shelter door.
  fireWarmth: 210,
  torchWarmth: 120,
};

// What one swing yields from each thing that can be gathered.
export const YIELD = {
  tree: { wood: 2 },
  rock: { stone: 2 },
  bush: { berry: 2 },
  grass: { fiber: 1 },
  mushroom: { mushroom: 1 },
};

// Crafting recipes: what each build costs and what it gives.
export const RECIPES = {
  campfire: {
    name: 'Campfire',
    cost: { wood: 4, stone: 2 },
    hint: 'Warmth at night, cooks stew',
    key: '1',
  },
  torch: {
    name: 'Torch',
    cost: { wood: 2, fiber: 1 },
    hint: 'Light that keeps wolves back',
    key: '2',
  },
  shelter: {
    name: 'Shelter',
    cost: { wood: 8, fiber: 4 },
    hint: 'A roof: no cold, slow heal',
    key: '3',
  },
  stew: {
    name: 'Berry stew',
    cost: { berry: 2, mushroom: 1 },
    hint: 'Cook at a campfire, +45 hunger',
    key: '4',
    needsFire: true,
  },
};

export const WOLF = {
  radius: 15,
  // Wolves lope a little slower than a sprinting player, faster than a walk.
  speed: 235,
  lungeSpeed: 330,
  // They will not step inside a torch's light or a campfire's glow.
  fearRadius: 130,
  biteDamage: 12,
  biteCooldown: 1.1,
  // One axe hit sends a wolf yelping back to the treeline.
  axeKnockback: 420,
  maxPack: 3,
};

export const COLORS = {
  grassLight: '#7fae56',
  grassDark: '#6b9a48',
  grassDry: '#a8b25e',
  dirt: '#8a6f4d',
  water: '#4d7ea8',
  waterDeep: '#3a6390',
  pine: '#2f6b3a',
  pineDark: '#245430',
  oak: '#4e7a35',
  trunk: '#6b4a2f',
  rock: '#8d8d94',
  rockDark: '#6f6f76',
  berry: '#c94f6d',
  mushroom: '#d8d3c8',
  fireCore: '#ffd23e',
  fireMid: '#ff8a2a',
  fireEdge: '#e2483a',
  night: '#0d1b33',
  dusk: '#e2703a',
};
