// ============================================================
// DevShip AI - Codex Prompt Generator
// ============================================================

import * as fs from 'fs';
import * as path from 'path';
import { writeMarkdownFile } from './markdownGenerator';

export interface CodexPrompt {
  filename: string;
  content: string;
}

export function generateInitProjectPrompt(): string {
  return `# Codex Review Task: 项目初始化审查

## 背景
你正在审查 DevShip AI 项目。这是一个面向 AI 生成项目的本地交付助手 CLI 工具。

## 审查任务
请检查以下内容并给出评估：

1. **package.json 审查**
   - 检查 scripts 是否完整 (build, dev, typecheck, test)
   - 检查 bin 配置是否正确
   - 检查依赖是否合理

2. **tsconfig.json 审查**
   - 检查 compilerOptions 是否正确
   - 检查 outDir 和 rootDir 路径
   - 检查 strict mode 是否开启

3. **目录结构审查**
   - src/ 目录结构是否合理
   - 模块划分是否清晰

4. **入口文件审查**
   - src/index.ts 是否正确导出
   - 是否有 shebang 行

## 输出要求
- 列出发现的问题（如果有）
- 给出修复建议
- 评估当前项目初始化质量（1-10分）
`;
}

export function generateCoreWorkflowPrompt(): string {
  return `# Codex Review Task: 核心工作流审查

## 背景
DevShip AI 的核心流程是：Idea → Spec → Codex Plan → Doctor → Polish → Launch Check

## 审查任务
请审查以下命令的实现逻辑：

1. **idea 命令**
   - 是否正确生成 IDEA.md
   - 模板内容是否完整

2. **spec 命令**
   - 是否正确生成所有 5 个文档
   - 文档内容是否准确

3. **codex-plan 命令**
   - 是否正确生成 codex-prompts/ 目录
   - 提示词是否清晰可执行

## 输出要求
- 评估每个命令的完整性
- 指出缺失或有问题的部分
- 建议改进方案
`;
}

export function generateDoctorModulePrompt(): string {
  return `# Codex Review Task: Doctor 模块审查

## 背景
doctor 命令是 DevShip AI 最核心的功能之一，负责扫描项目健康状态。

## 审查任务
请重点检查以下方面：

1. **项目检测逻辑**
   - 是否正确检测项目类型
   - 是否正确检测包管理器

2. **命令执行逻辑**
   - npm install / build / test / dev 的执行是否正确
   - 超时机制是否有效（dev 脚本最多 8 秒）
   - 是否正确捕获 stdout、stderr、exitCode

3. **报告生成**
   - Markdown 报告是否完整
   - HTML 报告是否不依赖外部 CDN
   - 健康评分计算是否合理

4. **安全性审查**
   - 是否有命令注入风险
   - 文件写入是否安全（不覆盖已有文件）

## 输出要求
- 列出所有安全风险（如果有）
- 列出所有逻辑缺陷（如果有）
- 给出修复建议
`;
}

export function generatePolishModulePrompt(): string {
  return `# Codex Review Task: Polish 模块审查

## 背景
polish 命令负责将项目包装为 GitHub 开源标准。

## 审查任务

1. **文件生成逻辑**
   - 是否在写入前检查文件是否存在
   - force 参数是否生效
   - 模板内容是否合理

2. **生成文件列表**
   - README.md
   - LICENSE
   - CONTRIBUTING.md
   - CHANGELOG.md
   - .env.example
   - docs/usage.md
   - docs/roadmap.md
   - .github/workflows/ci.yml

3. **边缘情况**
   - 空目录处理
   - 权限不足处理
   - 路径不存在处理

## 输出要求
- 列出所有潜在问题
- 建议改进方案
`;
}

export function generateCodexReviewPrompt(): string {
  return `# Codex Review Task: 整体代码审查

## 背景
请对 DevShip AI 项目进行全面的代码审查。

## 审查维度

1. **可运行性**
   - npm install 是否成功
   - npm run build 是否成功
   - 所有 CLI 命令是否可运行

2. **代码质量**
   - TypeScript 类型使用是否得当
   - 错误处理是否完善
   - 是否有死代码

3. **跨平台兼容**
   - 路径处理是否使用 path.join
   - 是否有平台特定代码

4. **文件安全**
   - 是否错误覆盖用户文件
   - 是否有敏感信息泄露风险

5. **文档质量**
   - README 是否准确
   - CLAUDE.md / AGENTS.md 是否清晰

## 输出要求
- 总体评分（1-10分）
- 关键问题列表
- 改进建议
`;
}

export function generateAllCodexPrompts(): CodexPrompt[] {
  return [
    { filename: '01-init-project.md', content: generateInitProjectPrompt() },
    { filename: '02-core-workflow.md', content: generateCoreWorkflowPrompt() },
    { filename: '03-doctor-module.md', content: generateDoctorModulePrompt() },
    { filename: '04-polish-module.md', content: generatePolishModulePrompt() },
    { filename: '05-codex-review.md', content: generateCodexReviewPrompt() },
  ];
}

export function writeCodexPrompts(basePath: string): void {
  const promptsDir = path.join(basePath, 'codex-prompts');
  if (!fs.existsSync(promptsDir)) {
    fs.mkdirSync(promptsDir, { recursive: true });
  }

  const prompts = generateAllCodexPrompts();
  for (const prompt of prompts) {
    const result = writeMarkdownFile(promptsDir, prompt.filename, prompt.content, true);
    if (result.written) {
      console.log(`  ✅ 已生成: ${result.filePath}`);
    }
  }
}
