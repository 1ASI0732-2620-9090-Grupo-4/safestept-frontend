import { Component, inject, computed, signal } from '@angular/core';
import { LowerCasePipe } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { RouterLink } from '@angular/router';
import { MatDialog } from '@angular/material/dialog';
import { firstValueFrom } from 'rxjs';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { TranslatePipe } from '@ngx-translate/core';
import { MedicalSimulationStore } from '../../../application/medical-simulation-store';
import { EcommerceStore } from '../../../../ecommerce/application/ecommerce-store';
import { IdentityAccessStore } from '../../../../identity-access/application/identity-access-store';
import { GamificationStore } from '../../../../gamification/application/gamification-store';
import { EventTracker } from '../../../../experimentation/application/event-tracker';
import { UsageEventProperties } from '../../../../experimentation/domain/model/usage-event';
import { ExitSurveyAnswer, ExitSurveyDialog } from '../../components/exit-survey-dialog/exit-survey-dialog';
import { ConfirmsExit } from './simulation-exit-guard';

/** Simulations for which the exit question was already shown during this visit to the application. */
const promptedSimulations = new Set<string>();

@Component({
  selector: 'app-simulation-detail-page',
  imports: [
    RouterLink,
    MatButtonModule,
    MatCardModule,
    MatIconModule,
    MatProgressBarModule,
    TranslatePipe,
    LowerCasePipe,
  ],
  templateUrl: './simulation-detail-page.html',
  styleUrl: './simulation-detail-page.css',
})
export class SimulationDetailPage implements ConfirmsExit {
  protected readonly Math = Math;

  private readonly route = inject(ActivatedRoute);
  protected readonly medicalSimulationStore = inject(MedicalSimulationStore);
  private readonly ecommerceStore = inject(EcommerceStore);
  private readonly identityAccessStore = inject(IdentityAccessStore);
  private readonly gamificationStore = inject(GamificationStore);
  private readonly dialog = inject(MatDialog);
  private readonly tracker = inject(EventTracker);

  private readonly simulationId = signal<string | null>(null);

  protected readonly simulation = computed(() => {
    return this.medicalSimulationStore.getSimulationById(
      this.medicalSimulationStore.simulations(),
      this.simulationId(),
    );
  });

  protected readonly products = computed(() => {
    return this.medicalSimulationStore.getSuggestedProducts(this.simulation(), this.ecommerceStore.products());
  });

  protected readonly savingReward = signal(false);
  protected readonly rewardError = signal<string | null>(null);
  protected readonly completed = signal(false);
  protected readonly previousBalance = signal(0);
  protected readonly earnedCoins = signal(0);
  protected readonly appliedMultiplier = signal(0);
  protected readonly successfulAttemptNumber = signal(0);

  protected readonly selectedOptions = signal<Record<string, string>>({});
  protected readonly score = computed(() => {
    return this.medicalSimulationStore.getScore(this.simulation(), this.selectedOptions());
  });
  protected readonly answeredCount = computed(() => Object.keys(this.selectedOptions()).length);
  protected readonly allAnswered = computed(() => {
    const current = this.simulation();
    return !!current && this.answeredCount() === current.steps.length;
  });
  protected readonly accuracy = computed(() => {
    return this.medicalSimulationStore.getAccuracy(this.simulation(), this.score());
  });
  protected readonly accuracyPercent = computed(() => Math.round(this.accuracy() * 100));
  protected readonly earnedXp = computed(() => {
    return this.medicalSimulationStore.getEarnedXp(this.simulation(), this.accuracy());
  });
  protected readonly newBalance = computed(() => this.previousBalance() + this.earnedCoins());

  constructor() {
    const id = this.route.snapshot.paramMap.get('id');
    this.simulationId.set(id);
  }

  protected selectOption(stepId: string, optionId: string): void {
    this.trackAnswer(stepId, optionId);
    this.selectedOptions.update((current) => ({ ...current, [stepId]: optionId }));
  }

  /**
   * Called when the user leaves the page. If they answered some steps and did not finish, asks
   * once per simulation why they are leaving (US62). The answer is optional and the user always
   * leaves, so the question never blocks navigation.
   */
  async confirmExit(): Promise<boolean> {
    const current = this.simulation();
    if (!current || this.completed() || this.savingReward() || this.answeredCount() === 0) return true;
    if (promptedSimulations.has(current.id)) return true;
    promptedSimulations.add(current.id);

    const stepIndex = this.answeredCount();
    this.tracker.track('simulation_exit_prompted', { stepIndex });
    const answer = await firstValueFrom(
      this.dialog
        .open<ExitSurveyDialog, void, ExitSurveyAnswer | null>(ExitSurveyDialog, { width: '440px', autoFocus: false })
        .afterClosed(),
    );
    if (answer) {
      const properties: UsageEventProperties = {
        reason: answer.reason,
        hasFreeText: answer.freeText.length > 0,
        stepIndex,
      };
      if (answer.freeText.length > 0) properties['freeText'] = answer.freeText;
      this.tracker.track('simulation_exit_reason', properties);
    }
    return true;
  }

  protected finish(): void {
    if (this.completed() || this.savingReward()) return;
    this.saveReward();
  }

  protected optionClass(stepId: string, optionId: string, correctOptionId: string): string {
    return this.medicalSimulationStore.getOptionClass(this.selectedOptions(), stepId, optionId, correctOptionId);
  }

  private trackAnswer(stepId: string, optionId: string): void {
    const current = this.simulation();
    if (!current || stepId in this.selectedOptions()) return;
    if (this.answeredCount() === 0) {
      this.tracker.track('simulation_started', {
        simulationId: current.id,
        emergencyType: current.emergencyType,
        difficulty: current.difficulty,
        entryPoint: this.route.snapshot.queryParamMap.get('from') ?? 'catalog',
      });
    }
    const stepNumber = current.steps.findIndex((step) => step.id === stepId) + 1;
    const step = current.steps.find((candidate) => candidate.id === stepId);
    this.tracker.track('simulation_step_answered', {
      stepIndex: stepNumber,
      correct: step?.correctOptionId === optionId,
    });
  }

  private saveReward(): void {
    const current = this.simulation();
    const userProfile = this.identityAccessStore.getCurrentUser();
    const coinTransactions = this.gamificationStore.coinTransactions();
    const allSimulations = this.medicalSimulationStore.simulations();
    const allAttempts = this.medicalSimulationStore.attempts();
    const accuracy = this.accuracy();
    const accuracyPercent = this.accuracyPercent();
    const score = this.score();

    if (!current || !userProfile || !coinTransactions) return;

    this.savingReward.set(true);
    this.rewardError.set(null);

    const reward = this.medicalSimulationStore.buildReward({
      simulation: current,
      userProfile,
      coinTransactions,
      simulations: allSimulations,
      attempts: allAttempts,
      selectedOptions: this.selectedOptions(),
      accuracy,
      accuracyPercent,
      score,
    });

    this.previousBalance.set(reward.currentBalance);
    this.earnedCoins.set(reward.earnedCoins);
    this.appliedMultiplier.set(reward.multiplier);
    this.successfulAttemptNumber.set(reward.successfulAttemptNumber);
    this.identityAccessStore.updateSafeCoinsLocally(reward.nextBalance);
    this.medicalSimulationStore.completeAttempt(reward.attempt).subscribe({
      next: () => {
        this.tracker.track('simulation_completed', {
          simulationId: current.id,
          accuracy: accuracyPercent,
          passed: reward.transaction.successful,
          attemptNumber: reward.transaction.attemptNumber,
          earnedCoins: reward.earnedCoins,
          multiplier: reward.multiplier,
          passThreshold: 70,
        });
        this.completed.set(true);
        this.gamificationStore.refresh();
        this.identityAccessStore.refreshGamificationSummary().subscribe();
        this.savingReward.set(false);
      },
      error: (error: unknown) => {
        this.rewardError.set(error instanceof Error ? error.message : 'No se pudo guardar el intento');
        this.savingReward.set(false);
      },
    });
  }
}
