import { Component, inject, signal } from '@angular/core';
import { Authservice } from '../../services/authservice';

@Component({
  selector: 'app-reset-password',
  imports: [],
  templateUrl: './reset-password.html',
  styleUrl: './reset-password.css'
})
export class ResetPassword {
  email: string;
  success = signal<boolean>(false);
  error = signal<any>(null);
  loading = signal<boolean>(false);
  codeCorrect = signal<boolean>(false);
  passwordReset = signal<boolean>(false);
  code = signal<string>('');
  private authService = inject(Authservice);
  constructor() {
    this.email = new URLSearchParams(window.location.search).get('email') || '';
  }


  async verifyCode(code: string, e:any) {
    e.preventDefault();
    this.error.set(null);
    this.success.set(false);
    this.codeCorrect.set(false);
    this.passwordReset.set(false);
    this.loading.set(true);
    try{
      const response = await this.authService.verifyResetCode(this.email, code);
      if(response){
        this.codeCorrect.set(true);
        this.code.set(code);
      }
      // Don't set success for just code verification
      this.error.set(null);
    } catch (error: any) {
      this.error.set(error.message || "Failed to verify code. Please try again.");
      this.success.set(false);
    } finally {
      this.loading.set(false);
    }
    
  }

  async resetPassword(code: string, newPassword: string, e:any) {
    e.preventDefault();
    this.loading.set(true);
    this.error.set(null);
    this.success.set(false);
    try {
      await this.authService.resetPassword(this.email, code, newPassword);
      this.success.set(true);
      this.passwordReset.set(true);
      this.error.set(null);
    } catch (error: any) {
      this.error.set(error.message || "Failed to reset password. Please try again.");
      this.success.set(false);
    } finally {
      this.loading.set(false);
    }

}
}