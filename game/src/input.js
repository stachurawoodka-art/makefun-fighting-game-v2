// Emberfist Arena — keyboard and mouse input. The world layer reads a plain
// per-frame input object; this module turns DOM events into that object and
// keeps "pressed this frame" edges separate from "held" keys, so a tap of F
// throws exactly one punch even if the key repeats.

const P1_KEYS = {
  left: 'KeyA', right: 'KeyD', jump: 'KeyW', block: 'KeyS',
  punch: 'KeyF', kick: 'KeyG', special: 'KeyH',
};
const P2_KEYS = {
  left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', block: 'ArrowDown',
  punch: 'Comma', kick: 'Period', special: 'Slash',
};

function emptyPlayerInput() {
  return { left: false, right: false, jump: false, block: false, punch: false, kick: false, special: false };
}

export class Input {
  constructor(canvas) {
    this.held = new Set();
    this.pressed = new Set();
    this.mouse = { x: -1, y: -1, clicked: false };
    this.anyKeyPressed = false;
    this.onKeyDown = (event) => {
      const gameKeys = [...Object.values(P1_KEYS), ...Object.values(P2_KEYS), 'KeyR', 'KeyC', 'Enter', 'KeyM'];
      if (gameKeys.includes(event.code)) event.preventDefault();
      if (!event.repeat) {
        this.held.add(event.code);
        this.pressed.add(event.code);
        this.anyKeyPressed = true;
      }
    };
    this.onKeyUp = (event) => {
      this.held.delete(event.code);
    };
    this.onMouseMove = (event) => {
      const rect = canvas.getBoundingClientRect();
      this.mouse.x = ((event.clientX - rect.left) / rect.width) * 1280;
      this.mouse.y = ((event.clientY - rect.top) / rect.height) * 800;
    };
    this.onMouseDown = (event) => {
      this.onMouseMove(event);
      this.mouse.clicked = true;
    };
    this.onBlur = () => {
      this.held.clear();
      this.pressed.clear();
    };
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
    canvas.addEventListener('mousemove', this.onMouseMove);
    canvas.addEventListener('mousedown', this.onMouseDown);
  }

  playerInput(mapping) {
    const input = emptyPlayerInput();
    input.left = this.held.has(mapping.left);
    input.right = this.held.has(mapping.right);
    input.jump = this.pressed.has(mapping.jump);
    input.block = this.held.has(mapping.block);
    input.punch = this.pressed.has(mapping.punch);
    input.kick = this.pressed.has(mapping.kick);
    input.special = this.pressed.has(mapping.special);
    return input;
  }

  get p1() {
    return this.playerInput(P1_KEYS);
  }

  get p2() {
    return this.playerInput(P2_KEYS);
  }

  wasPressed(code) {
    return this.pressed.has(code);
  }

  /** Call once per rendered frame, after the world has read the edges. */
  endFrame() {
    this.pressed.clear();
    this.mouse.clicked = false;
    this.anyKeyPressed = false;
  }
}
