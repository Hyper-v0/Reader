/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { motion } from 'motion/react';
import { Sliders, ZoomOut, ZoomIn, Moon, Sun, Play, Pause, Minimize, Maximize } from '../../../components/Icon';
import { translations } from '../../../lib/translations';
import { ReaderSettings } from '../../../types';

interface ReaderSettingsDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  currentLang: 'id' | 'en';
  settings: ReaderSettings;
  setSettings: React.Dispatch<React.SetStateAction<ReaderSettings>> | ((updater: (prev: ReaderSettings) => ReaderSettings) => void);
  toggleFullscreen: () => void;
  isFullscreen: boolean;
  isVirtualFullscreen: boolean;
}

export const ReaderSettingsDrawer: React.FC<ReaderSettingsDrawerProps> = ({
  isOpen,
  onClose,
  currentLang,
  settings,
  setSettings,
  toggleFullscreen,
  isFullscreen,
  isVirtualFullscreen,
}) => {
  if (!isOpen) return null;

  const updateSetting = <K extends keyof ReaderSettings>(key: K, value: ReaderSettings[K]) => {
    (setSettings as any)((prev: ReaderSettings) => ({
      ...prev,
      [key]: value,
    }));
  };

  const handleResetSettings = () => {
    (setSettings as any)(() => ({
      readingMode: 'vertical',
      zoomWidth: 70,
      brightness: 100,
      gapSize: 'none',
      reverseDirection: false,
      backgroundColor: 'dark',
      autoscrollSpeed: 0,
      keepScreenAwake: false,
    }));
  };

  return (
    <>
      {/* Backdrop click dismisser */}
      <div 
        id="reader-settings-backdrop"
        onClick={onClose} 
        className="fixed inset-0 z-40 bg-black/50" 
      />

      {/* Sidebar drawer content */}
      <motion.div 
        id="reader-settings-drawer"
        initial={{ x: '100%' }}
        animate={{ x: 0 }}
        exit={{ x: '100%' }}
        transition={{ type: 'spring', damping: 26 }}
        className="fixed right-0 top-0 bottom-0 w-full xs:w-80 sm:w-80 z-50 bg-[#1E1F20]/95 backdrop-blur-sm border-l border-zinc-850 text-zinc-100 p-4 sm:p-5 flex flex-col justify-between shadow-2xl overflow-y-auto font-sans"
      >
        <div className="space-y-5">
          <div className="flex justify-between items-center pb-3 border-b border-zinc-800/80">
            <h3 className="font-bold text-xs uppercase tracking-wider flex items-center gap-1.5 text-orange-500">
              <Sliders className="w-4 h-4" /> {currentLang === 'id' ? 'PENGATURAN BACA' : 'READER SETTINGS'}
            </h3>
            <button 
              id="reader-settings-close"
              onClick={onClose} 
              className="px-3.5 py-1.5 text-[10px] uppercase font-bold bg-zinc-800 hover:bg-zinc-700 rounded-full text-zinc-300 hover:text-white cursor-pointer border border-zinc-750 transition-all flex items-center justify-center shadow-sm"
            >
              {currentLang === 'id' ? 'TUTUP' : 'CLOSE'}
            </button>
          </div>

          {/* READING MODE TOGGLE */}
          <div className="space-y-2">
            <label className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider block font-sans">
              {currentLang === 'id' ? 'Mode Tampilan Komik' : 'Comic Display Mode'}
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                id="mode-vertical-btn"
                onClick={() => updateSetting('readingMode', 'vertical')}
                className={`py-2 px-3 rounded-full text-[10px] font-bold uppercase tracking-wider border transition-all duration-200 cursor-pointer text-center shadow-sm ${
                  settings.readingMode === 'vertical'
                    ? 'bg-orange-600 border-orange-500 text-white font-black'
                    : 'bg-zinc-800 border-zinc-750 hover:bg-zinc-750 text-zinc-400 hover:text-zinc-200'
                }`}
              >
                {currentLang === 'id' ? 'GULIR (WEBTOON)' : 'SCROLL (WEBTOON)'}
              </button>
              <button
                id="mode-single-btn"
                onClick={() => updateSetting('readingMode', 'single')}
                className={`py-2 px-3 rounded-full text-[10px] font-bold uppercase tracking-wider border transition-all duration-200 cursor-pointer text-center shadow-sm ${
                  settings.readingMode === 'single'
                    ? 'bg-orange-600 border-orange-500 text-white font-black'
                    : 'bg-zinc-800 border-zinc-750 hover:bg-zinc-750 text-zinc-400 hover:text-zinc-200'
                }`}
              >
                {currentLang === 'id' ? 'BUKU HALAMAN' : 'PAGE BOOK'}
              </button>
            </div>
          </div>

          {/* ZOOM WIDTH RANGE SLIDER */}
          <div className="space-y-2">
            <div className="flex justify-between items-center text-[10px] text-zinc-400 font-bold uppercase tracking-wider font-sans">
              <span>{currentLang === 'id' ? 'Lebar Tampilan (Zoom)' : 'Zoom Display Width'}</span>
              <span className="text-orange-500 font-bold font-mono">{settings.zoomWidth}%</span>
            </div>
            <div className="flex items-center gap-3 bg-[#0F1011] p-3 rounded-2xl border border-zinc-800">
              <ZoomOut className="w-4 h-4 text-zinc-500" />
              <input 
                type="range" 
                min="30" 
                max="100" 
                step="5"
                value={settings.zoomWidth} 
                onChange={(e) => updateSetting('zoomWidth', parseInt(e.target.value))}
                className="flex-1 accent-orange-500 h-1 bg-zinc-800 rounded-full cursor-pointer appearance-none hover:bg-zinc-700 transition-colors" 
              />
              <ZoomIn className="w-4 h-4 text-zinc-500" />
            </div>
          </div>

          {/* BRIGHTNESS BACKDROP OVERLAY */}
          <div className="space-y-2">
            <div className="flex justify-between items-center text-[10px] text-zinc-400 font-bold uppercase tracking-wider font-sans">
              <span>{currentLang === 'id' ? 'Kecerahan Layar' : 'Screen Brightness'}</span>
              <span className="text-amber-500 font-bold font-mono">{settings.brightness}%</span>
            </div>
            <div className="flex items-center gap-3 bg-[#0F1011] p-3 rounded-2xl border border-zinc-800">
              <Moon className="w-4 h-4 text-zinc-500" />
              <input 
                type="range" 
                min="30" 
                max="100" 
                step="5"
                value={settings.brightness} 
                onChange={(e) => updateSetting('brightness', parseInt(e.target.value))}
                className="flex-1 accent-amber-500 h-1 bg-zinc-800 rounded-full cursor-pointer appearance-none hover:bg-zinc-700 transition-colors" 
              />
              <Sun className="w-4 h-4 text-zinc-500" />
            </div>
          </div>

          {/* AUTO-SCROLL SLIDER (VERTICAL MODE ONLY) */}
          {settings.readingMode === 'vertical' && (
            <div className="p-4 bg-[#0F1011] border border-zinc-800 rounded-2xl space-y-3">
              <div className="flex justify-between items-center text-[10px] text-zinc-400 font-bold uppercase tracking-wider font-sans">
                <span className="flex items-center gap-1.5 text-orange-500 font-bold">
                  <Play className="w-3.5 h-3.5 fill-orange-500 text-orange-500" /> {currentLang === 'id' ? 'SCROLL OTOMATIS' : 'AUTO SCROLL'}
                </span>
                <span className="text-orange-400 font-bold font-mono">{settings.autoscrollSpeed > 0 ? `${settings.autoscrollSpeed}x` : (currentLang === 'id' ? 'MATI' : 'OFF')}</span>
              </div>

              <div className="flex items-center gap-3">
                <Pause className="w-3.5 h-3.5 text-zinc-500" />
                <input 
                  type="range" 
                  min="0" 
                  max="10" 
                  step="1"
                  value={settings.autoscrollSpeed} 
                  onChange={(e) => updateSetting('autoscrollSpeed', parseInt(e.target.value))}
                  className="flex-1 accent-orange-500 h-1 bg-zinc-800 rounded-full cursor-pointer appearance-none hover:bg-zinc-700 transition-colors" 
                />
                <Play className="w-3.5 h-3.5 text-zinc-500" />
              </div>

              <p className="text-[9px] text-zinc-500 leading-normal uppercase font-sans font-semibold">
                {currentLang === 'id' ? 'Atur ke 0 untuk mematikan mode hands-free.' : 'Set to 0 to disable hands-free mode.'}
              </p>
            </div>
          )}

          {/* CANVAS BACKDROP THEMES BOX */}
          <div className="space-y-2">
            <label className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider block font-sans">
              {currentLang === 'id' ? 'Warna Latar Belakang' : 'Background Theme'}
            </label>
            <div className="grid grid-cols-4 gap-1.5">
              {(['dark', 'black', 'cream', 'light'] as const).map((theme) => {
                const labels = { dark: 'Slate', black: 'Ink', cream: 'Krem', light: 'Terang' };
                const colors = { dark: 'bg-[#0f172a]', black: 'bg-black', cream: 'bg-[#f8f5eb]', light: 'bg-white' };
                return (
                  <button
                    key={theme}
                    onClick={() => updateSetting('backgroundColor', theme)}
                    aria-label={`Theme ${theme}`}
                    className={`p-1.5 border rounded-2xl flex flex-col items-center justify-center cursor-pointer transition-all ${
                      settings.backgroundColor === theme 
                        ? 'border-orange-500 bg-zinc-800 shadow-sm' 
                        : 'border-zinc-800 bg-[#0F1011] hover:bg-zinc-800/50'
                    }`}
                  >
                    <div className={`w-5 h-5 rounded-lg ${colors[theme]} border border-zinc-800`} />
                    <span className="text-[9px] mt-1.5 font-sans font-semibold uppercase text-zinc-400">{labels[theme]}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* GAP SIZE CONTROLLERS (VERTICAL MODE ONLY) */}
          {settings.readingMode === 'vertical' && (
            <div className="space-y-2">
              <label className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider block font-sans">
                {currentLang === 'id' ? 'Jarak Antar Halaman' : 'Page Gap Spacing'}
              </label>
              <div className="grid grid-cols-4 gap-1">
                {(['none', 'sm', 'md', 'lg'] as const).map((gap) => (
                  <button
                    key={gap}
                    onClick={() => updateSetting('gapSize', gap)}
                    className={`py-1.5 rounded-full text-[10px] font-bold uppercase transition-all cursor-pointer border ${
                      settings.gapSize === gap 
                        ? 'bg-orange-600 border-orange-500 text-white shadow-sm' 
                        : 'bg-zinc-800 border-zinc-750 hover:bg-zinc-750 text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    {gap === 'none' ? '0' : gap}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* REVERSE LAYOUT (SINGLE BUKU PAGE ONLY) */}
          {settings.readingMode === 'single' && (
            <div className="flex items-center justify-between p-3 bg-[#0F1011] border border-zinc-800 rounded-2xl">
              <span className="text-[10px] text-zinc-300 font-bold uppercase tracking-wider font-sans">
                {currentLang === 'id' ? 'Kanan-ke-Kiri (Manga)' : 'Right-to-Left (Manga)'}
              </span>
              <button
                id="reverse-direction-btn"
                onClick={() => updateSetting('reverseDirection', !settings.reverseDirection)}
                className={`w-9 h-5 flex items-center rounded-full p-0.5 cursor-pointer transition-colors duration-300 ${
                  settings.reverseDirection ? 'bg-orange-600' : 'bg-zinc-800'
                }`}
              >
                <div className={`bg-white w-3.5 h-3.5 rounded-full shadow transform duration-300 ${
                  settings.reverseDirection ? 'translate-x-4' : 'translate-x-0'
                }`} />
              </button>
            </div>
          )}

          {/* FULLSCREEN MODE TOGGLE */}
          <div className="flex items-center justify-between p-3 bg-[#0F1011] border border-zinc-800 rounded-2xl">
            <div className="flex flex-col">
              <span className="text-[10px] text-zinc-300 font-bold uppercase tracking-wider font-sans">
                {currentLang === 'id' ? 'Layar Penuh (Fullscreen)' : 'Immersive Fullscreen'}
              </span>
              <span className="text-[8px] text-zinc-500 uppercase tracking-wider mt-0.5 font-semibold">
                {currentLang === 'id' ? 'Mode Membaca Imersif' : 'Immersive Reading Mode'}
              </span>
            </div>
            <button
              id="fullscreen-toggle-btn"
              onClick={toggleFullscreen}
              className={`p-1.5 px-3 rounded-full text-[10px] font-bold uppercase tracking-wider border transition-all duration-200 cursor-pointer flex items-center gap-1.5 shadow-sm ${
                isFullscreen || isVirtualFullscreen
                  ? 'bg-amber-600 border-amber-500 text-white font-black'
                  : 'bg-zinc-800 border-zinc-750 hover:bg-zinc-750 text-zinc-400 hover:text-zinc-200'
              }`}
            >
              {isFullscreen || isVirtualFullscreen ? <Minimize className="w-3.5 h-3.5" /> : <Maximize className="w-3.5 h-3.5" />}
              <span>{isFullscreen || isVirtualFullscreen ? (currentLang === 'id' ? 'AKTIF' : 'ACTIVE') : (currentLang === 'id' ? 'MATI' : 'OFF')}</span>
            </button>
          </div>

          {/* KEEP SCREEN AWAKE TOGGLE */}
          <div className="flex items-center justify-between p-3 bg-[#0F1011] border border-zinc-800 rounded-2xl">
            <div className="flex flex-col pr-2">
              <span className="text-[10px] text-zinc-300 font-bold uppercase tracking-wider font-sans">
                {translations[currentLang].keepScreenAwake}
              </span>
              <span className="text-[8px] text-zinc-500 uppercase tracking-wider mt-0.5 font-semibold">
                {translations[currentLang].keepScreenAwakeDesc}
              </span>
            </div>
            <button
              id="keep-awake-toggle-btn"
              onClick={() => updateSetting('keepScreenAwake', !settings.keepScreenAwake)}
              className={`w-9 h-5 flex items-center rounded-full p-0.5 cursor-pointer transition-colors duration-300 flex-shrink-0 ${
                settings.keepScreenAwake ? 'bg-orange-600' : 'bg-zinc-800'
              }`}
            >
              <div className={`bg-white w-3.5 h-3.5 rounded-full shadow transform duration-300 ${
                settings.keepScreenAwake ? 'translate-x-4' : 'translate-x-0'
              }`} />
            </button>
          </div>

        </div>

        {/* Reset layout variables panel footer */}
        <div className="pt-4 border-t border-zinc-800/80 space-y-2">
          <button
            id="reset-settings-btn"
            onClick={handleResetSettings}
            className="w-full text-center py-2.5 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 hover:text-white border border-zinc-750 rounded-full text-xs font-bold uppercase tracking-wider cursor-pointer transition-all shadow-sm"
          >
            {currentLang === 'id' ? 'Kembalikan Pengaturan Dasar' : 'Reset Default Settings'}
          </button>
        </div>
      </motion.div>
    </>
  );
};
