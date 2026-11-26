import { CanDeactivateFn } from '@angular/router';

/** Component that can ask the user why they are leaving before the route changes. */
export interface ConfirmsExit {
  confirmExit(): Promise<boolean> | boolean;
}

/** Lets the simulation page show the exit survey before the user leaves; it never blocks. */
export const simulationExitGuard: CanDeactivateFn<ConfirmsExit> = (component) => component.confirmExit();
