/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { LogEntry } from '../types/logger';

function getFormattedTimestampForFilename(date: Date): { yyyyMmDdHhMm: string; yyyyMmDd: string } {
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  const hh = String(date.getHours()).padStart(2, '0');
  const min = String(date.getMinutes()).padStart(2, '0');

  return {
    yyyyMmDdHhMm: `${yyyy}-${mm}-${dd}-${hh}-${min}`,
    yyyyMmDd: `${yyyy}-${mm}-${dd}`,
  };
}

/**
 * Triggers browser download for a Blob file
 */
function downloadFile(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, 300);
}

/**
 * Exports logs as formatted JSON file
 */
export function exportLogsAsJSON(logs: LogEntry[]): void {
  const now = new Date();
  const { yyyyMmDdHhMm } = getFormattedTimestampForFilename(now);
  const filename = `reader-log-${yyyyMmDdHhMm}.json`;

  const payload = {
    appName: 'Reader',
    exportedAt: now.toISOString(),
    totalEntries: logs.length,
    logs: logs,
  };

  const jsonString = JSON.stringify(payload, null, 2);
  const blob = new Blob([jsonString], { type: 'application/json;charset=utf-8;' });
  downloadFile(blob, filename);
}

/**
 * Exports logs as readable formatted TXT file
 */
export function exportLogsAsTXT(logs: LogEntry[]): void {
  const now = new Date();
  const { yyyyMmDd } = getFormattedTimestampForFilename(now);
  const filename = `reader-log-${yyyyMmDd}.txt`;

  let textContent = `====================================================\n`;
  textContent += `APPLICATION LOG REPORT - READER MANHWA LOKAL\n`;
  textContent += `Generated At: ${now.toLocaleString()}\n`;
  textContent += `Total Entries: ${logs.length}\n`;
  textContent += `====================================================\n\n`;

  logs.forEach((log) => {
    textContent += `────────────────────────────\n`;
    textContent += `${log.timestampFormatted} | ${log.dateFormatted}\n`;
    textContent += `LEVEL    : ${log.level}\n`;
    textContent += `MODULE   : ${log.module}\n`;
    textContent += `FUNCTION : ${log.functionName}\n`;
    textContent += `MESSAGE  : ${log.message}\n`;

    if (log.metadata && Object.keys(log.metadata).length > 0) {
      textContent += `METADATA : ${JSON.stringify(log.metadata, null, 2)}\n`;
    }

    if (log.stack) {
      textContent += `STACK    : \n${log.stack}\n`;
    }
    textContent += `\n`;
  });

  const blob = new Blob([textContent], { type: 'text/plain;charset=utf-8;' });
  downloadFile(blob, filename);
}

/**
 * Copies a single log entry to clipboard formatted
 */
export async function copyLogToClipboard(log: LogEntry): Promise<boolean> {
  const content = `[${log.timestampFormatted}] [${log.level}] [${log.module}::${log.functionName}] ${log.message}` +
    (log.metadata ? `\nMetadata: ${JSON.stringify(log.metadata, null, 2)}` : '') +
    (log.stack ? `\nStack:\n${log.stack}` : '');

  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(content);
      return true;
    }
  } catch (err) {
    // Fallback below
  }

  return fallbackCopyTextToClipboard(content);
}

/**
 * Copies all logs to clipboard as formatted text
 */
export async function copyAllLogsToClipboard(logs: LogEntry[]): Promise<boolean> {
  let content = logs.map((log) => {
    return `[${log.timestampFormatted}] [${log.level}] [${log.module}::${log.functionName}] ${log.message}` +
      (log.metadata ? ` | Metadata: ${JSON.stringify(log.metadata)}` : '');
  }).join('\n');

  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(content);
      return true;
    }
  } catch (err) {
    // Fallback below
  }

  return fallbackCopyTextToClipboard(content);
}

function fallbackCopyTextToClipboard(text: string): boolean {
  try {
    const textArea = document.createElement('textarea');
    textArea.value = text;
    textArea.style.position = 'fixed';
    textArea.style.left = '-999999px';
    textArea.style.top = '-999999px';
    document.body.appendChild(textArea);
    textArea.focus();
    textArea.select();
    const successful = document.execCommand('copy');
    document.body.removeChild(textArea);
    return successful;
  } catch (err) {
    return false;
  }
}
