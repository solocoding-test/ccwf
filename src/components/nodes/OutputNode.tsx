'use client';

import React from 'react';
import type { NodeProps } from '@xyflow/react';
import { BaseNode } from './BaseNode';
import { ArrowLeftFromLine, FileText, Code, Braces, Image } from 'lucide-react';
import { OutputNodeConfig, OutputFormat } from '@/types';

const formatIcons: Record<OutputFormat, React.ReactNode> = {
  markdown: <FileText className="w-4 h-4" />,
  text: <FileText className="w-4 h-4" />,
  json: <Braces className="w-4 h-4" />,
  code: <Code className="w-4 h-4" />,
  image: <Image className="w-4 h-4" />
};

const formatLabels: Record<OutputFormat, string> = {
  markdown: 'Markdown',
  text: 'Text',
  json: 'JSON',
  code: 'Code',
  image: 'Image'
};

export function OutputNode({ data, ...props }: NodeProps) {
  const config = data.config as OutputNodeConfig;
  const label = typeof data.label === 'string' ? data.label : 'Output';

  return (
    <BaseNode
      {...props}
      icon={<ArrowLeftFromLine className="w-5 h-5" />}
      label={label}
      hasInput={true}
      hasOutput={false}
      inputPortType="any"
      multiInput={config.aggregateMode}
    >
      <div className="space-y-1">
        <div className="flex items-center gap-2 text-xs text-gray-600">
          {formatIcons[config.format]}
          <span>{formatLabels[config.format]}</span>
        </div>
        {config.aggregateMode && (
          <div className="flex items-center gap-1 text-xs text-blue-600">
            <span className="px-1.5 py-0.5 rounded bg-blue-50 border border-blue-200">
              Aggregate Mode
            </span>
          </div>
        )}
        {config.template && (
          <p className="text-xs text-gray-400 truncate">
            Template: {config.template.substring(0, 30)}...
          </p>
        )}
      </div>
    </BaseNode>
  );
}
