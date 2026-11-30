import { Component, OnInit, inject, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { CatalogService, CatalogItem, PartnerBrand, ShopAiStylistResponse } from '../../services/catalog.service';
import { AiService } from '../../services/ai-service';
import { LanguageService } from '../../services/language.service';
import { ToastService } from '../../services/toast.service';

type ShopMode = 'free' | 'shop' | 'complete';

@Component({
  selector: 'app-shop-the-look',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './shop-the-look.html',
  styleUrls: ['./shop-the-look.css']
})
export class ShopTheLook implements OnInit {
  mode: ShopMode = 'free';
  imageGenEnabled = false; // Toggle: false = card layout (free), true = generate image (needs billing)
  occasion = 'Business casual';
  occasions = ['Business casual','Evening','Weekend','Sport','Beach','Formal','Wedding guest'];
  selectedBrandId: number | undefined = undefined;
  brands: PartnerBrand[] = [];
  uploadedImage: string | null = null;
  uploadedFileName = '';
  isGenerating = false;
  generatedImage: string | null = null;
  report: string | null = null;
  taggedItems: CatalogItem[] = [];
  error: string | null = null;
  lookSaved = false;
  totalPrice = 0;

  ls = inject(LanguageService);
  private toast = inject(ToastService);
  private cdr = inject(ChangeDetectorRef);

  constructor(private catalogService: CatalogService, private aiService: AiService) {}

  async ngOnInit() {
    try { this.brands = await this.catalogService.getActiveBrands(); } catch (e) {}
  }

  onImageUpload(event: Event) {
    const input = event.target as HTMLInputElement;
    if (!input.files?.length) return;
    const file = input.files[0];
    this.uploadedFileName = file.name;
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      this.uploadedImage = result.split(',')[1];
      this.cdr.markForCheck(); // zoneless app: FileReader callbacks don't trigger a re-render by themselves
    };
    reader.readAsDataURL(file);
  }

  async generate() {
    if (!this.uploadedImage) { this.error = 'Please upload a photo first.'; return; }
    this.isGenerating = true;
    this.error = null;
    this.generatedImage = null;
    this.report = null;
    this.taggedItems = [];
    this.lookSaved = false;

    const langSuffix = this.ls.getAiLanguagePrompt();

    try {
      if (this.mode === 'shop' || this.mode === 'complete') {
        // Both modes go through the same structured backend flow:
        // Gemini picks item IDs from our real catalog, Spring resolves the actual
        // DB records (name/color/price/buyUrl), so cards always show real data.
        const response: ShopAiStylistResponse = await this.catalogService.shopAiStylist(
          this.uploadedImage, this.occasion, this.selectedBrandId,
          this.mode === 'shop' ? this.imageGenEnabled : false,
          this.mode
        );
        this.generatedImage = response.image_b64 && response.image_b64.length > 0 ? response.image_b64 : null;
        this.report = response.report && response.report.length > 0 ? response.report : null;
        this.taggedItems = (response.taggedItems || []) as CatalogItem[];
        this.totalPrice = this.taggedItems.reduce((s,i) => s + (i.price||0), 0);
      } else {
        // Free style
        const response = await this.aiService.aiStylistWithLang(
          this.uploadedImage, this.occasion + langSuffix, ''
        );
        console.log('[FREE] Raw response:', JSON.stringify({
          image_b64_length: (response as any)?.image_b64?.length,
          report_length: (response as any)?.report?.length,
          report_preview: (response as any)?.report?.substring(0, 100)
        }));
        this.generatedImage = (response as any).image_b64 && (response as any).image_b64.length > 0 ? (response as any).image_b64 : null;
        this.report = (response as any).report && (response as any).report.length > 0 ? (response as any).report : null;
        console.log('[FREE] After processing:', {generatedImage: !!this.generatedImage, report: !!this.report, isGenerating: this.isGenerating});
      }
    } catch (e: any) {
      const msg = e?.error?.error || e?.error?.reason || e?.message || 'Something went wrong.';
      this.error = msg;
      if (e?.error?.upgradeRequired) {
        this.error = msg + ' Please upgrade your plan.';
      }
    } finally {
      this.isGenerating = false;
      // NOTE: was this.cdr.detectChanges() — forcing an immediate synchronous check here
      // collided with Angular's own zone-triggered check-no-changes pass right after this
      // async callback settles, which is what caused the NG0100 "lookSaved: false -> true"
      // error. markForCheck() just flags the component for the next (normal) CD cycle instead.
      this.cdr.markForCheck();
      // Save to localStorage for community publish (skip large images to avoid quota)
      try {
        if (this.report) localStorage.setItem('lastGeneratedReport', this.report);
        localStorage.setItem('lastGeneratedOccasion', this.occasion);
        // Only save image if small enough (under 1MB)
        if (this.generatedImage && this.generatedImage.length < 1000000) {
          localStorage.setItem('lastGeneratedImage', this.generatedImage);
        }
      } catch (e) { /* localStorage quota exceeded - ignore */ }
    }
  }

  async openBuyLink(item: CatalogItem) {
    window.open(item.buyUrl, '_blank');
    try { await this.catalogService.recordClick(item.id); } catch(e) {}
  }

  async shopAll() { this.taggedItems.forEach(i => this.openBuyLink(i)); }

  async saveLook() {
    if (!this.report && !this.generatedImage) return;
    try {
      await this.catalogService.saveLook({
        occasion: this.occasion,
        mode: this.mode,
        generatedImageB64: this.generatedImage || '',
        report: this.report || '',
        itemIds: this.taggedItems.map(i => i.id)
      });
      this.lookSaved = true;
      this.toast.success(this.ls.t('toast.lookSaved'));
    } catch (e) {
      this.error = 'Could not save look.';
    }
  }

  regenerate() { this.generate(); }

  getCategoryIcon(cat: string): string {
    const m: Record<string,string> = {TOP:'🧥',BOTTOM:'👖',FOOTWEAR:'👠',ACCESSORY:'💍'};
    return m[cat] || '👗';
  }

  // Places each shop-tag near where that garment actually sits on the body,
  // instead of a fixed corner — footwear tags near the feet, tops near the torso, etc.
  // Falls back to alternating left/right within a category if there are two of the same type.
  private categorySideCounters: Record<string, number> = {};
  getTagPositionClass(item: CatalogItem, index: number): string {
    const catRow: Record<string,string> = {
      TOP: 'tag-row-top',
      ACCESSORY: 'tag-row-top',
      BOTTOM: 'tag-row-mid',
      FOOTWEAR: 'tag-row-bottom',
    };
    const row = catRow[item.category] || 'tag-row-mid';
    const side = index % 2 === 0 ? 'tag-side-left' : 'tag-side-right';
    return `${row} ${side}`;
  }

  getCategoryLabel(cat: string): string {
    const m: Record<string,string> = {TOP:'top',BOTTOM:'bottom',FOOTWEAR:'footwear',ACCESSORY:'accessory'};
    return this.ls.t('cat.' + m[cat], cat);
  }

  get modeLabel(): string {
    const labels: Record<ShopMode, string> = {
      free: this.ls.t('shop.mode.free', 'Free style'),
      shop: this.ls.t('shop.mode.shop', '🛍️ Shop brands'),
      complete: this.ls.t('shop.mode.complete', '✂️ Complete my look'),
    };
    return labels[this.mode];
  }
}
