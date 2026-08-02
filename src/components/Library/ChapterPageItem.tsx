/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { RefreshCw, EyeOff, Check } from '../Icon';
import { dbService } from '../../lib/db';

interface ChapterPageItemProps {
  manhwaId: string;
  page: { pageNumber: number; name: string };
  isSelected: boolean;
  onToggle: () => void;
  isDimmed?: boolean;
}

export const ChapterPageItem: React.FC<ChapterPageItemProps> = ({ 
  manhwaId, 
  page, 
  isSelected, 
  onToggle,
  isDimmed = false
}) => {
  const [imgUrl, setImgUrl] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [isIntersecting, setIsIntersecting] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setIsIntersecting(true);
        observer.disconnect();
      }
    }, {
      rootMargin: '200px', // start loading before it actually enters the viewport
    });

    observer.observe(el);
    return () => {
      observer.disconnect();
    };
  }, []);

  useEffect(() => {
    if (!isIntersecting) return;

    let active = true;
    let url = '';
    const load = async () => {
      try {
        const blob = await dbService.getManhwaPageBlob(manhwaId, page.pageNumber);
        if (blob && active) {
          url = URL.createObjectURL(blob);
          setImgUrl(url);
        }
      } catch (e) {
        console.error(e);
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
      if (url) {
        URL.revokeObjectURL(url);
      }
    };
  }, [manhwaId, page.pageNumber, page.name, isIntersecting]);

  return (
    <div 
      ref={containerRef}
      onClick={onToggle}
      className={`relative aspect-[3/4] border rounded-lg overflow-hidden cursor-pointer group transition-all ${
        isSelected 
          ? 'border-red-500 ring-2 ring-red-500/50 bg-red-950/10 scale-98 shadow-inner' 
          : 'border-[#2D2D37] hover:border-slate-500 bg-[#16161C] hover:scale-102 hover:shadow-lg'
      } ${
        isDimmed ? 'opacity-25 grayscale saturate-50 brightness-75 scale-95' : ''
      }`}
    >
      {!isIntersecting || loading ? (
        <div className="absolute inset-0 flex items-center justify-center bg-[#0C0C0E]">
          <RefreshCw className="w-4 h-4 text-slate-500 animate-spin" />
        </div>
      ) : imgUrl ? (
        <img 
          src={imgUrl} 
          alt={page.name} 
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover select-none" 
        />
      ) : (
        <div className="absolute inset-0 flex items-center justify-center text-[10px] font-mono text-slate-500 bg-[#0C0C0E]">
          ERR
        </div>
      )}
      
      {/* Page overlay with number and name */}
      <div className="absolute inset-x-0 bottom-0 bg-black/85 backdrop-blur-xs p-1 text-center border-t border-white/5 flex flex-col justify-center min-h-[34px]">
        <span className="text-[9px] font-mono font-extrabold text-orange-400">PG {page.pageNumber}</span>
        <span className="text-[8px] font-sans text-slate-300 truncate px-1" title={page.name}>{page.name}</span>
      </div>

      {/* Hidden badge overlay */}
      {isDimmed && (
        <div className="absolute top-2 left-2 px-1.5 py-0.5 rounded bg-amber-600/90 border border-amber-500 text-white text-[8px] font-mono font-bold flex items-center gap-1 shadow-md z-10 select-none">
          <EyeOff className="w-2.5 h-2.5" />
          <span>HIDDEN</span>
        </div>
      )}

      {/* Selected badge overlay */}
      <div className={`absolute top-2 right-2 w-5 h-5 rounded-full border flex items-center justify-center transition-all ${
        isSelected 
          ? 'bg-red-600 border-red-500 text-white scale-110 shadow-md' 
          : 'bg-black/55 border-slate-500 text-transparent group-hover:text-slate-400'
      }`}>
        <Check className="w-3 h-3 stroke-[3]" />
      </div>
    </div>
  );
};
