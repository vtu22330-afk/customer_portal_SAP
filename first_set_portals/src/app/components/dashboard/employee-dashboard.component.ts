import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule, NavigationEnd } from '@angular/router';
import { MaterialModule } from '../../material.module';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import { MatGridListModule } from '@angular/material/grid-list';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';
import { filter } from 'rxjs/operators';
import { FormsModule, ReactiveFormsModule, FormGroup, FormBuilder } from '@angular/forms';

interface EmployeeProfile {
  pernr: string;
  vorna: string;
  nachn: string;
  gbdat: string;
  gesch: string;
  natio: string;
  bukrs: string;
  werks: string;
  btrtl: string;
  persg: string;
  persk: string;
  plans: string;
  usrid_long: string;
  ort01: string;
  begda: string;
  schkz: string;
}

interface LeaveDetails {
  leaveType: string;
  fromDate: string;
  toDate: string;
  duration: number;
  reason: string;
  status: string;
  appliedOn: string;
  approvedBy?: string;
  approvedOn?: string;
}

interface SalaryDetails {
  pernr: string;
  werks: string;
  btrtl: string;
  persg: string;
  persk: string;
  gbdat: string;
  gesch: string;
  bet01: string;
  bet02: string;
  lga01: string;
  lga02: string;
  trfgr: string;
  trfst: string;
  ansal: string;
  lgart: string;
  lgtxt: string;
  betrg: string;
  total_salary: string;
}

interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
}

@Component({
  selector: 'app-employee-dashboard',
  templateUrl: './employee-dashboard.component.html',
  styleUrls: ['./employee-dashboard.component.scss'],
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    MaterialModule,
    MatGridListModule,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatDatepickerModule,
    MatNativeDateModule,
    FormsModule,
    ReactiveFormsModule
  ]
})
export class EmployeeDashboardComponent implements OnInit {
  employeeProfile: EmployeeProfile | null = null;
  leaveDetails: LeaveDetails[] = [];
  salaryDetails: SalaryDetails[] = [];
  isLoading = false;
  errorMessage: string | null = null;
  isProfileView = false;
  isLeaveView = false;
  isSalaryView = false;
  showLeaveDetails = false;
  showSalaryDetails = false;

  // Filter properties
  leaveTypes: string[] = [];
  selectedLeaveType: string = '';
  dateRange: FormGroup;

  // Mapping for leave type codes to descriptions
  private leaveTypeDescriptions: { [code: string]: string } = {
    '0100': 'Negotiated leave',
    '0200': 'Doctor Appointment',
    '0205': 'Long Term Illness',
    '0220': 'Paid Absence leave',
    '0300': 'Illness leave',
    '0400': 'Work Accident',
    '0500': 'Time in lieu',
    '0600': 'Maternity Leave',
    '0700': 'Unpaid leave - debit EE',
    '0720': 'Unpaid leave'
  };

  constructor(
    private router: Router,
    private http: HttpClient,
    private fb: FormBuilder
  ) {
    this.dateRange = this.fb.group({
      start: [null],
      end: [null]
    });

    // Subscribe to date range changes
    this.dateRange.valueChanges.subscribe(() => {
      this.applyFilters();
    });

    // Subscribe to router events to detect route changes
    this.router.events.pipe(
      filter(event => event instanceof NavigationEnd)
    ).subscribe((event: any) => {
      this.isProfileView = event.url.includes('/profile');
      this.isLeaveView = event.url.includes('/leave');
      this.isSalaryView = event.url.includes('/salary');
      if (this.isProfileView) {
        this.loadEmployeeProfile();
      } else if (this.isLeaveView) {
        this.showLeaveDetails = true;
        this.loadLeaveDetails();
      } else if (this.isSalaryView) {
        this.showSalaryDetails = true;
        this.loadSalaryDetails();
      } else {
        // Reset all views when on dashboard
        this.isProfileView = false;
        this.isLeaveView = false;
        this.isSalaryView = false;
        this.showLeaveDetails = false;
        this.showSalaryDetails = false;
      }
    });
  }

  ngOnInit() {
    // Check initial route
    this.isProfileView = this.router.url.includes('/profile');
    this.isLeaveView = this.router.url.includes('/leave');
    this.isSalaryView = this.router.url.includes('/salary');
    if (this.isProfileView) {
      this.loadEmployeeProfile();
    } else if (this.isLeaveView) {
      this.showLeaveDetails = true;
      this.loadLeaveDetails();
    } else if (this.isSalaryView) {
      this.showSalaryDetails = true;
      this.loadSalaryDetails();
    }
  }

  navigateTo(route: string) {
    console.log('Navigating to:', route);
    if (route === 'profile') {
      this.router.navigate(['/employee/profile']);
    } else if (route === 'leave') {
      this.router.navigate(['/employee/leave']);
    } else if (route === 'salary') {
      this.router.navigate(['/employee/salary']);
    } else if (route === 'dashboard') {
      this.router.navigate(['/employee/dashboard']);
    }
  }

  private loadEmployeeProfile(): void {
    const employeeId = localStorage.getItem('employeeId');
    console.log('Loading profile for employee:', employeeId);
    
    if (!employeeId) {
      this.errorMessage = 'Employee ID not found';
      console.error('Employee ID not found in localStorage');
      return;
    }

    this.isLoading = true;
    this.errorMessage = null;

    this.http.post<ApiResponse<EmployeeProfile[]>>(`${environment.apiUrl}/api/emp-profile`, {
      I_EMPLOYEE_ID: employeeId
    }).subscribe({
      next: (response) => {
        console.log('Profile API response:', response);
        if (response.success && response.data && response.data.length > 0) {
          this.employeeProfile = response.data[0];
          console.log('Profile data loaded successfully');
        } else {
          this.errorMessage = response.message || 'No profile data found';
          console.error('No profile data in response');
        }
        this.isLoading = false;
      },
      error: (error) => {
        console.error('Error loading profile:', error);
        this.isLoading = false;
        this.errorMessage = error.error?.message || 'Failed to load profile data';
      }
    });
  }

  getGenderLabel(value: string | number): string {
    if (value === '1' || value === 1) return 'Male';
    if (value === '2' || value === 2) return 'Female';
    return value ? value.toString() : '';
  }

  private loadLeaveDetails(): void {
    const employeeId = localStorage.getItem('employeeId');
    console.log('Loading leave details for employee:', employeeId);
    
    if (!employeeId) {
      this.errorMessage = 'Employee ID not found';
      console.error('Employee ID not found in localStorage');
      return;
    }

    this.isLoading = true;
    this.errorMessage = null;

    this.http.post<ApiResponse<any[]>>(`${environment.apiUrl}/api/emp-leave`, {
      I_EMPLOYEE_ID: employeeId
    }).subscribe({
      next: (response) => {
        console.log('Leave API response:', response);
        if (response.success && response.data) {
          // Transform the API response to match our LeaveDetails interface
          this.leaveDetails = response.data.map(leave => ({
            leaveType: leave.awart,
            fromDate: leave.begda,
            toDate: leave.endda,
            duration: this.calculateDuration(leave.begda, leave.endda),
            reason: leave.atext || 'No reason provided',
            status: this.determineStatus(leave),
            appliedOn: leave.begda,
            approvedBy: leave.approvedBy,
            approvedOn: leave.approvedOn
          }));
          
          // Extract unique leave types for filter
          this.leaveTypes = [...new Set(response.data.map(leave => leave.awart))];
          console.log('Leave details loaded successfully');
        } else {
          this.errorMessage = response.message || 'No leave data found';
          console.error('No leave data in response');
        }
        this.isLoading = false;
      },
      error: (error) => {
        console.error('Error loading leave details:', error);
        this.isLoading = false;
        this.errorMessage = error.error?.message || 'Failed to load leave details';
      }
    });
  }

  private calculateDuration(startDate: string, endDate: string): number {
    const start = new Date(startDate);
    const end = new Date(endDate);
    const diffTime = Math.abs(end.getTime() - start.getTime());
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
  }

  private determineStatus(leave: any): string {
    return leave.status || 'Pending';
  }

  getLeaveTypeDescription(code: string): string {
    return this.leaveTypeDescriptions[code] || '';
  }

  // Filter methods
  applyFilters(): void {
    console.log('Applying filters:', {
      leaveType: this.selectedLeaveType,
      dateRange: this.dateRange.value
    });
  }

  resetFilters(): void {
    this.selectedLeaveType = '';
    this.dateRange.reset();
    console.log('Filters reset');
  }

  get filteredLeaveDetails(): LeaveDetails[] {
    return this.leaveDetails.filter(leave => {
      // Filter by leave type
      const matchesLeaveType = !this.selectedLeaveType || leave.leaveType === this.selectedLeaveType;
      
      // Get date range values
      const startDate = this.dateRange.get('start')?.value;
      const endDate = this.dateRange.get('end')?.value;
      
      // If no date filter is applied, return true for date matching
      if (!startDate && !endDate) {
        return matchesLeaveType;
      }

      // Convert leave dates to Date objects
      const leaveStartDate = new Date(leave.fromDate);
      const leaveEndDate = new Date(leave.toDate);

      // Set time to start of day for proper comparison
      leaveStartDate.setHours(0, 0, 0, 0);
      leaveEndDate.setHours(0, 0, 0, 0);

      // Check if leave period overlaps with selected date range
      const matchesStartDate = !startDate || leaveStartDate >= startDate;
      const matchesEndDate = !endDate || leaveEndDate <= endDate;

      console.log('Date comparison:', {
        leaveStart: leaveStartDate,
        leaveEnd: leaveEndDate,
        filterStart: startDate,
        filterEnd: endDate,
        matchesStart: matchesStartDate,
        matchesEnd: matchesEndDate
      });

      return matchesLeaveType && matchesStartDate && matchesEndDate;
    });
  }

  private loadSalaryDetails(): void {
    const employeeId = localStorage.getItem('employeeId');
    console.log('Loading salary details for employee:', employeeId);
    
    if (!employeeId) {
      this.errorMessage = 'Employee ID not found';
      console.error('Employee ID not found in localStorage');
      return;
    }

    this.isLoading = true;
    this.errorMessage = null;

    this.http.post<ApiResponse<SalaryDetails[]>>(`${environment.apiUrl}/api/emp-salary`, {
      I_EMPLOYEE_ID: employeeId
    }).subscribe({
      next: (response) => {
        console.log('Salary API response:', response);
        if (response.success && response.data) {
          this.salaryDetails = response.data;
          console.log('Salary details loaded successfully');
        } else {
          this.errorMessage = response.message || 'No salary data found';
          console.error('No salary data in response');
        }
        this.isLoading = false;
      },
      error: (error) => {
        console.error('Error loading salary details:', error);
        this.isLoading = false;
        this.errorMessage = error.error?.message || 'Failed to load salary details';
      }
    });
  }

  downloadPaySlipPDF(): void {
    const employeeId = localStorage.getItem('employeeId');
    if (!employeeId) {
      this.errorMessage = 'Employee ID not found';
      return;
    }

    this.isLoading = true;
    this.errorMessage = null;

    this.http.post(`${environment.apiUrl}/api/emp-pay-slip-pdf`, 
      { employeeId },
      { responseType: 'blob' }
    ).subscribe({
      next: (response: Blob) => {
        const blob = new Blob([response], { type: 'application/pdf' });
        const url = window.URL.createObjectURL(blob);
        window.open(url, '_blank');
        this.isLoading = false;
      },
      error: (error) => {
        console.error('Error downloading PDF:', error);
        this.isLoading = false;
        this.errorMessage = 'Failed to download PDF';
      }
    });
  }

  goBack(): void {
    this.router.navigate(['/employee/dashboard']);
  }
} 