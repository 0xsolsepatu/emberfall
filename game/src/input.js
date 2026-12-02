// Keyboard and mouse, read once per frame: a direction (-1, 0, 1), the
// actions pressed since the last read, and the mouse's playfield x.
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_DASH = 4;
export const ACTION_MUTE = 8;

export function createInput(canvas) {
  const keys = new Set();
  let actions = 0;
  let mouseX = null;
  let mouseActive = false;

  function press(code) {
    if (code === 'Space' || code === 'Enter') actions |= ACTION_CONFIRM;
    else if (code === 'KeyP' || code === 'Escape') actions |= ACTION_PAUSE;
    else if (code === 'ShiftLeft' || code === 'ShiftRight' || code === 'KeyX') actions |= ACTION_DASH;
    else if (code === 'KeyM') actions |= ACTION_MUTE;
  }

  window.addEventListener('keydown', (event) => {
    if (['ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) event.preventDefault();
    if (!event.repeat) press(event.code);
    keys.add(event.code);
  });
  window.addEventListener('keyup', (event) => keys.delete(event.code));
  window.addEventListener('blur', () => keys.clear());

  function canvasX(clientX) {
    const rect = canvas.getBoundingClientRect();
    return ((clientX - rect.left) / rect.width) * 1280;
  }
  canvas.addEventListener('pointermove', (event) => {
    mouseX = canvasX(event.clientX);
    mouseActive = true;
  });
  canvas.addEventListener('pointerdown', (event) => {
    mouseX = canvasX(event.clientX);
    mouseActive = true;
    actions |= ACTION_CONFIRM;
  });

  return {
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    // Mouse steers when it moved recently; keys always win while held.
    direction() {
      const left = keys.has('ArrowLeft') || keys.has('KeyA');
      const right = keys.has('ArrowRight') || keys.has('KeyD');
      if (left && !right) return -1;
      if (right && !left) return 1;
      return 0;
    },
    mouseTarget() {
      return mouseActive ? mouseX : null;
    },
    clearMouse() {
      mouseActive = false;
    },
  };
}
