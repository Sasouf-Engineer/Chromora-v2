import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { SubscriptionService } from '../../services/subscription.service';

@Component({
  selector: 'app-rating-modal',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './rating-modal.html',
  styleUrls: ['./rating-modal.css']
})
export class RatingModal {
  @Input() occasion: string = '';
  @Input() styleKeywords: string = '';
  @Input() mode: string = 'free';
  @Output() submitted = new EventEmitter<number>();
  @Output() skipped = new EventEmitter<void>();

  stars = 0;
  hoveredStar = 0;
  isSubmitting = false;
  submitted_ = false;

  starLabels = ['', 'Not great', 'Could be better', 'Pretty good', 'Love it!', 'Perfect! ✨'];

  constructor(private subscriptionService: SubscriptionService) {}

  hover(n: number) { this.hoveredStar = n; }
  leave() { this.hoveredStar = 0; }
  select(n: number) { this.stars = n; }

  get displayStar() { return this.hoveredStar || this.stars; }

  async submit() {
    if (!this.stars) return;
    this.isSubmitting = true;
    try {
      await this.subscriptionService.submitRating(
        this.stars, this.occasion, this.styleKeywords, this.mode
      );
      this.submitted_ = true;
      setTimeout(() => this.submitted.emit(this.stars), 1200);
    } catch (e) {
      this.submitted.emit(this.stars);
    }
    this.isSubmitting = false;
  }
}
