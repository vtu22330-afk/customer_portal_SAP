import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable, of } from 'rxjs';
import { map, catchError } from 'rxjs/operators';
import { environment } from '../../environments/environment';

interface User {
  customerId?: string;
  vendorId?: string;
  employeeId?: string;
  customerName?: string;
  vendorName?: string;
  employeeName?: string;
}

interface AuthResponse {
  success: boolean;
  message: string;
  user?: User;
  isVendor?: boolean;
  isEmployee?: boolean;
}

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private currentUserSubject: BehaviorSubject<AuthResponse | null>;
  public currentUser: Observable<AuthResponse | null>;
  private apiUrl = environment.apiUrl;

  constructor(private http: HttpClient) {
    const storedUser = localStorage.getItem('currentUser');
    this.currentUserSubject = new BehaviorSubject<AuthResponse | null>(
      storedUser ? JSON.parse(storedUser) : null
    );
    this.currentUser = this.currentUserSubject.asObservable();
  }

  public get currentUserValue(): AuthResponse | null {
    return this.currentUserSubject.value;
  }

  getCurrentCustomerId(): string | null {
    const currentUser = this.currentUserValue;
    if (currentUser?.success && currentUser?.user?.customerId) {
      return currentUser.user.customerId;
    }
    return null;
  }

  getCurrentVendorId(): string | null {
    const currentUser = this.currentUserValue;
    if (currentUser?.success && currentUser?.user?.vendorId) {
      return currentUser.user.vendorId;
    }
    return null;
  }

  getCurrentEmployeeId(): string | null {
    const currentUser = this.currentUserValue;
    if (currentUser?.success && currentUser?.user?.employeeId) {
      return currentUser.user.employeeId;
    }
    return null;
  }

  login(customerId: string, password: string): Observable<AuthResponse> {
    return this.http.post<any>(`${this.apiUrl}/auth`, {
      I_CUSTOMER_ID: customerId,
      I_PASSWORD: password
    }).pipe(
      map(response => {
        const authResponse: AuthResponse = {
          success: response.success,
          message: response.message,
          user: {
            customerId: response.user?.customerId || customerId,
            customerName: response.user?.customerName
          },
          isVendor: false,
          isEmployee: false
        };
        
        if (authResponse.success) {
          localStorage.setItem('currentUser', JSON.stringify(authResponse));
          this.currentUserSubject.next(authResponse);
        }
        return authResponse;
      }),
      catchError(error => {
        console.error('Login error:', error);
        return of({ 
          success: false, 
          message: error.error?.message || 'An error occurred during login' 
        });
      })
    );
  }

  vendorLogin(vendorId: string, password: string): Observable<AuthResponse> {
    return this.http.post<any>(`${this.apiUrl}/vendor-auth`, {
      I_VENDOR_ID: vendorId,
      I_PASSWORD: password
    }).pipe(
      map(response => {
      const authResponse: AuthResponse = {
          success: response.success,
          message: response.message,
        user: {
            vendorId: vendorId
        },
          isVendor: true,
          isEmployee: false
      };
      
        if (authResponse.success) {
      localStorage.setItem('currentUser', JSON.stringify(authResponse));
      this.currentUserSubject.next(authResponse);
        }
        return authResponse;
      }),
      catchError(error => {
        console.error('Vendor login error:', error);
        return of({ 
          success: false, 
          message: error.error?.message || 'An error occurred during login' 
        });
      })
    );
  }

  loginEmployee(employeeId: string, password: string): Observable<AuthResponse> {
    return this.http.post<any>(`${this.apiUrl}/emp-auth`, {
      I_EMPLOYEE_ID: employeeId,
      I_PASSWORD: password
    }).pipe(
      map(response => {
        const authResponse: AuthResponse = {
          success: response.success,
          message: response.message,
          user: {
            employeeId: employeeId
          },
          isVendor: false,
          isEmployee: true
        };
        
        if (authResponse.success) {
          localStorage.setItem('currentUser', JSON.stringify(authResponse));
          localStorage.setItem('employeeId', employeeId);
          this.currentUserSubject.next(authResponse);
        }
        return authResponse;
      }),
      catchError(error => {
        console.error('Employee login error:', error);
        let errorMessage = 'An error occurred during login';
        
        if (error.error?.message) {
          errorMessage = error.error.message;
        } else if (error.error?.error) {
          errorMessage = error.error.error;
        } else if (error.status === 401) {
          errorMessage = 'Incorrect Employee ID or Password';
    }
    
    return of({
      success: false,
          message: errorMessage
    });
      })
    );
  }

  logout(): void {
    localStorage.removeItem('currentUser');
    this.currentUserSubject.next(null);
  }

  isAuthenticated(): boolean {
    const currentUser = this.currentUserValue;
    return !!currentUser?.success && !!this.getCurrentCustomerId() && !currentUser.isVendor && !currentUser.isEmployee;
  }

  isVendorAuthenticated(): boolean {
    const currentUser = this.currentUserValue;
    return !!currentUser?.success && !!this.getCurrentVendorId() && !!currentUser.isVendor;
  }

  isEmployeeAuthenticated(): boolean {
    const currentUser = this.currentUserValue;
    return !!currentUser?.success && !!this.getCurrentEmployeeId() && !!currentUser.isEmployee;
  }
}
