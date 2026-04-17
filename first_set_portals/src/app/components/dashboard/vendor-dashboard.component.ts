import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatGridListModule } from '@angular/material/grid-list';
import { MatRippleModule } from '@angular/material/core';
import { MatTableModule } from '@angular/material/table';
import { MatPaginatorModule } from '@angular/material/paginator';
import { MatSortModule } from '@angular/material/sort';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import { FormsModule } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';

interface RFQData {
  Lifnr: string;
  Werks: string;
  Ebeln: string;
  Ekorg: string;
  Bedat: string;
  Ebelp: string;
  Matnr: string;
  Txz01: string;
  Meins: string;
  Lfdat: string;
  Netpr: string;
  Waers: string;
  Ernam: string;
}

interface POData {
  Lifnr: string;
  Ebeln: string;
  Ekorg: string;
  Ernam: string;
  Waers: string;
  Matnr: string;
  Meins: string;
  Netpr: string;
  Peinh: string;
  Lfdat: string;
}

interface GRData {
  Lifnr: string;
  Budat: string;
  Usnam: string;
  Mblnr: string;
  Matnr: string;
  Meins: string;
  Ebeln: string;
  Ebelp: string;
}

@Component({
  selector: 'app-vendor-dashboard',
  standalone: true,
  imports: [
    CommonModule,
    MatCardModule,
    MatIconModule,
    MatButtonModule,
    MatGridListModule,
    MatRippleModule,
    MatTableModule,
    MatPaginatorModule,
    MatSortModule,
    FormsModule,
    MatFormFieldModule,
    MatInputModule
  ],
  templateUrl: './vendor-dashboard.component.html',
  styleUrls: ['./vendor-dashboard.component.scss']
})
export class VendorDashboardComponent implements OnInit {
  // RFQ related properties
  rfqDisplayedColumns: string[] = [
    'Ebeln',
    'Ebelp',
    'Werks',
    'Matnr',
    'Txz01',
    'Meins',
    'Bedat',
    'Lfdat',
    'Netpr',
    'Waers',
    'Ekorg',
    'Ernam'
  ];
  rfqDataSource: RFQData[] = [];
  showRFQTable = false;
  rfqSearchText: string = '';

  get filteredRFQData() {
    if (!this.rfqSearchText) return this.rfqDataSource;
    return this.rfqDataSource.filter(item =>
      item.Ebeln && item.Ebeln.toLowerCase().includes(this.rfqSearchText.toLowerCase())
    );
  }

  // PO related properties
  poDisplayedColumns: string[] = [
    'Ebeln',
    'Matnr',
    'Meins',
    'Netpr',
    'Peinh',
    'Lfdat',
    'Waers',
    'Ekorg',
    'Ernam'
  ];
  poDataSource: POData[] = [];
  showPOTable = false;
  poSearchText: string = '';

  get filteredPOData() {
    if (!this.poSearchText) return this.poDataSource;
    return this.poDataSource.filter(item =>
      item.Ebeln && item.Ebeln.toLowerCase().includes(this.poSearchText.toLowerCase())
    );
  }

  // GR related properties
  grDisplayedColumns: string[] = [
    'Mblnr',
    'Ebeln',
    'Ebelp',
    'Matnr',
    'Meins',
    'Budat',
    'Usnam'
  ];
  grDataSource: GRData[] = [];
  showGRTable = false;
  grSearchText: string = '';

  get filteredGRData() {
    if (!this.grSearchText) return this.grDataSource;
    return this.grDataSource.filter(item =>
      item.Mblnr && item.Mblnr.toLowerCase().includes(this.grSearchText.toLowerCase())
    );
  }

  // Common properties
  isLoading = true;
  error: string | null = null;

  constructor(
    private router: Router,
    private http: HttpClient
  ) {}

  ngOnInit() {}

  navigateTo(route: string) {
    if (route === 'rfq') {
      this.showRFQTable = true;
      this.showPOTable = false;
      this.showGRTable = false;
      this.fetchRFQData();
    } else if (route === 'po') {
      this.showPOTable = true;
      this.showRFQTable = false;
      this.showGRTable = false;
      this.fetchPOData();
    } else if (route === 'gr') {
      this.showGRTable = true;
      this.showRFQTable = false;
      this.showPOTable = false;
      this.fetchGRData();
    } else {
    this.router.navigate([`/vendor/${route}`]);
    }
  }

  private fetchRFQData() {
    const vendorId = sessionStorage.getItem('vendorId');
    if (!vendorId) {
      this.error = 'Vendor ID not found';
      this.isLoading = false;
      return;
    }

    this.http.get<any>(`${environment.apiUrl}/api/vendor-rfq?vendorId=${vendorId}`)
      .subscribe({
        next: (response) => {
          if (response.success && response.data && response.data.length > 0) {
            this.rfqDataSource = response.data.map((item: any) => ({
              ...item,
              Bedat: this.formatDate(item.Bedat),
              Lfdat: this.formatDate(item.Lfdat)
            }));
          } else {
            this.error = `No RFQ data found for Vendor ID: ${vendorId}`;
          }
          this.isLoading = false;
        },
        error: (err) => {
          if (err.status === 404) {
            this.error = `No RFQ data found for Vendor ID: ${vendorId}`;
          } else {
            this.error = 'Failed to fetch RFQ data. Please try again later.';
          }
          this.isLoading = false;
          console.error('Error fetching RFQ data:', err);
        }
      });
  }

  private fetchPOData() {
    const vendorId = sessionStorage.getItem('vendorId');
    if (!vendorId) {
      this.error = 'Vendor ID not found';
      this.isLoading = false;
      return;
    }

    this.http.get<any>(`${environment.apiUrl}/api/vendor-po?vendorId=${vendorId}`)
      .subscribe({
        next: (response) => {
          if (response.success && response.data && response.data.length > 0) {
            this.poDataSource = response.data.map((item: any) => ({
              ...item,
              Lfdat: this.formatDate(item.Lfdat)
            }));
          } else {
            this.error = `No Purchase Order data found for Vendor ID: ${vendorId}`;
          }
          this.isLoading = false;
        },
        error: (err) => {
          if (err.status === 404) {
            this.error = `No Purchase Order data found for Vendor ID: ${vendorId}`;
          } else {
            this.error = 'Failed to fetch Purchase Order data. Please try again later.';
          }
          this.isLoading = false;
          console.error('Error fetching Purchase Order data:', err);
        }
      });
  }

  private fetchGRData() {
    const vendorId = sessionStorage.getItem('vendorId');
    if (!vendorId) {
      this.error = 'Vendor ID not found';
      this.isLoading = false;
      return;
    }

    this.http.get<any>(`${environment.apiUrl}/api/vendor-gr?vendorId=${vendorId}`)
      .subscribe({
        next: (response) => {
          if (response.success && response.data && response.data.length > 0) {
            this.grDataSource = response.data.map((item: any) => ({
              ...item,
              Budat: this.formatDate(item.Budat)
            }));
          } else {
            this.error = `No Goods Receipt data found for Vendor ID: ${vendorId}`;
          }
          this.isLoading = false;
        },
        error: (err) => {
          if (err.status === 404) {
            this.error = `No Goods Receipt data found for Vendor ID: ${vendorId}`;
          } else {
            this.error = 'Failed to fetch Goods Receipt data. Please try again later.';
          }
          this.isLoading = false;
          console.error('Error fetching Goods Receipt data:', err);
        }
      });
  }

  private formatDate(dateStr: string): string {
    if (!dateStr) return '';
    const match = dateStr.match(/\/Date\((\d+)\)\//);
    if (match) {
      const timestamp = parseInt(match[1]);
      return new Date(timestamp).toLocaleDateString();
    }
    return dateStr;
  }
} 