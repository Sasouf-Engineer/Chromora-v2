import { Component, OnInit, OnDestroy, signal, ViewChild, HostListener } from '@angular/core';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { RateOutfit } from '../rate-outfit/rate-outfit';
import { ColorHarmonyComponent } from '../color-harmony/color-harmony';
import { VirtualTryOnComponent } from '../virtual-try-on/virtual-try-on';
import { AiStylist } from '../ai-stylist/ai-stylist';
import { GenerateModel } from '../generate-model/generate-model';
import { MimickPose } from '../mimick-pose/mimick-pose';
import { StickmanCanvas } from '../stickman-canvas/stickman-canvas';
import { ShopTheLook } from '../shop-the-look/shop-the-look';
import { Wardrobe } from '../wardrobe/wardrobe';
import { SavedLooks } from '../saved-looks/saved-looks';
import { AdminPanel } from '../admin-panel/admin-panel';
import { Community } from '../community/community';
import { Pricing } from '../pricing/pricing';
import { StyleDna } from '../style-dna/style-dna';
import { ToastComponent } from '../toast/toast';
import { UsageMeter } from '../usage-meter/usage-meter';
import { LanguageSelector } from '../language-selector/language-selector';
import { Authservice } from '../../services/authservice';
import { SubscriptionService, PlanInfo } from '../../services/subscription.service';
import { LanguageService } from '../../services/language.service';
import { ToastService } from '../../services/toast.service';

@Component({
  selector: 'app-homepage',
  standalone: true,
  imports: [
    CommonModule,
    RateOutfit, ColorHarmonyComponent, VirtualTryOnComponent,
    AiStylist, GenerateModel, MimickPose, StickmanCanvas,
    ShopTheLook, Wardrobe, SavedLooks, AdminPanel, Community, Pricing,
    StyleDna, ToastComponent, UsageMeter, LanguageSelector
  ],
  templateUrl: './homepage.html',
  styleUrl: './homepage.css'
})
export class Homepage implements OnInit, OnDestroy {
  activeTab = 'shop-the-look';
  showPricing = false;
  showStyleDna = false;
  currentUser = signal<Record<string, any> | null>(null);
  isLoadingUser = signal<boolean>(true);
  isLoggingOut = signal<boolean>(false);
  planInfo: PlanInfo | null = null;

  tabs = [
    { id: 'shop-the-look',  label: 'Shop the Look',  shortLabel: 'Shop',    icon: '🛍️', free: true  },
    { id: 'closet-remix',   label: 'Closet Remix',   shortLabel: 'Closet',  icon: '🗄️', free: true  },
    { id: 'rate-outfit',    label: 'Rate Outfit',     shortLabel: 'Rate',    icon: '⭐', free: true  },
    { id: 'color-harmony',  label: 'Color Harmony',   shortLabel: 'Colors',  icon: '🎨', free: true  },
    { id: 'ai-stylist',     label: 'AI Stylist',      shortLabel: 'Stylist', icon: '✨', free: false },
    { id: 'virtual-try-on', label: 'Virtual Try-On',  shortLabel: 'Try-On',  icon: '👗', free: false },
    { id: 'generate-model', label: 'Generate Model',  shortLabel: 'Model',   icon: '🤖', free: false },
    { id: 'mimick-pose',    label: 'Mimick Pose',     shortLabel: 'Pose',    icon: '🕺', free: false },
    { id: 'saved-looks',    label: 'Saved Looks',     shortLabel: 'Saved',   icon: '💾', free: true  },
    { id: 'community',      label: 'Community',       shortLabel: 'Feed',    icon: '🌟', free: true  },
    { id: 'admin',          label: 'Admin',           shortLabel: 'Admin',   icon: '⚙️', free: true, adminOnly: true },
  ];

  @ViewChild(RateOutfit) rateOutfitComp?: RateOutfit;
  @ViewChild(ColorHarmonyComponent) colorHarmonyComp?: ColorHarmonyComponent;
  @ViewChild(VirtualTryOnComponent) virtualTryOnComp?: VirtualTryOnComponent;
  @ViewChild(AiStylist) aiStylistComp?: AiStylist;
  @ViewChild(GenerateModel) generateModelComp?: GenerateModel;

  constructor(
    private authService: Authservice,
    private subscriptionService: SubscriptionService,
    private toastService: ToastService,
    private router: Router,
    public ls: LanguageService
  ) {
    const saved = localStorage.getItem('homepage_active_tab');
    if (saved) this.activeTab = saved;
  }

  async ngOnInit() {
    await this.loadCurrentUser();
    await this.loadPlan();
  }

  ngOnDestroy() {}

  @HostListener('window:beforeunload', ['$event'])
  handleBeforeUnload(event: BeforeUnloadEvent) {
    if (this.isAnyComponentLoading()) {
      event.preventDefault();
      event.returnValue = '';
    }
  }

  async loadCurrentUser() {
    try {
      this.isLoadingUser.set(true);
      const user = await this.authService.getCurrentUser();
      if (user) this.currentUser.set(user as Record<string, any>);
    } catch (e) {}
    finally { this.isLoadingUser.set(false); }
  }

  async loadPlan() {
    try {
      this.planInfo = await this.subscriptionService.getMyPlan();
      // Show Style DNA quiz if not completed yet (with 1s delay for smooth UX)
      if (this.planInfo && !this.planInfo.styleDnaCompleted) {
        setTimeout(() => { this.showStyleDna = true; }, 1200);
      }
    } catch (e) {}
  }

  async logout() {
    try {
      this.isLoggingOut.set(true);
      await this.authService.logout();
    } catch (e) {}
    finally { this.router.navigate(['/']); }
  }

  setActiveTab(tab: string) {
    if (this.isAnyComponentLoading()) {
      if (!confirm('A request is in progress. Switch tabs anyway?')) return;
    }
    this.activeTab = tab;
    localStorage.setItem('homepage_active_tab', tab);
  }

  get isAdmin(): boolean {
    return this.currentUser()?.['role'] === 'ADMIN';
  }

  get visibleTabs() {
    return this.tabs.filter(t => !t['adminOnly'] || this.isAdmin);
  }

  onStyleDnaCompleted(dna: string) {
    this.showStyleDna = false;
    if (this.planInfo) (this.planInfo as any).styleDnaCompleted = true;
    this.toastService.success('Style DNA saved! ✨');
  }

  onStyleDnaSkipped() { this.showStyleDna = false; }

  getUserDisplayName(): string {
    const u = this.currentUser();
    return (u?.['username'] || u?.['email'] || 'User') as string;
  }

  private isAnyComponentLoading(): boolean {
    if (this.activeTab === 'rate-outfit' && this.rateOutfitComp?.isAnalyzing()) return true;
    if (this.activeTab === 'color-harmony' && this.colorHarmonyComp?.isAnalyzing()) return true;
    if (this.activeTab === 'virtual-try-on' && this.virtualTryOnComp?.isGenerating()) return true;
    if (this.activeTab === 'ai-stylist' && this.aiStylistComp?.loading()) return true;
    if (this.activeTab === 'generate-model' && this.generateModelComp?.loading()) return true;
    return false;
  }
}
