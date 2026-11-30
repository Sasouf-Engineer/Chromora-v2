import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../environments/currentEnvironment';

export interface PlanInfo {
  plan: 'FREE' | 'STYLE_PLUS' | 'PRO' | 'PAYG';
  planExpiresAt: number | null;
  credits: number;
  styleDnaCompleted: boolean;
  styleDna: string;
  colorHarmony:  { used: number; limit: number; unlimited: boolean; remaining: number; enabled: boolean };
  rateOutfit:    { used: number; limit: number; unlimited: boolean; remaining: number; enabled: boolean };
  shopCard:      { used: number; limit: number; unlimited: boolean; remaining: number; enabled: boolean };
  shopImage:     { used: number; limit: number; unlimited: boolean; remaining: number; enabled: boolean };
  aiStylist:     { used: number; limit: number; unlimited: boolean; remaining: number; enabled: boolean };
  tryOn:         { used: number; limit: number; unlimited: boolean; remaining: number; enabled: boolean };
  generateModel: { used: number; limit: number; unlimited: boolean; remaining: number; enabled: boolean };
  savedLooksLimit: number;
  monthlyPublishes: { used: number; limit: number; enabled: boolean };
  canEnterContest: boolean;
}

export interface CommunityOutfit {
  id: number;
  outfitName: string;
  occasion: string;
  mode: string;
  imageB64: string;
  report: string;
  likes: number;
  createdAt: number;
  contestMonth: string;
  username: string;
  userId: number;
  isOwner: boolean;
  likedByMe: boolean;
  items: any[];
}

@Injectable({ providedIn: 'root' })
export class SubscriptionService {
  private base = environment.apiBaseUrl;

  constructor(private http: HttpClient) {}

  private headers(): HttpHeaders {
    const token = localStorage.getItem('accessToken') || sessionStorage.getItem('accessToken');
    return new HttpHeaders({ Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' });
  }

  async getMyPlan(): Promise<PlanInfo> {
    return firstValueFrom(this.http.get<PlanInfo>(`${this.base}/subscription/my-plan`, { headers: this.headers() }));
  }

  async saveStyleDna(styleDna: string): Promise<any> {
    return firstValueFrom(this.http.post(`${this.base}/subscription/style-dna`, { styleDna }, { headers: this.headers() }));
  }

  async toggleWishlist(itemId: number): Promise<{ wishlisted: boolean; wishlistCount: number }> {
    return firstValueFrom(this.http.post<any>(`${this.base}/subscription/wishlist/${itemId}`, {}, { headers: this.headers() }));
  }

  async getWishlist(): Promise<{ itemIds: number[] }> {
    return firstValueFrom(this.http.get<any>(`${this.base}/subscription/wishlist`, { headers: this.headers() }));
  }

  async getCreditPacks(): Promise<any> {
    return firstValueFrom(this.http.get(`${this.base}/subscription/credit-packs`));
  }

  async checkout(type: 'plan' | 'credits', value: string): Promise<any> {
    return firstValueFrom(this.http.post(`${this.base}/subscription/checkout`, { type, value }, { headers: this.headers() }));
  }

  // Community
  async getFeed(sort = 'recent', occasion?: string, page = 0, size = 12): Promise<CommunityOutfit[]> {
    let url = `${this.base}/community/feed?sort=${sort}&page=${page}&size=${size}`;
    if (occasion && occasion !== 'all') url += `&occasion=${encodeURIComponent(occasion)}`;
    const token = localStorage.getItem('accessToken') || sessionStorage.getItem('accessToken');
    const options = token ? { headers: this.headers() } : {};
    return firstValueFrom(this.http.get<CommunityOutfit[]>(url, options));
  }

  async getLeaderboard(): Promise<CommunityOutfit[]> {
    return firstValueFrom(this.http.get<CommunityOutfit[]>(`${this.base}/community/leaderboard`));
  }

  async publishOutfit(data: { outfitName: string; occasion: string; mode: string; imageB64: string; report: string; itemIds: number[] }): Promise<any> {
    return firstValueFrom(this.http.post(`${this.base}/community/publish`, data, { headers: this.headers() }));
  }

  async toggleLike(outfitId: number): Promise<{ liked: boolean; likes: number }> {
    return firstValueFrom(this.http.post<any>(`${this.base}/community/${outfitId}/like`, {}, { headers: this.headers() }));
  }

  async deleteOutfit(outfitId: number): Promise<void> {
    await firstValueFrom(this.http.delete(`${this.base}/community/${outfitId}`, { headers: this.headers() }));
  }

  async submitRating(stars: number, occasion: string, styleKeywords: string, mode: string): Promise<any> {
    return firstValueFrom(this.http.post(`${this.base}/community/rate`,
      { stars, occasion, styleKeywords, mode }, { headers: this.headers() }));
  }

  async adminAssignPlan(userId: number, plan: string, durationDays?: number): Promise<any> {
    return firstValueFrom(this.http.post(`${this.base}/subscription/admin/assign-plan`,
      { userId, plan, durationDays }, { headers: this.headers() }));
  }

  async getTrendReport(): Promise<any> {
    return firstValueFrom(this.http.get(`${this.base}/community/trend-report`, { headers: this.headers() }));
  }
}
