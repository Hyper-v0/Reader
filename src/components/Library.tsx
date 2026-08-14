/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Settings, RefreshCw, Trash2, GripVertical, ChevronLeft, ChevronRight, X, Upload, FolderOpen, HardDrive, Sliders } from './Icon';
import { Manhwa, ManhwaPage } from '../types';
import { translations, Language } from '../lib/translations';

import { LongPressTooltip } from './LongPressTooltip';
import StorageBreakdownModal from './StorageBreakdownModal';
import { AppStylerModal } from './Library/AppStylerModal';
import { useLibrary } from '../features/library/hooks/useLibrary';
import { safeLocalStorage } from '../utils/storage';

// Import newly modularized components from features/library
import { SmartPanel } from '../features/library/components/SmartPanel';
import { StorageBanner } from '../features/library/components/StorageBanner';
import { ManhwaGrid } from '../features/library/components/ManhwaGrid';
import { DeleteConfirmDialog } from '../features/library/components/DeleteConfirmDialog';
import { EditingPagesModal } from '../features/library/components/EditingPagesModal';
import { CustomZipModal } from '../features/library/components/CustomZipModal';
import { CoverSelectorModal } from '../features/library/components/CoverSelectorModal';
import { ManhwaDetailModal } from '../features/library/components/ManhwaDetailModal';
import { ImportModal } from '../features/library/components/ImportModal';
import { TagManagementModal } from '../features/library/components/TagManagementModal';
import { RecycleBinModal } from '../features/library/components/RecycleBinModal';
import { LoadingProgress } from '../features/library/components/LoadingProgress';

interface LibraryProps {
  onSelectManhwa: (id: string) => void;
  onRefreshTrigger?: number;
  currentTheme?: string;
  onThemeChange?: (themeName: string, saveToStorage?: boolean) => void;
  currentLang: Language;
  onLangChange: (lang: Language) => void;
  initialManhwaId?: string | null;
  onClearInitialManhwa?: () => void;
  currentBgColor?: string;
  onBgColorChange?: (bgColor: string, saveToStorage?: boolean) => void;
  currentFontColor?: string;
  onFontColorChange?: (fontColor: string, saveToStorage?: boolean) => void;
}

export default function Library({ 
  onSelectManhwa, 
  onRefreshTrigger = 0,
  currentTheme = 'google-blue',
  onThemeChange,
  currentLang = 'id',
  onLangChange,
  initialManhwaId,
  onClearInitialManhwa,
  currentBgColor = '#0A0A0C',
  onBgColorChange,
  currentFontColor = 'auto',
  onFontColorChange
}: LibraryProps) {
  const libraryData = useLibrary({
    currentLang,
    initialManhwaId: initialManhwaId || undefined,
    onClearInitialManhwa: onClearInitialManhwa || (() => {}),
    onRefreshTrigger,
  });

  const {
    manhwas,
    searchQuery,
    setSearchQuery,
    isEditMode,
    isLoading,
    setIsLoading,
    loadingMsg,
    setLoadingMsg,
    parsingProgress,
    errorMsg,
    setErrorMsg,
    uploadProgressState,
    setUploadProgressState,
    storageUsed,
    showStorageBreakdown,
    setShowStorageBreakdown,
    storageBreakdownData,
    handleOpenStorageBreakdown,
    manhwaToDelete,
    setManhwaToDelete,
    chapterToDelete,
    setChapterToDelete,
    deleteManhwaCountdown,
    deleteChapterCountdown,
    updateChapterCountdown,
    showAppStyler,
    setShowAppStyler,
    selectedNumberFilter,
    setSelectedNumberFilter,
    selectedNumberFilters,
    setSelectedNumberFilters,
    toggleNumberFilter,
    sortBy,
    setSortBy,
    libraryPage,
    setLibraryPage,
    itemsPerPage,
    setItemsPerPage,
    isUploadPopupOpen,
    setIsUploadPopupOpen,
    isRecycleBinOpen,
    setIsRecycleBinOpen,
    handleMoveToRecycleBin,
    handleRestoreManhwa,
    handlePermanentDeleteManhwa,
    handleEmptyRecycleBin,
    selectedManhwaDetail,
    setSelectedManhwaDetail,
    chapterLimit,
    setChapterLimit,
    chapterSearchQuery,
    setChapterSearchQuery,
    isAppendingChapter,
    appendProgress,
    appendFeedback,
    setAppendFeedback,
    chapterToUpdate,
    setChapterToUpdate,
    isCoverSelectorOpen,
    setIsCoverSelectorOpen,
    selectedCoverChapter,
    setSelectedCoverChapter,
    selectedCoverPage,
    previewCoverUrl,
    selectedCoverBlob,
    isSavingCover,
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
    activeSettingsDropdown,
    setActiveSettingsDropdown,
    downloadingChaptersZip,
    fileInputRef,
    folderInputRef,
    chapterFileInputRef,
    chapterFolderInputRef,
    updateChapterFileInputRef,
    updateChapterFolderInputRef,
    settingsMenuRef,
    selectCustomZipDirectory,
    downloadChapterAsFolder,
    downloadBatchChaptersAsFolder,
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
    deleteManhwa,
    processZipFile,
    processFolderFiles,
    handleInstallSample,
    handleDragOver,
    handleDragLeave,
    handleDrop,
    tags,
    manhwaTags,
    selectedTagId,
    setSelectedTagId,
    selectedTagIds = [],
    setSelectedTagIds,
    toggleTagFilter,
    isCreateTagPopupOpen,
    setIsCreateTagPopupOpen,
    showColorNamesHelp,
    setShowColorNamesHelp,
    colorSearchQuery,
    setColorSearchQuery,
    newTagName,
    setNewTagName,
    newTagColor,
    setNewTagColor,
    recentCustomColors,
    setRecentCustomColors,
    handleCreateTag,
    handleDeleteTag,
    handleToggleTagOnManhwa,
    handleUpdateTag
  } = libraryData;

  const recycledManhwas = useMemo(() => {
    return manhwas.filter((m) => !!m.deletedAt).sort((a, b) => (b.deletedAt || 0) - (a.deletedAt || 0));
  }, [manhwas]);

  const filteredList = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const activeTagIds = selectedTagIds && selectedTagIds.length > 0
      ? selectedTagIds
      : (selectedTagId ? [selectedTagId] : []);
    const activeNumberFilters = selectedNumberFilters && selectedNumberFilters.length > 0
      ? selectedNumberFilters
      : (selectedNumberFilter !== null ? [selectedNumberFilter] : []);

    const list = manhwas.filter((m) => {
      if (m.deletedAt) return false;

      if (query && !m.title.toLowerCase().includes(query)) {
        return false;
      }

      // Filter by active tags if selected (must match all selected tags)
      if (activeTagIds.length > 0) {
        const mTags = manhwaTags[m.id];
        if (!mTags) return false;
        for (let i = 0; i < activeTagIds.length; i++) {
          if (!mTags.includes(activeTagIds[i])) return false;
        }
      }

      // Filter by active numbers if selected
      if (activeNumberFilters.length > 0) {
        const matches = m.title.match(/\d+/g);
        if (!matches) return false;
        const parsedNums = matches.map((num) => parseInt(num, 10).toString());
        const hasMatchingNumber = activeNumberFilters.some((num) => parsedNums.includes(num));
        if (!hasMatchingNumber) return false;
      }

      return true;
    });

    if (sortBy === 'terbaru') {
      return list.sort((a, b) => (b.addedAt || 0) - (a.addedAt || 0));
    } else if (sortBy === 'terlama') {
      return list.sort((a, b) => (a.addedAt || 0) - (b.addedAt || 0));
    } else if (sortBy === 'nomor') {
      // Pre-extract numbers once for O(N) regex extraction instead of O(N log N) inside comparator
      const numMap = new Map<string, number>();
      for (let i = 0; i < list.length; i++) {
        const m = list[i];
        const match = m.title.match(/\d+/);
        numMap.set(m.id, match ? parseInt(match[0], 10) : Infinity);
      }
      return list.sort((a, b) => {
        const numA = numMap.get(a.id)!;
        const numB = numMap.get(b.id)!;
        if (numA !== numB) {
          return numA - numB;
        }
        return a.title.localeCompare(b.title, undefined, { numeric: true, sensitivity: 'base' });
      });
    } else {
      return list.sort((a, b) => (b.lastReadAt || 0) - (a.lastReadAt || 0));
    }
  }, [manhwas, searchQuery, selectedNumberFilter, selectedNumberFilters, sortBy, selectedTagId, selectedTagIds, manhwaTags]);

  const paginatedList = useMemo(() => {
    const startIndex = (libraryPage - 1) * itemsPerPage;
    return filteredList.slice(startIndex, startIndex + itemsPerPage);
  }, [filteredList, libraryPage, itemsPerPage]);

  const totalLibraryPages = Math.max(1, Math.ceil(filteredList.length / itemsPerPage));

  // Auto-correct libraryPage if current page exceeds total available pages
  React.useEffect(() => {
    if (libraryPage > totalLibraryPages) {
      setLibraryPage(totalLibraryPages);
    }
  }, [totalLibraryPages, libraryPage, setLibraryPage]);

  // Derived state for Chapter Edit Page modal actions
  const selectedPagesDetail = useMemo(() => {
    if (!editingPagesChapter || !selectedManhwaDetail) return [];
    return selectedManhwaDetail.pages.filter(
      p => p.pageNumber >= editingPagesChapter.startPage && p.pageNumber <= editingPagesChapter.endPage
    );
  }, [editingPagesChapter, selectedManhwaDetail]);

  const customZipPagesList = useMemo(() => {
    if (!customZipChapter || !selectedManhwaDetail) return [];
    return selectedManhwaDetail.pages.filter(
      p => p.pageNumber >= customZipChapter.startPage && p.pageNumber <= customZipChapter.endPage
    );
  }, [customZipChapter, selectedManhwaDetail]);

  const handleOpenStyler = () => {
    setShowAppStyler(true);
  };

  // Floating Infinix Smart Panel dock state & drag position
  const [dockSide, setDockSide] = React.useState<'left' | 'right'>(() => {
    return (safeLocalStorage.getItem('reader_dock_side') as 'left' | 'right') || 'right';
  });
  const [dockTop, setDockTop] = React.useState<number>(() => {
    const saved = safeLocalStorage.getItem('reader_dock_top');
    return saved ? parseFloat(saved) : 220;
  });
  const [isDraggingDock, setIsDraggingDock] = React.useState<boolean>(false);
  const [dockDragPos, setDockDragPos] = React.useState<{ x: number; y: number } | null>(null);
  const [isSmartPanelOpen, setIsSmartPanelOpen] = React.useState<boolean>(false);

  // Dynamic theme accent color matching UI theme
  const themeAccentHex = React.useMemo(() => {
    switch (currentTheme) {
      case 'google-red': return '#EA4335';
      case 'google-yellow': return '#FBBC05';
      case 'google-green': return '#34A853';
      case 'google-slate': return '#1A73E8';
      case 'google-charcoal': return '#9AA0A6';
      case 'gradient-sunset': return '#f97316';
      case 'gradient-cyber': return '#06b6d4';
      case 'gradient-ocean': return '#3b82f6';
      case 'gradient-aurora': return '#10b981';
      case 'google-blue':
      default: return '#4285F4';
    }
  }, [currentTheme]);

  // Auto-hide smart panel tab when inactive for 3 seconds
  const [isDockIdle, setIsDockIdle] = React.useState<boolean>(false);
  const idleTimerRef = React.useRef<NodeJS.Timeout | null>(null);

  const resetDockIdleTimer = React.useCallback(() => {
    setIsDockIdle(false);
    if (idleTimerRef.current) {
      clearTimeout(idleTimerRef.current);
    }
    idleTimerRef.current = setTimeout(() => {
      setIsDockIdle(true);
    }, 3000);
  }, []);

  React.useEffect(() => {
    if (isSmartPanelOpen || isDraggingDock) {
      setIsDockIdle(false);
      if (idleTimerRef.current) {
        clearTimeout(idleTimerRef.current);
      }
    } else {
      resetDockIdleTimer();
    }
    return () => {
      if (idleTimerRef.current) {
        clearTimeout(idleTimerRef.current);
      }
    };
  }, [isSmartPanelOpen, isDraggingDock, resetDockIdleTimer]);

  const handleDockPointerDown = (e: React.PointerEvent) => {
    resetDockIdleTimer();
    if (e.button !== 0) return;
    const startX = e.clientX;
    const startY = e.clientY;
    const rect = e.currentTarget.getBoundingClientRect();
    const offsetX = startX - rect.left;
    const offsetY = startY - rect.top;

    let hasMoved = false;

    const onPointerMove = (moveEvent: PointerEvent) => {
      const dx = Math.abs(moveEvent.clientX - startX);
      const dy = Math.abs(moveEvent.clientY - startY);
      if (dx > 4 || dy > 4) {
        hasMoved = true;
        setIsDraggingDock(true);
        setDockDragPos({
          x: moveEvent.clientX - offsetX,
          y: moveEvent.clientY - offsetY,
        });
      }
    };

    const onPointerUp = (upEvent: PointerEvent) => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);

      if (hasMoved) {
        const dropX = upEvent.clientX;
        const dropY = upEvent.clientY;
        const windowWidth = window.innerWidth;
        const newSide = dropX < windowWidth / 2 ? 'left' : 'right';
        const clampedTop = Math.max(50, Math.min(window.innerHeight - 250, dropY - offsetY));

        setDockSide(newSide);
        setDockTop(clampedTop);
        safeLocalStorage.setItem('reader_dock_side', newSide);
        safeLocalStorage.setItem('reader_dock_top', clampedTop.toString());
      } else {
        // Toggle Smart Panel on click/tap
        setIsSmartPanelOpen(prev => !prev);
      }
      setIsDraggingDock(false);
      setDockDragPos(null);
    };

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-6" onDragOver={handleDragOver} onDragLeave={handleDragLeave} onDrop={handleDrop}>
      {/* STORAGE & WELCOME BANNER */}
      <StorageBanner
        currentLang={currentLang}
        storageUsed={storageUsed}
        handleOpenStorageBreakdown={handleOpenStorageBreakdown}
        setIsUploadPopupOpen={setIsUploadPopupOpen}
        errorMsg={errorMsg}
        setErrorMsg={setErrorMsg}
        setIsRecycleBinOpen={setIsRecycleBinOpen}
        recycledCount={recycledManhwas.length}
      />

      {/* Invisible Inputs */}
      <input 
        type="file" 
        ref={fileInputRef} 
        onChange={(e) => e.target.files?.[0] && processZipFile(e.target.files[0])}
        accept=".zip,.cbz"
        className="hidden" 
      />
      <input 
        type="file" 
        ref={folderInputRef} 
        onChange={(e) => e.target.files && processFolderFiles(e.target.files)}
        webkitdirectory="" 
        directory="" 
        multiple 
        className="hidden" 
      />

      {/* DASHBOARD GRID SECTIONS */}
      <ManhwaGrid
        currentLang={currentLang}
        currentBgColor={currentBgColor}
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        sortBy={sortBy}
        setSortBy={setSortBy}
        itemsPerPage={itemsPerPage}
        setItemsPerPage={(limit) => {
          setItemsPerPage(limit);
          safeLocalStorage.setItem('ManhwaReader_ItemsPerPage', limit.toString());
        }}
        libraryPage={libraryPage}
        setLibraryPage={setLibraryPage}
        tags={tags}
        selectedTagId={selectedTagId}
        setSelectedTagId={setSelectedTagId}
        selectedTagIds={selectedTagIds}
        setSelectedTagIds={setSelectedTagIds}
        toggleTagFilter={toggleTagFilter}
        manhwas={manhwas}
        manhwaTags={manhwaTags}
        filteredList={filteredList}
        paginatedList={paginatedList}
        totalLibraryPages={totalLibraryPages}
        isLoading={isLoading}
        loadingMsg={loadingMsg}
        parsingProgress={parsingProgress}
        isEditMode={isEditMode}
        setIsCreateTagPopupOpen={setIsCreateTagPopupOpen}
        handleCardClick={handleCardClick}
        deleteManhwa={deleteManhwa}
        handleInstallSample={handleInstallSample}
      />

      {/* CUSTOM CONFIRMATION POPUP MODALS */}
      <DeleteConfirmDialog
        manhwaToDelete={manhwaToDelete}
        setManhwaToDelete={setManhwaToDelete}
        chapterToDelete={chapterToDelete}
        setChapterToDelete={setChapterToDelete}
        deleteManhwaCountdown={deleteManhwaCountdown}
        deleteChapterCountdown={deleteChapterCountdown}
        currentLang={currentLang}
        loadLibrary={loadLibrary}
        calculateStorage={calculateStorage}
        setSelectedManhwaDetail={setSelectedManhwaDetail}
        setIsLoading={setIsLoading}
        setLoadingMsg={setLoadingMsg}
        onMoveToRecycleBin={handleMoveToRecycleBin}
      />

      {/* RECYCLE BIN MODAL */}
      <AnimatePresence>
        {isRecycleBinOpen && (
          <RecycleBinModal
            isOpen={isRecycleBinOpen}
            onClose={() => setIsRecycleBinOpen(false)}
            recycledManhwas={recycledManhwas}
            currentLang={currentLang}
            onRestore={handleRestoreManhwa}
            onPermanentDelete={handlePermanentDeleteManhwa}
            onEmptyRecycleBin={handleEmptyRecycleBin}
          />
        )}
      </AnimatePresence>

      {/* EDIT CHAPTER PAGES MODAL */}
      <AnimatePresence>
        {editingPagesChapter && (
          <EditingPagesModal
            editingPagesChapter={editingPagesChapter}
            setEditingPagesChapter={setEditingPagesChapter}
            selectedManhwaDetail={selectedManhwaDetail}
            setSelectedManhwaDetail={setSelectedManhwaDetail}
            selectedPagesToDelete={selectedPagesToDelete}
            setSelectedPagesToDelete={setSelectedPagesToDelete}
            currentLang={currentLang}
            isDeletingPages={isDeletingPages}
            setIsDeletingPages={setIsDeletingPages}
            setAppendFeedback={setAppendFeedback}
            loadLibrary={loadLibrary}
            calculateStorage={calculateStorage}
          />
        )}
      </AnimatePresence>

      {/* CUSTOM ZIP CHAPTER DOWNLOAD MODAL */}
      <AnimatePresence>
        {customZipChapter && (
          <CustomZipModal
            customZipChapter={customZipChapter}
            setCustomZipChapter={setCustomZipChapter}
            selectedManhwaDetail={selectedManhwaDetail}
            currentLang={currentLang}
            customZipName={customZipName}
            setCustomZipName={setCustomZipName}
            customZipSelectedPages={customZipSelectedPages}
            setCustomZipSelectedPages={setCustomZipSelectedPages}
            customZipPagesList={customZipPagesList}
            downloadChapterAsFolder={downloadChapterAsFolder} downloadBatchChaptersAsFolder={downloadBatchChaptersAsFolder}
          />
        )}
      </AnimatePresence>

      {/* EDIT COVER SELECTOR POPUP MODAL */}
      <AnimatePresence>
        {isCoverSelectorOpen && (
          <CoverSelectorModal
            setIsCoverSelectorOpen={setIsCoverSelectorOpen}
            selectedManhwaDetail={selectedManhwaDetail}
            currentLang={currentLang}
            previewCoverUrl={previewCoverUrl}
            selectedCoverPage={selectedCoverPage}
            handleCoverPageChange={handleCoverPageChange}
            handleSaveCover={handleSaveCover}
            isSavingCover={isSavingCover}
            selectedCoverBlob={selectedCoverBlob}
            selectedCoverChapter={selectedCoverChapter}
            setSelectedCoverChapter={setSelectedCoverChapter}
          />
        )}
      </AnimatePresence>

      {/* CREATE / MANAGE TAGS MODAL */}
      <TagManagementModal
        isOpen={isCreateTagPopupOpen}
        onClose={() => setIsCreateTagPopupOpen(false)}
        currentLang={currentLang}
        tags={tags}
        manhwas={manhwas}
        manhwaTags={manhwaTags}
        newTagName={newTagName}
        setNewTagName={setNewTagName}
        newTagColor={newTagColor}
        setNewTagColor={setNewTagColor}
        recentCustomColors={recentCustomColors}
        setRecentCustomColors={setRecentCustomColors}
        handleCreateTag={handleCreateTag}
        handleDeleteTag={handleDeleteTag}
        showColorNamesHelp={showColorNamesHelp}
        setShowColorNamesHelp={setShowColorNamesHelp}
        colorSearchQuery={colorSearchQuery}
        setColorSearchQuery={setColorSearchQuery}
        handleUpdateTag={handleUpdateTag}
      />

      {/* COMIC DETAIL & CHAPTER DIRECTORY MODAL */}
      <AnimatePresence>
        {selectedManhwaDetail && (
          <ManhwaDetailModal
            selectedManhwaDetail={selectedManhwaDetail}
            setSelectedManhwaDetail={setSelectedManhwaDetail}
            currentLang={currentLang}
            onSelectManhwa={onSelectManhwa}
            loadLibrary={loadLibrary}
            calculateStorage={calculateStorage}
            handleOpenCoverSelector={handleOpenCoverSelector}
            manhwaTags={manhwaTags}
            tags={tags}
            manhwas={manhwas}
            handleToggleTagOnManhwa={handleToggleTagOnManhwa}
            setIsCreateTagPopupOpen={setIsCreateTagPopupOpen}
            isEditingTitle={isEditingTitle}
            setIsEditingTitle={setIsEditingTitle}
            newTitleVal={newTitleVal}
            setNewTitleVal={setNewTitleVal}
            handleRenameTitle={handleRenameTitle}
            chapterSearchQuery={chapterSearchQuery}
            setChapterSearchQuery={setChapterSearchQuery}
            chapterLimit={chapterLimit}
            setChapterLimit={setChapterLimit}
            chapterToUpdate={chapterToUpdate}
            setChapterToUpdate={setChapterToUpdate}
            updateChapterCountdown={updateChapterCountdown}
            updateChapterFileInputRef={updateChapterFileInputRef}
            updateChapterFolderInputRef={updateChapterFolderInputRef}
            handleUpdateChapterFiles={handleUpdateChapterFiles}
            handleUpdateChapterFolder={handleUpdateChapterFolder}
            editingChapterNameIndex={editingChapterNameIndex}
            setEditingChapterNameIndex={setEditingChapterNameIndex}
            editingChapterNameVal={editingChapterNameVal}
            setEditingChapterNameVal={setEditingChapterNameVal}
            handleSaveChapterNameChange={handleSaveChapterNameChange}
            activeSettingsDropdown={activeSettingsDropdown}
            setActiveSettingsDropdown={setActiveSettingsDropdown}
            settingsMenuRef={settingsMenuRef}
            downloadChapterAsFolder={downloadChapterAsFolder} downloadBatchChaptersAsFolder={downloadBatchChaptersAsFolder}
            downloadingChaptersZip={downloadingChaptersZip}
            setCustomZipChapter={setCustomZipChapter}
            setCustomZipStartPage={setCustomZipStartPage}
            setCustomZipEndPage={setCustomZipEndPage}
            setCustomZipSelectedPages={setCustomZipSelectedPages}
            setCustomZipName={setCustomZipName}
            setEditingPagesChapter={setEditingPagesChapter}
            setSelectedPagesToDelete={setSelectedPagesToDelete}
            setChapterToDelete={setChapterToDelete}
            appendFeedback={appendFeedback}
            isAppendingChapter={isAppendingChapter}
            appendProgress={appendProgress}
            uploadState={uploadProgressState}
            chapterFileInputRef={chapterFileInputRef}
            chapterFolderInputRef={chapterFolderInputRef}
            handleAppendChapter={handleAppendChapter}
            handleAppendChapterFolder={handleAppendChapterFolder}
          />
        )}
      </AnimatePresence>

      {/* IMPORT / UPLOAD NEW ARCHIVE MODAL */}
      <ImportModal
        isOpen={isUploadPopupOpen}
        onClose={() => setIsUploadPopupOpen(false)}
        currentLang={currentLang}
        onChooseZipClick={() => fileInputRef.current?.click()}
        onChooseFolderClick={() => folderInputRef.current?.click()}
        onZipFileDrop={(file) => processZipFile(file)}
        onFolderDrop={(files) => processFolderFiles(files)}
        handleInstallSample={handleInstallSample}
        currentBgColor={currentBgColor}
      />

      {/* STORAGE BREAKDOWN DETAILS SHEET */}
      <StorageBreakdownModal
        isOpen={showStorageBreakdown}
        onClose={() => setShowStorageBreakdown(false)}
        data={storageBreakdownData}
        lang={currentLang}
      />

      {/* INFINIX SMART PANEL (PANEL PINTAR) */}
      <SmartPanel
        isSmartPanelOpen={isSmartPanelOpen}
        setIsSmartPanelOpen={setIsSmartPanelOpen}
        isDraggingDock={isDraggingDock}
        dockDragPos={dockDragPos}
        dockTop={dockTop}
        dockSide={dockSide}
        handleDockPointerDown={handleDockPointerDown}
        resetDockIdleTimer={resetDockIdleTimer}
        isDockIdle={isDockIdle}
        themeAccentHex={themeAccentHex}
        currentLang={currentLang}
        handleOpenStyler={handleOpenStyler}
        setIsRecycleBinOpen={setIsRecycleBinOpen}
        recycledManhwasCount={recycledManhwas.length}
      />
 
      {/* GOOGLE MATERIAL 4-COLOR UPLOAD / CHAPTER UPDATE / GENERAL PROGRESS */}
      <LoadingProgress
        uploadState={uploadProgressState}
        isLoading={isLoading}
        loadingMsg={loadingMsg}
        parsingProgress={parsingProgress}
        currentLang={currentLang}
        onClose={() => setUploadProgressState(prev => ({ ...prev, isUploading: false }))}
      />

      {/* CUSTOM APP STYLER MODAL POPUP SHEET */}
      <AnimatePresence>
        <AppStylerModal
          isOpen={showAppStyler}
          onClose={() => setShowAppStyler(false)}
          currentLang={currentLang}
          onLangChange={onLangChange}
          currentTheme={currentTheme}
          onThemeChange={onThemeChange}
          currentBgColor={currentBgColor}
          onBgColorChange={onBgColorChange}
          currentFontColor={currentFontColor}
          onFontColorChange={onFontColorChange}
        />
      </AnimatePresence>
    </div>
  );
}
