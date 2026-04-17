import { Component, OnInit, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { MatTable } from '@angular/material/table';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatTableModule } from '@angular/material/table';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatMenuModule } from '@angular/material/menu';
import { MatTooltipModule } from '@angular/material/tooltip';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import { FormsModule } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';

interface CreditDebitMemo {
  Belnr: string;
  Usnam: string;
  Lifnr: string;
  Bukrs: string;
  Gjahr: string;
  Bldat: string;
  Budat: string;
  Wrbtr: string;
  Waers: string;
  Hkont: string;
  Shkzg: string;
  MemoType: string;
}

interface FinancialData {
  invoices: any[];
  payments: any[];
  memos: CreditDebitMemo[];
  paymentsAging: any[];
}

interface PaymentAgingData {
  Belnr: string;
  Lifnr: string;
  Bukrs: string;
  Gjahr: string;
  Bldat: string;
  Budat: string;
  Wrbtr: string;
  Dmbtr: string;
  Shkzg: string;
  Waers: string;
  Aging: string;
  AgingBucket: string;
}

interface InvoiceData {
  Lifnr: string;
  Gjahr: string;
  Bukrs: string;
  Bldat: string;
  Waers: string;
  Ebeln: string;
  Ebelp: string;
  Matnr: string;
  Meins: string;
}

@Component({
  selector: 'app-vendor-financial',
  standalone: true,
  imports: [
    CommonModule,
    MatCardModule,
    MatIconModule,
    MatButtonModule,
    MatTableModule,
    MatProgressSpinnerModule,
    MatMenuModule,
    MatTooltipModule,
    FormsModule,
    MatFormFieldModule,
    MatInputModule
  ],
  templateUrl: './vendor-financial.component.html',
  styleUrls: ['./vendor-financial.component.scss']
})
export class VendorFinancialComponent implements OnInit {
  @ViewChild(MatTable) table!: MatTable<any>;
  Number = Number;

  selectedCard: string | null = null;
  financialData: FinancialData = {
    invoices: [],
    payments: [],
    memos: [],
    paymentsAging: []
  };

  // Invoices
  isLoadingInvoices = false;
  invoiceError: string | null = null;
  displayedInvoiceColumns: string[] = [
    'Belnr',
    'Lifnr',
    'Gjahr',
    'Bukrs',
    'Bldat',
    'Waers',
    'Ebeln',
    'Ebelp',
    'Matnr',
    'Meins',
    'actions'
  ];

  // Payments
  isLoadingPayments = false;
  paymentError: string | null = null;
  displayedPaymentColumns: string[] = [
    'vbeln',
    'bukrs',
    'lifnr',
    'name1',
    'bldat',
    'netwr',
    'waers',
    'status',
    'aging'
  ];

  // Credit/Debit Memos
  isLoadingMemos = false;
  memoError: string | null = null;
  displayedMemoColumns: string[] = [
    'Belnr',
    'Bukrs',
    'Gjahr',
    'Bldat',
    'Budat',
    'Wrbtr',
    'Waers',
    'Hkont',
    'Shkzg',
    'MemoType',
    'Usnam'
  ];

  paymentsAging: PaymentAgingData[] = [];
  isLoadingPaymentsAging = false;
  paymentsAgingError: string | null = null;

  displayedPaymentsAgingColumns: string[] = [
    'Belnr',
    'Bukrs',
    'Gjahr',
    'Bldat',
    'Budat',
    'Wrbtr',
    'Dmbtr',
    'Shkzg',
    'Waers',
    'Aging',
    'AgingBucket'
  ];

  invoiceSearchText: string = '';
  paymentsAgingSearchText: string = '';
  memoSearchText: string = '';

  constructor(
    private router: Router,
    private http: HttpClient
  ) {}

  ngOnInit(): void {
    this.loadFinancialData();
  }

  onCardClick(cardType: string): void {
    if (this.selectedCard === cardType) {
      this.selectedCard = null;
    } else {
      this.selectedCard = cardType;
      switch (cardType) {
        case 'invoices':
          this.loadInvoices(sessionStorage.getItem('vendorId') || '');
          break;
        case 'memos':
          this.loadMemos();
          break;
        case 'paymentsAging':
          this.loadPaymentsAging();
          break;
      }
    }
  }

  private loadFinancialData(): void {
    const vendorId = sessionStorage.getItem('vendorId');
    if (vendorId) {
      this.loadInvoices(vendorId);
      this.loadPayments(vendorId);
    }
  }

  private loadInvoices(vendorId: string): void {
    this.isLoadingInvoices = true;
    this.invoiceError = null;

    this.http.get<any>(`${environment.apiUrl}/api/vendor-invoices?vendorId=${vendorId}`)
      .subscribe({
        next: (response) => {
          if (response.success && response.data && response.data.length > 0) {
            this.financialData.invoices = response.data.map((item: any) => ({
              ...item,
              Bldat: this.formatDate(item.Bldat)
            }));
          } else {
            this.invoiceError = `No invoice data found for Vendor ID: ${vendorId}`;
          }
          this.isLoadingInvoices = false;
        },
        error: (err) => {
          if (err.status === 404) {
            this.invoiceError = `No invoice data found for Vendor ID: ${vendorId}`;
          } else {
            this.invoiceError = 'Failed to fetch invoice data. Please try again later.';
          }
    this.isLoadingInvoices = false;
          console.error('Error fetching invoice data:', err);
        }
      });
  }

  private loadPayments(vendorId: string): void {
    this.isLoadingPayments = true;
    this.paymentError = null;
    // TODO: Implement API call to load payments
    // For now, using mock data
    this.financialData.payments = [
      {
        vbeln: '2000000123',
        bukrs: '1000',
        lifnr: vendorId,
        name1: 'Vendor Name',
        bldat: '2024-03-20',
        netwr: '1000.00',
        waers: 'USD',
        status: 'Cleared',
        aging: '0 days'
      }
    ];
    this.isLoadingPayments = false;
  }

  private loadMemos(): void {
    const vendorId = sessionStorage.getItem('vendorId');
    if (!vendorId) {
      this.memoError = 'Vendor ID not found';
      this.isLoadingMemos = false;
      return;
    }

    this.isLoadingMemos = true;
    this.memoError = null;

    this.http.get<any>(`${environment.apiUrl}/api/vendor-cr-db?vendorId=${vendorId}`)
      .subscribe({
        next: (response) => {
          if (response.success && response.data && response.data.length > 0) {
            this.financialData.memos = response.data.map((item: any) => ({
              ...item,
              Bldat: this.formatDate(item.Bldat),
              Budat: this.formatDate(item.Budat)
            }));
          } else {
            this.memoError = `No Credit/Debit Memo data found for Vendor ID: ${vendorId}`;
          }
          this.isLoadingMemos = false;
        },
        error: (err) => {
          if (err.status === 404) {
            this.memoError = `No Credit/Debit Memo data found for Vendor ID: ${vendorId}`;
          } else {
            this.memoError = 'Failed to fetch Credit/Debit Memo data. Please try again later.';
          }
    this.isLoadingMemos = false;
          console.error('Error fetching Credit/Debit Memo data:', err);
        }
      });
  }

  private loadPaymentsAging(): void {
    const vendorId = sessionStorage.getItem('vendorId');
    if (!vendorId) {
      this.paymentsAgingError = 'Vendor ID not found';
      this.isLoadingPaymentsAging = false;
      return;
    }

    this.isLoadingPaymentsAging = true;
    this.paymentsAgingError = null;

    this.http.get<any>(`${environment.apiUrl}/api/vendor-pa?vendorId=${vendorId}`)
      .subscribe({
        next: (response) => {
          if (response.success && response.data && response.data.length > 0) {
            this.paymentsAging = response.data.map((item: any) => ({
              ...item,
              Bldat: this.formatDate(item.Bldat),
              Budat: this.formatDate(item.Budat)
            }));
            this.financialData.paymentsAging = this.paymentsAging;
          } else {
            this.paymentsAgingError = `No Payments and Aging data found for Vendor ID: ${vendorId}`;
          }
          this.isLoadingPaymentsAging = false;
        },
        error: (err) => {
          if (err.status === 404) {
            this.paymentsAgingError = `No Payments and Aging data found for Vendor ID: ${vendorId}`;
          } else {
            this.paymentsAgingError = 'Failed to fetch Payments and Aging data. Please try again later.';
          }
          this.isLoadingPaymentsAging = false;
          console.error('Error fetching Payments and Aging data:', err);
        }
      });
  }

  getCardIcon(cardType: string): string {
    switch (cardType) {
      case 'invoices':
        return 'receipt';
      case 'payments':
        return 'payments';
      case 'memos':
        return 'swap_horiz';
      case 'paymentsAging':
        return 'schedule';
      default:
        return 'info';
    }
  }

  getCardTitle(cardType: string): string {
    switch (cardType) {
      case 'invoices':
        return 'Invoices';
      case 'payments':
        return 'Payments';
      case 'memos':
        return 'Credit/Debit Memos';
      case 'paymentsAging':
        return 'Payments and Aging';
      default:
        return '';
    }
  }

  getCardData(cardType: string): any[] {
    switch (cardType) {
      case 'invoices':
        return this.financialData.invoices;
      case 'payments':
        return this.financialData.payments;
      case 'memos':
        return this.financialData.memos;
      case 'paymentsAging':
        return this.paymentsAging;
      default:
        return [];
    }
  }

  getCardColumns(cardType: string): string[] {
    switch (cardType) {
      case 'invoices':
        return this.displayedInvoiceColumns;
      case 'payments':
        return this.displayedPaymentColumns;
      case 'memos':
        return this.displayedMemoColumns;
      case 'paymentsAging':
        return this.displayedPaymentsAgingColumns;
      default:
        return [];
    }
  }

  getTotalInvoices(): number {
    return this.financialData.invoices.reduce((sum, invoice) => sum + (Number(invoice.netwr) || 0), 0);
  }

  getTotalPayments(): number {
    return this.financialData.payments.reduce((sum, payment) => sum + (Number(payment.netwr) || 0), 0);
  }

  getTotalMemos(): number {
    return this.financialData.memos.reduce((total, memo) => {
      const amount = parseFloat(memo.Wrbtr) || 0;
      return total + amount;
    }, 0);
  }

  getTotalDebitMemos(): number {
    return this.financialData.memos.reduce((total, memo) => {
      if (memo.Shkzg === 'S') { // 'S' indicates debit
        const amount = parseFloat(memo.Wrbtr) || 0;
        return total + amount;
      }
      return total;
    }, 0);
  }

  getTotalCreditMemos(): number {
    return this.financialData.memos.reduce((total, memo) => {
      if (memo.Shkzg === 'H') { // 'H' indicates credit
        const amount = parseFloat(memo.Wrbtr) || 0;
        return total + amount;
      }
      return total;
    }, 0);
  }

  getTotalPaymentsAging(): number {
    return this.paymentsAging.reduce((total, payment) => {
      const amount = parseFloat(payment.Wrbtr) || 0;
      return total + amount;
    }, 0);
  }

  formatDate(dateStr: string): string {
    if (!dateStr) return '';
    const match = dateStr.match(/\/Date\((\d+)\)\//);
    if (match) {
      const timestamp = parseInt(match[1]);
      return new Date(timestamp).toLocaleDateString();
    }
    return dateStr;
  }

  formatCurrency(amount: number): string {
    return amount.toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });
  }

  downloadInvoicePDF(vendorId: string, ebeln: string): void {
    this.isLoadingInvoices = true;
    this.invoiceError = null;

    this.http.get(`${environment.apiUrl}/api/vendor-invoice-pdf?vendorId=${vendorId}&Ebeln=${ebeln}`, 
      { responseType: 'blob' }
    ).subscribe({
      next: (response: Blob) => {
        const blob = new Blob([response], { type: 'application/pdf' });
        const url = window.URL.createObjectURL(blob);
        window.open(url, '_blank');
        this.isLoadingInvoices = false;
      },
      error: (error) => {
        console.error('Error downloading PDF:', error);
        this.isLoadingInvoices = false;
        this.invoiceError = 'Failed to download PDF';
      }
    });
  }

  get filteredInvoices() {
    if (!this.invoiceSearchText) return this.financialData.invoices;
    return this.financialData.invoices.filter(item =>
      item.Belnr && item.Belnr.toLowerCase().includes(this.invoiceSearchText.toLowerCase())
    );
  }

  get filteredPaymentsAging() {
    if (!this.paymentsAgingSearchText) return this.paymentsAging;
    return this.paymentsAging.filter(item =>
      item.Belnr && item.Belnr.toLowerCase().includes(this.paymentsAgingSearchText.toLowerCase())
    );
  }

  get filteredMemos() {
    if (!this.memoSearchText) return this.financialData.memos;
    return this.financialData.memos.filter(item =>
      item.Belnr && item.Belnr.toLowerCase().includes(this.memoSearchText.toLowerCase())
    );
  }
} 