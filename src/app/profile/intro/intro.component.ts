import {Component, ChangeDetectionStrategy, inject} from '@angular/core';
import {CONTACT_LINKS, DOCUMENT_LINKS, SOCIAL_LINKS} from '../../config/profile-links';
import {AchievementsService} from '../../services/achievements.service';
import {PlayModeService} from '../../services/play-mode.service';
import {HERO_METRICS} from './intro.data';
import {PortraitActionsComponent} from './portrait-actions.component';

@Component({
  selector: 'app-intro',
  imports: [PortraitActionsComponent],
  templateUrl: './intro.component.html',
  styleUrls: ['./intro.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: true
})
export class IntroComponent {
  readonly playMode = inject(PlayModeService);
  readonly socialLinks = SOCIAL_LINKS;
  readonly documentLinks = DOCUMENT_LINKS;
  readonly contactLinks = CONTACT_LINKS;
  readonly heroMetrics = HERO_METRICS;

  constructor(private achievements: AchievementsService) {}

  trackResumeDownload(): void {
    this.achievements.trackResumeDownload();
  }

  trackSocialClick(): void {
    this.achievements.trackSocialClick();
  }
}
