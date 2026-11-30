/**
 * Comprehensive report formatter for AI fashion analysis responses
 * Handles various markdown formats and converts them to consistent, styled HTML
 */

export class ReportFormatter {
  
  /**
   * Main formatting function that processes raw API response text
   */
  static format(rawText: string): string {
    if (!rawText || rawText.trim() === '') return '';

    let formatted = rawText;

    // Step 1: Extract and handle rating if present
    const ratingMatch = formatted.match(/\*\*Rating:\s*(\d+(?:\.\d+)?\/10)\*\*/i);
    if (ratingMatch) {
      formatted = formatted.replace(ratingMatch[0], '').trim();
    }

    // Step 2: Clean up common escape sequences and normalize whitespace
    formatted = formatted
      .replace(/\\n/g, '\n')
      .replace(/\r\n/g, '\n')
      .replace(/\r/g, '\n')
      .trim();

    // Step 3: Convert newlines to <br> for HTML rendering
    formatted = formatted.replace(/\n/g, '<br>');

    // Step 4: Format main section headers (e.g., **Explanation:**, **Critique of Shortcomings:**)
    formatted = formatted.replace(
      /\*\*([^*]+?):\*\*/g, 
      '<h3 class="text-xl font-bold text-purple-300 mt-8 mb-4 pb-2 border-b-2 border-purple-500/40">$1</h3>'
    );

    // Step 5: Format bold text (remaining **text** patterns)
    formatted = formatted.replace(
      /\*\*([^*]+?)\*\*/g, 
      '<strong class="text-white font-semibold">$1</strong>'
    );

    // Step 6: Format italic text (*text*)
    formatted = formatted.replace(
      /\*([^*]+?)\*/g, 
      '<em class="italic text-gray-300">$1</em>'
    );

    // Step 7: Format bulleted lists (lines starting with * or •)
    formatted = formatted.replace(
      /(<br>|^)\s*[\*•]\s+([^<]+?)(?=<br>|$)/gm,
      '$1<div class="flex items-start my-2 ml-6"><span class="text-purple-400 mr-3 mt-1">•</span><span class="text-gray-200 flex-1">$2</span></div>'
    );

    // Step 8: Format numbered lists (1. 2. 3. etc.)
    formatted = formatted.replace(
      /(<br>|^)(\d+)\.\s+([^<]+?)(?=<br>|$)/gm,
      '$1<div class="flex items-start my-3"><span class="text-purple-400 font-bold mr-3 min-w-[24px]">$2.</span><span class="text-gray-200 flex-1">$3</span></div>'
    );

    // Step 9: Format subsection headers (lines ending with : but not in markup)
    formatted = formatted.replace(
      /(<br>|^)([A-Z][^<]*?[a-z][^<]*?):\s*(?=<br>|$)/gm,
      '$1<h4 class="text-lg font-semibold text-purple-200 mt-6 mb-3">$2:</h4>'
    );

    // Step 10: Format color codes (#hexcode) with color preview
    formatted = formatted.replace(
      /(#[0-9a-fA-F]{6})/g,
      '<span class="inline-flex items-center bg-gray-800/50 px-3 py-1 rounded-md text-sm font-mono mx-1 border border-gray-700"><span class="w-4 h-4 rounded-full border border-white/30 mr-2" style="background-color: $1"></span><span class="text-gray-300">$1</span></span>'
    );

    // Step 11: Format garment suggestions (special case)
    formatted = formatted.replace(
      /Garment:\s*(?:<br>)?\s*([^<]+?)(?=<br>|$)/gi,
      '<div class="bg-purple-900/20 border-l-4 border-purple-500 pl-4 py-3 my-3"><strong class="text-purple-300">Garment:</strong> <span class="text-gray-200">$1</span></div>'
    );

    // Step 12: Format reasoning sections
    formatted = formatted.replace(
      /Reasoning:\s*(?:<br>)?\s*([^<]+?)(?=<br>|$)/gi,
      '<div class="bg-indigo-900/20 border-l-4 border-indigo-500 pl-4 py-3 my-3 ml-6"><strong class="text-indigo-300">Reasoning:</strong> <span class="text-gray-200">$1</span></div>'
    );

    // Step 13: Clean up excessive line breaks
    formatted = formatted
      .replace(/(<br>\s*){4,}/g, '<br><div class="my-6"></div>')
      .replace(/(<br>\s*){3}/g, '<br><div class="my-4"></div>')
      .replace(/(<br>\s*){2}/g, '<br><div class="my-2"></div>');

    // Step 14: Add proper spacing around headers
    formatted = formatted.replace(
      /(<\/h[34]>)(<br>)?(<div|<strong|[A-Z])/g,
      '$1<br><div class="my-2"></div>$3'
    );

    // Step 15: Wrap in container div
    formatted = `<div class="formatted-report text-gray-300 leading-relaxed">${formatted}</div>`;

    return formatted;
  }

  /**
   * Extract numerical score from rating text
   */
  static extractScore(rawText: string): number | null {
    const patterns = [
      /Rating:\s*(\d+(?:\.\d+)?)\/10/i,
      /Score:\s*(\d+(?:\.\d+)?)\/100/i,
      /(\d+)\s*out of\s*10/i,
      /(\d+)\/10/,
      /(\d+)\/100/
    ];

    for (const pattern of patterns) {
      const match = rawText.match(pattern);
      if (match) {
        let score = parseFloat(match[1]);
        // Convert 10-scale to 100-scale
        if (pattern.toString().includes('/10') || pattern.toString().includes('out of')) {
          score = score * 10;
        }
        return Math.min(100, Math.max(0, score)); // Ensure 0-100 range
      }
    }

    return null;
  }

  /**
   * Extract rating text without the numerical score
   */
  static extractRatingText(rawText: string): string {
    let text = rawText;
    
    // Remove rating line
    text = text.replace(/\*\*Rating:\s*\d+(?:\.\d+)?\/10\*\*/i, '');
    text = text.replace(/Rating:\s*\d+(?:\.\d+)?\/10/i, '');
    
    return text.trim();
  }

  /**
   * Format specifically for color harmony reports
   */
  static formatColorHarmony(rawText: string): string {
    let formatted = this.extractRatingText(rawText);
    return this.format(formatted);
  }

  /**
   * Format specifically for outfit rating reports
   */
  static formatOutfitRating(rawText: string): string {
    let formatted = this.extractRatingText(rawText);
    return this.format(formatted);
  }

  /**
   * Format specifically for AI stylist reports
   */
  static formatAiStylist(rawText: string): string {
    let formatted = rawText;

    // Remove any backend instruction echoes
    formatted = formatted.replace(/\*\*Important note:[\s\S]*?\*\*/gi, '');
    formatted = formatted.replace(/(?:these\s*)?\*\*Occasion:[^*]*\*\*/gi, '');
    formatted = formatted.replace(/Important note:\s*[^\n]*\n?/gi, '');

    return this.format(formatted);
  }
}
