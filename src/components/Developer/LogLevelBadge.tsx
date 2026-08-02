/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { LogLevel } from '../../types/logger';

interface LogLevelBadgeProps {
  level: LogLevel;
  size?: 'sm' | 'md' | 'lg';
}

export const LEVEL_COLORS: Record<LogLevel, { bg: string; text: string; border: string; dot: string }> = {
  TRACE: {
    bg: 'bg-slate-800/80',
    text: 'text-slate-300',
    border: 'border-slate-700',
    dot: 'bg-slate-400',
  },
  DEBUG: {
    bg: 'bg-blue-950/80',
    text: 'text-blue-400',
    border: 'border-blue-700/60',
    dot: 'bg-blue-400',
  },
  INFO: {
    bg: 'bg-emerald-950/80',
    text: 'text-emerald-400',
    border: 'border-emerald-700/60',
    dot: 'bg-emerald-400',
  },
  WARN: {
    bg: 'bg-amber-950/80',
    text: 'text-amber-400',
    border: 'border-amber-700/60',
    dot: 'bg-amber-400',
  },
  ERROR: {
    bg: 'bg-rose-950/90',
    text: 'text-rose-400',
    border: 'border-rose-700/80',
    dot: 'bg-rose-500',
  },
  FATAL: {
    bg: 'bg-red-950',
    text: 'text-red-200',
    border: 'border-red-600',
    dot: 'bg-red-500 animate-ping',
  },
};

export function LogLevelBadge({ level, size = 'md' }: LogLevelBadgeProps) {
  const color = LEVEL_COLORS[level] || LEVEL_COLORS.INFO;

  const sizeClasses =
    size === 'sm'
      ? 'px-1.5 py-0.5 text-[9px]'
      : size === 'lg'
      ? 'px-2.5 py-1 text-[11px]'
      : 'px-2 py-0.5 text-[10px]';

  return (
    <span
      className={`inline-flex items-center gap-1.5 font-mono uppercase font-bold tracking-wider rounded border ${color.bg} ${color.text} ${color.border} ${sizeClasses} shrink-0`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${color.dot}`} />
      {level}
    </span>
  );
}
