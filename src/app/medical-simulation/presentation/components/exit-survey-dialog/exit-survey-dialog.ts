import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatRadioModule } from '@angular/material/radio';
import { TranslatePipe } from '@ngx-translate/core';
import { EXIT_REASONS, ExitReason } from '../../../../experimentation/domain/model/experiment';

export interface ExitSurveyAnswer {
  reason: ExitReason;
  freeText: string;
}

/**
 * Short question shown when the user leaves a simulation after answering some steps without
 * finishing it (US62, question Q5). It never blocks: the user can answer or skip it and leaves
 * right away either way.
 */
@Component({
  selector: 'app-exit-survey-dialog',
  imports: [FormsModule, MatButtonModule, MatDialogModule, MatFormFieldModule, MatInputModule, MatRadioModule, TranslatePipe],
  templateUrl: './exit-survey-dialog.html',
})
export class ExitSurveyDialog {
  private readonly dialogRef = inject<MatDialogRef<ExitSurveyDialog, ExitSurveyAnswer | null>>(MatDialogRef);

  protected readonly reasons = EXIT_REASONS;
  protected readonly reason = signal<ExitReason | null>(null);
  protected freeText = '';

  protected send(): void {
    const reason = this.reason();
    if (!reason) return;
    this.dialogRef.close({ reason, freeText: this.freeText.trim() });
  }

  protected skip(): void {
    this.dialogRef.close(null);
  }
}
