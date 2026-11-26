import { TestBed } from '@angular/core/testing';
import { provideTranslateService } from '@ngx-translate/core';
import { vi } from 'vitest';
import { EventTracker } from '../../../../experimentation/application/event-tracker';
import { WelcomeGuide } from './welcome-guide';

describe('WelcomeGuide', () => {
  const track = vi.fn();

  const create = () => {
    const fixture = TestBed.createComponent(WelcomeGuide);
    const closed: boolean[] = [];
    fixture.componentInstance.closed.subscribe((completed) => closed.push(completed));
    fixture.detectChanges();
    return { fixture, closed, element: fixture.nativeElement as HTMLElement };
  };

  const click = (element: HTMLElement, testId: string) =>
    (element.querySelector(`[data-testid="${testId}"]`) as HTMLButtonElement).click();

  beforeEach(() => {
    track.mockClear();
    TestBed.configureTestingModule({
      providers: [provideTranslateService(), { provide: EventTracker, useValue: { track } }],
    });
  });

  it('reports that it was viewed and starts at the first of three steps', () => {
    const { element } = create();

    expect(track).toHaveBeenCalledWith('welcome_guide_viewed');
    expect(element.querySelector('[data-testid="welcome-guide"]')).toBeTruthy();
  });

  it('reports each step and closes as completed after the third', () => {
    const { fixture, closed, element } = create();

    click(element, 'welcome-guide-next');
    fixture.detectChanges();
    click(element, 'welcome-guide-next');
    fixture.detectChanges();
    click(element, 'welcome-guide-next');

    expect(track).toHaveBeenCalledWith('welcome_guide_step', { step: 2 });
    expect(track).toHaveBeenCalledWith('welcome_guide_step', { step: 3 });
    expect(track).toHaveBeenCalledWith('welcome_guide_dismissed', { completed: true });
    expect(closed).toEqual([true]);
  });

  it('closes as not completed when the user skips it', () => {
    const { closed, element } = create();

    click(element, 'welcome-guide-skip');

    expect(track).toHaveBeenCalledWith('welcome_guide_dismissed', { completed: false });
    expect(closed).toEqual([false]);
  });
});
