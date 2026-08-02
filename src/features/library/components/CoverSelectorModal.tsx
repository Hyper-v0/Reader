/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { motion } from 'motion/react';
import { X, RefreshCw, Check } from '../../../components/Icon';
import { Manhwa, ManhwaPage } from '../../../types';
import { ChapterSegment } from '../../../utils/chapterUtils';

interface CoverSelectorModalProps {
  setIsCoverSelectorOpen: (val: boolean) => void;
  selectedManhwaDetail: {
    manhwa: Manhwa;
    chapters: ChapterSegment[];
    pages: ManhwaPage[];
  };
  currentLang: 'id' | 'en';
  previewCoverUrl: string | null;
  selectedCoverPage: number | null;
  handleCoverPageChange: (pageNum: number) => Promise<void>;
  handleSaveCover: () => Promise<void>;
  isSavingCover: boolean;
  selectedCoverBlob: Blob | null;
  selectedCoverChapter: ChapterSegment | null;
  setSelectedCoverChapter: (ch: ChapterSegment | null) => void;
}

export const CoverSelectorModal: React.FC<CoverSelectorModalProps> = ({
  setIsCoverSelectorOpen,
  selectedManhwaDetail,
  currentLang,
  previewCoverUrl,
  selectedCoverPage,
  handleCoverPageChange,
  handleSaveCover,
  isSavingCover,
  selectedCoverBlob,
  selectedCoverChapter,
  setSelectedCoverChapter,
}) => {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      className="fixed inset-0 z-[80] flex items-center justify-center p-4 font-sans"
    >
      {/* Backdrop blur overlay */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.2, ease: 'easeOut' }}
        onClick={() => setIsCoverSelectorOpen(false)}
        className="absolute inset-0 bg-black/85 backdrop-blur-md"
      />
      
      {/* Modal Card content */}
      <motion.div
        initial={{ scale: 0.95, opacity: 0, y: 10 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.95, opacity: 0, y: 10 }}
        transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
        className="bg-[#1E1F20]/95 backdrop-blur-sm border border-zinc-800/80 w-full max-w-3xl rounded-2xl sm:rounded-3xl overflow-hidden shadow-2xl relative z-10 flex flex-col md:flex-row h-[92vh] md:h-[580px] max-h-[92vh] md:max-h-[640px] modal-responsive-container font-sans will-change-transform"
      >
        {/* Close Button at top-right corner of the whole modal */}
        <button
          onClick={() => setIsCoverSelectorOpen(false)}
          className="absolute top-4 right-4 z-50 p-2.5 bg-zinc-800/80 hover:bg-rose-600 text-zinc-300 hover:text-white rounded-full border border-zinc-700/80 hover:border-rose-500 transition-all cursor-pointer flex items-center justify-center shadow-md hover:scale-105 active:scale-95"
          aria-label="Close modal"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Left Column: Cover Preview Panel */}
        <div className="flex w-full md:w-72 bg-[#0F1011] p-3.5 md:p-5 flex-col items-center justify-center border-b md:border-b-0 md:border-r border-zinc-800/80 shrink-0">
          <span className="text-[10px] font-sans font-bold text-zinc-400 uppercase tracking-widest mb-2 md:mb-4 self-center md:self-start">
            {currentLang === 'id' ? 'PRATINJAU COVER BARU' : 'NEW COVER PREVIEW'}
          </span>
          
          <div className="relative w-24 h-36 md:w-48 md:h-72 bg-[#1E1F20]/50 rounded-2xl border border-zinc-800 overflow-hidden shadow-lg flex items-center justify-center">
            {previewCoverUrl ? (
              <img
                src={previewCoverUrl}
                alt="Cover Preview"
                className="w-full h-full object-cover object-top"
                referrerPolicy="no-referrer"
              />
            ) : (
              <div className="flex flex-col items-center justify-center text-center p-4 select-none">
                <RefreshCw className="w-5 h-5 md:w-6 md:h-6 text-orange-500 animate-spin mb-3" />
                <span className="text-[10px] font-sans text-zinc-400 tracking-wider uppercase font-semibold">
                  {currentLang === 'id' ? 'Memuat Gambar...' : 'Loading Image...'}
                </span>
              </div>
            )}
          </div>

          {selectedCoverPage && (
            <div className="mt-2 md:mt-4 text-center">
              <span className="text-[10px] font-sans text-zinc-400 uppercase tracking-wider block">
                {currentLang === 'id' ? 'Halaman Terpilih:' : 'Selected Page:'}
              </span>
              <span className="text-xs font-bold text-orange-450 tracking-wide mt-0.5 md:mt-1 block">
                {selectedManhwaDetail.pages.find((p: ManhwaPage) => p.pageNumber === selectedCoverPage)?.name || `Halaman ${selectedCoverPage}`}
              </span>
            </div>
          )}

          {/* Dedicated Save Button directly under the preview (desktop only to save vertical space on mobile) */}
          <button
            onClick={handleSaveCover}
            disabled={isSavingCover || !selectedCoverBlob}
            className={`mt-6 w-full py-2.5 px-4 rounded-full font-bold text-xs uppercase tracking-wider transition-all text-center hidden md:flex items-center justify-center gap-2 shadow-md ${
              selectedCoverBlob && !isSavingCover
                ? 'bg-orange-600 hover:bg-orange-500 text-white cursor-pointer active:scale-98'
                : 'bg-zinc-800 text-zinc-500 border border-zinc-800/60 cursor-not-allowed'
            }`}
          >
            {isSavingCover ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                <span>{currentLang === 'id' ? 'Menyimpan...' : 'Saving...'}</span>
              </>
            ) : (
              <>
                <Check className="w-4 h-4" />
                <span>{currentLang === 'id' ? 'Simpan Cover' : 'Set Cover'}</span>
              </>
            )}
          </button>
        </div>

        {/* Right Column: Interactive Page Selector */}
        <div className="flex-1 p-4 md:p-6 flex flex-col min-w-0 md:h-full min-h-0 overflow-hidden">


          {/* selectors container */}
          <div className="flex-1 py-2 md:py-4 space-y-3 md:space-y-4 min-h-0 flex flex-col overflow-hidden">
            {/* Chapter Select Filter Dropdown */}
            <div className="space-y-1 shrink-0">
              <label className="block text-[10px] font-sans font-bold text-zinc-400 uppercase tracking-wider">
                {currentLang === 'id' ? 'PILIH BAB' : 'SELECT CHAPTER'}
              </label>
              {selectedManhwaDetail.chapters.length === 0 ? (
                <div className="text-xs text-rose-400 italic">
                  {currentLang === 'id' ? 'Tidak ada bab terdeteksi. Silakan pilih dari semua halaman.' : 'No chapters detected. Choose from all pages.'}
                </div>
              ) : (
                <select
                  value={selectedCoverChapter ? selectedManhwaDetail.chapters.indexOf(selectedCoverChapter) : ''}
                  onChange={(e) => {
                    const idx = parseInt(e.target.value, 10);
                    const ch = selectedManhwaDetail.chapters[idx];
                    setSelectedCoverChapter(ch);
                    if (ch) {
                      handleCoverPageChange(ch.startPage);
                    }
                  }}
                  className="w-full bg-[#0F1011] border border-zinc-800 text-zinc-200 px-4 py-2 ml-0 rounded-full text-xs transition focus:outline-none focus:border-orange-550 cursor-pointer shadow-inner"
                >
                  {selectedManhwaDetail.chapters.map((ch: ChapterSegment, idx: number) => (
                    <option key={idx} value={idx}>
                      {ch.title} ({ch.endPage - ch.startPage + 1} hlm)
                    </option>
                  ))}
                </select>
              )}
            </div>

            {/* Scrollable grid of page thumbnails/numbers */}
            <div className="space-y-1 md:space-y-2 flex-1 flex flex-col min-h-0 overflow-hidden">
              <label className="block text-[10px] font-sans font-bold text-zinc-400 uppercase tracking-wider shrink-0">
                {currentLang === 'id' ? 'PILIH HALAMAN' : 'SELECT PAGE'}
              </label>
              
              <div className="flex-1 overflow-y-auto border border-zinc-800 bg-[#0F1011]/80 rounded-2xl p-3 md:p-4 min-h-[100px] md:min-h-[140px] custom-scrollbar">
                <div className="grid grid-cols-2 xs:grid-cols-3 sm:grid-cols-3 md:grid-cols-4 gap-2">
                  {(() => {
                    const filteredPages = selectedManhwaDetail.pages.filter((p: ManhwaPage) => {
                      if (!selectedCoverChapter) return true;
                      return p.pageNumber >= selectedCoverChapter.startPage && p.pageNumber <= selectedCoverChapter.endPage;
                    });

                    return filteredPages.map((page: ManhwaPage) => {
                      const isSelected = selectedCoverPage === page.pageNumber;
                      return (
                        <button
                          key={page.pageNumber}
                          onClick={() => handleCoverPageChange(page.pageNumber)}
                          className={`p-3 rounded-2xl border text-left transition-all cursor-pointer flex flex-col gap-1 justify-center ${
                            isSelected
                              ? 'bg-orange-500/10 text-orange-450 border-orange-500/50 shadow-sm font-semibold'
                              : 'bg-[#1E1F20]/60 text-zinc-400 border-zinc-800 hover:border-zinc-700 hover:text-white'
                          }`}
                        >
                          <span className="text-xs block text-zinc-200 font-bold">
                            {currentLang === 'id' ? 'Halaman' : 'Page'} {page.pageNumber}
                          </span>
                          <span className="text-[10px] opacity-80 truncate block text-zinc-400">
                            {page.name}
                          </span>
                        </button>
                      );
                    });
                  })()}
                </div>
              </div>
            </div>
          </div>

          {/* Footer Buttons */}
          <div className="flex gap-3 pt-4 border-t border-zinc-800/80 shrink-0">
            <button
              onClick={() => setIsCoverSelectorOpen(false)}
              className="flex-1 py-2.5 px-4 bg-zinc-800 hover:bg-zinc-700 text-zinc-400 hover:text-white rounded-full font-bold text-xs uppercase tracking-wider transition-all cursor-pointer text-center"
            >
              {currentLang === 'id' ? 'Batal' : 'Cancel'}
            </button>
            <button
              onClick={handleSaveCover}
              disabled={isSavingCover || !selectedCoverBlob}
              className={`flex-1 py-2.5 px-4 rounded-full font-bold text-xs uppercase tracking-wider transition-all text-center flex items-center justify-center gap-1.5 ${
                selectedCoverBlob && !isSavingCover
                  ? 'bg-orange-600 hover:bg-orange-500 text-white cursor-pointer shadow-md'
                  : 'bg-zinc-800 text-zinc-500 border border-zinc-800/60 cursor-not-allowed'
              }`}
            >
              {isSavingCover ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  <span>{currentLang === 'id' ? 'Menyimpan...' : 'Saving...'}</span>
                </>
              ) : (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>{currentLang === 'id' ? 'Simpan Cover' : 'Set Cover'}</span>
                </>
              )}
            </button>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
};
