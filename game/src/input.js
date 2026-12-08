// Keyboard + mouse input, scaled to the 1280x800 logical canvas.
export const keys = new Set();
export const mouse = { x: 900, y: 414, down: false, rightDown: false };
export const pressed = new Set();

export function initInput(canvas) {
  const toLogical = (e) => {
    const r = canvas.getBoundingClientRect();
    mouse.x = (e.clientX - r.left) * (canvas.width / r.width);
    mouse.y = (e.clientY - r.top) * (canvas.height / r.height);
  };
  canvas.addEventListener('mousemove', toLogical);
  canvas.addEventListener('mousedown', (e) => {
    toLogical(e);
    if (e.button === 0) { mouse.down = true; pressed.add('click'); }
    if (e.button === 2) mouse.rightDown = true;
  });
  window.addEventListener('mouseup', (e) => {
    if (e.button === 0) mouse.down = false;
    if (e.button === 2) mouse.rightDown = false;
  });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  window.addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    if (!keys.has(k)) pressed.add(k);
    keys.add(k);
    if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'tab'].includes(k)) e.preventDefault();
  });
  window.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
}
export function takePress(k) { const had = pressed.has(k); pressed.delete(k); return had; }
export function clearPressed() { pressed.clear(); }
