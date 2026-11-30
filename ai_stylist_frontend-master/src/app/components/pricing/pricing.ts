import { Component, OnInit, Output, EventEmitter, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { SubscriptionService, PlanInfo } from '../../services/subscription.service';
import { LanguageService } from '../../services/language.service';
import { ToastService } from '../../services/toast.service';

@Component({
  selector: 'app-pricing',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './pricing.html',
  styleUrls: ['./pricing.css']
})
export class Pricing implements OnInit {
  @Input() currentPlan: string = 'FREE';
  @Output() close = new EventEmitter<void>();

  view: 'plans' | 'credits' | 'checkout' = 'plans';
  checkoutInfo: any = null;
  isLoading = false;
  creditPacks: any = null;

  plans = [
    {
      id: 'FREE', name: 'Free', price: 0, interval: '',
      color: '#6b7280', gradient: 'linear-gradient(135deg,#374151,#1f2937)', icon: '✦',
      description: 'Taste the experience',
      features: [
        '3 color harmony / day', '2 outfit ratings / day',
        '3 Shop the Look (card) / day',
        '5 saved looks',
        { text: 'AI Stylist (image gen)', locked: true },
        { text: 'Virtual Try-On', locked: true },
        { text: 'Generate Model', locked: true },
      ]
    },
    {
      id: 'STYLE_PLUS', name: 'Style+', price: 9.99, interval: '/mo',
      color: '#8b5cf6', gradient: 'linear-gradient(135deg,#7c3aed,#4f46e5)',
      icon: '✦✦', badge: 'Most popular',
      description: 'For the fashion-forward',
      features: [
        '20 color harmony / day',
        '10 outfit ratings / day',
        '15 Shop the Look (card) / day',
        '3 Shop the Look (image gen) / day',
        '3 AI Stylist / day',
        '2 Virtual Try-Ons / day',
        '30 saved looks',
        '1 community publish / month',
        { text: 'Generate Model', locked: true },
      ]
    },
    {
      id: 'PRO', name: 'Pro', price: 19.99, interval: '/mo',
      color: '#f59e0b', gradient: 'linear-gradient(135deg,#d97706,#b45309)',
      icon: '✦✦✦',
      description: 'Maximum power, fair limits',
      features: [
        '50 color harmony / day',
        '30 outfit ratings / day',
        '40 Shop the Look (card) / day',
        '15 Shop the Look (image gen) / day',
        '10 AI Stylist / day',
        '5 Virtual Try-Ons / day',
        '3 Generate Model / day',
        'Unlimited saved looks + 3 publishes/month',
        'Monthly contest entry + priority support',
      ]
    },
    {
      id: 'PAYG', name: 'Pay-as-you-go', price: null, interval: '',
      color: '#10b981', gradient: 'linear-gradient(135deg,#059669,#047857)',
      icon: '💳',
      description: 'Buy credits, use anytime',
      features: [
        'Credits never expire',
        'AI Stylist = 2 credits',
        'Shop image gen = 2 credits',
        'Virtual Try-On = 3 credits',
        'Generate Model = 4 credits',
        'Packs from $4.99',
        'No monthly commitment',
      ]
    }
  ];

  creditPackList = [
    { id: 'PACK_20',  credits: 20,  price: 4.99,  label: 'Starter Pack', best: false },
    { id: 'PACK_50',  credits: 50,  price: 9.99,  label: 'Value Pack',   best: true  },
    { id: 'PACK_120', credits: 120, price: 19.99, label: 'Pro Pack',      best: false },
  ];

  constructor(
    private subscriptionService: SubscriptionService,
    private toast: ToastService,
    public ls: LanguageService
  ) {}

  async ngOnInit() {
    try {
      const info = await this.subscriptionService.getMyPlan();
      this.currentPlan = info.plan;
    } catch (e) {}
  }

  async selectPlan(planId: string) {
    if (planId === 'FREE' || planId === this.currentPlan) return;
    if (planId === 'PAYG') { this.view = 'credits'; return; }
    this.isLoading = true;
    try {
      this.checkoutInfo = await this.subscriptionService.checkout('plan', planId);
      this.view = 'checkout';
    } catch (e) { this.toast.error('Something went wrong'); }
    this.isLoading = false;
  }

  async selectCreditPack(packId: string) {
    this.isLoading = true;
    try {
      this.checkoutInfo = await this.subscriptionService.checkout('credits', packId);
      this.view = 'checkout';
    } catch (e) { this.toast.error('Something went wrong'); }
    this.isLoading = false;
  }

  isCurrent(id: string) { return this.currentPlan === id; }
  isString(f: any): f is string { return typeof f === 'string'; }

  mailto() {
    const subject = encodeURIComponent(`Chromora Upgrade - ${this.checkoutInfo?.name || this.checkoutInfo?.label || ''}`);
    window.open(`mailto:hello@chromora.com?subject=${subject}`, '_blank');
  }
}
