import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MaterialModule } from '../../material.module';
import { CustomerService, CustomerProfile } from '../../services/customer.service';
import { AuthService } from '../../services/auth.service';
import { Location } from '@angular/common';

@Component({
  selector: 'app-profile',
  templateUrl: './profile.component.html',
  styleUrls: ['./profile.component.scss'],
  standalone: true,
  imports: [CommonModule, MaterialModule]
})
export class ProfileComponent implements OnInit {
  profile: CustomerProfile = {
    kunnr: '',
    name1: '',
    ort01: '',
    pstlz: '',
    regio: '',
    stras: '',
    telf1: ''
  };
  isLoading = false;
  error: string | null = null;

  constructor(
    private customerService: CustomerService,
    private authService: AuthService,
    private location: Location
  ) {}

  ngOnInit(): void {
    this.loadCustomerProfile();
  }

  loadCustomerProfile(): void {
    this.isLoading = true;
    this.error = null;
    
    const customerId = this.authService.getCurrentCustomerId();
    if (!customerId) {
      this.error = 'No customer ID found';
      this.isLoading = false;
      return;
    }

    this.customerService.getCustomerProfile(customerId).subscribe({
      next: (response) => {
        if (response.success && response.data && response.data.length > 0) {
          this.profile = response.data[0];
        } else {
          this.error = 'No profile data available';
        }
        this.isLoading = false;
      },
      error: (error) => {
        console.error('Error loading customer profile:', error);
        this.error = 'Failed to load profile data. Please try again later.';
        this.isLoading = false;
      }
    });
  }

  goBack(): void {
    this.location.back();
  }
}
