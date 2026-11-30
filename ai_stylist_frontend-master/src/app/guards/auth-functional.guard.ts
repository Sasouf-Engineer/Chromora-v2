import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { Authservice } from '../services/authservice';

export const authGuard = async () => {
  const authService = inject(Authservice);
  const router = inject(Router);

  try {
    console.log('Functional AuthGuard: Checking authentication...');
    
    const isAuthenticated = await authService.isAuthenticated();
    
    if (isAuthenticated) {
      console.log('Functional AuthGuard: User is authenticated');
      return true;
    } else {
      console.log('Functional AuthGuard: User is not authenticated, redirecting to landing page');
      router.navigate(['/']);
      return false;
    }
  } catch (error) {
    console.error('Functional AuthGuard: Authentication check failed:', error);
    router.navigate(['/']);
    return false;
  }
};