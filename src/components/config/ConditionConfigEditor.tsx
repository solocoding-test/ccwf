'use client';

import React from 'react';
import { ConditionNodeConfig, ConditionBranch, NodeData } from '@/types';
import { Plus, Trash2 } from 'lucide-react';
import { cn } from '@/lib/utils';

interface ConditionConfigEditorProps {
  data: NodeData;
  onChange: (data: NodeData) => void;
}

const operatorOptions = [
  { value: '==', label: 'Equals (==)' },
  { value: '!=', label: 'Not Equals (!=)' },
  { value: 'contains', label: 'Contains' },
  { value: 'matches', label: 'Matches (regex)' },
  { value: 'gt', label: 'Greater Than' },
  { value: 'lt', label: 'Less Than' },
  { value: 'isEmpty', label: 'Is Empty' },
  { value: 'isNotEmpty', label: 'Is Not Empty' },
];

export function ConditionConfigEditor({ data, onChange }: ConditionConfigEditorProps) {
  const config = data.config as ConditionNodeConfig;

  const updateConfig = (newConfig: Partial<ConditionNodeConfig>) => {
    onChange({
      ...data,
      config: {
        ...config,
        ...newConfig,
      },
    });
  };

  const addBranch = () => {
    const branches = config.branches || [];
    const newBranch: ConditionBranch = {
      id: `branch_${Date.now()}`,
      label: `Condition ${branches.length}`,
      expression: '',
      useLLM: config.mode === 'llm',
    };
    updateConfig({ branches: [...branches, newBranch] });
  };

  const removeBranch = (index: number) => {
    const branches = [...(config.branches || [])];
    branches.splice(index, 1);
    updateConfig({ branches });
  };

  const updateBranch = (index: number, updates: Partial<ConditionBranch>) => {
    const branches = [...(config.branches || [])];
    branches[index] = { ...branches[index], ...updates };
    updateConfig({ branches });
  };

  return (
    <div className="space-y-4">
      <div>
        <label className="block text-xs font-medium text-gray-700 mb-1">
          Mode
        </label>
        <select
          value={config.mode}
          onChange={(e) =>
            updateConfig({ mode: e.target.value as 'expression' | 'llm' })}
          className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        >
          <option value="expression">Expression Mode</option>
          <option value="llm">LLM Judgment Mode</option>
        </select>
      </div>

      <div className="flex items-center justify-between">
        <label className="text-xs font-medium text-gray-700">
          Branches
        </label>
        <button
          onClick={addBranch}
          className="flex items-center gap-1 px-2 py-1 text-xs text-blue-600 hover:bg-blue-50 rounded-md transition-colors"
        >
          <Plus className="w-3.5 h-3.5" />
          Add Branch
        </button>
      </div>

      <div className="space-y-2">
        {(config.branches || []).map((branch, index) => {
          const isDefault = branch.id === 'default';

          return (
            <div
              key={branch.id}
              className="p-3 bg-gray-50 border border-gray-200 rounded-md space-y-2"
            >
              <div className="flex items-center justify-between">
                <span className={cn(
                  "text-xs font-medium",
                  isDefault ? "text-gray-500" : "text-gray-700"
                )}>
                  {isDefault ? 'Default' : `Branch ${index + 1}`}
                </span>
                {!isDefault && (
                  <button
                    onClick={() => removeBranch(index)}
                    className="p-1 hover:bg-red-50 rounded text-red-500 transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <div>
                <label className="block text-xs text-gray-500 mb-1">
                  Label
                </label>
                <input
                  type="text"
                  value={branch.label}
                  onChange={(e) => updateBranch(index, { label: e.target.value })}
                  className="w-full px-2 py-1.5 text-xs border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>

              {!isDefault && config.mode === 'expression' && (
                <div>
                  <label className="block text-xs text-gray-500 mb-1">
                    Expression
                  </label>
                  <input
                    type="text"
                    value={branch.expression || ''}
                    onChange={(e) => updateBranch(index, { expression: e.target.value })}
                    className="w-full px-2 py-1.5 text-xs border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500 font-mono"
                    placeholder='{{input.value}} == "yes"'
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    Format: {`{{variable}} operator value`}
                  </p>
                </div>
              )}

              {!isDefault && config.mode === 'llm' && (
                <div>
                  <label className="block text-xs text-gray-500 mb-1">
                    LLM Judgment Prompt
                  </label>
                  <textarea
                    value={branch.llmPrompt || ''}
                    onChange={(e) => updateBranch(index, { llmPrompt: e.target.value })}
                    className="w-full px-2 py-1.5 text-xs border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                    rows={2}
                    placeholder="Classify the input..."
                  />
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
