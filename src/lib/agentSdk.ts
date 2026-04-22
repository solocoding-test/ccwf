import { query } from '@anthropic-ai/claude-agent-sdk';
import { AgentNodeConfig } from '@/types';
import { interpolateTemplate, timeout } from '@/lib/utils';

export interface AgentExecutionResult {
  success: boolean;
  output: unknown;
  error?: string;
  tokenUsage?: {
    input: number;
    output: number;
  };
  sessionId?: string;
  messages?: unknown[];
}

export interface AgentExecutionCallbacks {
  onText?: (text: string) => void;
  onToolCall?: (toolName: string, input: unknown) => void;
  onToolResult?: (toolName: string, result: unknown) => void;
  onProgress?: (message: string) => void;
}

const DEFAULT_MODELS = [
  'claude-sonnet-4-6',
  'claude-opus-4-7',
  'claude-sonnet-4-20250514',
  'claude-opus-4-20250514',
];

export async function executeAgent(
  config: AgentNodeConfig,
  context: Record<string, unknown>,
  workspacePath: string,
  callbacks?: AgentExecutionCallbacks
): Promise<AgentExecutionResult> {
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

  if (!taskPrompt) {
    return {
      success: false,
      output: undefined,
      error: 'Task prompt is required',
    };
  }

  const apiKey = process.env.ANTHROPIC_API_KEY;
  
  if (!apiKey) {
    return {
      success: false,
      output: undefined,
      error: 'ANTHROPIC_API_KEY environment variable not set',
    };
  }

  const allMessages: unknown[] = [];
  let finalText = '';
  let sessionId: string | undefined;
  let totalInputTokens = 0;
  let totalOutputTokens = 0;

  try {
    const queryOptions = {
      model: config.model,
      systemPrompt: systemPrompt || undefined,
      maxTokens: config.maxTokens,
      temperature: config.temperature,
      allowedTools: config.allowedTools || [],
      permissionMode: 'acceptEdits' as const,
      cwd: workspacePath,
      maxTurns: 50,
      timeout: config.timeoutSeconds * 1000,
    };

    if (config.outputSchema) {
      try {
        const schema = JSON.parse(config.outputSchema);
        (queryOptions as any).outputFormat = {
          type: 'json_schema',
          schema,
        };
      } catch {
        callbacks?.onProgress?.('Warning: Invalid output schema, ignoring');
      }
    }

    const execution = timeout(
      (async () => {
        for await (const message of query({
          prompt: taskPrompt,
          options: queryOptions,
        })) {
          allMessages.push(message);

          if (message.type === 'system' && message.subtype === 'init') {
            sessionId = message.session_id;
            callbacks?.onProgress?.(`Session started: ${sessionId}`);
          }

          if (message.type === 'assistant' && message.message?.content) {
            const content = message.message.content as unknown[];
            for (const block of content) {
              if (block && typeof block === 'object') {
                const blockObj = block as Record<string, unknown>;
                if ('text' in blockObj && typeof blockObj.text === 'string') {
                  finalText += blockObj.text;
                  callbacks?.onText?.(blockObj.text);
                }
                if ('name' in blockObj && typeof blockObj.name === 'string') {
                  callbacks?.onToolCall?.(blockObj.name, blockObj.input);
                }
              }
            }
          }

          if (message.type === 'user' && message.message?.content) {
            const content = message.message.content as unknown[];
            for (const block of content) {
              if (block && typeof block === 'object') {
                const blockObj = block as Record<string, unknown>;
                if ('name' in blockObj && typeof blockObj.name === 'string') {
                  callbacks?.onToolResult?.(blockObj.name, blockObj.content);
                }
              }
            }
          }

          if (message.type === 'result') {
            if (message.usage) {
              totalInputTokens = message.usage.input_tokens || 0;
              totalOutputTokens = message.usage.output_tokens || 0;
            }

            if (message.subtype === 'success') {
              finalText = message.result || finalText;
            } else {
              return {
                success: false,
                output: undefined,
                error: `Agent execution stopped: ${message.subtype}`,
                sessionId,
                messages: allMessages,
              };
            }
          }
        }

        return {
          success: true,
          output: finalText,
          sessionId,
          messages: allMessages,
          tokenUsage: {
            input: totalInputTokens,
            output: totalOutputTokens,
          },
        };
      })(),
      config.timeoutSeconds * 1000
    );

    return await execution;
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    
    if (config.retryCount > 0 && !errorMessage.includes('timeout')) {
      callbacks?.onProgress?.(`Retrying... (${config.retryCount} attempts remaining)`);
      
      const retryConfig = {
        ...config,
        retryCount: config.retryCount - 1,
      };
      
      return executeAgent(retryConfig, context, workspacePath, callbacks);
    }

    return {
      success: false,
      output: undefined,
      error: errorMessage,
      sessionId,
      messages: allMessages,
      tokenUsage: {
        input: totalInputTokens,
        output: totalOutputTokens,
      },
    };
  }
}

export function getAvailableModels(): string[] {
  return DEFAULT_MODELS;
}

export function getAvailableTools(): { name: string; description: string }[] {
  return [
    { name: 'Read', description: 'Read file contents' },
    { name: 'Edit', description: 'Modify existing files' },
    { name: 'Write', description: 'Create new files' },
    { name: 'Glob', description: 'Find files by pattern' },
    { name: 'Grep', description: 'Search content with regex' },
    { name: 'Bash', description: 'Execute shell commands' },
    { name: 'WebSearch', description: 'Search the web' },
    { name: 'WebFetch', description: 'Fetch and parse web pages' },
  ];
}
