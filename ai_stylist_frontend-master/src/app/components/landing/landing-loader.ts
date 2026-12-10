import { Component, OnDestroy, OnInit, ViewEncapsulation, input, output, signal } from '@angular/core';

/** Branded intro splash (from v0.3). Fades out after `durationMs` and emits `done`. */
@Component({
  selector: 'app-landing-loader',
  standalone: true,
  encapsulation: ViewEncapsulation.None,
  template: `
    <div class="fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-[#070110] transition-opacity duration-500 ease-out select-none"
         [class]="fading() ? 'opacity-0 pointer-events-none' : 'opacity-100 pointer-events-auto'"
         id="fashion-loading-screen" role="status" aria-label="Loading">
      <div class="relative flex flex-col items-center justify-center">
        <div class="absolute w-56 h-56 rounded-full bg-purple-600/20 blur-3xl animate-pulse pointer-events-none"></div>
        <div class="relative w-28 h-28 sm:w-32 sm:h-32 rounded-full border border-purple-500/20 flex items-center justify-center shadow-[0_0_40px_rgba(147,51,234,0.25)] bg-[#110521]/60 backdrop-blur-md">
          <svg class="absolute inset-0 w-full h-full -rotate-90" viewBox="0 0 100 100">
            <circle cx="50" cy="50" r="46" fill="none" stroke="rgba(255,255,255,0.06)" stroke-width="2" />
            <circle cx="50" cy="50" r="46" fill="none" stroke="rgba(192,132,252,0.85)" stroke-width="2.5"
                    stroke-dasharray="289" [attr.stroke-dashoffset]="289 - (289 * progress()) / 100" stroke-linecap="round" />
          </svg>
          <img [src]="theme() === 'light' ? '/landing/logo-light.png' : '/landing/logo.png'" alt="Chromora Logo"
               class="w-14 h-14 sm:w-16 sm:h-16 object-contain animate-pulse"
               [class]="theme() === 'light' ? 'drop-shadow-[0_0_15px_rgba(168,85,247,0.3)]' : 'drop-shadow-[0_0_20px_rgba(168,85,247,0.7)]'" />
        </div>
        <div class="w-36 sm:w-44 h-[2px] bg-white/10 rounded-full overflow-hidden mt-10 relative">
          <div class="h-full bg-purple-400 shadow-[0_0_10px_rgba(192,132,252,0.9)] rounded-full" [style.width.%]="progress()"></div>
        </div>
      </div>
    </div>
  `,
})
export class LandingLoader implements OnInit, OnDestroy {
  durationMs = input(3000);
  theme = input<'dark' | 'light'>('dark');
  done = output<void>();

  progress = signal(0);
  fading = signal(false);
  private raf = 0;
  private timer: ReturnType<typeof setTimeout> | undefined;

  ngOnInit() {
    const start = performance.now();
    const tick = (now: number) => {
      const elapsed = now - start;
      this.progress.set(Math.min(100, (elapsed / this.durationMs()) * 100));
      if (elapsed < this.durationMs()) {
        this.raf = requestAnimationFrame(tick);
      } else {
        this.fading.set(true);
        this.timer = setTimeout(() => this.done.emit(), 500);
      }
    };
    this.raf = requestAnimationFrame(tick);
  }

  ngOnDestroy() {
    cancelAnimationFrame(this.raf);
    if (this.timer) clearTimeout(this.timer);
  }
}
