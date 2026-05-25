// ============================================================
// DevShip AI - Polish File Generator (README, LICENSE, CONTRIBUTING, etc.)
// ============================================================

import * as fs from 'fs';
import * as path from 'path';
import { generateReadme } from '../templates/readmeTemplate';
import { generateMITLicense } from '../templates/licenseTemplate';
import { generateCIWorkflow } from '../templates/githubActionsTemplate';

export interface PolishResult {
  file: string;
  action: 'created' | 'skipped' | 'error';
  reason?: string;
}

export function generatePolishFiles(
  basePath: string,
  projectName: string,
  force: boolean = false
): PolishResult[] {
  const results: PolishResult[] = [];

  // Ensure directories exist
  ensureDir(path.join(basePath, 'docs'));
  ensureDir(path.join(basePath, '.github', 'workflows'));

  const files: Array<{ relPath: string; content: string }> = [
    { relPath: 'README.md', content: generateReadme(projectName) },
    { relPath: 'LICENSE', content: generateMITLicense() },
    { relPath: 'CONTRIBUTING.md', content: generateContributing(projectName) },
    { relPath: 'CHANGELOG.md', content: generateChangelog() },
    { relPath: '.env.example', content: generateEnvExample() },
    { relPath: 'docs/usage.md', content: generateUsage() },
    { relPath: 'docs/roadmap.md', content: generatePolishRoadmap() },
    { relPath: '.github/workflows/ci.yml', content: generateCIWorkflow() },
  ];

  for (const { relPath, content } of files) {
    const fullPath = path.join(basePath, relPath);
    try {
      if (fs.existsSync(fullPath) && !force) {
        results.push({ file: relPath, action: 'skipped', reason: '文件已存在' });
      } else {
        fs.writeFileSync(fullPath, content, 'utf-8');
        results.push({ file: relPath, action: 'created' });
      }
    } catch (error) {
      results.push({ file: relPath, action: 'error', reason: String(error) });
    }
  }

  return results;
}

function ensureDir(dirPath: string): void {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
  }
}

function generateContributing(projectName: string): string {
  return `# 贡献指南

感谢你对 ${projectName} 的关注！

## 如何贡献

1. Fork 本仓库
2. 创建特性分支: \`git checkout -b feature/my-feature\`
3. 提交更改: \`git commit -m 'feat: add my feature'\`
4. 推送分支: \`git push origin feature/my-feature\`
5. 创建 Pull Request

## 开发规范

- 使用 TypeScript 严格模式
- 提交前运行 \`npm run build\` 和 \`npm run typecheck\`
- 遵循现有代码风格

## 提交信息格式
遵循 Conventional Commits:
- feat: 新功能
- fix: 修复
- docs: 文档
- refactor: 重构
- test: 测试
- chore: 构建/工具
`;
}

function generateChangelog(): string {
  const now = new Date().toISOString().split('T')[0];
  return `# Changelog

## [0.1.0] - ${now}

### Added
- 初始版本发布
- idea 命令: 生成项目想法蓝图
- spec 命令: 生成开发文档
- codex-plan 命令: 生成 Codex 提示词
- doctor 命令: 项目健康检查
- polish 命令: GitHub 开源包装
- launch-check 命令: 发布前检查
`;
}

function generateEnvExample(): string {
  return `# 环境变量配置示例
# 复制此文件为 .env 并填入实际值

# 项目名称
PROJECT_NAME=devship-ai

# 日志级别 (debug | info | warn | error)
LOG_LEVEL=info
`;
}

function generateUsage(): string {
  return `# DevShip AI 使用指南

## 快速开始

### 1. 生成项目想法
\`\`\`bash
devship idea
\`\`\`

### 2. 生成开发文档
\`\`\`bash
devship spec
\`\`\`

### 3. 项目健康检查
\`\`\`bash
devship doctor --path /path/to/project
\`\`\`

### 4. 发布前包装
\`\`\`bash
devship polish
devship launch-check
\`\`\`

## 典型工作流

\`\`\`bash
# Step 1: 构思项目
devship idea

# Step 2: 生成开发规范
devship spec

# Step 3: 生成 Codex 审查提示词
devship codex-plan

# Step 4: 健康检查
devship doctor

# Step 5: 开源包装
devship polish

# Step 6: 准备发布
devship launch-check
\`\`\`
`;
}

function generatePolishRoadmap(): string {
  return `# 项目路线图

## v0.1 - 本地交付 (已完成)
- CLI 工具基础框架
- 6 个核心命令
- 项目健康检查

## v0.2 - 智能增强 (计划中)
- 支持 Python、Rust 项目
- 交互式引导
- 自定义配置

## v0.3 - 生态扩展 (计划中)
- VS Code 插件
- GitHub Action
- AI API 集成
`;
}
