import { Component, signal } from '@angular/core';
import { Router } from '@angular/router';
import { FormControl, FormGroup, ReactiveFormsModule, Validators, AbstractControl, ValidationErrors } from '@angular/forms';
import { Authservice } from '../../services/authservice';
import { CommonModule } from '@angular/common';

// Custom validator for password matching
function passwordMatchValidator(control: AbstractControl): ValidationErrors | null {
  const password = control.get('password');
  const confirmPassword = control.get('confirmPassword');
  
  if (!password || !confirmPassword) {
    return null;
  }
  
  return password.value === confirmPassword.value ? null : { passwordMismatch: true };
}

@Component({
  selector: 'app-register-form',
  imports: [ReactiveFormsModule, CommonModule],
  templateUrl: './register-form.html',
  styleUrl: './register-form.css'
})
export class RegisterForm {
  success = signal<boolean>(false); 
  error = signal<string | null>(null);
  loading = signal<boolean>(false);
  
  // Password visibility toggles
  showPassword = signal<boolean>(false);
  showConfirmPassword = signal<boolean>(false);
  
  // Reactive form with FormControls
  registerForm = new FormGroup({
    username: new FormControl('', [
      Validators.required,
      Validators.minLength(3),
      Validators.pattern(/^[a-zA-Z0-9_]+$/)
    ]),
    email: new FormControl('', [
      Validators.required,
      Validators.email
    ]),
    password: new FormControl('', [
      Validators.required,
      Validators.minLength(6),
      Validators.pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).+$/)
    ]),
    confirmPassword: new FormControl('', [
      Validators.required
    ])
  }, { validators: passwordMatchValidator });

  constructor(private authService: Authservice, private router: Router) {
    this.authService = authService;
  }
  
  // Get form controls for easy access in template
  get usernameControl() {
    return this.registerForm.get('username') as FormControl;
  }
  
  get emailControl() {
    return this.registerForm.get('email') as FormControl;
  }
  
  get passwordControl() {
    return this.registerForm.get('password') as FormControl;
  }
  
  get confirmPasswordControl() {
    return this.registerForm.get('confirmPassword') as FormControl;
  }
  
  // Password requirements - these are methods, not computed signals
  hasMinLength(): boolean {
    const pwd = this.passwordControl.value || '';
    return pwd.length >= 6;
  }
  
  hasUpperCase(): boolean {
    const pwd = this.passwordControl.value || '';
    return /[A-Z]/.test(pwd);
  }
  
  hasLowerCase(): boolean {
    const pwd = this.passwordControl.value || '';
    return /[a-z]/.test(pwd);
  }
  
  hasNumber(): boolean {
    const pwd = this.passwordControl.value || '';
    return /\d/.test(pwd);
  }
  
  passwordsMatch(): boolean {
    const pwd = this.passwordControl.value || '';
    const confirmPwd = this.confirmPasswordControl.value || '';
    return pwd.length > 0 && confirmPwd.length > 0 && pwd === confirmPwd;
  }
  
  // Check if username is valid
  isUsernameValid(): boolean {
    const username = this.usernameControl.value || '';
    return username.length >= 3 && /^[a-zA-Z0-9_]+$/.test(username);
  }
  
  // Check if email is valid
  isEmailValid(): boolean {
    const email = this.emailControl.value || '';
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  }

  async onRegister() {
    // Mark all fields as touched to show validation errors
    this.registerForm.markAllAsTouched();
    
    if (this.registerForm.invalid) {
      return;
    }

    const username = this.usernameControl.value!;
    const email = this.emailControl.value!;
    const password = this.passwordControl.value!;
    
    console.log("onRegister called with:", username, email);

    this.loading.set(true);
    this.error.set(null);
    
    try {
      const response = await this.authService.register({username, email, password});
      this.success.set(true);
      this.error.set(null);
      this.loading.set(false);
      console.log("Registration successful:", response);
      
      // Redirect to login page after 2 seconds
      setTimeout(() => {
        this.router.navigate(['/landing']);
      }, 2000);
      
    } catch (error: any) {
      console.error("Registration failed:", error);
      this.success.set(false);
      this.loading.set(false);
      
      // Display the specific error message from backend
      const errorMessage = error.message || "Registration failed. Please try again.";
      this.error.set(errorMessage);
    }
  }
}
