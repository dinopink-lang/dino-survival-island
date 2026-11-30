// Loop utama Pulau Dino Bertahan.
// State: 'title' -> 'playing' -> 'over' | 'win'. Mode '?shot=' membekukan
// permainan untuk screenshot dan memaparkan state ke window.__game (play-test).
import { CONFIG } from './config.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { createWorld, tickClock, updateParticles } from './world.js';
import { createPlayer, updatePlayer } from './player.js';
import { createWolves, updateWolves } from './enemies.js';
import { createRenderer } from './render.js';
import { applyShot } from './shots.js';
import { makeRng } from './random.js';

const canvas = document.getElementById('game');
const input = createInput(canvas);
const audio = createAudio();
const renderer = createRenderer(canvas);

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || '1') || 1;
const rng = makeRng(seed * 7919 + 13);

let world = createWorld(seed);
let player = createPlayer();
let wolves = createWolves();
let state = 'title'; // title | playing | over | win | shot
let shotName = null;

if (params.get('shot')) {
  shotName = applyShot(world, player, wolves, params);
  if (shotName) state = 'shot';
}

let lastTime = performance.now();
let wonPlayed = false;

function resetGame() {
  world = createWorld(seed);
  player = createPlayer();
  wolves = createWolves();
  state = 'playing';
  wonPlayed = false;
  lastTime = performance.now();
}

function frame(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;

  if (state === 'title') {
    if (input.wasPressed('confirm') || input.mouse.clicked) {
      audio.unlock();
      state = 'playing';
    }
  } else if (state === 'playing') {
    const newDay = tickClock(world, dt);
    if (newDay && world.day > CONFIG.DAYS_TO_WIN) {
      state = 'win';
      if (!wonPlayed) {
        wonPlayed = true;
        audio.win();
      }
    }
    updatePlayer(world, player, input, audio, dt);
    updateWolves(world, wolves, player, rng, audio, dt);
    updateParticles(world, dt);
    if (player.dead) state = 'over';
  } else if (state === 'over' || state === 'win') {
    if (input.wasPressed('confirm')) resetGame();
  } else if (state === 'shot') {
    // Beku: hanya animasi api/denyut ringan lewat world.time; partikel teks
    // TIDAK dimajukan supaya tulisan "+1 kayu" tetap terlihat di screenshot.
    world.time += dt;
  }

  renderer.render(world, player, wolves, state);
  input.endFrame();
  requestAnimationFrame(frame);
}

// Dipakai play-test headless: baca/ubah state game dari luar.
window.__game = {
  get state() { return state; },
  get world() { return world; },
  get player() { return player; },
  get wolves() { return wolves; },
  start() { if (state === 'title') { state = 'playing'; } },
  reset: resetGame,
};

requestAnimationFrame(frame);
