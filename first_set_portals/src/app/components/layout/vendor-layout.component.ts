import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { MatSidenavModule } from '@angular/material/sidenav';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatListModule } from '@angular/material/list';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatTooltipModule } from '@angular/material/tooltip';
import { RouterModule } from '@angular/router';

@Component({
  selector: 'app-vendor-layout',
  standalone: true,
  imports: [
    CommonModule,
    MatSidenavModule,
    MatToolbarModule,
    MatListModule,
    MatIconModule,
    MatButtonModule,
    MatTooltipModule,
    RouterModule
  ],
  templateUrl: './vendor-layout.component.html',
  styleUrls: ['./vendor-layout.component.scss']
})
export class VendorLayoutComponent {
  constructor(private router: Router) {}

  logout() {
    // Clear session storage
    sessionStorage.removeItem('vendorData');
    sessionStorage.removeItem('isVendorLoggedIn');
    sessionStorage.removeItem('vendorId');
    
    // Navigate to vendor login page
    this.router.navigate(['/vendor/login']);
  }

  navigateToProfile() {
    this.router.navigate(['/vendor/profile']);
  }
} 