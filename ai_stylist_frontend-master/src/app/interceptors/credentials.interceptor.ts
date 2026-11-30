import { HttpInterceptorFn } from '@angular/common/http';

export const credentialsInterceptor: HttpInterceptorFn = (req, next) => {
  // withCredentials REMOVED - causes CORS status 0 error
  // Bearer token auth is handled by authInterceptor instead
  return next(req);
};