import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AiService } from '../../services/ai-service';
import { IndexedDbService } from '../../services/indexed-db.service';

@Component({
  selector: 'app-generate-model',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './generate-model.html',
  styleUrl: './generate-model.css'
})
export class GenerateModel implements OnInit {
  private readonly STATE_KEY = 'generate_model_state';
  private readonly IMAGE_KEY = 'generate_model_image';

  aiService = inject(AiService);
  indexedDb = inject(IndexedDbService);

  // Form fields
  gender = signal<string>('male');
  skinColor = signal<string>('light');
  hairColor = signal<string>('#8B4513');
  ageGroup: string = 'child'; // Default to child for ethical reasons
  upperWear = signal<boolean>(false);
  lowerWear = signal<boolean>(false);
  footwear = signal<boolean>(false);
  accessories = signal<boolean>(false);
  
  // Color palette (0-3 colors) - start empty, let user add
  colorPalette = signal<string[]>([]);
  
  // Text fields
  outfitStyle = signal<string>('');
  backgroundStyle = signal<string>('');

  // Skin color options
  skinColorOptions = [
    { value: 'very-light', label: 'Very Light', hex: '#FFE4C4' },
    { value: 'light', label: 'Light', hex: '#F5DEB3' },
    { value: 'light-medium', label: 'Light Medium', hex: '#E3BC9A' },
    { value: 'medium', label: 'Medium', hex: '#D2A679' },
    { value: 'medium-dark', label: 'Medium Dark', hex: '#C68642' },
    { value: 'dark', label: 'Dark', hex: '#8D5524' },
    { value: 'very-dark', label: 'Very Dark', hex: '#5C4033' },
    { value: 'deep', label: 'Deep', hex: '#3D2B1F' }
  ];

  // Age group options
  ageGroupOptions = [
    { value: 'child', label: 'Child (5-12)' },
    { value: 'teen', label: 'Teen (13-19)' },
    { value: 'young-adult', label: 'Young Adult (20-35)' },
    { value: 'adult', label: 'Adult (36-55)' },
    { value: 'senior', label: 'Senior (55+)' }
  ];

  // UI state
  loading = signal<boolean>(false);
  success = signal<boolean>(false);
  error = signal<boolean>(false);
  errorMessage = signal<string>('');
  generatedImage = signal<string | null>(null);

  ngOnInit() {
    this.restoreState();
  }

  private async restoreState() {
    try {
      const state = await this.indexedDb.getState(this.STATE_KEY);
      
      // Only restore from IndexedDB if state exists
      if (state && Object.keys(state).length > 0) {
        console.log('Restoring state from IndexedDB:', state);
        
        if (state.gender) this.gender.set(state.gender);
        if (state.skinColor) this.skinColor.set(state.skinColor);
        if (state.hairColor) this.hairColor.set(state.hairColor);
        
        // Restore ageGroup from saved state (dropdown is king)
        if (state.ageGroup) {
          this.ageGroup = state.ageGroup;
          console.log('Restored age group from IndexedDB:', this.ageGroup);
        } else {
          console.log('No age group in saved state, using default:', this.ageGroup);
        }
        
        if (typeof state.upperWear === 'boolean') this.upperWear.set(state.upperWear);
        if (typeof state.lowerWear === 'boolean') this.lowerWear.set(state.lowerWear);
        if (typeof state.footwear === 'boolean') this.footwear.set(state.footwear);
        if (typeof state.accessories === 'boolean') this.accessories.set(state.accessories);
        if (Array.isArray(state.colorPalette)) this.colorPalette.set(state.colorPalette);
        if (state.outfitStyle) this.outfitStyle.set(state.outfitStyle);
        if (state.backgroundStyle) this.backgroundStyle.set(state.backgroundStyle);
      } else {
        console.log('IndexedDB is empty (first time use), using defaults. Age group:', this.ageGroup);
      }
      
      // Restore generated image from IndexedDB
      await this.restoreGeneratedImageFromIndexedDB();
    } catch (error) {
      console.debug('Error restoring state (will use defaults):', error);
    }
  }

  private async saveState() {
    try {
      const state = {
        gender: this.gender(),
        skinColor: this.skinColor(),
        hairColor: this.hairColor(),
        ageGroup: this.ageGroup,
        upperWear: this.upperWear(),
        lowerWear: this.lowerWear(),
        footwear: this.footwear(),
        accessories: this.accessories(),
        colorPalette: this.colorPalette(),
        outfitStyle: this.outfitStyle(),
        backgroundStyle: this.backgroundStyle()
      };
      await this.indexedDb.saveState(this.STATE_KEY, state);
    } catch (error) {
      console.debug('Failed to save state:', error);
    }
  }

  updateGender(value: string) {
    this.gender.set(value);
    this.saveState();
  }

  updateSkinColor(event: Event) {
    const select = event.target as HTMLSelectElement;
    this.skinColor.set(select.value);
    this.saveState();
  }

  updateHairColor(event: Event) {
    const input = event.target as HTMLInputElement;
    this.hairColor.set(input.value);
    this.saveState();
  }

  updateAgeGroup(event: Event) {
    const select = event.target as HTMLSelectElement;
    this.ageGroup = select.value;
    this.saveState();
  }

  onAgeGroupChange(event: Event) {
    const select = event.target as HTMLSelectElement;
    this.ageGroup = select.value;
    console.log('Age group changed to:', this.ageGroup);
    this.saveState();
  }

  toggleUpperWear() {
    this.upperWear.set(!this.upperWear());
    this.saveState();
  }

  toggleLowerWear() {
    this.lowerWear.set(!this.lowerWear());
    this.saveState();
  }

  toggleFootwear() {
    this.footwear.set(!this.footwear());
    this.saveState();
  }

  toggleAccessories() {
    this.accessories.set(!this.accessories());
    this.saveState();
  }

  updateColor(index: number, event: Event) {
    const input = event.target as HTMLInputElement;
    const colors = [...this.colorPalette()];
    colors[index] = input.value;
    this.colorPalette.set(colors);
    this.saveState();
  }

  addColor() {
    // Max 3 colors allowed
    if (this.colorPalette().length < 3) {
      const colors = [...this.colorPalette(), '#000000'];
      this.colorPalette.set(colors);
      this.saveState();
    }
  }

  removeColor(index: number) {
    const colors = this.colorPalette().filter((_, i) => i !== index);
    this.colorPalette.set(colors);
    this.saveState();
  }

  updateOutfitStyle(event: Event) {
    const input = event.target as HTMLInputElement;
    this.outfitStyle.set(input.value);
    this.saveState();
  }

  updateBackgroundStyle(event: Event) {
    const input = event.target as HTMLInputElement;
    this.backgroundStyle.set(input.value);
    this.saveState();
  }

  getSelectedSkinColor(): string {
    const selected = this.skinColorOptions.find(o => o.value === this.skinColor());
    return selected?.hex || '#F5DEB3';
  }

  private async saveGeneratedImageToIndexedDB(dataUrl: string) {
    try {
      // Convert data URL to blob
      const response = await fetch(dataUrl);
      const blob = await response.blob();
      await this.indexedDb.saveImage(this.IMAGE_KEY, blob);
    } catch (error) {
      console.debug('Failed to save generated image to IndexedDB:', error);
    }
  }

  private async restoreGeneratedImageFromIndexedDB() {
    try {
      const dataUrl = await this.indexedDb.getImage(this.IMAGE_KEY);
      if (dataUrl) {
        this.generatedImage.set(dataUrl);
        this.success.set(true);
      }
    } catch (error) {
      console.debug('Failed to restore generated image from IndexedDB:', error);
    }
  }

  async generateModel() {
    // Ethical constraint: If age group is child or teen, BOTH upper wear AND lower wear must be selected
    console.log('Generate model called - Age group:', this.ageGroup, 'Upper:', this.upperWear(), 'Lower:', this.lowerWear());
    if ((this.ageGroup === 'child' || this.ageGroup === 'teen') && 
        (!this.upperWear() || !this.lowerWear())) {
      // Show alert to inform user
      alert('For ethical reasons, child and teen models must have BOTH upper wear AND lower wear selected.');
      return;
    }

    this.loading.set(true);
    this.error.set(false);
    this.success.set(false);
    this.errorMessage.set('');

    try {
      console.log("Generating model with parameters:", {
        gender: this.gender(),
        skin_color: this.skinColor(), 
        hair_color: this.hairColor(),
        age_group: this.ageGroup,
        upper_wear: this.upperWear(),
        lower_wear: this.lowerWear(),
        footwear: this.footwear(),
        accessories: this.accessories(),
        outfit_style: this.outfitStyle(),
        background_style: this.backgroundStyle(),
        outfit_color_palette: this.colorPalette()
      }
      )
      const result = await this.aiService.generateModelByImagen(
        this.gender(),
        this.skinColor(),
        this.hairColor(),
        this.ageGroup,
        this.upperWear(),
        this.lowerWear(),
        this.footwear(),
        this.accessories(),
        this.outfitStyle() || undefined,
        this.backgroundStyle() || undefined,
        this.colorPalette()
      );

      if (result) {
        this.generatedImage.set('data:image/jpeg;base64,' + result);
        this.success.set(true);
        await this.saveState();
        
        // Save image to IndexedDB for persistence
  // Save the same data URL we're displaying (JPEG) to IndexedDB
  await this.saveGeneratedImageToIndexedDB(this.generatedImage()!);
      } else {
        this.error.set(true);
        this.errorMessage.set('No image was generated. Please try again.');
      }
    } catch (e) {
      console.error('Error generating model:', e);
      this.error.set(true);
      this.errorMessage.set('Failed to generate model. Please try again.');
    } finally {
      this.loading.set(false);
    }
  }

  clear() {
    this.gender.set('male');
    this.skinColor.set('light');
    this.hairColor.set('#8B4513');
    this.ageGroup = 'child'; // Reset to child (default)
    this.upperWear.set(false);
    this.lowerWear.set(false);
    this.footwear.set(false);
    this.accessories.set(false);
    this.colorPalette.set(['#000000', '#FFFFFF', '#8B5CF6']);
    this.outfitStyle.set('');
    this.backgroundStyle.set('');
    this.generatedImage.set(null);
    this.success.set(false);
    this.error.set(false);
    this.errorMessage.set('');
    
    this.indexedDb.deleteState(this.STATE_KEY);
    this.indexedDb.deleteImage(this.IMAGE_KEY);
  }

  downloadImage() {
    const dataUrl = this.generatedImage();
    if (!dataUrl) return;
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = 'generated-model.jpg';
    document.body.appendChild(a);
    a.click();
    a.remove();
  }
}
