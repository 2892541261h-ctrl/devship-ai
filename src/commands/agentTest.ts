// ============================================================
// DevShip AI - Agent Test Command
// ============================================================

import * as path from 'path';
import { AgentRegistry } from '../agents/AgentRegistry';

interface AgentTestOptions {
  agent: string;
  path: string;
  timeout?: string;
}

const DEFAULT_TEST_TASK =
  '只读取当前项目根目录文件列表，并用一句话总结项目用途。不要修改任何文件。';

export async function agentTestCommand(options: AgentTestOptions): Promise<void> {
  const workspace = path.resolve(options.path || process.cwd());
  const agentName = options.agent;
  const timeoutSeconds = parseInt(options.timeout || '120', 10);

  console.log(`🧪 DevShip AI - Agent 连通性测试`);
  console.log(`   Agent: ${agentName}`);
  console.log(`   Workspace: ${workspace}`);
  console.log(`   Timeout: ${timeoutSeconds}s`);
  console.log(`   Task: ${DEFAULT_TEST_TASK}`);
  console.log('');

  const registry = new AgentRegistry(workspace);

  // 检查 agent 是否存在
  const agent = registry.getAgent(agentName);
  if (!agent) {
    console.log(`❌ Agent '${agentName}' 未找到`);
    console.log(`   可用 agent: ${registry.getEnabledAgentNames().join(', ') || '无'}`);
    return;
  }

  if (!agent.enabled) {
    console.log(`❌ Agent '${agentName}' 已被禁用`);
    return;
  }

  // 显示可用性状态
  const agents = registry.listAgents();
  const found = agents.find((a) => a.config.name === agentName);
  if (found) {
    if (!found.available) {
      console.log(`⚠️ Agent 状态: ${found.status}`);
      console.log(`   原因: ${found.reason}`);
      for (const detail of found.details) {
        console.log(`   - ${detail}`);
      }
      console.log('');
      console.log('   生成诊断报告...\n');
    }
  }

  const result = await registry.runAgent(agentName, {
    workspace,
    task: DEFAULT_TEST_TASK,
    mode: 'read_only',
    timeoutSeconds,
    dryRun: false,
  });

  // runs index 和 gpt-return 由 AgentRegistry 自动记录，这里不重复
  const reportPath = `runs/${result.runId}/report.md`;
  const gptReturnPath = `runs/${result.runId}/gpt-return.md`;

  // 输出结果
  console.log(`📊 测试结果:`);
  console.log(`   Agent: ${result.agent}`);
  console.log(`   Status: ${result.status}`);
  console.log(`   Success: ${result.status === 'success'}`);
  console.log(`   Run ID: ${result.runId}`);
  console.log(`   Report: ${reportPath}`);
  console.log(`   GPT Return: ${gptReturnPath}`);

  if (result.errorMessage) {
    console.log(`   Error: ${result.errorMessage}`);
  }

  if (result.status === 'agent_unavailable' || result.status === 'agent_not_found') {
    console.log('');
    console.log('💡 修复建议:');
    console.log('   1. 运行 devship agents 查看详细状态');
    if (agentName === 'cc-haha-kit') {
      console.log('   2. 运行 devship kit-detect --path <kit路径> 查看推荐配置');
      console.log('   3. 运行 devship kit-init --path <kit路径> --agent-name cc-haha-kit');
    } else if (agentName === 'cc-haha' || agentName === 'cc-haha-direct') {
      console.log('   2. 运行 devship cc-haha-env --init-template 初始化 .env');
      console.log('   3. 编辑 .env 填入真实 API key');
    }
  }
}
