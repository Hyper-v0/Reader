/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  X, Layers, Edit2, Play, Upload, FolderOpen, 
  Plus, Check, Search, ChevronRight, Settings, 
  Download, Trash2, FileEdit, RefreshCw, Sliders, Info
} from '../../../components/Icon';
import { dbService } from '../../../lib/db';
import { translations } from '../../../lib/translations';
import { LongPressTooltip } from '../../../components/LongPressTooltip';
import { Manhwa, ManhwaPage } from '../../../types';
import { ChapterSegment } from '../../../utils/chapterUtils';
import { Tag } from '../../../hooks/useTags';
import { LoadingProgress, LoadingProgressState } from './LoadingProgress';
import { ChapterInfoModal } from './ChapterInfoModal';

export interface SelectedManhwaDetail {
  manhwa: Manhwa;
  chapters: ChapterSegment[];
  pages: ManhwaPage[];
}

interface ManhwaDetailModalProps {
  selectedManhwaDetail: SelectedManhwaDetail;
  setSelectedManhwaDetail: (detail: SelectedManhwaDetail | null) => void;
  currentLang: 'id' | 'en';
  onSelectManhwa: (id: string) => void;
  loadLibrary: () => Promise<void>;
  calculateStorage: () => Promise<void>;
  handleOpenCoverSelector: () => void;
  manhwaTags: Record<string, string[]>;
  tags: Tag[];
  manhwas: Manhwa[];
  handleToggleTagOnManhwa: (mId: string, tId: string) => void;
  setIsCreateTagPopupOpen: (val: boolean) => void;
  isEditingTitle: boolean;
  setIsEditingTitle: (val: boolean) => void;
  newTitleVal: string;
  setNewTitleVal: (val: string) => void;
  handleRenameTitle: () => Promise<void>;
  chapterSearchQuery: string;
  setChapterSearchQuery: (val: string) => void;
  chapterLimit: number;
  setChapterLimit: (val: number | ((prev: number) => number)) => void;
  chapterToUpdate: ChapterSegment | null;
  setChapterToUpdate: (ch: ChapterSegment | null) => void;
  updateChapterCountdown: number;
  updateChapterFileInputRef: React.RefObject<HTMLInputElement | null>;
  updateChapterFolderInputRef: React.RefObject<HTMLInputElement | null>;
  handleUpdateChapterFiles: (ch: ChapterSegment, file: File) => Promise<void>;
  handleUpdateChapterFolder: (ch: ChapterSegment, files: FileList) => Promise<void>;
  editingChapterNameIndex: number | null;
  setEditingChapterNameIndex: (idx: number | null) => void;
  editingChapterNameVal: string;
  setEditingChapterNameVal: (val: string) => void;
  handleSaveChapterNameChange: (ch: ChapterSegment) => Promise<void>;
  activeSettingsDropdown: string | null;
  setActiveSettingsDropdown: (val: string | null) => void;
  settingsMenuRef: React.RefObject<HTMLDivElement | null>;
  downloadChapterAsFolder: (
    manhwaId: string,
    zipName: string,
    start: number,
    end: number,
    selectedPages?: number[]
  ) => Promise<void>;
  downloadBatchChaptersAsFolder: (manhwa: Manhwa, chapters: ChapterSegment[]) => Promise<void>;
  downloadingChaptersZip: Record<string, boolean>;
  setCustomZipChapter: (val: ChapterSegment | null) => void;
  setCustomZipStartPage: (val: number) => void;
  setCustomZipEndPage: (val: number) => void;
  setCustomZipSelectedPages: (val: number[]) => void;
  setCustomZipName: (val: string) => void;
  setEditingPagesChapter: (ch: ChapterSegment | null) => void;
  setSelectedPagesToDelete: (val: number[]) => void;
  setChapterToDelete: (val: { chapter: ChapterSegment; manhwa: Manhwa } | null) => void;
  appendFeedback: { type: 'success' | 'error'; message: string } | null;
  isAppendingChapter: boolean;
  appendProgress: number;
  uploadState?: LoadingProgressState;
  chapterFileInputRef: React.RefObject<HTMLInputElement | null>;
  chapterFolderInputRef: React.RefObject<HTMLInputElement | null>;
  handleAppendChapter: (file: File) => Promise<void>;
  handleAppendChapterFolder: (files: FileList) => Promise<void>;
}

export const ManhwaDetailModal: React.FC<ManhwaDetailModalProps> = ({
  selectedManhwaDetail,
  setSelectedManhwaDetail,
  currentLang,
  onSelectManhwa,
  loadLibrary,
  calculateStorage,
  handleOpenCoverSelector,
  manhwaTags,
  tags,
  manhwas,
  handleToggleTagOnManhwa,
  setIsCreateTagPopupOpen,
  isEditingTitle,
  setIsEditingTitle,
  newTitleVal,
  setNewTitleVal,
  handleRenameTitle,
  chapterSearchQuery,
  setChapterSearchQuery,
  chapterLimit,
  setChapterLimit,
  chapterToUpdate,
  setChapterToUpdate,
  updateChapterCountdown,
  updateChapterFileInputRef,
  updateChapterFolderInputRef,
  handleUpdateChapterFiles,
  handleUpdateChapterFolder,
  editingChapterNameIndex,
  setEditingChapterNameIndex,
  editingChapterNameVal,
  setEditingChapterNameVal,
  handleSaveChapterNameChange,
  activeSettingsDropdown,
  setActiveSettingsDropdown,
  settingsMenuRef,
  downloadChapterAsFolder,
  downloadBatchChaptersAsFolder,
  downloadingChaptersZip,
  setCustomZipChapter,
  setCustomZipStartPage,
  setCustomZipEndPage,
  setCustomZipSelectedPages,
  setCustomZipName,
  setEditingPagesChapter,
  setSelectedPagesToDelete,
  setChapterToDelete,
  appendFeedback,
  isAppendingChapter,
  appendProgress,
  uploadState,
  chapterFileInputRef,
  chapterFolderInputRef,
  handleAppendChapter,
  handleAppendChapterFolder,
}) => {
  const [isTagPickerOpen, setIsTagPickerOpen] = useState(false);
  const [infoChapter, setInfoChapter] = useState<ChapterSegment | null>(null);
  const [isBatchExportMode, setIsBatchExportMode] = useState(false);
  const [selectedBatchChapters, setSelectedBatchChapters] = useState<number[]>([]);

  useEffect(() => {
    const handleSubBackGesture = (e: Event) => {
      if (infoChapter) {
        e.preventDefault();
        e.stopImmediatePropagation();
        setInfoChapter(null);
      } else if (chapterToUpdate) {
        e.preventDefault();
        e.stopImmediatePropagation();
        setChapterToUpdate(null);
      } else if (isTagPickerOpen) {
        e.preventDefault();
        e.stopImmediatePropagation();
        setIsTagPickerOpen(false);
      } else if (isEditingTitle) {
        e.preventDefault();
        e.stopImmediatePropagation();
        setIsEditingTitle(false);
      } else if (editingChapterNameIndex !== null) {
        e.preventDefault();
        e.stopImmediatePropagation();
        setEditingChapterNameIndex(null);
      } else if (isBatchExportMode) {
        e.preventDefault();
        e.stopImmediatePropagation();
        setIsBatchExportMode(false);
        setSelectedBatchChapters([]);
      }
    };

    window.addEventListener('app:back-gesture', handleSubBackGesture, true);
    return () => {
      window.removeEventListener('app:back-gesture', handleSubBackGesture, true);
    };
  }, [infoChapter, chapterToUpdate, isTagPickerOpen, isEditingTitle, editingChapterNameIndex, isBatchExportMode, setChapterToUpdate, setIsEditingTitle, setEditingChapterNameIndex]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto font-sans"
    >
      {/* Backdrop overlay */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.2, ease: 'easeOut' }}
        onClick={() => setSelectedManhwaDetail(null)}
        className="fixed inset-0 bg-black/85 backdrop-blur-md"
      />
      
      {/* Modal Box */}
      <motion.div
        initial={{ scale: 0.95, opacity: 0, y: 10 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.95, opacity: 0, y: 10 }}
        transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
        className="bg-[#1E1F20]/95 backdrop-blur-sm border border-zinc-800/80 w-full max-w-2xl rounded-2xl sm:rounded-3xl overflow-hidden shadow-2xl relative z-10 font-sans max-h-[92vh] sm:max-h-[88vh] modal-responsive-container flex flex-col will-change-transform"
      >
        {/* Theme highlight top accent */}
        <div className="h-1.5 w-full bg-gradient-to-r from-orange-500 via-amber-500 to-rose-600 shrink-0" />
        


        {/* Absolute Close/Tutup Button in Top Right */}
        <LongPressTooltip content={translations[currentLang].tutup} position="left" className="absolute top-4 right-4 z-40">
          <button
            onClick={() => setSelectedManhwaDetail(null)}
            className="p-2 bg-zinc-800/80 hover:bg-rose-600 text-zinc-300 hover:text-white rounded-full border border-zinc-700/80 hover:border-rose-500 transition-all cursor-pointer flex items-center justify-center shadow-md group hover:scale-105 active:scale-95"
          >
            <X className="w-4.5 h-4.5 transition-transform group-hover:rotate-90 duration-200" />
          </button>
        </LongPressTooltip>
        
        <div className="p-4 sm:p-5 md:p-6 flex flex-col md:flex-row gap-4 md:gap-6 overflow-y-auto flex-1">
          {/* Left block: Cover thumbnail and action buttons */}
          <div className="w-full md:w-52 shrink-0 flex flex-col items-center">
            <div className="relative w-28 xs:w-36 sm:w-40 md:w-48 h-40 xs:h-52 sm:h-56 md:h-72 bg-[#0F1011] rounded-2xl border border-zinc-800 overflow-hidden shadow-lg group">
              {selectedManhwaDetail.manhwa.coverUrl ? (
                <img
                  src={selectedManhwaDetail.manhwa.coverUrl}
                  alt={selectedManhwaDetail.manhwa.title}
                  className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-300"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center text-center p-4 select-none">
                  <Layers className="w-10 h-10 text-zinc-600 mb-3" />
                  <span className="text-[10px] font-mono text-zinc-400 tracking-wider uppercase font-semibold">LOKAL MANHWA</span>
                </div>
              )}

              {/* Edit cover overlay on hover (Desktop only - automatically handled via adaptive CSS media query class) */}
              <div 
                onClick={handleOpenCoverSelector}
                className="absolute inset-0 bg-black/75 opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex flex-col items-center justify-center gap-1.5 p-3 text-center cursor-pointer z-20"
              >
                <div className="p-2 bg-orange-500/20 border border-orange-500/40 rounded-full text-orange-400">
                  <Edit2 className="w-5 h-5" />
                </div>
                <span className="text-[10px] font-mono font-bold uppercase text-slate-200 tracking-wider">
                  {currentLang === 'id' ? 'Ubah Cover' : 'Edit Cover'}
                </span>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-2 w-full mt-3.5">
              {/* EDIT COVER BUTTON FOR GENERAL DISCOVERABILITY */}
              <button
                onClick={handleOpenCoverSelector}
                className="w-full sm:flex-1 py-1.5 px-3 bg-zinc-800/60 hover:bg-zinc-850 text-zinc-300 hover:text-white rounded-full font-semibold font-sans text-[11px] sm:text-xs uppercase tracking-wider transition-all border border-zinc-800 hover:border-orange-550/50 cursor-pointer flex items-center justify-center gap-2 active:scale-98 min-h-[38px] shadow-sm"
              >
                <Edit2 className="w-3.5 h-3.5 text-orange-500 shrink-0" />
                <span className="truncate">{currentLang === 'id' ? 'Ubah Cover' : 'Edit Cover'}</span>
              </button>

              {/* READ FROM BEGINNING BUTTON */}
              <button
                onClick={async () => {
                  try {
                    await dbService.updateManhwaProgress(selectedManhwaDetail.manhwa.id, 1);
                    onSelectManhwa(selectedManhwaDetail.manhwa.id);
                    setSelectedManhwaDetail(null);
                  } catch (err) {
                    console.error('Error updating progress:', err);
                  }
                }}
                className="w-full sm:flex-1 py-1.5 px-3 bg-orange-600 hover:bg-orange-500 text-white rounded-full font-semibold font-sans text-[11px] sm:text-xs uppercase tracking-wider transition-all cursor-pointer flex items-center justify-center gap-2 shadow-md hover:shadow-lg active:scale-98 min-h-[38px]"
              >
                <Play className="w-3.5 h-3.5 fill-current shrink-0" />
                <span className="truncate">{translations[currentLang].orReadFromStart}</span>
              </button>
            </div>
          </div>

          {/* Right block: Title, chapter lists, upload appender */}
          <div className="flex-1 flex flex-col min-w-0">
            <div className="border-b border-zinc-800 pb-3.5 mb-4">
              {isEditingTitle ? (
                <div className="flex flex-col gap-2.5 mb-2.5">
                  <input
                    type="text"
                    value={newTitleVal}
                    onChange={(e) => setNewTitleVal(e.target.value)}
                    placeholder={translations[currentLang].renamePlaceholder}
                    className="w-full px-4 py-2 bg-[#0F1011] border border-orange-550/50 rounded-full text-zinc-100 text-sm focus:outline-none focus:border-orange-550 font-sans"
                  />
                  <div className="flex gap-2">
                    <button
                      onClick={handleRenameTitle}
                      className="px-4 py-1.5 bg-orange-600 hover:bg-orange-500 text-white rounded-full text-xs font-semibold uppercase tracking-wider transition-all cursor-pointer shadow-sm"
                    >
                      {translations[currentLang].simpanPerubahan}
                    </button>
                    <button
                      onClick={() => setIsEditingTitle(false)}
                      className="px-4 py-1.5 bg-zinc-800 hover:bg-zinc-700 text-zinc-400 hover:text-white rounded-full text-xs font-semibold uppercase tracking-wider transition-all cursor-pointer"
                    >
                      {translations[currentLang].batal}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex items-start justify-between gap-3 group/title">
                  <h3 className="font-sans font-bold text-zinc-100 text-lg uppercase tracking-wide leading-snug line-clamp-2 flex-1">
                    {selectedManhwaDetail.manhwa.title}
                  </h3>
                  <div className="flex items-center gap-2 shrink-0">
                    {/* Unggah file bab baru (ZIP) */}
                    <LongPressTooltip content={translations[currentLang].addChapterBtn} position="top">
                      <button
                        onClick={() => chapterFileInputRef.current?.click()}
                        className="p-1.5 text-zinc-400 hover:text-orange-550 transition-colors cursor-pointer bg-zinc-800/40 rounded-full hover:bg-zinc-800"
                      >
                        <Upload className="w-4 h-4" />
                      </button>
                    </LongPressTooltip>

                    {/* Unggah folder bab baru */}
                    <LongPressTooltip content={translations[currentLang].addChapterFolderBtn} position="top">
                      <button
                        onClick={() => chapterFolderInputRef.current?.click()}
                        className="p-1.5 text-zinc-400 hover:text-amber-500 transition-colors cursor-pointer bg-zinc-800/40 rounded-full hover:bg-zinc-800"
                      >
                        <FolderOpen className="w-4 h-4" />
                      </button>
                    </LongPressTooltip>

                    {/* Ganti nama judul */}
                    <LongPressTooltip content={translations[currentLang].renameManhwaTitle} position="top">
                      <button
                        onClick={() => {
                          setNewTitleVal(selectedManhwaDetail.manhwa.title);
                          setIsEditingTitle(true);
                        }}
                        className="p-1.5 text-zinc-400 hover:text-orange-550 transition-colors cursor-pointer bg-zinc-800/40 rounded-full hover:bg-zinc-800"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                    </LongPressTooltip>
                  </div>
                </div>
              )}
              <p className="text-[10px] text-zinc-500 font-sans tracking-wide mt-1.5 flex items-center gap-1.5 flex-wrap font-medium">
                <span>{translations[currentLang].totalPagesCount}: <strong className="text-orange-450 font-semibold">{selectedManhwaDetail.manhwa.totalPages}</strong></span>
                <span>•</span>
                <span>{translations[currentLang].totalChapterCount}: <strong className="text-amber-400 font-semibold">{selectedManhwaDetail.chapters.length}</strong></span>
                <span>•</span>
                <span>{translations[currentLang].addedDate}: <strong className="text-emerald-400 font-semibold">{selectedManhwaDetail.manhwa.addedAt ? new Date(selectedManhwaDetail.manhwa.addedAt).toLocaleDateString(currentLang === 'id' ? 'id-ID' : 'en-US', { day: 'numeric', month: 'short', year: 'numeric' }) : '-'}</strong></span>
              </p>

              {/* Tags selector inside detail panel */}
              <div className="mt-3 pt-2.5 border-t border-zinc-800/60 flex flex-wrap items-center gap-1.5">
                <span className="text-[10px] text-zinc-400 font-sans font-semibold uppercase tracking-wider mr-1">
                  {currentLang === 'id' ? 'TAGS:' : 'TAGS:'}
                </span>
                
                {(manhwaTags[selectedManhwaDetail.manhwa.id] || []).map((tId) => {
                  const tag = tags.find(t => t.id === tId);
                  if (!tag) return null;
                  return (
                    <div 
                      key={tag.id}
                      style={{ color: tag.color, backgroundColor: `${tag.color}12`, borderColor: `${tag.color}25` }}
                      className="px-2.5 py-0.5 rounded-full border text-[10px] font-sans font-semibold uppercase flex items-center gap-1"
                    >
                      <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ backgroundColor: tag.color }} />
                      <span>{tag.name}</span>
                      <button
                        onClick={() => handleToggleTagOnManhwa(selectedManhwaDetail.manhwa.id, tag.id)}
                        className="hover:text-red-500 font-bold ml-1 text-[8px] cursor-pointer"
                        title={currentLang === 'id' ? 'Lepas Tag' : 'Remove Tag'}
                      >
                        ✕
                      </button>
                    </div>
                  );
                })}

                <div className="relative">
                  <button
                    onClick={() => setIsTagPickerOpen(!isTagPickerOpen)}
                    className="px-2.5 py-0.5 rounded-full border border-zinc-800 hover:border-orange-550/50 hover:text-orange-400 text-zinc-400 text-[10px] font-sans font-semibold uppercase transition bg-zinc-800/40 cursor-pointer flex items-center gap-1"
                  >
                    <Plus className="w-3 h-3" />
                    <span>{currentLang === 'id' ? 'Pilih Tag' : 'Pick Tag'}</span>
                  </button>

                  {isTagPickerOpen && (
                    <>
                      <div className="fixed inset-0 z-40" onClick={() => setIsTagPickerOpen(false)} />
                      <div className="absolute left-0 mt-2 w-48 bg-[#1E1F20] border border-zinc-800 rounded-2xl shadow-2xl z-50 py-2 max-h-48 overflow-y-auto text-left">
                        <div className="px-4 py-2 text-[10px] text-zinc-500 font-sans font-semibold uppercase tracking-wider border-b border-zinc-800/60 mb-1.5">
                          {currentLang === 'id' ? 'Pilih Tag' : 'Select Tag'}
                        </div>
                        {tags.length === 0 ? (
                          <div className="px-4 py-2 text-xs text-zinc-500 font-sans">
                            {currentLang === 'id' ? 'Tidak ada tag' : 'No tags available'}
                          </div>
                        ) : (
                          tags.map((tag) => {
                            const hasTag = (manhwaTags[selectedManhwaDetail.manhwa.id] || []).includes(tag.id);
                            const tagCount = manhwas.filter(m => (manhwaTags[m.id] || []).includes(tag.id)).length;
                            return (
                              <button
                                key={tag.id}
                                onClick={() => handleToggleTagOnManhwa(selectedManhwaDetail.manhwa.id, tag.id)}
                                className="w-full text-left px-4 py-2 text-xs font-sans hover:bg-zinc-800/50 flex items-center justify-between cursor-pointer"
                                style={{ color: tag.color }}
                              >
                                <div className="flex items-center gap-2">
                                  <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ backgroundColor: tag.color }} />
                                  <span className="font-medium">{tag.name} ({tagCount})</span>
                                </div>
                                {hasTag && <Check className="w-3.5 h-3.5 text-orange-400" />}
                              </button>
                            );
                          })
                        )}
                        <div className="border-t border-zinc-800/60 mt-1.5 pt-1.5">
                          <button
                            onClick={() => {
                              setIsTagPickerOpen(false);
                              setIsCreateTagPopupOpen(true);
                            }}
                            className="w-full text-left px-4 py-2 text-xs font-sans text-orange-400 hover:bg-zinc-800/50 flex items-center gap-2 cursor-pointer font-medium"
                          >
                            <Plus className="w-4 h-4" />
                            <span>{currentLang === 'id' ? 'Buat Baru' : 'Create New'}</span>
                          </button>
                        </div>
                      </div>
                    </>
                  )}
                </div>
              </div>
            </div>

            {/* ERROR OR SUCCESS DYNAMIC TOAST FEEDBACK BANNERS */}
            {appendFeedback && (
              <motion.div
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                className={`p-3 rounded-2xl text-xs font-sans font-medium tracking-wide mb-3 border flex items-center gap-2.5 ${
                  appendFeedback.type === 'success'
                    ? 'bg-emerald-950/40 border-emerald-500/30 text-emerald-300'
                    : 'bg-rose-950/40 border-rose-500/30 text-rose-300'
                }`}
              >
                <div className={`w-2 h-2 rounded-full shrink-0 ${appendFeedback.type === 'success' ? 'bg-emerald-500 animate-pulse' : 'bg-rose-600'}`} />
                <span>{appendFeedback.message}</span>
              </motion.div>
            )}

            {/* Chapter Search Bar */}
            <div className="flex flex-col gap-2 mb-3">
              {selectedManhwaDetail.chapters.length > 5 && (
                <div className="flex items-center gap-2 bg-[#0F1011] border border-zinc-800 rounded-full px-4 py-2 shrink-0 shadow-inner">
                  <Search className="w-4 h-4 text-zinc-500 shrink-0" />
                  <input
                    type="text"
                    value={chapterSearchQuery}
                    onChange={(e) => {
                      setChapterSearchQuery(e.target.value);
                      setChapterLimit(30);
                    }}
                    placeholder={currentLang === 'id' ? 'Cari nomor atau judul bab...' : 'Search chapter number or title...'}
                    className="w-full bg-transparent text-xs text-zinc-200 placeholder-zinc-500 focus:outline-none font-sans"
                  />
                  {chapterSearchQuery && (
                    <button
                      type="button"
                      onClick={() => {
                        setChapterSearchQuery('');
                        setChapterLimit(30);
                      }}
                      className="text-zinc-500 hover:text-white font-sans text-sm px-1 cursor-pointer font-bold"
                    >
                      ×
                    </button>
                  )}
                </div>
              )}
              
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setIsBatchExportMode(!isBatchExportMode);
                      setSelectedBatchChapters([]);
                    }}
                    className={`text-xs font-sans font-semibold px-3 py-1.5 rounded-full transition-all border ${
                      isBatchExportMode 
                        ? 'bg-amber-950/40 text-amber-500 border-amber-900/50' 
                        : 'bg-zinc-800/40 text-zinc-400 border-zinc-800 hover:text-zinc-200'
                    }`}
                  >
                    {isBatchExportMode 
                      ? (currentLang === 'id' ? 'Batal' : 'Cancel') 
                      : (currentLang === 'id' ? 'Ekspor Massal' : 'Batch Export')}
                  </button>

                  {isBatchExportMode && (
                    <button
                      type="button"
                      onClick={() => {
                        if (selectedBatchChapters.length === selectedManhwaDetail.chapters.length) {
                          setSelectedBatchChapters([]);
                        } else {
                          setSelectedBatchChapters(selectedManhwaDetail.chapters.map(ch => ch.index));
                        }
                      }}
                      className="text-xs font-sans font-semibold px-3 py-1.5 rounded-full transition-all border bg-zinc-800/40 text-zinc-300 border-zinc-700 hover:bg-zinc-700 cursor-pointer"
                    >
                      {selectedBatchChapters.length === selectedManhwaDetail.chapters.length
                        ? (currentLang === 'id' ? 'Batal Pilih Semua' : 'Deselect All')
                        : (currentLang === 'id' ? 'Pilih Semua' : 'Select All')}
                    </button>
                  )}
                </div>

                {isBatchExportMode && (
                  <button
                    type="button"
                    disabled={selectedBatchChapters.length === 0}
                    onClick={async () => {
                      if (selectedBatchChapters.length === 0) return;
                      try {
                        const chaptersToExport = selectedManhwaDetail.chapters.filter(ch => selectedBatchChapters.includes(ch.index));
                        await downloadBatchChaptersAsFolder(selectedManhwaDetail.manhwa, chaptersToExport);
                      } catch (err) {
                        console.error('Error batch exporting:', err);
                      } finally {
                        setIsBatchExportMode(false);
                        setSelectedBatchChapters([]);
                      }
                    }}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-sans font-semibold transition-all ${
                      selectedBatchChapters.length > 0
                        ? 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg cursor-pointer'
                        : 'bg-emerald-950/30 text-emerald-900 border border-emerald-900/30 cursor-not-allowed opacity-50'
                    }`}
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>
                      {currentLang === 'id' ? 'Unduh Terpilih' : 'Download Selected'} ({selectedBatchChapters.length})
                    </span>
                  </button>
                )}
              </div>
            </div>

            {/* CHAPTER DIRECTORY WRAPPER */}
            <div className="flex-1 min-h-[160px] max-h-[220px] overflow-y-auto pr-1 border border-zinc-800 bg-[#0F1011]/80 rounded-2xl p-2 custom-scrollbar mb-4">
              {(() => {
                const filteredChapters = selectedManhwaDetail.chapters.filter((ch: any) => {
                  if (!chapterSearchQuery) return true;
                  const query = chapterSearchQuery.toLowerCase();
                  return (
                    ch.title.toLowerCase().includes(query) ||
                    `#${ch.index}`.includes(query) ||
                    String(ch.index).includes(query)
                  );
                });
                const visibleChapters = filteredChapters.slice(0, chapterLimit);

                if (filteredChapters.length > 0) {
                  return (
                    <div className="space-y-1.5">
                      {visibleChapters.map((ch: any) => {
                        const isCurrentlyReadingCh = selectedManhwaDetail.manhwa.currentPage >= ch.startPage && selectedManhwaDetail.manhwa.currentPage <= ch.endPage;
                        
                        if (chapterToUpdate && chapterToUpdate.index === ch.index && chapterToUpdate.startPage === ch.startPage) {
                          return (
                            <div key={`update-${ch.index}-${ch.startPage}`} className="flex flex-col gap-2 p-3 bg-zinc-800/40 border border-amber-500/30 rounded-2xl w-full">
                              <div className="flex items-center gap-2 text-xs font-sans font-semibold text-zinc-300 uppercase tracking-wider mb-0.5">
                                <RefreshCw className="w-3.5 h-3.5 text-amber-500 animate-spin" />
                                <span>{currentLang === 'id' ? `Update File Bab #${ch.index}` : `Update Chapter #${ch.index}`}</span>
                              </div>
                              <p className="text-xs text-zinc-400 leading-relaxed mb-1.5">
                                {currentLang === 'id' ? 'Ganti seluruh halaman bab ini dengan file baru.' : 'Replace all pages of this chapter with new files.'}
                              </p>
                              
                              <div className="flex gap-2">
                                <button
                                  disabled={updateChapterCountdown > 0}
                                  onClick={() => {
                                    if (updateChapterCountdown > 0) return;
                                    updateChapterFileInputRef.current?.click();
                                  }}
                                  className={`flex-1 py-2 px-3 rounded-full flex items-center justify-center gap-1.5 text-xs font-sans font-semibold uppercase tracking-wider transition-all ${
                                    updateChapterCountdown > 0
                                      ? 'bg-amber-950/60 text-amber-500 border border-amber-900/30 cursor-not-allowed opacity-60'
                                      : 'bg-amber-600 hover:bg-amber-500 text-white cursor-pointer'
                                  }`}
                                >
                                  <Upload className="w-3.5 h-3.5" />
                                  <span>{updateChapterCountdown > 0 ? `ZIP (${updateChapterCountdown}s)` : 'ZIP'}</span>
                                </button>
                                <button
                                  disabled={updateChapterCountdown > 0}
                                  onClick={() => {
                                    if (updateChapterCountdown > 0) return;
                                    updateChapterFolderInputRef.current?.click();
                                  }}
                                  className={`flex-1 py-2 px-3 rounded-full flex items-center justify-center gap-1.5 text-xs font-sans font-semibold uppercase tracking-wider transition-all ${
                                    updateChapterCountdown > 0
                                      ? 'bg-orange-950/60 text-orange-500 border border-orange-900/30 cursor-not-allowed opacity-60'
                                      : 'bg-orange-600 hover:bg-orange-500 text-white cursor-pointer'
                                  }`}
                                >
                                  <FolderOpen className="w-3.5 h-3.5" />
                                  <span>{updateChapterCountdown > 0 ? `Folder (${updateChapterCountdown}s)` : 'Folder'}</span>
                                </button>
                              </div>

                              <div className="flex justify-end mt-1">
                                <button
                                  onClick={() => setChapterToUpdate(null)}
                                  className="px-4 py-1.5 bg-zinc-800 hover:bg-zinc-700 text-zinc-400 hover:text-white rounded-full text-xs font-semibold uppercase tracking-wider transition-all cursor-pointer"
                                >
                                  {currentLang === 'id' ? 'Batal' : 'Cancel'}
                                </button>
                              </div>
                            </div>
                          );
                        }

                        if (editingChapterNameIndex === ch.index) {
                          return (
                            <div key={`name-${ch.index}-${ch.startPage}`} className="flex flex-col gap-2 p-3 bg-zinc-800/40 border border-blue-500/30 rounded-2xl w-full">
                              <div className="flex items-center gap-2 text-xs font-sans font-semibold text-zinc-300 uppercase tracking-wider mb-0.5">
                                <Edit2 className="w-3.5 h-3.5 text-blue-500" />
                                <span>{currentLang === 'id' ? `Ubah Nama Bab #${ch.index}` : `Rename Chapter #${ch.index}`}</span>
                              </div>
                              <input
                                type="text"
                                value={editingChapterNameVal}
                                onChange={(e) => setEditingChapterNameVal(e.target.value)}
                                className="w-full px-3 py-1.5 bg-[#0F1011] border border-zinc-700 rounded-full text-zinc-100 text-xs focus:outline-none focus:border-blue-500 font-sans"
                                autoFocus
                                placeholder={currentLang === 'id' ? 'Masukkan nama bab baru' : 'Enter new chapter name'}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') handleSaveChapterNameChange(ch);
                                  if (e.key === 'Escape') setEditingChapterNameIndex(null);
                                }}
                              />
                              <div className="flex gap-2 justify-end">
                                <button
                                  onClick={() => handleSaveChapterNameChange(ch)}
                                  className="px-4 py-1.5 bg-blue-600 hover:bg-blue-500 text-white rounded-full text-xs font-semibold uppercase tracking-wider transition-all cursor-pointer"
                                >
                                  {currentLang === 'id' ? 'Simpan' : 'Save'}
                                </button>
                                <button
                                  onClick={() => setEditingChapterNameIndex(null)}
                                  className="px-4 py-1.5 bg-zinc-800 hover:bg-zinc-700 text-zinc-400 hover:text-white rounded-full text-xs font-semibold uppercase tracking-wider transition-all cursor-pointer"
                                >
                                  {currentLang === 'id' ? 'Batal' : 'Cancel'}
                                </button>
                              </div>
                            </div>
                          );
                        }

                        return (
                          <div key={`${ch.index}-${ch.startPage}`} className="flex items-center gap-2 w-full group">
                            {isBatchExportMode && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  if (selectedBatchChapters.includes(ch.index)) {
                                    setSelectedBatchChapters(prev => prev.filter(id => id !== ch.index));
                                  } else {
                                    setSelectedBatchChapters(prev => [...prev, ch.index]);
                                  }
                                }}
                                className={`shrink-0 w-5 h-5 rounded flex items-center justify-center border transition-all cursor-pointer ${
                                  selectedBatchChapters.includes(ch.index)
                                    ? 'bg-emerald-500 border-emerald-500 text-black'
                                    : 'bg-zinc-800 border-zinc-600 text-transparent hover:border-emerald-500'
                                }`}
                              >
                                <Check className="w-3.5 h-3.5" />
                              </button>
                            )}
                            <button
                              onClick={async () => {
                                try {
                                  // Update reading progress database to this chapter's startPage
                                  await dbService.updateManhwaProgress(selectedManhwaDetail.manhwa.id, ch.startPage);
                                  // Open reader!
                                  onSelectManhwa(selectedManhwaDetail.manhwa.id);
                                  setSelectedManhwaDetail(null);
                                } catch (err) {
                                  console.error('Error selecting chapter:', err);
                                }
                              }}
                              className={`flex-1 text-left p-2.5 rounded-2xl border transition-all flex justify-between items-center cursor-pointer ${
                                isCurrentlyReadingCh
                                  ? 'bg-orange-500/10 hover:bg-orange-500/15 border-orange-500/30 text-orange-450'
                                  : 'bg-transparent hover:bg-zinc-800/55 border-transparent text-zinc-300'
                              }`}
                            >
                              <div className="flex items-center gap-2.5 min-w-0">
                                <div className={`px-2.5 py-1 rounded-full ${isCurrentlyReadingCh ? 'bg-orange-500/15 text-orange-455 shadow-sm' : 'bg-zinc-800 group-hover:bg-zinc-700 text-zinc-400'} shrink-0 flex items-center justify-center gap-1 min-w-[44px]`}>
                                  <Layers className="w-3.5 h-3.5 text-orange-500 shrink-0" />
                                  <span className="text-[10px] font-sans font-semibold">#{ch.index}</span>
                                </div>
                                <span className="font-semibold text-xs font-sans tracking-wide truncate">
                                  {ch.title}
                                </span>
                              </div>
                              <div className="flex items-center gap-2 shrink-0">
                                <ChevronRight className="w-4 h-4 text-zinc-500 group-hover:translate-x-0.5 transition-transform" />
                              </div>
                            </button>

                            <div 
                              ref={activeSettingsDropdown === `${ch.index}-${ch.startPage}` ? settingsMenuRef : null}
                              className="relative flex items-stretch shrink-0 self-stretch"
                            >
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  const chKey = `${ch.index}-${ch.startPage}`;
                                  setActiveSettingsDropdown(activeSettingsDropdown === chKey ? null : chKey);
                                }}
                                className={`p-2.5 rounded-full border transition-all cursor-pointer flex items-center justify-center h-full w-10 ${
                                  activeSettingsDropdown === `${ch.index}-${ch.startPage}`
                                    ? 'bg-orange-500/25 border-orange-500 text-orange-400'
                                    : 'bg-zinc-800 hover:bg-zinc-700 border-zinc-800 text-zinc-400 hover:text-white'
                                }`}
                              >
                                <Settings className={`w-4 h-4 ${activeSettingsDropdown === `${ch.index}-${ch.startPage}` ? 'rotate-45' : ''} transition-transform duration-300`} />
                              </button>

                              {activeSettingsDropdown === `${ch.index}-${ch.startPage}` && (
                                <motion.div
                                  initial={{ opacity: 0, scale: 0.95, y: -5 }}
                                  animate={{ opacity: 1, scale: 1, y: 0 }}
                                  transition={{ duration: 0.12 }}
                                  className="absolute right-0 top-full mt-2 w-56 max-h-[220px] overflow-y-auto scrollable-menu bg-[#1E1F20] border border-zinc-800 rounded-2xl shadow-2xl py-2 z-50"
                                  onClick={(e) => e.stopPropagation()}
                                >
                                  {/* Info Bab option */}
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setActiveSettingsDropdown(null);
                                      setInfoChapter(ch);
                                    }}
                                    className="w-full text-left px-4 py-2 hover:bg-cyan-500/10 text-zinc-200 flex items-center gap-2.5 text-xs font-sans font-medium transition-all cursor-pointer border-b border-zinc-800/40"
                                  >
                                    <Info className="w-4 h-4 text-cyan-400" />
                                    <span className="truncate">{currentLang === 'id' ? 'Info Bab' : 'Chapter Info'}</span>
                                  </button>

                                  {/* Download ZIP - ALL */}
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setActiveSettingsDropdown(null);
                                      downloadChapterAsFolder(
                                        selectedManhwaDetail.manhwa.id,
                                        `${selectedManhwaDetail.manhwa.title} - ${ch.title}`,
                                        ch.startPage,
                                        ch.endPage
                                      );
                                    }}
                                    className="w-full text-left px-4 py-2 hover:bg-emerald-500/10 text-zinc-200 flex items-center gap-2.5 text-xs font-sans font-medium transition-all cursor-pointer border-b border-zinc-800/40"
                                  >
                                    {downloadingChaptersZip[`${selectedManhwaDetail.manhwa.id}_${ch.startPage}_${ch.endPage}`] ? (
                                      <RefreshCw className="w-4 h-4 animate-spin text-emerald-400" />
                                    ) : (
                                      <Download className="w-4 h-4 text-emerald-400" />
                                    )}
                                    <span className="truncate">
                                      {currentLang === 'id' ? 'Unduh Bab (Folder)' : 'Download Chapter (Folder)'}
                                    </span>
                                  </button>

                                  {/* Download ZIP - CUSTOM */}
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setActiveSettingsDropdown(null);
                                      setCustomZipChapter({
                                        manhwaId: selectedManhwaDetail.manhwa.id,
                                        chapterTitle: ch.title,
                                        startPage: ch.startPage,
                                        endPage: ch.endPage,
                                      });
                                      setCustomZipStartPage(ch.startPage);
                                      setCustomZipEndPage(ch.endPage);
                                      const pagesArr = [];
                                      for (let i = ch.startPage; i <= ch.endPage; i++) {
                                        pagesArr.push(i);
                                      }
                                      setCustomZipSelectedPages(pagesArr);
                                      setCustomZipName(`${selectedManhwaDetail.manhwa.title} - ${ch.title} (${currentLang === 'id' ? 'Kustom' : 'Custom'})`);
                                    }}
                                    className="w-full text-left px-4 py-2 hover:bg-teal-500/10 text-zinc-200 flex items-center gap-2.5 text-xs font-sans font-medium transition-all cursor-pointer border-b border-zinc-800/40"
                                  >
                                    <Sliders className="w-4 h-4 text-teal-400" />
                                    <span className="truncate">
                                      {currentLang === 'id' ? 'Unduh Kustom (Folder)' : 'Download Custom (Folder)'}
                                    </span>
                                  </button>

                                  {/* Update Chapter option */}
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setActiveSettingsDropdown(null);
                                      setChapterToUpdate(ch);
                                    }}
                                    className="w-full text-left px-4 py-2 hover:bg-amber-500/10 text-zinc-200 flex items-center gap-2.5 text-xs font-sans font-medium transition-all cursor-pointer border-b border-zinc-800/40"
                                  >
                                    <RefreshCw className="w-4 h-4 text-amber-400" />
                                    <span className="truncate">{translations[currentLang].updateChapterBtn}</span>
                                  </button>

                                  {/* Rename Name option */}
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setActiveSettingsDropdown(null);
                                      setEditingChapterNameIndex(ch.index);
                                      setEditingChapterNameVal(ch.title);
                                    }}
                                    className="w-full text-left px-4 py-2 hover:bg-blue-500/10 text-zinc-200 flex items-center gap-2.5 text-xs font-sans font-medium transition-all cursor-pointer border-b border-zinc-800/40"
                                  >
                                    <Edit2 className="w-4 h-4 text-blue-400" />
                                    <span className="truncate">{currentLang === 'id' ? 'Ubah Nama Bab' : 'Rename Chapter'}</span>
                                  </button>

                                  {/* Edit Halaman/Pages option */}
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setActiveSettingsDropdown(null);
                                      setEditingPagesChapter(ch);
                                      setSelectedPagesToDelete([]);
                                    }}
                                    className="w-full text-left px-4 py-2 hover:bg-orange-550/10 text-zinc-200 flex items-center gap-2.5 text-xs font-sans font-medium transition-all cursor-pointer border-b border-zinc-800/40"
                                  >
                                    <FileEdit className="w-4 h-4 text-orange-400" />
                                    <span className="truncate">{currentLang === 'id' ? 'Edit Halaman' : 'Edit Pages'}</span>
                                  </button>

                                  {/* Delete Chapter option */}
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setActiveSettingsDropdown(null);
                                      setChapterToDelete({
                                        chapter: ch,
                                        manhwa: selectedManhwaDetail.manhwa
                                      });
                                    }}
                                    className="w-full text-left px-4 py-2 hover:bg-rose-500/10 text-rose-400 flex items-center gap-2.5 text-xs font-sans font-medium transition-all cursor-pointer"
                                  >
                                    <Trash2 className="w-4 h-4 text-rose-500" />
                                    <span className="truncate">{currentLang === 'id' ? 'Hapus Bab' : 'Delete Chapter'}</span>
                                  </button>
                                </motion.div>
                              )}
                            </div>
                          </div>
                        );
                      })}

                      {filteredChapters.length > chapterLimit && (
                        <button
                          type="button"
                          onClick={() => setChapterLimit((prev) => prev + 50)}
                          className="w-full py-2 bg-[#0F1011] hover:bg-zinc-800 text-zinc-400 hover:text-white rounded-full text-xs font-semibold tracking-wide transition-all border border-zinc-850 hover:border-orange-500/30 cursor-pointer text-center mt-2 shrink-0"
                        >
                          {currentLang === 'id'
                            ? `Tampilkan ${filteredChapters.length - chapterLimit} Bab Lainnya...`
                            : `Show ${filteredChapters.length - chapterLimit} More Chapters...`}
                        </button>
                      )}
                    </div>
                  );
                } else {
                  return (
                    <div className="py-8 text-center text-xs font-sans text-zinc-500 font-medium">
                      {currentLang === 'id' ? 'Bab tidak ditemukan' : 'No chapters found'}
                    </div>
                  );
                }
              })()}
            </div>

            {/* GOOGLE STYLE LOADING/PROGRESS BAR FOR UPLOADING/UPDATING CHAPTERS */}
            {(isAppendingChapter || (uploadState && uploadState.isUploading && (uploadState.type === 'append_chapter' || uploadState.type === 'update_chapter' || uploadState.type === 'batch_export'))) ? (
              <LoadingProgress 
                inline 
                uploadState={uploadState || {
                  isUploading: isAppendingChapter,
                  progress: appendProgress,
                  title: '',
                  status: currentLang === 'id' ? 'Memproses berkas bab...' : 'Processing chapter files...',
                  type: 'append_chapter'
                }} 
                currentLang={currentLang} 
              />
            ) : (
              /* APPEND APPEND NEW CHAPTER BUTTONS */
              <div className="space-y-2">
                <input
                  type="file"
                  ref={updateChapterFileInputRef}
                  accept=".zip,.cbz"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file && chapterToUpdate) {
                      handleUpdateChapterFiles(chapterToUpdate, file);
                    }
                  }}
                />
                <input
                  type="file"
                  ref={updateChapterFolderInputRef}
                  webkitdirectory=""
                  directory=""
                  multiple
                  className="hidden"
                  onChange={(e) => {
                    if (e.target.files && chapterToUpdate) {
                      handleUpdateChapterFolder(chapterToUpdate, e.target.files);
                    }
                  }}
                />
                <input
                  type="file"
                  ref={chapterFileInputRef}
                  accept=".zip,.cbz"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      handleAppendChapter(file);
                    }
                  }}
                />
                <input
                  type="file"
                  ref={chapterFolderInputRef}
                  webkitdirectory=""
                  directory=""
                  multiple
                  className="hidden"
                  onChange={(e) => {
                    if (e.target.files) {
                      handleAppendChapterFolder(e.target.files);
                    }
                  }}
                />
              </div>
            )}

          </div>
        </div>
      </motion.div>

      {/* Chapter Info Modal */}
      <AnimatePresence>
        {infoChapter && (
          <ChapterInfoModal
            chapter={infoChapter}
            manhwa={selectedManhwaDetail.manhwa}
            pages={selectedManhwaDetail.pages}
            currentLang={currentLang}
            onClose={() => setInfoChapter(null)}
          />
        )}
      </AnimatePresence>
    </motion.div>
  );
};
