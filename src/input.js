const keyBindings = {
  left: ['ArrowLeft', 'KeyA'],
  right: ['ArrowRight', 'KeyD'],
  up: ['ArrowUp', 'KeyW'],
  down: ['ArrowDown', 'KeyS'],
  jump: ['Space'],
  punch: ['ControlLeft', 'ControlRight', 'KeyJ', 'KeyZ'],
  kick: ['ShiftLeft', 'ShiftRight', 'KeyK', 'KeyX'],
  switchBeast: ['KeyB'],
  start: ['Enter', 'Space'],
  pause: ['KeyP', 'Escape'],
  mute: ['KeyM'],
};

const padBindings = {
  left: [14],
  right: [15],
  up: [12],
  down: [13],
  jump: [0],
  punch: [2],
  kick: [1, 3],
  switchBeast: [4, 5],
  start: [9, 0],
  pause: [9],
  mute: [8],
};

export function createInput(target) {
  const keysDown = new Set();
  const keysPressed = new Set();
  let padDown = new Set();
  const padPressed = new Set();
  const padReleased = new Set();
  const listeners = [];
  let isHolding = false;

  target.addEventListener('keydown', (event) => {
    // Ctrl is the punch button, so block browser shortcuts like Ctrl+D while playing.
    const isBound = event.ctrlKey || Object.values(keyBindings).some((codes) => codes.includes(event.code));
    if (isBound) event.preventDefault();
    if (!keysDown.has(event.code)) keysPressed.add(event.code);
    keysDown.add(event.code);
    listeners.forEach((listener) => listener());
  });
  const keysReleased = new Set();
  target.addEventListener('keyup', (event) => {
    keysDown.delete(event.code);
    keysReleased.add(event.code);
  });
  window.addEventListener('blur', () => keysDown.clear());

  function pollGamepad() {
    const pad = [...(navigator.getGamepads?.() ?? [])].find((candidate) => candidate?.connected);
    const next = new Set();
    if (pad) {
      pad.buttons.forEach((button, index) => {
        if (button.pressed) next.add(index);
      });
      const [axisX = 0, axisY = 0] = pad.axes;
      if (axisX < -0.4) next.add(14);
      if (axisX > 0.4) next.add(15);
      if (axisY < -0.6) next.add(12);
      if (axisY > 0.6) next.add(13);
      if (next.size > 0 && padDown.size === 0) listeners.forEach((listener) => listener());
    }
    [...next].filter((button) => !padDown.has(button)).forEach((button) => padPressed.add(button));
    [...padDown].filter((button) => !next.has(button)).forEach((button) => padReleased.add(button));
    padDown = next;
  }

  return {
    isDown: (action) => keyBindings[action].some((code) => keysDown.has(code)) || padBindings[action].some((button) => padDown.has(button)),
    wasPressed: (action) => keyBindings[action].some((code) => keysPressed.has(code)) || padBindings[action].some((button) => padPressed.has(button)),
    wasReleased: (action) => keyBindings[action].some((code) => keysReleased.has(code)) || padBindings[action].some((button) => padReleased.has(button)),
    beginFrame: pollGamepad,
    holdPresses: () => {
      isHolding = true;
    },
    endFrame: () => {
      if (isHolding) {
        isHolding = false;
        return;
      }
      keysPressed.clear();
      keysReleased.clear();
      padPressed.clear();
      padReleased.clear();
    },
    onAnyKey: (listener) => listeners.push(listener),
  };
}
