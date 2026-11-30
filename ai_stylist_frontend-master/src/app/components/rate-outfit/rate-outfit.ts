import { Component, inject, signal, OnInit, OnDestroy } from '@angular/core';
import { AiService } from '../../services/ai-service';
import { ReportFormatter } from '../../utils/report-formatter';
import { IndexedDbService } from '../../services/indexed-db.service';

@Component({
  selector: 'app-rate-outfit',
  standalone: true,
  imports: [],
  templateUrl: './rate-outfit.html',
  styleUrl: './rate-outfit.css'
})
export class RateOutfit implements OnInit, OnDestroy {
  private readonly STATE_KEY = 'rate_outfit_state';
  private readonly IMAGE_KEY = 'rate_outfit_image';
  private aiService: AiService = inject(AiService);
  private indexedDb: IndexedDbService = inject(IndexedDbService);

  selectedFile = signal<File | null>(null);
  isAnalyzing = signal<boolean>(false);
  analysisResult = signal<string | null>(null);
  analysisScore = signal<number | null>(null);
  isDragOver = signal<boolean>(false);
  imagePreviewUrl = signal<string | null>(null);
  
  // Expose Math for template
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
        if (state.analysisResult && typeof state.analysisResult === 'string') {
          this.analysisResult.set(state.analysisResult);
        }
        if (state.analysisScore && typeof state.analysisScore === 'number') {
          this.analysisScore.set(state.analysisScore);
        }
      }

      // Restore image AND recreate File object from blob
      const imageBlob = await this.indexedDb.getImageBlob(this.IMAGE_KEY);
      if (imageBlob) {
        // Recreate File object from blob so API calls work
        const file = new File([imageBlob], 'outfit-image.jpg', { type: imageBlob.type });
        this.selectedFile.set(file);
        
        // Create preview URL
        const reader = new FileReader();
        reader.onload = () => {
          this.imagePreviewUrl.set(reader.result as string);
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
        analysisResult: this.analysisResult(),
        analysisScore: this.analysisScore()
      };
      await this.indexedDb.saveState(this.STATE_KEY, state);
    } catch (error) {
      // Silently fail - state persistence is an enhancement, not critical
      console.debug('Failed to save state:', error);
    }
  }

  onFileSelected(event: any) {
    const file: File = event.target.files[0];
    this.handleFileSelection(file);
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
      if (file.type.startsWith('image/')) {
        this.handleFileSelection(file);
      } else {
        console.error('Please select an image file');
      }
    }
  }

  private handleFileSelection(file: File) {
    // Convert to data URL for preview and save blob to IndexedDB
    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = reader.result as string;
      this.imagePreviewUrl.set(dataUrl);
      this.selectedFile.set(file);
      // Reset previous results when new file is selected
      this.analysisResult.set(null);
      this.analysisScore.set(null);
      
      // Save blob to IndexedDB
      await this.indexedDb.saveImage(this.IMAGE_KEY, file);
      await this.saveState();
    };
    reader.onerror = (error) => {
      console.error('Failed to read file:', error);
    };
    reader.readAsDataURL(file);
  }

  getImagePreview(): string {
    return this.imagePreviewUrl() || '';
  }

  async analyzeOutfit(event: Event) {
    event.preventDefault();
    
    if (!this.selectedFile()) {
      console.error("No file selected");
      return;
    }

    this.isAnalyzing.set(true);
    
    const formData = new FormData();
    formData.append('image', this.selectedFile() as Blob);

    try {
      const response = await this.aiService.rateOutfit(formData);
      console.log("Analysis successful:", response);
      
      // Handle different response types
      if (typeof response === 'object' && response !== null) {
        // If response is an object (JSON), extract rating
        const responseObj = response as any;
        if (responseObj.rating) {
          this.parseAnalysisResponse(responseObj.rating);
        } else {
          this.analysisResult.set(JSON.stringify(response, null, 2));
        }
      } else if (typeof response === 'string') {
        this.parseAnalysisResponse(response);
      } else {
        this.analysisResult.set("Analysis completed successfully");
      }
      this.saveState();
      
    } catch (error) {
      console.error("Analysis failed:", error);
      this.analysisResult.set("Sorry, something went wrong while analyzing the outfit. Please try again.");
    } finally {
      this.isAnalyzing.set(false);
    }
  }

  private parseAnalysisResponse(response: string) {
    try {
      // Try to parse as JSON first
      const jsonResponse = JSON.parse(response);
      if (jsonResponse.rating) {
        this.analysisResult.set(jsonResponse.rating);
        const score = ReportFormatter.extractScore(jsonResponse.rating);
        if (score !== null) {
          this.analysisScore.set(score);
        }
        return;
      }
    } catch (e) {
      // If not JSON, treat as plain text
    }
    
    // Extract score using ReportFormatter
    const score = ReportFormatter.extractScore(response);
    if (score !== null) {
      this.analysisScore.set(score);
    }
    
    this.analysisResult.set(response);
  }

  getFormattedAnalysis(): string {
    if (!this.analysisResult()) return '';
    return ReportFormatter.formatOutfitRating(this.analysisResult()!);
  }

  async uploadImage() {
    // Legacy method - kept for compatibility
    await this.analyzeOutfit(new Event('submit'));
  }

  ngOnDestroy() {
    // State is preserved in IndexedDB, so no cleanup needed
    // This allows the component to restore state if user navigates back
  }
}
