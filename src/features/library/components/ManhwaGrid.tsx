/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Search, 
  ArrowUpDown, 
  Sliders, 
  Plus, 
  Tag, 
  Check, 
  RefreshCw, 
  Compass, 
  ChevronLeft, 
  ChevronRight
} from '../../../components/Icon';
import { translations } from '../../../lib/translations';
import { ManhwaCard } from '../../../components/Library/ManhwaCard';
import { Manhwa } from '../../../types';
import { LongPressTooltip } from '../../../components/LongPressTooltip';
import { Tag as TagType } from '../../../hooks/useTags';
import { isDarkColor, resolveColorToHex } from '../../../utils/colorUtils';

interface ManhwaGridProps {
  currentLang: 'id' | 'en';
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  sortBy: 'terbaru' | 'terlama' | 'terakhir_dibaca' | 'nomor';
  setSortBy: (sort: 'terbaru' | 'terlama' | 'terakhir_dibaca' | 'nomor') => void;
  itemsPerPage: number;
  setItemsPerPage: (limit: number) => void;
  libraryPage: number;
  setLibraryPage: (page: number) => void;
  tags: TagType[];
  selectedTagId?: string | null;
  setSelectedTagId?: (id: string | null) => void;
  selectedTagIds?: string[];
  setSelectedTagIds?: React.Dispatch<React.SetStateAction<string[]>> | ((ids: string[]) => void);
  toggleTagFilter?: (tagId: string) => void;
  manhwas: Manhwa[];
  manhwaTags: Record<string, string[]>;
  filteredList: Manhwa[];
  paginatedList: Manhwa[];
  totalLibraryPages: number;
  isLoading: boolean;
  loadingMsg: string;
  parsingProgress: number;
  isEditMode: boolean;
  setIsCreateTagPopupOpen: (open: boolean) => void;
  handleCardClick: (m: Manhwa) => void;
  deleteManhwa: (e: React.MouseEvent, m: Manhwa) => void;
  handleInstallSample?: () => void;
  currentBgColor?: string;
}

export const ManhwaGrid: React.FC<ManhwaGridProps> = ({
  currentLang,
  searchQuery,
  setSearchQuery,
  sortBy,
  setSortBy,
  itemsPerPage,
  setItemsPerPage,
  libraryPage,
  setLibraryPage,
  tags,
  selectedTagId,
  setSelectedTagId,
  selectedTagIds = [],
  setSelectedTagIds,
  toggleTagFilter: toggleTagFilterProp,
  manhwas,
  manhwaTags,
  filteredList,
  paginatedList,
  totalLibraryPages,
  isLoading,
  loadingMsg,
  parsingProgress,
  isEditMode,
  setIsCreateTagPopupOpen,
  handleCardClick,
  deleteManhwa,
  handleInstallSample,
  currentBgColor = '#0A0A0C',
}) => {
  const [isSortDropdownOpen, setIsSortDropdownOpen] = useState(false);
  const [isLimitDropdownOpen, setIsLimitDropdownOpen] = useState(false);
  const [isTagFilterVisible, setIsTagFilterVisible] = useState(() => {
    const saved = localStorage.getItem('ManhwaReader_IsTagFilterVisible');
    return saved !== 'false';
  });

  const isDarkBg = React.useMemo(() => {
    return isDarkColor(resolveColorToHex(currentBgColor));
  }, [currentBgColor]);

  // Pre-calculate tag counts in O(N) instead of O(Tags * Manhwas) on every render
  const tagCounts = React.useMemo(() => {
    const counts: Record<string, number> = {};
    for (let i = 0; i < manhwas.length; i++) {
      const m = manhwas[i];
      if (m.deletedAt) continue;
      const mTags = manhwaTags[m.id];
      if (mTags) {
        for (let j = 0; j < mTags.length; j++) {
          const tId = mTags[j];
          counts[tId] = (counts[tId] || 0) + 1;
        }
      }
    }
    return counts;
  }, [manhwas, manhwaTags]);

  // Pre-index tags in an O(1) map for instant lookups in cards
  const tagMap = React.useMemo(() => {
    const map: Record<string, TagType> = {};
    for (let i = 0; i < tags.length; i++) {
      map[tags[i].id] = tags[i];
    }
    return map;
  }, [tags]);

  const toggleTagFilter = () => {
    setIsTagFilterVisible(prev => {
      const next = !prev;
      localStorage.setItem('ManhwaReader_IsTagFilterVisible', String(next));
      return next;
    });
  };

  return (
    <div id="manhwa-grid-container" className="w-full space-y-5">
      {/* BAR SEARCH & STATUS */}
      <div className="flex flex-col gap-4 bg-[#1E1F20]/30 border border-zinc-800/85 rounded-2xl p-4 shadow-sm">
        {/* Search Input (Standalone Row) */}
        <div className="relative w-full">
          <Search className="w-4 h-4 absolute left-4 top-3.5 text-zinc-500" />
          <input 
            type="text" 
            placeholder={translations[currentLang].searchPlaceholder}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-[#0F1011] border border-zinc-800 hover:border-zinc-750 text-zinc-200 pl-11 pr-5 py-2.5 rounded-full text-xs sm:text-sm transition-all focus:outline-none focus:border-orange-550/80 focus:ring-1 focus:ring-orange-550/20 font-sans shadow-inner placeholder-zinc-500"
          />
        </div>

        {/* Sort and Manage Options Row */}
        <div className="grid grid-cols-3 gap-1.5 sm:gap-2 border-t border-zinc-800/60 pt-3.5 w-full">
          {/* Sort / Urutkan Button with active indicator */}
          <div className="relative w-full">
            <LongPressTooltip content={currentLang === 'id' ? 'Urutkan komik' : 'Sort comics'} position="top">
              <button
                onClick={() => setIsSortDropdownOpen(!isSortDropdownOpen)}
                className={`w-full h-9 sm:h-10 px-2 sm:px-4 rounded-full font-sans font-medium text-[11px] sm:text-xs tracking-tight sm:tracking-wide transition-all border cursor-pointer flex items-center justify-center gap-1 sm:gap-2 overflow-hidden ${
                  sortBy !== 'terbaru'
                    ? 'bg-orange-500/10 text-orange-400 border-orange-500/30 hover:bg-orange-500/20 shadow-sm'
                    : 'bg-[#1E1F20]/60 text-zinc-400 border-zinc-800 hover:text-white hover:bg-zinc-800/80'
                }`}
              >
                <ArrowUpDown className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0 text-orange-500/80" />
                <span className="truncate min-w-0">
                  {sortBy === 'terbaru' ? (currentLang === 'id' ? 'Terbaru' : 'Newest') :
                   sortBy === 'terlama' ? (currentLang === 'id' ? 'Terlama' : 'Oldest') :
                   sortBy === 'nomor' ? (currentLang === 'id' ? 'Nomor' : 'Number') :
                   (currentLang === 'id' ? 'Dibaca' : 'Recent')}
                </span>
              </button>
            </LongPressTooltip>

            {/* Sort Dropdown Menu */}
            {isSortDropdownOpen && (
              <>
                <div 
                  className="fixed inset-0 z-40" 
                  onClick={() => setIsSortDropdownOpen(false)} 
                />
                <div className="absolute left-0 mt-2 w-44 sm:w-48 bg-[#1E1F20] border border-zinc-800 rounded-2xl shadow-2xl z-50 py-2 max-h-60 overflow-y-auto max-w-[calc(100vw-2.5rem)]">
                  <div className="px-3.5 sm:px-4 py-2 text-[10px] text-zinc-500 font-mono border-b border-zinc-800/65 uppercase tracking-wider select-none font-semibold">
                    <span>{currentLang === 'id' ? 'URUTKAN BERDASARKAN' : 'SORT BY'}</span>
                  </div>
                  
                  {[
                    { value: 'terbaru' as const, labelId: 'Terbaru', labelEn: 'Newest' },
                    { value: 'terlama' as const, labelId: 'Terlama', labelEn: 'Oldest' },
                    { value: 'nomor' as const, labelId: 'Nomor Judul', labelEn: 'Title Number' },
                    { value: 'terakhir_dibaca' as const, labelId: 'Terakhir Dibaca', labelEn: 'Recently Read' }
                  ].map((opt) => (
                    <button
                      key={opt.value}
                      onClick={() => {
                        setSortBy(opt.value);
                        setIsSortDropdownOpen(false);
                      }}
                      className={`w-full text-left px-3.5 sm:px-4 py-2.5 text-xs font-sans transition flex items-center justify-between cursor-pointer ${
                        sortBy === opt.value 
                          ? 'text-orange-400 bg-orange-500/10 font-semibold' 
                          : 'text-zinc-300 hover:text-white hover:bg-zinc-800/50'
                      }`}
                    >
                      <span>{currentLang === 'id' ? opt.labelId : opt.labelEn}</span>
                      {sortBy === opt.value && <Check className="w-3.5 h-3.5 text-orange-400 shrink-0" />}
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>

          {/* Limit Tampilan Button */}
          <div className="relative w-full">
            <LongPressTooltip content={currentLang === 'id' ? 'Jumlah komik per halaman' : 'Comics per page'} position="top">
              <button
                onClick={() => setIsLimitDropdownOpen(!isLimitDropdownOpen)}
                className={`w-full h-9 sm:h-10 px-2 sm:px-4 rounded-full font-sans font-medium text-[11px] sm:text-xs tracking-tight sm:tracking-wide transition-all border cursor-pointer flex items-center justify-center gap-1 sm:gap-2 overflow-hidden ${
                  itemsPerPage !== 10
                    ? 'bg-orange-500/10 text-orange-400 border-orange-500/30 hover:bg-orange-500/20 shadow-sm'
                    : 'bg-[#1E1F20]/60 text-zinc-400 border-zinc-800 hover:text-white hover:bg-zinc-800/80'
                }`}
              >
                <Sliders className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0 text-orange-500/80" />
                <span className="truncate min-w-0">
                  {currentLang === 'id' ? 'Limit' : 'Limit'}: {itemsPerPage === 9999 ? (currentLang === 'id' ? 'Semua' : 'All') : itemsPerPage}
                </span>
              </button>
            </LongPressTooltip>

            {/* Limit Dropdown Menu */}
            {isLimitDropdownOpen && (
              <>
                <div 
                  className="fixed inset-0 z-40" 
                  onClick={() => setIsLimitDropdownOpen(false)} 
                />
                <div className="absolute left-1/2 -translate-x-1/2 mt-2 w-44 sm:w-48 bg-[#1E1F20] border border-zinc-800 rounded-2xl shadow-2xl z-50 py-2 max-w-[calc(100vw-2.5rem)]">
                  <div className="px-3.5 sm:px-4 py-2 text-[10px] text-zinc-500 font-mono border-b border-zinc-800/65 uppercase tracking-wider select-none font-semibold">
                    <span>{currentLang === 'id' ? 'JUMLAH TAMPILAN' : 'ITEMS PER PAGE'}</span>
                  </div>
                  
                  {[5, 10, 15, 20, 30, 50, 9999].map((limit) => (
                    <button
                      key={limit}
                      onClick={() => {
                        setItemsPerPage(limit);
                        setIsLimitDropdownOpen(false);
                      }}
                      className={`w-full text-left px-3.5 sm:px-4 py-2.5 text-xs font-sans transition flex items-center justify-between cursor-pointer ${
                        itemsPerPage === limit 
                          ? 'text-orange-400 bg-orange-500/10 font-semibold' 
                          : 'text-zinc-300 hover:text-white hover:bg-zinc-800/50'
                      }`}
                    >
                      <span>{limit === 9999 ? (currentLang === 'id' ? 'Tampilkan Semua' : 'Show All') : `${limit} ${currentLang === 'id' ? 'Kartu' : 'Cards'}`}</span>
                      {itemsPerPage === limit && <Check className="w-3.5 h-3.5 text-orange-400 shrink-0" />}
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>

          {/* Create Tag Button */}
          <div className="relative w-full">
            <LongPressTooltip content={currentLang === 'id' ? 'Kelola tag dan buat baru' : 'Manage tags and create new ones'} position="top">
              <button
                onClick={() => setIsCreateTagPopupOpen(true)}
                className="w-full h-9 sm:h-10 px-2 sm:px-4 rounded-full font-sans font-medium text-[11px] sm:text-xs tracking-tight sm:tracking-wide transition-all border border-zinc-800 bg-[#1E1F20]/60 text-zinc-400 hover:text-white hover:bg-zinc-800/80 cursor-pointer flex items-center justify-center gap-1 sm:gap-2 overflow-hidden"
              >
                <Plus className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0 text-orange-500/70" />
                <span className="truncate min-w-0">{currentLang === 'id' ? 'Tag' : 'Tags'}</span>
              </button>
            </LongPressTooltip>
          </div>
        </div>

        {/* Tag Filter Chips Row */}
        {tags.length > 0 && (() => {
          const activeTagIds = selectedTagIds.length > 0
            ? selectedTagIds
            : (selectedTagId ? [selectedTagId] : []);

          const handleTagClick = (tagId: string) => {
            if (toggleTagFilterProp) {
              toggleTagFilterProp(tagId);
            } else if (setSelectedTagIds) {
              if (activeTagIds.includes(tagId)) {
                setSelectedTagIds(activeTagIds.filter((id) => id !== tagId));
              } else {
                setSelectedTagIds([...activeTagIds, tagId]);
              }
            } else if (setSelectedTagId) {
              setSelectedTagId(activeTagIds.includes(tagId) ? null : tagId);
            }
          };

          const handleClearTags = () => {
            if (setSelectedTagIds) {
              setSelectedTagIds([]);
            }
            if (setSelectedTagId) {
              setSelectedTagId(null);
            }
          };

          return (
            <div className="pt-3.5 border-t border-zinc-800/60 space-y-2.5">
              {/* Header with Title and Triangle Toggle */}
              <div className="flex items-center justify-between">
                <button
                  onClick={toggleTagFilter}
                  className="flex items-center gap-2 group/tag-header text-xs text-zinc-400 hover:text-zinc-200 font-sans font-medium uppercase tracking-wider select-none cursor-pointer text-left"
                >
                  <Tag className="w-3.5 h-3.5 text-orange-500/70 shrink-0" />
                  <span>{currentLang === 'id' ? 'Filter Kategori:' : 'Filter Category:'}</span>
                  {activeTagIds.length > 0 && (
                    <span className="px-2 py-0.5 text-[10px] bg-orange-500/20 text-orange-400 border border-orange-500/30 rounded-full font-bold">
                      {activeTagIds.length} {currentLang === 'id' ? 'Terpilih' : 'Selected'}
                    </span>
                  )}
                  {/* Custom Elegant Triangle Icon */}
                  <svg
                    className={`w-2.5 h-2.5 text-zinc-500 group-hover/tag-header:text-orange-400 transition-transform duration-300 ${
                      isTagFilterVisible ? 'rotate-180' : 'rotate-90'
                    }`}
                    viewBox="0 0 24 24"
                    fill="currentColor"
                  >
                    <path d="M12 5l-8 14h16L12 5z" />
                  </svg>
                </button>

                {activeTagIds.length > 0 && (
                  <button
                    type="button"
                    onClick={handleClearTags}
                    className="text-[11px] text-zinc-400 hover:text-orange-400 transition-colors font-medium cursor-pointer flex items-center gap-1.5 px-2 py-1 rounded-md hover:bg-zinc-800/50"
                  >
                    <RefreshCw className="w-3 h-3" />
                    <span>{currentLang === 'id' ? 'Reset Filter' : 'Reset Filters'}</span>
                  </button>
                )}
              </div>
              
              {isTagFilterVisible && (
                <div className="flex flex-wrap items-center gap-2">
                  {/* 'All' tag option */}
                  <button
                    onClick={handleClearTags}
                    className={`px-4 py-1.5 rounded-full text-xs font-sans font-medium transition-all duration-200 cursor-pointer border ${
                      activeTagIds.length === 0
                        ? 'bg-orange-500/10 text-orange-400 border-orange-500/30 shadow-[0_0_8px_rgba(234,88,12,0.1)]'
                        : isDarkBg
                          ? 'bg-[#1E1F20]/40 text-zinc-400 border-zinc-800/50 hover:text-white hover:bg-zinc-800/80'
                          : 'bg-zinc-100 text-zinc-600 border-zinc-300 hover:text-zinc-900 hover:bg-zinc-200'
                    }`}
                  >
                    {currentLang === 'id' ? 'Semua' : 'All'}
                  </button>

                  {tags.map((tag) => {
                    const isSelected = activeTagIds.includes(tag.id);
                    const tagCount = tagCounts[tag.id] || 0;
                    return (
                      <button
                        key={tag.id}
                        onClick={() => handleTagClick(tag.id)}
                        className={`px-4 py-1.5 rounded-full text-xs font-sans font-medium transition-all duration-200 cursor-pointer border flex items-center gap-2`}
                        style={
                          isSelected
                            ? { 
                                color: tag.color, 
                                borderColor: `${tag.color}40`, 
                                backgroundColor: `${tag.color}15`,
                                boxShadow: `0 0 8px ${tag.color}10`
                              }
                            : isDarkBg
                              ? {
                                  color: '#A1A1AA',
                                  borderColor: 'rgba(63, 63, 70, 0.4)',
                                  backgroundColor: 'rgba(30, 30, 36, 0.4)'
                                }
                              : {
                                  color: '#4B5563',
                                  borderColor: 'rgba(209, 213, 219, 0.8)',
                                  backgroundColor: 'rgba(243, 244, 246, 0.9)'
                                }
                        }
                        onMouseEnter={(e) => {
                          if (!isSelected) {
                            if (isDarkBg) {
                              e.currentTarget.style.color = '#ffffff';
                              e.currentTarget.style.backgroundColor = 'rgba(40, 40, 48, 0.8)';
                              e.currentTarget.style.borderColor = 'rgba(100, 100, 110, 0.5)';
                            } else {
                              e.currentTarget.style.color = '#111827';
                              e.currentTarget.style.backgroundColor = 'rgba(229, 231, 235, 1)';
                              e.currentTarget.style.borderColor = 'rgba(156, 163, 175, 0.8)';
                            }
                          }
                        }}
                        onMouseLeave={(e) => {
                          if (!isSelected) {
                            if (isDarkBg) {
                              e.currentTarget.style.color = '#A1A1AA';
                              e.currentTarget.style.backgroundColor = 'rgba(30, 30, 36, 0.4)';
                              e.currentTarget.style.borderColor = 'rgba(63, 63, 70, 0.4)';
                            } else {
                              e.currentTarget.style.color = '#4B5563';
                              e.currentTarget.style.backgroundColor = 'rgba(243, 244, 246, 0.9)';
                              e.currentTarget.style.borderColor = 'rgba(209, 213, 219, 0.8)';
                            }
                          }
                        }}
                      >
                        <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ backgroundColor: tag.color }} />
                        <span>{tag.name} ({tagCount})</span>
                        {isSelected && <Check className="w-3 h-3 text-orange-400 shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })()}
      </div>

      {/* LOADER CONTAINER FOR FILE PARSING */}
      {isLoading && (
        <div 
          id="loader" 
          style={{
            backgroundColor: isDarkBg ? '#131314' : '#FFFFFF',
            borderColor: isDarkBg ? 'rgba(234, 88, 12, 0.2)' : 'rgba(234, 88, 12, 0.3)',
          }}
          className="p-6 border rounded-2xl space-y-4 shadow-xl"
        >
          <div className="flex justify-between text-xs">
            <span className="font-semibold text-orange-500 flex items-center gap-2">
              <RefreshCw className="w-3.5 h-3.5 animate-spin text-orange-550" />
              {loadingMsg}
            </span>
            <span className="font-mono text-orange-400 font-semibold text-xs">{parsingProgress}%</span>
          </div>
          
          {/* Animated Progress Bar */}
          <div className={`w-full h-1.5 rounded-full overflow-hidden ${isDarkBg ? 'bg-[#0F1011]' : 'bg-zinc-100'}`}>
            <div 
              className="h-full bg-orange-500 shadow-[0_0_8px_rgba(234,88,12,0.8)] transition-all duration-300 rounded-full"
              style={{ width: `${parsingProgress}%` }}
            />
          </div>
          <p className={`text-[10px] font-sans ${isDarkBg ? 'text-zinc-500' : 'text-zinc-400'}`}>
            {translations[currentLang].loadingWarning}
          </p>
        </div>
      )}

      {/* GRID COMICS MAIN */}
      {!isLoading && (
        <AnimatePresence mode="popLayout">
          {filteredList.length === 0 ? (
            /* EMPTY STATE CONTEXT */
            <motion.div 
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              style={{
                backgroundColor: isDarkBg ? 'rgba(19, 19, 20, 0.4)' : '#FFFFFF',
                borderColor: isDarkBg ? '#27272A' : '#E5E7EB',
              }}
              className="p-12 border rounded-2xl text-center flex flex-col items-center justify-center max-w-lg mx-auto shadow-sm"
            >
              <div className={`p-4 rounded-full mb-4 text-zinc-500 shadow-inner border ${isDarkBg ? 'bg-[#1E1F20]/80 border-zinc-800/80' : 'bg-zinc-100 border-zinc-200'}`}>
                <Compass className="w-8 h-8" />
              </div>
              <h3 className={`text-sm font-semibold font-sans uppercase tracking-wider mb-1.5 ${isDarkBg ? 'text-zinc-200' : 'text-zinc-800'}`}>{translations[currentLang].emptyLibrary}</h3>
              <p className={`text-xs mb-4 leading-relaxed max-w-sm ${isDarkBg ? 'text-zinc-400' : 'text-zinc-600'}`}>
                {searchQuery 
                  ? translations[currentLang].noManhwaMatch 
                  : translations[currentLang].noLocalManhwa}
              </p>
              {!searchQuery && handleInstallSample && (
                <button
                  onClick={handleInstallSample}
                  className="px-5 py-2.5 bg-gradient-to-r from-orange-600 to-amber-600 hover:from-orange-500 hover:to-amber-500 text-white font-sans text-xs font-bold rounded-full hover:scale-103 active:scale-97 transition-all duration-200 shadow-lg flex items-center gap-2 cursor-pointer border border-orange-500/30 select-none"
                >
                  <Compass className="w-4 h-4 text-white" />
                  {translations[currentLang].installSample}
                </button>
              )}
            </motion.div>
          ) : (
            /* GRID CARDS LIST */
            <div className="space-y-6">
              <div 
                id="manhwa-grid"
                className="grid grid-cols-2 xs:grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 2xl:grid-cols-7 3xl:grid-cols-8 gap-2.5 xs:gap-3 sm:gap-4 lg:gap-5"
              >
                {paginatedList.map((manhwa) => (
                  <ManhwaCard
                    key={manhwa.id}
                    manhwa={manhwa}
                    isEditMode={isEditMode}
                    currentLang={currentLang}
                    manhwaTags={manhwaTags[manhwa.id] || []}
                    tags={tags}
                    tagMap={tagMap}
                    onCardClick={handleCardClick}
                    onDeleteClick={deleteManhwa}
                    currentBgColor={currentBgColor}
                    isDarkBg={isDarkBg}
                  />
                ))}
              </div>

              {/* PAGINATION CONTROLS */}
              {totalLibraryPages > 1 && (
                <div className="w-full max-w-full overflow-hidden flex flex-col sm:flex-row gap-3 sm:gap-4 items-center justify-between mt-8 bg-[#131314] border border-zinc-800 rounded-2xl p-3 sm:p-4 shadow-sm font-sans">
                  {/* Left: Prev Button & Numbered Buttons */}
                  <div className="flex items-center justify-center gap-1.5 sm:gap-2.5 max-w-full overflow-x-auto no-scrollbar py-1">
                    <LongPressTooltip content={translations[currentLang].prevPageBtn} position="top">
                      <button
                        onClick={() => setLibraryPage(Math.max(libraryPage - 1, 1))}
                        disabled={libraryPage === 1}
                        className="h-8 w-8 min-w-8 sm:h-10 sm:w-10 sm:min-w-10 p-1.5 sm:p-2 bg-[#1E1F20] hover:bg-zinc-800 disabled:opacity-45 disabled:hover:bg-[#1E1F20] text-zinc-300 border border-zinc-800 rounded-full font-bold transition-all cursor-pointer disabled:cursor-not-allowed select-none flex items-center justify-center shrink-0 shadow-sm"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                    </LongPressTooltip>

                    {/* Numbered Buttons */}
                    <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
                      {Array.from({ length: totalLibraryPages }, (_, i) => i + 1).map((pageNum) => {
                        const isSelected = libraryPage === pageNum;
                        
                        if (totalLibraryPages > 6) {
                           const isNear = Math.abs(libraryPage - pageNum) <= 1;
                           const isFirstOrLast = pageNum === 1 || pageNum === totalLibraryPages;
                           if (!isNear && !isFirstOrLast) {
                             if (pageNum === 2 && libraryPage > 3) {
                               return <span key="ellipsis-start" className="text-xs sm:text-sm text-zinc-600 px-0.5 sm:px-1 select-none">...</span>;
                             }
                             if (pageNum === totalLibraryPages - 1 && libraryPage < totalLibraryPages - 2) {
                               return <span key="ellipsis-end" className="text-xs sm:text-sm text-zinc-600 px-0.5 sm:px-1 select-none">...</span>;
                             }
                             return null;
                           }
                        }

                        return (
                          <button
                            key={pageNum}
                            onClick={() => setLibraryPage(pageNum)}
                            className={`h-8 min-w-8 px-2 sm:h-10 sm:min-w-10 sm:px-3 text-xs font-semibold rounded-full border transition-all cursor-pointer select-none flex items-center justify-center shrink-0 ${
                              isSelected
                                ? 'bg-orange-500 text-slate-950 border-orange-500 shadow-md font-bold'
                                : 'bg-[#1E1F20] hover:bg-zinc-800 text-zinc-400 hover:text-white border-zinc-800'
                            }`}
                          >
                            {pageNum}
                          </button>
                        );
                      })}
                    </div>

                    <LongPressTooltip content={translations[currentLang].nextPageBtn} position="top">
                      <button
                        onClick={() => setLibraryPage(Math.min(libraryPage + 1, totalLibraryPages))}
                        disabled={libraryPage === totalLibraryPages}
                        className="h-8 w-8 min-w-8 sm:h-10 sm:w-10 sm:min-w-10 p-1.5 sm:p-2 bg-[#1E1F20] hover:bg-zinc-800 disabled:opacity-45 disabled:hover:bg-[#1E1F20] text-zinc-300 border border-zinc-800 rounded-full font-bold transition-all cursor-pointer disabled:cursor-not-allowed select-none flex items-center justify-center shrink-0 shadow-sm"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </LongPressTooltip>
                  </div>

                  {/* Right: Direct Dropdown Selection */}
                  <div className="flex items-center gap-2 bg-[#1E1F20]/60 px-3.5 py-1.5 sm:px-4 sm:py-2 rounded-full border border-zinc-800/60 shadow-inner shrink-0">
                    <span className="text-xs text-zinc-400 whitespace-nowrap">
                      {translations[currentLang].jumpTo}:
                    </span>
                    <div className="flex items-center gap-1.5">
                      <select
                        value={libraryPage}
                        onChange={(e) => {
                          const val = parseInt(e.target.value, 10);
                          if (!isNaN(val) && val >= 1 && val <= totalLibraryPages) {
                            setLibraryPage(val);
                          }
                        }}
                        className="bg-[#0F1011] border border-zinc-800 text-orange-400 font-semibold rounded-full px-2.5 py-1 text-xs focus:outline-none focus:border-orange-500 cursor-pointer select-none"
                      >
                        {Array.from({ length: totalLibraryPages }, (_, i) => i + 1).map((pageNum) => (
                          <option key={pageNum} value={pageNum} className="bg-[#121216] text-[#E0E0E6]">
                            {pageNum}
                          </option>
                        ))}
                      </select>
                      <span className="text-xs text-zinc-500 whitespace-nowrap">
                        / {totalLibraryPages}
                      </span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </AnimatePresence>
      )}
    </div>
  );
};
