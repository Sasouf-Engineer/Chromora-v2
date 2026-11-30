import { Component, inject, signal } from '@angular/core';
import { Authservice } from '../../services/authservice';
import { Router } from '@angular/router';

@Component({
  selector: 'app-forgot-password',
  imports: [],
  templateUrl: './forgot-password.html',
  styleUrl: './forgot-password.css'
})
export class ForgotPassword {
  private authService = inject(Authservice);
  private router = inject(Router);
  
  // Fix 1: Remove the extra () - signals are created with signal(), not signal()()
  success = signal<boolean>(false);
  loading = signal<boolean>(false);
  error = signal<any>(null);

  async onSubmit(email: string, e:any) {
    e.preventDefault();
    // Fix 2: Set loading to true at the start
    this.loading.set(true);
    this.error.set(null);
    this.success.set(false);

    try {
      const result = await this.authService.requestPasswordReset(email);
      console.log("Password reset email sent:", result);
      if (result) {
        this.success.set(true);
        this.error.set(null);
        this.router.navigate(['/renew-password'], { queryParams: { email } });

      } else {
        this.error.set("Failed to send reset email. Please try again.");
        this.success.set(false);
      }
    } catch (error: any) {
      // Fix 3: Add proper error handling with try-catch
      this.error.set(error.message || "Failed to send reset email. Please try again.");
      this.success.set(false);
    } finally {
      // Fix 4: Always set loading to false in finally block
      this.loading.set(false);
    }
  }
}
