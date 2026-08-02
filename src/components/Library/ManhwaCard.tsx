/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Layers, CheckCircle, Trash2, Clock } from '../Icon';
import { Manhwa } from '../../types';
import { translations } from '../../lib/translations';
import { isDarkColor, resolveColorToHex } from '../../utils/colorUtils';

interface ManhwaCardProps {
  manhwa: Manhwa;
  isEditMode: boolean;
  currentLang: 'id' | 'en';
  manhwaTags: string[];
  tags: { id: string; name: string; color: string }[];
  onCardClick: (manhwa: Manhwa) => void;
  onDeleteClick: (e: React.MouseEvent, manhwa: Manhwa) => void;
  currentBgColor?: string;
}

const areManhwaCardsEqual = (prevProps: ManhwaCardProps, nextProps: ManhwaCardProps) => {
  if (prevProps.manhwa !== nextProps.manhwa) return false;
  if (prevProps.isEditMode !== nextProps.isEditMode) return false;
  if (prevProps.currentLang !== nextProps.currentLang) return false;
  if (prevProps.tags !== nextProps.tags) return false;
  if (prevProps.currentBgColor !== nextProps.currentBgColor) return false;
  
  const prevMtags = prevProps.manhwaTags || [];
  const nextMtags = nextProps.manhwaTags || [];
  if (prevMtags.length !== nextMtags.length) return false;
  for (let i = 0; i < prevMtags.length; i++) {
    if (prevMtags[i] !== nextMtags[i]) return false;
  }
  
  return true;
};

export const ManhwaCard = React.memo(({
  manhwa,
  isEditMode,
  currentLang,
  manhwaTags,
  tags,
  onCardClick,
  onDeleteClick,
  currentBgColor = '#0A0A0C'
}: ManhwaCardProps) => {
  const countReadPercent = Math.round((manhwa.currentPage / manhwa.totalPages) * 100);
  const isNew = !manhwa.lastReadAt;
  const isDarkBg = isDarkColor(resolveColorToHex(currentBgColor));

  return (
    <div
      onClick={(e) => {
        if (isEditMode) {
          onDeleteClick(e, manhwa);
        } else {
          onCardClick(manhwa);
        }
      }}
      style={{
        backgroundColor: isDarkBg ? '#131314' : '#FFFFFF',
        borderColor: isDarkBg ? '#22222D' : '#E5E7EB',
      }}
      className={`group border rounded-2xl overflow-hidden hover:shadow-[0_12px_24px_-8px_rgba(0,0,0,0.8)] transition-all duration-300 cursor-pointer flex flex-col relative h-[210px] xs:h-[235px] sm:h-[256px] md:h-[268px] lg:h-[275px] ${
        isEditMode 
          ? 'border-rose-500 bg-rose-950/5 shadow-[0_0_12px_rgba(244,63,94,0.15)]' 
          : 'hover:border-orange-500/50'
      }`}
    >
      {/* COVER THUMBNAIL CONTAINER */}
      <div className="relative h-[135px] xs:h-[150px] sm:h-[166px] md:h-[178px] lg:h-[185px] w-full overflow-hidden bg-[#0F1011] shrink-0">
        {manhwa.coverUrl ? (
          <img 
            src={manhwa.coverUrl} 
            alt={manhwa.title} 
            loading="lazy"
            decoding="async"
            className={`w-full h-full object-cover object-top transition duration-500 ${
              isEditMode ? 'opacity-40 blur-[1px]' : 'group-hover:scale-102'
            }`}
            referrerPolicy="no-referrer"
          />
        ) : (
          /* Fallback Cover */
          <div className="w-full h-full flex flex-col items-center justify-center p-3 sm:p-4 text-center select-none bg-[#0E0E12]">
            <Layers className="w-6 h-6 sm:w-8 sm:h-8 text-zinc-600 mb-1.5 sm:mb-2" />
            <span className="text-[9px] sm:text-[10px] font-sans text-zinc-500 uppercase tracking-wider block font-semibold">LOKAL MANHWA</span>
            <span className="text-[9px] sm:text-[10px] text-zinc-600 block truncate max-w-full mt-0.5 px-2">{manhwa.title}</span>
          </div>
        )}

        {/* Top Floating Badges */}
        <div className="absolute top-2 left-2 sm:top-2.5 sm:left-2.5 flex flex-wrap gap-1 select-none">
          {manhwa.isSample && (
            <span className="px-1.5 sm:px-2 py-0.5 text-[8px] sm:text-[9px] uppercase font-semibold font-sans tracking-wide rounded-full bg-orange-600 text-white shadow shadow-orange-950/50">
              {currentLang === 'id' ? 'SAMPEL' : 'SAMPLE'}
            </span>
          )}
          {isNew ? (
            <span className="px-1.5 sm:px-2 py-0.5 text-[8px] sm:text-[9px] uppercase font-semibold font-sans tracking-wide rounded-full bg-amber-500 text-slate-950 shadow shadow-amber-950/50">
              {translations[currentLang].baru}
            </span>
          ) : countReadPercent >= 99 ? (
            <span className="px-1.5 sm:px-2 py-0.5 text-[8px] sm:text-[9px] uppercase font-semibold font-sans tracking-wide rounded-full bg-emerald-600 text-white shadow shadow-emerald-950/50 flex items-center gap-1">
              <CheckCircle className="w-2 h-2 sm:w-2.5 sm:h-2.5 text-white" /> {currentLang === 'id' ? 'SELESAI' : 'DONE'}
            </span>
          ) : null}
        </div>

        {/* Touch-safe / Elegant overlay in Edit Mode */}
        {isEditMode && (
          <div className="absolute inset-0 bg-rose-950/60 backdrop-blur-[1px] flex flex-col items-center justify-center p-2.5 sm:p-3 text-center transition-all z-10">
            <Trash2 className="w-6 h-6 sm:w-8 sm:h-8 text-rose-450 mb-1.5 sm:mb-2 animate-bounce" />
            <span className="text-[8px] sm:text-[9px] font-semibold font-sans tracking-widest text-[#FFF] uppercase leading-none">{currentLang === 'id' ? 'KETUK UNTUK HAPUS' : 'TAP TO DELETE'}</span>
          </div>
        )}

        {/* Quick Delete Trash Button */}
        <button
          id={`delete-btn-${manhwa.id}`}
          onClick={(e) => {
            e.stopPropagation();
            onDeleteClick(e, manhwa);
          }}
          className={`absolute top-2 right-2 sm:top-2.5 sm:right-2.5 w-6 h-6 sm:w-7 sm:h-7 flex items-center justify-center rounded-full shadow-md cursor-pointer transition-all duration-200 z-20 ${
            isEditMode
              ? 'bg-rose-600 text-white scale-110 border border-rose-500'
              : 'bg-[#131314]/90 hover:bg-rose-700 text-zinc-400 hover:text-white border border-zinc-800 opacity-100 md:opacity-0 group-hover:opacity-100'
          }`}
        >
          <Trash2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
        </button>

        {/* Page Overlay Progress Count */}
        <div className="absolute bottom-2 right-2 sm:bottom-2.5 sm:right-2.5 px-1.5 sm:px-2 py-0.5 bg-black/80 text-orange-400 font-mono text-[8px] sm:text-[9px] font-semibold rounded-full border border-zinc-800/80 select-none z-20">
          {manhwa.totalPages} PGS
        </div>
      </div>

      {/* DETAIL BODY CONTAINER */}
      <div className="p-2.5 sm:p-3 flex-1 flex flex-col justify-between min-h-0">
        <div className="space-y-0.5 sm:space-y-1">
          <h3 className={`font-sans font-medium text-[11px] sm:text-xs md:text-sm line-clamp-1 leading-normal group-hover:text-orange-500 transition-colors uppercase tracking-wide ${isDarkBg ? 'text-zinc-100' : 'text-zinc-800'}`}>
            {manhwa.title}
          </h3>
          {/* Tags indicators */}
          {manhwaTags.length > 0 && (
            <div className="flex flex-wrap gap-1 mt-0.5 sm:mt-1 max-h-4 sm:max-h-5 overflow-hidden">
              {manhwaTags.slice(0, 2).map((tId) => {
                const tag = tags.find(t => t.id === tId);
                if (!tag) return null;
                return (
                  <span 
                    key={tag.id}
                    style={{ color: tag.color, backgroundColor: `${tag.color}12`, borderColor: `${tag.color}20` }}
                    className="px-1.5 sm:px-2 py-0.5 rounded-full border text-[7.5px] sm:text-[8px] font-sans font-medium uppercase leading-none tracking-wider shrink-0"
                  >
                    {tag.name}
                  </span>
                );
              })}
            </div>
          )}
        </div>

        {/* PROGRESS SLIDER */}
        <div className="space-y-1.5 mt-2">
          {/* Visual Progress Bar */}
          <div className="w-full h-1 bg-zinc-800 rounded-full overflow-hidden">
            <div 
              className={`h-full rounded-full transition-all duration-300 ${
                countReadPercent >= 100 
                  ? 'bg-emerald-500' 
                  : 'bg-orange-500 shadow-[0_0_4px_rgba(234,88,12,0.4)]'
              }`} 
              style={{ width: `${countReadPercent}%` }}
            />
          </div>
          
          <div className={`flex justify-between items-center text-[9px] font-semibold font-mono ${isDarkBg ? 'text-zinc-400' : 'text-zinc-600'}`}>
            <span className="flex items-center gap-1">
              <Clock className="w-2.5 h-2.5 text-zinc-500" />
              PG {manhwa.currentPage}/{manhwa.totalPages}
            </span>
            <span className={countReadPercent >= 99 ? 'text-emerald-500' : isDarkBg ? 'text-orange-400' : 'text-orange-600'}>
              {countReadPercent}%
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}, areManhwaCardsEqual);
