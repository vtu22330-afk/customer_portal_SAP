import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatDividerModule } from '@angular/material/divider';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';

interface VendorProfile {
  Lifnr: string;
  Name1: string;
  Ort01: string;
  Land1: string;
  Regio: string;
  Pstlz: string;
  Stras: string;
  Telf1: string;
}

@Component({
  selector: 'app-vendor-profile',
  standalone: true,
  imports: [
    CommonModule,
    MatCardModule,
    MatIconModule,
    MatButtonModule,
    MatDividerModule,
    MatProgressSpinnerModule
  ],
  templateUrl: './vendor-profile.component.html',
  styleUrls: ['./vendor-profile.component.scss']
})
export class VendorProfileComponent implements OnInit {
  profile: VendorProfile | null = null;
  isLoading = false;
  error: string | null = null;

  constructor(private http: HttpClient) {}

  ngOnInit(): void {
    this.loadVendorProfile();
  }

  private loadVendorProfile(): void {
    const vendorId = sessionStorage.getItem('vendorId');
    if (!vendorId) {
      this.error = 'Vendor ID not found';
      return;
    }

    this.isLoading = true;
    this.error = null;

    this.http.get<any>(`${environment.apiUrl}/api/vendor-profile?vendorId=${vendorId}`)
      .subscribe({
        next: (response) => {
          if (response.success && response.data) {
            this.profile = response.data;
          } else {
            this.error = 'No profile data found';
          }
          this.isLoading = false;
        },
        error: (err) => {
          if (err.status === 404) {
            this.error = 'Vendor profile not found';
          } else {
            this.error = 'Failed to fetch vendor profile. Please try again later.';
          }
          this.isLoading = false;
          console.error('Error fetching vendor profile:', err);
        }
      });
  }
} 