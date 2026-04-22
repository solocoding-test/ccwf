'use client';

import React, { useState } from 'react';
import { 
  ChevronRight,
  ChevronDown,
  ArrowRightToLine,
  ArrowLeftFromLine,
  Bot,
  GitBranch,
  Repeat,
  ArrowRightLeft,
  Plus,
  Minus
} from 'lucide-react';
import { nodeTypeCategories, nodeTypeLabels } from './nodes';
import { cn } from '@/lib/utils';
import { NodeType } from '@/types';

interface NodePanelProps {
  className?: string;
  isCollapsed: boolean;
  onToggleCollapse: () => void;
}

const nodeIcons: Record<NodeType, React.ReactNode> = {
  input: <ArrowRightToLine className="w-4 h-4" />,
  output: <ArrowLeftFromLine className="w-4 h-4" />,
  agent: <Bot className="w-4 h-4" />,
  condition: <GitBranch className="w-4 h-4" />,
  loop: <Repeat className="w-4 h-4" />,
  transform: <ArrowRightLeft className="w-4 h-4" />,
};

const nodeDescriptions: Record<NodeType, string> = {
  input: 'Define input parameters for the workflow',
  output: 'Collect and display workflow results',
  agent: 'Execute a Claude Agent with custom prompts',
  condition: 'Route execution based on conditions',
  loop: 'Repeat nodes multiple times',
  transform: 'Transform data between nodes',
};

export function NodePanel({ className, isCollapsed, onToggleCollapse }: NodePanelProps) {
  const [expandedCategories, setExpandedCategories] = useState<Set<string>>(
    new Set(Object.keys(nodeTypeCategories))
  );

  const toggleCategory = (category: string) => {
    setExpandedCategories((prev) => {
      const next = new Set(prev);
      if (next.has(category)) {
        next.delete(category);
      } else {
        next.add(category);
      }
      return next;
    });
  };

  const onDragStart = (event: React.DragEvent, nodeType: NodeType) => {
    event.dataTransfer.setData('application/reactflow', nodeType);
    event.dataTransfer.effectAllowed = 'move';
  };

  if (isCollapsed) {
    return (
      <div
        className={cn(
          'h-full bg-gray-50 border-r border-gray-200 flex items-center justify-center cursor-pointer hover:bg-gray-100 transition-colors',
          className
        )}
        onClick={onToggleCollapse}
      >
        <ChevronRight className="w-5 h-5 text-gray-500" />
      </div>
    );
  }

  return (
    <div
      className={cn(
        'h-full bg-gray-50 border-r border-gray-200 flex flex-col',
        className
      )}
    >
      <div className="flex items-center justify-between px-4 py-3 border-b border-gray-200">
        <h3 className="text-sm font-semibold text-gray-900">Node Types</h3>
        <button
          onClick={onToggleCollapse}
          className="p-1 hover:bg-gray-200 rounded-md transition-colors"
          title="Collapse panel"
        >
          <Minus className="w-4 h-4 text-gray-500" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-2">
        {Object.entries(nodeTypeCategories).map(([category, nodeTypes]) => (
          <div key={category} className="space-y-1">
            <button
              onClick={() => toggleCategory(category)}
              className="w-full flex items-center gap-2 px-2 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-100 rounded-md transition-colors"
            >
              {expandedCategories.has(category) ? (
                <ChevronDown className="w-3.5 h-3.5" />
              ) : (
                <ChevronRight className="w-3.5 h-3.5" />
              )}
              {category}
              <span className="text-gray-400 text-xs ml-auto">
                {nodeTypes.length}
              </span>
            </button>

            {expandedCategories.has(category) && (
              <div className="space-y-1 pl-2">
                {nodeTypes.map((nodeType) => (
                  <div
                    key={nodeType}
                    draggable
                    onDragStart={(e) => onDragStart(e, nodeType)}
                    className="flex items-start gap-2 px-2 py-2 bg-white border border-gray-200 rounded-md cursor-grab hover:border-blue-400 hover:shadow-sm transition-all group"
                  >
                    <div className="flex-shrink-0 w-8 h-8 rounded bg-gray-100 flex items-center justify-center text-gray-600 group-hover:bg-blue-50 group-hover:text-blue-600 transition-colors">
                      {nodeIcons[nodeType]}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-medium text-gray-900">
                        {nodeTypeLabels[nodeType]}
                      </p>
                      <p className="text-xs text-gray-500 line-clamp-2">
                        {nodeDescriptions[nodeType]}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="p-3 border-t border-gray-200 bg-gray-100">
        <p className="text-xs text-gray-500 text-center">
          Drag nodes to canvas
        </p>
      </div>
    </div>
  );
}
