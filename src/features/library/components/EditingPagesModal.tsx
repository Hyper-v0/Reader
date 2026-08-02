/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo, useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, FileEdit, Eye, EyeOff, Trash2, AlertTriangle } from '../../../components/Icon';
import { ChapterPageItem } from '../../../components/Library/ChapterPageItem';
import { dbService } from '../../../lib/db';
import { detectChapters } from '../../../utils/chapterUtils';
import { translations } from '../../../lib/translations';

interface EditingPagesModalProps {
  editingPagesChapter: any;
  setEditingPagesChapter: (ch: any) => void;
  selectedManhwaDetail: any;
  setSelectedManhwaDetail: (detail: any) => void;
  selectedPagesToDelete: number[];
  setSelectedPagesToDelete: (pages: number[] | ((prev: number[]) => number[])) => void;
  currentLang: 'id' | 'en';
  isDeletingPages: boolean;
  setIsDeletingPages: (deleting: boolean) => void;
  setAppendFeedback: (fb: { type: 'success' | 'error'; message: string } | null) => void;
  loadLibrary: () => Promise<void>;
  calculateStorage: () => Promise<void>;
}

export const EditingPagesModal: React.FC<EditingPagesModalProps> = ({
  editingPagesChapter,
  setEditingPagesChapter,
  selectedManhwaDetail,
  setSelectedManhwaDetail,
  selectedPagesToDelete,
  setSelectedPagesToDelete,
  currentLang,
  isDeletingPages,
  setIsDeletingPages,
  setAppendFeedback,
  loadLibrary,
  calculateStorage,
}) => {
  const [showConfirmDelete, setShowConfirmDelete] = useState(false);

  useEffect(() => {
    const handleSubBackGesture = (e: Event) => {
      if (showConfirmDelete) {
        e.preventDefault();
        e.stopImmediatePropagation();
        setShowConfirmDelete(false);
      }
    };

    window.addEventListener('app:back-gesture', handleSubBackGesture, true);
    return () => {
      window.removeEventListener('app:back-gesture', handleSubBackGesture, true);
    };
  }, [showConfirmDelete]);

  const hasHiddenSelected = useMemo(() => {
    return selectedPagesToDelete.some((pNum) =>
      selectedManhwaDetail?.manhwa.hiddenPages?.includes(pNum)
    );
  }, [selectedPagesToDelete, selectedManhwaDetail]);

  const hasVisibleSelected = useMemo(() => {
    return selectedPagesToDelete.some(
      (pNum) => !selectedManhwaDetail?.manhwa.hiddenPages?.includes(pNum)
    );
  }, [selectedPagesToDelete, selectedManhwaDetail]);

  const handleHidePages = async () => {
    if (!selectedManhwaDetail || !editingPagesChapter || selectedPagesToDelete.length === 0) return;
    setIsDeletingPages(true);
    try {
      const currentHidden = selectedManhwaDetail.manhwa.hiddenPages || [];
      const newHiddenPages = Array.from(new Set([...currentHidden, ...selectedPagesToDelete])).sort((a, b) => a - b);
      
      const updatedManhwa = {
        ...selectedManhwaDetail.manhwa,
        hiddenPages: newHiddenPages
      };
      await dbService.saveManhwaMetadata(updatedManhwa);
      
      setSelectedManhwaDetail({
        ...selectedManhwaDetail,
        manhwa: updatedManhwa
      });
      
      setSelectedPagesToDelete([]);
      
      setAppendFeedback({
        type: 'success',
        message: currentLang === 'id' ? 'Halaman terpilih berhasil disembunyikan!' : 'Selected pages hidden successfully!'
      });
      setTimeout(() => setAppendFeedback(null), 3000);
      
      await loadLibrary();
    } catch (err) {
      console.error('Failed to hide pages:', err);
      setAppendFeedback({
        type: 'error',
        message: currentLang === 'id' ? 'Gagal menyembunyikan halaman.' : 'Failed to hide pages.'
      });
      setTimeout(() => setAppendFeedback(null), 3000);
    } finally {
      setIsDeletingPages(false);
    }
  };

  const handleUnhidePages = async () => {
    if (!selectedManhwaDetail || !editingPagesChapter || selectedPagesToDelete.length === 0) return;
    setIsDeletingPages(true);
    try {
      const currentHidden = selectedManhwaDetail.manhwa.hiddenPages || [];
      const newHiddenPages = currentHidden.filter(pNum => !selectedPagesToDelete.includes(pNum)).sort((a, b) => a - b);
      
      const updatedManhwa = {
        ...selectedManhwaDetail.manhwa,
        hiddenPages: newHiddenPages
      };
      await dbService.saveManhwaMetadata(updatedManhwa);
      
      setSelectedManhwaDetail({
        ...selectedManhwaDetail,
        manhwa: updatedManhwa
      });
      
      setSelectedPagesToDelete([]);
      
      setAppendFeedback({
        type: 'success',
        message: currentLang === 'id' ? 'Halaman terpilih berhasil ditampilkan kembali!' : 'Selected pages unhidden successfully!'
      });
      setTimeout(() => setAppendFeedback(null), 3000);
      
      await loadLibrary();
    } catch (err) {
      console.error('Failed to show pages:', err);
      setAppendFeedback({
        type: 'error',
        message: currentLang === 'id' ? 'Gagal menampilkan halaman.' : 'Failed to show pages.'
      });
      setTimeout(() => setAppendFeedback(null), 3000);
    } finally {
      setIsDeletingPages(false);
    }
  };

  const handleDeletePages = async () => {
    if (!selectedManhwaDetail || !editingPagesChapter || selectedPagesToDelete.length === 0) return;
    
    setIsDeletingPages(true);
    setShowConfirmDelete(false);
    try {
      const manhwaId = selectedManhwaDetail.manhwa.id;
      const totalPagesBefore = selectedManhwaDetail.manhwa.totalPages;
      
      const reindexedPages = await dbService.deletePages(manhwaId, selectedPagesToDelete, totalPagesBefore);

      const allManhwas = await dbService.getManhwas();
      const updatedManhwa = allManhwas.find(m => m.id === manhwaId);

      const pagesMetas = reindexedPages.map(p => ({
        pageNumber: p.pageNumber,
        name: p.name,
        mimeType: p.mimeType
      }));
      
      const { chaptersList } = detectChapters(
        pagesMetas.map(p => ({ pageNumber: p.pageNumber, name: p.name, objectUrl: '' })),
        manhwaId,
        currentLang,
        updatedManhwa?.chapterNames || {},
        updatedManhwa?.chapterIndexes || {}
      );

      if (updatedManhwa) {
        setSelectedManhwaDetail({
          manhwa: updatedManhwa,
          chapters: chaptersList,
          pages: reindexedPages
        });

        const updatedChapter = chaptersList.find((ch: any) => ch.index === editingPagesChapter.index);
        if (updatedChapter) {
          setEditingPagesChapter(updatedChapter);
        } else {
          setEditingPagesChapter(null);
        }
      } else {
        setSelectedManhwaDetail(null);
        setEditingPagesChapter(null);
      }

      setSelectedPagesToDelete([]);
      
      setAppendFeedback({
        type: 'success',
        message: currentLang === 'id' ? 'Gambar terpilih berhasil dihapus!' : 'Selected images deleted successfully!'
      });
      setTimeout(() => setAppendFeedback(null), 4000);
      
      await loadLibrary();
      await calculateStorage();
    } catch (err) {
      console.error('Failed to delete pages:', err);
      setAppendFeedback({
        type: 'error',
        message: currentLang === 'id' ? 'Gagal menghapus beberapa halaman.' : 'Failed to delete some pages.'
      });
      setTimeout(() => setAppendFeedback(null), 4000);
    } finally {
      setIsDeletingPages(false);
    }
  };

  return (
    <AnimatePresence>
      {editingPagesChapter && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-[60] flex items-center justify-center p-4 font-sans"
        >
          {/* Backdrop blur overlay */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            onClick={() => {
              if (!isDeletingPages) {
                setEditingPagesChapter(null);
                setSelectedPagesToDelete([]);
              }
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
        {/* Top Warning Highlight */}
        <div className="h-1.5 w-full bg-gradient-to-r from-orange-500 to-rose-500" />
        
        {/* Header */}
        <div className="p-5 border-b border-zinc-800/80 flex justify-between items-center shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-orange-500/10 border border-orange-500/20 text-orange-450 rounded-2xl">
              <FileEdit className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-zinc-100 uppercase tracking-wider">
                {currentLang === 'id' ? `EDIT HALAMAN: ${editingPagesChapter.title}` : `EDIT PAGES: ${editingPagesChapter.title}`}
              </h4>
              <p className="text-[10px] text-zinc-400 font-medium tracking-wide mt-0.5">
                {currentLang === 'id' 
                  ? `${editingPagesChapter.endPage - editingPagesChapter.startPage + 1} Halaman dalam bab ini` 
                  : `${editingPagesChapter.endPage - editingPagesChapter.startPage + 1} Pages in this chapter`}
              </p>
            </div>
          </div>

          <button
            disabled={isDeletingPages}
            onClick={() => {
              setEditingPagesChapter(null);
              setSelectedPagesToDelete([]);
            }}
            className="p-2 hover:bg-zinc-800/80 text-zinc-400 hover:text-white rounded-full transition-all cursor-pointer border border-transparent hover:border-zinc-700/50 flex items-center justify-center"
          >
            <X className="w-4.5 h-4.5" />
          </button>
        </div>

        {/* Scrollable Grid of pages */}
        <div className="p-5 overflow-y-auto flex-1 custom-scrollbar bg-[#0F1011]">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
            <p className="text-[10px] text-zinc-400 leading-relaxed font-sans font-semibold uppercase tracking-wider">
              {currentLang === 'id' 
                ? 'Pilih halaman/gambar untuk disembunyikan, ditampilkan kembali, atau dihapus secara permanen:' 
                : 'Select pages/images to hide, show again, or delete permanently:'}
            </p>
            <div className="text-[10px] font-sans tracking-wide uppercase shrink-0 px-4 py-1.5 bg-[#0F1011] border border-zinc-800 rounded-full font-semibold">
              {selectedPagesToDelete.length > 0 ? (
                currentLang === 'id' ? (
                  <span className="text-red-400 font-bold">{selectedPagesToDelete.length} Gambar terpilih</span>
                ) : (
                  <span className="text-red-400 font-bold">{selectedPagesToDelete.length} Images selected</span>
                )
              ) : (
                <span className="text-zinc-500">{currentLang === 'id' ? 'Belum ada gambar terpilih' : 'No images selected'}</span>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 xs:grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-2.5 sm:gap-3.5">
            {selectedManhwaDetail.pages
              .filter((p: any) => p.pageNumber >= editingPagesChapter.startPage && p.pageNumber <= editingPagesChapter.endPage)
              .map((page: any) => {
                const isSelected = selectedPagesToDelete.includes(page.pageNumber);
                return (
                  <ChapterPageItem
                    key={`${page.pageNumber}_${page.name}`}
                    manhwaId={selectedManhwaDetail.manhwa.id}
                    page={page}
                    isSelected={isSelected}
                    isDimmed={selectedManhwaDetail.manhwa.hiddenPages?.includes(page.pageNumber)}
                    onToggle={() => {
                      if (isSelected) {
                        setSelectedPagesToDelete(prev => prev.filter(pNum => pNum !== page.pageNumber));
                      } else {
                        setSelectedPagesToDelete(prev => [...prev, page.pageNumber]);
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
            {currentLang === 'id' ? 'Modus edit bab lokal' : 'Local chapter editing mode'}
          </div>

          <div className="flex flex-wrap gap-2 w-full sm:w-auto justify-end">
            <button
              disabled={selectedPagesToDelete.length === 0 || isDeletingPages || hasHiddenSelected}
              onClick={handleHidePages}
              className={`flex items-center justify-center gap-2 px-4 py-2.5 rounded-full font-bold text-xs uppercase tracking-wider transition-all cursor-pointer min-h-[38px] ${
                selectedPagesToDelete.length === 0 || isDeletingPages || hasHiddenSelected
                  ? 'bg-amber-950/20 text-amber-500/30 border border-transparent cursor-not-allowed'
                  : 'bg-amber-600/10 hover:bg-amber-600/20 text-amber-400 border border-amber-500/30 shadow-sm'
              }`}
            >
              <EyeOff className="w-3.5 h-3.5" />
              <span>{currentLang === 'id' ? 'Sembunyikan' : 'Hide'}</span>
            </button>

            <button
              disabled={selectedPagesToDelete.length === 0 || isDeletingPages || hasVisibleSelected}
              onClick={handleUnhidePages}
              className={`flex items-center justify-center gap-2 px-4 py-2.5 rounded-full font-bold text-xs uppercase tracking-wider transition-all cursor-pointer min-h-[38px] ${
                selectedPagesToDelete.length === 0 || isDeletingPages || hasVisibleSelected
                  ? 'bg-teal-950/20 text-teal-500/30 border border-transparent cursor-not-allowed'
                  : 'bg-teal-600/10 hover:bg-teal-600/20 text-teal-400 border border-teal-500/30 shadow-sm'
              }`}
            >
              <Eye className="w-3.5 h-3.5" />
              <span>{currentLang === 'id' ? 'Tampilkan' : 'Show'}</span>
            </button>

            <button
              disabled={selectedPagesToDelete.length === 0 || isDeletingPages}
              onClick={() => setShowConfirmDelete(true)}
              className={`flex items-center justify-center gap-2 px-4 py-2.5 rounded-full font-bold text-xs uppercase tracking-wider transition-all cursor-pointer min-h-[38px] ${
                selectedPagesToDelete.length === 0
                  ? 'bg-red-950/40 text-red-500/50 border border-transparent cursor-not-allowed'
                  : 'bg-red-600 hover:bg-red-500 text-white shadow-md'
              }`}
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{currentLang === 'id' ? 'HAPUS GAMBAR' : 'DELETE IMAGES'}</span>
            </button>
          </div>
        </div>

          {/* Custom Confirmation Sub-Overlay */}
          <AnimatePresence>
            {showConfirmDelete && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.18 }}
                className="absolute inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md font-sans"
              >
                <motion.div
                  initial={{ scale: 0.95, opacity: 0, y: 10 }}
                  animate={{ scale: 1, opacity: 1, y: 0 }}
                  exit={{ scale: 0.95, opacity: 0, y: 10 }}
                  transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                  className="bg-[#1E1F20]/95 border border-red-500/25 w-full max-w-sm rounded-3xl p-6 shadow-2xl flex flex-col items-center text-center font-sans will-change-transform"
                >
                  <div className="p-3.5 bg-red-500/10 border border-red-500/20 text-red-500 rounded-2xl w-fit mb-4">
                    <AlertTriangle className="w-6 h-6 animate-pulse" />
                  </div>
                  
                  <h4 className="text-sm font-bold text-zinc-100 uppercase tracking-wider mb-2">
                    {currentLang === 'id' ? 'Konfirmasi Penghapusan' : 'Confirm Deletion'}
                  </h4>
                  
                  <p className="text-xs text-zinc-400 leading-relaxed font-sans mb-6 font-medium">
                    {currentLang === 'id' 
                      ? `Apakah Anda yakin ingin menghapus secara permanen ${selectedPagesToDelete.length} halaman terpilih dari bab ini? Tindakan ini tidak dapat dibatalkan.` 
                      : `Are you sure you want to permanently delete ${selectedPagesToDelete.length} selected pages from this chapter? This action cannot be undone.`}
                  </p>
                  
                  <div className="flex gap-3 w-full">
                    <button
                      onClick={() => setShowConfirmDelete(false)}
                      className="flex-1 py-2.5 px-4 bg-zinc-800 hover:bg-zinc-700 text-zinc-400 hover:text-white rounded-full font-bold text-xs uppercase tracking-wider transition-all border border-zinc-700/50 cursor-pointer shadow-sm"
                    >
                      {currentLang === 'id' ? 'Batal' : 'Cancel'}
                    </button>
                    <button
                      onClick={handleDeletePages}
                      className="flex-1 py-2.5 px-4 bg-red-600 hover:bg-red-500 text-white rounded-full font-bold text-xs uppercase tracking-wider transition-all cursor-pointer shadow-md"
                    >
                      {currentLang === 'id' ? 'Hapus' : 'Delete'}
                    </button>
                  </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      </motion.div>
      )}
    </AnimatePresence>
  );
};
