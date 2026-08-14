/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import JSZip from 'jszip';
import { Manhwa, ManhwaPage } from '../types';
import { logger } from './loggerService';

export const getFileExtension = (name: string): string => {
  return name.split('.').pop()?.toLowerCase() || '';
};

export const getPageFileExtension = (mimeType?: string, fileName?: string, blob?: Blob): string => {
  if (fileName) {
    const extFromName = fileName.split('.').pop()?.toLowerCase();
    if (extFromName && ['webp', 'png', 'jpg', 'jpeg', 'gif', 'bmp', 'avif', 'svg'].includes(extFromName)) {
      return extFromName === 'jpeg' ? 'jpg' : extFromName;
    }
  }
  const mime = mimeType || blob?.type || '';
  if (mime) {
    const clean = mime.toLowerCase().replace('image/', '');
    if (clean === 'jpeg') return 'jpg';
    if (clean) return clean;
  }
  return 'jpg';
};

export const getMimeTypeFromExtension = (ext: string): string => {
  const cleanExt = ext.toLowerCase().replace('.', '');
  if (cleanExt === 'jpg' || cleanExt === 'jpeg') return 'image/jpeg';
  if (cleanExt === 'webp') return 'image/webp';
  if (cleanExt === 'png') return 'image/png';
  if (cleanExt === 'gif') return 'image/gif';
  if (cleanExt === 'bmp') return 'image/bmp';
  if (cleanExt === 'avif') return 'image/avif';
  return `image/${cleanExt}`;
};

export const isImageFile = (name: string): boolean => {
  const ext = getFileExtension(name);
  return ['jpg', 'jpeg', 'png', 'webp', 'gif', 'bmp'].includes(ext);
};

export const naturalSort = (a: string, b: string): number => {
  return a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' });
};

export interface ChapterExportPage {
  pageNumber: number;
  name: string;
  blob: Blob;
  mimeType: string;
}

export class ZipService {
  /**
   * Generates a zip file of selected chapter pages.
   */
  static async exportChapterToZip(
    chapterPages: ChapterExportPage[],
    startPage: number
  ): Promise<Blob> {
    logger.info('Library', 'ZipService.exportChapterToZip', `Exporting chapter to ZIP (${chapterPages.length} pages)`, { startPage, pageCount: chapterPages.length });
    try {
      const zip = new JSZip();
      
      for (const p of chapterPages) {
        const ext = getPageFileExtension(p.mimeType, p.name, p.blob);
        const fileName = p.name || `page_${String(p.pageNumber - startPage + 1).padStart(3, '0')}.${ext}`;
        zip.file(fileName, p.blob, { compression: 'STORE' });
      }
      
      return await zip.generateAsync({ type: 'blob', compression: 'STORE', streamFiles: true });
    } catch (err: any) {
      logger.fatal('Library', 'ZipService.exportChapterToZip', `Failed to export chapter ZIP (pages: ${chapterPages.length}): ${err?.message || String(err)}`, {
        startPage,
        pageCount: chapterPages.length,
        error: String(err)
      }, err?.stack);
      throw err;
    }
  }

  /**
   * Encodes a ZIP as Base64 for native platforms (Capacitor Filesystem).
   */
  static async exportChapterToBase64(
    chapterPages: ChapterExportPage[],
    startPage: number
  ): Promise<string> {
    logger.info('Library', 'ZipService.exportChapterToBase64', `Exporting chapter to Base64 (${chapterPages.length} pages)`, { startPage, pageCount: chapterPages.length });
    try {
      const zip = new JSZip();
      
      for (const p of chapterPages) {
        const ext = getPageFileExtension(p.mimeType, p.name, p.blob);
        const fileName = p.name || `page_${String(p.pageNumber - startPage + 1).padStart(3, '0')}.${ext}`;
        zip.file(fileName, p.blob, { compression: 'STORE' });
      }
      
      return await zip.generateAsync({ type: 'base64', compression: 'STORE', streamFiles: true });
    } catch (err: any) {
      logger.fatal('Library', 'ZipService.exportChapterToBase64', `Failed base64 chapter export: ${err?.message || String(err)}`, {
        startPage,
        pageCount: chapterPages.length,
        error: String(err)
      }, err?.stack);
      throw err;
    }
  }

  /**
   * Generates a complete library backup ZIP containing metadata.json and page blobs.
   */
  static async generateLibraryBackupZip(
    manhwas: Manhwa[],
    fetchPagesFn: (manhwaId: string) => Promise<any[]>,
    onProgress: (percent: number) => void,
    onStatusChange: (status: string) => void,
    isIdLang: boolean
  ): Promise<Blob> {
    logger.info('Library', 'ZipService.generateLibraryBackupZip', `Generating library backup ZIP for ${manhwas.length} manhwas`);
    try {
      const zip = new JSZip();
      
      const backupMetadata = {
        manhwas,
        version: 1,
        exportedAt: Date.now()
      };
      zip.file('metadata.json', JSON.stringify(backupMetadata, null, 2));
      
      const totalItems = manhwas.length;
      let currentItemIdx = 0;
      
      for (const m of manhwas) {
        onStatusChange(isIdLang ? `Mencadangkan halaman: ${m.title}` : `Backing up pages: ${m.title}`);
        const pages = await fetchPagesFn(m.id);
        
        const folder = zip.folder(`pages/${m.id}`);
        if (folder) {
          for (const p of pages) {
            const ext = getPageFileExtension(p.mimeType, p.name, p.blob);
            folder.file(`${p.pageNumber}.${ext}`, p.blob, { binary: true, compression: 'STORE' });
          }
        }
        
        currentItemIdx++;
        onProgress(Math.round((currentItemIdx / totalItems) * 100));
      }
      
      onStatusChange(isIdLang ? 'Mengompresi file cadangan...' : 'Compressing backup zip file...');
      return await zip.generateAsync({ type: 'blob', compression: 'STORE', streamFiles: true }, (metadata) => {
        onProgress(Math.round(metadata.percent));
      });
    } catch (err: any) {
      logger.fatal('Library', 'ZipService.generateLibraryBackupZip', `Memory/CPU overload during library backup ZIP generation: ${err?.message || String(err)}`, {
        manhwasCount: manhwas.length,
        error: String(err)
      }, err?.stack);
      throw err;
    }
  }

  /**
   * Generates a library backup as base64 for native platforms.
   */
  static async generateLibraryBackupBase64(
    manhwas: Manhwa[],
    fetchPagesFn: (manhwaId: string) => Promise<any[]>,
    onProgress: (percent: number) => void,
    onStatusChange: (status: string) => void,
    isIdLang: boolean
  ): Promise<string> {
    const zip = new JSZip();
    
    const backupMetadata = {
      manhwas,
      version: 1,
      exportedAt: Date.now()
    };
    zip.file('metadata.json', JSON.stringify(backupMetadata, null, 2));
    
    const totalItems = manhwas.length;
    let currentItemIdx = 0;
    
    for (const m of manhwas) {
      onStatusChange(isIdLang ? `Mencadangkan halaman: ${m.title}` : `Backing up pages: ${m.title}`);
      const pages = await fetchPagesFn(m.id);
      
      const folder = zip.folder(`pages/${m.id}`);
      if (folder) {
        for (const p of pages) {
          const ext = getPageFileExtension(p.mimeType, p.name, p.blob);
          folder.file(`${p.pageNumber}.${ext}`, p.blob, { binary: true, compression: 'STORE' });
        }
      }
      
      currentItemIdx++;
      onProgress(Math.round((currentItemIdx / totalItems) * 100));
    }
    
    onStatusChange(isIdLang ? 'Mengompresi file cadangan...' : 'Compressing backup zip file...');
    return await zip.generateAsync({ type: 'base64', compression: 'STORE', streamFiles: true }, (metadata) => {
      onProgress(Math.round(metadata.percent));
    });
  }

  /**
   * Extracts pages and metadata from a zip backup file.
   */
  static async parseLibraryBackupZip(file: File | Blob): Promise<{
    manhwas: Manhwa[];
    pagesMap: Record<string, ManhwaPage[]>;
  }> {
    if (!file) {
      throw new Error('No file provided.');
    }
    const zip = new JSZip();
    let content;
    try {
      content = await zip.loadAsync(file);
    } catch (err) {
      console.error('Failed to parse backup ZIP:', err);
      throw new Error('This backup file appears to be corrupted or invalid.');
    }
    
    const metadataFile = content.file('metadata.json');
    if (!metadataFile) {
      throw new Error('Invalid backup file format (metadata.json not found).');
    }
    
    let metadataText;
    try {
      metadataText = await metadataFile.async('text');
    } catch (err) {
      throw new Error('Could not read metadata.json inside the backup file.');
    }
    
    let backupMetadata;
    try {
      backupMetadata = JSON.parse(metadataText);
    } catch (err) {
      throw new Error('The metadata.json file inside the backup is malformed.');
    }
    
    const { manhwas } = backupMetadata;
    if (!Array.isArray(manhwas)) {
      throw new Error('Invalid backup data structure.');
    }

    const pagesMap: Record<string, ManhwaPage[]> = {};

    for (const m of manhwas) {
      const folderPrefix = `pages/${m.id}/`;
      const manhwaPageEntries = Object.keys(content.files).filter(
        (path) => path.startsWith(folderPrefix) && !content.files[path].dir
      );

      if (manhwaPageEntries.length > 0) {
        manhwaPageEntries.sort((a, b) => {
          const fileNameA = a.replace(folderPrefix, '');
          const fileNameB = b.replace(folderPrefix, '');
          const numA = parseInt(fileNameA.split('.')[0]) || 0;
          const numB = parseInt(fileNameB.split('.')[0]) || 0;
          return numA - numB;
        });

        const pages: ManhwaPage[] = [];
        for (let i = 0; i < manhwaPageEntries.length; i++) {
          const entryPath = manhwaPageEntries[i];
          const entryFile = content.files[entryPath];
          if (!entryFile) continue;

          try {
            const rawBlob = await entryFile.async('blob');
            const fileName = entryPath.replace(folderPrefix, '');
            const ext = getFileExtension(fileName) || 'jpg';
            const mimeType = getMimeTypeFromExtension(ext);
            const blob = new Blob([rawBlob], { type: mimeType });
            const num = parseInt(fileName.split('.')[0]) || (i + 1);

            pages.push({
              pageNumber: num,
              name: fileName,
              blob,
              mimeType,
            });
          } catch (e) {
            console.error(`Error reading page ${entryPath} from backup:`, e);
          }
        }
        pagesMap[m.id] = pages;
      }
    }

    return { manhwas, pagesMap };
  }

  /**
   * Extracts comic images from a ZIP/CBZ file as ordered ManhwaPages.
   */
  static async parseChapterZip(
    file: File | Blob,
    onProgress: (percent: number) => void
  ): Promise<ManhwaPage[]> {
    if (!file) {
      throw new Error('No file provided.');
    }
    const zip = new JSZip();
    let content;
    try {
      content = await zip.loadAsync(file);
    } catch (err) {
      console.error('Failed to parse ZIP file:', err);
      throw new Error('This ZIP/CBZ file appears to be corrupted or invalid.');
    }
    
    // Filter list of files belonging to image types
    const imageEntries = Object.keys(content.files).filter(
      (path) => path && content.files[path] && !content.files[path].dir && isImageFile(path)
    );

    if (imageEntries.length === 0) {
      throw new Error('No images (JPG/PNG/WEBP) found in this ZIP/CBZ archive.');
    }

    // Sort alphabetically according to file name to keep reading order correct
    imageEntries.sort(naturalSort);

    const pages: ManhwaPage[] = [];

    for (let j = 0; j < imageEntries.length; j++) {
      const entryPath = imageEntries[j];
      const entryFile = content.files[entryPath];
      if (!entryFile) continue;
      
      const ext = getFileExtension(entryPath);
      const mimeType = getMimeTypeFromExtension(ext);
      let blob: Blob;
      try {
        const rawBlob = await entryFile.async('blob');
        blob = new Blob([rawBlob], { type: mimeType });
      } catch (err) {
        console.error(`Failed to read page image "${entryPath}" inside ZIP:`, err);
        continue; // safely skip a corrupted image rather than crashing the whole import
      }

      pages.push({
        pageNumber: j + 1,
        name: entryPath,
        blob: blob || new Blob([], { type: mimeType }),
        mimeType,
      });

      onProgress(Math.round(((j + 1) / imageEntries.length) * 100));
      // Yield execution to prevent UI lockup and reduce load on device
      await new Promise((resolve) => setTimeout(resolve, 0));
    }

    if (pages.length === 0) {
      throw new Error('No valid images could be read from this ZIP/CBZ archive.');
    }

    return pages;
  }
}
