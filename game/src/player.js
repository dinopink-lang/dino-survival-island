// Pip si dino pink: gerak, kumpul, bangun, makan, serang, nyawa dan lapar.
// Semua aksi pemain lewat fungsi di sini; render.js hanya menggambar hasilnya.
import { CONFIG } from './config.js';
import { addBuilding, addFloatText, clampToLand, nearestCampfire, shelters } from './world.js';

export function createPlayer() {
  return {
    x: CONFIG.WORLD_W / 2,
    y: CONFIG.WORLD_H / 2 + 40,
    vx: 0,
    vy: 0,
    facing: 1, // 1 kanan, -1 kiri
    walkPhase: 0,
    moving: false,
    hp: CONFIG.PLAYER_MAX_HP,
    hunger: CONFIG.PLAYER_MAX_HUNGER,
    inv: { wood: 0, stone: 0, berry: 0, fiber: 0 },
    gatherCooldown: 0,
    swingCooldown: 0,
    swingT: 0, // 0..1 animasi sapuan ekor
    hurtT: 0, // 0..1 animasi kena gigit (kedip merah)
    buildMenuOpen: false,
    buildChoice: 'campfire',
    cookCooldown: 0,
    dead: false,
  };
}

// Node terdekat yang masih bisa dipanen dalam jangkauan kumpul.
function nearestNode(world, px, py) {
  let best = null;
  let bestD = CONFIG.GATHER_RANGE;
  const consider = (list, kind, give) => {
    for (const n of list) {
      if (n.hits <= 0) continue;
      const d = Math.hypot(n.x - px, n.y - py);
      if (d < bestD) {
        bestD = d;
        best = { node: n, kind, give };
      }
    }
  };
  consider(world.trees, 'tree', 'wood');
  consider(world.rocks, 'rock', 'stone');
  consider(world.bushes, 'bush', 'berry');
  consider(world.grass, 'grass', 'fiber');
  return best;
}

export function nearestGatherable(world, player) {
  return nearestNode(world, player.x, player.y);
}

function canAfford(player, cost) {
  return player.inv.wood >= cost.wood && player.inv.stone >= cost.stone
    && player.inv.berry >= cost.berry && player.inv.fiber >= cost.fiber;
}

function payCost(player, cost) {
  player.inv.wood -= cost.wood;
  player.inv.stone -= cost.stone;
  player.inv.berry -= cost.berry;
  player.inv.fiber -= cost.fiber;
}

export function updatePlayer(world, player, input, audio, dt) {
  if (player.dead) return;

  // --- Gerak (WASD / panah) ---
  let mx = 0;
  let my = 0;
  if (input.isDown('left')) mx -= 1;
  if (input.isDown('right')) mx += 1;
  if (input.isDown('up')) my -= 1;
  if (input.isDown('down')) my += 1;
  const len = Math.hypot(mx, my);
  player.moving = len > 0;
  if (len > 0) {
    mx /= len;
    my /= len;
    if (mx !== 0) player.facing = mx > 0 ? 1 : -1;
    player.x += mx * CONFIG.PLAYER_SPEED * dt;
    player.y += my * CONFIG.PLAYER_SPEED * dt;
    player.walkPhase += dt * 10;
  }
  const clamped = clampToLand(player.x, player.y, CONFIG.PLAYER_RADIUS);
  player.x = clamped.x;
  player.y = clamped.y;

  // --- Lapar terus berkurang; kalau 0, nyawa ikut berkurang ---
  player.hunger = Math.max(0, player.hunger - CONFIG.HUNGER_PER_SEC * dt);
  if (player.hunger <= 0) {
    player.hp -= CONFIG.STARVE_DAMAGE_PER_SEC * dt;
  }
  // Pulih pelan di dekat api unggun yang menyala.
  const fire = nearestCampfire(world, player.x, player.y, 200);
  if (fire && player.hp > 0) {
    player.hp = Math.min(CONFIG.PLAYER_MAX_HP, player.hp + CONFIG.HEAL_NEAR_FIRE_PER_SEC * dt);
  }

  // --- Cooldown ---
  player.gatherCooldown = Math.max(0, player.gatherCooldown - dt);
  player.swingCooldown = Math.max(0, player.swingCooldown - dt);
  player.cookCooldown = Math.max(0, player.cookCooldown - dt);
  player.hurtT = Math.max(0, player.hurtT - dt * 2.2);
  if (player.swingT > 0) player.swingT = Math.max(0, player.swingT - dt * 2.4);

  // --- Kumpul (E) ---
  if (input.wasPressed('gather') && player.gatherCooldown <= 0) {
    // Dekat tempat berlindung saat malam = tidur, lewati malam.
    const shelter = shelters(world).find((s) => Math.hypot(s.x - player.x, s.y - player.y) < 90);
    if (shelter) {
      sleepInShelter(world, player, audio);
    } else {
      // Dekat api unggun + punya beri = masak beri (lebih mengenyangkan).
      const nearFire = nearestCampfire(world, player.x, player.y, 90);
      if (nearFire && player.inv.berry > 0 && player.cookCooldown <= 0) {
        player.inv.berry -= 1;
        player.hunger = Math.min(CONFIG.PLAYER_MAX_HUNGER, player.hunger + CONFIG.COOKED_BERRY_HUNGER);
        player.hp = Math.min(CONFIG.PLAYER_MAX_HP, player.hp + CONFIG.COOKED_BERRY_HP);
        player.cookCooldown = 0.8;
        addFloatText(world, player.x, player.y - 40, 'Beri panggang! +38 lapar', '#ffb347');
        audio.eat();
      } else {
        gatherNearest(world, player, audio);
      }
    }
  }

  // --- Makan beri mentah (Q) ---
  if (input.wasPressed('eat')) {
    if (player.inv.berry > 0 && player.hunger < CONFIG.PLAYER_MAX_HUNGER) {
      player.inv.berry -= 1;
      player.hunger = Math.min(CONFIG.PLAYER_MAX_HUNGER, player.hunger + CONFIG.BERRY_HUNGER);
      addFloatText(world, player.x, player.y - 40, `+${CONFIG.BERRY_HUNGER} lapar`, '#ff8fb3');
      audio.eat();
    } else if (player.inv.berry <= 0) {
      addFloatText(world, player.x, player.y - 40, 'Tidak ada beri!', '#ffffff');
    }
  }

  // --- Serang (Spasi): sapuan ekor ---
  if (input.wasPressed('attack') && player.swingCooldown <= 0) {
    player.swingCooldown = CONFIG.SWING_COOLDOWN;
    player.swingT = 1;
    audio.swing();
  }

  // --- Bangun (1/2/3): pasang bangunan di depan pemain ---
  const buildKeys = [['build1', 'campfire'], ['build2', 'fence'], ['build3', 'shelter']];
  for (const [action, kind] of buildKeys) {
    if (input.wasPressed(action)) {
      player.buildChoice = kind;
      tryBuild(world, player, kind, audio);
    }
  }

  // --- Mati ---
  if (player.hp <= 0) {
    player.hp = 0;
    player.dead = true;
    audio.lose();
  }
}

function gatherNearest(world, player, audio) {
  const found = nearestNode(world, player.x, player.y);
  if (!found) return;
  found.node.hits -= 1;
  player.inv[found.give] += 1;
  player.gatherCooldown = CONFIG.GATHER_COOLDOWN;
  const labels = { wood: '+1 kayu', stone: '+1 batu', berry: '+1 beri', fiber: '+1 serat' };
  const colors = { wood: '#d9a066', stone: '#cbd5e1', berry: '#ff8fb3', fiber: '#a3e635' };
  addFloatText(world, found.node.x, found.node.y - 30, labels[found.give], colors[found.give]);
  if (found.kind === 'tree') audio.chop();
  else if (found.kind === 'rock') audio.stone();
  else audio.gather();
}

function tryBuild(world, player, kind, audio) {
  const cost = CONFIG.BUILD[kind];
  if (!canAfford(player, cost)) {
    addFloatText(world, player.x, player.y - 44, 'Bahan kurang!', '#f87171');
    return;
  }
  const bx = player.x + player.facing * CONFIG.BUILD_PLACE_DIST;
  const by = player.y + 10;
  const spot = clampToLand(bx, by, 30);
  payCost(player, cost);
  addBuilding(world, kind, spot.x, spot.y);
  addFloatText(world, spot.x, spot.y - 40, `${cost.label} jadi!`, '#fde68a');
  audio.build();
}

function sleepInShelter(world, player, audio) {
  // Tidur: lompat ke pagi hari berikutnya, pulih nyawa.
  world.dayT = 0.06;
  world.day += 1;
  player.hp = Math.min(CONFIG.PLAYER_MAX_HP, player.hp + CONFIG.HEAL_IN_SHELTER);
  player.hunger = Math.max(0, player.hunger - 12);
  addFloatText(world, player.x, player.y - 44, 'Tidur nyenyak... +45 nyawa', '#a5b4fc');
  audio.win();
}

// Dipanggil dari enemies.js saat serigala menggigit.
export function damagePlayer(world, player, amount, audio) {
  if (player.dead || player.hurtT > 0.4) return;
  player.hp -= amount;
  player.hurtT = 1;
  world.shake = 6;
  audio.hurt();
  if (player.hp <= 0) {
    player.hp = 0;
    player.dead = true;
    audio.lose();
  }
}
