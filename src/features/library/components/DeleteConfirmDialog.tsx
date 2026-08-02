/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Trash2, AlertCircle } from '../../../components/Icon';
import { dbService } from '../../../lib/db';
import { detectChapters } from '../../../utils/chapterUtils';
import { translations } from '../../../lib/translations';
import { Manhwa } from '../../../types';
import { safeLocalStorage, safeJsonParse } from '../../../utils/storage';

interface DeleteConfirmDialogProps {
  manhwaToDelete: Manhwa | null;
  setManhwaToDelete: (m: Manhwa | null) => void;
  chapterToDelete: { chapter: any; manhwa: Manhwa } | null;
  setChapterToDelete: (c: { chapter: any; manhwa: Manhwa } | null) => void;
  deleteManhwaCountdown: number;
  deleteChapterCountdown: number;
  currentLang: 'id' | 'en';
  loadLibrary: () => Promise<void>;
  calculateStorage: () => Promise<void>;
  setSelectedManhwaDetail: (detail: any) => void;
  setIsLoading: (loading: boolean) => void;
  setLoadingMsg: (msg: string) => void;
  onMoveToRecycleBin?: (m: Manhwa) => Promise<void>;
}

export const DeleteConfirmDialog: React.FC<DeleteConfirmDialogProps> = ({
  manhwaToDelete,
  setManhwaToDelete,
  chapterToDelete,
  setChapterToDelete,
  deleteManhwaCountdown,
  deleteChapterCountdown,
  currentLang,
  loadLibrary,
  calculateStorage,
  setSelectedManhwaDetail,
  setIsLoading,
  setLoadingMsg,
  onMoveToRecycleBin,
}) => {
  return (
    <>
      {/* CUSTOM CONFIRMATION POPUP MODAL */}
      <AnimatePresence>
        {manhwaToDelete && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 font-sans"
          >
            {/* Backdrop blur overlay */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2, ease: 'easeOut' }}
              onClick={() => setManhwaToDelete(null)}
              className="absolute inset-0 bg-black/85 backdrop-blur-md"
            />
            
            {/* Modal Card content */}
            <motion.div
              initial={{ scale: 0.95, opacity: 0, y: 10 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 10 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="bg-[#1E1F20]/95 backdrop-blur-sm border border-zinc-800/80 w-full max-w-sm rounded-2xl sm:rounded-3xl overflow-hidden shadow-2xl relative z-10 font-sans max-h-[92vh] modal-responsive-container flex flex-col will-change-transform"
            >
              {/* Top Warning Highlight */}
              <div className="h-1.5 w-full bg-rose-600" />
              
              <div className="p-5 space-y-4">
                {/* Header Icon & Title */}
                <div className="flex items-center gap-3">
                  <div className="p-2.5 bg-rose-500/10 border border-rose-500/20 text-rose-500 rounded-2xl">
                    <Trash2 className="w-5 h-5 animate-pulse" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-zinc-100 uppercase tracking-wider">
                      {translations[currentLang].deleteComicsTitle}
                    </h4>
                    <p className="text-[10px] text-zinc-400 font-sans uppercase tracking-wider mt-0.5 font-medium">
                      {currentLang === 'id' ? 'Opsi Penghapusan' : 'Deletion Options'}
                    </p>
                  </div>
                </div>

                {/* Warning Texts */}
                <div className="space-y-3">
                  <p className="text-xs text-zinc-300 leading-relaxed">
                    {currentLang === 'id' ? (
                      <>Hapus komik <strong className="text-rose-400 font-bold">"{manhwaToDelete.title}"</strong>. Anda dapat memindahkannya ke Tong Sampah terlebih dahulu agar dapat dipulihkan kapan saja.</>
                    ) : (
                      <>Delete comic <strong className="text-rose-400 font-bold">"{manhwaToDelete.title}"</strong>. You can move it to the Recycle Bin first so it can be restored anytime.</>
                    )}
                  </p>
                </div>

                {/* Buttons Actions */}
                <div className="flex flex-col gap-2 pt-1">
                  {onMoveToRecycleBin && (
                    <button
                      onClick={async () => {
                        if (manhwaToDelete) {
                          try {
                            await onMoveToRecycleBin(manhwaToDelete);
                          } catch (err) {
                            console.error('Error moving to recycle bin:', err);
                          }
                        }
                      }}
                      className="w-full py-2.5 px-4 bg-orange-600 hover:bg-orange-500 text-white rounded-full font-bold text-xs uppercase tracking-wider transition-all cursor-pointer text-center shadow-md flex items-center justify-center gap-2"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>{translations[currentLang].moveToRecycleBin}</span>
                    </button>
                  )}

                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <button
                      onClick={() => setManhwaToDelete(null)}
                      className="py-2 px-3 bg-zinc-800 hover:bg-zinc-700 text-zinc-400 hover:text-white rounded-full font-bold text-xs uppercase tracking-wider transition-all cursor-pointer text-center"
                    >
                      {translations[currentLang].batal}
                    </button>
                    <button
                      disabled={deleteManhwaCountdown > 0}
                      onClick={async () => {
                        if (!manhwaToDelete || deleteManhwaCountdown > 0) return;
                        try {
                          await dbService.deleteManhwa(manhwaToDelete.id);
                          
                          // Clean up tags of deleted manhwa in localStorage
                          const savedManhwaTags = safeLocalStorage.getItem('ManhwaReader_ManhwaTags');
                          if (savedManhwaTags) {
                            try {
                              const parsed = JSON.parse(savedManhwaTags);
                              delete parsed[manhwaToDelete.id];
                              safeLocalStorage.setItem('ManhwaReader_ManhwaTags', JSON.stringify(parsed));
                            } catch (e) {
                              console.error(e);
                            }
                          }

                          setManhwaToDelete(null);
                          await loadLibrary();
                          await calculateStorage();
                        } catch (err) {
                          console.error('Gagal menghapus manhwa:', err);
                        }
                      }}
                      className={`py-2 px-3 rounded-full font-bold text-[11px] uppercase tracking-wider transition-all text-center shadow-md ${
                        deleteManhwaCountdown > 0
                          ? 'bg-rose-950/60 text-rose-500 border border-rose-900/30 cursor-not-allowed opacity-60'
                          : 'bg-rose-900/40 hover:bg-rose-800/60 text-rose-300 border border-rose-700/40 cursor-pointer'
                      }`}
                    >
                      {deleteManhwaCountdown > 0
                        ? `${translations[currentLang].deletePermanen} (${deleteManhwaCountdown}s)`
                        : translations[currentLang].deletePermanen}
                    </button>
                  </div>
                </div>

              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* CHAPTER DELETE CONFIRMATION POPUP MODAL */}
      <AnimatePresence>
        {chapterToDelete && (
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
              onClick={() => setChapterToDelete(null)}
              className="absolute inset-0 bg-black/85 backdrop-blur-md"
            />
            
            {/* Modal Card content */}
            <motion.div
              initial={{ scale: 0.95, opacity: 0, y: 10 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 10 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="bg-[#1E1F20]/95 backdrop-blur-sm border border-zinc-800/80 w-full max-w-sm rounded-2xl sm:rounded-3xl overflow-hidden shadow-2xl relative z-10 font-sans max-h-[92vh] modal-responsive-container flex flex-col will-change-transform"
            >
              {/* Top Warning Highlight */}
              <div className="h-1.5 w-full bg-rose-600" />
              
              <div className="p-5 space-y-4">
                {/* Header Icon & Title */}
                <div className="flex items-center gap-3">
                  <div className="p-2.5 bg-rose-500/10 border border-rose-500/20 text-rose-500 rounded-2xl">
                    <Trash2 className="w-5 h-5 animate-pulse" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-zinc-100 uppercase tracking-wider">
                      {currentLang === 'id' ? 'HAPUS BAB' : 'DELETE CHAPTER'}
                    </h4>
                    <p className="text-[10px] text-zinc-400 font-sans uppercase tracking-wider mt-0.5 font-medium">
                      {currentLang === 'id' ? 'Tindakan Permanen' : 'Permanent Action'}
                    </p>
                  </div>
                </div>

                {/* Warning Texts */}
                <div className="space-y-3">
                  <p className="text-xs text-zinc-300 leading-relaxed font-sans">
                    {currentLang === 'id' ? (
                      <>Apakah Anda yakin ingin menghapus bab <strong className="text-rose-400 font-bold">"{chapterToDelete.chapter.title}"</strong> ({chapterToDelete.chapter.endPage - chapterToDelete.chapter.startPage + 1} halaman) secara permanen?</>
                    ) : (
                      <>Are you sure you want to delete chapter <strong className="text-rose-400 font-bold">"{chapterToDelete.chapter.title}"</strong> ({chapterToDelete.chapter.endPage - chapterToDelete.chapter.startPage + 1} pages) permanently?</>
                    )}
                  </p>
                  <div className="p-3 bg-red-950/20 border border-red-900/30 rounded-2xl text-[10px] text-red-300 space-y-2 leading-relaxed">
                    <p className="font-bold flex items-center gap-1.5 uppercase tracking-wide text-[10px] text-red-400">
                      <AlertCircle className="w-3.5 h-3.5" /> {currentLang === 'id' ? 'Efek Penghapusan Bab:' : 'Chapter Deletion Effects:'}
                    </p>
                    <ul className="list-disc list-inside space-y-1 text-zinc-300 font-medium text-[10px]">
                      {currentLang === 'id' ? (
                        <>
                          <li>Halaman ke-{chapterToDelete.chapter.startPage} sampai {chapterToDelete.chapter.endPage} akan dihapus</li>
                          <li>Bab-bab selanjutnya akan bergeser otomatis</li>
                          <li>Progress membaca Anda akan disesuaikan secara otomatis</li>
                        </>
                      ) : (
                        <>
                          <li>Pages {chapterToDelete.chapter.startPage} to {chapterToDelete.chapter.endPage} will be permanently deleted</li>
                          <li>Subsequent chapters will be automatically shifted/re-indexed</li>
                          <li>Your reading progress will be automatically adjusted</li>
                        </>
                      )}
                    </ul>
                  </div>
                </div>

                {/* Buttons Actions */}
                <div className="grid grid-cols-2 gap-2.5 pt-2">
                  <button
                    onClick={() => setChapterToDelete(null)}
                    className="py-2.5 px-4 bg-zinc-800 hover:bg-zinc-700 text-zinc-400 hover:text-white rounded-full font-bold text-xs uppercase tracking-wider transition-all cursor-pointer text-center"
                  >
                    {translations[currentLang].batal}
                  </button>
                  <button
                    disabled={deleteChapterCountdown > 0}
                    onClick={async () => {
                      if (!chapterToDelete || deleteChapterCountdown > 0) return;
                      try {
                        setIsLoading(true);
                        setLoadingMsg(currentLang === 'id' ? 'Menghapus bab...' : 'Deleting chapter...');
                        
                        const pagesList = await dbService.deleteChapter(
                          chapterToDelete.manhwa.id,
                          chapterToDelete.chapter.startPage,
                          chapterToDelete.chapter.endPage,
                          chapterToDelete.manhwa.totalPages
                        );
                        
                        const allManhwas = await dbService.getManhwas();
                        const updatedManhwa = allManhwas.find(m => m.id === chapterToDelete.manhwa.id);
                        
                        const { chaptersList } = detectChapters(
                          pagesList.map(p => ({ pageNumber: p.pageNumber, name: p.name, objectUrl: '' })),
                          chapterToDelete.manhwa.id,
                          currentLang,
                          updatedManhwa?.chapterNames,
                          updatedManhwa?.chapterIndexes
                        );
                        
                        allManhwas.forEach((m) => {
                          if (m.coverUrl && m.coverUrl.startsWith('blob:') && (!updatedManhwa || m.id !== updatedManhwa.id)) {
                            URL.revokeObjectURL(m.coverUrl);
                          }
                        });
                        
                        if (updatedManhwa) {
                          setSelectedManhwaDetail({
                            manhwa: updatedManhwa,
                            chapters: chaptersList,
                            pages: pagesList
                          });
                        } else {
                          setSelectedManhwaDetail(null);
                        }
                        
                        setChapterToDelete(null);
                        await loadLibrary();
                        await calculateStorage();
                      } catch (err) {
                        console.error('Gagal menghapus bab:', err);
                      } finally {
                        setIsLoading(false);
                      }
                    }}
                    className={`py-2.5 px-4 rounded-full font-bold text-xs uppercase tracking-wider transition-all text-center shadow-md ${
                      deleteChapterCountdown > 0
                        ? 'bg-rose-950/60 text-rose-500 border border-rose-900/30 cursor-not-allowed opacity-60'
                        : 'bg-rose-600 hover:bg-rose-500 text-white cursor-pointer'
                    }`}
                  >
                    {deleteChapterCountdown > 0
                      ? `${currentLang === 'id' ? 'HAPUS' : 'DELETE'} (${deleteChapterCountdown}s)`
                      : (currentLang === 'id' ? 'HAPUS' : 'DELETE')}
                  </button>
                </div>

              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};
