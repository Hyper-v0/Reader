import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { AlertCircle } from './Icon';

interface AlertState {
  isOpen: boolean;
  message: string;
}

interface AlertOverlayProps {
  currentLang: 'id' | 'en';
}

export const AlertOverlay: React.FC<AlertOverlayProps> = ({ currentLang }) => {
  const [alertState, setAlertState] = useState<AlertState>({ isOpen: false, message: '' });

  useEffect(() => {
    const originalAlert = window.alert;
    window.alert = (message?: any) => {
      // Small timeout allows any blocking operations to finish before UI updates
      setTimeout(() => {
        setAlertState({
          isOpen: true,
          message: message !== undefined ? String(message) : ''
        });
      }, 0);
    };

    return () => {
      window.alert = originalAlert;
    };
  }, []);

  useEffect(() => {
    if (!alertState.isOpen) return;
    const handleBack = (e: Event) => {
      e.preventDefault();
      e.stopImmediatePropagation();
      setAlertState({ isOpen: false, message: '' });
    };
    window.addEventListener('app:back-gesture', handleBack, true);
    return () => {
      window.removeEventListener('app:back-gesture', handleBack, true);
    };
  }, [alertState.isOpen]);

  return (
    <AnimatePresence>
      {alertState.isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-[9999] flex items-center justify-center p-4 font-sans"
        >
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            className="absolute inset-0 bg-black/85 backdrop-blur-md"
            onClick={() => setAlertState({ ...alertState, isOpen: false })}
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 10 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="relative w-full max-w-sm bg-[#1E1F20]/95 backdrop-blur-sm border border-zinc-800/80 rounded-2xl sm:rounded-3xl overflow-hidden shadow-2xl flex flex-col z-10 font-sans will-change-transform"
          >
            {/* Theme highlight top accent */}
            <div className="h-1.5 w-full bg-gradient-to-r from-orange-500 via-amber-500 to-rose-600 shrink-0" />
            
            <div className="p-5">
              <div className="flex items-start gap-3.5">
                <div className="p-2.5 bg-orange-500/10 border border-orange-500/20 text-orange-450 rounded-2xl shrink-0 mt-0.5">
                  <AlertCircle className="w-5 h-5" />
                </div>
                <div className="flex-1 min-w-0 pt-0.5 space-y-1.5">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-zinc-100 font-sans">
                    {currentLang === 'id' ? 'Pemberitahuan' : 'Notice'}
                  </h4>
                  <p className="text-xs leading-relaxed text-zinc-300 whitespace-pre-wrap font-medium">
                    {alertState.message}
                  </p>
                </div>
              </div>
            </div>
            
            <div className="p-4 pt-3 flex justify-end border-t border-zinc-800/60 bg-[#18191C]/60">
              <button
                onClick={() => setAlertState({ ...alertState, isOpen: false })}
                className="py-2 px-6 bg-orange-600 hover:bg-orange-500 text-white rounded-full font-bold text-xs uppercase tracking-wider transition-all shadow-md active:scale-95 cursor-pointer"
              >
                OK
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
