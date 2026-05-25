// ============================================================
// DevShip AI - Compare Agents Command
// ============================================================

import * as fs from 'fs';
import * as path from 'path';
import { AgentRegistry, ensureDir } from '../agents/AgentRegistry';
import { AgentRunResult } from '../types';

interface CompareOptions {
  agents: string;
  task: string;
  path: string;
  timeout?: string;
  dryRun?: boolean;
}

export async function compareCommand(options: CompareOptions): Promise<void> {
  const workspace = path.resolve(options.path || process.cwd());
  const agentNames = options.agents.split(',').map((a) => a.trim());
  const task = options.task;
  const timeoutSeconds = parseInt(options.timeout || '300', 10);
  const dryRun = options.dryRun || false;

  console.log(`🔀 DevShip AI - 对比 Agent`);
  console.log(`   Agents: ${agentNames.join(' vs ')}`);
  console.log(`   Workspace: ${workspace}`);
  console.log(`   Task: ${task.slice(0, 100)}${task.length > 100 ? '...' : ''}`);
  if (dryRun) console.log(`   Mode: DRY RUN`);
  console.log('');

  // 生成对比 ID
  const compareId = `compare-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

  if (dryRun) {
    console.log(`🔍 DRY RUN — 将对比以下 Agent:`);
    for (const name of agentNames) {
      console.log(`   - ${name}`);
    }
    console.log(`   每个 Agent 将在独立的副本工作区中执行`);
    console.log(`   使用 --dry-run=false 实际执行`);
    return;
  }

  const registry = new AgentRegistry(workspace);
  const results: Record<string, AgentRunResult> = {};

  // 为每个 agent 创建独立的工作区副本
  const workspacesDir = path.join(workspace, '.devship-workspaces', compareId);
  ensureDir(workspacesDir);

  for (const agentName of agentNames) {
    console.log(`\n--- Agent: ${agentName} ---`);

    // 创建独立副本目录
    const agentWorkspace = path.join(workspacesDir, agentName);
    if (!fs.existsSync(agentWorkspace)) {
      copyWorkspace(workspace, agentWorkspace);
      console.log(`   📁 工作区副本: ${agentWorkspace}`);
    }

    const result = await registry.runAgent(agentName, {
      workspace: agentWorkspace,
      task,
      timeoutSeconds,
      dryRun: false,
    });

    results[agentName] = result;
  }

  // 生成对比报告
  const runsDir = path.join(workspace, 'runs', compareId);
  ensureDir(runsDir);

  const reportContent = buildCompareReport(compareId, agentNames, results, task);
  const reportPath = path.join(runsDir, 'compare-report.md');
  fs.writeFileSync(reportPath, reportContent, 'utf-8');

  console.log(`\n📊 对比报告: ${reportPath}`);
  console.log('');
  printCompareSummary(results);
}

function copyWorkspace(src: string, dest: string): void {
  if (!fs.existsSync(dest)) {
    fs.mkdirSync(dest, { recursive: true });
  }

  const entries = fs.readdirSync(src, { withFileTypes: true });
  for (const entry of entries) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);

    // 跳过 node_modules、dist、.git、runs、.devship-workspaces
    if (
      entry.name === 'node_modules' ||
      entry.name === 'dist' ||
      entry.name === '.git' ||
      entry.name === 'runs' ||
      entry.name === '.devship-workspaces'
    ) {
      continue;
    }

    if (entry.isDirectory()) {
      copyWorkspace(srcPath, destPath);
    } else {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

function buildCompareReport(
  compareId: string,
  agents: string[],
  results: Record<string, AgentRunResult>,
  task: string
): string {
  const lines: string[] = [
    `# Agent 对比报告 - ${compareId}`,
    '',
    `## 任务`,
    task,
    '',
    `## 参与对比的 Agent`,
    ...agents.map((a) => `- ${a}`),
    '',
    `## 结果对比`,
    '',
  ];

  for (const agentName of agents) {
    const r = results[agentName];
    if (!r) {
      lines.push(`### ${agentName}`);
      lines.push('');
      lines.push('❌ 执行失败或无结果');
      lines.push('');
      continue;
    }

    lines.push(`### ${agentName}`);
    lines.push('');
    lines.push(`| 项目 | 值 |`);
    lines.push(`|------|----|`);
    lines.push(`| Status | ${r.status} |`);
    lines.push(`| Exit Code | ${r.exitCode} |`);
    lines.push(`| Duration | ${r.duration}ms |`);
    if (r.errorMessage) {
      lines.push(`| Error | ${r.errorMessage} |`);
    }
    lines.push('');

    if (r.stdout) {
      lines.push(`#### STDOUT`);
      lines.push('```');
      lines.push(r.stdout.slice(0, 5000));
      lines.push('```');
      lines.push('');
    }

    if (r.stderr) {
      lines.push(`#### STDERR`);
      lines.push('```');
      lines.push(r.stderr.slice(0, 2000));
      lines.push('```');
      lines.push('');
    }
  }

  lines.push('---');
  lines.push(`*由 DevShip AI 生成*`);

  return lines.join('\n');
}

function printCompareSummary(results: Record<string, AgentRunResult>): void {
  console.log('┌──────────────┬──────────┬──────────┬──────────┐');
  console.log('│ Agent        │ Status   │ Exit     │ Duration │');
  console.log('├──────────────┼──────────┼──────────┼──────────┤');

  for (const [name, r] of Object.entries(results)) {
    const agent = name.padEnd(12);
    const status = r.status.padEnd(8);
    const exit = String(r.exitCode).padEnd(8);
    const dur = `${r.duration}ms`.padEnd(8);
    console.log(`│ ${agent} │ ${status} │ ${exit} │ ${dur} │`);
  }

  console.log('└──────────────┴──────────┴──────────┴──────────┘');
}
