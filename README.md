# Pulau Dino Bertahan 🦕

[![make.fun](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/dinopink-lang/dino-survival-island/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/dinopink-lang/dino-survival-island/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)

Bantu **Pip si dino pink** bertahan 5 hari di pulau liar. Kumpulkan kayu, batu,
beri dan serat, bangun api unggun, pagar dan tempat berlindung — dan jangan
sampai serigala menangkapmu saat malam tiba.

## Cara main

- **Siang:** kumpulkan bahan. Pohon memberi kayu, batu memberi batu, semak
  memberi beri, rumput memberi serat.
- **Malam:** serigala keluar dari hutan. Api unggun membuat mereka takut,
  pagar menghalangi jalan mereka, sapuan ekor (Spasi) memukul mereka mundur.
- **Lapar:** bar lapar terus berkurang. Makan beri (Q), atau masak beri di
  dekat api unggun (E) supaya lebih mengenyangkan.
- **Tidur:** di dekat tempat berlindung, tekan E saat malam untuk tidur sampai
  pagi dan memulihkan nyawa.
- **Menang:** bertahan sampai hari ke-5. **Kalah:** nyawa habis.

## Kontrol

| Tombol | Aksi |
|---|---|
| WASD / panah | Bergerak |
| E | Kumpul / masak beri / tidur |
| Q | Makan beri |
| 1 / 2 / 3 | Bangun api unggun / pagar / tempat berlindung |
| Spasi | Sapuan ekor (serang) |
| Enter / klik | Mulai / main lagi |

## Main lokal

```sh
node serve.ts
```

Lalu buka http://localhost:8080 di desktop Chrome. Game ini file statis
tanpa build step, tanpa network: semua gambar digambar dengan canvas 2D dan
semua suara dibuat dengan WebAudio.

## Lisensi

MIT — lihat [LICENSE](LICENSE).
