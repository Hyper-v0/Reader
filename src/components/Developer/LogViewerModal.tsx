/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useLogger } from '../../hooks/useLogger';
import { LogEntry, LogLevel } from '../../types/logger';
import { LogLevelBadge } from './LogLevelBadge';
import { LogFilterBar } from './LogFilterBar';
import { LogDetailModal } from './LogDetailModal';
import { exportLogsAsJSON, exportLogsAsTXT, copyAllLogsToClipboard } from '../../services/logExportService';
import { Terminal, Download, Copy, Trash2, Check, AlertTriangle, X, Eye, RefreshCw, FileText, Code } from '../Icon';

interface LogViewerModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentLang?: 'id' | 'en';
}

const ITEMS_PER_CHUNK = 50;

export function LogViewerModal({ isOpen, onClose, currentLang = 'id' }: LogViewerModalProps) {
  const {
    logs,
    filteredLogs,
    stats,
    filter,
    toggleLevelFilter,
    toggleModuleFilter,
    setSearchQuery,
    resetFilters,
    clearLogs,
    isDevMode,
    setDevMode,
  } = useLogger();

  const [selectedLog, setSelectedLog] = useState<LogEntry | null>(null);
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [showExportMenu, setShowExportMenu] = useState(false);
  const [copyAllDone, setCopyAllDone] = useState(false);
  const [visibleCount, setVisibleCount] = useState(ITEMS_PER_CHUNK);

  useEffect(() => {
    if (!isOpen) return;
    const handleSubBackGesture = (e: Event) => {
      if (selectedLog) {
        e.preventDefault();
        e.stopImmediatePropagation();
        setSelectedLog(null);
      } else if (showClearConfirm) {
        e.preventDefault();
        e.stopImmediatePropagation();
        setShowClearConfirm(false);
      } else if (showExportMenu) {
        e.preventDefault();
        e.stopImmediatePropagation();
        setShowExportMenu(false);
      } else {
        e.preventDefault();
        e.stopImmediatePropagation();
        onClose();
      }
    };

    window.addEventListener('app:back-gesture', handleSubBackGesture, true);
    return () => {
      window.removeEventListener('app:back-gesture', handleSubBackGesture, true);
    };
  }, [isOpen, selectedLog, showClearConfirm, showExportMenu, onClose]);

  const containerRef = useRef<HTMLDivElement>(null);

  // Reset visible limit when filter changes
  useEffect(() => {
    setVisibleCount(ITEMS_PER_CHUNK);
  }, [filter]);

  // Infinite Scroll Handler for Virtualized Lazy Chunk Rendering
  const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const { scrollTop, scrollHeight, clientHeight } = e.currentTarget;
    if (scrollHeight - scrollTop - clientHeight < 300) {
      if (visibleCount < filteredLogs.length) {
        setVisibleCount((prev) => Math.min(prev + ITEMS_PER_CHUNK, filteredLogs.length));
      }
    }
  };

  const displayedLogs = useMemo(() => {
    return filteredLogs.slice(0, visibleCount);
  }, [filteredLogs, visibleCount]);

  const handleCopyAll = async () => {
    const ok = await copyAllLogsToClipboard(filteredLogs);
    if (ok) {
      setCopyAllDone(true);
      setTimeout(() => setCopyAllDone(false), 2000);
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
          className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 overflow-hidden font-sans"
        >
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            onClick={onClose}
            className="absolute inset-0 bg-[#040406]/90 backdrop-blur-md"
          />

          {/* Main Window */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="w-full max-w-4xl bg-[#09090D] text-slate-200 rounded-2xl border border-[#222230] shadow-2xl relative z-10 flex flex-col h-[92vh] max-h-[92vh] overflow-hidden will-change-transform"
          >
        {/* Header */}
        <div className="p-3.5 sm:p-4 border-b border-[#20202E] bg-[#0E0E14] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-blue-600/10 text-blue-400 rounded-xl border border-blue-500/20 shadow-inner">
              <Terminal className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-bold font-mono uppercase tracking-wider text-white">
                  Application Logs
                </h3>
                <span className="px-2 py-0.5 rounded text-[9px] font-mono font-bold uppercase bg-blue-950 text-blue-300 border border-blue-700/60">
                  Dev Logs
                </span>
              </div>
              <p className="text-[11px] font-mono text-slate-400">
                {currentLang === 'id'
                  ? 'Pemantau aktivitas real-time & ring buffer in-app'
                  : 'Real-time in-app activity logger & ring buffer'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Dev Mode Toggle */}
            <button
              type="button"
              onClick={() => setDevMode(!isDevMode)}
              className={`px-2.5 py-1.5 rounded-lg border font-mono text-[10px] uppercase font-bold tracking-wider transition flex items-center gap-1.5 cursor-pointer ${
                isDevMode
                  ? 'bg-emerald-950/80 text-emerald-300 border-emerald-700/80'
                  : 'bg-[#181822] text-slate-400 border-[#282836]'
              }`}
              title={isDevMode ? 'Development Mode Active' : 'Production Mode'}
            >
              <span className={`w-2 h-2 rounded-full ${isDevMode ? 'bg-emerald-400 animate-pulse' : 'bg-slate-500'}`} />
              <span>{isDevMode ? 'Dev Mode ON' : 'Prod Mode'}</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Stats Summary Bar */}
        <div className="px-4 py-2 bg-[#0C0C12] border-b border-[#1A1A24] flex flex-wrap items-center justify-between text-[11px] font-mono text-slate-400 shrink-0 gap-2">
          <div className="flex flex-wrap items-center gap-3">
            <span>
              Total: <strong className="text-white">{stats.total}</strong>
            </span>
            <span className="text-slate-600">|</span>
            <span className="text-emerald-400">
              INFO: <strong>{stats.info}</strong>
            </span>
            <span className="text-amber-400">
              WARN: <strong>{stats.warn}</strong>
            </span>
            <span className="text-rose-400">
              ERROR: <strong>{stats.error + stats.fatal}</strong>
            </span>
          </div>

          <div className="text-[10px] text-slate-500">
            {currentLang === 'id' ? 'Menampilkan' : 'Showing'} {filteredLogs.length} / {stats.total} {currentLang === 'id' ? 'log' : 'logs'}
          </div>
        </div>

        {/* Filter Bar */}
        <div className="p-3 bg-[#0B0B10] shrink-0 border-b border-[#1A1A24]">
          <LogFilterBar
            filter={filter}
            stats={stats}
            onSearchChange={setSearchQuery}
            onToggleLevel={toggleLevelFilter}
            onToggleModule={toggleModuleFilter}
            onResetFilters={resetFilters}
            currentLang={currentLang}
          />
        </div>

        {/* Log Entry List */}
        <div
          ref={containerRef}
          onScroll={handleScroll}
          className="flex-1 overflow-y-auto p-3 space-y-2 custom-scrollbar bg-[#08080C]"
        >
          {filteredLogs.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center p-8 text-slate-500 font-mono space-y-2">
              <Terminal className="w-10 h-10 opacity-30 text-blue-400" />
              <p className="text-xs font-bold uppercase tracking-wider">
                {currentLang === 'id' ? 'Tidak Ada Log Ditemukan' : 'No Logs Found'}
              </p>
              <p className="text-[10px] max-w-sm text-slate-600">
                {currentLang === 'id'
                  ? 'Tidak ada log yang sesuai dengan kriteria pencarian atau filter saat ini.'
                  : 'No logs match the current search or filter criteria.'}
              </p>
            </div>
          ) : (
            <>
              {displayedLogs.map((log) => (
                <div
                  key={log.id}
                  onClick={() => setSelectedLog(log)}
                  className="p-3 rounded-xl bg-[#0F0F16] hover:bg-[#14141E] border border-[#1E1E2C] hover:border-blue-500/40 transition duration-150 cursor-pointer space-y-1.5 group shadow-sm"
                >
                  {/* Item Top Row */}
                  <div className="flex items-center justify-between text-xs font-mono">
                    <div className="flex items-center gap-2">
                      <LogLevelBadge level={log.level} size="sm" />
                      <span className="text-blue-400 font-bold">{log.module}</span>
                      <span className="text-slate-600">::</span>
                      <span className="text-amber-300 font-semibold">{log.functionName}</span>
                    </div>

                    <span className="text-[10px] text-slate-500 font-mono shrink-0">
                      {log.timestampFormatted}
                    </span>
                  </div>

                  {/* Message */}
                  <p className="text-xs text-slate-200 font-mono leading-relaxed line-clamp-2 group-hover:text-white">
                    {log.message}
                  </p>

                  {/* Metadata preview tag */}
                  {log.metadata && Object.keys(log.metadata).length > 0 && (
                    <div className="text-[10px] font-mono text-slate-500 truncate pt-0.5">
                      <span className="text-slate-600 font-semibold">Meta: </span>
                      {JSON.stringify(log.metadata)}
                    </div>
                  )}
                </div>
              ))}

              {/* Load More Indicator if scrolling */}
              {visibleCount < filteredLogs.length && (
                <div className="text-center py-2 text-[10px] font-mono text-slate-500 uppercase tracking-widest">
                  {currentLang === 'id'
                    ? `Gulir untuk memuat ${filteredLogs.length - visibleCount} log lagi...`
                    : `Scroll to load ${filteredLogs.length - visibleCount} more logs...`}
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer Actions */}
        <div className="p-3 border-t border-[#1F1F2C] bg-[#0D0D14] flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2">
            {/* Export Dropdown Toggle */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowExportMenu((prev) => !prev)}
                className="px-3 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-mono uppercase font-bold tracking-wider transition flex items-center gap-1.5 cursor-pointer shadow"
              >
                <Download className="w-3.5 h-3.5" />
                <span>{currentLang === 'id' ? 'Export Logs' : 'Export Logs'}</span>
              </button>

              {showExportMenu && (
                <div className="absolute left-0 bottom-full mb-2 w-44 bg-[#14141E] border border-[#28283A] rounded-xl shadow-2xl z-30 p-1.5 space-y-1">
                  <button
                    type="button"
                    onClick={() => {
                      exportLogsAsJSON(filteredLogs);
                      setShowExportMenu(false);
                    }}
                    className="w-full text-left px-3 py-2 rounded-lg text-xs font-mono text-slate-200 hover:bg-blue-600 hover:text-white transition flex items-center gap-2 cursor-pointer"
                  >
                    <Code className="w-3.5 h-3.5 text-blue-400" />
                    <span>Export JSON (.json)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      exportLogsAsTXT(filteredLogs);
                      setShowExportMenu(false);
                    }}
                    className="w-full text-left px-3 py-2 rounded-lg text-xs font-mono text-slate-200 hover:bg-blue-600 hover:text-white transition flex items-center gap-2 cursor-pointer"
                  >
                    <FileText className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Export TXT (.txt)</span>
                  </button>
                </div>
              )}
            </div>

            {/* Copy All Logs Button */}
            <button
              type="button"
              onClick={handleCopyAll}
              className="px-3 py-2 bg-[#181822] hover:bg-[#222230] text-slate-300 border border-[#282838] rounded-xl text-xs font-mono uppercase font-bold tracking-wider transition flex items-center gap-1.5 cursor-pointer"
            >
              {copyAllDone ? (
                <Check className="w-3.5 h-3.5 text-emerald-400" />
              ) : (
                <Copy className="w-3.5 h-3.5 text-slate-400" />
              )}
              <span>
                {copyAllDone
                  ? (currentLang === 'id' ? 'Tersalin!' : 'Copied!')
                  : (currentLang === 'id' ? 'Salin Semua' : 'Copy All')}
              </span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            {/* Clear Logs Button */}
            <button
              type="button"
              onClick={() => setShowClearConfirm(true)}
              className="px-3 py-2 bg-rose-950/60 hover:bg-rose-900 text-rose-300 border border-rose-800/80 rounded-xl text-xs font-mono uppercase font-bold tracking-wider transition flex items-center gap-1.5 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5 text-rose-400" />
              <span>{currentLang === 'id' ? 'Hapus Log' : 'Clear Logs'}</span>
            </button>
          </div>
        </div>

        {/* Clear Confirm Dialog */}
        {showClearConfirm && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
            <div className="bg-[#12121A] border border-[#2A2A3A] p-5 rounded-2xl max-w-sm w-full space-y-4 text-center">
              <div className="w-10 h-10 rounded-full bg-rose-500/10 text-rose-400 mx-auto flex items-center justify-center border border-rose-500/20">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-sm font-bold font-mono text-white uppercase tracking-wider">
                  {currentLang === 'id' ? 'Hapus Semua Log?' : 'Clear All Logs?'}
                </h4>
                <p className="text-xs text-slate-400 mt-1 font-mono">
                  {currentLang === 'id'
                    ? 'Tindakan ini akan menghapus seluruh data log di memori secara permanen.'
                    : 'This action will permanently clear all log records in memory.'}
                </p>
              </div>
              <div className="flex gap-2 font-mono text-xs uppercase font-bold">
                <button
                  type="button"
                  onClick={() => setShowClearConfirm(false)}
                  className="flex-1 py-2.5 bg-[#1C1C26] hover:bg-[#252533] text-slate-300 rounded-xl border border-[#2D2D3B] transition cursor-pointer"
                >
                  {currentLang === 'id' ? 'Batal' : 'Cancel'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    clearLogs();
                    setShowClearConfirm(false);
                  }}
                  className="flex-1 py-2.5 bg-rose-600 hover:bg-rose-500 text-white rounded-xl transition cursor-pointer shadow"
                >
                  {currentLang === 'id' ? 'Hapus' : 'Clear'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Selected Log Detail Modal */}
        <LogDetailModal
          log={selectedLog}
          onClose={() => setSelectedLog(null)}
          currentLang={currentLang}
        />
        </motion.div>
      </motion.div>
    )}
  </AnimatePresence>
  );
}
