import { Component, inject, computed, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatChipsModule } from '@angular/material/chips';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { TranslatePipe } from '@ngx-translate/core';
import { IdentityAccessStore } from '../../../../identity-access/application/identity-access-store';
import { MedicalSimulationStore } from '../../../../medical-simulation/application/medical-simulation-store';
import { GamificationStore } from '../../../../gamification/application/gamification-store';
import { EcommerceStore } from '../../../../ecommerce/application/ecommerce-store';
import { StatisticsStore } from '../../../../statistics/application/statistics-store';
import { MedicalSimulation } from '../../../../medical-simulation/domain/model/medical-simulation.entity';
import { ExperimentStore } from '../../../../experimentation/application/experiment-store';
import { ExperimentNotice } from '../../components/experiment-notice/experiment-notice';
import { WelcomeGuide } from '../../components/welcome-guide/welcome-guide';

const GUIDE_DISMISSED_KEY = 'safestep.welcomeGuide.dismissed.';

@Component({
  selector: 'app-dashboard-page',
  imports: [
    RouterLink,
    MatButtonModule,
    MatCardModule,
    MatChipsModule,
    MatIconModule,
    MatProgressBarModule,
    TranslatePipe,
    ExperimentNotice,
    WelcomeGuide,
  ],
  templateUrl: './dashboard-page.html',
  styleUrl: './dashboard-page.css',
})
export class DashboardPage {
  private readonly identityAccessStore = inject(IdentityAccessStore);
  private readonly medicalSimulationStore = inject(MedicalSimulationStore);
  private readonly gamificationStore = inject(GamificationStore);
  private readonly statisticsStore = inject(StatisticsStore);
  private readonly ecommerceStore = inject(EcommerceStore);
  private readonly experimentStore = inject(ExperimentStore);
  private readonly guideDismissed = signal(false);

  protected readonly user = computed(() => this.identityAccessStore.getCurrentUser());
  protected readonly simulations = this.medicalSimulationStore.simulations;
  protected readonly attempts = this.medicalSimulationStore.attempts;
  protected readonly missions = this.gamificationStore.missions;
  protected readonly coinTransactions = this.gamificationStore.coinTransactions;
  protected readonly badges = this.gamificationStore.badges;
  protected readonly stats = computed(() => {
    const transactions = this.statisticsStore.getSuccessfulTransactions(this.coinTransactions());
    const userAttempts = this.statisticsStore.getUserAttempts(this.attempts());
    const coins = this.user()?.safeCoins ?? this.statisticsStore.getTotalCoins(transactions);
    const xp = this.user()?.xp ?? this.statisticsStore.getTotalXp(transactions, this.simulations());
    const minutes = this.statisticsStore.getTrainedMinutesFromAttempts(userAttempts);
    const accuracy = this.statisticsStore.getAverageAttemptAccuracy(userAttempts);
    return [
      { label: 'SafeCoins', value: `${coins}`, trend: '+0% hoy' },
      { label: 'XP Total', value: `${xp}`, trend: '+0% hoy' },
      { label: 'Minutos', value: `${minutes}`, trend: '+0% hoy' },
      { label: 'Precisión', value: `${accuracy}%`, trend: '+0% hoy' },
    ];
  });
  protected readonly products = computed(() => this.ecommerceStore.getFeaturedProducts(this.ecommerceStore.products()));
  protected readonly nextSimulations = computed(() => {
    return this.simulations()
      .filter((simulation) => this.simulationStatus(simulation) !== 'Completado')
      .slice(0, 2);
  });

  /**
   * The welcome guide is shown only to a new user, in the variant of the experiment that includes
   * it, until the user closes it (US64). If the variants cannot be loaded the dashboard stays as is.
   */
  protected readonly showWelcomeGuide = computed(() => {
    if (this.guideDismissed() || !this.experimentStore.seesWelcomeGuide()) return false;
    if ((this.user()?.completedSimulations ?? 0) > 0) return false;
    return !this.wasGuideDismissedBefore();
  });

  protected readonly loading = computed(() =>
    this.identityAccessStore.loading() ||
    this.medicalSimulationStore.loading() ||
    this.gamificationStore.loading(),
  );

  protected readonly errors = computed(() => {
    const errs: string[] = [];
    const identityErr = this.identityAccessStore.error();
    if (identityErr) errs.push(identityErr);
    const simErr = this.medicalSimulationStore.error();
    if (simErr) errs.push(simErr);
    const gameErr = this.gamificationStore.error();
    if (gameErr) errs.push(gameErr);
    return errs;
  });

  protected readonly hasErrors = computed(() => this.errors().length > 0);

  constructor() {
    this.experimentStore.load().subscribe();
  }

  protected onGuideClosed(): void {
    this.guideDismissed.set(true);
    try {
      localStorage.setItem(GUIDE_DISMISSED_KEY + (this.experimentStore.userKey() ?? ''), '1');
    } catch {
      // Without local storage the guide may appear again on the next visit; the dashboard still works.
    }
  }

  private wasGuideDismissedBefore(): boolean {
    try {
      return localStorage.getItem(GUIDE_DISMISSED_KEY + (this.experimentStore.userKey() ?? '')) === '1';
    } catch {
      return false;
    }
  }

  protected retry(): void {
    // Stores auto-load in their constructors; no manual retry needed.
  }

  protected simulationCompletion(simulation: MedicalSimulation): number {
    return this.medicalSimulationStore.getUserCompletion(simulation, this.attempts());
  }

  protected simulationStatus(simulation: MedicalSimulation): string {
    return this.medicalSimulationStore.getUserStatus(simulation, this.attempts());
  }
}
