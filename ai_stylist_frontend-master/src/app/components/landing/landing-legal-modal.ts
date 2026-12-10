import { Component, HostListener, ViewEncapsulation, effect, input, output } from '@angular/core';
import { AppIcon } from '../landing-ui/app-icon';

@Component({
  selector: 'app-landing-legal-modal',
  standalone: true,
  imports: [AppIcon],
  encapsulation: ViewEncapsulation.None,
  templateUrl: './landing-legal-modal.html',
})
export class LandingLegalModal {
  open = input(false);
  close = output<void>();

  constructor() {
    // Lock page scroll while the modal is open; always restore on close/destroy.
    effect((onCleanup) => {
      if (this.open()) {
        const prev = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        onCleanup(() => { document.body.style.overflow = prev; });
      }
    });
  }

  @HostListener('window:keydown.escape')
  onEscape() { if (this.open()) this.close.emit(); }
}
