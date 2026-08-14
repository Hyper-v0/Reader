/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Loader2, CheckCircle, RefreshCw } from '../../../components/Icon';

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
  inline = false,
}) => {
  const activeState: LoadingProgressState | null = (uploadState && uploadState.isUploading)
    ? uploadState
    : (isLoading ? {
        isUploading: true,
        progress: parsingProgress || 0,
        title: loadingMsg || (currentLang === 'id' ? 'Memproses...' : 'Processing...'),
        status: loadingMsg || (currentLang === 'id' ? 'Memproses...' : 'Processing...'),
        type: 'general',
      } : null);

  if (!activeState || (!activeState.isUploading && activeState.progress === 0)) return null;

  const { isUploading, progress, status, title } = activeState;
  const isComplete = progress >= 100;
  const displayStatus = status || title || (currentLang === 'id' ? 'Memproses...' : 'Processing...');

  // Inline minimalist loading icon
  if (inline) {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="w-full my-2.5 py-3 px-4 rounded-xl bg-zinc-900/80 border border-zinc-800/90 flex items-center justify-center gap-3 font-sans shadow-lg"
      >
        {isComplete ? (
          <CheckCircle className="w-5 h-5 text-emerald-500 shrink-0" />
        ) : (
          <Loader2 className="w-5 h-5 text-orange-500 animate-spin shrink-0" />
        )}
        <div className="flex items-center gap-2 min-w-0 text-xs">
          <span className="text-zinc-200 font-medium truncate max-w-[200px] sm:max-w-xs">
            {displayStatus}
          </span>
          {progress > 0 && progress < 100 && (
            <span className="font-mono text-orange-400 font-bold text-[11px] shrink-0">
              {progress}%
            </span>
          )}
        </div>
      </motion.div>
    );
  }

  // Fullscreen minimalist floating loading icon
  return (
    <AnimatePresence>
      {isUploading && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/40 backdrop-blur-[2px] pointer-events-auto font-sans">
          <motion.div
            initial={{ opacity: 0, scale: 0.85, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.85, y: 10 }}
            transition={{ type: 'spring', stiffness: 400, damping: 28 }}
            className="flex flex-col items-center justify-center gap-3 p-5 rounded-2xl bg-zinc-900/95 border border-zinc-800 shadow-2xl backdrop-blur-md min-w-[120px] max-w-xs text-center"
          >
            <div className="relative flex items-center justify-center">
              {isComplete ? (
                <CheckCircle className="w-8 h-8 text-emerald-500" />
              ) : (
                <Loader2 className="w-8 h-8 text-orange-500 animate-spin" />
              )}
            </div>

            <div className="space-y-0.5 max-w-[220px]">
              <p className="text-xs font-semibold text-zinc-200 truncate">
                {displayStatus}
              </p>
              {progress > 0 && progress < 100 && (
                <p className="text-[11px] font-mono font-bold text-orange-400">
                  {progress}%
                </p>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
