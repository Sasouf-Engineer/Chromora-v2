import { Component, inject, signal, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AiService } from '../../services/ai-service';
import { IndexedDbService } from '../../services/indexed-db.service';

@Component({
  selector: 'app-virtual-try-on',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './virtual-try-on.html',
  styleUrl: './virtual-try-on.css'
})
export class VirtualTryOnComponent implements OnInit, OnDestroy {
  private aiService: AiService = inject(AiService);
  private indexedDb: IndexedDbService = inject(IndexedDbService);
  private readonly STATE_KEY = 'virtual_try_on_state';
  private readonly HUMAN_IMAGE_KEY = 'virtual_try_on_human_image';
  private readonly PRODUCT_IMAGE_KEY = 'virtual_try_on_product_image';

  // File upload signals
  humanImage = signal<File | null>(null);
  productImage = signal<File | null>(null);

  // Preview URL signals (stored as data URLs for persistence)
  humanImagePreview = signal<string | null>(null);
  productImagePreview = signal<string | null>(null);

  // UI state
  isGenerating = signal<boolean>(false);
  generatedImage = signal<string | null>(null);
  selectedModel = signal<string>('vertex-ai');

  // Drag and drop state
  dragOverStates = {
    human: signal<boolean>(false),
    product: signal<boolean>(false)
  };

  ngOnInit() {
    // Restore state from IndexedDB if available (for screen rest scenarios)
    this.restoreState();
  }

  private async restoreState() {
    try {
      // Restore basic state (selectedModel, generatedImage)
      const state = await this.indexedDb.getState(this.STATE_KEY);
      if (state) {
        if (state.selectedModel && typeof state.selectedModel === 'string') {
          this.selectedModel.set(state.selectedModel);
        }
        if (state.generatedImage && typeof state.generatedImage === 'string') {
          this.generatedImage.set(state.generatedImage);
        }
      }

      // Restore human image AND recreate File object
      const humanBlob = await this.indexedDb.getImageBlob(this.HUMAN_IMAGE_KEY);
      if (humanBlob) {
        // Recreate File object from blob so API calls work
        const file = new File([humanBlob], 'human-image.jpg', { type: humanBlob.type });
        this.humanImage.set(file);
        
        // Create preview URL
        const reader = new FileReader();
        reader.onload = () => {
          this.humanImagePreview.set(reader.result as string);
        };
        reader.readAsDataURL(humanBlob);
      }

      // Restore product image AND recreate File object
      const productBlob = await this.indexedDb.getImageBlob(this.PRODUCT_IMAGE_KEY);
      if (productBlob) {
        // Recreate File object from blob so API calls work
        const file = new File([productBlob], 'product-image.jpg', { type: productBlob.type });
        this.productImage.set(file);
        
        // Create preview URL
        const reader = new FileReader();
        reader.onload = () => {
          this.productImagePreview.set(reader.result as string);
        };
        reader.readAsDataURL(productBlob);
      }
    } catch (error) {
      // Silently fail - component works fine without restored state
      console.debug('No previous state to restore or error loading state:', error);
    }
  }

  private async saveState() {
    try {
      const state = {
        selectedModel: this.selectedModel(),
        generatedImage: this.generatedImage()
      };
      await this.indexedDb.saveState(this.STATE_KEY, state);
    } catch (error) {
      // Silently fail - state persistence is an enhancement, not critical
      console.debug('Failed to save state:', error);
    }
  }

  onFileSelected(event: Event, type: string) {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files[0]) {
      this.handleFileSelection(input.files[0], type);
    }
  }

  onDragOver(event: DragEvent, type: string) {
    event.preventDefault();
    event.stopPropagation();
    this.dragOverStates[type as keyof typeof this.dragOverStates].set(true);
  }

  onDragLeave(event: DragEvent, type: string) {
    event.preventDefault();
    event.stopPropagation();
    this.dragOverStates[type as keyof typeof this.dragOverStates].set(false);
  }

  onDrop(event: DragEvent, type: string) {
    event.preventDefault();
    event.stopPropagation();
    this.dragOverStates[type as keyof typeof this.dragOverStates].set(false);
    
    const files = event.dataTransfer?.files;
    if (files && files.length > 0) {
      const file = files[0];
      if (file.type.startsWith('image/')) {
        this.handleFileSelection(file, type);
      }
    }
  }

  private handleFileSelection(file: File, type: string) {
    // Convert to data URL for preview and save blob to IndexedDB
    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = reader.result as string;
      this.setImageAndPreview(file, dataUrl, type);
      
      // Save blob to IndexedDB (more efficient than base64)
      const imageKey = type === 'human' ? this.HUMAN_IMAGE_KEY : this.PRODUCT_IMAGE_KEY;
      await this.indexedDb.saveImage(imageKey, file);
      
      await this.saveState();
    };
    reader.onerror = (error) => {
      console.error('Failed to read file:', error);
    };
    reader.readAsDataURL(file);
  }

  private setImageAndPreview(file: File, previewUrl: string, type: string) {
    switch (type) {
      case 'human':
        this.humanImage.set(file);
        this.humanImagePreview.set(previewUrl);
        break;
      case 'product':
        this.productImage.set(file);
        this.productImagePreview.set(previewUrl);
        break;
    }
  }

  private getPreviewUrl(type: string): string | null {
    switch (type) {
      case 'human': return this.humanImagePreview();
      case 'product': return this.productImagePreview();
      default: return null;
    }
  }

  removeImage(type: string) {
    this.setImageAndPreview(null as any, null as any, type);
    
    // Delete from IndexedDB
    const imageKey = type === 'human' ? this.HUMAN_IMAGE_KEY : this.PRODUCT_IMAGE_KEY;
    this.indexedDb.deleteImage(imageKey);
    
    this.saveState();
  }

  async generateTryOn() {
    const humanImg = this.humanImage();
    const productImg = this.productImage();
    if (!humanImg) {
      alert('Please upload a human image first.');
      return;
    }
    if (!productImg) {
      alert('Please upload a product image.');
      return;
    }
    this.isGenerating.set(true);
    this.generatedImage.set(null);
    try {
      // Helper to convert File to Base64
      const fileToBase64 = (file: File): Promise<string> => {
        return new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => {
            const result = reader.result as string;
            resolve(result.split(',')[1]); // Remove metadata
          };
          reader.onerror = reject;
          reader.readAsDataURL(file);
        });
      };
      const humanBase64 = await fileToBase64(humanImg);
      const productBase64 = await fileToBase64(productImg);
      const response = await this.aiService.virtualTryOn(humanBase64, productBase64, this.selectedModel());
      let base64Image: string | null = null;
      try {
        const parsed = typeof response === 'string' ? JSON.parse(response) : response;
        base64Image = parsed?.try_on_image ?? null;
      } catch {
        base64Image = response as string;
      }
      if (base64Image) {
        this.generatedImage.set(`data:image/jpeg;base64,${base64Image}`);
        this.saveState();
      } else {
        throw new Error('No image data found in response');
      }
    } catch (error: any) {
      console.error('Virtual try-on failed:', error);
      const status = error?.status;
      const serverMsg = error?.error?.error || error?.error?.message;
      if (status === 429) {
        alert(serverMsg || "You've used this tool's free try for today — come back tomorrow.");
      } else if (status === 401) {
        alert('Please sign in to use virtual try-on.');
      } else {
        alert(serverMsg || 'Sorry, something went wrong while generating the try-on. Please try again.');
      }
    } finally {
      this.isGenerating.set(false);
    }
  }

  resetAll() {
    // Reset all signals
    this.humanImage.set(null);
    this.productImage.set(null);
    this.humanImagePreview.set(null);
    this.productImagePreview.set(null);
    this.generatedImage.set(null);
    
    // Clear saved state and images from IndexedDB
    this.indexedDb.deleteState(this.STATE_KEY);
    this.indexedDb.deleteImage(this.HUMAN_IMAGE_KEY);
    this.indexedDb.deleteImage(this.PRODUCT_IMAGE_KEY);
  }

  ngOnDestroy() {
    // State is preserved in IndexedDB, so no cleanup needed
    // This allows the component to restore state if user navigates back
  }
}
