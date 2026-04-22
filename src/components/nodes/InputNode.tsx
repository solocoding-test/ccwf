'use client';

import React from 'react';
import type { NodeProps } from '@xyflow/react';
import { BaseNode } from './BaseNode';
import { ArrowRightToLine, Type, Hash, FileUp, List } from 'lucide-react';
import { InputNodeConfig, InputType } from '@/types';

const inputTypeIcons: Record<InputType, React.ReactNode> = {
  text: <Type className="w-4 h-4" />,
  number: <Hash className="w-4 h-4" />,
  file: <FileUp className="w-4 h-4" />,
  select: <List className="w-4 h-4" />
};

export function InputNode({ data, ...props }: NodeProps) {
  const config = data.config as InputNodeConfig;
  const paramCount = config.parameters?.length || 0;
  const label = typeof data.label === 'string' ? data.label : 'Input';

  return (
    <BaseNode
      {...props}
      icon={<ArrowRightToLine className="w-5 h-5" />}
      label={label}
      hasInput={false}
      hasOutput={true}
      outputPortType="any"
    >
      <div className="space-y-1">
        {config.parameters?.slice(0, 3).map((param, index) => (
          <div key={index} className="flex items-center gap-2 text-xs text-gray-600">
            {inputTypeIcons[param.type]}
            <span className="truncate">{param.label}</span>
            {param.required && <span className="text-red-500">*</span>}
          </div>
        ))}
        {paramCount > 3 && (
          <p className="text-xs text-gray-400">
            +{paramCount - 3} more parameters
          </p>
        )}
        {paramCount === 0 && (
          <p className="text-xs text-gray-400 italic">No parameters configured</p>
        )}
      </div>
    </BaseNode>
  );
}
