/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useRef, useState, useEffect } from 'react';

interface PinchZoomProps {
  children: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
  onScaleChange?: (scale: number) => void;
  key?: string | number;
}

export function PinchZoom({ children, className = '', style = {}, onScaleChange }: PinchZoomProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  
  const [scale, setScale] = useState(1);
  const [translateX, setTranslateX] = useState(0);
  const [translateY, setTranslateY] = useState(0);
  const [isTransitioning, setIsTransitioning] = useState(false);

  // Use refs to store current values for real-time touch calculations without re-triggering effects
  const stateRef = useRef({
    scale: 1,
    translateX: 0,
    translateY: 0,
    isPinching: false,
    isPanning: false,
    startX: 0,
    startY: 0,
    initialDistance: 0,
    initialScale: 1,
    initialTranslateX: 0,
    initialTranslateY: 0,
    lastTouchTime: 0,
    midpointX: 0,
    midpointY: 0,
  });

  // Synchronize stateRef with local state
  useEffect(() => {
    stateRef.current.scale = scale;
    stateRef.current.translateX = translateX;
    stateRef.current.translateY = translateY;
    onScaleChange?.(scale);
  }, [scale, translateX, translateY, onScaleChange]);

  const resetZoom = () => {
    setIsTransitioning(true);
    setScale(1);
    setTranslateX(0);
    setTranslateY(0);
    
    // Reset stateRef synchronously to avoid race conditions
    const state = stateRef.current;
    state.scale = 1;
    state.translateX = 0;
    state.translateY = 0;

    setTimeout(() => {
      setIsTransitioning(false);
    }, 200);
  };

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let lastTouchTime = 0;
    const handleTouchStart = (e: TouchEvent) => {
      const now = Date.now();
      if (now - lastTouchTime < 300) {
        e.preventDefault(); // Disable browser double-tap zoom
      }
      lastTouchTime = now;

      const state = stateRef.current;
      const touches = e.touches;

      if (touches.length === 1) {
        // Start panning if scale > 1
        if (state.scale > 1) {
          state.isPanning = true;
          state.startX = touches[0].clientX;
          state.startY = touches[0].clientY;
          state.initialTranslateX = state.translateX;
          state.initialTranslateY = state.translateY;
        }
      } else if (touches.length === 2) {
        // Pinch start
        e.preventDefault(); // Prevent standard page zooming or scrolling
        state.isPinching = true;
        state.isPanning = false;

        const t1 = touches[0];
        const t2 = touches[1];
        state.initialDistance = Math.hypot(t1.clientX - t2.clientX, t1.clientY - t2.clientY);
        state.initialScale = state.scale;

        const rect = container.getBoundingClientRect();
        state.midpointX = ((t1.clientX + t2.clientX) / 2) - rect.left;
        state.midpointY = ((t1.clientY + t2.clientY) / 2) - rect.top;
        state.initialTranslateX = state.translateX;
        state.initialTranslateY = state.translateY;
      }
    };

    const handleTouchMove = (e: TouchEvent) => {
      const state = stateRef.current;
      const touches = e.touches;

      if (state.isPinching && touches.length === 2) {
        e.preventDefault(); // Lock scrolling
        const t1 = touches[0];
        const t2 = touches[1];
        const distance = Math.hypot(t1.clientX - t2.clientX, t1.clientY - t2.clientY);
        
        if (state.initialDistance > 0) {
          let newScale = state.initialScale * (distance / state.initialDistance);
          newScale = Math.max(1, Math.min(5, newScale)); // limit scale between 1x and 5x

          const rect = container.getBoundingClientRect();
          const currentMidX = ((t1.clientX + t2.clientX) / 2) - rect.left;
          const currentMidY = ((t1.clientY + t2.clientY) / 2) - rect.top;

          // Standard coordinate translation formula for scaling about midpoint
          const ratio = newScale / state.initialScale;
          const newTx = currentMidX - (state.midpointX - state.initialTranslateX) * ratio;
          const newTy = currentMidY - (state.midpointY - state.initialTranslateY) * ratio;

          // Constrain translation
          const maxTx = Math.max(0, (rect.width * newScale - rect.width) / 2);
          const maxTy = Math.max(0, (rect.height * newScale - rect.height) / 2);
          const nextTx = Math.max(-maxTx, Math.min(maxTx, newTx));
          const nextTy = Math.max(-maxTy, Math.min(maxTy, newTy));

          // Sync stateRef immediately
          state.scale = newScale;
          state.translateX = nextTx;
          state.translateY = nextTy;

          setScale(newScale);
          setTranslateX(nextTx);
          setTranslateY(nextTy);
        }
      } else if (state.isPanning && touches.length === 1) {
        // Prevent default scrolling if zoomed in to let user pan easily
        if (state.scale > 1) {
          e.preventDefault();
          const deltaX = touches[0].clientX - state.startX;
          const deltaY = touches[0].clientY - state.startY;

          const rect = container.getBoundingClientRect();
          const newTx = state.initialTranslateX + deltaX;
          const newTy = state.initialTranslateY + deltaY;

          // Constrain translation
          const maxTx = Math.max(0, (rect.width * state.scale - rect.width) / 2);
          const maxTy = Math.max(0, (rect.height * state.scale - rect.height) / 2);
          const nextTx = Math.max(-maxTx, Math.min(maxTx, newTx));
          const nextTy = Math.max(-maxTy, Math.min(maxTy, newTy));

          // Sync stateRef immediately
          state.translateX = nextTx;
          state.translateY = nextTy;

          setTranslateX(nextTx);
          setTranslateY(nextTy);
        }
      }
    };

    const handleTouchEnd = (e: TouchEvent) => {
      const state = stateRef.current;
      const touches = e.touches;

      if (touches.length === 1 && state.scale > 1) {
        // Smoothly transition from pinch to pan with the remaining finger
        state.isPinching = false;
        state.isPanning = true;
        state.startX = touches[0].clientX;
        state.startY = touches[0].clientY;
        state.initialTranslateX = state.translateX;
        state.initialTranslateY = state.translateY;
      } else if (touches.length === 0) {
        state.isPinching = false;
        state.isPanning = false;

        // If scale is close to 1, snap back to 1
        if (state.scale < 1.05) {
          resetZoom();
        }
      }
    };

    container.addEventListener('touchstart', handleTouchStart, { passive: false });
    container.addEventListener('touchmove', handleTouchMove, { passive: false });
    container.addEventListener('touchend', handleTouchEnd);
    container.addEventListener('touchcancel', handleTouchEnd);

    return () => {
      container.removeEventListener('touchstart', handleTouchStart);
      container.removeEventListener('touchmove', handleTouchMove);
      container.removeEventListener('touchend', handleTouchEnd);
      container.removeEventListener('touchcancel', handleTouchEnd);
    };
  }, []);

  const transformStyle: React.CSSProperties = {
    transform: `translate3d(${translateX}px, ${translateY}px, 0) scale(${scale})`,
    transformOrigin: 'center center',
    transition: isTransitioning ? 'transform 0.2s cubic-bezier(0.16, 1, 0.3, 1)' : 'none',
    touchAction: scale > 1 ? 'none' : 'pan-y', // Allow vertical scrolling when not zoomed
    willChange: 'transform',
    ...style,
  };

  return (
    <div 
      ref={containerRef} 
      className={`relative w-full overflow-hidden select-none ${className}`}
      style={{ touchAction: scale > 1 ? 'none' : 'pan-y' }}
    >
      <div style={transformStyle} className="w-full h-full flex items-center justify-center">
        {children}
      </div>
    </div>
  );
}
