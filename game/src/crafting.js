// Crafting for Embervale. One job: the recipes, what they cost, and what building
// or cooking one does to the player and the world.
import { CONFIG } from './config.js';

export const CRAFT_MENU = [
  { id: 'campfire', key: '1', name: 'Campfire', desc: 'Light + warmth. Wolves keep their distance.' },
  { id: 'torch', key: '2', name: 'Torch', desc: 'Carried light. Slows the cold at night.' },
  { id: 'spear', key: '3', name: 'Spear', desc: 'Long reach, heavy hits. For the wolves.' },
  { id: 'stew', key: '4', name: 'Berry Stew', desc: 'Cook 3 berries. Restores 30 health.' },
  { id: 'roast', key: '5', name: 'Roast Meat', desc: 'Cook 1 meat at a fire. Restores 45 hunger.' },
];

export function canAfford(player, recipeId) {
  const cost = CONFIG.recipes[recipeId];
  if (!cost) return false;
  for (const [item, amount] of Object.entries(cost)) {
    if ((player.inventory[item] || 0) < amount) return false;
  }
  return true;
}

export function craftCostText(recipeId) {
  const cost = CONFIG.recipes[recipeId];
  return Object.entries(cost).map(([item, amount]) => `${amount} ${item}`).join(' + ');
}

// Returns a message for the HUD, or null when nothing could be crafted.
export function craftItem(player, recipeId, campfires, audio) {
  if (recipeId === 'torch' && player.hasTorch) return 'Already carrying a torch.';
  if (recipeId === 'spear' && player.hasSpear) return 'Already carrying a spear.';
  if (recipeId === 'roast') {
    const nearFire = campfires.some((f) => f.lit && Math.hypot(player.x - f.x, player.y - f.y) < 200);
    if (!nearFire) return 'Roast needs a lit campfire nearby.';
  }
  if (!canAfford(player, recipeId)) return `Need ${craftCostText(recipeId)}.`;
  const cost = CONFIG.recipes[recipeId];
  for (const [item, amount] of Object.entries(cost)) player.inventory[item] -= amount;

  if (recipeId === 'campfire') {
    campfires.push({ x: player.x + player.facing * 70, y: player.y + 26, fuel: CONFIG.fireFuelSeconds, lit: true, flame: 0 });
    if (audio) audio.craft();
    return 'Campfire built! Its light holds the wolves back.';
  }
  if (recipeId === 'torch') {
    player.hasTorch = true;
    if (audio) audio.craft();
    return 'Torch lit. The dark feels a little less cold.';
  }
  if (recipeId === 'spear') {
    player.hasSpear = true;
    if (audio) audio.craft();
    return 'Spear crafted. Now the wolves should fear you.';
  }
  if (recipeId === 'stew') {
    player.health = Math.min(CONFIG.playerMaxHealth, player.health + 30);
    player.hunger = Math.min(CONFIG.playerMaxHunger, player.hunger + 15);
    if (audio) audio.eat();
    return 'Warm berry stew. +30 health.';
  }
  if (recipeId === 'roast') {
    player.hunger = Math.min(CONFIG.playerMaxHunger, player.hunger + 45);
    if (audio) audio.eat();
    return 'Roast meat. +45 hunger.';
  }
  return null;
}

export function eatBerry(player, audio) {
  if (player.inventory.berry <= 0) return 'No berries to eat.';
  player.inventory.berry -= 1;
  player.hunger = Math.min(CONFIG.playerMaxHunger, player.hunger + 12);
  if (audio) audio.eat();
  return 'Ate a berry. +12 hunger.';
}
