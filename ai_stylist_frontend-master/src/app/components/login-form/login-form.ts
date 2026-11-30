import { Component, signal } from '@angular/core';
import { Router } from '@angular/router';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Authservice } from '../../services/authservice';

@Component({
  selector: 'app-login-form',
  standalone: true,
  imports: [ReactiveFormsModule],
  templateUrl: './login-form.html',
  styleUrl: './login-form.css'
})
export class LoginForm {
  success = signal<boolean>(false); 
  error = signal<string | null>(null);
  loading = signal<boolean>(false);
  
  // Password visibility toggle
  showPassword = signal<boolean>(false);
  
  // Reactive form with FormControls
  loginForm = new FormGroup({
    email: new FormControl('', [
      Validators.required,
      Validators.email
    ]),
    password: new FormControl('', [
      Validators.required,
      Validators.minLength(6)
    ]),
    rememberMe: new FormControl(true) // Default to checked for better UX
  });
  
  constructor(private authService: Authservice, private router: Router) {
    this.authService = authService;
  }
  
  // Get form controls for easy access in template
  get emailControl() {
    return this.loginForm.get('email') as FormControl;
  }
  
  get passwordControl() {
    return this.loginForm.get('password') as FormControl;
  }

  get rememberMeControl() {
    return this.loginForm.get('rememberMe') as FormControl;
  }

  async onLogin() {
    // Mark all fields as touched to show validation errors
    this.loginForm.markAllAsTouched();
    
    if (this.loginForm.invalid) {
      return;
    }

    const email = this.emailControl.value!;
    const password = this.passwordControl.value!;
    const rememberMe = this.rememberMeControl.value ?? true;
    
    console.log("onLogin called with:", email, password, "rememberMe:", rememberMe);

    this.loading.set(true);
    this.error.set(null);
    
    try {
      const response = await this.authService.login({email, password}, rememberMe);
      this.success.set(true);
      this.error.set(null);
      console.log("Login successful:", response);
      
      // Use Angular Router for SPA navigation (preserves app state, no page reload)
      this.loading.set(false);
      this.router.navigate(['/home']);
      
    } catch (error: any) {
      console.error("Login failed:", error);
      this.success.set(false);
      this.loading.set(false);
      
      // Display the specific error message from backend
      const errorMessage = error.message || "Login failed. Please check your credentials.";
      this.error.set(errorMessage);
    }
  }
}