// Suara sintetis WebAudio: semua bunyi dibuat dari osilator, tanpa file audio
// dan tanpa network. AudioContext dibuat malas — baru saat interaksi pertama,
// supaya tidak diblokir kebijakan autoplay browser.
export function createAudio() {
  let ctx = null;
  let muted = false;

  function ensure() {
    if (!ctx) {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) ctx = new AC();
      } catch {
        ctx = null;
      }
    }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  // Satu blip: osilator sinus yang meluncur dari fromHz ke toHz selama durasi.
  function blip(fromHz, toHz, duration, volume, type = 'sine') {
    if (muted) return;
    const ac = ensure();
    if (!ac) return;
    try {
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      const t = ac.currentTime;
      osc.type = type;
      osc.frequency.setValueAtTime(fromHz, t);
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, toHz), t + duration);
      gain.gain.setValueAtTime(volume, t);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start(t);
      osc.stop(t + duration + 0.02);
    } catch {
      // Suara gagal tidak boleh merusak game.
    }
  }

  return {
    unlock() {
      ensure();
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    gather() { blip(520, 880, 0.09, 0.12); },
    chop() { blip(180, 90, 0.12, 0.16, 'triangle'); },
    stone() { blip(320, 140, 0.08, 0.12, 'square'); },
    eat() { blip(440, 660, 0.1, 0.12); },
    build() { blip(240, 480, 0.18, 0.14, 'triangle'); },
    swing() { blip(700, 180, 0.14, 0.1, 'sawtooth'); },
    hit() { blip(200, 60, 0.16, 0.18, 'sawtooth'); },
    hurt() { blip(300, 70, 0.25, 0.2, 'sawtooth'); },
    // Lolongan serigala: dua nada panjang yang naik lalu turun.
    howl() {
      blip(420, 620, 0.7, 0.07);
      setTimeout(() => blip(560, 380, 0.6, 0.05), 250);
    },
    win() {
      [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => blip(f, f, 0.22, 0.12), i * 130));
    },
    lose() {
      [392, 330, 262, 196].forEach((f, i) => setTimeout(() => blip(f, f * 0.9, 0.3, 0.12), i * 160));
    },
  };
}
