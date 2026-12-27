import {ChangeDetectionStrategy, Component, ElementRef, inject, signal, viewChild} from '@angular/core';
import {AchievementsService} from '../../services/achievements.service';
import {AudioService} from '../../services/audio.service';
import {PlayModeService} from '../../services/play-mode.service';
import {COUNTRY_POINTS} from './country-points';
import {TRAVEL_STAMPS} from './travel.data';

const names = new Intl.DisplayNames(['en'], {type: 'region'});

@Component({
  selector: 'app-travel',
  templateUrl: './travel.component.html',
  styleUrl: './travel.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class TravelComponent {
  private readonly achievements = inject(AchievementsService);
  private readonly viewed = new Set([0]);
  private readonly audio = inject(AudioService);
  readonly playMode = inject(PlayModeService);
  private readonly plane = viewChild.required<ElementRef<HTMLElement>>('plane');
  private readonly flight = signal<Animation | null>(null);
  private crossingRegions = false;
  facingLeft = false;
  readonly stamps = TRAVEL_STAMPS.map(stamp => {
    const [longitude, latitude] = COUNTRY_POINTS[stamp.code];
    const x = longitude + 180;
    const y = 90 - latitude;
    // Keep Asia in one frame with headroom for the plane above Japan.
    const inAsiaFrame = x >= 245 && x <= 331 && y >= 53 && y <= 98;
    return {
      ...stamp,
      name: names.of(stamp.code),
      flag: String.fromCodePoint(...Array.from(stamp.code, c => 0x1f1e6 + c.charCodeAt(0) - 65)),
      x, y,
      west: inAsiaFrame ? 240 : Math.max(-5, Math.min(269, x - 48)),
      north: inAsiaFrame ? 39 : Math.max(-14, Math.min(121, y - 32)),
      tile: stamp.art === undefined ? null : `${(stamp.art % 3) * 50}% ${Math.floor(stamp.art / 3) * 50}%`
    };
  });
  readonly route = this.stamps.map(stamp => `${stamp.x},${stamp.y}`).join(' ');
  index = 0;
  world = false;

  get current() { return this.stamps[this.index]!; }
  get west() { return this.current.west; }
  get north() { return this.current.north; }
  get flying() { return !!this.flight(); }
  get showWorld() { return this.world || (this.flying && this.crossingRegions); }

  toggleView(): void {
    this.flight()?.cancel();
    this.flight.set(null);
    this.world = !this.world;
  }

  visit(index: number): void {
    const from = this.current;
    this.index = (index + this.stamps.length) % this.stamps.length;
    if (from === this.current) return;
    this.fly(from);
    if (!this.viewed.has(this.index)) {
      this.viewed.add(this.index);
      if (this.viewed.size === this.stamps.length) this.achievements.unlock('globetrotter');
    }
    this.audio.play('coin');
  }

  private fly(from: TravelComponent['current']): void {
    const plane = this.plane().nativeElement;
    const previous = this.flight();
    const wasWide = this.showWorld;
    this.crossingRegions = from.west !== this.west || from.north !== this.north;
    const wide = this.world || this.crossingRegions;
    const scale = 100 / (wide ? 360 : 96);
    let dx = (this.current.x - from.x) * scale;
    let dy = (this.current.y - from.y) * scale;
    // Redirect from the actual position when the reader skips ahead mid-flight.
    if (previous && wasWide === wide && plane.offsetWidth) {
      const offset = new DOMMatrixReadOnly(getComputedStyle(plane).transform);
      const unit = plane.parentElement!.clientWidth / 100;
      dx -= offset.m41 / unit;
      dy -= offset.m42 / unit;
    }
    previous?.cancel();
    this.facingLeft = dx < 0;
    if (!this.playMode.enabled() || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      this.flight.set(null);
      return;
    }

    // Map-width units keep the arc aligned with the pins as the map resizes.
    const heading = this.facingLeft ? -1 : 1;
    const frames = Array.from({length: 13}, (_, i) => {
      const t = i / 12;
      const x = (t - 1) * dx;
      const y = (t - 1) * dy - 16 * t * (1 - t);
      const pitch = Math.atan2(dy + 32 * t - 16, Math.abs(dx)) * heading * Math.sin(Math.PI * t) * .55;
      return {transform: `translate(${x}cqw, ${y}cqw) rotate(${pitch}rad)`};
    });
    const animation = plane.animate(frames, {
      duration: Math.min(1500, 850 + Math.hypot(dx, dy) * 12), easing: 'ease-in-out'
    });
    this.flight.set(animation);
    animation.onfinish = () => {
      if (this.flight() === animation) this.flight.set(null);
    };
  }
}
