import { Routes } from '@angular/router';
import { WelcomeComponent } from './components/welcome/welcome.component';
import { LoginComponent } from './components/auth/login/login.component';
import { VendorLoginComponent } from './components/auth/login/vendor-login.component';
import { EmployeeLoginComponent } from './components/auth/login/employee-login.component';
import { LayoutComponent } from './components/layout/layout.component';
import { VendorLayoutComponent } from './components/layout/vendor-layout.component';
import { EmployeeLayoutComponent } from './components/layout/employee-layout.component';
import { authGuard } from './guards/auth.guard';
import { vendorAuthGuard } from './guards/vendor-auth.guard';
import { employeeAuthGuard } from './guards/employee-auth.guard';
import { EmployeeDashboardComponent } from './components/dashboard/employee-dashboard.component';

export const routes: Routes = [
  // Customer Portal Routes
  { 
    path: '', 
    children: [
      { path: '', component: WelcomeComponent },
      { path: 'login', component: LoginComponent },
      {
        path: '',
        component: LayoutComponent,
        children: [
          { path: 'dashboard', loadComponent: () => import('./components/dashboard/dashboard.component').then(m => m.DashboardComponent), canActivate: [authGuard] },
          { path: 'financial', loadComponent: () => import('./components/financial/financial.component').then(m => m.FinancialComponent), canActivate: [authGuard] },
          { path: 'profile', loadComponent: () => import('./components/profile/profile.component').then(m => m.ProfileComponent), canActivate: [authGuard] }
        ]
      }
    ]
  },

  // Vendor Portal Routes
  { 
    path: 'vendor', 
    children: [
      { path: 'login', component: VendorLoginComponent },
      {
        path: '',
        component: VendorLayoutComponent,
        canActivate: [vendorAuthGuard],
        children: [
          { path: 'dashboard', loadComponent: () => import('./components/dashboard/vendor-dashboard.component').then(m => m.VendorDashboardComponent) },
          { path: 'financial', loadComponent: () => import('./components/financial/vendor-financial.component').then(m => m.VendorFinancialComponent) },
          { path: 'profile', loadComponent: () => import('./components/profile/vendor-profile.component').then(m => m.VendorProfileComponent) },
          { path: '', redirectTo: 'dashboard', pathMatch: 'full' }
        ]
      }
    ]
  },

  // Employee Portal Routes
  {
    path: 'employee',
    children: [
      { path: 'login', component: EmployeeLoginComponent },
      {
        path: '',
        component: EmployeeLayoutComponent,
        canActivate: [employeeAuthGuard],
        children: [
          { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
          { path: 'dashboard', loadComponent: () => import('./components/dashboard/employee-dashboard.component').then(m => m.EmployeeDashboardComponent) },
          { path: 'profile', loadComponent: () => import('./components/dashboard/employee-dashboard.component').then(m => m.EmployeeDashboardComponent) },
          { path: 'leave', loadComponent: () => import('./components/dashboard/employee-dashboard.component').then(m => m.EmployeeDashboardComponent) },
          { path: 'salary', loadComponent: () => import('./components/dashboard/employee-dashboard.component').then(m => m.EmployeeDashboardComponent) }
        ]
      }
    ]
  },

  // Fallback routes
  { path: '**', redirectTo: '' }
];
