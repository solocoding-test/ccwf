'use client';

import React from 'react';
import { Handle, Position, type NodeProps } from '@xyflow/react';
import { useRuntimeStore } from '@/stores/runtimeStore';
import { cn } from '@/lib/utils';
import { NodeStatus, PortType } from '@/types';
import { 
  Play, 
  Check, 
  X, 
  Pause,
  Loader2 
} from 'lucide-react';

interface BaseNodeProps {
  children: React.ReactNode;
  icon?: React.ReactNode;
  label?: string;
  hasInput?: boolean;
  hasOutput?: boolean;
  inputPortType?: PortType;
  outputPortType?: PortType;
  multiInput?: boolean;
  multiOutput?: boolean;
  id: string;
  selected?: boolean;
}

const statusIcons: Record<NodeStatus, React.ReactNode> = {
  idle: null,
  running: <Loader2 className="w-4 h-4 animate-spin text-blue-500" />,
  success: <Check className="w-4 h-4 text-green-500" />,
  error: <X className="w-4 h-4 text-red-500" />,
  paused: <Pause className="w-4 h-4 text-yellow-500" />
};

const statusStyles: Record<NodeStatus, string> = {
  idle: 'border-gray-300',
  running: 'border-blue-500 animate-pulse-border shadow-lg shadow-blue-100',
  success: 'border-green-500 shadow-lg shadow-green-100',
  error: 'border-red-500 shadow-lg shadow-red-100',
  paused: 'border-yellow-500 shadow-lg shadow-yellow-100'
};

export function BaseNode({
  children,
  icon,
  label,
  hasInput = true,
  hasOutput = true,
  inputPortType = 'any',
  outputPortType = 'any',
  multiInput = false,
  multiOutput = false,
  id,
  selected
}: BaseNodeProps) {
  const nodeStatus = useRuntimeStore((state) => state.nodeStatuses[id]);
  const nodeError = useRuntimeStore((state) => state.nodeErrors[id]);
  const status = nodeStatus || 'idle';

  return (
    <div
      className={cn(
        'min-w-[180px] rounded-lg border-2 bg-white shadow-sm transition-all duration-200',
        statusStyles[status],
        selected && 'ring-2 ring-blue-200 ring-offset-2'
      )}
    >
      {hasInput && (
        <Handle
          type="target"
          position={Position.Left}
          className={cn(
            '!w-3 !h-3 !border-2',
            inputPortType === 'text' && '!bg-gray-200 !border-gray-400',
            inputPortType === 'json' && '!bg-purple-200 !border-purple-400',
            inputPortType === 'file' && '!bg-orange-200 !border-orange-400',
            inputPortType === 'any' && '!bg-gray-100 !border-gray-300'
          )}
        />
      )}

      <div className="p-3">
        <div className="flex items-center gap-2 mb-2">
          {icon && (
            <div className="flex-shrink-0 w-8 h-8 rounded-md bg-gray-100 flex items-center justify-center text-gray-600">
              {icon}
            </div>
          )}
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-medium text-gray-900 truncate">
                {label}
              </span>
              {statusIcons[status]}
            </div>
          </div>
        </div>
        
        <div className="mt-1">
          {children}
        </div>
        
        {nodeError && (
          <div className="mt-2 p-2 rounded bg-red-50 border border-red-200">
            <p className="text-xs text-red-600 line-clamp-2">{nodeError}</p>
          </div>
        )}
      </div>

      {hasOutput && (
        <Handle
          type="source"
          position={Position.Right}
          className={cn(
            '!w-3 !h-3 !border-2',
            outputPortType === 'text' && '!bg-gray-200 !border-gray-400',
            outputPortType === 'json' && '!bg-purple-200 !border-purple-400',
            outputPortType === 'file' && '!bg-orange-200 !border-orange-400',
            outputPortType === 'any' && '!bg-gray-100 !border-gray-300'
          )}
        />
      )}
    </div>
  );
}
