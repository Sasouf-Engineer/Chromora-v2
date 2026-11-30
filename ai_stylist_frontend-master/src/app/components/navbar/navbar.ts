import { Component, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LoginForm } from '../login-form/login-form';
import { RegisterForm } from '../register-form/register-form';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [CommonModule, LoginForm, RegisterForm],
  templateUrl: './navbar.html',
  styleUrl: './navbar.css'
})
export class Navbar {
  isLogging: boolean = false;
  isRegistering: boolean = false;
  mobileMenuOpen: boolean = false;
  isScrolled: boolean = false;

  @HostListener('window:scroll')
  onWindowScroll() {
    this.isScrolled = window.scrollY > 24;
  }
  
  openLoginModal() {
    this.isLogging = true;
    this.isRegistering = false;
    this.mobileMenuOpen = false;
  }
  
  openRegisterModal() {
    this.isRegistering = true;
    this.isLogging = false;
    this.mobileMenuOpen = false;
  }
  
  closeModals() {
    this.isLogging = false;
    this.isRegistering = false;
  }
  
  switchToLogin() {
    this.isLogging = true;
    this.isRegistering = false;
  }
  
  switchToRegister() {
    this.isRegistering = true;
    this.isLogging = false;
  }
  
  toggleMobileMenu() {
    this.mobileMenuOpen = !this.mobileMenuOpen;
  }
  
  scrollToSection(sectionId: string) {
    this.mobileMenuOpen = false; // Close mobile menu when navigating
    const element = document.getElementById(sectionId);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
    }
  }
}
