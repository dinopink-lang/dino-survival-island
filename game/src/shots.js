// Adegan deterministik untuk screenshot (?shot=...&seed=1).
// Setiap adegan menyusun dunia, pemain, bangunan dan serigala pada posisi tetap,
// lalu membekukan waktu supaya gambar selalu sama di setiap render.
import { CONFIG } from './config.js';
import { addBuilding } from './world.js';

export function applyShot(world, player, wolves, params) {
  const shot = params.get('shot');
  if (!shot) return null;
  const cx = CONFIG.WORLD_W / 2;
  const cy = CONFIG.WORLD_H / 2;

  // Posisi dasar: Pip di tengah pulau, dikelilingi sumber daya.
  player.x = cx;
  player.y = cy;
  player.facing = 1;

  // Pohon, batu dan semak beri di dekat Pip (dipindah dari posisi acak).
  const nearTree = world.trees[0];
  nearTree.x = cx - 130;
  nearTree.y = cy - 40;
  nearTree.hits = 2;
  const nearTree2 = world.trees[1];
  nearTree2.x = cx + 190;
  nearTree2.y = cy + 90;
  const nearRock = world.rocks[0];
  nearRock.x = cx + 120;
  nearRock.y = cy - 90;
  const nearBush = world.bushes[0];
  nearBush.x = cx - 90;
  nearBush.y = cy + 110;
  const nearBush2 = world.bushes[1];
  nearBush2.x = cx + 210;
  nearBush2.y = cy - 30;

  function addWolf(x, y) {
    wolves.list.push({ x, y, hp: CONFIG.WOLF_HP, biteCooldown: 0, phase: 1.5, state: 'hunt', stunT: 0 });
  }

  if (shot === 'full') {
    // COVER: senja, api unggun + pagar, 2 serigala di tepi cahaya, HUD lengkap.
    world.day = 2;
    world.dayT = 0.69; // senja akhir (matahari rendah, langit mulai gelap)
    player.hp = 92;
    player.hunger = 74;
    player.inv = { wood: 12, stone: 8, berry: 5, fiber: 4 };
    addBuilding(world, 'campfire', cx + 70, cy + 30);
    addBuilding(world, 'fence', cx - 60, cy - 70);
    addBuilding(world, 'fence', cx + 150, cy - 60);
    addBuilding(world, 'shelter', cx - 190, cy + 80);
    addWolf(cx + 260, cy - 60);
    addWolf(cx + 230, cy + 140);
  } else if (shot === 'day') {
    // Siang: Pip menebang pohon, popup +1 kayu, semak beri + batu dekat.
    world.day = 1;
    world.dayT = 0.3; // siang cerah
    player.hp = 100;
    player.hunger = 88;
    player.inv = { wood: 4, stone: 2, berry: 2, fiber: 3 };
    player.x = cx - 90;
    player.y = cy - 40;
    player.swingT = 0.7; // ayunan kapak/ekor terlihat
    world.particles.push({ x: nearTree.x, y: nearTree.y - 40, text: '+1 kayu', color: '#d9a066', life: 1.1, maxLife: 1.1 });
    world.particles.push({ x: nearBush.x, y: nearBush.y - 40, text: '+1 beri', color: '#ff8fb3', life: 0.9, maxLife: 1.1 });
  } else if (shot === 'night') {
    // Malam: bulan, 3 serigala mendekat, cahaya api unggun, nyawa 70.
    world.day = 3;
    world.dayT = 0.85; // malam
    player.hp = 70;
    player.hunger = 45;
    player.inv = { wood: 6, stone: 4, berry: 3, fiber: 2 };
    addBuilding(world, 'campfire', cx + 60, cy + 40);
    addWolf(cx + 240, cy - 100);
    addWolf(cx + 200, cy + 130);
    addWolf(cx - 220, cy + 90);
  } else if (shot === 'build') {
    // Bangun: menu resep terbuka, pagar setengah jadi, preview hantu bangunan.
    world.day = 2;
    world.dayT = 0.45; // sore
    player.hp = 96;
    player.hunger = 80;
    player.inv = { wood: 9, stone: 5, berry: 4, fiber: 6 };
    player.buildMenuOpen = true;
    addBuilding(world, 'fence', cx - 110, cy - 60);
    addBuilding(world, 'fence', cx - 40, cy - 90);
    addBuilding(world, 'campfire', cx + 80, cy + 60);
    // Preview hantu: bangunan "setengah jadi" di depan pemain (digambar render
    // sebagai pagar dengan progress 0.6 — di sini diwakili pagar biasa di posisi
    // depan pemain, plus teks petunjuk).
    world.particles.push({ x: cx + 90, y: cy - 60, text: '[1] Api Unggun: 5 kayu + 3 batu', color: '#fde68a', life: 1.1, maxLife: 1.1 });
  } else {
    return null;
  }
  return shot;
}
