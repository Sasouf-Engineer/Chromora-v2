import { AfterViewInit, Component, ElementRef, NgZone, OnDestroy, QueryList, ViewChild, ViewChildren, ViewEncapsulation, computed, inject, output } from '@angular/core';
import { LanguageService } from '../../services/language.service';
import { LandingPrefsService } from '../../services/landing-prefs.service';
import { AppIcon } from '../landing-ui/app-icon';
import { tx } from '../landing-ui/tx';

interface FloatingTool {
  id: string; number: string; icon: string;
  desktopX: number; desktopY: number; mobileX: number; mobileY: number;
  speedY: number; speedX: number; zDepth: number; baseTilt: number; floatDuration: number;
}

const TOOLS: FloatingTool[] = [
  { id: 'shop_the_look',  number: '01', icon: 'shopping-bag', desktopX: 3,  desktopY: 10, mobileX: 3,  mobileY: 4,  speedY: 1.35, speedX: -0.4, zDepth: 25, baseTilt: -3,   floatDuration: 4.5 },
  { id: 'virtual_tryon',  number: '02', icon: 'layers',       desktopX: 27, desktopY: 5,  mobileX: 48, mobileY: 4,  speedY: 0.85, speedX: 0.1,  zDepth: 40, baseTilt: 2.5,  floatDuration: 5.2 },
  { id: 'generate_model', number: '03', icon: 'user-plus',    desktopX: 52, desktopY: 12, mobileX: 3,  mobileY: 28, speedY: 1.25, speedX: -0.2, zDepth: 35, baseTilt: -2.5, floatDuration: 4.9 },
  { id: 'ai_stylist',     number: '04', icon: 'sparkles',     desktopX: 77, desktopY: 8,  mobileX: 48, mobileY: 28, speedY: 1.5,  speedX: 0.5,  zDepth: 15, baseTilt: -2,   floatDuration: 4.8 },
  { id: 'mimic_pose',     number: '05', icon: 'camera',       desktopX: 6,  desktopY: 66, mobileX: 3,  mobileY: 54, speedY: 1.1,  speedX: -0.3, zDepth: 30, baseTilt: 3,    floatDuration: 5.6 },
  { id: 'color_harmony',  number: '06', icon: 'palette',      desktopX: 37, desktopY: 72, mobileX: 48, mobileY: 54, speedY: 1.6,  speedX: 0.2,  zDepth: 45, baseTilt: -3.5, floatDuration: 5.0 },
  { id: 'complete_look',  number: '07', icon: 'eye',          desktopX: 72, desktopY: 66, mobileX: 25, mobileY: 78, speedY: 0.95, speedX: 0.45, zDepth: 20, baseTilt: 2,    floatDuration: 6.0 },
];

/**
 * 3D floating tool capsules with scroll-driven parallax.
 *
 * Perf note: the app runs zoneless and this animates every frame, so the per-frame
 * physics writes straight to element styles from a requestAnimationFrame loop
 * (no signals / no change detection per frame). Only static layout is in the template.
 */
@Component({
  selector: 'app-landing-floating-tools',
  standalone: true,
  imports: [AppIcon],
  encapsulation: ViewEncapsulation.None,
  templateUrl: './landing-floating-tools.html',
})
export class LandingFloatingTools implements AfterViewInit, OnDestroy {
  private ls = inject(LanguageService);
  private zone = inject(NgZone);
  prefs = inject(LandingPrefsService);

  /** Emitted when a capsule is clicked (page scrolls to the services section). */
  selectTool = output<string>();

  lang = this.ls.language;
  isRtl = computed(() => this.lang() === 'ar');
  isLight = computed(() => this.prefs.theme() === 'light');
  tools = TOOLS;

  @ViewChild('container', { static: true }) containerRef!: ElementRef<HTMLDivElement>;
  @ViewChild('bgLayer', { static: true }) bgLayer!: ElementRef<HTMLDivElement>;
  @ViewChild('crossRot', { static: true }) crossRot!: ElementRef<HTMLElement>;
  @ViewChildren('toolEl') toolEls!: QueryList<ElementRef<HTMLDivElement>>;
  @ViewChildren('shellEl') shellEls!: QueryList<ElementRef<HTMLDivElement>>;

  private raf = 0;
  private isMobile = false;
  private lastScrollY = 0;
  private velocity = 0;
  private currentProgress = 0.5;
  private targetProgress = 0.5;
  private mouse = { x: 0, y: 0, sx: 0, sy: 0 };
  private hover = new Map<number, { x: number; y: number; on: boolean }>();
  private cleanups: (() => void)[] = [];

  toolName(id: string): string {
    const l = this.lang();
    switch (id) {
      case 'shop_the_look':  return tx(l, 'Shop the Look', 'Shop the Look', 'تسوق الإطلالة');
      case 'virtual_tryon':  return tx(l, 'Virtual Try-On', 'Virtual Try-On', 'القياس الافتراضي');
      case 'generate_model': return tx(l, 'Generate Model', 'Générer un Mannequin', 'توليد عارض أزياء');
      case 'ai_stylist':     return tx(l, 'AI Stylist', 'AI Stylist', 'المنسق الشخصي');
      case 'mimic_pose':     return tx(l, 'Mimic Pose', 'Mimic Pose', 'محاكاة الوضعيات');
      case 'color_harmony':  return tx(l, 'Color Harmony', 'Color Harmony', 'التناغم اللوني');
      default:               return tx(l, 'Complete My Look', 'Complete My Look', 'استكمال الإطلالة');
    }
  }

  floatAnim(t: FloatingTool): string {
    return `lv3-tool-float-${(t.id.length % 3) + 1} ${t.floatDuration}s ease-in-out infinite`;
  }

  click(id: string) {
    this.selectTool.emit(id);
    document.getElementById('services')?.scrollIntoView({ behavior: 'smooth' });
  }

  ngAfterViewInit() {
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    this.zone.runOutsideAngular(() => {
      const onResize = () => { this.isMobile = window.innerWidth < 768; this.measure(); };
      const onScroll = () => this.measure(true);
      window.addEventListener('resize', onResize, { passive: true });
      window.addEventListener('scroll', onScroll, { passive: true });
      this.cleanups.push(() => window.removeEventListener('resize', onResize), () => window.removeEventListener('scroll', onScroll));
      this.isMobile = window.innerWidth < 768;
      this.lastScrollY = window.scrollY;
      this.measure();

      if (reduced) { this.currentProgress = this.targetProgress; this.render(); return; }
      const tick = () => { this.step(); this.raf = requestAnimationFrame(tick); };
      this.raf = requestAnimationFrame(tick);
    });
  }

  ngOnDestroy() {
    cancelAnimationFrame(this.raf);
    this.cleanups.forEach(fn => fn());
  }

  onMouseMove(e: MouseEvent) {
    const rect = this.containerRef.nativeElement.getBoundingClientRect();
    this.mouse.x = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    this.mouse.y = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
  }
  onMouseLeave() { this.mouse.x = 0; this.mouse.y = 0; }

  // ---- per-capsule 3D tilt on hover ----
  onItemMove(e: MouseEvent, i: number) {
    const el = e.currentTarget as HTMLElement;
    const r = el.getBoundingClientRect();
    const x = e.clientX - r.left - r.width / 2;
    const y = e.clientY - r.top - r.height / 2;
    this.hover.set(i, { x: (y / (r.height / 2)) * -16, y: (x / (r.width / 2)) * 16, on: true });
    this.paintShell(i);
  }
  onItemLeave(i: number) {
    this.hover.set(i, { x: 0, y: 0, on: false });
    this.paintShell(i);
  }

  private measure(fromScroll = false) {
    const rect = this.containerRef.nativeElement.getBoundingClientRect();
    const total = window.innerHeight + rect.height;
    this.targetProgress = (window.innerHeight - rect.top) / total;
    if (fromScroll) {
      const y = window.scrollY;
      this.velocity = (y - this.lastScrollY) * 0.15;
      this.lastScrollY = y;
    }
  }

  private step() {
    this.currentProgress += (this.targetProgress - this.currentProgress) * 0.09;
    this.velocity *= 0.88;
    this.mouse.sx += (this.mouse.x - this.mouse.sx) * 0.08;
    this.mouse.sy += (this.mouse.y - this.mouse.sy) * 0.08;
    this.render();
  }

  private render() {
    const p = this.currentProgress;
    this.bgLayer.nativeElement.style.transform =
      `translate3d(${this.mouse.sx * -8}px, ${(p - 0.5) * 30}px, 0)`;
    this.crossRot.nativeElement.style.transform = `rotate(${p * 180}deg)`;

    this.toolEls.forEach((ref, i) => {
      const tool = TOOLS[i];
      const pos = this.isMobile ? { x: tool.mobileX, y: tool.mobileY } : { x: tool.desktopX, y: tool.desktopY };
      const dist = p - 0.48;
      const shiftY = dist * -140 * tool.speedY;
      const shiftX = Math.sin(p * Math.PI) * (tool.speedX * 35);
      const shiftZ = tool.zDepth + Math.sin(p * Math.PI) * 20;

      let opacity = 1;
      if (p < 0.2) opacity = Math.max(0, Math.min(1, (p - 0.02) / 0.18));
      else if (p > 0.72) opacity = Math.max(0, Math.min(1, 1 - (p - 0.72) / 0.22));
      const blur = p > 0.78 ? (p - 0.78) * 18 : 0;
      const scale = Math.max(0.75, Math.min(1.06, 0.92 + Math.sin(p * Math.PI) * 0.12));

      const driftX = this.mouse.sx * 14 * (tool.speedY * 0.8);
      const driftY = this.mouse.sy * 12 * (tool.speedY * 0.8);

      const s = ref.nativeElement.style;
      s.left = `${pos.x}%`;
      s.top = `${pos.y}%`;
      s.opacity = String(opacity);
      s.filter = blur > 0.5 ? `blur(${blur}px)` : 'none';
      s.transform = `translate3d(${shiftX + driftX}px, ${shiftY + driftY}px, ${shiftZ}px) scale(${scale})`;
      s.pointerEvents = opacity < 0.1 ? 'none' : 'auto';
      s.zIndex = String(Math.round(tool.zDepth + 10));
      this.paintShell(i);
    });
  }

  /** Shell transform = hover tilt + scroll-momentum pitch + resting tilt. */
  private paintShell(i: number) {
    const shell = this.shellEls?.get(i)?.nativeElement;
    if (!shell) return;
    const tool = TOOLS[i];
    const h = this.hover.get(i) ?? { x: 0, y: 0, on: false };
    const pitch = this.velocity * 0.4 * (tool.speedY > 1.2 ? 1 : -1);
    shell.style.transform =
      `rotateX(${h.x + pitch}deg) rotateY(${h.y}deg) rotateZ(${tool.baseTilt}deg) scale(${h.on ? 1.1 : 1})`;
  }
}
