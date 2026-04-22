import { 
  WorkflowDefinition, 
  NodeData, 
  NodeType,
  AgentNodeConfig,
  InputNodeConfig,
  OutputNodeConfig,
  ConditionNodeConfig,
  TransformNodeConfig,
  LoopNodeConfig,
  NodeStatus,
  WorkflowStatus,
  LogEntry
} from '@/types';
import { 
  interpolateTemplate, 
  evaluateCondition, 
  extractJsonPath,
  parseJsonSafely,
  timeout
} from '@/lib/utils';
import Handlebars from 'handlebars';

export interface ExecutionContext {
  inputParams: Record<string, unknown>;
  variables: Record<string, unknown>;
  nodeOutputs: Record<string, unknown>;
  iteration?: {
    index: number;
    prevOutput: unknown;
  };
}

export interface NodeExecutionResult {
  success: boolean;
  output: unknown;
  error?: string;
  tokenUsage?: {
    input: number;
    output: number;
  };
}

export interface ExecutionCallbacks {
  onNodeStart: (nodeId: string) => void;
  onNodeComplete: (nodeId: string, result: NodeExecutionResult) => void;
  onNodeError: (nodeId: string, error: string) => void;
  onLog: (log: Omit<LogEntry, 'timestamp'>) => void;
  onProgress: (current: number, total: number) => void;
}

export function topologicalSort(
  nodes: WorkflowDefinition['nodes'],
  edges: WorkflowDefinition['edges']
): string[][] {
  const nodeIds = new Set(nodes.map(n => n.id));
  const inDegree: Map<string, number> = new Map();
  const adjacency: Map<string, string[]> = new Map();

  nodes.forEach(n => {
    inDegree.set(n.id, 0);
    adjacency.set(n.id, []);
  });

  edges.forEach(e => {
    if (nodeIds.has(e.source) && nodeIds.has(e.target)) {
      const current = inDegree.get(e.target) || 0;
      inDegree.set(e.target, current + 1);
      
      const neighbors = adjacency.get(e.source) || [];
      neighbors.push(e.target);
      adjacency.set(e.source, neighbors);
    }
  });

  const levels: string[][] = [];
  const queue: string[] = [];
  nodeIds.forEach(id => {
    if (inDegree.get(id) === 0) {
      queue.push(id);
    }
  });

  while (queue.length > 0) {
    const level: string[] = [];
    const levelSize = queue.length;

    for (let i = 0; i < levelSize; i++) {
      const nodeId = queue.shift()!;
      level.push(nodeId);

      const neighbors = adjacency.get(nodeId) || [];
      for (const neighbor of neighbors) {
        const degree = (inDegree.get(neighbor) || 0) - 1;
        inDegree.set(neighbor, degree);
        if (degree === 0) {
          queue.push(neighbor);
        }
      }
    }

    if (level.length > 0) {
      levels.push(level);
    }
  }

  return levels;
}

export function getUpstreamOutputs(
  nodeId: string,
  edges: WorkflowDefinition['edges'],
  nodeOutputs: Record<string, unknown>
): Record<string, unknown> {
  const upstream: Record<string, unknown> = {};
  
  edges
    .filter(e => e.target === nodeId)
    .forEach(e => {
      upstream[e.source] = nodeOutputs[e.source];
    });

  return upstream;
}

export function buildContext(
  nodeId: string,
  workflow: WorkflowDefinition,
  baseContext: ExecutionContext
): Record<string, unknown> {
  const upstream = getUpstreamOutputs(nodeId, workflow.edges, baseContext.nodeOutputs);
  
  const context: Record<string, unknown> = {
    ...baseContext.inputParams,
    ...baseContext.variables,
    ...baseContext.nodeOutputs,
    input: baseContext.inputParams,
    vars: baseContext.variables,
    output: Object.values(upstream).length === 1 
      ? Object.values(upstream)[0] 
      : upstream,
    upstream,
  };

  if (baseContext.iteration) {
    context.iteration = baseContext.iteration;
  }

  const node = workflow.nodes.find(n => n.id === nodeId);
  if (node) {
    context.node = {
      id: nodeId,
      type: node.type,
      label: node.data.label,
    };
  }

  return context;
}

export class WorkflowExecutor {
  private workflow: WorkflowDefinition;
  private callbacks: ExecutionCallbacks;
  private isRunning: boolean = false;
  private isPaused: boolean = false;
  private executionOrder: string[][];
  private nodeOutputs: Record<string, unknown> = {};
  private abortController: AbortController;

  constructor(workflow: WorkflowDefinition, callbacks: ExecutionCallbacks) {
    this.workflow = workflow;
    this.callbacks = callbacks;
    this.executionOrder = topologicalSort(workflow.nodes, workflow.edges);
    this.abortController = new AbortController();
  }

  async execute(
    inputParams: Record<string, unknown>,
    variables: Record<string, unknown> = {}
  ): Promise<Record<string, unknown>> {
    this.isRunning = true;
    this.nodeOutputs = {};

    const baseContext: ExecutionContext = {
      inputParams,
      variables,
      nodeOutputs: this.nodeOutputs,
    };

    const totalNodes = this.workflow.nodes.length;
    let completedNodes = 0;

    try {
      for (const level of this.executionOrder) {
        if (!this.isRunning) break;

        while (this.isPaused && this.isRunning) {
          await new Promise(resolve => setTimeout(resolve, 100));
        }

        const promises = level.map(nodeId => 
          this.executeNode(nodeId, baseContext)
        );

        const results = await Promise.allSettled(promises);

        results.forEach((result, index) => {
          const nodeId = level[index];
          
          if (result.status === 'fulfilled') {
            this.nodeOutputs[nodeId] = result.value.output;
            this.callbacks.onNodeComplete(nodeId, result.value);
            
            if (result.value.tokenUsage) {
              this.callbacks.onLog({
                level: 'info',
                nodeId,
                message: `Token usage: ${result.value.tokenUsage.input} input, ${result.value.tokenUsage.output} output`,
              });
            }
          } else {
            this.callbacks.onNodeError(nodeId, result.reason.message || 'Unknown error');
          }
          
          completedNodes++;
          this.callbacks.onProgress(completedNodes, totalNodes);
        });
      }
    } finally {
      this.isRunning = false;
    }

    return { ...this.nodeOutputs };
  }

  private async executeNode(
    nodeId: string,
    baseContext: ExecutionContext
  ): Promise<NodeExecutionResult> {
    const node = this.workflow.nodes.find(n => n.id === nodeId);
    
    if (!node) {
      return {
        success: false,
        output: undefined,
        error: `Node ${nodeId} not found`,
      };
    }

    this.callbacks.onNodeStart(nodeId);
    this.callbacks.onLog({
      level: 'info',
      nodeId,
      message: `Executing ${node.data.type} node: ${node.data.label}`,
    });

    const context = buildContext(nodeId, this.workflow, baseContext);

    try {
      let result: NodeExecutionResult;

      switch (node.data.type as NodeType) {
        case 'input':
          result = await this.executeInputNode(node.data, context);
          break;
        case 'output':
          result = await this.executeOutputNode(node.data, context);
          break;
        case 'agent':
          result = await this.executeAgentNode(node.data, context);
          break;
        case 'condition':
          result = await this.executeConditionNode(node.data, context);
          break;
        case 'transform':
          result = await this.executeTransformNode(node.data, context);
          break;
        case 'loop':
          result = await this.executeLoopNode(node.data, context);
          break;
        default:
          result = {
            success: true,
            output: undefined,
          };
      }

      this.callbacks.onLog({
        level: result.success ? 'info' : 'error',
        nodeId,
        message: result.success 
          ? `Node completed successfully` 
          : `Node failed: ${result.error}`,
      });

      return result;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      
      this.callbacks.onLog({
        level: 'error',
        nodeId,
        message: `Error: ${errorMessage}`,
        data: error,
      });

      return {
        success: false,
        output: undefined,
        error: errorMessage,
      };
    }
  }

  private async executeInputNode(
    data: NodeData,
    context: Record<string, unknown>
  ): Promise<NodeExecutionResult> {
    const config = data.config as InputNodeConfig;
    const output: Record<string, unknown> = {};

    config.parameters?.forEach(param => {
      const value = context[param.key] ?? param.defaultValue;
      output[param.key] = value;
    });

    return {
      success: true,
      output,
    };
  }

  private async executeOutputNode(
    data: NodeData,
    context: Record<string, unknown>
  ): Promise<NodeExecutionResult> {
    const config = data.config as OutputNodeConfig;
    const upstream = (context as Record<string, unknown>).upstream as Record<string, unknown>;

    if (config.aggregateMode && config.template) {
      try {
        const compiled = Handlebars.compile(config.template);
        const output = compiled(context);
        return {
          success: true,
          output,
        };
      } catch (error) {
        return {
          success: false,
          output: undefined,
          error: `Template compilation failed: ${error}`,
        };
      }
    }

    const values = Object.values(upstream);
    const output = values.length === 1 ? values[0] : upstream;

    return {
      success: true,
      output,
    };
  }

  private async executeAgentNode(
    data: NodeData,
    context: Record<string, unknown>
  ): Promise<NodeExecutionResult> {
    const config = data.config as AgentNodeConfig;
    
    let systemPrompt = config.systemPrompt;
    let taskPrompt = config.taskPrompt;

    try {
      if (systemPrompt) {
        systemPrompt = interpolateTemplate(systemPrompt, context);
      }
      if (taskPrompt) {
        taskPrompt = interpolateTemplate(taskPrompt, context);
      }
    } catch (error) {
      return {
        success: false,
        output: undefined,
        error: `Template interpolation failed: ${error}`,
      };
    }

    this.callbacks.onLog({
      level: 'debug',
      nodeId: undefined,
      message: `Agent call: ${JSON.stringify({
        model: config.model,
        systemPrompt: systemPrompt?.substring(0, 100),
        taskPrompt: taskPrompt?.substring(0, 100),
      })}`,
    });

    return {
      success: true,
      output: {
        message: 'Agent execution would happen here via SDK',
        systemPrompt,
        taskPrompt,
        model: config.model,
      },
      tokenUsage: {
        input: 0,
        output: 0,
      },
    };
  }

  private async executeConditionNode(
    data: NodeData,
    context: Record<string, unknown>
  ): Promise<NodeExecutionResult> {
    const config = data.config as ConditionNodeConfig;

    if (config.mode === 'llm') {
      return {
        success: true,
        output: {
          mode: 'llm',
          branches: config.branches,
          message: 'LLM-based condition evaluation would happen here',
        },
      };
    }

    const matchedBranch = config.branches.find(branch => {
      if (branch.id === 'default' || !branch.expression) {
        return false;
      }
      return evaluateCondition(branch.expression, context);
    });

    const defaultBranch = config.branches.find(b => b.id === 'default');

    return {
      success: true,
      output: {
        matchedBranch: matchedBranch?.id ?? defaultBranch?.id,
        branchLabel: matchedBranch?.label ?? defaultBranch?.label,
      },
    };
  }

  private async executeTransformNode(
    data: NodeData,
    context: Record<string, unknown>
  ): Promise<NodeExecutionResult> {
    const config = data.config as TransformNodeConfig;
    const upstream = (context as Record<string, unknown>).upstream as Record<string, unknown>;
    const input = Object.values(upstream).length === 1 
      ? Object.values(upstream)[0] 
      : upstream;

    try {
      let output: unknown;

      switch (config.type) {
        case 'jsonpath':
          if (config.jsonpath) {
            output = extractJsonPath(input, config.jsonpath);
          } else {
            output = input;
          }
          break;

        case 'template':
          if (config.template) {
            output = interpolateTemplate(config.template, context);
          } else {
            output = input;
          }
          break;

        case 'regex':
          if (config.regexPattern && typeof input === 'string') {
            const regex = new RegExp(config.regexPattern);
            if (config.regexReplacement !== undefined) {
              output = input.replace(regex, config.regexReplacement);
            } else {
              const matches = input.match(regex);
              output = matches?.[0] ?? input;
            }
          } else {
            output = input;
          }
          break;

        case 'array':
          if (!Array.isArray(input)) {
            return {
              success: false,
              output: undefined,
              error: 'Array operation requires array input',
            };
          }

          switch (config.arrayOperation) {
            case 'map':
              if (config.arrayExpression) {
                output = input.map(item => {
                  const itemContext = { ...context, item };
                  return interpolateTemplate(config.arrayExpression!, itemContext);
                });
              } else {
                output = input;
              }
              break;

            case 'filter':
              output = input;
              break;

            case 'join':
              output = input.join(config.separator ?? ', ');
              break;

            default:
              output = input;
          }
          break;

        default:
          output = input;
      }

      return {
        success: true,
        output,
      };
    } catch (error) {
      return {
        success: false,
        output: undefined,
        error: `Transform failed: ${error}`,
      };
    }
  }

  private async executeLoopNode(
    data: NodeData,
    context: Record<string, unknown>
  ): Promise<NodeExecutionResult> {
    const config = data.config as LoopNodeConfig;
    
    const maxIterations = config.maxIterations ?? 1;
    const outputs: unknown[] = [];
    let prevOutput: unknown = undefined;

    for (let i = 0; i < maxIterations; i++) {
      if (!this.isRunning) break;

      while (this.isPaused && this.isRunning) {
        await new Promise(resolve => setTimeout(resolve, 100));
      }

      this.callbacks.onLog({
        level: 'info',
        nodeId: undefined,
        message: `Loop iteration ${i + 1}/${maxIterations}`,
      });

      const iterationContext: Record<string, unknown> = {
        ...context,
        iteration: {
          index: i,
          prevOutput,
        },
      };

      prevOutput = { iteration: i, context: iterationContext };
      outputs.push(prevOutput);
    }

    if (config.mode === 'conditional' && config.exitCondition) {
      const finalContext: Record<string, unknown> = {
        ...context,
        iteration: {
          index: maxIterations,
          prevOutput,
        },
      };
      
      const shouldExit = evaluateCondition(config.exitCondition, finalContext);
      this.callbacks.onLog({
        level: 'debug',
        nodeId: undefined,
        message: `Exit condition evaluated: ${shouldExit}`,
      });
    }

    return {
      success: true,
      output: {
        iterations: maxIterations,
        outputs,
        finalOutput: prevOutput,
      },
    };
  }

  pause(): void {
    this.isPaused = true;
    this.callbacks.onLog({
      level: 'info',
      nodeId: undefined,
      message: 'Execution paused',
    });
  }

  resume(): void {
    this.isPaused = false;
    this.callbacks.onLog({
      level: 'info',
      nodeId: undefined,
      message: 'Execution resumed',
    });
  }

  stop(): void {
    this.isRunning = false;
    this.isPaused = false;
    this.abortController.abort();
    this.callbacks.onLog({
      level: 'warn',
      nodeId: undefined,
      message: 'Execution stopped',
    });
  }
}
