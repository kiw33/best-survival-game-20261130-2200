// The valley of Embervale. One job: grow the world from a seed (trees, rocks, berry
// bushes, a pond, grass) and run the day/night clock and the weather.
import { CONFIG } from './config.js';
import { mulberry32, rangeRandom, intRandom } from './random.js';

export function createWorld(seed) {
  const rng = mulberry32(seed);
  const world = {
    seed,
    timeOfDay: 0.08, // 0 = dawn, 1 = next dawn; night lives in 0.62..0.98
    day: 1,
    weather: 'clear', // clear | rain | fog
    weatherTimer: 40,
    trees: [],
    rocks: [],
    bushes: [],
    flowers: [],
    grass: [],
    pond: { x: 0, y: 0, radius: 190 },
  };

  function clearOfPond(x, y, margin) {
    const dx = x - world.pond.x;
    const dy = y - world.pond.y;
    return Math.hypot(dx, dy) > world.pond.radius + margin;
  }

  world.pond.x = rangeRandom(rng, 500, CONFIG.worldWidth - 500);
  world.pond.y = rangeRandom(rng, 500, CONFIG.worldHeight - 500);

  for (let i = 0; i < CONFIG.counts.trees; i++) {
    let x = rangeRandom(rng, 60, CONFIG.worldWidth - 60);
    let y = rangeRandom(rng, 60, CONFIG.worldHeight - 60);
    if (!clearOfPond(x, y, 60)) { x += 260; y += 120; }
    world.trees.push({
      x, y,
      kind: rng() < 0.6 ? 'pine' : 'oak',
      size: rangeRandom(rng, 0.85, 1.25),
      hits: 0,
      sway: rangeRandom(rng, 0, Math.PI * 2),
    });
  }
  for (let i = 0; i < CONFIG.counts.rocks; i++) {
    let x = rangeRandom(rng, 60, CONFIG.worldWidth - 60);
    let y = rangeRandom(rng, 60, CONFIG.worldHeight - 60);
    if (!clearOfPond(x, y, 50)) { x += 220; }
    world.rocks.push({ x, y, size: rangeRandom(rng, 0.8, 1.4), hits: 0 });
  }
  for (let i = 0; i < CONFIG.counts.bushes; i++) {
    let x = rangeRandom(rng, 60, CONFIG.worldWidth - 60);
    let y = rangeRandom(rng, 60, CONFIG.worldHeight - 60);
    if (!clearOfPond(x, y, 40)) { x += 200; }
    world.bushes.push({ x, y, berries: CONFIG.berriesPerBush, regrow: 0 });
  }
  for (let i = 0; i < CONFIG.counts.flowers; i++) {
    world.flowers.push({
      x: rangeRandom(rng, 40, CONFIG.worldWidth - 40),
      y: rangeRandom(rng, 40, CONFIG.worldHeight - 40),
      color: ['#e86a8a', '#f2d06b', '#c9a7f5', '#f5f0e1'][intRandom(rng, 0, 3)],
    });
  }
  for (let i = 0; i < CONFIG.counts.grass; i++) {
    world.grass.push({
      x: rangeRandom(rng, 20, CONFIG.worldWidth - 20),
      y: rangeRandom(rng, 20, CONFIG.worldHeight - 20),
      lean: rangeRandom(rng, -0.3, 0.3),
    });
  }
  return world;
}

export function isNight(world) {
  return world.timeOfDay >= CONFIG.nightStart && world.timeOfDay < CONFIG.nightEnd;
}

// 0 = pitch dark, 1 = full daylight. Dusk and dawn fade smoothly.
export function daylight(world) {
  const t = world.timeOfDay;
  if (t < CONFIG.nightStart) {
    if (t > CONFIG.nightStart - 0.08) return 1 - (t - (CONFIG.nightStart - 0.08)) / 0.08 * 0.85;
    return 1;
  }
  if (t < CONFIG.nightEnd) return 0.15;
  const dawn = (t - CONFIG.nightEnd) / (1 - CONFIG.nightEnd);
  return 0.15 + dawn * 0.85;
}

export function updateWorld(world, dt) {
  world.timeOfDay += dt / CONFIG.dayLengthSeconds;
  if (world.timeOfDay >= 1) {
    world.timeOfDay -= 1;
    world.day += 1;
  }
  world.weatherTimer -= dt;
  if (world.weatherTimer <= 0) {
    // Weather rolls on a fixed schedule: mostly clear, sometimes rain or dawn fog.
    const roll = Math.random();
    world.weather = roll < 0.62 ? 'clear' : roll < 0.85 ? 'rain' : 'fog';
    world.weatherTimer = 25 + Math.random() * 35;
  }
  for (const bush of world.bushes) {
    if (bush.berries < CONFIG.berriesPerBush) {
      bush.regrow += dt;
      if (bush.regrow > 45) {
        bush.berries = CONFIG.berriesPerBush;
        bush.regrow = 0;
      }
    }
  }
}
