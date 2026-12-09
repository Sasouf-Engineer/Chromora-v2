import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../environments/currentEnvironment';
import { LanguageService } from './language.service';
import { inject } from '@angular/core';

export interface CatalogItem {
  id: number;
  name: string;
  category: 'TOP' | 'BOTTOM' | 'FOOTWEAR' | 'ACCESSORY';
  color?: string;
  price: number;
  buyUrl: string;
  imageUrl?: string;
  stockStatus: 'IN_STOCK' | 'LOW_STOCK' | 'OUT_OF_STOCK';
  active: boolean;
  brandId: number;
  brandName: string;
  brandLogoUrl?: string;
  timesFeatures: number;
  buyClicks: number;
}

export interface PartnerBrand {
  id: number;
  name: string;
  logoUrl?: string;
  website?: string;
  contactEmail: string;
  plan: 'STARTER' | 'PRO';
  status: 'PENDING' | 'ACTIVE' | 'SUSPENDED';
  itemCount: number;
  createdAt: number;
}

export interface SavedLook {
  id: number;
  occasion: string;
  mode: 'free' | 'shop';
  generatedImageB64: string;
  report: string;
  createdAt: number;
  items: CatalogItem[];
}

export interface ShopAiStylistResponse {
  image_b64: string;
  report: string;
  taggedItems: CatalogItem[];
}

@Injectable({ providedIn: 'root' })
export class CatalogService {
  private baseUrl = `${environment.apiBaseUrl}/api`;

  private ls = inject(LanguageService, { optional: true });
  constructor(private http: HttpClient) {}

  private getAuthHeaders(): HttpHeaders {
    const token = localStorage.getItem('accessToken') || sessionStorage.getItem('accessToken');
    return new HttpHeaders({ 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' });
  }

  // Public
  async getActiveBrands(): Promise<PartnerBrand[]> {
    return firstValueFrom(this.http.get<PartnerBrand[]>(`${this.baseUrl}/catalog/brands`));
  }

  async getActiveItems(): Promise<CatalogItem[]> {
    return firstValueFrom(this.http.get<CatalogItem[]>(`${this.baseUrl}/catalog/items`));
  }

  async recordClick(itemId: number): Promise<void> {
    await firstValueFrom(this.http.post(`${this.baseUrl}/catalog/items/click`, { itemId }));
  }

  // Shop AI stylist — used for both "shop" (Shop Brands) and "complete" (Complete My Look) modes.
  // Item data in the response always comes from our own catalog DB, never guessed by the AI.
  async shopAiStylist(image_b64: string, occasion: string, brandId?: number, imageGen = false, mode: 'shop' | 'complete' = 'shop'): Promise<ShopAiStylistResponse> {
    const lang = this.ls?.language() || 'en';
    const langSuffix = this.ls?.getAiLanguagePrompt() || '';
    const payload: any = { image_b64, occasion: occasion + langSuffix, shopMode: true, language: lang, imageGen, mode };
    if (brandId) payload.brandId = brandId;
    return firstValueFrom(this.http.post<ShopAiStylistResponse>(
      `${this.baseUrl}/ai/ai-stylist/shop`, payload,
      { headers: this.getAuthHeaders() }
    ));
  }

  // Saved looks
  async saveLook(look: { occasion: string; mode: string; generatedImageB64: string; report: string; itemIds: number[] }) {
    return firstValueFrom(this.http.post(`${this.baseUrl}/catalog/looks`, look, { headers: this.getAuthHeaders() }));
  }

  async getSavedLooks(): Promise<SavedLook[]> {
    return firstValueFrom(this.http.get<SavedLook[]>(`${this.baseUrl}/catalog/looks`, { headers: this.getAuthHeaders() }));
  }

  async deleteLook(id: number): Promise<void> {
    await firstValueFrom(this.http.delete(`${this.baseUrl}/catalog/looks/${id}`, { headers: this.getAuthHeaders() }));
  }

  // Admin
  async adminGetStats() {
    return firstValueFrom(this.http.get(`${this.baseUrl}/admin/catalog/stats`, { headers: this.getAuthHeaders() }));
  }

  async adminGetBrands(): Promise<PartnerBrand[]> {
    return firstValueFrom(this.http.get<PartnerBrand[]>(`${this.baseUrl}/admin/catalog/brands`, { headers: this.getAuthHeaders() }));
  }

  async adminCreateBrand(brand: any) {
    return firstValueFrom(this.http.post(`${this.baseUrl}/admin/catalog/brands`, brand, { headers: this.getAuthHeaders() }));
  }

  async adminUpdateBrand(id: number, brand: any) {
    return firstValueFrom(this.http.put(`${this.baseUrl}/admin/catalog/brands/${id}`, brand, { headers: this.getAuthHeaders() }));
  }

  async adminDeleteBrand(id: number) {
    return firstValueFrom(this.http.delete(`${this.baseUrl}/admin/catalog/brands/${id}`, { headers: this.getAuthHeaders() }));
  }

  async adminGetItems(brandId?: number): Promise<CatalogItem[]> {
    const url = brandId
      ? `${this.baseUrl}/admin/catalog/brands/${brandId}/items`
      : `${this.baseUrl}/admin/catalog/items`;
    return firstValueFrom(this.http.get<CatalogItem[]>(url, { headers: this.getAuthHeaders() }));
  }

  async adminCreateItem(item: any) {
    return firstValueFrom(this.http.post(`${this.baseUrl}/admin/catalog/items`, item, { headers: this.getAuthHeaders() }));
  }

  async adminUpdateItem(id: number, item: any) {
    return firstValueFrom(this.http.put(`${this.baseUrl}/admin/catalog/items/${id}`, item, { headers: this.getAuthHeaders() }));
  }

  async adminDeleteItem(id: number) {
    return firstValueFrom(this.http.delete(`${this.baseUrl}/admin/catalog/items/${id}`, { headers: this.getAuthHeaders() }));
  }

  // Brand portal
  async brandLogin(contactEmail: string, password: string) {
    return firstValueFrom(this.http.post<any>(`${this.baseUrl}/brand-portal/login`, { contactEmail, password }));
  }

  async brandGetDashboard(brandToken: string) {
    const headers = new HttpHeaders({ 'Authorization': `Bearer ${brandToken}` });
    return firstValueFrom(this.http.get<any>(`${this.baseUrl}/brand-portal/dashboard`, { headers }));
  }

  async brandGetItems(brandToken: string): Promise<CatalogItem[]> {
    const headers = new HttpHeaders({ 'Authorization': `Bearer ${brandToken}` });
    return firstValueFrom(this.http.get<CatalogItem[]>(`${this.baseUrl}/brand-portal/items`, { headers }));
  }

  async brandAddItem(brandToken: string, item: any) {
    const headers = new HttpHeaders({ 'Authorization': `Bearer ${brandToken}`, 'Content-Type': 'application/json' });
    return firstValueFrom(this.http.post(`${this.baseUrl}/brand-portal/items`, item, { headers }));
  }

  async brandUpdateItem(brandToken: string, id: number, item: any) {
    const headers = new HttpHeaders({ 'Authorization': `Bearer ${brandToken}`, 'Content-Type': 'application/json' });
    return firstValueFrom(this.http.put(`${this.baseUrl}/brand-portal/items/${id}`, item, { headers }));
  }

  async brandDeleteItem(brandToken: string, id: number) {
    const headers = new HttpHeaders({ 'Authorization': `Bearer ${brandToken}` });
    return firstValueFrom(this.http.delete(`${this.baseUrl}/brand-portal/items/${id}`, { headers }));
  }
}
