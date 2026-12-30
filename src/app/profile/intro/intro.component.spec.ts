import { ComponentFixture, TestBed, fakeAsync, tick, waitForAsync } from '@angular/core/testing';

import { IntroComponent } from './intro.component';
import { calculateTotalExperience } from '../experience/experience.data';
import { AchievementsService } from '../../services/achievements.service';
import { PlayModeService } from '../../services/play-mode.service';

describe('IntroComponent', () => {
  let component: IntroComponent;
  let fixture: ComponentFixture<IntroComponent>;
  let achievements: jasmine.SpyObj<AchievementsService>;

  beforeEach(waitForAsync(() => {
    achievements = jasmine.createSpyObj('AchievementsService', [
      'trackResumeDownload',
      'trackSocialClick',
    ]);

    TestBed.configureTestingModule({
      imports: [IntroComponent],
      providers: [
        { provide: AchievementsService, useValue: achievements },
        PlayModeService,
      ],
    }).compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(IntroComponent);
    component = fixture.componentInstance;
    component.playMode.set(true);
    fixture.detectChanges();
    fixture.detectChanges();
  });

  it('shows each career metric', () => {
    expect(component).toBeTruthy();
    expect(component.heroMetrics.length).toBe(4);
    expect(fixture.nativeElement.querySelectorAll('.metric-card').length).toBe(component.heroMetrics.length);
    expect(fixture.nativeElement.querySelector('.metric-card strong').textContent).toBe(calculateTotalExperience());
    expect(component.heroMetrics.slice(1).map(({value, label}) => [value, label])).toEqual([
      ['50K+', 'Concurrent sessions'],
      ['-95%', 'Issue detection time'],
      ['-72%', 'Alert investigation time'],
    ]);
    expect(component.socialLinks).toBeTruthy();
    expect(component.documentLinks).toBeTruthy();
  });

  it('replays portrait actions, replaces the previous effect and clears after the last tap', fakeAsync(() => {
    const portrait: HTMLElement = fixture.nativeElement.querySelector('.character');
    const [tip, aarti, duck] = Array.from(portrait.querySelectorAll('button'));
    tip!.click();
    fixture.detectChanges();
    expect(portrait.textContent).toContain('Pixel tips $1');
    tick(500);
    tip!.click();
    fixture.detectChanges();
    expect(portrait.textContent).toContain('Pixel tips $2');
    expect(fixture.nativeElement.querySelectorAll('.bonus-heart').length).toBe(2);
    aarti!.click();
    fixture.detectChanges();
    expect(portrait.querySelector('.thali')).not.toBeNull();
    duck!.click();
    fixture.detectChanges();
    expect(portrait.querySelector('.thali')).toBeNull();
    expect(portrait.querySelectorAll('.duckling').length).toBe(5);
    expect(component.playMode.tips()).toBe(2);
    tick(2800);
    fixture.detectChanges();
    expect(portrait.querySelectorAll('.scene').length).toBe(1);
    tick(400);
    fixture.detectChanges();
    expect(portrait.querySelector('.scene')).toBeNull();
  }));

  it('links the hero to projects, resume and email', () => {
    const actions: HTMLAnchorElement[] = Array.from(fixture.nativeElement.querySelectorAll('.hero-actions a'));
    expect(actions.map(a => a.getAttribute('href'))).toEqual([
      '#publications',
      component.documentLinks.resume,
    ]);
    expect(fixture.nativeElement.querySelector('a[aria-label="Email Ankit"]').href).toBe(`mailto:${component.contactLinks.email}`);
    actions[1]!.dispatchEvent(new MouseEvent('click', { cancelable: true }));
    expect(achievements.trackResumeDownload).toHaveBeenCalled();
  });

  it('trackResumeDownload delegates to the achievements service', () => {
    component.trackResumeDownload();
    expect(achievements.trackResumeDownload).toHaveBeenCalled();
  });

  it('trackSocialClick delegates to the achievements service', () => {
    component.trackSocialClick();
    expect(achievements.trackSocialClick).toHaveBeenCalled();
  });
});
