import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideTranslateService } from '@ngx-translate/core';
import { environment } from '../../../../../environments/environment';
import { ExperimentProgressStore } from '../../../application/experiment-progress-store';
import { ExperimentsPage } from './experiments-page';

const PROGRESS_URL = `${environment.platformProviderApiBaseUrl}/experiments/progress`;

describe('ExperimentsPage', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideTranslateService()],
    });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  const progress = [
    {
      name: 'welcome-guide',
      active: true,
      plannedPerVariant: 91,
      variants: [
        { variant: 'A', users: 46, percentOfPlanned: 50.5 },
        { variant: 'B', users: 100, percentOfPlanned: 109.9 },
      ],
    },
    {
      name: 'coupon-price',
      active: false,
      plannedPerVariant: 115,
      variants: [{ variant: 'A', users: 23, percentOfPlanned: 20 }],
    },
  ];

  it('lists the users and the share of the planned sample of each variant', () => {
    const fixture = TestBed.createComponent(ExperimentsPage);
    fixture.detectChanges();
    http.expectOne(PROGRESS_URL).flush(progress);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;

    expect(element.querySelector('[data-testid="users-welcome-guide-A"]')?.textContent).toContain('46');
    expect(element.querySelector('[data-testid="users-welcome-guide-B"]')?.textContent).toContain('109.9%');
    expect(element.querySelector('[data-testid="experiment-coupon-price"]')).toBeTruthy();
  });

  it('shows no outcome or comparison, only counts', () => {
    const fixture = TestBed.createComponent(ExperimentsPage);
    fixture.detectChanges();
    http.expectOne(PROGRESS_URL).flush(progress);
    fixture.detectChanges();
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';

    expect(text).not.toMatch(/p-value|conversion|lift/i);
  });

  it('offers the export only for a closed experiment', () => {
    const fixture = TestBed.createComponent(ExperimentsPage);
    fixture.detectChanges();
    http.expectOne(PROGRESS_URL).flush(progress);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;

    const running = element.querySelector('[data-testid="experiment-welcome-guide"]') as HTMLElement;
    const closed = element.querySelector('[data-testid="experiment-coupon-price"]') as HTMLElement;
    expect(running.querySelector('mat-card-actions')).toBeNull();
    expect(closed.querySelector('mat-card-actions button')).toBeTruthy();
  });

  it('builds a CSV with the aggregated counts of an experiment', () => {
    const store = TestBed.inject(ExperimentProgressStore);

    expect(store.toCsv(progress[1])).toBe('experiment,variant,users,percent_of_planned\ncoupon-price,A,23,20');
  });
});
