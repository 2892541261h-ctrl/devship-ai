// ============================================================
// DevShip AI - Agents List Command
// ============================================================

import * as path from 'path';
import { AgentRegistry } from '../agents/AgentRegistry';

interface AgentsOptions {
  path: string;
}

export async function agentsCommand(options: AgentsOptions): Promise<void> {
  const workspace = path.resolve(options.path || process.cwd());
  console.log(`🔍 DevShip AI - Agent 检测`);
  console.log(`   工作区: ${workspace}`);
  console.log('');

  const registry = new AgentRegistry(workspace);
  const agents = registry.listAgents();

  if (agents.length === 0) {
    console.log('   ⚠️ 未配置任何 Agent');
    console.log('   请编辑 .devship/agents.json 添加 Agent 配置');
    return;
  }

  console.log('┌──────────────────────────────────────────────────────────┐');
  console.log('│ Agent              │ 状态    │ 类型   │ 非交互 │ 说明    │');
  console.log('├──────────────────────────────────────────────────────────┤');

  for (const { config, available, status: availabilityStatus, reason } of agents) {
    const status = !config.enabled
      ? '⏸ 禁用'
      : available
        ? '✅ 就绪'
        : availabilityStatus === 'partial_available'
          ? '⚠️ 部分可用'
          : '❌ 未找到';
    const name = config.name.padEnd(18);
    const statusCol = status.padEnd(12);
    const type = config.type.padEnd(6);
    const nonInteractive = config.supportsNonInteractive ? '是' : '否';
    const desc = (config.description || reason || '-').slice(0, 20);

    console.log(`│ ${name} │ ${statusCol} │ ${type} │ ${nonInteractive.padEnd(4)}   │ ${desc.padEnd(20)} │`);
  }

  console.log('└──────────────────────────────────────────────────────────┘');
  console.log('');

  const agentsWithDetails = agents.filter((a) => a.details.length > 0 && a.config.enabled);
  if (agentsWithDetails.length > 0) {
    console.log('🔎 详细检测:');
    for (const { config, details } of agentsWithDetails) {
      console.log(`   ${config.name}:`);
      for (const detail of details) {
        console.log(`     - ${detail}`);
      }
    }
    console.log('');
  }

  console.log('💡 提示: 编辑 .devship/agents.json 可以启用/禁用 Agent 或修改配置');
}
