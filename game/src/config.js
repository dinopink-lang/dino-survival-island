// Pulau Dino Bertahan — semua angka penyeimbang game di satu tempat.
// Ubah nilai di sini untuk menyetel kesulitan tanpa menyentuh logika lain.
export const CONFIG = {
  // Dunia dan layar
  WORLD_W: 2560,
  WORLD_H: 1440,
  VIEW_W: 1280,
  VIEW_H: 720,
  // Siklus hari (detik). Siang 75 dtk, senja 10 dtk, malam 35 dtk.
  DAY_LENGTH: 120,
  DAY_END: 0.625, // akhir siang (75/120)
  NIGHT_START: 0.708, // awal malam (85/120)
  DAYS_TO_WIN: 5,
  // Pemain
  PLAYER_SPEED: 230,
  PLAYER_RADIUS: 22,
  PLAYER_MAX_HP: 100,
  PLAYER_MAX_HUNGER: 100,
  HUNGER_PER_SEC: 0.32, // lapar habis dalam ~5 menit tanpa makan
  STARVE_DAMAGE_PER_SEC: 2.5, // nyawa berkurang saat lapar 0
  HEAL_NEAR_FIRE_PER_SEC: 1.2,
  HEAL_IN_SHELTER: 45, // nyawa pulih saat tidur semalam
  GATHER_RANGE: 70,
  GATHER_COOLDOWN: 0.45,
  // Makan
  BERRY_HUNGER: 18,
  COOKED_BERRY_HUNGER: 38,
  COOKED_BERRY_HP: 6,
  // Serangan ekor (Spasi)
  SWING_RANGE: 86,
  SWING_ARC: 1.9, // radian, setengah lebar sapuan
  SWING_COOLDOWN: 0.55,
  SWING_KNOCKBACK: 170,
  // Serigala
  WOLF_SPEED: 165,
  WOLF_HP: 2,
  WOLF_BITE_DAMAGE: 9,
  WOLF_BITE_COOLDOWN: 1.1,
  WOLF_BITE_RANGE: 46,
  WOLF_SPAWN_PER_NIGHT: 3,
  FIRE_SCARE_RADIUS: 170, // serigala tidak masuk lingkaran cahaya api
  // Bangunan: biaya {kayu, batu, beri, serat}
  BUILD: {
    campfire: { wood: 5, stone: 3, berry: 0, fiber: 0, label: 'Api Unggun', key: '1' },
    fence: { wood: 3, stone: 0, berry: 0, fiber: 0, label: 'Pagar Kayu', key: '2' },
    shelter: { wood: 8, stone: 0, berry: 0, fiber: 4, label: 'Tempat Berlindung', key: '3' },
  },
  BUILD_PLACE_DIST: 64, // jarak bangunan dari pemain saat dipasang
  FENCE_BLOCK_RADIUS: 30, // serigala tidak bisa lewat dalam radius ini
  // Isi dunia (jumlah awal)
  TREES: 46,
  ROCKS: 26,
  BUSHES: 24,
  GRASS_TUFTS: 170,
  FLOWERS: 60,
  // Kumpul: berapa kali satu node bisa dipanen sebelum habis (tumbuh lagi besok)
  TREE_HITS: 3,
  ROCK_HITS: 3,
  BUSH_HITS: 2,
};
