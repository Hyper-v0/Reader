/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Sliders, FileEdit, Download, RefreshCw, X } from '../../../components/Icon';
import { ChapterPageItem } from '../../../components/Library/ChapterPageItem';
import { translations } from '../../../lib/translations';
import { logger } from '../../../services/loggerService';

interface CustomZipModalProps {
  customZipChapter: any;
  setCustomZipChapter: (ch: any) => void;
  selectedManhwaDetail: any;
  currentLang: 'id' | 'en';
  customZipName: string;
  setCustomZipName: (name: string) => void;
  customZipSelectedPages: number[];
  setCustomZipSelectedPages: (pages: number[] | ((prev: number[]) => number[])) => void;
  customZipPagesList: any[];
  downloadChapterAsFolder: (
    manhwaId: string,
    zipName: string,
    start: number,
    end: number,
    selectedPages?: number[]
  ) => Promise<void>;
}

export const CustomZipModal: React.FC<CustomZipModalProps> = ({
  customZipChapter,
  setCustomZipChapter,
  selectedManhwaDetail,
  currentLang,
  customZipName,
  setCustomZipName,
  customZipSelectedPages,
  setCustomZipSelectedPages,
  customZipPagesList,
  downloadChapterAsFolder,
}) => {
  const [isDownloadingCustom, setIsDownloadingCustom] = useState(false);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      className="fixed inset-0 z-[85] flex items-center justify-center p-4 font-sans"
    >
      {/* Backdrop blur overlay */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.2, ease: 'easeOut' }}
        onClick={() => {
          if (!isDownloadingCustom) setCustomZipChapter(null);
        }}
        className="absolute inset-0 bg-black/85 backdrop-blur-md"
      />
      
      {/* Modal Card content */}
      <motion.div
        initial={{ scale: 0.95, opacity: 0, y: 10 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.95, opacity: 0, y: 10 }}
        transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
        className="bg-[#1E1F20]/95 backdrop-blur-sm border border-zinc-800/80 w-full max-w-2xl rounded-2xl sm:rounded-3xl overflow-hidden shadow-2xl relative z-10 flex flex-col max-h-[92vh] sm:max-h-[85vh] modal-responsive-container font-sans will-change-transform"
      >
        {/* Top Accent Highlight */}
        <div className="h-1.5 w-full bg-gradient-to-r from-teal-500 to-emerald-500" />
        
        {/* Header */}
        <div className="p-3.5 sm:p-5 border-b border-zinc-800/80 flex justify-between items-center shrink-0">
          <div className="flex items-center gap-2.5 sm:gap-3">
            <div className="p-2 sm:p-2.5 bg-teal-500/10 border border-teal-500/20 text-teal-400 rounded-xl sm:rounded-2xl">
              <Sliders className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
            <div>
              <h4 className="text-xs sm:text-sm font-bold text-zinc-100 uppercase tracking-wider">
                {currentLang === 'id' ? `UNDUH BAB KUSTOM: ${customZipChapter.chapterTitle}` : `CUSTOM CHAPTER DOWNLOAD: ${customZipChapter.chapterTitle}`}
              </h4>
              <p className="text-[9px] sm:text-[10px] text-zinc-400 font-medium tracking-wide mt-0.5">
                {currentLang === 'id' 
                  ? `${customZipChapter.endPage - customZipChapter.startPage + 1} Halaman asli dalam bab ini` 
                  : `${customZipChapter.endPage - customZipChapter.startPage + 1} Original pages in this chapter`}
              </p>
            </div>
          </div>
          <button
            disabled={isDownloadingCustom}
            onClick={() => setCustomZipChapter(null)}
            className={`p-2 bg-zinc-800/80 hover:bg-zinc-700 text-zinc-400 hover:text-white rounded-full transition-all flex items-center justify-center ${
              isDownloadingCustom ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'
            }`}
            title={translations[currentLang].batal || 'Tutup'}
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Grid of pages */}
        <div className="p-5 overflow-y-auto flex-1 custom-scrollbar bg-[#0F1011]">
          {/* ZIP Name Input Area */}
          <div className="mb-5 p-4 bg-[#1E1F20]/45 border border-zinc-800/80 rounded-2xl flex flex-col gap-2">
            <label className="text-[10px] font-sans font-bold text-teal-400 tracking-wider uppercase flex items-center gap-2">
              <FileEdit className="w-3.5 h-3.5 text-teal-400" />
              {currentLang === 'id' ? 'Nama Folder Hasil Unduhan' : 'Downloaded Folder Name'}
            </label>
            <div className="relative flex items-center">
              <input
                type="text"
                value={customZipName}
                onChange={(e) => setCustomZipName(e.target.value)}
                placeholder={currentLang === 'id' ? 'Masukkan nama...' : 'Enter name...'}
                className="w-full h-11 px-4 bg-[#0F1011] border border-zinc-800 focus:border-teal-550 rounded-full text-xs text-zinc-100 tracking-wide transition-all outline-none shadow-inner"
              />
            </div>
            <p className="text-[10px] text-zinc-400 font-medium tracking-wide">
              {currentLang === 'id' 
                ? 'Ubah nama di atas untuk menyesuaikan nama folder (Android) .' 
                : 'Modify the name above to customize the folder (Android) .'}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
            <p className="text-[10px] text-zinc-400 leading-relaxed font-sans font-semibold uppercase tracking-wider">
              {currentLang === 'id' 
                ? 'Pilih gambar/halaman yang ingin Anda sertakan:' 
                : 'Select images/pages you want to include:'}
            </p>
            
            <div className="flex items-center gap-2">
              {/* Select All Button */}
              <button
                type="button"
                onClick={() => {
                  const pagesArr = [];
                  for (let i = customZipChapter.startPage; i <= customZipChapter.endPage; i++) {
                    pagesArr.push(i);
                  }
                  setCustomZipSelectedPages(pagesArr);
                }}
                className="px-3.5 py-1.5 bg-[#1E1F20]/65 hover:bg-zinc-800 text-zinc-300 border border-zinc-800 rounded-full font-bold text-[10px] uppercase tracking-wider transition-all cursor-pointer"
              >
                {currentLang === 'id' ? 'Semua' : 'All'}
              </button>
              
              {/* Clear Button */}
              <button
                type="button"
                onClick={() => setCustomZipSelectedPages([])}
                className="px-3.5 py-1.5 bg-[#1E1F20]/65 hover:bg-zinc-800 text-zinc-300 border border-zinc-800 rounded-full font-bold text-[10px] uppercase tracking-wider transition-all cursor-pointer"
              >
                {currentLang === 'id' ? 'Bersihkan' : 'Clear'}
              </button>

              {/* Badge Indicator */}
              <div className="text-[10px] font-sans tracking-wide uppercase shrink-0 px-4 py-1.5 bg-[#0F1011] border border-zinc-800 rounded-full font-semibold">
                {customZipSelectedPages.length > 0 ? (
                  currentLang === 'id' ? (
                    <span className="text-teal-400 font-bold">{customZipSelectedPages.length} Gambar terpilih</span>
                  ) : (
                    <span className="text-teal-400 font-bold">{customZipSelectedPages.length} Images selected</span>
                  )
                ) : (
                  <span className="text-zinc-500">{currentLang === 'id' ? 'Belum ada gambar terpilih' : 'No images selected'}</span>
                )}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 xs:grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-2.5 sm:gap-3.5">
            {customZipPagesList.map((page) => {
              const isSelected = customZipSelectedPages.includes(page.pageNumber);
              return (
                <ChapterPageItem
                  key={page.pageNumber}
                  manhwaId={selectedManhwaDetail.manhwa.id}
                  page={page}
                  isSelected={isSelected}
                  onToggle={() => {
                    if (isSelected) {
                      setCustomZipSelectedPages(prev => prev.filter(pNum => pNum !== page.pageNumber));
                    } else {
                      setCustomZipSelectedPages(prev => [...prev, page.pageNumber]);
                    }
                  }}
                />
              );
            })}
          </div>
        </div>

        {/* Actions Footer */}
        <div className="p-4 bg-[#1E1F20] border-t border-zinc-800/80 flex items-center justify-between shrink-0 gap-3">
          <div className="hidden sm:block text-[10px] font-sans text-zinc-400 uppercase tracking-wider font-semibold">
            {currentLang === 'id' ? 'Ekspor kustom bab' : 'Custom chapter folder export'}
          </div>

          <div className="flex gap-2.5 justify-end w-full sm:w-auto">
            <button
              disabled={customZipSelectedPages.length === 0 || isDownloadingCustom}
              onClick={async () => {
                if (isDownloadingCustom || customZipSelectedPages.length === 0) return;
                setIsDownloadingCustom(true);
                const finalZipName = customZipName.trim()
                  ? customZipName.trim()
                  : `${customZipChapter.chapterTitle}_Kustom_Pilih_${customZipSelectedPages.length}`;

                logger.info('Library', 'CustomZipModal', `Initiating custom ZIP download: ${finalZipName}`, {
                  manhwaId: customZipChapter.manhwaId,
                  chapterTitle: customZipChapter.chapterTitle,
                  selectedPagesCount: customZipSelectedPages.length,
                  finalZipName,
                });

                try {
                  await downloadChapterAsFolder(
                    customZipChapter.manhwaId,
                    finalZipName,
                    customZipChapter.startPage,
                    customZipChapter.endPage,
                    customZipSelectedPages
                  );
                } catch (err: any) {
                  logger.error('Library', 'CustomZipModal', `Failed custom ZIP download for ${finalZipName}`, {
                    manhwaId: customZipChapter.manhwaId,
                    finalZipName,
                    error: err?.message || String(err),
                  }, err?.stack);
                  console.error('Custom ZIP download error:', err);
                } finally {
                  setIsDownloadingCustom(false);
                }
              }}
              className={`py-2.5 px-5 rounded-full font-bold text-xs uppercase tracking-wider transition-all text-center flex items-center justify-center gap-2 min-h-[42px] ${
                customZipSelectedPages.length === 0 || isDownloadingCustom
                  ? 'bg-teal-950/20 text-teal-500/30 border border-teal-950/10 cursor-not-allowed'
                  : 'bg-teal-600 hover:bg-teal-500 text-white border border-teal-650 hover:border-teal-550 shadow-md cursor-pointer'
              }`}
            >
              {isDownloadingCustom ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin text-teal-300" />
                  {currentLang === 'id' ? 'Mengunduh...' : 'Downloading...'}
                </>
              ) : (
                <>
                  <Download className="w-4 h-4" />
                  {currentLang === 'id' ? 'Unduh Folder' : 'Download Folder'}
                </>
              )}
            </button>
          </div>
        </div>

      </motion.div>
    </motion.div>
  );
};
