import { Routes } from '@angular/router';
import { adminGuard } from '../../../identity-access/presentation/views/auth-guard/admin-guard';

const dashboardPage = () => import('./dashboard/dashboard-page').then((m) => m.DashboardPage);
const experimentsPage = () =>
  import('../../../experimentation/presentation/views/experiments-page/experiments-page').then((m) => m.ExperimentsPage);
const adminDashboardPage = () => import('./admin-dashboard/admin-dashboard-page').then((m) => m.AdminDashboardPage);

export const sharedRoutes: Routes = [
  { path: 'dashboard', loadComponent: dashboardPage, title: 'SafeStep - Dashboard' },
  { path: 'admin', loadComponent: adminDashboardPage, canActivate: [adminGuard], title: 'SafeStep - Admin' },
  {
    path: 'admin/experiments',
    loadComponent: experimentsPage,
    canActivate: [adminGuard],
    title: 'SafeStep - Experiments',
  },
];
