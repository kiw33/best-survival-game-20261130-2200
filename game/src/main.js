// Embervale: Last Light — the game loop. One job: own the state machine (title,
// playing, won, lost), step the world, spawn the night wolves, and stage the
// deterministic screenshots the maker takes with ?shot=.
import { CONFIG } from './config.js';
import { createWorld, updateWorld, isNight } from './world.js';
import {
  createPlayer, createWolf, createCampfire, createFloaters, addFloater,
  updatePlayer, updateWolves, updateCampfires, updateFloaters, playerSwing,
} from './entities.js';
import { craftItem, eatBerry, CRAFT_MENU } from './crafting.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { mulberry32, hashState } from './random.js';
import {
  drawWorld, drawCampfires, drawWolves, drawPlayer, drawFloaters,
  drawNightOverlay, drawRain, drawFog, drawHud, drawTitle, drawEnd,
} from './render.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = CONFIG.canvasWidth;
canvas.height = CONFIG.canvasHeight;

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seed = Number(params.get('seed') || '7') || 7;

const input = createInput(canvas);
const audio = createAudio();
const rng = mulberry32(seed * 7919 + 13);

const game = {
  state: 'title', // title | playing | won | lost
  world: createWorld(seed),
  player: createPlayer(CONFIG.worldWidth / 2, CONFIG.worldHeight / 2),
  wolves: [],
  campfires: [],
  floaters: createFloaters(),
  camera: { x: 0, y: 0 },
  message: '',
  messageTimer: 0,
  time: 0,
  wolfSpawnTimer: 6,
  nightAnnounced: false,
  dayAnnounced: false,
  shotFrames: 0,
};

function say(text) {
  game.message = text;
  game.messageTimer = 4;
}

function spawnWolves(count) {
  for (let i = 0; i < count; i++) {
    const angle = rng() * Math.PI * 2;
    const dist = 520 + rng() * 260;
    const x = game.player.x + Math.cos(angle) * dist;
    const y = game.player.y + Math.sin(angle) * dist;
    game.wolves.push(createWolf(
      Math.max(40, Math.min(CONFIG.worldWidth - 40, x)),
      Math.max(40, Math.min(CONFIG.worldHeight - 40, y)),
      rng,
    ));
  }
}

function centerCameraOnPlayer() {
  game.camera.x = Math.max(0, Math.min(CONFIG.worldWidth - CONFIG.canvasWidth, game.player.x - CONFIG.canvasWidth / 2));
  game.camera.y = Math.max(0, Math.min(CONFIG.worldHeight - CONFIG.canvasHeight, game.player.y - CONFIG.canvasHeight / 2));
}

function updatePlaying(dt) {
  const { player, world } = game;
  updateWorld(world, dt);
  updatePlayer(player, input, world, game.campfires, dt, audio);
  updateCampfires(game.campfires, dt);
  updateFloaters(game.floaters, dt);

  // Daybreak and nightfall announcements.
  if (isNight(world) && !game.nightAnnounced) {
    game.nightAnnounced = true;
    game.dayAnnounced = false;
    say('Night falls — the wolves are coming. Stay near your fire!');
    if (audio) audio.howl();
  }
  if (!isNight(world) && !game.dayAnnounced && world.timeOfDay > 0.02) {
    game.dayAnnounced = true;
    game.nightAnnounced = false;
    if (world.day > 1) say(`Day ${world.day} — the valley is yours again. Gather and rebuild.`);
    if (audio) audio.dayChime();
  }

  // Wolves arrive after dark, a few at a time.
  if (isNight(world)) {
    game.wolfSpawnTimer -= dt;
    if (game.wolfSpawnTimer <= 0 && game.wolves.length < 2 + world.day) {
      game.wolfSpawnTimer = 7 + rng() * 5;
      spawnWolves(1);
    }
  }
  updateWolves(game.wolves, player, game.campfires, world, dt, audio, (wolf) => {
    addFloater(game.floaters, wolf.x, wolf.y - 24, `+${CONFIG.meatPerWolf} MEAT`, '#ff9a7a');
  });

  // Crafting keys and eating.
  for (const recipe of CRAFT_MENU) {
    if (input.keys.has(recipe.key)) {
      input.keys.delete(recipe.key);
      const note = craftItem(player, recipe.id, game.campfires, audio);
      if (note) say(note);
    }
  }
  if (input.keys.has('e')) {
    input.keys.delete('e');
    say(eatBerry(player, audio));
  }

  // Swing: mouse click, SPACE, or a click on the world.
  if (input.attackQueued) {
    input.attackQueued = false;
    playerSwing(player, world, game.wolves, game.floaters, audio);
  }
  if (input.consumeClick()) {
    // A click on a crafting row crafts; anywhere else swings.
    const cy = input.clickY;
    if (input.clickX > CONFIG.canvasWidth - 320 && cy > CONFIG.canvasHeight - 108) {
      const index = Math.floor((cy - (CONFIG.canvasHeight - 108)) / 20);
      const recipe = CRAFT_MENU[index];
      if (recipe) {
        const note = craftItem(player, recipe.id, game.campfires, audio);
        if (note) say(note);
      }
    }
  }

  // Relight a cold campfire for 2 wood when standing beside it.
  for (const fire of game.campfires) {
    if (!fire.lit && Math.hypot(player.x - fire.x, player.y - fire.y) < 60 && player.inventory.wood >= 2) {
      if (input.keys.has('f')) {
        input.keys.delete('f');
        player.inventory.wood -= 2;
        fire.lit = true;
        fire.fuel = CONFIG.fireFuelSeconds;
        say('Campfire relit. The dark pulls back.');
      }
    }
  }

  if (game.messageTimer > 0) game.messageTimer -= dt;

  // Win: live to see the dawn of day 4. Lose: health reaches zero.
  if (world.day > CONFIG.daysToWin) {
    game.state = 'won';
    if (audio) audio.win();
  } else if (player.health <= 0) {
    game.state = 'lost';
    if (audio) audio.stopFire();
  }

  // Camera follows the player, clamped to the valley.
  centerCameraOnPlayer();
}

function draw() {
  const { world, player } = game;
  if (game.state === 'title') {
    drawTitle(ctx, game.time);
    return;
  }
  drawWorld(ctx, world, game.camera, game.time);
  drawCampfires(ctx, game.campfires, game.camera, game.time);
  drawWolves(ctx, game.wolves, game.camera, game.time);
  drawPlayer(ctx, player, game.camera, game.time, isNight(world));
  drawFloaters(ctx, game.floaters, game.camera);
  drawNightOverlay(ctx, world, game.time);
  drawRain(ctx, world, game.time);
  drawFog(ctx, world);
  drawHud(ctx, game);
  if (game.state === 'won' || game.state === 'lost') drawEnd(ctx, game);
}

// ---- deterministic screenshot staging -------------------------------------
// ?shot=day   — midday: the player gathers beside a lit campfire, pack full.
// ?shot=night — deep night: fire blazing, wolves closing in, torch lit.
// ?shot=start — the title screen.
// The staged state comes from the same seed every time, so the same shot URL
// always paints the same frame; the maker reads window.__simHash to prove it.
function stageShot(name) {
  game.state = 'playing';
  const { player, world } = game;
  if (name === 'start') {
    game.state = 'title';
    return;
  }
  if (name === 'day') {
    world.timeOfDay = 0.3;
    world.weather = 'clear';
    player.inventory = { wood: 8, stone: 5, berry: 4, meat: 1 };
    player.health = 92;
    player.hunger = 78;
    player.warmth = 96;
    game.campfires.push(createCampfire(player.x + 90, player.y + 40));
    // A tree and a bush right beside the player, mid-swing.
    const tree = game.world.trees[0];
    tree.x = player.x + 70;
    tree.y = player.y - 30;
    tree.hits = 2;
    const bush = game.world.bushes[0];
    bush.x = player.x - 90;
    bush.y = player.y + 60;
    bush.berries = 2;
    player.swingTimer = 0.2;
    player.facing = 1;
    addFloater(game.floaters, tree.x, tree.y - 50, '+3 WOOD', '#e8b34b');
    game.message = 'Gathered wood — build a campfire before dark (press 1).';
    game.messageTimer = 99;
    // The day branch returns early, so centre the camera here, not at the end.
    centerCameraOnPlayer();
    return;
  }
  if (name === 'night') {
    world.timeOfDay = 0.8;
    world.weather = 'clear';
    player.inventory = { wood: 3, stone: 2, berry: 2, meat: 2 };
    player.health = 64;
    player.hunger = 52;
    player.warmth = 71;
    player.hasTorch = true;
    player.hasSpear = true;
    game.campfires.push(createCampfire(player.x + 80, player.y + 30));
    spawnWolves(3);
    game.wolves[0].x = player.x + 300;
    game.wolves[0].y = player.y - 120;
    game.wolves[1].x = player.x - 330;
    game.wolves[1].y = player.y + 90;
    game.wolves[2].x = player.x + 180;
    game.wolves[2].y = player.y + 260;
    game.message = 'Night falls — the wolves are coming. Stay near your fire!';
    game.messageTimer = 99;
  }
  // The staged frame is shot with the camera on the player, as in live play.
  centerCameraOnPlayer();
}

function simFingerprint() {
  const { player, world } = game;
  return hashState(JSON.stringify({
    seed,
    day: world.day,
    time: world.timeOfDay.toFixed(4),
    px: Math.round(player.x),
    py: Math.round(player.y),
    inv: player.inventory,
    hp: Math.round(player.health),
    wolves: game.wolves.map((w) => [Math.round(w.x), Math.round(w.y), w.health]),
    fires: game.campfires.map((f) => [Math.round(f.x), Math.round(f.y), f.lit]),
    trees: world.trees.length,
    pond: [Math.round(world.pond.x), Math.round(world.pond.y)],
  }));
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  game.time += dt;

  if (game.state === 'title') {
    if (input.consumeClick() || input.keys.has('enter')) {
      input.keys.delete('enter');
      audio.ensure();
      game.state = 'playing';
      say('Day 1 — gather wood and stone, then build a campfire (press 1).');
    }
  } else if (game.state === 'playing') {
    updatePlaying(dt);
  } else if (input.keys.has('r')) {
    // Restart after a win or a loss.
    window.location.reload();
  }

  draw();

  if (shotName) {
    game.shotFrames += 1;
    if (game.shotFrames === 2) {
      window.__simHash = simFingerprint();
      window.__shotReady = true;
    }
  }
  requestAnimationFrame(frame);
}

if (shotName) {
  stageShot(shotName);
  // In shot mode the world never advances: the frame is frozen and reproducible.
  // Paint it twice (as the capture waits for two frames), then signal ready.
  draw();
  draw();
  window.__simHash = simFingerprint();
  window.__shotReady = true;
} else {
  requestAnimationFrame(frame);
}
