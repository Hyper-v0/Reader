/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Trash2, RotateCcw, AlertCircle, BookOpen, Inbox } from '../../../components/Icon';
import { translations } from '../../../lib/translations';
import { Manhwa } from '../../../types';

interface RecycleBinModalProps {
  isOpen: boolean;
  onClose: () => void;
  recycledManhwas: Manhwa[];
  currentLang: 'id' | 'en';
  onRestore: (manhwaId: string) => Promise<void>;
  onPermanentDelete: (manhwaId: string) => Promise<void>;
  onEmptyRecycleBin: () => Promise<void>;
}

export const RecycleBinModal: React.FC<RecycleBinModalProps> = ({
  isOpen,
  onClose,
  recycledManhwas,
  currentLang,
  onRestore,
  onPermanentDelete,
  onEmptyRecycleBin,
}) => {
  const [confirmEmpty, setConfirmEmpty] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [restoringId, setRestoringId] = useState<string | null>(null);
  const [isProcessingEmpty, setIsProcessingEmpty] = useState(false);

  const formatDate = (timestamp?: number) => {
    if (!timestamp) return currentLang === 'id' ? 'Baru saja' : 'Just now';
    const date = new Date(timestamp);
    return date.toLocaleDateString(currentLang === 'id' ? 'id-ID' : 'en-US', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const handleConfirmEmptyAll = async () => {
    setIsProcessingEmpty(true);
    try {
      await onEmptyRecycleBin();
      setConfirmEmpty(false);
    } catch (err) {
      console.error('Failed to empty recycle bin:', err);
    } finally {
      setIsProcessingEmpty(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 font-sans"
        >
          {/* Backdrop */}
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            onClick={onClose} 
            className="absolute inset-0 bg-black/80 backdrop-blur-md" 
          />

          {/* Main Container */}
          <motion.div
            initial={{ scale: 0.95, opacity: 0, y: 10 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.95, opacity: 0, y: 10 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="relative w-full max-w-2xl max-h-[88vh] bg-[#141517] border border-zinc-800/90 rounded-3xl shadow-2xl overflow-hidden flex flex-col z-10 will-change-transform"
          >
        
        {/* Header */}
        <div className="p-5 border-b border-zinc-800/80 flex items-center justify-between gap-4 bg-[#18191C]/60">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-rose-500/10 border border-rose-500/20 text-rose-400 rounded-2xl shrink-0">
              <Trash2 className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-bold text-zinc-100 uppercase tracking-wide">
                  {translations[currentLang].recycleBinTitle}
                </h3>
                <span className="px-2 py-0.5 rounded-full bg-rose-500/15 border border-rose-500/30 text-rose-400 text-[10px] font-bold font-mono">
                  {recycledManhwas.length}
                </span>
              </div>
              <p className="text-[11px] text-zinc-400 font-medium tracking-wide mt-0.5">
                {translations[currentLang].recycleBinDesc}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {recycledManhwas.length > 0 && !confirmEmpty && (
              <button
                onClick={() => setConfirmEmpty(true)}
                className="px-3 py-1.5 bg-rose-950/40 hover:bg-rose-900/60 text-rose-400 border border-rose-800/40 rounded-full font-bold text-[11px] uppercase tracking-wider transition-all cursor-pointer flex items-center gap-1.5 shadow-sm"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{translations[currentLang].emptyRecycleBin}</span>
              </button>
            )}

            <button
              onClick={onClose}
              className="p-2 text-zinc-400 hover:text-white bg-zinc-800/60 hover:bg-zinc-800 rounded-full transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Empty Confirmation Prompt Banner */}
        {confirmEmpty && (
          <div className="p-4 bg-rose-950/30 border-b border-rose-900/40 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-rose-200">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
              <span>
                {currentLang === 'id' 
                  ? `Kosongkan semua ${recycledManhwas.length} komik dari Tong Sampah secara permanen?` 
                  : `Permanently delete all ${recycledManhwas.length} comics from Recycle Bin?`}
              </span>
            </div>
            <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
              <button
                onClick={() => setConfirmEmpty(false)}
                disabled={isProcessingEmpty}
                className="px-3 py-1 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 rounded-full font-semibold text-[11px] transition-all cursor-pointer"
              >
                {translations[currentLang].batal}
              </button>
              <button
                onClick={handleConfirmEmptyAll}
                disabled={isProcessingEmpty}
                className="px-3 py-1 bg-rose-600 hover:bg-rose-500 text-white rounded-full font-bold text-[11px] transition-all cursor-pointer uppercase tracking-wider shadow-md"
              >
                {isProcessingEmpty 
                  ? (currentLang === 'id' ? 'Memproses...' : 'Processing...') 
                  : translations[currentLang].emptyRecycleBin}
              </button>
            </div>
          </div>
        )}

        {/* Content Body */}
        <div className="p-4 sm:p-5 overflow-y-auto flex-1 space-y-3 custom-scrollbar">
          {recycledManhwas.length === 0 ? (
            <div className="py-12 flex flex-col items-center justify-center text-center space-y-3">
              <div className="p-4 bg-zinc-800/40 border border-zinc-800 rounded-3xl text-zinc-500">
                <Inbox className="w-8 h-8" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-zinc-300">
                  {translations[currentLang].recycleBinEmpty}
                </h4>
                <p className="text-xs text-zinc-500 mt-1 max-w-xs">
                  {translations[currentLang].recycleBinEmptyDesc}
                </p>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3">
              {recycledManhwas.map((manhwa) => (
                <div
                  key={manhwa.id}
                  className="bg-[#1B1C1E]/90 border border-zinc-800/80 hover:border-zinc-700/80 rounded-2xl p-3 flex items-center justify-between gap-3 transition-all group"
                >
                  {/* Left: Thumbnail + Title Info */}
                  <div className="flex items-center gap-3.5 min-w-0 flex-1">
                    <div className="w-12 h-16 sm:w-14 sm:h-20 bg-zinc-900 rounded-xl overflow-hidden shrink-0 border border-zinc-800/80 relative">
                      {manhwa.coverUrl ? (
                        <img 
                          src={manhwa.coverUrl} 
                          alt={manhwa.title} 
                          className="w-full h-full object-cover opacity-85 group-hover:opacity-100 transition-opacity"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-zinc-600 bg-zinc-900">
                          <BookOpen className="w-5 h-5" />
                        </div>
                      )}
                    </div>

                    <div className="min-w-0 flex-1 space-y-1">
                      <h4 className="text-xs sm:text-sm font-bold text-zinc-200 line-clamp-1 group-hover:text-white transition-colors">
                        {manhwa.title}
                      </h4>
                      <div className="flex items-center gap-2 text-[10px] sm:text-[11px] text-zinc-400 font-medium flex-wrap">
                        <span className="text-orange-400 font-semibold font-mono">
                          {manhwa.totalPages} {translations[currentLang].page}
                        </span>
                        <span>•</span>
                        <span className="text-zinc-500">
                          {currentLang === 'id' ? 'Dihapus:' : 'Deleted:'} {formatDate(manhwa.deletedAt)}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Right: Actions */}
                  <div className="flex items-center gap-2 shrink-0">
                    {/* Restore Button */}
                    <button
                      onClick={async () => {
                        setRestoringId(manhwa.id);
                        try {
                          await onRestore(manhwa.id);
                        } finally {
                          setRestoringId(null);
                        }
                      }}
                      disabled={restoringId === manhwa.id || deletingId === manhwa.id}
                      className="px-3 py-2 bg-emerald-950/40 hover:bg-emerald-900/60 border border-emerald-800/40 text-emerald-300 hover:text-emerald-200 rounded-xl text-[11px] font-bold uppercase tracking-wider transition-all cursor-pointer flex items-center gap-1.5 shadow-sm active:scale-95"
                    >
                      <RotateCcw className={`w-3.5 h-3.5 ${restoringId === manhwa.id ? 'animate-spin' : ''}`} />
                      <span className="hidden sm:inline">{translations[currentLang].restoreComic}</span>
                    </button>

                    {/* Permanent Delete Button */}
                    <button
                      onClick={async () => {
                        setDeletingId(manhwa.id);
                        try {
                          await onPermanentDelete(manhwa.id);
                        } finally {
                          setDeletingId(null);
                        }
                      }}
                      disabled={restoringId === manhwa.id || deletingId === manhwa.id}
                      className="px-2.5 py-2 bg-rose-950/30 hover:bg-rose-900/60 border border-rose-800/30 text-rose-400 hover:text-rose-300 rounded-xl text-[11px] font-bold transition-all cursor-pointer flex items-center gap-1 active:scale-95"
                      title={translations[currentLang].deletePermanen}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer Info */}
        <div className="p-3.5 border-t border-zinc-800/80 bg-[#18191C]/80 text-center">
          <p className="text-[10px] text-zinc-500 font-medium">
            {currentLang === 'id'
              ? 'Item di Tong Sampah tetap tersimpan di penyimpanan lokal perangkat Anda hingga dibersihkan secara permanen.'
              : 'Recycled items stay safely in your local storage until permanently emptied.'}
          </p>
        </div>

          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
