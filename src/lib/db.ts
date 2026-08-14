/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Manhwa, ManhwaPage, ManhwaPageMetadata, ReaderSettings } from '../types';
import { logger } from '../services/loggerService';

const EMPTY_BLOB = new Blob();

const DB_NAME = 'ManhwaReaderDB';
const DB_VERSION = 3;

class ManhwaDB {
  private db: IDBDatabase | null = null;
  private initPromise: Promise<IDBDatabase> | null = null;
  private isFallback = false;
  private memoryStore: {
    manhwas: Record<string, Manhwa>;
    pages: Record<string, ManhwaPage[]>;
  } = {
    manhwas: {},
    pages: {},
  };
  private coverUrlCache: Map<string, { blob: Blob; url: string }> = new Map();

  public getCachedCoverUrl(manhwaId: string, blob?: Blob): string {
    if (!blob || !(blob instanceof Blob)) return '';
    const cached = this.coverUrlCache.get(manhwaId);
    if (cached && cached.blob === blob) {
      return cached.url;
    }
    if (cached && cached.url && cached.url.startsWith('blob:')) {
      try {
        URL.revokeObjectURL(cached.url);
      } catch (e) {}
    }
    const url = URL.createObjectURL(blob);
    this.coverUrlCache.set(manhwaId, { blob, url });
    return url;
  }

  public revokeCoverUrl(manhwaId: string): void {
    const cached = this.coverUrlCache.get(manhwaId);
    if (cached) {
      if (cached.url && cached.url.startsWith('blob:')) {
        try {
          URL.revokeObjectURL(cached.url);
        } catch (e) {}
      }
      this.coverUrlCache.delete(manhwaId);
    }
  }

  public clearAllCoverUrls(): void {
    for (const cached of this.coverUrlCache.values()) {
      if (cached.url && cached.url.startsWith('blob:')) {
        try {
          URL.revokeObjectURL(cached.url);
        } catch (e) {}
      }
    }
    this.coverUrlCache.clear();
  }

  constructor() {
    this.initDB().catch(() => {});
  }

  private initDB(): Promise<IDBDatabase> {
    if (this.db) return Promise.resolve(this.db);
    if (this.initPromise) return this.initPromise;

    this.initPromise = new Promise<IDBDatabase>((resolve, reject) => {
      try {
        if (!window.indexedDB) {
          console.warn('IndexedDB not supported, falling back to memory storage.');
          this.isFallback = true;
          reject(new Error('IndexedDB not supported'));
          return;
        }

        const request = window.indexedDB.open(DB_NAME, DB_VERSION);

        request.onerror = (event) => {
          console.error('IndexedDB error:', event);
          logger.error('Database', 'initDB', 'IndexedDB failed to open, falling back to memory', { error: String(event) });
          this.isFallback = true;
          reject(new Error('Database failed to open'));
        };

        request.onsuccess = () => {
          this.db = request.result;
          logger.info('Database', 'initDB', 'Database Initialized successfully', { dbName: DB_NAME, dbVersion: DB_VERSION });
          resolve(this.db);
        };

        request.onupgradeneeded = (event) => {
          const db = request.result;
          
          // Store for manhwa metadata (fast index)
          if (!db.objectStoreNames.contains('manhwas')) {
            db.createObjectStore('manhwas', { keyPath: 'id' });
          }

          // Store for bulky image blobs (keyed by composite key / id)
          if (!db.objectStoreNames.contains('pages')) {
            // we will use composite index or simply key it as manhwaId_pageNumber
            db.createObjectStore('pages', { keyPath: 'key' });
          }
        };
      } catch (err) {
        console.warn('Could not launch IndexedDB:', err);
        this.isFallback = true;
        reject(err);
      }
    }).then(
      (db) => {
        this.initPromise = null;
        return db;
      },
      (err) => {
        this.initPromise = null;
        throw err;
      }
    );

    return this.initPromise;
  }

  public async saveManhwa(manhwa: Manhwa, pages: ManhwaPage[]): Promise<void> {
    if (this.isFallback) {
      this.memoryStore.manhwas[manhwa.id] = manhwa;
      this.memoryStore.pages[manhwa.id] = pages;
      return;
    }

    const db = await this.initDB();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(['manhwas', 'pages'], 'readwrite');
      
      transaction.onerror = (err) => reject(err);
      transaction.oncomplete = () => resolve();

      const manhwaStore = transaction.objectStore('manhwas');
      const pagesStore = transaction.objectStore('pages');

      // 1. Save manhwa metadata (we strip coverUrl blobs representation before saving metadata,
      // but wait, we can store cover as a Blob in metadata so it is persistent and re-create URL later!)
      // Let's store the first page blob as coverBlob inside metadata for persistence!
      const firstPageBlob = pages[0]?.blob;
      
      const pagesMetadata = pages.map((p) => ({
        pageNumber: p.pageNumber,
        name: p.name,
        mimeType: p.mimeType,
      }));

      // Calculate total size of the uploaded manhwa (pages + cover)
      let calculatedSize = 0;
      if (firstPageBlob instanceof Blob) {
        calculatedSize += firstPageBlob.size;
      }
      pages.forEach((p) => {
        if (p.blob instanceof Blob) {
          calculatedSize += p.blob.size;
        }
      });

      const metadataToSave = {
        ...manhwa,
        coverUrl: '', // Revoked URL, we will generate fresh URL on load
        coverBlob: firstPageBlob,
        pagesMetadata,
        sizeBytes: calculatedSize
      };

      manhwaStore.put(metadataToSave);

      // 2. Save pages
      pages.forEach((page) => {
        pagesStore.put({
          key: `${manhwa.id}_${page.pageNumber}`,
          manhwaId: manhwa.id,
          pageNumber: page.pageNumber,
          name: page.name,
          blob: page.blob,
          mimeType: page.mimeType,
        });
      });
    });
  }

  public async appendManhwaPages(manhwaId: string, newPages: ManhwaPage[]): Promise<void> {
    if (this.isFallback) {
      if (!this.memoryStore.pages[manhwaId]) {
        this.memoryStore.pages[manhwaId] = [];
      }
      this.memoryStore.pages[manhwaId].push(...newPages);
      const manhwa = this.memoryStore.manhwas[manhwaId];
      if (manhwa) {
        manhwa.totalPages = this.memoryStore.pages[manhwaId].length;
        manhwa.pagesMetadata = this.memoryStore.pages[manhwaId].map((p) => ({
          pageNumber: p.pageNumber,
          name: p.name,
          mimeType: p.mimeType,
        }));
        manhwa.sizeBytes = undefined;
      }
      return;
    }

    const db = await this.initDB();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(['manhwas', 'pages'], 'readwrite');
      
      transaction.onerror = (err) => reject(err);
      transaction.oncomplete = () => resolve();

      const manhwaStore = transaction.objectStore('manhwas');
      const pagesStore = transaction.objectStore('pages');

      const getReq = manhwaStore.get(manhwaId);
      getReq.onsuccess = () => {
        const manhwa = getReq.result;
        if (manhwa) {
          const existingMeta = manhwa.pagesMetadata || [];
          
          const newMeta = newPages.map((p) => ({
            pageNumber: p.pageNumber,
            name: p.name,
            mimeType: p.mimeType,
          }));

          const updatedPagesMetadata = [...existingMeta, ...newMeta];
          
          manhwa.totalPages = updatedPagesMetadata.length;
          manhwa.pagesMetadata = updatedPagesMetadata;
          manhwa.lastReadAt = Date.now();
          manhwa.sizeBytes = undefined; // Force recalculation next time
          
          // Ensure we preserve/update coverBlob if it doesn't exist
          if (!manhwa.coverBlob && newPages.length > 0) {
            manhwa.coverBlob = newPages[0].blob;
          }

          manhwaStore.put(manhwa);
        }
      };

      // Put only the new pages inside the pages object store
      newPages.forEach((page) => {
        pagesStore.put({
          key: `${manhwaId}_${page.pageNumber}`,
          manhwaId: manhwaId,
          pageNumber: page.pageNumber,
          name: page.name,
          blob: page.blob,
          mimeType: page.mimeType,
        });
      });
    });
  }

  public async saveManhwaMetadata(manhwa: Manhwa): Promise<void> {
    if (this.isFallback) {
      this.memoryStore.manhwas[manhwa.id] = manhwa;
      return;
    }

    const db = await this.initDB();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(['manhwas'], 'readwrite');
      const store = transaction.objectStore('manhwas');
      
      const getReq = store.get(manhwa.id);
      getReq.onsuccess = () => {
        const existing = getReq.result;
        if (existing) {
          const updated = {
            ...existing,
            title: manhwa.title,
            currentPage: manhwa.currentPage,
            totalPages: manhwa.totalPages,
            lastReadAt: manhwa.lastReadAt || existing.lastReadAt,
            pagesMetadata: manhwa.pagesMetadata || existing.pagesMetadata,
            chapterNames: manhwa.chapterNames !== undefined ? manhwa.chapterNames : existing.chapterNames,
            chapterIndexes: manhwa.chapterIndexes !== undefined ? manhwa.chapterIndexes : existing.chapterIndexes,
            hiddenPages: manhwa.hiddenPages !== undefined ? manhwa.hiddenPages : existing.hiddenPages,
            deletedAt: manhwa.deletedAt !== undefined ? manhwa.deletedAt : existing.deletedAt
          };
          store.put(updated);
        } else {
          store.put(manhwa);
        }
        resolve();
      };
      getReq.onerror = () => reject(getReq.error);
    });
  }

  public async getManhwas(): Promise<Manhwa[]> {
    if (this.isFallback) {
      return Object.values(this.memoryStore.manhwas);
    }

    const db = await this.initDB();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(['manhwas'], 'readonly');
      const store = transaction.objectStore('manhwas');
      const request = store.getAll();

      request.onsuccess = () => {
        const results = request.result;
        const activeIds = new Set<string>();
        // Transform covers back to runtime Object URLs from retrieved Blobs using cached URLs
        const transformed = results.map((item: any) => {
          activeIds.add(item.id);
          let coverUrl = '';
          if (item.coverBlob instanceof Blob) {
            coverUrl = this.getCachedCoverUrl(item.id, item.coverBlob);
          }
          return {
            id: item.id,
            title: item.title,
            coverUrl,
            addedAt: item.addedAt,
            lastReadAt: item.lastReadAt,
            currentPage: item.currentPage,
            totalPages: item.totalPages,
            isSample: item.isSample,
            pagesMetadata: item.pagesMetadata,
            chapterNames: item.chapterNames,
            chapterIndexes: item.chapterIndexes,
            hiddenPages: item.hiddenPages,
            sizeBytes: item.sizeBytes,
            deletedAt: item.deletedAt
          } as Manhwa;
        });

        // Clean up any deleted/removed manhwa cover URLs from memory
        for (const [id, cached] of this.coverUrlCache.entries()) {
          if (!activeIds.has(id)) {
            if (cached.url && cached.url.startsWith('blob:')) {
              try {
                URL.revokeObjectURL(cached.url);
              } catch (e) {}
            }
            this.coverUrlCache.delete(id);
          }
        }

        resolve(transformed);
      };

      request.onerror = () => reject(request.error);
    });
  }

  public async getManhwaPageBlob(manhwaId: string, pageNumber: number): Promise<Blob | null> {
    if (this.isFallback) {
      const p = this.memoryStore.pages[manhwaId]?.find(x => x.pageNumber === pageNumber);
      return p ? p.blob : null;
    }

    const db = await this.initDB();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(['pages'], 'readonly');
      const store = transaction.objectStore('pages');
      const request = store.get(`${manhwaId}_${pageNumber}`);

      request.onsuccess = () => {
        if (request.result && request.result.blob) {
          resolve(request.result.blob);
        } else {
          resolve(null);
        }
      };

      request.onerror = () => reject(request.error);
    });
  }

  public async getManhwaPageRecord(manhwaId: string, pageNumber: number): Promise<ManhwaPage | null> {
    if (this.isFallback) {
      const p = this.memoryStore.pages[manhwaId]?.find(x => x.pageNumber === pageNumber);
      return p ? p : null;
    }

    const db = await this.initDB();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(['pages'], 'readonly');
      const store = transaction.objectStore('pages');
      const request = store.get(`${manhwaId}_${pageNumber}`);

      request.onsuccess = () => {
        if (request.result) {
          resolve({
            pageNumber: request.result.pageNumber,
            name: request.result.name,
            blob: request.result.blob,
            mimeType: request.result.mimeType,
          });
        } else {
          resolve(null);
        }
      };

      request.onerror = () => reject(request.error);
    });
  }

  public async getManhwaPagesRange(manhwaId: string, pageNumbers: number[]): Promise<ManhwaPage[]> {
    if (this.isFallback) {
      const pages = this.memoryStore.pages[manhwaId] || [];
      return pages.filter(p => pageNumbers.includes(p.pageNumber));
    }

    const db = await this.initDB();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(['pages'], 'readonly');
      const store = transaction.objectStore('pages');
      const results: ManhwaPage[] = [];
      if (pageNumbers.length === 0) {
        resolve([]);
        return;
      }

      let completed = 0;
      pageNumbers.forEach((pageNum) => {
        const req = store.get(`${manhwaId}_${pageNum}`);
        req.onsuccess = () => {
          if (req.result) {
            results.push({
              pageNumber: req.result.pageNumber,
              name: req.result.name,
              blob: req.result.blob,
              mimeType: req.result.mimeType,
            });
          }
          completed++;
          if (completed === pageNumbers.length) {
            results.sort((a, b) => a.pageNumber - b.pageNumber);
            resolve(results);
          }
        };
        req.onerror = () => {
          completed++;
          if (completed === pageNumbers.length) {
            results.sort((a, b) => a.pageNumber - b.pageNumber);
            resolve(results);
          }
        };
      });
    });
  }

  public async getManhwaPages(manhwaId: string): Promise<ManhwaPage[]> {
    if (this.isFallback) {
      return this.memoryStore.pages[manhwaId] || [];
    }

    const db = await this.initDB();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(['pages'], 'readonly');
      const store = transaction.objectStore('pages');
      
      // Use a bound key range to fetch all page keys matching the manhwaId prefix in one bulk query
      const range = IDBKeyRange.bound(`${manhwaId}_`, `${manhwaId}_\uffff`);
      const req = store.getAll(range);
      
      req.onsuccess = () => {
        const results = req.result || [];
        const pages: ManhwaPage[] = results.map((item: any) => ({
          pageNumber: item.pageNumber,
          name: item.name,
          blob: item.blob,
          mimeType: item.mimeType,
        }));
        resolve(pages.sort((a, b) => a.pageNumber - b.pageNumber));
      };
      
      req.onerror = () => reject(req.error);
    });
  }

  public async getManhwaPagesMetadata(manhwaId: string): Promise<ManhwaPageMetadata[]> {
    if (this.isFallback) {
      const pages = this.memoryStore.pages[manhwaId] || [];
      return pages.map(p => ({
        pageNumber: p.pageNumber,
        name: p.name,
        mimeType: p.mimeType
      })).sort((a, b) => a.pageNumber - b.pageNumber);
    }

    const db = await this.initDB();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(['pages'], 'readonly');
      const store = transaction.objectStore('pages');
      const range = IDBKeyRange.bound(`${manhwaId}_`, `${manhwaId}_\uffff`);
      
      const results: ManhwaPageMetadata[] = [];
      const req = store.openCursor(range);
      
      req.onsuccess = (event: any) => {
        const cursor = event.target.result;
        if (cursor) {
          const val = cursor.value;
          results.push({
            pageNumber: val.pageNumber,
            name: val.name,
            mimeType: val.mimeType
          });
          cursor.continue();
        } else {
          results.sort((a, b) => a.pageNumber - b.pageNumber);
          resolve(results);
        }
      };
      
      req.onerror = () => reject(req.error);
    });
  }

  public async updateManhwaProgress(manhwaId: string, pageNumber: number): Promise<void> {
    if (this.isFallback) {
      const manhwa = this.memoryStore.manhwas[manhwaId];
      if (manhwa) {
        let validPage = pageNumber;
        if (isNaN(validPage) || validPage < 1) validPage = 1;
        if (manhwa.totalPages && validPage > manhwa.totalPages) validPage = manhwa.totalPages;
        manhwa.currentPage = validPage;
        manhwa.lastReadAt = Date.now();
      }
      return;
    }

    const db = await this.initDB();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(['manhwas'], 'readwrite');
      const store = transaction.objectStore('manhwas');
      const getReq = store.get(manhwaId);

      getReq.onsuccess = () => {
        const manhwa = getReq.result;
        if (manhwa) {
          let validPage = pageNumber;
          if (isNaN(validPage) || validPage < 1) validPage = 1;
          if (manhwa.totalPages && validPage > manhwa.totalPages) validPage = manhwa.totalPages;
          manhwa.currentPage = validPage;
          manhwa.lastReadAt = Date.now();
          store.put(manhwa);
        }
        resolve();
      };
      
      getReq.onerror = () => reject(getReq.error);
    });
  }

  public async updateManhwaCover(manhwaId: string, coverBlob: Blob): Promise<string> {
    if (this.isFallback) {
      const manhwa = this.memoryStore.manhwas[manhwaId];
      if (manhwa) {
        const newUrl = this.getCachedCoverUrl(manhwaId, coverBlob);
        manhwa.coverUrl = newUrl;
        (manhwa as any).coverBlob = coverBlob;
        return manhwa.coverUrl;
      }
      return '';
    }

    const db = await this.initDB();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(['manhwas'], 'readwrite');
      const store = transaction.objectStore('manhwas');
      const getReq = store.get(manhwaId);

      getReq.onsuccess = () => {
        const manhwa = getReq.result;
        if (manhwa) {
          manhwa.coverBlob = coverBlob;
          store.put(manhwa);
          const newUrl = this.getCachedCoverUrl(manhwaId, coverBlob);
          resolve(newUrl);
        } else {
          resolve('');
        }
      };
      
      getReq.onerror = () => reject(getReq.error);
    });
  }

  public async deleteManhwa(manhwaId: string): Promise<void> {
    this.revokeCoverUrl(manhwaId);
    if (this.isFallback) {
      delete this.memoryStore.manhwas[manhwaId];
      if (this.memoryStore.pages[manhwaId]) {
        delete this.memoryStore.pages[manhwaId];
      }
      return;
    }

    const db = await this.initDB();
    const activeStores = Array.from(db.objectStoreNames);

    // 1. Delete from 'manhwas' store in its own independent transaction
    if (activeStores.includes('manhwas')) {
      try {
        await new Promise<void>((resolve, reject) => {
          const tx = db.transaction(['manhwas'], 'readwrite');
          const store = tx.objectStore('manhwas');
          const req = store.delete(manhwaId);
          req.onsuccess = () => resolve();
          req.onerror = () => reject(req.error);
          tx.onerror = () => reject(tx.error);
        });
      } catch (err) {
        console.error('Gagal menghapus metadata manhwa:', err);
      }
    }

    // 2. Delete from 'pages' store in its own independent transaction
    if (activeStores.includes('pages')) {
      try {
        await new Promise<void>((resolve) => {
          const tx = db.transaction(['pages'], 'readwrite');
          const store = tx.objectStore('pages');
          
          // Delete using IDBKeyRange bound
          const range = IDBKeyRange.bound(`${manhwaId}_`, `${manhwaId}_\uffff`);
          const req = store.delete(range);
          
          req.onsuccess = () => resolve();
          req.onerror = (e) => {
            console.warn('Range delete failed on pages, trying fallback sequential delete...', e);
            // Fallback: delete pages 1 to 200 one-by-one inside a transaction
            try {
              const fallbackTx = db.transaction(['pages'], 'readwrite');
              const fbStore = fallbackTx.objectStore('pages');
              for (let i = 1; i <= 200; i++) {
                fbStore.delete(`${manhwaId}_${i}`);
              }
              fallbackTx.oncomplete = () => resolve();
              fallbackTx.onerror = () => resolve();
            } catch (fbErr) {
              resolve();
            }
          };
          tx.onerror = () => resolve();
        });
      } catch (err) {
        console.error('Gagal menghapus halaman manhwa:', err);
      }
    }
  }

  public async moveToRecycleBin(manhwaId: string): Promise<void> {
    if (this.isFallback) {
      if (this.memoryStore.manhwas[manhwaId]) {
        this.memoryStore.manhwas[manhwaId].deletedAt = Date.now();
      }
      return;
    }

    const db = await this.initDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(['manhwas'], 'readwrite');
      const store = tx.objectStore('manhwas');
      const req = store.get(manhwaId);
      req.onsuccess = () => {
        const item = req.result;
        if (item) {
          item.deletedAt = Date.now();
          store.put(item);
        }
        resolve();
      };
      req.onerror = () => reject(req.error);
    });
  }

  public async restoreFromRecycleBin(manhwaId: string): Promise<void> {
    if (this.isFallback) {
      if (this.memoryStore.manhwas[manhwaId]) {
        delete this.memoryStore.manhwas[manhwaId].deletedAt;
      }
      return;
    }

    const db = await this.initDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(['manhwas'], 'readwrite');
      const store = tx.objectStore('manhwas');
      const req = store.get(manhwaId);
      req.onsuccess = () => {
        const item = req.result;
        if (item) {
          delete item.deletedAt;
          store.put(item);
        }
        resolve();
      };
      req.onerror = () => reject(req.error);
    });
  }

  public async emptyRecycleBin(): Promise<void> {
    const all = await this.getManhwas();
    const deletedItems = all.filter(m => !!m.deletedAt);
    for (const item of deletedItems) {
      await this.deleteManhwa(item.id);
    }
  }

  public async deleteChapter(manhwaId: string, startPage: number, endPage: number, totalPagesBefore: number): Promise<ManhwaPage[]> {
    const pageNumbersToDelete: number[] = [];
    for (let i = startPage; i <= endPage; i++) {
      pageNumbersToDelete.push(i);
    }
    return this.deletePages(manhwaId, pageNumbersToDelete, totalPagesBefore);
  }

  public async deletePages(manhwaId: string, pageNumbersToDelete: number[], totalPagesBefore: number): Promise<ManhwaPage[]> {
    const getShiftedPageNumber = (oldPageNum: number) => {
      if (pageNumbersToDelete.includes(oldPageNum)) return -1; // deleted
      const deletedBeforeCount = pageNumbersToDelete.filter(pNum => pNum < oldPageNum).length;
      return oldPageNum - deletedBeforeCount;
    };

    if (this.isFallback) {
      const pages = this.memoryStore.pages[manhwaId] || [];
      const remainingPages = pages.filter(p => !pageNumbersToDelete.includes(p.pageNumber));
      const reindexedPages = remainingPages.map((p, index) => ({
        ...p,
        pageNumber: index + 1
      }));
      this.memoryStore.pages[manhwaId] = reindexedPages;
      const manhwa = this.memoryStore.manhwas[manhwaId];
      if (manhwa) {
        manhwa.totalPages = reindexedPages.length;
        manhwa.sizeBytes = undefined; // Force recalculation next time
        if (manhwa.currentPage > reindexedPages.length) {
          manhwa.currentPage = Math.max(1, reindexedPages.length);
        }
        manhwa.pagesMetadata = reindexedPages.map((p) => ({
          pageNumber: p.pageNumber,
          name: p.name,
          mimeType: p.mimeType,
        }));

        // Shifting and pruning chapter metadata
        const oldIndexes = manhwa.chapterIndexes || {};
        const oldNames = manhwa.chapterNames || {};
        const newIndexes: Record<string, number> = {};
        const newNames: Record<string, string> = {};

        Object.keys(oldIndexes).forEach((key) => {
          if (key.startsWith('start_')) {
            const pageNum = parseInt(key.replace('start_', ''), 10);
            const isDeleted = pageNumbersToDelete.includes(pageNum);
            if (!isDeleted) {
              const shifted = getShiftedPageNumber(pageNum);
              if (shifted > 0) {
                newIndexes[`start_${shifted}`] = oldIndexes[key];
              }
            }
          }
        });

        Object.keys(oldNames).forEach((key) => {
          if (key.startsWith('start_')) {
            const pageNum = parseInt(key.replace('start_', ''), 10);
            const isDeleted = pageNumbersToDelete.includes(pageNum);
            if (!isDeleted) {
              const shifted = getShiftedPageNumber(pageNum);
              if (shifted > 0) {
                newNames[`start_${shifted}`] = oldNames[key];
              }
            }
          }
        });

        manhwa.chapterIndexes = newIndexes;
        manhwa.chapterNames = newNames;
      }
      return reindexedPages;
    }
    
    const db = await this.initDB();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(['manhwas', 'pages'], 'readwrite');
      
      transaction.onerror = (err) => reject(err);
      
      const manhwaStore = transaction.objectStore('manhwas');
      const pagesStore = transaction.objectStore('pages');
      
      const getReq = manhwaStore.get(manhwaId);
      getReq.onsuccess = () => {
        const manhwa = getReq.result;
        if (!manhwa) {
          resolve([]);
          return;
        }

        const oldPagesMeta = manhwa.pagesMetadata || [];
        const reindexedMeta: any[] = [];
        const actions: { oldNum: number; newNum: number; action: 'delete' | 'shift' | 'keep' }[] = [];

        oldPagesMeta.forEach((p: any) => {
          const oldNum = p.pageNumber;
          const newNum = getShiftedPageNumber(oldNum);
          if (newNum === -1) {
            actions.push({ oldNum, newNum, action: 'delete' });
          } else if (newNum === oldNum) {
            actions.push({ oldNum, newNum, action: 'keep' });
            reindexedMeta.push({ ...p, pageNumber: newNum });
          } else {
            actions.push({ oldNum, newNum, action: 'shift' });
            reindexedMeta.push({ ...p, pageNumber: newNum });
          }
        });

        // 1. Delete all pages being permanently deleted
        const deleteActions = actions.filter(a => a.action === 'delete');
        deleteActions.forEach(d => {
          pagesStore.delete(`${manhwaId}_${d.oldNum}`);
        });

        // 2. Perform key shifting in parallel
        const shiftActions = actions.filter(a => a.action === 'shift');

        const finalizeMetadata = () => {
          manhwa.totalPages = reindexedMeta.length;
          if (manhwa.currentPage > reindexedMeta.length) {
            manhwa.currentPage = Math.max(1, reindexedMeta.length);
          }
          
          manhwa.pagesMetadata = reindexedMeta;
          manhwa.sizeBytes = undefined; // Force recalculation next time

          // Shifting and pruning chapter metadata
          const oldIndexes = manhwa.chapterIndexes || {};
          const oldNames = manhwa.chapterNames || {};
          const newIndexes: Record<string, number> = {};
          const newNames: Record<string, string> = {};

          Object.keys(oldIndexes).forEach((key) => {
            if (key.startsWith('start_')) {
              const pageNum = parseInt(key.replace('start_', ''), 10);
              const isDeleted = pageNumbersToDelete.includes(pageNum);
              if (!isDeleted) {
                const shifted = getShiftedPageNumber(pageNum);
                if (shifted > 0) {
                  newIndexes[`start_${shifted}`] = oldIndexes[key];
                }
              }
            }
          });

          Object.keys(oldNames).forEach((key) => {
            if (key.startsWith('start_')) {
              const pageNum = parseInt(key.replace('start_', ''), 10);
              const isDeleted = pageNumbersToDelete.includes(pageNum);
              if (!isDeleted) {
                const shifted = getShiftedPageNumber(pageNum);
                if (shifted > 0) {
                  newNames[`start_${shifted}`] = oldNames[key];
                }
              }
            }
          });

          manhwa.chapterIndexes = newIndexes;
          manhwa.chapterNames = newNames;

          // Check and load coverBlob if first page was modified/deleted
          if (!manhwa.coverBlob || pageNumbersToDelete.includes(1)) {
            if (reindexedMeta.length === 0) {
              manhwa.coverBlob = undefined;
              manhwaStore.put(manhwa);
              finishResolve();
            } else {
              const getCoverPageReq = pagesStore.get(`${manhwaId}_1`);
              getCoverPageReq.onsuccess = () => {
                const coverPageRecord = getCoverPageReq.result;
                if (coverPageRecord && coverPageRecord.blob) {
                  manhwa.coverBlob = coverPageRecord.blob;
                } else {
                  manhwa.coverBlob = undefined;
                }
                manhwaStore.put(manhwa);
                finishResolve();
              };
              getCoverPageReq.onerror = () => {
                manhwa.coverBlob = undefined;
                manhwaStore.put(manhwa);
                finishResolve();
              };
            }
          } else {
            manhwaStore.put(manhwa);
            finishResolve();
          }
        };

        const finishResolve = () => {
          // Return lightweight pages mapping to fit type interface but with empty blobs
          const resultPages = reindexedMeta.map(p => ({
            pageNumber: p.pageNumber,
            name: p.name,
            blob: EMPTY_BLOB,
            mimeType: p.mimeType
          }));
          resolve(resultPages);
        };

        if (shiftActions.length > 0) {
          let completedCount = 0;
          let hasFailed = false;
          const fetchedRecords: { oldNum: number; newNum: number; record: any }[] = [];

          shiftActions.forEach(s => {
            const getPageReq = pagesStore.get(`${manhwaId}_${s.oldNum}`);
            getPageReq.onsuccess = () => {
              if (getPageReq.result) {
                fetchedRecords.push({
                  oldNum: s.oldNum,
                  newNum: s.newNum,
                  record: getPageReq.result
                });
              }
              completedCount++;
              if (completedCount === shiftActions.length) {
                if (hasFailed) {
                  reject(new Error('Failed to shift some pages'));
                  return;
                }
                // Delete all old keys of shifted pages first to avoid collision issues
                fetchedRecords.forEach(fr => {
                  pagesStore.delete(`${manhwaId}_${fr.oldNum}`);
                });
                // Write new keys
                fetchedRecords.forEach(fr => {
                  const rec = fr.record;
                  rec.key = `${manhwaId}_${fr.newNum}`;
                  rec.pageNumber = fr.newNum;
                  pagesStore.put(rec);
                });
                finalizeMetadata();
              }
            };
            getPageReq.onerror = () => {
              hasFailed = true;
              completedCount++;
              if (completedCount === shiftActions.length) {
                reject(new Error('Failed to shift some pages'));
              }
            };
          });
        } else {
          finalizeMetadata();
        }
      };
      getReq.onerror = () => reject(getReq.error);
    });
  }

  public async updateChapterPages(
    manhwaId: string,
    startPage: number,
    endPage: number,
    totalPagesBefore: number,
    newPages: ManhwaPage[]
  ): Promise<ManhwaPage[]> {
    if (this.isFallback) {
      const pages = this.memoryStore.pages[manhwaId] || [];
      const pagesBefore = pages.filter(p => p.pageNumber < startPage);
      const pagesAfter = pages.filter(p => p.pageNumber > endPage);
      const preparedNewPages = newPages.map((p, index) => ({
        ...p,
        pageNumber: startPage + index
      }));
      const oldCount = endPage - startPage + 1;
      const newCount = newPages.length;
      const difference = newCount - oldCount;
      const preparedPagesAfter = pagesAfter.map(p => ({
        ...p,
        pageNumber: p.pageNumber + difference
      }));
      const reindexedPages = [...pagesBefore, ...preparedNewPages, ...preparedPagesAfter];
      this.memoryStore.pages[manhwaId] = reindexedPages;
      const manhwa = this.memoryStore.manhwas[manhwaId];
      if (manhwa) {
        manhwa.totalPages = reindexedPages.length;
        manhwa.sizeBytes = undefined; // Force recalculation next time
        if (manhwa.currentPage > reindexedPages.length) {
          manhwa.currentPage = Math.max(1, reindexedPages.length);
        }
        manhwa.pagesMetadata = reindexedPages.map((p) => ({
          pageNumber: p.pageNumber,
          name: p.name,
          mimeType: p.mimeType,
        }));

        // Adjust chapter metadata
        const oldIndexes = manhwa.chapterIndexes || {};
        const oldNames = manhwa.chapterNames || {};
        const newIndexes: Record<string, number> = {};
        const newNames: Record<string, string> = {};

        Object.keys(oldIndexes).forEach((key) => {
          if (key.startsWith('start_')) {
            const pageNum = parseInt(key.replace('start_', ''), 10);
            if (pageNum === startPage) {
              newIndexes[key] = oldIndexes[key];
            } else if (pageNum > endPage) {
              newIndexes[`start_${pageNum + difference}`] = oldIndexes[key];
            } else if (pageNum < startPage) {
              newIndexes[key] = oldIndexes[key];
            }
          }
        });

        Object.keys(oldNames).forEach((key) => {
          if (key.startsWith('start_')) {
            const pageNum = parseInt(key.replace('start_', ''), 10);
            if (pageNum === startPage) {
              newNames[key] = oldNames[key];
            } else if (pageNum > endPage) {
              newNames[`start_${pageNum + difference}`] = oldNames[key];
            } else if (pageNum < startPage) {
              newNames[key] = oldNames[key];
            }
          }
        });

        manhwa.chapterIndexes = newIndexes;
        manhwa.chapterNames = newNames;
      }
      return reindexedPages;
    }
    
    const db = await this.initDB();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(['manhwas', 'pages'], 'readwrite');
      
      transaction.onerror = (err) => reject(err);
      
      const manhwaStore = transaction.objectStore('manhwas');
      const pagesStore = transaction.objectStore('pages');
      
      const getReq = manhwaStore.get(manhwaId);
      getReq.onsuccess = () => {
        const manhwa = getReq.result;
        if (!manhwa) {
          resolve([]);
          return;
        }

        const oldPagesMeta = manhwa.pagesMetadata || [];
        const oldCount = endPage - startPage + 1;
        const newCount = newPages.length;
        const difference = newCount - oldCount;

        const pagesBeforeMeta = oldPagesMeta.filter((p: any) => p.pageNumber < startPage);
        const pagesAfterMeta = oldPagesMeta.filter((p: any) => p.pageNumber > endPage);

        const preparedNewMeta = newPages.map((p, index) => ({
          pageNumber: startPage + index,
          name: p.name,
          mimeType: p.mimeType,
        }));

        const preparedAfterMeta = pagesAfterMeta.map((p: any) => ({
          ...p,
          pageNumber: p.pageNumber + difference,
        }));

        const reindexedMeta = [...pagesBeforeMeta, ...preparedNewMeta, ...preparedAfterMeta];

        // 1. Delete extra/obsolete page records if database shrunk
        if (difference < 0) {
          for (let i = reindexedMeta.length + 1; i <= totalPagesBefore; i++) {
            pagesStore.delete(`${manhwaId}_${i}`);
          }
        }

        // 2. Overwrite/save the updated range pages directly
        newPages.forEach((page, index) => {
          const targetPageNum = startPage + index;
          pagesStore.put({
            key: `${manhwaId}_${targetPageNum}`,
            manhwaId: manhwaId,
            pageNumber: targetPageNum,
            name: page.name,
            blob: page.blob,
            mimeType: page.mimeType,
          });
        });

        // 3. Shift pagesAfter if difference is non-zero
        const shiftActions = pagesAfterMeta.map((p: any) => ({
          oldNum: p.pageNumber,
          newNum: p.pageNumber + difference
        }));

        const finalizeMetadata = () => {
          manhwa.totalPages = reindexedMeta.length;
          if (manhwa.currentPage > reindexedMeta.length) {
            manhwa.currentPage = Math.max(1, reindexedMeta.length);
          }
          const firstPageBlob = newPages[0]?.blob;
          manhwa.coverBlob = manhwa.coverBlob || firstPageBlob;
          
          manhwa.pagesMetadata = reindexedMeta;
          manhwa.sizeBytes = undefined; // Force recalculation next time

          const oldIndexes = manhwa.chapterIndexes || {};
          const oldNames = manhwa.chapterNames || {};
          const newIndexes: Record<string, number> = {};
          const newNames: Record<string, string> = {};

          Object.keys(oldIndexes).forEach((key) => {
            if (key.startsWith('start_')) {
              const pageNum = parseInt(key.replace('start_', ''), 10);
              if (pageNum === startPage) {
                newIndexes[key] = oldIndexes[key];
              } else if (pageNum > endPage) {
                newIndexes[`start_${pageNum + difference}`] = oldIndexes[key];
              } else if (pageNum < startPage) {
                newIndexes[key] = oldIndexes[key];
              }
            }
          });

          Object.keys(oldNames).forEach((key) => {
            if (key.startsWith('start_')) {
              const pageNum = parseInt(key.replace('start_', ''), 10);
              if (pageNum === startPage) {
                newNames[key] = oldNames[key];
              } else if (pageNum > endPage) {
                newNames[`start_${pageNum + difference}`] = oldNames[key];
              } else if (pageNum < startPage) {
                newNames[key] = oldNames[key];
              }
            }
          });

          manhwa.chapterIndexes = newIndexes;
          manhwa.chapterNames = newNames;
          
          manhwaStore.put(manhwa);

          // Return lightweight pages list
          const resultPages = reindexedMeta.map(p => ({
            pageNumber: p.pageNumber,
            name: p.name,
            blob: EMPTY_BLOB,
            mimeType: p.mimeType
          }));
          resolve(resultPages);
        };

        if (difference !== 0 && shiftActions.length > 0) {
          let completedCount = 0;
          let hasFailed = false;
          const fetchedRecords: { oldNum: number; newNum: number; record: any }[] = [];

          shiftActions.forEach(s => {
            const getPageReq = pagesStore.get(`${manhwaId}_${s.oldNum}`);
            getPageReq.onsuccess = () => {
              if (getPageReq.result) {
                fetchedRecords.push({
                  oldNum: s.oldNum,
                  newNum: s.newNum,
                  record: getPageReq.result
                });
              }
              completedCount++;
              if (completedCount === shiftActions.length) {
                if (hasFailed) {
                  reject(new Error('Failed to shift some pages'));
                  return;
                }
                // Delete all old keys of shifted pages first to avoid collision issues
                fetchedRecords.forEach(fr => {
                  pagesStore.delete(`${manhwaId}_${fr.oldNum}`);
                });
                // Write new keys
                fetchedRecords.forEach(fr => {
                  const rec = fr.record;
                  rec.key = `${manhwaId}_${fr.newNum}`;
                  rec.pageNumber = fr.newNum;
                  pagesStore.put(rec);
                });
                finalizeMetadata();
              }
            };
            getPageReq.onerror = () => {
              hasFailed = true;
              completedCount++;
              if (completedCount === shiftActions.length) {
                reject(new Error('Failed to shift some pages'));
              }
            };
          });
        } else {
          finalizeMetadata();
        }
      };
      getReq.onerror = () => reject(getReq.error);
    });
  }

  public async getManhwasStorageBreakdown(): Promise<{ id: string; title: string; sizeBytes: number }[]> {
    if (this.isFallback) {
      const breakdown = [];
      for (const [id, manhwa] of Object.entries(this.memoryStore.manhwas)) {
        let size = 0;
        if ((manhwa as any).coverBlob instanceof Blob) {
          size += (manhwa as any).coverBlob.size;
        }
        const pages = this.memoryStore.pages[id] || [];
        pages.forEach((p) => {
          if (p.blob instanceof Blob) {
            size += p.blob.size;
          }
        });
        breakdown.push({
          id,
          title: manhwa.title,
          sizeBytes: size,
        });
      }
      return breakdown;
    }

    const db = await this.initDB();
    
    // 1. Get all manhwa metadata (which is extremely fast and light)
    const manhwas: any[] = await new Promise((resolve, reject) => {
      const transaction = db.transaction(['manhwas'], 'readonly');
      const store = transaction.objectStore('manhwas');
      const req = store.getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => reject(req.error);
    });

    const breakdown: { id: string; title: string; sizeBytes: number }[] = [];

    // 2. Loop through each manhwa and read/calculate size
    for (const m of manhwas) {
      let sizeBytes = m.sizeBytes;

      // If sizeBytes is not cached (e.g. old uploads or invalidated), calculate it!
      if (typeof sizeBytes !== 'number') {
        let calculatedSize = 0;
        if (m.coverBlob instanceof Blob) {
          calculatedSize += m.coverBlob.size;
        }

        // Fetch pages size specifically for this manhwa using bound keyRange (ultra-fast index scan)
        const pagesSize: number = await new Promise((resolvePage, rejectPage) => {
          const transaction = db.transaction(['pages'], 'readonly');
          const store = transaction.objectStore('pages');
          const range = IDBKeyRange.bound(`${m.id}_`, `${m.id}_\uffff`);
          const request = store.openCursor(range);
          let sum = 0;

          request.onsuccess = (event: any) => {
            const cursor = event.target.result;
            if (cursor) {
              const page = cursor.value;
              if (page && page.blob instanceof Blob) {
                sum += page.blob.size;
              }
              cursor.continue();
            } else {
              resolvePage(sum);
            }
          };
          request.onerror = () => rejectPage(request.error);
        });

        sizeBytes = calculatedSize + pagesSize;

        // Cache the calculated size back into the manhwa metadata
        try {
          const writeTx = db.transaction(['manhwas'], 'readwrite');
          const store = writeTx.objectStore('manhwas');
          m.sizeBytes = sizeBytes;
          store.put(m);
        } catch (e) {
          console.warn('Failed to cache manhwa sizeBytes:', e);
        }
      }

      breakdown.push({
        id: m.id,
        title: m.title,
        sizeBytes: sizeBytes
      });
    }

    return breakdown.sort((a, b) => b.sizeBytes - a.sizeBytes);
  }
}

export const dbService = new ManhwaDB();
