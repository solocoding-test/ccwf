import { InputNode } from './InputNode';
import { OutputNode } from './OutputNode';
import { AgentNode } from './AgentNode';
import { ConditionNode } from './ConditionNode';
import { TransformNode } from './TransformNode';
import { LoopNode } from './LoopNode';
import { NodeType } from '@/types';

export const nodeTypes = {
  input: InputNode,
  output: OutputNode,
  agent: AgentNode,
  condition: ConditionNode,
  transform: TransformNode,
  loop: LoopNode,
} as const;

export const nodeTypeLabels: Record<NodeType, string> = {
  input: 'Input',
  output: 'Output',
  agent: 'Agent',
  condition: 'Condition',
  transform: 'Transform',
  loop: 'Loop',
};

export const nodeTypeCategories: Record<string, NodeType[]> = {
  'Basic': ['input', 'output'],
  'Agent': ['agent'],
  'Control Flow': ['condition', 'loop'],
  'Data Processing': ['transform'],
};
