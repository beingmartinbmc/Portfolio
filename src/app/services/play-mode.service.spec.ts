import { TestBed } from '@angular/core/testing';
import { PlayModeService } from './play-mode.service';

describe('PlayModeService', () => {
  const create = () => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({});
    return TestBed.inject(PlayModeService);
  };

  afterEach(() => {
    localStorage.removeItem('portfolio_play_mode');
    document.documentElement.classList.remove('play-mode');
  });

  it('starts new visitors in play mode', () => {
    localStorage.removeItem('portfolio_play_mode');
    const service = create();
    expect(service.enabled()).toBeTrue();
    expect(document.documentElement.classList).toContain('play-mode');
  });

  it('toggles the html class and persists the choice', () => {
    const service = create();
    service.set(true);
    service.toggle();
    expect(service.enabled()).toBeFalse();
    expect(document.documentElement.classList).not.toContain('play-mode');
    expect(localStorage.getItem('portfolio_play_mode')).toBe('false');
    expect(create().enabled()).toBeFalse();
  });

  it('limits bonus lives and clears virtual tips when play mode ends', () => {
    const service = create();
    service.tips.set(12);
    expect(service.bonusLives()).toBe(3);
    service.set(false);
    expect(service.tips()).toBe(0);
    expect(service.bonusLives()).toBe(0);
  });

  it('still works when storage is blocked', () => {
    spyOn(Storage.prototype, 'getItem').and.throwError('blocked');
    spyOn(Storage.prototype, 'setItem').and.throwError('blocked');
    const service = create();
    expect(service.enabled()).toBeTrue();
    expect(() => service.toggle()).not.toThrow();
    expect(service.enabled()).toBeFalse();
  });
});
