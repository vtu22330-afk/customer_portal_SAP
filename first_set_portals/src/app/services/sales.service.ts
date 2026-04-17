import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

export interface SalesOrder {
  vbeln: string;      // Sales Order Number
  audat: string;      // Document Date
  auart: string;      // Sales Document Type
  vkorg: string;      // Sales Organization
  vdatu: string;      // Valid From
  bname: string;      // Created By
  kunnr: string;      // Customer Number
  matnr: string;      // Material Number
  arktx: string;      // Material Description
  netwr: string;      // Net Value
  kwmeng: string;     // Order Quantity
}

export interface Delivery {
  vbeln: string;      // Delivery Number
  lfdat: string;      // Delivery Date
  vkorg: string;      // Sales Organization
  kunnr: string;      // Customer Number
  ernam: string;      // Created By
  wadat: string;      // Goods Issue Date
  matnr: string;      // Material Number
  lfimg: string;      // Delivery Quantity
  vrkme: string;      // Sales Unit
  vgbel: string;      // Reference Document
}

@Injectable({
  providedIn: 'root'
})
export class SalesService {
  private apiUrl = 'http://localhost:3000/api';

  constructor(private http: HttpClient) {}

  getSalesOrders(customerId: string): Observable<SalesOrder[]> {
    return this.http.post<{success: boolean, data: SalesOrder[]}>(`${this.apiUrl}/sales-order-data`, { customerId })
      .pipe(
        map(response => response.data)
      );
  }

  getDeliveries(customerId: string): Observable<Delivery[]> {
    return this.http.post<{success: boolean, data: Delivery[]}>(`${this.apiUrl}/deliveries-list`, { customerId })
      .pipe(
        map(response => response.data)
      );
  }
} 