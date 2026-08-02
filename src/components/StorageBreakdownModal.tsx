import React, { useMemo, useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, HardDrive, Inbox, Info } from './Icon';

interface StorageBreakdownModalProps {
  isOpen: boolean;
  onClose: () => void;
  data: { id: string; title: string; sizeBytes: number }[];
  lang: 'id' | 'en';
}

const COLORS = [
  '#ea580c', // Main theme Orange
  '#f59e0b', // Amber
  '#10b981', // Emerald
  '#3b82f6', // Blue
  '#8b5cf6', // Violet
  '#ec4899', // Pink
  '#06b6d4', // Cyan
  '#f43f5e', // Rose
  '#a855f7', // Purple
  '#14b8a6', // Teal
];

const formatSize = (bytes: number) => {
  if (bytes === 0) return '0 B';
  const mb = bytes / (1024 * 1024);
  if (mb < 0.1) {
    const kb = bytes / 1024;
    return `${kb.toFixed(1)} KB`;
  }
  return `${mb.toFixed(1)} MB`;
};

// Helper to convert polar coordinates to Cartesian coordinates
function polarToCartesian(cx: number, cy: number, radius: number, angleInRadians: number) {
  return {
    x: cx + radius * Math.cos(angleInRadians),
    y: cy + radius * Math.sin(angleInRadians),
  };
}

// Helper to generate a donut slice SVG path
function describeDonutSlice(
  cx: number,
  cy: number,
  rIn: number,
  rOut: number,
  startAngle: number,
  endAngle: number
) {
  const angleDiff = endAngle - startAngle;

  // Full circle case
  if (angleDiff >= 2 * Math.PI - 0.001) {
    return [
      `M ${cx} ${cy - rOut}`,
      `A ${rOut} ${rOut} 0 1 1 ${cx} ${cy + rOut}`,
      `A ${rOut} ${rOut} 0 1 1 ${cx} ${cy - rOut}`,
      `M ${cx} ${cy - rIn}`,
      `A ${rIn} ${rIn} 0 1 0 ${cx} ${cy + rIn}`,
      `A ${rIn} ${rIn} 0 1 0 ${cx} ${cy - rIn}`,
      'Z',
    ].join(' ');
  }

  const p1Out = polarToCartesian(cx, cy, rOut, startAngle);
  const p2Out = polarToCartesian(cx, cy, rOut, endAngle);
  const p2In = polarToCartesian(cx, cy, rIn, endAngle);
  const p1In = polarToCartesian(cx, cy, rIn, startAngle);

  const largeArcFlag = angleDiff > Math.PI ? 1 : 0;

  return [
    `M ${p1Out.x} ${p1Out.y}`,
    `A ${rOut} ${rOut} 0 ${largeArcFlag} 1 ${p2Out.x} ${p2Out.y}`,
    `L ${p2In.x} ${p2In.y}`,
    `A ${rIn} ${rIn} 0 ${largeArcFlag} 0 ${p1In.x} ${p1In.y}`,
    'Z',
  ].join(' ');
}

// Pure SVG Donut Chart with zero clipping, gap spacing, and 100% reliable rendering
const SVGDonutChart: React.FC<{
  data: { id: string; name: string; value: number; color: string }[];
  totalSizeBytes: number;
  hoveredId: string | null;
  setHoveredId: (id: string | null) => void;
  lang: 'id' | 'en';
}> = ({ data, totalSizeBytes, hoveredId, setHoveredId, lang }) => {
  if (data.length === 0) return null;

  const size = 220;
  const cx = 110;
  const cy = 110;
  const normalRIn = 65;
  const normalROut = 90;
  const hoverRIn = 60;
  const hoverROut = 96;

  // Prepare slices data with angles
  const slices = useMemo(() => {
    const gap = data.length > 1 ? 0.03 : 0; // Gap between slices in radians
    const totalGaps = data.length * gap;
    const availableAngle = 2 * Math.PI - totalGaps;

    // If totalSizeBytes is 0, give equal weights so chart still displays slices nicely
    const effectiveTotal = totalSizeBytes > 0 
      ? totalSizeBytes 
      : data.reduce((sum, d) => sum + (d.value || 1), 0);

    let currentAngle = -Math.PI / 2; // Start from top (12 o'clock)

    return data.map((item) => {
      const weight = totalSizeBytes > 0 ? item.value : (item.value || 1);
      const fraction = weight / effectiveTotal;
      const angleSpan = Math.max(0.01, fraction * availableAngle);

      const startAngle = currentAngle + gap / 2;
      const endAngle = startAngle + angleSpan;
      currentAngle = endAngle + gap / 2;

      return {
        ...item,
        fraction,
        startAngle,
        endAngle,
      };
    });
  }, [data, totalSizeBytes]);

  return (
    <div className="relative w-[220px] h-[220px] flex items-center justify-center select-none overflow-visible">
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="overflow-visible"
      >
        {slices.map((slice) => {
          const isHovered = hoveredId === slice.id;
          const rIn = isHovered ? hoverRIn : normalRIn;
          const rOut = isHovered ? hoverROut : normalROut;

          const pathD = describeDonutSlice(cx, cy, rIn, rOut, slice.startAngle, slice.endAngle);

          return (
            <path
              key={slice.id}
              d={pathD}
              fill={slice.color}
              className="cursor-pointer transition-all duration-200"
              style={{
                filter: isHovered ? `drop-shadow(0 0 8px ${slice.color}aa)` : 'none',
                opacity: hoveredId && !isHovered ? 0.35 : 1,
              }}
              onMouseEnter={() => setHoveredId(slice.id)}
              onMouseLeave={() => setHoveredId(null)}
            />
          );
        })}
      </svg>

      {/* Center Display Badge */}
      <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-center px-4">
        {hoveredId ? (() => {
          const item = data.find((d) => d.id === hoveredId);
          if (!item) return null;
          const pct = totalSizeBytes > 0 ? ((item.value / totalSizeBytes) * 100).toFixed(1) : '0';
          return (
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.15 }}
              className="flex flex-col items-center max-w-[120px]"
            >
              <span className="text-[10px] font-bold font-sans text-slate-200 truncate w-full" title={item.name}>
                {item.name}
              </span>
              <span className="text-xs font-mono font-black mt-0.5" style={{ color: item.color }}>
                {formatSize(item.value)}
              </span>
              <span className="text-[9px] font-mono font-bold text-orange-400">
                {pct}%
              </span>
            </motion.div>
          );
        })() : (
          <div className="flex flex-col items-center">
            <HardDrive className="w-5 h-5 text-slate-400" />
            <span className="text-xs font-mono font-black text-slate-200 mt-1">
              {data.length} {lang === 'id' ? 'Komik' : 'Comics'}
            </span>
            <span className="text-[9px] font-mono text-slate-500 font-semibold uppercase tracking-wider">
              {formatSize(totalSizeBytes)}
            </span>
          </div>
        )}
      </div>
    </div>
  );
};

export default function StorageBreakdownModal({ isOpen, onClose, data, lang }: StorageBreakdownModalProps) {
  const [showInfoPopover, setShowInfoPopover] = useState(false);
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const handleSubBackGesture = (e: Event) => {
      if (showInfoPopover) {
        e.preventDefault();
        e.stopImmediatePropagation();
        setShowInfoPopover(false);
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
  }, [isOpen, showInfoPopover, onClose]);

  const totalSizeBytes = useMemo(() => {
    return data.reduce((sum, item) => sum + (item.sizeBytes || 0), 0);
  }, [data]);

  const chartData = useMemo(() => {
    if (data.length === 0) return [];

    // If we have more than 7 items, group the smaller ones into "Others"
    if (data.length > 7) {
      const sorted = [...data].sort((a, b) => (b.sizeBytes || 0) - (a.sizeBytes || 0));
      const topItems = sorted.slice(0, 6);
      const remainingItems = sorted.slice(6);
      const remainingSize = remainingItems.reduce((sum, item) => sum + (item.sizeBytes || 0), 0);

      const result = topItems.map((item, idx) => ({
        id: item.id,
        name: item.title,
        value: item.sizeBytes || 0,
        color: COLORS[idx % COLORS.length],
      }));

      if (remainingItems.length > 0) {
        result.push({
          id: 'others',
          name: lang === 'id' ? 'Komik Lainnya' : 'Other Comics',
          value: remainingSize,
          color: '#6b7280', // gray-500
        });
      }
      return result;
    }

    return data.map((item, idx) => ({
      id: item.id,
      name: item.title,
      value: item.sizeBytes || 0,
      color: COLORS[idx % COLORS.length],
    }));
  }, [data, lang]);

  const textDict = {
    id: {
      title: 'Diagram & Rincian Penyimpanan',
      subTitle: 'Statistik penggunaan memori IndexedDB perangkat lokal Anda.',
      totalStorage: 'Total Penyimpanan Digunakan',
      emptyTitle: 'Penyimpanan Kosong',
      emptyDesc: 'Unggah file .ZIP/CBZ komik atau pasang sampel terlebih dahulu untuk memunculkan grafik rincian memori.',
      comicName: 'Judul Komik / Manhwa',
      size: 'Ukuran',
      percentage: 'Persentase',
      tipsTitle: 'Kapasitas Penyimpanan Perangkat',
      tipsDesc: 'IndexedDB menggunakan penyimpanan lokal perangkat Anda. Anda dapat menyimpan komik secara offline hingga puluhan GB selama kapasitas harddrive/memori ponsel Anda mencukupi.',
    },
    en: {
      title: 'Storage Breakdown & Chart',
      subTitle: 'Usage statistics of your local device IndexedDB memory.',
      totalStorage: 'Total Storage Occupied',
      emptyTitle: 'No Storage Data',
      emptyDesc: 'Upload comic .ZIP/CBZ archives or install a sample first to generate memory usage charts.',
      comicName: 'Comic / Manhwa Title',
      size: 'Size',
      percentage: 'Percentage',
      tipsTitle: 'Device Storage Allocation',
      tipsDesc: 'IndexedDB uses your physical device storage. You can save up to dozens of GBs offline as long as your phone/computer has enough free disk space.',
    },
  };

  const currentText = textDict[lang];

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-[9999] flex items-center justify-center p-4 overflow-y-auto font-sans"
        >
          {/* Backdrop overlay */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            onClick={onClose}
            className="fixed inset-0 bg-black/80 backdrop-blur-sm"
          />

          {/* Modal Container */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 10 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="relative w-full max-w-3xl bg-[#0E0E12] border border-[#22222D] rounded-2xl overflow-hidden shadow-2xl flex flex-col max-h-[92vh] sm:max-h-[90vh] modal-responsive-container font-sans will-change-transform"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#22222D] bg-[#111116] relative">
              <div className="flex items-center gap-3">
                <div className="relative">
                  <div className="p-2 bg-orange-500/10 rounded-lg text-orange-500 flex items-center justify-center">
                    <HardDrive className="w-5 h-5" />
                  </div>
                  {/* Floating Info trigger in the upper left/right of the badge */}
                  <button
                    type="button"
                    onClick={() => setShowInfoPopover(!showInfoPopover)}
                    onMouseEnter={() => setShowInfoPopover(true)}
                    onMouseLeave={() => setShowInfoPopover(false)}
                    className="absolute -top-1 -right-1 w-4.5 h-4.5 bg-orange-500 hover:bg-orange-400 text-[#0E0E12] rounded-full flex items-center justify-center hover:scale-110 active:scale-95 transition-all cursor-pointer shadow-md"
                    title={currentText.tipsTitle}
                  >
                    <Info className="w-3 h-3 stroke-[3]" />
                  </button>

                  {/* Floating popover */}
                  <AnimatePresence>
                    {showInfoPopover && (
                      <motion.div
                        initial={{ opacity: 0, y: 10, scale: 0.95 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 10, scale: 0.95 }}
                        className="absolute left-0 top-11 z-[10000] w-72 bg-[#14141B] border border-orange-500/30 rounded-xl p-4 shadow-2xl pointer-events-none"
                      >
                        <div className="flex gap-2.5">
                          <div className="p-1 bg-orange-500/10 rounded text-orange-400 shrink-0 h-fit">
                            <Info className="w-4 h-4" />
                          </div>
                          <div className="space-y-1">
                            <h4 className="text-[10px] font-bold font-mono uppercase tracking-wider text-orange-400">
                              {currentText.tipsTitle}
                            </h4>
                            <p className="text-[11px] text-slate-300 leading-relaxed font-sans font-normal normal-case">
                              {currentText.tipsDesc}
                            </p>
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
                <div>
                  <h3 className="text-sm font-bold font-display uppercase tracking-widest text-slate-100">
                    {currentText.title}
                  </h3>
                  <p className="text-[10px] text-slate-400 font-sans mt-0.5">
                    {currentText.subTitle}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="p-1.5 rounded-lg bg-[#1B1B22] border border-[#2D2D37] text-slate-400 hover:text-white hover:bg-red-500/10 hover:border-red-500/30 transition-all cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Content Body */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              {data.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 text-center max-w-md mx-auto space-y-4">
                  <div className="w-16 h-16 rounded-full bg-[#16161F] border border-[#2D2D37] flex items-center justify-center text-slate-500">
                    <Inbox className="w-8 h-8" />
                  </div>
                  <div className="space-y-1">
                    <h4 className="text-sm font-bold text-slate-200">{currentText.emptyTitle}</h4>
                    <p className="text-xs text-slate-400 leading-relaxed">{currentText.emptyDesc}</p>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
                  {/* Left Column: SVG Donut Chart */}
                  <div className="md:col-span-5 flex flex-col items-center justify-center bg-[#111116] border border-[#22222D] rounded-xl p-4 min-h-[280px]">
                    <div className="text-center mb-3">
                      <span className="text-[9px] uppercase tracking-widest font-mono text-[#8C8C9A]">
                        {currentText.totalStorage}
                      </span>
                      <h4 className="text-lg font-mono font-black text-orange-500 mt-0.5">
                        {formatSize(totalSizeBytes)}
                      </h4>
                    </div>

                    <div className="w-full flex items-center justify-center relative my-2 overflow-visible">
                      <SVGDonutChart
                        data={chartData}
                        totalSizeBytes={totalSizeBytes}
                        hoveredId={hoveredId}
                        setHoveredId={setHoveredId}
                        lang={lang}
                      />
                    </div>
                  </div>

                  {/* Right Column: Detailed List */}
                  <div className="md:col-span-7 flex flex-col justify-between">
                    <div className="space-y-2.5 max-h-[300px] overflow-y-auto pr-1">
                      {data.map((item, idx) => {
                        const size = item.sizeBytes || 0;
                        const pct = totalSizeBytes > 0 ? ((size / totalSizeBytes) * 100).toFixed(1) : '0';
                        const color = COLORS[idx % COLORS.length];
                        const isHovered = hoveredId === item.id;

                        return (
                          <div
                            key={item.id}
                            onMouseEnter={() => setHoveredId(item.id)}
                            onMouseLeave={() => setHoveredId(null)}
                            className={`flex items-center justify-between p-2.5 rounded-lg border transition-all cursor-pointer ${
                              isHovered
                                ? 'bg-[#1A1A22] border-orange-500/50 shadow-md'
                                : 'bg-[#111116]/80 border-[#22222D] hover:border-slate-600'
                            }`}
                          >
                            <div className="flex items-center gap-3 min-w-0 flex-1">
                              {/* Color Dot indicator */}
                              <span
                                className="w-3 h-3 rounded-full shrink-0 border border-black/20 shadow-sm transition-transform duration-200"
                                style={{
                                  backgroundColor: color,
                                  transform: isHovered ? 'scale(1.25)' : 'scale(1)',
                                }}
                              />
                              <div className="min-w-0 flex-1">
                                <h5 className="text-[11px] font-bold text-slate-200 truncate" title={item.title}>
                                  {item.title}
                                </h5>
                                <span className="text-[9px] font-mono text-slate-500">
                                  ID: {item.id}
                                </span>
                              </div>
                            </div>

                            <div className="text-right shrink-0 ml-4 font-mono">
                              <div className="text-xs font-bold text-slate-200">
                                {formatSize(size)}
                              </div>
                              <div className="text-[9px] text-orange-400 font-bold mt-0.5">
                                {pct}%
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
