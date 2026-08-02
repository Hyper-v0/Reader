/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef, useMemo } from 'react';
import JSZip from 'jszip';
import { Zip, ZipPassThrough } from 'fflate';
import { Capacitor } from '@capacitor/core';
import { Filesystem, Directory, Encoding } from '@capacitor/filesystem';
import { dbService } from '../../../lib/db';
import { Manhwa, ManhwaPage } from '../../../types';
import { translations } from '../../../lib/translations';
import { detectChapters, ChapterSegment } from '../../../utils/chapterUtils';
import { useTags } from '../../../hooks/useTags';
import { getFileExtension, isImageFile, naturalSort } from '../../../services/zipService';
import { safeLocalStorage, safeJsonParse } from '../../../utils/storage';
import { generateSampleComicPages } from '../services/sampleComicService';
import { LoadingProgressState } from '../components/LoadingProgress';
import { logger } from '../../../services/loggerService';

const EMPTY_BLOB = new Blob();

interface UseLibraryProps {
  currentLang: 'id' | 'en';
  initialManhwaId?: string;
  onClearInitialManhwa?: () => void;
  onRefreshTrigger?: number;
}

export function useLibrary({
  currentLang,
  initialManhwaId,
  onClearInitialManhwa,
  onRefreshTrigger,
}: UseLibraryProps) {
  const [manhwas, setManhwas] = useState<Manhwa[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isEditMode, setIsEditMode] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [loadingMsg, setLoadingMsg] = useState('');
  const [parsingProgress, setParsingProgress] = useState(0);
  const [errorMsg, setErrorMsg] = useState('');
  const [uploadProgressState, setUploadProgressState] = useState<LoadingProgressState>({
    isUploading: false,
    progress: 0,
    title: '',
    status: '',
    type: 'upload_manhwa',
  });
  const [storageUsed, setStorageUsed] = useState<string>('Unknown');
  const [showStorageBreakdown, setShowStorageBreakdown] = useState(false);
  const [storageBreakdownData, setStorageBreakdownData] = useState<{ id: string; title: string; sizeBytes: number }[]>([]);

  const [manhwaToDelete, setManhwaToDelete] = useState<Manhwa | null>(null);
  const [chapterToDelete, setChapterToDelete] = useState<{ chapter: ChapterSegment; manhwa: Manhwa } | null>(null);
  const [deleteManhwaCountdown, setDeleteManhwaCountdown] = useState(0);
  const [deleteChapterCountdown, setDeleteChapterCountdown] = useState(0);
  const [updateChapterCountdown, setUpdateChapterCountdown] = useState(0);

  const [showAppStyler, setShowAppStyler] = useState(false);
  
  const [selectedNumberFilters, setSelectedNumberFilters] = useState<string[]>([]);
  
  // Legacy single number filter helper
  const selectedNumberFilter = selectedNumberFilters[0] || null;
  const setSelectedNumberFilter = (val: string | null) => {
    setSelectedNumberFilters(val ? [val] : []);
  };

  const toggleNumberFilter = (num: string) => {
    setSelectedNumberFilters((prev) =>
      prev.includes(num) ? prev.filter((n) => n !== num) : [...prev, num]
    );
  };
  const [isFilterDropdownOpen, setIsFilterDropdownOpen] = useState(false);
  const [isSortDropdownOpen, setIsSortDropdownOpen] = useState(false);
  const [sortBy, setSortBy] = useState<'terbaru' | 'terlama' | 'terakhir_dibaca' | 'nomor'>('terbaru');
  const [libraryPage, setLibraryPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState<number>(() => {
    const saved = safeLocalStorage.getItem('ManhwaReader_ItemsPerPage');
    return saved ? parseInt(saved, 10) : 10;
  });
  const [isLimitDropdownOpen, setIsLimitDropdownOpen] = useState(false);
  const [isFormatPopupOpen, setIsFormatPopupOpen] = useState(false);
  const [isUploadPopupOpen, setIsUploadPopupOpen] = useState(false);
  const [isRecycleBinOpen, setIsRecycleBinOpen] = useState(false);

  // Tags State and hooks
  const tagsHook = useTags(currentLang);

  // Reset page when search query, filter, sorting, or items per page changes
  useEffect(() => {
    setLibraryPage(1);
  }, [searchQuery, selectedNumberFilters, sortBy, itemsPerPage, tagsHook.selectedTagIds]);

  // Extract all unique numbers from all manhwa titles
  const allNumbers = useMemo(() => {
    const numsSet = new Set<string>();
    manhwas.forEach((m) => {
      const matches = m.title.match(/\d+/g);
      if (matches) {
        matches.forEach((num) => {
          const parsed = parseInt(num, 10).toString();
          numsSet.add(parsed);
        });
      }
    });
    return Array.from(numsSet).sort((a, b) => parseInt(a, 10) - parseInt(b, 10));
  }, [manhwas]);
  
  const isMounted = useRef(true);
  const prevManhwasRef = useRef<Manhwa[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const folderInputRef = useRef<HTMLInputElement>(null);
  const backupInputRef = useRef<HTMLInputElement>(null);

  // Trace and auto-revoke previous cover Object URLs to prevent RAM leakage
  useEffect(() => {
    isMounted.current = true;
    return () => {
      isMounted.current = false;
      // Revoke all remaining covers on final unmount
      prevManhwasRef.current.forEach((m) => {
        if (m.coverUrl && m.coverUrl.startsWith('blob:')) {
          URL.revokeObjectURL(m.coverUrl);
        }
      });
    };
  }, []);

  useEffect(() => {
    const prevManhwas = prevManhwasRef.current;
    
    // Revoke covers of manhwas that are no longer referenced in the active list
    prevManhwas.forEach((oldM) => {
      const isRetained = manhwas.some(newM => newM.coverUrl === oldM.coverUrl);
      if (!isRetained && oldM.coverUrl && oldM.coverUrl.startsWith('blob:')) {
        URL.revokeObjectURL(oldM.coverUrl);
      }
    });

    prevManhwasRef.current = manhwas;
  }, [manhwas]);

  // New chapter details and live appending states
  const [selectedManhwaDetail, setSelectedManhwaDetail] = useState<{
    manhwa: Manhwa;
    chapters: ChapterSegment[];
    pages: ManhwaPage[];
  } | null>(null);
  const [chapterLimit, setChapterLimit] = useState(30);
  const [chapterSearchQuery, setChapterSearchQuery] = useState('');

  useEffect(() => {
    setChapterLimit(30);
    setChapterSearchQuery('');
  }, [selectedManhwaDetail?.manhwa?.id]);

  const [isAppendingChapter, setIsAppendingChapter] = useState(false);
  const [appendProgress, setAppendProgress] = useState(0);
  const [appendFeedback, setAppendFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const chapterFileInputRef = useRef<HTMLInputElement>(null);
  const chapterFolderInputRef = useRef<HTMLInputElement>(null);
  const updateChapterFileInputRef = useRef<HTMLInputElement>(null);
  const updateChapterFolderInputRef = useRef<HTMLInputElement>(null);
  const [chapterToUpdate, setChapterToUpdate] = useState<ChapterSegment | null>(null);

  // Cover Selector States
  const [isCoverSelectorOpen, setIsCoverSelectorOpen] = useState(false);
  const [selectedCoverChapter, setSelectedCoverChapter] = useState<ChapterSegment | null>(null);
  const [selectedCoverPage, setSelectedCoverPage] = useState<number | null>(null);
  const [previewCoverUrl, setPreviewCoverUrl] = useState<string>('');
  const [selectedCoverBlob, setSelectedCoverBlob] = useState<Blob | null>(null);
  const [isSavingCover, setIsSavingCover] = useState(false);

  useEffect(() => {
    return () => {
      if (previewCoverUrl && previewCoverUrl.startsWith('blob:')) {
        URL.revokeObjectURL(previewCoverUrl);
      }
    };
  }, [previewCoverUrl]);

  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [newTitleVal, setNewTitleVal] = useState("");
  const [editingChapterNameIndex, setEditingChapterNameIndex] = useState<number | null>(null);
  const [editingChapterNameVal, setEditingChapterNameVal] = useState<string>("");
  const [editingPagesChapter, setEditingPagesChapter] = useState<any | null>(null);
  const [selectedPagesToDelete, setSelectedPagesToDelete] = useState<number[]>([]);
  const [isDeletingPages, setIsDeletingPages] = useState(false);

  const [customZipChapter, setCustomZipChapter] = useState<{
    manhwaId: string;
    chapterTitle: string;
    startPage: number;
    endPage: number;
  } | null>(null);
  const [customZipStartPage, setCustomZipStartPage] = useState<number>(1);
  const [customZipEndPage, setCustomZipEndPage] = useState<number>(1);
  const [customZipSelectedPages, setCustomZipSelectedPages] = useState<number[]>([]);
  const [customZipName, setCustomZipName] = useState<string>("");
  const [customZipDirectoryHandle, setCustomZipDirectoryHandle] = useState<any | null>(null);
  const [customZipError, setCustomZipError] = useState<string | null>(null);

  const [activeSettingsDropdown, setActiveSettingsDropdown] = useState<string | null>(null);
  const settingsMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!activeSettingsDropdown) return;
    const handleOutsideClick = (e: MouseEvent | TouchEvent) => {
      if (settingsMenuRef.current && !settingsMenuRef.current.contains(e.target as Node)) {
        setActiveSettingsDropdown(null);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick, true);
    document.addEventListener('touchstart', handleOutsideClick, true);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick, true);
      document.removeEventListener('touchstart', handleOutsideClick, true);
    };
  }, [activeSettingsDropdown]);

  const [downloadingChaptersZip, setDownloadingChaptersZip] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (manhwaToDelete) {
      setDeleteManhwaCountdown(5);
      const interval = setInterval(() => {
        setDeleteManhwaCountdown((prev) => {
          if (prev <= 1) {
            clearInterval(interval);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
      return () => clearInterval(interval);
    } else {
      setDeleteManhwaCountdown(0);
    }
  }, [manhwaToDelete]);

  useEffect(() => {
    if (chapterToDelete) {
      setDeleteChapterCountdown(5);
      const interval = setInterval(() => {
        setDeleteChapterCountdown((prev) => {
          if (prev <= 1) {
            clearInterval(interval);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
      return () => clearInterval(interval);
    } else {
      setDeleteChapterCountdown(0);
    }
  }, [chapterToDelete]);

  useEffect(() => {
    if (chapterToUpdate) {
      setUpdateChapterCountdown(5);
      const interval = setInterval(() => {
        setUpdateChapterCountdown((prev) => {
          if (prev <= 1) {
            clearInterval(interval);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
      return () => clearInterval(interval);
    } else {
      setUpdateChapterCountdown(0);
    }
  }, [chapterToUpdate]);

  // Handle mobile gesture back navigation for Library modals
  useEffect(() => {
    const handleBackGesture = (e: Event) => {
      if (chapterToDelete) {
        e.preventDefault();
        setChapterToDelete(null);
      } else if (manhwaToDelete) {
        e.preventDefault();
        setManhwaToDelete(null);
      } else if (editingPagesChapter) {
        e.preventDefault();
        setEditingPagesChapter(null);
      } else if (customZipChapter) {
        e.preventDefault();
        setCustomZipChapter(null);
      } else if (isCoverSelectorOpen) {
        e.preventDefault();
        setIsCoverSelectorOpen(false);
      } else if (isUploadPopupOpen) {
        e.preventDefault();
        setIsUploadPopupOpen(false);
      } else if (isRecycleBinOpen) {
        e.preventDefault();
        setIsRecycleBinOpen(false);
      } else if (tagsHook.isCreateTagPopupOpen) {
        e.preventDefault();
        tagsHook.setIsCreateTagPopupOpen(false);
      } else if (showStorageBreakdown) {
        e.preventDefault();
        setShowStorageBreakdown(false);
      } else if (showAppStyler) {
        e.preventDefault();
        setShowAppStyler(false);
      } else if (selectedManhwaDetail) {
        e.preventDefault();
        setSelectedManhwaDetail(null);
      } else if (activeSettingsDropdown) {
        e.preventDefault();
        setActiveSettingsDropdown(null);
      }
    };

    window.addEventListener('app:back-gesture', handleBackGesture);
    return () => {
      window.removeEventListener('app:back-gesture', handleBackGesture);
    };
  }, [
    chapterToDelete,
    manhwaToDelete,
    editingPagesChapter,
    customZipChapter,
    isCoverSelectorOpen,
    isUploadPopupOpen,
    isRecycleBinOpen,
    tagsHook.isCreateTagPopupOpen,
    showStorageBreakdown,
    showAppStyler,
    selectedManhwaDetail,
    activeSettingsDropdown,
  ]);

  const handleOpenStorageBreakdown = async () => {
    setIsLoading(true);
    setLoadingMsg(currentLang === 'id' ? 'Menghitung rincian penyimpanan...' : 'Calculating storage breakdown...');
    try {
      const data = await dbService.getManhwasStorageBreakdown();
      setStorageBreakdownData(data || []);
      setShowStorageBreakdown(true);
    } catch (err) {
      console.error('Gagal memuat rincian penyimpanan:', err);
      setStorageBreakdownData([]);
      setShowStorageBreakdown(true);
    } finally {
      setIsLoading(false);
    }
  };

  const calculateStorage = async () => {
    if (navigator.storage && navigator.storage.estimate) {
      try {
        const estimate = await navigator.storage.estimate();
        if (estimate.usage !== undefined) {
          const mb = (estimate.usage / (1024 * 1024)).toFixed(1);
          setStorageUsed(`${mb} MB`);
        }
      } catch (err) {
        setStorageUsed('Unknown');
      }
    }
  };

  const loadLibrary = async () => {
    try {
      const list = await dbService.getManhwas();
      if (!isMounted.current) {
        list.forEach((m) => {
          if (m.coverUrl && m.coverUrl.startsWith('blob:')) {
            URL.revokeObjectURL(m.coverUrl);
          }
        });
        return;
      }
      const sorted = list.sort((a, b) => (b.lastReadAt || 0) - (a.lastReadAt || 0));
      setManhwas((prev) => {
        prev.forEach((m) => {
          if (m.coverUrl && m.coverUrl.startsWith('blob:')) {
            URL.revokeObjectURL(m.coverUrl);
          }
        });
        return sorted;
      });

      if (initialManhwaId) {
        const found = sorted.find(m => m.id === initialManhwaId);
        if (found) {
          setIsEditingTitle(false);
          setNewTitleVal(found.title);
          const hasMetadata = !!found.pagesMetadata;
          if (!hasMetadata) {
            setIsLoading(true);
            setLoadingMsg(currentLang === 'id' ? 'Memindai data bab...' : 'Scanning chapter directory...');
          }
          setErrorMsg('');
          try {
            let pagesMetas = found.pagesMetadata;
            if (!pagesMetas) {
              const fullPages = await dbService.getManhwaPages(found.id);
              pagesMetas = fullPages.map(p => ({
                pageNumber: p.pageNumber,
                name: p.name,
                mimeType: p.mimeType
              }));
              found.pagesMetadata = pagesMetas;
              await dbService.saveManhwaMetadata(found);
            }

            const { chaptersList } = detectChapters(
              pagesMetas.map(p => ({ pageNumber: p.pageNumber, name: p.name, objectUrl: '' })),
              found.id,
              currentLang,
              found.chapterNames,
              found.chapterIndexes,
              false
            );
            setSelectedManhwaDetail({
              manhwa: found,
              chapters: chaptersList,
              pages: pagesMetas.map(p => ({
                pageNumber: p.pageNumber,
                name: p.name,
                blob: EMPTY_BLOB,
                mimeType: p.mimeType
              }))
            });
          } catch (err: any) {
            console.error(err);
            setErrorMsg(currentLang === 'id' ? 'Gagal memuat detail komik.' : 'Failed to load comic details.');
          } finally {
            setIsLoading(false);
          }
        }
        onClearInitialManhwa?.();
      }
    } catch (err) {
      console.error('Gagal memuat perpustakaan:', err);
    }
  };

  useEffect(() => {
    loadLibrary();
    calculateStorage();
  }, [onRefreshTrigger]);

  const selectCustomZipDirectory = async () => {
    setCustomZipError(null);
    if (!('showDirectoryPicker' in window)) {
      setCustomZipError(currentLang === 'id' 
        ? 'Peramban Anda tidak mendukung pemilihan folder langsung.' 
        : 'Your browser does not support the File System Access API for direct directory selection.'
      );
      return;
    }
    try {
      const handle = await (window as any).showDirectoryPicker({
        mode: 'readwrite'
      });
      setCustomZipDirectoryHandle(handle);
    } catch (err: any) {
      if (err.name === 'AbortError') {
        console.log('User cancelled the directory selection');
        return;
      }
      console.error('Failed to pick directory:', err);
      
      const isIframeErr = err.message?.includes('sub frame') || err.message?.includes('Cross-origin') || (typeof window !== 'undefined' && window.self !== window.top);
      if (isIframeErr) {
        setCustomZipError(currentLang === 'id'
          ? 'Peramban memblokir akses folder dalam mode Pratinjau (Iframe). Silakan klik tombol "Buka di Tab Baru" di kanan atas layar untuk membukanya langsung di tab mandiri agar Anda dapat memilih folder penyimpanan lokal!'
          : 'The browser blocks folder access in Preview mode (Iframe). Please click the "Open in New Tab" button in the top right of the screen to open the app directly in a standalone tab so you can select your local folder!'
        );
      } else {
        setCustomZipError(currentLang === 'id'
          ? `Gagal memilih folder: ${err.message}`
          : `Failed to select directory: ${err.message}`
        );
      }
    }
  };

  const downloadChapterAsFolder = async (manhwaId: string, chapterTitle: string, startPage: number, endPage: number, specificPages?: number[]) => {
    const key = `${manhwaId}_${startPage}_${endPage}`;
    if (downloadingChaptersZip[key]) return;
    
    setDownloadingChaptersZip(prev => ({ ...prev, [key]: true }));
    setIsLoading(true);
    setParsingProgress(0);
    setLoadingMsg(
      currentLang === 'id'
        ? `Menyiapkan folder bab: ${chapterTitle}...`
        : `Preparing chapter folder: ${chapterTitle}...`
    );

    try {
      let targetPageNumbers: number[] = [];
      if (specificPages && specificPages.length > 0) {
        targetPageNumbers = [...specificPages].sort((a, b) => a - b);
      } else {
        for (let pNum = startPage; pNum <= endPage; pNum++) {
          targetPageNumbers.push(pNum);
        }
      }

      logger.info('Library', 'downloadChapterAsFolder', `Started chapter folder generation for "${chapterTitle}"`, {
        manhwaId,
        chapterTitle,
        startPage,
        endPage,
        totalPages: targetPageNumbers.length,
        isCustomPages: !!(specificPages && specificPages.length > 0),
      });
      
      if (targetPageNumbers.length === 0) {
        logger.warn('Library', 'downloadChapterAsFolder', 'Target page numbers empty for chapter export', { manhwaId, chapterTitle });
        alert(currentLang === 'id' ? 'Tidak ada halaman ditemukan untuk bab ini.' : 'No pages found for this chapter.');
        setDownloadingChaptersZip(prev => ({ ...prev, [key]: false }));
        setIsLoading(false);
        setLoadingMsg('');
        setParsingProgress(0);
        return;
      }
      
      const sanitizedTitle = chapterTitle.replace(/[\/\\?%*:|"<>]/g, '').trim().replace(/\s+/g, ' ');
      const folderName = `ManhwaReader/${sanitizedTitle || 'chapter'}`;

      const isNative = Capacitor.isNativePlatform();
      let customChapterDirHandle: any = null;

      if (!isNative) {
        let dirHandleToUse = customZipDirectoryHandle;
        
        if (!dirHandleToUse && 'showDirectoryPicker' in window) {
           try {
              dirHandleToUse = await (window as any).showDirectoryPicker({ mode: 'readwrite' });
           } catch (e: any) {
              if (e.name !== 'AbortError') {
                 logger.warn('Library', 'downloadChapterAsFolder', 'showDirectoryPicker failed', { error: String(e) });
              }
           }
        }
        
        if (!dirHandleToUse) {
           alert(currentLang === 'id' ? 'Browser ini tidak mendukung penyimpanan folder secara langsung atau Anda membatalkan pemilihan folder. Harap gunakan Chrome/Edge Chromium.' : 'This browser does not support direct folder saving or you cancelled the folder selection. Please use Chrome/Edge Chromium.');
           setDownloadingChaptersZip(prev => ({ ...prev, [key]: false }));
           setIsLoading(false);
           setLoadingMsg('');
           setParsingProgress(0);
           return;
        }

        try {
          const options = { mode: 'readwrite' };
          const permissionStatus = await dirHandleToUse.queryPermission(options);
          if (permissionStatus !== 'granted') {
            const reqStatus = await dirHandleToUse.requestPermission(options);
            if (reqStatus !== 'granted') throw new Error('Permission denied');
          }
          const appDir = await dirHandleToUse.getDirectoryHandle('ManhwaReader', { create: true });
          customChapterDirHandle = await appDir.getDirectoryHandle(sanitizedTitle || 'chapter', { create: true });
        } catch (e: any) {
          logger.warn('Library', 'downloadChapterAsFolder', 'Direct directory folder creation failed', { error: String(e) });
          alert(currentLang === 'id' ? 'Gagal membuat/mengakses folder penyimpanan.' : 'Failed to create/access storage folder.');
          setDownloadingChaptersZip(prev => ({ ...prev, [key]: false }));
          setIsLoading(false);
          setLoadingMsg('');
          setParsingProgress(0);
          return;
        }
      }
      
      let processedCount = 0;
      
      for (const pNum of targetPageNumbers) {
         const page = await dbService.getManhwaPageRecord(manhwaId, pNum);
         if (!page || !page.blob) continue;
         
         const extension = page.blob.type ? page.blob.type.split('/')[1] : 'jpg';
         const ext = extension === 'jpeg' ? 'jpg' : extension;
         const fileName = `page_${String(pNum - startPage + 1).padStart(3, '0')}.${ext}`;
         
         if (isNative) {
           const reader = new FileReader();
           const base64Data = await new Promise<string>((resolve) => {
              reader.onload = () => resolve((reader.result as string).split(',')[1]);
              reader.readAsDataURL(page.blob);
           });
           
           await Filesystem.writeFile({
             path: `${folderName}/${fileName}`,
             data: base64Data,
             directory: Directory.Documents,
             recursive: true
           });
         } else if (customChapterDirHandle) {
           const fileHandle = await customChapterDirHandle.getFileHandle(fileName, { create: true });
           const writable = await fileHandle.createWritable();
           await writable.write(page.blob);
           await writable.close();
         }
         
         processedCount++;
         setParsingProgress(Math.round((processedCount / targetPageNumbers.length) * 100));
         setLoadingMsg(
            currentLang === 'id'
              ? `Menyimpan gambar (${processedCount}/${targetPageNumbers.length})...`
              : `Saving images (${processedCount}/${targetPageNumbers.length})...`
         );
         
         await new Promise(resolve => setTimeout(resolve, 5)); // Allow UI to update
      }
      
      if (processedCount === 0) {
        logger.warn('Library', 'downloadChapterAsFolder', 'No page blob data was retrieved from storage', { manhwaId, chapterTitle });
        alert(currentLang === 'id' ? 'Tidak ada data halaman gambar yang berhasil dibaca.' : 'No page image data could be loaded.');
        setDownloadingChaptersZip(prev => ({ ...prev, [key]: false }));
        setIsLoading(false);
        setLoadingMsg('');
        setParsingProgress(0);
        return;
      }
      
      if (isNative) {
        setParsingProgress(100);
        setLoadingMsg(currentLang === 'id' ? `Unduhan selesai! Disimpan ke Documents/${folderName}` : `Download complete! Saved to Documents/${folderName}`);
        logger.info('Library', 'downloadChapterAsFolder', `Chapter saved to Documents folder: ${folderName}`, { manhwaId, folderName });
        alert(currentLang === 'id' ? `Bab berhasil disimpan!\nFolder: Documents/${folderName}` : `Chapter successfully saved!\nFolder: Documents/${folderName}`);
      } else if (customChapterDirHandle) {
         setParsingProgress(100);
         logger.info('Library', 'downloadChapterAsFolder', `Chapter saved to directory handle folder: ${sanitizedTitle}`);
         setLoadingMsg(currentLang === 'id' ? `Unduhan bab selesai! (Folder: ${sanitizedTitle})` : `Chapter download complete! (Folder: ${sanitizedTitle})`);
         alert(currentLang === 'id' ? `Bab berhasil disimpan!\nFolder: ManhwaReader/${sanitizedTitle}` : `Chapter successfully saved!\nFolder: ManhwaReader/${sanitizedTitle}`);
      }
    } catch (err: any) {
      logger.error('Library', 'downloadChapterAsFolder', `Failed to download chapter folder: ${chapterTitle}`, {
        manhwaId,
        chapterTitle,
        startPage,
        endPage,
        errorMessage: err?.message || String(err),
      }, err?.stack);

      alert(currentLang === 'id' ? `Gagal mengunduh bab sebagai Folder: ${err?.message || 'Error'}` : `Failed to download chapter as Folder: ${err?.message || 'Error'}`);
    } finally {
      setDownloadingChaptersZip(prev => ({ ...prev, [key]: false }));
      setTimeout(() => {
        setIsLoading(false);
        setLoadingMsg('');
        setParsingProgress(0);
      }, 1200);
    }
  };

  const downloadBatchChaptersAsFolder = async (manhwa: Manhwa, chaptersToExport: ChapterSegment[]) => {
    setUploadProgressState({
      isUploading: true,
      progress: 0,
      title: currentLang === 'id' ? 'Ekspor Massal' : 'Batch Export',
      status: currentLang === 'id' ? 'Menyiapkan ekspor bab massal...' : 'Preparing batch chapter export...',
      type: 'batch_export'
    });

    try {
      const isNative = Capacitor.isNativePlatform();
      let customBatchDirHandle: any = null;

      if (!isNative) {
        let dirHandleToUse = customZipDirectoryHandle;
        
        if (!dirHandleToUse && 'showDirectoryPicker' in window) {
           try {
              dirHandleToUse = await (window as any).showDirectoryPicker({ mode: 'readwrite' });
           } catch (e: any) {
              if (e.name !== 'AbortError') {
                 logger.warn('Library', 'downloadBatchChaptersAsFolder', 'showDirectoryPicker failed', { error: String(e) });
              }
           }
        }
        
        if (!dirHandleToUse) {
           alert(currentLang === 'id' ? 'Membatalkan pemilihan folder.' : 'Folder selection cancelled.');
           setUploadProgressState(prev => ({ ...prev, isUploading: false }));
           return;
        }

        try {
          const options = { mode: 'readwrite' };
          const permissionStatus = await dirHandleToUse.queryPermission(options);
          if (permissionStatus !== 'granted') {
            const reqStatus = await dirHandleToUse.requestPermission(options);
            if (reqStatus !== 'granted') throw new Error('Permission denied');
          }
          const appDir = await dirHandleToUse.getDirectoryHandle('ManhwaReader', { create: true });
          const sanitizedManhwaTitle = manhwa.title.replace(/[\/\\?%*:|"<>]/g, '').trim().replace(/\s+/g, ' ') || 'comic';
          customBatchDirHandle = await appDir.getDirectoryHandle(sanitizedManhwaTitle, { create: true });
        } catch (e: any) {
          logger.warn('Library', 'downloadBatchChaptersAsFolder', 'Direct directory folder creation failed', { error: String(e) });
          alert(currentLang === 'id' ? 'Gagal membuat/mengakses folder penyimpanan.' : 'Failed to create/access storage folder.');
          setUploadProgressState(prev => ({ ...prev, isUploading: false }));
          return;
        }
      }

      let totalPages = 0;
      chaptersToExport.forEach(ch => {
        totalPages += (ch.endPage - ch.startPage + 1);
      });
      let processedCount = 0;

      const sanitizedManhwaTitle = manhwa.title.replace(/[\/\\?%*:|"<>]/g, '').trim().replace(/\s+/g, ' ') || 'comic';

      for (const ch of chaptersToExport) {
        const sanitizedTitle = ch.title.replace(/[\/\\?%*:|"<>]/g, '').trim().replace(/\s+/g, ' ') || 'chapter';
        const folderName = `ManhwaReader/${sanitizedManhwaTitle}/${sanitizedTitle}`;
        let chapterDirHandle: any = null;

        if (!isNative && customBatchDirHandle) {
          chapterDirHandle = await customBatchDirHandle.getDirectoryHandle(sanitizedTitle, { create: true });
        }

        for (let pNum = ch.startPage; pNum <= ch.endPage; pNum++) {
           const page = await dbService.getManhwaPageRecord(manhwa.id, pNum);
           if (!page || !page.blob) {
              processedCount++;
              continue;
           }
           
           const extension = page.blob.type ? page.blob.type.split('/')[1] : 'jpg';
           const ext = extension === 'jpeg' ? 'jpg' : extension;
           const fileName = `page_${String(pNum - ch.startPage + 1).padStart(3, '0')}.${ext}`;
           
           if (isNative) {
             const reader = new FileReader();
             const base64Data = await new Promise<string>((resolve) => {
                reader.onload = () => resolve((reader.result as string).split(',')[1]);
                reader.readAsDataURL(page.blob);
             });
             
             await Filesystem.writeFile({
               path: `${folderName}/${fileName}`,
               data: base64Data,
               directory: Directory.Documents,
               recursive: true
             });
           } else if (chapterDirHandle) {
             const fileHandle = await chapterDirHandle.getFileHandle(fileName, { create: true });
             const writable = await fileHandle.createWritable();
             await writable.write(page.blob);
             await writable.close();
           }
           
           processedCount++;
           setUploadProgressState(prev => ({
             ...prev,
             progress: Math.round((processedCount / totalPages) * 100),
             status: currentLang === 'id' 
               ? `Menyimpan gambar (${processedCount}/${totalPages})...` 
               : `Saving images (${processedCount}/${totalPages})...`
           }));
           
           await new Promise(resolve => setTimeout(resolve, 5));
        }
      }
      
      setUploadProgressState(prev => ({ ...prev, progress: 100 }));
      if (isNative) {
        const dest = `Documents/ManhwaReader/${sanitizedManhwaTitle}`;
        setUploadProgressState(prev => ({ ...prev, status: currentLang === 'id' ? `Unduhan selesai! Disimpan ke ${dest}` : `Download complete! Saved to ${dest}` }));
        alert(currentLang === 'id' ? `Ekspor massal berhasil!\nFolder: ${dest}` : `Batch export successful!\nFolder: ${dest}`);
      } else {
        setUploadProgressState(prev => ({ ...prev, status: currentLang === 'id' ? `Unduhan massal selesai!` : `Batch download complete!` }));
        alert(currentLang === 'id' ? `Ekspor massal berhasil disimpan!` : `Batch export successfully saved!`);
      }

    } catch (err: any) {
      logger.error('Library', 'downloadBatchChaptersAsFolder', `Failed to download batch chapters: ${err?.message}`, { error: err });
      alert(currentLang === 'id' ? `Gagal mengunduh massal: ${err?.message}` : `Failed to batch download: ${err?.message}`);
    } finally {
      setTimeout(() => {
        setUploadProgressState(prev => ({ ...prev, isUploading: false, progress: 0 }));
      }, 1200);
    }
  };

  const exportLibraryBackup = async () => {
    setIsLoading(true);
    setParsingProgress(0);
    setLoadingMsg(currentLang === 'id' ? 'Menyiapkan file cadangan...' : 'Preparing backup files...');
    logger.info('Library', 'exportLibraryBackup', 'Starting full library backup export');
    try {
      const folderName = `ManhwaReader_Backup_${new Date().toISOString().split('T')[0]}`;
      const isNative = Capacitor.isNativePlatform();
      let customBackupDirHandle: any = null;

      if (!isNative) {
        if ('showDirectoryPicker' in window) {
           try {
              const rootHandle = await (window as any).showDirectoryPicker({ mode: 'readwrite' });
              const options = { mode: 'readwrite' };
              const permissionStatus = await rootHandle.queryPermission(options);
              if (permissionStatus !== 'granted') {
                const reqStatus = await rootHandle.requestPermission(options);
                if (reqStatus !== 'granted') throw new Error('Permission denied');
              }
              customBackupDirHandle = await rootHandle.getDirectoryHandle(folderName, { create: true });
           } catch (e: any) {
              if (e.name !== 'AbortError') {
                 logger.warn('Library', 'exportLibraryBackup', 'showDirectoryPicker failed', { error: String(e) });
              }
           }
        }
        
        if (!customBackupDirHandle) {
           alert(currentLang === 'id' ? 'Browser ini tidak mendukung penyimpanan folder secara langsung atau Anda membatalkan pemilihan folder. Harap gunakan Chrome/Edge Chromium.' : 'This browser does not support direct folder saving or you cancelled the folder selection. Please use Chrome/Edge Chromium.');
           setIsLoading(false);
           setLoadingMsg('');
           setParsingProgress(0);
           return;
        }
      } else {
        try {
          const perm = await Filesystem.requestPermissions();
          if (perm.publicStorage !== 'granted') {
             logger.warn('Library', 'exportLibraryBackup', 'Storage permission not granted');
          }
        } catch (e) {}
      }

      const list = await dbService.getManhwas();
      
      const backupMetadata = {
        manhwas: list,
        tags: safeJsonParse(safeLocalStorage.getItem('ManhwaReader_Tags'), []),
        manhwaTags: safeJsonParse(safeLocalStorage.getItem('ManhwaReader_ManhwaTags'), {}),
        version: 2,
        exportedAt: Date.now()
      };
      
      if (isNative) {
         await Filesystem.writeFile({
             path: `${folderName}/metadata.json`,
             data: JSON.stringify(backupMetadata, null, 2),
             directory: Directory.Documents,
             recursive: true,
             encoding: Encoding.UTF8
         });
      } else {
         const metaFileHandle = await customBackupDirHandle.getFileHandle('metadata.json', { create: true });
         const metaWritable = await metaFileHandle.createWritable();
         await metaWritable.write(JSON.stringify(backupMetadata, null, 2));
         await metaWritable.close();
      }
      
      let totalItems = list.length;
      let currentItemIdx = 0;
      
      for (const m of list) {
        setLoadingMsg(currentLang === 'id' ? `Mencadangkan komik: ${m.title}` : `Backing up comic: ${m.title}`);
        
        const pages = await dbService.getManhwaPages(m.id);
        
        for (const p of pages) {
           const ext = p.mimeType.split('/').pop() || 'jpg';
           const pageFileName = `pages/${m.id}/${p.pageNumber}.${ext}`;
           
           if (isNative) {
                 const reader = new FileReader();
                 const base64Data = await new Promise<string>((resolve) => {
                    reader.onload = () => resolve((reader.result as string).split(',')[1]);
                    reader.readAsDataURL(p.blob);
                 });
                 await Filesystem.writeFile({ 
                     path: `${folderName}/${pageFileName}`, 
                     data: base64Data, 
                     directory: Directory.Documents,
                     recursive: true
                 });
           } else {
              const pagesDirHandle = await customBackupDirHandle.getDirectoryHandle('pages', { create: true });
              const comicDirHandle = await pagesDirHandle.getDirectoryHandle(m.id, { create: true });
              const pageFileHandle = await comicDirHandle.getFileHandle(`${p.pageNumber}.${ext}`, { create: true });
              const writable = await pageFileHandle.createWritable();
              await writable.write(p.blob);
              await writable.close();
           }
           
           await new Promise(resolve => setTimeout(resolve, 5));
        }
        
        currentItemIdx++;
        setParsingProgress(Math.round((currentItemIdx / totalItems) * 100));
      }
      
      if (isNative) {
        setLoadingMsg(currentLang === 'id' ? 'Cadangan berhasil disimpan!' : 'Backup successfully saved!');
        logger.info('Library', 'exportLibraryBackup', `Backup saved to Documents: ${folderName}`);
        alert(currentLang === 'id'
          ? `Folder cadangan berhasil disimpan ke penyimpanan lokal perangkat!\nFolder: Documents/${folderName}`
          : `Backup folder successfully saved directly to device storage!\nFolder: Documents/${folderName}`
        );
      } else {
        setLoadingMsg(currentLang === 'id' ? 'Cadangan berhasil disimpan!' : 'Backup successfully saved!');
        logger.info('Library', 'exportLibraryBackup', `Backup saved to folder: ${folderName}`);
        alert(currentLang === 'id'
          ? `Folder cadangan berhasil disimpan!\nFolder: ${folderName}`
          : `Backup folder successfully saved!\nFolder: ${folderName}`
        );
      }
    } catch (err: any) {
      logger.error('Library', 'exportLibraryBackup', `Failed to export library backup folder: ${err?.message || String(err)}`, {
        error: String(err)
      }, err?.stack);

      console.error('Gagal mencadangkan:', err);
      setErrorMsg(currentLang === 'id' ? `Gagal mencadangkan database: ${err.message}` : `Failed to backup library: ${err.message}`);
    } finally {
      setIsLoading(false);
    }
  };

  const importLibraryBackup = async (file: File) => {
    setIsLoading(true);
    setParsingProgress(0);
    setLoadingMsg(currentLang === 'id' ? 'Membaca file cadangan...' : 'Reading backup file...');
    try {
      const zip = new JSZip();
      const content = await zip.loadAsync(file);
      
      const metadataFile = content.file('metadata.json');
      if (!metadataFile) {
        throw new Error(currentLang === 'id' ? 'Format file cadangan tidak valid (metadata.json tidak ditemukan).' : 'Invalid backup file format (metadata.json not found).');
      }
      
      const metadataText = await metadataFile.async('text');
      const backupMetadata = JSON.parse(metadataText);
      
      const { manhwas: backupManhwas, tags: backupTags, manhwaTags: backupManhwaTags } = backupMetadata;
      if (!Array.isArray(backupManhwas)) {
        throw new Error(currentLang === 'id' ? 'Data cadangan tidak valid.' : 'Invalid backup data.');
      }

      // Restore/merge tags from backup if available
      if (Array.isArray(backupTags) && backupTags.length > 0) {
        const currentTags = [...tagsHook.tags];
        backupTags.forEach((bTag: any) => {
          if (!currentTags.some(t => t.id === bTag.id || t.name.toLowerCase() === bTag.name.toLowerCase())) {
            currentTags.push(bTag);
          }
        });
        safeLocalStorage.setItem('ManhwaReader_Tags', JSON.stringify(currentTags));
        tagsHook.setTags(currentTags);
      }

      if (backupManhwaTags && typeof backupManhwaTags === 'object') {
        const currentManhwaTags = { ...tagsHook.manhwaTags };
        Object.keys(backupManhwaTags).forEach((mId) => {
          currentManhwaTags[mId] = backupManhwaTags[mId];
        });
        safeLocalStorage.setItem('ManhwaReader_ManhwaTags', JSON.stringify(currentManhwaTags));
        tagsHook.setManhwaTags(currentManhwaTags);
      }
      
      let importedCount = 0;
      const totalToImport = backupManhwas.length;
      
      for (const m of backupManhwas) {
        setLoadingMsg(currentLang === 'id' ? `Memulihkan komik: ${m.title}` : `Restoring comic: ${m.title}`);
        
        const pagesFolder = content.folder(`pages/${m.id}`);
        if (!pagesFolder) continue;
        
        const pages: ManhwaPage[] = [];
        const fileKeys = Object.keys(content.files).filter(
          (pathKey) => pathKey.startsWith(`pages/${m.id}/`) && !content.files[pathKey].dir
        );
        
        fileKeys.sort((a, b) => {
          const numA = parseInt(a.substring(a.lastIndexOf('/') + 1).split('.')[0]) || 0;
          const numB = parseInt(b.substring(b.lastIndexOf('/') + 1).split('.')[0]) || 0;
          return numA - numB;
        });
        
        for (let i = 0; i < fileKeys.length; i++) {
          const path = fileKeys[i];
          const entryFile = content.files[path];
          const blob = await entryFile.async('blob');
          const fileName = path.substring(path.lastIndexOf('/') + 1);
          const pageNum = parseInt(fileName.split('.')[0]) || (i + 1);
          const ext = fileName.split('.').pop() || 'jpg';
          const mimeType = `image/${ext === 'jpg' || ext === 'jpeg' ? 'jpeg' : ext}`;
          
          pages.push({
            pageNumber: pageNum,
            name: fileName,
            blob,
            mimeType
          });
          await new Promise((resolve) => setTimeout(resolve, 0));
        }
        
        await dbService.saveManhwa(m, pages);
        importedCount++;
        setParsingProgress(Math.round((importedCount / totalToImport) * 100));
      }
      
      await loadLibrary();
      await calculateStorage();
      
      setLoadingMsg(currentLang === 'id' ? 'Pustaka berhasil dipulihkan!' : 'Library successfully restored!');
      setTimeout(() => {
        setIsLoading(false);
      }, 1000);
    } catch (err: any) {
      console.error('Gagal memulihkan cadangan:', err);
      setErrorMsg(currentLang === 'id' ? `Gagal memulihkan cadangan: ${err.message}` : `Failed to restore backup: ${err.message}`);
      setIsLoading(false);
    }
  };

  const handleCardClick = async (manhwa: Manhwa) => {
    setIsEditingTitle(false);
    setNewTitleVal(manhwa.title);
    setIsLoading(true);
    setLoadingMsg(currentLang === 'id' ? 'Memindai data bab...' : 'Scanning chapter directory...');
    setErrorMsg('');
    try {
      let pagesMetas = manhwa.pagesMetadata;
      if (!pagesMetas) {
        const fullPages = await dbService.getManhwaPages(manhwa.id);
        pagesMetas = fullPages.map(p => ({
          pageNumber: p.pageNumber,
          name: p.name,
          mimeType: p.mimeType
        }));
        manhwa.pagesMetadata = pagesMetas;
        await dbService.saveManhwaMetadata(manhwa);
      }

      const { chaptersList } = detectChapters(
        pagesMetas.map(p => ({ pageNumber: p.pageNumber, name: p.name, objectUrl: '' })),
        manhwa.id,
        currentLang,
        manhwa.chapterNames,
        manhwa.chapterIndexes,
        false
      );
      setSelectedManhwaDetail({
        manhwa,
        chapters: chaptersList,
        pages: pagesMetas.map(p => ({
          pageNumber: p.pageNumber,
          name: p.name,
          blob: EMPTY_BLOB,
          mimeType: p.mimeType
        }))
      });
    } catch (err: any) {
      console.error(err);
      setErrorMsg(currentLang === 'id' ? 'Gagal memuat detail komik.' : 'Failed to load comic details.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleAppendChapter = async (file: File) => {
    if (!selectedManhwaDetail) return;

    const cleanZipName = file.name.substring(0, file.name.lastIndexOf('.')) || file.name;
    const activeManhwa = selectedManhwaDetail.manhwa;
    const existingMetas = activeManhwa.pagesMetadata || [];

    const existingChaptersRes = detectChapters(
      existingMetas.map(p => ({ pageNumber: p.pageNumber, name: p.name, objectUrl: '' })),
      activeManhwa.id,
      currentLang,
      activeManhwa.chapterNames,
      activeManhwa.chapterIndexes
    );

    const chapterAlreadyExists = existingChaptersRes.chaptersList.some(
      (ch) => ch.title.toLowerCase().trim() === cleanZipName.toLowerCase().trim()
    );

    if (chapterAlreadyExists) {
      const msg = currentLang === 'id' 
        ? `Bab "${cleanZipName}" sudah ada di komik ini! Unggahan bab dibatalkan untuk mencegah duplikasi.` 
        : `Chapter "${cleanZipName}" already exists in this comic! Chapter upload canceled to prevent duplicate.`;
      alert(msg);
      setAppendFeedback({
        type: 'error',
        message: msg
      });
      setTimeout(() => setAppendFeedback(null), 5000);
      return;
    }

    setIsAppendingChapter(true);
    setAppendProgress(0);
    setAppendFeedback(null);

    setUploadProgressState({
      isUploading: true,
      progress: 0,
      title: cleanZipName,
      status: currentLang === 'id' ? 'Mengekstrak berkas bab baru...' : 'Extracting new chapter files...',
      type: 'append_chapter',
    });

    try {
      const zip = new JSZip();
      const content = await zip.loadAsync(file);
      
      const imageEntries = Object.keys(content.files).filter(
        (path) => !content.files[path].dir && isImageFile(path)
      );

      if (imageEntries.length === 0) {
        throw new Error(currentLang === 'id' ? 'Tidak ditemukan gambar (JPG/PNG/WEBP) di dalam ZIP ini.' : 'No images (JPG/PNG/WEBP) found in this ZIP archive.');
      }

      imageEntries.sort(naturalSort);

      const maxExistingChapterNum = existingChaptersRes.chaptersList.reduce((max, ch) => Math.max(max, ch.index), 0);
      const nextChapterNum = maxExistingChapterNum > 0 ? maxExistingChapterNum + 1 : existingChaptersRes.chaptersList.length + 1;

      const customPrefix = `${cleanZipName}/`;

      const duplicateFiles: string[] = [];
      for (const entryPath of imageEntries) {
        const targetPageName = `${customPrefix}${entryPath}`;
        if (existingMetas.some(p => p.name.toLowerCase().trim() === targetPageName.toLowerCase().trim())) {
          duplicateFiles.push(entryPath);
        }
      }

      if (duplicateFiles.length > 0) {
        const msg = currentLang === 'id'
          ? `File bab sudah diunggah! Beberapa file (seperti "${duplicateFiles[0]}") sudah ada dalam komik ini.`
          : `Chapter files already uploaded! Some files (such as "${duplicateFiles[0]}") already exist in this comic.`;
        alert(msg);
        throw new Error(msg);
      }

      const offset = existingMetas.length;
      const newPages: ManhwaPage[] = [];

      for (let j = 0; j < imageEntries.length; j++) {
        const entryPath = imageEntries[j];
        const entryFile = content.files[entryPath];
        const blob = await entryFile.async('blob');
        const ext = getFileExtension(entryPath);
        const mimeType = `image/${ext === 'jpeg' || ext === 'jpg' ? 'jpeg' : ext}`;

        newPages.push({
          pageNumber: offset + j + 1,
          name: `${customPrefix}${entryPath}`,
          blob,
          mimeType,
        });

        const pct = Math.round(((j + 1) / imageEntries.length) * 100);
        setAppendProgress(pct);
        setUploadProgressState(prev => ({
          ...prev,
          progress: pct,
          status: currentLang === 'id'
            ? `Mengunggah halaman bab (${j + 1}/${imageEntries.length})...`
            : `Uploading chapter pages (${j + 1}/${imageEntries.length})...`
        }));
        await new Promise((resolve) => setTimeout(resolve, 0));
      }

      await dbService.appendManhwaPages(activeManhwa.id, newPages);

      const updatedPagesMetadata = [
        ...existingMetas,
        ...newPages.map(p => ({
          pageNumber: p.pageNumber,
          name: p.name,
          mimeType: p.mimeType
        }))
      ];

      const updatedIndexes = { ...(activeManhwa.chapterIndexes || {}) };
      updatedIndexes[`start_${offset + 1}`] = nextChapterNum;

      const updatedNames = { ...(activeManhwa.chapterNames || {}) };
      updatedNames[`start_${offset + 1}`] = cleanZipName;

      const updatedManhwa: Manhwa = {
        ...activeManhwa,
        totalPages: updatedPagesMetadata.length,
        pagesMetadata: updatedPagesMetadata,
        lastReadAt: Date.now(),
        chapterIndexes: updatedIndexes,
        chapterNames: updatedNames,
      };

      const { chaptersList } = detectChapters(
        updatedPagesMetadata.map(p => ({ pageNumber: p.pageNumber, name: p.name, objectUrl: '' })),
        activeManhwa.id,
        currentLang,
        updatedManhwa.chapterNames,
        updatedManhwa.chapterIndexes,
        false
      );

      setSelectedManhwaDetail({
        manhwa: updatedManhwa,
        chapters: chaptersList,
        pages: updatedPagesMetadata.map(p => ({
          pageNumber: p.pageNumber,
          name: p.name,
          blob: EMPTY_BLOB,
          mimeType: p.mimeType
        }))
      });

      await loadLibrary();
      await calculateStorage();

      setUploadProgressState(prev => ({
        ...prev,
        progress: 100,
        status: currentLang === 'id' ? `Bab "${cleanZipName}" berhasil ditambahkan!` : `Chapter "${cleanZipName}" added successfully!`
      }));
    } catch (err: any) {
      console.error(err);
      if (err.message) {
        alert(err.message);
      }
      setAppendFeedback({
        type: 'error',
        message: err.message || (currentLang === 'id' ? 'Gagal menambahkan bab baru.' : 'Failed to append new chapter.')
      });
      setTimeout(() => setAppendFeedback(null), 5000);
    } finally {
      setIsAppendingChapter(false);
      setAppendProgress(0);
      setTimeout(() => {
        setUploadProgressState(prev => ({ ...prev, isUploading: false }));
      }, 1500);
    }
  };

  const handleAppendChapterFolder = async (files: FileList) => {
    if (!selectedManhwaDetail) return;

    const activeManhwa = selectedManhwaDetail.manhwa;
    const existingMetas = activeManhwa.pagesMetadata || [];
    
    const imageFiles = Array.from(files).filter((file) => isImageFile(file.name));

    if (imageFiles.length === 0) {
      const msg = currentLang === 'id' ? 'Tidak ditemukan file gambar yang valid dalam folder yang dipilih.' : 'No valid image files found in the selected folder.';
      alert(msg);
      setAppendFeedback({ type: 'error', message: msg });
      setTimeout(() => setAppendFeedback(null), 5000);
      return;
    }

    imageFiles.sort((a, b) => naturalSort(a.name, b.name));

    let cleanFolderName = '';
    if (imageFiles[0] && (imageFiles[0] as any).webkitRelativePath) {
      const pathParts = (imageFiles[0] as any).webkitRelativePath.split('/');
      if (pathParts.length > 1) {
        cleanFolderName = pathParts[0];
      }
    }
    if (!cleanFolderName) {
      cleanFolderName = currentLang === 'id' ? 'Bab Tambahan Folder' : 'Folder Added Chapter';
    }

    const existingChaptersRes = detectChapters(
      existingMetas.map(p => ({ pageNumber: p.pageNumber, name: p.name, objectUrl: '' })),
      activeManhwa.id,
      currentLang,
      activeManhwa.chapterNames,
      activeManhwa.chapterIndexes
    );

    const chapterAlreadyExists = existingChaptersRes.chaptersList.some(
      (ch) => ch.title.toLowerCase().trim() === cleanFolderName.toLowerCase().trim()
    );

    if (chapterAlreadyExists) {
      const msg = currentLang === 'id' 
        ? `Bab "${cleanFolderName}" sudah ada di komik ini! Unggahan bab dibatalkan untuk mencegah duplikasi.` 
        : `Chapter "${cleanFolderName}" already exists in this comic! Chapter upload canceled to prevent duplicate.`;
      alert(msg);
      setAppendFeedback({ type: 'error', message: msg });
      setTimeout(() => setAppendFeedback(null), 5000);
      return;
    }

    setIsAppendingChapter(true);
    setAppendProgress(0);
    setAppendFeedback(null);

    setUploadProgressState({
      isUploading: true,
      progress: 0,
      title: cleanFolderName,
      status: currentLang === 'id' ? 'Membaca folder bab baru...' : 'Reading new chapter folder...',
      type: 'append_chapter',
    });

    try {
      const maxExistingChapterNum = existingChaptersRes.chaptersList.reduce((max, ch) => Math.max(max, ch.index), 0);
      const nextChapterNum = maxExistingChapterNum > 0 ? maxExistingChapterNum + 1 : existingChaptersRes.chaptersList.length + 1;

      const customPrefix = `${cleanFolderName}/`;

      const duplicateFiles: string[] = [];
      for (const file of imageFiles) {
        const targetPageName = `${customPrefix}${file.name}`;
        if (existingMetas.some(p => p.name.toLowerCase().trim() === targetPageName.toLowerCase().trim())) {
          duplicateFiles.push(file.name);
        }
      }

      if (duplicateFiles.length > 0) {
        const msg = currentLang === 'id'
          ? `File bab sudah diunggah! Beberapa file (seperti "${duplicateFiles[0]}") sudah ada dalam komik ini.`
          : `Chapter files already uploaded! Some files (such as "${duplicateFiles[0]}") already exist in this comic.`;
        alert(msg);
        throw new Error(msg);
      }

      const offset = existingMetas.length;
      const newPages: ManhwaPage[] = [];

      for (let j = 0; j < imageFiles.length; j++) {
        const file = imageFiles[j];
        newPages.push({
          pageNumber: offset + j + 1,
          name: `${customPrefix}${file.name}`,
          blob: file,
          mimeType: file.type || 'image/jpeg',
        });

        const pct = Math.round(((j + 1) / imageFiles.length) * 100);
        setAppendProgress(pct);
        setUploadProgressState(prev => ({
          ...prev,
          progress: pct,
          status: currentLang === 'id'
            ? `Mengunggah halaman bab (${j + 1}/${imageFiles.length})...`
            : `Uploading chapter pages (${j + 1}/${imageFiles.length})...`
        }));
        await new Promise((resolve) => setTimeout(resolve, 0));
      }

      await dbService.appendManhwaPages(activeManhwa.id, newPages);

      const updatedPagesMetadata = [
        ...existingMetas,
        ...newPages.map(p => ({
          pageNumber: p.pageNumber,
          name: p.name,
          mimeType: p.mimeType
        }))
      ];

      const updatedIndexes = { ...(activeManhwa.chapterIndexes || {}) };
      updatedIndexes[`start_${offset + 1}`] = nextChapterNum;

      const updatedNames = { ...(activeManhwa.chapterNames || {}) };
      updatedNames[`start_${offset + 1}`] = cleanFolderName;

      const updatedManhwa: Manhwa = {
        ...activeManhwa,
        totalPages: updatedPagesMetadata.length,
        pagesMetadata: updatedPagesMetadata,
        lastReadAt: Date.now(),
        chapterIndexes: updatedIndexes,
        chapterNames: updatedNames,
      };

      const { chaptersList } = detectChapters(
        updatedPagesMetadata.map(p => ({ pageNumber: p.pageNumber, name: p.name, objectUrl: '' })),
        activeManhwa.id,
        currentLang,
        updatedManhwa.chapterNames,
        updatedManhwa.chapterIndexes,
        false
      );

      setSelectedManhwaDetail({
        manhwa: updatedManhwa,
        chapters: chaptersList,
        pages: updatedPagesMetadata.map(p => ({
          pageNumber: p.pageNumber,
          name: p.name,
          blob: EMPTY_BLOB,
          mimeType: p.mimeType
        }))
      });

      await loadLibrary();
      await calculateStorage();

      setUploadProgressState(prev => ({
        ...prev,
        progress: 100,
        status: currentLang === 'id' ? `Bab "${cleanFolderName}" berhasil ditambahkan!` : `Chapter "${cleanFolderName}" added successfully!`
      }));
    } catch (err: any) {
      console.error(err);
      setAppendFeedback({
        type: 'error',
        message: err.message || (currentLang === 'id' ? 'Gagal menambahkan bab baru dari folder.' : 'Failed to append new chapter from folder.')
      });
      setTimeout(() => setAppendFeedback(null), 4000);
    } finally {
      setIsAppendingChapter(false);
      setAppendProgress(0);
      setTimeout(() => {
        setUploadProgressState(prev => ({ ...prev, isUploading: false }));
      }, 1500);
    }
  };

  const handleUpdateChapterFiles = async (ch: any, file: File) => {
    if (!selectedManhwaDetail) return;
    setIsAppendingChapter(true);
    setAppendProgress(0);
    setAppendFeedback(null);

    const cleanZipName = file.name.substring(0, file.name.lastIndexOf('.')) || file.name;

    setUploadProgressState({
      isUploading: true,
      progress: 0,
      title: `${ch.title} (${cleanZipName})`,
      status: currentLang === 'id' ? 'Memperbarui berkas bab...' : 'Updating chapter files...',
      type: 'update_chapter',
    });

    try {
      const activeManhwa = selectedManhwaDetail.manhwa;
      const totalPagesBefore = activeManhwa.totalPages;
      
      const zip = new JSZip();
      const content = await zip.loadAsync(file);
      
      const imageEntries = Object.keys(content.files).filter(
        (path) => !content.files[path].dir && isImageFile(path)
      );

      if (imageEntries.length === 0) {
        throw new Error(currentLang === 'id' ? 'Tidak ditemukan gambar (JPG/PNG/WEBP) di dalam ZIP ini.' : 'No images (JPG/PNG/WEBP) found in this ZIP archive.');
      }

      imageEntries.sort(naturalSort);

      const customPrefix = `${cleanZipName}/`;

      const newPages: ManhwaPage[] = [];

      for (let j = 0; j < imageEntries.length; j++) {
        const entryPath = imageEntries[j];
        const entryFile = content.files[entryPath];
        const blob = await entryFile.async('blob');
        const ext = getFileExtension(entryPath);
        const mimeType = `image/${ext === 'jpeg' || ext === 'jpg' ? 'jpeg' : ext}`;

        newPages.push({
          pageNumber: ch.startPage + j,
          name: `${customPrefix}${entryPath}`,
          blob,
          mimeType,
        });

        const pct = Math.round(((j + 1) / imageEntries.length) * 100);
        setAppendProgress(pct);
        setUploadProgressState(prev => ({
          ...prev,
          progress: pct,
          status: currentLang === 'id'
            ? `Memperbarui gambar bab (${j + 1}/${imageEntries.length})...`
            : `Updating chapter images (${j + 1}/${imageEntries.length})...`
        }));
        await new Promise((resolve) => setTimeout(resolve, 0));
      }

      const reindexedPages = await dbService.updateChapterPages(
        activeManhwa.id,
        ch.startPage,
        ch.endPage,
        totalPagesBefore,
        newPages
      );

      const updatedManhwas = await dbService.getManhwas();
      const updatedManhwa = updatedManhwas.find(m => m.id === activeManhwa.id);
      if (!updatedManhwa) throw new Error('Failed to load updated manhwa metadata.');

      const { chaptersList } = detectChapters(
        reindexedPages.map(p => ({ pageNumber: p.pageNumber, name: p.name, objectUrl: '' })),
        activeManhwa.id,
        currentLang,
        updatedManhwa.chapterNames,
        updatedManhwa.chapterIndexes,
        false
      );

      setSelectedManhwaDetail({
        manhwa: updatedManhwa,
        chapters: chaptersList,
        pages: reindexedPages.map(p => ({
          pageNumber: p.pageNumber,
          name: p.name,
          blob: EMPTY_BLOB,
          mimeType: p.mimeType
        }))
      });

      setChapterToUpdate(null);

      await loadLibrary();
      await calculateStorage();

      setUploadProgressState(prev => ({
        ...prev,
        progress: 100,
        status: currentLang === 'id' ? `Pembaruan bab (${ch.title}) berhasil!` : `Chapter update (${ch.title}) successful!`
      }));
    } catch (err: any) {
      console.error('Failed to update chapter pages:', err);
      setAppendFeedback({
        type: 'error',
        message: err.message || translations[currentLang].updateChapterFail
      });
      setTimeout(() => setAppendFeedback(null), 4000);
    } finally {
      setIsAppendingChapter(false);
      setAppendProgress(0);
      setTimeout(() => {
        setUploadProgressState(prev => ({ ...prev, isUploading: false }));
      }, 1500);
    }
  };

  const handleUpdateChapterFolder = async (ch: any, files: FileList) => {
    if (!selectedManhwaDetail) return;
    setIsAppendingChapter(true);
    setAppendProgress(0);
    setAppendFeedback(null);

    try {
      const activeManhwa = selectedManhwaDetail.manhwa;
      const totalPagesBefore = activeManhwa.totalPages;
      
      const imageFiles = Array.from(files).filter((file) => isImageFile(file.name));

      if (imageFiles.length === 0) {
        throw new Error(currentLang === 'id' ? 'Tidak ditemukan file gambar yang valid dalam folder yang dipilih.' : 'No valid image files found in the selected folder.');
      }

      imageFiles.sort((a, b) => naturalSort(a.name, b.name));

      let cleanFolderName = '';
      if (imageFiles[0] && (imageFiles[0] as any).webkitRelativePath) {
        const pathParts = (imageFiles[0] as any).webkitRelativePath.split('/');
        if (pathParts.length > 1) {
          cleanFolderName = pathParts[0];
        }
      }
      if (!cleanFolderName) {
        cleanFolderName = ch.title;
      }

      setUploadProgressState({
        isUploading: true,
        progress: 0,
        title: `${ch.title} (${cleanFolderName})`,
        status: currentLang === 'id' ? 'Memperbarui file bab dari folder...' : 'Updating chapter files from folder...',
        type: 'update_chapter',
      });

      const customPrefix = `${cleanFolderName}/`;

      const newPages: ManhwaPage[] = [];

      for (let j = 0; j < imageFiles.length; j++) {
        const file = imageFiles[j];
        newPages.push({
          pageNumber: ch.startPage + j,
          name: `${customPrefix}${file.name}`,
          blob: file,
          mimeType: file.type || 'image/jpeg',
        });

        const pct = Math.round(((j + 1) / imageFiles.length) * 100);
        setAppendProgress(pct);
        setUploadProgressState(prev => ({
          ...prev,
          progress: pct,
          status: currentLang === 'id'
            ? `Memperbarui gambar bab (${j + 1}/${imageFiles.length})...`
            : `Updating chapter images (${j + 1}/${imageFiles.length})...`
        }));
        await new Promise((resolve) => setTimeout(resolve, 0));
      }

      const reindexedPages = await dbService.updateChapterPages(
        activeManhwa.id,
        ch.startPage,
        ch.endPage,
        totalPagesBefore,
        newPages
      );

      const updatedManhwas = await dbService.getManhwas();
      const updatedManhwa = updatedManhwas.find(m => m.id === activeManhwa.id);
      if (!updatedManhwa) throw new Error('Failed to load updated manhwa metadata.');

      const { chaptersList } = detectChapters(
        reindexedPages.map(p => ({ pageNumber: p.pageNumber, name: p.name, objectUrl: '' })),
        activeManhwa.id,
        currentLang,
        updatedManhwa.chapterNames,
        updatedManhwa.chapterIndexes,
        false
      );

      setSelectedManhwaDetail({
        manhwa: updatedManhwa,
        chapters: chaptersList,
        pages: reindexedPages.map(p => ({
          pageNumber: p.pageNumber,
          name: p.name,
          blob: EMPTY_BLOB,
          mimeType: p.mimeType
        }))
      });

      setChapterToUpdate(null);

      await loadLibrary();
      await calculateStorage();

      setUploadProgressState(prev => ({
        ...prev,
        progress: 100,
        status: currentLang === 'id' ? `Pembaruan bab (${ch.title}) berhasil!` : `Chapter update (${ch.title}) successful!`
      }));
    } catch (err: any) {
      console.error('Failed to update chapter pages:', err);
      setAppendFeedback({
        type: 'error',
        message: err.message || translations[currentLang].updateChapterFail
      });
      setTimeout(() => setAppendFeedback(null), 4000);
    } finally {
      setIsAppendingChapter(false);
      setAppendProgress(0);
      setTimeout(() => {
        setUploadProgressState(prev => ({ ...prev, isUploading: false }));
      }, 1500);
    }
  };

  const handleCoverPageChange = async (pageNum: number) => {
    if (!selectedManhwaDetail) return;
    try {
      const blob = await dbService.getManhwaPageBlob(selectedManhwaDetail.manhwa.id, pageNum);
      if (blob) {
        if (previewCoverUrl && previewCoverUrl.startsWith('blob:')) {
          URL.revokeObjectURL(previewCoverUrl);
        }
        const url = URL.createObjectURL(blob);
        setPreviewCoverUrl(url);
        setSelectedCoverBlob(blob);
        setSelectedCoverPage(pageNum);
      }
    } catch (err) {
      console.error("Gagal memuat pratinjau halaman:", err);
    }
  };

  const handleOpenCoverSelector = () => {
    if (!selectedManhwaDetail) return;
    const firstCh = selectedManhwaDetail.chapters[0] || null;
    setSelectedCoverChapter(firstCh);
    setIsCoverSelectorOpen(true);
    if (firstCh) {
      handleCoverPageChange(firstCh.startPage);
    } else if (selectedManhwaDetail.pages.length > 0) {
      handleCoverPageChange(1);
    }
  };

  const handleSaveCover = async () => {
    if (!selectedManhwaDetail || !selectedCoverBlob) return;
    setIsSavingCover(true);
    try {
      const newUrl = await dbService.updateManhwaCover(selectedManhwaDetail.manhwa.id, selectedCoverBlob);
      if (newUrl) {
        const updatedManhwa = {
          ...selectedManhwaDetail.manhwa,
          coverUrl: newUrl
        };
        setSelectedManhwaDetail({
          ...selectedManhwaDetail,
          manhwa: updatedManhwa
        });
        
        await loadLibrary();
        
        setAppendFeedback({
          type: 'success',
          message: currentLang === 'id' ? 'Gambar sampul berhasil diubah!' : 'Cover image changed successfully!'
        });
        setTimeout(() => setAppendFeedback(null), 4000);
        setIsCoverSelectorOpen(false);
      }
    } catch (err) {
      console.error("Gagal mengubah sampul:", err);
      setAppendFeedback({
        type: 'error',
        message: currentLang === 'id' ? 'Gagal mengubah gambar sampul.' : 'Failed to change cover image.'
      });
      setTimeout(() => setAppendFeedback(null), 4000);
    } finally {
      setIsSavingCover(false);
    }
  };

  const handleRenameTitle = async () => {
    if (!selectedManhwaDetail) return;
    const trimmedTitle = newTitleVal.trim();
    if (!trimmedTitle) {
      setAppendFeedback({
        type: 'error',
        message: currentLang === 'id' ? 'Judul tidak boleh kosong!' : 'Title cannot be empty!'
      });
      setTimeout(() => setAppendFeedback(null), 4000);
      return;
    }

    try {
      const updatedManhwa = {
        ...selectedManhwaDetail.manhwa,
        title: trimmedTitle
      };
      await dbService.saveManhwaMetadata(updatedManhwa);
      
      setSelectedManhwaDetail({
        ...selectedManhwaDetail,
        manhwa: updatedManhwa
      });
      
      setAppendFeedback({
        type: 'success',
        message: currentLang === 'id' ? 'Judul berhasil diubah!' : 'Title renamed successfully!'
      });
      setTimeout(() => setAppendFeedback(null), 4000);
      
      setIsEditingTitle(false);
      await loadLibrary();
    } catch (err: any) {
      console.error('Failed to rename title:', err);
      setAppendFeedback({
        type: 'error',
        message: currentLang === 'id' ? 'Gagal mengubah judul.' : 'Failed to rename title.'
      });
      setTimeout(() => setAppendFeedback(null), 4000);
    }
  };

  const handleSaveChapterNameChange = async (ch: any) => {
    if (!selectedManhwaDetail) return;
    const trimmed = editingChapterNameVal.trim();
    if (!trimmed) {
      setAppendFeedback({
        type: 'error',
        message: currentLang === 'id' ? 'Nama bab tidak boleh kosong!' : 'Chapter name cannot be empty!'
      });
      setTimeout(() => setAppendFeedback(null), 4000);
      return;
    }

    try {
      const activeManhwa = selectedManhwaDetail.manhwa;
      const currentNames = { ...(activeManhwa.chapterNames || {}) };
      
      currentNames[`start_${ch.startPage}`] = trimmed;

      const updatedManhwa = {
        ...activeManhwa,
        chapterNames: currentNames
      };

      await dbService.saveManhwaMetadata(updatedManhwa);

      const { chaptersList } = detectChapters(
        selectedManhwaDetail.pages.map(p => ({ pageNumber: p.pageNumber, name: p.name, objectUrl: '' })),
        selectedManhwaDetail.manhwa.id,
        currentLang,
        currentNames,
        activeManhwa.chapterIndexes || {},
        false
      );

      setSelectedManhwaDetail({
        ...selectedManhwaDetail,
        manhwa: updatedManhwa,
        chapters: chaptersList
      });

      setEditingChapterNameIndex(null);
      setAppendFeedback({
        type: 'success',
        message: currentLang === 'id' ? 'Nama bab berhasil diubah!' : 'Chapter name changed successfully!'
      });
      setTimeout(() => setAppendFeedback(null), 4000);
      await loadLibrary();
    } catch (err) {
      console.error('Failed to change chapter name:', err);
      setAppendFeedback({
        type: 'error',
        message: currentLang === 'id' ? 'Gagal mengubah nama bab.' : 'Failed to change chapter name.'
      });
      setTimeout(() => setAppendFeedback(null), 4000);
    }
  };

  const handleHidePages = async () => {
    if (!selectedManhwaDetail || !editingPagesChapter || selectedPagesToDelete.length === 0) return;
    setIsDeletingPages(true);
    try {
      const currentHidden = selectedManhwaDetail.manhwa.hiddenPages || [];
      const newHiddenPages = Array.from(new Set([...currentHidden, ...selectedPagesToDelete])).sort((a, b) => a - b);
      
      const updatedManhwa = {
        ...selectedManhwaDetail.manhwa,
        hiddenPages: newHiddenPages
      };
      await dbService.saveManhwaMetadata(updatedManhwa);
      
      setSelectedManhwaDetail({
        ...selectedManhwaDetail,
        manhwa: updatedManhwa
      });
      
      setSelectedPagesToDelete([]);
      
      setAppendFeedback({
        type: 'success',
        message: currentLang === 'id' ? 'Halaman terpilih berhasil disembunyikan!' : 'Selected pages hidden successfully!'
      });
      setTimeout(() => setAppendFeedback(null), 3000);
      
      await loadLibrary();
    } catch (err) {
      console.error('Failed to hide pages:', err);
      setAppendFeedback({
        type: 'error',
        message: currentLang === 'id' ? 'Gagal menyembunyikan halaman.' : 'Failed to hide pages.'
      });
      setTimeout(() => setAppendFeedback(null), 3000);
    } finally {
      setIsDeletingPages(false);
    }
  };

  const handleUnhidePages = async () => {
    if (!selectedManhwaDetail || !editingPagesChapter || selectedPagesToDelete.length === 0) return;
    setIsDeletingPages(true);
    try {
      const currentHidden = selectedManhwaDetail.manhwa.hiddenPages || [];
      const newHiddenPages = currentHidden.filter(pNum => !selectedPagesToDelete.includes(pNum)).sort((a, b) => a - b);
      
      const updatedManhwa = {
        ...selectedManhwaDetail.manhwa,
        hiddenPages: newHiddenPages
      };
      await dbService.saveManhwaMetadata(updatedManhwa);
      
      setSelectedManhwaDetail({
        ...selectedManhwaDetail,
        manhwa: updatedManhwa
      });
      
      setSelectedPagesToDelete([]);
      
      setAppendFeedback({
        type: 'success',
        message: currentLang === 'id' ? 'Halaman terpilih berhasil ditampilkan kembali!' : 'Selected pages unhidden successfully!'
      });
      setTimeout(() => setAppendFeedback(null), 3000);
      
      await loadLibrary();
    } catch (err) {
      console.error('Failed to unhide pages:', err);
      setAppendFeedback({
        type: 'error',
        message: currentLang === 'id' ? 'Gagal menampilkan kembali halaman.' : 'Failed to unhide pages.'
      });
      setTimeout(() => setAppendFeedback(null), 3000);
    } finally {
      setIsDeletingPages(false);
    }
  };

  const handleDeletePages = async () => {
    if (!selectedManhwaDetail || !editingPagesChapter || selectedPagesToDelete.length === 0) return;
    setIsDeletingPages(true);
    try {
      const manhwaId = selectedManhwaDetail.manhwa.id;
      const totalPagesBefore = selectedManhwaDetail.manhwa.totalPages;
      
      const reindexedPages = await dbService.deletePages(manhwaId, selectedPagesToDelete, totalPagesBefore);

      const allManhwas = await dbService.getManhwas();
      const updatedManhwa = allManhwas.find(m => m.id === manhwaId);

      const pagesMetas = reindexedPages.map(p => ({
        pageNumber: p.pageNumber,
        name: p.name,
        mimeType: p.mimeType
      }));
      
      const { chaptersList } = detectChapters(
        pagesMetas.map(p => ({ pageNumber: p.pageNumber, name: p.name, objectUrl: '' })),
        manhwaId,
        currentLang,
        updatedManhwa?.chapterNames || {},
        updatedManhwa?.chapterIndexes || {},
        false
      );

      if (updatedManhwa) {
        setSelectedManhwaDetail({
          manhwa: updatedManhwa,
          chapters: chaptersList,
          pages: reindexedPages
        });
      } else {
        setSelectedManhwaDetail(null);
      }

      setEditingPagesChapter(null);
      setSelectedPagesToDelete([]);
      
      setAppendFeedback({
        type: 'success',
        message: currentLang === 'id' ? 'Gambar terpilih berhasil dihapus!' : 'Selected images deleted successfully!'
      });
      setTimeout(() => setAppendFeedback(null), 4000);
      
      await loadLibrary();
      await calculateStorage();
    } catch (err) {
      console.error('Failed to delete pages:', err);
      setAppendFeedback({
        type: 'error',
        message: currentLang === 'id' ? 'Gagal menghapus gambar terpilih.' : 'Failed to delete selected images.'
      });
      setTimeout(() => setAppendFeedback(null), 4000);
    } finally {
      setIsDeletingPages(false);
    }
  };

  const deleteManhwa = (e: React.MouseEvent, manhwa: Manhwa) => {
    e.stopPropagation();
    setManhwaToDelete(manhwa);
  };

  const handleMoveToRecycleBin = async (manhwa: Manhwa) => {
    try {
      await dbService.moveToRecycleBin(manhwa.id);
      if (selectedManhwaDetail?.manhwa?.id === manhwa.id) {
        setSelectedManhwaDetail(null);
      }
      setManhwaToDelete(null);
      await loadLibrary();
      await calculateStorage();
      setAppendFeedback({
        type: 'success',
        message: currentLang === 'id' 
          ? `Komik "${manhwa.title}" dipindahkan ke Tong Sampah!` 
          : `Comic "${manhwa.title}" moved to Recycle Bin!`
      });
      setTimeout(() => setAppendFeedback(null), 3000);
    } catch (err) {
      console.error('Gagal memindahkan ke sampah:', err);
    }
  };

  const handleRestoreManhwa = async (manhwaId: string) => {
    try {
      await dbService.restoreFromRecycleBin(manhwaId);
      await loadLibrary();
      await calculateStorage();
      setAppendFeedback({
        type: 'success',
        message: translations[currentLang].restoreComicSuccess
      });
      setTimeout(() => setAppendFeedback(null), 3000);
    } catch (err) {
      console.error('Gagal memulihkan manhwa:', err);
    }
  };

  const handlePermanentDeleteManhwa = async (manhwaId: string) => {
    try {
      await dbService.deleteManhwa(manhwaId);
      const savedManhwaTags = safeLocalStorage.getItem('ManhwaReader_ManhwaTags');
      if (savedManhwaTags) {
        try {
          const parsed = JSON.parse(savedManhwaTags);
          delete parsed[manhwaId];
          safeLocalStorage.setItem('ManhwaReader_ManhwaTags', JSON.stringify(parsed));
        } catch (e) {
          console.error(e);
        }
      }
      await loadLibrary();
      await calculateStorage();
    } catch (err) {
      console.error('Gagal menghapus manhwa secara permanen:', err);
    }
  };

  const handleEmptyRecycleBin = async () => {
    try {
      await dbService.emptyRecycleBin();
      await loadLibrary();
      await calculateStorage();
      setAppendFeedback({
        type: 'success',
        message: currentLang === 'id' ? 'Tong Sampah berhasil dikosongkan!' : 'Recycle Bin emptied successfully!'
      });
      setTimeout(() => setAppendFeedback(null), 3000);
    } catch (err) {
      console.error('Gagal mengosongkan sampah:', err);
    }
  };

  const processZipFile = async (file: File) => {
    setIsUploadPopupOpen(false);
    setErrorMsg('');

    const title = file.name.substring(0, file.name.lastIndexOf('.')) || file.name;

    const isDuplicateManhwa = manhwas.some(
      (m) => m.title.toLowerCase().trim() === title.toLowerCase().trim()
    );

    if (isDuplicateManhwa) {
      const alertMsg = currentLang === 'id'
        ? `Komik "${title}" sudah ada di perpustakaan! Unggahan dibatalkan untuk mencegah duplikasi.`
        : `Comic "${title}" already exists in the library! Upload canceled to prevent duplicate.`;
      alert(alertMsg);
      setErrorMsg(alertMsg);
      return;
    }

    setUploadProgressState({
      isUploading: true,
      progress: 0,
      title,
      status: currentLang === 'id' ? 'Mengekstrak arsip komik...' : 'Extracting comic archive...',
      type: 'upload_manhwa',
    });

    logger.info('Library', 'processZipFile', `Processing comic ZIP file upload: ${file.name} (${(file.size / (1024 * 1024)).toFixed(2)} MB)`);

    try {
      const zip = new JSZip();
      const content = await zip.loadAsync(file);
      
      const imageEntries = Object.keys(content.files).filter(
        (path) => !content.files[path].dir && isImageFile(path)
      );

      if (imageEntries.length === 0) {
        throw new Error(
          currentLang === 'id'
            ? 'Tidak ditemukan gambar (JPG/PNG/WEBP) di dalam arsip ZIP/CBZ ini.'
            : 'No images (JPG/PNG/WEBP) found inside this ZIP/CBZ archive.'
        );
      }

      imageEntries.sort(naturalSort);

      const pages: ManhwaPage[] = [];

      for (let j = 0; j < imageEntries.length; j++) {
        const entryPath = imageEntries[j];
        const entryFile = content.files[entryPath];
        
        const blob = await entryFile.async('blob');
        const ext = getFileExtension(entryPath);
        const mimeType = `image/${ext === 'jpg' ? 'jpeg' : ext}`;

        pages.push({
          pageNumber: j + 1,
          name: entryPath,
          blob,
          mimeType,
        });

        const pct = Math.round(((j + 1) / imageEntries.length) * 100);
        setUploadProgressState(prev => ({
          ...prev,
          progress: pct,
          status: currentLang === 'id' 
            ? `Memproses gambar (${j + 1}/${imageEntries.length})...`
            : `Processing images (${j + 1}/${imageEntries.length})...`
        }));

        await new Promise((resolve) => setTimeout(resolve, 0));
      }

      setUploadProgressState(prev => ({
        ...prev,
        status: currentLang === 'id' ? 'Menyimpan komik ke database...' : 'Saving comic to database...'
      }));

      const manhwaId = `local-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
      
      const { chaptersList } = detectChapters(
        pages.map(p => ({ pageNumber: p.pageNumber, name: p.name, objectUrl: '' })),
        manhwaId,
        currentLang,
        undefined,
        undefined,
        false
      );
      const chapterIndexes: Record<string, number> = {};
      const chapterNames: Record<string, string> = {};
      chaptersList.forEach((ch) => {
        chapterIndexes[`start_${ch.startPage}`] = ch.index;
        chapterNames[`start_${ch.startPage}`] = ch.title;
      });

      const newManhwa: Manhwa = {
        id: manhwaId,
        title,
        coverUrl: '',
        addedAt: Date.now(),
        currentPage: 1,
        totalPages: pages.length,
        chapterIndexes,
        chapterNames,
      };

      await dbService.saveManhwa(newManhwa, pages);
      await loadLibrary();
      await calculateStorage();

      logger.info('Library', 'processZipFile', `Comic "${title}" successfully imported from ZIP (${pages.length} pages)`);

      setUploadProgressState(prev => ({
        ...prev,
        progress: 100,
        status: currentLang === 'id' ? `Komik "${title}" berhasil diunggah!` : `Comic "${title}" uploaded successfully!`
      }));
    } catch (err: any) {
      const isMemoryError =
        err?.name === 'RangeError' ||
        err?.name === 'QuotaExceededError' ||
        String(err).toLowerCase().includes('memory') ||
        String(err).toLowerCase().includes('allocation') ||
        String(err).toLowerCase().includes('array buffer');

      if (isMemoryError) {
        logger.fatal('Library', 'processZipFile', `MEMORY OVERLOAD CRASH during ZIP upload extraction: ${file.name}`, {
          fileName: file.name,
          fileSizeMB: (file.size / (1024 * 1024)).toFixed(2),
          error: String(err),
        }, err?.stack);
      } else {
        logger.error('Library', 'processZipFile', `Failed to process comic ZIP file: ${file.name}`, {
          fileName: file.name,
          error: String(err),
        }, err?.stack);
      }
      console.error(err);
      setErrorMsg(err.message || (currentLang === 'id' ? 'Gagal memproses file arsip komik.' : 'Failed to process comic archive file.'));
    } finally {
      setTimeout(() => {
        setUploadProgressState(prev => ({ ...prev, isUploading: false }));
      }, 1500);
    }
  };

  const processFolderFiles = async (files: FileList) => {
    setIsUploadPopupOpen(false);
    setErrorMsg('');

    try {
      const imageFiles = Array.from(files).filter((file) => isImageFile(file.name));

      if (imageFiles.length === 0) {
        const msg = currentLang === 'id'
          ? 'Tidak ditemukan file gambar yang valid dalam folder yang dipilih.'
          : 'No valid image files found in the selected folder.';
        alert(msg);
        setErrorMsg(msg);
        return;
      }

      imageFiles.sort((a, b) => naturalSort(a.name, b.name));

      let title = currentLang === 'id' ? 'Unggahan Folder' : 'Folder Upload';
      if (imageFiles[0] && (imageFiles[0] as any).webkitRelativePath) {
        const pathParts = (imageFiles[0] as any).webkitRelativePath.split('/');
        if (pathParts.length > 1) {
          title = pathParts[0];
        }
      }

      const isDuplicateManhwa = manhwas.some(
        (m) => m.title.toLowerCase().trim() === title.toLowerCase().trim()
      );

      if (isDuplicateManhwa) {
        const alertMsg = currentLang === 'id'
          ? `Komik "${title}" sudah ada di perpustakaan! Unggahan dibatalkan untuk mencegah duplikasi.`
          : `Comic "${title}" already exists in the library! Upload canceled to prevent duplicate.`;
        alert(alertMsg);
        setErrorMsg(alertMsg);
        return;
      }

      setUploadProgressState({
        isUploading: true,
        progress: 0,
        title,
        status: currentLang === 'id' ? 'Membaca folder komik...' : 'Reading comic folder...',
        type: 'upload_manhwa',
      });

      const pages: ManhwaPage[] = [];

      for (let j = 0; j < imageFiles.length; j++) {
        const file = imageFiles[j];
        pages.push({
          pageNumber: j + 1,
          name: file.name,
          blob: file,
          mimeType: file.type || 'image/jpeg',
        });

        const pct = Math.round(((j + 1) / imageFiles.length) * 100);
        setUploadProgressState(prev => ({
          ...prev,
          progress: pct,
          status: currentLang === 'id'
            ? `Memproses gambar (${j + 1}/${imageFiles.length})...`
            : `Processing images (${j + 1}/${imageFiles.length})...`
        }));

        await new Promise((resolve) => setTimeout(resolve, 0));
      }

      setUploadProgressState(prev => ({
        ...prev,
        status: currentLang === 'id' ? 'Menyimpan komik ke database...' : 'Saving comic to database...'
      }));

      const manhwaId = `folder-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
      
      const { chaptersList } = detectChapters(
        pages.map(p => ({ pageNumber: p.pageNumber, name: p.name, objectUrl: '' })),
        manhwaId,
        currentLang,
        undefined,
        undefined,
        false
      );
      const chapterIndexes: Record<string, number> = {};
      const chapterNames: Record<string, string> = {};
      chaptersList.forEach((ch) => {
        chapterIndexes[`start_${ch.startPage}`] = ch.index;
        chapterNames[`start_${ch.startPage}`] = ch.title;
      });

      const newManhwa: Manhwa = {
        id: manhwaId,
        title,
        coverUrl: '',
        addedAt: Date.now(),
        currentPage: 1,
        totalPages: pages.length,
        chapterIndexes,
        chapterNames,
      };

      await dbService.saveManhwa(newManhwa, pages);
      await loadLibrary();
      await calculateStorage();

      setUploadProgressState(prev => ({
        ...prev,
        progress: 100,
        status: currentLang === 'id' ? `Komik "${title}" berhasil diunggah!` : `Comic "${title}" uploaded successfully!`
      }));
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.message || (currentLang === 'id' ? 'Gagal memproses folder gambar.' : 'Failed to process image folder.'));
    } finally {
      setTimeout(() => {
        setUploadProgressState(prev => ({ ...prev, isUploading: false }));
      }, 1500);
    }
  };

  const handleInstallSample = async () => {
    setIsUploadPopupOpen(false);
    setIsLoading(true);
    setParsingProgress(0);
    setErrorMsg('');
    setLoadingMsg(currentLang === 'id' ? 'Menyiapkan berkas manhwa sampel...' : 'Preparing sample manhwa files...');

    try {
      const totalPagesCount = 6;
      const pages = await generateSampleComicPages((progress, pageNum) => {
        setParsingProgress(progress);
        setLoadingMsg(
          currentLang === 'id' 
            ? `Menggambar halaman sampel ${pageNum} dari ${totalPagesCount}...` 
            : `Drawing sample page ${pageNum} of ${totalPagesCount}...`
        );
      });

      setLoadingMsg(currentLang === 'id' ? 'Menyimpan ke database lokal...' : 'Saving to local database...');
      
      const title = currentLang === 'id' ? 'The System Renegade (Sampel)' : 'The System Renegade (Sample)';
      const manhwaId = 'sample-renegade';

      const { chaptersList } = detectChapters(
        pages.map(p => ({ pageNumber: p.pageNumber, name: p.name, objectUrl: '' })),
        manhwaId,
        currentLang,
        undefined,
        undefined,
        false
      );

      const chapterIndexes: Record<string, number> = {};
      const chapterNames: Record<string, string> = {};
      chaptersList.forEach((ch) => {
        chapterIndexes[`start_${ch.startPage}`] = ch.index;
        chapterNames[`start_${ch.startPage}`] = ch.title;
      });

      const newManhwa: Manhwa = {
        id: manhwaId,
        title,
        coverUrl: '',
        addedAt: Date.now(),
        currentPage: 1,
        totalPages: pages.length,
        chapterIndexes,
        chapterNames,
        isSample: true,
      };

      await dbService.saveManhwa(newManhwa, pages);
      await loadLibrary();
      await calculateStorage();
      setIsLoading(false);
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.message || 'Gagal memasang manhwa sampel.');
      setIsLoading(false);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);

    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const file = e.dataTransfer.files[0];
      const extension = getFileExtension(file.name);

      if (extension === 'zip' || extension === 'cbz') {
        processZipFile(file);
      } else {
        const batchFiles = (Array.from(e.dataTransfer.files) as File[]).filter(f => isImageFile(f.name));
        if (batchFiles.length > 0) {
          const dropTitle = currentLang === 'id' ? 'Koleksi Tarikan Gambar' : 'Image Drop Collection';
          const isDuplicateManhwa = manhwas.some(
            (m) => m.title.toLowerCase().trim() === dropTitle.toLowerCase().trim()
          );

          if (isDuplicateManhwa) {
            const alertMsg = currentLang === 'id'
              ? `Komik "${dropTitle}" sudah ada di perpustakaan! Unggahan dibatalkan untuk mencegah duplikasi.`
              : `Comic "${dropTitle}" already exists in the library! Upload canceled to prevent duplicate.`;
            alert(alertMsg);
            setErrorMsg(alertMsg);
            return;
          }

          const pages: ManhwaPage[] = [];
          batchFiles.sort((a,b) => naturalSort(a.name, b.name));
          
          batchFiles.forEach((f, idx) => {
            pages.push({
              pageNumber: idx + 1,
              name: f.name,
              blob: f,
              mimeType: f.type || 'image/jpeg'
            });
          });

          const manhwaId = `batch-${Date.now()}`;
          const { chaptersList } = detectChapters(
            pages.map(p => ({ pageNumber: p.pageNumber, name: p.name, objectUrl: '' })),
            manhwaId,
            currentLang,
            undefined,
            undefined,
            false
          );
          const chapterIndexes: Record<string, number> = {};
          const chapterNames: Record<string, string> = {};
          chaptersList.forEach((ch) => {
            chapterIndexes[`start_${ch.startPage}`] = ch.index;
            chapterNames[`start_${ch.startPage}`] = ch.title;
          });

          const newManhwa: Manhwa = {
            id: manhwaId,
            title: 'Koleksi Tarikan Gambar',
            coverUrl: '',
            addedAt: Date.now(),
            currentPage: 1,
            totalPages: pages.length,
            chapterIndexes,
            chapterNames,
          };

          dbService.saveManhwa(newManhwa, pages).then(() => {
            loadLibrary();
            calculateStorage();
          }).catch(err => {
            setErrorMsg('Gagal mengemas tumpukan gambar.');
          });
        } else {
          setErrorMsg('Harap seret file .ZIP, .CBZ, atau serangkaian file gambar komik.');
        }
      }
    }
  };

  return {
    manhwas,
    setManhwas,
    searchQuery,
    setSearchQuery,
    isEditMode,
    setIsEditMode,
    isDragging,
    setIsDragging,
    isLoading,
    setIsLoading,
    loadingMsg,
    setLoadingMsg,
    parsingProgress,
    setParsingProgress,
    errorMsg,
    setErrorMsg,
    uploadProgressState,
    setUploadProgressState,
    storageUsed,
    setStorageUsed,
    showStorageBreakdown,
    setShowStorageBreakdown,
    storageBreakdownData,
    setStorageBreakdownData,
    handleOpenStorageBreakdown,
    manhwaToDelete,
    setManhwaToDelete,
    chapterToDelete,
    setChapterToDelete,
    deleteManhwaCountdown,
    setDeleteManhwaCountdown,
    deleteChapterCountdown,
    setDeleteChapterCountdown,
    updateChapterCountdown,
    setUpdateChapterCountdown,
    showAppStyler,
    setShowAppStyler,
    selectedNumberFilter,
    setSelectedNumberFilter,
    selectedNumberFilters,
    setSelectedNumberFilters,
    toggleNumberFilter,
    isFilterDropdownOpen,
    setIsFilterDropdownOpen,
    isSortDropdownOpen,
    setIsSortDropdownOpen,
    sortBy,
    setSortBy,
    libraryPage,
    setLibraryPage,
    itemsPerPage,
    setItemsPerPage,
    isLimitDropdownOpen,
    setIsLimitDropdownOpen,
    isFormatPopupOpen,
    setIsFormatPopupOpen,
    isUploadPopupOpen,
    setIsUploadPopupOpen,
    isRecycleBinOpen,
    setIsRecycleBinOpen,
    selectedManhwaDetail,
    setSelectedManhwaDetail,
    chapterLimit,
    setChapterLimit,
    chapterSearchQuery,
    setChapterSearchQuery,
    isAppendingChapter,
    setIsAppendingChapter,
    appendProgress,
    setAppendProgress,
    appendFeedback,
    setAppendFeedback,
    chapterToUpdate,
    setChapterToUpdate,
    isCoverSelectorOpen,
    setIsCoverSelectorOpen,
    selectedCoverChapter,
    setSelectedCoverChapter,
    selectedCoverPage,
    setSelectedCoverPage,
    previewCoverUrl,
    setPreviewCoverUrl,
    selectedCoverBlob,
    setSelectedCoverBlob,
    isSavingCover,
    setIsSavingCover,
    isEditingTitle,
    setIsEditingTitle,
    newTitleVal,
    setNewTitleVal,
    editingChapterNameIndex,
    setEditingChapterNameIndex,
    editingChapterNameVal,
    setEditingChapterNameVal,
    editingPagesChapter,
    setEditingPagesChapter,
    selectedPagesToDelete,
    setSelectedPagesToDelete,
    isDeletingPages,
    setIsDeletingPages,
    customZipChapter,
    setCustomZipChapter,
    customZipStartPage,
    setCustomZipStartPage,
    customZipEndPage,
    setCustomZipEndPage,
    customZipSelectedPages,
    setCustomZipSelectedPages,
    customZipName,
    setCustomZipName,
    customZipDirectoryHandle,
    setCustomZipDirectoryHandle,
    customZipError,
    setCustomZipError,
    activeSettingsDropdown,
    setActiveSettingsDropdown,
    downloadingChaptersZip,
    setDownloadingChaptersZip,
    allNumbers,
    fileInputRef,
    folderInputRef,
    backupInputRef,
    chapterFileInputRef,
    chapterFolderInputRef,
    updateChapterFileInputRef,
    updateChapterFolderInputRef,
    settingsMenuRef,
    selectCustomZipDirectory,
    downloadChapterAsFolder,
    downloadBatchChaptersAsFolder,
    exportLibraryBackup,
    importLibraryBackup,
    loadLibrary,
    calculateStorage,
    handleCardClick,
    handleAppendChapter,
    handleAppendChapterFolder,
    handleUpdateChapterFiles,
    handleUpdateChapterFolder,
    handleCoverPageChange,
    handleOpenCoverSelector,
    handleSaveCover,
    handleRenameTitle,
    handleSaveChapterNameChange,
    handleHidePages,
    handleUnhidePages,
    handleDeletePages,
    deleteManhwa,
    handleMoveToRecycleBin,
    handleRestoreManhwa,
    handlePermanentDeleteManhwa,
    handleEmptyRecycleBin,
    processZipFile,
    processFolderFiles,
    handleInstallSample,
    handleDragOver,
    handleDragLeave,
    handleDrop,
    ...tagsHook
  };
}
