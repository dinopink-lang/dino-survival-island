// Semua gambar: dunia, Pip, serigala, cahaya malam, dan HUD.
// Semua seni digambar dengan canvas 2D (vector art sendiri), tanpa file gambar.
import { CONFIG } from './config.js';
import { clockText, darkness, groundAt, isNight } from './world.js';
import { nearestGatherable } from './player.js';

const SAND_EDGE = 130;
const WATER_EDGE = 46;

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const cam = { x: 0, y: 0 };

  function updateCamera(px, py) {
    cam.x = Math.max(0, Math.min(CONFIG.WORLD_W - CONFIG.VIEW_W, px - CONFIG.VIEW_W / 2));
    cam.y = Math.max(0, Math.min(CONFIG.WORLD_H - CONFIG.VIEW_H, py - CONFIG.VIEW_H / 2));
  }

  // --- Gambar dunia ---------------------------------------------------------

  function drawGround() {
    // Laut di tepi (animasi ombak ringan), pantai pasir, lalu rumput.
    const t = performance.now() / 1000;
    ctx.fillStyle = '#2f7fc4';
    ctx.fillRect(0, 0, CONFIG.WORLD_W, CONFIG.WORLD_H);
    ctx.fillStyle = '#3f93d6';
    for (let i = 0; i < 40; i++) {
      const wx = ((i * 173 + t * 12) % (CONFIG.WORLD_W + 200)) - 100;
      const wy = 20 + (i % 5) * 8;
      ctx.fillRect(wx, wy, 60, 3);
      ctx.fillRect(wx, CONFIG.WORLD_H - wy - 3, 60, 3);
    }
    ctx.fillStyle = '#f2ddab';
    ctx.fillRect(WATER_EDGE, WATER_EDGE, CONFIG.WORLD_W - WATER_EDGE * 2, CONFIG.WORLD_H - WATER_EDGE * 2);
    // Rumput dengan bercak warna.
    ctx.fillStyle = '#79c25f';
    ctx.fillRect(SAND_EDGE, SAND_EDGE, CONFIG.WORLD_W - SAND_EDGE * 2, CONFIG.WORLD_H - SAND_EDGE * 2);
    ctx.fillStyle = '#6fb854';
    for (let i = 0; i < 90; i++) {
      const bx = SAND_EDGE + ((i * 379) % (CONFIG.WORLD_W - SAND_EDGE * 2));
      const by = SAND_EDGE + ((i * 271) % (CONFIG.WORLD_H - SAND_EDGE * 2));
      ctx.beginPath();
      ctx.ellipse(bx, by, 60 + (i % 4) * 22, 34 + (i % 3) * 14, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawGrassAndFlowers(world) {
    ctx.strokeStyle = '#5da244';
    ctx.lineWidth = 2;
    for (const g of world.grass) {
      if (!onScreen(g.x, g.y)) continue;
      ctx.beginPath();
      ctx.moveTo(g.x - 6, g.y);
      ctx.lineTo(g.x - 8, g.y - 12 * g.size);
      ctx.moveTo(g.x, g.y);
      ctx.lineTo(g.x, g.y - 15 * g.size);
      ctx.moveTo(g.x + 6, g.y);
      ctx.lineTo(g.x + 8, g.y - 11 * g.size);
      ctx.stroke();
    }
    for (const f of world.flowers) {
      if (!onScreen(f.x, f.y)) continue;
      ctx.fillStyle = f.color;
      ctx.beginPath();
      ctx.arc(f.x, f.y - 6, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#4c9a3f';
      ctx.beginPath();
      ctx.moveTo(f.x, f.y);
      ctx.lineTo(f.x, f.y - 6);
      ctx.stroke();
    }
  }

  function drawTree(t, time) {
    const sway = Math.sin(time * 0.8 + t.sway) * 3;
    ctx.fillStyle = '#8a5a33';
    ctx.fillRect(t.x - 5, t.y - 26, 10, 30);
    ctx.fillStyle = t.hits > 0 ? '#3f9e4d' : '#7fae72';
    ctx.beginPath();
    ctx.arc(t.x + sway, t.y - 44, 30 * t.size, 0, Math.PI * 2);
    ctx.arc(t.x - 18 + sway, t.y - 28, 20 * t.size, 0, Math.PI * 2);
    ctx.arc(t.x + 18 + sway, t.y - 28, 20 * t.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#57b368';
    ctx.beginPath();
    ctx.arc(t.x - 8 + sway, t.y - 52, 14 * t.size, 0, Math.PI * 2);
    ctx.fill();
    if (t.hits < t.maxHits) {
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 12px sans-serif';
      ctx.fillText(`${t.hits}/${t.maxHits}`, t.x - 10, t.y - 78);
    }
  }

  function drawRock(r) {
    ctx.save();
    ctx.translate(r.x, r.y);
    ctx.rotate(r.rot);
    ctx.fillStyle = '#9aa5b1';
    ctx.beginPath();
    ctx.ellipse(0, 0, 24 * r.size, 18 * r.size, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#c3ccd6';
    ctx.beginPath();
    ctx.ellipse(-6, -6, 12 * r.size, 8 * r.size, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    if (r.hits < r.maxHits) {
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 12px sans-serif';
      ctx.fillText(`${r.hits}/${r.maxHits}`, r.x - 10, r.y - 28);
    }
  }

  function drawBush(b) {
    ctx.fillStyle = '#2f7d3a';
    ctx.beginPath();
    ctx.arc(b.x - 12, b.y - 8, 14 * b.size, 0, Math.PI * 2);
    ctx.arc(b.x + 12, b.y - 8, 14 * b.size, 0, Math.PI * 2);
    ctx.arc(b.x, b.y - 16, 16 * b.size, 0, Math.PI * 2);
    ctx.fill();
    if (b.hits > 0) {
      ctx.fillStyle = '#ff5d8f';
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.arc(b.x - 12 + i * 12, b.y - 14 - (i % 2) * 6, 4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  function drawBuilding(b, time) {
    if (b.kind === 'campfire') {
      ctx.fillStyle = '#6b7280';
      ctx.beginPath();
      ctx.ellipse(b.x, b.y + 8, 26, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#8a5a33';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(b.x - 16, b.y + 6);
      ctx.lineTo(b.x + 16, b.y - 2);
      ctx.moveTo(b.x + 16, b.y + 6);
      ctx.lineTo(b.x - 16, b.y - 2);
      ctx.stroke();
      // Api: lidah api berdenyut.
      const fl = 1 + Math.sin(time * 9) * 0.15;
      ctx.fillStyle = '#f97316';
      ctx.beginPath();
      ctx.ellipse(b.x, b.y - 14, 11 * fl, 18 * fl, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.ellipse(b.x, b.y - 10, 6 * fl, 11 * fl, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (b.kind === 'fence') {
      ctx.fillStyle = '#8a5a33';
      ctx.fillRect(b.x - 26, b.y - 26, 8, 30);
      ctx.fillRect(b.x + 18, b.y - 26, 8, 30);
      ctx.fillStyle = '#a9713f';
      ctx.fillRect(b.x - 28, b.y - 24, 56, 7);
      ctx.fillRect(b.x - 28, b.y - 10, 56, 7);
    } else if (b.kind === 'shelter') {
      ctx.fillStyle = '#b45309';
      ctx.beginPath();
      ctx.moveTo(b.x - 34, b.y + 10);
      ctx.lineTo(b.x, b.y - 34);
      ctx.lineTo(b.x + 34, b.y + 10);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#78350f';
      ctx.beginPath();
      ctx.moveTo(b.x - 12, b.y + 10);
      ctx.lineTo(b.x, b.y - 16);
      ctx.lineTo(b.x + 12, b.y + 10);
      ctx.closePath();
      ctx.fill();
    }
  }

  // --- Pip si dino pink -------------------------------------------------------

  function drawPlayer(p, time) {
    const bob = p.moving ? Math.sin(p.walkPhase) * 3 : Math.sin(time * 2) * 1.5;
    const f = p.facing;
    ctx.save();
    ctx.translate(p.x, p.y + bob * 0.4);
    if (p.hurtT > 0) ctx.globalAlpha = 0.55 + 0.45 * Math.sin(time * 30);
    // Ekor (sapuan saat menyerang membesar ke arah hadap).
    const swing = p.swingT > 0 ? Math.sin(p.swingT * Math.PI) * 26 : 0;
    ctx.fillStyle = '#ff8fb3';
    ctx.beginPath();
    ctx.ellipse(-f * 26 - swing * f * 0.4, 2, 20 + swing * 0.5, 9, -0.3 * f, 0, Math.PI * 2);
    ctx.fill();
    // Kaki.
    ctx.fillStyle = '#e56b9a';
    const step = p.moving ? Math.sin(p.walkPhase) * 6 : 0;
    ctx.fillRect(-10 + step, 8, 9, 12);
    ctx.fillRect(3 - step, 8, 9, 12);
    // Badan.
    ctx.fillStyle = '#ff9ec2';
    ctx.beginPath();
    ctx.ellipse(0, -6, 24, 22, 0, 0, Math.PI * 2);
    ctx.fill();
    // Perut.
    ctx.fillStyle = '#ffe3ee';
    ctx.beginPath();
    ctx.ellipse(f * 6, -2, 12, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    // Kepala + moncong.
    ctx.fillStyle = '#ff9ec2';
    ctx.beginPath();
    ctx.arc(f * 14, -30, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffe3ee';
    ctx.beginPath();
    ctx.ellipse(f * 24, -26, 8, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    // Mata.
    ctx.fillStyle = '#1f2937';
    ctx.beginPath();
    ctx.arc(f * 18, -34, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(f * 19, -35, 1.2, 0, Math.PI * 2);
    ctx.fill();
    // Punggung berduri kecil.
    ctx.fillStyle = '#f472b6';
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(-14 + i * 10, -24);
      ctx.lineTo(-9 + i * 10, -32);
      ctx.lineTo(-4 + i * 10, -24);
      ctx.closePath();
      ctx.fill();
    }
    // Busur sapuan ekor.
    if (p.swingT > 0) {
      ctx.strokeStyle = `rgba(255, 255, 255, ${p.swingT * 0.8})`;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(0, 0, 62, f === 1 ? -1.1 : Math.PI - 1.1, f === 1 ? 1.1 : Math.PI + 1.1);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawWolf(w, time) {
    const run = Math.sin(w.phase) * 4;
    const dir = 1; // serigala selalu menghadap pemain (digambar menghadap kiri/kanan sederhana)
    ctx.save();
    ctx.translate(w.x, w.y + run * 0.3);
    ctx.fillStyle = '#6b7280';
    ctx.beginPath();
    ctx.ellipse(-16, 2, 14, 7, 0.4, 0, Math.PI * 2); // ekor
    ctx.fill();
    ctx.fillStyle = '#4b5563';
    ctx.fillRect(-12 + run * 0.4, 6, 6, 10);
    ctx.fillRect(6 - run * 0.4, 6, 6, 10);
    ctx.beginPath();
    ctx.ellipse(0, -6, 22, 13, 0, 0, Math.PI * 2); // badan
    ctx.fill();
    ctx.beginPath();
    ctx.arc(18, -16, 11, 0, Math.PI * 2); // kepala
    ctx.fill();
    ctx.beginPath(); // telinga
    ctx.moveTo(10, -24);
    ctx.lineTo(13, -32);
    ctx.lineTo(17, -24);
    ctx.closePath();
    ctx.moveTo(20, -25);
    ctx.lineTo(24, -32);
    ctx.lineTo(27, -24);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#374151';
    ctx.beginPath();
    ctx.ellipse(28, -14, 7, 5, 0, 0, Math.PI * 2); // moncong
    ctx.fill();
    // Mata merah menyala.
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(20, -18, 2.5, 0, Math.PI * 2);
    ctx.fill();
    // Bar nyawa serigala.
    if (w.hp < CONFIG.WOLF_HP) {
      ctx.fillStyle = '#1f2937';
      ctx.fillRect(-16, -38, 32, 5);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(-16, -38, 32 * (w.hp / CONFIG.WOLF_HP), 5);
    }
    ctx.restore();
    void dir;
  }

  // --- Langit, matahari/bulan, malam ------------------------------------------

  function drawSky(world) {
    // Matahari / bulan melintas di atas layar mengikuti dayT.
    const t = world.dayT;
    const sx = 120 + t * (CONFIG.VIEW_W - 240);
    const sy = 120 - Math.sin(t * Math.PI) * 70;
    if (!isNight(world)) {
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath();
      ctx.arc(sx, sy, 30, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(251, 191, 36, 0.35)';
      ctx.beginPath();
      ctx.arc(sx, sy, 44, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = '#e5e7eb';
      ctx.beginPath();
      ctx.arc(sx, sy, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#9ca3af';
      ctx.beginPath();
      ctx.arc(sx - 8, sy - 6, 5, 0, Math.PI * 2);
      ctx.arc(sx + 7, sy + 8, 4, 0, Math.PI * 2);
      ctx.fill();
      // Bintang.
      ctx.fillStyle = '#ffffff';
      for (let i = 0; i < 40; i++) {
        const bx = (i * 251) % CONFIG.VIEW_W;
        const by = (i * 137) % 220;
        ctx.globalAlpha = 0.4 + 0.6 * Math.abs(Math.sin(world.time + i));
        ctx.fillRect(bx, by, 2, 2);
      }
      ctx.globalAlpha = 1;
    }
  }

  function drawNightOverlay(world) {
    const d = darkness(world);
    if (d <= 0) return;
    ctx.fillStyle = `rgba(8, 12, 40, ${d * 0.72})`;
    ctx.fillRect(0, 0, CONFIG.VIEW_W, CONFIG.VIEW_H);
    // Cahaya api unggun menembus gelap.
    for (const f of world.buildings) {
      if (f.kind !== 'campfire') continue;
      const sx = f.x - cam.x;
      const sy = f.y - cam.y;
      const grad = ctx.createRadialGradient(sx, sy, 10, sx, sy, 190);
      grad.addColorStop(0, 'rgba(255, 190, 80, 0.55)');
      grad.addColorStop(1, 'rgba(255, 190, 80, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(sx, sy, 190, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // --- HUD ----------------------------------------------------------------------

  function drawHeart(x, y, filled, scale = 1) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.fillStyle = filled ? '#ef4444' : '#4b5563';
    ctx.beginPath();
    ctx.moveTo(0, 6);
    ctx.bezierCurveTo(-11, -4, -6, -12, 0, -6);
    ctx.bezierCurveTo(6, -12, 11, -4, 0, 6);
    ctx.fill();
    ctx.restore();
  }

  function drawHud(world, player, wolves) {
    // Panel atas.
    ctx.fillStyle = 'rgba(15, 23, 42, 0.55)';
    ctx.beginPath();
    ctx.roundRect(10, 10, 560, 52, 12);
    ctx.fill();
    // Hati nyawa (5 hati = 100).
    for (let i = 0; i < 5; i++) {
      const filled = player.hp > i * 20;
      const half = player.hp > i * 20 && player.hp < (i + 1) * 20;
      drawHeart(34 + i * 30, 34, filled, half ? 0.8 : 1);
    }
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 15px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`${Math.ceil(player.hp)}`, 180, 40);
    // Bar lapar.
    ctx.fillStyle = '#1f2937';
    ctx.beginPath();
    ctx.roundRect(210, 24, 150, 14, 7);
    ctx.fill();
    ctx.fillStyle = player.hunger < 25 ? '#ef4444' : '#f97316';
    ctx.beginPath();
    ctx.roundRect(210, 24, 150 * (player.hunger / 100), 14, 7);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 12px sans-serif';
    ctx.fillText('Lapar', 212, 20);
    ctx.fillText(`${Math.ceil(player.hunger)}`, 366, 40);
    // Hari + jam.
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 16px sans-serif';
    ctx.fillText(`Hari ${world.day} / ${CONFIG.DAYS_TO_WIN}`, 400, 30);
    // Ikon matahari/bulan digambar (bukan emoji) supaya tampil di semua font.
    ctx.fillStyle = isNight(world) ? '#e5e7eb' : '#fbbf24';
    ctx.beginPath();
    ctx.arc(408, 44, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '15px sans-serif';
    ctx.fillText(clockText(world), 424, 50);
    if (wolves.list.length > 0) {
      ctx.fillStyle = '#fca5a5';
      ctx.font = 'bold 15px sans-serif';
      ctx.fillText(`Serigala: ${wolves.list.length}`, 480, 50);
    }

    // Inventory bawah.
    const slots = [
      ['Kayu', player.inv.wood, '#d9a066'],
      ['Batu', player.inv.stone, '#cbd5e1'],
      ['Beri', player.inv.berry, '#ff8fb3'],
      ['Serat', player.inv.fiber, '#a3e635'],
    ];
    ctx.fillStyle = 'rgba(15, 23, 42, 0.55)';
    ctx.beginPath();
    ctx.roundRect(CONFIG.VIEW_W / 2 - 190, CONFIG.VIEW_H - 58, 380, 48, 12);
    ctx.fill();
    slots.forEach(([label, count, color], i) => {
      const x = CONFIG.VIEW_W / 2 - 172 + i * 94;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.roundRect(x, CONFIG.VIEW_H - 48, 78, 30, 8);
      ctx.fill();
      ctx.fillStyle = '#111827';
      ctx.font = 'bold 13px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`${label} ${count}`, x + 39, CONFIG.VIEW_H - 28);
    });
    ctx.textAlign = 'left';

    // Menu bangun (tombol 1/2/3).
    const recipes = [
      ['1', 'Api Unggun', '5 kayu + 3 batu', player.inv.wood >= 5 && player.inv.stone >= 3],
      ['2', 'Pagar Kayu', '3 kayu', player.inv.wood >= 3],
      ['3', 'Berlindung', '8 kayu + 4 serat', player.inv.wood >= 8 && player.inv.fiber >= 4],
    ];
    ctx.fillStyle = 'rgba(15, 23, 42, 0.55)';
    ctx.beginPath();
    ctx.roundRect(10, CONFIG.VIEW_H - 128, 250, 118, 12);
    ctx.fill();
    ctx.fillStyle = '#fde68a';
    ctx.font = 'bold 14px sans-serif';
    ctx.fillText('BANGUN  [1] [2] [3]', 22, CONFIG.VIEW_H - 106);
    recipes.forEach(([key, name, cost, ok], i) => {
      ctx.fillStyle = ok ? '#ffffff' : '#9ca3af';
      ctx.font = '13px sans-serif';
      ctx.fillText(`[${key}] ${name} — ${cost}`, 22, CONFIG.VIEW_H - 84 + i * 20);
    });

    // Petunjuk konteks (kumpul / tidur / masak).
    const node = nearestGatherable(world, player);
    let hint = 'WASD gerak • E kumpul • Q makan • Spasi serang';
    if (node) {
      const names = { tree: 'pohon (kayu)', rock: 'batu', bush: 'semak beri', grass: 'rumput (serat)' };
      hint = `[E] Ambil ${names[node.kind] || 'bahan'}`;
    }
    ctx.fillStyle = 'rgba(15, 23, 42, 0.55)';
    const hw = ctx.measureText(hint).width + 24;
    ctx.beginPath();
    ctx.roundRect(CONFIG.VIEW_W - hw - 10, CONFIG.VIEW_H - 40, hw, 30, 8);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '13px sans-serif';
    ctx.fillText(hint, CONFIG.VIEW_W - hw + 2, CONFIG.VIEW_H - 20);

    // Teks melayang.
    ctx.textAlign = 'center';
    for (const p of world.particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.font = 'bold 16px sans-serif';
      ctx.fillText(p.text, p.x - cam.x, p.y - cam.y);
    }
    ctx.globalAlpha = 1;
    ctx.textAlign = 'left';
  }

  function drawTitle() {
    ctx.fillStyle = 'rgba(10, 20, 40, 0.72)';
    ctx.fillRect(0, 0, CONFIG.VIEW_W, CONFIG.VIEW_H);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 54px sans-serif';
    ctx.fillText('PULAU DINO BERTAHAN', CONFIG.VIEW_W / 2, 190);
    ctx.fillStyle = '#ffffff';
    ctx.font = '20px sans-serif';
    ctx.fillText('Bantu Pip si dino pink bertahan 5 hari di pulau liar.', CONFIG.VIEW_W / 2, 240);
    ctx.fillText('Kumpulkan kayu, batu, beri dan serat. Bangun api, pagar dan tempat berlindung.', CONFIG.VIEW_W / 2, 272);
    ctx.fillText('Awas serigala di malam hari — api unggun membuat mereka takut.', CONFIG.VIEW_W / 2, 304);
    ctx.font = 'bold 18px sans-serif';
    ctx.fillStyle = '#a3e635';
    ctx.fillText('WASD gerak • E kumpul • Q makan beri • 1/2/3 bangun • Spasi sapu ekor', CONFIG.VIEW_W / 2, 360);
    ctx.fillStyle = '#ffffff';
    ctx.font = '22px sans-serif';
    const blink = 0.6 + 0.4 * Math.sin(performance.now() / 300);
    ctx.globalAlpha = blink;
    ctx.fillText('Tekan ENTER atau klik untuk mulai', CONFIG.VIEW_W / 2, 430);
    ctx.globalAlpha = 1;
    ctx.textAlign = 'left';
  }

  function drawEnd(world, player, won) {
    ctx.fillStyle = 'rgba(10, 20, 40, 0.78)';
    ctx.fillRect(0, 0, CONFIG.VIEW_W, CONFIG.VIEW_H);
    ctx.textAlign = 'center';
    if (won) {
      ctx.fillStyle = '#facc15';
      ctx.font = 'bold 52px sans-serif';
      ctx.fillText('KAMU BERTAHAN!', CONFIG.VIEW_W / 2, 260);
      ctx.fillStyle = '#ffffff';
      ctx.font = '22px sans-serif';
      ctx.fillText(`Pip selamat ${CONFIG.DAYS_TO_WIN} hari di Pulau Dino. Skor: ${scoreOf(world, player)}`, CONFIG.VIEW_W / 2, 310);
    } else {
      ctx.fillStyle = '#f87171';
      ctx.font = 'bold 52px sans-serif';
      ctx.fillText('GAME OVER', CONFIG.VIEW_W / 2, 260);
      ctx.fillStyle = '#ffffff';
      ctx.font = '22px sans-serif';
      ctx.fillText(`Pip bertahan sampai hari ${world.day}. Skor: ${scoreOf(world, player)}`, CONFIG.VIEW_W / 2, 310);
    }
    ctx.font = '18px sans-serif';
    ctx.fillText('Tekan ENTER untuk main lagi', CONFIG.VIEW_W / 2, 370);
    ctx.textAlign = 'left';
  }

  function scoreOf(world, player) {
    return (world.day - 1) * 100 + Math.round(player.hp) + player.inv.wood * 5 + player.inv.stone * 5 + player.inv.berry * 3 + player.inv.fiber * 3 + world.buildings.length * 20;
  }

  function onScreen(x, y) {
    return x > cam.x - 80 && x < cam.x + CONFIG.VIEW_W + 80 && y > cam.y - 80 && y < cam.y + CONFIG.VIEW_H + 80;
  }

  return {
    render(world, player, wolves, state) {
      ctx.clearRect(0, 0, CONFIG.VIEW_W, CONFIG.VIEW_H);
      ctx.save();
      if (world.shake > 0) {
        ctx.translate((Math.random() - 0.5) * world.shake, (Math.random() - 0.5) * world.shake);
        world.shake = Math.max(0, world.shake - 0.5);
      }
      updateCamera(player.x, player.y);
      ctx.translate(-cam.x, -cam.y);
      drawGround();
      drawGrassAndFlowers(world);
      // Gambar objek diurutkan berdasarkan y agar yang di bawah menutupi yang di atas.
      const drawables = [];
      for (const t of world.trees) drawables.push({ y: t.y, fn: () => drawTree(t, world.time) });
      for (const r of world.rocks) drawables.push({ y: r.y, fn: () => drawRock(r) });
      for (const b of world.bushes) drawables.push({ y: b.y, fn: () => drawBush(b) });
      for (const b of world.buildings) drawables.push({ y: b.y, fn: () => drawBuilding(b, world.time) });
      for (const w of wolves.list) drawables.push({ y: w.y, fn: () => drawWolf(w, world.time) });
      drawables.push({ y: player.y, fn: () => drawPlayer(player, world.time) });
      drawables.sort((a, b) => a.y - b.y);
      for (const d of drawables) d.fn();
      ctx.restore();
      // Langit + malam digambar dalam koordinat layar.
      drawSky(world);
      drawNightOverlay(world);
      if (state === 'playing' || state === 'shot') drawHud(world, player, wolves);
      if (state === 'title') drawTitle();
      if (state === 'over') drawEnd(world, player, false);
      if (state === 'win') drawEnd(world, player, true);
      void groundAt;
    },
    scoreOf,
  };
}
