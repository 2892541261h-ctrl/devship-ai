// ============================================================
// DevShip AI - Agent Config Loader
// ============================================================

import * as fs from 'fs';
import * as path from 'path';
import { spawnSync } from 'child_process';
import { AgentConfig, AgentsConfig } from '../types';

export function getConfigPath(workspacePath: string): string {
  return path.join(workspacePath, '.devship', 'agents.json');
}

/**
 * 生成默认 agents.json 内容
 */
export function generateDefaultConfig(): AgentsConfig {
  return {
    agents: [
      {
        name: 'codex',
        type: 'codex',
        enabled: true,
        command: 'codex',
        args: ['exec', '{{task}}'],
        supportsNonInteractive: true,
        fallbackMode: 'none',
        cwdMode: 'workspace',
        description: 'OpenAI Codex CLI',
      },
      {
        name: 'cc-haha-direct',
        type: 'custom',
        enabled: false,
        command: 'bun',
        args: [
          '--env-file={{ccHahaEnvPath}}',
          '{{ccHahaCliPath}}',
          '-p',
          '{{task}}',
        ],
        supportsNonInteractive: true,
        fallbackMode: 'task_file',
        cwdMode: 'workspace',
        description: 'Legacy direct cc-haha entry; disabled by default',
      },
      {
        name: 'cc-haha-desktop',
        type: 'custom',
        enabled: true,
        command: 'cc-haha.exe',
        args: [],
        supportsNonInteractive: false,
        fallbackMode: 'task_file',
        cwdMode: 'workspace',
        description: 'cc-haha desktop app (interactive only)',
      },
      {
        name: 'cc-haha-kit',
        type: 'custom',
        enabled: true,
        command: 'bash',
        args: [
          '{{ccHahaLauncherPath}}',
          '-p',
          '{{task}}',
        ],
        supportsNonInteractive: true,
        fallbackMode: 'task_file',
        cwdMode: 'workspace',
        description: 'cc-haha via cc-haha-external-identity-kit launcher',
      },
    ],
  };
}

/**
 * 加载 agents 配置。
 * 如果文件不存在，自动生成默认配置。
 */
export function loadAgentConfig(workspacePath: string): AgentsConfig {
  const configPath = getConfigPath(workspacePath);
  const devshipDir = path.join(workspacePath, '.devship');

  if (!fs.existsSync(devshipDir)) {
    fs.mkdirSync(devshipDir, { recursive: true });
  }

  if (!fs.existsSync(configPath)) {
    const defaultConfig = generateDefaultConfig();
    fs.writeFileSync(configPath, JSON.stringify(defaultConfig, null, 2), 'utf-8');
    console.log(`   📝 已生成默认配置: ${configPath}`);
    return defaultConfig;
  }

  try {
    const raw = fs.readFileSync(configPath, 'utf-8');
    const config = JSON.parse(raw) as AgentsConfig;
    return config;
  } catch (err) {
    console.error(`   ⚠️ 配置文件解析失败: ${configPath}`);
    console.error(`   ${err}`);
    return { agents: [] };
  }
}

/**
 * 查找特定 agent
 */
export function findAgent(
  config: AgentsConfig,
  agentName: string
): AgentConfig | undefined {
  return config.agents.find(
    (a) => a.name === agentName && a.enabled
  );
}

/**
 * 检测 agent 是否在系统上可用（检查命令是否存在）
 */
export function checkAgentAvailability(agent: AgentConfig, workspace: string): {
  available: boolean;
  status: 'ready' | 'partial_available' | 'not_found';
  reason: string;
  details: string[];
} {
  const details: string[] = [];
  const resolvedCommand = resolveTemplate(agent.command, workspace, '__availability_check__');
  const resolvedCommandPath = resolveCommandToPath(resolvedCommand);
  const commandAvailable = resolvedCommandPath !== null;

  if (!commandAvailable) {
    return {
      available: false,
      status: 'not_found',
      reason: `命令 '${agent.command}' 不在 PATH 中，或路径不存在`,
      details: [`command not found: ${agent.command}`],
    };
  }

  details.push(`command found: ${agent.command}${resolvedCommandPath !== agent.command ? ` -> ${resolvedCommandPath}` : ''}`);

  const resolvedArgs = resolveAgentArgs(agent, workspace, '__availability_check__');
  const kitStatus = checkCcHahaKitDetails(agent, resolvedArgs);
  details.push(...kitStatus.details);
  if (kitStatus.missing.length > 0) {
    return {
      available: false,
      status: 'partial_available',
      reason: `cc-haha-kit 未就绪: ${kitStatus.missing.join(', ')}`,
      details,
    };
  }

  const missingArgPaths = findMissingArgPaths(resolvedArgs, workspace);

  if (missingArgPaths.length > 0) {
    return {
      available: false,
      status: 'partial_available',
      reason: `命令可用，但参数中的本地文件不存在: ${missingArgPaths.join(', ')}`,
      details: [...details, ...missingArgPaths.map((p) => `missing arg path: ${p}`)],
    };
  }

  if (kitStatus.checked) {
    details.push('executable ready: bash + launcher + env');
  }

  return {
    available: true,
    status: 'ready',
    reason: '命令和参数文件均已找到',
    details,
  };
}

/**
 * 解析 agent args 中的占位符
 */
export function resolveAgentArgs(
  agent: AgentConfig,
  workspace: string,
  task: string,
  taskFile?: string
): string[] {
  return agent.args.map((arg) => {
    return resolveTemplate(arg, workspace, task, taskFile);
  });
}

export function resolveAgentCommand(
  agent: AgentConfig,
  workspace: string,
  task: string,
  taskFile?: string
): string {
  const raw = resolveTemplate(agent.command, workspace, task, taskFile);
  // On Windows, resolve bare command names (like 'bun') to full paths
  return resolveCommandToPath(raw) || raw;
}

function resolveTemplate(
  value: string,
  workspace: string,
  task: string,
  taskFile?: string
): string {
  const ccHahaDir =
    process.env.DEVSHIP_CC_HAHA_DIR || path.join(workspace, '.devship', 'cc-haha');
  const ccHahaLauncherPath =
    process.env.DEVSHIP_CC_HAHA_LAUNCHER_PATH ||
    path.join(ccHahaDir, 'bin', 'claude-haha');
  const ccHahaEnvPath =
    process.env.DEVSHIP_CC_HAHA_ENV_FILE ||
    path.join(ccHahaDir, '.env');
  const values: Record<string, string> = {
    task,
    taskFile: taskFile || '',
    workspace,
    ccHahaDir,
    ccHahaLauncherPath,
    ccHahaEnvPath,
    ccHahaCliPath:
      process.env.DEVSHIP_CC_HAHA_CLI_PATH ||
      path.join(ccHahaDir, 'src', 'entrypoints', 'cli.tsx'),
    envFile: ccHahaEnvPath,
  };

  return value.replace(/\{\{(\w+)\}\}/g, (match, key) => values[key] ?? match);
}

function commandExists(command: string, workspace: string): boolean {
  const resolvedCommand = resolveTemplate(command, workspace, '__availability_check__');
  if (looksLikePath(resolvedCommand)) {
    return fs.existsSync(path.resolve(workspace, resolvedCommand));
  }

  const resolved = resolveCommandToPath(resolvedCommand);
  return resolved !== null;
}

/**
 * 将裸命令名解析为完整路径（Windows 上 .cmd 解决）
 */
export function resolveCommandToPath(command: string): string | null {
  if (looksLikePath(command)) {
    return fs.existsSync(command) ? command : null;
  }

  const lookupCommand = process.platform === 'win32' ? 'where.exe' : 'which';
  const result = spawnSync(lookupCommand, [command], {
    shell: false,
    timeout: 5000,
    windowsHide: true,
  });

  if (result.status === 0) {
    const lines = result.stdout.toString().trim().split(/\r?\n/);
    // Windows: prefer .cmd or .exe over bare wrappers
    if (process.platform === 'win32') {
      if (command.toLowerCase() === 'bash') {
        const gitBash = lines.find((l) => {
          const normalized = l.trim().toLowerCase().replace(/\//g, '\\');
          return normalized.endsWith('\\bash.exe') &&
            normalized.includes('\\git\\') &&
            !normalized.includes('\\windowsapps\\');
        });
        if (gitBash) return gitBash.trim();
      }
      const cmd = lines.find((l) => l.trim().endsWith('.cmd'));
      if (cmd) return cmd.trim();
      const exe = lines.find((l) => l.trim().endsWith('.exe'));
      if (exe) return exe.trim();
    }
    const first = lines[0]?.trim();
    return first || null;
  }

  return null;
}

function findMissingArgPaths(args: string[], workspace: string): string[] {
  const missing: string[] = [];

  for (const arg of args) {
    if (/\{\{\w+\}\}/.test(arg)) {
      missing.push(arg);
      continue;
    }

    const envFile = arg.match(/^--env-file=(.+)$/);
    if (envFile) {
      const envPath = resolvePath(workspace, envFile[1]);
      if (!fs.existsSync(envPath)) missing.push(envPath);
      continue;
    }

    if (looksLikeRequiredFileArg(arg)) {
      const filePath = resolvePath(workspace, arg);
      if (!fs.existsSync(filePath)) missing.push(filePath);
    }
  }

  return missing;
}

function looksLikePath(value: string): boolean {
  return path.isAbsolute(value) || value.includes('/') || value.includes('\\') || value.startsWith('.');
}

function looksLikeRequiredFileArg(value: string): boolean {
  if (value.startsWith('-')) return false;
  if (!looksLikePath(value)) return false;
  return true;
}

function resolvePath(workspace: string, value: string): string {
  return path.isAbsolute(value) ? value : path.resolve(workspace, value);
}

function checkCcHahaKitDetails(
  agent: AgentConfig,
  resolvedArgs: string[]
): { checked: boolean; details: string[]; missing: string[] } {
  const looksLikeKit =
    agent.name === 'cc-haha-kit' ||
    resolvedArgs.some((arg) => /claude-haha$/i.test(arg.replace(/\\/g, '/')));

  if (!looksLikeKit) {
    return { checked: false, details: [], missing: [] };
  }

  const details: string[] = [];
  const missing: string[] = [];
  const launcher = resolvedArgs.find((arg) => /claude-haha$/i.test(arg.replace(/\\/g, '/')));

  if (!launcher) {
    missing.push('launcher arg not configured');
    return { checked: true, details, missing };
  }

  if (fs.existsSync(launcher)) {
    details.push(`launcher found: ${launcher}`);
  } else {
    missing.push(`launcher not found: ${launcher}`);
  }

  const launcherDir = path.dirname(launcher);
  const ccHahaRoot = path.basename(launcherDir).toLowerCase() === 'bin'
    ? path.dirname(launcherDir)
    : path.dirname(launcher);
  const envPath = path.join(ccHahaRoot, '.env');

  if (fs.existsSync(envPath)) {
    details.push(`env found: ${envPath}`);
  } else {
    missing.push(`env not found: ${envPath}`);
  }

  return { checked: true, details, missing };
}
