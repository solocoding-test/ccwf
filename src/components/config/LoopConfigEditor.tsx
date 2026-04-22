'use client';

import React from 'react';
import { LoopNodeConfig, LoopMode, NodeData } from '@/types';

interface LoopConfigEditorProps {
  data: NodeData;
  onChange: (data: NodeData) => void;
}

const modeOptions = [
  { value: 'fixed', label: 'Fixed Iterations' },
  { value: 'conditional', label: 'Conditional Exit' },
];

export function LoopConfigEditor({ data, onChange }: LoopConfigEditorProps) {
  const config = data.config as LoopNodeConfig;

  const updateConfig = (newConfig: Partial<LoopNodeConfig>) => {
    onChange({
      ...data,
      config: {
        ...config,
        ...newConfig,
      },
    });
  };

  return (
    <div className="space-y-4">
      <div>
        <label className="block text-xs font-medium text-gray-700 mb-1">
          Loop Mode
        </label>
        <select
          value={config.mode}
          onChange={(e) => updateConfig({ mode: e.target.value as LoopMode })}
          className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        >
          {modeOptions.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </div>

      {config.mode === 'fixed' && (
        <div>
          <label className="block text-xs font-medium text-gray-700 mb-1">
            Maximum Iterations
          </label>
          <input
            type="number"
            min="1"
            value={config.maxIterations}
            onChange={(e) => updateConfig({ maxIterations: parseInt(e.target.value) })}
            className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>
      )}

      {config.mode === 'conditional' && (
        <div>
          <label className="block text-xs font-medium text-gray-700 mb-1">
            Exit Condition Expression
          </label>
          <input
            type="text"
            value={config.exitCondition || ''}
            onChange={(e) => updateConfig({ exitCondition: e.target.value })}
            className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent font-mono"
            placeholder="{{iteration.index}} > 10"
          />
          <p className="text-xs text-gray-500 mt-1">
            Loop exits when this condition is true.
          </p>
        </div>
      )}

      <div className="p-3 bg-blue-50 border border-blue-200 rounded-md">
        <p className="text-xs text-blue-700">
          <strong>Available variables inside loop:</strong>
        </p>
        <ul className="text-xs text-blue-600 mt-1 space-y-1">
          <li>• <code className="bg-blue-100 px-1 rounded">{{iteration.index}}</code> - Current iteration number (starts at 0</li>
          <li>• <code className="bg-blue-100 px-1 rounded">{{iteration.prevOutput}}</code> - Output from previous iteration</li>
        </ul>
      </div>
    </div>
  );
}
