/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { 
  Info, X, Layers, Clock, HardDrive, FileText, EyeOff
} from '../../../components/Icon';
import { Manhwa, ManhwaPage } from '../../../types';
import { ChapterSegment } from '../../../utils/chapterUtils';
import { translations } from '../../../lib/translations';
import { dbService } from '../../../lib/db';

interface ChapterInfoModalProps {
  chapter: ChapterSegment | null;
  manhwa: Manhwa;
  pages: ManhwaPage[];
  currentLang: 'id' | 'en';
  onClose: () => void;
}

function formatBytes(bytes: number, decimals = 1): string {
  if (!bytes || bytes === 0) return '0 B';
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(dm))} ${sizes[i]}`;
}

export const ChapterInfoModal: React.FC<ChapterInfoModalProps> = ({
  chapter,
  manhwa,
  pages,
  currentLang,
  onClose,
}) => {
  const [loadedPages, setLoadedPages] = useState<ManhwaPage[]>([]);
  const [isLoadingPages, setIsLoadingPages] = useState(false);

  if (!chapter) return null;

  const totalChapterPages = chapter.endPage - chapter.startPage + 1;

  // Filter pages for this chapter
  const chapterPages = pages.filter(
    (p) => p.pageNumber >= chapter.startPage && p.pageNumber <= chapter.endPage
  );

  // If pages passed don't contain real Blobs or page list, load them from db
  useEffect(() => {
    let isSubscribed = true;
    const fetchChapterPages = async () => {
      setIsLoadingPages(true);
      try {
        const fullPages = await dbService.getManhwaPages(manhwa.id);
        if (isSubscribed) {
          const filtered = fullPages.filter(
            (p) => p.pageNumber >= chapter.startPage && p.pageNumber <= chapter.endPage
          );
          setLoadedPages(filtered);
        }
      } catch (err) {
        console.error('Failed to load chapter pages detail:', err);
      } finally {
        if (isSubscribed) setIsLoadingPages(false);
      }
    };

    fetchChapterPages();
    return () => {
      isSubscribed = false;
    };
  }, [manhwa.id, chapter.startPage, chapter.endPage]);

  const activePagesList = loadedPages.length > 0 ? loadedPages : chapterPages;

  // Calculate total chapter storage size
  const totalSizeBytes = activePagesList.reduce((acc, p) => {
    if (p.blob && p.blob.size) return acc + p.blob.size;
    return acc;
  }, 0);

  // Extract unique mime types
  const mimeTypes = Array.from(
    new Set(
      activePagesList
        .map((p) => p.mimeType)
        .filter(Boolean)
        .map((m) => m.replace('image/', '').toUpperCase())
    )
  );

  // Hidden pages inside this chapter
  const hiddenCountInChapter = (manhwa.hiddenPages || []).filter(
    (pNum) => pNum >= chapter.startPage && pNum <= chapter.endPage
  ).length;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      className="fixed inset-0 z-[85] flex items-center justify-center p-4 font-sans"
    >
      {/* Backdrop overlay */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.2, ease: 'easeOut' }}
        onClick={onClose}
        className="absolute inset-0 bg-black/85 backdrop-blur-md"
      />

      {/* Modal Box */}
      <motion.div
        initial={{ scale: 0.95, opacity: 0, y: 10 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.95, opacity: 0, y: 10 }}
        transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
        className="bg-[#1E1F20]/95 backdrop-blur-sm border border-zinc-800/80 w-full max-w-2xl rounded-2xl sm:rounded-3xl overflow-hidden shadow-2xl relative z-10 flex flex-col max-h-[92vh] sm:max-h-[88vh] modal-responsive-container font-sans will-change-transform"
      >
        {/* Top Accent Highlight */}
        <div className="h-1.5 w-full bg-gradient-to-r from-cyan-500 via-blue-500 to-indigo-500 shrink-0" />

        {/* Modal Header */}
        <div className="p-4 sm:p-5 border-b border-zinc-800/80 flex justify-between items-center shrink-0">
          <div className="flex items-center gap-3 min-w-0 pr-2">
            <div className="p-2.5 bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 rounded-2xl shrink-0">
              <Info className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded-full bg-cyan-500/15 text-cyan-400 font-semibold text-[10px] uppercase tracking-wider">
                  #{chapter.index}
                </span>
                <h3 className="text-sm sm:text-base font-bold text-zinc-100 uppercase tracking-wide truncate">
                  {currentLang === 'id' ? 'Info Rincian Bab' : 'Chapter Details Info'}
                </h3>
              </div>
              <p className="text-xs text-zinc-400 font-medium truncate mt-0.5">
                {chapter.title} <span className="text-zinc-600">•</span> {manhwa.title}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 bg-zinc-800/80 hover:bg-rose-600 text-zinc-300 hover:text-white rounded-full border border-zinc-700/80 hover:border-rose-500 transition-all cursor-pointer flex items-center justify-center shadow-md group shrink-0"
            title={translations[currentLang].tutup}
            aria-label="Tutup"
          >
            <X className="w-4.5 h-4.5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-4 sm:p-5 overflow-y-auto flex-1 custom-scrollbar space-y-4">
          {/* Stats Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {/* Stat 1: Chapter Index */}
            <div className="bg-[#0F1011] border border-zinc-800/80 rounded-2xl p-3 flex flex-col justify-between">
              <span className="text-[10px] font-semibold text-zinc-500 uppercase tracking-wider">
                {currentLang === 'id' ? 'Nomor Bab' : 'Chapter Number'}
              </span>
              <div className="flex items-center gap-1.5 mt-1">
                <Layers className="w-4 h-4 text-cyan-400 shrink-0" />
                <span className="text-base font-bold text-zinc-100">#{chapter.index}</span>
              </div>
            </div>

            {/* Stat 2: Total Pages */}
            <div className="bg-[#0F1011] border border-zinc-800/80 rounded-2xl p-3 flex flex-col justify-between">
              <span className="text-[10px] font-semibold text-zinc-500 uppercase tracking-wider">
                {currentLang === 'id' ? 'Jumlah Halaman' : 'Total Pages'}
              </span>
              <div className="flex items-center gap-1.5 mt-1">
                <FileText className="w-4 h-4 text-amber-400 shrink-0" />
                <span className="text-base font-bold text-zinc-100">{totalChapterPages}</span>
              </div>
            </div>

            {/* Stat 3: Date & Time Added */}
            <div className="bg-[#0F1011] border border-zinc-800/80 rounded-2xl p-3 flex flex-col justify-between">
              <span className="text-[10px] font-semibold text-zinc-500 uppercase tracking-wider">
                {currentLang === 'id' ? 'Tanggal & Waktu' : 'Date & Time Added'}
              </span>
              <div className="flex items-center gap-1.5 mt-1">
                <Clock className="w-4 h-4 text-blue-400 shrink-0" />
                <span className="text-[11px] font-bold text-zinc-200 leading-tight">
                  {manhwa.addedAt
                    ? new Date(manhwa.addedAt).toLocaleString(
                        currentLang === 'id' ? 'id-ID' : 'en-US',
                        {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        }
                      )
                    : '-'}
                </span>
              </div>
            </div>

            {/* Stat 4: Estimated Chapter Size */}
            <div className="bg-[#0F1011] border border-zinc-800/80 rounded-2xl p-3 flex flex-col justify-between">
              <span className="text-[10px] font-semibold text-zinc-500 uppercase tracking-wider">
                {currentLang === 'id' ? 'Ukuran Berkas' : 'File Size'}
              </span>
              <div className="flex items-center gap-1.5 mt-1">
                <HardDrive className="w-4 h-4 text-emerald-400 shrink-0" />
                <span className="text-xs font-bold text-zinc-200">
                  {totalSizeBytes > 0 ? formatBytes(totalSizeBytes) : '~ (Lokal)'}
                </span>
              </div>
            </div>
          </div>

          {/* Format Metadata Card */}
          <div className="bg-[#0F1011]/80 border border-zinc-800/80 rounded-2xl p-3 flex flex-wrap items-center gap-2 text-xs">
            <span className="text-[10px] font-semibold text-zinc-500 uppercase">
              {currentLang === 'id' ? 'Format:' : 'Format:'}
            </span>
            {mimeTypes.length > 0 ? (
              mimeTypes.map((fmt) => (
                <span
                  key={fmt}
                  className="px-2 py-0.5 bg-zinc-800 text-zinc-300 border border-zinc-700 rounded-md text-[10px] font-mono font-bold"
                >
                  {fmt}
                </span>
              ))
            ) : (
              <span className="px-2 py-0.5 bg-zinc-800 text-zinc-400 rounded-md text-[10px] font-mono">
                IMAGE/LOKAL
              </span>
            )}

            {hiddenCountInChapter > 0 && (
              <span className="px-2 py-0.5 bg-rose-950/60 border border-rose-500/30 text-rose-300 rounded-md text-[10px] font-semibold flex items-center gap-1">
                <EyeOff className="w-3 h-3 text-rose-400" />
                <span>
                  {currentLang === 'id'
                    ? `${hiddenCountInChapter} Halaman Disembunyikan`
                    : `${hiddenCountInChapter} Pages Hidden`}
                </span>
              </span>
            )}
          </div>

          {/* List of Pages inside Chapter */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <h4 className="text-xs font-bold text-zinc-300 uppercase tracking-wider flex items-center gap-1.5">
                <FileText className="w-4 h-4 text-cyan-400" />
                <span>{currentLang === 'id' ? 'Daftar Halaman Dalam Bab' : 'Pages List In Chapter'}</span>
              </h4>
              <span className="text-[10px] text-zinc-500 font-mono">
                {activePagesList.length} {currentLang === 'id' ? 'File' : 'Files'}
              </span>
            </div>

            <div className="bg-[#0F1011] border border-zinc-800/80 rounded-2xl max-h-56 overflow-y-auto p-2 space-y-1 custom-scrollbar">
              {isLoadingPages ? (
                <div className="py-6 text-center text-xs text-zinc-500">
                  {currentLang === 'id' ? 'Memuat rincian file...' : 'Loading file details...'}
                </div>
              ) : activePagesList.length === 0 ? (
                <div className="py-6 text-center text-xs text-zinc-500">
                  {currentLang === 'id' ? 'Tidak ada data halaman.' : 'No page data available.'}
                </div>
              ) : (
                activePagesList.map((p, idx) => {
                  const isHidden = (manhwa.hiddenPages || []).includes(p.pageNumber);
                  return (
                    <div
                      key={p.pageNumber}
                      className={`flex items-center justify-between p-2 rounded-xl text-xs font-sans transition-colors ${
                        isHidden
                          ? 'bg-rose-950/20 border border-rose-900/30 text-rose-300'
                          : 'bg-zinc-850/50 hover:bg-zinc-800 text-zinc-300 border border-zinc-800/40'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="w-7 text-center py-0.5 rounded-lg bg-zinc-800 text-cyan-400 font-mono font-bold text-[10px] shrink-0">
                          #{idx + 1}
                        </span>
                        <div className="min-w-0">
                          <p className="font-semibold text-zinc-200 truncate leading-tight text-xs">
                            {p.name || `Halaman_${p.pageNumber}`}
                          </p>
                          <p className="text-[10px] text-zinc-500 font-mono">
                            {currentLang === 'id' ? 'Global' : 'Global'} #{p.pageNumber} • {p.mimeType ? p.mimeType.replace('image/', '').toUpperCase() : 'IMG'}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0 ml-2">
                        {p.blob && p.blob.size > 0 && (
                          <span className="text-[10px] font-mono text-zinc-400">
                            {formatBytes(p.blob.size)}
                          </span>
                        )}
                        {isHidden && (
                          <span className="px-1.5 py-0.5 rounded bg-rose-900/60 text-rose-300 text-[9px] font-semibold">
                            {currentLang === 'id' ? 'Sembunyi' : 'Hidden'}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
};
