/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import Library from './components/Library';
import Reader from './components/Reader';
import { translations, Language } from './lib/translations';
import { safeLocalStorage } from './utils/storage';
import { LogOut } from './components/Icon';
import { logger } from './services/loggerService';
import { AlertOverlay } from './components/AlertOverlay';

export default function App() {
  const [currentView, setCurrentView] = useState<'library' | 'reader'>('library');
  const [selectedManhwaId, setSelectedManhwaId] = useState<string | null>(null);
  const [refreshTrigger, setRefreshTrigger] = useState<number>(0);
  const [isExitConfirmOpen, setIsExitConfirmOpen] = useState(false);

  const currentViewRef = useRef(currentView);
  useEffect(() => {
    currentViewRef.current = currentView;
  }, [currentView]);

  const isExitConfirmOpenRef = useRef(isExitConfirmOpen);
  useEffect(() => {
    isExitConfirmOpenRef.current = isExitConfirmOpen;
  }, [isExitConfirmOpen]);

  const lastPopstateTimeRef = useRef<number>(0);

  // Mobile gesture navigation and hardware back button listener
  useEffect(() => {
    // Push dummy history state on mount to capture back swipe gesture
    try {
      window.history.pushState({ app: 'reader-app', view: 'library' }, '');
    } catch (e) {
      // Ignore
    }

    const handlePopState = () => {
      // Keep dummy state pushed so history never gets depleted
      try {
        window.history.pushState({ app: 'reader-app', view: currentViewRef.current }, '');
      } catch (e) {
        // Ignore
      }

      // Debounce rapid successive popstates (e.g. from fast slip swipe gestures)
      const now = Date.now();
      if (now - lastPopstateTimeRef.current < 450) {
        return;
      }
      lastPopstateTimeRef.current = now;

      if (isExitConfirmOpenRef.current) {
        setIsExitConfirmOpen(false);
        return;
      }

      // Dispatch custom back gesture event for open modals/overlays
      const backEvent = new CustomEvent('app:back-gesture', { cancelable: true });
      window.dispatchEvent(backEvent);

      if (backEvent.defaultPrevented) {
        return;
      }

      if (currentViewRef.current === 'reader') {
        setCurrentView('library');
        setRefreshTrigger((prev) => prev + 1);
        lastPopstateTimeRef.current = Date.now(); // Prevent double trigger to exit modal
      } else {
        setIsExitConfirmOpen(true);
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => {
      window.removeEventListener('popstate', handlePopState);
    };
  }, []);

  const handleConfirmExitApp = () => {
    setIsExitConfirmOpen(false);
    try {
      window.close();
    } catch (e) {
      // Ignore
    }
    setTimeout(() => {
      window.history.go(-2);
    }, 100);
  };

  // Read themeColor from localStorage, default is 'google-blue'
  const [themeColor, setThemeColor] = useState<string>(() => {
    return safeLocalStorage.getItem('manhwa-reader-theme') || 'google-blue';
  });

  // Read background color from localStorage, default is '#0A0A0C'
  const [bgColor, setBgColor] = useState<string>(() => {
    return safeLocalStorage.getItem('manhwa-reader-bg') || '#0A0A0C';
  });

  // Read font color from localStorage, default is 'auto'
  const [fontColor, setFontColor] = useState<string>(() => {
    return safeLocalStorage.getItem('manhwa-reader-font') || 'auto';
  });

  // Read language configuration, default is Indonesian ('id')
  const [language, setLanguage] = useState<Language>(() => {
    return (safeLocalStorage.getItem('manhwa-reader-lang') as Language) || 'id';
  });

  const handleSelectManhwa = (id: string) => {
    logger.info('App', 'handleSelectManhwa', `Selected manhwa ID ${id}`, { manhwaId: id });
    setSelectedManhwaId(id);
    setCurrentView('reader');
    try {
      window.history.pushState({ app: 'reader-app', view: 'reader', id }, '');
    } catch (e) {
      // Ignore
    }
  };

  const handleBackToLibrary = () => {
    logger.info('App', 'handleBackToLibrary', 'Navigating back to Library view');
    setCurrentView('library');
    // Keep selectedManhwaId so Library can restore the detail view
    setRefreshTrigger((prev) => prev + 1);
  };

  const handleClearSelectedManhwa = () => {
    setSelectedManhwaId(null);
  };

  const handleThemeChange = (newTheme: string, saveToStorage = true) => {
    setThemeColor(newTheme);
    if (saveToStorage) {
      safeLocalStorage.setItem('manhwa-reader-theme', newTheme);
    }
  };

  const handleBgColorChange = (newBg: string, saveToStorage = true) => {
    setBgColor(newBg);
    if (saveToStorage) {
      safeLocalStorage.setItem('manhwa-reader-bg', newBg);
    }
  };

  const handleFontColorChange = (newFont: string, saveToStorage = true) => {
    setFontColor(newFont);
    if (saveToStorage) {
      safeLocalStorage.setItem('manhwa-reader-font', newFont);
    }
  };

  const handleLangChange = (newLang: Language) => {
    setLanguage(newLang);
    safeLocalStorage.setItem('manhwa-reader-lang', newLang);
  };

  // Helper function to resolve any CSS color name or hex code to #RRGGBB format
  const resolveColorToHex = (colorStr: string): string => {
    let clean = colorStr.trim();
    if (clean.startsWith('gradient-')) {
      clean = clean.replace('gradient-', '').trim();
    }
    if (!clean) return '#ea580c';

    if (clean.startsWith('#')) {
      return clean;
    }
    if (/^[0-9a-fA-F]{3,6}$/.test(clean)) {
      return `#${clean}`;
    }

    try {
      const canvas = document.createElement('canvas');
      canvas.width = 1;
      canvas.height = 1;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.fillStyle = clean.toLowerCase();
        const filled = ctx.fillStyle;
        if (filled && (filled.startsWith('#') || filled.startsWith('rgb'))) {
          if (filled.startsWith('rgb')) {
            const match = filled.match(/\d+/g);
            if (match && match.length >= 3) {
              const r = parseInt(match[0], 10);
              const g = parseInt(match[1], 10);
              const b = parseInt(match[2], 10);
              const toHex = (x: number) => {
                const s = x.toString(16);
                return s.length === 1 ? '0' + s : s;
              };
              return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
            }
          }
          return filled;
        }
      }
    } catch (e) {
      // Ignore
    }

    return '#ea580c'; // default fallback
  };

  // Helper function to generate a beautiful 2-stop designer gradient from any base hex color
  const getGradientFromBase = (baseHex: string): string => {
    let r = 234, g = 88, b = 12;
    if (baseHex.startsWith('#')) {
      const hex = baseHex.replace('#', '');
      if (hex.length === 3) {
        r = parseInt(hex[0] + hex[0], 16);
        g = parseInt(hex[1] + hex[1], 16);
        b = parseInt(hex[2] + hex[2], 16);
      } else if (hex.length === 6) {
        r = parseInt(hex.substring(0, 2), 16);
        g = parseInt(hex.substring(2, 4), 16);
        b = parseInt(hex.substring(4, 6), 16);
      }
    }

    // Convert RGB to HSL
    let rNorm = r / 255, gNorm = g / 255, bNorm = b / 255;
    const max = Math.max(rNorm, gNorm, bNorm);
    const min = Math.min(rNorm, gNorm, bNorm);
    let h = 0, s = 0;
    const l = (max + min) / 2;

    if (max !== min) {
      const d = max - min;
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      switch (max) {
        case rNorm: h = (gNorm - bNorm) / d + (gNorm < bNorm ? 6 : 0); break;
        case gNorm: h = (bNorm - rNorm) / d + 2; break;
        case bNorm: h = (rNorm - gNorm) / d + 4; break;
      }
      h /= 6;
    }
    h = Math.round(h * 360);
    s = Math.round(s * 100);
    let lVal = Math.round(l * 100);

    // Create a beautiful harmony by shifting hue by +35 degrees and adjusting saturation/lightness
    const hShifted = (h + 35) % 360;
    const sShifted = Math.max(30, Math.min(100, s + (s < 50 ? 15 : -10)));
    const lShifted = Math.max(15, Math.min(85, lVal + (lVal < 50 ? 15 : -15)));

    const hslToHex = (hH: number, sS: number, lL: number): string => {
      let lN = lL / 100;
      const a = (sS * Math.min(lN, 1 - lN)) / 100;
      const f = (n: number) => {
        const k = (n + hH / 30) % 12;
        const color = lN - a * Math.max(Math.min(k - 3, 9 - k, 1), -1);
        return Math.round(255 * color).toString(16).padStart(2, '0');
      };
      return `#${f(0)}${f(8)}${f(4)}`;
    };

    const color1 = baseHex;
    const color2 = hslToHex(hShifted, sShifted, lShifted);
    return `linear-gradient(135deg, ${color1}, ${color2})`;
  };

  // Helper function to extract specific hex/rgba coordinates
  const getAccentColor = (theme: string) => {
    switch (theme) {
      case 'google-blue': return { main: '#4285F4', dark: '#1a73e8', light: '#8ab4f8', bgSoft: 'rgba(66,133,244,0.08)', borderSoft: 'rgba(66,133,244,0.2)' };
      case 'google-red': return { main: '#EA4335', dark: '#c5221f', light: '#f28b82', bgSoft: 'rgba(234,67,53,0.08)', borderSoft: 'rgba(234,67,53,0.2)' };
      case 'google-yellow': return { main: '#FBBC05', dark: '#f29900', light: '#fdd663', bgSoft: 'rgba(251,188,5,0.08)', borderSoft: 'rgba(251,188,5,0.2)' };
      case 'google-green': return { main: '#34A853', dark: '#137333', light: '#81c995', bgSoft: 'rgba(52,168,83,0.08)', borderSoft: 'rgba(52,168,83,0.2)' };
      case 'google-slate': return { main: '#1A73E8', dark: '#1557b0', light: '#669df6', bgSoft: 'rgba(26,115,232,0.08)', borderSoft: 'rgba(26,115,232,0.2)' };
      case 'google-charcoal': return { main: '#3C4043', dark: '#202124', light: '#5F6368', bgSoft: 'rgba(60,64,67,0.08)', borderSoft: 'rgba(60,64,67,0.2)' };
      case 'gradient-google': return { main: '#4285F4', dark: '#1a73e8', light: '#8ab4f8', bgSoft: 'rgba(66,133,244,0.08)', borderSoft: 'rgba(66,133,244,0.2)', gradient: 'linear-gradient(135deg, #4285F4, #EA4335, #FBBC05, #34A853)' };
      case 'gradient-sunset': return { main: '#f97316', dark: '#ea580c', light: '#fdba74', bgSoft: 'rgba(249,115,22,0.08)', borderSoft: 'rgba(249,115,22,0.2)', gradient: 'linear-gradient(135deg, #f97316, #ec4899)' };
      case 'gradient-cyber': return { main: '#06b6d4', dark: '#0891b2', light: '#67e8f9', bgSoft: 'rgba(6,182,212,0.08)', borderSoft: 'rgba(6,182,212,0.2)', gradient: 'linear-gradient(135deg, #06b6d4, #a855f7)' };
      case 'gradient-ocean': return { main: '#3b82f6', dark: '#1d4ed8', light: '#93c5fd', bgSoft: 'rgba(59,130,246,0.08)', borderSoft: 'rgba(59,130,246,0.2)', gradient: 'linear-gradient(135deg, #3b82f6, #10b981)' };
      case 'gradient-aurora': return { main: '#10b981', dark: '#047857', light: '#6ee7b7', bgSoft: 'rgba(16,185,129,0.08)', borderSoft: 'rgba(16,185,129,0.2)', gradient: 'linear-gradient(135deg, #10b981, #f59e0b)' };
      case 'cyan': return { main: '#06b6d4', dark: '#0891b2', light: '#22d3ee', bgSoft: 'rgba(6,182,212,0.08)', borderSoft: 'rgba(6,182,212,0.2)' };
      case 'emerald': return { main: '#10b981', dark: '#059669', light: '#34d399', bgSoft: 'rgba(16,185,129,0.08)', borderSoft: 'rgba(16,185,129,0.2)' };
      case 'rose': return { main: '#f43f5e', dark: '#e11d48', light: '#fb7185', bgSoft: 'rgba(244,63,94,0.08)', borderSoft: 'rgba(244,63,94,0.2)' };
      case 'purple': return { main: '#a855f7', dark: '#9333ea', light: '#c084fc', bgSoft: 'rgba(168,85,247,0.08)', borderSoft: 'rgba(168,85,247,0.2)' };
      case 'amber': return { main: '#f59e0b', dark: '#d97706', light: '#fbbf24', bgSoft: 'rgba(245,158,11,0.08)', borderSoft: 'rgba(245,158,11,0.2)' };
      case 'orange': return { main: '#ea580c', dark: '#c2410c', light: '#f97316', bgSoft: 'rgba(234,88,12,0.08)', borderSoft: 'rgba(234,88,12,0.2)' };
    }

    // Dynamic resolution for custom entered values (HEX, CSS names, or dynamic gradients)
    const resolvedHex = resolveColorToHex(theme);
    let r = 234, g = 88, b = 12;
    if (resolvedHex.startsWith('#')) {
      const hex = resolvedHex.replace('#', '');
      if (hex.length === 6) {
        r = parseInt(hex.substring(0, 2), 16);
        g = parseInt(hex.substring(2, 4), 16);
        b = parseInt(hex.substring(4, 6), 16);
      }
    }

    const darken = (val: number) => Math.max(0, Math.floor(val * 0.8));
    const lighten = (val: number) => Math.min(255, Math.floor(val + (255 - val) * 0.35));

    const toHexStr = (rVal: number, gVal: number, bVal: number) => {
      const sR = rVal.toString(16).padStart(2, '0');
      const sG = gVal.toString(16).padStart(2, '0');
      const sB = bVal.toString(16).padStart(2, '0');
      return `#${sR}${sG}${sB}`;
    };

    const main = resolvedHex;
    const dark = toHexStr(darken(r), darken(g), darken(b));
    const light = toHexStr(lighten(r), lighten(g), lighten(b));
    const bgSoft = `rgba(${r},${g},${b},0.08)`;
    const borderSoft = `rgba(${r},${g},${b},0.2)`;

    if (theme.startsWith('gradient-')) {
      const gradient = getGradientFromBase(resolvedHex);
      return { main, dark, light, bgSoft, borderSoft, gradient };
    }

    return { main, dark, light, bgSoft, borderSoft };
  };

  const getBgAndPanelColors = (bg: string) => {
    let resolvedHex = '#0a0a0c'; // default base background
    if (bg) {
      if (bg.startsWith('#') || /^[0-9a-fA-F]{3,6}$/.test(bg)) {
        resolvedHex = bg.startsWith('#') ? bg : `#${bg}`;
      } else {
        try {
          const canvas = document.createElement('canvas');
          canvas.width = 1;
          canvas.height = 1;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.fillStyle = bg.trim().toLowerCase();
            const filled = ctx.fillStyle;
            if (filled && (filled.startsWith('#') || filled.startsWith('rgb'))) {
              resolvedHex = filled;
            }
          }
        } catch (e) {
          // Ignore
        }
      }
    }

    let r = 10, g = 10, b = 12; // default rgb for #0a0a0c
    if (resolvedHex.startsWith('#')) {
      const hex = resolvedHex.replace('#', '');
      if (hex.length === 3) {
        r = parseInt(hex[0] + hex[0], 16);
        g = parseInt(hex[1] + hex[1], 16);
        b = parseInt(hex[2] + hex[2], 16);
      } else if (hex.length === 6) {
        r = parseInt(hex.substring(0, 2), 16);
        g = parseInt(hex.substring(2, 4), 16);
        b = parseInt(hex.substring(4, 6), 16);
      }
    } else if (resolvedHex.startsWith('rgb')) {
      const match = resolvedHex.match(/\d+/g);
      if (match && match.length >= 3) {
        r = parseInt(match[0], 10);
        g = parseInt(match[1], 10);
        b = parseInt(match[2], 10);
      }
    }

    // Determine if it is a dark background or light background
    const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    const isDark = luminance < 128;

    // Define panel color
    const panelR = isDark ? Math.min(255, r + 4) : Math.max(0, r - 4);
    const panelG = isDark ? Math.min(255, g + 4) : Math.max(0, g - 4);
    const panelB = isDark ? Math.min(255, b + 6) : Math.max(0, b - 6);

    const toHexStr = (rVal: number, gVal: number, bVal: number) => {
      return '#' + [rVal, gVal, bVal].map(x => {
        const s = x.toString(16);
        return s.length === 1 ? '0' + s : s;
      }).join('');
    };

    const finalBg = toHexStr(r, g, b);
    const finalPanel = toHexStr(panelR, panelG, panelB);

    return { bg: finalBg, panel: finalPanel, isDark };
  };

  const colors = getAccentColor(themeColor);
  const resolvedBg = getBgAndPanelColors(bgColor);

  const FONT_GRADIENTS: Record<string, string> = {
    'gradient-rainbow': 'linear-gradient(135deg, #4285F4, #EA4335, #FBBC05, #34A853)',
    'gradient-gold': 'linear-gradient(135deg, #FFE07D, #F59E0B, #D97706)',
    'gradient-ice': 'linear-gradient(135deg, #E0F2FE, #38BDF8, #0369A1)',
    'gradient-fire': 'linear-gradient(135deg, #FEE2E2, #EF4444, #991B1B)',
    'gradient-violet': 'linear-gradient(135deg, #F5F3FF, #A855F7, #6D28D9)',
    'gradient-emerald': 'linear-gradient(135deg, #D1FAE5, #10B981, #065F46)',
  };

  const fontGradientCss = FONT_GRADIENTS[fontColor] || (
    fontColor.startsWith('gradient-') 
      ? getGradientFromBase(resolveColorToHex(fontColor))
      : ''
  );
  const hasFontGradient = !!fontGradientCss;
  const fallbackFontColor = fontColor === 'auto'
    ? (resolvedBg.isDark ? '#FFFFFF' : '#0A0A0C')
    : (fontColor.startsWith('gradient-') ? resolveColorToHex(fontColor) : fontColor);

  const dynamicCss = `
    :root {
      --accent-color: ${colors.main} !important;
      --accent-color-dark: ${colors.dark} !important;
      --accent-color-light: ${colors.light} !important;
      --accent-bg-soft: ${colors.bgSoft} !important;
      --accent-border-soft: ${colors.borderSoft} !important;
      --accent-gradient: ${(colors as any).gradient || colors.main} !important;
      --bg-color: ${resolvedBg.bg} !important;
      --panel-color: ${resolvedBg.panel} !important;
      --border-color: ${resolvedBg.isDark ? '#22222D' : '#E5E7EB'} !important;

      --text-primary: ${fallbackFontColor} !important;
      --text-secondary: ${resolvedBg.isDark ? '#E4E4E7' : '#1F2937'} !important;
      --text-muted: ${resolvedBg.isDark ? '#A1A1AA' : '#4B5563'} !important;

      --warning-bg: ${resolvedBg.isDark ? 'rgba(245, 158, 11, 0.1)' : '#FEF3C7'} !important;
      --warning-border: ${resolvedBg.isDark ? 'rgba(245, 158, 11, 0.2)' : '#FCD34D'} !important;
      --warning-text: ${resolvedBg.isDark ? '#FDE68A' : '#78350F'} !important;
      --warning-icon: #D97706 !important;
    }

    body {
      background-color: var(--bg-color) !important;
      color: var(--text-primary) !important;
    }

    /* Sharpen fonts globally across light and dark modes */
    * {
      -webkit-font-smoothing: antialiased !important;
      -moz-osx-font-smoothing: grayscale !important;
      text-rendering: optimizeLegibility !important;
    }

    /* Soften rigid interface elements - rounded corners */
    .rounded-xl {
      border-radius: 1rem !important; /* 16px */
    }
    .rounded-2xl {
      border-radius: 1.25rem !important; /* 20px */
    }
    .rounded-3xl {
      border-radius: 1.5rem !important; /* 24px */
    }
    .rounded-lg {
      border-radius: 0.75rem !important; /* 12px */
    }
    .rounded-md {
      border-radius: 0.5rem !important; /* 8px */
    }

    /* Soften rigid panels and borders with premium, smooth drop shadows */
    .shadow-sm {
      box-shadow: 0 2px 8px -1px rgba(0, 0, 0, ${resolvedBg.isDark ? '0.12' : '0.04'}), 0 1px 3px -1px rgba(0, 0, 0, ${resolvedBg.isDark ? '0.06' : '0.02'}) !important;
    }
    .shadow-md {
      box-shadow: 0 4px 18px -2px rgba(0, 0, 0, ${resolvedBg.isDark ? '0.2' : '0.06'}), 0 2px 8px -1px rgba(0, 0, 0, ${resolvedBg.isDark ? '0.1' : '0.03'}) !important;
    }
    .shadow-lg {
      box-shadow: 0 10px 25px -5px rgba(0, 0, 0, ${resolvedBg.isDark ? '0.3' : '0.08'}), 0 4px 12px -2px rgba(0, 0, 0, ${resolvedBg.isDark ? '0.15' : '0.04'}) !important;
    }
    .shadow-xl, .shadow-2xl {
      box-shadow: 0 20px 40px -12px rgba(0, 0, 0, ${resolvedBg.isDark ? '0.45' : '0.12'}) !important;
    }

    /* Soften transitions for interactive items */
    a, button, input, select, textarea, .transition-all {
      transition: all 250ms cubic-bezier(0.4, 0, 0.2, 1) !important;
    }

    /* Custom elegant and rounded scrollbar */
    .custom-scrollbar::-webkit-scrollbar, ::-webkit-scrollbar {
      width: 6px !important;
      height: 6px !important;
    }
    .custom-scrollbar::-webkit-scrollbar-track, ::-webkit-scrollbar-track {
      background: transparent !important;
    }
    .custom-scrollbar::-webkit-scrollbar-thumb, ::-webkit-scrollbar-thumb {
      background: ${resolvedBg.isDark ? 'rgba(255, 255, 255, 0.15)' : 'rgba(0, 0, 0, 0.12)'} !important;
      border-radius: 9999px !important;
    }
    .custom-scrollbar::-webkit-scrollbar-thumb:hover, ::-webkit-scrollbar-thumb:hover {
      background: ${resolvedBg.isDark ? 'rgba(255, 255, 255, 0.25)' : 'rgba(0, 0, 0, 0.22)'} !important;
    }

    .text-gradient-primary {
      ${hasFontGradient ? `
        background: ${fontGradientCss} !important;
        -webkit-background-clip: text !important;
        -webkit-text-fill-color: transparent !important;
        display: inline-block !important;
      ` : `
        color: var(--text-primary) !important;
      `}
    }

    /* Dynamically override background classes */
    .bg-\\[\\#0A0A0C\\], .bg-black, .bg-\\[\\#09090C\\], .bg-\\[\\#0A0A0D\\], .bg-\\[\\#0C0C0E\\], .bg-\\[\\#0F1011\\], .bg-\\[\\#0F1011\\]\\/80 {
      background-color: var(--bg-color) !important;
    }
    .bg-\\[\\#0E0E12\\], .bg-\\[\\#14141B\\], .bg-\\[\\#181820\\], .bg-\\[\\#111116\\], .bg-\\[\\#1B1B22\\], .bg-\\[\\#171720\\], .bg-\\[\\#1A1A22\\], .bg-\\[\\#1E1E26\\], .bg-\\[\\#1E1E28\\], .bg-\\[\\#1E1E2A\\], .bg-\\[\\#202028\\], .bg-\\[\\#22222F\\], .bg-\\[\\#25252F\\], .bg-\\[\\#161620\\], .bg-\\[\\#0D0D11\\], .bg-\\[\\#101014\\], .bg-\\[\\#111115\\], .bg-\\[\\#121216\\], .bg-\\[\\#141419\\], .bg-\\[\\#14141A\\], .bg-\\[\\#16161C\\], .bg-\\[\\#181822\\], .bg-\\[\\#1E1F20\\], .bg-\\[\\#1E1F20\\]\\/95, .bg-\\[\\#131314\\], .bg-\\[\\#131314\\]\\/90 {
      background-color: var(--panel-color) !important;
    }
    .bg-\\[\\#1C1C24\\], .bg-\\[\\#1C1C22\\], .bg-\\[\\#13131A\\], .bg-\\[\\#14141B\\], .bg-\\[\\#181820\\], .bg-zinc-950, .bg-slate-950, .bg-\\[\\#1E1F20\\]\\/45, .bg-\\[\\#131314\\] {
      background-color: ${resolvedBg.isDark ? '#14141B' : '#F3F4F6'} !important;
    }

    /* Button and Input backgrounds in light/dark modes */
    .bg-zinc-800, .bg-zinc-800\\/80, .bg-zinc-800\\/60, .bg-\\[\\#1A1A22\\], .bg-\\[\\#1B1B22\\], .bg-\\[\\#16161F\\], .bg-\\[\\#161620\\] {
      background-color: ${resolvedBg.isDark ? '#272732' : '#F3F4F6'} !important;
      color: ${resolvedBg.isDark ? '#FFFFFF' : '#1F2937'} !important;
      border-color: ${resolvedBg.isDark ? '#3F3F46' : '#E5E7EB'} !important;
    }
    
    /* Handle hover for overridden buttons */
    .hover\\:bg-zinc-700:hover, .group:hover .group-hover\\:bg-zinc-700, .hover\\:bg-zinc-800\\/55:hover, .hover\\:bg-\\[\\#252530\\]:hover {
      background-color: ${resolvedBg.isDark ? '#3F3F46' : '#E5E7EB'} !important;
      color: ${resolvedBg.isDark ? '#FFFFFF' : '#111116'} !important;
    }

    /* Disabled elements styling */
    button:disabled, input:disabled {
      background-color: ${resolvedBg.isDark ? '#1F1F24' : '#E5E7EB'} !important;
      color: ${resolvedBg.isDark ? '#4F4F5A' : '#9CA3AF'} !important;
      border-color: ${resolvedBg.isDark ? '#2D2D37' : '#E5E7EB'} !important;
    }

    /* Dynamically override text classes with high contrast versions */
    .text-slate-50, .text-slate-100, .text-slate-200, .text-slate-300, .text-zinc-50, .text-zinc-100, .text-zinc-200, .text-zinc-300, .text-neutral-50, .text-neutral-100, .text-neutral-200, .text-neutral-300, .text-gray-100, .text-gray-200, .text-gray-300, .text-\\[\\#E0E0E6\\], .text-slate-800, .text-slate-900, .text-zinc-800, .text-zinc-900, .text-gray-800, .text-gray-900, .text-neutral-800, .text-neutral-900, .text-black, .text-slate-950, .text-zinc-950 {
      color: var(--text-primary) !important;
    }
    .text-slate-400, .text-zinc-400, .text-neutral-400, .text-gray-400, .text-\\[\\#8C8C9A\\] {
      color: var(--text-secondary) !important;
    }
    .text-slate-500, .text-zinc-500, .text-neutral-500, .text-gray-500, .text-zinc-600, .text-slate-600, .text-zinc-700, .text-slate-700, .text-\\[\\#5C5C6A\\] {
      color: var(--text-muted) !important;
    }

    /* Dynamically override border classes */
    .border-\\[\\#22222D\\], .border-\\[\\#22222A\\], .border-\\[\\#1E1E24\\], .border-\\[\\#2D2D37\\], .border-slate-800, .border-\\[\\#2C2C35\\], .border-zinc-800, .border-zinc-800\\/80, .border-zinc-700\\/80, .border-zinc-700, .border-zinc-600 {
      border-color: var(--border-color) !important;
    }

    /* Force tooltips to always have high contrast (dark background with bright white text) across both modes */
    #long-press-tooltip, [id^="long-press-tooltip"], .long-press-tooltip {
      background-color: #0A0A0E !important;
      color: #F8FAFC !important;
      border-color: #3F3F46 !important;
      box-shadow: 0 10px 30px rgba(0, 0, 0, 0.4) !important;
    }
    #long-press-tooltip div, [id^="long-press-tooltip"] div, .long-press-tooltip div {
      background-color: #0A0A0E !important;
      border-color: #3F3F46 !important;
    }

    /* Dynamically scale filter bar and storage card opacity backgrounds in both modes */
    .bg-\\[\\#1E1F20\\]\\/30 {
      background-color: ${resolvedBg.isDark ? 'rgba(30, 31, 32, 0.3)' : 'rgba(0, 0, 0, 0.04)'} !important;
    }
    .bg-\\[\\#1E1F20\\]\\/60 {
      background-color: ${resolvedBg.isDark ? 'rgba(30, 31, 32, 0.6)' : 'rgba(255, 255, 255, 0.8)'} !important;
    }
    .bg-\\[\\#1E1F20\\]\\/40 {
      background-color: ${resolvedBg.isDark ? 'rgba(30, 31, 32, 0.4)' : 'rgba(255, 255, 255, 0.6)'} !important;
    }
    .bg-\\[\\#111116\\]\\/80 {
      background-color: ${resolvedBg.isDark ? 'rgba(17, 17, 22, 0.8)' : 'rgba(255, 255, 255, 0.9)'} !important;
    }
  `;

  return (
    <div id="app-container" className="min-h-screen bg-[var(--bg-color)] text-[var(--text-primary)] flex flex-col font-sans selection:bg-orange-500/20 selection:text-orange-300">
      
      {/* INJECT DYNAMIC ACCENT COLORS STYLESHEET */}
      <style>{dynamicCss}</style>
      <AlertOverlay currentLang={language} />

      {/* GLOBAL BACKGROUND GLOW EFFECT FOR HIGH-DENSITY AESTHETIC (Only displayed in library view) */}
      {currentView === 'library' && (
        <div id="ambient-lights" className="absolute top-0 left-0 right-0 h-[500px] overflow-hidden pointer-events-none z-0">
          <div className="absolute top-[-250px] left-[15%] w-[450px] h-[450px] rounded-full blur-[140px]" style={{ backgroundColor: `${colors.main}07` }} />
          <div className="absolute top-[-180px] right-[20%] w-[350px] h-[350px] rounded-full blur-[120px]" style={{ backgroundColor: `${colors.light}05` }} />
        </div>
      )}

      {/* RENDER ACTIVE SCREEN AT WORK */}
      <div className="flex-1 relative z-20">
        <div className={currentView === 'library' ? '' : 'hidden'}>
          <Library 
            onSelectManhwa={handleSelectManhwa} 
            onRefreshTrigger={refreshTrigger}
            currentTheme={themeColor}
            onThemeChange={handleThemeChange}
            currentLang={language}
            onLangChange={handleLangChange}
            initialManhwaId={selectedManhwaId}
            onClearInitialManhwa={handleClearSelectedManhwa}
            currentBgColor={bgColor}
            onBgColorChange={handleBgColorChange}
            currentFontColor={fontColor}
            onFontColorChange={handleFontColorChange}
          />
        </div>
        {currentView === 'reader' && selectedManhwaId && (
          <Reader 
            manhwaId={selectedManhwaId} 
            onBack={handleBackToLibrary} 
            currentLang={language}
          />
        )}
      </div>

      {/* FOOTER */}
      {currentView === 'library' && (
        <footer className="border-t border-[#1E1E24] bg-[#0E0E12] py-6 text-center text-xs text-[#8C8C9A] space-y-2 mt-auto z-10 relative">
          <p className="font-mono text-[11px]">© 2026 Reader • HIGH DENSITY EDITION</p>
          <p className="max-w-md mx-auto text-[10px] text-[#5C5C6A] px-4 leading-normal">
            {translations[language].footerDesc}
          </p>
        </footer>
      )}

      {/* EXIT CONFIRMATION MODAL FOR MOBILE GESTURE NAVIGATION */}
      <AnimatePresence>
        {isExitConfirmOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 font-sans">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsExitConfirmOpen(false)}
              className="absolute inset-0 bg-black/85 backdrop-blur-md"
            />

            <motion.div
              initial={{ scale: 0.9, opacity: 0, y: 15 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 15 }}
              transition={{ type: 'spring', duration: 0.25 }}
              className="bg-[#1E1F20]/95 backdrop-blur-sm border border-zinc-800/80 w-full max-w-sm rounded-2xl sm:rounded-3xl overflow-hidden shadow-2xl relative z-10 flex flex-col"
            >
              <div className="p-5 space-y-4">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 bg-rose-500/10 border border-rose-500/20 text-rose-500 rounded-2xl shrink-0">
                    <LogOut className="w-5 h-5 animate-pulse" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-zinc-100 uppercase tracking-wider">
                      {translations[language].exitAppTitle}
                    </h4>
                    <p className="text-[10px] text-zinc-400 font-sans uppercase tracking-wider mt-0.5 font-medium">
                      {language === 'id' ? 'Navigasi Gestur / Keluar' : 'Gesture Exit Navigation'}
                    </p>
                  </div>
                </div>

                <div className="space-y-2">
                  <p className="text-xs text-zinc-200 leading-relaxed font-medium">
                    {translations[language].exitAppDesc}
                  </p>
                  <p className="text-[11px] text-zinc-400 leading-normal">
                    {translations[language].exitAppNote}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => setIsExitConfirmOpen(false)}
                    className="py-2.5 px-4 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 hover:text-white rounded-full font-semibold text-xs uppercase tracking-wider transition-all cursor-pointer text-center border border-zinc-700/60"
                  >
                    {translations[language].batal}
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirmExitApp}
                    className="py-2.5 px-4 bg-rose-600 hover:bg-rose-500 text-white rounded-full font-bold text-xs uppercase tracking-wider transition-all cursor-pointer text-center shadow-md flex items-center justify-center gap-1.5 active:scale-98"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>{translations[language].exitAppBtn}</span>
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}
