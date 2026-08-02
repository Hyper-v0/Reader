/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { LogEntry, LogFilterOptions, LogLevel, LogModule, LoggerStats } from '../types/logger';
import { safeLocalStorage } from '../utils/storage';

const MAX_LOGS = 5000;
const PERSIST_LOGS_LIMIT = 500; // Persist up to 500 recent logs to survived reloads/crashes
const DEV_MODE_STORAGE_KEY = 'manhwa-reader-dev-mode';
const LOGS_STORAGE_KEY = 'manhwa-reader-logs-ringbuffer';

const SENSITIVE_KEY_PATTERNS = [
  /pass(word)?/i,
  /secret/i,
  /token/i,
  /auth(orization)?/i,
  /key/i,
  /cookie/i,
  /session/i,
  /credential/i,
  /bearer/i
];

/**
 * Mask sensitive string values or keys inside object metadata to maintain security.
 */
function maskSensitiveData(data: any, depth = 0): any {
  if (data === null || data === undefined) return data;
  if (depth > 5) return '[OBJECT_TOO_DEEP]';

  if (typeof data === 'string') {
    // Mask authorization headers or bearer tokens inside strings
    if (data.toLowerCase().startsWith('bearer ') && data.length > 12) {
      return 'Bearer ' + '•'.repeat(Math.min(16, data.length - 7));
    }
    return data;
  }

  if (typeof data === 'number' || typeof data === 'boolean') {
    return data;
  }

  if (Array.isArray(data)) {
    return data.map((item) => maskSensitiveData(item, depth + 1));
  }

  if (typeof data === 'object') {
    const maskedObj: Record<string, any> = {};
    for (const key of Object.keys(data)) {
      const isSensitiveKey = SENSITIVE_KEY_PATTERNS.some((pattern) => pattern.test(key));
      if (isSensitiveKey) {
        maskedObj[key] = '***MASKED_SENSITIVE_DATA***';
      } else {
        maskedObj[key] = maskSensitiveData(data[key], depth + 1);
      }
    }
    return maskedObj;
  }

  return String(data);
}

/**
 * Format local timestamp cleanly: HH:mm:ss.SSS or HH:mm:ss
 */
function formatLocalTime(date: Date, includeMs = true): string {
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  const seconds = String(date.getSeconds()).padStart(2, '0');
  if (includeMs) {
    const ms = String(date.getMilliseconds()).padStart(3, '0');
    return `${hours}:${minutes}:${seconds}.${ms}`;
  }
  return `${hours}:${minutes}:${seconds}`;
}

function formatLocalDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

class LoggerService {
  private logs: LogEntry[] = [];
  private listeners: Set<() => void> = new Set();
  private devModeUnlocked: boolean = false;
  private logIdCounter: number = 0;

  constructor() {
    // Read dev mode preference
    try {
      this.devModeUnlocked = safeLocalStorage.getItem(DEV_MODE_STORAGE_KEY) === 'true';
    } catch {
      this.devModeUnlocked = false;
    }

    // Restore persisted logs from previous session/crash if available
    try {
      const saved = safeLocalStorage.getItem(LOGS_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          this.logs = parsed.slice(-PERSIST_LOGS_LIMIT);
        }
      }
    } catch {
      // Ignore parse failure
    }

    // Capture initial system startup log
    this.info('App', 'LoggerService', 'Developer Logger Service initialized', {
      maxBufferCapacity: MAX_LOGS,
      devModeEnabled: this.devModeUnlocked,
      restoredPreviousLogsCount: this.logs.length,
      userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : 'Server/Unknown',
    });

    // Attach global unhandled error handlers
    this.setupGlobalHandlers();
  }

  private setupGlobalHandlers() {
    if (typeof window === 'undefined') return;

    window.addEventListener('error', (event: ErrorEvent) => {
      try {
        this.error(
          'App',
          'UnhandledWindowError',
          event.message || 'Unknown Global Script Error',
          {
            filename: event.filename,
            lineno: event.lineno,
            colno: event.colno,
          },
          event.error?.stack
        );
      } catch {
        // Prevent logger error loops
      }
    });

    window.addEventListener('unhandledrejection', (event: PromiseRejectionEvent) => {
      try {
        const reason = event.reason;
        const message =
          typeof reason === 'string'
            ? reason
            : reason?.message || 'Unhandled Promise Rejection';
        const stack = reason?.stack;

        this.error(
          'App',
          'UnhandledPromiseRejection',
          message,
          { reason: typeof reason === 'object' ? maskSensitiveData(reason) : reason },
          stack
        );
      } catch {
        // Prevent logger error loops
      }
    });
  }

  public isDevMode(): boolean {
    return this.devModeUnlocked;
  }

  public setDevMode(enabled: boolean): void {
    this.devModeUnlocked = enabled;
    safeLocalStorage.setItem(DEV_MODE_STORAGE_KEY, enabled ? 'true' : 'false');
    this.info('App', 'LoggerService', `Developer Mode set to ${enabled}`, { enabled });
    this.notifyListeners();
  }

  private notifyListeners(): void {
    this.listeners.forEach((listener) => {
      try {
        listener();
      } catch (err) {
        // Ignore subscriber errors
      }
    });
  }

  public subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private addLog(
    level: LogLevel,
    module: LogModule,
    functionName: string,
    message: string,
    metadata?: Record<string, any>,
    stack?: string
  ): void {
    try {
      // Production Mode Filters
      // TRACE is ignored in Production if dev mode is off
      if (!this.devModeUnlocked && level === 'TRACE') {
        return;
      }

      const now = new Date();
      this.logIdCounter += 1;
      const id = `${now.getTime()}-${this.logIdCounter}`;

      const maskedMeta = metadata ? maskSensitiveData(metadata) : undefined;
      const maskedMessage = typeof message === 'string' ? maskSensitiveData(message) : String(message);

      const entry: LogEntry = {
        id,
        timestampFormatted: formatLocalTime(now),
        dateFormatted: formatLocalDate(now),
        isoTimestamp: now.toISOString(),
        timeRaw: now.getTime(),
        level,
        module,
        functionName: functionName || 'anonymous',
        message: maskedMessage,
        metadata: maskedMeta,
        stack,
      };

      // Ring Buffer Push & Shift
      this.logs.push(entry);
      if (this.logs.length > MAX_LOGS) {
        this.logs.shift(); // Remove oldest log to prevent memory leaks
      }

      // Persist latest logs to localStorage so they survive crashes/reloads
      this.persistLogsToStorage();

      // Output to Browser Console for developer inspectability
      this.outputToConsole(entry);

      // Notify subscribers for realtime UI updates
      this.notifyListeners();
    } catch (err) {
      // Fallback silently so Logger never crashes the app
      console.warn('LoggerService failed to process log entry:', err);
    }
  }

  private outputToConsole(entry: LogEntry): void {
    if (typeof console === 'undefined') return;

    const prefix = `[${entry.timestampFormatted}] [${entry.level}] [${entry.module}::${entry.functionName}]:`;
    const args: any[] = [prefix, entry.message];
    if (entry.metadata) args.push(entry.metadata);
    if (entry.stack) args.push(`\nStack:\n${entry.stack}`);

    switch (entry.level) {
      case 'TRACE':
        console.trace(...args);
        break;
      case 'DEBUG':
        console.debug(...args);
        break;
      case 'INFO':
        console.log(...args);
        break;
      case 'WARN':
        console.warn(...args);
        break;
      case 'ERROR':
      case 'FATAL':
        console.error(...args);
        break;
      default:
        console.log(...args);
    }
  }

  // --- Public Logger API ---

  public trace(module: LogModule, functionName: string, message: string, metadata?: Record<string, any>): void {
    this.addLog('TRACE', module, functionName, message, metadata);
  }

  public debug(module: LogModule, functionName: string, message: string, metadata?: Record<string, any>): void {
    this.addLog('DEBUG', module, functionName, message, metadata);
  }

  public info(module: LogModule, functionName: string, message: string, metadata?: Record<string, any>): void {
    this.addLog('INFO', module, functionName, message, metadata);
  }

  public warn(module: LogModule, functionName: string, message: string, metadata?: Record<string, any>): void {
    this.addLog('WARN', module, functionName, message, metadata);
  }

  public error(module: LogModule, functionName: string, message: string, metadata?: Record<string, any>, stack?: string): void {
    this.addLog('ERROR', module, functionName, message, metadata, stack);
  }

  public fatal(module: LogModule, functionName: string, message: string, metadata?: Record<string, any>, stack?: string): void {
    this.addLog('FATAL', module, functionName, message, metadata, stack);
  }

  public getAllLogs(): LogEntry[] {
    return [...this.logs];
  }

  public getFilteredLogs(options: LogFilterOptions): LogEntry[] {
    return this.logs.filter((log) => {
      // Filter by Level
      if (options.levels && options.levels.length > 0) {
        if (!options.levels.includes(log.level)) {
          return false;
        }
      }

      // Filter by Module
      if (options.modules && options.modules.length > 0) {
        if (!options.modules.includes(log.module)) {
          return false;
        }
      }

      // Realtime Search Query across module, function, message, metadata
      if (options.searchQuery && options.searchQuery.trim() !== '') {
        const query = options.searchQuery.toLowerCase().trim();
        const inModule = log.module.toLowerCase().includes(query);
        const inFunction = log.functionName.toLowerCase().includes(query);
        const inMessage = log.message.toLowerCase().includes(query);
        const inLevel = log.level.toLowerCase().includes(query);
        const inMetadata = log.metadata ? JSON.stringify(log.metadata).toLowerCase().includes(query) : false;

        if (!inModule && !inFunction && !inMessage && !inLevel && !inMetadata) {
          return false;
        }
      }

      return true;
    });
  }

  public getStats(): LoggerStats {
    const stats: LoggerStats = {
      total: this.logs.length,
      trace: 0,
      debug: 0,
      info: 0,
      warn: 0,
      error: 0,
      fatal: 0,
    };

    for (const log of this.logs) {
      switch (log.level) {
        case 'TRACE':
          stats.trace++;
          break;
        case 'DEBUG':
          stats.debug++;
          break;
        case 'INFO':
          stats.info++;
          break;
        case 'WARN':
          stats.warn++;
          break;
        case 'ERROR':
          stats.error++;
          break;
        case 'FATAL':
          stats.fatal++;
          break;
      }
    }

    return stats;
  }

  private persistLogsToStorage(): void {
    try {
      const logsToSave = this.logs.slice(-PERSIST_LOGS_LIMIT);
      safeLocalStorage.setItem(LOGS_STORAGE_KEY, JSON.stringify(logsToSave));
    } catch {
      // Ignore quota errors
    }
  }

  public clearLogs(): void {
    this.logs = [];
    safeLocalStorage.removeItem(LOGS_STORAGE_KEY);
    this.info('App', 'LoggerService', 'All application logs cleared by user');
    this.notifyListeners();
  }
}

export const logger = new LoggerService();
