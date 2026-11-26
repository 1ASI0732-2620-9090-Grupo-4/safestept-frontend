import { TestBed } from '@angular/core/testing';
import { MatDialogRef } from '@angular/material/dialog';
import { provideTranslateService } from '@ngx-translate/core';
import { vi } from 'vitest';
import { ExitSurveyDialog } from './exit-survey-dialog';

describe('ExitSurveyDialog', () => {
  const close = vi.fn();

  const create = () => {
    const fixture = TestBed.createComponent(ExitSurveyDialog);
    fixture.detectChanges();
    return { fixture, element: fixture.nativeElement as HTMLElement };
  };

  const button = (element: HTMLElement, testId: string) =>
    element.querySelector(`[data-testid="${testId}"]`) as HTMLButtonElement;

  beforeEach(() => {
    close.mockClear();
    TestBed.configureTestingModule({
      providers: [provideTranslateService(), { provide: MatDialogRef, useValue: { close } }],
    });
  });

  it('offers the five reasons of the survey', () => {
    const { element } = create();

    for (const reason of ['too-long', 'too-hard', 'coins-unclear', 'interrupted', 'other']) {
      expect(button(element, `exit-reason-${reason}`)).toBeTruthy();
    }
  });

  it('cannot be sent until a reason is chosen', () => {
    const { element } = create();

    expect(button(element, 'exit-send').disabled).toBe(true);
  });

  it('lets the user skip without answering', () => {
    const { element } = create();

    button(element, 'exit-skip').click();

    expect(close).toHaveBeenCalledWith(null);
  });

  it('returns the chosen reason and the trimmed free text', () => {
    const { fixture, element } = create();
    const component = fixture.componentInstance as unknown as {
      reason: { set(value: string): void };
      freeText: string;
    };

    component.reason.set('too-long');
    component.freeText = '  Me llamaron por teléfono  ';
    fixture.detectChanges();
    button(element, 'exit-send').click();

    expect(close).toHaveBeenCalledWith({ reason: 'too-long', freeText: 'Me llamaron por teléfono' });
  });
});
