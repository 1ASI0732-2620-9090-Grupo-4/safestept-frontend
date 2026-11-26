/** Names of the experiments that the web application takes part in. */
export const WELCOME_GUIDE_EXPERIMENT = 'welcome-guide';
export const COUPON_PRICE_EXPERIMENT = 'coupon-price';

/** Reasons offered by the exit survey (question Q5). The labels live in the translation files. */
export const EXIT_REASONS = ['too-long', 'too-hard', 'coins-unclear', 'interrupted', 'other'] as const;
export type ExitReason = (typeof EXIT_REASONS)[number];

/** Variants and key of the current user, as returned by the backend. */
export interface UserExperiments {
  userKey: string;
  assignments: Record<string, string>;
  active: Record<string, boolean>;
}

export interface VariantProgress {
  variant: string;
  users: number;
  percentOfPlanned: number;
}

/** Collection progress of an experiment: counts only, never outcomes. */
export interface ExperimentProgress {
  name: string;
  active: boolean;
  plannedPerVariant: number;
  variants: VariantProgress[];
}
