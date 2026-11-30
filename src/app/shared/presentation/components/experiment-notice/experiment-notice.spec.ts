import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideTranslateService } from '@ngx-translate/core';
import { vi } from 'vitest';
import { ConsentStore } from '../../../../experimentation/application/consent-store';
import { EventTracker } from '../../../../experimentation/application/event-tracker';
import { ExperimentNotice } from './experiment-notice';

describe('ExperimentNotice', () => {
  const reset = vi.fn();
  let needsNotice: boolean;
  const accept = vi.fn();
  const decline = vi.fn();

  const create = () => {
    const fixture = TestBed.createComponent(ExperimentNotice);
    fixture.detectChanges();
    return { fixture, element: fixture.nativeElement as HTMLElement };
  };

  const click = (element: HTMLElement, testId: string) =>
    (element.querySelector(`[data-testid="${testId}"]`) as HTMLButtonElement).click();

  beforeEach(() => {
    reset.mockClear();
    accept.mockClear();
    decline.mockClear();
    needsNotice = true;
    TestBed.configureTestingModule({
      providers: [
        provideTranslateService(),
        provideRouter([]),
        { provide: EventTracker, useValue: { reset } },
        { provide: ConsentStore, useValue: { needsNotice: () => needsNotice, accept, decline } },
      ],
    });
  });

  it('shows what is recorded with a link to the privacy section', () => {
    const { element } = create();

    expect(element.querySelector('[data-testid="experiment-notice"]')).toBeTruthy();
    const link = element.querySelector('[data-testid="experiment-notice-link"]') as HTMLAnchorElement;
    expect(link.getAttribute('href')).toContain('/terms#privacidad');
  });

  it('is hidden when the person already answered', () => {
    needsNotice = false;
    const { element } = create();

    expect(element.querySelector('[data-testid="experiment-notice"]')).toBeNull();
  });

  it('saves the acceptance without stopping the tracker', () => {
    const { element } = create();

    click(element, 'experiment-notice-accept');

    expect(accept).toHaveBeenCalled();
    expect(reset).not.toHaveBeenCalled();
  });

  it('saves the refusal and drops the events that were waiting', () => {
    const { element } = create();

    click(element, 'experiment-notice-decline');

    expect(decline).toHaveBeenCalled();
    expect(reset).toHaveBeenCalled();
  });
});
