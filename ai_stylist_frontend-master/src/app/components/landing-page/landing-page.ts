import { Component, OnInit, OnDestroy, AfterViewInit, ViewChild, ElementRef, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { Authservice } from '../../services/authservice';
import { LoginForm } from '../login-form/login-form';
import { RegisterForm } from '../register-form/register-form';
import { Navbar } from '../navbar/navbar';

@Component({
  selector: 'app-landing-page',
  standalone: true,
  imports: [CommonModule, FormsModule, LoginForm, RegisterForm, Navbar],
  templateUrl: './landing-page.html',
  styleUrl: './landing-page.css'
})
export class LandingPage implements OnInit, OnDestroy, AfterViewInit {
  private observer!: IntersectionObserver;
  
  // Auth modal state
  isAuthModalOpen = signal(false);
  authMode = signal<'login' | 'signup'>('signup');
  
  // Form data
  email = signal('');
  password = signal('');
  username = signal('');
  
  // UI state
  isLoading = signal(false);
  errorMessage = signal('');
  successMessage = signal('');

  // Hero holo-swatch parallax — tilts toward the cursor within the hero section
  swatchTransform = signal('rotateY(-18deg) rotateX(8deg)');
  private prefersReducedMotion = false;

  // Headline letters, split for the staggered per-letter reveal animation
  headlineLine1 = 'Style, woven'.split('');
  headlineLine2 = 'by intelligence.'.split('');

  // Custom cursor glow — a companion to the native cursor (never replaces it),
  // outer ring eases toward the pointer, inner dot tracks it precisely.
  @ViewChild('cursorRing') cursorRingEl?: ElementRef<HTMLDivElement>;
  @ViewChild('cursorDot') cursorDotEl?: ElementRef<HTMLDivElement>;
  private cursorTargetX = 0;
  private cursorTargetY = 0;
  private cursorRingX = 0;
  private cursorRingY = 0;
  private cursorRafId = 0;
  private cursorMoveHandler = (e: MouseEvent) => {
    this.cursorTargetX = e.clientX;
    this.cursorTargetY = e.clientY;
    if (this.cursorDotEl) {
      this.cursorDotEl.nativeElement.style.transform = `translate(${e.clientX}px, ${e.clientY}px)`;
    }
    // Card spotlight: a soft gold radial highlight follows the cursor inside any glass card
    const card = (e.target as HTMLElement)?.closest?.('.glass-card') as HTMLElement | null;
    if (card) {
      const r = card.getBoundingClientRect();
      card.style.setProperty('--mx', `${e.clientX - r.left}px`);
      card.style.setProperty('--my', `${e.clientY - r.top}px`);
    }
  };

  constructor(
    private authService: Authservice,
    private router: Router
  ) {}

  async ngOnInit() {
    // Try to redirect authenticated users to home automatically
    // If not authenticated, auth guard will send them back to landing
    await this.checkAuthAndRedirect();

    this.prefersReducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

    this.initScrollAnimations();
    this.initClickRipple();
  }

  private async checkAuthAndRedirect() {
    try {
      // Check if user has valid token
      const isAuthenticated = await this.authService.verifyToken();
      if (isAuthenticated) {
        // User is logged in, redirect to home
        this.router.navigate(['/home']);
      }
      // If not authenticated, stay on landing page
    } catch (error) {
      // If verification fails, user stays on landing page
      console.debug('User not authenticated, staying on landing page');
    }
  }

  ngAfterViewInit() {
    if (this.prefersReducedMotion || !this.cursorRingEl) return;
    // Only enable on devices with a real pointer (skip touch devices)
    const hasFinePointer = window.matchMedia?.('(pointer: fine)').matches ?? true;
    if (!hasFinePointer) return;

    document.addEventListener('mousemove', this.cursorMoveHandler);
    const ease = () => {
      this.cursorRingX += (this.cursorTargetX - this.cursorRingX) * 0.15;
      this.cursorRingY += (this.cursorTargetY - this.cursorRingY) * 0.15;
      if (this.cursorRingEl) {
        this.cursorRingEl.nativeElement.style.transform = `translate(${this.cursorRingX}px, ${this.cursorRingY}px)`;
      }
      this.cursorRafId = requestAnimationFrame(ease);
    };
    this.cursorRafId = requestAnimationFrame(ease);
  }

  ngOnDestroy() {
    if (this.observer) {
      this.observer.disconnect();
    }
    document.removeEventListener('mousemove', this.cursorMoveHandler);
    if (this.cursorRafId) cancelAnimationFrame(this.cursorRafId);
  }

  // Open auth modal with Get Started button (signup by default)
  openAuthModal(mode: 'login' | 'signup' = 'signup') {
    this.authMode.set(mode);
    this.isAuthModalOpen.set(true);
    this.errorMessage.set('');
    this.successMessage.set('');
  }

  closeAuthModal() {
    this.isAuthModalOpen.set(false);
    this.email.set('');
    this.password.set('');
    this.username.set('');
    this.errorMessage.set('');
    this.successMessage.set('');
  }

  toggleAuthMode() {
    this.authMode.set(this.authMode() === 'login' ? 'signup' : 'login');
    this.errorMessage.set('');
    this.successMessage.set('');
  }

  async handleAuthSubmit(event: Event) {
    event.preventDefault();
    this.isLoading.set(true);
    this.errorMessage.set('');
    this.successMessage.set('');

    try {
      if (this.authMode() === 'signup') {
        await this.authService.register({
          username: this.username(),
          email: this.email(),
          password: this.password()
        });
        this.successMessage.set('Registration successful! Please check your email to activate your account.');
        const registeredEmail = this.email(); // capture before closeAuthModal clears it
        setTimeout(() => {
          this.closeAuthModal();
          this.router.navigate(['/validate'], { queryParams: { email: registeredEmail } });
        }, 2000);
      } else {
        await this.authService.login({
          email: this.email(),
          password: this.password()
        });
        this.successMessage.set('Login successful!');
        setTimeout(() => {
          this.closeAuthModal();
          this.router.navigate(['/home']);
        }, 1000);
      }
    } catch (error: any) {
      this.errorMessage.set(error.message || 'An error occurred. Please try again.');
    } finally {
      this.isLoading.set(false);
    }
  }

  scrollToSection(sectionId: string) {
    const element = document.getElementById(sectionId);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
    }
  }

  // Tilts the signature holo-swatch toward the cursor within the hero section.
  // Kept subtle (small angle range) — a premium interaction detail, not a gimmick.
  onHeroMove(event: MouseEvent) {
    if (this.prefersReducedMotion) return;
    const section = event.currentTarget as HTMLElement;
    const rect = section.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width - 0.5;   // -0.5 .. 0.5
    const y = (event.clientY - rect.top) / rect.height - 0.5;
    const rotY = -18 + x * 14; // base tilt + parallax range
    const rotX = 8 - y * 10;
    this.swatchTransform.set(`rotateY(${rotY}deg) rotateX(${rotX}deg)`);
  }

  onHeroLeave() {
    this.swatchTransform.set('rotateY(-18deg) rotateX(8deg)');
  }

  private initScrollAnimations() {
    this.observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('revealed');
        }
      });
    }, {
      threshold: 0.2,
      rootMargin: '0px 0px -100px 0px'
    });

    setTimeout(() => {
      const revealElements = document.querySelectorAll('.reveal');
      revealElements.forEach(element => {
        this.observer.observe(element);
      });
    }, 100);
  }

  private initClickRipple() {
    document.addEventListener('mousedown', (event: MouseEvent) => {
      const ripple = document.createElement('div');
      document.body.appendChild(ripple);
      ripple.className = 'click-ripple';
      ripple.style.left = `${event.clientX}px`;
      ripple.style.top = `${event.clientY}px`;
      ripple.onanimationend = () => {
        document.body.removeChild(ripple);
      };
    });
  }
}
