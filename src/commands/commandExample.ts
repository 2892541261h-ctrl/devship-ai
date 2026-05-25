// ============================================================
// DevShip AI - Command Example Generator
// ============================================================

import * as fs from 'fs';
import * as path from 'path';

interface CommandExampleOptions {
  path: string;
}

export async function commandExampleCommand(options: CommandExampleOptions): Promise<void> {
  const targetPath = path.resolve(options.path || process.cwd());
  const examplesDir = path.join(targetPath, 'examples', 'commands');

  console.log(`📋 DevShip AI - 生成示例 JSON 命令包`);
  console.log(`   输出目录: ${examplesDir}`);

  if (!fs.existsSync(examplesDir)) {
    fs.mkdirSync(examplesDir, { recursive: true });
  }

  const examples = generateExamples();
  for (const { filename, content } of examples) {
    const filePath = path.join(examplesDir, filename);
    fs.writeFileSync(filePath, JSON.stringify(content, null, 2), 'utf-8');
    console.log(`   ✅ 已生成: ${filePath}`);
  }

  console.log('');
  console.log(`📋 使用方法:`);
  console.log(`   devship ingest --file examples/commands/read-only-review.json --dry-run`);
}

function generateExamples(): Array<{ filename: string; content: any }> {
  return [
    {
      filename: 'read-only-review.json',
      content: {
        schemaVersion: 'devship.command.v1',
        commandId: 'cmd_example_readonly',
        intent: 'run_agent',
        agent: 'cc-haha-kit',
        workspace: '.',
        task: '只读取项目结构并总结，不要修改任何文件。列出 src/ 目录下所有文件，说明每个模块的职责。',
        mode: 'read_only',
        timeoutSeconds: 120,
        requiresApproval: true,
        riskLevel: 'low',
      },
    },
    {
      filename: 'run-cc-haha-task.json',
      content: {
        schemaVersion: 'devship.command.v1',
        commandId: 'cmd_example_cchaha',
        intent: 'run_agent',
        agent: 'cc-haha-kit',
        workspace: '.',
        task: '分析 src/cli.ts 的代码质量，给出改进建议。这是只读审查任务，不要修改任何代码。',
        mode: 'review',
        timeoutSeconds: 300,
        requiresApproval: true,
        riskLevel: 'low',
      },
    },
    {
      filename: 'run-codex-review.json',
      content: {
        schemaVersion: 'devship.command.v1',
        commandId: 'cmd_example_codex',
        intent: 'run_agent',
        agent: 'codex',
        workspace: '.',
        task: '审查 src/runner/runCommand.ts 中的超时机制和错误处理是否完善。只读审查，不要修改代码。',
        mode: 'review',
        timeoutSeconds: 180,
        requiresApproval: true,
        riskLevel: 'low',
      },
    },
    {
      filename: 'compare-agents.json',
      content: {
        schemaVersion: 'devship.command.v1',
        commandId: 'cmd_example_compare',
        intent: 'compare_agents',
        compareAgents: ['codex', 'cc-haha-kit'],
        workspace: '.',
        task: '审查 README.md 并提出改进建议，确保文档准确描述项目功能。',
        mode: 'review',
        timeoutSeconds: 300,
        requiresApproval: true,
        riskLevel: 'low',
      },
    },
  ];
}
