import { Injectable, signal } from '@angular/core';
import { catchError, of } from 'rxjs';
import { ExperimentationApi } from '../infrastructure/experimentation-api';
import { ExperimentProgress } from '../domain/model/experiment';

/**
 * Holds the collection progress of the experiments for the administrator panel (US65). It keeps
 * counts of users per variant only: the outcomes of an experiment are never loaded here, so the
 * panel cannot be used to peek at the results before the sample is complete.
 */
@Injectable({ providedIn: 'root' })
export class ExperimentProgressStore {
  private readonly progressSignal = signal<ExperimentProgress[]>([]);
  private readonly loadingSignal = signal(false);
  private readonly errorSignal = signal<string | null>(null);

  readonly progress = this.progressSignal.asReadonly();
  readonly loading = this.loadingSignal.asReadonly();
  readonly error = this.errorSignal.asReadonly();

  constructor(private api: ExperimentationApi) {}

  load(): void {
    this.loadingSignal.set(true);
    this.errorSignal.set(null);
    this.api
      .getProgress()
      .pipe(
        catchError(() => {
          this.errorSignal.set('Failed to load the experiments');
          return of([] as ExperimentProgress[]);
        }),
      )
      .subscribe((progress) => {
        this.progressSignal.set(progress);
        this.loadingSignal.set(false);
      });
  }

  /** Builds the CSV with the aggregated counts of an experiment, for the closed ones. */
  toCsv(experiment: ExperimentProgress): string {
    const header = 'experiment,variant,users,percent_of_planned';
    const rows = experiment.variants.map(
      (variant) => `${experiment.name},${variant.variant},${variant.users},${variant.percentOfPlanned}`,
    );
    return [header, ...rows].join('\n');
  }
}
