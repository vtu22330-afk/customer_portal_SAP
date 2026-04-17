import { inject } from '@angular/core';
import { Router } from '@angular/router';

export const vendorAuthGuard = () => {
  const router = inject(Router);
  const isVendorLoggedIn = sessionStorage.getItem('isVendorLoggedIn') === 'true';

  if (isVendorLoggedIn) {
    return true;
  }

  // Redirect to vendor login specifically
  router.navigate(['/vendor/login']);
  return false;
}; 