import { Component, ViewEncapsulation, computed, inject, output, signal } from '@angular/core';
import { LanguageService } from '../../services/language.service';
import { LandingPrefsService } from '../../services/landing-prefs.service';
import { AppIcon } from '../landing-ui/app-icon';
import { tx } from '../landing-ui/tx';
import {
  SERVICES_I18N, buildServiceTools,
  eyePresets, hairPresets, skinPresets, handPresets, posePresets, occasionsPresets, colorPalettes, inventoryPieces,
} from './services.data';

@Component({
  selector: 'app-landing-services',
  standalone: true,
  imports: [AppIcon],
  encapsulation: ViewEncapsulation.None,
  templateUrl: './landing-services.html',
})
export class LandingServices {
  private ls = inject(LanguageService);
  private prefs = inject(LandingPrefsService);

  /** "Try <tool>" CTA → opens the (working) signup modal in the parent. */
  trySignup = output<void>();

  lang = this.ls.language;
  isLight = computed(() => this.prefs.theme() === 'light');
  isRtl = computed(() => this.lang() === 'ar');
  t = computed(() => SERVICES_I18N[this.lang()]);
  tools = computed(() => buildServiceTools(this.lang()));

  activeToolId = signal<string>('generate_model');
  viewMode = signal<'interactive' | 'grid'>('interactive');
  showLiveExample = signal(false);

  // Mini-simulator state
  selectedPose = signal(0);
  selectedHarmony = signal<'complementary' | 'triadic' | 'monochrome'>('complementary');
  tryOnLayer = signal<'rendered' | 'mesh' | 'lighting'>('rendered');
  selectedOccasion = signal(0);
  avatarEye = signal(0);
  avatarHair = signal(0);
  avatarSkin = signal(1);
  avatarHand = signal(0);

  // Static presets exposed to the template
  eyePresets = eyePresets; hairPresets = hairPresets; skinPresets = skinPresets; handPresets = handPresets;
  posePresets = posePresets; occasionsPresets = occasionsPresets; inventoryPieces = inventoryPieces;
  harmonyKeys = ['complementary', 'triadic', 'monochrome'] as const;
  layerKeys = ['rendered', 'mesh', 'lighting'] as const;

  currentTool = computed(() => this.tools().find(x => x.id === this.activeToolId()) ?? this.tools()[0]);
  nextTool = computed(() => {
    const list = this.tools();
    const idx = list.findIndex(x => x.id === this.activeToolId());
    return list[(idx + 1) % list.length];
  });
  palette = computed(() => colorPalettes[this.selectedHarmony()]);

  layerLabel(layer: 'rendered' | 'mesh' | 'lighting') {
    return layer === 'rendered' ? 'Final Outfit' : layer === 'mesh' ? 'Drape Outline' : 'Studio Light';
  }
  firstWord(s: string) { return s.split(' ')[0]; }

  tryLabel(title: string) {
    return tx(this.lang(), `Try ${title}`, `Essayer ${title}`, `تجربة ${title}`);
  }
  previewLabel() { return tx(this.lang(), 'Preview Example', "Aperçu de l'Exemple", 'معاينة النموذج التفاعلي'); }
  hideLabel() { return tx(this.lang(), 'Hide Example', "Masquer l'Exemple", 'إخفاء المعاينة'); }

  selectTool(id: string) { this.activeToolId.set(id); }
  goNext() { this.activeToolId.set(this.nextTool().id); }
  openInteractive(id: string) { this.activeToolId.set(id); this.viewMode.set('interactive'); }
}
