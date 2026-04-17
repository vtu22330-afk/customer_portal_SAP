import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class ApiService {
  private baseUrl = environment.apiUrl;
  private headers = new HttpHeaders({
    'Content-Type': 'application/json'
  });

  constructor(private http: HttpClient) {}

  private getAuthHeaders(): HttpHeaders {
    const token = localStorage.getItem('auth_token');
    return this.headers.set('Authorization', `Bearer ${token}`);
  }

  // Customer Profile APIs
  getCustomerProfile(customerId: string): Observable<any> {
    return this.http.get(`${this.baseUrl}/customers/${customerId}/profile`, {
      headers: this.getAuthHeaders()
    });
  }

  // Sales Data APIs
  getSalesData(customerId: string): Observable<any> {
    return this.http.get(`${this.baseUrl}/customers/${customerId}/sales`, {
      headers: this.getAuthHeaders()
    });
  }

  // Inquiries APIs
  getInquiries(customerId: string): Observable<any> {
    return this.http.get(`${this.baseUrl}/customers/${customerId}/inquiries`, {
      headers: this.getAuthHeaders()
    });
  }

  createInquiry(customerId: string, inquiryData: any): Observable<any> {
    return this.http.post(`${this.baseUrl}/customers/${customerId}/inquiries`, inquiryData, {
      headers: this.getAuthHeaders()
    });
  }

  // Orders APIs
  getOrders(customerId: string): Observable<any> {
    return this.http.get(`${this.baseUrl}/customers/${customerId}/orders`, {
      headers: this.getAuthHeaders()
    });
  }

  getOrderDetails(customerId: string, orderId: string): Observable<any> {
    return this.http.get(`${this.baseUrl}/customers/${customerId}/orders/${orderId}`, {
      headers: this.getAuthHeaders()
    });
  }

  // Deliveries APIs
  getDeliveries(customerId: string): Observable<any> {
    return this.http.get(`${this.baseUrl}/customers/${customerId}/deliveries`, {
      headers: this.getAuthHeaders()
    });
  }

  getDeliveryDetails(customerId: string, deliveryId: string): Observable<any> {
    return this.http.get(`${this.baseUrl}/customers/${customerId}/deliveries/${deliveryId}`, {
      headers: this.getAuthHeaders()
    });
  }

  // Financial APIs
  getFinancialData(customerId: string): Observable<any> {
    return this.http.get(`${this.baseUrl}/customers/${customerId}/financial`, {
      headers: this.getAuthHeaders()
    });
  }

  // Error handling
  private handleError(error: any): Observable<never> {
    console.error('API Error:', error);
    throw error;
  }
} 