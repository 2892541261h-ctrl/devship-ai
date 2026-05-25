// ============================================================
// DevShip AI - Agent Registry
// ============================================================

import { AgentConfig, AgentRunResult, DevShipCommandPackage, RunIndexEntry, RunType } from '../types';
import { loadAgentConfig, findAgent, resolveAgentArgs, resolveAgentCommand, checkAgentAvailability } from './AgentConfigLoader';
import { CodexAgent } from './CodexAgent';
import { CustomAgent } from './CustomAgent';
import { redactSensitiveText } from '../runner/runCommand';
import { appendRunsIndex, writeGptReturn } from '../runner/runsIndex';
import * as fs from 'fs';
import * as path from 'path';

export class AgentRegistry {
  private workspace: string;
  private configs: AgentConfig[];

  constructor(workspace: string) {
    this.workspace = path.resolve(workspace);
    const config = loadAgentConfig(this.workspace);
    this.configs = config.agents;
  }

  /**
   * 列出所有 agent
   */
  listAgents(): Array<{
    config: AgentConfig;
    available: boolean;
    status: 'ready' | 'partial_available' | 'not_found';
    reason: string;
    details: string[];
  }> {
    return this.configs.map((config) => {
      const { available, status, reason, details } = checkAgentAvailability(config, this.workspace);
      return { config, available, status, reason, details };
    });
  }

  /**
   * 获取特定 agent 配置
   */
  getAgent(name: string): AgentConfig | undefined {
    return this.configs.find((a) => a.name === name);
  }

  /**
   * 获取所有已启用的 agent 名称
   */
  getEnabledAgentNames(): string[] {
    return this.configs.filter((a) => a.enabled).map((a) => a.name);
  }

  /**
   * 执行 agent（根据 command package 或直接参数）
   */
  async runAgent(
    agentName: string,
    options: {
      workspace?: string;
      task: string;
      mode?: string;
      dryRun?: boolean;
      timeoutSeconds?: number;
    }
  ): Promise<AgentRunResult> {
    const agent = findAgent({ agents: this.configs }, agentName);

    if (!agent) {
      const r = this.agentNotFoundResult(agentName, options.task);
      this.recordRun(r, options.task, options.mode || 'read_only', 'run');
      return r;
    }

    const ws = path.resolve(options.workspace || this.workspace);
    const runId = generateRunId();
    const runsDir = path.join(this.workspace, 'runs', runId);

    if (options.dryRun) {
      const r = this.dryRunResult(runId, agent, ws, options.task, runsDir);
      this.recordRun(r, options.task, options.mode || 'read_only', 'run');
      return r;
    }

    // 创建 runs 目录
    ensureDir(runsDir);

    // 如果 agent 不支持非交互模式
    if (!agent.supportsNonInteractive) {
      const r = this.manualRequiredResult(runId, agent, ws, options.task, runsDir);
      this.recordRun(r, options.task, options.mode || 'read_only', 'run');
      return r;
    }

    const taskFilePath = path.join(runsDir, 'task.md');
    const resolvedCommand = resolveAgentCommand(agent, ws, options.task, taskFilePath);
    const resolvedArgs = resolveAgentArgs(agent, ws, options.task, taskFilePath);

    const availability = checkAgentAvailability(agent, ws);
    if (!availability.available) {
      const r = this.agentUnavailableResult(
        runId, agent, resolvedCommand, resolvedArgs, ws, options.task, runsDir, availability
      );
      this.recordRun(r, options.task, options.mode || 'read_only', 'run');
      return r;
    }

    // 保存命令信息
    const cmdInfo = {
      agent: agent.name,
      command: redactSensitiveText(resolvedCommand),
      args: resolvedArgs.map(redactSensitiveText),
      workspace: ws,
      task: redactSensitiveText(options.task),
    };
    fs.writeFileSync(
      path.join(runsDir, 'command.json'),
      JSON.stringify(cmdInfo, null, 2),
      'utf-8'
    );
    fs.writeFileSync(taskFilePath, options.task, 'utf-8');

    // 根据类型执行
    const result = agent.type === 'codex'
      ? await CodexAgent.execute(agent, resolvedCommand, resolvedArgs, ws, options.timeoutSeconds || 300, runsDir, runId)
      : await CustomAgent.execute(agent, resolvedCommand, resolvedArgs, ws, options.timeoutSeconds || 300, runsDir, runId);

    this.recordRun(result, options.task, options.mode || 'read_only', options.dryRun ? 'run' : 'run');

    return result;
  }

  /**
   * 记录运行到索引并生成 gpt-return
   */
  private recordRun(
    result: AgentRunResult,
    task: string,
    mode: string,
    type: RunType
  ): void {
    // 生成 gpt-return.md
    writeGptReturn(this.workspace, result.runId, result, task, type);

    // 追加 runs index
    const reportPath = `runs/${result.runId}/report.md`;
    const now = new Date().toISOString();
    const entry: RunIndexEntry = {
      runId: result.runId,
      type,
      agent: result.agent,
      workspace: '(local workspace redacted)',
      mode,
      taskSummary: redactSensitiveText(task).slice(0, 100),
      startedAt: now,
      endedAt: now,
      success: result.status === 'success',
      status: result.status,
      reportPath,
      gptReturnPath: `runs/${result.runId}/gpt-return.md`,
    };
    appendRunsIndex(this.workspace, entry);
  }

  /**
   * 运行 review
   */
  async runReview(
    reviewerName: string,
    targetRunId: string,
    options: { dryRun?: boolean }
  ): Promise<AgentRunResult> {
    const runDir = path.join(this.workspace, 'runs', targetRunId);
    if (!fs.existsSync(runDir)) {
      return {
        runId: `review-${targetRunId}`,
        agent: reviewerName,
        command: '',
        args: [],
        exitCode: -1,
        stdout: '',
        stderr: '',
        duration: 0,
        timedOut: false,
        status: 'failed',
        errorMessage: `Run ${targetRunId} 不存在，无法审查`,
      };
    }

    const taskContent = readFileSafe(path.join(runDir, 'task.md'));
    const stdoutLog = readFileSafe(path.join(runDir, 'stdout.log'));
    const stderrLog = readFileSafe(path.join(runDir, 'stderr.log'));
    const resultJson = readFileSafe(path.join(runDir, 'result.json'));

    const reviewPrompt = [
      '# Code Review Task',
      '',
      'You are reviewing a previous agent run. Please analyze the results.',
      '',
      '## Original Task',
      '```',
      taskContent || '(no task found)',
      '```',
      '',
      '## STDOUT',
      '```',
      stdoutLog || '(no stdout)',
      '```',
      '',
      '## STDERR',
      '```',
      stderrLog || '(no stderr)',
      '```',
      '',
      '## Result JSON',
      '```',
      resultJson || '(no result)',
      '```',
      '',
      '## Review Instructions',
      '1. Did the agent complete the task successfully?',
      '2. Were there any errors or warnings?',
      '3. Is the output correct and complete?',
      '4. What improvements could be made?',
      '5. Should the task be re-run?',
    ].join('\n');

    return this.runAgent(reviewerName, {
      workspace: this.workspace,
      task: reviewPrompt,
      mode: 'review',
      dryRun: options.dryRun,
    });
  }

  private agentNotFoundResult(agentName: string, task: string): AgentRunResult {
    return {
      runId: 'not-found',
      agent: agentName,
      command: '',
      args: [],
      exitCode: -1,
      stdout: '',
      stderr: '',
      duration: 0,
      timedOut: false,
      status: 'agent_not_found',
      errorMessage: `Agent '${agentName}' 未在 .devship/agents.json 中找到或未启用。请运行 devship agents 查看可用 agent。`,
    };
  }

  private dryRunResult(
    runId: string,
    agent: AgentConfig,
    workspace: string,
    task: string,
    runsDir: string
  ): AgentRunResult {
    const taskFilePath = path.join(runsDir, 'task.md');
    const resolvedCommand = resolveAgentCommand(agent, workspace, task, taskFilePath);
    const resolvedArgs = resolveAgentArgs(agent, workspace, task, taskFilePath);
    console.log(`\n🔍 DRY RUN — 不会实际执行`);
    console.log(`   Run ID: ${runId}`);
    console.log(`   Agent: ${agent.name}`);
    console.log(`   Command: ${resolvedCommand}`);
    console.log(`   Args: ${resolvedArgs.join(' ')}`);
    console.log(`   Workspace: ${workspace}`);
    console.log(`   Task: ${task.slice(0, 100)}${task.length > 100 ? '...' : ''}`);
    console.log(`   输出目录: ${runsDir}\n`);

    return {
      runId,
      agent: agent.name,
      command: redactSensitiveText(resolvedCommand),
      args: resolvedArgs.map(redactSensitiveText),
      exitCode: null,
      stdout: '',
      stderr: '',
      duration: 0,
      timedOut: false,
      status: 'dry_run',
      taskFile: undefined,
    };
  }

  private manualRequiredResult(
    runId: string,
    agent: AgentConfig,
    workspace: string,
    task: string,
    runsDir: string
  ): AgentRunResult {
    ensureDir(runsDir);

    const taskFilePath = path.join(runsDir, 'task-for-agent.md');
    const fullTask = [
      `# 任务 - 需要手动执行`,
      '',
      `Agent: ${agent.name}`,
      `Workspace: ${workspace}`,
      '',
      `## 任务内容`,
      task,
      '',
      `## 说明`,
      `此 agent 不支持非交互模式。请手动复制上述任务到 ${agent.name} 中执行。`,
      `执行完成后，将结果粘贴回此目录的 result.json 文件中。`,
    ].join('\n');

    fs.writeFileSync(taskFilePath, fullTask, 'utf-8');

    const reportContent = [
      `# Agent Run Report - ${runId}`,
      '',
      `## 状态: ⚠️ 需要手动操作`,
      '',
      `Agent \`${agent.name}\` 不支持非交互模式。`,
      '',
      `请手动执行以下步骤:`,
      `1. 打开 ${agent.name} 桌面应用`,
      `2. 复制 \`${taskFilePath}\` 中的任务内容`,
      `3. 粘贴到 ${agent.name} 中执行`,
      `4. 将执行结果保存到 \`${runsDir}/result.json\``,
      '',
      `---`,
      `*由 DevShip AI 生成*`,
    ].join('\n');

    fs.writeFileSync(path.join(runsDir, 'report.md'), reportContent, 'utf-8');

    console.log(`\n⚠️ Agent '${agent.name}' 不支持非交互模式`);
    console.log(`   任务文件: ${taskFilePath}`);
    console.log(`   请手动复制任务到 agent 中执行\n`);

    return {
      runId,
      agent: agent.name,
      command: agent.command,
      args: [],
      exitCode: null,
      stdout: '',
      stderr: '',
      duration: 0,
      timedOut: false,
      status: 'manual_required',
      taskFile: taskFilePath,
    };
  }

  private agentUnavailableResult(
    runId: string,
    agent: AgentConfig,
    command: string,
    args: string[],
    workspace: string,
    task: string,
    runsDir: string,
    availability: { status: string; reason: string; details: string[] }
  ): AgentRunResult {
    ensureDir(runsDir);

    const runResult: AgentRunResult = {
      runId,
      agent: agent.name,
      command: redactSensitiveText(command),
      args: args.map(redactSensitiveText),
      exitCode: -1,
      stdout: '',
      stderr: availability.reason,
      duration: 0,
      timedOut: false,
      status: 'agent_unavailable',
      errorMessage: availability.reason,
    };

    fs.writeFileSync(path.join(runsDir, 'task.md'), task, 'utf-8');
    fs.writeFileSync(path.join(runsDir, 'result.json'), JSON.stringify(runResult, null, 2), 'utf-8');
    fs.writeFileSync(path.join(runsDir, 'stderr.log'), availability.reason, 'utf-8');
    fs.writeFileSync(
      path.join(runsDir, 'report.md'),
      [
        `# Agent Run Report - ${runId}`,
        '',
        `## 状态: agent_unavailable`,
        '',
        `Agent \`${agent.name}\` 未通过本地可用性检查，未执行底层命令。`,
        '',
        `## 原因`,
        availability.reason,
        '',
        `## 检查详情`,
        '',
        ...availability.details.map((detail) => `- ${detail}`),
        '',
        `## Workspace`,
        workspace,
      ].join('\n'),
      'utf-8'
    );

    return runResult;
  }
}

// ============================================================
// Helpers
// ============================================================

function generateRunId(): string {
  const now = new Date();
  const ts = now.toISOString().replace(/[:.]/g, '-').slice(0, 19);
  const rand = Math.random().toString(36).slice(2, 8);
  return `run-${ts}-${rand}`;
}

export function ensureDir(dirPath: string): void {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
  }
}

function readFileSafe(filePath: string): string | null {
  try {
    return fs.readFileSync(filePath, 'utf-8');
  } catch {
    return null;
  }
}
