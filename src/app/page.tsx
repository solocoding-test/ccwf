'use client';

import React, { useState, useCallback, useRef, useEffect } from 'react';
import { ReactFlowProvider } from '@xyflow/react';
import { 
  Save, 
  Play, 
  Pause, 
  Square, 
  Download, 
  Upload, 
  History, 
  Settings,
  PanelLeft,
  PanelRight,
  RotateCcw,
  Trash2,
  Copy,
  Plus,
  ChevronDown
} from 'lucide-react';

import { FlowCanvas } from '@/components/FlowCanvas';
import { NodePanel } from '@/components/NodePanel';
import { ConfigPanel } from '@/components/ConfigPanel';
import { LogPanel } from '@/components/LogPanel';
import { InputModal } from '@/components/InputModal';
import { ExportModal } from '@/components/ExportModal';
import { ImportModal } from '@/components/ImportModal';
import { SettingsModal } from '@/components/SettingsModal';
import { RunHistoryModal } from '@/components/RunHistoryModal';

import { useWorkflowStore } from '@/stores/workflowStore';
import { useRuntimeStore } from '@/stores/runtimeStore';
import { WorkflowExecutor, NodeExecutionResult, ExecutionCallbacks } from '@/lib/workflowExecutor';
import { generateId, sanitizeJsonForExport } from '@/lib/utils';
import { WorkflowDefinition, NodeStatus, LogEntry, WorkflowStatus } from '@/types';

export default function FlowForgeApp() {
  const [leftPanelCollapsed, setLeftPanelCollapsed] = useState(false);
  const [rightPanelCollapsed, setRightPanelCollapsed] = useState(false);
  const [logPanelVisible, setLogPanelVisible] = useState(false);
  const [inputModalVisible, setInputModalVisible] = useState(false);
  const [exportModalVisible, setExportModalVisible] = useState(false);
  const [importModalVisible, setImportModalVisible] = useState(false);
  const [settingsModalVisible, setSettingsModalVisible] = useState(false);
  const [runHistoryModalVisible, setRunHistoryModalVisible] = useState(false);
  const [isRunning, setIsRunning] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [workflowName, setWorkflowName] = useState('Untitled Workflow');
  const [workflowDescription, setWorkflowDescription] = useState('');
  
  const executorRef = useRef<WorkflowExecutor | null>(null);
  
  const workflow = useWorkflowStore((state) => state.workflow);
  const setWorkflow = useWorkflowStore((state) => state.setWorkflow);
  const loadWorkflow = useWorkflowStore((state) => state.loadWorkflow);
  const resetWorkflow = useWorkflowStore((state) => state.reset);
  
  const runtimeStatus = useRuntimeStore((state) => state.status);
  const logs = useRuntimeStore((state) => state.logs);
  const totalTokenUsage = useRuntimeStore((state) => state.totalTokenUsage);
  const nodeStatuses = useRuntimeStore((state) => state.nodeStatuses);
  const startRun = useRuntimeStore((state) => state.startRun);
  const stopRun = useRuntimeStore((state) => state.stopRun);
  const pauseRun = useRuntimeStore((state) => state.pauseRun);
  const resumeRun = useRuntimeStore((state) => state.resumeRun);
  const updateNodeStatus = useRuntimeStore((state) => state.updateNodeStatus);
  const updateNodeOutput = useRuntimeStore((state) => state.updateNodeOutput);
  const updateTokenUsage = useRuntimeStore((state) => state.updateTokenUsage);
  const addLog = useRuntimeStore((state) => state.addLog);
  const resetRuntime = useRuntimeStore((state) => state.reset);

  useEffect(() => {
    setWorkflowName(workflow.name);
    setWorkflowDescription(workflow.description || '');
  }, [workflow.name, workflow.description]);

  const handleNameChange = (value: string) => {
    setWorkflowName(value);
    setWorkflow({ name: value });
  };

  const handleDescriptionChange = (value: string) => {
    setWorkflowDescription(value);
    setWorkflow({ description: value });
  };

  const executionCallbacks: ExecutionCallbacks = {
    onNodeStart: (nodeId: string) => {
      updateNodeStatus(nodeId, 'running' as NodeStatus);
      addLog({
        level: 'info',
        nodeId,
        message: 'Starting execution',
      });
    },
    onNodeComplete: (nodeId: string, result: NodeExecutionResult) => {
      updateNodeStatus(
        nodeId,
        result.success ? ('success' as NodeStatus) : ('error' as NodeStatus),
        result.error,
        result.output
      );
      if (result.tokenUsage) {
        updateTokenUsage(nodeId, result.tokenUsage);
      }
    },
    onNodeError: (nodeId: string, error: string) => {
      updateNodeStatus(nodeId, 'error' as NodeStatus, error);
      addLog({
        level: 'error',
        nodeId,
        message: error,
      });
    },
    onLog: (log: Omit<LogEntry, 'timestamp'>) => {
      addLog(log);
    },
    onProgress: (current: number, total: number) => {
      addLog({
        level: 'info',
        message: `Progress: ${current}/${total} nodes`,
        data: { current, total },
      });
    },
  };

  const handleStart = useCallback(async (inputParams: Record<string, unknown> = {}) => {
    if (workflow.nodes.length === 0) {
      addLog({
        level: 'warn',
        message: 'No nodes to execute',
      });
      return;
    }

    const runId = generateId('run');
    startRun(workflow.id, runId);
    setIsRunning(true);
    setLogPanelVisible(true);

    const variables: Record<string, unknown> = {};
    workflow.variables.forEach(v => {
      variables[v.key] = v.value;
    });

    const executor = new WorkflowExecutor(workflow, executionCallbacks);
    executorRef.current = executor;

    addLog({
      level: 'info',
      message: `Starting workflow: ${workflow.name}`,
    });

    try {
      const outputs = await executor.execute(inputParams, variables);
      
      stopRun('success' as WorkflowStatus);
      addLog({
        level: 'info',
        message: 'Workflow completed successfully',
        data: { outputs },
      });
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      stopRun('error' as WorkflowStatus, errorMessage);
      addLog({
        level: 'error',
        message: `Workflow failed: ${errorMessage}`,
        data: { error },
      });
    } finally {
      setIsRunning(false);
      setIsPaused(false);
      executorRef.current = null;
    }
  }, [workflow, startRun, stopRun, addLog, executionCallbacks]);

  const handlePause = useCallback(() => {
    if (executorRef.current) {
      executorRef.current.pause();
      pauseRun();
      setIsPaused(true);
    }
  }, [pauseRun]);

  const handleResume = useCallback(() => {
    if (executorRef.current) {
      executorRef.current.resume();
      resumeRun();
      setIsPaused(false);
    }
  }, [resumeRun]);

  const handleStop = useCallback(() => {
    if (executorRef.current) {
      executorRef.current.stop();
      stopRun('error' as WorkflowStatus, 'User stopped execution');
      setIsRunning(false);
      setIsPaused(false);
      executorRef.current = null;
    }
  }, [stopRun]);

  const handleReset = useCallback(() => {
    resetRuntime();
    setLogPanelVisible(false);
  }, [resetRuntime]);

  const handleSave = useCallback(() => {
    addLog({
      level: 'info',
      message: 'Workflow saved to local storage',
    });
  }, [addLog]);

  const handleExport = useCallback(() => {
    setExportModalVisible(true);
  }, []);

  const handleImport = useCallback(() => {
    setImportModalVisible(true);
  }, []);

  const handleNewWorkflow = useCallback(() => {
    resetWorkflow();
    resetRuntime();
    setLogPanelVisible(false);
  }, [resetWorkflow, resetRuntime]);

  const onImportComplete = useCallback((workflowData: WorkflowDefinition) => {
    loadWorkflow(workflowData);
    resetRuntime();
    setImportModalVisible(false);
  }, [loadWorkflow, resetRuntime]);

  const getExportData = useCallback(() => {
    const exportData = {
      version: '1.0',
      name: workflow.name,
      description: workflow.description || '',
      nodes: workflow.nodes,
      edges: workflow.edges,
      variables: workflow.variables,
    };
    return sanitizeJsonForExport(exportData);
  }, [workflow]);

  const hasInputNodes = workflow.nodes.some(n => n.data.type === 'input');

  return (
    <ReactFlowProvider>
      <div className="h-full flex flex-col">
        <header className="h-14 bg-white border-b border-gray-200 flex items-center justify-between px-4 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-blue-600 rounded-lg flex items-center justify-center">
                <Play className="w-4 h-4 text-white" />
              </div>
              <span className="font-bold text-gray-900">FlowForge</span>
            </div>
            
            <div className="h-6 w-px bg-gray-200" />
            
            <div className="flex flex-col">
              <input
                type="text"
                value={workflowName}
                onChange={(e) => handleNameChange(e.target.value)}
                className="text-sm font-medium text-gray-900 bg-transparent border-none focus:outline-none focus:ring-1 focus:ring-blue-500 rounded px-1 py-0.5 w-48"
                placeholder="Workflow name"
              />
              <input
                type="text"
                value={workflowDescription}
                onChange={(e) => handleDescriptionChange(e.target.value)}
                className="text-xs text-gray-500 bg-transparent border-none focus:outline-none focus:ring-1 focus:ring-blue-500 rounded px-1 py-0.5 w-64"
                placeholder="Description (optional)"
              />
            </div>
          </div>

          <div className="flex items-center gap-2">
            {!isRunning ? (
              <>
                <button
                  onClick={() => hasInputNodes ? setInputModalVisible(true) : handleStart({})}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 text-white text-sm font-medium rounded-md hover:bg-blue-700 transition-colors shadow-sm"
                >
                  <Play className="w-4 h-4" />
                  Run
                </button>
              </>
            ) : (
              <>
                {!isPaused ? (
                  <button
                    onClick={handlePause}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-yellow-500 text-white text-sm font-medium rounded-md hover:bg-yellow-600 transition-colors shadow-sm"
                  >
                    <Pause className="w-4 h-4" />
                    Pause
                  </button>
                ) : (
                  <button
                    onClick={handleResume}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-green-500 text-white text-sm font-medium rounded-md hover:bg-green-600 transition-colors shadow-sm"
                  >
                    <Play className="w-4 h-4" />
                    Resume
                  </button>
                )}
                <button
                  onClick={handleStop}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-red-500 text-white text-sm font-medium rounded-md hover:bg-red-600 transition-colors shadow-sm"
                >
                  <Square className="w-4 h-4" />
                  Stop
                </button>
              </>
            )}

            <div className="h-6 w-px bg-gray-200" />

            <button
              onClick={handleSave}
              className="flex items-center gap-1.5 px-3 py-1.5 text-gray-700 text-sm font-medium rounded-md hover:bg-gray-100 transition-colors"
              title="Save"
            >
              <Save className="w-4 h-4" />
            </button>

            <button
              onClick={handleExport}
              className="flex items-center gap-1.5 px-3 py-1.5 text-gray-700 text-sm font-medium rounded-md hover:bg-gray-100 transition-colors"
              title="Export"
            >
              <Download className="w-4 h-4" />
            </button>

            <button
              onClick={handleImport}
              className="flex items-center gap-1.5 px-3 py-1.5 text-gray-700 text-sm font-medium rounded-md hover:bg-gray-100 transition-colors"
              title="Import"
            >
              <Upload className="w-4 h-4" />
            </button>

            <div className="h-6 w-px bg-gray-200" />

            <button
              onClick={() => setRunHistoryModalVisible(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 text-gray-700 text-sm font-medium rounded-md hover:bg-gray-100 transition-colors"
              title="Run History"
            >
              <History className="w-4 h-4" />
            </button>

            <button
              onClick={() => setSettingsModalVisible(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 text-gray-700 text-sm font-medium rounded-md hover:bg-gray-100 transition-colors"
              title="Settings"
            >
              <Settings className="w-4 h-4" />
            </button>
          </div>
        </header>

        <div className="flex-1 flex overflow-hidden">
          <NodePanel
            className="w-64 flex-shrink-0"
            isCollapsed={leftPanelCollapsed}
            onToggleCollapse={() => setLeftPanelCollapsed(!leftPanelCollapsed)}
          />

          <div className="flex-1 flex flex-col min-w-0">
            <div className="flex-1 relative">
              <FlowCanvas />
              
              <button
                onClick={() => setLeftPanelCollapsed(false)}
                className={cn(
                  'absolute left-2 top-2 z-10 p-2 bg-white border border-gray-200 rounded-md shadow-sm hover:bg-gray-50 transition-colors',
                  !leftPanelCollapsed && 'hidden'
                )}
              >
                <PanelLeft className="w-4 h-4 text-gray-600" />
              </button>
              
              <button
                onClick={() => setRightPanelCollapsed(false)}
                className={cn(
                  'absolute right-2 top-2 z-10 p-2 bg-white border border-gray-200 rounded-md shadow-sm hover:bg-gray-50 transition-colors',
                  !rightPanelCollapsed && 'hidden'
                )}
              >
                <PanelRight className="w-4 h-4 text-gray-600" />
              </button>
            </div>

            {logPanelVisible && (
              <LogPanel
                isVisible={logPanelVisible}
                onClose={() => setLogPanelVisible(false)}
                onReset={handleReset}
                logs={logs}
                tokenUsage={totalTokenUsage}
                status={runtimeStatus}
              />
            )}
          </div>

          <ConfigPanel
            className="w-80 flex-shrink-0"
            isCollapsed={rightPanelCollapsed}
            onToggleCollapse={() => setRightPanelCollapsed(!rightPanelCollapsed)}
          />
        </div>
      </div>

      {inputModalVisible && (
        <InputModal
          isOpen={inputModalVisible}
          onClose={() => setInputModalVisible(false)}
          onRun={handleStart}
          inputNodes={workflow.nodes.filter(n => n.data.type === 'input')}
        />
      )}

      {exportModalVisible && (
        <ExportModal
          isOpen={exportModalVisible}
          onClose={() => setExportModalVisible(false)}
          exportData={getExportData()}
        />
      )}

      {importModalVisible && (
        <ImportModal
          isOpen={importModalVisible}
          onClose={() => setImportModalVisible(false)}
          onImport={onImportComplete}
        />
      )}

      {settingsModalVisible && (
        <SettingsModal
          isOpen={settingsModalVisible}
          onClose={() => setSettingsModalVisible(false)}
        />
      )}

      {runHistoryModalVisible && (
        <RunHistoryModal
          isOpen={runHistoryModalVisible}
          onClose={() => setRunHistoryModalVisible(false)}
        />
      )}
    </ReactFlowProvider>
  );
}
