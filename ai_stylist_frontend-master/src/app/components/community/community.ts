import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { SubscriptionService, CommunityOutfit } from '../../services/subscription.service';

@Component({
  selector: 'app-community',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './community.html',
  styleUrls: ['./community.css']
})
export class Community implements OnInit {
  feed: CommunityOutfit[] = [];
  leaderboard: CommunityOutfit[] = [];
  activeTab: 'feed' | 'leaderboard' = 'feed';
  sort: 'recent' | 'likes' = 'recent';
  selectedOccasion = 'all';
  occasions = ['all','Business casual','Evening','Weekend','Sport','Beach','Formal','Wedding guest'];
  isLoading = false;
  loadingMore = false;
  page = 0;
  hasMore = true;
  contestMonth = '';

  // Publish modal
  showPublishModal = false;
  publishForm = { outfitName: '', occasion: 'Business casual', imageB64: '', report: '', mode: 'free', itemIds: [] as number[] };
  publishError = '';
  publishSuccess = false;
  publishLoading = false;

  // Expanded outfit
  expandedOutfit: CommunityOutfit | null = null;

  likeInProgress = new Set<number>();

  constructor(private subscriptionService: SubscriptionService) {}

  async ngOnInit() {
    const now = new Date();
    this.contestMonth = now.toLocaleString('default', { month: 'long', year: 'numeric' });
    await this.loadFeed(true);
    await this.loadLeaderboard();
  }

  async loadFeed(reset = false) {
    if (reset) { this.page = 0; this.feed = []; this.hasMore = true; }
    this.isLoading = reset;
    this.loadingMore = !reset;
    try {
      const results = await this.subscriptionService.getFeed(
        this.sort,
        this.selectedOccasion === 'all' ? undefined : this.selectedOccasion,
        this.page, 12
      );
      this.feed = reset ? results : [...this.feed, ...results];
      this.hasMore = results.length === 12;
      this.page++;
    } catch (e) {}
    this.isLoading = false;
    this.loadingMore = false;
  }

  async loadLeaderboard() {
    try { this.leaderboard = await this.subscriptionService.getLeaderboard(); } catch (e) {}
  }

  async setSort(s: 'recent' | 'likes') { this.sort = s; await this.loadFeed(true); }
  async setOccasion(o: string) { this.selectedOccasion = o; await this.loadFeed(true); }

  async toggleLike(outfit: CommunityOutfit) {
    if (this.likeInProgress.has(outfit.id)) return;
    this.likeInProgress.add(outfit.id);
    try {
      const res = await this.subscriptionService.toggleLike(outfit.id);
      outfit.likedByMe = res.liked;
      outfit.likes = res.likes;
      if (this.expandedOutfit?.id === outfit.id) {
        this.expandedOutfit.likedByMe = res.liked;
        this.expandedOutfit.likes = res.likes;
      }
    } catch (e) {}
    this.likeInProgress.delete(outfit.id);
  }

  async deleteOutfit(outfit: CommunityOutfit) {
    if (!confirm('Remove this outfit from the community?')) return;
    try {
      await this.subscriptionService.deleteOutfit(outfit.id);
      this.feed = this.feed.filter(o => o.id !== outfit.id);
      if (this.expandedOutfit?.id === outfit.id) this.expandedOutfit = null;
    } catch (e) {}
  }

  expand(outfit: CommunityOutfit) {
    this.expandedOutfit = outfit;
  }

  openBuyLink(url: string, itemId: number) {
    window.open(url, '_blank');
  }

  getTop3(): CommunityOutfit[] { return this.leaderboard.slice(0, 3); }
  getRest(): CommunityOutfit[] { return this.leaderboard.slice(3); }

  medalEmoji(i: number) { return ['🥇', '🥈', '🥉'][i] || '#' + (i + 1); }

  openPublishModal() {
    // Try to load last generated image from localStorage
    const lastImage = localStorage.getItem('lastGeneratedImage');
    const lastReport = localStorage.getItem('lastGeneratedReport');
    const lastOccasion = localStorage.getItem('lastGeneratedOccasion');
    if (lastImage && !this.publishForm.imageB64) {
      this.publishForm.imageB64 = lastImage;
      this.publishForm.report = lastReport || '';
      this.publishForm.occasion = lastOccasion || 'Business casual';
    }
    this.showPublishModal = true;
  }

  async publish() {
    if (!this.publishForm.outfitName.trim()) { this.publishError = 'Please name your outfit'; return; }
    if (!this.publishForm.imageB64) { this.publishError = 'No image found. Go to AI Stylist or Shop the Look, generate an outfit, then come back to publish.'; return; }
    this.publishLoading = true;
    this.publishError = '';
    try {
      await this.subscriptionService.publishOutfit(this.publishForm);
      this.publishSuccess = true;
      await this.loadFeed(true);
      setTimeout(() => { this.showPublishModal = false; this.publishSuccess = false; }, 2000);
    } catch (e: any) {
      this.publishError = e?.error?.error || e?.error || 'Failed to publish. Try again.';
    }
    this.publishLoading = false;
  }

  formatDate(ts: number) {
    const diff = Date.now() - ts;
    if (diff < 3600000) return Math.floor(diff / 60000) + 'm ago';
    if (diff < 86400000) return Math.floor(diff / 3600000) + 'h ago';
    return new Date(ts).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  }
}
