// ============================================================
// DevShip AI - Run Agent Command
// ============================================================

import * as path from 'path';
import { AgentRegistry } from '../agents/AgentRegistry';

interface RunOptions {
  agent: string;
  task: string;
  path: string;
  timeout?: string;
  dryRun?: boolean;
}

export async function runAgentCommand(options: RunOptions): Promise<void> {
  const workspace = path.resolve(options.path || process.cwd());
  const agentName = options.agent;
  const task = options.task;
  const timeoutSeconds = parseInt(options.timeout || '300', 10);
  const dryRun = options.dryRun || false;

  console.log(`🚀 DevShip AI - 执行 Agent`);
  console.log(`   Agent: ${agentName}`);
  console.log(`   Workspace: ${workspace}`);
  console.log(`   Task: ${task.slice(0, 100)}${task.length > 100 ? '...' : ''}`);
  console.log(`   Timeout: ${timeoutSeconds}s`);
  if (dryRun) console.log(`   Mode: DRY RUN`);
  console.log('');

  const registry = new AgentRegistry(workspace);

  const result = await registry.runAgent(agentName, {
    workspace,
    task,
    timeoutSeconds,
    dryRun,
  });

  if (result.status === 'dry_run') {
    return;
  }

  console.log(`📊 执行结果:`);
  console.log(`   Run ID: ${result.runId}`);
  console.log(`   Status: ${result.status}`);
  console.log(`   Exit Code: ${result.exitCode}`);
  console.log(`   Duration: ${result.duration}ms`);

  if (result.status === 'agent_not_found' || result.status === 'agent_unavailable') {
    console.log(`   ⚠️ ${result.errorMessage}`);
    console.log(`   💡 运行 devship agents 查看可用 agent`);
    console.log(`   💡 编辑 .devship/agents.json 配置 agent 路径`);
  }

  if (result.status === 'manual_required') {
    console.log(`   ⚠️ 此 agent 需要手动操作`);
    console.log(`   📄 ${result.taskFile}`);
  }

  if (result.stderr && result.stderr.length > 0) {
    console.log('');
    console.log(`   STDERR (前 500 字符):`);
    console.log(`   ${result.stderr.slice(0, 500)}`);
  }
}
