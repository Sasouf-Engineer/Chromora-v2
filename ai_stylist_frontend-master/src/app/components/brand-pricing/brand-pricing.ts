import { Component, Output, EventEmitter, Input, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { CatalogService } from '../../services/catalog.service';
import { ToastService } from '../../services/toast.service';

@Component({
  selector: 'app-brand-pricing',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './brand-pricing.html',
  styleUrls: ['./brand-pricing.css']
})
export class BrandPricing implements OnInit {
  @Input() currentPlan: string = 'STARTER';
  @Output() close = new EventEmitter<void>();

  view: 'plans' | 'checkout' = 'plans';
  checkoutPlan: any = null;
  isLoading = false;

  plans = [
    {
      id: 'STARTER', name: 'Starter', price: 0,
      color: '#6b7280', gradient: 'linear-gradient(135deg,#374151,#1f2937)', icon: '🏪',
      description: 'List your brand and test the platform',
      features: [
        '10 catalog items',
        'Appear in Shop the Look (low priority)',
        'Basic buy-click tracking',
        { text: 'Analytics dashboard', locked: true },
        { text: 'Trend reports', locked: true },
        { text: 'Included user accounts', locked: true },
        { text: 'Featured in community', locked: true },
      ],
      userAccounts: 0, userPlan: null
    },
    {
      id: 'GROWTH', name: 'Growth', price: 49, badge: 'Most popular',
      color: '#8b5cf6', gradient: 'linear-gradient(135deg,#7c3aed,#4f46e5)', icon: '📈',
      description: 'Grow your brand with real analytics',
      features: [
        '100 catalog items',
        'Normal priority in Shop the Look',
        'Full buy-click analytics',
        'Analytics dashboard',
        { text: 'Trend reports', locked: true },
        '1 Style+ user account included',
        { text: 'Featured in community', locked: true },
      ],
      userAccounts: 1, userPlan: 'Style+'
    },
    {
      id: 'PARTNER', name: 'Partner', price: 129,
      color: '#f59e0b', gradient: 'linear-gradient(135deg,#d97706,#b45309)', icon: '🤝',
      description: 'Maximum visibility and insights',
      features: [
        'Unlimited catalog items',
        'Top priority in Shop the Look',
        'Full analytics + trend reports',
        'Featured brand spotlight in community',
        'Items used in Generate Model (AI)',
        '3 Pro user accounts included',
        'Dedicated support',
      ],
      userAccounts: 3, userPlan: 'Pro'
    }
  ];

  ngOnInit() {}

  selectPlan(plan: any) {
    if (plan.id === 'STARTER' || plan.id === this.currentPlan) return;
    this.checkoutPlan = plan;
    this.view = 'checkout';
  }

  mailto() {
    const subject = encodeURIComponent(`Chromora Brand Upgrade - ${this.checkoutPlan?.name || ''} Plan`);
    window.open(`mailto:hello@chromora.com?subject=${subject}&body=Hello, I would like to upgrade my brand to the ${this.checkoutPlan?.name} plan ($${this.checkoutPlan?.price}/mo).`, '_blank');
  }

  isCurrent(id: string) { return this.currentPlan === id; }
  isString(f: any): f is string { return typeof f === 'string'; }
}
