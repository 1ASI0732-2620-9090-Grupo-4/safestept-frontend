/**
 * Events of the tracking plan (section 8.2.8 of the report) that the web application emits.
 * The names are the ones the backend accepts; any other name is rejected there.
 */
export type UsageEventName =
  | 'account_registered'
  | 'session_started'
  | 'welcome_guide_viewed'
  | 'welcome_guide_step'
  | 'welcome_guide_dismissed'
  | 'simulation_started'
  | 'simulation_step_answered'
  | 'simulation_exit_prompted'
  | 'simulation_exit_reason'
  | 'simulation_completed'
  | 'coupon_viewed'
  | 'coupon_redeemed';

export type UsageEventProperties = Record<string, string | number | boolean>;

/** Event as it is sent to the backend, with the common properties of every event. */
export interface UsageEvent {
  eventId: string;
  name: UsageEventName;
  userKey: string;
  sessionId: string;
  platform: 'web';
  appVersion: string;
  occurredAt: string;
  properties: UsageEventProperties;
  assignments: Record<string, string>;
}

/** Event waiting in the queue before it receives the user key and the assignments. */
export interface PendingUsageEvent {
  eventId: string;
  name: UsageEventName;
  occurredAt: string;
  properties: UsageEventProperties;
}

export interface UsageEventBatchResult {
  accepted: number;
  duplicates: number;
  rejected: { eventId: string | null; reason: string }[];
}
