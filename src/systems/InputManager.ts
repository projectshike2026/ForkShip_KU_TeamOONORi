/**
 * Unified input abstraction: movement, jump, dash, drop-through, primary fire/slash,
 * and special superpower [E], supporting keyboard, mouse, and touch.
 */

const LEFT_KEYS = ['ArrowLeft', 'KeyA'];
const RIGHT_KEYS = ['ArrowRight', 'KeyD'];
const DOWN_KEYS = ['ArrowDown', 'KeyS'];
const JUMP_KEYS = ['Space', 'KeyZ', 'KeyW', 'ArrowUp'];
const DASH_KEYS = ['ShiftLeft', 'ShiftRight', 'KeyX', 'KeyJ'];
const FIRE_KEYS = ['KeyF'];
const SPECIAL_KEYS = ['KeyE'];

const CAPTURED = new Set([
  ...LEFT_KEYS,
  ...RIGHT_KEYS,
  ...DOWN_KEYS,
  ...JUMP_KEYS,
  ...DASH_KEYS,
  ...FIRE_KEYS,
  ...SPECIAL_KEYS,
]);

class InputManager {
  private held = new Set<string>();
  private jumpQueued = false;
  private dashQueued = false;
  private downQueued = false;
  private fireQueued = false;
  private specialQueued = false;
  private mouseFireHeld = false;
  private touch = {
    left: false,
    right: false,
    jump: false,
    dash: false,
    down: false,
    fire: false,
    special: false,
  };

  constructor() {
    if (typeof window === 'undefined') return;
    window.addEventListener('keydown', this.onKeyDown, { passive: false });
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
  }

  private onKeyDown = (event: KeyboardEvent): void => {
    if (CAPTURED.has(event.code)) {
      event.preventDefault();
      if (event.repeat) return;
      this.held.add(event.code);
      if (JUMP_KEYS.includes(event.code)) this.jumpQueued = true;
      if (DASH_KEYS.includes(event.code)) this.dashQueued = true;
      if (DOWN_KEYS.includes(event.code)) this.downQueued = true;
      if (FIRE_KEYS.includes(event.code)) this.fireQueued = true;
      if (SPECIAL_KEYS.includes(event.code)) this.specialQueued = true;
    }
  };

  private onKeyUp = (event: KeyboardEvent): void => {
    if (CAPTURED.has(event.code)) {
      event.preventDefault();
      this.held.delete(event.code);
    }
  };

  private onBlur = (): void => {
    this.held.clear();
    this.mouseFireHeld = false;
    this.touch.left = false;
    this.touch.right = false;
    this.touch.jump = false;
    this.touch.dash = false;
    this.touch.down = false;
    this.touch.fire = false;
    this.touch.special = false;
  };

  get left(): boolean {
    return this.touch.left || LEFT_KEYS.some((k) => this.held.has(k));
  }

  get right(): boolean {
    return this.touch.right || RIGHT_KEYS.some((k) => this.held.has(k));
  }

  get down(): boolean {
    return this.touch.down || DOWN_KEYS.some((k) => this.held.has(k));
  }

  get jumpHeld(): boolean {
    return this.touch.jump || JUMP_KEYS.some((k) => this.held.has(k));
  }

  get fireHeld(): boolean {
    return this.mouseFireHeld || this.touch.fire || FIRE_KEYS.some((k) => this.held.has(k));
  }

  consumeJump(): boolean {
    if (!this.jumpQueued) return false;
    this.jumpQueued = false;
    return true;
  }

  consumeDash(): boolean {
    if (!this.dashQueued) return false;
    this.dashQueued = false;
    return true;
  }

  consumeDown(): boolean {
    if (!this.downQueued) return false;
    this.downQueued = false;
    return true;
  }

  consumeFire(): boolean {
    if (this.fireQueued) {
      this.fireQueued = false;
      return true;
    }
    return this.fireHeld;
  }

  consumeSpecial(): boolean {
    if (!this.specialQueued) return false;
    this.specialQueued = false;
    return true;
  }

  setMouseFire(down: boolean): void {
    this.mouseFireHeld = down;
    if (down) this.fireQueued = true;
  }

  triggerSpecial(): void {
    this.specialQueued = true;
  }

  setTouch(
    action: 'left' | 'right' | 'jump' | 'dash' | 'down' | 'fire' | 'special',
    down: boolean,
  ): void {
    this.touch[action] = down;
    if (action === 'jump' && down) this.jumpQueued = true;
    if (action === 'dash' && down) this.dashQueued = true;
    if (action === 'down' && down) this.downQueued = true;
    if (action === 'fire' && down) this.fireQueued = true;
    if (action === 'special' && down) this.specialQueued = true;
  }

  clearTransient(): void {
    this.jumpQueued = false;
    this.dashQueued = false;
    this.downQueued = false;
    this.fireQueued = false;
    this.specialQueued = false;
    this.mouseFireHeld = false;
  }

  destroy(): void {
    if (typeof window === 'undefined') return;
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onBlur);
  }
}

export const input = new InputManager();
