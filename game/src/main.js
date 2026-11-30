// EMBERFALL — the live game: input, the loop, and the screens. The
// canvas is 1280x800; the game runs on a fixed 60 Hz step so a
// screenshot seed replays the same frame every time.
import { VIEW, WORLD } from './config.js';
import { makeWorld, clockOf, isNight } from './world.js';
import { makePlayer, stepPlayer, swingAxe, craft, canCraft, eatBerry, updateShelter, isDead, daysSurvived } from './player.js';
import { makeWolves, stepWolves, activeWolves } from './wolves.js';
import { makeRandom } from './random.js';
import { drawGame } from './render.js';
import { stageShot } from './shots.js';

const STEP = 1 / 60;

function readShot() {
  const params = new URLSearchParams(window.location.search);
  return { shot: params.get('shot'), seed: Number(params.get('seed') ?? 7) };
}

/** A fresh live game from a seed. */
function newGame(seed) {
  const world = makeWorld(seed);
  const rnd = makeRandom(seed * 7919 + 13);
  return {
    world,
    player: makePlayer(world),
    wolves: makeWolves(world),
    rnd,
    screen: 'title',
    score: 0,
    days: 0,
    won: false,
    toast: null,
    // The mouse position in world coordinates, for click-to-gather.
    mouse: { x: 0, y: 0, down: false },
    keys: {},
  };
}

function showToast(game, text) {
  game.toast = { text, until: game.world.time + 4 };
}

/** Score: days lived, times ten, plus what is still in the pack. */
function scoreOf(game) {
  const { player, world } = game;
  const pack = Object.values(player.pack).reduce((n, v) => n + v, 0);
  return Math.round(daysSurvived(world) * 100 + pack * 2 + player.health * 0.5);
}

function attachInput(canvas, game) {
  const keyMap = {
    KeyW: 'up', ArrowUp: 'up',
    KeyS: 'down', ArrowDown: 'down',
    KeyA: 'left', ArrowLeft: 'left',
    KeyD: 'right', ArrowRight: 'right',
    ShiftLeft: 'sprint', ShiftRight: 'sprint',
  };
  window.addEventListener('keydown', (event) => {
    const mapped = keyMap[event.code];
    if (mapped !== undefined) {
      game.keys[mapped] = true;
      event.preventDefault();
    }
    if (game.screen === 'title' && (event.code === 'Enter' || event.code === 'Space')) {
      game.screen = 'play';
    } else if (game.screen === 'over' && event.code === 'KeyR') {
      Object.assign(game, newGame((Math.random() * 1e9) | 0));
    } else if (game.screen === 'play') {
      if (event.code === 'Space') {
        swingAxe(game.player, game.world, game.wolves.list);
        event.preventDefault();
      }
      if (event.code === 'KeyE') {
        if (eatBerry(game.player)) showToast(game, 'Ate a berry (+18 hunger)');
      }
      const craftKeys = { Digit1: 'campfire', Digit2: 'torch', Digit3: 'shelter', Digit4: 'stew' };
      const recipe = craftKeys[event.code];
      if (recipe !== undefined) {
        const made = craft(game.player, game.world, recipe);
        if (made === 'campfire') showToast(game, 'Campfire lit — warmth and light');
        else if (made === 'torch') showToast(game, 'Torch lit — wolves keep their distance');
        else if (made === 'shelter') showToast(game, 'Shelter raised — the cold cannot reach you here');
        else if (made === 'stew') showToast(game, 'Berry stew (+45 hunger)');
        else showToast(game, 'Not enough to craft that yet');
      }
    }
  });
  window.addEventListener('keyup', (event) => {
    const mapped = keyMap[event.code];
    if (mapped !== undefined) game.keys[mapped] = false;
  });
  canvas.addEventListener('mousemove', (event) => {
    const rect = canvas.getBoundingClientRect();
    game.mouse.x = event.clientX - rect.left;
    game.mouse.y = event.clientY - rect.top;
  });
  canvas.addEventListener('mousedown', (event) => {
    if (game.screen === 'title') {
      game.screen = 'play';
      return;
    }
    if (game.screen !== 'play') return;
    const rect = canvas.getBoundingClientRect();
    const mx = event.clientX - rect.left;
    const my = event.clientY - rect.top;
    // A click near the player swings the axe where she stands.
    if (Math.hypot(mx - VIEW.width / 2, my - VIEW.height / 2) < 220) {
      swingAxe(game.player, game.world, game.wolves.list);
    }
  });
}

function inputOf(game) {
  return {
    up: !!game.keys.up,
    down: !!game.keys.down,
    left: !!game.keys.left,
    right: !!game.keys.right,
    sprint: !!game.keys.sprint,
  };
}

function stepGame(game, dt) {
  const { world, player, wolves, rnd } = game;
  world.time += dt;
  stepPlayer(player, world, inputOf(game), dt);
  stepWolves(wolves, world, player, dt, rnd);
  updateShelter(player, world);
  game.days = daysSurvived(world);
  game.score = scoreOf(game);
  if (isDead(player)) {
    game.screen = 'over';
    game.won = false;
  } else if (game.days >= WORLD.winDays + 1) {
    game.screen = 'over';
    game.won = true;
  }
}

function frameFor(game) {
  return {
    world: game.world,
    player: game.player,
    wolves: game.wolves,
    screen: game.screen,
    score: game.score,
    days: game.days,
    won: game.won,
    toast: game.toast,
    canCraft: (key) => canCraft(game.player, game.world, key),
  };
}

function main() {
  const canvas = document.getElementById('game');
  canvas.width = VIEW.width;
  canvas.height = VIEW.height;
  const ctx = canvas.getContext('2d');
  const { shot, seed } = readShot();

  if (shot !== null) {
    // Screenshot mode: stage the scene, draw one frame, stop.
    const game = stageShot(shot, seed);
    const staged = {
      world: game.world,
      player: game.player,
      wolves: game.wolves,
      screen: 'play',
      score: scoreOf(game),
      days: daysSurvived(game.world),
      won: false,
      toast: null,
      canCraft: (key) => canCraft(game.player, game.world, key),
    };
    drawGame(ctx, staged);
    document.title = `EMBERFALL — shot ${shot}`;
    return;
  }

  const game = newGame((Math.random() * 1e9) | 0);
  attachInput(canvas, game);
  let last = performance.now();
  let acc = 0;
  function loop(now) {
    const elapsed = Math.min(0.25, (now - last) / 1000);
    last = now;
    if (game.screen === 'play') {
      acc += elapsed;
      while (acc >= STEP) {
        stepGame(game, STEP);
        acc -= STEP;
        if (game.screen !== 'play') break;
      }
    }
    drawGame(ctx, frameFor(game));
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
}

main();
