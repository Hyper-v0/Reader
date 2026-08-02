/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useCallback, useMemo } from 'react';
import { logger } from '../services/loggerService';
import { LogEntry, LogFilterOptions, LogLevel, LogModule, LoggerStats } from '../types/logger';

export function useLogger(initialFilter?: LogFilterOptions) {
  const [filter, setFilter] = useState<LogFilterOptions>(initialFilter || {});
  const [logs, setLogs] = useState<LogEntry[]>(() => logger.getAllLogs());
  const [stats, setStats] = useState<LoggerStats>(() => logger.getStats());
  const [isDevMode, setIsDevModeState] = useState<boolean>(() => logger.isDevMode());

  const refresh = useCallback(() => {
    const all = logger.getAllLogs();
    setLogs(all);
    setStats(logger.getStats());
    setIsDevModeState(logger.isDevMode());
  }, []);

  useEffect(() => {
    refresh();
    const unsubscribe = logger.subscribe(() => {
      refresh();
    });
    return unsubscribe;
  }, [refresh]);

  const filteredLogs = useMemo(() => {
    return logger.getFilteredLogs(filter);
  }, [logs, filter]);

  const clearLogs = useCallback(() => {
    logger.clearLogs();
  }, []);

  const setDevMode = useCallback((enabled: boolean) => {
    logger.setDevMode(enabled);
  }, []);

  const toggleLevelFilter = useCallback((level: LogLevel) => {
    setFilter((prev) => {
      const currentLevels = prev.levels || [];
      if (currentLevels.includes(level)) {
        const next = currentLevels.filter((l) => l !== level);
        return { ...prev, levels: next.length > 0 ? next : undefined };
      } else {
        return { ...prev, levels: [...currentLevels, level] };
      }
    });
  }, []);

  const toggleModuleFilter = useCallback((module: LogModule) => {
    setFilter((prev) => {
      const currentModules = prev.modules || [];
      if (currentModules.includes(module)) {
        const next = currentModules.filter((m) => m !== module);
        return { ...prev, modules: next.length > 0 ? next : undefined };
      } else {
        return { ...prev, modules: [...currentModules, module] };
      }
    });
  }, []);

  const setSearchQuery = useCallback((query: string) => {
    setFilter((prev) => ({ ...prev, searchQuery: query }));
  }, []);

  const resetFilters = useCallback(() => {
    setFilter({});
  }, []);

  return {
    logs,
    filteredLogs,
    stats,
    filter,
    setFilter,
    toggleLevelFilter,
    toggleModuleFilter,
    setSearchQuery,
    resetFilters,
    clearLogs,
    isDevMode,
    setDevMode,
  };
}
