// Pulau dan siklus siang-malam.
// World menyimpan semua node yang bisa dikumpulkan, bangunan yang dibuat pemain,
// dan posisi matahari/bulan. Tidak ada logika pemain atau musuh di sini.
import { CONFIG } from './config.js';
import { makeRng, range } from './random.js';

const SAND_EDGE = 130; // lebar pantai pasir di tepi pulau
const WATER_EDGE = 46; // lebar laut di luar pantai

export function createWorld(seed = 1) {
  const rng = makeRng(seed);
  const world = {
    seed,
    day: 1,
    dayT: 0.08, // mulai pagi hari pertama
    time: 0, // detik sejak permainan dimulai
    trees: [],
    rocks: [],
    bushes: [],
    grass: [],
    flowers: [],
    buildings: [], // {kind:'campfire'|'fence'|'shelter', x, y, lit, progress}
    particles: [], // teks melayang "+1 kayu" dan sejenisnya
    shake: 0,
  };

  function inlandSpot(margin) {
    // Titik acak di daratan (bukan di laut/pasir), menjauhi titik spawn tengah.
    for (let tries = 0; tries < 40; tries++) {
      const x = range(rng, SAND_EDGE + margin, CONFIG.WORLD_W - SAND_EDGE - margin);
      const y = range(rng, SAND_EDGE + margin, CONFIG.WORLD_H - SAND_EDGE - margin);
      const dx = x - CONFIG.WORLD_W / 2;
      const dy = y - CONFIG.WORLD_H / 2;
      if (dx * dx + dy * dy > 130 * 130) return { x, y };
    }
    return { x: CONFIG.WORLD_W / 2 + 200, y: CONFIG.WORLD_H / 2 };
  }

  for (let i = 0; i < CONFIG.TREES; i++) {
    const p = inlandSpot(30);
    world.trees.push({ x: p.x, y: p.y, hits: CONFIG.TREE_HITS, maxHits: CONFIG.TREE_HITS, size: range(rng, 0.85, 1.25), sway: rng() * Math.PI * 2 });
  }
  for (let i = 0; i < CONFIG.ROCKS; i++) {
    const p = inlandSpot(24);
    world.rocks.push({ x: p.x, y: p.y, hits: CONFIG.ROCK_HITS, maxHits: CONFIG.ROCK_HITS, size: range(rng, 0.8, 1.3), rot: rng() * Math.PI });
  }
  for (let i = 0; i < CONFIG.BUSHES; i++) {
    const p = inlandSpot(22);
    world.bushes.push({ x: p.x, y: p.y, hits: CONFIG.BUSH_HITS, maxHits: CONFIG.BUSH_HITS, size: range(rng, 0.9, 1.2) });
  }
  for (let i = 0; i < CONFIG.GRASS_TUFTS; i++) {
    const p = inlandSpot(8);
    world.grass.push({ x: p.x, y: p.y, size: range(rng, 0.7, 1.3), hue: rng() });
  }
  for (let i = 0; i < CONFIG.FLOWERS; i++) {
    const p = inlandSpot(8);
    world.flowers.push({ x: p.x, y: p.y, color: ['#ff8fb3', '#ffd166', '#c084fc', '#ffffff'][Math.floor(rng() * 4)] });
  }
  return world;
}

// --- Siklus siang / malam -------------------------------------------------

export function isNight(world) {
  return world.dayT >= CONFIG.NIGHT_START;
}

export function isDusk(world) {
  return world.dayT >= CONFIG.DAY_END && world.dayT < CONFIG.NIGHT_START;
}

// 0 = siang terang penuh, 1 = malam paling gelap.
export function darkness(world) {
  const t = world.dayT;
  if (t < CONFIG.DAY_END) return 0;
  if (t < CONFIG.NIGHT_START) return (t - CONFIG.DAY_END) / (CONFIG.NIGHT_START - CONFIG.DAY_END) * 0.85;
  return 0.85;
}

// Maju satu langkah waktu; mengembalikan true saat hari baru dimulai.
export function tickClock(world, dt) {
  world.time += dt;
  world.dayT += dt / CONFIG.DAY_LENGTH;
  if (world.dayT >= 1) {
    world.dayT -= 1;
    world.day += 1;
    // Node yang habis tumbuh lagi di pagi hari.
    for (const t of world.trees) t.hits = t.maxHits;
    for (const r of world.rocks) r.hits = r.maxHits;
    for (const b of world.bushes) b.hits = b.maxHits;
    return true;
  }
  return false;
}

// Jam dalam hari untuk HUD: 06:00 saat dayT=0, 18:00 saat dayT=0.5, dst.
export function clockText(world) {
  const hours = 6 + world.dayT * 24;
  const h = Math.floor(hours) % 24;
  const m = Math.floor((hours - Math.floor(hours)) * 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

// --- Bangunan ---------------------------------------------------------------

export function addBuilding(world, kind, x, y) {
  const b = { kind, x, y, lit: kind === 'campfire', progress: kind === 'fence' ? 0.6 : 1 };
  world.buildings.push(b);
  return b;
}

export function campfires(world) {
  return world.buildings.filter((b) => b.kind === 'campfire');
}

export function fences(world) {
  return world.buildings.filter((b) => b.kind === 'fence');
}

export function shelters(world) {
  return world.buildings.filter((b) => b.kind === 'shelter');
}

// Api unggun terdekat dari titik (x,y), atau null.
export function nearestCampfire(world, x, y, maxDist = 320) {
  let best = null;
  let bestD = maxDist;
  for (const f of campfires(world)) {
    const d = Math.hypot(f.x - x, f.y - y);
    if (d < bestD) {
      bestD = d;
      best = f;
    }
  }
  return best;
}

// Apakah titik (x,y) terhalang pagar (untuk serigala)?
export function blockedByFence(world, x, y) {
  for (const f of fences(world)) {
    if (Math.hypot(f.x - x, f.y - y) < CONFIG.FENCE_BLOCK_RADIUS) return true;
  }
  return false;
}

// --- Partikel teks melayang ---------------------------------------------------

export function addFloatText(world, x, y, text, color = '#ffffff') {
  world.particles.push({ x, y, text, color, life: 1.1, maxLife: 1.1 });
}

export function updateParticles(world, dt) {
  for (const p of world.particles) {
    p.life -= dt;
    p.y -= 34 * dt;
  }
  world.particles = world.particles.filter((p) => p.life > 0);
}

// --- Geografi -----------------------------------------------------------------

export function groundAt(x, y) {
  // 'water' | 'sand' | 'grass'
  const m = Math.min(x, CONFIG.WORLD_W - x, y, CONFIG.WORLD_H - y);
  if (m < WATER_EDGE) return 'water';
  if (m < SAND_EDGE) return 'sand';
  return 'grass';
}

// Jaga agar posisi tetap di daratan (tidak masuk laut).
export function clampToLand(x, y, radius) {
  const minX = SAND_EDGE + radius;
  const maxX = CONFIG.WORLD_W - SAND_EDGE - radius;
  const minY = SAND_EDGE + radius;
  const maxY = CONFIG.WORLD_H - SAND_EDGE - radius;
  return {
    x: Math.max(minX, Math.min(maxX, x)),
    y: Math.max(minY, Math.min(maxY, y)),
  };
}
