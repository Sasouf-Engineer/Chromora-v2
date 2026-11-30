import { Injectable } from '@angular/core';
import { CanActivate, Router, ActivatedRouteSnapshot, RouterStateSnapshot } from '@angular/router';
import { Observable, of } from 'rxjs';
import { Authservice } from '../services/authservice';

@Injectable({
  providedIn: 'root'
})
export class AuthGuard implements CanActivate {

  constructor(
    private authService: Authservice,
    private router: Router
  ) {}

  canActivate(
    route: ActivatedRouteSnapshot,
    state: RouterStateSnapshot
  ): Observable<boolean> | Promise<boolean> | boolean {
    return this.checkAuthentication();
  }

  private async checkAuthentication(): Promise<boolean> {
    try {
      console.log('AuthGuard: Checking authentication...');
      
      // Use the isAuthenticated method which handles token verification and refresh
      const isAuthenticated = await this.authService.isAuthenticated();
      
      if (isAuthenticated) {
        console.log('AuthGuard: User is authenticated');
        return true;
      } else {
        console.log('AuthGuard: User is not authenticated, redirecting to landing page');
        this.router.navigate(['/']);
        return false;
      }
    } catch (error) {
      console.error('AuthGuard: Authentication check failed:', error);
      this.router.navigate(['/']);
      return false;
    }
  }
}