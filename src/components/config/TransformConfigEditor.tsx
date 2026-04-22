'use client';

import React from 'react';
import { TransformNodeConfig, TransformType, NodeData } from '@/types';

interface TransformConfigEditorProps {
  data: NodeData;
  onChange: (data: NodeData) => void;
}

const transformOptions = [
  { value: 'jsonpath', label: 'JSONPath Extract' },
  { value: 'template', label: 'Template Assemble' },
  { value: 'regex', label: 'Regex Extract/Replace' },
  { value: 'array', label: 'Array Operation' },
];

const arrayOperationOptions = [
  { value: 'map', label: 'Map' },
  { value: 'filter', label: 'Filter' },
  { value: 'join', label: 'Join' },
];

export function TransformConfigEditor({ data, onChange }: TransformConfigEditorProps) {
  const config = data.config as TransformNodeConfig;

  const updateConfig = (newConfig: Partial<TransformNodeConfig>) => {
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
          Transform Type
        </label>
        <select
          value={config.type}
          onChange={(e) => updateConfig({ type: e.target.value as TransformType })}
          className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        >
          {transformOptions.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </div>

      {config.type === 'jsonpath' && (
        <div>
          <label className="block text-xs font-medium text-gray-700 mb-1">
            JSONPath Expression
          </label>
          <input
            type="text"
            value={config.jsonpath || ''}
            onChange={(e) => updateConfig({ jsonpath: e.target.value })}
            className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent font-mono"
            placeholder="$.data.items[0].value"
          />
          <p className="text-xs text-gray-500 mt-1">
            e.g., $.data to extract entire data object
          </p>
        </div>
      )}

      {config.type === 'template' && (
        <div>
          <label className="block text-xs font-medium text-gray-700 mb-1">
            Template (Handlebars syntax)
          </label>
          <textarea
            value={config.template || ''}
            onChange={(e) => updateConfig({ template: e.target.value })}
            className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent font-mono text-xs"
            rows={4}
            placeholder="The result is: {{output.value}}
Available variables: {{input}}, {{nodeId.output}}
          />
        </div>
      )}

      {config.type === 'regex' && (
        <div className="space-y-3">
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              Regex Pattern
            </label>
            <input
              type="text"
              value={config.regexPattern || ''}
              onChange={(e) => updateConfig({ regexPattern: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent font-mono"
              placeholder="\d+"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              Replacement (optional)
            </label>
            <input
              type="text"
              value={config.regexReplacement || ''}
              onChange={(e) => updateConfig({ regexReplacement: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent font-mono"
              placeholder="replacement"
            />
            <p className="text-xs text-gray-500 mt-1">
              Leave empty to extract matches.
            </p>
          </div>
        </div>
      )}

      {config.type === 'array' && (
        <div className="space-y-3">
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              Array Operation
            </label>
            <select
              value={config.arrayOperation || 'map'}
              onChange={(e) => updateConfig({ arrayOperation: e.target.value as 'map' | 'filter' | 'join' })}
              className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              {arrayOperationOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          {config.arrayOperation !== 'join' && (
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">
                Expression
              </label>
              <input
                type="text"
                value={config.arrayExpression || ''}
                onChange={(e) => updateConfig({ arrayExpression: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent font-mono"
                placeholder="{{item}} > 0"
              />
              <p className="text-xs text-gray-500 mt-1">
                Use {{item}} to reference array element.
              </p>
            </div>
          )}

          {config.arrayOperation === 'join' && (
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">
                Separator
              </label>
              <input
                type="text"
                value={config.separator || ', '}
                onChange={(e) => updateConfig({ separator: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
