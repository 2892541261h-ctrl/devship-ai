// ============================================================
// DevShip AI - Runs Index Manager
// ============================================================

import * as fs from 'fs';
import * as path from 'path';
import { RunIndexEntry, RunType, AgentRunResult } from '../types';
import { redactSensitiveText } from './runCommand';

function getIndexPath(workspace: string): string {
  return path.join(workspace, 'runs', 'index.json');
}

export function loadRunsIndex(workspace: string): RunIndexEntry[] {
  const indexPath = getIndexPath(workspace);
  if (!fs.existsSync(indexPath)) return [];
  try {
    const raw = fs.readFileSync(indexPath, 'utf-8');
    return JSON.parse(raw) as RunIndexEntry[];
  } catch {
    return [];
  }
}

export function appendRunsIndex(
  workspace: string,
  entry: RunIndexEntry
): void {
  const runsDir = path.join(workspace, 'runs');
  if (!fs.existsSync(runsDir)) {
    fs.mkdirSync(runsDir, { recursive: true });
  }

  const indexPath = getIndexPath(workspace);
  try {
    const entries = loadRunsIndex(workspace);
    entries.push(entry);
    writeJsonAtomic(indexPath, entries);
  } catch (err) {
    console.warn(`   ⚠️ 无法写入 runs/index.json: ${err}`);
  }
}

export function buildGptReturnMarkdown(
  result: AgentRunResult,
  task: string,
  type: RunType,
  workspace: string
): string {
  const stderrSummary = result.stderr
    ? redactSensitiveText(result.stderr).slice(0, 500)
    : '(empty)';
  const stdoutSummary = result.stdout
    ? redactSensitiveText(result.stdout).slice(0, 800)
    : '(empty)';
  const taskSummary = redactSensitiveText(task).slice(0, 500);

  const lines = [
    `# DevShip AI Run Result`,
    '',
    `| 项目 | 值 |`,
    `|------|----|`,
    `| runId | ${result.runId} |`,
    `| Agent | ${result.agent} |`,
    `| Type | ${type} |`,
    `| Workspace | (local workspace redacted) |`,
    `| Status | ${result.status} |`,
    `| Exit Code | ${result.exitCode} |`,
    `| Duration | ${result.duration}ms |`,
    `| Timed Out | ${result.timedOut ? 'yes' : 'no'} |`,
    '',
    `## Task`,
    taskSummary,
    '',
    `## STDOUT Summary`,
    '```',
    stdoutSummary,
    '```',
    '',
    `## STDERR Summary`,
    '```',
    stderrSummary,
    '```',
    '',
    `## Report`,
    `See: runs/${result.runId}/report.md`,
    '',
    '---',
    '*此文件由 DevShip AI 自动生成，可直接复制回网页端 ChatGPT 继续对话*',
  ];

  return lines.join('\n');
}

export function writeGptReturn(
  workspace: string,
  runId: string,
  result: AgentRunResult,
  task: string,
  type: RunType
): string {
  const runsDir = path.join(workspace, 'runs', runId);
  if (!fs.existsSync(runsDir)) {
    fs.mkdirSync(runsDir, { recursive: true });
  }

  const content = buildGptReturnMarkdown(result, task, type, workspace);
  const filePath = path.join(runsDir, 'gpt-return.md');

  try {
    fs.writeFileSync(filePath, content, 'utf-8');
  } catch (err) {
    console.warn(`   ⚠️ 无法写入 gpt-return.md: ${err}`);
  }

  return filePath;
}

function writeJsonAtomic(filePath: string, value: unknown): void {
  const tmpPath = `${filePath}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(value, null, 2), 'utf-8');
  fs.renameSync(tmpPath, filePath);
}
