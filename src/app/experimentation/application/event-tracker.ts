import { Injectable } from '@angular/core';
import { Observable, catchError, map, of, switchMap } from 'rxjs';
import { AuthSessionStorage } from '../../identity-access/infrastructure/auth-session-storage';
import { ExperimentationApi } from '../infrastructure/experimentation-api';
import { ExperimentStore } from './experiment-store';
import { PendingUsageEvent, UsageEvent, UsageEventName, UsageEventProperties } from '../domain/model/usage-event';

const SESSION_KEY = 'safestep.sessionId';
const APP_VERSION = '1.0.0';
const FLUSH_INTERVAL_MS = 5000;
const MAX_BATCH = 50;
const MAX_QUEUE = 200;

/**
 * Collects the usage events of the tracking plan and sends them to the backend in batches (TS34).
 * It never interrupts the application: a failed send is retried once and then dropped, and events
 * are only recorded for a signed-in user.
 */
@Injectable({ providedIn: 'root' })
export class EventTracker {
  private queue: PendingUsageEvent[] = [];
  private timer: ReturnType<typeof setInterval> | null = null;
  private sending = false;

  constructor(
    private api: ExperimentationApi,
    private store: ExperimentStore,
    private session: AuthSessionStorage,
  ) {
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'hidden') this.flush().subscribe();
      });
    }
  }

  /**
   * Queues an event; it is sent with the next batch. Nothing is recorded without a session, and
   * administrator accounts are excluded from the experiments (section 8.2.4).
   */
  track(name: UsageEventName, properties: UsageEventProperties = {}): void {
    if (!this.session.getAccessToken()) return;
    if (this.session.getUser()?.roles?.includes('ROLE_ADMIN')) return;
    if (this.queue.length >= MAX_QUEUE) this.queue.shift();
    this.queue.push({ eventId: this.newId(), name, occurredAt: new Date().toISOString(), properties });
    this.startTimer();
    if (this.queue.length >= MAX_BATCH) this.flush().subscribe();
  }

  /** Sends the queued events now. It always completes, even if the send fails. */
  flush(): Observable<void> {
    if (this.queue.length === 0 || this.sending) return of(void 0);
    if (!this.session.getAccessToken()) {
      this.queue = [];
      return of(void 0);
    }
    this.sending = true;
    return this.store.load().pipe(
      switchMap(() => this.send()),
      map(() => void 0),
      catchError(() => of(void 0)),
      map(() => {
        this.sending = false;
      }),
    );
  }

  /** Drops what is waiting and stops the timer; used when the session ends. */
  reset(): void {
    this.queue = [];
    if (this.timer !== null) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  private send(): Observable<unknown> {
    const userKey = this.store.userKey();
    if (!userKey) {
      this.queue = [];
      return of(null);
    }
    const batch = this.queue.splice(0, MAX_BATCH);
    const assignments = this.store.activeAssignments();
    const events: UsageEvent[] = batch.map((event) => ({
      ...event,
      userKey,
      sessionId: this.sessionId(),
      platform: 'web',
      appVersion: APP_VERSION,
      assignments,
    }));
    return this.api.sendEvents(events).pipe(
      catchError(() => this.api.sendEvents(events).pipe(catchError(() => of(null)))),
    );
  }

  private startTimer(): void {
    if (this.timer !== null || typeof setInterval === 'undefined') return;
    this.timer = setInterval(() => this.flush().subscribe(), FLUSH_INTERVAL_MS);
  }

  private sessionId(): string {
    try {
      let id = sessionStorage.getItem(SESSION_KEY);
      if (!id) {
        id = this.newId();
        sessionStorage.setItem(SESSION_KEY, id);
      }
      return id;
    } catch {
      return 'no-session-storage';
    }
  }

  private newId(): string {
    return typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(16).slice(2)}`;
  }
}
