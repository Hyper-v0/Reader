/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { AlertCircle, ChevronLeft, ChevronRight, Layers } from '../../../components/Icon';
import { MangaPageImage } from '../../../components/MangaPageImage';
import { ReaderSettings } from '../../../types';
import { ChapterSegment } from '../../../utils/chapterUtils';
import { dbService } from '../../../lib/db';

interface ReaderCanvasProps {
  manhwaId: string;
  currentLang: 'id' | 'en';
  settings: ReaderSettings;
  visiblePages: {
    pageNumber: number;
    objectUrl: string;
    name: string;
    chapterIndex: number;
    chapterTitle: string;
    isChapterStart: boolean;
  }[];
  pageRefs: React.MutableRefObject<Record<number, HTMLDivElement | null>>;
  failedPages: Record<number, boolean>;
  setFailedPages: React.Dispatch<React.SetStateAction<Record<number, boolean>>>;
  isFullscreen: boolean;
  isVirtualFullscreen: boolean;
  activeChapterIndex: number;
  activeChapter: ChapterSegment | undefined;
  currentPage: number;
  totalPages: number;
  chapters: ChapterSegment[];
  setActiveChapterIndex: (idx: number) => void;
  setCurrentPage: (page: number) => void;
  scrollToPage: (pageNum: number) => void;
  goToNextPage: () => void;
  goToPrevPage: () => void;
  currentPageIndexInPages: number;
  onBack: () => void;
}

export const ReaderCanvas: React.FC<ReaderCanvasProps> = ({
  manhwaId,
  currentLang,
  settings,
  visiblePages,
  pageRefs,
  failedPages,
  setFailedPages,
  isFullscreen,
  isVirtualFullscreen,
  activeChapterIndex,
  activeChapter,
  currentPage,
  totalPages,
  chapters,
  setActiveChapterIndex,
  setCurrentPage,
  scrollToPage,
  goToNextPage,
  goToPrevPage,
  currentPageIndexInPages,
  onBack,
}) => {
  const currentPageInChapter = visiblePages.findIndex((p) => p.pageNumber === currentPage) + 1 || 1;
  const activePage = visiblePages.find((p) => p.pageNumber === currentPage) || visiblePages[0];

  return (
    <main className="pt-20 pb-28 min-h-screen flex flex-col items-center font-sans">
      
      {/* VERTICAL STREAM SCROLL MODE (WEBTOON STRIPS) */}
      {settings.readingMode === 'vertical' ? (
        <div 
          id="reader-canvas-vertical"
          className="w-full flex flex-col items-center"
          style={{ 
            maxWidth: `${settings.zoomWidth}%`,
            gap: settings.gapSize === 'none' ? '0px' : settings.gapSize === 'sm' ? '8px' : settings.gapSize === 'md' ? '20px' : '40px'
          }}
        >
          {visiblePages.map((page) => (
            <React.Fragment key={page.pageNumber}>
              <div
                ref={(el) => { pageRefs.current[page.pageNumber] = el; }}
                data-page={page.pageNumber}
                className={`w-full relative overflow-hidden bg-black ${
                  settings.gapSize === 'none'
                    ? 'shadow-none border-none'
                    : 'shadow-md border border-zinc-850/30'
                } ${(isFullscreen || isVirtualFullscreen) ? 'rounded-none' : 'rounded-2xl'}`}
              >
                {failedPages[page.pageNumber] ? (
                  <div className="w-full py-16 px-4 flex flex-col items-center justify-center text-center bg-red-950/20 border border-rose-900/40 rounded-2xl my-2 text-zinc-400 select-none box-border font-sans">
                    <AlertCircle className="w-10 h-10 text-rose-500 mb-2.5 animate-pulse" />
                    <span className="text-xs font-bold text-rose-450 uppercase tracking-wider">
                      {currentLang === 'id' ? 'Gagal Memuat Gambar' : 'Failed to Load Image'}
                    </span>
                    <span className="text-[10px] text-zinc-400 uppercase tracking-wider mt-1 font-semibold">
                      {page.name} (HAL {page.pageNumber})
                    </span>
                    <button
                      onClick={() => setFailedPages(prev => ({ ...prev, [page.pageNumber]: false }))}
                      className="mt-3.5 px-4 py-2 bg-rose-600 hover:bg-rose-500 text-white font-bold text-[10px] uppercase tracking-wider rounded-full transition-all cursor-pointer shadow-md"
                    >
                      {currentLang === 'id' ? 'Muat Ulang' : 'Retry'}
                    </button>
                  </div>
                ) : (
                  <MangaPageImage
                    manhwaId={manhwaId}
                    pageNumber={page.pageNumber}
                    name={page.name}
                    className="w-full h-auto block select-none pointer-events-none"
                    referrerPolicy="no-referrer"
                    onLoadError={() => setFailedPages(prev => ({ ...prev, [page.pageNumber]: true }))}
                    lang={currentLang}
                    chapterIndex={page.chapterIndex}
                    activeChapterIndex={activeChapterIndex}
                  />
                )}
              </div>
            </React.Fragment>
          ))}
        </div>
      ) : (
        /* SINGLE PAGE CHANGER MODE */
        <div 
          id="reader-canvas-single"
          className="w-full flex flex-col items-center px-4"
          style={{ maxWidth: `${settings.zoomWidth}%` }}
        >
          {/* Active Chapter Label in Single Page Mode */}
          {activeChapter && (
            <div className="mb-4 text-center select-none font-sans">
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-zinc-350 bg-[#0F1011] border border-zinc-800 px-4 py-2 rounded-full inline-block shadow-md">
                {activeChapter.title}
              </span>
              <span className="text-[9px] text-zinc-500 uppercase tracking-wider block mt-1.5 font-bold">
                {currentLang === 'id' ? 'HALAMAN TOTAL COCOK' : 'TOTAL MATCHING PAGE'} : {currentPage} / {totalPages}
              </span>
            </div>
          )}

          <div className={`relative w-full shadow-2xl overflow-hidden border border-zinc-800 bg-zinc-950 flex items-center justify-center min-h-[350px] ${
            (isFullscreen || isVirtualFullscreen) ? 'rounded-none' : 'rounded-2xl'
          }`}>
            {activePage && (
              failedPages[activePage.pageNumber] ? (
                <div className="w-full py-24 px-6 flex flex-col items-center justify-center text-center bg-red-950/20 border border-rose-900/40 rounded-2xl text-zinc-400 select-none box-border font-sans">
                  <AlertCircle className="w-12 h-12 text-rose-500 mb-3 animate-pulse" />
                  <span className="text-xs font-bold text-rose-450 uppercase tracking-wider">
                    {currentLang === 'id' ? 'Gagal Memuat Gambar' : 'Failed to Load Image'}
                  </span>
                  <span className="text-[10px] text-zinc-450 uppercase tracking-wider mt-2 font-semibold">
                    {activePage.name} (HAL {activePage.pageNumber})
                  </span>
                  <button
                    onClick={() => setFailedPages(prev => ({ ...prev, [activePage.pageNumber]: false }))}
                    className="mt-4 px-4.5 py-2.5 bg-rose-600 hover:bg-rose-500 text-white font-black rounded-full transition-all cursor-pointer font-bold text-xs shadow-md"
                  >
                    {currentLang === 'id' ? 'Coba Lagi' : 'Retry'}
                  </button>
                </div>
              ) : (
                <MangaPageImage
                  manhwaId={manhwaId}
                  pageNumber={activePage.pageNumber}
                  name={activePage.name}
                  className="w-full h-auto block max-h-[85vh] object-contain select-none"
                  referrerPolicy="no-referrer"
                  onLoadError={() => setFailedPages(prev => ({ ...prev, [activePage.pageNumber]: true }))}
                  lang={currentLang}
                  chapterIndex={activePage.chapterIndex}
                  activeChapterIndex={activeChapterIndex}
                />
              )
            )}

            {/* Side Floating click zones to change pages */}
            <button
              id="prev-page-floating-btn"
              onClick={settings.reverseDirection ? goToNextPage : goToPrevPage}
              disabled={settings.reverseDirection ? currentPageIndexInPages >= totalPages - 1 : currentPageIndexInPages <= 0}
              className="absolute left-2.5 top-1/2 -translate-y-1/2 p-3 bg-black/65 hover:bg-black/90 disabled:opacity-20 text-white rounded-full transition-all border border-zinc-850 shrink-0 cursor-pointer disabled:cursor-not-allowed shadow-md"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            
            <button
              id="next-page-floating-btn"
              onClick={settings.reverseDirection ? goToPrevPage : goToNextPage}
              disabled={settings.reverseDirection ? currentPageIndexInPages <= 0 : currentPageIndexInPages >= totalPages - 1}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-3 bg-black/65 hover:bg-black/90 disabled:opacity-20 text-white rounded-full transition-all border border-zinc-850 shrink-0 cursor-pointer disabled:cursor-not-allowed shadow-md"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>

          {/* Pagination numbers bottom slider click indicator */}
          <div className="flex gap-4 items-center justify-center mt-6 w-full max-w-sm">
            <button
              id="prev-page-indicator-btn"
              onClick={goToPrevPage}
              disabled={currentPageIndexInPages <= 0}
              className="px-4 py-2 bg-zinc-800 text-zinc-200 rounded-full hover:bg-zinc-700 disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed text-[11px] font-bold uppercase tracking-wider transition-all shadow-sm"
            >
              {currentLang === 'id' ? 'Sebelumnya' : 'Previous'}
            </button>
            <span className="font-bold text-sm text-zinc-400">
              {currentPageInChapter} / {visiblePages.length}
            </span>
            <button
              id="next-page-indicator-btn"
              onClick={goToNextPage}
              disabled={currentPageIndexInPages >= totalPages - 1}
              className="px-4 py-2 bg-zinc-800 text-zinc-200 rounded-full hover:bg-zinc-700 disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed text-[11px] font-bold uppercase tracking-wider transition-all shadow-sm"
            >
              {currentLang === 'id' ? 'Selanjutnya' : 'Next'}
            </button>
          </div>
        </div>
      )}

      {/* BOTTOM ACTIVE CHAPTER PROGRESSION WIDGET */}
      {chapters.length > 1 ? (
        <div className="w-full text-center mt-6 py-5 border-t border-zinc-800/50 max-w-md px-6 leading-relaxed mx-auto font-sans">
          <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 bg-[#0F1011] border border-zinc-800 px-4 py-1.5 rounded-full inline-block shadow-md mb-4.5">
            {activeChapter?.title} {currentLang === 'id' ? 'Selesai' : 'Completed'}
          </span>
          <div className="flex flex-row items-center gap-4 justify-center">
            {(() => {
              const activeChIdxInList = chapters.findIndex(ch => ch.index === activeChapterIndex);
              const hasNextCh = activeChIdxInList !== -1 && activeChIdxInList < chapters.length - 1;
              const hasPrevCh = activeChIdxInList > 0;
              
              return (
                <>
                  {hasPrevCh && (
                    <button
                      id="chapter-prev-widget-btn"
                      onClick={() => {
                        const prevCh = chapters[activeChIdxInList - 1];
                        if (prevCh) {
                          setActiveChapterIndex(prevCh.index);
                          setCurrentPage(prevCh.startPage);
                          dbService.updateManhwaProgress(manhwaId, prevCh.startPage);
                        }
                      }}
                      title={currentLang === 'id' ? 'Kembali ke Bab Sebelumnya' : 'Back to Previous Chapter'}
                      style={{ 
                        background: 'linear-gradient(135deg, var(--accent-color-dark, #EA580C), var(--accent-color, #F97316))'
                      }}
                      className="w-12 h-12 rounded-full text-white transition-all duration-300 cursor-pointer flex items-center justify-center shadow-lg hover:scale-105 active:scale-95 border border-white/5"
                    >
                      <ChevronLeft className="w-5.5 h-5.5 text-white" />
                    </button>
                  )}

                  {hasNextCh && (
                    <button
                      id="chapter-next-widget-btn"
                      onClick={() => {
                        const nextCh = chapters[activeChIdxInList + 1];
                        if (nextCh) {
                          setActiveChapterIndex(nextCh.index);
                          setCurrentPage(nextCh.startPage);
                          dbService.updateManhwaProgress(manhwaId, nextCh.startPage);
                        }
                      }}
                      title={currentLang === 'id' ? 'Lanjut ke Bab Selanjutnya' : 'Continue to Next Chapter'}
                      style={{ 
                        background: 'linear-gradient(135deg, var(--accent-color-dark, #EA580C), var(--accent-color, #F97316))'
                      }}
                      className="w-12 h-12 rounded-full text-white transition-all duration-300 cursor-pointer flex items-center justify-center shadow-lg hover:scale-105 active:scale-95 border border-white/5"
                    >
                      <ChevronRight className="w-5.5 h-5.5 text-white" />
                    </button>
                  )}
                </>
              );
            })()}
          </div>
        </div>
      ) : (
        /* SINGLE MAIN CHAPTER RE-ROUTE ACTION */
        <div className="w-full text-center mt-6 py-5 border-t border-zinc-800/50 max-w-sm px-6 font-sans">
          <Layers className="w-6 h-6 text-zinc-500 mx-auto mb-2 opacity-80" />
          <h4 className="font-bold text-zinc-300 text-xs uppercase tracking-wider">
            {currentLang === 'id' ? 'AKHIR DOKUMEN KOMIK' : 'END OF COMIC DOCUMENT'}
          </h4>
          <p className="text-[11px] text-zinc-400 mt-1.5 leading-relaxed">
            {currentLang === 'id' ? 'Anda telah mencapai halaman terakhir. Kembali ke detail manhwa.' : 'You have reached the final page. Back to manhwa details.'}
          </p>
          <button 
            id="reader-back-to-details-btn"
            onClick={onBack}
            className="mt-4 px-4 py-2 bg-orange-600/10 hover:bg-orange-500/20 text-orange-450 font-bold text-xs uppercase tracking-wider rounded-full border border-orange-500/25 transition-all cursor-pointer shadow-sm"
          >
            {currentLang === 'id' ? 'Kembali Ke Detail Manhwa' : 'Back To Manhwa Details'}
          </button>
        </div>
      )}

    </main>
  );
};
