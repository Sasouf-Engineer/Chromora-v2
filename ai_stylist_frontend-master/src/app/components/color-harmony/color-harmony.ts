import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AiService, ColorsCoherenceRequest } from '../../services/ai-service';
import { ReportFormatter } from '../../utils/report-formatter';
import { IndexedDbService } from '../../services/indexed-db.service';

@Component({
  selector: 'app-color-harmony',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './color-harmony.html',
  styleUrl: './color-harmony.css'
})
export class ColorHarmonyComponent implements OnInit {
  private readonly STATE_KEY = 'color_harmony_state';
  private aiService: AiService = inject(AiService);
  private indexedDb: IndexedDbService = inject(IndexedDbService);

  // 4 color slots - start with 2 default colors like React version
  colors = signal<string[]>(['#ffffff', '#000000', '', '']);
  isAnalyzing = signal<boolean>(false);
  analysisResult = signal<string | null>(null);
  analysisScore = signal<number | null>(null);
  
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
        if (state.colors && Array.isArray(state.colors)) {
          this.colors.set(state.colors);
        }
        if (state.analysisResult && typeof state.analysisResult === 'string') {
          this.analysisResult.set(state.analysisResult);
        }
        if (state.analysisScore && typeof state.analysisScore === 'number') {
          this.analysisScore.set(state.analysisScore);
        }
      }
    } catch (error) {
      // Silently fail - component works fine without restored state
      console.debug('No previous state to restore or error loading state:', error);
    }
  }

  private async saveState() {
    try {
      const state = {
        colors: this.colors(),
        analysisResult: this.analysisResult(),
        analysisScore: this.analysisScore()
      };
      await this.indexedDb.saveState(this.STATE_KEY, state);
    } catch (error) {
      // Silently fail - state persistence is an enhancement, not critical
      console.debug('Failed to save state:', error);
    }
  }

  updateColor(index: number, event: Event): void {
    const input = event.target as HTMLInputElement;
    const newColors = [...this.colors()];
    newColors[index] = input.value;
    this.colors.set(newColors);
    this.saveState();
  }

  clearColor(index: number): void {
    const newColors = [...this.colors()];
    newColors[index] = '';
    this.colors.set(newColors);
    this.saveState();
  }

  resetColors(): void {
    this.colors.set(['#ffffff', '#000000', '', '']);
    this.analysisResult.set(null);
    this.analysisScore.set(null);
    // Clear saved state from IndexedDB
    this.indexedDb.deleteState(this.STATE_KEY);
  }

  getSelectedColorCount(): number {
    return this.colors().filter(c => c).length;
  }

  async analyzeColors(event: Event) {
    event.preventDefault();
    
    // Filter out empty colors like React version
    const selectedColors = this.colors().filter(c => c);
    
    if (selectedColors.length < 2) {
      return;
    }

    this.isAnalyzing.set(true);
    this.analysisResult.set(null);
    this.analysisScore.set(null);

    try {
      const request: ColorsCoherenceRequest = { colors: selectedColors };
      const response = await this.aiService.rateColorCoherence(request);
      console.log("Color analysis successful:", response);
      
      this.parseAnalysisResponse(response);
      this.saveState();
      
    } catch (error) {
      console.error("Color analysis failed:", error);
      this.analysisResult.set("Sorry, something went wrong while analyzing the colors. Please try again.");
    } finally {
      this.isAnalyzing.set(false);
    }
  }

  private parseAnalysisResponse(response: string) {
    let analysisText = response;
    
    // Try to parse as JSON first (backend might return JSON)
    try {
      const jsonResponse = JSON.parse(response);
      if (jsonResponse.rating) {
        analysisText = jsonResponse.rating;
      }
    } catch (e) {
      // If not JSON, treat as plain text
    }
    
    // Extract score using ReportFormatter
    const score = ReportFormatter.extractScore(analysisText);
    if (score !== null) {
      this.analysisScore.set(score);
    }
    
    this.analysisResult.set(analysisText);
  }

  getFormattedAnalysis(): string {
    if (!this.analysisResult()) return '';
    return ReportFormatter.formatColorHarmony(this.analysisResult()!);
  }

  getScoreLabel(score: number): string {
    if (score >= 90) return 'Excellent Harmony';
    if (score >= 75) return 'Great Combination';
    if (score >= 60) return 'Good Balance';
    if (score >= 40) return 'Needs Improvement';
    return 'Poor Harmony';
  }
}
