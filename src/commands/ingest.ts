// ============================================================
// DevShip AI - Ingest Command
// ============================================================

import * as fs from 'fs';
import * as path from 'path';
import { DevShipCommandPackage } from '../types';
import { AgentRegistry } from '../agents/AgentRegistry';

interface IngestOptions {
  file: string;
  path: string;
  dryRun?: boolean;
  yes?: boolean;
}

export async function ingestCommand(options: IngestOptions): Promise<void> {
  const workspace = path.resolve(options.path || process.cwd());
  const filePath = path.resolve(options.file);

  console.log(`📥 DevShip AI - 接收 GPT 命令包`);
  console.log(`   文件: ${filePath}`);
  console.log(`   工作区: ${workspace}`);
  console.log('');

  // 1. 读取文件
  if (!fs.existsSync(filePath)) {
    console.error(`❌ 文件不存在: ${filePath}`);
    process.exit(1);
  }

  let raw: string;
  try {
    raw = fs.readFileSync(filePath, 'utf-8');
  } catch (err) {
    console.error(`❌ 无法读取文件: ${err}`);
    process.exit(1);
  }

  // 2. 解析 JSON
  let pkg: DevShipCommandPackage;
  try {
    pkg = JSON.parse(raw);
  } catch (err) {
    console.error(`❌ JSON 解析失败: ${err}`);
    process.exit(1);
  }

  // 3. 校验 schemaVersion
  if (pkg.schemaVersion !== 'devship.command.v1') {
    console.error(`❌ 不支持的 schemaVersion: ${pkg.schemaVersion}`);
    console.error(`   期望: devship.command.v1`);
    process.exit(1);
  }

  // 4. 校验必需字段
  const requiredFields = ['commandId', 'intent', 'workspace', 'task', 'mode'];
  for (const field of requiredFields) {
    if (!(field in pkg)) {
      console.error(`❌ 缺少必需字段: ${field}`);
      process.exit(1);
    }
  }

  // 5. 安全校验：JSON 命令包不能包含 command 和 args
  if (hasOwn(pkg, 'command')) {
    console.error(`❌ 安全违规: JSON 命令包不能包含 'command' 字段`);
    console.error(`   底层命令只能来自本地 .devship/agents.json`);
    markRejected();
    return;
  }
  if (hasOwn(pkg, 'args')) {
    console.error(`❌ 安全违规: JSON 命令包不能包含 'args' 字段`);
    console.error(`   底层参数只能来自本地 .devship/agents.json`);
    markRejected();
    return;
  }

  // 6. 校验 intent
  const validIntents = ['run_agent', 'compare_agents', 'review_run', 'doctor'];
  if (!validIntents.includes(pkg.intent)) {
    console.error(`❌ 无效的 intent: ${pkg.intent}`);
    console.error(`   支持: ${validIntents.join(', ')}`);
    markRejected();
    return;
  }

  // 7. 校验 workspace
  const resolvedWorkspace = path.resolve(workspace, pkg.workspace || '.');
  if (!fs.existsSync(resolvedWorkspace)) {
    console.error(`❌ Workspace 不存在: ${resolvedWorkspace}`);
    markRejected();
    return;
  }

  // 8. 校验 agent
  const registry = new AgentRegistry(workspace);
  let agentName: string | undefined;
  if (pkg.intent === 'run_agent') {
    agentName = pkg.agent;
  } else if (pkg.intent === 'review_run') {
    agentName = pkg.reviewerAgent;
  }

  const agentsToValidate =
    pkg.intent === 'compare_agents'
      ? (pkg.compareAgents || ['codex', 'cc-haha-kit'])
      : agentName
        ? [agentName]
        : [];

  for (const name of agentsToValidate) {
    const agent = registry.getAgent(name);
    if (!agent) {
      console.error(`❌ Agent '${name}' 未在 .devship/agents.json 中找到`);
      console.error(`   可用 agent: ${registry.getEnabledAgentNames().join(', ') || '无'}`);
      console.error(`   请运行 devship agents 查看状态`);
      markRejected();
      return;
    }
    if (!agent.enabled) {
      console.error(`❌ Agent '${name}' 已被禁用`);
      console.error(`   请在 .devship/agents.json 中启用该 agent`);
      markRejected();
      return;
    }
  }

  // 9. 显示执行计划
  console.log(`📋 执行计划`);
  console.log(`   Command ID: ${pkg.commandId}`);
  console.log(`   Intent: ${pkg.intent}`);
  console.log(`   Agent: ${agentName || 'N/A'}`);
  console.log(`   Workspace: ${resolvedWorkspace}`);
  console.log(`   Mode: ${pkg.mode}`);
  console.log(`   Task: ${pkg.task.slice(0, 200)}${pkg.task.length > 200 ? '...' : ''}`);
  console.log(`   Timeout: ${pkg.timeoutSeconds}s`);
  console.log(`   Risk Level: ${pkg.riskLevel}`);
  if (pkg.mode === 'mutate' || pkg.riskLevel === 'high') {
    console.log('');
    console.log(`⚠️ 风险提示: 该命令包声明为 ${pkg.mode}/${pkg.riskLevel}，可能修改文件。`);
    console.log(`   DevShip 不会在未传入 --yes 时执行。执行前请确认 task 与 workspace。`);
  }
  console.log('');

  // 10. 默认 dry-run
  if (options.yes) {
    console.log(`▶️ 开始执行...\n`);
    await executeIntent(registry, pkg, resolvedWorkspace);
  } else {
    console.log(`🔍 DRY RUN — 未实际执行`);
    console.log(`   使用 --yes 参数确认执行`);
    console.log(`   命令: devship ingest --file ${filePath} --yes`);
  }
}

function hasOwn(value: object, key: string): boolean {
  return Object.prototype.hasOwnProperty.call(value, key);
}

function markRejected(): void {
  process.exitCode = 1;
}

async function executeIntent(
  registry: AgentRegistry,
  pkg: DevShipCommandPackage,
  workspace: string
): Promise<void> {
  switch (pkg.intent) {
    case 'run_agent': {
      if (!pkg.agent) {
        console.error('❌ run_agent intent 需要 agent 字段');
        markRejected();
        return;
      }
      const result = await registry.runAgent(pkg.agent, {
        workspace,
        task: pkg.task,
        mode: pkg.mode,
        timeoutSeconds: pkg.timeoutSeconds,
        dryRun: false,
      });
      printResult(result);
      break;
    }

    case 'compare_agents': {
      const agents = pkg.compareAgents || ['codex', 'cc-haha-kit'];
      console.log(`🔀 对比 Agent: ${agents.join(' vs ')}`);
      console.log(`   任务: ${pkg.task}`);
      console.log('');
      // 延迟到 compare command 的完整实现
      console.log('⚠️ compare_agents 功能请使用 devship compare 命令');
      break;
    }

    case 'review_run': {
      if (!pkg.reviewerAgent || !pkg.reviewRunId) {
        console.error('❌ review_run intent 需要 reviewerAgent 和 reviewRunId 字段');
        markRejected();
        return;
      }
      const result = await registry.runReview(
        pkg.reviewerAgent,
        pkg.reviewRunId,
        { dryRun: false }
      );
      printResult(result);
      break;
    }

    case 'doctor': {
      console.log('🩺 运行健康检查...');
      const { doctorCommand } = await import('./doctor');
      await doctorCommand({ path: workspace });
      break;
    }
  }
}

function printResult(result: any): void {
  console.log('');
  console.log(`📊 执行结果:`);
  console.log(`   Run ID: ${result.runId}`);
  console.log(`   Status: ${result.status}`);
  console.log(`   Exit Code: ${result.exitCode}`);
  console.log(`   Duration: ${result.duration}ms`);
  if (result.errorMessage) {
    console.log(`   Error: ${result.errorMessage}`);
  }
}
