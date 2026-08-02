/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { dbService } from '../../../lib/db';
import { Manhwa } from '../../../types';
import { Language } from '../../../lib/translations';
import { detectChapters, ChapterSegment } from '../../../utils/chapterUtils';
import { useReaderSettings } from '../../../hooks/useReaderSettings';
import { logger } from '../../../services/loggerService';

interface UseReaderProps {
  manhwaId: string;
  onBack: () => void;
  currentLang: Language;
}

export function useReader({ manhwaId, onBack, currentLang }: UseReaderProps) {
  const [manhwa, setManhwa] = useState<Manhwa | null>(null);
  const [pages, setPages] = useState<{
    pageNumber: number;
    objectUrl: string;
    name: string;
    chapterIndex: number;
    chapterTitle: string;
    isChapterStart: boolean;
  }[]>([]);
  const [chapters, setChapters] = useState<ChapterSegment[]>([]);
  const [showChapterDropdown, setShowChapterDropdown] = useState(false);
  const [activeChapterToast, setActiveChapterToast] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [activeChapterIndex, setActiveChapterIndex] = useState<number>(1);
  const [showSettings, setShowSettings] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [showConfirmDelete, setShowConfirmDelete] = useState(false);
  const [deleteCountdown, setDeleteCountdown] = useState(0);
  const [failedPages, setFailedPages] = useState<Record<number, boolean>>({});
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isVirtualFullscreen, setIsVirtualFullscreen] = useState(false);
  const [hudVisible, setHudVisible] = useState(true);

  // Reader settings hook
  const { settings, setSettings } = useReaderSettings();

  const mainContainerRef = useRef<HTMLDivElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const pageRefs = useRef<Record<number, HTMLDivElement | null>>({});
  const autoScrollTimerRef = useRef<number | null>(null);
  const scrollAccumulatorRef = useRef<number>(0);
  const pendingScrollPageRef = useRef<number | null>(null);

  // Sync real-time browser fullscreen state transitions
  useEffect(() => {
    const handleFullscreenChange = () => {
      const active = !!document.fullscreenElement;
      setIsFullscreen(active);
      if (active) {
        setIsVirtualFullscreen(false); // native overrides virtual
      }
    };

    document.addEventListener('fullscreenchange', handleFullscreenChange);
    document.addEventListener('webkitfullscreenchange', handleFullscreenChange);
    document.addEventListener('mozfullscreenchange', handleFullscreenChange);
    document.addEventListener('MSFullscreenChange', handleFullscreenChange);

    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      document.removeEventListener('webkitfullscreenchange', handleFullscreenChange);
      document.removeEventListener('mozfullscreenchange', handleFullscreenChange);
      document.removeEventListener('MSFullscreenChange', handleFullscreenChange);
    };
  }, []);

  // Fullscreen toggle handler
  const toggleFullscreen = useCallback(async () => {
    try {
      if (isVirtualFullscreen) {
        setIsVirtualFullscreen(false);
        return;
      }

      if (!document.fullscreenElement) {
        const docEl = document.documentElement;
        try {
          if (docEl.requestFullscreen) {
            await docEl.requestFullscreen();
          } else if ((docEl as any).webkitRequestFullscreen) {
            await (docEl as any).webkitRequestFullscreen();
          } else if ((docEl as any).msRequestFullscreen) {
            await (docEl as any).msRequestFullscreen();
          }
        } catch (nativeErr) {
          console.warn("Native fullscreen mode request was blocked or failed, falling back to virtual fullscreen:", nativeErr);
          setIsVirtualFullscreen(true);
        }
      } else {
        if (document.exitFullscreen) {
          await document.exitFullscreen();
        } else if ((document as any).webkitExitFullscreen) {
          await (document as any).webkitExitFullscreen();
        } else if ((document as any).msExitFullscreen) {
          await (document as any).msExitFullscreen();
        }
      }
    } catch (err) {
      console.error("Critical block toggle fullscreen exception:", err);
      setIsVirtualFullscreen(!isVirtualFullscreen);
    }
  }, [isVirtualFullscreen]);

  // Countdown handler for secure deletion
  useEffect(() => {
    if (showConfirmDelete) {
      setDeleteCountdown(5);
      const interval = setInterval(() => {
        setDeleteCountdown((prev) => {
          if (prev <= 1) {
            clearInterval(interval);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
      return () => clearInterval(interval);
    } else {
      setDeleteCountdown(0);
    }
  }, [showConfirmDelete]);

  // Scroll detection to hide/show header and footer
  useEffect(() => {
    const isFS = isFullscreen || isVirtualFullscreen;
    if (!isFS) {
      setHudVisible(true);
      return;
    }

    let lastY = 0;
    if (isVirtualFullscreen && mainContainerRef.current) {
      lastY = mainContainerRef.current.scrollTop;
    } else {
      lastY = window.scrollY;
    }

    let ticking = false;

    const handleScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          let currentScrollY = 0;
          if (isVirtualFullscreen && mainContainerRef.current) {
            currentScrollY = mainContainerRef.current.scrollTop;
          } else {
            currentScrollY = window.scrollY;
          }

          const diff = currentScrollY - lastY;

          if (Math.abs(diff) > 15) {
            if (diff > 0 && currentScrollY > 100) {
              setHudVisible(false);
              setShowChapterDropdown(false);
              setShowSettings(false);
            } else if (diff < -15) {
              setHudVisible(true);
            }
            lastY = currentScrollY;
          }
          ticking = false;
        });
        ticking = true;
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    
    const container = mainContainerRef.current;
    if (container) {
      container.addEventListener('scroll', handleScroll, { passive: true });
    }

    return () => {
      window.removeEventListener('scroll', handleScroll);
      if (container) {
        container.removeEventListener('scroll', handleScroll);
      }
    };
  }, [isFullscreen, isVirtualFullscreen]);

  // Load manhwa metadata & pages
  useEffect(() => {
    let active = true;
    const activeUrls: string[] = [];

    const loadData = async () => {
      setIsLoading(true);
      try {
        const list = await dbService.getManhwas();
        
        // Revoke temporary covers URL to prevent RAM leaks
        list.forEach((m) => {
          if (m.coverUrl && m.coverUrl.startsWith('blob:')) {
            URL.revokeObjectURL(m.coverUrl);
          }
        });

        if (!active) return;

        const found = list.find((m) => m.id === manhwaId);
        if (!found) {
          onBack();
          return;
        }
        setManhwa(found);
        setCurrentPage(found.currentPage || 1);

        // Fetch pages metadata or fallback to construction
        let pagesMetas = found.pagesMetadata;
        if (!pagesMetas) {
          const sortedPages = await dbService.getManhwaPages(manhwaId);
          pagesMetas = sortedPages.map((p) => ({
            pageNumber: p.pageNumber,
            name: p.name || `halaman_${p.pageNumber.toString().padStart(3, '0')}.jpg`,
            mimeType: p.mimeType,
          }));
          found.pagesMetadata = pagesMetas;
          await dbService.saveManhwaMetadata(found);
        }

        if (!active) return;

        const initialPages = pagesMetas
          .filter((p) => !(found.hiddenPages || []).includes(p.pageNumber))
          .map((p) => ({
            pageNumber: p.pageNumber,
            objectUrl: '',
            name: p.name,
          }));

        // Detect Chapters
        const { pagesWithChapters, chaptersList } = detectChapters(
          initialPages,
          manhwaId,
          currentLang,
          found.chapterNames,
          found.chapterIndexes
        );
        setPages(pagesWithChapters);
        setChapters(chaptersList);

        // Set matching initial chapter index
        const startPage = found.currentPage || 1;

        logger.info('Reader', 'loadManhwaData', `Opened comic ${found.title}`, {
          manhwaId,
          title: found.title,
          totalPages: pagesWithChapters.length,
          totalChapters: chaptersList.length,
          startPage,
        });

        const matchingCh = chaptersList.find((ch) => startPage >= ch.startPage && startPage <= ch.endPage) || chaptersList[0];
        if (matchingCh) {
          setActiveChapterIndex(matchingCh.index);
        }

        // Set pending scroll ref to safely restore progress
        if (startPage > 1 && startPage <= pagesWithChapters.length) {
          pendingScrollPageRef.current = startPage;
        }

        setIsLoading(false);
      } catch (err) {
        console.error('Failed to open comic reader:', err);
        logger.error('Reader', 'loadManhwaData', 'Failed to open comic reader', { manhwaId, error: String(err) }, (err as Error)?.stack);
        if (active) {
          setIsLoading(false);
        }
      }
    };

    loadData();

    return () => {
      active = false;
      activeUrls.forEach((url) => URL.revokeObjectURL(url));
      if (autoScrollTimerRef.current) {
        window.clearInterval(autoScrollTimerRef.current);
      }
    };
  }, [manhwaId]);

  // Trigger toast on Chapter transition
  const lastChapterRef = useRef<number | null>(null);
  useEffect(() => {
    if (pages.length === 0) return;
    const activePageObj = pages[currentPage - 1];
    if (activePageObj && activePageObj.chapterIndex !== lastChapterRef.current) {
      if (lastChapterRef.current !== null) {
        setActiveChapterToast(activePageObj.chapterTitle);
      }
      lastChapterRef.current = activePageObj.chapterIndex;
      
      const timer = setTimeout(() => {
        setActiveChapterToast(null);
      }, 3000);
      return () => clearTimeout(timer);
    }
  }, [currentPage, pages]);

  // Auto-scroll handler
  useEffect(() => {
    if (autoScrollTimerRef.current) {
      window.clearInterval(autoScrollTimerRef.current);
      autoScrollTimerRef.current = null;
    }
    scrollAccumulatorRef.current = 0;

    if (settings.autoscrollSpeed > 0 && settings.readingMode === 'vertical') {
      const intervalMs = 30;
      const pixelsPerSec = settings.autoscrollSpeed * 10;

      autoScrollTimerRef.current = window.setInterval(() => {
        const delta = pixelsPerSec / (1000 / intervalMs);
        scrollAccumulatorRef.current += delta;
        const pixelsToScroll = Math.floor(scrollAccumulatorRef.current);

        if (pixelsToScroll >= 1) {
          scrollAccumulatorRef.current -= pixelsToScroll;
          if (isVirtualFullscreen && mainContainerRef.current) {
            mainContainerRef.current.scrollBy({
              top: pixelsToScroll,
              behavior: 'auto',
            });
          } else if (window) {
            window.scrollBy({
              top: pixelsToScroll,
              behavior: 'auto',
            });
          }
        }
      }, intervalMs);
    }

    return () => {
      if (autoScrollTimerRef.current) {
        window.clearInterval(autoScrollTimerRef.current);
      }
    };
  }, [settings.autoscrollSpeed, settings.readingMode, isVirtualFullscreen]);

  // Filter out visible pages belonging to the active chapter (unless vertical or single page allows all)
  const visiblePages = useMemo(() => {
    return pages.filter((p) => !p.chapterIndex || p.chapterIndex === activeChapterIndex);
  }, [pages, activeChapterIndex]);

  const currentPageInChapter = useMemo(() => {
    return visiblePages.findIndex((p) => p.pageNumber === currentPage) + 1 || 1;
  }, [visiblePages, currentPage]);

  const activeChapter = useMemo(() => {
    return chapters.find(ch => ch.index === activeChapterIndex) || chapters[0];
  }, [chapters, activeChapterIndex]);

  const activePage = useMemo(() => {
    return pages.find((p) => p.pageNumber === currentPage) || pages[0];
  }, [pages, currentPage]);

  const currentPageIndexInPages = useMemo(() => {
    return pages.findIndex((p) => p.pageNumber === currentPage);
  }, [pages, currentPage]);

  // Scroll to targeted page helper
  const scrollToPage = useCallback((pageNum: number, behavior: ScrollBehavior = 'smooth') => {
    if (pageNum < 1 || pageNum > pages.length) return;
    
    const targetCh = chapters.find(ch => pageNum >= ch.startPage && pageNum <= ch.endPage);
    if (targetCh && targetCh.index !== activeChapterIndex) {
      pendingScrollPageRef.current = pageNum;
      setActiveChapterIndex(targetCh.index);
      setCurrentPage(pageNum);
      dbService.updateManhwaProgress(manhwaId, pageNum);
      return;
    }
    
    if (settings.readingMode === 'vertical') {
      const targetElement = pageRefs.current[pageNum];
      if (targetElement) {
        if (isVirtualFullscreen && mainContainerRef.current) {
          const offsetTop = targetElement.getBoundingClientRect().top + mainContainerRef.current.scrollTop - 80;
          mainContainerRef.current.scrollTo({ top: offsetTop, behavior });
        } else {
          const offsetTop = targetElement.getBoundingClientRect().top + window.scrollY - 80;
          window.scrollTo({ top: offsetTop, behavior });
        }
      } else {
        pendingScrollPageRef.current = pageNum;
      }
      setCurrentPage(pageNum);
      dbService.updateManhwaProgress(manhwaId, pageNum);
    } else {
      setCurrentPage(pageNum);
      if (isVirtualFullscreen && mainContainerRef.current) {
        mainContainerRef.current.scrollTo({ top: 0, behavior: 'instant' });
      } else {
        window.scrollTo({ top: 0, behavior: 'instant' });
      }
      dbService.updateManhwaProgress(manhwaId, pageNum);
    }
  }, [pages, chapters, activeChapterIndex, settings.readingMode, isVirtualFullscreen, manhwaId]);

  // Page boundary navigation handlers
  const goToNextPage = useCallback(() => {
    if (currentPageIndexInPages === -1 || currentPageIndexInPages === pages.length - 1) return;
    const nextPageObj = pages[currentPageIndexInPages + 1];
    setCurrentPage(nextPageObj.pageNumber);
    setActiveChapterIndex(nextPageObj.chapterIndex);
    dbService.updateManhwaProgress(manhwaId, nextPageObj.pageNumber);
  }, [currentPageIndexInPages, pages, manhwaId]);

  const goToPrevPage = useCallback(() => {
    if (currentPageIndexInPages === -1 || currentPageIndexInPages === 0) return;
    const prevPageObj = pages[currentPageIndexInPages - 1];
    setCurrentPage(prevPageObj.pageNumber);
    setActiveChapterIndex(prevPageObj.chapterIndex);
    dbService.updateManhwaProgress(manhwaId, prevPageObj.pageNumber);
  }, [currentPageIndexInPages, pages, manhwaId]);

  // Keyboard navigation hotkeys
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') {
        if (settings.readingMode === 'vertical') return;
        if (settings.reverseDirection) {
          goToPrevPage();
        } else {
          goToNextPage();
        }
      } else if (e.key === 'ArrowLeft') {
        if (settings.readingMode === 'vertical') return;
        if (settings.reverseDirection) {
          goToNextPage();
        } else {
          goToPrevPage();
        }
      } else if (e.key === 'Escape') {
        if (isVirtualFullscreen) {
          setIsVirtualFullscreen(false);
        } else {
          onBack();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [settings.readingMode, settings.reverseDirection, isVirtualFullscreen, goToNextPage, goToPrevPage, onBack]);

  // IntersectionObserver for vertical scrolling page trackers
  useEffect(() => {
    if (settings.readingMode !== 'vertical' || visiblePages.length === 0) return;

    const observerOption = {
      root: null,
      rootMargin: '-20% 0px -60% 0px',
      threshold: 0,
    };

    const handleIntersection = (entries: IntersectionObserverEntry[]) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          const pageNum = parseInt(entry.target.getAttribute('data-page') || '1');
          setCurrentPage(pageNum);
          if (manhwaId) {
            dbService.updateManhwaProgress(manhwaId, pageNum);
          }
        }
      });
    };

    const observer = new IntersectionObserver(handleIntersection, observerOption);

    visiblePages.forEach((page) => {
      const node = pageRefs.current[page.pageNumber];
      if (node) observer.observe(node);
    });

    return () => {
      observer.disconnect();
    };
  }, [visiblePages, settings.readingMode, manhwaId]);

  // Viewport scroll alignment on chapter update
  useEffect(() => {
    if (isLoading) return;
    
    if (pendingScrollPageRef.current !== null) {
      const pageToScroll = pendingScrollPageRef.current;
      pendingScrollPageRef.current = null;
      
      setTimeout(() => {
        const targetElement = pageRefs.current[pageToScroll];
        if (targetElement) {
          if (isVirtualFullscreen && mainContainerRef.current) {
            const offsetTop = targetElement.getBoundingClientRect().top + mainContainerRef.current.scrollTop - 80;
            mainContainerRef.current.scrollTo({ top: offsetTop, behavior: 'instant' });
          } else {
            const offsetTop = targetElement.getBoundingClientRect().top + window.scrollY - 80;
            window.scrollTo({ top: offsetTop, behavior: 'instant' });
          }
        }
      }, 50);
    } else {
      if (isVirtualFullscreen && mainContainerRef.current) {
        mainContainerRef.current.scrollTo({ top: 0, behavior: 'instant' });
      } else {
        window.scrollTo({ top: 0, behavior: 'instant' });
      }
    }
  }, [activeChapterIndex, isLoading, isVirtualFullscreen]);

  const getThemeBgColor = useCallback(() => {
    if (settings.backgroundColor === 'black') return '#000000';
    if (settings.backgroundColor === 'dark') return '#0A0A0C';
    if (settings.backgroundColor === 'cream') return '#f8f5eb';
    return '#f3f4f6';
  }, [settings.backgroundColor]);

  // Handle gesture back navigation for Reader overlays/modals
  useEffect(() => {
    const handleBackGesture = (e: Event) => {
      if (showConfirmDelete) {
        e.preventDefault();
        setShowConfirmDelete(false);
      } else if (showSettings) {
        e.preventDefault();
        setShowSettings(false);
      } else if (showChapterDropdown) {
        e.preventDefault();
        setShowChapterDropdown(false);
      }
    };

    window.addEventListener('app:back-gesture', handleBackGesture);
    return () => {
      window.removeEventListener('app:back-gesture', handleBackGesture);
    };
  }, [showConfirmDelete, showSettings, showChapterDropdown]);

  return {
    manhwa,
    pages,
    chapters,
    showChapterDropdown,
    setShowChapterDropdown,
    activeChapterToast,
    currentPage,
    activeChapterIndex,
    setActiveChapterIndex,
    showSettings,
    setShowSettings,
    isLoading,
    showConfirmDelete,
    setShowConfirmDelete,
    deleteCountdown,
    failedPages,
    setFailedPages,
    isFullscreen,
    isVirtualFullscreen,
    setIsVirtualFullscreen,
    hudVisible,
    settings,
    setSettings,
    mainContainerRef,
    pageRefs,
    scrollToPage,
    goToNextPage,
    goToPrevPage,
    toggleFullscreen,
    getThemeBgColor,
    currentPageInChapter,
    activeChapter,
    activePage,
    currentPageIndexInPages,
    visiblePages,
    setCurrentPage,
  };
}
