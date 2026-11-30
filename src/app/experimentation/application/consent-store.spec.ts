import { TestBed } from '@angular/core/testing';
import { AuthSessionStorage } from '../../identity-access/infrastructure/auth-session-storage';
import { ConsentStore } from './consent-store';

describe('ConsentStore', () => {
  let user: { username: string; roles: string[] } | null;
  let store: ConsentStore;

  beforeEach(() => {
    localStorage.clear();
    user = { username: 'Ana', roles: ['ROLE_USER'] };
    TestBed.configureTestingModule({
      providers: [{ provide: AuthSessionStorage, useValue: { getUser: () => user } }],
    });
    store = TestBed.inject(ConsentStore);
  });

  afterEach(() => localStorage.clear());

  it('asks a player who has not answered yet', () => {
    expect(store.decision()).toBeNull();
    expect(store.needsNotice()).toBe(true);
    expect(store.isDeclined()).toBe(false);
  });

  it('stops asking once the person accepts, and keeps the answer', () => {
    store.accept();

    expect(store.decision()).toBe('accepted');
    expect(store.needsNotice()).toBe(false);
    expect(store.isDeclined()).toBe(false);
    expect(TestBed.inject(ConsentStore).decision()).toBe('accepted');
  });

  it('records that the person does not want to take part', () => {
    store.decline();

    expect(store.isDeclined()).toBe(true);
    expect(store.needsNotice()).toBe(false);
  });

  it('keeps one answer per account', () => {
    store.decline();
    user = { username: 'Beto', roles: ['ROLE_USER'] };

    expect(store.isDeclined()).toBe(false);
    expect(store.needsNotice()).toBe(true);
  });

  it('does not ask administrators nor people without a session', () => {
    user = { username: 'admin', roles: ['ROLE_ADMIN'] };
    expect(store.needsNotice()).toBe(false);

    user = null;
    expect(store.needsNotice()).toBe(false);
    expect(store.decision()).toBeNull();
  });
});
