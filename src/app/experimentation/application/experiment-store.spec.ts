import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { environment } from '../../../environments/environment';
import { ExperimentStore } from './experiment-store';

const ME_URL = `${environment.platformProviderApiBaseUrl}/experiments/me`;

describe('ExperimentStore', () => {
  let http: HttpTestingController;
  let store: ExperimentStore;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    http = TestBed.inject(HttpTestingController);
    store = TestBed.inject(ExperimentStore);
  });

  afterEach(() => http.verify());

  it('loads the key and the variants once and reuses them', () => {
    store.load().subscribe();
    http.expectOne(ME_URL).flush({
      userKey: 'k1',
      assignments: { 'welcome-guide': 'B' },
      active: { 'welcome-guide': true },
    });

    store.load().subscribe();
    http.expectNone(ME_URL);
    expect(store.userKey()).toBe('k1');
    expect(store.variant('welcome-guide')).toBe('B');
    expect(store.seesWelcomeGuide()).toBe(true);
  });

  it('does not show the guide to the control variant or when the experiment is closed', () => {
    store.load().subscribe();
    http.expectOne(ME_URL).flush({
      userKey: 'k1',
      assignments: { 'welcome-guide': 'A' },
      active: { 'welcome-guide': true },
    });
    expect(store.seesWelcomeGuide()).toBe(false);

    store.reset();
    store.load().subscribe();
    http.expectOne(ME_URL).flush({
      userKey: 'k1',
      assignments: { 'welcome-guide': 'B' },
      active: { 'welcome-guide': false },
    });
    expect(store.seesWelcomeGuide()).toBe(false);
  });

  it('reports only the assignments of running experiments', () => {
    store.load().subscribe();
    http.expectOne(ME_URL).flush({
      userKey: 'k1',
      assignments: { 'welcome-guide': 'B', 'coupon-price': 'C' },
      active: { 'welcome-guide': true, 'coupon-price': false },
    });
    expect(store.activeAssignments()).toEqual({ 'welcome-guide': 'B' });
  });

  it('falls back to the standard experience when the request fails', () => {
    store.load().subscribe();
    http.expectOne(ME_URL).flush('error', { status: 500, statusText: 'Server Error' });
    expect(store.ready()).toBe(false);
    expect(store.seesWelcomeGuide()).toBe(false);
  });

  it('forgets everything on reset', () => {
    store.load().subscribe();
    http.expectOne(ME_URL).flush({ userKey: 'k1', assignments: { 'welcome-guide': 'B' }, active: { 'welcome-guide': true } });
    store.reset();
    expect(store.userKey()).toBeNull();
    expect(store.seesWelcomeGuide()).toBe(false);
  });
});
