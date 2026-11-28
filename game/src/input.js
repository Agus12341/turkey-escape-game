'use strict';

// Pardon Run - keyboard and mouse input.
// Tracks held keys for movement, one-shot presses for jump / pause / start,
// and canvas clicks. The game loop polls this module each frame.

PR.input = {
  held: Object.create(null),
  pressed: Object.create(null),
  clicked: false,
  lastInteractionAt: 0,

  init(canvas) {
    const gameKeys = new Set(['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']);

    window.addEventListener('keydown', (event) => {
      if (gameKeys.has(event.code)) event.preventDefault();
      if (!event.repeat) {
        PR.input.pressed[event.code] = true;
        PR.input.lastInteractionAt = performance.now();
      }
      PR.input.held[event.code] = true;
    });

    window.addEventListener('keyup', (event) => {
      PR.input.held[event.code] = false;
    });

    window.addEventListener('blur', () => {
      PR.input.held = Object.create(null);
    });

    canvas.addEventListener('pointerdown', () => {
      PR.input.clicked = true;
      PR.input.lastInteractionAt = performance.now();
    });
  },

  isHeld(code) {
    return PR.input.held[code] === true;
  },

  // True only on the frame after the key went down; consumes the press.
  wasPressed(code) {
    if (PR.input.pressed[code]) {
      PR.input.pressed[code] = false;
      return true;
    }
    return false;
  },

  jumpPressed() {
    return PR.input.wasPressed('Space') || PR.input.wasPressed('ArrowUp');
  },

  startPressed() {
    return PR.input.wasPressed('Enter') || PR.input.clicked;
  },

  endFrame() {
    PR.input.pressed = Object.create(null);
    PR.input.clicked = false;
  },
};
