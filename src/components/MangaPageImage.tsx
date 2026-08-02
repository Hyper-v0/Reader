import React, { useState, useEffect } from 'react';
import { dbService } from '../lib/db';
import { Loader2, AlertCircle, RefreshCw } from './Icon';
import { PinchZoom } from './PinchZoom';

interface MangaPageImageProps {
  manhwaId: string;
  pageNumber: number;
  name: string;
  className?: string;
  style?: React.CSSProperties;
  referrerPolicy?: React.HTMLAttributeReferrerPolicy;
  onLoadError?: () => void;
  lang?: string;
  chapterIndex?: number;
  activeChapterIndex?: number;
}

export function MangaPageImage({
  manhwaId,
  pageNumber,
  name,
  className,
  style,
  referrerPolicy,
  onLoadError,
  lang = 'id',
  chapterIndex,
  activeChapterIndex
}: MangaPageImageProps) {
  const [objectUrl, setObjectUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [retryCount, setRetryCount] = useState(0);

  // Automatic Self-Healing Retry mechanism when a loading error occurs
  useEffect(() => {
    if (error && retryCount < 4) {
      const delay = 1000 * (retryCount + 1); // Incremental delay: 1s, 2s, 3s, 4s
      const timer = setTimeout(() => {
        setRetryCount(prev => prev + 1);
        setError(false);
        setLoading(true);
      }, delay);
      return () => clearTimeout(timer);
    }
  }, [error, retryCount]);

  // Eager blob loading & cleanup based on active chapter index
  useEffect(() => {
    let active = true;
    let createdUrl: string | null = null;

    if (chapterIndex !== undefined && activeChapterIndex !== undefined && chapterIndex !== activeChapterIndex) {
      // Unload / revoke immediately if this page belongs to a non-active chapter
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
        setObjectUrl(null);
      }
      setLoading(true);
      return;
    }

    const loadBlob = async () => {
      try {
        setLoading(true);
        setError(false);
        const blob = await dbService.getManhwaPageBlob(manhwaId, pageNumber);
        if (!active) return;
        if (blob) {
          const url = URL.createObjectURL(blob);
          createdUrl = url;
          setObjectUrl(url);
          setLoading(false);
        } else {
          setError(true);
          setLoading(false);
        }
      } catch (err) {
        console.error('Failed to load page image blob:', err);
        if (active) {
          setError(true);
          setLoading(false);
        }
      }
    };

    loadBlob();

    return () => {
      active = false;
      if (createdUrl) {
        URL.revokeObjectURL(createdUrl);
      }
    };
  }, [manhwaId, pageNumber, chapterIndex, activeChapterIndex, retryCount]);

  return (
    <div className="w-full relative" style={style}>
      {error ? (
        <div className="w-full min-h-[300px] py-16 px-4 flex flex-col items-center justify-center text-center bg-[#180A0A]/90 border border-rose-900/40 rounded-xl my-2 text-slate-400 select-none box-border">
          <AlertCircle className="w-10 h-10 text-rose-500 mb-2.5 animate-pulse" />
          <span className="font-mono text-xs font-bold text-rose-400 uppercase tracking-widest">
            {lang === 'id' ? 'Gagal Memuat Gambar' : 'Failed to Load Image'}
          </span>
          <span className="text-[10px] text-[#8C8C9A] font-mono uppercase tracking-wider mt-1">
            {name} (HAL {pageNumber})
          </span>
          
          {retryCount < 4 ? (
            <span className="text-[10px] text-orange-400/80 font-mono mt-3 animate-pulse flex items-center gap-1.5 bg-orange-500/5 border border-orange-500/10 px-2.5 py-1 rounded-full">
              <RefreshCw className="w-3 h-3 animate-spin" />
              {lang === 'id' 
                ? `Mencoba memuat ulang otomatis (Percobaan ${retryCount}/4)...` 
                : `Retrying automatically (Attempt ${retryCount}/4)...`}
            </span>
          ) : (
            <button
              onClick={() => {
                setRetryCount(0);
                setError(false);
                setLoading(true);
              }}
              className="mt-3 px-3 py-1 bg-[#251212] hover:bg-[#351A1A] text-rose-300 border border-rose-900/50 font-mono text-[9px] uppercase tracking-widest rounded transition cursor-pointer flex items-center gap-1.5"
            >
              <RefreshCw className="w-3 h-3" />
              {lang === 'id' ? 'Muat Ulang Manual' : 'Manual Retry'}
            </button>
          )}
        </div>
      ) : loading || !objectUrl ? (
        <div className="w-full min-h-[350px] flex flex-col items-center justify-center bg-[#0C0C10] text-slate-500 py-16">
          <Loader2 className="w-8 h-8 animate-spin text-orange-500 mb-2" />
          <span className="text-[10px] font-mono uppercase tracking-wider">
            {lang === 'id' ? `MEMUAT HALAMAN ${pageNumber}...` : `LOADING PAGE ${pageNumber}...`}
          </span>
          {retryCount > 0 && (
            <span className="text-[9px] text-slate-600 font-mono mt-1">
              {lang === 'id' ? `Percobaan ke-${retryCount}` : `Attempt #${retryCount}`}
            </span>
          )}
        </div>
      ) : (
        <PinchZoom key={`${manhwaId}-${pageNumber}`}>
          <img
            src={objectUrl}
            alt={`Halaman ${pageNumber}`}
            className={className}
            referrerPolicy={referrerPolicy}
            onError={() => {
              setError(true);
              onLoadError?.();
            }}
          />
        </PinchZoom>
      )}
    </div>
  );
}

