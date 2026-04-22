'use client';

import React from 'react';
import type { NodeProps } from '@xyflow/react';
import { BaseNode } from './BaseNode';
import { Repeat, Play, RotateCcw } from 'lucide-react';
import { LoopNodeConfig, LoopMode } from '@/types';

const modeIcons: Record<LoopMode, React.ReactNode> = {
  fixed: <Repeat className="w-4 h-4" />,
  conditional: <RotateCcw className="w-4 h-4" />
};

const modeLabels: Record<LoopMode, string> = {
  fixed: 'Fixed Iterations',
  conditional: 'Conditional Exit'
};

export function LoopNode({ data, ...props }: NodeProps) {
  const config = data.config as LoopNodeConfig;
  const label = typeof data.label === 'string' ? data.label : 'Loop';

  return (
    <BaseNode
      {...props}
      icon={<Repeat className="w-5 h-5" />}
      label={label}
      hasInput={true}
      hasOutput={true}
      inputPortType="any"
      outputPortType="any"
    >
      <div className="space-y-1">
        <div className="flex items-center gap-2 text-xs text-gray-600">
          {modeIcons[config.mode]}
          <span>{modeLabels[config.mode]}</span>
        </div>

        {config.mode === 'fixed' && (
          <div className="flex items-center gap-2 text-xs text-gray-500">
            <Play className="w-3 h-3" />
            <span>
              {config.maxIterations} iteration{config.maxIterations !== 1 ? 's' : ''}
            </span>
          </div>
        )}

        {config.mode === 'conditional' && config.exitCondition && (
          <p className="text-xs text-gray-400 truncate">
            Exit when: {config.exitCondition.substring(0, 30)}...
          </p>
        )}

        <div className="flex items-center gap-1 mt-1 text-xs text-blue-600">
          <span className="px-1.5 py-0.5 rounded bg-blue-50 border border-blue-200">
            {'{iteration.index}'} available
          </span>
        </div>
      </div>
    </BaseNode>
  );
}
