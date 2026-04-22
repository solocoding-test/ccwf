'use client';

import React from 'react';
import { OutputNodeConfig, OutputFormat, NodeData } from '@/types';

interface OutputConfigEditorProps {
  data: NodeData;
  onChange: (data: NodeData) => void;
}

const formatOptions: { value: OutputFormat; label: string }[] = [
  { value: 'markdown', label: 'Markdown' },
  { value: 'text', label: 'Plain Text' },
  { value: 'json', label: 'JSON Tree' },
  { value: 'code', label: 'Code Highlight' },
  { value: 'image', label: 'Image' },
];

export function OutputConfigEditor({ data, onChange }: OutputConfigEditorProps) {
  const config = data.config as OutputNodeConfig;

  const updateConfig = (newConfig: Partial<OutputNodeConfig>) => {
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
          Output Format
        </label>
        <select
          value={config.format}
          onChange={(e) => updateConfig({ format: e.target.value as OutputFormat })}
          className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        >
          {formatOptions.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="flex items-center gap-2 text-sm text-gray-700">
          <input
            type="checkbox"
            checked={config.aggregateMode}
            onChange={(e) => updateConfig({ aggregateMode: e.target.checked })}
            className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
          />
          <span>Aggregate Mode - Combine multiple inputs</span>
        </label>
        <p className="text-xs text-gray-500 mt-1">
          When enabled, collects outputs from all connected nodes.
        </p>
      </div>

      {config.aggregateMode && (
        <div>
          <label className="block text-xs font-medium text-gray-700 mb-1">
            Template (Handlebars syntax)
          </label>
          <textarea
            value={config.template || ''}
            onChange={(e) => updateConfig({ template: e.target.value })}
            className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent font-mono"
            rows={4}
            placeholder="{{node1.output}} - {{node2.output}}"
          />
          <p className="text-xs text-gray-500 mt-1">
            Use {{nodeId.output}} to reference node outputs
          </p>
        </div>
      )}
    </div>
  );
}
