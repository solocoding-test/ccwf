import { create } from 'zustand';
import { 
  WorkflowRuntimeState, 
  WorkflowStatus, 
  NodeStatus,
  LogEntry,
  NodeData 
} from '@/types';

interface RuntimeState extends WorkflowRuntimeState {
  nodeStatuses: Record<string, NodeStatus>;
  nodeErrors: Record<string, string>;
  isRunning: boolean;
  
  startRun: (workflowId: string, runId: string) => void;
  stopRun: (status: Exclude<WorkflowStatus, 'idle' | 'running' | 'paused'>, errorMessage?: string) => void;
  pauseRun: () => void;
  resumeRun: () => void;
  
  setCurrentNode: (nodeId: string | undefined) => void;
  updateNodeStatus: (nodeId: string, status: NodeStatus, error?: string, output?: unknown) => void;
  updateNodeOutput: (nodeId: string, output: unknown) => void;
  
  addLog: (log: Omit<LogEntry, 'timestamp'>) => void;
  clearLogs: () => void;
  
  updateContext: (updates: Record<string, unknown>) => void;
  setContext: (context: Record<string, unknown>) => void;
  
  updateTokenUsage: (nodeId: string, usage: { input: number; output: number }) => void;
  
  reset: () => void;
}

const generateRunId = () => `run_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

export const useRuntimeStore = create<RuntimeState>((set, get) => ({
  workflowId: '',
  runId: '',
  status: 'idle',
  currentNodeId: undefined,
  context: {},
  nodeOutputs: {},
  logs: [],
  nodeStatuses: {},
  nodeErrors: {},
  isRunning: false,
  totalTokenUsage: {
    input: 0,
    output: 0,
    total: 0
  },

  startRun: (workflowId, runId) =>
    set({
      workflowId,
      runId: runId || generateRunId(),
      status: 'running',
      isRunning: true,
      currentNodeId: undefined,
      context: {},
      nodeOutputs: {},
      logs: [],
      nodeStatuses: {},
      nodeErrors: {},
      startTime: Date.now(),
      endTime: undefined,
      totalTokenUsage: {
        input: 0,
        output: 0,
        total: 0
      }
    }),

  stopRun: (status, errorMessage) =>
    set({
      status,
      isRunning: false,
      currentNodeId: undefined,
      endTime: Date.now(),
      errorMessage
    }),

  pauseRun: () =>
    set({
      status: 'paused',
      isRunning: false
    }),

  resumeRun: () =>
    set({
      status: 'running',
      isRunning: true
    }),

  setCurrentNode: (nodeId) =>
    set({
      currentNodeId: nodeId
    }),

  updateNodeStatus: (nodeId, status, error, output) =>
    set((state) => {
      const updates: Partial<RuntimeState> = {
        nodeStatuses: {
          ...state.nodeStatuses,
          [nodeId]: status
        }
      };

      if (error !== undefined) {
        updates.nodeErrors = {
          ...state.nodeErrors,
          [nodeId]: error
        };
      }

      if (output !== undefined) {
        updates.nodeOutputs = {
          ...state.nodeOutputs,
          [nodeId]: output
        };
      }

      return updates;
    }),

  updateNodeOutput: (nodeId, output) =>
    set((state) => ({
      nodeOutputs: {
        ...state.nodeOutputs,
        [nodeId]: output
      }
    })),

  addLog: (log) =>
    set((state) => ({
      logs: [
        ...state.logs,
        {
          ...log,
          timestamp: Date.now()
        }
      ]
    })),

  clearLogs: () =>
    set({
      logs: []
    }),

  updateContext: (updates) =>
    set((state) => ({
      context: {
        ...state.context,
        ...updates
      }
    })),

  setContext: (context) =>
    set({ context }),

  updateTokenUsage: (nodeId, usage) =>
    set((state) => {
      const currentTotal = state.totalTokenUsage;
      return {
        totalTokenUsage: {
          input: currentTotal.input + usage.input,
          output: currentTotal.output + usage.output,
          total: currentTotal.total + usage.input + usage.output
        }
      };
    }),

  reset: () =>
    set({
      workflowId: '',
      runId: '',
      status: 'idle',
      currentNodeId: undefined,
      context: {},
      nodeOutputs: {},
      logs: [],
      nodeStatuses: {},
      nodeErrors: {},
      isRunning: false,
      startTime: undefined,
      endTime: undefined,
      totalTokenUsage: {
        input: 0,
        output: 0,
        total: 0
      }
    })
}));
