import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { first, firstValueFrom } from 'rxjs';
import { environment } from '../../environments/currentEnvironment';
import { IndexedDbService } from './indexed-db.service';

interface SignUpRequest{
  username:string,
  email:string,
  password:string
}
interface SignInRequest{
  email:string,
  password:string
}

@Injectable({
  providedIn: 'root'
})
export class Authservice {
  private baseUrl: string;
  private storageType: 'localStorage' | 'sessionStorage' = 'localStorage';
  private indexedDbService: IndexedDbService;
  constructor(private http: HttpClient) {
    this.http = http;
    this.baseUrl = `${environment.apiBaseUrl}/api/auth/`;
    this.indexedDbService = new IndexedDbService();
  }

  // Get the appropriate storage based on rememberMe preference
  private getStorage(): Storage {
    return this.storageType === 'localStorage' ? localStorage : sessionStorage;
  }

  // Set storage type (called during login)
  private setStorageType(rememberMe: boolean) {
    this.storageType = rememberMe ? 'localStorage' : 'sessionStorage';
  }

  // Get token from either storage
  private getToken(key: 'accessToken' | 'refreshToken'): string | null {
    return localStorage.getItem(key) || sessionStorage.getItem(key);
  }

  // Set token to appropriate storage
  private setToken(key: 'accessToken' | 'refreshToken', value: string) {
    const storage = this.getStorage();
    storage.setItem(key, value);
    console.log(`[${this.storageType.toUpperCase()}] Stored ${key}`);
  }

  // Remove token from both storages
  private removeToken(key: 'accessToken' | 'refreshToken') {
    localStorage.removeItem(key);
    sessionStorage.removeItem(key);
    console.log(`[STORAGE] Removed ${key} from all storages`);
  }




  async register(user:SignUpRequest){
    try{
      const response = await firstValueFrom(this.http.post(this.baseUrl + "signup", user));
      console.log("Registration response:", response);
      return response;
    }catch(error: any){
      console.error("Error during registration:", error);
      // Extract error message from backend response
      if (error.error && typeof error.error === 'string') {
        throw new Error(error.error);
      }
      throw new Error("Registration failed. Please try again.");
    }
  }
  
  async login(user:SignInRequest, rememberMe: boolean = true){
    console.log("Login method called with:", user, "rememberMe:", rememberMe);
    try{
      const response: any = await firstValueFrom(this.http.post(this.baseUrl + "signin", user));
      console.log("Login response:", response);
      
      // Set storage type based on rememberMe
      this.setStorageType(rememberMe);
      
      // Store tokens in appropriate storage (localStorage or sessionStorage)
      if (response.accessToken) {
        this.setToken('accessToken', response.accessToken);
      }
      if (response.refreshToken) {
        this.setToken('refreshToken', response.refreshToken);
      }
      
      return response;
    }catch(error: any){
      console.error("Error during login:", error);
      // Extract specific error message from backend
      if (error.error && typeof error.error === 'string') {
        throw new Error(error.error);
      }
      throw new Error("Login failed. Please try again.");
    }
  }


async activateAccount(code:string, email:string){
  try{
    const response = await firstValueFrom(
      this.http.get(this.baseUrl + `validate?code=${code}&email=${email}`, {
        responseType: 'text'
      })
    );
    console.log("Account activation response:", response);
    return response;
  }
  catch(error: any){
    console.error("Error during account activation:", error);
    // Extract error message from backend response
    if (error.error && typeof error.error === 'string') {
      throw new Error(error.error);
    }
    throw new Error("Account activation failed. Please try again.");
  }
}
async requestPasswordReset(email:string){
  try{
    const response = await firstValueFrom(this.http.get(this.baseUrl + `send-reset-password-code?email=${email}`, { responseType: 'text' }));
    console.log("Password reset request response:", response);
    return response;
  }
  catch(error: any){
    console.error("Error during password reset request:", error);
    // Extract error message from backend response
    if (error.error && typeof error.error === 'string') {
      throw new Error(error.error);
    }
    throw new Error("Password reset request failed. Please try again.");
  }
}

async verifyResetCode(email:string, code:string){
  try{
    const response = await firstValueFrom(this.http.post(this.baseUrl + "verify-reset-code", {email, code}, { responseType: 'text' }));
    console.log("Verify reset code response:", response);
    return response;
  }
  catch(e:any){
    console.error("Error during reset code verification:", e);
    // Extract error message from backend response
    if (e.error && typeof e.error === 'string') {
      throw new Error(e.error);
    }
    throw new Error("Reset code verification failed. Please try again."); 

  }
}


async resetPassword(email:string, code:string, newPassword:string){
  try{
    const response = await firstValueFrom(this.http.post(this.baseUrl+"reset-password", {email, code, newPassword}, { responseType: 'text' }));
    console.log("Password reset response:", response);
    return response;
  }
  catch(e:any){
    console.error("Error during password reset:", e);
    // Extract error message from backend response
    if (e.error && typeof e.error === 'string') {
      throw new Error(e.error);
    }
    throw new Error("Password reset failed. Please try again."); 
  }
}

// Authentication verification methods
async verifyToken(): Promise<boolean> {
  try {
    const accessToken = this.getToken('accessToken');
    if (!accessToken) {
      console.log('[STORAGE] No access token found');
      return false;
    }
    
    // Interceptor automatically adds Authorization header from storage
    const response = await firstValueFrom(
      this.http.get(this.baseUrl + "verify-token", { responseType: 'text' })
    );
    console.log("Token verification response:", response);
    return true;
  } catch (error: any) {
    console.error("Token verification failed:", error);
    return false;
  }
}

async refreshToken(): Promise<boolean> {
  try {
    const refreshToken = this.getToken('refreshToken');
    if (!refreshToken) {
      console.log('[STORAGE] No refresh token found');
      return false;
    }
    
    // Interceptor automatically adds X-Refresh-Token header for /refresh endpoint
    const response: any = await firstValueFrom(
      this.http.get(this.baseUrl + "refresh")
    );
    console.log("Token refresh response:", response);
    
    // Store new access token in same storage type
    if (response.accessToken) {
      this.setToken('accessToken', response.accessToken);
    }
    
    return true;
  } catch (error: any) {
    console.error("Token refresh failed:", error);
    return false;
  }
}

async isAuthenticated(): Promise<boolean> {
  // First try to verify current token
  const isTokenValid = await this.verifyToken();
  
  if (isTokenValid) {
    return true;
  }
  
  // If token is invalid, try to refresh
  const refreshSuccess = await this.refreshToken();
  
  if (refreshSuccess) {
    // After refresh, verify the new token
    return await this.verifyToken();
  }
  
  return false;
}

async getCurrentUser() {
  try {
    const accessToken = this.getToken('accessToken');
    if (!accessToken) {
      console.log('[STORAGE] No access token for getCurrentUser');
      return null;
    }
    
    // Interceptor automatically adds Authorization header from storage
    const response = await firstValueFrom(
      this.http.get(this.baseUrl + "me")
    );
    console.log("Current user response:", response);
    return response;
  } catch (error: any) {
    console.error("Get current user failed:", error);
    return null;
  }
}

// Logout method to clear storage
async logout(): Promise<boolean> {
  try {
    // Clear tokens from both storages to ensure complete logout
    this.removeToken('accessToken');
    this.removeToken('refreshToken');
    
    const response = await firstValueFrom(
      this.http.post(this.baseUrl + "logout", {})
    );
    console.log("Logout response:", response);
    this.indexedDbService.clearAllData(); // Clear IndexedDB data on logout
    return true;
  } catch (error: any) {
    console.error("Logout failed:", error);
    // Even if request fails, tokens are cleared
    return true;
  }
}
}
