// Keyboard and mouse state for the gardener: held movement keys, edge-triggered action
// keys, and canvas clicks with their field coordinates. The world reads this each step;
// the renderer never touches it.

export function createInput(canvas) {
  const held = new Set();
  const pressed = new Set();
  const clicks = [];
  let pointer = { x: 0, y: 0 };

  const toField = (event) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * canvas.width,
      y: ((event.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    held.add(event.code);
    pressed.add(event.code);
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) event.preventDefault();
  });
  window.addEventListener('keyup', (event) => held.delete(event.code));
  window.addEventListener('blur', () => held.clear());
  canvas.addEventListener('pointermove', (event) => {
    pointer = toField(event);
  });
  canvas.addEventListener('pointerdown', (event) => {
    clicks.push(toField(event));
  });

  return {
    /** Movement as a unit-ish vector from the held keys. */
    axis() {
      const x = (held.has('KeyD') || held.has('ArrowRight') ? 1 : 0) - (held.has('KeyA') || held.has('ArrowLeft') ? 1 : 0);
      const y = (held.has('KeyS') || held.has('ArrowDown') ? 1 : 0) - (held.has('KeyW') || held.has('ArrowUp') ? 1 : 0);
      return { x, y };
    },
    /** True once per physical press of the key; reading it consumes the press. */
    take(code) {
      if (!pressed.has(code)) return false;
      pressed.delete(code);
      return true;
    },
    /** Every canvas click since the last call, in field coordinates. */
    takeClicks() {
      return clicks.splice(0, clicks.length);
    },
    pointer: () => pointer,
  };
}
