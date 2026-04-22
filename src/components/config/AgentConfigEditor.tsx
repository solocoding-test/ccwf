'use client';

import React from 'react';
import { AgentNodeConfig, NodeData } from '@/types';

interface AgentConfigEditorProps {
  data: NodeData;
  onChange: (data: NodeData) => void;
}

const modelOptions = [
  { value: 'claude-sonnet-4-20250514', label: 'Claude Sonnet 4 (2025-05-14)' },
  { value: 'claude-opus-4-20250514', label: 'Claude Opus 4 (2025-05-14)' },
  { value: 'claude-sonnet-4-6', label: 'Claude Sonnet 4.6' },
  { value: 'claude-opus-4-7', label: 'Claude Opus 4.7' },
];

const toolOptions = [
  { value: 'Read', label: 'Read Files', description: 'Read file contents' },
  { value: 'Edit', label: 'Edit Files', description: 'Modify files' },
  { value: 'Write', label: 'Write Files', description: 'Create new files' },
  { value: 'Glob', label: 'Glob', description: 'Find files by pattern' },
  { value: 'Grep', label: 'Grep', description: 'Search content' },
  { value: 'Bash', label: 'Bash', description: 'Run shell commands' },
  { value: 'WebSearch', label: 'Web Search', description: 'Search the web' },
  { value: 'WebFetch', label: 'Web Fetch', description: 'Fetch web pages' },
];

const errorHandlingOptions = [
  { value: 'stop', label: 'Stop Workflow' },
  { value: 'skip', label: 'Skip & Continue' },
  { value: 'retry', label: 'Retry' },
];

export function AgentConfigEditor({ data, onChange }: AgentConfigEditorProps) {
  const config = data.config as AgentNodeConfig;

  const updateConfig = (newConfig: Partial<AgentNodeConfig>) => {
    onChange({
      ...data,
      config: {
        ...config,
        ...newConfig,
      },
    });
  };

  const toggleTool = (tool: string) => {
    const tools = config.allowedTools || [];
    if (tools.includes(tool)) {
      updateConfig({ allowedTools: tools.filter(t => t !== tool) });
    } else {
      updateConfig({ allowedTools: [...tools, tool] });
    }
  };

  return (
    <div className="space-y-4">
      <div>
        <label className="block text-xs font-medium text-gray-700 mb-1">
          Model
        </label>
        <select
          value={config.model}
          onChange={(e) => updateConfig({ model: e.target.value })}
          className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        >
          {modelOptions.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="block text-xs font-medium text-gray-700 mb-1">
          System Prompt
        </label>
        <textarea
          value={config.systemPrompt}
          onChange={(e) => updateConfig({ systemPrompt: e.target.value })}
          className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent font-mono text-xs"
          rows={3}
          placeholder="You are a helpful assistant..."
        />
        <p className="text-xs text-gray-500 mt-1">
          Instructions that guide the agent's behavior.
        </p>
      </div>

      <div>
        <label className="block text-xs font-medium text-gray-700 mb-1">
          Task Prompt
        </label>
        <textarea
          value={config.taskPrompt}
          onChange={(e) => updateConfig({ taskPrompt: e.target.value })}
          className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent font-mono text-xs"
          rows={4}
placeholder="{'{input.userQuestion}'}&#10;&#10;Use the context to answer the user's question."
        />
        <p className="text-xs text-gray-500 mt-1">
          Use {'{variable}'} for context interpolation.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-medium text-gray-700 mb-1">
            Max Tokens
          </label>
          <input
            type="number"
            value={config.maxTokens}
            onChange={(e) => updateConfig({ maxTokens: parseInt(e.target.value) })}
            className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-gray-700 mb-1">
            Temperature
          </label>
          <input
            type="number"
            step="0.1"
            min="0"
            max="2"
            value={config.temperature}
            onChange={(e) => updateConfig({ temperature: parseFloat(e.target.value) })}
            className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>
      </div>

      <div>
        <label className="block text-xs font-medium text-gray-700 mb-1">
          Allowed Tools
        </label>
        <div className="grid grid-cols-2 gap-2">
          {toolOptions.map((tool) => (
          <label
            key={tool.value}
            className="flex items-start gap-2 px-2 py-1.5 bg-gray-50 border border-gray-200 rounded cursor-pointer hover:bg-gray-100 transition-colors"
          >
            <input
              type="checkbox"
              checked={(config.allowedTools || []).includes(tool.value)}
              onChange={() => toggleTool(tool.value)}
              className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
            />
            <div>
              <span className="text-xs font-medium text-gray-700">
                {tool.label}
              </span>
              <p className="text-xs text-gray-500">
                {tool.description}
              </p>
            </div>
          </label>
        ))}
        </div>
      </div>

      <div>
        <label className="block text-xs font-medium text-gray-700 mb-1">
          Output Schema (JSON Schema)
        </label>
        <textarea
          value={config.outputSchema || ''}
          onChange={(e) => updateConfig({ outputSchema: e.target.value })}
          className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent font-mono text-xs"
          rows={4}
          placeholder='{
  "type": "object",
  "properties": {
    "answer": { "type": "string" }
  }
}'
        />
        <p className="text-xs text-gray-500 mt-1">
          Optional: Define structured output validation.
        </p>
      </div>

      <div className="flex items-center gap-2">
        <label className="flex items-center gap-2 text-sm text-gray-700">
          <input
            type="checkbox"
            checked={config.requireApproval}
            onChange={(e) => updateConfig({ requireApproval: e.target.checked })}
            className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
          />
          <span>Require Approval</span>
        </label>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-medium text-gray-700 mb-1">
            Timeout (seconds)
          </label>
          <input
            type="number"
            value={config.timeoutSeconds}
            onChange={(e) => updateConfig({ timeoutSeconds: parseInt(e.target.value) })}
            className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-gray-700 mb-1">
            Retry Count
          </label>
          <input
            type="number"
            min="0"
            value={config.retryCount}
            onChange={(e) => updateConfig({ retryCount: parseInt(e.target.value) })}
            className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>
      </div>

      <div>
        <label className="block text-xs font-medium text-gray-700 mb-1">
          On Error
        </label>
        <select
          value={config.onError}
          onChange={(e) => updateConfig({ onError: e.target.value as 'stop' | 'skip' | 'retry' })}
          className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        >
          {errorHandlingOptions.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
