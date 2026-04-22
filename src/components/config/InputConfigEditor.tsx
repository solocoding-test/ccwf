'use client';

import React from 'react';
import { Plus, Trash2, PlusCircle, MinusCircle } from 'lucide-react';
import { InputType, { NodeData, InputNodeConfig, InputType as InputTypeEnum } from '@/types';
import { cn } from '@/lib/utils';

interface InputConfigEditorProps {
  data: NodeData;
  onChange: (data: NodeData) => void;
}

const inputTypeOptions: { value: InputTypeEnum; label: string }[] = [
  { value: 'text', label: 'Text' },
  { value: 'number', label: 'Number' },
  { value: 'file', label: 'File' },
  { value: 'select', label: 'Select' },
];

export function InputConfigEditor({ data, onChange }: InputConfigEditorProps) {
  const config = data.config as InputNodeConfig;

  const updateConfig = (newConfig: Partial<InputNodeConfig>) => {
    onChange({
      ...data,
      config: {
        ...config,
        ...newConfig,
      },
    });
  };

  const addParameter = () => {
    const newParam = {
      key: `param_${Date.now()}`,
      label: 'New Parameter',
      type: 'text' as InputTypeEnum,
      required: false,
    };
    updateConfig({
      parameters: [...(config.parameters || []), newParam],
    });
  };

  const removeParameter = (index: number) => {
    const newParams = [...(config.parameters || [])];
    newParams.splice(index, 1);
    updateConfig({ parameters: newParams });
  };

  const updateParameter = (index: number, updates: Partial<typeof newParams[0]>) => {
    const newParams = [...(config.parameters || [])];
    newParams[index] = { ...newParams[index], ...updates };
    updateConfig({ parameters: newParams });
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <label className="text-xs font-medium text-gray-700">
          Input Parameters
        </label>
        <button
          onClick={addParameter}
          className="flex items-center gap-1 px-2 py-1 text-xs text-blue-600 hover:bg-blue-50 rounded-md transition-colors"
        >
          <Plus className="w-3.5 h-3.5" />
          Add
        </button>
      </div>

      <div className="space-y-2">
        {(!config.parameters || config.parameters.length === 0) && (
          <p className="text-xs text-gray-400 text-center py-4 border border-dashed border-gray-200 rounded-md">
            No parameters configured
          </p>
        )}

        {(config.parameters || []).map((param, index) => (
          <div
            key={index}
            className="p-3 bg-gray-50 border border-gray-200 rounded-md space-y-2"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-gray-600">
                Parameter {index + 1}
              </span>
              <button
                onClick={() => removeParameter(index)}
                className="p-1 hover:bg-red-50 rounded text-red-500 transition-colors"
                title="Remove parameter"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs text-gray-500">Key</label>
                <input
                  type="text"
                  value={param.key}
                  onChange={(e) => updateParameter(index, { key: e.target.value })}
                  className="w-full px-2 py-1.5 text-xs border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                  placeholder="variable_name"
                />
              </div>

              <div>
                <label className="block text-xs text-gray-500">Label</label>
                <input
                  type="text"
                  value={param.label}
                  onChange={(e) => updateParameter(index, { label: e.target.value })}
                  className="w-full px-2 py-1.5 text-xs border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                  placeholder="Display Name"
                />
              </div>

              <div>
                <label className="block text-xs text-gray-500">Type</label>
                <select
                  value={param.type}
                  onChange={(e) =>
                    updateParameter(index, { type: e.target.value as InputTypeEnum })}
                  className="w-full px-2 py-1.5 text-xs border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                >
                  {inputTypeOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  )}
                </select>
              </div>

              <div>
                <label className="block text-xs text-gray-500">Default Value</label>
                <input
                  type="text"
                  value={param.defaultValue ?? ''}
                  onChange={(e) =>
                    updateParameter(index, {
                      defaultValue: param.type === 'number'
                        ? Number(e.target.value)
                        : e.target.value,
                    })
                  }
                  className="w-full px-2 py-1.5 text-xs border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                  placeholder={param.type === 'number' ? '0' : 'default'}
                />
              </div>
            </div>

            <div className="flex items-center gap-2">
              <label className="flex items-center gap-1 text-xs text-gray-600">
                <input
                  type="checkbox"
                  checked={param.required}
                  onChange={(e) =>
                    updateParameter(index, { required: e.target.checked })
                  }
                  className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                />
                Required
              </label>
            </div>

            {param.type === 'select' && (
              <div>
                <label className="block text-xs text-gray-500 mb-1">
                  Options (comma-separated)
                </label>
                <input
                  type="text"
                  value={param.options?.join(', ') || ''}
                  onChange={(e) =>
                    updateParameter(index, {
                      options: e.target.value.split(',').map(s => s.trim()).filter(Boolean),
                    })
                  }
                  className="w-full px-2 py-1.5 text-xs border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                  placeholder="option1, option2, option3"
                />
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
