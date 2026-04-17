import { Component, OnInit, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MaterialModule } from '../../material.module';
import { CustomerService, SalesData, Inquiry } from '../../services/customer.service';
import { AuthService } from '../../services/auth.service';
import { MatDialog } from '@angular/material/dialog';
import { MatTable } from '@angular/material/table';
import { SalesService, SalesOrder, Delivery } from '../../services/sales.service';
import { FormsModule } from '@angular/forms';
import { MatSelectModule } from '@angular/material/select';
import { MatOptionModule } from '@angular/material/core';

@Component({
  selector: 'app-dashboard',
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.scss'],
  standalone: true,
  imports: [CommonModule, MaterialModule, FormsModule, MatSelectModule, MatOptionModule]
})
export class DashboardComponent implements OnInit {
  @ViewChild(MatTable) table!: MatTable<any>;
  
  salesData: SalesData = {
    orders: [],
    deliveries: [],
    inquiries: []
  };

  selectedCard: string | null = null;
  inquiries: Inquiry[] = [];
  displayedColumns: string[] = [
    'inquiryNumber',
    'documentDate',
    'customerName',
    'materialNumber',
    'targetQuantity',
    'reqDeliveryDate',
    'materialAvailableDate',
    'netValue'
  ];
  isLoading = false;
  error: string | null = null;

  salesOrders: SalesOrder[] = [];
  isLoadingSalesOrders = false;
  salesOrderError: string | null = null;
  displayedSalesOrderColumns = [
    'vbeln',
    'audat',
    'auart',
    'vkorg',
    'vdatu',
    'bname',
    'kunnr',
    'matnr',
    'arktx',
    'netwr',
    'kwmeng'
  ];

  deliveries: Delivery[] = [];
  isLoadingDeliveries = false;
  deliveryError: string | null = null;
  displayedDeliveryColumns = [
    'vbeln',
    'lfdat',
    'vkorg',
    'kunnr',
    'ernam',
    'wadat',
    'matnr',
    'lfimg',
    'vrkme',
    'vgbel'
  ];

  searchText: string = '';

  selectedSalesOrderDocType: string = '';
  showSalesOrderDocTypeFilter: boolean = false;

  selectedSalesOrderOrg: string = '';
  showSalesOrderOrgFilter: boolean = false;

  selectedSalesOrderMatnr: string = '';
  showSalesOrderMatnrFilter: boolean = false;

  selectedDeliveryMatnr: string = '';
  showDeliveryMatnrFilter: boolean = false;

  selectedInquiryMatnr: string = '';
  showInquiryMatnrFilter: boolean = false;

  selectedDeliveryVgbel: string = '';
  showDeliveryVgbelFilter: boolean = false;

  constructor(
    private customerService: CustomerService,
    private authService: AuthService,
    private dialog: MatDialog,
    private salesService: SalesService
  ) {}

  ngOnInit(): void {
    this.loadInquiryData();
    this.loadSalesOrders();
    this.loadDeliveries();
  }

  private loadInquiryData(): void {
    this.isLoading = true;
    this.error = null;
    this.inquiries = []; // Clear existing data
    
    const customerId = this.authService.getCurrentCustomerId();
    console.log('Loading inquiry data for customer:', customerId);
    
    if (!customerId) {
      console.error('No customer ID found');
      this.error = 'Customer ID not found. Please log in again.';
      this.isLoading = false;
      return;
    }

    this.customerService.getInquiryData(customerId).subscribe({
      next: (data: Inquiry[]) => {
        console.log('Received inquiry data:', data);
        if (data && data.length > 0) {
          this.inquiries = data;
          console.log('Updated inquiries array:', this.inquiries);
          // Force table refresh
          setTimeout(() => {
            if (this.table) {
              this.table.renderRows();
            }
          });
        } else {
          console.log('No inquiry data received or empty array');
          this.error = 'No inquiry data available.';
        }
        this.isLoading = false;
      },
      error: (error: any) => {
        console.error('Error loading inquiry data:', error);
        this.error = error.error?.message || 'Failed to load inquiry data. Please try again.';
        this.isLoading = false;
      }
    });
  }

  loadSalesOrders() {
    this.isLoadingSalesOrders = true;
    this.salesOrderError = null;
    
    const customerId = this.authService.getCurrentCustomerId();
    if (!customerId) {
      this.salesOrderError = 'Customer ID not found. Please log in again.';
      this.isLoadingSalesOrders = false;
      return;
    }

    this.salesService.getSalesOrders(customerId).subscribe({
      next: (data: SalesOrder[]) => {
        this.salesOrders = data;
        this.isLoadingSalesOrders = false;
      },
      error: (error: any) => {
        this.salesOrderError = 'Failed to load sales orders. Please try again later.';
        this.isLoadingSalesOrders = false;
        console.error('Error loading sales orders:', error);
      }
    });
  }

  loadDeliveries() {
    this.isLoadingDeliveries = true;
    this.deliveryError = null;
    
    const customerId = this.authService.getCurrentCustomerId();
    if (!customerId) {
      this.deliveryError = 'Customer ID not found. Please log in again.';
      this.isLoadingDeliveries = false;
      return;
    }

    this.salesService.getDeliveries(customerId).subscribe({
      next: (data: Delivery[]) => {
        this.deliveries = data;
        this.isLoadingDeliveries = false;
      },
      error: (error: any) => {
        this.deliveryError = 'Failed to load deliveries. Please try again later.';
        this.isLoadingDeliveries = false;
        console.error('Error loading deliveries:', error);
      }
    });
  }

  getActiveDeliveries(): number {
    return this.salesData.deliveries.filter(d => d.status === 'In Transit').length;
  }

  getOpenInquiries(): number {
    return this.salesData.inquiries.length;
  }

  getCardIcon(cardType: string): string {
    switch (cardType) {
      case 'inquiries':
        return 'help_outline';
      case 'orders':
        return 'shopping_cart';
      case 'deliveries':
        return 'local_shipping';
      default:
        return 'info';
    }
  }

  getCardTitle(cardType: string): string {
    switch (cardType) {
      case 'inquiries':
        return 'Inquiry Data';
      case 'orders':
        return 'Sale Order Data';
      case 'deliveries':
        return 'List of Delivery';
      default:
        return '';
    }
  }

  getCardData(cardType: string): any[] {
    switch (cardType) {
      case 'inquiries':
        return this.inquiries;
      case 'orders':
        return this.salesOrders;
      case 'deliveries':
        return this.deliveries;
      default:
        return [];
    }
  }

  getCardColumns(cardType: string): string[] {
    switch (cardType) {
      case 'inquiries':
        return this.displayedColumns;
      case 'orders':
        return this.displayedSalesOrderColumns;
      case 'deliveries':
        return this.displayedDeliveryColumns;
      default:
        return [];
    }
  }

  formatDate(date: string): string {
    if (date === '0000-00-00') return 'N/A';
    return new Date(date).toLocaleDateString();
  }

  formatCurrency(amount: number): string {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(amount);
  }

  get salesOrderDocTypes(): string[] {
    const types = this.salesOrders.map(order => order.auart).filter(Boolean);
    return Array.from(new Set(types));
  }

  toggleSalesOrderDocTypeFilter(): void {
    this.showSalesOrderDocTypeFilter = !this.showSalesOrderDocTypeFilter;
  }

  get salesOrderOrgs(): string[] {
    const orgs = this.salesOrders.map(order => order.vkorg).filter(Boolean);
    return Array.from(new Set(orgs));
  }

  toggleSalesOrderOrgFilter(): void {
    this.showSalesOrderOrgFilter = !this.showSalesOrderOrgFilter;
  }

  // Helper to remove leading zeroes
  private stripLeadingZeroes(value: string): string {
    return value ? value.replace(/^0+/, '') : value;
  }

  get salesOrderMatnrs(): string[] {
    const matnrs = this.salesOrders.map(order => order.matnr).filter(Boolean);
    // Remove leading zeroes for display, but keep original for filtering
    return Array.from(new Set(matnrs.map(m => this.stripLeadingZeroes(m))));
  }

  toggleSalesOrderMatnrFilter(): void {
    this.showSalesOrderMatnrFilter = !this.showSalesOrderMatnrFilter;
  }

  get filteredSalesOrders() {
    let filtered = this.salesOrders;
    if (this.selectedSalesOrderDocType) {
      filtered = filtered.filter(order => order.auart === this.selectedSalesOrderDocType);
    }
    if (this.selectedSalesOrderOrg) {
      filtered = filtered.filter(order => order.vkorg === this.selectedSalesOrderOrg);
    }
    if (this.selectedSalesOrderMatnr) {
      filtered = filtered.filter(order => this.stripLeadingZeroes(order.matnr) === this.selectedSalesOrderMatnr);
    }
    if (this.searchText) {
      filtered = filtered.filter(order =>
        order.vbeln && order.vbeln.toLowerCase().includes(this.searchText.toLowerCase())
      );
    }
    return filtered;
  }

  get inquiryMatnrs(): string[] {
    const matnrs = this.inquiries.map(inquiry => inquiry.materialNumber).filter(Boolean);
    return Array.from(new Set(matnrs.map(m => this.stripLeadingZeroes(m))));
  }

  toggleInquiryMatnrFilter(): void {
    this.showInquiryMatnrFilter = !this.showInquiryMatnrFilter;
  }

  get filteredInquiries() {
    let filtered = this.inquiries;
    if (this.selectedInquiryMatnr) {
      filtered = filtered.filter(inquiry => this.stripLeadingZeroes(inquiry.materialNumber) === this.selectedInquiryMatnr);
    }
    if (this.searchText) {
      filtered = filtered.filter(inquiry =>
        inquiry.inquiryNumber && inquiry.inquiryNumber.toLowerCase().includes(this.searchText.toLowerCase())
      );
    }
    return filtered;
  }

  get deliveryMatnrs(): string[] {
    const matnrs = this.deliveries.map(delivery => delivery.matnr).filter(Boolean);
    return Array.from(new Set(matnrs.map(m => this.stripLeadingZeroes(m))));
  }

  toggleDeliveryMatnrFilter(): void {
    this.showDeliveryMatnrFilter = !this.showDeliveryMatnrFilter;
  }

  get deliveryVgbels(): string[] {
    const vgbels = this.deliveries.map(delivery => delivery.vgbel).filter(Boolean);
    return Array.from(new Set(vgbels.map(v => this.stripLeadingZeroes(v))));
  }

  toggleDeliveryVgbelFilter(): void {
    this.showDeliveryVgbelFilter = !this.showDeliveryVgbelFilter;
  }

  get filteredDeliveries() {
    let filtered = this.deliveries;
    if (this.selectedDeliveryMatnr) {
      filtered = filtered.filter(delivery => this.stripLeadingZeroes(delivery.matnr) === this.selectedDeliveryMatnr);
    }
    if (this.selectedDeliveryVgbel) {
      filtered = filtered.filter(delivery => this.stripLeadingZeroes(delivery.vgbel) === this.selectedDeliveryVgbel);
    }
    if (this.searchText) {
      filtered = filtered.filter(delivery =>
        delivery.vbeln && delivery.vbeln.toLowerCase().includes(this.searchText.toLowerCase())
      );
    }
    return filtered;
  }

  onCardClick(cardType: string): void {
    if (this.selectedCard === cardType) {
      this.selectedCard = null;
    } else {
      this.selectedCard = cardType;
      if (cardType === 'inquiries') {
        this.loadInquiryData();
      }
    }
  }
}
