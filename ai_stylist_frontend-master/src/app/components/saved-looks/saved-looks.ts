import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { CatalogService, SavedLook } from '../../services/catalog.service';

@Component({
  selector: 'app-saved-looks',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './saved-looks.html',
  styleUrls: ['./saved-looks.css']
})
export class SavedLooks implements OnInit {
  looks: SavedLook[] = [];
  filtered: SavedLook[] = [];
  activeFilter: 'all' | 'shop' | 'free' = 'all';
  isLoading = true;
  expandedLookId: number | null = null;

  constructor(private catalogService: CatalogService) {}

  async ngOnInit() {
    await this.loadLooks();
  }

  async loadLooks() {
    this.isLoading = true;
    try {
      this.looks = await this.catalogService.getSavedLooks();
      this.applyFilter();
    } catch (e) { this.looks = []; }
    this.isLoading = false;
  }

  applyFilter() {
    if (this.activeFilter === 'all') this.filtered = this.looks;
    else this.filtered = this.looks.filter(l => l.mode === this.activeFilter);
  }

  setFilter(f: 'all' | 'shop' | 'free') {
    this.activeFilter = f;
    this.applyFilter();
  }

  async deleteLook(look: SavedLook) {
    if (!confirm('Delete this look?')) return;
    try {
      await this.catalogService.deleteLook(look.id);
      this.looks = this.looks.filter(l => l.id !== look.id);
      this.applyFilter();
    } catch (e) {}
  }

  shopAll(look: SavedLook) {
    look.items?.forEach(item => window.open(item.buyUrl, '_blank'));
  }

  async recordAndOpen(item: any) {
    window.open(item.buyUrl, '_blank');
    try { await this.catalogService.recordClick(item.id); } catch(e) {}
  }

  toggle(id: number) {
    this.expandedLookId = this.expandedLookId === id ? null : id;
  }

  totalPrice(look: SavedLook): number {
    return (look.items || []).reduce((s, i) => s + i.price, 0);
  }

  formatDate(ts: number): string {
    return new Date(ts).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  }

  getCatIcon(cat: string) {
    const m: Record<string,string> = { TOP:'🧥', BOTTOM:'👖', FOOTWEAR:'👠', ACCESSORY:'💍' };
    return m[cat] || '👗';
  }
}
