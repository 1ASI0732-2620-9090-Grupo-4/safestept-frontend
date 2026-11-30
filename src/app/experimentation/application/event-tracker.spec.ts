import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { AuthSessionStorage } from '../../identity-access/infrastructure/auth-session-storage';
import { environment } from '../../../environments/environment';
import { ConsentStore } from './consent-store';
import { EventTracker } from './event-tracker';
import { ExperimentStore } from './experiment-store';

const ME_URL = `${environment.platformProviderApiBaseUrl}/experiments/me`;
const EVENTS_URL = `${environment.platformProviderApiBaseUrl}/analytics/events`;

describe('EventTracker', () => {
  let http: HttpTestingController;
  let tracker: EventTracker;
  let store: ExperimentStore;
  let token: string | null;
  let roles: string[];

  beforeEach(() => {
    localStorage.clear();
    token = 'access-token';
    roles = ['ROLE_USER'];
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: AuthSessionStorage,
          useValue: { getAccessToken: () => token, getUser: () => ({ username: 'ana', roles }) },
        },
      ],
    });
    http = TestBed.inject(HttpTestingController);
    tracker = TestBed.inject(EventTracker);
    store = TestBed.inject(ExperimentStore);
  });

  afterEach(() => {
    localStorage.clear();
    tracker.reset();
    http.verify();
  });

  const answerExperiments = () =>
    http.expectOne(ME_URL).flush({
      userKey: 'abc123',
      assignments: { 'welcome-guide': 'B', 'coupon-price': 'B' },
      active: { 'welcome-guide': true, 'coupon-price': false },
    });

  it('records nothing when there is no session', () => {
    token = null;
    tracker.track('session_started', { balance: 10 });
    tracker.flush().subscribe();
    http.expectNone(ME_URL);
    http.expectNone(EVENTS_URL);
  });

  it('does not record the events of an administrator', () => {
    roles = ['ROLE_ADMIN'];
    tracker.track('coupon_viewed', { balance: 10 });
    tracker.flush().subscribe();
    http.expectNone(EVENTS_URL);
  });

  it('records nothing for a person who chose not to take part', () => {
    TestBed.inject(ConsentStore).decline();
    tracker.track('coupon_viewed', { balance: 10 });
    tracker.flush().subscribe();
    http.expectNone(EVENTS_URL);
  });

  it('sends the queued events in one batch with the common properties', () => {
    tracker.track('welcome_guide_viewed');
    tracker.track('coupon_viewed', { balance: 120 });
    tracker.flush().subscribe();

    answerExperiments();
    const request = http.expectOne(EVENTS_URL);
    const events = request.request.body.events;
    expect(events.length).toBe(2);
    expect(events[0].name).toBe('welcome_guide_viewed');
    expect(events[1].properties).toEqual({ balance: 120 });
    for (const event of events) {
      expect(event.userKey).toBe('abc123');
      expect(event.platform).toBe('web');
      expect(event.sessionId).toBeTruthy();
      expect(event.appVersion).toBeTruthy();
      expect(event.assignments).toEqual({ 'welcome-guide': 'B' });
    }
    expect(events[0].eventId).not.toBe(events[1].eventId);
    request.flush({ accepted: 2, duplicates: 0, rejected: [] });
  });

  it('retries once when the send fails and then drops the batch without an error', () => {
    tracker.track('coupon_viewed', { balance: 1 });
    let finished = false;
    tracker.flush().subscribe(() => (finished = true));

    answerExperiments();
    http.expectOne(EVENTS_URL).flush('error', { status: 500, statusText: 'Server Error' });
    http.expectOne(EVENTS_URL).flush('error', { status: 500, statusText: 'Server Error' });

    expect(finished).toBe(true);
    tracker.flush().subscribe();
    http.expectNone(EVENTS_URL);
  });

  it('sends at once the events that close something the user may leave right after', () => {
    tracker.track('simulation_exit_reason', { reason: 'too-long', hasFreeText: false, stepIndex: 1 });

    answerExperiments();
    const request = http.expectOne(EVENTS_URL);
    expect(request.request.body.events[0].name).toBe('simulation_exit_reason');
    request.flush({ accepted: 1, duplicates: 0, rejected: [] });
  });

  it('does not ask for anything when the queue is empty', () => {
    tracker.flush().subscribe();
    http.expectNone(ME_URL);
    http.expectNone(EVENTS_URL);
  });

  it('keeps the standard experience when the variants cannot be loaded', () => {
    tracker.track('coupon_viewed', { balance: 1 });
    tracker.flush().subscribe();

    http.expectOne(ME_URL).flush('error', { status: 500, statusText: 'Server Error' });

    http.expectNone(EVENTS_URL);
    expect(store.seesWelcomeGuide()).toBe(false);
  });
});
