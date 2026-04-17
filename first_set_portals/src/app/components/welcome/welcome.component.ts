import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { MaterialModule } from '../../material.module';

@Component({
  selector: 'app-welcome',
  templateUrl: './welcome.component.html',
  styleUrls: ['./welcome.component.scss'],
  standalone: true,
  imports: [CommonModule, MaterialModule]
})
export class WelcomeComponent {
  constructor(private router: Router) {}

  navigateToPortal(portal: string): void {
    switch (portal) {
      case 'customer':
        this.router.navigate(['/login']);
        break;
      case 'vendor':
        this.router.navigate(['/vendor/login']);
        break;
      case 'employee':
        this.router.navigate(['/employee/login']);
        break;
      // Add other portal routes as they are implemented
      default:
        console.log(`Portal ${portal} not implemented yet`);
        break;
    }
  }
} 