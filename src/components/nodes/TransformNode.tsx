'use client';

import React from 'react';
import type { NodeProps } from '@xyflow/react';
import { BaseNode } from './BaseNode';
import { ArrowRightLeft, Braces, FileText, List, Search } from 'lucide-react';
import { TransformNodeConfig, TransformType } from '@/types';

const transformIcons: Record<TransformType, React.ReactNode> = {
  jsonpath: <Braces className="w-4 h-4" />,
  template: <FileText className="w-4 h-4" />,
  regex: <Search className="w-4 h-4" />,
  array: <List className="w-4 h-4" />
};

const transformLabels: Record<TransformType, string> = {
  jsonpath: 'JSONPath Extract',
  template: 'Template Assemble',
  regex: 'Regex Extract',
  array: 'Array Operation'
};

const arrayOperationLabels: Record<string, string> = {
  map: 'Map',
  filter: 'Filter',
  join: 'Join'
};

export function TransformNode({ data, ...props }: NodeProps) {
  const config = data.config as TransformNodeConfig;
  const label = typeof data.label === 'string' ? data.label : 'Transform';

  return (
    <BaseNode
      {...props}
      icon={<ArrowRightLeft className="w-5 h-5" />}
      label={label}
      hasInput={true}
      hasOutput={true}
      inputPortType="any"
      outputPortType="any"
    >
      <div className="space-y-1">
        <div className="flex items-center gap-2 text-xs text-gray-600">
          {transformIcons[config.type]}
          <span>{transformLabels[config.type]}</span>
        </div>

        {config.type === 'jsonpath' && config.jsonpath && (
          <p className="text-xs text-gray-400 truncate font-mono">
            {config.jsonpath}
          </p>
        )}

        {config.type === 'template' && config.template && (
          <p className="text-xs text-gray-400 truncate">
            {config.template.substring(0, 30)}...
          </p>
        )}

        {config.type === 'regex' && config.regexPattern && (
          <p className="text-xs text-gray-400 truncate font-mono">
            /{config.regexPattern}/
          </p>
        )}

        {config.type === 'array' && config.arrayOperation && (
          <p className="text-xs text-gray-400">
            {arrayOperationLabels[config.arrayOperation] || config.arrayOperation}
            {config.arrayOperation === 'join' && config.separator && (
              <span className="text-gray-500"> (separator: "{config.separator}")</span>
            )}
          </p>
        )}
      </div>
    </BaseNode>
  );
}
