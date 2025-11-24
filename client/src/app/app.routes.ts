import { Routes } from '@angular/router';
import { IntegrationComponent } from './components/integration/integration';
import { DashboardComponent } from './components/dashboard/dashboard';

export const routes: Routes = [
    { path: '', redirectTo: 'integration', pathMatch: 'full' },
    { path: 'integration', component: IntegrationComponent },
    { path: 'dashboard', component: DashboardComponent }
];
