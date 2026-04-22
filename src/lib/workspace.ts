import { promises as fs } from 'fs';
import * as path from 'path';
import * as os from 'os';
import { randomUUID } from 'crypto';

const WORKSPACE_BASE = process.env.WORKSPACE_BASE || path.join(os.tmpdir(), 'flowforge-workspaces');
const DEFAULT_MAX_SIZE_MB = 100;

export interface WorkspaceInfo {
  id: string;
  path: string;
  createdAt: number;
  sizeBytes: number;
}

export async function createWorkspace(maxSizeMb: number = DEFAULT_MAX_SIZE_MB): Promise<WorkspaceInfo> {
  const id = randomUUID();
  const workspacePath = path.join(WORKSPACE_BASE, id);
  
  await fs.mkdir(workspacePath, { recursive: true });
  
  return {
    id,
    path: workspacePath,
    createdAt: Date.now(),
    sizeBytes: 0,
  };
}

export async function getWorkspaceSize(workspacePath: string): Promise<number> {
  try {
    const stats = await fs.stat(workspacePath);
    
    if (!stats.isDirectory()) {
      return stats.size;
    }

    let totalSize = 0;
    const entries = await fs.readdir(workspacePath, { withFileTypes: true });

    for (const entry of entries) {
      const entryPath = path.join(workspacePath, entry.name);
      totalSize += await getWorkspaceSize(entryPath);
    }

    return totalSize;
  } catch {
    return 0;
  }
}

export async function checkWorkspaceLimit(
  workspacePath: string,
  maxSizeMb: number,
  additionalBytes: number = 0
): Promise<{ withinLimit: boolean; currentSize: number; limit: number }> {
  const currentSize = await getWorkspaceSize(workspacePath);
  const limit = maxSizeMb * 1024 * 1024;
  
  return {
    withinLimit: currentSize + additionalBytes <= limit,
    currentSize,
    limit,
  };
}

export async function deleteWorkspace(workspacePath: string): Promise<void> {
  try {
    await fs.rm(workspacePath, { recursive: true, force: true });
  } catch (error) {
    console.error(`Failed to delete workspace ${workspacePath}:`, error);
  }
}

export async function listWorkspaces(): Promise<WorkspaceInfo[]> {
  try {
    const entries = await fs.readdir(WORKSPACE_BASE, { withFileTypes: true });
    const workspaces: WorkspaceInfo[] = [];

    for (const entry of entries) {
      if (entry.isDirectory()) {
        const workspacePath = path.join(WORKSPACE_BASE, entry.name);
        const stats = await fs.stat(workspacePath);
        
        workspaces.push({
          id: entry.name,
          path: workspacePath,
          createdAt: stats.birthtimeMs,
          sizeBytes: await getWorkspaceSize(workspacePath),
        });
      }
    }

    return workspaces.sort((a, b) => b.createdAt - a.createdAt);
  } catch {
    return [];
  }
}

export async function cleanupOldWorkspaces(
  maxAgeMs: number = 7 * 24 * 60 * 60 * 1000
): Promise<number> {
  const workspaces = await listWorkspaces();
  const now = Date.now();
  let deletedCount = 0;

  for (const workspace of workspaces) {
    if (now - workspace.createdAt > maxAgeMs) {
      await deleteWorkspace(workspace.path);
      deletedCount++;
    }
  }

  return deletedCount;
}

export async function writeWorkspaceFile(
  workspacePath: string,
  filePath: string,
  content: string,
  maxSizeMb: number = DEFAULT_MAX_SIZE_MB
): Promise<{ success: boolean; error?: string }> {
  const fullPath = path.resolve(workspacePath, filePath);
  
  if (!fullPath.startsWith(workspacePath)) {
    return {
      success: false,
      error: 'Access denied: Path outside workspace',
    };
  }

  const contentBytes = Buffer.from(content).length;
  const limitCheck = await checkWorkspaceLimit(workspacePath, maxSizeMb, contentBytes);

  if (!limitCheck.withinLimit) {
    return {
      success: false,
      error: `Workspace limit exceeded. Current: ${(limitCheck.currentSize / 1024 / 1024).toFixed(2)}MB, Limit: ${maxSizeMb}MB`,
    };
  }

  try {
    const dir = path.dirname(fullPath);
    await fs.mkdir(dir, { recursive: true });
    await fs.writeFile(fullPath, content, 'utf-8');
    
    return { success: true };
  } catch (error) {
    return {
      success: false,
      error: `Failed to write file: ${error}`,
    };
  }
}

export async function readWorkspaceFile(
  workspacePath: string,
  filePath: string
): Promise<{ success: boolean; content?: string; error?: string }> {
  const fullPath = path.resolve(workspacePath, filePath);
  
  if (!fullPath.startsWith(workspacePath)) {
    return {
      success: false,
      error: 'Access denied: Path outside workspace',
    };
  }

  try {
    const content = await fs.readFile(fullPath, 'utf-8');
    return {
      success: true,
      content,
    };
  } catch (error) {
    return {
      success: false,
      error: `Failed to read file: ${error}`,
    };
  }
}

export async function listWorkspaceFiles(
  workspacePath: string
): Promise<{ success: boolean; files?: string[]; error?: string }> {
  try {
    const files: string[] = [];
    
    const scanDir = async (dir: string, base: string = '') => {
      const entries = await fs.readdir(dir, { withFileTypes: true });
      
      for (const entry of entries) {
        const relativePath = path.join(base, entry.name);
        
        if (entry.isDirectory()) {
          await scanDir(path.join(dir, entry.name), relativePath);
        } else {
          files.push(relativePath);
        }
      }
    };
    
    await scanDir(workspacePath);
    
    return {
      success: true,
      files,
    };
  } catch (error) {
    return {
      success: false,
      error: `Failed to list files: ${error}`,
    };
  }
}
