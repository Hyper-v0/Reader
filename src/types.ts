/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface ManhwaPageMetadata {
  pageNumber: number;
  name: string;
  mimeType: string;
}

export interface Manhwa {
  id: string;
  title: string;
  coverUrl: string; // Blob URL generated at runtime
  addedAt: number;
  lastReadAt?: number;
  currentPage: number;
  totalPages: number;
  isSample?: boolean;
  pagesMetadata?: ManhwaPageMetadata[];
  chapterNames?: Record<string, string>;
  chapterIndexes?: Record<string, number>;
  hiddenPages?: number[];
  sizeBytes?: number;
  deletedAt?: number;
}

export interface ManhwaPage {
  pageNumber: number;
  name: string;
  blob: Blob;
  mimeType: string;
}

export interface ReadingProgress {
  manhwaId: string;
  currentPage: number;
  scrollTop?: number;
  lastReadAt: number;
}

export interface ReaderSettings {
  readingMode: 'vertical' | 'single' | 'double';
  zoomWidth: number; // 30% to 100% of container
  brightness: number; // 30% to 100% overlay
  gapSize: 'none' | 'sm' | 'md' | 'lg';
  reverseDirection: boolean; // right-to-left for single page
  backgroundColor: 'dark' | 'black' | 'cream' | 'light';
  autoscrollSpeed: number; // 0 (disabled) to 10 (fast)
  keepScreenAwake: boolean;
}
