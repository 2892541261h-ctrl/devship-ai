// ============================================================
// DevShip AI - Custom Agent (cc-haha and other custom agents)
// ============================================================

import * as fs from 'fs';
import * as path from 'path';
import { AgentConfig, AgentRunResult } from '../types';
import { runCommand, redactSensitiveText } from '../runner/runCommand';

export class CustomAgent {
  static async execute(
    agent: AgentConfig,
    command: string,
    resolvedArgs: string[],
    workspace: string,
    timeoutSeconds: number,
    runsDir: string,
    runId: string
  ): Promise<AgentRunResult> {
    console.log(`\n🔧 执行 Custom Agent: ${agent.name}`);
    console.log(`   Command: ${command}`);
    console.log(`   Args: ${resolvedArgs.join(' ')}`);
    console.log(`   Workspace: ${workspace}`);
    console.log(`   Timeout: ${timeoutSeconds}s\n`);

    const startTime = Date.now();

    try {
      const result = await runCommand(command, resolvedArgs, {
        cwd: workspace,
        timeout: timeoutSeconds * 1000,
      });

      const duration = Date.now() - startTime;

      // 保存日志
      fs.writeFileSync(path.join(runsDir, 'stdout.log'), result.stdout, 'utf-8');
      fs.writeFileSync(path.join(runsDir, 'stderr.log'), result.stderr, 'utf-8');

      const status: AgentRunResult['status'] = result.timedOut
        ? 'timeout'
        : result.exitCode === 0
          ? 'success'
          : 'failed';

      const runResult: AgentRunResult = {
        runId,
        agent: agent.name,
        command: redactSensitiveText(command),
        args: resolvedArgs.map(redactSensitiveText),
        exitCode: result.exitCode,
        stdout: result.stdout.slice(0, 20000),
        stderr: result.stderr.slice(0, 10000),
        duration,
        timedOut: result.timedOut || false,
        status,
      };

      fs.writeFileSync(
        path.join(runsDir, 'result.json'),
        JSON.stringify(runResult, null, 2),
        'utf-8'
      );

      const reportContent = buildReport(runResult);
      fs.writeFileSync(path.join(runsDir, 'report.md'), reportContent, 'utf-8');

      console.log(`   ✅ ${agent.name} 执行完成 (${duration}ms, exit=${result.exitCode})\n`);
      return runResult;
    } catch (err: any) {
      const duration = Date.now() - startTime;
      const runResult: AgentRunResult = {
        runId,
        agent: agent.name,
        command: redactSensitiveText(command),
        args: resolvedArgs.map(redactSensitiveText),
        exitCode: -1,
        stdout: '',
        stderr: err.message || String(err),
        duration,
        timedOut: false,
        status: 'failed',
      };

      fs.writeFileSync(
        path.join(runsDir, 'result.json'),
        JSON.stringify(runResult, null, 2),
        'utf-8'
      );
      fs.writeFileSync(
        path.join(runsDir, 'stderr.log'),
        runResult.stderr,
        'utf-8'
      );

      return runResult;
    }
  }
}

function buildReport(result: AgentRunResult): string {
  const statusEmoji =
    result.status === 'success'
      ? '✅'
      : result.status === 'timeout'
        ? '⏱️'
        : '❌';

  return [
    `# ${result.agent} Run Report - ${result.runId}`,
    '',
    `## 状态: ${statusEmoji} ${result.status}`,
    '',
    `## 基本信息`,
    `- Agent: ${result.agent}`,
    `- Type: custom`,
    `- Command: ${result.command} ${result.args.join(' ')}`,
    `- Exit Code: ${result.exitCode}`,
    `- Duration: ${result.duration}ms`,
    '',
    `## STDOUT`,
    '```',
    result.stdout.slice(0, 10000),
    '```',
    '',
    `## STDERR`,
    '```',
    result.stderr.slice(0, 5000) || '(empty)',
    '```',
    '',
    `---`,
    `*由 DevShip AI 生成*`,
  ].join('\n');
}
