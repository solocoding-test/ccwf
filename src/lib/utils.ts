import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
import Handlebars from 'handlebars';
import { JSONPath } from 'jsonpath-plus';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function generateId(prefix = 'id'): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

export function interpolateTemplate(template: string, context: Record<string, unknown>): string {
  try {
    const compiled = Handlebars.compile(template);
    return compiled(context);
  } catch (error) {
    console.error('Template interpolation error:', error);
    return template;
  }
}

export function extractJsonPath(json: unknown, path: string): unknown {
  try {
    const jsonObj = json as string | number | boolean | object | any[] | null;
    const result = JSONPath({ path, json: jsonObj });
    if (Array.isArray(result) && result.length === 1) {
      return result[0];
    }
    if (Array.isArray(result) && result.length > 0) {
      return result;
    }
    return undefined;
  } catch (error) {
    console.error('JSONPath extraction error:', error);
    return undefined;
  }
}

export function evaluateCondition(
  condition: string,
  context: Record<string, unknown>
): boolean {
  const varMatch = condition.match(/\{\{([^}]+)\}\}\s*(\S+)\s*(.+)/);
  
  if (!varMatch) {
    return false;
  }

  const [, variablePath, operator, rawValue] = varMatch;
  const value = rawValue.trim().replace(/^["']|["']$/g, '');
  
  const variableValue = extractValueFromPath(variablePath, context);

  switch (operator) {
    case '==':
      return String(variableValue) === value;
    case '!=':
      return String(variableValue) !== value;
    case 'contains':
      return String(variableValue).includes(value);
    case 'matches':
      try {
        const regex = new RegExp(value);
        return regex.test(String(variableValue));
      } catch {
        return false;
      }
    case 'gt':
      return Number(variableValue) > Number(value);
    case 'lt':
      return Number(variableValue) < Number(value);
    case 'isEmpty':
      return variableValue === undefined || variableValue === null || 
             variableValue === '' || 
             (Array.isArray(variableValue) && variableValue.length === 0) ||
             (typeof variableValue === 'object' && variableValue !== null && 
              Object.keys(variableValue).length === 0);
    case 'isNotEmpty':
      return !evaluateCondition(`{{${variablePath}}} isEmpty`, context);
    default:
      return false;
  }
}

function extractValueFromPath(path: string, context: Record<string, unknown>): unknown {
  const parts = path.split('.');
  let value: unknown = context;
  
  for (const part of parts) {
    if (value === null || value === undefined) {
      return undefined;
    }
    if (typeof value === 'object' && part in (value as Record<string, unknown>)) {
      value = (value as Record<string, unknown>)[part];
    } else {
      return undefined;
    }
  }
  
  return value;
}

export function parseJsonSafely(str: string): unknown {
  try {
    return JSON.parse(str);
  } catch {
    return undefined;
  }
}

export function sanitizeJsonForExport(obj: unknown): unknown {
  if (obj === null || obj === undefined) {
    return obj;
  }
  
  if (typeof obj === 'string') {
    return obj.replace(/(sk-[a-zA-Z0-9]{48})/g, '[API_KEY_REDACTED]')
              .replace(/(ANTHROPIC_API_KEY\s*[=:]\s*)[^\s]+/g, '$1[REDACTED]');
  }
  
  if (Array.isArray(obj)) {
    return obj.map(item => sanitizeJsonForExport(item));
  }
  
  if (typeof obj === 'object') {
    const result: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(obj as Record<string, unknown>)) {
      result[key] = sanitizeJsonForExport(value);
    }
    return result;
  }
  
  return obj;
}

export async function timeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  const controller = new AbortController();
  const timeoutPromise = new Promise<never>((_, reject) => {
    const timeoutId = setTimeout(() => {
      controller.abort();
      reject(new Error(`Timeout after ${ms}ms`));
    }, ms);
    controller.signal.addEventListener('abort', () => clearTimeout(timeoutId));
  });
  
  return Promise.race([promise, timeoutPromise]);
}
