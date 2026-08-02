/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { Component, ErrorInfo, ReactNode } from 'react';
import { logger } from '../../services/loggerService';
import { LogViewerModal } from './LogViewerModal';
import { AlertTriangle, Terminal, RefreshCw } from '../Icon';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
  errorInfo: ErrorInfo | null;
  isLogViewerOpen: boolean;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State;
  public props: Props;
  public setState!: (state: Partial<State> | ((prevState: State) => Partial<State>)) => void;

  constructor(props: Props) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
      errorInfo: null,
      isLogViewerOpen: false,
    };
  }

  public static getDerivedStateFromError(error: Error): Partial<State> {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    this.setState({ errorInfo });

    // Log the fatal crash immediately to LoggerService and persistent ring buffer
    logger.fatal(
      'App',
      'ErrorBoundary',
      `Fatal React Render Crash: ${error.message || 'Unknown Component Error'}`,
      {
        componentStack: errorInfo.componentStack,
        name: error.name,
      },
      error.stack
    );
  }

  private handleReload = () => {
    window.location.reload();
  };

  public render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#07070A] text-slate-200 flex flex-col items-center justify-center p-4 font-mono select-none">
          <div className="max-w-md w-full bg-[#0F0F16] border border-rose-900/60 rounded-2xl p-6 shadow-2xl space-y-5 text-center relative overflow-hidden">
            {/* Top Red Glow Accent */}
            <div className="absolute -top-10 left-1/2 -translate-x-1/2 w-40 h-20 bg-rose-600/20 rounded-full blur-2xl pointer-events-none" />

            <div className="w-14 h-14 bg-rose-950/80 text-rose-400 rounded-2xl border border-rose-800/80 mx-auto flex items-center justify-center shadow-lg">
              <AlertTriangle className="w-7 h-7" />
            </div>

            <div>
              <span className="px-2.5 py-0.5 rounded text-[9px] font-bold uppercase bg-rose-950 text-rose-300 border border-rose-800 inline-block mb-2">
                CRASH DETECTED
              </span>
              <h2 className="text-base font-bold text-white uppercase tracking-wider">
                Aplikasi Mengalami Kendala
              </h2>
              <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                Aplikasi menemukan kesalahan fatal pada tampilan. Semua kejadian telah otomatis dicatat ke dalam **Developer Log**.
              </p>
            </div>

            {/* Error Message Box */}
            <div className="p-3 bg-[#160B0E] border border-rose-900/40 rounded-xl text-left text-[11px] font-mono text-rose-300 overflow-x-auto max-h-32 custom-scrollbar break-words">
              {this.state.error?.message || 'Unknown Crash Error'}
            </div>

            {/* Action Buttons */}
            <div className="space-y-2 pt-1">
              <button
                type="button"
                onClick={() => this.setState({ isLogViewerOpen: true })}
                className="w-full py-2.5 px-4 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-mono font-bold uppercase tracking-wider transition flex items-center justify-center gap-2 shadow cursor-pointer"
              >
                <Terminal className="w-4 h-4" />
                <span>Buka Application Logs (In-App)</span>
              </button>

              <button
                type="button"
                onClick={this.handleReload}
                className="w-full py-2.5 px-4 bg-[#181824] hover:bg-[#222232] text-slate-300 border border-[#2A2A3C] rounded-xl text-xs font-mono font-bold uppercase tracking-wider transition flex items-center justify-center gap-2 cursor-pointer"
              >
                <RefreshCw className="w-4 h-4 text-slate-400" />
                <span>Muat Ulang Aplikasi</span>
              </button>
            </div>
          </div>

          {/* Log Viewer Modal */}
          <LogViewerModal
            isOpen={this.state.isLogViewerOpen}
            onClose={() => this.setState({ isLogViewerOpen: false })}
            currentLang="id"
          />
        </div>
      );
    }

    return this.props.children;
  }
}
