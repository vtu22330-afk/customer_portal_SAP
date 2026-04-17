import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable, of } from 'rxjs';
import { map, catchError } from 'rxjs/operators';
import { environment } from '../../environments/environment';

export interface CustomerProfile {
  kunnr: string;    // Customer Number
  name1: string;    // Customer Name
  ort01: string;    // City
  pstlz: string;    // Postal Code
  regio: string;    // Region
  stras: string;    // Street Address
  telf1: string;    // Telephone Number
}

export interface SalesData {
  inquiries: any[];
  orders: any[];
  deliveries: any[];
}

export interface FinancialData {
  invoices: any[];
  payments: PaymentAging[];
  creditMemos: any[];
  debitMemos: any[];
}

export interface Inquiry {
  inquiryNumber: string;      // VBELN
  documentDate: string;      // AUDAT
  customerName: string;      // NAME1
  materialNumber: string;    // MATNR
  targetQuantity: string;    // KWMENG
  reqDeliveryDate: string;   // Requested Delivery Date (VDATU)
  materialAvailableDate: string; // Material Available Date (FMBDAT)
  netValue: string;        
}

export interface DebitMemo {
  vbeln: string;      // Debit Memo Number
  fkart: string;      // Billing Type
  fkdat: string;      // Billing Date
  netwr: string;      // Net Value
  waerk: string;      // Currency
  kunag: string;      // Sold-to Party
  matnr: string;      // Material Number
  arktx: string;      // Material Description
  fkimg: string;      // Billing Quantity
  vrkme: string;      // Sales Unit
  vbelv: string;      // Reference Document
  vgbel: string;      // Reference Document
}

export interface CreditMemo {
  vbeln: string;      // Credit Memo Number
  fkart: string;      // Billing Type
  fkdat: string;      // Billing Date
  netwr: string;      // Net Value
  waerk: string;      // Currency
  kunag: string;      // Sold-to Party
  matnr: string;      // Material Number
  arktx: string;      // Material Description
  fkimg: string;      // Billing Quantity
  vrkme: string;      // Sales Unit
  vbelv: string;      // Reference Document
  vgbel: string;      // Reference Document
}

export interface PaymentAging {
  vbeln: string;
  bukrs: string;
  gjahr: string;
  kunnr: string;
  name1: string;
  netwr: string;
  waers: string;
  fkdat: string;
  aging: number;
}

export interface Invoice {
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

//       wa_data-vbeln  = ls_vbak-vbeln.
//       wa_data-audat  = ls_vbak-audat.
//       wa_data-name1  = lv_name1.
//       wa_data-matnr  = ls_vbap-matnr.
//       wa_data-kwmeng = ls_vbap-kwmeng.
//       wa_data-guebg  = ls_vbak-guebg.
//       wa_data-gueen  = ls_vbak-gueen.
//       wa_data-netwr  = ls_vbap-netwr.

export interface InquiryResponse {
  success: boolean;
  message: string;
  data: Inquiry[];
}

export interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data: T;
}

@Injectable({
  providedIn: 'root'
})
export class CustomerService {
  private apiUrl = environment.apiUrl;

  constructor(private http: HttpClient) {}

  private getAuthHeaders(): HttpHeaders {
    const currentUser = JSON.parse(localStorage.getItem('currentUser') || 'null');
    return new HttpHeaders({
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${currentUser?.token || ''}`
    });
  }

  getCustomers(): Observable<any> {
    return this.http.get(`${this.apiUrl}/customers`);
  }

  getCustomer(id: string): Observable<any> {
    return this.http.get(`${this.apiUrl}/customers/${id}`);
  }

  createCustomer(customer: any): Observable<any> {
    return this.http.post(`${this.apiUrl}/customers`, customer);
  }

  updateCustomer(id: string, customer: any): Observable<any> {
    return this.http.put(`${this.apiUrl}/customers/${id}`, customer);
  }

  deleteCustomer(id: string): Observable<any> {
    return this.http.delete(`${this.apiUrl}/customers/${id}`);
  }

  getCustomerProfile(customerId: string): Observable<ApiResponse<CustomerProfile[]>> {
    return this.http.post<ApiResponse<CustomerProfile[]>>(`${this.apiUrl}/api/profile`, { customerId });
  }

  getFinancialData(customerId: string): Observable<FinancialData> {
    return this.http.get<FinancialData>(`${this.apiUrl}/api/financial-data/${customerId}`);
  }

  getInquiryData(customerId: string): Observable<Inquiry[]> {
    console.log('Fetching inquiry data for customer:', customerId);
    const url = `${this.apiUrl}/api/inquiry-data`;
    console.log('API URL:', url);
    
    const requestBody = {
      customerId: customerId
    };
    
    return this.http.post<InquiryResponse>(url, requestBody).pipe(
      map(response => {
        console.log('Raw API response:', response);
        
        if (!response || !response.success) {
          console.error('Invalid response received:', response);
          return [];
        }

        if (!response.data || !Array.isArray(response.data)) {
          console.error('No data array in response:', response);
          return [];
        }

        console.log('Inquiry data:', response.data);
        return response.data;
      }),
      catchError(error => {
        console.error('Error fetching inquiry data:', error);
        console.error('Error details:', {
          status: error.status,
          statusText: error.statusText,
          error: error.error,
          message: error.message
        });
        return of([]);
      })
    );
  }

  // Helper method to format SAP date
  private formatSapDate(sapDate: string): Date {
    // Implement SAP date format conversion
    return new Date(sapDate);
  }

  // Helper method to format SAP currency
  private formatSapCurrency(amount: number): number {
    // Implement SAP currency format conversion
    return amount;
  }

  getDebitMemoData(customerId: string): Observable<{success: boolean, data: DebitMemo[]}> {
    return this.http.post<{success: boolean, data: DebitMemo[]}>(`${this.apiUrl}/api/debit-memo-data`, { customerId });
  }

  getCreditMemoData(customerId: string): Observable<{success: boolean, data: CreditMemo[]}> {
    return this.http.post<{success: boolean, data: CreditMemo[]}>(`${this.apiUrl}/api/credit-memo-data`, { customerId });
  }

  getPaymentsAgingData(customerId: string): Observable<ApiResponse<PaymentAging[]>> {
    return this.http.post<ApiResponse<PaymentAging[]>>(`${this.apiUrl}/api/payments-aging-data`, { customerId });
  }

  getInvoiceData(customerId: string): Observable<ApiResponse<Invoice[]>> {
    return this.http.post<ApiResponse<Invoice[]>>(`${this.apiUrl}/api/invoice`, { customerId });
  }
}
