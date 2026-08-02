/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Trash2, AlertCircle } from '../../../components/Icon';

interface ReaderConfirmDeleteDialogProps {
  isOpen: boolean;
  onClose: () => void;
  currentLang: 'id' | 'en';
  title: string | undefined;
  totalPages: number;
  deleteCountdown: number;
  onDeleteConfirm: () => void;
}

export const ReaderConfirmDeleteDialog: React.FC<ReaderConfirmDeleteDialogProps> = ({
  isOpen,
  onClose,
  currentLang,
  title,
  totalPages,
  deleteCountdown,
  onDeleteConfirm,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop blur overlay */}
      <div
        id="reader-delete-backdrop"
        onClick={onClose}
        className="absolute inset-0 bg-black/85 backdrop-blur-md"
      />
      
      {/* Modal Card content */}
      <div
        id="reader-delete-modal"
        className="bg-[#1E1F20]/95 backdrop-blur-sm border border-zinc-800/80 w-full max-w-sm rounded-3xl overflow-hidden shadow-2xl relative z-10 font-sans"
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
                {currentLang === 'id' ? 'KONFIRMASI HAPUS' : 'CONFIRM DELETION'}
              </h4>
              <p className="text-[10px] text-zinc-400 font-sans uppercase tracking-wider mt-0.5 font-medium">
                {currentLang === 'id' ? 'Tindakan Permanen' : 'Permanent Action'}
              </p>
            </div>
          </div>

          {/* Warning Texts */}
          <div className="space-y-3">
            <p className="text-xs text-zinc-300 leading-relaxed">
              {currentLang === 'id' ? (
                <>Apakah Anda yakin ingin menghapus komik <strong className="text-rose-400 font-bold">"{title}"</strong> secara permanen dari perangkat Anda?</>
              ) : (
                <>Are you sure you want to delete comic <strong className="text-rose-400 font-bold">"{title}"</strong> permanently from your device?</>
              )}
            </p>
            <div className="p-3 bg-red-950/20 border border-red-900/30 rounded-2xl text-[10px] text-red-300 space-y-2 leading-relaxed font-sans">
              <p className="font-bold flex items-center gap-1.5 uppercase tracking-wide text-[10px] text-red-400">
                <AlertCircle className="w-3.5 h-3.5" /> {currentLang === 'id' ? 'Efek Penghapusan:' : 'Deletion Effects:'}
              </p>
              <ul className="list-disc list-inside space-y-1 text-zinc-300 font-medium text-[10px]">
                {currentLang === 'id' ? (
                  <>
                    <li>Metadata komik akan dihilangkan selamanya</li>
                    <li>Semua file gambar halaman komik ({totalPages} halaman) akan di-wipe</li>
                    <li>Riwayat progress membaca akan bersih</li>
                  </>
                ) : (
                  <>
                    <li>Comic metadata will be removed forever</li>
                    <li>All comic page image files ({totalPages} pages) will be wiped</li>
                    <li>Reading progress history will be cleaned</li>
                  </>
                )}
              </ul>
            </div>
          </div>

          {/* Buttons Actions */}
          <div className="grid grid-cols-2 gap-2.5 pt-2">
            <button
              id="delete-cancel-btn"
              onClick={onClose}
              className="py-2.5 px-4 bg-zinc-800 hover:bg-zinc-700 text-zinc-400 hover:text-white rounded-full font-bold text-xs uppercase tracking-wider transition-all cursor-pointer text-center"
            >
              {currentLang === 'id' ? 'Batal' : 'Cancel'}
            </button>
            <button
              id="delete-confirm-btn"
              disabled={deleteCountdown > 0}
              onClick={onDeleteConfirm}
              className={`py-2.5 px-4 rounded-full font-bold text-xs uppercase tracking-wider transition-all text-center shadow-md ${
                deleteCountdown > 0
                  ? 'bg-rose-950/60 text-rose-500 border border-rose-900/30 cursor-not-allowed opacity-60'
                  : 'bg-rose-600 hover:bg-rose-500 text-white cursor-pointer'
              }`}
            >
              {deleteCountdown > 0
                ? `${currentLang === 'id' ? 'Hapus' : 'Delete'} (${deleteCountdown}s)`
                : (currentLang === 'id' ? 'Hapus' : 'Delete')}
            </button>
          </div>

        </div>
      </div>
    </div>
  );
};
