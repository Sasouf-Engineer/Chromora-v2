import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../environments/currentEnvironment';

// "Closet Remix" — same structured idea as Shop the Look, but the eligible items are the
// user's OWN wardrobe (extracted from their own photos) instead of a brand catalog.

export interface WardrobeItem {
  id: number;
  category: 'TOP' | 'BOTTOM' | 'DRESS' | 'OUTERWEAR' | 'FOOTWEAR' | 'ACCESSORY';
  name: string;
  description?: string;
  colorHex?: string;
  imageB64: string;
  createdAt: number;
}

export interface ExtractResponse {
  items: WardrobeItem[];
  truncated: boolean;
}

export interface ComposeResponse {
  image_b64: string;
  report: string;
  selectedItems: WardrobeItem[];
}

@Injectable({ providedIn: 'root' })
export class WardrobeService {
  private baseUrl = `${environment.apiBaseUrl}/api/wardrobe`;

  constructor(private http: HttpClient) {}

  // Uploads a photo of the user wearing clothes; each garment detected is cropped from the
  // real photo and saved straight into their wardrobe.
  async extract(imageB64: string, language?: string): Promise<ExtractResponse> {
    return firstValueFrom(this.http.post<ExtractResponse>(`${this.baseUrl}/extract`, {
      image_b64: imageB64, language
    }));
  }

  async getItems(): Promise<WardrobeItem[]> {
    return firstValueFrom(this.http.get<WardrobeItem[]>(`${this.baseUrl}/items`));
  }

  async deleteItem(id: number): Promise<void> {
    await firstValueFrom(this.http.delete(`${this.baseUrl}/items/${id}`));
  }

  // Picks the best outfit from the user's own wardrobe for the given occasion, and (optionally)
  // renders the person wearing exactly those real wardrobe items.
  async compose(imageB64: string, occasion: string, imageGen: boolean, language?: string): Promise<ComposeResponse> {
    return firstValueFrom(this.http.post<ComposeResponse>(`${this.baseUrl}/compose`, {
      image_b64: imageB64, occasion, imageGen, language
    }));
  }
}
