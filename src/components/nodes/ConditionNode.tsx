'use client';

import React from 'react';
import type { NodeProps } from '@xyflow/react';
import { BaseNode } from './BaseNode';
import { GitBranch, BrainCircuit } from 'lucide-react';
import { ConditionNodeConfig } from '@/types';
import { cn } from '@/lib/utils';

export function ConditionNode({ data, ...props }: NodeProps) {
  const config = data.config as ConditionNodeConfig;
  const branchCount = config.branches?.length || 0;
  const label = typeof data.label === 'string' ? data.label : 'Condition';

  return (
    <BaseNode
      {...props}
      icon={<GitBranch className="w-5 h-5" />}
      label={label}
      hasInput={true}
      hasOutput={true}
      inputPortType="any"
      outputPortType="any"
      multiOutput={true}
    >
      <div className="space-y-1">
        <div className="flex items-center gap-2 text-xs text-gray-600">
          {config.mode === 'llm' ? (
            <>
              <BrainCircuit className="w-4 h-4" />
              <span>LLM Judgment Mode</span>
            </>
          ) : (
            <>
              <GitBranch className="w-4 h-4" />
              <span>Expression Mode</span>
            </>
          )}
        </div>
        
        <div className="space-y-1 mt-1">
          {config.branches?.slice(0, 3).map((branch, index) => (
            <div 
              key={branch.id} 
              className="flex items-center gap-1 text-xs"
            >
              <div 
                className={cn(
                  'w-2 h-2 rounded-full',
                  branch.id === 'default' ? 'bg-gray-400' : 'bg-blue-500'
                )}
              />
              <span className="text-gray-600 truncate">
                {branch.label}
              </span>
              {branch.id !== 'default' && branch.expression && (
                <span className="text-gray-400 truncate">
                  : {branch.expression.substring(0, 20)}
                </span>
              )}
            </div>
          ))}
          {branchCount > 3 && (
            <p className="text-xs text-gray-400">
              +{branchCount - 3} more branches
            </p>
          )}
        </div>
      </div>
    </BaseNode>
  );
}
