// The living things of Embervale. One job: the player, the night wolves, the
// campfires and the floating pickup text — and how they move, fight and feed.
import { CONFIG } from './config.js';
import { isNight } from './world.js';

export function createPlayer(x, y) {
  return {
    x, y,
    radius: CONFIG.playerRadius,
    health: CONFIG.playerMaxHealth,
    hunger: CONFIG.playerMaxHunger,
    warmth: CONFIG.playerMaxWarmth,
    facing: 1, // 1 = right, -1 = left
    swingTimer: 0,
    hurtTimer: 0,
    walkCycle: 0,
    moving: false,
    hasTorch: false,
    hasSpear: false,
    inventory: { wood: 0, stone: 0, berry: 0, meat: 0 },
    kills: 0,
    gathered: 0,
  };
}

export function createWolf(x, y, rng) {
  return {
    x, y,
    radius: 16,
    health: CONFIG.wolfHealth,
    state: 'stalk', // stalk | chase | flee
    biteTimer: 0,
    howlTimer: 2 + rng() * 4,
    growl: 0,
    angle: 0,
  };
}

export function createCampfire(x, y) {
  return { x, y, fuel: CONFIG.fireFuelSeconds, lit: true, flame: 0 };
}

export function createFloaters() {
  return [];
}

export function addFloater(floaters, x, y, text, color) {
  floaters.push({ x, y, text, color: color || '#f5f0e1', life: 1.2 });
}

export function updateFloaters(floaters, dt) {
  for (let i = floaters.length - 1; i >= 0; i--) {
    const f = floaters[i];
    f.y -= 34 * dt;
    f.life -= dt;
    if (f.life <= 0) floaters.splice(i, 1);
  }
}

function distanceToFire(player, campfires) {
  let best = Infinity;
  for (const fire of campfires) {
    if (!fire.lit) continue;
    best = Math.min(best, Math.hypot(player.x - fire.x, player.y - fire.y));
  }
  return best;
}

export function updatePlayer(player, input, world, campfires, dt, audio) {
  const axis = input.axis();
  player.moving = axis.x !== 0 || axis.y !== 0;
  if (axis.x !== 0) player.facing = axis.x > 0 ? 1 : -1;
  player.x += axis.x * CONFIG.playerSpeed * dt;
  player.y += axis.y * CONFIG.playerSpeed * dt;
  player.x = Math.max(30, Math.min(CONFIG.worldWidth - 30, player.x));
  player.y = Math.max(30, Math.min(CONFIG.worldHeight - 30, player.y));
  if (player.moving) player.walkCycle += dt * 9;
  if (player.swingTimer > 0) player.swingTimer -= dt;
  if (player.hurtTimer > 0) player.hurtTimer -= dt;

  // Hunger always drains; an empty stomach eats health.
  player.hunger = Math.max(0, player.hunger - CONFIG.hungerDrainPerSecond * dt);
  if (player.hunger <= 0) player.health -= 2.5 * dt;

  // Warmth: the night is cold, rain is colder, a lit campfire warms.
  const night = isNight(world);
  let drain = night ? CONFIG.warmthDrainPerSecondNight : CONFIG.warmthDrainPerSecondDay;
  if (world.weather === 'rain') drain += 1.2;
  if (player.hasTorch) drain *= 0.6;
  player.warmth -= drain * dt;
  if (distanceToFire(player, campfires) < CONFIG.fireLightRadius) {
    player.warmth = Math.min(CONFIG.playerMaxWarmth, player.warmth + CONFIG.warmthNearFirePerSecond * dt);
  }
  if (player.warmth <= 0) {
    player.warmth = 0;
    player.health -= 3.5 * dt;
  }
  player.health = Math.max(0, Math.min(CONFIG.playerMaxHealth, player.health));
  if (audio && campfires.some((f) => f.lit && Math.hypot(player.x - f.x, player.y - f.y) < 500)) {
    audio.startFire();
  } else if (audio) {
    audio.stopFire();
  }
}

// Wolves hunt only after dark. A lit campfire's glow holds them back; a spear
// (or a brave axe) drives them off — a slain wolf leaves meat behind.
export function updateWolves(wolves, player, campfires, world, dt, audio, onKill) {
  const night = isNight(world);
  for (let i = wolves.length - 1; i >= 0; i--) {
    const wolf = wolves[i];
    wolf.biteTimer -= dt;
    wolf.howlTimer -= dt;
    if (wolf.howlTimer <= 0 && night) {
      wolf.howlTimer = 9 + Math.random() * 8;
      if (audio) audio.howl();
    }
    const dx = player.x - wolf.x;
    const dy = player.y - wolf.y;
    const dist = Math.hypot(dx, dy) || 1;
    let nearFire = false;
    for (const fire of campfires) {
      if (fire.lit && Math.hypot(wolf.x - fire.x, wolf.y - fire.y) < CONFIG.fireLightRadius * 0.85) {
        nearFire = true;
        break;
      }
    }
    if (!night) {
      wolf.state = 'flee';
    } else if (nearFire) {
      wolf.state = 'stalk';
    } else if (dist < 420) {
      wolf.state = 'chase';
    } else {
      wolf.state = 'stalk';
    }

    if (wolf.state === 'chase') {
      wolf.x += (dx / dist) * CONFIG.wolfSpeed * dt;
      wolf.y += (dy / dist) * CONFIG.wolfSpeed * dt;
      wolf.angle = Math.atan2(dy, dx);
      if (dist < player.radius + wolf.radius + 4 && wolf.biteTimer <= 0) {
        wolf.biteTimer = CONFIG.wolfBiteCooldownSeconds;
        player.health -= CONFIG.wolfDamage;
        player.hurtTimer = 0.5;
        if (audio) audio.hurt();
      }
    } else if (wolf.state === 'stalk') {
      // Circle the prey at the edge of the dark, waiting for an opening.
      const orbit = Math.atan2(dy, dx) + Math.PI / 2;
      wolf.x += Math.cos(orbit) * 55 * dt + (dx / dist) * 12 * dt;
      wolf.y += Math.sin(orbit) * 55 * dt + (dy / dist) * 12 * dt;
      wolf.angle = Math.atan2(dy, dx);
    } else {
      // Dawn: flee to the treeline.
      wolf.x -= (dx / dist) * CONFIG.wolfSpeed * 1.2 * dt;
      wolf.y -= (dy / dist) * CONFIG.wolfSpeed * 1.2 * dt;
    }
    wolf.x = Math.max(20, Math.min(CONFIG.worldWidth - 20, wolf.x));
    wolf.y = Math.max(20, Math.min(CONFIG.worldHeight - 20, wolf.y));
    if (wolf.health <= 0) {
      wolves.splice(i, 1);
      player.kills += 1;
      player.inventory.meat += CONFIG.meatPerWolf;
      if (audio) audio.wolfDie();
      if (onKill) onKill(wolf);
    }
  }
}

export function updateCampfires(campfires, dt) {
  for (const fire of campfires) {
    fire.flame += dt * 7;
    if (fire.lit) {
      fire.fuel -= dt;
      if (fire.fuel <= 0) fire.lit = false;
    }
  }
}

// The player's swing: gather from a tree, rock or bush, or strike a wolf.
export function playerSwing(player, world, wolves, floaters, audio) {
  if (player.swingTimer > 0) return;
  player.swingTimer = 0.38;
  const range = player.hasSpear ? CONFIG.spearRange : CONFIG.axeRange;
  const damage = player.hasSpear ? CONFIG.spearDamage : CONFIG.axeDamage;
  const reachX = player.x + player.facing * range * 0.6;
  const reachY = player.y;

  for (const wolf of wolves) {
    if (Math.hypot(wolf.x - reachX, wolf.y - reachY) < range) {
      wolf.health -= damage;
      addFloater(floaters, wolf.x, wolf.y - 20, `-${damage}`, '#ff8a7a');
      return;
    }
  }
  for (const tree of world.trees) {
    if (Math.hypot(tree.x - reachX, tree.y - reachY) < 46) {
      tree.hits += 1;
      if (audio) audio.chop();
      addFloater(floaters, tree.x, tree.y - 40, '+wood', '#e8b34b');
      if (tree.hits >= CONFIG.gatherHitsTree) {
        tree.hits = 0;
        player.inventory.wood += CONFIG.woodPerTree;
        player.gathered += CONFIG.woodPerTree;
        addFloater(floaters, tree.x, tree.y - 60, `+${CONFIG.woodPerTree} WOOD`, '#e8b34b');
      }
      return;
    }
  }
  for (const rock of world.rocks) {
    if (Math.hypot(rock.x - reachX, rock.y - reachY) < 42) {
      rock.hits += 1;
      if (audio) audio.chop();
      if (rock.hits >= CONFIG.gatherHitsRock) {
        rock.hits = 0;
        player.inventory.stone += CONFIG.stonePerRock;
        player.gathered += CONFIG.stonePerRock;
        addFloater(floaters, rock.x, rock.y - 40, `+${CONFIG.stonePerRock} STONE`, '#b8c4cc');
      }
      return;
    }
  }
  for (const bush of world.bushes) {
    if (bush.berries > 0 && Math.hypot(bush.x - reachX, bush.y - reachY) < 44) {
      bush.berries -= 1;
      player.inventory.berry += 1;
      player.gathered += 1;
      if (audio) audio.pickup();
      addFloater(floaters, bush.x, bush.y - 30, '+1 BERRY', '#e86a8a');
      return;
    }
  }
}
