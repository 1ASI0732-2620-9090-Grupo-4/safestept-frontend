import { Injectable, computed, signal } from '@angular/core';
import { Observable, catchError, finalize, map, of, shareReplay, tap } from 'rxjs';
import { ExperimentationApi } from '../infrastructure/experimentation-api';
import { ConsentStore } from './consent-store';
import { WELCOME_GUIDE_EXPERIMENT } from '../domain/model/experiment';

/**
 * Holds the pseudonymous key and the variant of every experiment for the signed-in user. The
 * variant is decided by the backend (TS33) and is the same on every visit, so the application only
 * asks for it and never chooses by itself.
 */
@Injectable({ providedIn: 'root' })
export class ExperimentStore {
  private readonly userKeySignal = signal<string | null>(null);
  private readonly assignmentsSignal = signal<Record<string, string>>({});
  private readonly activeSignal = signal<Record<string, boolean>>({});
  private pending: Observable<void> | null = null;

  readonly userKey = this.userKeySignal.asReadonly();
  readonly assignments = this.assignmentsSignal.asReadonly();
  readonly ready = computed(() => this.userKeySignal() !== null);

  /** True when the user belongs to the variant that sees the welcome guide (question Q1). */
  readonly seesWelcomeGuide = computed(
    () =>
      !this.consent.isDeclined() &&
      this.activeSignal()[WELCOME_GUIDE_EXPERIMENT] === true &&
      this.assignmentsSignal()[WELCOME_GUIDE_EXPERIMENT] === 'B',
  );

  constructor(private api: ExperimentationApi, private consent: ConsentStore) {}

  /** Loads the key and the variants once; later calls reuse the result. A failure leaves the standard experience. */
  load(): Observable<void> {
    if (this.ready()) return of(void 0);
    if (this.pending) return this.pending;
    this.pending = this.api.getMyExperiments().pipe(
      tap((experiments) => {
        this.userKeySignal.set(experiments.userKey);
        this.assignmentsSignal.set(experiments.assignments ?? {});
        this.activeSignal.set(experiments.active ?? {});
      }),
      map(() => void 0),
      catchError(() => of(void 0)),
      finalize(() => (this.pending = null)),
      shareReplay(1),
    );
    return this.pending;
  }

  variant(experiment: string): string | null {
    return this.assignmentsSignal()[experiment] ?? null;
  }

  /** Assignments of the experiments that are running, as stored in each event. */
  activeAssignments(): Record<string, string> {
    const result: Record<string, string> = {};
    for (const [name, variant] of Object.entries(this.assignmentsSignal())) {
      if (this.activeSignal()[name]) result[name] = variant;
    }
    return result;
  }

  reset(): void {
    this.userKeySignal.set(null);
    this.assignmentsSignal.set({});
    this.activeSignal.set({});
    this.pending = null;
  }
}
