// ============================================================
// DevShip AI - Launch Check Generator
// ============================================================

import * as fs from 'fs';
import * as path from 'path';
import { writeMarkdownFile } from './markdownGenerator';

export function generateLaunchFiles(basePath: string): void {
  writeMarkdownFile(basePath, 'LAUNCH_CHECKLIST.md', generateLaunchChecklist(), true);
  writeMarkdownFile(basePath, 'RELEASE_NOTES.md', generateReleaseNotes(), true);
  writeTextFile(basePath, 'GITHUB_DESCRIPTION.txt', generateGithubDescription());
  writeTextFile(basePath, 'GITHUB_TOPICS.txt', generateGithubTopics());
}

function writeTextFile(basePath: string, filename: string, content: string): void {
  const filePath = path.join(basePath, filename);
  fs.writeFileSync(filePath, content, 'utf-8');
  console.log(`  ✅ 已生成: ${filePath}`);
}

function generateLaunchChecklist(): string {
  return `# GitHub 发布前检查清单

## 代码质量
- [ ] \`npm run build\` 成功
- [ ] \`npm run typecheck\` 通过
- [ ] \`npm test\` 通过
- [ ] 无 TypeScript 编译错误
- [ ] 无 console 敏感信息

## 文档完整性
- [ ] README.md 存在且内容准确
- [ ] LICENSE 文件存在
- [ ] CONTRIBUTING.md 存在
- [ ] CHANGELOG.md 已更新
- [ ] docs/ 目录包含使用文档

## 仓库配置
- [ ] .gitignore 已配置
- [ ] .env.example 存在
- [ ] .github/workflows/ci.yml 已配置
- [ ] package.json 信息完整 (name, version, description, keywords)

## 发布准备
- [ ] 版本号已更新
- [ ] git tag 已创建
- [ ] Release Notes 已准备
- [ ] GitHub Topics 已设置
- [ ] Repository Description 已设置

## 安全检查
- [ ] 无硬编码密钥
- [ ] 无敏感信息在版本控制中
- [ ] .env 在 .gitignore 中
- [ ] 依赖无已知漏洞

## 推广准备
- [ ] 社交媒体发布文案准备
- [ ] 相关社区已通知
- [ ] 文档链接准备就绪
`;
}

function generateReleaseNotes(): string {
  const version = '0.1.0';
  const date = new Date().toISOString().split('T')[0];
  return `# DevShip AI v${version} 发布说明

> 发布日期: ${date}

## 🚀 首个版本发布

DevShip AI v${version} 是项目的首个正式版本，提供了从"想法"到"可交付 GitHub 项目"的完整本地 CLI 工具链。

## ✨ 核心功能

### 6 个 CLI 命令

| 命令 | 功能 |
|------|------|
| \`devship idea\` | 生成项目想法蓝图 IDEA.md |
| \`devship spec\` | 生成开发文档 (SPEC, PRD, ARCHITECTURE, ROADMAP, TASKS) |
| \`devship codex-plan\` | 生成 Codex 审查提示词 |
| \`devship doctor\` | 项目健康检查，生成 Markdown + HTML 报告 |
| \`devship polish\` | 将项目包装为 GitHub 开源标准 |
| \`devship launch-check\` | 生成发布前检查清单和发布材料 |

## 🔧 技术栈
- TypeScript 5.x + Node.js
- Commander.js CLI 框架
- 纯本地运行，零外部 API 依赖

## 📦 安装
\`\`\`bash
npm install -g devship-ai
\`\`\`

## 🐛 已知问题
- 仅支持 Node.js 项目检测
- 模板内容为静态模板（未来版本将支持 AI 增强）

## 🙏 致谢
感谢所有参与测试和反馈的开发者！
`;
}

function generateGithubDescription(): string {
  return 'DevShip AI - 面向 AI 生成项目的本地交付助手。从想法到可交付 GitHub 项目，只需一条命令。';
}

function generateGithubTopics(): string {
  return `devship
devship-ai
cli
devtools
typescript
nodejs
project-delivery
ai-tools
github
open-source
code-review
project-health
`;
}
