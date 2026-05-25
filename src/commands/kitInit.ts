// ============================================================
// DevShip AI - Kit Init Command
// ============================================================

import * as fs from 'fs';
import * as path from 'path';
import { analyzeKit } from './kitDetect';
import { AgentConfig, AgentsConfig } from '../types';
import { generateDefaultConfig } from '../agents/AgentConfigLoader';

interface KitInitOptions {
  path: string;
  agentName: string;
}

export async function kitInitCommand(options: KitInitOptions): Promise<void> {
  const kitPath = path.resolve(options.path);
  const agentName = options.agentName || 'cc-haha-kit';

  console.log(`🔧 DevShip AI - Kit Agent 初始化`);
  console.log(`   Kit 路径: ${kitPath}`);
  console.log(`   Agent 名称: ${agentName}`);
  console.log('');

  // 分析 kit
  const analysis = analyzeKit(kitPath);

  if (!analysis.exists) {
    console.error(`❌ Kit 路径不存在: ${kitPath}`);
    console.error(`   请先 clone 或指定正确的路径`);
    return;
  }

  if (!analysis.recommendedCommand) {
    console.error(`❌ 未找到可用的入口脚本`);
    console.error(`   请手动配置 .devship/agents.json`);
    return;
  }

  // 生成 agent 配置
  const newAgent: AgentConfig = {
    name: agentName,
    type: 'custom',
    enabled: true,
    command: analysis.recommendedCommand,
    args: analysis.recommendedArgs,
    supportsNonInteractive: true,
    fallbackMode: 'task_file',
    cwdMode: analysis.recommendedCwdMode as 'workspace' | 'current',
    description: `cc-haha via ${path.basename(kitPath)} (auto-detected)`,
  };

  // 读取或创建 agents.json
  const devshipDir = path.join(process.cwd(), '.devship');
  if (!fs.existsSync(devshipDir)) {
    fs.mkdirSync(devshipDir, { recursive: true });
  }

  const agentsPath = path.join(devshipDir, 'agents.json');
  let config: AgentsConfig;

  if (fs.existsSync(agentsPath)) {
    const raw = fs.readFileSync(agentsPath, 'utf-8');
    config = JSON.parse(raw) as AgentsConfig;

    const ts = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
    const backupPath = path.join(devshipDir, `agents.backup.${ts}.json`);
    fs.writeFileSync(backupPath, JSON.stringify(config, null, 2), 'utf-8');
    console.log(`   📦 已备份: ${backupPath}`);
  } else {
    config = generateDefaultConfig();
  }

  // 检查是否已有同名 agent
  const existingIdx = config.agents.findIndex((a) => a.name === agentName);
  if (existingIdx >= 0) {
    // 替换
    config.agents[existingIdx] = newAgent;
    console.log(`   🔄 已更新: ${agentName}`);
  } else {
    config.agents.push(newAgent);
    console.log(`   ✅ 已添加: ${agentName}`);
  }

  // 禁用旧的 cc-haha direct agent（如果存在且不是当前 agentName）
  const directIdx = config.agents.findIndex(
    (a) =>
      a.name === 'cc-haha' &&
      a.type === 'custom' &&
      a.args.some((arg) => arg.includes('cli.tsx'))
  );
  if (directIdx >= 0 && config.agents[directIdx].name !== agentName) {
    config.agents[directIdx] = {
      ...config.agents[directIdx],
      name: 'cc-haha-direct',
      enabled: false,
    };
    console.log(`   🔒 已禁用旧 cc-haha direct agent → cc-haha-direct (disabled)`);
  }

  // 写入
  fs.writeFileSync(agentsPath, JSON.stringify(config, null, 2), 'utf-8');
  console.log(`   📝 配置已写入: ${agentsPath}`);
  console.log('');
  console.log('🎯 推荐 Agent 配置:');
  console.log(`   command: ${newAgent.command}`);
  console.log(`   args:    ${JSON.stringify(newAgent.args)}`);
  console.log('');
  console.log('💡 运行 devship agents 查看更新后的 Agent 列表');
  console.log('   devship agent-test --agent ' + agentName + ' 测试连通性');
}
