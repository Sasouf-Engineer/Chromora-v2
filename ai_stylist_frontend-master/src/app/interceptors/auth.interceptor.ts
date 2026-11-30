import { HttpInterceptorFn, HttpErrorResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, switchMap, throwError } from 'rxjs';
import { Authservice } from '../services/authservice';
import { from } from 'rxjs';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  // Get tokens from either localStorage or sessionStorage
  const accessToken = localStorage.getItem('accessToken') || sessionStorage.getItem('accessToken');
  const refreshToken = localStorage.getItem('refreshToken') || sessionStorage.getItem('refreshToken');
  
  // Clone the request and add auth headers if tokens exist
  let authReq = req;
  
  if (accessToken) {
    authReq = authReq.clone({
      setHeaders: {
        'Authorization': `Bearer ${accessToken}`
      }
    });
    console.log('[AUTH-INTERCEPTOR] Added Authorization header');
  }
  
  // For refresh endpoint, also add refresh token header
  if (req.url.includes('/refresh') && refreshToken) {
    authReq = authReq.clone({
      setHeaders: {
        'X-Refresh-Token': refreshToken
      }
    });
    console.log('[AUTH-INTERCEPTOR] Added X-Refresh-Token header');
  }

  return next(authReq).pipe(
    catchError((error: HttpErrorResponse) => {
      // If 401 Unauthorized and NOT already a refresh request
      if (error.status === 401 && !req.url.includes('/refresh') && !req.url.includes('/signin')) {
        console.log('[AUTH-INTERCEPTOR] 401 detected, attempting automatic refresh...');
        
        const authService = inject(Authservice);
        
        // Convert Promise to Observable and attempt to refresh
        return from(authService.refreshToken()).pipe(
          switchMap((success) => {
            if (success) {
              // Retry the original request with new token
              const newAccessToken = localStorage.getItem('accessToken') || sessionStorage.getItem('accessToken');
              const retryReq = req.clone({
                setHeaders: {
                  'Authorization': `Bearer ${newAccessToken}`
                }
              });
              console.log('[AUTH-INTERCEPTOR] Retrying request with new token');
              return next(retryReq);
            } else {
              console.log('[AUTH-INTERCEPTOR] Refresh failed, propagating error');
              return throwError(() => error);
            }
          }),
          catchError(() => throwError(() => error))
        );
      }
      
      return throwError(() => error);
    })
  );
};
