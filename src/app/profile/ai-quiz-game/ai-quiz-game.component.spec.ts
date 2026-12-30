import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { ElementRef } from '@angular/core';

import { AiQuizGameComponent } from './ai-quiz-game.component';
import { MarioEngine } from './game/mario-engine';
import { environment } from '../../../environments/environment';

describe('AiQuizGameComponent', () => {
  let component: AiQuizGameComponent;
  let fixture: ComponentFixture<AiQuizGameComponent>;
  let httpMock: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AiQuizGameComponent, HttpClientTestingModule],
    }).compileComponents();

    fixture = TestBed.createComponent(AiQuizGameComponent);
    component = fixture.componentInstance;
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    component.ngOnDestroy();
  });

  it('should create with sensible defaults', () => {
    expect(component).toBeTruthy();
    expect(component.viewState).toBe('setup');
    expect(component.stage.difficulty).toBe('Easy');
    expect(component.stages.length).toBe(3);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.start-btn').textContent).toContain('Start run');
  });

  it('cancels a slow request on Play now and carries lives, coins and score forward', fakeAsync(() => {
    spyOn(MarioEngine.prototype, 'start');
    component.playMode.tips.set(8);
    for (const [index, stage] of component.stages.entries()) {
      component.startGame();
      const request = httpMock.expectOne(environment.aiApiUrl);
      const prompt = request.request.body.messages[1].content;
      expect(prompt).toContain('"' + stage.difficulty + '" difficulty');
      expect(prompt).toContain('"levelType": "ground"');
      component.playNow();
      expect(request.cancelled).toBeTrue();
      tick(20);
      const engine = component['engine']!;
      expect(engine.player.lives).toBe(6 - index);
      expect(engine.player.score).toBe(index * 250);
      expect(engine.player.coins).toBe(index * 3);
      engine.player.lives--;
      engine.player.score += 250;
      engine.player.coins += 3;
      engine.enemiesStomped = 2;
      component['finishStage'](true);
    }
    expect(component.finalStage).toBeTrue();
    expect(component.enemiesStomped).toBe(6);
    component.startGame();
    expect(component.stageIndex).toBe(0);
    expect(component.score).toBe(0);
    httpMock.expectOne(environment.aiApiUrl).flush({});
    tick(20);
  }));

  it('restartGame returns to the setup view', () => {
    component.viewState = 'results';
    component.restartGame();
    expect(component.viewState).toBe('setup');
  });

  it('starts with fullscreen disabled', () => {
    expect(component.isFullscreen).toBeFalse();
  });

  it('toggleFullscreen is a no-op when the wrapper ref is missing', async () => {
    component.wrapperRef = undefined as any;
    await expectAsync(component.toggleFullscreen()).toBeResolved();
  });

  it('toggleFullscreen requests fullscreen on the wrapper element when not active', async () => {
    const el = document.createElement('div');
    const requestSpy = jasmine.createSpy('requestFullscreen').and.resolveTo();
    (el as any).requestFullscreen = requestSpy;
    component.wrapperRef = new ElementRef(el);

    // Ensure document is treated as not currently in fullscreen.
    spyOnProperty(document, 'fullscreenElement', 'get').and.returnValue(null);

    await component.toggleFullscreen();
    expect(requestSpy).toHaveBeenCalled();
  });

  it('toggleFullscreen exits fullscreen when already active', async () => {
    const el = document.createElement('div');
    component.wrapperRef = new ElementRef(el);

    spyOnProperty(document, 'fullscreenElement', 'get').and.returnValue(el);
    const exitSpy = spyOn(document, 'exitFullscreen').and.resolveTo();

    await component.toggleFullscreen();
    expect(exitSpy).toHaveBeenCalled();
  });

  it('handleFullscreenChange syncs the isFullscreen flag from the document', () => {
    spyOnProperty(document, 'fullscreenElement', 'get').and.returnValue(document.createElement('div'));
    (component as any).handleFullscreenChange();
    expect(component.isFullscreen).toBeTrue();
  });

  it('touch controls are safe to call without an active engine', () => {
    expect(() => {
      component.touchLeft(true);
      component.touchRight(true);
      component.touchJump(true);
      component.touchFire(true);
      component.touchDown(true);
    }).not.toThrow();
  });

  it('the touch pad follows one finger: slide reverses direction, centre and release stop', () => {
    const controls = jasmine.createSpyObj('controls', ['setTouchLeft', 'setTouchRight']);
    (component as any).engine = { getControls: () => controls, stop: () => {} };
    let captured = false;
    const pad = {
      setPointerCapture: () => { captured = true; },
      hasPointerCapture: () => captured,
      getBoundingClientRect: () => ({ left: 0, width: 100 }),
    } as unknown as HTMLElement;
    const event = (type: string, clientX: number) =>
      ({ type, pointerId: 1, clientX, currentTarget: pad }) as unknown as PointerEvent;

    component.padMove(event('pointerdown', 10));
    expect(component.padDir).toBe(-1);
    expect(controls.setTouchLeft).toHaveBeenCalledWith(true);

    component.padMove(event('pointermove', 90)); // slid across without lifting
    expect(component.padDir).toBe(1);
    expect(controls.setTouchLeft).toHaveBeenCalledWith(false);
    expect(controls.setTouchRight).toHaveBeenCalledWith(true);

    component.padMove(event('pointermove', 52)); // inside the 10% dead zone
    expect(component.padDir).toBe(0);

    component.padMove(event('pointermove', 5));
    component.padRelease();
    expect(component.padDir).toBe(0);
    expect(controls.setTouchLeft.calls.mostRecent().args).toEqual([false]);
  });

  it('a pad move without pointer capture is ignored (mouse hovering over the pad)', () => {
    const pad = {
      hasPointerCapture: () => false,
      getBoundingClientRect: () => ({ left: 0, width: 100 }),
    } as unknown as HTMLElement;
    component.padMove({ type: 'pointermove', pointerId: 1, clientX: 5, currentTarget: pad } as unknown as PointerEvent);
    expect(component.padDir).toBe(0);
  });

  it('startGame falls back to a procedural level when the AI request fails', fakeAsync(() => {
    // Provide a canvas so initGame can run.
    const canvas = document.createElement('canvas');
    const container = document.createElement('div');
    container.appendChild(canvas);
    component.canvasRef = new ElementRef(canvas);

    const promise = component.startGame();
    expect(component.viewState).toBe('loading');

    const req = httpMock.expectOne(environment.aiApiUrl);
    req.flush('not json at all', { status: 500, statusText: 'Server Error' });

    tick();
    promise.then(() => {
      expect(component.viewState).toBe('playing');
    });
    tick(300);
    // stop the engine that initGame may have created
    component.ngOnDestroy();
  }));

  it('loads a validated nested gateway payload with its own labels and rewards', fakeAsync(() => {
    spyOn(MarioEngine.prototype, 'start');
    component.startGame();
    const req = httpMock.expectOne(environment.aiApiUrl);
    const data = {
      levelType: 'ground',
      platforms: [
        { x: 0, y: 12, width: 21, type: 'ground' },
        { x: 23, y: 12, width: 41, type: 'ground' },
        { x: 66, y: 12, width: 30, type: 'ground' },
        ...[36, 77].map(x => ({x, y: 10, width: 2, type: 'pipe'})),
        ...[10, 25, 43, 55].map(x => ({x, y: 9, width: 2, type: 'brick', label: 'RPC'}))
      ],
      questionBlocks: [6, 15, 30, 41, 46, 53, 59, 70].map(x => ({x, y: 8, keyword: 'AI test', reward: 'star'})),
      coins: Array.from({length: 24}, (_, x) => ({x: x + 4, y: 7})),
      enemies: [12, 29, 40, 46, 52, 70, 74, 83].map(x => ({x, y: 11, type: 'goomba', keyword: 'Bug ' + x})),
      flagPole: {x: 92},
    };
    req.flush({data: {choices: [{message: {content: JSON.stringify(data)}}]}});
    tick(20);
    const level = component['engine']!.level;
    expect(level.questionBlocks[0]!.keyword).toBe('AI test');
    expect(level.questionBlocks[0]!.reward).toBe('star');
    expect(level.enemies[0]!.x).toBe(12 * 32);
    expect(level.flagPole.x).toBe(92 * 32);
  }));
});
