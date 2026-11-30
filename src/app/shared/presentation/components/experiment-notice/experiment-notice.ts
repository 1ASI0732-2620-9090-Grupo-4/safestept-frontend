import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { TranslatePipe } from '@ngx-translate/core';
import { ConsentStore } from '../../../../experimentation/application/consent-store';
import { EventTracker } from '../../../../experimentation/application/event-tracker';

/**
 * Notice shown the first time a player enters the application. It says what is recorded, what for
 * and how to ask for it to be deleted, and lets the person choose not to take part. It never
 * blocks the application: it is a card in the page, not a window.
 */
@Component({
  selector: 'app-experiment-notice',
  imports: [RouterLink, MatButtonModule, MatCardModule, MatIconModule, TranslatePipe],
  templateUrl: './experiment-notice.html',
  styleUrl: './experiment-notice.css',
})
export class ExperimentNotice {
  private readonly consent = inject(ConsentStore);
  private readonly tracker = inject(EventTracker);

  protected readonly visible = () => this.consent.needsNotice();

  protected accept(): void {
    this.consent.accept();
  }

  protected decline(): void {
    this.consent.decline();
    this.tracker.reset();
  }
}
