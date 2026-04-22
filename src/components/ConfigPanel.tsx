'use client';

import React from 'react';
import { X, ChevronLeft, Trash2, Copy, Save } from 'lucide-react';
import { useWorkflowStore } from '@/stores/workflowStore';
import { useRuntimeStore } from '@/stores/runtimeStore';
import { cn } from '@/lib/utils';
import { NodeData, NodeType } from '@/types';
import { InputConfigEditor } from './config/InputConfigEditor';
import { OutputConfigEditor } from './config/OutputConfigEditor';
import { AgentConfigEditor } from './config/AgentConfigEditor';
import { ConditionConfigEditor } from './config/ConditionConfigEditor';
import { TransformConfigEditor } from './config/TransformConfigEditor';
import { LoopConfigEditor } from './config/LoopConfigEditor';

interface ConfigPanelProps {
  className?: string;
  isCollapsed: boolean;
  onToggleCollapse: () => void;
}

const ConfigEditors: Record<NodeType, React.ComponentType<{ data: NodeData; onChange: (data: NodeData) => void }>> = {
  input: InputConfigEditor,
  output: OutputConfigEditor,
  agent: AgentConfigEditor,
  condition: ConditionConfigEditor,
  transform: TransformConfigEditor,
  loop: LoopConfigEditor,
};

const nodeTypeIcons: Record<NodeType, string> = {
  input: '▶ Input',
  output: '◀ Output',
  agent: '🤖 Agent',
  condition: '🔀 Condition',
  loop: '🔁 Loop',
  transform: '⚡ Transform',
};

export function ConfigPanel({ className, isCollapsed, onToggleCollapse }: ConfigPanelProps) {
  const selectedNodeId = useWorkflowStore((state) => state.selectedNodeId);
  const workflow = useWorkflowStore((state) => state.workflow);
  const updateNode = useWorkflowStore((state) => state.updateNode);
  const deleteNode = useWorkflowStore((state) => state.deleteNode);
  const duplicateNode = useWorkflowStore((state) => state.duplicateNode);
  const setSelectedNodeId = useWorkflowStore((state) => state.setSelectedNodeId);

  const nodeStatuses = useRuntimeStore((state) => state.nodeStatuses);
  const nodeOutputs = useRuntimeStore((state) => state.nodeOutputs);
  const nodeErrors = useRuntimeStore((state) => state.nodeErrors);

  const selectedNode = workflow.nodes.find((n) => n.id === selectedNodeId);

  const handleDataChange = (newData: NodeData) => {
    if (selectedNodeId) {
      updateNode(selectedNodeId, { data: newData });
    }
  };

  const handleDelete = () => {
    if (selectedNodeId) {
      deleteNode(selectedNodeId);
    }
  };

  const handleDuplicate = () => {
    if (selectedNodeId) {
      duplicateNode(selectedNodeId);
    }
  };

  if (!selectedNode) {
    if (isCollapsed) {
      return (
        <div
          className={cn(
            'h-full bg-gray-50 border-l border-gray-200 flex items-center justify-center',
            className
          )}
        />
      );
    }

    return (
      <div
        className={cn(
          'h-full bg-gray-50 border-l border-gray-200 flex flex-col',
          className
        )}
      >
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center p-6">
            <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-3">
              <X className="w-8 h-8 text-gray-400" />
            </div>
            <p className="text-sm text-gray-500">Select a node to configure</p>
            <p className="text-xs text-gray-400 mt-1">Click on any node in the canvas</p>
          </div>
        </div>
      </div>
    );
  }

  const ConfigEditor = ConfigEditors[selectedNode.data.type as NodeType];
  const status = selectedNodeId ? nodeStatuses[selectedNodeId] : undefined;
  const output = selectedNodeId ? nodeOutputs[selectedNodeId] : undefined;
  const error = selectedNodeId ? nodeErrors[selectedNodeId] : undefined;

  const statusColors = {
    idle: 'text-gray-500',
    running: 'text-blue-600',
    success: 'text-green-600',
    error: 'text-red-600',
    paused: 'text-yellow-600',
  };

  const statusLabels = {
    idle: 'Idle',
    running: 'Running',
    success: 'Success',
    error: 'Error',
    paused: 'Paused',
  };

  return (
    <div
      className={cn(
        'h-full bg-white border-l border-gray-200 flex flex-col',
        className
      )}
    >
      <div className="flex items-center gap-2 px-4 py-3 border-b border-gray-200 bg-gray-50">
        {isCollapsed && (
          <button
            onClick={onToggleCollapse}
            className="p-1 hover:bg-gray-200 rounded-md transition-colors"
          >
            <ChevronLeft className="w-4 h-4 text-gray-500" />
          </button>
        )}
        
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium text-gray-900 truncate">
              {nodeTypeIcons[selectedNode.data.type as NodeType]}
            </span>
          </div>
          <div className="flex items-center gap-2 mt-0.5">
            {status && (
              <span className={cn('text-xs', statusColors[status])}>
                {statusLabels[status]}
              </span>
            )}
            <span className="text-xs text-gray-400">
              ID: {selectedNode.id.substring(0, 8)}...
            </span>
          </div>
        </div>

        <button
          onClick={() => setSelectedNodeId(null)}
          className="p-1 hover:bg-gray-200 rounded-md transition-colors"
          title="Close panel"
        >
          <X className="w-4 h-4 text-gray-500" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        <div className="space-y-2">
          <label className="block text-xs font-medium text-gray-700">
            Node Name
          </label>
          <input
            type="text"
            value={selectedNode.data.label}
            onChange={(e) =>
              handleDataChange({
                ...selectedNode.data,
                label: e.target.value,
              })
            }
            className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>

        {ConfigEditor && (
          <ConfigEditor
            data={selectedNode.data}
            onChange={handleDataChange}
          />
        )}

        {error && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-md">
            <p className="text-xs font-medium text-red-800">Error</p>
            <p className="text-xs text-red-600 mt-1">{error}</p>
          </div>
        )}

        {output !== undefined && (
          <div className="space-y-2">
            <p className="text-xs font-medium text-gray-700">Output</p>
            <pre className="p-3 bg-gray-50 border border-gray-200 rounded-md text-xs text-gray-600 overflow-x-auto max-h-40">
              {typeof output === 'string'
                ? output
                : JSON.stringify(output, null, 2)}
            </pre>
          </div>
        )}
      </div>

      <div className="flex items-center gap-2 px-4 py-3 border-t border-gray-200 bg-gray-50">
        <button
          onClick={handleDuplicate}
          className="flex items-center gap-1.5 px-3 py-1.5 text-xs text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 transition-colors"
        >
          <Copy className="w-3.5 h-3.5" />
          Duplicate
        </button>
        <button
          onClick={handleDelete}
          className="flex items-center gap-1.5 px-3 py-1.5 text-xs text-red-700 bg-red-50 border border-red-200 rounded-md hover:bg-red-100 transition-colors"
        >
          <Trash2 className="w-3.5 h-3.5" />
          Delete
        </button>
      </div>
    </div>
  );
}
