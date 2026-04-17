import { Component, OnInit, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MaterialModule } from '../../material.module';
import { CustomerService, FinancialData, DebitMemo, CreditMemo, PaymentAging } from '../../services/customer.service';
import { AuthService } from '../../services/auth.service';
import { MatTable } from '@angular/material/table';
import { HttpClient } from '@angular/common/http';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { FormsModule } from '@angular/forms';
import { SalesService, SalesOrder } from '../../services/sales.service';
import { MatSelectModule } from '@angular/material/select';
import { MatOptionModule } from '@angular/material/core';

interface Invoice {
  vbeln: string;    // Billing Doc
  vkorg: string;    // Sales Org
  kunag: string;    // Sold-To Party
  kunrg: string;    // Payer
  fkdat: string;    // Billing Date
  waerk: string;    // Currency
  netwr: string;    // Net Value
  ernam: string;    // Created By
  erdat: string;    // Created On
}

@Component({
  selector: 'app-financial',
  templateUrl: './financial.component.html',
  styleUrls: ['./financial.component.scss'],
  standalone: true,
  imports: [CommonModule, MaterialModule, FormsModule, MatSelectModule, MatOptionModule]
})
export class FinancialComponent implements OnInit {
  @ViewChild(MatTable) table!: MatTable<any>;
  Number = Number;

  selectedCard: string | null = null;
  financialData: FinancialData = {
    invoices: [],
    payments: [],
    creditMemos: [],
    debitMemos: []
  };

  // Invoices
  isLoadingInvoices = false;
  invoiceError: string | null = null;
  displayedInvoiceColumns: string[] = [
    'vbeln',
    'vkorg',
    'kunag',
    'kunrg',
    'fkdat',
    'waerk',
    'netwr',
    'ernam',
    'erdat'
  ];

  // Payments
  isLoadingPayments = false;
  paymentError: string | null = null;
  displayedPaymentColumns = [
    'vbeln',
    'bukrs',
    'gjahr',
    'kunnr',
    'name1',
    'netwr',
    'waers',
    'fkdat',
    'aging'
  ];

  // Credit Memos
  isLoadingCreditMemos = false;
  creditMemoError: string | null = null;
  displayedCreditMemoColumns = [
    'vbeln',
    'fkart',
    'fkdat',
    'netwr',
    'waerk',
    'kunag',
    'matnr',
    'arktx',
    'fkimg',
    'vrkme',
    //'vbelv',
    'vgbel'
  ];

  // Debit Memos
  isLoadingDebitMemos = false;
  debitMemoError: string | null = null;
  displayedDebitMemoColumns = [
    'vbeln',
    'fkart',
    'fkdat',
    'netwr',
    'waerk',
    'kunag',
    'matnr',
    'arktx',
    'fkimg',
    'vrkme',
    //'vbelv',
    'vgbel'
  ];

  // Add new properties for PDF handling
  pdfUrl: SafeResourceUrl | null = null;
  showPdfViewer = false;
  isLoadingPdf = false;
  pdfError: string | null = null;

  // Search text for each section
  invoiceSearchText: string = '';
  paymentSearchText: string = '';
  creditMemoSearchText: string = '';
  debitMemoSearchText: string = '';

  salesOrders: SalesOrder[] = [];

  selectedCreditMemoMatnr: string = '';
  showCreditMemoMatnrFilter: boolean = false;
  selectedDebitMemoMatnr: string = '';
  showDebitMemoMatnrFilter: boolean = false;

  constructor(
    private customerService: CustomerService,
    private authService: AuthService,
    private http: HttpClient,
    private sanitizer: DomSanitizer,
    private salesService: SalesService
  ) {}

  ngOnInit(): void {
    this.loadFinancialData();
    this.loadSalesOrders();
  }

  onCardClick(cardType: string): void {
    if (this.selectedCard === cardType) {
      this.selectedCard = null;
    } else {
      this.selectedCard = cardType;
    }
  }

  private loadFinancialData(): void {
    const customerId = this.authService.getCurrentCustomerId();
    if (customerId) {
      this.loadInvoices(customerId);
      this.loadPayments(customerId);
      this.loadCreditMemos(customerId);
      this.loadDebitMemos(customerId);
    }
  }

  private loadInvoices(customerId: string): void {
    this.isLoadingInvoices = true;
    this.invoiceError = null;

    this.customerService.getInvoiceData(customerId).subscribe({
      next: (response) => {
        if (response.success) {
          this.financialData.invoices = response.data;
        } else {
          this.invoiceError = 'Failed to load invoice data';
          console.error('Invoice response indicated failure:', response);
        }
        this.isLoadingInvoices = false;
      },
      error: (error) => {
        this.invoiceError = 'Failed to load invoice data. Please try again later.';
        this.isLoadingInvoices = false;
        console.error('Error loading invoice data:', error);
        console.error('Error details:', {
          status: error.status,
          statusText: error.statusText,
          error: error.error,
          message: error.message
        });
      }
    });
  }

  private loadPayments(customerId: string): void {
    this.isLoadingPayments = true;
    this.paymentError = null;
    this.customerService.getPaymentsAgingData(customerId).subscribe({
      next: (response) => {
        if (response.success) {
          this.financialData.payments = response.data;
        } else {
          this.paymentError = 'Failed to load payments. Please try again later.';
          console.error('Payments response indicated failure:', response);
        }
        this.isLoadingPayments = false;
      },
      error: (error) => {
        this.paymentError = 'Failed to load payments. Please try again later.';
        this.isLoadingPayments = false;
        console.error('Error loading payments:', error);
        console.error('Error details:', {
          status: error.status,
          statusText: error.statusText,
          error: error.error,
          message: error.message
        });
      }
    });
  }

  private loadCreditMemos(customerId: string): void {
    this.isLoadingCreditMemos = true;
    this.creditMemoError = null;
    console.log('Loading credit memos for customer:', customerId);
    
    this.customerService.getCreditMemoData(customerId).subscribe({
      next: (response) => {
        console.log('Credit memo response:', response);
        if (response.success) {
          this.financialData.creditMemos = response.data;
        } else {
          this.creditMemoError = 'Failed to load credit memos. Please try again later.';
          console.error('Credit memo response indicated failure:', response);
        }
        this.isLoadingCreditMemos = false;
      },
      error: (error) => {
        this.creditMemoError = 'Failed to load credit memos. Please try again later.';
        this.isLoadingCreditMemos = false;
        console.error('Error loading credit memos:', error);
        console.error('Error details:', {
          status: error.status,
          statusText: error.statusText,
          error: error.error,
          message: error.message
        });
      }
    });
  }

  private loadDebitMemos(customerId: string): void {
    this.isLoadingDebitMemos = true;
    this.debitMemoError = null;
    console.log('Loading debit memos for customer:', customerId);
    
    this.customerService.getDebitMemoData(customerId).subscribe({
      next: (response) => {
        console.log('Debit memo response:', response);
        if (response.success) {
          this.financialData.debitMemos = response.data;
        } else {
          this.debitMemoError = 'Failed to load debit memos. Please try again later.';
          console.error('Debit memo response indicated failure:', response);
        }
        this.isLoadingDebitMemos = false;
      },
      error: (error) => {
        this.debitMemoError = 'Failed to load debit memos. Please try again later.';
        this.isLoadingDebitMemos = false;
        console.error('Error loading debit memos:', error);
        console.error('Error details:', {
          status: error.status,
          statusText: error.statusText,
          error: error.error,
          message: error.message
        });
      }
    });
  }

  private loadSalesOrders(): void {
    const customerId = this.authService.getCurrentCustomerId();
    if (!customerId) return;
    this.salesService.getSalesOrders(customerId).subscribe({
      next: (data) => {
        this.salesOrders = data;
      },
      error: (error) => {
        console.error('Error loading sales orders for overall sales data:', error);
      }
    });
  }

  getCardIcon(cardType: string): string {
    switch (cardType) {
      case 'invoices':
        return 'receipt';
      case 'payments':
        return 'payments';
      case 'creditMemos':
        return 'credit_card';
      case 'debitMemos':
        return 'money_off';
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
      case 'creditMemos':
        return 'Credit Memos';
      case 'debitMemos':
        return 'Debit Memos';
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
      case 'creditMemos':
        return this.financialData.creditMemos;
      case 'debitMemos':
        return this.financialData.debitMemos;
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
      case 'creditMemos':
        return this.displayedCreditMemoColumns;
      case 'debitMemos':
        return this.displayedDebitMemoColumns;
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

  getTotalCreditMemos(): number {
    return this.financialData.creditMemos.reduce((sum, memo) => sum + (Number(memo.netwr) || 0), 0);
  }

  getTotalDebitMemos(): number {
    return this.financialData.debitMemos.reduce((sum, memo) => sum + (Number(memo.netwr) || 0), 0);
  }

  getTotalCreditAmount(): number {
    return this.financialData.creditMemos.reduce((sum, memo) => sum + (Number(memo.netwr) || 0), 0);
  }

  getTotalDebitAmount(): number {
    return this.financialData.debitMemos.reduce((sum, memo) => sum + (Number(memo.netwr) || 0), 0);
  }

  formatDate(date: string): string {
    if (!date) return '';
    return new Date(date).toLocaleDateString();
  }

  formatCurrency(amount: number): string {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);
  }

  // Add new method to handle PDF viewing
  viewInvoicePdf(invoiceNumber: string): void {
    const customerId = this.authService.getCurrentCustomerId();
    if (!customerId) {
      this.pdfError = 'Customer ID not found';
      return;
    }

    this.isLoadingPdf = true;
    this.pdfError = null;
    this.showPdfViewer = true;

    // Log the request parameters for debugging
    console.log('Requesting PDF with:', { customerId, invoiceNumber });

    // Use the full URL to the backend service
    const apiUrl = 'http://localhost:3000/api/invoice-pdf'; // Adjust this URL to match your backend service

    this.http.post(apiUrl, 
      { 
        customerId: customerId,
        invoiceNumber: invoiceNumber 
      }, 
      { 
        responseType: 'blob',
        observe: 'response',
        headers: {
          'Accept': 'application/pdf',
          'Content-Type': 'application/json'
        }
      }
    ).subscribe({
      next: (response) => {
        console.log('PDF Response:', response);
        if (!response.body) {
          this.pdfError = 'No PDF data received';
          this.isLoadingPdf = false;
          return;
        }

        // Check if the response is actually a PDF
        if (response.body.type !== 'application/pdf') {
          // If not a PDF, try to read it as text to get error message
          const reader = new FileReader();
          reader.onload = () => {
            try {
              const errorResponse = JSON.parse(reader.result as string);
              this.pdfError = errorResponse.message || 'Invalid PDF response';
            } catch (e) {
              this.pdfError = 'Invalid response format';
            }
            this.isLoadingPdf = false;
          };
          reader.readAsText(response.body);
          return;
        }

        const blob = new Blob([response.body], { type: 'application/pdf' });
        const url = window.URL.createObjectURL(blob);
        this.pdfUrl = this.sanitizer.bypassSecurityTrustResourceUrl(url);
        this.isLoadingPdf = false;
      },
      error: (error) => {
        console.error('Error loading PDF:', error);
        // Log the full error details
        console.error('Error details:', {
          status: error.status,
          statusText: error.statusText,
          error: error.error,
          message: error.message,
          url: apiUrl
        });

        // Try to read error message from blob if available
        if (error.error instanceof Blob) {
          const reader = new FileReader();
          reader.onload = () => {
            try {
              const errorResponse = JSON.parse(reader.result as string);
              this.pdfError = errorResponse.message || 'Failed to load PDF';
            } catch (e) {
              this.pdfError = `Failed to load PDF (Status: ${error.status}) - Please check if the backend service is running`;
            }
            this.isLoadingPdf = false;
          };
          reader.readAsText(error.error);
        } else {
          this.pdfError = `Failed to load PDF (Status: ${error.status}) - Please check if the backend service is running`;
          this.isLoadingPdf = false;
        }
      }
    });
  }

  closePdfViewer(): void {
    this.showPdfViewer = false;
    this.pdfUrl = null;
    this.pdfError = null;
  }

  // Filtered data getters
  get filteredInvoices() {
    if (!this.invoiceSearchText) return this.financialData.invoices;
    return this.financialData.invoices.filter(invoice =>
      invoice.vbeln && invoice.vbeln.toLowerCase().includes(this.invoiceSearchText.toLowerCase())
    );
  }

  get filteredPayments() {
    if (!this.paymentSearchText) return this.financialData.payments;
    return this.financialData.payments.filter(payment =>
      payment.vbeln && payment.vbeln.toLowerCase().includes(this.paymentSearchText.toLowerCase())
    );
  }

  private stripLeadingZeroes(value: string): string {
    return value ? value.replace(/^0+/, '') : value;
  }

  get creditMemoMatnrs(): string[] {
    const matnrs = this.financialData.creditMemos.map(memo => memo.matnr).filter(Boolean);
    return Array.from(new Set(matnrs.map(m => this.stripLeadingZeroes(m))));
  }

  toggleCreditMemoMatnrFilter(): void {
    this.showCreditMemoMatnrFilter = !this.showCreditMemoMatnrFilter;
  }

  get debitMemoMatnrs(): string[] {
    const matnrs = this.financialData.debitMemos.map(memo => memo.matnr).filter(Boolean);
    return Array.from(new Set(matnrs.map(m => this.stripLeadingZeroes(m))));
  }

  toggleDebitMemoMatnrFilter(): void {
    this.showDebitMemoMatnrFilter = !this.showDebitMemoMatnrFilter;
  }

  get filteredCreditMemos() {
    let filtered = this.financialData.creditMemos;
    if (this.selectedCreditMemoMatnr) {
      filtered = filtered.filter(memo => this.stripLeadingZeroes(memo.matnr) === this.selectedCreditMemoMatnr);
    }
    if (this.creditMemoSearchText) {
      filtered = filtered.filter(memo =>
        memo.vbeln && memo.vbeln.toLowerCase().includes(this.creditMemoSearchText.toLowerCase())
      );
    }
    return filtered;
  }

  get filteredDebitMemos() {
    let filtered = this.financialData.debitMemos;
    if (this.selectedDebitMemoMatnr) {
      filtered = filtered.filter(memo => this.stripLeadingZeroes(memo.matnr) === this.selectedDebitMemoMatnr);
    }
    if (this.debitMemoSearchText) {
      filtered = filtered.filter(memo =>
        memo.vbeln && memo.vbeln.toLowerCase().includes(this.debitMemoSearchText.toLowerCase())
      );
    }
    return filtered;
  }

  getOverallSalesValue(): number {
    return this.salesOrders.reduce((sum, order) => sum + (Number(order.netwr) || 0), 0);
  }

  getTop5SoldMaterials(): { matnr: string, arktx: string, count: number }[] {
    const materialMap: { [matnr: string]: { arktx: string, count: number } } = {};
    this.salesOrders.forEach(order => {
      if (!order.matnr) return;
      if (!materialMap[order.matnr]) {
        materialMap[order.matnr] = { arktx: order.arktx, count: 0 };
      }
      materialMap[order.matnr].count++;
    });
    return Object.entries(materialMap)
      .map(([matnr, { arktx, count }]) => ({ matnr, arktx, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);
  }

  getTotalSalesOrders(): number {
    return this.salesOrders.length;
  }

  getDayWithMostSales(): { date: string, count: number } | null {
    if (!this.salesOrders.length) return null;
    const dateMap: { [date: string]: number } = {};
    this.salesOrders.forEach(order => {
      if (!order.audat) return;
      const date = new Date(order.audat).toLocaleDateString();
      dateMap[date] = (dateMap[date] || 0) + 1;
    });
    const topDay = Object.entries(dateMap).sort((a, b) => b[1] - a[1])[0];
    return topDay ? { date: topDay[0], count: topDay[1] } : null;
  }
}
