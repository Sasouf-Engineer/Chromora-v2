import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { CatalogService, CatalogItem } from '../../services/catalog.service';
import { SubscriptionService } from '../../services/subscription.service';
import { ToastService } from '../../services/toast.service';
import { BrandPricing } from '../brand-pricing/brand-pricing';
import { environment } from '../../../environments/currentEnvironment';

@Component({
  selector: 'app-brand-portal',
  standalone: true,
  imports: [CommonModule, FormsModule, BrandPricing],
  templateUrl: './brand-portal.html',
  styleUrls: ['./brand-portal.css']
})
export class BrandPortal implements OnInit {
  token: string | null = null;
  brandName = '';
  brandId: number | null = null;
  currentPlan = 'STARTER';
  dashboard: any = null;
  items: CatalogItem[] = [];
  trendReport: any = null;
  activeTab: 'dashboard' | 'catalog' | 'trends' | 'team' | 'upgrade' = 'dashboard';
  isLoading = false;
  error = '';
  success = '';
  showPricing = false;

  loginForm = { contactEmail: '', password: '' };

  showItemForm = false;
  editingItem: CatalogItem | null = null;
  isSavingItem = false;
  itemForm = {
    name: '', category: 'TOP', color: '', price: 0,
    buyUrl: '', imageUrl: '', stockStatus: 'IN_STOCK', active: true
  };

  // Team management (brand-included user accounts)
  teamMembers: any[] = [];
  inviteEmail = '';
  isInviting = false;
  maxTeamMembers = 0;

  categories = ['TOP', 'BOTTOM', 'FOOTWEAR', 'ACCESSORY'];
  stockStatuses = ['IN_STOCK', 'LOW_STOCK', 'OUT_OF_STOCK'];

  constructor(
    private catalogService: CatalogService,
    private subscriptionService: SubscriptionService,
    private toast: ToastService,
    private http: HttpClient
  ) {}

  ngOnInit() {
    const savedToken = localStorage.getItem('brandToken');
    const savedName = localStorage.getItem('brandName');
    const savedId = localStorage.getItem('brandId');
    const savedPlan = localStorage.getItem('brandPlan');
    if (savedToken) {
      this.token = savedToken;
      this.brandName = savedName || '';
      this.brandId = savedId ? +savedId : null;
      this.currentPlan = savedPlan || 'STARTER';
      this.loadDashboard();
    }
  }

  async login() {
    this.error = '';
    try {
      const res = await this.catalogService.brandLogin(
        this.loginForm.contactEmail, this.loginForm.password
      );
      this.token = res.token;
      this.brandName = res.brandName;
      this.brandId = res.brandId;
      this.currentPlan = res.plan || 'STARTER';
      localStorage.setItem('brandToken', res.token);
      localStorage.setItem('brandName', res.brandName);
      localStorage.setItem('brandId', String(res.brandId));
      localStorage.setItem('brandPlan', res.plan || 'STARTER');
      await this.loadDashboard();
    } catch (e: any) {
      this.error = e?.error?.error || 'Invalid credentials or account not active.';
    }
  }

  async loadDashboard() {
    this.isLoading = true;
    try {
      [this.dashboard, this.items] = await Promise.all([
        this.catalogService.brandGetDashboard(this.token!),
        this.catalogService.brandGetItems(this.token!)
      ]);
      // Set maxTeamMembers based on plan
      this.maxTeamMembers = this.currentPlan === 'PARTNER' ? 3 : this.currentPlan === 'GROWTH' ? 1 : 0;
      // Load trend report if growth/partner
      if (this.currentPlan === 'PARTNER' || this.currentPlan === 'GROWTH') {
        try { this.trendReport = await this.subscriptionService.getTrendReport(); } catch (e) {}
      }
    } catch (e: any) {
      this.error = e?.error?.error || 'Failed to load data';
    }
    this.isLoading = false;
  }

  logout() {
    this.token = null;
    localStorage.removeItem('brandToken');
    localStorage.removeItem('brandName');
    localStorage.removeItem('brandId');
    localStorage.removeItem('brandPlan');
    this.dashboard = null;
    this.items = [];
    this.trendReport = null;
  }

  openAddItem() {
    this.editingItem = null;
    this.itemForm = { name:'', category:'TOP', color:'', price:0, buyUrl:'', imageUrl:'', stockStatus:'IN_STOCK', active:true };
    this.showItemForm = true;
  }

  openEditItem(item: CatalogItem) {
    this.editingItem = item;
    this.itemForm = {
      name: item.name, category: item.category, color: item.color || '', price: item.price,
      buyUrl: item.buyUrl, imageUrl: item.imageUrl || '',
      stockStatus: item.stockStatus, active: item.active
    };
    this.showItemForm = true;
  }

  async saveItem() {
    if (this.isSavingItem) return;
    this.isSavingItem = true;
    try {
      if (this.editingItem) {
        await this.catalogService.brandUpdateItem(this.token!, this.editingItem.id, this.itemForm);
        this.toast.success('Item updated!');
      } else {
        // Check catalog limit
        const limit = this.currentPlan === 'PARTNER' ? Infinity : this.currentPlan === 'GROWTH' ? 100 : 10;
        if (this.items.length >= limit) {
          this.toast.error(`Catalog limit reached (${limit} items). Upgrade to add more.`);
          return;
        }
        await this.catalogService.brandAddItem(this.token!, this.itemForm);
        this.toast.success('Item added!');
      }
      this.showItemForm = false;
      this.items = await this.catalogService.brandGetItems(this.token!);
    } catch (e: any) {
      this.toast.error(e?.error?.error || 'Failed to save item');
    } finally {
      this.isSavingItem = false;
    }
  }

  async deleteItem(id: number) {
    if (!confirm('Delete this item?')) return;
    try {
      await this.catalogService.brandDeleteItem(this.token!, id);
      this.items = this.items.filter(i => i.id !== id);
      this.toast.success('Item deleted');
    } catch (e) { this.toast.error('Failed to delete'); }
  }

  // Team management
  async inviteTeamMember() {
    if (!this.inviteEmail.trim()) return;
    if (this.teamMembers.length >= this.maxTeamMembers) {
      this.toast.error(`Team limit reached for your plan. Upgrade to add more members.`);
      return;
    }
    this.isInviting = true;
    try {
      const headers = new HttpHeaders({ Authorization: `Bearer ${this.token}`, 'Content-Type': 'application/json' });
      await firstValueFrom(this.http.post(
        `${environment.apiBaseUrl}/brand-portal/invite`,
        { email: this.inviteEmail },
        { headers }
      ));
      this.toast.success(`Invitation sent to ${this.inviteEmail}`);
      this.inviteEmail = '';
      await this.loadTeam();
    } catch (e: any) {
      this.toast.error(e?.error?.error || 'Failed to send invitation');
    }
    this.isInviting = false;
  }

  async loadTeam() {
    try {
      const headers = new HttpHeaders({ Authorization: `Bearer ${this.token}` });
      this.teamMembers = await firstValueFrom(
        this.http.get<any[]>(`${environment.apiBaseUrl}/brand-portal/team`, { headers })
      );
    } catch (e) { this.teamMembers = []; }
  }

  closeMessage() { this.error = ''; this.success = ''; }
  stockClass(s: string) { return s==='IN_STOCK'?'green':s==='LOW_STOCK'?'amber':'red'; }

  get itemLimitLabel(): string {
    const limit = this.currentPlan === 'PARTNER' ? '∞' : this.currentPlan === 'GROWTH' ? '100' : '10';
    return `${this.items.length} / ${limit}`;
  }

  get canAddItems(): boolean {
    if (this.currentPlan === 'PARTNER') return true;
    const limit = this.currentPlan === 'GROWTH' ? 100 : 10;
    return this.items.length < limit;
  }
}
