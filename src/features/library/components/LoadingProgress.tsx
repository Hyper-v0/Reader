/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Upload, Plus, RefreshCw, X, CheckCircle, Download } from '../../../components/Icon';

export interface LoadingProgressState {
  isUploading: boolean;
  progress: number; // 0 to 100
  title: string;
  status: string;
  type: 'upload_manhwa' | 'append_chapter' | 'update_chapter' | 'general' | 'batch_export';
}

interface LoadingProgressProps {
  uploadState?: LoadingProgressState;
  isLoading?: boolean;
  loadingMsg?: string;
  parsingProgress?: number;
  currentLang: 'id' | 'en';
  isDarkBg?: boolean;
  onClose?: () => void;
  inline?: boolean;
}

export const LoadingProgress: React.FC<LoadingProgressProps> = ({
  uploadState,
  isLoading,
  loadingMsg,
  parsingProgress,
  currentLang,
  isDarkBg = true,
  onClose,
  inline = false,
}) => {
  const activeState: LoadingProgressState | null = (uploadState && uploadState.isUploading)
    ? uploadState
    : (isLoading ? {
        isUploading: true,
        progress: parsingProgress || 0,
        title: loadingMsg || (currentLang === 'id' ? 'Memproses data...' : 'Processing data...'),
        status: loadingMsg || (currentLang === 'id' ? 'Memproses data...' : 'Processing data...'),
        type: 'general',
      } : null);

  if (!activeState || (!activeState.isUploading && activeState.progress === 0)) return null;

  const { isUploading, progress, title, status, type } = activeState;

  // Google Material Type Meta
  const getTypeInfo = () => {
    switch (type) {
      case 'upload_manhwa':
        return {
          label: currentLang === 'id' ? 'Unggah Manhwa' : 'Upload Manhwa',
          badgeBg: 'bg-[#4285F4]/15 border-[#4285F4]/30 text-[#4285F4]',
          iconColor: 'text-[#4285F4]',
          icon: <Upload className="w-4 h-4 text-[#4285F4]" />,
          accentColor: '#4285F4',
        };
      case 'append_chapter':
        return {
          label: currentLang === 'id' ? 'Unggah Bab Baru' : 'Add New Chapter',
          badgeBg: 'bg-[#34A853]/15 border-[#34A853]/30 text-[#34A853]',
          iconColor: 'text-[#34A853]',
          icon: <Plus className="w-4 h-4 text-[#34A853]" />,
          accentColor: '#34A853',
        };
      case 'update_chapter':
        return {
          label: currentLang === 'id' ? 'Update Bab' : 'Update Chapter',
          badgeBg: 'bg-[#FBBC05]/15 border-[#FBBC05]/30 text-[#FBBC05]',
          iconColor: 'text-[#FBBC05]',
          icon: <RefreshCw className="w-4 h-4 text-[#FBBC05]" />,
          accentColor: '#FBBC05',
        };
      case 'batch_export':
        return {
          label: currentLang === 'id' ? 'Ekspor Massal' : 'Batch Export',
          badgeBg: 'bg-[#4285F4]/15 border-[#4285F4]/30 text-[#4285F4]',
          iconColor: 'text-[#4285F4]',
          icon: <Download className="w-4 h-4 text-[#4285F4]" />,
          accentColor: '#4285F4',
        };
      case 'general':
      default:
        return {
          label: currentLang === 'id' ? 'Memproses' : 'Processing',
          badgeBg: 'bg-[#EA4335]/15 border-[#EA4335]/30 text-[#EA4335]',
          iconColor: 'text-[#EA4335]',
          icon: <RefreshCw className="w-4 h-4 text-[#EA4335] animate-spin" />,
          accentColor: '#EA4335',
        };
    }
  };

  const typeInfo = getTypeInfo();
  const isComplete = progress >= 100;

  const cardContent = (
    <div
      style={{
        backgroundColor: isDarkBg ? 'rgba(24, 25, 28, 0.96)' : 'rgba(255, 255, 255, 0.98)',
        borderColor: isDarkBg ? 'rgba(60, 64, 67, 0.7)' : 'rgba(218, 220, 224, 0.9)',
      }}
      className={`border rounded-2xl shadow-2xl p-5 sm:p-6 relative overflow-hidden backdrop-blur-md transition-all font-sans ${
        inline ? 'w-full my-3' : 'w-full max-w-md sm:max-w-lg'
      }`}
    >
      {/* Top Google 4-Color Stripe Asset */}
      <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-[#4285F4] via-[#EA4335] via-[#FBBC05] to-[#34A853]" />

      {/* Header Row */}
      <div className="flex items-center justify-between gap-2.5 mb-3">
        <div className="flex items-center gap-2.5 min-w-0">
          {/* Google Icon Badge */}
          <div className="p-2 rounded-xl bg-zinc-800/50 border border-zinc-700/40 shrink-0 flex items-center justify-center">
            {isComplete ? (
              <CheckCircle className="w-4.5 h-4.5 text-[#34A853] animate-bounce" />
            ) : (
              typeInfo.icon
            )}
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 mb-0.5">
              <span className={`px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider rounded-md border ${typeInfo.badgeBg}`}>
                {typeInfo.label}
              </span>
              <span className="text-[10px] font-mono font-bold text-[#4285F4] ml-auto">
                {progress}%
              </span>
            </div>
            <h5 className={`text-xs font-bold truncate ${isDarkBg ? 'text-zinc-100' : 'text-zinc-900'}`}>
              {title || (currentLang === 'id' ? 'Memproses berkas...' : 'Processing file...')}
            </h5>
          </div>
        </div>

        {!inline && onClose && (
          <button
            onClick={onClose}
            className="p-1 text-zinc-400 hover:text-zinc-200 rounded-lg hover:bg-zinc-800/60 transition"
            title="Tutup"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Google Material Linear Progress Bar */}
      <div className="space-y-1.5">
        <div
          className={`w-full h-2.5 rounded-full overflow-hidden p-[1px] relative ${
            isDarkBg ? 'bg-zinc-800/90 border border-zinc-700/50' : 'bg-zinc-100 border border-zinc-200'
          }`}
        >
          {/* Progress Bar Fill with 4-color gradient */}
          <motion.div
            className="h-full rounded-full bg-gradient-to-r from-[#4285F4] via-[#EA4335] via-[#FBBC05] to-[#34A853] relative overflow-hidden shadow-[0_0_10px_rgba(66,133,244,0.35)]"
            initial={{ width: '0%' }}
            animate={{ width: `${Math.min(100, Math.max(0, progress))}%` }}
            transition={{ ease: 'easeOut', duration: 0.25 }}
          >
            {/* Shimmer Light effect overlay */}
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/30 to-transparent animate-shimmer" style={{ backgroundSize: '200% 100%' }} />
          </motion.div>
        </div>

        {/* Status Subtext & Google Spinner */}
        <div className="flex items-center justify-between text-[10.5px] font-medium tracking-wide">
          <div className="flex items-center gap-1.5 truncate text-zinc-400">
            {!isComplete && (
              <span className="w-3 h-3 rounded-full border-2 border-[#4285F4] border-t-transparent animate-spin shrink-0" />
            )}
            <span className={`truncate ${isDarkBg ? 'text-zinc-300' : 'text-zinc-600'}`}>
              {status || (isComplete ? (currentLang === 'id' ? 'Selesai!' : 'Complete!') : (currentLang === 'id' ? 'Memproses...' : 'Processing...'))}
            </span>
          </div>

          {/* Google Asset Dots Indicator */}
          <div className="flex items-center gap-1 shrink-0 ml-2">
            <span className="w-1.5 h-1.5 rounded-full bg-[#4285F4] animate-ping" style={{ animationDuration: '1.2s' }} />
            <span className="w-1.5 h-1.5 rounded-full bg-[#EA4335]" />
            <span className="w-1.5 h-1.5 rounded-full bg-[#FBBC05]" />
            <span className="w-1.5 h-1.5 rounded-full bg-[#34A853]" />
          </div>
        </div>
      </div>
    </div>
  );

  if (inline) {
    return cardContent;
  }

  // Centered Screen Overlay View
  return (
    <AnimatePresence>
      {isUploading && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm pointer-events-auto">
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            transition={{ type: 'spring', stiffness: 350, damping: 25 }}
            className="w-full flex justify-center"
          >
            {cardContent}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
