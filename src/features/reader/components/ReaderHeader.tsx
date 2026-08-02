/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ArrowLeft, Layers, ChevronDown, Settings } from '../../../components/Icon';
import { LongPressTooltip } from '../../../components/LongPressTooltip';
import { translations } from '../../../lib/translations';
import { Manhwa } from '../../../types';
import { ChapterSegment } from '../../../utils/chapterUtils';

interface ReaderHeaderProps {
  currentLang: 'id' | 'en';
  manhwa: Manhwa | null;
  currentPageInChapter: number;
  visiblePagesLength: number;
  currentPage: number;
  totalPages: number;
  chapters: ChapterSegment[];
  activeChapter: ChapterSegment | undefined;
  showChapterDropdown: boolean;
  setShowChapterDropdown: (show: boolean) => void;
  scrollToPage: (pageNum: number) => void;
  hudVisible: boolean;
  onBack: () => void;
  showSettings: boolean;
  setShowSettings: (show: boolean) => void;
  readingMode: string;
}

export const ReaderHeader: React.FC<ReaderHeaderProps> = ({
  currentLang,
  manhwa,
  currentPageInChapter,
  visiblePagesLength,
  currentPage,
  totalPages,
  chapters,
  activeChapter,
  showChapterDropdown,
  setShowChapterDropdown,
  scrollToPage,
  hudVisible,
  onBack,
  showSettings,
  setShowSettings,
  readingMode,
}) => {
  return (
    <header className={`fixed top-0 left-0 right-0 z-40 bg-[#1E1F20]/95 backdrop-blur-md border-b border-zinc-800/80 px-4 py-2.5 flex items-center justify-between text-zinc-100 shadow-xl transition-transform duration-300 ${hudVisible ? 'translate-y-0' : '-translate-y-full'} font-sans`}>
      <div className="flex items-center gap-2 max-w-[70%] sm:max-w-[75%]">
        <LongPressTooltip content={currentLang === 'id' ? 'Kembali ke Detail Manhwa' : 'Back to Manhwa Details'} position="bottom">
          <button 
            id="reader-back-btn"
            onClick={onBack}
            className="p-2 hover:bg-zinc-850 rounded-full transition text-zinc-400 hover:text-white cursor-pointer border border-transparent hover:border-zinc-700/50 shrink-0 flex items-center justify-center shadow-sm"
          >
            <ArrowLeft className="w-4.5 h-4.5" />
          </button>
        </LongPressTooltip>
        
        <div className="text-left max-w-[120px] sm:max-w-xs truncate shrink-0">
          <h2 className="text-xs font-bold truncate pr-1 text-zinc-100 uppercase tracking-wider">{manhwa?.title}</h2>
        </div>
      </div>

      {/* Action Controls */}
      <div className="flex items-center gap-2">
        {/* DYNAMIC CHAPTER SEPARATOR DIRECTORY SELECTOR */}
        {chapters.length > 0 && (
          <div className="relative shrink-0">
            <LongPressTooltip content={translations[currentLang].chapterListTitle} position="bottom">
              <button
                id="chapter-dropdown-trigger"
                onClick={() => {
                  setShowChapterDropdown(!showChapterDropdown);
                  setShowSettings(false);
                }}
                className="px-3.5 py-2 bg-[#0F1011] hover:bg-zinc-850 border border-zinc-800 hover:border-orange-500/30 rounded-full flex items-center gap-1.5 text-[10px] font-bold text-zinc-300 hover:text-white transition cursor-pointer uppercase tracking-wider"
              >
                <Layers className="w-3.5 h-3.5 text-orange-500" />
                <span className="max-w-[70px] sm:max-w-[130px] truncate leading-none pt-[1px]">
                  {activeChapter?.index ?? 1}
                </span>
                <ChevronDown className="w-3.5 h-3.5 text-zinc-500" />
              </button>
            </LongPressTooltip>

            <AnimatePresence>
              {showChapterDropdown && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setShowChapterDropdown(false)} />
                  <motion.div
                    initial={{ opacity: 0, y: -5 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -5 }}
                    transition={{ duration: 0.12 }}
                    className="absolute right-0 mt-2.5 w-56 sm:w-64 bg-[#1E1F20]/95 backdrop-blur-sm border border-zinc-800 rounded-2xl shadow-2xl z-50 py-2.5 overflow-hidden origin-top-right font-sans"
                  >
                    <div className="px-3.5 py-1 text-[9px] text-zinc-400 font-semibold uppercase tracking-wider border-b border-zinc-800 pb-2 mb-1">
                      {translations[currentLang].chapterListTitle}
                    </div>

                    <div className="max-h-56 overflow-y-auto pr-0.5 custom-scrollbar">
                      {chapters.map((ch) => (
                        <button
                          key={`${ch.index}-${ch.startPage}`}
                          onClick={() => {
                            scrollToPage(ch.startPage);
                            setShowChapterDropdown(false);
                          }}
                          className={`w-full text-left px-3.5 py-2 text-[10px] sm:text-[11px] tracking-wide transition-colors flex justify-between items-center ${
                            activeChapter?.index === ch.index
                              ? 'bg-orange-500/10 text-orange-450 font-bold border-l-2 border-orange-500'
                              : 'text-zinc-300 hover:bg-[#0F1011]'
                          }`}
                        >
                          <span className="truncate max-w-[130px] sm:max-w-[175px] font-semibold">{ch.title}</span>
                          <span className="text-[9px] text-zinc-500 shrink-0 font-bold">
                            {currentLang === 'id' ? `HAL ${ch.startPage}-${ch.endPage}` : `PAGES ${ch.startPage}-${ch.endPage}`}
                          </span>
                        </button>
                      ))}
                    </div>
                  </motion.div>
                </>
              )}
            </AnimatePresence>
          </div>
        )}

        {/* Settings HUD Toggle */}
        <LongPressTooltip content="Pengaturan Baca" position="bottom">
          <button
            id="reader-settings-btn"
            onClick={() => { setShowSettings(!showSettings); }}
            className={`p-2 rounded-full transition cursor-pointer select-none border flex items-center justify-center shadow-sm ${
              showSettings ? 'bg-orange-600 border-orange-500 text-white shadow-md' : 'bg-zinc-800 hover:bg-zinc-750 text-zinc-300 border-zinc-750'
            }`}
          >
            <Settings className="w-4 h-4" />
          </button>
        </LongPressTooltip>
      </div>
    </header>
  );
};
