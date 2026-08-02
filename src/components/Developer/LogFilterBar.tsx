/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { LogFilterOptions, LogLevel, LogModule, LoggerStats } from '../../types/logger';
import { LEVEL_COLORS } from './LogLevelBadge';
import { Search, X, Filter, RefreshCw, ChevronDown } from '../Icon';

interface LogFilterBarProps {
  filter: LogFilterOptions;
  stats: LoggerStats;
  onSearchChange: (query: string) => void;
  onToggleLevel: (level: LogLevel) => void;
  onToggleModule: (module: LogModule) => void;
  onResetFilters: () => void;
  currentLang?: 'id' | 'en';
}

const ALL_LEVELS: LogLevel[] = ['TRACE', 'DEBUG', 'INFO', 'WARN', 'ERROR', 'FATAL'];

const ALL_MODULES: LogModule[] = [
  'App',
  'Database',
  'Library',
  'Import',
  'Reader',
  'Cache',
  'Image',
  'Settings',
  'Performance',
];

export function LogFilterBar({
  filter,
  stats,
  onSearchChange,
  onToggleLevel,
  onToggleModule,
  onResetFilters,
  currentLang = 'id',
}: LogFilterBarProps) {
  const [showModuleDropdown, setShowModuleDropdown] = useState(false);

  const activeLevels = filter.levels || [];
  const activeModules = filter.modules || [];
  const searchQuery = filter.searchQuery || '';

  const hasActiveFilters = activeLevels.length > 0 || activeModules.length > 0 || searchQuery !== '';

  const getLevelCount = (lvl: LogLevel): number => {
    switch (lvl) {
      case 'TRACE': return stats.trace;
      case 'DEBUG': return stats.debug;
      case 'INFO': return stats.info;
      case 'WARN': return stats.warn;
      case 'ERROR': return stats.error;
      case 'FATAL': return stats.fatal;
      default: return 0;
    }
  };

  return (
    <div className="space-y-2.5 p-3 bg-[#0D0D12] border border-[#20202C] rounded-xl text-xs font-mono">
      {/* Top Row: Realtime Search Input & Module Selector */}
      <div className="flex flex-wrap items-center gap-2">
        {/* Realtime Search Bar */}
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={
              currentLang === 'id'
                ? 'Cari log (module, function, pesan, keyword)...'
                : 'Search logs (module, function, message, keyword)...'
            }
            className="w-full pl-9 pr-8 py-2 bg-[#13131A] border border-[#232332] focus:border-blue-500 rounded-lg text-slate-200 placeholder-slate-500 text-xs font-mono outline-none transition"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white p-0.5"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Module Filter Dropdown */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setShowModuleDropdown((prev) => !prev)}
            className={`px-3 py-2 rounded-lg border font-mono text-xs uppercase font-bold tracking-wider transition flex items-center gap-1.5 cursor-pointer ${
              activeModules.length > 0
                ? 'bg-blue-950/80 text-blue-400 border-blue-600'
                : 'bg-[#13131A] text-slate-300 border-[#232332] hover:bg-[#1A1A24]'
            }`}
          >
            <Filter className="w-3.5 h-3.5 text-blue-400" />
            <span>
              {activeModules.length === 0
                ? (currentLang === 'id' ? 'Semua Module' : 'All Modules')
                : `${activeModules.length} Module`}
            </span>
            <ChevronDown className="w-3.5 h-3.5" />
          </button>

          {showModuleDropdown && (
            <div className="absolute right-0 mt-1.5 w-48 bg-[#13131C] border border-[#282838] rounded-lg shadow-xl z-30 p-2 space-y-1 max-h-60 overflow-y-auto custom-scrollbar">
              <div className="px-2 py-1 text-[9px] font-bold uppercase text-slate-500 border-b border-[#20202E]">
                {currentLang === 'id' ? 'Pilih Module' : 'Select Modules'}
              </div>
              {ALL_MODULES.map((mod) => {
                const isSelected = activeModules.includes(mod);
                return (
                  <button
                    key={mod}
                    type="button"
                    onClick={() => onToggleModule(mod)}
                    className={`w-full text-left px-2.5 py-1.5 rounded text-xs font-mono transition flex items-center justify-between cursor-pointer ${
                      isSelected
                        ? 'bg-blue-600 text-white font-bold'
                        : 'text-slate-300 hover:bg-[#1E1E2A]'
                    }`}
                  >
                    <span>{mod}</span>
                    {isSelected && <span className="text-[10px] uppercase font-bold">✓</span>}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Reset Filters */}
        {hasActiveFilters && (
          <button
            type="button"
            onClick={onResetFilters}
            className="px-2.5 py-2 bg-rose-950/60 hover:bg-rose-900 text-rose-300 border border-rose-800/80 rounded-lg font-mono text-xs uppercase font-bold tracking-wider transition flex items-center gap-1 cursor-pointer shrink-0"
            title="Reset Filters"
          >
            <X className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{currentLang === 'id' ? 'Reset' : 'Reset'}</span>
          </button>
        )}
      </div>

      {/* Bottom Row: Level Filter Pills */}
      <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-[#1B1B26]">
        <span className="text-[9px] uppercase font-bold text-slate-500 tracking-wider mr-1">
          {currentLang === 'id' ? 'Level:' : 'Level:'}
        </span>
        {ALL_LEVELS.map((lvl) => {
          const isSelected = activeLevels.includes(lvl);
          const count = getLevelCount(lvl);
          const colors = LEVEL_COLORS[lvl];

          return (
            <button
              key={lvl}
              type="button"
              onClick={() => onToggleLevel(lvl)}
              className={`px-2 py-1 rounded font-mono text-[10px] uppercase font-bold tracking-wider transition flex items-center gap-1 cursor-pointer border ${
                isSelected
                  ? `${colors.bg} ${colors.text} ${colors.border} ring-1 ring-blue-400`
                  : 'bg-[#12121A] text-slate-400 border-[#222230] hover:text-slate-200'
              }`}
            >
              <span>{lvl}</span>
              <span
                className={`px-1 py-0.2 rounded text-[8.5px] ${
                  isSelected ? 'bg-black/40 text-white' : 'bg-[#1C1C28] text-slate-500'
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
