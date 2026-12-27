import { Component, OnInit, OnDestroy, ChangeDetectionStrategy, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ScrollXpService } from '../../services/scroll-xp.service';
import { AudioService } from '../../services/audio.service';
import { Subscription } from 'rxjs';

@Component({
  selector: 'app-level-up-overlay',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div role="status" aria-live="polite">
    @if (show) {
      <div class="levelup-overlay">
        <div class="levelup-card">
          <div class="levelup-stars" aria-hidden="true">
            @for (s of stars; track s) {
              <span class="lu-star" [style.--i]="s">⭐</span>
            }
          </div>
          <div class="levelup-icon" aria-hidden="true">🍄</div>
          <div class="levelup-label">LEVEL UP!</div>
          <div class="levelup-level">LVL {{ level }}</div>
          <div class="levelup-title">{{ title }}</div>
        </div>
      </div>
    }
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: [`
    .levelup-overlay {
      position: fixed;
      bottom: 1.25rem;
      left: 1.25rem;
      z-index: 9999;
      pointer-events: none;
    }
    .levelup-card {
      display: grid;
      grid-template-columns: auto 1fr auto;
      align-items: center;
      gap: 0 .65rem;
      background: #171837;
      border: 2px solid #7a74b0;
      border-radius: .75rem;
      padding: .7rem 1.2rem;
      box-shadow: 0 5px #070726;
      animation: cardPop .35s ease-out;
    }

    @keyframes cardPop {
      0% { transform: scale(0.5); opacity: 0; }
      60% { transform: scale(1.1); }
      100% { transform: scale(1); opacity: 1; }
    }

    .levelup-icon {
      font-size: 2rem;
      grid-row: span 2;
      animation: iconSpin 0.8s ease;
    }

    @keyframes iconSpin {
      from { transform: rotate(-20deg) scale(0.5); }
      to { transform: rotate(0) scale(1); }
    }

    .levelup-label {
      font: 400 1.6rem/1 var(--arcade);
      grid-column: span 2;
      color: #fbbf24;
      text-shadow: 0 0 20px rgba(251, 191, 36, 0.8), 0 2px #9f4115;
      letter-spacing: 0.1em;
      margin: 0;
      animation: labelGlow 1s ease-in-out infinite alternate;
    }

    @keyframes labelGlow {
      from { text-shadow: 0 0 20px rgba(251, 191, 36, 0.8), 0 2px #9f4115; }
      to { text-shadow: 0 0 32px rgba(251, 191, 36, 1), 0 2px #9f4115; }
    }

    .levelup-level {
      font-family: var(--font-pixel);
      font-size: 0.8rem;
      color: #22c55e;
      font-weight: bold;
    }

    .levelup-title {
      font-size: .9rem;
      font-weight: 700;
      color: #f8fafc;
    }

    .levelup-stars {
      position: absolute;
      inset: 0;
      pointer-events: none;
    }

    .lu-star {
      position: absolute;
      top: 50%;
      left: 50%;
      font-size: 1.2rem;
      animation: starBurst 1.2s ease-out forwards;
      animation-delay: calc(var(--i) * 0.06s);
      opacity: 0;
    }

    @keyframes starBurst {
      0% { opacity: 1; transform: translate(-50%, -50%) scale(0.5); }
      100% {
        opacity: 0;
        transform: translate(
          calc(-50% + cos(calc(var(--i) * 45deg)) * 140px),
          calc(-50% + sin(calc(var(--i) * 45deg)) * 140px)
        ) scale(1.2);
      }
    }
  `]
})
export class LevelUpOverlayComponent implements OnInit, OnDestroy {
  show = false;
  level = 1;
  title = '';
  stars = Array.from({ length: 8 }, (_, i) => i);
  private sub!: Subscription;
  private hideTimer?: ReturnType<typeof setTimeout>;

  constructor(private scrollXp: ScrollXpService, private audio: AudioService, private cdr: ChangeDetectorRef) {}

  ngOnInit(): void {
    this.sub = this.scrollXp.levelUp$.subscribe(event => {
      this.level = event.level;
      this.title = event.title;
      this.show = true;
      this.audio.play('levelUp');
      this.cdr.markForCheck();
      clearTimeout(this.hideTimer);
      this.hideTimer = setTimeout(() => { this.show = false; this.cdr.markForCheck(); }, 2500);
    });
  }

  ngOnDestroy(): void {
    clearTimeout(this.hideTimer);
    this.sub?.unsubscribe();
  }
}
