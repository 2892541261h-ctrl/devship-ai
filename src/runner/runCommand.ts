// ============================================================
// DevShip AI - Command Runner
// ============================================================

import { spawn, execSync } from 'child_process';
import { CommandResult } from '../types';

export interface RunOptions {
  cwd: string;
  timeout?: number; // ms
}

/**
 * 运行命令并捕获 stdout、stderr、exitCode、耗时。
 * 支持超时机制。
 */
export function runCommand(
  command: string,
  args: string[],
  options: RunOptions
): Promise<CommandResult> {
  return new Promise((resolve) => {
    const startTime = Date.now();
    let stdout = '';
    let stderr = '';
    let timedOut = false;

    // Windows: .cmd/.bat files need cmd.exe wrapper
    let spawnCommand = command;
    let spawnArgs = args;
    let useShell = false;
    if (process.platform === 'win32' && /\.(cmd|bat)$/i.test(command)) {
      spawnCommand = 'cmd.exe';
      spawnArgs = ['/c', command, ...args];
      useShell = false;
    }

    const child = spawn(spawnCommand, spawnArgs, {
      cwd: options.cwd,
      shell: useShell,
      env: { ...process.env },
      windowsHide: true,
    });

    const timeout = options.timeout;
    let timeoutId: NodeJS.Timeout | null = null;

    if (timeout) {
      timeoutId = setTimeout(() => {
        timedOut = true;
        child.kill('SIGTERM');
        // 给进程 2 秒时间优雅退出
        setTimeout(() => {
          if (!child.killed) {
            child.kill('SIGKILL');
          }
        }, 2000);
      }, timeout);
    }

    child.stdout?.on('data', (data: Buffer) => {
      stdout += data.toString();
    });

    child.stderr?.on('data', (data: Buffer) => {
      stderr += data.toString();
    });

    child.on('close', (code) => {
      if (timeoutId) clearTimeout(timeoutId);
      const duration = Date.now() - startTime;

      const redactedStdout = redactSensitiveText(stdout).slice(0, 5000);
      const redactedStderr = redactSensitiveText(stderr).slice(0, 5000);

      resolve({
        command: redactSensitiveText(`${command} ${args.join(' ')}`),
        exitCode: code,
        stdout: redactedStdout,
        stderr: redactedStderr,
        duration,
        timedOut,
      });
    });

    child.on('error', (err) => {
      if (timeoutId) clearTimeout(timeoutId);
      const duration = Date.now() - startTime;

      const redactedStderr = redactSensitiveText(stderr + '\n' + err.message).slice(0, 5000);

      resolve({
        command: redactSensitiveText(`${command} ${args.join(' ')}`),
        exitCode: -1,
        stdout: redactSensitiveText(stdout).slice(0, 5000),
        stderr: redactedStderr,
        duration,
        timedOut,
      });
    });
  });
}

export function redactSensitiveText(input: string): string {
  return input
    .replace(/\b(Bearer\s+)[A-Za-z0-9._~+/=-]{12,}/gi, '$1[REDACTED_TOKEN]')
    .replace(/\b(sk-(?:ant-|or-v1-)?[A-Za-z0-9_-]{10,})\b/g, '[REDACTED_API_KEY]')
    .replace(/\b([A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{10,})\b/g, '[REDACTED_JWT]')
    .replace(
      /(["']?(?:api[_-]?key|apikey|token|secret|password|authorization|auth|openai[_-]?api[_-]?key|anthropic[_-]?api[_-]?key|deepseek[_-]?api[_-]?key|openrouter[_-]?api[_-]?key|minimax[_-]?api[_-]?key)["']?\s*[:=]\s*["']?)([^"',\s\r\n]+)/gi,
      '$1[REDACTED]'
    );
}

/**
 * 同步版本 - 用于简单命令
 */
export function runCommandSync(
  command: string,
  cwd: string,
  timeout: number = 30000
): CommandResult {
  const startTime = Date.now();
  try {
    const result = execSync(command, {
      cwd,
      timeout,
      encoding: 'utf-8',
    });
    return {
      command,
      exitCode: 0,
      stdout: result.slice(0, 5000),
      stderr: '',
      duration: Date.now() - startTime,
      timedOut: false,
    };
  } catch (err: any) {
    return {
      command,
      exitCode: err.status ?? -1,
      stdout: (err.stdout || '').slice(0, 5000),
      stderr: (err.stderr || err.message || '').slice(0, 5000),
      duration: Date.now() - startTime,
      timedOut: err.killed ?? false,
    };
  }
}
