#!/usr/bin/env node
// ============================================================
// DevShip AI - CLI Entry Point
// ============================================================

import { Command } from 'commander';
import { ideaCommand } from './commands/idea';
import { specCommand } from './commands/spec';
import { codexPlanCommand } from './commands/codexPlan';
import { doctorCommand } from './commands/doctor';
import { polishCommand } from './commands/polish';
import { launchCheckCommand } from './commands/launchCheck';
import { agentsCommand } from './commands/agents';
import { brainTemplateCommand } from './commands/brainTemplate';
import { commandExampleCommand } from './commands/commandExample';
import { ingestCommand } from './commands/ingest';
import { runAgentCommand } from './commands/run';
import { compareCommand } from './commands/compare';
import { reviewCommand } from './commands/review';
import { serveCommand } from './commands/serve';
import { ccHahaEnvCommand } from './commands/ccHahaEnv';
import { agentTestCommand } from './commands/agentTest';
import { runsCommand } from './commands/runs';
import { showCommand } from './commands/show';
import { kitDetectCommand } from './commands/kitDetect';
import { kitInitCommand } from './commands/kitInit';

const program = new Command();

program
  .name('devship')
  .description('DevShip AI - 网页端 GPT 大脑 + 本地 Agent 桥接器')
  .version('0.3.0');

// ============================================================
// 原有辅助功能（保留）
// ============================================================

program
  .command('idea')
  .description('生成项目想法蓝图 (IDEA.md)')
  .option('-p, --path <path>', '输出目录路径', process.cwd())
  .action(async (options) => {
    await ideaCommand(options);
  });

program
  .command('spec')
  .description('根据 IDEA.md 生成项目开发文档')
  .option('-p, --path <path>', '项目路径', process.cwd())
  .action(async (options) => {
    await specCommand(options);
  });

program
  .command('codex-plan')
  .description('生成 Codex 任务提示词')
  .option('-p, --path <path>', '项目路径', process.cwd())
  .action(async (options) => {
    await codexPlanCommand(options);
  });

program
  .command('doctor')
  .description('扫描项目，做基础健康检查')
  .option('-p, --path <path>', '要扫描的项目路径', process.cwd())
  .action(async (options) => {
    await doctorCommand(options);
  });

program
  .command('polish')
  .description('包装项目为 GitHub 开源标准')
  .option('-p, --path <path>', '项目路径', process.cwd())
  .option('-f, --force', '强制覆盖已有文件', false)
  .action(async (options) => {
    await polishCommand(options);
  });

program
  .command('launch-check')
  .description('生成发布前检查材料')
  .option('-p, --path <path>', '输出路径', process.cwd())
  .action(async (options) => {
    await launchCheckCommand(options);
  });

// ============================================================
// 新增核心功能：Agent 桥接器
// ============================================================

program
  .command('agents')
  .description('列出本地已配置的 Agent 及其状态')
  .option('-p, --path <path>', '项目路径', process.cwd())
  .action(async (options) => {
    await agentsCommand(options);
  });

program
  .command('brain-template')
  .description('生成 GPT 大脑提示词模板 (GPT_BRAIN_PROMPT.md)')
  .option('-p, --path <path>', '输出路径', process.cwd())
  .action(async (options) => {
    await brainTemplateCommand(options);
  });

program
  .command('command-example')
  .description('生成示例 JSON 命令包')
  .option('-p, --path <path>', '输出路径', process.cwd())
  .action(async (options) => {
    await commandExampleCommand(options);
  });

program
  .command('ingest')
  .description('接收并执行 GPT 生成的 JSON 命令包')
  .requiredOption('-f, --file <file>', 'JSON 命令包文件路径')
  .option('-p, --path <path>', '项目路径', process.cwd())
  .option('--dry-run', '仅预览，不实际执行', true)
  .option('--yes', '确认执行', false)
  .action(async (options) => {
    await ingestCommand(options);
  });

program
  .command('run')
  .description('调用本地 Agent 执行任务')
  .requiredOption('-a, --agent <agent>', 'Agent 名称 (来自 agents.json)')
  .requiredOption('-t, --task <task>', '任务描述')
  .option('-p, --path <path>', '项目路径', process.cwd())
  .option('--timeout <seconds>', '超时时间(秒)', '300')
  .option('--dry-run', '仅预览不执行', false)
  .action(async (options) => {
    await runAgentCommand(options);
  });

program
  .command('compare')
  .description('对比多个 Agent 执行同一任务的结果')
  .option('-a, --agents <agents>', 'Agent 名称，逗号分隔', 'codex,cc-haha-kit')
  .requiredOption('-t, --task <task>', '任务描述')
  .option('-p, --path <path>', '项目路径', process.cwd())
  .option('--timeout <seconds>', '超时时间(秒)', '300')
  .option('--dry-run', '仅预览不执行', false)
  .action(async (options) => {
    await compareCommand(options);
  });

program
  .command('review')
  .description('让一个 Agent 审查另一个 Agent 的执行结果')
  .requiredOption('-r, --reviewer <agent>', '审查者 Agent 名称')
  .requiredOption('--run <runId>', '要审查的 run ID')
  .option('-p, --path <path>', '项目路径', process.cwd())
  .option('--dry-run', '仅预览不执行', false)
  .action(async (options) => {
    await reviewCommand(options);
  });

program
  .command('serve')
  .description('启动本地网页控制台 (http://127.0.0.1:17361)')
  .option('--port <port>', '端口号', '17361')
  .action(async (options) => {
    await serveCommand(options);
  });

// ============================================================
// v0.4 新增：Kit 集成
// ============================================================

program
  .command('kit-detect')
  .description('分析 cc-haha-external-identity-kit，输出推荐 Agent 配置')
  .requiredOption('--path <path>', 'kit 项目路径')
  .action(async (options) => {
    await kitDetectCommand(options);
  });

program
  .command('kit-init')
  .description('根据 kit 分析结果自动配置 agents.json')
  .requiredOption('--path <path>', 'kit 项目路径')
  .option('--agent-name <name>', 'Agent 名称', 'cc-haha-kit')
  .action(async (options) => {
    await kitInitCommand(options);
  });

// ============================================================
// v0.3 新增：诊断与运行记录
// ============================================================

program
  .command('cc-haha-env')
  .description('检查 cc-haha .env 配置状态')
  .requiredOption('--path <path>', 'cc-haha 项目路径')
  .option('--init-template', '初始化 .env 模板（仅占位值）', false)
  .action(async (options) => {
    await ccHahaEnvCommand(options);
  });

program
  .command('agent-test')
  .description('对 Agent 做最小只读连通性测试')
  .requiredOption('-a, --agent <agent>', 'Agent 名称')
  .option('-p, --path <path>', '项目路径', process.cwd())
  .option('--timeout <seconds>', '超时时间(秒)', '120')
  .action(async (options) => {
    await agentTestCommand(options);
  });

program
  .command('runs')
  .description('列出最近运行记录')
  .option('-p, --path <path>', '项目路径', process.cwd())
  .option('--limit <n>', '显示数量', '20')
  .option('--json', 'JSON 格式输出')
  .action(async (options) => {
    await runsCommand(options);
  });

program
  .command('show')
  .description('查看单次运行详情')
  .requiredOption('--run <runId>', 'Run ID')
  .option('-p, --path <path>', '项目路径', process.cwd())
  .option('--json', '输出 result.json')
  .option('--gpt', '输出 gpt-return.md (可复制回 ChatGPT)')
  .action(async (options) => {
    await showCommand(options);
  });

export { program };
