import { computed, Injectable, signal } from '@angular/core';

const STORAGE_KEY = 'portfolio_play_mode';

/**
 * First visits start in play mode. The header toggle persists a quieter view that
 * turns off the game UI (XP bar, toasts, level-ups, mini-map, cursor trail, sounds) and switches
 * `.play-only` labels to their `.pro-only` counterparts via the `play-mode` class on <html>.
 */
@Injectable({ providedIn: 'root' })
export class PlayModeService {
  readonly enabled = signal(readStored());
  readonly tips = signal(0);
  readonly bonusLives = computed(() => Math.min(3, this.tips()));

  constructor() {
    applyClass(this.enabled());
  }

  toggle(): void {
    this.set(!this.enabled());
  }

  set(on: boolean): void {
    this.enabled.set(on);
    if (!on) this.tips.set(0);
    applyClass(on);
    try { localStorage.setItem(STORAGE_KEY, String(on)); } catch { /* storage blocked: session-only */ }
  }
}

function readStored(): boolean {
  try { return localStorage.getItem(STORAGE_KEY) !== 'false'; } catch { return true; }
}

function applyClass(on: boolean): void {
  document.documentElement.classList.toggle('play-mode', on);
}
