// Serigala: muncul saat malam dari tepi hutan, mengejar Pip, menggigit,
// takut pada cahaya api unggun, dan terhalang pagar kayu.
import { CONFIG } from './config.js';
import { blockedByFence, campfires, isNight } from './world.js';
import { damagePlayer } from './player.js';

export function createWolves() {
  return {
    list: [], // {x, y, hp, biteCooldown, phase, state:'hunt'|'flee'|'stunned'}
    spawnedTonight: 0,
    howled: false,
  };
}

function spawnEdge(rng, world) {
  // Muncul dari tepi hutan: sisi acak pulau, di daratan.
  const side = Math.floor(rng() * 4);
  const m = 190;
  if (side === 0) return { x: m + rng() * 200, y: 180 + rng() * (CONFIG.WORLD_H - 360) };
  if (side === 1) return { x: CONFIG.WORLD_W - m - rng() * 200, y: 180 + rng() * (CONFIG.WORLD_H - 360) };
  if (side === 2) return { x: 180 + rng() * (CONFIG.WORLD_W - 360), y: m + rng() * 200 };
  return { x: 180 + rng() * (CONFIG.WORLD_W - 360), y: CONFIG.WORLD_H - m - rng() * 200 };
}

export function updateWolves(world, wolves, player, rng, audio, dt) {
  const night = isNight(world);
  // Spawn: satu serigala tiap beberapa detik malam, sampai kuota malam ini.
  if (night && !player.dead) {
    const quota = Math.min(2 + world.day, CONFIG.WOLF_SPAWN_PER_NIGHT + world.day);
    if (wolves.spawnedTonight < quota && wolves.list.length < quota) {
      wolves.spawnTimer = (wolves.spawnTimer ?? 0) - dt;
      if (wolves.spawnTimer <= 0) {
        wolves.spawnTimer = 4;
        const p = spawnEdge(rng, world);
        wolves.list.push({ x: p.x, y: p.y, hp: CONFIG.WOLF_HP, biteCooldown: 0, phase: rng() * 6, state: 'hunt', stunT: 0 });
        wolves.spawnedTonight += 1;
        if (!wolves.howled) {
          wolves.howled = true;
          audio.howl();
        }
      }
    }
  }
  if (!night) {
    // Pagi datang: serigala yang tersisa lari ke hutan dan hilang.
    wolves.spawnedTonight = 0;
    wolves.howled = false;
    for (const w of wolves.list) w.state = 'flee';
  }

  for (const w of wolves.list) {
    w.phase += dt * 6;
    w.biteCooldown = Math.max(0, w.biteCooldown - dt);
    w.stunT = Math.max(0, (w.stunT ?? 0) - dt);
    if (w.stunT > 0) continue; // terpukul ekor, diam sejenak

    const dx = player.x - w.x;
    const dy = player.y - w.y;
    const dist = Math.hypot(dx, dy) || 1;
    const nx = dx / dist;
    const ny = dy / dist;

    // Takut api: di dalam lingkaran cahaya, serigala mundur ke tepi cahaya.
    let fleeFire = false;
    for (const f of campfires(world)) {
      const fd = Math.hypot(f.x - w.x, f.y - w.y);
      if (fd < CONFIG.FIRE_SCARE_RADIUS) {
        fleeFire = true;
        const fx = (w.x - f.x) / (fd || 1);
        const fy = (w.y - f.y) / (fd || 1);
        w.x += fx * CONFIG.WOLF_SPEED * 0.7 * dt;
        w.y += fy * CONFIG.WOLF_SPEED * 0.7 * dt;
        break;
      }
    }

    if (w.state === 'flee') {
      // Lari ke tepi pulau terdekat lalu menghilang.
      const cx = CONFIG.WORLD_W / 2;
      const cy = CONFIG.WORLD_H / 2;
      const ox = (w.x - cx) / (Math.abs(w.x - cx) || 1);
      const oy = (w.y - cy) / (Math.abs(w.y - cy) || 1);
      w.x += ox * CONFIG.WOLF_SPEED * 1.2 * dt;
      w.y += oy * CONFIG.WOLF_SPEED * 1.2 * dt;
      continue;
    }

    if (!fleeFire && !player.dead) {
      // Kejar pemain, tapi jangan menembus pagar.
      const stepX = w.x + nx * CONFIG.WOLF_SPEED * dt;
      const stepY = w.y + ny * CONFIG.WOLF_SPEED * dt;
      if (!blockedByFence(world, stepX, stepY)) {
        w.x = stepX;
        w.y = stepY;
      } else {
        // Mengitari pagar: geser menyamping.
        w.x += -ny * CONFIG.WOLF_SPEED * 0.8 * dt;
        w.y += nx * CONFIG.WOLF_SPEED * 0.8 * dt;
      }
      // Gigit saat cukup dekat.
      if (dist < CONFIG.WOLF_BITE_RANGE && w.biteCooldown <= 0) {
        w.biteCooldown = CONFIG.WOLF_BITE_COOLDOWN;
        damagePlayer(world, player, CONFIG.WOLF_BITE_DAMAGE, audio);
      }
    }
  }

  // Sapuan ekor pemain: pukul serigala dalam busur di depan pemain.
  if (player.swingT > 0.6 && !player.swingApplied) {
    player.swingApplied = true;
    for (const w of wolves.list) {
      const dx = w.x - player.x;
      const dy = w.y - player.y;
      const dist = Math.hypot(dx, dy);
      if (dist > CONFIG.SWING_RANGE + 20) continue;
      const ang = Math.atan2(dy, dx);
      const facingAng = player.facing === 1 ? 0 : Math.PI;
      let diff = Math.abs(ang - facingAng);
      if (diff > Math.PI) diff = Math.PI * 2 - diff;
      if (diff < CONFIG.SWING_ARC) {
        w.hp -= 1;
        w.stunT = 0.5;
        w.x += (dx / (dist || 1)) * CONFIG.SWING_KNOCKBACK * 0.5;
        w.y += (dy / (dist || 1)) * CONFIG.SWING_KNOCKBACK * 0.5;
        audio.hit();
      }
    }
  }
  if (player.swingT <= 0) player.swingApplied = false;

  // Buang serigala mati atau yang sudah lari jauh keluar pulau.
  wolves.list = wolves.list.filter((w) => {
    if (w.hp <= 0) return false;
    if (w.state === 'flee' && (w.x < 120 || w.x > CONFIG.WORLD_W - 120 || w.y < 120 || w.y > CONFIG.WORLD_H - 120)) return false;
    return true;
  });
}
