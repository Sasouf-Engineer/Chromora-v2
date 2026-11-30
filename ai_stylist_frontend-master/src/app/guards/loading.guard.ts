import { inject } from '@angular/core';
import { CanDeactivateFn } from '@angular/router';

export interface ComponentWithLoading {
  isAnalyzing?: () => boolean;
  isGenerating?: () => boolean;
  loading?: () => boolean;
}

export const loadingGuard: CanDeactivateFn<ComponentWithLoading> = (component) => {
  // Check if any loading state is active
  const isLoading = 
    (component.isAnalyzing && component.isAnalyzing()) ||
    (component.isGenerating && component.isGenerating()) ||
    (component.loading && component.loading());

  if (isLoading) {
    return confirm('A request is currently in progress. Are you sure you want to leave? The request will be cancelled.');
  }
  
  return true;
};
