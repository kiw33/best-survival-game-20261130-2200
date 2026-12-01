// Drawing for Embervale. One job: paint the valley, its creatures and the HUD on the
// canvas, with the light of the hour — day gold, dusk ember, night blue, fire glow.
import { CONFIG } from './config.js';
import { daylight, isNight } from './world.js';
import { CRAFT_MENU, canAfford, craftCostText } from './crafting.js';

function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

function bar(ctx, x, y, w, h, fraction, fill, label, value) {
  ctx.fillStyle = 'rgba(12, 14, 20, 0.72)';
  ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
  ctx.fillStyle = '#2c2f3a';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = fill;
  ctx.fillRect(x, y, w * clamp(fraction, 0, 1), h);
  ctx.fillStyle = '#f5f0e1';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`${label} ${value}`, x + 6, y + h - 4);
}

export function drawWorld(ctx, world, camera, time) {
  const light = daylight(world);
  // Ground: meadow green by day, cold blue by night.
  const ground = ctx.createLinearGradient(0, 0, 0, CONFIG.canvasHeight);
  if (light > 0.7) { ground.addColorStop(0, '#7fae5a'); ground.addColorStop(1, '#5d8f43'); }
  else if (light > 0.35) { ground.addColorStop(0, '#8a7a4e'); ground.addColorStop(1, '#6b5f3c'); }
  else { ground.addColorStop(0, '#2c3a52'); ground.addColorStop(1, '#1d2839'); }
  ctx.fillStyle = ground;
  ctx.fillRect(0, 0, CONFIG.canvasWidth, CONFIG.canvasHeight);

  // The pond, shimmering.
  const pondX = world.pond.x - camera.x;
  const pondY = world.pond.y - camera.y;
  if (pondX > -260 && pondX < CONFIG.canvasWidth + 260 && pondY > -260 && pondY < CONFIG.canvasHeight + 260) {
    ctx.fillStyle = light > 0.5 ? '#4d8fb5' : '#274a66';
    ctx.beginPath();
    ctx.ellipse(pondX, pondY, world.pond.radius, world.pond.radius * 0.62, 0, 0, Math.PI * 2);
    ctx.fill();
    // Two short shimmer arcs on the water, drifting slowly.
    ctx.strokeStyle = 'rgba(245, 240, 225, 0.35)';
    ctx.lineWidth = 2;
    const shimmer = Math.sin(time * 0.7) * 0.15;
    ctx.beginPath();
    ctx.ellipse(pondX - 40, pondY - 10, 46, 12, 0, 0.3 + shimmer, 1.6);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(pondX + 50, pondY + 24, 34, 9, 0, 2.4 + shimmer, 3.6);
    ctx.stroke();
  }

  // Grass tufts and flowers.
  ctx.strokeStyle = light > 0.5 ? '#4c7a38' : '#22303f';
  ctx.lineWidth = 1.5;
  for (const g of world.grass) {
    const x = g.x - camera.x;
    const y = g.y - camera.y;
    if (x < -10 || x > CONFIG.canvasWidth + 10 || y < -10 || y > CONFIG.canvasHeight + 10) continue;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + g.lean * 8, y - 9);
    ctx.stroke();
  }
  for (const f of world.flowers) {
    const x = f.x - camera.x;
    const y = f.y - camera.y;
    if (x < -6 || x > CONFIG.canvasWidth + 6 || y < -6 || y > CONFIG.canvasHeight + 6) continue;
    ctx.fillStyle = f.color;
    ctx.beginPath();
    ctx.arc(x, y, 3, 0, Math.PI * 2);
    ctx.fill();
  }

  // Rocks.
  for (const rock of world.rocks) {
    const x = rock.x - camera.x;
    const y = rock.y - camera.y;
    if (x < -50 || x > CONFIG.canvasWidth + 50 || y < -50 || y > CONFIG.canvasHeight + 50) continue;
    ctx.fillStyle = '#8b939c';
    ctx.beginPath();
    ctx.ellipse(x, y, 26 * rock.size, 18 * rock.size, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#6d757e';
    ctx.beginPath();
    ctx.ellipse(x - 6 * rock.size, y - 4 * rock.size, 12 * rock.size, 8 * rock.size, 0.3, 0, Math.PI * 2);
    ctx.fill();
    if (rock.hits > 0) {
      // Small white pips show how cracked the rock already is.
      ctx.fillStyle = '#f5f0e1';
      for (let i = 0; i < rock.hits; i++) {
        ctx.beginPath();
        ctx.arc(x - 8 + i * 8, y - 24, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // Berry bushes.
  for (const bush of world.bushes) {
    const x = bush.x - camera.x;
    const y = bush.y - camera.y;
    if (x < -50 || x > CONFIG.canvasWidth + 50 || y < -50 || y > CONFIG.canvasHeight + 50) continue;
    ctx.fillStyle = '#3f6b2f';
    ctx.beginPath();
    ctx.arc(x - 10, y, 16, 0, Math.PI * 2);
    ctx.arc(x + 10, y, 16, 0, Math.PI * 2);
    ctx.arc(x, y - 10, 17, 0, Math.PI * 2);
    ctx.fill();
    if (bush.berries > 0) {
      ctx.fillStyle = '#e86a8a';
      for (let i = 0; i < bush.berries; i++) {
        ctx.beginPath();
        ctx.arc(x - 12 + i * 12, y - 6 + (i % 2) * 10, 4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // Trees, swaying a little.
  for (const tree of world.trees) {
    const x = tree.x - camera.x;
    const y = tree.y - camera.y;
    if (x < -80 || x > CONFIG.canvasWidth + 80 || y < -120 || y > CONFIG.canvasHeight + 80) continue;
    const sway = Math.sin(time * 0.8 + tree.sway) * 3;
    ctx.fillStyle = '#6b4a2f';
    ctx.fillRect(x - 4, y - 8, 8, 26);
    if (tree.kind === 'pine') {
      ctx.fillStyle = light > 0.5 ? '#2f6b34' : '#1d4423';
      for (let tier = 0; tier < 3; tier++) {
        const w = (44 - tier * 11) * tree.size;
        const ty = y - 14 - tier * 22 * tree.size;
        ctx.beginPath();
        ctx.moveTo(x + sway * (tier + 1) * 0.3, ty - 26 * tree.size);
        ctx.lineTo(x - w / 2 + sway * (tier + 1) * 0.3, ty);
        ctx.lineTo(x + w / 2 + sway * (tier + 1) * 0.3, ty);
        ctx.closePath();
        ctx.fill();
      }
    } else {
      ctx.fillStyle = light > 0.5 ? '#4c8a3d' : '#2c5226';
      ctx.beginPath();
      ctx.arc(x + sway, y - 34 * tree.size, 26 * tree.size, 0, Math.PI * 2);
      ctx.arc(x - 16 * tree.size + sway, y - 18 * tree.size, 18 * tree.size, 0, Math.PI * 2);
      ctx.arc(x + 16 * tree.size + sway, y - 18 * tree.size, 18 * tree.size, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

export function drawCampfires(ctx, campfires, camera, time) {
  for (const fire of campfires) {
    const x = fire.x - camera.x;
    const y = fire.y - camera.y;
    if (x < -300 || x > CONFIG.canvasWidth + 300 || y < -300 || y > CONFIG.canvasHeight + 300) continue;
    // Warm glow on the ground.
    if (fire.lit) {
      const glow = ctx.createRadialGradient(x, y, 10, x, y, CONFIG.fireLightRadius);
      glow.addColorStop(0, 'rgba(255, 170, 60, 0.30)');
      glow.addColorStop(1, 'rgba(255, 170, 60, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(x - CONFIG.fireLightRadius, y - CONFIG.fireLightRadius, CONFIG.fireLightRadius * 2, CONFIG.fireLightRadius * 2);
    }
    // Stone ring.
    ctx.fillStyle = '#7d838a';
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(x + Math.cos(a) * 20, y + Math.sin(a) * 14, 5, 0, Math.PI * 2);
      ctx.fill();
    }
    // Logs.
    ctx.strokeStyle = '#5a3a22';
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(x - 12, y + 4); ctx.lineTo(x + 12, y - 4); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + 12, y + 4); ctx.lineTo(x - 12, y - 4); ctx.stroke();
    if (fire.lit) {
      const flicker = 1 + Math.sin(fire.flame * 1.7) * 0.18 + Math.sin(fire.flame * 3.1) * 0.1;
      ctx.fillStyle = '#ff9a2e';
      ctx.beginPath();
      ctx.moveTo(x, y - 34 * flicker);
      ctx.quadraticCurveTo(x + 12 * flicker, y - 8, x, y + 2);
      ctx.quadraticCurveTo(x - 12 * flicker, y - 8, x, y - 34 * flicker);
      ctx.fill();
      ctx.fillStyle = '#ffd76b';
      ctx.beginPath();
      ctx.moveTo(x, y - 20 * flicker);
      ctx.quadraticCurveTo(x + 7 * flicker, y - 4, x, y + 2);
      ctx.quadraticCurveTo(x - 7 * flicker, y - 4, x, y - 20 * flicker);
      ctx.fill();
    } else {
      ctx.fillStyle = '#3a3f46';
      ctx.font = '11px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('cold — needs wood to relight', x, y + 34);
    }
  }
}

export function drawWolves(ctx, wolves, camera, time) {
  for (const wolf of wolves) {
    const x = wolf.x - camera.x;
    const y = wolf.y - camera.y;
    if (x < -60 || x > CONFIG.canvasWidth + 60 || y < -60 || y > CONFIG.canvasHeight + 60) continue;
    const bob = Math.sin(time * 6 + wolf.x * 0.05) * 2;
    ctx.fillStyle = '#5a5f6e';
    ctx.beginPath();
    ctx.ellipse(x, y + bob, 26, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    const headX = x + Math.cos(wolf.angle) * 24;
    const headY = y + bob + Math.sin(wolf.angle) * 10;
    ctx.beginPath();
    ctx.arc(headX, headY, 10, 0, Math.PI * 2);
    ctx.fill();
    // Ears.
    ctx.beginPath();
    ctx.moveTo(headX - 6, headY - 8); ctx.lineTo(headX - 9, headY - 16); ctx.lineTo(headX - 1, headY - 10);
    ctx.moveTo(headX + 6, headY - 8); ctx.lineTo(headX + 9, headY - 16); ctx.lineTo(headX + 1, headY - 10);
    ctx.fill();
    // Tail.
    ctx.strokeStyle = '#5a5f6e';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(x - Math.cos(wolf.angle) * 24, y + bob);
    ctx.lineTo(x - Math.cos(wolf.angle) * 36, y + bob - 8);
    ctx.stroke();
    // Eyes: they glow in the dark.
    ctx.fillStyle = wolf.state === 'chase' ? '#ff5a3c' : '#ffd76b';
    ctx.beginPath();
    ctx.arc(headX + Math.cos(wolf.angle) * 4 - 3, headY - 3, 2, 0, Math.PI * 2);
    ctx.arc(headX + Math.cos(wolf.angle) * 4 + 3, headY - 3, 2, 0, Math.PI * 2);
    ctx.fill();
    // Health pips when hurt.
    if (wolf.health < CONFIG.wolfHealth) {
      ctx.fillStyle = '#2c2f3a';
      ctx.fillRect(x - 16, y - 30, 32, 5);
      ctx.fillStyle = '#e5484d';
      ctx.fillRect(x - 16, y - 30, 32 * (wolf.health / CONFIG.wolfHealth), 5);
    }
  }
}

export function drawPlayer(ctx, player, camera, time, night) {
  const x = player.x - camera.x;
  const y = player.y - camera.y;
  // Lantern / torch glow at night.
  if (night || player.hasTorch) {
    const radius = player.hasTorch ? 220 : 130;
    const glow = ctx.createRadialGradient(x, y - 10, 8, x, y - 10, radius);
    glow.addColorStop(0, 'rgba(255, 200, 90, 0.28)');
    glow.addColorStop(1, 'rgba(255, 200, 90, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(x - radius, y - 10 - radius, radius * 2, radius * 2);
  }
  // Shadow.
  ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
  ctx.beginPath();
  ctx.ellipse(x, y + 16, 16, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  const step = player.moving ? Math.sin(player.walkCycle) * 4 : 0;
  const flash = player.hurtTimer > 0 && Math.floor(time * 12) % 2 === 0;
  // Legs.
  ctx.strokeStyle = '#3d3a55';
  ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(x - 5, y + 2); ctx.lineTo(x - 5 + step, y + 16); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 5, y + 2); ctx.lineTo(x + 5 - step, y + 16); ctx.stroke();
  // Body: ember-red cloak.
  ctx.fillStyle = flash ? '#ffffff' : '#c94f38';
  ctx.beginPath();
  ctx.roundRect(x - 11, y - 16, 22, 22, 7);
  ctx.fill();
  // Belt and satchel.
  ctx.fillStyle = '#7a4a21';
  ctx.fillRect(x - 11, y - 2, 22, 4);
  // Head and hood.
  ctx.fillStyle = flash ? '#ffffff' : '#f2c79b';
  ctx.beginPath();
  ctx.arc(x, y - 24, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = flash ? '#ffffff' : '#8a4f2c';
  ctx.beginPath();
  ctx.arc(x, y - 26, 11, Math.PI, 0);
  ctx.fill();
  // Held tool: axe or spear, swinging.
  const swing = player.swingTimer > 0 ? Math.sin((0.38 - player.swingTimer) / 0.38 * Math.PI) * -1.2 : 0;
  const toolAngle = (player.facing > 0 ? 0.5 : Math.PI - 0.5) + swing;
  const handX = x + player.facing * 10;
  const handY = y - 6;
  ctx.strokeStyle = player.hasSpear ? '#8a6a3a' : '#6b4a2f';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(handX, handY);
  ctx.lineTo(handX + Math.cos(toolAngle) * 26, handY + Math.sin(toolAngle) * 26);
  ctx.stroke();
  if (player.hasSpear) {
    ctx.fillStyle = '#c9d2d8';
    ctx.beginPath();
    ctx.moveTo(handX + Math.cos(toolAngle) * 36, handY + Math.sin(toolAngle) * 36);
    ctx.lineTo(handX + Math.cos(toolAngle) * 26, handY + Math.sin(toolAngle) * 26 + 4);
    ctx.lineTo(handX + Math.cos(toolAngle) * 26, handY + Math.sin(toolAngle) * 26 - 4);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.fillStyle = '#9aa5ad';
    ctx.beginPath();
    ctx.arc(handX + Math.cos(toolAngle) * 28, handY + Math.sin(toolAngle) * 28, 7, 0, Math.PI * 2);
    ctx.fill();
  }
  // Torch flame in the off hand.
  if (player.hasTorch) {
    const flame = 1 + Math.sin(time * 9) * 0.15;
    ctx.fillStyle = '#ff9a2e';
    ctx.beginPath();
    ctx.arc(x - player.facing * 14, y - 22, 6 * flame, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd76b';
    ctx.beginPath();
    ctx.arc(x - player.facing * 14, y - 22, 3 * flame, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawFloaters(ctx, floaters, camera) {
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.textAlign = 'center';
  for (const f of floaters) {
    ctx.globalAlpha = clamp(f.life, 0, 1);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x - camera.x, f.y - camera.y);
  }
  ctx.globalAlpha = 1;
}

export function drawNightOverlay(ctx, world, time) {
  const light = daylight(world);
  if (light >= 0.98) return;
  const darkness = (1 - light) * 0.62;
  ctx.fillStyle = `rgba(8, 12, 30, ${darkness.toFixed(3)})`;
  ctx.fillRect(0, 0, CONFIG.canvasWidth, CONFIG.canvasHeight);
  // Stars at full night.
  if (light < 0.3) {
    ctx.fillStyle = 'rgba(245, 240, 225, 0.8)';
    for (let i = 0; i < 40; i++) {
      const sx = (i * 317) % CONFIG.canvasWidth;
      const sy = (i * 173) % 200;
      const tw = 0.4 + 0.6 * Math.abs(Math.sin(time * 1.5 + i));
      ctx.globalAlpha = tw * 0.8;
      ctx.fillRect(sx, sy, 2, 2);
    }
    ctx.globalAlpha = 1;
  }
}

export function drawRain(ctx, world, time) {
  if (world.weather !== 'rain') return;
  ctx.strokeStyle = 'rgba(180, 200, 230, 0.45)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 90; i++) {
    const x = (i * 97 + time * 420) % (CONFIG.canvasWidth + 40) - 20;
    const y = (i * 211 + time * 640) % (CONFIG.canvasHeight + 40) - 20;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - 5, y + 14);
    ctx.stroke();
  }
}

export function drawFog(ctx, world) {
  if (world.weather !== 'fog') return;
  ctx.fillStyle = 'rgba(200, 205, 215, 0.16)';
  ctx.fillRect(0, 0, CONFIG.canvasWidth, CONFIG.canvasHeight);
}

export function drawHud(ctx, game) {
  const { player, world } = game;
  const night = isNight(world);
  // Top bar: day, clock, weather.
  ctx.fillStyle = 'rgba(12, 14, 20, 0.72)';
  ctx.fillRect(0, 0, CONFIG.canvasWidth, 46);
  ctx.fillStyle = '#f5f0e1';
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`EMBERVALE  ·  Day ${world.day} of ${CONFIG.daysToWin}`, 16, 29);
  // Clock dial.
  const clockX = CONFIG.canvasWidth - 300;
  ctx.strokeStyle = '#f5f0e1';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(clockX, 23, 15, 0, Math.PI * 2); ctx.stroke();
  const angle = world.timeOfDay * Math.PI * 2 - Math.PI / 2;
  ctx.beginPath(); ctx.moveTo(clockX, 23); ctx.lineTo(clockX + Math.cos(angle) * 11, 23 + Math.sin(angle) * 11); ctx.stroke();
  ctx.fillStyle = night ? '#ffd76b' : '#7ec8f2';
  ctx.beginPath(); ctx.arc(clockX + Math.cos(angle) * 11, 23 + Math.sin(angle) * 11, 3, 0, Math.PI * 2); ctx.fill();
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.fillText(night ? 'NIGHT — wolves hunt' : world.weather === 'rain' ? 'Rain — stay warm' : 'DAYLIGHT — gather & build', clockX + 26, 28);

  // Vital bars.
  bar(ctx, 16, 58, 210, 18, player.health / CONFIG.playerMaxHealth, '#e5484d', '❤', Math.ceil(player.health));
  bar(ctx, 16, 82, 210, 18, player.hunger / CONFIG.playerMaxHunger, '#e8a13c', '🍖', Math.ceil(player.hunger));
  bar(ctx, 16, 106, 210, 18, player.warmth / CONFIG.playerMaxWarmth, '#4da3ff', '🔥', Math.ceil(player.warmth));

  // Inventory slots, bottom left.
  const items = [
    { key: 'wood', icon: '🪵', label: 'Wood' },
    { key: 'stone', icon: '🪨', label: 'Stone' },
    { key: 'berry', icon: '🫐', label: 'Berry' },
    { key: 'meat', icon: '🍖', label: 'Meat' },
  ];
  ctx.font = 'bold 13px system-ui, sans-serif';
  items.forEach((item, i) => {
    const x = 16 + i * 92;
    const y = CONFIG.canvasHeight - 64;
    ctx.fillStyle = 'rgba(12, 14, 20, 0.72)';
    ctx.fillRect(x, y, 84, 48);
    ctx.strokeStyle = '#4a4f5e';
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 0.5, y + 0.5, 84, 48);
    ctx.fillStyle = '#f5f0e1';
    ctx.textAlign = 'left';
    ctx.fillText(`${item.icon} ${item.label}`, x + 8, y + 19);
    ctx.font = 'bold 17px system-ui, sans-serif';
    ctx.fillText(String(player.inventory[item.key]), x + 8, y + 41);
    ctx.font = 'bold 13px system-ui, sans-serif';
  });
  // Tools carried.
  ctx.fillStyle = 'rgba(12, 14, 20, 0.72)';
  ctx.fillRect(16 + 4 * 92, CONFIG.canvasHeight - 64, 120, 48);
  ctx.fillStyle = '#f5f0e1';
  ctx.fillText(player.hasSpear ? '🗡 Spear' : '🪓 Axe', 16 + 4 * 92 + 8, CONFIG.canvasHeight - 45);
  ctx.fillText(player.hasTorch ? '🔥 Torch' : '○ No torch', 16 + 4 * 92 + 8, CONFIG.canvasHeight - 25);

  // Crafting bar, bottom right.
  ctx.textAlign = 'right';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillStyle = '#f5f0e1';
  ctx.fillText('CRAFT  (click or press the key)', CONFIG.canvasWidth - 16, CONFIG.canvasHeight - 132);
  CRAFT_MENU.forEach((recipe, i) => {
    const y = CONFIG.canvasHeight - 108 + i * 20;
    const affordable = canAfford(player, recipe.id);
    ctx.fillStyle = affordable ? '#ffd76b' : 'rgba(245, 240, 225, 0.55)';
    ctx.textAlign = 'right';
    ctx.fillText(`[${recipe.key}] ${recipe.name} — ${craftCostText(recipe.id)}`, CONFIG.canvasWidth - 16, y);
  });

  // Message line.
  if (game.message && game.messageTimer > 0) {
    ctx.fillStyle = 'rgba(12, 14, 20, 0.78)';
    const w = ctx.measureText(game.message).width + 28;
    ctx.fillRect((CONFIG.canvasWidth - w) / 2, 58, w, 30);
    ctx.fillStyle = '#ffd76b';
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(game.message, CONFIG.canvasWidth / 2, 78);
  }

  // Controls hint.
  ctx.fillStyle = 'rgba(245, 240, 225, 0.6)';
  ctx.font = '12px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('WASD / arrows move · click or SPACE swing · E eat a berry · 1–5 craft', 16, CONFIG.canvasHeight - 76);
}

export function drawTitle(ctx, time) {
  ctx.fillStyle = '#101826';
  ctx.fillRect(0, 0, CONFIG.canvasWidth, CONFIG.canvasHeight);
  // Ember glow.
  const glow = ctx.createRadialGradient(640, 470, 20, 640, 470, 420);
  glow.addColorStop(0, 'rgba(255, 150, 50, 0.5)');
  glow.addColorStop(1, 'rgba(255, 150, 50, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, CONFIG.canvasWidth, CONFIG.canvasHeight);
  // Campfire silhouette.
  ctx.fillStyle = '#ff9a2e';
  ctx.beginPath();
  ctx.moveTo(640, 380 + Math.sin(time * 3) * 4);
  ctx.quadraticCurveTo(680, 440, 640, 470);
  ctx.quadraticCurveTo(600, 440, 640, 380 + Math.sin(time * 3) * 4);
  ctx.fill();
  ctx.fillStyle = '#ffd76b';
  ctx.beginPath();
  ctx.moveTo(640, 420);
  ctx.quadraticCurveTo(662, 452, 640, 470);
  ctx.quadraticCurveTo(618, 452, 640, 420);
  ctx.fill();
  ctx.fillStyle = '#f5f0e1';
  ctx.textAlign = 'center';
  ctx.font = 'bold 64px Georgia, serif';
  ctx.fillText('EMBERVALE', 640, 220);
  ctx.font = 'italic 26px Georgia, serif';
  ctx.fillStyle = '#ffd76b';
  ctx.fillText('— Last Light —', 640, 262);
  ctx.font = '17px system-ui, sans-serif';
  ctx.fillStyle = '#d8dce6';
  ctx.fillText('A survival game: gather by day, build a fire, and live through the night.', 640, 320);
  ctx.fillText('Wolves hunt after dark. The cold bites harder than they do.', 640, 346);
  ctx.font = 'bold 18px system-ui, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('Click or press ENTER to begin — survive 3 days', 640, 540);
  ctx.font = '14px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(245, 240, 225, 0.65)';
  ctx.fillText('WASD move · click / SPACE swing & gather · 1–5 craft · E eat a berry', 640, 580);
  ctx.fillText('An original game — its own art, sounds and names.', 640, 612);
}

export function drawEnd(ctx, game) {
  ctx.fillStyle = 'rgba(8, 10, 16, 0.82)';
  ctx.fillRect(0, 0, CONFIG.canvasWidth, CONFIG.canvasHeight);
  ctx.fillStyle = '#f5f0e1';
  ctx.textAlign = 'center';
  if (game.state === 'won') {
    ctx.font = 'bold 52px Georgia, serif';
    ctx.fillText('DAWN OF DAY 4', 640, 280);
    ctx.font = '20px system-ui, sans-serif';
    ctx.fillStyle = '#ffd76b';
    ctx.fillText('You survived Embervale. The long night is over — the valley is yours.', 640, 330);
  } else {
    ctx.font = 'bold 52px Georgia, serif';
    ctx.fillText('THE VALLEY KEEPS YOU', 640, 280);
    ctx.font = '20px system-ui, sans-serif';
    ctx.fillStyle = '#ff8a7a';
    ctx.fillText('The cold and the wolves were stronger this time.', 640, 330);
  }
  ctx.fillStyle = '#d8dce6';
  ctx.font = '17px system-ui, sans-serif';
  ctx.fillText(`Days survived: ${game.world.day}  ·  gathered: ${game.player.gathered}  ·  wolves driven off: ${game.player.kills}`, 640, 390);
  ctx.fillText('Press R to try again', 640, 440);
}
