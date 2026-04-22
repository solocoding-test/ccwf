export type NodeType = 'input' | 'output' | 'agent' | 'condition' | 'transform' | 'loop';

export type PortType = 'text' | 'json' | 'file' | 'any';

export type InputType = 'text' | 'number' | 'file' | 'select';

export type OutputFormat = 'markdown' | 'text' | 'json' | 'code' | 'image';

export type ConditionOperator = 
  | '==' 
  | '!=' 
  | 'contains' 
  | 'matches' 
  | 'gt' 
  | 'lt' 
  | 'isEmpty' 
  | 'isNotEmpty';

export type TransformType = 
  | 'jsonpath' 
  | 'template' 
  | 'regex' 
  | 'array';

export type LoopMode = 'fixed' | 'conditional';

export type NodeStatus = 'idle' | 'running' | 'success' | 'error' | 'paused';

export type WorkflowStatus = 'idle' | 'running' | 'success' | 'error' | 'paused';

export interface WorkflowVariable {
  key: string;
  value: string | number | boolean | null;
}

export interface InputNodeConfig {
  parameters: {
    key: string;
    label: string;
    type: InputType;
    defaultValue?: string | number;
    required: boolean;
    options?: string[];
  }[];
}

export interface OutputNodeConfig {
  format: OutputFormat;
  aggregateMode: boolean;
  template?: string;
}

export interface AgentNodeConfig {
  systemPrompt: string;
  taskPrompt: string;
  model: string;
  maxTokens: number;
  temperature: number;
  outputSchema?: string;
  allowedTools: string[];
  requireApproval: boolean;
  timeoutSeconds: number;
  retryCount: number;
  onError: 'stop' | 'skip' | 'retry';
}

export interface ConditionBranch {
  id: string;
  label: string;
  expression?: string;
  useLLM?: boolean;
  llmPrompt?: string;
}

export interface ConditionNodeConfig {
  mode: 'expression' | 'llm';
  branches: ConditionBranch[];
}

export interface TransformNodeConfig {
  type: TransformType;
  jsonpath?: string;
  template?: string;
  regexPattern?: string;
  regexReplacement?: string;
  arrayOperation?: 'map' | 'filter' | 'join';
  arrayExpression?: string;
  separator?: string;
}

export interface LoopNodeConfig {
  mode: LoopMode;
  maxIterations: number;
  exitCondition?: string;
}

export interface NodeData {
  label?: string;
  type: NodeType;
  config: InputNodeConfig | OutputNodeConfig | AgentNodeConfig | ConditionNodeConfig | TransformNodeConfig | LoopNodeConfig;
  status?: NodeStatus;
  error?: string;
  output?: unknown;
  startTime?: number;
  endTime?: number;
  tokenUsage?: {
    input: number;
    output: number;
    total: number;
  };
}

export interface Port {
  id: string;
  type: 'source' | 'target';
  dataType: PortType;
  label?: string;
}

export interface WorkflowDefinition {
  id: string;
  name: string;
  description?: string;
  nodes: {
    id: string;
    type: string;
    position: { x: number; y: number };
    data: NodeData;
  }[];
  edges: {
    id: string;
    source: string;
    target: string;
    sourceHandle?: string;
    targetHandle?: string;
  }[];
  variables: WorkflowVariable[];
  createdAt: Date;
  updatedAt: Date;
}

export interface WorkflowRuntimeState {
  workflowId: string;
  runId: string;
  status: WorkflowStatus;
  currentNodeId?: string;
  context: Record<string, unknown>;
  nodeOutputs: Record<string, unknown>;
  logs: LogEntry[];
  startTime?: number;
  endTime?: number;
  errorMessage?: string;
  totalTokenUsage: {
    input: number;
    output: number;
    total: number;
  };
}

export interface LogEntry {
  timestamp: number;
  level: 'info' | 'warn' | 'error' | 'debug';
  nodeId?: string;
  message: string;
  data?: unknown;
}

export interface RunHistoryEntry {
  id: string;
  workflowId: string;
  workflowSnapshot: WorkflowDefinition;
  inputParams: Record<string, unknown>;
  nodeOutputs: Record<string, unknown>;
  status: WorkflowStatus;
  totalDurationMs?: number;
  tokenUsage?: {
    input: number;
    output: number;
    total: number;
  };
  errorMessage?: string;
  workspacePath?: string;
  createdAt: Date;
}
