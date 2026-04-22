'use client';

import React, { useState } from 'react';
import { X, Play, History, Clock, CheckCircle, XCircle, ChevronRight, Trash2 } from 'lucide-react';
import { WorkflowStatus, RunHistoryEntry } from '@/types';
import { cn } from '@/lib/utils';

interface RunHistoryModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const statusConfig: Record<WorkflowStatus, { icon: React.ReactNode; color: string; bg: string }> = {
  running: { icon: <Clock className="w-4 h-4" />, color: 'text-blue-600', bg: 'bg-blue-50' },
  success: { icon: <CheckCircle className="w-4 h-4" />, color: 'text-green-600', bg: 'bg-green-50' },
  error: { icon: <XCircle className="w-4 h-4" />, color: 'text-red-600', bg: 'bg-red-50' },
  paused: { icon: <Clock className="w-4 h-4" />, color: 'text-yellow-600', bg: 'bg-yellow-50' },
  idle: { icon: <Clock className="w-4 h-4" />, color: 'text-gray-600', bg: 'bg-gray-50' },
};

const mockHistory: RunHistoryEntry[] = [
  {
    id: 'run_1',
    workflowId: 'wf_1',
    workflowSnapshot: {
      id: 'wf_1',
      name: 'Document Analysis',
      description: '',
      nodes: [],
      edges: [],
      variables: [],
      createdAt: new Date(),
      updatedAt: new Date(),
    },
    inputParams: { query: 'Analyze this document' },
    nodeOutputs: {},
    status: 'success',
    totalDurationMs: 4523,
    tokenUsage: { input: 1250, output: 850, total: 2100 },
    createdAt: new Date(Date.now() - 1000 * 60 * 30),
  },
  {
    id: 'run_2',
    workflowId: 'wf_2',
    workflowSnapshot: {
      id: 'wf_2',
      name: 'Code Review Agent',
      description: '',
      nodes: [],
      edges: [],
      variables: [],
      createdAt: new Date(),
      updatedAt: new Date(),
    },
    inputParams: { file: 'main.ts' },
    nodeOutputs: {},
    status: 'error',
    totalDurationMs: 2341,
    tokenUsage: { input: 890, output: 120, total: 1010 },
    errorMessage: 'Agent execution timed out',
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 2),
  },
  {
    id: 'run_3',
    workflowId: 'wf_1',
    workflowSnapshot: {
      id: 'wf_1',
      name: 'Document Analysis',
      description: '',
      nodes: [],
      edges: [],
      variables: [],
      createdAt: new Date(),
      updatedAt: new Date(),
    },
    inputParams: { query: 'Summarize this report' },
    nodeOutputs: {},
    status: 'success',
    totalDurationMs: 6789,
    tokenUsage: { input: 2100, output: 1560, total: 3660 },
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24),
  },
];

export function RunHistoryModal({ isOpen, onClose }: RunHistoryModalProps) {
  const [selectedRun, setSelectedRun] = useState<string | null>(null);
  const [history, setHistory] = useState<RunHistoryEntry[]>(mockHistory);

  const formatDate = (date: Date) => {
    return date.toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const formatDuration = (ms: number) => {
    if (ms < 1000) return `${ms}ms`;
    if (ms < 60000) return `${(ms / 1000).toFixed(1)}s`;
    return `${Math.floor(ms / 60000)}m ${Math.floor((ms % 60000) / 1000)}s`;
  };

  const handleDeleteRun = (id: string) => {
    setHistory((prev) => prev.filter((h) => h.id !== id));
    if (selectedRun === id) {
      setSelectedRun(null);
    }
  };

  const selectedRunData = history.find((h) => h.id === selectedRun);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-4xl max-h-[85vh] flex flex-col m-4">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
          <div className="flex items-center gap-2">
            <History className="w-5 h-5 text-gray-600" />
            <h2 className="text-lg font-semibold text-gray-900">Run History</h2>
          </div>
          <button
            onClick={onClose}
            className="p-1 hover:bg-gray-100 rounded-md transition-colors"
          >
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        <div className="flex-1 overflow-hidden flex">
          <div className={cn(
            'overflow-y-auto border-r border-gray-200',
            selectedRun ? 'w-80' : 'w-full'
          )}>
            {history.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full py-12 text-gray-500">
                <History className="w-12 h-12 text-gray-300 mb-3" />
                <p className="text-sm">No runs yet</p>
                <p className="text-xs text-gray-400 mt-1">
                  Run a workflow to see it here
                </p>
              </div>
            ) : (
              <div className="divide-y divide-gray-100">
                {history.map((run) => {
                  const config = statusConfig[run.status];
                  const isSelected = selectedRun === run.id;

                  return (
                    <button
                      key={run.id}
                      onClick={() => setSelectedRun(run.id)}
                      className={cn(
                        'w-full text-left p-4 hover:bg-gray-50 transition-colors group',
                        isSelected && 'bg-blue-50 hover:bg-blue-50'
                      )}
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-gray-900 truncate">
                            {run.workflowSnapshot.name}
                          </p>
                          <p className="text-xs text-gray-500 mt-0.5">
                            {formatDate(run.createdAt)}
                          </p>
                          {run.totalDurationMs && (
                            <p className="text-xs text-gray-500 mt-0.5">
                              Duration: {formatDuration(run.totalDurationMs)}
                            </p>
                          )}
                        </div>

                        <div className="flex items-center gap-2 ml-3">
                          <span className={cn(
                            'flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium',
                            config.bg,
                            config.color
                          )}>
                            {config.icon}
                            {run.status}
                          </span>
                          <ChevronRight className={cn(
                            'w-4 h-4 transition-colors',
                            isSelected ? 'text-blue-500' : 'text-gray-400 opacity-0 group-hover:opacity-100'
                          )} />
                        </div>
                      </div>

                      {run.tokenUsage && (
                        <div className="flex items-center gap-3 mt-2 text-xs text-gray-500">
                          <span>In: {run.tokenUsage.input}</span>
                          <span>Out: {run.tokenUsage.output}</span>
                          <span>Total: {run.tokenUsage.total}</span>
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {selectedRunData && (
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="text-base font-semibold text-gray-900">
                    {selectedRunData.workflowSnapshot.name}
                  </h3>
                  <p className="text-sm text-gray-500 mt-1">
                    Run ID: {selectedRunData.id}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-blue-600 bg-blue-50 rounded-md hover:bg-blue-100 transition-colors"
                  >
                    <Play className="w-3.5 h-3.5" />
                    Replay
                  </button>
                  <button
                    onClick={() => handleDeleteRun(selectedRunData.id)}
                    className="p-1.5 text-red-500 hover:bg-red-50 rounded-md transition-colors"
                    title="Delete this run"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div className="p-3 bg-gray-50 rounded-lg">
                  <p className="text-xs text-gray-500">Status</p>
                  <div className={cn(
                    'flex items-center gap-1.5 mt-1 text-sm font-medium',
                    statusConfig[selectedRunData.status].color
                  )}>
                    {statusConfig[selectedRunData.status].icon}
                    {selectedRunData.status}
                  </div>
                </div>

                <div className="p-3 bg-gray-50 rounded-lg">
                  <p className="text-xs text-gray-500">Duration</p>
                  <p className="text-sm font-medium text-gray-900 mt-1">
                    {selectedRunData.totalDurationMs
                      ? formatDuration(selectedRunData.totalDurationMs)
                      : '-'}
                  </p>
                </div>

                <div className="p-3 bg-gray-50 rounded-lg">
                  <p className="text-xs text-gray-500">Tokens</p>
                  <p className="text-sm font-medium text-gray-900 mt-1">
                    {selectedRunData.tokenUsage?.total ?? '-'}
                  </p>
                </div>
              </div>

              {selectedRunData.errorMessage && (
                <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
                  <p className="text-sm font-medium text-red-800">Error</p>
                  <p className="text-sm text-red-700 mt-1">
                    {selectedRunData.errorMessage}
                  </p>
                </div>
              )}

              <div>
                <p className="text-sm font-medium text-gray-700 mb-2">
                  Input Parameters
                </p>
                <pre className="p-3 bg-gray-900 text-gray-100 rounded-lg text-xs font-mono overflow-x-auto">
                  {JSON.stringify(selectedRunData.inputParams, null, 2)}
                </pre>
              </div>

              {Object.keys(selectedRunData.nodeOutputs).length > 0 && (
                <div>
                  <p className="text-sm font-medium text-gray-700 mb-2">
                    Node Outputs
                  </p>
                  <pre className="p-3 bg-gray-900 text-gray-100 rounded-lg text-xs font-mono overflow-x-auto">
                    {JSON.stringify(selectedRunData.nodeOutputs, null, 2)}
                  </pre>
                </div>
              )}

              <div className="pt-4 border-t border-gray-200">
                <p className="text-xs text-gray-500">
                  Started: {formatDate(selectedRunData.createdAt)}
                </p>
                {selectedRunData.workspacePath && (
                  <p className="text-xs text-gray-500 mt-1">
                    Workspace: {selectedRunData.workspacePath}
                  </p>
                )}
              </div>
            </div>
          )}
        </div>

        <div className="flex items-center justify-between px-6 py-4 border-t border-gray-200 bg-gray-50 rounded-b-xl">
          <p className="text-xs text-gray-500">
            {history.length} run{history.length !== 1 ? 's' : ''} found
          </p>
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
