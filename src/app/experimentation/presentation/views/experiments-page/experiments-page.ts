import { Component, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatChipsModule } from '@angular/material/chips';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { TranslatePipe } from '@ngx-translate/core';
import { ExperimentProgressStore } from '../../../application/experiment-progress-store';
import { ExperimentProgress } from '../../../domain/model/experiment';

/** Administrator panel with the number of users per variant of each experiment (US65). */
@Component({
  selector: 'app-experiments-page',
  imports: [MatButtonModule, MatCardModule, MatChipsModule, MatIconModule, MatProgressBarModule, TranslatePipe],
  templateUrl: './experiments-page.html',
  styleUrl: './experiments-page.css',
})
export class ExperimentsPage {
  private readonly store = inject(ExperimentProgressStore);

  protected readonly progress = this.store.progress;
  protected readonly loading = this.store.loading;
  protected readonly error = this.store.error;

  constructor() {
    this.store.load();
  }

  protected barValue(percent: number): number {
    return Math.min(percent, 100);
  }

  /** The aggregated counts can be exported once the experiment is closed. */
  protected download(experiment: ExperimentProgress): void {
    const blob = new Blob([this.store.toCsv(experiment)], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${experiment.name}-progress.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }
}
