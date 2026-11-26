import { Component, OnInit, inject, output, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { TranslatePipe } from '@ngx-translate/core';
import { EventTracker } from '../../../../experimentation/application/event-tracker';

export const WELCOME_GUIDE_STEPS = [
  { icon: 'bolt', titleKey: 'welcomeGuide.xpTitle', textKey: 'welcomeGuide.xpText' },
  { icon: 'toll', titleKey: 'welcomeGuide.coinsTitle', textKey: 'welcomeGuide.coinsText' },
  { icon: 'flag', titleKey: 'welcomeGuide.missionsTitle', textKey: 'welcomeGuide.missionsText' },
] as const;

/**
 * Three-step guide that explains XP, SafeCoins and missions to a new user (US64). It is only shown
 * to the variant of the welcome guide experiment (question Q1) and reports when it is shown,
 * advanced and closed.
 */
@Component({
  selector: 'app-welcome-guide',
  imports: [MatButtonModule, MatCardModule, MatIconModule, TranslatePipe],
  templateUrl: './welcome-guide.html',
  styleUrl: './welcome-guide.css',
})
export class WelcomeGuide implements OnInit {
  private readonly tracker = inject(EventTracker);

  protected readonly steps = WELCOME_GUIDE_STEPS;
  protected readonly step = signal(1);

  /** Emits when the guide closes; the value tells whether the user went through the three steps. */
  readonly closed = output<boolean>();

  ngOnInit(): void {
    this.tracker.track('welcome_guide_viewed');
  }

  protected next(): void {
    if (this.step() < this.steps.length) {
      this.step.update((current) => current + 1);
      this.tracker.track('welcome_guide_step', { step: this.step() });
      return;
    }
    this.close(true);
  }

  protected previous(): void {
    if (this.step() > 1) this.step.update((current) => current - 1);
  }

  protected skip(): void {
    this.close(false);
  }

  private close(completed: boolean): void {
    this.tracker.track('welcome_guide_dismissed', { completed });
    this.closed.emit(completed);
  }
}
