// Keyboard + mouse: satu tempat untuk semua input.
// Modul lain hanya membaca state-nya, tidak pernah memasang listener sendiri.
export function createInput(canvas) {
  const keys = new Set();
  const pressed = new Set(); // tombol yang baru ditekan sejak frame terakhir
  const mouse = { x: 0, y: 0, clicked: false, down: false };

  const KEYMAP = {
    KeyW: 'up', ArrowUp: 'up',
    KeyS: 'down', ArrowDown: 'down',
    KeyA: 'left', ArrowLeft: 'left',
    KeyD: 'right', ArrowRight: 'right',
    KeyE: 'gather',
    KeyQ: 'eat',
    Space: 'attack',
    Digit1: 'build1',
    Digit2: 'build2',
    Digit3: 'build3',
    Enter: 'confirm',
    Escape: 'escape',
  };

  window.addEventListener('keydown', (e) => {
    const action = KEYMAP[e.code];
    if (!action) return;
    if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault();
    if (!keys.has(action)) pressed.add(action);
    keys.add(action);
  });
  window.addEventListener('keyup', (e) => {
    const action = KEYMAP[e.code];
    if (action) keys.delete(action);
  });
  window.addEventListener('blur', () => {
    keys.clear();
    mouse.down = false;
  });

  canvas.addEventListener('mousemove', (e) => {
    const rect = canvas.getBoundingClientRect();
    mouse.x = (e.clientX - rect.left) * (canvas.width / rect.width);
    mouse.y = (e.clientY - rect.top) * (canvas.height / rect.height);
  });
  canvas.addEventListener('mousedown', (e) => {
    mouse.down = true;
    mouse.clicked = true;
    const rect = canvas.getBoundingClientRect();
    mouse.x = (e.clientX - rect.left) * (canvas.width / rect.width);
    mouse.y = (e.clientY - rect.top) * (canvas.height / rect.height);
  });
  window.addEventListener('mouseup', () => {
    mouse.down = false;
  });

  return {
    keys,
    pressed,
    mouse,
    isDown(action) {
      return keys.has(action);
    },
    // true hanya di frame pertama tombol ditekan; dikonsumsi tiap frame.
    wasPressed(action) {
      return pressed.has(action);
    },
    endFrame() {
      pressed.clear();
      mouse.clicked = false;
    },
  };
}
