/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { AnimatePresence } from 'motion/react';
import { useReader } from '../features/reader/hooks/useReader';
import { ReaderHeader } from '../features/reader/components/ReaderHeader';
import { ReaderCanvas } from '../features/reader/components/ReaderCanvas';
import { ReaderSettingsDrawer } from '../features/reader/components/ReaderSettingsDrawer';
import { ReaderConfirmDeleteDialog } from '../features/reader/components/ReaderConfirmDeleteDialog';
import { Language } from '../lib/translations';
import { RefreshCw } from './Icon';
import { dbService } from '../lib/db';

interface ReaderProps {
  manhwaId: string;
  onBack: () => void;
  currentLang: Language;
}

export default function Reader({ manhwaId, onBack, currentLang }: ReaderProps) {
  const {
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
  } = useReader({ manhwaId, onBack, currentLang });

  const themeStyles = {
    dark: 'bg-[#0f172a] text-slate-200',
    black: 'bg-[#030712] text-slate-300',
    cream: 'bg-[#f8f5eb] text-amber-950',
    light: 'bg-white text-slate-800',
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#070a13] flex flex-col items-center justify-center text-slate-200 p-6">
        <div className="p-3 bg-indigo-500/10 rounded-full border border-indigo-500/20 text-indigo-400 mb-4 animate-spin">
          <RefreshCw className="w-8 h-8" />
        </div>
        <p className="text-sm text-slate-400 animate-pulse font-medium">Memuat halaman krop komik dari IndexedDB...</p>
      </div>
    );
  }

  return (
    <div 
      id="reader-view-container"
      ref={mainContainerRef}
      className={`transition-all duration-300 ${
        isVirtualFullscreen 
          ? 'fixed inset-0 z-50 overflow-y-auto w-screen h-screen' 
          : 'min-h-screen'
      } ${themeStyles[settings.backgroundColor]}`} 
      style={{ 
        backgroundColor: getThemeBgColor(),
        overscrollBehavior: 'none',
        touchAction: settings.readingMode === 'vertical' ? 'pan-y' : 'pan-y pinch-zoom'
      }}
    >
      {/* 1. TOP HUD TOOLBAR HEADER */}
      <ReaderHeader
        currentLang={currentLang}
        manhwa={manhwa}
        currentPageInChapter={currentPageInChapter}
        visiblePagesLength={visiblePages.length}
        currentPage={currentPage}
        totalPages={pages.length}
        chapters={chapters}
        activeChapter={activeChapter}
        showChapterDropdown={showChapterDropdown}
        setShowChapterDropdown={setShowChapterDropdown}
        scrollToPage={scrollToPage}
        hudVisible={hudVisible}
        onBack={onBack}
        showSettings={showSettings}
        setShowSettings={setShowSettings}
        readingMode={settings.readingMode}
      />

      {/* OVERLAY FOR DIM ADJUSTMENT (BRIGHTNESS SLIDER CONTROL) */}
      <div 
        id="reader-brightness-overlay"
        className="fixed inset-0 pointer-events-none z-30 transition-opacity duration-300" 
        style={{ 
          backgroundColor: 'black', 
          opacity: `${1 - settings.brightness / 100}` 
        }} 
      />

      {/* 2. MAIN COMIC CANVAS DISPLAYER */}
      <ReaderCanvas
        manhwaId={manhwaId}
        currentLang={currentLang}
        settings={settings}
        visiblePages={visiblePages}
        pageRefs={pageRefs}
        failedPages={failedPages}
        setFailedPages={setFailedPages}
        isFullscreen={isFullscreen}
        isVirtualFullscreen={isVirtualFullscreen}
        activeChapterIndex={activeChapterIndex}
        activeChapter={activeChapter}
        currentPage={currentPage}
        totalPages={pages.length}
        chapters={chapters}
        setActiveChapterIndex={setActiveChapterIndex}
        setCurrentPage={setCurrentPage}
        scrollToPage={scrollToPage}
        goToNextPage={goToNextPage}
        goToPrevPage={goToPrevPage}
        currentPageIndexInPages={currentPageIndexInPages}
        onBack={onBack}
      />

      {/* 3. SIDEBAR TRAY: SETTINGS CONFIG */}
      <AnimatePresence>
        {showSettings && (
          <ReaderSettingsDrawer
            isOpen={showSettings}
            onClose={() => setShowSettings(false)}
            currentLang={currentLang}
            settings={settings}
            setSettings={setSettings}
            toggleFullscreen={toggleFullscreen}
            isFullscreen={isFullscreen}
            isVirtualFullscreen={isVirtualFullscreen}
          />
        )}
      </AnimatePresence>

      {/* 5. CUSTOM CONFIRMATION POPUP MODAL */}
      <AnimatePresence>
        {showConfirmDelete && (
          <ReaderConfirmDeleteDialog
            isOpen={showConfirmDelete}
            onClose={() => setShowConfirmDelete(false)}
            currentLang={currentLang}
            title={manhwa?.title}
            totalPages={pages.length}
            deleteCountdown={deleteCountdown}
            onDeleteConfirm={async () => {
              try {
                await dbService.deleteManhwa(manhwaId);
                setShowConfirmDelete(false);
                onBack();
              } catch (err) {
                console.error('Gagal menghapus manhwa:', err);
              }
            }}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
