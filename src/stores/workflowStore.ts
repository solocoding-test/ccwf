import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { 
  WorkflowDefinition, 
  WorkflowVariable,
  NodeData,
  NodeType 
} from '@/types';

interface WorkflowState {
  workflow: WorkflowDefinition;
  selectedNodeId: string | null;
  
  setWorkflow: (workflow: Partial<WorkflowDefinition>) => void;
  setSelectedNodeId: (nodeId: string | null) => void;
  
  addNode: (nodeType: NodeType, position: { x: number; y: number }) => string;
  updateNode: (nodeId: string, updates: Partial<{ data: NodeData; position: { x: number; y: number } }>) => void;
  deleteNode: (nodeId: string) => void;
  duplicateNode: (nodeId: string) => string | null;
  
  addEdge: (source: string, target: string, sourceHandle?: string, targetHandle?: string) => void;
  updateEdge: (edgeId: string, updates: Partial<{ source: string; target: string }>) => void;
  deleteEdge: (edgeId: string) => void;
  
  addVariable: (key: string, value: WorkflowVariable['value']) => void;
  updateVariable: (key: string, value: WorkflowVariable['value']) => void;
  deleteVariable: (key: string) => void;
  
  reset: () => void;
  loadWorkflow: (workflow: WorkflowDefinition) => void;
}

const generateId = () => `node_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

const createDefaultNodeData = (type: NodeType): NodeData => {
  switch (type) {
    case 'input':
      return {
        label: 'Input',
        type: 'input',
        config: {
          parameters: [
            { key: 'input', label: 'Input', type: 'text', required: true }
          ]
        }
      };
    case 'output':
      return {
        label: 'Output',
        type: 'output',
        config: {
          format: 'markdown',
          aggregateMode: false
        }
      };
    case 'agent':
      return {
        label: 'Agent',
        type: 'agent',
        config: {
          systemPrompt: '',
          taskPrompt: '',
          model: 'claude-sonnet-4-6',
          maxTokens: 4096,
          temperature: 0.7,
          allowedTools: [],
          requireApproval: false,
          timeoutSeconds: 120,
          retryCount: 0,
          onError: 'stop'
        }
      };
    case 'condition':
      return {
        label: 'Condition',
        type: 'condition',
        config: {
          mode: 'expression',
          branches: [
            { id: 'branch_1', label: 'Condition 1', expression: '' },
            { id: 'default', label: 'Default' }
          ]
        }
      };
    case 'transform':
      return {
        label: 'Transform',
        type: 'transform',
        config: {
          type: 'jsonpath',
          jsonpath: '$.data'
        }
      };
    case 'loop':
      return {
        label: 'Loop',
        type: 'loop',
        config: {
          mode: 'fixed',
          maxIterations: 3
        }
      };
    default:
      return {
        label: 'Unknown',
        type: 'input',
        config: { parameters: [] }
      };
  }
};

const defaultWorkflow: WorkflowDefinition = {
  id: generateId(),
  name: 'Untitled Workflow',
  description: '',
  nodes: [],
  edges: [],
  variables: [],
  createdAt: new Date(),
  updatedAt: new Date()
};

export const useWorkflowStore = create<WorkflowState>()(
  persist(
    (set, get) => ({
      workflow: defaultWorkflow,
      selectedNodeId: null,

      setWorkflow: (updates) =>
        set((state) => ({
          workflow: {
            ...state.workflow,
            ...updates,
            updatedAt: new Date()
          }
        })),

      setSelectedNodeId: (nodeId) =>
        set({ selectedNodeId: nodeId }),

      addNode: (nodeType, position) => {
        const nodeId = generateId();
        const newNode = {
          id: nodeId,
          type: nodeType,
          position,
          data: createDefaultNodeData(nodeType)
        };
        
        set((state) => ({
          workflow: {
            ...state.workflow,
            nodes: [...state.workflow.nodes, newNode],
            updatedAt: new Date()
          }
        }));
        
        return nodeId;
      },

      updateNode: (nodeId, updates) =>
        set((state) => ({
          workflow: {
            ...state.workflow,
            nodes: state.workflow.nodes.map((node) =>
              node.id === nodeId ? { ...node, ...updates } : node
            ),
            updatedAt: new Date()
          }
        })),

      deleteNode: (nodeId) =>
        set((state) => ({
          workflow: {
            ...state.workflow,
            nodes: state.workflow.nodes.filter((n) => n.id !== nodeId),
            edges: state.workflow.edges.filter(
              (e) => e.source !== nodeId && e.target !== nodeId
            ),
            updatedAt: new Date()
          },
          selectedNodeId: get().selectedNodeId === nodeId ? null : get().selectedNodeId
        })),

      duplicateNode: (nodeId) => {
        const { workflow } = get();
        const originalNode = workflow.nodes.find((n) => n.id === nodeId);
        
        if (!originalNode) return null;
        
        const newId = generateId();
        const newNode = {
          ...originalNode,
          id: newId,
          position: {
            x: originalNode.position.x + 20,
            y: originalNode.position.y + 20
          }
        };
        
        set((state) => ({
          workflow: {
            ...state.workflow,
            nodes: [...state.workflow.nodes, newNode],
            updatedAt: new Date()
          }
        }));
        
        return newId;
      },

      addEdge: (source, target, sourceHandle, targetHandle) => {
        const edgeId = `edge_${Date.now()}`;
        
        set((state) => ({
          workflow: {
            ...state.workflow,
            edges: [
              ...state.workflow.edges,
              {
                id: edgeId,
                source,
                target,
                sourceHandle,
                targetHandle
              }
            ],
            updatedAt: new Date()
          }
        }));
      },

      updateEdge: (edgeId, updates) =>
        set((state) => ({
          workflow: {
            ...state.workflow,
            edges: state.workflow.edges.map((edge) =>
              edge.id === edgeId ? { ...edge, ...updates } : edge
            ),
            updatedAt: new Date()
          }
        })),

      deleteEdge: (edgeId) =>
        set((state) => ({
          workflow: {
            ...state.workflow,
            edges: state.workflow.edges.filter((e) => e.id !== edgeId),
            updatedAt: new Date()
          }
        })),

      addVariable: (key, value) =>
        set((state) => ({
          workflow: {
            ...state.workflow,
            variables: [...state.workflow.variables, { key, value }],
            updatedAt: new Date()
          }
        })),

      updateVariable: (key, value) =>
        set((state) => ({
          workflow: {
            ...state.workflow,
            variables: state.workflow.variables.map((v) =>
              v.key === key ? { ...v, value } : v
            ),
            updatedAt: new Date()
          }
        })),

      deleteVariable: (key) =>
        set((state) => ({
          workflow: {
            ...state.workflow,
            variables: state.workflow.variables.filter((v) => v.key !== key),
            updatedAt: new Date()
          }
        })),

      reset: () =>
        set({
          workflow: {
            ...defaultWorkflow,
            id: generateId(),
            createdAt: new Date(),
            updatedAt: new Date()
          },
          selectedNodeId: null
        }),

      loadWorkflow: (workflow) =>
        set({
          workflow: {
            ...workflow,
            updatedAt: new Date()
          },
          selectedNodeId: null
        })
    }),
    {
      name: 'flowforge-workflow'
    }
  )
);
