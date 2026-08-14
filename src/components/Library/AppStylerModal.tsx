/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Palette, Globe, Save, RefreshCw, Sliders, Check, Terminal, Bug } from '../Icon';
import { translations, Language } from '../../lib/translations';
import { resolveColorToHex, isDarkColor, getGradientFromBase } from '../../utils/colorUtils';
import { LogViewerModal } from '../Developer/LogViewerModal';
import { logger } from '../../services/loggerService';
import { safeLocalStorage } from '../../utils/storage';

interface AppStylerModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentLang: Language;
  onLangChange: (lang: Language) => void;
  currentTheme: string;
  onThemeChange?: (themeName: string, saveToStorage?: boolean) => void;
  currentBgColor: string;
  onBgColorChange?: (bgColor: string, saveToStorage?: boolean) => void;
  currentFontColor: string;
  onFontColorChange?: (fontColor: string, saveToStorage?: boolean) => void;
}

const THEMES = [
  { id: 'google-blue', label: 'Google Blue', color: '#4285F4' },
  { id: 'google-red', label: 'Google Red', color: '#EA4335' },
  { id: 'google-yellow', label: 'Google Yellow', color: '#FBBC05' },
  { id: 'google-green', label: 'Google Green', color: '#34A853' },
  { id: 'google-slate', label: 'Google Slate Blue', color: '#1A73E8' },
  { id: 'google-charcoal', label: 'Google Charcoal', color: '#3C4043' },
  // Gradients
  { id: 'gradient-google', label: 'Google Grad', color: '#4285F4', gradient: 'linear-gradient(135deg, #4285F4, #EA4335, #FBBC05, #34A853)' },
  { id: 'gradient-sunset', label: 'Sunset Glow', color: '#f97316', gradient: 'linear-gradient(135deg, #f97316, #ec4899)' },
  { id: 'gradient-cyber', label: 'Cyber Neon', color: '#06b6d4', gradient: 'linear-gradient(135deg, #06b6d4, #a855f7)' },
  { id: 'gradient-ocean', label: 'Ocean Pearl', color: '#3b82f6', gradient: 'linear-gradient(135deg, #3b82f6, #10b981)' },
  { id: 'gradient-aurora', label: 'Aurora Green', color: '#10b981', gradient: 'linear-gradient(135deg, #10b981, #f59e0b)' },
];


interface UIThemePreset {
  id: string;
  labelId: string;
  labelEn: string;
  isDark: boolean;
  theme: string;       // Accent/Button
  bgColor: string;     // Background
  fontColor: string;   // Font
}

const UI_PRESETS: UIThemePreset[] = [
  {
    id: 'google-dark',
    labelId: 'Google Gelap (Default)',
    labelEn: 'Google Dark (Default)',
    isDark: true,
    theme: 'google-blue',
    bgColor: '#0A0A0C',
    fontColor: 'auto',
  },
  {
    id: 'cosmic-purple',
    labelId: 'Cosmic Violet (Gelap)',
    labelEn: 'Cosmic Violet (Dark)',
    isDark: true,
    theme: 'gradient-cyber',
    bgColor: '#07050F',
    fontColor: 'gradient-violet',
  },
  {
    id: 'sunset-amber',
    labelId: 'Sunset Glow (Gelap)',
    labelEn: 'Sunset Glow (Dark)',
    isDark: true,
    theme: 'gradient-sunset',
    bgColor: '#120E0A',
    fontColor: 'gradient-gold',
  },
];

export function AppStylerModal({
  isOpen,
  onClose,
  currentLang,
  onLangChange,
  currentTheme,
  onThemeChange,
  currentBgColor,
  onBgColorChange,
  currentFontColor,
  onFontColorChange
}: AppStylerModalProps) {
  const [originalTheme, setOriginalTheme] = useState(currentTheme);
  const [draftTheme, setDraftTheme] = useState(currentTheme);
  const [draftLang, setDraftLang] = useState<Language>(currentLang);

  const [originalBgColor, setOriginalBgColor] = useState(currentBgColor);
  const [draftBgColor, setDraftBgColor] = useState(currentBgColor);

  const [originalFontColor, setOriginalFontColor] = useState(currentFontColor);
  const [draftFontColor, setDraftFontColor] = useState(currentFontColor);

  // Developer Log Viewer States
  const [isLogViewerOpen, setIsLogViewerOpen] = useState(false);
  const [devTapCount, setDevTapCount] = useState(0);
  const [devUnlockToast, setDevUnlockToast] = useState<string | null>(null);
  const devTapTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const [isDevUnlocked, setIsDevUnlocked] = useState<boolean>(() => {
    return safeLocalStorage.getItem('manhwa-reader-dev-mode') === 'true';
  });

  useEffect(() => {
    if (!isOpen) return;
    const handleSubBackGesture = (e: Event) => {
      if (isLogViewerOpen) {
        e.preventDefault();
        e.stopImmediatePropagation();
        setIsLogViewerOpen(false);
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
  }, [isOpen, isLogViewerOpen, onClose]);

  const handleBuildTap = () => {
    if (devTapTimeoutRef.current) {
      clearTimeout(devTapTimeoutRef.current);
    }
    
    // Auto-reset tap count after 3 seconds of inactivity
    devTapTimeoutRef.current = setTimeout(() => {
      setDevTapCount(0);
    }, 3000);

    const nextCount = devTapCount + 1;
    setDevTapCount(nextCount);

    if (nextCount >= 7) {
      setDevTapCount(0);
      if (!isDevUnlocked) {
        // Unlock Developer Mode
        setIsDevUnlocked(true);
        logger.setDevMode(true);
        const msg = draftLang === 'id' ? 'Mode Pengembang Diaktifkan! 🚀' : 'Developer Mode Enabled! 🚀';
        setDevUnlockToast(msg);
        setTimeout(() => setDevUnlockToast(null), 3000);
        logger.info('Settings', 'handleBuildTap', 'Developer Mode unlocked by 7-tap gesture');
      } else {
        // Hide/Disable Developer Mode
        setIsDevUnlocked(false);
        logger.setDevMode(false);
        setIsLogViewerOpen(false);
        const msg = draftLang === 'id' ? 'Opsi Pengembang Disembunyikan! 🔒' : 'Developer Options Hidden! 🔒';
        setDevUnlockToast(msg);
        setTimeout(() => setDevUnlockToast(null), 3000);
        logger.info('Settings', 'handleBuildTap', 'Developer Mode hidden and disabled by 7-tap gesture');
      }
    } else if (nextCount >= 3 && nextCount < 7) {
      const remaining = 7 - nextCount;
      const msg = !isDevUnlocked
        ? (draftLang === 'id' 
            ? `Tekan ${remaining} kali lagi untuk membuka Mode Pengembang` 
            : `Tap ${remaining} more times to unlock Developer Mode`)
        : (draftLang === 'id'
            ? `Tekan ${remaining} kali lagi untuk menyembunyikan Mode Pengembang`
            : `Tap ${remaining} more times to hide Developer Mode`);
      setDevUnlockToast(msg);
      setTimeout(() => setDevUnlockToast(null), 2000);
    }
  };

  // Sync with parent props when modal opens
  useEffect(() => {
    if (isOpen) {
      setDraftTheme(currentTheme);
      setOriginalTheme(currentTheme);
      setDraftLang(currentLang);
      setDraftBgColor(currentBgColor);
      setOriginalBgColor(currentBgColor);
      setDraftFontColor(currentFontColor);
      setOriginalFontColor(currentFontColor);
    }
  }, [isOpen, currentTheme, currentLang, currentBgColor, currentFontColor]);

  const accent = useMemo(() => {
    const hex = resolveColorToHex(draftTheme);
    const chosenTheme = THEMES.find(t => t.id === draftTheme);
    const gradient = chosenTheme?.gradient || hex;
    let r = 234, g = 88, b = 12;
    if (hex.startsWith('#')) {
      const cleanHex = hex.replace('#', '');
      if (cleanHex.length === 3) {
        r = parseInt(cleanHex[0] + cleanHex[0], 16);
        g = parseInt(cleanHex[1] + cleanHex[1], 16);
        b = parseInt(cleanHex[2] + cleanHex[2], 16);
      } else if (cleanHex.length === 6) {
        r = parseInt(cleanHex.substring(0, 2), 16);
        g = parseInt(cleanHex.substring(2, 4), 16);
        b = parseInt(cleanHex.substring(4, 6), 16);
      }
    }
    return {
      main: hex,
      gradient: gradient,
      bgSoft: `rgba(${r}, ${g}, ${b}, 0.08)`,
      bgSoft2: `rgba(${r}, ${g}, ${b}, 0.15)`,
      borderSoft: `rgba(${r}, ${g}, ${b}, 0.2)`,
      borderSoft2: `rgba(${r}, ${g}, ${b}, 0.4)`,
      glow: `rgba(${r}, ${g}, ${b}, 0.25)`
    };
  }, [draftTheme]);

  const isDarkBg = useMemo(() => {
    return isDarkColor(resolveColorToHex(draftBgColor));
  }, [draftBgColor]);

  // Live preview effects
  useEffect(() => {
    if (isOpen) {
      onThemeChange?.(draftTheme, false);
    }
  }, [draftTheme, isOpen, onThemeChange]);

  useEffect(() => {
    if (isOpen) {
      onBgColorChange?.(draftBgColor, false);
    }
  }, [draftBgColor, isOpen, onBgColorChange]);

  useEffect(() => {
    if (isOpen) {
      onFontColorChange?.(draftFontColor, false);
    }
  }, [draftFontColor, isOpen, onFontColorChange]);

  const handleCancelSettings = () => {
    onThemeChange?.(originalTheme, false);
    onBgColorChange?.(originalBgColor, false);
    onFontColorChange?.(originalFontColor, false);
    onClose();
  };

  const handleSaveSettings = () => {
    onThemeChange?.(draftTheme, true);
    onBgColorChange?.(draftBgColor, true);
    onFontColorChange?.(draftFontColor, true);
    onLangChange?.(draftLang);
    onClose();
  };

  const handleResetToDefaults = () => {
    setDraftTheme('google-blue');
    setDraftBgColor('#0A0A0C');
    setDraftFontColor('auto');
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-50 flex items-center justify-end p-0 sm:p-4 overflow-hidden font-sans"
        >
          {/* Backdrop blur overlay */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            onClick={handleCancelSettings}
            className="absolute inset-0 bg-[#060608]/85 backdrop-blur-md"
          />
          
          {/* Drawer/Slide-over Panel */}
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            style={{
              '--theme-main': accent.main,
              '--theme-gradient': accent.gradient,
              '--theme-bg-soft': accent.bgSoft,
              '--theme-bg-soft2': accent.bgSoft2,
              '--theme-border-soft': accent.borderSoft,
              '--theme-border-soft2': accent.borderSoft2,
              '--theme-glow': accent.glow,
            } as React.CSSProperties}
            className={`border-l border-[#22222A] sm:border sm:rounded-xl w-full max-w-sm h-full sm:h-auto sm:max-h-[92vh] modal-responsive-container overflow-hidden shadow-2xl relative z-10 flex flex-col will-change-transform ${isDarkBg ? 'bg-[#0E0E12] text-slate-100' : 'bg-white text-zinc-800'}`}
          >
        <div className={`p-5 border-b border-[#22222A] flex items-center justify-between z-20 shrink-0 ${isDarkBg ? 'bg-[#0E0E12]' : 'bg-white'}`}>
          <div className="flex items-center gap-2">
            <div className="p-2 bg-[var(--theme-bg-soft)] rounded text-[var(--theme-main)] border border-[var(--theme-border-soft)]">
              <Palette className="w-4 h-4 animate-pulse" />
            </div>
            <div>
              <h4 className={`text-xs font-bold font-mono uppercase tracking-widest ${isDarkBg ? 'text-slate-100' : 'text-zinc-800'}`}>
                {translations[currentLang].customizeAppearance}
              </h4>
            </div>
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="p-5 space-y-6 overflow-y-auto flex-1 custom-scrollbar">
          {/* # PRATINJAU TAMPILAN PERUBAHAN */}
          <div className={`rounded-xl p-4 space-y-3 border ${isDarkBg ? 'bg-[#111116] border-[#22222D]' : 'bg-zinc-50 border-zinc-200'}`}>
            <div className="flex items-center gap-2">
              <Sliders className="w-4 h-4 text-[#4285F4]" />
              <span className={`text-[10px] font-bold font-mono uppercase tracking-widest ${isDarkBg ? 'text-slate-200' : 'text-zinc-700'}`}>
                {currentLang === 'id' ? '# Pratinjau Tampilan' : '# Layout Preview'}
              </span>
            </div>
            <div 
              style={{ 
                backgroundColor: resolveColorToHex(draftBgColor),
                color: draftFontColor === 'auto' 
                  ? (isDarkColor(resolveColorToHex(draftBgColor)) ? '#FFFFFF' : '#0A0A0C') 
                  : (draftFontColor.startsWith('gradient-') ? resolveColorToHex(draftFontColor) : resolveColorToHex(draftFontColor))
              }}
              className="rounded-xl p-3.5 border border-zinc-800/60 shadow-inner flex flex-col justify-between min-h-[120px] transition-all duration-300 gap-3"
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  {draftFontColor.startsWith('gradient-') ? (
                    <span 
                      style={{ 
                        background: draftFontColor === 'gradient-rainbow' ? 'linear-gradient(135deg, #4285F4, #EA4335, #FBBC05, #34A853)' :
                                    draftFontColor === 'gradient-gold' ? 'linear-gradient(135deg, #FFE07D, #F59E0B, #D97706)' :
                                    draftFontColor === 'gradient-ice' ? 'linear-gradient(135deg, #E0F2FE, #38BDF8, #0369A1)' :
                                    draftFontColor === 'gradient-fire' ? 'linear-gradient(135deg, #FEE2E2, #EF4444, #991B1B)' :
                                    draftFontColor === 'gradient-violet' ? 'linear-gradient(135deg, #F5F3FF, #A855F7, #6D28D9)' :
                                    draftFontColor === 'gradient-emerald' ? 'linear-gradient(135deg, #D1FAE5, #10B981, #065F46)' :
                                    getGradientFromBase(resolveColorToHex(draftFontColor)),
                        WebkitBackgroundClip: 'text',
                        WebkitTextFillColor: 'transparent'
                      }}
                      className="text-[11px] font-bold font-sans uppercase tracking-wide inline-block"
                    >
                      Solo Leveling
                    </span>
                  ) : (
                    <span className="text-[11px] font-bold font-sans uppercase tracking-wide">
                      Solo Leveling
                    </span>
                  )}
                  <span className="text-[8.5px] opacity-60 font-mono">Ch. 179</span>
                </div>
                <p className="text-[9.5px] opacity-80 leading-relaxed font-sans line-clamp-2">
                  {currentLang === 'id' 
                    ? 'Palet warna tombol, latar belakang, dan warna font yang Anda pilih akan langsung diterapkan di seluruh aplikasi secara real-time.' 
                    : 'The combination of button, background, and font colors you select will be instantly applied across the app in real-time.'}
                </p>
              </div>
              <div className="flex justify-between items-center pt-2 border-t border-zinc-700/20">
                <span className="text-[8.5px] opacity-50 font-mono uppercase tracking-widest">
                  {currentLang === 'id' ? 'Status: Selesai' : 'Status: Completed'}
                </span>
                <button
                  type="button"
                  style={{ 
                    background: THEMES.find(t => t.id === draftTheme)?.gradient || resolveColorToHex(draftTheme),
                    color: '#FFFFFF'
                  }}
                  className="px-2.5 py-1 text-[8.5px] font-mono uppercase font-bold tracking-wider rounded transition-all duration-300 shadow hover:brightness-110"
                >
                  {currentLang === 'id' ? 'BACA' : 'READ'}
                </button>
              </div>
            </div>
          </div>

          {/* # PRESET TEMA UI */}
          <div className={`rounded-xl p-4 space-y-3 border ${isDarkBg ? 'bg-[#111116] border-[#22222D]' : 'bg-zinc-50 border-zinc-200'}`}>
            <div className="flex items-center gap-2">
              <Palette className="w-4 h-4 text-[#34A853]" />
              <span className={`text-[10px] font-bold font-mono uppercase tracking-widest ${isDarkBg ? 'text-slate-200' : 'text-zinc-700'}`}>
                {currentLang === 'id' ? '# Preset Tema UI' : '# UI Theme Presets'}
              </span>
            </div>
            <p className={`text-[10px] leading-normal font-sans ${isDarkBg ? 'text-[#8C8C9A]' : 'text-zinc-500'}`}>
              {currentLang === 'id' 
                ? 'Pilih preset tema siap pakai yang mencakup pengaturan warna tombol, background, dan teks (mendukung mode gelap & cerah).'
                : 'Select pre-configured theme presets containing button, background, and text settings (supporting dark & light modes).'}
            </p>

            <div className="max-h-[260px] overflow-y-auto pr-1.5 scrollable-menu space-y-2">
              <div className="grid grid-cols-1 gap-2.5 pt-1">
                {UI_PRESETS.map((preset) => {
                  const isSelected = draftTheme === preset.theme && 
                                     draftBgColor.toLowerCase() === preset.bgColor.toLowerCase() && 
                                     draftFontColor.toLowerCase() === preset.fontColor.toLowerCase();
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => {
                        setDraftTheme(preset.theme);
                        setDraftBgColor(preset.bgColor);
                        setDraftFontColor(preset.fontColor);
                      }}
                      className={`p-2.5 rounded-lg border transition-all flex items-center justify-between cursor-pointer text-left ${
                        isSelected
                          ? 'bg-[var(--theme-bg-soft)] text-[var(--theme-main)] border-[var(--theme-main)] font-bold shadow-[0_0_8px_var(--theme-glow)]'
                          : isDarkBg
                            ? 'bg-[#181820]/60 text-slate-300 border-transparent hover:border-[#2D2D37] hover:bg-[#1C1C26]'
                            : 'bg-white text-zinc-700 border-zinc-200 hover:border-zinc-300 hover:bg-zinc-100'
                      }`}
                    >
                      <div className="space-y-0.5">
                        <div className="text-[10px] uppercase font-mono tracking-wider flex items-center gap-1.5">
                          <span>{currentLang === 'id' ? preset.labelId : preset.labelEn}</span>
                          <span className={`text-[8px] px-1 rounded-sm uppercase font-mono ${preset.isDark ? 'bg-zinc-800 text-zinc-400' : 'bg-zinc-200 text-zinc-800'}`}>
                            {preset.isDark ? 'Gelap' : 'Cerah'}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 text-[8px] text-[#8C8C9A] font-mono lowercase">
                          <span className="truncate max-w-[120px]" title={preset.theme}>Btn: {preset.theme}</span>
                          <span>•</span>
                          <span className="truncate max-w-[120px]" title={preset.bgColor}>Bg: {preset.bgColor}</span>
                        </div>
                      </div>
                      {/* Visual dot preview */}
                      <div className="flex items-center gap-1.5 shrink-0">
                        <div className="flex items-center -space-x-1.5">
                          <span 
                            className="w-3.5 h-3.5 rounded-full border border-black/20 z-10 block" 
                            style={{ background: THEMES.find(t => t.id === preset.theme)?.gradient || resolveColorToHex(preset.theme) }} 
                            title="Button Color"
                          />
                          <span 
                            className="w-3.5 h-3.5 rounded-full border border-black/20 z-0 block" 
                            style={{ backgroundColor: preset.bgColor }} 
                            title="Background Color"
                          />
                        </div>
                        {isSelected && (
                          <Check className="w-3.5 h-3.5 text-[var(--theme-main)]" />
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>



          {/* PILIHAN BAHASA / LANGUAGE SELECTION */}
          <div className="border-t border-[#1E1E24]/60 pt-5">
            <h4 className={`font-bold flex items-center gap-1.5 text-xs uppercase tracking-wider font-display ${isDarkBg ? 'text-slate-200' : 'text-zinc-800'}`}>
              <Globe className="w-4 h-4 text-[var(--theme-main)]" />
              {translations[currentLang].languageSelection}
            </h4>
            <p className={`text-[10px] mt-1 leading-normal mb-3 ${isDarkBg ? 'text-[#8C8C9A]' : 'text-zinc-500'}`}>
              {translations[currentLang].languageSelectionDesc}
            </p>
            
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setDraftLang('id')}
                style={draftLang === 'id' ? {
                  background: 'var(--theme-gradient)',
                  borderColor: 'var(--theme-border-soft2)',
                  boxShadow: '0 0 10px var(--theme-glow)'
                } : {}}
                className={`py-2 px-2.5 rounded font-mono text-[9px] uppercase tracking-wider transition-all border flex items-center justify-center gap-1.5 cursor-pointer ${
                  draftLang === 'id'
                    ? 'text-white border-transparent font-bold'
                    : isDarkBg
                      ? 'bg-[#181820]/60 text-slate-400 border-transparent hover:border-[#2D2D37] hover:border-white'
                      : 'bg-zinc-100 text-zinc-600 border-transparent hover:border-zinc-300 hover:text-zinc-900'
                }`}
              >
                <span className="text-xs">🇮🇩</span>
                Bahasa Indonesia
              </button>
              <button
                type="button"
                onClick={() => setDraftLang('en')}
                style={draftLang === 'en' ? {
                  background: 'var(--theme-gradient)',
                  borderColor: 'var(--theme-border-soft2)',
                  boxShadow: '0 0 10px var(--theme-glow)'
                } : {}}
                className={`py-2 px-2.5 rounded font-mono text-[9px] uppercase tracking-wider transition-all border flex items-center justify-center gap-1.5 cursor-pointer ${
                  draftLang === 'en'
                    ? 'text-white border-transparent font-bold'
                    : isDarkBg
                      ? 'bg-[#181820]/60 text-slate-400 border-transparent hover:border-[#2D2D37] hover:border-white'
                      : 'bg-zinc-100 text-zinc-600 border-transparent hover:border-zinc-300 hover:text-zinc-900'
                }`}
              >
                <span className="text-xs">🇺🇸</span>
                English
              </button>
            </div>
          </div>

          {/* DEVELOPER MENU SECTION (Visible when Developer Mode unlocked) */}
          {isDevUnlocked && (
            <div className="border-t border-[#1E1E24]/60 pt-5 space-y-3">
              <div className="flex items-center justify-between">
                <h4 className={`font-bold flex items-center gap-1.5 text-xs uppercase tracking-wider font-display ${isDarkBg ? 'text-slate-200' : 'text-zinc-800'}`}>
                  <Terminal className="w-4 h-4 text-blue-400" />
                  {draftLang === 'id' ? 'Opsi Pengembang (Developer)' : 'Developer Options'}
                </h4>
                <span className="px-1.5 py-0.5 rounded text-[8px] font-mono font-bold bg-blue-950 text-blue-300 border border-blue-800">
                  DEV MODE
                </span>
              </div>
              <p className={`text-[10px] leading-normal ${isDarkBg ? 'text-[#8C8C9A]' : 'text-zinc-500'}`}>
                {draftLang === 'id' 
                  ? 'Akses log aplikasi langsung di dalam perangkat tanpa Android Studio atau Logcat.' 
                  : 'Access in-app application logs directly on-device without Android Studio or Logcat.'}
              </p>

              <button
                type="button"
                onClick={() => {
                  logger.info('Settings', 'openLogViewer', 'Opening Developer Log Viewer modal');
                  setIsLogViewerOpen(true);
                }}
                className="w-full py-2.5 px-3 bg-[#13131D] hover:bg-[#1A1A28] text-blue-400 border border-blue-600/40 hover:border-blue-500 rounded-xl font-mono text-xs uppercase font-bold tracking-wider transition flex items-center justify-between cursor-pointer shadow"
              >
                <div className="flex items-center gap-2">
                  <Bug className="w-4 h-4 text-blue-400" />
                  <span>{draftLang === 'id' ? 'Application Logs' : 'Application Logs'}</span>
                </div>
                <span className="text-[10px] text-slate-400 font-normal">→</span>
              </button>
            </div>
          )}

          {/* CREDIT & BUILD VERSION (7-Tap Target) */}
          <div className="mt-5 pt-4 border-t border-[#1E1E24]/40 flex flex-col items-center justify-center text-center gap-1.5 select-none">
            <p className="text-[10px] text-[#8C8C9A]/80 font-sans tracking-wide flex items-center gap-1">
              <span>{currentLang === 'id' ? 'Dibuat dengan' : 'Crafted with'}</span>
              <span className="text-[var(--theme-main)] text-xs">❤️</span>
              <span>{currentLang === 'id' ? 'oleh Google AI Studio Build & Hyper-V' : 'by Google AI Studio Build & Hyper-V'}</span>
            </p>

            {/* 7-tap gesture button */}
            <button
              type="button"
              onClick={handleBuildTap}
              className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#14141B] hover:bg-[#1E1E28] border border-[#262633] active:scale-95 rounded-lg font-mono text-[8.5px] text-[#5C5C6A] tracking-wider uppercase transition cursor-pointer"
              title={
                !isDevUnlocked
                  ? (draftLang === 'id' ? 'Tekan 7 kali untuk mengaktifkan Opsi Pengembang' : 'Tap 7 times to enable Developer Options')
                  : (draftLang === 'id' ? 'Tekan 7 kali untuk menyembunyikan Opsi Pengembang' : 'Tap 7 times to hide Developer Options')
              }
            >
              <span>BUILD NO:</span>
              <span className="text-slate-300 font-semibold">v 1.0.0</span>
              {isDevUnlocked && <span className="text-blue-400 font-bold ml-1">(DEV)</span>}
            </button>

            {/* Toast feedback when tapping */}
            {devUnlockToast && (
              <motion.div
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="mt-1 px-2.5 py-1 bg-blue-950 text-blue-200 border border-blue-800 rounded font-mono text-[9px] text-center"
              >
                {devUnlockToast}
              </motion.div>
            )}
          </div>

        </div>

        {/* Developer Log Viewer Modal */}
        <LogViewerModal
          isOpen={isLogViewerOpen}
          onClose={() => setIsLogViewerOpen(false)}
          currentLang={draftLang}
        />


        {/* ACTION FOOTER BAR */}
        <div className={`p-4 border-t border-[#22222D] flex flex-col gap-2 z-20 shrink-0 ${isDarkBg ? 'bg-[#0A0A0C]' : 'bg-zinc-50'}`}>
          <button
            type="button"
            onClick={handleResetToDefaults}
            className={`w-full py-2 px-3 text-[10px] font-bold font-mono uppercase tracking-wider rounded transition-all cursor-pointer text-center flex items-center justify-center gap-1.5 ${
              isDarkBg
                ? 'bg-[#181820] hover:bg-[#22222F] text-zinc-300 hover:text-white border border-[#2D2D37]'
                : 'bg-white hover:bg-zinc-100 text-zinc-700 hover:text-zinc-900 border border-zinc-200'
            }`}
          >
            <RefreshCw className="w-3.5 h-3.5" />
            {currentLang === 'id' ? 'Kembalikan Pengaturan Dasar' : 'Reset to Default Settings'}
          </button>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={handleCancelSettings}
              className={`flex-1 py-3 px-3 text-[10px] font-bold font-mono uppercase tracking-wider rounded transition-all cursor-pointer text-center ${
                isDarkBg
                  ? 'bg-[#1B1B22] hover:bg-[#25252F] text-slate-400 hover:text-white border border-[#2D2D37]'
                  : 'bg-white hover:bg-zinc-100 text-zinc-500 hover:text-zinc-750 border border-zinc-200'
              }`}
            >
              {translations[currentLang].batal}
            </button>
            <button
              type="button"
              onClick={handleSaveSettings}
              style={{
                background: accent.gradient,
                borderColor: accent.borderSoft2,
                boxShadow: `0 0 15px ${accent.glow}`
              }}
              className="flex-1 py-3 px-3 hover:brightness-110 text-white font-bold font-mono text-[10px] uppercase tracking-wider rounded transition-all flex items-center justify-center gap-1.5 cursor-pointer text-center border"
            >
              <Save className="w-3.5 h-3.5 shrink-0" />
              {translations[currentLang].simpanPerubahan}
            </button>
          </div>
        </div>

          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
