import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AiService } from '../../services/ai-service';
import { ReportFormatter } from '../../utils/report-formatter';
import { IndexedDbService } from '../../services/indexed-db.service';
import { RatingModal } from '../rating-modal/rating-modal';
import { SubscriptionService } from '../../services/subscription.service';

@Component({
  selector: 'app-ai-stylist',
  standalone: true,
  imports: [CommonModule, FormsModule, RatingModal],
  templateUrl: './ai-stylist.html',
  styleUrl: './ai-stylist.css'
})
export class AiStylist implements OnInit {
  private readonly STATE_KEY = 'ai_stylist_state';
  private readonly IMAGE_KEY = 'ai_stylist_image';

  success = signal(false);
  loading = signal(false);
  error = signal(false);
  aiService = inject(AiService);
  indexedDb = inject(IndexedDbService);
  subscriptionService = inject(SubscriptionService);

  // Rating modal
  showRating = false;
  ratingKeywords = '';

  // Publish
  showPublishPrompt = false;
  publishedToFeed = false;
  report = signal<string | null>(null);
  generatedImage = signal<string | null>(null);
  occasion = signal<string>('');
  imageFile = signal<File | null>(null);
  imagePreview = signal<string | null>(null);
  isDragOver = signal<boolean>(false);

  // Expose Math to template if needed later
  Math = Math;

  ngOnInit() {
    // Restore state from IndexedDB if available (for screen rest scenarios)
    this.restoreState();
  }

  private async restoreState() {
    try {
      const state = await this.indexedDb.getState(this.STATE_KEY);
      if (state) {
        // Only restore if the data is valid
        if (state.occasion && typeof state.occasion === 'string') {
          this.occasion.set(state.occasion);
        }
        if (state.generatedImage && typeof state.generatedImage === 'string') {
          this.generatedImage.set(state.generatedImage);
        }
        if (state.report && typeof state.report === 'string') {
          this.report.set(state.report);
        }
      }

      // Restore image preview AND recreate File object from blob
      const imageBlob = await this.indexedDb.getImageBlob(this.IMAGE_KEY);
      if (imageBlob) {
        // Recreate File object from blob so API calls work
        const file = new File([imageBlob], 'restored-image.jpg', { type: imageBlob.type });
        this.imageFile.set(file);
        
        // Create preview URL
        const reader = new FileReader();
        reader.onload = () => {
          this.imagePreview.set(reader.result as string);
        };
        reader.readAsDataURL(imageBlob);
      }
    } catch (error) {
      // Silently fail - component works fine without restored state
      console.debug('No previous state to restore or error loading state:', error);
    }
  }

  private async saveState() {
    try {
      const state = {
        occasion: this.occasion(),
        generatedImage: this.generatedImage(),
        report: this.report()
      };
      await this.indexedDb.saveState(this.STATE_KEY, state);
    } catch (error) {
      // Silently fail - state persistence is an enhancement, not critical
      console.debug('Failed to save state:', error);
    }
  }

  onFileSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files[0]) {
      const file = input.files[0];
      this.processFile(file);
    }
  }

  updateOccasion(event: Event) {
    const input = event.target as HTMLInputElement;
    this.occasion.set(input.value);
    this.saveState();
  }

  private processFile(file: File) {
    if (!file.type.startsWith('image/')) {
      console.error('Selected file is not an image.');
      this.error.set(true);
      return;
    }
    this.error.set(false);
    this.imageFile.set(file);
    const reader = new FileReader();
    reader.onload = async () => {
      this.imagePreview.set(reader.result as string);
      
      // Save blob to IndexedDB
      await this.indexedDb.saveImage(this.IMAGE_KEY, file);
      await this.saveState();
    };
    reader.onerror = (e) => {
      console.error('Failed to read image file:', e);
      this.error.set(true);
    };
    reader.readAsDataURL(file);
  }

  clear() {
    this.imageFile.set(null);
    this.imagePreview.set(null);
    this.report.set(null);
    this.generatedImage.set(null);
    this.success.set(false);
    this.error.set(false);
    // Clear saved state and image from IndexedDB
    this.indexedDb.deleteState(this.STATE_KEY);
    this.indexedDb.deleteImage(this.IMAGE_KEY);
  }

  async generateStylistReport() {
    if (!this.imageFile() || !this.occasion().trim()) {
      this.error.set(true);
      return;
    }

    this.loading.set(true);
    this.error.set(false);
    this.success.set(false);

    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const base64Image = (reader.result as string).split(',')[1];
        const response = await this.aiService.aiStylist(base64Image, this.occasion().trim());
        // Backend returns { image_b64, report }
        if (response) {
          // Safely set image and report
          if ((response as any).image_b64) {
            const img = (response as any).image_b64;
            this.generatedImage.set('data:image/png;base64,' + img);
            // Save to localStorage so community can publish it
            localStorage.setItem('lastGeneratedImage', img);
          }
          if ((response as any).report) {
            this.report.set((response as any).report);
            localStorage.setItem('lastGeneratedReport', (response as any).report || '');
            localStorage.setItem('lastGeneratedOccasion', this.occasion() || 'Business casual');
          } else {
            this.report.set(JSON.stringify(response));
          }
          this.success.set(true);
          this.saveState();
          // Show rating modal after 1.5s
          setTimeout(() => { this.showRating = true; this.showPublishPrompt = false; }, 1500);
          // Extract style keywords from report for rating
          const rep = (response as any).report || '';
          const kwMatch = rep.match(/aesthetic|style|color|casual|formal|elegant|chic|modern|classic|minimal/gi);
          this.ratingKeywords = kwMatch ? [...new Set(kwMatch)].slice(0,5).join(',') : '';
        } else {
          this.report.set('No response from AI Stylist service.');
          this.error.set(true);
        }
      } catch (e) {
        console.error('Error during AI Stylist:', e);
        this.report.set('Sorry, something went wrong while requesting the AI Stylist.');
        this.error.set(true);
      } finally {
        this.loading.set(false);
      }
    };
    reader.onerror = (e) => {
      console.error('Failed to read file:', e);
      this.error.set(true);
      this.loading.set(false);
    };
    reader.readAsDataURL(this.imageFile()!);
  }

  onDragOver(event: DragEvent) {
    event.preventDefault();
    event.stopPropagation();
    this.isDragOver.set(true);
  }

  onDragLeave(event: DragEvent) {
    event.preventDefault();
    event.stopPropagation();
    this.isDragOver.set(false);
  }

  onDrop(event: DragEvent) {
    event.preventDefault();
    event.stopPropagation();
    this.isDragOver.set(false);
    const files = event.dataTransfer?.files;
    if (files && files.length > 0) {
      const file = files[0];
      this.processFile(file);
    }
  }

  // Convert backend markdown-like report to styled HTML using ReportFormatter
  getFormattedReport(): string {
    if (!this.report()) return '';
    return ReportFormatter.formatAiStylist(this.report()!);
  }

  onRatingSubmitted(stars: number) {
    this.showRating = false;
    this.showPublishPrompt = true;
  }

  onRatingSkipped() {
    this.showRating = false;
    this.showPublishPrompt = true;
  }

  getPublishData() {
    return {
      imageB64: this.generatedImage()?.replace('data:image/png;base64,', '') || '',
      occasion: this.occasion(),
      mode: 'free',
      report: this.report() || '',
      itemIds: [] as number[]
    };
  }

  downloadImage() {
    const dataUrl = this.generatedImage();
    if (!dataUrl) return;
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = 'ai-stylist-result.png';
    document.body.appendChild(a);
    a.click();
    a.remove();
  }

}
