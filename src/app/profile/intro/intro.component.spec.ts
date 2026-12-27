import { ComponentFixture, TestBed, waitForAsync } from '@angular/core/testing';

import { IntroComponent } from './intro.component';
import { AchievementsService } from '../../services/achievements.service';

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
      providers: [{ provide: AchievementsService, useValue: achievements }],
    }).compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(IntroComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
    fixture.detectChanges();
  });

  it('shows each career metric', () => {
    expect(component).toBeTruthy();
    expect(component.heroMetrics.length).toBe(4);
    expect(fixture.nativeElement.querySelectorAll('.metric-card').length).toBe(component.heroMetrics.length);
    expect(component.socialLinks).toBeTruthy();
    expect(component.documentLinks).toBeTruthy();
  });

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
