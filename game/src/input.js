export const keys = new Set();

export function attachInput(onAction) {
  window.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'KeyW', 'KeyA', 'KeyS', 'KeyD'].includes(e.code)) {
      e.preventDefault();
    }
    if (keys.has(e.code)) return; // ignore repeat
    keys.add(e.code);

    if (e.code === 'Space' || e.code === 'KeyE') {
      onAction('item');
    } else if (e.code === 'Enter') {
      onAction('start');
    } else if (e.code === 'KeyP' || e.code === 'Escape') {
      onAction('pause');
    } else if (e.code === 'KeyR') {
      onAction('restart');
    } else if (e.code === 'KeyM') {
      onAction('mute');
    }
  });

  window.addEventListener('keyup', (e) => {
    keys.delete(e.code);
  });
}

export function clearKeys() {
  keys.clear();
}

export function axis() {
  let throttle = 0;
  if (keys.has('ArrowUp') || keys.has('KeyW')) throttle += 1;
  if (keys.has('ArrowDown') || keys.has('KeyS')) throttle -= 1;

  let steer = 0;
  if (keys.has('ArrowLeft') || keys.has('KeyA')) steer -= 1;
  if (keys.has('ArrowRight') || keys.has('KeyD')) steer += 1;

  const drift = keys.has('ShiftLeft') || keys.has('ShiftRight') || keys.has('KeyK');

  return { throttle, steer, drift };
}
