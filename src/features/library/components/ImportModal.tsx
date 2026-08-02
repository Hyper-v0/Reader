/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Upload, X, Plus, FolderOpen, AlertCircle, HelpCircle, Compass } from '../../../components/Icon';
import { translations } from '../../../lib/translations';
import { isDarkColor, resolveColorToHex } from '../../../utils/colorUtils';

interface ImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentLang: 'id' | 'en';
  onChooseZipClick: () => void;
  onChooseFolderClick: () => void;
  onZipFileDrop: (file: File) => void;
  onFolderDrop: (files: FileList) => void;
  handleInstallSample?: () => void;
  currentBgColor?: string;
}

export const ImportModal: React.FC<ImportModalProps> = ({
  isOpen,
  onClose,
  currentLang,
  onChooseZipClick,
  onChooseFolderClick,
  onZipFileDrop,
  onFolderDrop,
  handleInstallSample,
  currentBgColor = '#0A0A0C'
}) => {
  const [isDragging, setIsDragging] = useState(false);
  const [isFormatPopupOpen, setIsFormatPopupOpen] = useState(false);
  const isDarkBg = isDarkColor(resolveColorToHex(currentBgColor));

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);

    const files = e.dataTransfer.files;
    if (files && files.length > 0) {
      const firstFile = files[0];
      if (firstFile.name.endsWith('.zip') || firstFile.name.endsWith('.cbz')) {
        onZipFileDrop(firstFile);
      } else {
        // If they drop multiple image files or a folder, let's pass them to folder handler
        const isImages = (Array.from(files) as File[]).every(f => f.type.startsWith('image/') || /\.(jpg|jpeg|png|webp)$/i.test(f.name));
        if (isImages) {
          onFolderDrop(files);
        }
      }
    }
  };

  return (
    <>
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-[70] flex items-center justify-center p-4 font-sans"
          >
            {/* Backdrop blur overlay */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2, ease: 'easeOut' }}
              onClick={onClose}
              className="absolute inset-0 bg-black/85 backdrop-blur-md"
            />
            
            {/* Modal Card content */}
            <motion.div
              initial={{ scale: 0.95, opacity: 0, y: 10 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 10 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              style={{
                backgroundColor: isDarkBg ? 'rgba(30, 31, 32, 0.95)' : '#FFFFFF',
                borderColor: isDarkBg ? 'rgba(63, 63, 70, 0.8)' : '#E5E7EB',
              }}
              className="border w-full max-w-md rounded-2xl overflow-hidden shadow-2xl relative z-10 font-sans max-h-[92vh] modal-responsive-container flex flex-col will-change-transform"
            >
              {/* Top Accent Highlight */}
              <div className="h-1.5 w-full bg-gradient-to-r from-orange-500 to-rose-600 shrink-0" />
              
              <div className="p-4 sm:p-5 space-y-3.5 overflow-y-auto custom-scrollbar">
                {/* Header Icon & Title */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="p-2 bg-orange-500/10 border border-orange-500/20 text-orange-500 rounded-xl">
                      <Upload className="w-4.5 h-4.5" />
                    </div>
                    <div>
                      <h4 className={`text-xs font-bold uppercase tracking-wider ${isDarkBg ? 'text-zinc-100' : 'text-zinc-800'}`}>
                        {translations[currentLang].uploadTitle}
                      </h4>
                      <p className={`text-[9.5px] font-medium tracking-wide mt-0.5 ${isDarkBg ? 'text-zinc-400' : 'text-zinc-550'}`}>
                        {currentLang === 'id' ? 'Impor File Komik Baru' : 'Import New Comic File'}
                      </p>
                    </div>
                  </div>

                  <button
                    onClick={onClose}
                    className={`p-1.5 rounded-full transition border cursor-pointer flex items-center justify-center shadow-sm ${
                      isDarkBg 
                        ? 'text-zinc-400 hover:text-white hover:bg-zinc-800 border-transparent hover:border-zinc-700/50' 
                        : 'text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100 border-zinc-200'
                    }`}
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {/* Drag and Drop Zone inside Modal */}
                <div 
                  id="drag-drop-zone"
                  onDragOver={handleDragOver} 
                  onDragLeave={handleDragLeave} 
                  onDrop={handleDrop}
                  onClick={onChooseZipClick}
                  style={{
                    backgroundColor: isDragging 
                      ? (isDarkBg ? 'rgba(234, 88, 12, 0.05)' : 'rgba(234, 88, 12, 0.05)') 
                      : (isDarkBg ? '#0F1011' : '#F9FAFB'),
                    borderColor: isDragging 
                      ? '#EA580C' 
                      : (isDarkBg ? '#27272A' : '#D1D5DB'),
                  }}
                  className={`p-4 sm:p-5 rounded-2xl border-2 border-dashed transition-all cursor-pointer relative ${
                    isDragging ? 'shadow-[0_0_15px_rgba(234,88,12,0.15)] scale-98' : 'hover:border-orange-500/50'
                  }`}
                >
                  <div className="flex flex-col items-center text-center">
                    <div className={`p-2 rounded-xl text-orange-500 mb-2 border ${isDarkBg ? 'bg-zinc-800/80 border-zinc-700/50' : 'bg-orange-50 border-orange-100'}`}>
                      <Upload className="w-5 h-5 animate-bounce" />
                    </div>

                    <h3 className={`text-[11px] font-bold uppercase tracking-wider mb-1.5 select-none ${isDarkBg ? 'text-zinc-200' : 'text-zinc-800'}`}>
                      {currentLang === 'id' ? 'SERET & LETAKKAN FILE' : 'DRAG & DROP FILES'}
                    </h3>
                    <p className={`text-[10px] max-w-xs leading-relaxed mb-3.5 font-semibold ${isDarkBg ? 'text-zinc-400' : 'text-zinc-600'}`}>
                      {currentLang === 'id' ? (
                        <>Letakkan file <span className={isDarkBg ? 'text-orange-450 font-mono font-bold' : 'text-orange-600 font-mono font-bold'}>.ZIP</span> atau <span className={isDarkBg ? 'text-orange-450 font-mono font-bold' : 'text-orange-600 font-mono font-bold'}>.CBZ</span> di sini, atau klik untuk memilih file dari komputer Anda.</>
                      ) : (
                        <>Drop <span className={isDarkBg ? 'text-orange-450 font-mono font-bold' : 'text-orange-600 font-mono font-bold'}>.ZIP</span> or <span className={isDarkBg ? 'text-orange-450 font-mono font-bold' : 'text-orange-600 font-mono font-bold'}>.CBZ</span> file here, or click to browse local files.</>
                      )}
                    </p>

                    {/* Action Buttons */}
                    <div className="flex flex-col sm:flex-row gap-2 w-full justify-center" onClick={(e) => e.stopPropagation()}>
                      {/* Zip Upload Button */}
                      <button 
                        onClick={onChooseZipClick}
                        className="px-3.5 py-2 bg-orange-600 hover:bg-orange-500 text-white rounded-full font-bold text-[10.5px] flex items-center justify-center gap-1.5 transition-all cursor-pointer uppercase tracking-wider shadow-md border border-orange-550"
                      >
                        <Plus className="w-3.5 h-3.5" /> {translations[currentLang].chooseZip}
                      </button>

                      {/* Folder Upload Button */}
                      <button 
                        onClick={onChooseFolderClick}
                        className={`px-3.5 py-2 rounded-full font-bold text-[10.5px] flex items-center justify-center gap-1.5 transition-all cursor-pointer uppercase tracking-wider shadow-sm border ${
                          isDarkBg 
                            ? 'bg-zinc-800 hover:bg-zinc-700 text-zinc-300 border-zinc-700/50' 
                            : 'bg-zinc-100 hover:bg-zinc-200 text-zinc-700 border-zinc-300'
                        }`}
                      >
                        <FolderOpen className="w-3.5 h-3.5" /> {translations[currentLang].chooseFolder}
                      </button>
                    </div>
                  </div>
                </div>

                {/* Try Sample Manhwa Row */}
                {handleInstallSample && (
                  <div 
                    style={{
                      backgroundColor: isDarkBg ? 'rgba(24, 24, 27, 0.4)' : '#F3F4F6',
                      borderColor: isDarkBg ? '#27272A' : '#E5E7EB',
                    }}
                    className="border rounded-xl p-3 flex flex-col sm:flex-row items-center justify-between gap-3 text-left shrink-0"
                  >
                    <div className="flex-1 min-w-0">
                      <p className={`text-[10.5px] font-bold leading-normal ${isDarkBg ? 'text-zinc-300' : 'text-zinc-800'}`}>
                        {currentLang === 'id' 
                          ? 'Belum punya file komik lokal?' 
                          : 'No local comic files yet?'}
                      </p>
                      <p className={`text-[9.5px] leading-normal mt-0.5 ${isDarkBg ? 'text-zinc-500' : 'text-zinc-500'}`}>
                        {currentLang === 'id'
                          ? 'Instal komik sampel untuk uji coba cepat.'
                          : 'Install sample comic to quickly try.'}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleInstallSample}
                      className="px-3.5 py-1.5 bg-orange-600/10 hover:bg-orange-600/20 border border-orange-500/30 hover:border-orange-500/55 text-orange-500 font-bold text-[10px] rounded-full uppercase tracking-wider cursor-pointer flex items-center gap-1 transition duration-200 shrink-0 shadow-sm"
                    >
                      <Compass className="w-3 h-3 text-orange-400" />
                      {translations[currentLang].installSample}
                    </button>
                  </div>
                )}

                {/* Size Warning Note */}
                <div 
                  className="border rounded-xl p-3 text-left flex gap-2.5 text-[10px] leading-relaxed font-sans shrink-0"
                  style={{
                    backgroundColor: 'var(--warning-bg)',
                    borderColor: 'var(--warning-border)',
                    color: 'var(--warning-text)'
                  }}
                >
                  <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" style={{ color: 'var(--warning-icon)' }} />
                  <div className="font-semibold">
                    {translations[currentLang].zipLimitWarning}
                  </div>
                </div>

                {/* Help guide footer link */}
                <div className="flex justify-end pt-0.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setIsFormatPopupOpen(true);
                    }}
                    className="text-[9.5px] text-orange-400 hover:text-orange-300 underline font-sans font-bold uppercase tracking-wider cursor-pointer"
                  >
                    {currentLang === 'id' ? 'Lihat Panduan Format File ➔' : 'View File Format Guide ➔'}
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* COMIC ARCHIVE FORMAT INFO POPUP MODAL */}
      <AnimatePresence>
        {isFormatPopupOpen && (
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
              onClick={() => setIsFormatPopupOpen(false)}
              className="absolute inset-0 bg-black/85 backdrop-blur-md"
            />
            
            {/* Modal Card content */}
            <motion.div
              initial={{ scale: 0.95, opacity: 0, y: 10 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 10 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="bg-[#1E1F20]/95 backdrop-blur-sm border border-zinc-800/80 w-full max-w-md rounded-3xl overflow-hidden shadow-2xl relative z-10 font-sans will-change-transform"
            >
              {/* Top Accent Highlight */}
              <div className="h-1.5 w-full bg-orange-500" />
              
              <div className="p-5 space-y-4">
                {/* Header Icon & Title */}
                <div className="flex items-center gap-3">
                  <div className="p-2.5 bg-orange-500/10 border border-orange-500/20 text-orange-500 rounded-2xl">
                    <HelpCircle className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-zinc-100 uppercase tracking-wider">
                      {translations[currentLang].formatCardTitle}
                    </h4>
                    <p className="text-[10px] text-zinc-400 font-medium tracking-wide mt-0.5">
                      {currentLang === 'id' ? 'Panduan Pengemasan File' : 'File Packaging Guide'}
                    </p>
                  </div>
                </div>

                {/* Info List */}
                <ul className="space-y-4 text-zinc-300 leading-relaxed text-xs font-sans font-semibold">
                  <li className="flex items-start gap-3">
                    <span className="text-orange-500 font-bold text-sm">1.</span>
                    <span className="text-zinc-300">{translations[currentLang].formatLine1}</span>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="text-orange-500 font-bold text-sm">2.</span>
                    <span className="text-zinc-300">
                      {currentLang === 'id' ? (
                        <>Gunakan urutan nama file gambar yang teratur (cth: <code className="text-orange-400 bg-zinc-800/80 px-1.5 py-0.5 rounded font-mono text-[11px] border border-zinc-750">001.jpg</code>, <code className="text-orange-400 bg-zinc-800/80 px-1.5 py-0.5 rounded font-mono text-[11px] border border-zinc-750">002.jpg</code>).</>
                      ) : (
                        <>{translations[currentLang].formatLine2}</>
                      )}
                    </span>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="text-orange-500 font-bold text-sm">3.</span>
                    <span className="text-zinc-300">{translations[currentLang].formatLine3}</span>
                  </li>
                </ul>

                {/* Close Button */}
                <div className="pt-2">
                  <button
                    onClick={() => setIsFormatPopupOpen(false)}
                    className="w-full py-2.5 px-4 bg-zinc-800 hover:bg-orange-600 hover:text-white text-zinc-300 border border-zinc-750 hover:border-orange-500 rounded-full font-bold text-xs uppercase tracking-wider transition-all cursor-pointer text-center"
                  >
                    {translations[currentLang].tutup}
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
