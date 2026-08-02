/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Settings, Trash2, X } from '../../../components/Icon';
import { translations, Language } from '../../../lib/translations';

interface SmartPanelProps {
  isSmartPanelOpen: boolean;
  setIsSmartPanelOpen: (open: boolean) => void;
  isDraggingDock: boolean;
  dockDragPos: { x: number; y: number } | null;
  dockTop: number;
  dockSide: 'left' | 'right';
  handleDockPointerDown: (e: React.PointerEvent) => void;
  resetDockIdleTimer: () => void;
  isDockIdle: boolean;
  themeAccentHex: string;
  currentLang: Language;
  handleOpenStyler: () => void;
  setIsRecycleBinOpen: (open: boolean) => void;
  recycledManhwasCount: number;
}

export function SmartPanel({
  isSmartPanelOpen,
  setIsSmartPanelOpen,
  isDraggingDock,
  dockDragPos,
  dockTop,
  dockSide,
  handleDockPointerDown,
  resetDockIdleTimer,
  isDockIdle,
  themeAccentHex,
  currentLang,
  handleOpenStyler,
  setIsRecycleBinOpen,
  recycledManhwasCount,
}: SmartPanelProps) {
  return (
    <>
      {/* Outside Backdrop Overlay when Smart Panel is Expanded */}
      <AnimatePresence>
        {isSmartPanelOpen && !isDraggingDock && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setIsSmartPanelOpen(false)}
            className="fixed inset-0 z-40 bg-black/40 backdrop-blur-[2px]"
          />
        )}
      </AnimatePresence>

      {/* Floating Smart Panel Container */}
      <motion.div
        layout
        style={
          isDraggingDock && dockDragPos
            ? {
                position: 'fixed',
                left: `${dockDragPos.x}px`,
                top: `${dockDragPos.y}px`,
                right: 'auto',
                zIndex: 50,
              }
            : {
                position: 'fixed',
                top: `${dockTop}px`,
                left: dockSide === 'left' ? (isSmartPanelOpen ? '12px' : '0px') : 'auto',
                right: dockSide === 'right' ? (isSmartPanelOpen ? '12px' : '0px') : 'auto',
                zIndex: 50,
              }
        }
        transition={
          isDraggingDock 
            ? { duration: 0 } 
            : { type: 'spring', bounce: 0.2, duration: 0.6 }
        }
        className="select-none touch-none"
      >
        <AnimatePresence mode="wait">
          {!isSmartPanelOpen || isDraggingDock ? (
            /* COLLAPSED SMART PANEL EDGE TAB / HANDLE BAR */
            <motion.div
              key="dock-tab"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              transition={{ duration: 0.15 }}
              onPointerDown={handleDockPointerDown}
              onPointerEnter={resetDockIdleTimer}
              onPointerMove={resetDockIdleTimer}
              className={`flex items-center gap-1.5 py-3 px-1.5 bg-[#1C1D1F]/90 hover:bg-[#252629] backdrop-blur-xl border border-zinc-700/80 shadow-2xl transition-all duration-500 ease-in-out cursor-grab active:cursor-grabbing text-white group ${
                isDraggingDock
                  ? 'rounded-2xl shadow-black/40 scale-105 border-zinc-500 ring-2 ring-zinc-500/50 opacity-100'
                  : isDockIdle
                  ? dockSide === 'left'
                    ? 'rounded-r-2xl border-l-0 opacity-30 -translate-x-2.5 hover:opacity-100 hover:translate-x-0 hover:pr-3 ring-1 ring-zinc-600/40'
                    : 'rounded-l-2xl border-r-0 opacity-30 translate-x-2.5 hover:opacity-100 hover:translate-x-0 hover:pl-3 ring-1 ring-zinc-600/40'
                  : dockSide === 'left'
                  ? 'rounded-r-2xl border-l-0 opacity-100 hover:pr-3'
                  : 'rounded-l-2xl border-r-0 opacity-100 hover:pl-3'
              }`}
              title={translations[currentLang].smartPanelTitle}
            >
              <div className="relative w-3.5 group-hover:w-6 h-7 overflow-hidden flex items-center justify-center my-0.5 transition-all duration-300">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  style={{ color: themeAccentHex }}
                  className={`w-6 h-6 shrink-0 opacity-80 group-hover:opacity-100 group-hover:rotate-90 transition-all duration-500 ease-out absolute ${
                    dockSide === 'left' ? '-left-3 group-hover:left-0' : '-right-3 group-hover:right-0'
                  }`}
                >
                  <path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z" />
                  <circle cx="12" cy="12" r="3" />
                </svg>
              </div>
            </motion.div>
          ) : (
            /* EXPANDED INFINIX SMART PANEL CARD */
            <motion.div
              key="dock-expanded"
              initial={{ opacity: 0, scale: 0.92, x: dockSide === 'left' ? -20 : 20 }}
              animate={{ opacity: 1, scale: 1, x: 0 }}
              exit={{ opacity: 0, scale: 0.92, x: dockSide === 'left' ? -20 : 20 }}
              transition={{ type: 'spring', damping: 25, stiffness: 300 }}
              className="w-64 md:w-72 bg-[#18181B]/95 backdrop-blur-2xl border border-zinc-700/80 rounded-2xl shadow-2xl shadow-black/80 overflow-hidden flex flex-col font-sans"
            >
              {/* Smart Panel Header */}
              <div className="flex items-center justify-between px-4 py-3 bg-zinc-900/80 border-b border-zinc-800">
                <div
                  onPointerDown={handleDockPointerDown}
                  className="flex items-center gap-2 cursor-grab active:cursor-grabbing group flex-1"
                  title={translations[currentLang].dragToMove}
                >
                  <div>
                    <h3 className="text-xs font-bold uppercase tracking-wider text-white flex items-center gap-1.5">
                      {translations[currentLang].smartPanelTitle}
                    </h3>
                    <p className="text-[10px] text-zinc-400">
                      {translations[currentLang].smartPanelSubtitle}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setIsSmartPanelOpen(false)}
                  className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors cursor-pointer"
                  aria-label="Close Smart Panel"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

            {/* Smart Panel Quick Actions List */}
            <div className="p-2 flex flex-col gap-1">
              {/* 1. App Settings / Appearance Customizer */}
              <button
                type="button"
                id="app-settings-trigger"
                onClick={() => {
                  handleOpenStyler();
                  setIsSmartPanelOpen(false);
                }}
                className="flex items-center gap-3 w-full px-3 py-2.5 rounded-xl hover:bg-zinc-800/80 text-zinc-200 hover:text-white transition-all group cursor-pointer text-left"
              >
                <div className="p-2 rounded-lg bg-orange-500/10 group-hover:bg-orange-500/20 text-orange-400 border border-orange-500/20 group-hover:border-orange-500/40 transition-all">
                  <Settings className="w-4 h-4 group-hover:rotate-45 transition-transform duration-300" />
                </div>
                <div className="flex-1">
                  <span className="text-xs font-medium block">
                    {translations[currentLang].customizeAppearance}
                  </span>
                  <span className="text-[10px] text-zinc-400 block">
                    {translations[currentLang].appSettingsTitle}
                  </span>
                </div>
              </button>

              {/* 2. Recycle Bin */}
              <button
                type="button"
                id="recycle-bin-trigger"
                onClick={() => {
                  setIsRecycleBinOpen(true);
                  setIsSmartPanelOpen(false);
                }}
                className="flex items-center gap-3 w-full px-3 py-2.5 rounded-xl hover:bg-zinc-800/80 text-zinc-200 hover:text-white transition-all group cursor-pointer text-left"
              >
                <div className="p-2 rounded-lg bg-rose-500/10 group-hover:bg-rose-500/20 text-rose-400 border border-rose-500/20 group-hover:border-rose-500/40 transition-all">
                  <Trash2 className="w-4 h-4 group-hover:scale-110 transition-transform" />
                </div>
                <div className="flex-1 flex items-center justify-between">
                  <div>
                    <span className="text-xs font-medium block">
                      {translations[currentLang].recycleBinTitle}
                    </span>
                    <span className="text-[10px] text-zinc-400 block">
                      {translations[currentLang].recycleBinSubtitle}
                    </span>
                  </div>
                  {recycledManhwasCount > 0 && (
                    <span className="px-2 py-0.5 rounded-full bg-rose-600 text-white font-mono text-[10px] font-bold shadow-md">
                      {recycledManhwasCount}
                    </span>
                  )}
                </div>
              </button>
            </div>

            {/* Smart Panel Footer Tip */}
            <div
              onPointerDown={handleDockPointerDown}
              className="px-3 py-2 bg-zinc-900/90 border-t border-zinc-800 flex items-center justify-center gap-1.5 text-[10px] text-zinc-400 cursor-grab active:cursor-grabbing hover:text-orange-400 transition-colors"
            >
              <span className="pl-0">{translations[currentLang].dragToMove}</span>
            </div>
          </motion.div>
        )}
        </AnimatePresence>
      </motion.div>
    </>
  );
}
