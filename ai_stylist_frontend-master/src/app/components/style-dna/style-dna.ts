import { Component, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { SubscriptionService } from '../../services/subscription.service';
import { ToastService } from '../../services/toast.service';
import { LanguageService } from '../../services/language.service';

interface QuizOption { label: string; value: string; emoji: string; desc: string; }
interface QuizQuestion { question: string; options: QuizOption[]; }

@Component({
  selector: 'app-style-dna',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './style-dna.html',
  styleUrls: ['./style-dna.css']
})
export class StyleDna {
  @Output() completed = new EventEmitter<string>();
  @Output() skipped = new EventEmitter<void>();

  step = 0;
  answers: string[] = [];
  isSaving = false;

  questions: QuizQuestion[] = [
    {
      question: "What's your everyday vibe?",
      options: [
        { label: 'Minimal', value: 'minimal', emoji: '⬜', desc: 'Clean lines, neutral tones' },
        { label: 'Bold', value: 'bold', emoji: '🔴', desc: 'Strong colors, statement pieces' },
        { label: 'Classic', value: 'classic', emoji: '🎩', desc: 'Timeless and refined' },
        { label: 'Streetwear', value: 'streetwear', emoji: '🧢', desc: 'Urban, casual, fresh' },
      ]
    },
    {
      question: "Pick your go-to color palette",
      options: [
        { label: 'Neutrals', value: 'neutrals', emoji: '🤍', desc: 'White, beige, grey, black' },
        { label: 'Earth tones', value: 'earth', emoji: '🟤', desc: 'Camel, terracotta, olive' },
        { label: 'Vibrant', value: 'vibrant', emoji: '🌈', desc: 'Bold, saturated colors' },
        { label: 'Pastels', value: 'pastels', emoji: '🩷', desc: 'Soft, dreamy tones' },
      ]
    },
    {
      question: "What's your usual occasion?",
      options: [
        { label: 'Casual daily', value: 'casual', emoji: '☕', desc: 'Everyday errands & coffee' },
        { label: 'Work/Office', value: 'office', emoji: '💼', desc: 'Professional settings' },
        { label: 'Social/Nights out', value: 'social', emoji: '🍾', desc: 'Dinners, events, parties' },
        { label: 'Mixed', value: 'mixed', emoji: '🔄', desc: 'All of the above' },
      ]
    },
    {
      question: "How do you feel about accessories?",
      options: [
        { label: 'Minimal', value: 'acc_minimal', emoji: '🚫', desc: 'Less is more' },
        { label: 'Subtle', value: 'acc_subtle', emoji: '⌚', desc: 'One or two key pieces' },
        { label: 'Layered', value: 'acc_layered', emoji: '📿', desc: 'Stacked and styled' },
        { label: 'Statement', value: 'acc_statement', emoji: '💎', desc: 'Bold, eye-catching' },
      ]
    },
    {
      question: "Which best describes your fashion icon?",
      options: [
        { label: 'Quiet luxury', value: 'quiet_luxury', emoji: '🏛️', desc: 'Understated elegance' },
        { label: 'Street style', value: 'street', emoji: '🏙️', desc: 'Fashion-forward & edgy' },
        { label: 'Boho chic', value: 'boho', emoji: '🌸', desc: 'Flowy, free-spirited' },
        { label: 'Athleisure', value: 'athleisure', emoji: '🏃', desc: 'Sporty meets stylish' },
      ]
    }
  ];

  constructor(
    private subscriptionService: SubscriptionService,
    private toast: ToastService,
    public ls: LanguageService
  ) {}

  get currentQuestion() { return this.questions[this.step]; }
  get progress() { return ((this.step) / this.questions.length) * 100; }
  get isLastStep() { return this.step === this.questions.length - 1; }

  select(value: string) {
    this.answers[this.step] = value;
    if (!this.isLastStep) {
      setTimeout(() => this.step++, 280);
    }
  }

  isSelected(value: string) { return this.answers[this.step] === value; }

  async finish() {
    if (this.isSaving) return;
    if (!this.answers[this.step]) { this.toast.warning('Please select an option'); return; }
    this.isSaving = true;
    try {
      const dna = this.answers.filter(Boolean).join(',');
      await this.subscriptionService.saveStyleDna(dna);
      this.toast.success('Style DNA saved! Your recommendations are now personalized ✨');
      this.completed.emit(dna);
    } catch (e) {
      this.toast.error('Could not save, but you can redo this from your profile');
      this.completed.emit(this.answers.filter(Boolean).join(','));
    }
    this.isSaving = false;
  }

  back() { if (this.step > 0) this.step--; }
}
