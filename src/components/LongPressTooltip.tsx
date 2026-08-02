import React, { useState, useRef, useEffect } from 'react';

interface LongPressTooltipProps {
  content: string;
  children: React.ReactElement;
  position?: 'top' | 'bottom' | 'left' | 'right';
  className?: string;
}

export const LongPressTooltip: React.FC<LongPressTooltipProps> = ({
  content,
  children,
  position = 'top',
  className = '',
}) => {
  const [show, setShow] = useState(false);
  const triggerRef = useRef<HTMLElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  // Close tooltip when clicking or touching anywhere else
  useEffect(() => {
    if (!show) return;
    const handleOutsideInteraction = (e: MouseEvent | TouchEvent) => {
      if (containerRef.current && containerRef.current.contains(e.target as Node)) {
        return;
      }
      setShow(false);
    };
    document.addEventListener('click', handleOutsideInteraction);
    document.addEventListener('touchstart', handleOutsideInteraction, { passive: true });
    return () => {
      document.removeEventListener('click', handleOutsideInteraction);
      document.removeEventListener('touchstart', handleOutsideInteraction);
    };
  }, [show]);

  const handleMouseEnter = (e: React.MouseEvent) => {
    setShow(true);
    if (children.props.onMouseEnter) children.props.onMouseEnter(e);
  };

  const handleMouseLeave = (e: React.MouseEvent) => {
    setShow(false);
    if (children.props.onMouseLeave) children.props.onMouseLeave(e);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    setShow(true);
    if (children.props.onTouchStart) children.props.onTouchStart(e);
  };

  const handleChildClick = (e: React.MouseEvent) => {
    if (children.props.onClick) {
      children.props.onClick(e);
    }
  };

  // Clone child to inject event handlers seamlessly
  const clonedChild = React.cloneElement(children, {
    ref: (node: HTMLElement | null) => {
      triggerRef.current = node;
      const { ref } = children as any;
      if (typeof ref === 'function') {
        ref(node);
      } else if (ref) {
        ref.current = node;
      }
    },
    onMouseEnter: handleMouseEnter,
    onMouseLeave: handleMouseLeave,
    onTouchStart: handleTouchStart,
    onClick: handleChildClick,
  });

  const hasPositioning = className.includes('absolute') || className.includes('fixed') || className.includes('relative');

  return (
    <div ref={containerRef} className={`${hasPositioning ? '' : 'relative'} inline-block ${className}`}>
      {clonedChild}
      {show && (
        <div
          id="long-press-tooltip"
          className={`absolute z-[9999] px-2.5 py-1.5 text-[10px] font-mono font-medium text-slate-200 bg-[#0B0B0E]/95 border border-[#2D2D37] rounded-lg shadow-[0_10px_30px_rgba(0,0,0,0.8)] whitespace-nowrap pointer-events-none transition-all duration-200 animate-fade-in ${
            position === 'top' ? 'bottom-full left-1/2 -translate-x-1/2 mb-2' :
            position === 'bottom' ? 'top-full left-1/2 -translate-x-1/2 mt-2' :
            position === 'left' ? 'right-full top-1/2 -translate-y-1/2 mr-2' :
            'left-full top-1/2 -translate-y-1/2 ml-2'
          }`}
        >
          {content}
          {/* Triangle arrow pointer */}
          <div
            className={`absolute w-1.5 h-1.5 bg-[#0B0B0E] border-t border-l border-[#2D2D37] rotate-45 ${
              position === 'top' ? 'bottom-0 left-1/2 -translate-x-1/2 translate-y-1/2 border-t-0 border-l-0 border-b border-r' :
              position === 'bottom' ? 'top-0 left-1/2 -translate-x-1/2 -translate-y-1/2' :
              position === 'left' ? 'right-0 top-1/2 -translate-y-1/2 translate-x-1/2 border-t-0 border-b border-r' :
              'left-0 top-1/2 -translate-y-1/2 -translate-x-1/2'
            }`}
          />
        </div>
      )}
    </div>
  );
};
