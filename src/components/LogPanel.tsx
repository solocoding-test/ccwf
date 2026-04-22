'use client';

import React from 'react';
import { X, Play, RotateCcw, Clipboard, Download, Share2 } from 'lucide-react';
import { cn } from '@/lib/utils';

interface LogPanelProps {
  isVisible: boolean;
  onClose: () => void;
  onReset: () => void;
  logs: any[];
  tokenUsage: {
    input: number;
    output: number;
    total: number;
  };
  status: string;
}

const levelColors = {
  info: 'text-blue-600',
  warn: 'text-yellow-600',
  error: 'text-red-600',
  debug: 'text-gray-500',
};

const levelBackgrounds = {
  info: 'bg-blue-50',
  warn: 'bg-yellow-50',
  error: 'bg-red-50',
  debug: 'bg-gray-50',
};

export function LogPanel({ isVisible, onClose, onReset, logs, tokenUsage, status }: LogPanelProps) {
  const logRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    if (logRef.current) {
      logRef.current.scrollTop = logRef.current.scrollHeight;
    }
  }, [logs]);

  if (!isVisible) return null;

  const formatTime = (timestamp: number) => {
    const date = new Date(timestamp);
    return date.toLocaleTimeString();
  };

  return (
    <div className="h-64 border-t border-gray-200 bg-white flex flex-col">
      <div className="flex items-center justify-between px-4 py-2 border-b border-gray-200 bg-gray-50">
        <div className="flex items-center gap-4">
          <span className="text-sm font-medium text-gray-700">Execution Logs</span>
          
          <span className={cn(
            'text-xs px-2 py-0.5 rounded-full',
            status === 'running' && 'bg-blue-100 text-blue-700',
            status === 'success' && 'bg-green-100 text-green-700',
            status === 'error' && 'bg-red-100 text-red-700',
            status === 'paused' && 'bg-yellow-100 text-yellow-700',
            status === 'idle' && 'bg-gray-100 text-gray-700',
          )}>
            {status.toUpperCase()}
          </span>
          
          {tokenUsage.total > 0 && (
            <span className="text-xs text-gray-500">
              Tokens: {tokenUsage.total} (in: {tokenUsage.input}, out: {tokenUsage.output})
            </span>
          )}
        </div>
        
        <div className="flex items-center gap-2">
          <button
            onClick={onReset}
            className="flex items-center gap-1 px-2 py-1 text-xs text-gray-600 hover:bg-gray-200 rounded transition-colors"
          >
            <RotateCcw className="w-3 h-3" />
            Clear
          </button>
          <button
            onClick={onClose}
            className="p-1 hover:bg-gray-200 rounded transition-colors"
          >
            <X className="w-4 h-4 text-gray-500" />
          </button>
        </div>
      </div>
      
      <div
        ref={logRef}
        className="flex-1 overflow-y-auto p-2 space-y-1 font-mono text-xs"
      >
        {logs.length === 0 ? (
          <div className="flex items-center justify-center h-full text-gray-400">
            No logs yet
          </div>
        ) : (
          logs.map((log, index) => (
            <div
              key={index}
              className={cn(
                'px-2 py-1 rounded',
                levelBackgrounds[log.level as keyof typeof levelBackgrounds] || 'bg-gray-50'
              )}
            >
              <span className="text-gray-400">[{formatTime(log.timestamp)}]</span>
              <span className={cn(
                'ml-1 font-medium',
                levelColors[log.level as keyof typeof levelColors] || 'text-gray-600'
              )}>
                [{log.level.toUpperCase()}]
              </span>
              {log.nodeId && (
                <span className="ml-1 text-gray-500">[{log.nodeId.substring(0, 8)}]</span>
              )}
              <span className="ml-1 text-gray-700">{log.message}</span>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
