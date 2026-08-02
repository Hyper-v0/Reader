/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useRef } from 'react';
import { ReaderSettings } from '../types';
import { safeLocalStorage } from '../utils/storage';

export function useReaderSettings() {
  const [settings, setSettings] = useState<ReaderSettings>(() => {
    try {
      const saved = safeLocalStorage.getItem('manhwa-reader-settings');
      if (saved) {
        const parsed = JSON.parse(saved);
        return {
          readingMode: parsed.readingMode || 'vertical',
          zoomWidth: typeof parsed.zoomWidth === 'number' ? parsed.zoomWidth : 70,
          brightness: typeof parsed.brightness === 'number' ? parsed.brightness : 100,
          gapSize: parsed.gapSize || 'none',
          reverseDirection: !!parsed.reverseDirection,
          backgroundColor: parsed.backgroundColor || 'dark',
          autoscrollSpeed: typeof parsed.autoscrollSpeed === 'number' ? parsed.autoscrollSpeed : 0,
          keepScreenAwake: !!parsed.keepScreenAwake,
        };
      }
    } catch (e) {
      console.error('Error parsing reader settings:', e);
    }
    return {
      readingMode: 'vertical',
      zoomWidth: 70,
      brightness: 100,
      gapSize: 'none',
      reverseDirection: false,
      backgroundColor: 'dark',
      autoscrollSpeed: 0,
      keepScreenAwake: false,
    };
  });

  useEffect(() => {
    try {
      safeLocalStorage.setItem('manhwa-reader-settings', JSON.stringify(settings));
    } catch (e) {
      console.error('Error saving reader settings:', e);
    }
  }, [settings]);

  const wakeLockRef = useRef<any>(null);

  const requestWakeLock = async () => {
    if ('wakeLock' in navigator) {
      try {
        if (!wakeLockRef.current) {
          wakeLockRef.current = await (navigator as any).wakeLock.request('screen');
          console.log('Screen Wake Lock is active');
        }
      } catch (err) {
        console.warn('Failed to request Screen Wake Lock:', err);
      }
    }
  };

  const releaseWakeLock = async () => {
    if (wakeLockRef.current) {
      try {
        await wakeLockRef.current.release();
        wakeLockRef.current = null;
        console.log('Screen Wake Lock is released');
      } catch (err) {
        console.error('Failed to release Screen Wake Lock:', err);
      }
    }
  };

  useEffect(() => {
    const handleVisibilityChange = async () => {
      if (settings.keepScreenAwake && document.visibilityState === 'visible') {
        await requestWakeLock();
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [settings.keepScreenAwake]);

  useEffect(() => {
    if (settings.keepScreenAwake) {
      requestWakeLock();
    } else {
      releaseWakeLock();
    }
    return () => {
      releaseWakeLock();
    };
  }, [settings.keepScreenAwake]);

  return {
    settings,
    setSettings
  };
}
