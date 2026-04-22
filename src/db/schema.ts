import { sqliteTable, text, integer, blob } from 'drizzle-orm/sqlite-core';

export const workflows = sqliteTable('workflows', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  description: text('description'),
  nodes: text('nodes', { mode: 'json' }).notNull(),
  edges: text('edges', { mode: 'json' }).notNull(),
  variables: text('variables', { mode: 'json' }),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull().defaultNow(),
  updatedAt: integer('updated_at', { mode: 'timestamp' }).notNull().defaultNow(),
});

export const runHistory = sqliteTable('run_history', {
  id: text('id').primaryKey(),
  workflowId: text('workflow_id').references(() => workflows.id, { onDelete: 'cascade' }),
  workflowSnapshot: text('workflow_snapshot', { mode: 'json' }).notNull(),
  inputParams: text('input_params', { mode: 'json' }),
  nodeOutputs: text('node_outputs', { mode: 'json' }),
  status: text('status').notNull(),
  totalDurationMs: integer('total_duration_ms'),
  tokenUsage: text('token_usage', { mode: 'json' }),
  errorMessage: text('error_message'),
  workspacePath: text('workspace_path'),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull().defaultNow(),
});

export const userSettings = sqliteTable('user_settings', {
  id: text('id').primaryKey(),
  anthropicApiKey: text('anthropic_api_key'),
  defaultModel: text('default_model').default('claude-sonnet-4-6'),
  maxWorkspaceSizeMb: integer('max_workspace_size_mb').default(100),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull().defaultNow(),
  updatedAt: integer('updated_at', { mode: 'timestamp' }).notNull().defaultNow(),
});
