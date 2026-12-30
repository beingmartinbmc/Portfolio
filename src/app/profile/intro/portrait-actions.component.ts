import {ChangeDetectionStrategy, Component, inject, OnDestroy, signal} from '@angular/core';
import {AudioService} from '../../services/audio.service';
import {PlayModeService} from '../../services/play-mode.service';

type Action = 'dollar' | 'aarti' | 'duck';

@Component({
  selector: 'app-portrait-actions',
  templateUrl: './portrait-actions.component.html',
  styleUrl: './portrait-actions.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class PortraitActionsComponent implements OnDestroy {
  private readonly audio = inject(AudioService);
  private timer?: ReturnType<typeof setTimeout>;
  private readonly playMode = inject(PlayModeService);
  private turn = 0;
  readonly scenes = signal<{id: number; action: Action; message: string}[]>([]);
  // Leave the middle of the portrait clear as the notes and petals fall.
  readonly slots = [7, 74, 22, 85, 12, 68, 25, 79, 19, 64, 4, 71];

  play(action: Action): void {
    if (action === 'dollar') this.playMode.tips.update(count => count + 1);
    const tips = this.playMode.tips();
    const message = action === 'dollar' ? `Pixel tips $${tips} · ${tips <= 3 ? '+1 life' : 'Full hearts!'}`
      : action === 'aarti' ? 'Blessings +1' : 'Quack! Bugs gone!';
    this.audio.play(action === 'dollar' ? 'coin' : action === 'aarti' ? 'star' : 'jump');
    // A fresh key replays even the same action, without stacking animations on rapid taps.
    this.scenes.set([{id: ++this.turn, action, message}]);
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.scenes.set([]), 3200);
  }

  ngOnDestroy(): void {
    clearTimeout(this.timer);
  }
}
