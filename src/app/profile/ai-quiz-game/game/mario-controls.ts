export interface InputState {
  left: boolean;
  right: boolean;
  jump: boolean;
  fire: boolean;
  run: boolean;
  down: boolean;
}

export class MarioControls {
  private pendingJump = false;
  private state: InputState = { left: false, right: false, jump: false, fire: false, run: false, down: false };
  private keydownHandler: (e: KeyboardEvent) => void;
  private keyupHandler: (e: KeyboardEvent) => void;

  constructor() {
    this.keydownHandler = (e: KeyboardEvent) => this.onKeyDown(e);
    this.keyupHandler = (e: KeyboardEvent) => this.onKeyUp(e);
  }

  bind(): void {
    window.addEventListener('keydown', this.keydownHandler);
    window.addEventListener('keyup', this.keyupHandler);
  }

  unbind(): void {
    window.removeEventListener('keydown', this.keydownHandler);
    window.removeEventListener('keyup', this.keyupHandler);
    this.reset();
  }

  reset(): void {
    this.pendingJump = false;
    this.state = { left: false, right: false, jump: false, fire: false, run: false, down: false };
  }

  getState(): InputState {
    // A quick tap can begin and end between frames, losing both the jump and its sound.
    const jump = this.state.jump || this.pendingJump;
    this.pendingJump = false;
    return { ...this.state, jump };
  }

  setTouchLeft(active: boolean): void { this.state.left = active; }
  setTouchRight(active: boolean): void { this.state.right = active; }
  setTouchJump(active: boolean): void {
    if (active) this.pendingJump = true;
    this.state.jump = active;
  }
  setTouchFire(active: boolean): void { this.state.fire = active; this.state.run = active; }
  setTouchRun(active: boolean): void { this.state.run = active; }
  setTouchDown(active: boolean): void { this.state.down = active; }

  private onKeyDown(e: KeyboardEvent): void {
    // Listeners are window-wide: never steal keys from text fields or browser shortcuts.
    if (e.defaultPrevented || isTypingTarget(e.target) || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.code === 'Space' && e.target instanceof HTMLButtonElement) return;
    switch (e.code) {
      case 'ArrowLeft':
      case 'KeyA':
        this.state.left = true;
        e.preventDefault();
        break;
      case 'ArrowRight':
      case 'KeyD':
        this.state.right = true;
        e.preventDefault();
        break;
      case 'ArrowUp':
      case 'KeyW':
      case 'Space':
        this.state.jump = true;
        e.preventDefault();
        break;
      case 'KeyX':
      case 'KeyZ':
      case 'ShiftLeft':
      case 'ShiftRight':
        this.state.fire = true;
        this.state.run = true;
        e.preventDefault();
        break;
      case 'ArrowDown':
      case 'KeyS':
        this.state.down = true;
        e.preventDefault();
        break;
    }
  }

  private onKeyUp(e: KeyboardEvent): void {
    switch (e.code) {
      case 'ArrowLeft':
      case 'KeyA':
        this.state.left = false;
        break;
      case 'ArrowRight':
      case 'KeyD':
        this.state.right = false;
        break;
      case 'ArrowUp':
      case 'KeyW':
      case 'Space':
        this.state.jump = false;
        break;
      case 'KeyX':
      case 'KeyZ':
      case 'ShiftLeft':
      case 'ShiftRight':
        this.state.fire = false;
        this.state.run = false;
        break;
      case 'ArrowDown':
      case 'KeyS':
        this.state.down = false;
        break;
    }
  }
}

function isTypingTarget(target: EventTarget | null): boolean {
  const el = target as HTMLElement | null;
  return !!el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName ?? ''));
}
