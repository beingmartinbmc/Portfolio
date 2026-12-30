import { Component, OnDestroy, ViewChild, ElementRef, HostListener, inject, NgZone, ChangeDetectorRef, ChangeDetectionStrategy } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { firstValueFrom, Subject, takeUntil, timeout } from 'rxjs';
import { environment } from '../../../environments/environment';
import { createOpenAiProxyRequest, getAiResponseText } from '../../config/api-config';
import { MarioEngine } from './game/mario-engine';
import { setMarioAudioContext } from './game/mario-audio';
import {
  generateProceduralLevel, parseLevelFromAI, buildLevelFromData,
  getLevelGenerationPrompt, validateAILevelData, LevelConfig
} from './game/mario-level-generator';
import { Level } from './game/mario-entities';
import {PlayModeService} from '../../services/play-mode.service';
import { STAGES } from './ai-quiz-game.data';
import { AchievementsService } from '../../services/achievements.service';
import { AudioService } from '../../services/audio.service';

type ViewState = 'setup' | 'loading' | 'playing' | 'results';

interface WebkitFullscreenElement extends HTMLElement {
  webkitRequestFullscreen?: () => Promise<void> | void;
}

interface WebkitFullscreenDocument extends Document {
  webkitExitFullscreen?: () => Promise<void> | void;
  readonly webkitFullscreenElement?: Element | null;
}

@Component({
  selector: 'app-ai-quiz-game',
  templateUrl: './ai-quiz-game.component.html',
  styleUrls: ['./ai-quiz-game.component.scss'],
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class AiQuizGameComponent implements OnDestroy {
  @ViewChild('gameCanvas') canvasRef!: ElementRef<HTMLCanvasElement>;
  @ViewChild('gameWrapper') wrapperRef!: ElementRef<HTMLElement>;

  viewState: ViewState = 'setup';
  readonly playMode = inject(PlayModeService);
  readonly stages = STAGES;
  stageIndex = 0;
  paused = false;
  private readonly skipGeneration = new Subject<void>();
  private inView = true;
  private previousStomps = 0;

  get stage() { return this.stages[this.stageIndex]!; }
  get finalStage(): boolean { return this.stageIndex === this.stages.length - 1; }

  score = 0;
  coins = 0;
  lives = 3;

  won = false;
  enemiesStomped = 0;
  /** Game fills the viewport. Plain CSS (not only the Fullscreen API), because iPhone Safari can't fullscreen a div. */
  isFullscreen = false;
  /** Direction currently held on the touch pad: -1 left, 1 right, 0 none. */
  padDir: -1 | 0 | 1 = 0;

  private engine: MarioEngine | null = null;
  private resizeObserver: ResizeObserver | null = null;
  private visibilityObserver: IntersectionObserver | null = null;
  private fullscreenHandler: (() => void) | null = null;
  private canvasResize: (() => void) | null = null;
  private readonly destroy$ = new Subject<void>();
  private destroyed = false;

  constructor(
    private http: HttpClient,
    private zone: NgZone,
    private cdr: ChangeDetectorRef,
    private achievementsService: AchievementsService,
    private audio: AudioService,
  ) {
    this.audio.enabled$.pipe(takeUntil(this.destroy$)).subscribe(() => {
      if (this.viewState === 'playing' || this.viewState === 'loading') this.syncSound();
      this.cdr.markForCheck();
    });
  }

  get soundOn(): boolean {
    return this.audio.enabled;
  }

  toggleSound(): void {
    this.audio.toggle();
  }

  private syncSound(): void {
    setMarioAudioContext(this.soundOn ? this.audio.ensureContext() : null);
  }

  ngOnDestroy(): void {
    this.destroyed = true;
    this.destroy$.next();
    this.destroy$.complete();
    this.stopActiveGame();
  }

  async startGame(): Promise<void> {
    if (this.viewState === 'loading' || this.viewState === 'playing') return;
    this.syncSound();
    if (this.won && !this.finalStage) {
      this.stageIndex++;
    } else {
      this.stageIndex = 0;
      this.score = 0;
      this.coins = 0;
      this.lives = 3 + this.playMode.bonusLives();
      this.enemiesStomped = 0;
    }
    this.previousStomps = this.enemiesStomped;
    this.won = false;
    this.viewState = 'loading';
    this.cdr.markForCheck();

    const { difficulty, category } = this.stage;
    const config: LevelConfig = { difficulty, category, levelType: 'ground' };
    const generated = await this.generateAILevel(config);
    if (this.destroyed) return;
    const level = generated ?? generateProceduralLevel(config);
    this.viewState = 'playing';
    this.cdr.detectChanges();
    // A phone-sized inline canvas is too small to play on, so touch devices start expanded.
    if (typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches) this.setExpanded(true);

    this.zone.runOutsideAngular(() => {
      requestAnimationFrame(() => {
        if (!this.destroyed && this.viewState === 'playing') this.initGame(level);
      });
    });
  }

  private initGame(level: Level): void {
    const canvas = this.canvasRef.nativeElement;
    const container = canvas.parentElement!;

    this.engine = new MarioEngine(canvas, {
      onDeath: () => this.zone.run(() => this.finishStage(false)),
      onWin: () => this.zone.run(() => this.finishStage(true)),
      onScoreChange: (s, c, l) => this.zone.run(() => {
        this.score = s;
        this.coins = c;
        this.lives = l;
        this.cdr.markForCheck();
      }),
    });

    const resize = () => {
      const w = container.clientWidth;
      const h = this.isFullscreen
        ? container.clientHeight
        : Math.round(Math.min(w * 0.5625, 480));
      canvas.style.width = w + 'px';
      canvas.style.height = h + 'px';
      this.engine?.resize(w, h);
    };

    resize();
    this.resizeObserver = new ResizeObserver(resize);
    this.resizeObserver.observe(container);
    this.canvasResize = resize;

    this.engine.loadLevel(level, this.stageIndex);
    Object.assign(this.engine.player, { score: this.score, coins: this.coins, lives: this.lives });
    this.engine.start();
    canvas.focus({ preventScroll: true });
    if (this.paused) this.engine.pause();

    this.visibilityObserver = new IntersectionObserver(([entry]) => {
      this.inView = !!entry?.isIntersecting;
      if (this.inView && !this.paused) this.engine?.resume();
      else this.engine?.pause();
    }, { threshold: 0.2 });
    this.visibilityObserver.observe(container);

    if (!this.fullscreenHandler) {
      this.fullscreenHandler = () => this.handleFullscreenChange();
      document.addEventListener('fullscreenchange', this.fullscreenHandler);
      document.addEventListener('webkitfullscreenchange', this.fullscreenHandler);
    }
  }

  playNow(): void {
    this.skipGeneration.next();
  }

  @HostListener('window:blur')
  pauseOnBlur(): void {
    if (!this.paused) this.togglePause();
  }

  @HostListener('window:keydown.escape', ['$event'])
  togglePause(event?: Event): void {
    if (this.viewState !== 'playing' || !this.inView || (event instanceof KeyboardEvent && event.repeat)) return;
    this.paused = !this.paused;
    if (this.paused) {
      this.engine?.pause();
      this.padRelease();
    } else {
      this.syncSound();
      this.engine?.resume();
      this.canvasRef.nativeElement.focus({ preventScroll: true });
    }
  }

  private finishStage(won: boolean): void {
    if (!this.engine) return;
    this.won = won;
    const { score, coins, lives } = this.engine.player;
    this.score = score;
    this.coins = coins;
    this.lives = lives;
    this.enemiesStomped = this.previousStomps + this.engine.enemiesStomped;
    if (!won || this.finalStage) this.achievementsService.trackGameScore(score);
    this.viewState = 'results';
    this.stopActiveGame();
    this.cdr.markForCheck();
  }

  restartGame(): void {
    this.stopActiveGame();
    this.stageIndex = 0;
    this.won = false;
    this.viewState = 'setup';
    this.cdr.markForCheck();
  }

  touchLeft(active: boolean): void { this.engine?.getControls().setTouchLeft(active); }
  touchRight(active: boolean): void { this.engine?.getControls().setTouchRight(active); }
  touchJump(active: boolean): void { this.engine?.getControls().setTouchJump(active); }
  touchFire(active: boolean): void { this.engine?.getControls().setTouchFire(active); }
  touchDown(active: boolean): void { this.engine?.getControls().setTouchDown(active); }

  /**
   * The ◀ ▶ pad tracks one finger by position, not by which button it landed on, so sliding the
   * thumb across the middle reverses direction without lifting. Pointer capture keeps the events
   * flowing when the finger drifts off the pad.
   */
  padMove(event: PointerEvent): void {
    const pad = event.currentTarget as HTMLElement;
    if (event.type === 'pointerdown') pad.setPointerCapture?.(event.pointerId);
    else if (!pad.hasPointerCapture?.(event.pointerId)) return;
    const rect = pad.getBoundingClientRect();
    const offset = (event.clientX - (rect.left + rect.width / 2)) / (rect.width / 2);
    // ponytail: fixed 10% dead zone in the middle; widen it if thumbs jitter between directions.
    this.setPadDir(offset < -0.1 ? -1 : offset > 0.1 ? 1 : 0);
  }

  padRelease(): void { this.setPadDir(0); }

  private setPadDir(dir: -1 | 0 | 1): void {
    if (dir === this.padDir) return;
    this.padDir = dir;
    this.touchLeft(dir === -1);
    this.touchRight(dir === 1);
  }

  async toggleFullscreen(): Promise<void> {
    const el = this.wrapperRef?.nativeElement as WebkitFullscreenElement | undefined;
    if (!el) return;

    const fullscreenDocument = document as WebkitFullscreenDocument;

    // The expanded layout is plain CSS, so it works even where the Fullscreen API is missing
    // (iPhone Safari) or denied; the API below is a best-effort extra that hides browser chrome.
    if (!document.fullscreenElement && !this.isFullscreen) {
      this.setExpanded(true);
      try {
        if (el.requestFullscreen) await el.requestFullscreen();
        else if (el.webkitRequestFullscreen) await el.webkitRequestFullscreen();
      } catch {
        // Fullscreen API unavailable / blocked — the CSS-expanded layout still applies
      }
    } else {
      this.setExpanded(false);
      try {
        if (!document.fullscreenElement) return;
        if (document.exitFullscreen) await document.exitFullscreen();
        else if (fullscreenDocument.webkitExitFullscreen) await fullscreenDocument.webkitExitFullscreen();
      } catch {
        // ignore
      }
    }
  }

  private handleFullscreenChange(): void {
    const fsEl = document.fullscreenElement
      || (document as WebkitFullscreenDocument).webkitFullscreenElement;
    this.zone.run(() => this.setExpanded(!!fsEl));
  }

  /** Fills (or releases) the viewport and locks page scroll so a thumb on the game never drags the page. */
  private setExpanded(on: boolean): void {
    this.isFullscreen = on;
    document.documentElement.classList.toggle('mario-immersive', on);
    this.cdr.detectChanges();
    // Re-fit the canvas to the new container size after the layout settles
    requestAnimationFrame(() => this.canvasResize?.());
  }

  private async generateAILevel(config: LevelConfig): Promise<Level | null> {
    const prompt = getLevelGenerationPrompt(this.stage.category, config.difficulty, config.levelType);
    try {
      const response = await firstValueFrom(this.http.post(
        environment.aiApiUrl,
        createOpenAiProxyRequest([
          { role: 'system', content: 'Return only valid JSON. No markdown. No explanation.' },
          { role: 'user', content: prompt },
        ], 2500),
        { headers: new HttpHeaders({ 'Content-Type': 'application/json' }) },
      ).pipe(
        // A complete level is ~1,200 tokens and about 15s. 1,000 tokens comes back
        // truncated, and gpt-5-nano can spend that whole cap on hidden reasoning.
        timeout({ first: 25_000 }),
        takeUntil(this.skipGeneration),
        takeUntil(this.destroy$),
      ));

      const content = getAiResponseText(response);
      if (content) {
        const parsed = parseLevelFromAI(content);
        if (parsed) {
          const validation = validateAILevelData(parsed, config);
          if (validation.valid) {
            return buildLevelFromData(parsed, config);
          }
          console.warn('AI level rejected by validator:', validation.issues);
        }
      }
    } catch {
      // Cancellation, a timeout or an offline gateway all use the local course.
    }
    return null;
  }

  handleControlKey(
    event: KeyboardEvent,
    control: 'left' | 'right' | 'jump' | 'fire' | 'down',
    active: boolean,
  ): void {
    if (event.key !== ' ' && event.key !== 'Enter') {
      return;
    }
    event.preventDefault();
    const handlers = {
      left: (pressed: boolean) => this.touchLeft(pressed),
      right: (pressed: boolean) => this.touchRight(pressed),
      jump: (pressed: boolean) => this.touchJump(pressed),
      fire: (pressed: boolean) => this.touchFire(pressed),
      down: (pressed: boolean) => this.touchDown(pressed),
    };
    handlers[control](active);
  }

  private stopActiveGame(): void {
    setMarioAudioContext(null);
    this.engine?.stop();
    this.engine = null;
    this.inView = true;
    this.paused = false;
    this.resizeObserver?.disconnect();
    this.resizeObserver = null;
    this.visibilityObserver?.disconnect();
    this.visibilityObserver = null;
    this.canvasResize = null;

    if (this.fullscreenHandler) {
      document.removeEventListener('fullscreenchange', this.fullscreenHandler);
      document.removeEventListener('webkitfullscreenchange', this.fullscreenHandler);
      this.fullscreenHandler = null;
    }
    if (document.fullscreenElement) {
      document.exitFullscreen?.().catch(() => {});
    }
    this.isFullscreen = false;
    this.padDir = 0;
    document.documentElement.classList.remove('mario-immersive');
  }

}
