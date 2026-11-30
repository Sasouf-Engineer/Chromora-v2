import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { CatalogService, PartnerBrand, CatalogItem } from '../../services/catalog.service';
import { SubscriptionService } from '../../services/subscription.service';
import { ToastService } from '../../services/toast.service';

@Component({
  selector: 'app-admin-panel',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './admin-panel.html',
  styleUrls: ['./admin-panel.css']
})
export class AdminPanel implements OnInit {
  activeTab: 'brands' | 'items' | 'users' = 'brands';
  brands: PartnerBrand[] = [];
  items: CatalogItem[] = [];
  stats: any = null;
  isLoading = false;
  selectedBrandId: number | null = null;
  error = '';
  success = '';

  // Brand form
  showBrandForm = false;
  editingBrand: PartnerBrand | null = null;
  isSavingBrand = false;
  brandForm = {
    name: '', logoUrl: '', website: '', contactEmail: '',
    password: '', plan: 'STARTER', status: 'ACTIVE'
  };

  // Item form
  showItemForm = false;
  editingItem: CatalogItem | null = null;
  isSavingItem = false;
  itemForm = {
    brandId: 0, name: '', category: 'TOP', price: 0,
    buyUrl: '', imageUrl: '', stockStatus: 'IN_STOCK',
    stockCount: null as number | null, active: true
  };

  // User plan management
  userPlanForm = { userId: 0, plan: 'FREE', durationDays: 30 };

  // Options
  categories = ['TOP', 'BOTTOM', 'FOOTWEAR', 'ACCESSORY'];
  stockStatuses = ['IN_STOCK', 'LOW_STOCK', 'OUT_OF_STOCK'];
  brandPlans = ['STARTER', 'GROWTH', 'PARTNER'];
  brandStatuses = ['PENDING', 'ACTIVE', 'SUSPENDED'];
  userPlans = ['FREE', 'STYLE_PLUS', 'PRO', 'PAYG'];

  constructor(
    private catalogService: CatalogService,
    private subscriptionService: SubscriptionService,
    private toast: ToastService
  ) {}

  async ngOnInit() { await this.loadData(); }

  async loadData() {
    this.isLoading = true;
    try {
      [this.brands, this.stats] = await Promise.all([
        this.catalogService.adminGetBrands(),
        this.catalogService.adminGetStats()
      ]);
      await this.loadItems();
    } catch (e: any) {
      this.error = e?.error?.error || e?.error || 'Failed to load data. Make sure you have admin access.';
    }
    this.isLoading = false;
  }

  async loadItems() {
    try {
      this.items = await this.catalogService.adminGetItems(this.selectedBrandId || undefined);
    } catch (e) {}
  }

  async filterByBrand(brandId: number | null) {
    this.selectedBrandId = brandId;
    await this.loadItems();
  }

  // ── Brand CRUD ──────────────────────────────────────────────────────────
  openAddBrand() {
    this.editingBrand = null;
    this.brandForm = { name: '', logoUrl: '', website: '', contactEmail: '', password: '', plan: 'STARTER', status: 'ACTIVE' };
    this.showBrandForm = true;
  }

  openEditBrand(b: PartnerBrand) {
    this.editingBrand = b;
    this.brandForm = { name: b.name, logoUrl: b.logoUrl || '', website: b.website || '', contactEmail: b.contactEmail, password: '', plan: b.plan, status: b.status };
    this.showBrandForm = true;
  }

  async saveBrand() {
    if (this.isSavingBrand) return;
    this.isSavingBrand = true;
    try {
      if (this.editingBrand) {
        await this.catalogService.adminUpdateBrand(this.editingBrand.id, this.brandForm);
        this.toast.success('Brand updated!');
      } else {
        await this.catalogService.adminCreateBrand(this.brandForm);
        this.toast.success('Brand created!');
      }
      this.showBrandForm = false;
      await this.loadData();
    } catch (e: any) {
      this.error = e?.error?.error || e?.error || 'Failed to save brand';
    } finally {
      this.isSavingBrand = false;
    }
  }

  async deleteBrand(id: number) {
    if (!confirm('Delete this brand and all its items?')) return;
    try {
      await this.catalogService.adminDeleteBrand(id);
      await this.loadData();
      this.toast.success('Brand deleted');
    } catch (e: any) {
      this.error = e?.error?.error || 'Failed to delete';
    }
  }

  // ── Item CRUD ───────────────────────────────────────────────────────────
  openAddItem() {
    this.editingItem = null;
    this.itemForm = {
      brandId: this.selectedBrandId || (this.brands[0]?.id || 0),
      name: '', category: 'TOP', price: 0, buyUrl: '',
      imageUrl: '', stockStatus: 'IN_STOCK', stockCount: null, active: true
    };
    this.showItemForm = true;
  }

  openEditItem(item: CatalogItem) {
    this.editingItem = item;
    this.itemForm = {
      brandId: item.brandId, name: item.name, category: item.category,
      price: item.price, buyUrl: item.buyUrl, imageUrl: item.imageUrl || '',
      stockStatus: item.stockStatus, stockCount: null, active: item.active
    };
    this.showItemForm = true;
  }

  async saveItem() {
    if (this.isSavingItem) return;
    this.isSavingItem = true;
    try {
      if (this.editingItem) {
        await this.catalogService.adminUpdateItem(this.editingItem.id, this.itemForm);
        this.toast.success('Item updated!');
      } else {
        await this.catalogService.adminCreateItem(this.itemForm);
        this.toast.success('Item added!');
      }
      this.showItemForm = false;
      await this.loadItems();
    } catch (e: any) {
      this.error = e?.error?.error || e?.error || 'Failed to save item';
    } finally {
      this.isSavingItem = false;
    }
  }

  async deleteItem(id: number) {
    if (!confirm('Delete this item?')) return;
    try {
      await this.catalogService.adminDeleteItem(id);
      await this.loadItems();
      this.toast.success('Item deleted');
    } catch (e) {}
  }

  // ── User plan management ────────────────────────────────────────────────
  async assignPlan() {
    try {
      await this.subscriptionService.adminAssignPlan(
        this.userPlanForm.userId,
        this.userPlanForm.plan,
        this.userPlanForm.durationDays
      );
      this.toast.success('Plan assigned successfully!');
    } catch (e: any) {
      this.toast.error(e?.error?.error || 'Failed to assign plan');
    }
  }

  // ── Helpers ────────────────────────────────────────────────────────────
  closeMessage() { this.error = ''; this.success = ''; }
  getBrandName(id: number) { return this.brands.find(b => b.id === id)?.name || '—'; }
  stockClass(s: string) { return s === 'IN_STOCK' ? 'green' : s === 'LOW_STOCK' ? 'amber' : 'red'; }
  statusClass(s: string) { return s === 'ACTIVE' ? 'green' : s === 'PENDING' ? 'amber' : 'red'; }
}
