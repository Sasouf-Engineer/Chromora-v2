import { Injectable } from '@angular/core';

interface ComponentState {
  id: string;
  timestamp: number;
  data: any;
}

@Injectable({
  providedIn: 'root'
})
export class IndexedDbService {
  private dbName = 'AiStylistDB';
  private version = 1;
  private db: IDBDatabase | null = null;

  constructor() {
    this.initDB();
  }

  private async initDB(): Promise<void> {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(this.dbName, this.version);

      request.onerror = () => {
        console.error('IndexedDB failed to open:', request.error);
        reject(request.error);
      };

      request.onsuccess = () => {
        this.db = request.result;
        console.log('IndexedDB initialized successfully');
        resolve();
      };

      request.onupgradeneeded = (event: any) => {
        const db = event.target.result;

        // Create object store for component states
        if (!db.objectStoreNames.contains('componentStates')) {
          const objectStore = db.createObjectStore('componentStates', { keyPath: 'id' });
          objectStore.createIndex('timestamp', 'timestamp', { unique: false });
        }

        // Create object store for images (binary data)
        if (!db.objectStoreNames.contains('images')) {
          const objectStore = db.createObjectStore('images', { keyPath: 'id' });
          objectStore.createIndex('timestamp', 'timestamp', { unique: false });
        }
      };
    });
  }

  private async ensureDB(): Promise<IDBDatabase> {
    if (!this.db) {
      await this.initDB();
    }
    if (!this.db) {
      throw new Error('Failed to initialize IndexedDB');
    }
    return this.db;
  }

  /**
   * Save component state (text, numbers, etc.)
   */
  async saveState(componentId: string, data: any): Promise<void> {
    try {
      const db = await this.ensureDB();
      const transaction = db.transaction(['componentStates'], 'readwrite');
      const store = transaction.objectStore('componentStates');

      const state: ComponentState = {
        id: componentId,
        timestamp: Date.now(),
        data: data
      };

      await new Promise<void>((resolve, reject) => {
        const request = store.put(state);
        request.onsuccess = () => resolve();
        request.onerror = () => reject(request.error);
      });
    } catch (error) {
      console.debug('Failed to save state to IndexedDB:', error);
      // Graceful degradation - app continues without persistence
    }
  }

  /**
   * Get component state
   */
  async getState(componentId: string): Promise<any | null> {
    try {
      const db = await this.ensureDB();
      const transaction = db.transaction(['componentStates'], 'readonly');
      const store = transaction.objectStore('componentStates');

      return new Promise((resolve, reject) => {
        const request = store.get(componentId);
        request.onsuccess = () => {
          const result = request.result as ComponentState | undefined;
          resolve(result ? result.data : null);
        };
        request.onerror = () => reject(request.error);
      });
    } catch (error) {
      console.debug('Failed to get state from IndexedDB:', error);
      return null;
    }
  }

  /**
   * Save image as blob (binary data - no base64 bloat!)
   */
  async saveImage(imageId: string, blob: Blob): Promise<void> {
    try {
      const db = await this.ensureDB();
      const transaction = db.transaction(['images'], 'readwrite');
      const store = transaction.objectStore('images');

      const imageData = {
        id: imageId,
        timestamp: Date.now(),
        blob: blob,
        type: blob.type
      };

      await new Promise<void>((resolve, reject) => {
        const request = store.put(imageData);
        request.onsuccess = () => resolve();
        request.onerror = () => reject(request.error);
      });
    } catch (error) {
      console.debug('Failed to save image to IndexedDB:', error);
    }
  }

  /**
   * Get image as data URL for preview
   */
  async getImage(imageId: string): Promise<string | null> {
    try {
      const db = await this.ensureDB();
      const transaction = db.transaction(['images'], 'readonly');
      const store = transaction.objectStore('images');

      return new Promise((resolve, reject) => {
        const request = store.get(imageId);
        request.onsuccess = () => {
          const result = request.result;
          if (result && result.blob) {
            // Convert blob to data URL for preview
            const reader = new FileReader();
            reader.onload = () => resolve(reader.result as string);
            reader.onerror = () => resolve(null);
            reader.readAsDataURL(result.blob);
          } else {
            resolve(null);
          }
        };
        request.onerror = () => reject(request.error);
      });
    } catch (error) {
      console.debug('Failed to get image from IndexedDB:', error);
      return null;
    }
  }

  /**
   * Get image as Blob for API requests
   */
  async getImageBlob(imageId: string): Promise<Blob | null> {
    try {
      const db = await this.ensureDB();
      const transaction = db.transaction(['images'], 'readonly');
      const store = transaction.objectStore('images');

      return new Promise((resolve, reject) => {
        const request = store.get(imageId);
        request.onsuccess = () => {
          const result = request.result;
          resolve(result && result.blob ? result.blob : null);
        };
        request.onerror = () => reject(request.error);
      });
    } catch (error) {
      console.debug('Failed to get image blob from IndexedDB:', error);
      return null;
    }
  }

  /**
   * Delete component state
   */
  async deleteState(componentId: string): Promise<void> {
    try {
      const db = await this.ensureDB();
      const transaction = db.transaction(['componentStates'], 'readwrite');
      const store = transaction.objectStore('componentStates');

      await new Promise<void>((resolve, reject) => {
        const request = store.delete(componentId);
        request.onsuccess = () => resolve();
        request.onerror = () => reject(request.error);
      });
    } catch (error) {
      console.debug('Failed to delete state from IndexedDB:', error);
    }
  }

  /**
   * Delete image
   */
  async deleteImage(imageId: string): Promise<void> {
    try {
      const db = await this.ensureDB();
      const transaction = db.transaction(['images'], 'readwrite');
      const store = transaction.objectStore('images');

      await new Promise<void>((resolve, reject) => {
        const request = store.delete(imageId);
        request.onsuccess = () => resolve();
        request.onerror = () => reject(request.error);
      });
    } catch (error) {
      console.debug('Failed to delete image from IndexedDB:', error);
    }
  }

  /**
   * Clear all old data (cleanup - optional)
   */
  async clearOldData(maxAgeMs: number = 24 * 60 * 60 * 1000): Promise<void> {
    try {
      const db = await this.ensureDB();
      const cutoffTime = Date.now() - maxAgeMs;

      // Clear old states
      const stateTransaction = db.transaction(['componentStates'], 'readwrite');
      const stateStore = stateTransaction.objectStore('componentStates');
      const stateIndex = stateStore.index('timestamp');
      const stateRange = IDBKeyRange.upperBound(cutoffTime);
      stateIndex.openCursor(stateRange).onsuccess = (event: any) => {
        const cursor = event.target.result;
        if (cursor) {
          cursor.delete();
          cursor.continue();
        }
      };

      // Clear old images
      const imageTransaction = db.transaction(['images'], 'readwrite');
      const imageStore = imageTransaction.objectStore('images');
      const imageIndex = imageStore.index('timestamp');
      const imageRange = IDBKeyRange.upperBound(cutoffTime);
      imageIndex.openCursor(imageRange).onsuccess = (event: any) => {
        const cursor = event.target.result;
        if (cursor) {
          cursor.delete();
          cursor.continue();
        }
      };
    } catch (error) {
      console.debug('Failed to clear old data from IndexedDB:', error);
    }
  }


  public async clearAllData(): Promise<void> {
    try {
      const db = await this.ensureDB();
      const stateTransaction = db.transaction(['componentStates'], 'readwrite');
      const stateStore = stateTransaction.objectStore('componentStates');
      stateStore.clear();

      const imageTransaction = db.transaction(['images'], 'readwrite');
      const imageStore = imageTransaction.objectStore('images');
      imageStore.clear();
    } catch (error) {
      console.debug('Failed to clear old data from IndexedDB:', error);
    }
  }
}
