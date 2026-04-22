'use client';

import React from 'react';
import type { NodeProps } from '@xyflow/react';
import { BaseNode } from './BaseNode';
import { Bot, Sparkles, ShieldCheck, RefreshCw } from 'lucide-react';
import { AgentNodeConfig } from '@/types';

const modelLabels: Record<string, string> = {
  'claude-sonnet-4-6': 'Claude Sonnet 4.6',
  'claude-opus-4-7': 'Claude Opus 4.7',
  'claude-sonnet-4-20250514': 'Claude Sonnet 4',
  'claude-opus-4-20250514': 'Claude Opus 4'
};

export function AgentNode({ data, ...props }: NodeProps) {
  const config = data.config as AgentNodeConfig;
  const label = typeof data.label === 'string' ? data.label : 'Agent';

  return (
    <BaseNode
      {...props}
      icon={<Bot className="w-5 h-5" />}
      label={label}
      hasInput={true}
      hasOutput={true}
      inputPortType="any"
      outputPortType="any"
    >
      <div className="space-y-1">
        <div className="flex items-center gap-2 text-xs text-gray-600">
          <Sparkles className="w-4 h-4" />
          <span className="truncate">
            {modelLabels[config.model] || config.model}
          </span>
        </div>
        
        <div className="flex items-center gap-2 text-xs text-gray-500">
          <span>T: {config.temperature.toFixed(1)}</span>
          <span>•</span>
          <span>Max: {config.maxTokens}</span>
        </div>

        <div className="flex flex-wrap gap-1 mt-1">
          {config.allowedTools?.length > 0 && (
            <span className="px-1.5 py-0.5 rounded bg-green-50 border border-green-200 text-xs text-green-700">
              {config.allowedTools.length} tool(s)
            </span>
          )}
          {config.requireApproval && (
            <span className="px-1.5 py-0.5 rounded bg-yellow-50 border border-yellow-200 text-xs text-yellow-700">
              <ShieldCheck className="w-3 h-3 inline mr-0.5" />
              Approve
            </span>
          )}
          {config.retryCount > 0 && (
            <span className="px-1.5 py-0.5 rounded bg-blue-50 border border-blue-200 text-xs text-blue-700">
              <RefreshCw className="w-3 h-3 inline mr-0.5" />
              x{config.retryCount}
            </span>
          )}
        </div>

        {config.taskPrompt && (
          <p className="text-xs text-gray-400 truncate mt-1">
            Task: {config.taskPrompt.substring(0, 40)}...
          </p>
        )}
      </div>
    </BaseNode>
  );
}
