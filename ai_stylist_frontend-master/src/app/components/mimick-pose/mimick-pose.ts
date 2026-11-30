import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AiService } from '../../services/ai-service';
import { IndexedDbService } from '../../services/indexed-db.service';

@Component({
  selector: 'app-mimick-pose',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './mimick-pose.html',
  styleUrl: './mimick-pose.css'
})
export class MimickPose implements OnInit {
  private readonly STATE_KEY = 'mimick_pose_state';
  private readonly SOURCE_KEY = 'mimick_source_image';
  private readonly TARGET_KEY = 'mimick_target_image';
  private readonly RESULT_KEY = 'mimick_result_image';

  aiService = inject(AiService);
  indexedDb = inject(IndexedDbService);

  // UI state
  loading = signal<boolean>(false);
  success = signal<boolean>(false);
  error = signal<boolean>(false);
  errorMessage = signal<string>('');

  // Image previews (data URLs)
  sourceImage = signal<string | null>(null);
  targetImage = signal<string | null>(null);
  resultImage = signal<string | null>(null);

  // Drag & drop states
  dragOverStates = {
    source: signal<boolean>(false),
    target: signal<boolean>(false)
  } as {
    source: any;
    target: any;
  };

  ngOnInit(): void {
    this.restoreState();
  }

  private async restoreState() {
    try {
      const state = await this.indexedDb.getState(this.STATE_KEY);
      if (state) {
        // nothing else to restore besides images for now
      }

      // restore images
      const src = await this.indexedDb.getImage(this.SOURCE_KEY);
      if (src) this.sourceImage.set(src);
      const tgt = await this.indexedDb.getImage(this.TARGET_KEY);
      if (tgt) this.targetImage.set(tgt);
      const res = await this.indexedDb.getImage(this.RESULT_KEY);
      if (res) {
        this.resultImage.set(res);
        this.success.set(true);
      }
    } catch (e) {
      console.debug('Failed to restore mimick pose state:', e);
    }
  }

  private async saveImageToIndexedDB(dataUrl: string, key: string) {
    try {
      const response = await fetch(dataUrl);
      const blob = await response.blob();
      await this.indexedDb.saveImage(key, blob);
    } catch (e) {
      console.debug('Failed to save image to IndexedDB:', e);
    }
  }

  private stripDataUrlPrefix(dataUrlOrBase64: string) {
    // If the input is a data URL, remove the prefix
    const idx = dataUrlOrBase64.indexOf('base64,');
    if (idx !== -1) return dataUrlOrBase64.substring(idx + 7);
    return dataUrlOrBase64;
  }

  async onSourceFileChange(event: Event) {
    const input = event.target as HTMLInputElement;
    if (!input.files || input.files.length === 0) return;
    const file = input.files[0];
    const dataUrl = await this.readFileAsDataUrl(file);
    this.sourceImage.set(dataUrl);
    await this.saveImageToIndexedDB(dataUrl, this.SOURCE_KEY);
    await this.indexedDb.saveState(this.STATE_KEY, { hasSource: true });
  }

  async onDragOver(event: DragEvent, which: 'source' | 'target') {
    event.preventDefault();
    this.dragOverStates[which].set(true);
  }

  async onDragLeave(event: DragEvent, which: 'source' | 'target') {
    event.preventDefault();
    this.dragOverStates[which].set(false);
  }

  async onDrop(event: DragEvent, which: 'source' | 'target') {
    event.preventDefault();
    this.dragOverStates[which].set(false);
    const items = event.dataTransfer?.files;
    if (!items || items.length === 0) return;
    const file = items[0];
    const dataUrl = await this.readFileAsDataUrl(file);
    if (which === 'source') {
      this.sourceImage.set(dataUrl);
      await this.saveImageToIndexedDB(dataUrl, this.SOURCE_KEY);
      await this.indexedDb.saveState(this.STATE_KEY, { hasSource: true });
    } else {
      this.targetImage.set(dataUrl);
      await this.saveImageToIndexedDB(dataUrl, this.TARGET_KEY);
      await this.indexedDb.saveState(this.STATE_KEY, { hasTarget: true });
    }
  }

  async onTargetFileChange(event: Event) {
    const input = event.target as HTMLInputElement;
    if (!input.files || input.files.length === 0) return;
    const file = input.files[0];
    const dataUrl = await this.readFileAsDataUrl(file);
    this.targetImage.set(dataUrl);
    await this.saveImageToIndexedDB(dataUrl, this.TARGET_KEY);
    await this.indexedDb.saveState(this.STATE_KEY, { hasTarget: true });
  }

  removeImage(which: 'source' | 'target') {
    if (which === 'source') {
      this.sourceImage.set(null);
      this.indexedDb.deleteImage(this.SOURCE_KEY);
      this.indexedDb.saveState(this.STATE_KEY, { hasSource: false });
    } else {
      this.targetImage.set(null);
      this.indexedDb.deleteImage(this.TARGET_KEY);
      this.indexedDb.saveState(this.STATE_KEY, { hasTarget: false });
    }
  }

  private readFileAsDataUrl(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = (err) => reject(err);
      reader.readAsDataURL(file);
    });
  }

  async generate() {
    if (!this.sourceImage() || !this.targetImage()) {
      this.error.set(true);
      this.errorMessage.set('Please provide both source and target images.');
      return;
    }

    this.loading.set(true);
    this.error.set(false);
    this.success.set(false);
    this.errorMessage.set('');

    try {
      const srcB64 = this.stripDataUrlPrefix(this.sourceImage()!);
      const tgtB64 = this.stripDataUrlPrefix(this.targetImage()!);
      const result = await this.aiService.mimickPose(srcB64, tgtB64);
      if (result) {
        const dataUrl = 'data:image/png;base64,' + result.replaceAll('\"', '');
        this.resultImage.set(dataUrl);
        this.success.set(true);
        await this.saveImageToIndexedDB(dataUrl, this.RESULT_KEY);
        await this.indexedDb.saveState(this.STATE_KEY, { hasResult: true, timestamp: Date.now() });
      } else {
        this.error.set(true);
        this.errorMessage.set('No image returned from the AI service.');
      }
    } catch (e: any) {
      console.error('Error in mimickPose generate:', e);
      this.error.set(true);
      // backend may return helpful message
      this.errorMessage.set(e?.message || 'Failed to generate image. Inappropriate or explicit images may be rejected.');
    } finally {
      this.loading.set(false);
    }
  }

  clear() {
    this.sourceImage.set(null);
    this.targetImage.set(null);
    this.resultImage.set(null);
    this.success.set(false);
    this.error.set(false);
    this.errorMessage.set('');
    this.indexedDb.deleteState(this.STATE_KEY);
    this.indexedDb.deleteImage(this.SOURCE_KEY);
    this.indexedDb.deleteImage(this.TARGET_KEY);
    this.indexedDb.deleteImage(this.RESULT_KEY);
  }

  downloadResult() {
    const dataUrl = this.resultImage();
    if (!dataUrl) return;
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = 'mimick-pose-result.png';
    document.body.appendChild(a);
    a.click();
    a.remove();
  }
}
