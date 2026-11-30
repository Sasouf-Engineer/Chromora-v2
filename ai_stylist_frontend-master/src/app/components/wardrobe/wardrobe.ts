import { Component, OnInit, inject, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { WardrobeService, WardrobeItem } from '../../services/wardrobe.service';
import { LanguageService } from '../../services/language.service';
import { ToastService } from '../../services/toast.service';

// "Closet Remix" — extract garments from a photo into the user's personal wardrobe, then let
// AI compose new outfits using ONLY items the user already owns (never a brand catalog item).
@Component({
  selector: 'app-wardrobe',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './wardrobe.html',
  styleUrls: ['./wardrobe.css']
})
export class Wardrobe implements OnInit {
  // ── Shared state ──────────────────────────────────────────────────────────
  view: 'extract' | 'closet' | 'compose' = 'closet';
  items: WardrobeItem[] = [];
  loadingItems = false;
  error: string | null = null;

  // ── Extract ───────────────────────────────────────────────────────────────
  extractImage: string | null = null;
  extractFileName = '';
  isExtracting = false;
  extractTruncated = false;

  // ── Compose ───────────────────────────────────────────────────────────────
  composeImage: string | null = null;
  composeFileName = '';
  occasion = 'Business casual';
  occasions = ['Business casual', 'Evening', 'Weekend', 'Sport', 'Beach', 'Formal', 'Wedding guest'];
  imageGenEnabled = false;
  isComposing = false;
  composedImage: string | null = null;
  composedReport: string | null = null;
  composedItems: WardrobeItem[] = [];

  ls = inject(LanguageService);
  private toast = inject(ToastService);
  // The app runs zoneless: plain-field changes made after an await / FileReader callback are NOT
  // rendered unless we explicitly mark the view dirty. Every async path below calls this.
  private cdr = inject(ChangeDetectorRef);

  constructor(private wardrobeService: WardrobeService) {}

  async ngOnInit() {
    await this.loadItems();
    if (this.items.length === 0) this.view = 'extract';
  }

  async loadItems() {
    this.loadingItems = true;
    try {
      this.items = await this.wardrobeService.getItems();
    } catch (e) {
      // non-fatal — closet just shows empty
    } finally {
      this.loadingItems = false;
      this.cdr.markForCheck();
    }
  }

  private fileToBase64(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve((reader.result as string).split(',')[1]);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  onExtractImageUpload(event: Event) {
    const input = event.target as HTMLInputElement;
    if (!input.files?.length) return;
    const file = input.files[0];
    this.extractFileName = file.name;
    this.fileToBase64(file).then(b64 => { this.extractImage = b64; this.cdr.markForCheck(); });
  }

  async extract() {
    if (!this.extractImage) { this.error = 'Please upload a photo first.'; return; }
    this.isExtracting = true;
    this.error = null;
    this.extractTruncated = false;
    try {
      const langSuffix = this.ls.language() !== 'en' ? this.ls.language() : undefined;
      const result = await this.wardrobeService.extract(this.extractImage, langSuffix);
      this.extractTruncated = result.truncated;
      await this.loadItems();
      this.toast.success(`Added ${result.items.length} item${result.items.length === 1 ? '' : 's'} to your closet!`);
      this.view = 'closet';
      this.extractImage = null;
      this.extractFileName = '';
    } catch (e: any) {
      this.error = this.friendlyError(e);
    } finally {
      this.isExtracting = false;
      this.cdr.markForCheck();
    }
  }

  async deleteItem(item: WardrobeItem) {
    try {
      await this.wardrobeService.deleteItem(item.id);
      this.items = this.items.filter(i => i.id !== item.id);
      this.cdr.markForCheck();
    } catch (e) {
      this.toast.error('Could not delete item.');
    }
  }

  onComposeImageUpload(event: Event) {
    const input = event.target as HTMLInputElement;
    if (!input.files?.length) return;
    const file = input.files[0];
    this.composeFileName = file.name;
    this.fileToBase64(file).then(b64 => { this.composeImage = b64; this.cdr.markForCheck(); });
  }

  async compose() {
    if (!this.composeImage) { this.error = 'Please upload a current photo of yourself first.'; return; }
    if (this.items.length === 0) { this.error = 'Your closet is empty — extract some items first.'; return; }
    this.isComposing = true;
    this.error = null;
    this.composedImage = null;
    this.composedReport = null;
    this.composedItems = [];
    try {
      const langSuffix = this.ls.language() !== 'en' ? this.ls.language() : undefined;
      const result = await this.wardrobeService.compose(this.composeImage, this.occasion, this.imageGenEnabled, langSuffix);
      this.composedImage = result.image_b64 && result.image_b64.length > 0 ? result.image_b64 : null;
      this.composedReport = result.report || null;
      this.composedItems = result.selectedItems || [];
    } catch (e: any) {
      this.error = this.friendlyError(e);
    } finally {
      this.isComposing = false;
      this.cdr.markForCheck();
    }
  }

  private friendlyError(e: any): string {
    if (e?.status === 429) {
      return e?.error?.error || "You've used this tool's free try for today — come back tomorrow.";
    }
    if (e?.status === 401) return 'Please sign in to use Closet Remix.';
    return e?.error?.error || e?.message || 'Something went wrong.';
  }

  getCategoryIcon(cat: string): string {
    switch (cat) {
      case 'TOP': return '👕';
      case 'BOTTOM': return '👖';
      case 'DRESS': return '👗';
      case 'OUTERWEAR': return '🧥';
      case 'FOOTWEAR': return '👟';
      default: return '👜';
    }
  }
}
