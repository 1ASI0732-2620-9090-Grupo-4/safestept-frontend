import { Injectable, signal } from '@angular/core';
import { AuthSessionStorage } from '../../identity-access/infrastructure/auth-session-storage';

const KEY_PREFIX = 'safestep.experiments.consent.';

/** What the person chose about taking part in the experiments and the usage records. */
export type ConsentDecision = 'accepted' | 'declined';

/**
 * Remembers, per account and per browser, whether the person has seen the notice about the usage
 * records and the experiments, and whether they chose not to take part. Until the person declines,
 * the application keeps recording; once they decline, nothing else is recorded or shown.
 */
@Injectable({ providedIn: 'root' })
export class ConsentStore {
  private readonly changes = signal(0);

  constructor(private session: AuthSessionStorage) {}

  /** The saved decision of the signed-in person, or null when they have not answered yet. */
  decision(): ConsentDecision | null {
    this.changes();
    const key = this.storageKey();
    if (!key) return null;
    try {
      const value = localStorage.getItem(key);
      return value === 'accepted' || value === 'declined' ? value : null;
    } catch {
      return null;
    }
  }

  /** True when the person chose not to take part. */
  isDeclined(): boolean {
    return this.decision() === 'declined';
  }

  /** True when the notice has to be shown: a signed-in player who has not answered yet. */
  needsNotice(): boolean {
    const user = this.session.getUser();
    if (!user || user.roles?.includes('ROLE_ADMIN')) return false;
    return this.decision() === null;
  }

  accept(): void {
    this.save('accepted');
  }

  decline(): void {
    this.save('declined');
  }

  private save(decision: ConsentDecision): void {
    const key = this.storageKey();
    if (!key) return;
    try {
      localStorage.setItem(key, decision);
    } catch {
      // Without storage the choice cannot be kept and the notice will appear again.
    }
    this.changes.update((value) => value + 1);
  }

  private storageKey(): string | null {
    const username = this.session.getUser()?.username;
    return username ? KEY_PREFIX + username.toLowerCase() : null;
  }
}
