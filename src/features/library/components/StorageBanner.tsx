/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { BookOpen, HardDrive, Upload, AlertCircle, Trash2 } from '../../../components/Icon';
import { translations } from '../../../lib/translations';

interface StorageBannerProps {
  currentLang: 'id' | 'en';
  storageUsed: string;
  handleOpenStorageBreakdown: () => void;
  setIsUploadPopupOpen: (open: boolean) => void;
  errorMsg: string;
  setErrorMsg: (msg: string) => void;
  setIsRecycleBinOpen?: (open: boolean) => void;
  recycledCount?: number;
}

export const StorageBanner: React.FC<StorageBannerProps> = ({
  currentLang,
  storageUsed,
  handleOpenStorageBreakdown,
  setIsUploadPopupOpen,
  errorMsg,
  setErrorMsg,
  setIsRecycleBinOpen,
  recycledCount = 0,
}) => {
  return (
    <>
      {/* STORAGE & WELCOME BANNER */}
      <header id="storage-header" className="flex flex-col md:flex-row justify-between items-start md:items-center gap-5 mb-8 pb-6 border-b border-zinc-800/80">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-full bg-gradient-to-br from-orange-500/15 to-rose-600/15 border border-orange-500/20 flex items-center justify-center shadow-sm shrink-0 select-none overflow-hidden">
            <BookOpen className="w-5 h-5 text-orange-400" />
          </div>
          <div>
            <h1 id="library-title" className="text-2xl font-display font-semibold tracking-tight text-white flex items-center gap-3">
              <span className="text-gradient-primary">{translations[currentLang].appTitle}</span>
            </h1>
            <div className="flex items-center gap-2 mt-1 select-none">
              <span className="relative flex h-2 w-2 shrink-0">
                <span 
                  style={{ backgroundColor: 'var(--accent-color-light, var(--accent-color))' }}
                  className="animate-ping absolute inline-flex h-full w-full rounded-full opacity-75"
                ></span>
                <span 
                  style={{ backgroundColor: 'var(--accent-color-light, var(--accent-color))' }}
                  className="relative inline-flex rounded-full h-2 w-2"
                ></span>
              </span>
              <span className="text-xs font-sans font-medium text-zinc-400 tracking-wide">
                {translations[currentLang].offlineEngine}
              </span>
            </div>
          </div>
        </div>
        
        {/* Storage & Upload Actions */}
        <div className="flex flex-wrap items-center gap-2.5 shrink-0 w-full md:w-auto justify-start md:justify-end">
          {/* Storage footprint badge */}
          <button 
            type="button"
            id="storage-footprint" 
            onClick={handleOpenStorageBreakdown}
            className="flex items-center gap-3 bg-[#1E1F20]/45 border border-zinc-800/80 rounded-full px-5 h-10 hover:border-orange-550 hover:bg-[#1E1F20] cursor-pointer transition-all text-left shadow-sm shrink-0 font-sans"
          >
            <HardDrive className="w-4.5 h-4.5 text-orange-400 shrink-0" style={{ color: 'var(--accent-color-light, var(--accent-color))' }} />
            <div className="leading-tight">
              <div className="text-[10px] text-zinc-400 font-medium tracking-wide">
                {translations[currentLang].localBrowserStorage}
              </div>
              <div className="text-xs font-semibold text-zinc-200 mt-0.5 font-mono">{storageUsed}</div>
            </div>
          </button>

          {/* Unggah Arsip (Upload Archive) Button */}
          <button
            onClick={() => setIsUploadPopupOpen(true)}
            style={{ 
              background: 'var(--accent-gradient)',
              transition: 'all 0.2s ease-in-out'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.filter = 'brightness(1.15)';
              e.currentTarget.style.transform = 'scale(1.02)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.filter = 'none';
              e.currentTarget.style.transform = 'none';
            }}
            className="flex items-center justify-center gap-2 px-5 h-10 text-white rounded-full font-medium text-xs cursor-pointer transition-all uppercase tracking-wider shadow-md hover:shadow-lg active:scale-98 shrink-0 border border-white/5 font-sans"
          >
            <Upload className="w-4.5 h-4.5 shrink-0" />
            <span className="leading-none">{currentLang === 'id' ? 'Unggah Arsip' : 'Upload Archive'}</span>
          </button>
        </div>
      </header>

      {/* ERROR ANNOUNCEMENT */}
      {errorMsg && (
        <div id="upload-error" className="mb-6 p-4 bg-red-950/40 border border-red-500/50 rounded-2xl flex items-center gap-3 text-red-200 text-sm">
          <AlertCircle className="w-5 h-5 text-red-400 shrink-0" />
          <div className="flex-1 font-medium">{errorMsg}</div>
          <button 
            onClick={() => setErrorMsg('')} 
            className="text-xs bg-red-950/80 px-3 py-1.5 rounded-full hover:bg-red-900 border border-red-750 transition font-bold"
          >
            {translations[currentLang].tutup}
          </button>
        </div>
      )}
    </>
  );
};
