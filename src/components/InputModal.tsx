'use client';

import React, { useState } from 'react';
import { X, Play, Type, Hash, FileUp, List } from 'lucide-react';
import { NodeData, InputNodeConfig, InputType } from '@/types';
import { cn } from '@/lib/utils';

interface InputModalProps {
  isOpen: boolean;
  onClose: () => void;
  onRun: (inputs: Record<string, unknown>) => void;
  inputNodes: { id: string; data: NodeData }[];
}

const inputTypeIcons: Record<InputType, React.ReactNode> = {
  text: <Type className="w-4 h-4" />,
  number: <Hash className="w-4 h-4" />,
  file: <FileUp className="w-4 h-4" />,
  select: <List className="w-4 h-4" />,
};

export function InputModal({ isOpen, onClose, onRun, inputNodes }: InputModalProps) {
  const [inputs, setInputs] = useState<Record<string, unknown>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});

  React.useEffect(() => {
    if (isOpen) {
      const defaultInputs: Record<string, unknown> = {};
      
      inputNodes.forEach((node) => {
        const config = node.data.config as InputNodeConfig;
        config.parameters?.forEach((param) => {
          const key = `${node.id}.${param.key}`;
          if (param.defaultValue !== undefined) {
            defaultInputs[key] = param.defaultValue;
          }
        });
      });
      
      setInputs(defaultInputs);
      setErrors({});
    }
  }, [isOpen, inputNodes]);

  const handleInputChange = (key: string, value: unknown) => {
    setInputs((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: '' }));
  };

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {};
    let isValid = true;

    inputNodes.forEach((node) => {
      const config = node.data.config as InputNodeConfig;
      config.parameters?.forEach((param) => {
        const key = `${node.id}.${param.key}`;
        const value = inputs[key];
        
        if (param.required && (value === undefined || value === '' || value === null)) {
          newErrors[key] = `${param.label} is required`;
          isValid = false;
        }
        
        if (param.type === 'number' && value !== undefined && value !== '' && isNaN(Number(value))) {
          newErrors[key] = `${param.label} must be a number`;
          isValid = false;
        }
      });
    });

    setErrors(newErrors);
    return isValid;
  };

  const handleRun = () => {
    if (validate()) {
      onRun(inputs);
      onClose();
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl max-h-[80vh] flex flex-col m-4">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900">Run Workflow</h2>
          <button
            onClick={onClose}
            className="p-1 hover:bg-gray-100 rounded-md transition-colors"
          >
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {inputNodes.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              <p>No input parameters required.</p>
              <p className="text-sm mt-1">Click Run to start the workflow.</p>
            </div>
          ) : (
            inputNodes.map((node) => {
              const config = node.data.config as InputNodeConfig;
              
              return (
                <div key={node.id} className="space-y-4">
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-green-500" />
                    <h3 className="text-sm font-medium text-gray-700">
                      {node.data.label}
                    </h3>
                  </div>

                  <div className="grid grid-cols-1 gap-4 pl-4 border-l-2 border-gray-100">
                    {config.parameters?.map((param) => {
                      const key = `${node.id}.${param.key}`;
                      const error = errors[key];

                      return (
                        <div key={key} className="space-y-1">
                          <label className="flex items-center gap-1 text-xs font-medium text-gray-700">
                            {inputTypeIcons[param.type]}
                            {param.label}
                            {param.required && <span className="text-red-500">*</span>}
                          </label>

                          {param.type === 'text' && (
                            <input
                              type="text"
                              value={(inputs[key] as string) || ''}
                              onChange={(e) => handleInputChange(key, e.target.value)}
                              className={cn(
                                'w-full px-3 py-2 text-sm border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent',
                                error ? 'border-red-300 bg-red-50' : 'border-gray-300'
                              )}
                              placeholder={`Enter ${param.label.toLowerCase()}`}
                            />
                          )}

                          {param.type === 'number' && (
                            <input
                              type="number"
                              value={(inputs[key] as number) ?? ''}
                              onChange={(e) => handleInputChange(key, e.target.value ? Number(e.target.value) : '')}
                              className={cn(
                                'w-full px-3 py-2 text-sm border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent',
                                error ? 'border-red-300 bg-red-50' : 'border-gray-300'
                              )}
                            />
                          )}

                          {param.type === 'select' && param.options && (
                            <select
                              value={(inputs[key] as string) || ''}
                              onChange={(e) => handleInputChange(key, e.target.value)}
                              className={cn(
                                'w-full px-3 py-2 text-sm border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent',
                                error ? 'border-red-300 bg-red-50' : 'border-gray-300'
                              )}
                            >
                              <option value="">Select an option</option>
                              {param.options.map((option) => (
                                <option key={option} value={option}>
                                  {option}
                                </option>
                              ))}
                            </select>
                          )}

                          {param.type === 'file' && (
                            <div className="flex items-center gap-2">
                              <input
                                type="file"
                                onChange={(e) => {
                                  const file = e.target.files?.[0];
                                  if (file) {
                                    handleInputChange(key, { name: file.name, size: file.size });
                                  }
                                }}
                                className={cn(
                                  'flex-1 text-sm text-gray-500 file:mr-4 file:py-1.5 file:px-3 file:rounded-md file:border-0 file:text-sm file:font-medium file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100',
                                  error && 'text-red-500'
                                )}
                              />
                            </div>
                          )}

                          {error && (
                            <p className="text-xs text-red-600">{error}</p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })
          )}
        </div>

        <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-gray-200 bg-gray-50 rounded-b-xl">
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleRun}
            className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 transition-colors shadow-sm"
          >
            <Play className="w-4 h-4" />
            Run Workflow
          </button>
        </div>
      </div>
    </div>
  );
}
