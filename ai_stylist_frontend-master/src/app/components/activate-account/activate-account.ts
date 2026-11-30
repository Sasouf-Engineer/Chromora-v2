import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { Authservice } from '../../services/authservice';

@Component({
  selector: 'app-activate-account',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './activate-account.html',
  styleUrl: './activate-account.css'
})
export class ActivateAccount {
  success = signal<boolean>(false);
  loading = signal<boolean>(false);
  error = signal<string | null>(null);

  // For code-entry mode (new flow — code sent by email, user types it in)
  mode: 'auto' | 'manual' = 'manual';
  codeInput = '';
  emailInput = '';
  isSubmitting = false;

  constructor(private authService: Authservice, private router: Router) {
    const code = this.getParam('code');
    const email = this.getParam('email');

    if (code && email) {
      // Old flow — code in URL (from email link)
      this.mode = 'auto';
      this.loading.set(true);
      this.activateAccount(code, email);
    } else {
      // New flow — user types the code from email
      this.mode = 'manual';
      // Pre-fill email if passed as query param
      this.emailInput = this.getParam('email') || '';
    }
  }

  getParam(name: string): string | null {
    return new URLSearchParams(window.location.search).get(name);
  }

  async activateAccount(code: string, email: string) {
    try {
      await this.authService.activateAccount(code, email);
      this.success.set(true);
      this.loading.set(false);
      // Auto-redirect after 3s
      setTimeout(() => this.router.navigate(['/']), 3000);
    } catch (error) {
      this.success.set(false);
      this.loading.set(false);
      this.error.set('Activation failed. Please check your code and try again.');
    }
  }

  async submitCode() {
    if (!this.codeInput.trim() || !this.emailInput.trim()) {
      this.error.set('Please enter both your email and the activation code.');
      return;
    }
    this.isSubmitting = true;
    this.error.set(null);
    try {
      await this.authService.activateAccount(this.codeInput.trim(), this.emailInput.trim());
      this.success.set(true);
      setTimeout(() => this.router.navigate(['/']), 3000);
    } catch (e) {
      this.error.set('Invalid code or email. Please check and try again.');
    }
    this.isSubmitting = false;
  }

  goHome() { this.router.navigate(['/']); }
}
