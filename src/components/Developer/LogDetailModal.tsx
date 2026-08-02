/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { LogEntry } from '../../types/logger';
import { LogLevelBadge } from './LogLevelBadge';
import { copyLogToClipboard } from '../../services/logExportService';
import { Check, Copy, Code, Terminal, FileText, X } from '../Icon';

interface LogDetailModalProps {
  log: LogEntry | null;
  onClose: () => void;
  currentLang?: 'id' | 'en';
}

export function LogDetailModal({ log, onClose, currentLang = 'id' }: LogDetailModalProps) {
  const [copied, setCopied] = useState(false);
  const [activeTab, setActiveTab] = useState<'formatted' | 'raw'>('formatted');

  if (!log) return null;

  const handleCopyLog = async () => {
    const ok = await copyLogToClipboard(log);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 overflow-hidden">
        {/* Backdrop */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="absolute inset-0 bg-[#060608]/85 backdrop-blur-md"
        />

        {/* Modal Window */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 10 }}
          transition={{ type: 'spring', damping: 25, stiffness: 300 }}
          className="w-full max-w-2xl bg-[#0F0F14] text-slate-200 rounded-xl border border-[#232330] shadow-2xl relative z-10 flex flex-col max-h-[90vh] overflow-hidden"
        >
          {/* Header */}
          <div className="p-4 border-b border-[#232330] flex items-center justify-between bg-[#13131A] shrink-0">
            <div className="flex items-center gap-2.5">
              <div className="p-2 bg-blue-500/10 text-blue-400 rounded-lg border border-blue-500/20">
                <Terminal className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-xs font-bold font-mono uppercase tracking-wider text-white flex items-center gap-2">
                  <span>{currentLang === 'id' ? 'Detail Log Aplikasi' : 'Application Log Detail'}</span>
                </h3>
                <p className="text-[10px] font-mono text-slate-400">
                  ID: {log.id}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Tab Selector */}
          <div className="px-4 pt-3 flex gap-2 border-b border-[#1E1E28] bg-[#0C0C10] text-xs font-mono shrink-0">
            <button
              type="button"
              onClick={() => setActiveTab('formatted')}
              className={`px-3 py-1.5 rounded-t-md font-bold transition flex items-center gap-1.5 border-b-2 cursor-pointer ${
                activeTab === 'formatted'
                  ? 'border-blue-500 text-blue-400 bg-[#14141C]'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              {currentLang === 'id' ? 'Tampilan Terstruktur' : 'Formatted View'}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('raw')}
              className={`px-3 py-1.5 rounded-t-md font-bold transition flex items-center gap-1.5 border-b-2 cursor-pointer ${
                activeTab === 'raw'
                  ? 'border-blue-500 text-blue-400 bg-[#14141C]'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              <Code className="w-3.5 h-3.5" />
              Raw JSON
            </button>
          </div>

          {/* Content Body */}
          <div className="p-4 space-y-4 overflow-y-auto flex-1 custom-scrollbar">
            {activeTab === 'formatted' ? (
              <>
                {/* Key Metadata Table */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 p-3 bg-[#13131A] border border-[#232330] rounded-lg text-xs font-mono">
                  <div>
                    <span className="text-[9px] uppercase tracking-wider text-slate-500 block">
                      Timestamp
                    </span>
                    <span className="text-slate-200 font-semibold">{log.timestampFormatted}</span>
                    <span className="text-[9px] text-slate-500 block">{log.dateFormatted}</span>
                  </div>
                  <div>
                    <span className="text-[9px] uppercase tracking-wider text-slate-500 block">
                      Level
                    </span>
                    <div className="mt-0.5">
                      <LogLevelBadge level={log.level} size="sm" />
                    </div>
                  </div>
                  <div>
                    <span className="text-[9px] uppercase tracking-wider text-slate-500 block">
                      Module
                    </span>
                    <span className="text-blue-400 font-bold">{log.module}</span>
                  </div>
                  <div>
                    <span className="text-[9px] uppercase tracking-wider text-slate-500 block">
                      Function
                    </span>
                    <span className="text-amber-300 font-semibold truncate block">
                      {log.functionName}
                    </span>
                  </div>
                </div>

                {/* Message */}
                <div className="space-y-1.5">
                  <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-slate-400 block">
                    Message
                  </span>
                  <div className="p-3 bg-[#121218] border border-[#222230] rounded-lg text-xs font-mono text-slate-100 whitespace-pre-wrap break-words leading-relaxed">
                    {log.message}
                  </div>
                </div>

                {/* Metadata JSON */}
                {log.metadata && Object.keys(log.metadata).length > 0 && (
                  <div className="space-y-1.5">
                    <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-slate-400 block">
                      Metadata
                    </span>
                    <pre className="p-3 bg-[#0A0A0E] border border-[#222230] rounded-lg text-[11px] font-mono text-emerald-400 overflow-x-auto custom-scrollbar">
                      {JSON.stringify(log.metadata, null, 2)}
                    </pre>
                  </div>
                )}

                {/* Stack Trace */}
                {log.stack && (
                  <div className="space-y-1.5">
                    <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-rose-400 block">
                      Stack Trace
                    </span>
                    <pre className="p-3 bg-[#180A0E] border border-rose-900/50 rounded-lg text-[10.5px] font-mono text-rose-300 overflow-x-auto whitespace-pre-wrap leading-relaxed custom-scrollbar">
                      {log.stack}
                    </pre>
                  </div>
                )}
              </>
            ) : (
              /* Raw JSON Tab */
              <div className="space-y-1.5">
                <pre className="p-3 bg-[#08080C] border border-[#20202E] rounded-lg text-[11px] font-mono text-blue-300 overflow-x-auto custom-scrollbar whitespace-pre-wrap">
                  {JSON.stringify(log, null, 2)}
                </pre>
              </div>
            )}
          </div>

          {/* Footer Actions */}
          <div className="p-3 border-t border-[#232330] bg-[#111118] flex items-center justify-between shrink-0">
            <span className="text-[10px] font-mono text-slate-500">
              ISO: {log.isoTimestamp}
            </span>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={handleCopyLog}
                className="px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-xs font-mono uppercase tracking-wider font-bold transition flex items-center gap-1.5 cursor-pointer shadow"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-300" /> : <Copy className="w-3.5 h-3.5" />}
                {copied
                  ? (currentLang === 'id' ? 'Tersalin!' : 'Copied!')
                  : (currentLang === 'id' ? 'Salin Log Ini' : 'Copy Log')}
              </button>
              <button
                type="button"
                onClick={onClose}
                className="px-3 py-1.5 bg-[#1C1C26] hover:bg-[#252533] text-slate-300 rounded-lg text-xs font-mono uppercase tracking-wider font-bold transition cursor-pointer border border-[#2D2D3B]"
              >
                {currentLang === 'id' ? 'Tutup' : 'Close'}
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
