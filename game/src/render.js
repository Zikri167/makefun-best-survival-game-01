// Every pixel of EMBERFALL: the valley, the forager, the wolves, the
// firelight and the HUD. All art is drawn on the canvas — no image files,
// so the game loads nothing over the network.
import { VIEW, WORLD, COLORS, PLAYER, RECIPES } from './config.js';
import { clockOf, darknessOf, isNight, nodeSpent } from './world.js';

// One offscreen canvas for the night darkness, reused every frame.
let darkCanvas = null;
let darkCtx = null;

function getDarkCanvas() {
  if (darkCanvas === null) {
    darkCanvas = document.createElement('canvas');
    darkCanvas.width = VIEW.width;
    darkCanvas.height = VIEW.height;
    darkCtx = darkCanvas.getContext('2d');
  }
  return darkCtx;
}

/** Camera: keep the player centred, clamped inside the valley. */
export function cameraOf(player) {
  return {
    x: Math.max(0, Math.min(WORLD.width - VIEW.width, player.x - VIEW.width / 2)),
    y: Math.max(0, Math.min(WORLD.height - VIEW.height, player.y - VIEW.height / 2)),
  };
}

function circle(ctx, x, y, r) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
  ctx.fill();
}

function text(ctx, str, x, y, font, color, align = 'left') {
  ctx.font = font;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

/** The ground: grass, dry patches, speckles, the river and the stone circle. */
function drawGround(ctx, world, cam) {
  const g = ctx.createLinearGradient(0, -cam.y, 0, VIEW.height - cam.y);
  g.addColorStop(0, COLORS.grassLight);
  g.addColorStop(0.55, COLORS.grassDark);
  g.addColorStop(1, COLORS.grassDry);
  ctx.fillStyle = g;
  ctx.fillRect(cam.x, cam.y, VIEW.width, VIEW.height);

  ctx.fillStyle = 'rgba(0,0,0,0.05)';
  for (const s of world.speckles) {
    if (s.x < cam.x - 10 || s.x > cam.x + VIEW.width + 10) continue;
    if (s.y < cam.y - 10 || s.y > cam.y + VIEW.height + 10) continue;
    ctx.fillStyle = s.shade > 0.5 ? 'rgba(255,255,220,0.10)' : 'rgba(20,60,20,0.12)';
    circle(ctx, s.x, s.y, s.r);
  }

  // The river: deep water with a lighter moving centre.
  for (const p of world.spine) {
    ctx.fillStyle = COLORS.waterDeep;
    circle(ctx, p.x, p.y, 150);
  }
  for (const p of world.spine) {
    ctx.fillStyle = COLORS.water;
    circle(ctx, p.x, p.y, 118);
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.18)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  for (let i = 0; i < world.spine.length; i += 1) {
    const p = world.spine[i];
    if (i === 0) ctx.moveTo(p.x - 40, p.y);
    else ctx.lineTo(p.x - 40, p.y);
  }
  ctx.stroke();

  // The stone circle: worn dirt ring and eight standing stones.
  ctx.fillStyle = 'rgba(138,111,77,0.55)';
  circle(ctx, world.circle.x, world.circle.y, world.circle.r);
  ctx.fillStyle = COLORS.grassDark;
  circle(ctx, world.circle.x, world.circle.y, world.circle.r - 26);
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2;
    const sx = world.circle.x + Math.cos(a) * (world.circle.r - 12);
    const sy = world.circle.y + Math.sin(a) * (world.circle.r - 12);
    ctx.fillStyle = '#7d7d84';
    ellipse(ctx, sx, sy + 8, 16, 7);
    ctx.fillStyle = '#9a9aa2';
    roundRect(ctx, sx - 9, sy - 34, 18, 36, 4);
  }
}

function drawTree(ctx, node, time) {
  const sway = Math.sin(time * 0.9 + node.sway) * 2;
  const x = node.x + sway;
  const y = node.y;
  const s = node.size;
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ellipse(ctx, x, y + 8 * s, 30 * s, 9 * s);
  ctx.fillStyle = COLORS.trunk;
  ctx.fillRect(x - 4 * s, y - 8 * s, 8 * s, 20 * s);
  if (node.tint === 0) {
    // Pine: stacked triangles.
    ctx.fillStyle = COLORS.pineDark;
    for (let i = 0; i < 3; i += 1) {
      const w = (46 - i * 11) * s;
      const ty = y - (14 + i * 22) * s;
      ctx.beginPath();
      ctx.moveTo(x - w / 2, ty);
      ctx.lineTo(x, ty - 34 * s);
      ctx.lineTo(x + w / 2, ty);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = COLORS.pine;
    ctx.beginPath();
    ctx.moveTo(x - 17 * s, y - 14 * s);
    ctx.lineTo(x, y - 46 * s);
    ctx.lineTo(x + 17 * s, y - 14 * s);
    ctx.closePath();
    ctx.fill();
  } else {
    // Oak: round canopy.
    ctx.fillStyle = node.tint === 1 ? COLORS.oak : '#5d8a3e';
    circle(ctx, x - 14 * s, y - 30 * s, 20 * s);
    circle(ctx, x + 14 * s, y - 30 * s, 20 * s);
    circle(ctx, x, y - 46 * s, 24 * s);
    ctx.fillStyle = 'rgba(255,255,200,0.14)';
    circle(ctx, x - 8 * s, y - 52 * s, 12 * s);
  }
  if (nodeSpent(node)) {
    ctx.fillStyle = COLORS.trunk;
    ctx.fillRect(x - 7 * s, y - 6 * s, 14 * s, 10 * s);
    ctx.fillStyle = '#c9a25e';
    ctx.fillRect(x - 7 * s, y - 6 * s, 14 * s, 3 * s);
  }
}

function drawNode(ctx, node, time) {
  const x = node.x;
  const y = node.y;
  const s = node.size;
  if (node.kind === 'tree') {
    drawTree(ctx, node, time);
    return;
  }
  ctx.fillStyle = 'rgba(0,0,0,0.15)';
  ellipse(ctx, x, y + 6 * s, 22 * s, 7 * s);
  if (node.kind === 'rock') {
    ctx.fillStyle = COLORS.rockDark;
    ellipse(ctx, x, y, 24 * s, 17 * s);
    ctx.fillStyle = COLORS.rock;
    ellipse(ctx, x - 3 * s, y - 4 * s, 20 * s, 14 * s);
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ellipse(ctx, x - 8 * s, y - 9 * s, 7 * s, 4 * s);
  } else if (node.kind === 'bush') {
    ctx.fillStyle = '#3d6b2f';
    circle(ctx, x - 12 * s, y - 6 * s, 13 * s);
    circle(ctx, x + 12 * s, y - 6 * s, 13 * s);
    circle(ctx, x, y - 14 * s, 15 * s);
    if (!nodeSpent(node)) {
      ctx.fillStyle = COLORS.berry;
      circle(ctx, x - 10 * s, y - 12 * s, 3.5 * s);
      circle(ctx, x + 6 * s, y - 16 * s, 3.5 * s);
      circle(ctx, x + 12 * s, y - 6 * s, 3.5 * s);
      circle(ctx, x - 2 * s, y - 4 * s, 3.5 * s);
    }
  } else if (node.kind === 'grass') {
    ctx.strokeStyle = '#557d33';
    ctx.lineWidth = 2;
    for (let i = -2; i <= 2; i += 1) {
      ctx.beginPath();
      ctx.moveTo(x + i * 5 * s, y);
      ctx.quadraticCurveTo(x + i * 5 * s + 3, y - 12 * s, x + i * 6 * s, y - 18 * s);
      ctx.stroke();
    }
  } else if (node.kind === 'mushroom') {
    ctx.fillStyle = '#e8e2d2';
    ctx.fillRect(x - 2 * s, y - 8 * s, 4 * s, 10 * s);
    ctx.fillStyle = COLORS.mushroom;
    ctx.beginPath();
    ctx.arc(x, y - 8 * s, 9 * s, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#b0483f';
    circle(ctx, x - 4 * s, y - 12 * s, 1.8 * s);
    circle(ctx, x + 3 * s, y - 14 * s, 1.8 * s);
  }
}

function drawBuilt(ctx, world, time) {
  for (const b of world.built) {
    if (b.kind === 'campfire') {
      ctx.fillStyle = 'rgba(0,0,0,0.2)';
      ellipse(ctx, b.x, b.y + 10, 34, 10);
      // Stone ring.
      ctx.fillStyle = '#7d7d84';
      for (let i = 0; i < 7; i += 1) {
        const a = (i / 7) * Math.PI * 2;
        circle(ctx, b.x + Math.cos(a) * 26, b.y + Math.sin(a) * 12, 7);
      }
      // Crossed logs.
      ctx.strokeStyle = '#5a3d24';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(b.x - 16, b.y + 6);
      ctx.lineTo(b.x + 16, b.y - 6);
      ctx.moveTo(b.x - 16, b.y - 6);
      ctx.lineTo(b.x + 16, b.y + 6);
      ctx.stroke();
      // Flame: three flickering tongues.
      const flick = Math.sin(time * 11) * 3 + Math.sin(time * 23 + 1) * 2;
      ctx.fillStyle = COLORS.fireEdge;
      ctx.beginPath();
      ctx.moveTo(b.x - 12, b.y);
      ctx.quadraticCurveTo(b.x - 14, b.y - 26 - flick, b.x, b.y - 34 - flick);
      ctx.quadraticCurveTo(b.x + 14, b.y - 26 - flick, b.x + 12, b.y);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = COLORS.fireMid;
      ctx.beginPath();
      ctx.moveTo(b.x - 8, b.y);
      ctx.quadraticCurveTo(b.x - 9, b.y - 18 - flick, b.x, b.y - 25 - flick);
      ctx.quadraticCurveTo(b.x + 9, b.y - 18 - flick, b.x + 8, b.y);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = COLORS.fireCore;
      circle(ctx, b.x, b.y - 6, 5 + Math.sin(time * 17) * 1.2);
      // Embers rising: pure function of time, so a screenshot replays.
      for (let i = 0; i < 8; i += 1) {
        const phase = (time * 0.7 + i * 0.37) % 1;
        const ex = b.x + Math.sin(i * 7.3 + time) * 10 * phase;
        const ey = b.y - 10 - phase * 64;
        ctx.fillStyle = `rgba(255,${Math.floor(180 - phase * 120)},40,${1 - phase})`;
        circle(ctx, ex, ey, 2.2);
      }
    } else if (b.kind === 'shelter') {
      ctx.fillStyle = 'rgba(0,0,0,0.2)';
      ellipse(ctx, b.x, b.y + 16, 52, 12);
      ctx.fillStyle = '#7a5a34';
      ctx.beginPath();
      ctx.moveTo(b.x - 52, b.y + 14);
      ctx.lineTo(b.x, b.y - 52);
      ctx.lineTo(b.x + 52, b.y + 14);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#8fae4e';
      ctx.beginPath();
      ctx.moveTo(b.x - 46, b.y + 8);
      ctx.lineTo(b.x, b.y - 46);
      ctx.lineTo(b.x + 46, b.y + 8);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#2c2118';
      ctx.fillRect(b.x - 18, b.y - 8, 36, 22);
    }
  }
}

/** Wren, the forager: russet cloak, hood, and an axe that swings. */
function drawPlayer(ctx, player, time) {
  const x = player.x;
  const y = player.y;
  const bob = player.moving ? Math.sin(player.steps * 2) * 2 : Math.sin(time * 2) * 0.8;
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ellipse(ctx, x, y + 14, 16, 6);
  // Cloak.
  ctx.fillStyle = '#a34a2e';
  ctx.beginPath();
  ctx.moveTo(x - 13, y + 12);
  ctx.quadraticCurveTo(x - 15, y - 8, x, y - 12);
  ctx.quadraticCurveTo(x + 15, y - 8, x + 13, y + 12);
  ctx.quadraticCurveTo(x, y + 16, x - 13, y + 12);
  ctx.fill();
  // Belt and satchel.
  ctx.fillStyle = '#5a3d24';
  ctx.fillRect(x - 12, y + 2, 24, 4);
  ctx.fillStyle = '#c9a25e';
  ctx.fillRect(x + 6, y + 2, 8, 9);
  // Hood and face.
  ctx.fillStyle = '#8c3d26';
  circle(ctx, x, y - 16, 10);
  ctx.fillStyle = '#e8c39a';
  circle(ctx, x + player.facing * 3, y - 15, 6);
  ctx.fillStyle = '#2c2118';
  circle(ctx, x + player.facing * 5, y - 16, 1.6);
  // Axe: rests on the shoulder, sweeps forward while swinging.
  const armAngle = player.swing > 0 ? -1.9 + (1 - player.swing / 0.55) * 2.4 : -0.5;
  const hx = x + player.facing * 10;
  const hy = y - 4;
  const tipX = hx + Math.cos(armAngle) * player.facing * 26;
  const tipY = hy + Math.sin(armAngle) * 26;
  ctx.strokeStyle = '#6b4a2f';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(hx, hy);
  ctx.lineTo(tipX, tipY);
  ctx.stroke();
  ctx.fillStyle = '#b9bec8';
  ctx.beginPath();
  ctx.moveTo(tipX, tipY);
  ctx.lineTo(tipX + player.facing * 8, tipY - 4);
  ctx.lineTo(tipX + player.facing * 8, tipY + 6);
  ctx.closePath();
  ctx.fill();
  // Torch flame in the other hand.
  if (player.hasTorch && player.torchFuel > 0) {
    const tx = x - player.facing * 12;
    const ty = y - 8;
    ctx.strokeStyle = '#6b4a2f';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(tx, ty + 12);
    ctx.lineTo(tx, ty);
    ctx.stroke();
    ctx.fillStyle = COLORS.fireMid;
    circle(ctx, tx, ty - 6 + Math.sin(time * 13) * 1.5, 6);
    ctx.fillStyle = COLORS.fireCore;
    circle(ctx, tx, ty - 5, 3);
  }
  void bob;
}

function drawWolf(ctx, wolf, time) {
  const x = wolf.x;
  const y = wolf.y;
  const run = wolf.state === 'lunge' || wolf.state === 'fleeing';
  const stretch = run ? 1.25 : 1;
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ellipse(ctx, x, y + 10, 18 * stretch, 6);
  ctx.fillStyle = '#4a4a52';
  ellipse(ctx, x, y, 20 * stretch, 11);
  // Head toward the player side is drawn by the caller via facing; keep it simple: head left.
  const hx = x - 18 * stretch;
  circle(ctx, hx, y - 4, 9);
  ctx.fillStyle = '#4a4a52';
  ctx.beginPath();
  ctx.moveTo(hx - 6, y - 10);
  ctx.lineTo(hx - 3, y - 18);
  ctx.lineTo(hx + 1, y - 10);
  ctx.closePath();
  ctx.fill();
  // Tail.
  ctx.strokeStyle = '#3a3a42';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(x + 18 * stretch, y - 2);
  ctx.quadraticCurveTo(x + 28 * stretch, y - 8, x + 30 * stretch, y - 16 - Math.sin(time * 6 + wolf.phase) * 3);
  ctx.stroke();
  // Eyes glow at night.
  ctx.fillStyle = '#ffb347';
  circle(ctx, hx - 3, y - 6, 1.8);
  circle(ctx, hx + 2, y - 6, 1.8);
}

/** Fireflies at night, leaves by day: pure functions of time. */
function drawAtmosphere(ctx, world, cam, time) {
  const night = isNight(world.time);
  const count = night ? 26 : 14;
  for (let i = 0; i < count; i += 1) {
    const seed = i * 137.5;
    const px = ((seed * 7919 + time * (night ? 12 : 22)) % (WORLD.width + 200)) - 100;
    const py = ((seed * 104729 + time * 7) % (WORLD.height + 200)) - 100;
    if (px < cam.x - 20 || px > cam.x + VIEW.width + 20) continue;
    if (py < cam.y - 20 || py > cam.y + VIEW.height + 20) continue;
    if (night) {
      const glow = 0.35 + 0.35 * Math.sin(time * 2.4 + i);
      ctx.fillStyle = `rgba(190,255,140,${Math.max(0, glow)})`;
      circle(ctx, px, py, 2.2);
    } else {
      ctx.fillStyle = 'rgba(255,240,180,0.5)';
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(seed + time * 0.4);
      ctx.fillRect(-3, -1.5, 6, 3);
      ctx.restore();
    }
  }
}

/** Night darkness with holes of warm light cut around the player and fires. */
function drawNight(ctx, world, player, time) {
  const dark = darknessOf(world.time);
  if (dark <= 0.02) return;
  const dctx = getDarkCanvas();
  dctx.clearRect(0, 0, VIEW.width, VIEW.height);
  dctx.globalCompositeOperation = 'source-over';
  const nightColor = isNight(world.time) ? '13,27,51' : '30,40,70';
  dctx.fillStyle = `rgba(${nightColor},${dark * 0.88})`;
  dctx.fillRect(0, 0, VIEW.width, VIEW.height);
  dctx.globalCompositeOperation = 'destination-out';
  const cam = cameraOf(player);
  const hole = (wx, wy, r) => {
    const g = dctx.createRadialGradient(wx - cam.x, wy - cam.y, r * 0.15, wx - cam.x, wy - cam.y, r);
    g.addColorStop(0, 'rgba(0,0,0,1)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    dctx.fillStyle = g;
    dctx.beginPath();
    dctx.arc(wx - cam.x, wy - cam.y, r, 0, Math.PI * 2);
    dctx.fill();
  };
  hole(player.x, player.y, 150);
  if (player.hasTorch && player.torchFuel > 0) hole(player.x, player.y, PLAYER.torchWarmth + 60);
  for (const b of world.built) {
    if (b.kind === 'campfire') hole(b.x, b.y, PLAYER.fireWarmth + 50);
  }
  ctx.drawImage(darkCanvas, 0, 0);
  void time;
}

// ---------------------------------------------------------------- HUD

function drawBar(ctx, x, y, w, h, frac, fill, label, icon) {
  ctx.fillStyle = 'rgba(10,16,10,0.62)';
  roundRect(ctx, x - 6, y - 6, w + 12, h + 12, 8);
  text(ctx, icon, x + 2, y + h / 2 + 1, 'bold 15px system-ui, sans-serif', '#fff');
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  roundRect(ctx, x + 24, y, w - 24, h, 5);
  ctx.fillStyle = fill;
  roundRect(ctx, x + 24, y, Math.max(0, (w - 24) * Math.max(0, Math.min(1, frac))), h, 5);
  text(ctx, label, x + 30, y + h / 2 + 0.5, 'bold 12px system-ui, sans-serif', '#fff');
}

function drawHud(ctx, state) {
  const { world, player } = state;
  const clock = clockOf(world.time);
  const pad = (n) => String(n).padStart(2, '0');
  const timeText = `DAY ${clock.day}  ${pad(clock.hour)}:${pad(clock.minute)}`;
  const night = isNight(world.time);

  // Top strip.
  ctx.fillStyle = 'rgba(10,16,10,0.55)';
  ctx.fillRect(0, 0, VIEW.width, 52);
  drawBar(ctx, 16, 14, 210, 16, player.health / PLAYER.maxHealth, '#d94f4f', `${Math.round(player.health)} HP`, '♥');
  drawBar(ctx, 246, 14, 210, 16, player.hunger / PLAYER.maxHunger, '#e0a13e', `${Math.round(player.hunger)} HUNGER`, '◉');
  text(ctx, timeText, VIEW.width - 20, 22, 'bold 17px system-ui, sans-serif', night ? '#ffd98a' : '#fff', 'right');
  text(
    ctx,
    night ? 'NIGHT — stay by the fire' : 'Survive 3 days — gather, build, endure',
    VIEW.width / 2,
    22,
    'bold 14px system-ui, sans-serif',
    '#ffe9b0',
    'center',
  );

  // Inventory chips, just under the top strip, left side.
  const items = [
    ['wood', 'wood', '#c9a25e'],
    ['stone', 'stone', '#b9bec8'],
    ['berry', 'berry', '#c94f6d'],
    ['fiber', 'fiber', '#7fae56'],
    ['mushroom', 'shroom', '#d8d3c8'],
  ];
  let ix = 16;
  for (const [key, label, color] of items) {
    const count = player.pack[key] ?? 0;
    const labelText = `${label} ${count}`;
    ctx.font = 'bold 14px system-ui, sans-serif';
    const w = ctx.measureText(labelText).width + 22;
    ctx.fillStyle = count > 0 ? 'rgba(10,16,10,0.66)' : 'rgba(10,16,10,0.4)';
    roundRect(ctx, ix, 62, w, 30, 8);
    ctx.fillStyle = color;
    circle(ctx, ix + 13, 77, 5);
    text(ctx, labelText, ix + 24, 78, 'bold 14px system-ui, sans-serif', '#fff');
    ix += w + 8;
  }

  // Craft buttons, bottom right.
  const keys = ['campfire', 'torch', 'shelter', 'stew'];
  let bx = VIEW.width - 16;
  for (let i = keys.length - 1; i >= 0; i -= 1) {
    const key = keys[i];
    const recipe = RECIPES[key];
    const afford = state.canCraft(key);
    const cost = Object.entries(recipe.cost).map(([item, n]) => `${n} ${item}`).join(' + ');
    const labelText = `[${recipe.key}] ${recipe.name} — ${cost}`;
    ctx.font = 'bold 13px system-ui, sans-serif';
    const w = ctx.measureText(labelText).width + 20;
    bx -= w;
    ctx.fillStyle = afford ? 'rgba(46,90,40,0.85)' : 'rgba(10,16,10,0.5)';
    roundRect(ctx, bx, VIEW.height - 44, w, 30, 8);
    text(ctx, labelText, bx + 10, VIEW.height - 28, 'bold 13px system-ui, sans-serif', afford ? '#eaffd0' : '#cfcfcf');
    bx -= 8;
  }

  // Controls hint.
  text(
    ctx,
    'WASD / arrows move · Click or Space: chop & gather · E: eat berry · 1–4: craft · Shift: sprint',
    VIEW.width / 2,
    VIEW.height - 58,
    '12px system-ui, sans-serif',
    'rgba(255,255,255,0.75)',
    'center',
  );

  // Toasts, below the inventory chips.
  const toast = state.toast;
  if (toast !== null && toast.until > world.time) {
    ctx.fillStyle = 'rgba(10,16,10,0.72)';
    ctx.font = 'bold 15px system-ui, sans-serif';
    const w = ctx.measureText(toast.text).width + 28;
    roundRect(ctx, (VIEW.width - w) / 2, 100, w, 30, 8);
    text(ctx, toast.text, VIEW.width / 2, 116, 'bold 15px system-ui, sans-serif', '#ffe9b0', 'center');
  }
}

/** The title screen: the game's name over a dawn valley. */
export function drawTitle(ctx, world) {
  ctx.fillStyle = 'rgba(10,16,10,0.45)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  text(ctx, 'EMBERFALL', VIEW.width / 2, 300, 'bold 84px Georgia, serif', '#ffd98a', 'center');
  text(ctx, 'Survive the Hollow', VIEW.width / 2, 360, 'italic 30px Georgia, serif', '#fff', 'center');
  text(ctx, 'Gather by day. Build before dark. The wolves come out at night.', VIEW.width / 2, 410, '17px system-ui, sans-serif', '#ffe9b0', 'center');
  text(ctx, 'Click or press Enter to begin', VIEW.width / 2, 470, 'bold 18px system-ui, sans-serif', '#fff', 'center');
}

/** The end screen: days survived and the score. */
export function drawEnd(ctx, state, won) {
  ctx.fillStyle = won ? 'rgba(20,40,16,0.55)' : 'rgba(30,10,10,0.6)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  text(ctx, won ? 'YOU SURVIVED THE HOLLOW' : 'THE HOLLOW KEEPS YOU', VIEW.width / 2, 300, 'bold 44px Georgia, serif', '#ffd98a', 'center');
  text(ctx, `Days survived: ${state.days}   ·   Score: ${state.score}`, VIEW.width / 2, 360, 'bold 20px system-ui, sans-serif', '#fff', 'center');
  text(ctx, 'Press R to play again', VIEW.width / 2, 410, '16px system-ui, sans-serif', '#ffe9b0', 'center');
}

/** Draw one frame of the live game. */
export function drawGame(ctx, state) {
  const { world, player, wolves } = state;
  const cam = cameraOf(player);
  ctx.save();
  ctx.translate(-cam.x, -cam.y);
  drawGround(ctx, world, cam);
  // Draw in depth order: everything sorted by y, so nearer things overlap.
  const drawables = [];
  for (const node of world.nodes) drawables.push({ y: node.y, draw: () => drawNode(ctx, node, world.time) });
  for (const b of world.built) drawables.push({ y: b.y, draw: () => drawBuilt(ctx, world, world.time) });
  for (const wolf of wolves.list) {
    if (wolf.state === 'gone') continue;
    drawables.push({ y: wolf.y, draw: () => drawWolf(ctx, wolf, world.time) });
  }
  drawables.push({ y: player.y, draw: () => drawPlayer(ctx, player, world.time) });
  drawables.sort((a, b) => a.y - b.y);
  for (const d of drawables) d.draw();
  drawAtmosphere(ctx, world, cam, world.time);
  ctx.restore();
  drawNight(ctx, world, player, world.time);
  // Vignette for mood.
  const vg = ctx.createRadialGradient(VIEW.width / 2, VIEW.height / 2, VIEW.height * 0.45, VIEW.width / 2, VIEW.height / 2, VIEW.height * 0.85);
  vg.addColorStop(0, 'rgba(0,0,0,0)');
  vg.addColorStop(1, 'rgba(0,0,0,0.22)');
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  drawHud(ctx, state);
  if (state.screen === 'title') drawTitle(ctx, world);
  if (state.screen === 'over') drawEnd(ctx, state, state.won);
}
