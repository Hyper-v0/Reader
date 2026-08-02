/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type LogLevel = 'TRACE' | 'DEBUG' | 'INFO' | 'WARN' | 'ERROR' | 'FATAL';

export type LogModule =
  | 'App'
  | 'Database'
  | 'Library'
  | 'Import'
  | 'Reader'
  | 'Cache'
  | 'Image'
  | 'Settings'
  | 'Performance';

export interface LogEntry {
  id: string;
  timestampFormatted: string; // Format e.g., "04:15:22" or "14:15:22.345"
  dateFormatted: string;      // Format e.g., "2026-07-29"
  isoTimestamp: string;        // Full ISO 8601 string
  timeRaw: number;             // Date.now() timestamp
  level: LogLevel;
  module: LogModule;
  functionName: string;
  message: string;
  metadata?: Record<string, any>;
  stack?: string;
}

export interface LogFilterOptions {
  levels?: LogLevel[];
  modules?: LogModule[];
  searchQuery?: string;
}

export interface LoggerStats {
  total: number;
  trace: number;
  debug: number;
  info: number;
  warn: number;
  error: number;
  fatal: number;
}
